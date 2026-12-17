"""Lay a Wang tileset out on a small map (dual grid: each tile sits on a cell corner).

usage: python wangdemo.py TS_DIR NAME OUT.png [scale]
Cells marked U are 'upper', everything else 'lower'.
"""
import json, os, sys
from PIL import Image

MAP = """\
LLLLLLLLLLLLLLLLLLLL
LUUUUUUULLLUUUUUUUUL
LUUUUUUULLLUUUUUUUUL
LUUUUUUULLLUUUUUUUUL
LUUUUUUULLLUUUUUUUUL
LLLLLLLLLLLLLLLLLLLL
LLLLLLLLLLLLLLLLLLLL
LUUUUUUULLLUUUUULLLL
LUUUUUUULLLUUUUULLLL
LUUUULLLLLLUUUUUUUUL
LUUUULLLLLLUUUUUUUUL
LLLLLLLLLLLLLLLLLLLL""".splitlines()

ts_dir, name, out = sys.argv[1:4]
scale = int(sys.argv[4]) if len(sys.argv) > 4 else 4
meta = json.load(open(os.path.join(ts_dir, name + '.json')))
by = {}
for t in meta['tiles']:
    c = t['corners']
    by.setdefault((c['NW'], c['NE'], c['SW'], c['SE']), os.path.join(ts_dir, name, f"{t['i']}.png"))
H, W = len(MAP), len(MAP[0])
cell = lambda x, y: 'upper' if 0 <= y < H and 0 <= x < W and MAP[y][x] == 'U' else 'lower'
im = Image.new('RGBA', (W * 16, H * 16))
for vy in range(H + 1):
    for vx in range(W + 1):
        key = (cell(vx - 1, vy - 1), cell(vx, vy - 1), cell(vx - 1, vy), cell(vx, vy))
        p = by.get(key)
        if p:
            im.paste(Image.open(p).convert('RGBA'), (vx * 16 - 8, vy * 16 - 8))
im.resize((im.width * scale, im.height * scale), Image.NEAREST).save(out)
print('missing combos:', [k for k in [(a, b, c, d) for a in ('lower', 'upper') for b in ('lower', 'upper') for c in ('lower', 'upper') for d in ('lower', 'upper')] if k not in by])
