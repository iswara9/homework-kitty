"""
Pictures for the hamster, the rabbit and the blankets, plus the pet sounds.
Run after new files arrive:
    python3 scripts/art/prepare_pets.py <folder with the PNGs> [<folder with the sounds>]
Needs Python 3 with Pillow, numpy and scipy, and ffmpeg for the sounds.

Pictures:
- white backgrounds made transparent (white animals keep their white fur: no "hole" detection)
- every sitting pose of one animal stands on the same ground line, centred, at the same height
- running frames get the same height and ground line, so the animal doesn't grow while it runs
- blankets were drawn in white: saved once per colour the child can choose in the shop
Sounds:
- trimmed to the useful part, faded in and out, made mono and equally loud, saved as small MP3s
"""
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).parent))
from cutout import cutout  # noqa: E402

SRC = Path(sys.argv[1])
SND = Path(sys.argv[2]) if len(sys.argv) > 2 else None
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src/assets/art'
SOUND_OUT = ROOT / 'src/assets/sounds'
_tmp = tempfile.TemporaryDirectory(prefix='pets-prepare-')
TMP = Path(_tmp.name)
GROUND, CANVAS = 980, 1024

POSES = ['sit', 'happy', 'sick', 'eat', 'sleep']
RUN = ['run-1', 'run-2']
# colours the child can pick for a blanket; keep in step with BLANKET_COLOURS in src/config.ts
COLOURS = {'pink': (247, 168, 196), 'blue': (140, 196, 240), 'purple': (196, 168, 240),
           'yellow': (245, 215, 110), 'green': (155, 216, 160), 'orange': (247, 178, 122)}
# the uploaded file name for each blanket
BLANKETS = {'basic': 'basic-blanket', 'premium': 'premium-blanket'}


def transparent(name: str) -> Image.Image:
    src = SRC / f'{name}.png'
    im = Image.open(src).convert('RGBA')
    corners = [im.getpixel(p)[3] for p in [(0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)]]
    if max(corners) > 20:
        dst = TMP / f'{name}.png'
        cutout(str(src), str(dst), holes=False)
        im = Image.open(dst).convert('RGBA')
    return im


def bbox(im: Image.Image):
    return im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()


def place(im: Image.Image, box, scale: float) -> Image.Image:
    w, h = round(im.width * scale), round(im.height * scale)
    big = im.resize((w, h), Image.LANCZOS)
    x0, y0, x1, y1 = [v * scale for v in box]
    out = Image.new('RGBA', (CANVAS, CANVAS))
    out.alpha_composite(big, (round(CANVAS / 2 - (x0 + x1) / 2), round(GROUND - y1)))
    return out


def save(im: Image.Image, name: str, size: int):
    im.resize((size, size), Image.LANCZOS).save(OUT / f'{name}.webp', 'WEBP', quality=86, method=6)


def animal(kind: str):
    for p in POSES:
        im = transparent(f'{kind}-{p}')
        b = bbox(im)
        # the poses were drawn at the same size: keep it, only shrink one that would not fit the canvas
        scale = min(1.0, (CANVAS - 40) / (b[2] - b[0]), (GROUND - 30) / (b[3] - b[1]))
        save(place(im, b, scale), f'{kind}-{p}', 384)
    frames = [transparent(f'{kind}-{r}') for r in RUN]
    boxes = [bbox(f) for f in frames]
    target = max(b[3] - b[1] for b in boxes)
    for r, f, b in zip(RUN, frames, boxes):
        save(place(f, b, target / (b[3] - b[1])), f'{kind}-{r}', 384)


def blankets():
    for key, file in BLANKETS.items():
        im = transparent(file)
        b = bbox(im)
        im = im.crop(b)
        side = max(im.width, im.height) + 20
        sq = Image.new('RGBA', (side, side))
        sq.alpha_composite(im, ((side - im.width) // 2, (side - im.height) // 2))
        a = np.asarray(sq).astype(np.float32)
        for colour, rgb in COLOURS.items():
            # multiply: white takes the colour, grey dots and outlines stay darker
            t = a.copy()
            t[..., :3] = a[..., :3] * (np.array(rgb, np.float32) / 255.0)
            save(Image.fromarray(t.clip(0, 255).astype(np.uint8), 'RGBA'), f'blanket-{key}-{colour}', 384)


# ---------------------------------------------------------------- sounds
SOUNDS = {
    # game name: (file name starts with, start s, length s or None for "trim the silence")
    'cat-meow-1': ('448084', 0, None),
    'cat-meow-2': ('333916', 0, None),
    'cat-call': ('668825', 0, None),
    'cat-purr': ('260881', 'steady', 2.0),
    'hamster-squeak': ('815243', 'peak', 0.8),
    'rabbit-sound': ('205576', 0, None),
}


def decode(path: Path, rate=44100) -> np.ndarray:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, np.float32)


def envelope(x: np.ndarray, rate: int, win=0.02) -> np.ndarray:
    n = max(1, int(rate * win))
    m = len(x) // n
    return np.sqrt((x[: m * n].reshape(m, n) ** 2).mean(1) + 1e-12)


def sounds():
    SOUND_OUT.mkdir(parents=True, exist_ok=True)
    rate = 44100
    for name, (prefix, start, length) in SOUNDS.items():
        src = next(p for p in SND.iterdir() if p.name.startswith(prefix))
        x = decode(src, rate)
        env = envelope(x, rate)
        step = 0.02
        if start == 'peak':
            c = int(np.argmax(env)) * step
            s, e = max(0.0, c - 0.25), c - 0.25 + length
        elif start == 'steady':
            # the 2-second stretch whose loudness changes least (an even purr), away from the ends
            w = int(length / step)
            best, s = None, 0.0
            for i in range(int(3 / step), len(env) - w - int(3 / step), int(0.5 / step)):
                seg = env[i:i + w]
                score = seg.std() / (seg.mean() + 1e-9) - 0.2 * np.log(seg.mean())
                if best is None or score < best:
                    best, s = score, i * step
            e = s + length
        else:
            loud = np.nonzero(env > env.max() * 0.06)[0]
            s, e = max(0.0, loud[0] * step - 0.03), min(len(x) / rate, (loud[-1] + 1) * step + 0.08)
        dur = e - s
        fade = min(0.15, dur / 5) if start == 'steady' else min(0.04, dur / 8)
        af = f'afade=t=in:st=0:d={fade:.3f},afade=t=out:st={dur - fade:.3f}:d={fade:.3f},loudnorm=I=-18:TP=-1.5:LRA=7'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{s:.3f}', '-t', f'{dur:.3f}', '-i', str(src),
                        '-af', af, '-ac', '1', '-ar', '44100', '-b:a', '80k', str(SOUND_OUT / f'{name}.mp3')], check=True)
        print(f'{name}: {s:.2f}s + {dur:.2f}s')


if __name__ == '__main__':
    for k in ['hamster', 'rabbit']:
        animal(k)
    blankets()
    if SND and '--no-sounds' not in sys.argv:
        sounds()
    print('done')
