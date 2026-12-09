"""
Turns the original PNGs (from the image generator) into the game's art in src/assets/art/*.webp.
Run once after new pictures arrive:  python3 scripts/art/prepare.py <folder with the PNGs>
Needs Python 3 with Pillow, numpy and scipy.

What it does:
- makes white backgrounds transparent (keeps the soft outline edge)
- cat-laugh.png came as three cats side by side: uses the left one, scaled to match the others
- lines all sitting cat poses up on the same ground line and centre, so the cat doesn't jump between moods
- keeps the 4 running frames lined up with each other
- shrinks everything to the size the game shows it and saves WebP
- writes the Home Screen icons in public/icons
- the full bowl uses icon-feed (bowl-full.png came on a black background)
- stickers: trimmed to the round picture; the game adds the bronze, silver or gold edge
"""
import sys
import tempfile
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, str(Path(__file__).parent))
from cutout import cutout  # noqa: E402

SRC = Path(sys.argv[1])
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'src/assets/art'
# a private temporary folder (not a fixed path in the shared /tmp), removed when the script ends
_tmp = tempfile.TemporaryDirectory(prefix='art-prepare-')
TMP = Path(_tmp.name)
OUT.mkdir(parents=True, exist_ok=True)

SIT = ['cat-happy', 'cat-sad', 'cat-sick', 'cat-sleep', 'cat-eat', 'cat-love', 'cat-laugh']
RUN = ['cat-run-1', 'cat-run-2', 'cat-run-3', 'cat-run-4']
PROPS = ['bowl-empty', 'yarn', 'food-bag', 'medicine', 'coin', 'star', 'heart',
         'icon-homework', 'icon-feed', 'icon-play', 'icon-shop', 'icon-murojaah', 'icon-arabic',
         'count-apple', 'count-star', 'count-fish']
STICKERS = ['sticker-' + n for n in ['math', 'count', 'clock', 'sentences', 'spell', 'missing', 'pattern', 'opposites', 'rhymes',
                                     'arabic-words', 'arabic-talk', 'continue-ayah', 'guess-surah', 'which-first', 'surah-facts']]
GROUND, CANVAS = 980, 1024  # feet sit on this line in a 1024 canvas


def transparent(name: str, holes: bool = True) -> Image.Image:
    """The picture with a transparent background (cut out if it came on white)."""
    src = SRC / f'{name}.png'
    im = Image.open(src).convert('RGBA')
    corners = [im.getpixel(p)[3] for p in [(0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1)]]
    if max(corners) > 20:  # background is not transparent
        dst = TMP / f'{name}.png'
        cutout(str(src), str(dst), holes=holes)
        im = Image.open(dst).convert('RGBA')
    return im


def bbox(im: Image.Image):
    return im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()


def left_cat(im: Image.Image) -> Image.Image:
    """cat-laugh came as a sheet of three: keep the left-most cat."""
    a = np.asarray(im)[..., 3] > 20
    lab, n = ndimage.label(a, structure=np.ones((3, 3)))
    sizes = ndimage.sum(a, lab, range(1, n + 1))
    big = [i + 1 for i, s in enumerate(sizes) if s > 5000]
    if len(big) < 2:
        return im
    left = min(big, key=lambda i: np.where(lab == i)[1].min())
    mask = Image.fromarray(((lab == left) * 255).astype(np.uint8)).filter(__import__('PIL.ImageFilter', fromlist=['x']).MaxFilter(5))
    out = Image.new('RGBA', im.size)
    out.paste(im, (0, 0), mask)
    return out


def place(im: Image.Image, box, scale: float, cx: float) -> Image.Image:
    """Scale the picture and put box's bottom-centre at (cx, GROUND) on a new canvas."""
    w, h = round(im.width * scale), round(im.height * scale)
    big = im.resize((w, h), Image.LANCZOS)
    x0, y0, x1, y1 = [v * scale for v in box]
    out = Image.new('RGBA', (CANVAS, CANVAS))
    out.alpha_composite(big, (round(cx - (x0 + x1) / 2), round(GROUND - y1)))
    return out


def save(im: Image.Image, name: str, size: int):
    im.resize((size, size), Image.LANCZOS).save(OUT / f'{name}.webp', 'WEBP', quality=86, method=6)


def main():
    # sitting poses: same ground line, centred; the reference size is cat-happy's height
    ref = transparent('cat-happy')
    ref_h = bbox(ref)[3] - bbox(ref)[1]
    for name in SIT:
        if not (SRC / f'{name}.png').exists():
            print('missing', name)
            continue
        # cat-love has a large white muzzle that would be mistaken for a hole in the background
        im = transparent(name, holes=name != 'cat-love')
        if name == 'cat-laugh':
            im = left_cat(im)
        b = bbox(im)
        scale = ref_h / (b[3] - b[1]) if name == 'cat-laugh' else 1.0
        save(place(im, b, scale, CANVAS / 2), name, 512)
    # running frames: the generator drew them at slightly different sizes, so give them all the median
    # height and the same ground line and centre, so the cat doesn't grow and shrink while it runs
    frames = [transparent(n) for n in RUN]
    boxes = [bbox(f) for f in frames]
    target = sorted(b[3] - b[1] for b in boxes)[len(boxes) // 2]
    for name, f, b in zip(RUN, frames, boxes):
        save(place(f, b, target / (b[3] - b[1]), CANVAS / 2), name, 512)
    # props and icons: centred, trimmed to their content with a little margin
    for name in PROPS:
        if not (SRC / f'{name}.png').exists():
            print('missing', name)
            continue
        im = transparent(name, holes=False)
        b = bbox(im)
        side = max(b[2] - b[0], b[3] - b[1]) + 40
        sq = Image.new('RGBA', (side, side))
        sq.alpha_composite(im.crop(b), ((side - (b[2] - b[0])) // 2, (side - (b[3] - b[1])) // 2))
        save(sq, name, 256)
    # stickers: the round picture only, trimmed (the game draws the bronze/silver/gold edge)
    for name in STICKERS:
        if not (SRC / f'{name}.png').exists():
            print('missing', name)
            continue
        im = transparent(name, holes=False)
        b = bbox(im)
        side = max(b[2] - b[0], b[3] - b[1])
        sq = Image.new('RGBA', (side, side))
        sq.alpha_composite(im.crop(b), ((side - (b[2] - b[0])) // 2, (side - (b[3] - b[1])) // 2))
        save(sq, name, 256)
    # rooms
    for t in ['day', 'sunrise', 'sunset', 'night']:
        im = Image.open(SRC / f'room-{t}.png').convert('RGB')
        im.resize((1200, 800), Image.LANCZOS).save(OUT / f'room-{t}.webp', 'WEBP', quality=82, method=6)
    # Home Screen icons: trim the light corners around the rounded square, then fill the square
    icon = Image.open(SRC / 'app-icon.png').convert('RGB')
    m = round(icon.width * 0.045)
    icon = icon.crop((m, m, icon.width - m, icon.height - m))
    for s in (180, 192, 512):
        icon.resize((s, s), Image.LANCZOS).save(ROOT / f'public/icons/icon-{s}.png', optimize=True)
    print('done')


main()
