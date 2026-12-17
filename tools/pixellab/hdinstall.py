"""Install generated HD facades: python hdinstall.py SRC_DIR KEY [--skip 0,5]
-> src/art/hd/fac-KEY-<n>.png, dropping images that don't fill the canvas or are drawn inside a dark frame."""
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hdtrim import trim
src, key = sys.argv[1], sys.argv[2]
skip = set(int(x) for x in sys.argv[sys.argv.index('--skip') + 1].split(',')) if '--skip' in sys.argv else set()
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'art', 'hd')
for f in os.listdir(OUT):
    if f.startswith(f'fac-{key}-'): os.remove(os.path.join(OUT, f))
n = 0; why = []
for f in sorted((f for f in os.listdir(src) if f[0].isdigit()), key=lambda f: int(f.split('.')[0])):
    i = int(f.split('.')[0]); im = Image.open(os.path.join(src, f)).convert('RGBA'); w, h = im.size; px = im.load()
    if i in skip: why.append(f'{i}:skip'); continue
    cover = sum(1 for y in range(h) for x in range(w) if px[x, y][3] > 200) / (w * h)
    ring = [px[x, y] for x in range(w) for y in (0, h - 1)] + [px[x, y] for y in range(h) for x in (0, w - 1)]
    dark = sum(1 for c in ring if c[3] > 200 and sum(c[:3]) < 150) / len(ring)
    if cover < 0.97: why.append(f'{i}:cover{cover:.2f}'); continue
    if dark > 2: why.append(f'{i}:frame'); continue
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]; px[x, y] = (r, g, b, 255)
    dst = os.path.join(OUT, f'fac-{key}-{n}.png'); im.save(dst); trim(dst); n += 1  # no white frame / sky strip
print(key, 'installed', n, 'dropped', ' '.join(why))
