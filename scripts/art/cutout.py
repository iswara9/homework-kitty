"""Make white (or black) backgrounds transparent. Usage: python3 cutout.py in.png out.png [black]"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

def cutout(src, dst, black=False, holes=True):
    im = Image.open(src).convert('RGBA')
    a = np.asarray(im).astype(np.int16)
    rgb, alpha = a[..., :3], a[..., 3].copy()
    mx, mn = rgb.max(-1), rgb.min(-1)
    if black:
        bg_like = (mx <= 60)
    else:
        bg_like = ((mx - mn) <= 12) & (mn >= 215)
    bg_like |= alpha < 10
    lab, n = ndimage.label(bg_like, structure=np.ones((3, 3)))
    h, w = bg_like.shape
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    sizes = ndimage.sum(np.ones_like(lab), lab, index=np.arange(n + 1))
    keep_bg = np.zeros(n + 1, bool)
    for i in border: keep_bg[i] = True
    if not black and holes:
        keep_bg |= sizes >= 2500  # enclosed background holes (between tail and body)
    keep_bg[0] = False
    bg = keep_bg[lab]
    alpha[bg] = 0
    # soften a 2px ring next to the background so outlines don't keep a white fringe
    ring = ndimage.binary_dilation(bg, iterations=2) & ~bg
    if black:
        soft = np.clip((mx - 20) / 80.0, 0, 1)
    else:
        neutral = (mx - mn) <= 30
        soft = np.where(neutral, np.clip((255 - mn) / 70.0, 0, 1), 1.0)
    alpha[ring] = np.minimum(alpha[ring], (soft[ring] * 255).astype(np.int16))
    out = np.dstack([rgb, alpha]).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(dst)

if __name__ == '__main__':
    cutout(sys.argv[1], sys.argv[2], len(sys.argv) > 3)

