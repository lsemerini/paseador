"""
Install picked art into src/art/png/.
usage: python install.py TEXLIST OUT_DIR key=seed [key=flip:seed ...]
  TEXLIST: lines "<key> <W>x<H> n<frames> ..." (exported from the game's texture manager)
  Each pick OUT_DIR/<key>_<seed>.png (already sized to one frame) is written as
  src/art/png/<key>@<W>x<H>.png, repeated across all frames of the original sheet.
"""
import os, sys, glob
from PIL import Image, ImageOps
PNG = os.path.expanduser('~/work/paseador/src/art/png')
texlist, out_dir, picks = sys.argv[1], sys.argv[2], sys.argv[3:]
info = {}
for l in open(texlist):
    k, fs, n, *_ = l.split(); w, h = map(int, fs.split('x')); info[k] = (w, h, int(n[1:]))
for p in picks:
    key, v = p.split('=', 1)
    flip = v.startswith('flip:'); seed = v.split(':')[-1]
    im = Image.open(os.path.join(out_dir, f'{key}_{seed}.png')).convert('RGBA')
    if flip: im = ImageOps.mirror(im)
    w, h, n = info[key]; n = max(n, 1)
    assert im.size == (w, h), (key, im.size, (w, h))
    sheet = Image.new('RGBA', (w * n, h))
    for i in range(n): sheet.paste(im, (i * w, 0))
    for old in glob.glob(os.path.join(PNG, f'{key}@*.png')): os.remove(old)
    sheet.save(os.path.join(PNG, f'{key}@{w}x{h}.png')); print('installed', key, f'{n} frame(s)', 'flipped' if flip else '')
