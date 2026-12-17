"""HD (32px) pitched-roof tiles, painted procedurally in the anchor's muted palette (like ground_hd.py):
- hdroof-tejas-<n>: colonial barrel tiles (teja muslera, Salta / Cusco / Quito / chalets), rows run down the slope.
- hdroof-tejasdk-<n>: older, darker and lichened tejas (Andean highlands).
- hdroof-chapaazul-<n>: blue painted corrugated sheet metal (Ushuaia).
Seamless 32x32 tiles, picked per cell by render/hdStyledRoof.ts through hdPool()."""
import os, random
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'art', 'hd')
N = 32
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
mul = lambda c, k: tuple(max(0, min(255, int(v * k))) for v in c)
mixc = lambda a, b, t: tuple(int(x + (y - x) * t) for x, y in zip(a, b))


def tejas(seed, base, lichen=0, swaps=0, soot=0):
    r = random.Random(seed)
    im = Image.new('RGBA', (N, N)); px = im.load()
    LIGHT, DARK, GAP = mul(base, 1.16), mul(base, 0.86), mul(base, 0.62)
    shade = [GAP, mul(base, 0.78), LIGHT, LIGHT, base, base, DARK, DARK]
    tone = {(cx, cy): r.uniform(0.95, 1.05) for cx in range(4) for cy in range(4)}
    for cx, cy in r.sample(sorted(tone), swaps): tone[(cx, cy)] = r.choice([1.12, 0.88])
    for y in range(N):
        for x in range(N):
            cx, cy, u, v = x // 8, y // 8, x % 8, y % 8
            c = mul(shade[u], tone[(cx, cy)]) if u else GAP
            if v == 0 and u: c = mixc(c, GAP, 0.55)          # shadow under the tile above
            elif v == 7 and 1 < u < 7: c = mul(c, 1.08)       # rounded lip catching the light
            if u and r.random() < 0.04: c = mul(c, r.choice([0.93, 1.06]))
            px[x, y] = c + (255,)
    LIC = [hx('#8d8b6c'), hx('#a3a07e'), hx('#7a7a5e')]
    for _ in range(lichen):
        x0, y0, rad = r.randrange(N), r.randrange(N), r.uniform(1.2, 2.6)
        for y in range(-3, 4):
            for x in range(-3, 4):
                if x * x + y * y <= rad * rad and r.random() < 0.8 and (x0 + x) % 8:
                    px[(x0 + x) % N, (y0 + y) % N] = r.choice(LIC) + (255,)
    for _ in range(soot):
        x0 = r.randrange(N)
        for y in range(N):
            if (x0 % 8) and r.random() < 0.5: px[x0, y] = mul(px[x0, y][:3], 0.88) + (255,)
    return im


def chapa(seed, base, rust=0, seam=True, patch=False):
    r = random.Random(seed)
    im = Image.new('RGBA', (N, N)); px = im.load()
    rib = [mul(base, 1.18), mul(base, 1.04), base, mul(base, 0.8)]
    RUST = [hx('#9a6248'), hx('#87553f'), hx('#a8714f')]
    for y in range(N):
        for x in range(N):
            c = rib[x % 4]
            if r.random() < 0.025: c = mul(c, r.choice([0.94, 1.05]))
            px[x, y] = c + (255,)
    if seam:  # overlap of two sheets, with a row of screws
        for x in range(N):
            px[x, 22] = mul(rib[x % 4], 0.7) + (255,); px[x, 23] = mul(rib[x % 4], 1.1) + (255,)
        for x in range(1, N, 8): px[x, 24] = mul(base, 0.6) + (255,)
    if patch:  # a newer sheet over a few ribs
        x0, y0 = r.randrange(0, 20) // 4 * 4, r.randrange(2, 12)
        nb = mixc(base, hx('#9ea3a2'), 0.6)
        nrib = [mul(nb, 1.18), mul(nb, 1.04), nb, mul(nb, 0.8)]
        for y in range(y0, y0 + 12):
            for x in range(x0, x0 + 12): px[x, y] = nrib[x % 4] + (255,)
        for x in range(x0, x0 + 12): px[x, y0 + 12] = mul(base, 0.65) + (255,)
    for _ in range(rust):  # streaks running down the ribs
        x0, y0, ln = r.randrange(N), r.randrange(N), r.randrange(4, 12)
        for y in range(y0, y0 + ln):
            if r.random() < 0.85: px[x0, y % N] = mixc(px[x0, y % N][:3], r.choice(RUST), 0.7) + (255,)
            if r.random() < 0.3: px[(x0 + 1) % N, y % N] = mixc(px[(x0 + 1) % N, y % N][:3], r.choice(RUST), 0.5) + (255,)
    return im


def save(im, key):
    im.save(os.path.join(OUT, key + '.png'))


if __name__ == '__main__':
    CLAY = hx('#b07a62'); CLAYDK = hx('#94604c')
    for i, kw in enumerate([{}, {'swaps': 2}, {'lichen': 2}, {'swaps': 1, 'soot': 1}, {}, {'lichen': 1, 'swaps': 1}]):
        save(tejas(100 + i, CLAY, **kw), f'hdroof-tejas-{i}')
    for i, kw in enumerate([{'lichen': 2}, {'lichen': 4, 'swaps': 1}, {'soot': 2, 'lichen': 1}, {'lichen': 3}]):
        save(tejas(200 + i, CLAYDK, **kw), f'hdroof-tejasdk-{i}')
    # Galvanized, red and green chapa: hdroof-chapagris/chaparoja/chapaverde (ba-buildings). Only Ushuaia's blue here.
    COLOURS = {'azul': '#58718a'}
    for name, c in COLOURS.items():
        for i, kw in enumerate([{}, {'rust': 2}, {'rust': 4}, {'patch': True, 'rust': 1}]):
            save(chapa(300 + i + len(name), hx(c), **kw), f'hdroof-chapa{name}-{i}')
    print('ok')
