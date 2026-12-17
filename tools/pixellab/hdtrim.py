"""Trim the white frame / sky strip PixelLab sometimes draws around a facade, then scale back to the canvas size.
python hdtrim.py FILE... (in place). hdinstall.py calls trim() on every facade it installs."""
import sys
from PIL import Image


def frame(im):
    w, h = im.size; p = im.load()
    white = lambda c: c[3] < 40 or min(c[:3]) > 232
    col = lambda x: sum(1 for y in range(h) if white(p[x, y])) / h > 0.9
    row = lambda y: sum(1 for x in range(w) if white(p[x, y])) / w > 0.9
    l = r = t = b = 0
    while l < w // 4 and col(l): l += 1
    while r < w // 4 and col(w - 1 - r): r += 1
    while t < h // 4 and row(t): t += 1
    while b < h // 4 and row(h - 1 - b): b += 1
    return l, r, t, b


def trim(path):
    im = Image.open(path).convert('RGBA'); w, h = im.size
    l, r, t, b = frame(im)
    if not (l or r or t or b): return None
    im.crop((l, t, w - r, h - b)).resize((w, h), Image.NEAREST).save(path)
    return (l, r, t, b)


if __name__ == '__main__':
    for f in sys.argv[1:]:
        fr = trim(f)
        if fr: print(f.split('/')[-1].split('\\')[-1], fr)
