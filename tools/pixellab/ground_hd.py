"""HD (32px) ground, painted procedurally in the colours of the art anchor (omute_11): flat asphalt, grey cement
baldosas with thin grout, a light curb and its shadow, and the porteño paving variants.
Writes src/art/hd/wangv-*.png (material tiles) and wang-street-XXXX.png (curb transitions, corners NW NE SW SE)."""
import os, random
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'art', 'hd')
N = 32
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
ASPH, ASPH_D, ASPH_L, ASPH_P = hx('#595457'), hx('#4c484b'), hx('#605b5e'), hx('#524e51')
SLAB, SLAB2, SLAB_D, GROUT, SLAB_L = hx('#9b978d'), hx('#97938a'), hx('#8f8b82'), hx('#827e76'), hx('#a5a197')
CURB, CURB_L, SHADOW = hx('#c9c2b6'), hx('#e2dbd0'), hx('#454145')


def tile(fill):
    im = Image.new('RGBA', (N, N), fill); return im, im.load()


def asphalt(seed, specks=10, patch=False, crack=False):
    r = random.Random(seed); im, px = tile(ASPH)
    for _ in range(specks):
        x, y = r.randrange(N), r.randrange(N); px[x, y] = r.choice([ASPH_L, ASPH_P])
    if patch:
        x0, y0 = r.randrange(2, 12), r.randrange(2, 12); w, h = r.randrange(10, 18), r.randrange(8, 14)
        for y in range(y0, y0 + h):
            for x in range(x0, x0 + w): px[x % N, y % N] = ASPH_P
        for x in range(x0, x0 + w): px[x % N, y0 % N] = ASPH_D
    if crack:
        x, y = r.randrange(N), r.randrange(4, 10)
        for _ in range(22):
            px[x % N, y % N] = ASPH_D; x += r.choice([1, 1, 0]); y += r.choice([1, 0, 0, -1])
    return im


def slab(seed, tone=SLAB, crack=False, chip=False, stain=False, patch=False):
    r = random.Random(seed); im, px = tile(tone)
    for y in range(N):
        for x in range(N):
            if x == N - 1 or y == N - 1: px[x, y] = GROUT
            elif x == 0 or y == 0: px[x, y] = SLAB_L if tone != SLAB_D else tone
            elif r.random() < 0.015: px[x, y] = SLAB2 if tone == SLAB else SLAB_D
    if crack:
        x, y = r.randrange(6, 26), 1
        while y < N - 1:
            px[x, y] = GROUT; y += 1; x = max(1, min(N - 2, x + r.choice([-1, 0, 0, 1])))
    if chip:
        cx, cy = r.choice([(N - 5, N - 5), (1, N - 5)])
        for y in range(cy, cy + 4):
            for x in range(cx, cx + 4):
                if (x - cx) + (y - cy) < 5: px[x, y] = ASPH if (x - cx) + (y - cy) < 3 else GROUT
    if stain:
        cx, cy = r.randrange(8, 24), r.randrange(8, 24)
        for y in range(N - 1):
            for x in range(N - 1):
                if (x - cx) ** 2 + ((y - cy) * 1.4) ** 2 < 30 and r.random() < 0.8: px[x, y] = SLAB_D
    if patch:  # a cement repair over a broken slab
        for y in range(4, 22):
            for x in range(6, 28): px[x, y] = hx('#a19d93') if r.random() < 0.9 else SLAB_D
    return im


def granite(seed, panes=4, base=hx('#8e8c8a')):
    """Granite / calcareo of panes (Microcentro: 64-pane grey; the city standard)."""
    r = random.Random(seed); im, px = tile(base); s = N // panes
    for y in range(N):
        for x in range(N):
            if x % s == s - 1 or y % s == s - 1: px[x, y] = hx('#767472')
            elif r.random() < 0.03: px[x, y] = hx('#9a9896')
    return im


def vainilla(seed):
    """Calcareo 'de vainillas': rounded bars, 4 per tile row, warm cream."""
    r = random.Random(seed); im, px = tile(hx('#b9ab92')); bar = hx('#cdbfa4')
    for row in range(4):
        for col in range(2):
            x0, y0 = col * 16 + 2, row * 8 + 2
            for y in range(y0, y0 + 4):
                for x in range(x0, x0 + 12):
                    if not ((x in (x0, x0 + 11)) and (y in (y0, y0 + 3))): px[x, y] = bar
    for y in range(N):
        for x in range(N):
            if x == N - 1 or y == N - 1: px[x, y] = hx('#9d917b')
            elif r.random() < 0.01: px[x, y] = hx('#a99c84')
    return im


def cobble(seed):
    """Granite adoquines (La Boca, San Telmo): rows of rounded setts, running bond."""
    r = random.Random(seed); im, px = tile(hx('#3d393c'))
    tones = [hx('#6d6567'), hx('#736a69'), hx('#655e62'), hx('#7a706c')]
    for row in range(5):
        y0 = row * 6 + 1; off = 0 if row % 2 == 0 else 4
        for col in range(-1, 5):
            x0 = col * 8 + off + 1; t = r.choice(tones)
            for y in range(y0, y0 + 5):
                for x in range(x0, x0 + 7):
                    if (x - x0 in (0, 6)) and (y - y0 in (0, 4)): continue
                    if 0 <= x < N and 0 <= y < N: px[x, y] = hx('#837a75') if y == y0 else t
    return im


def put(name, im): im.save(os.path.join(OUT, name + '.png'))


os.makedirs(OUT, exist_ok=True)
put('wangv-road-plain2', asphalt(1, 6)); put('wangv-road-patch', asphalt(2, patch=True)); put('wangv-road-patch2', asphalt(3, patch=True))
put('wangv-road-crack', asphalt(4, crack=True)); put('wangv-road-crack2', asphalt(5, crack=True))
for i in range(4): put(f"wangv-road-cobble{'' if i == 0 else i + 1}", cobble(10 + i))
put('wangv-walk-plain2', slab(20, SLAB2)); put('wangv-walk-crack', slab(21, crack=True)); put('wangv-walk-crack2', slab(22, SLAB2, crack=True))
put('wangv-walk-chip', slab(23, chip=True)); put('wangv-walk-stain', slab(24, stain=True)); put('wangv-walk-patch', slab(25, patch=True))
put('wangv-walk-meter', slab(26, SLAB_D)); put('wangv-walk-meter2', slab(27, SLAB_D, crack=True))
put('wangv-walk-granite', granite(30)); put('wangv-walk-granite2', granite(31, 4, hx('#878583')))
put('wangv-walk-vainilla', vainilla(40)); put('wangv-walk-vainilla2', vainilla(41))

# Curb transitions: corners NW NE SW SE, each a 16px quadrant of sidewalk (U) or asphalt (L).
U, L = slab(50), asphalt(51, 4)
for code in [a + b + c + d for a in 'LU' for b in 'LU' for c in 'LU' for d in 'LU']:
    im = Image.new('RGBA', (N, N)); px = im.load(); up, lp = U.load(), L.load()
    q = lambda x, y: code[(1 if x >= 16 else 0) + (2 if y >= 16 else 0)]
    for y in range(N):
        for x in range(N):
            k = q(x, y); px[x, y] = up[x, y] if k == 'U' else lp[x, y]
    for y in range(N):
        for x in range(N):
            k = q(x, y)
            near = lambda d: any(q(min(N - 1, max(0, x + dx)), min(N - 1, max(0, y + dy))) != k for dx in range(-d, d + 1) for dy in range(-d, d + 1))
            if k == 'U' and near(1): px[x, y] = CURB_L
            elif k == 'U' and near(3): px[x, y] = CURB
            elif k == 'L' and near(2): px[x, y] = SHADOW
    im.save(os.path.join(OUT, f'wang-street-{code}.png'))
print('ok')


# --- roofs (anchor: flat olive-grey azoteas; muted terracotta tejuelas) ---------------------------------------
def roof(seed, base, speck, dash, tiles=False, grout=None):
    r = random.Random(seed); im, px = tile(base)
    if tiles:  # tejuelas: 8px square clay tiles with light grout
        for y in range(N):
            for x in range(N):
                if x % 8 == 7 or y % 8 == 7: px[x, y] = grout
                elif r.random() < 0.04: px[x, y] = speck
        for _ in range(2):  # a few tiles a shade off
            tx, ty = r.randrange(4), r.randrange(4)
            for y in range(ty * 8, ty * 8 + 7):
                for x in range(tx * 8, tx * 8 + 7): px[x, y] = dash
        return im
    for _ in range(14):
        x, y = r.randrange(N), r.randrange(N); px[x, y] = speck
    for _ in range(3):
        x, y = r.randrange(N - 4), r.randrange(N)
        for k in range(r.randrange(2, 5)): px[x + k, y] = dash
    return im


for i in range(7): put(f'wangv-roof-clay-{i}', roof(60 + i, hx('#b07a62'), hx('#a46f58'), hx('#a8735c') if i else hx('#b07a62'), True, hx('#c79a84')))
for i in range(4): put(f'wangv-roof-clayDk-{i}', roof(70 + i, hx('#9a6450'), hx('#8d5a48'), hx('#93604c'), True, hx('#b08470')))
for i in range(4): put(f'wangv-roof-mem-{i}', roof(80 + i, hx('#78766b'), hx('#6e6c62'), hx('#6a685e')))
for i in range(4): put(f'wangv-roof-cem-{i}', roof(90 + i, hx('#807d72'), hx('#75726a'), hx('#706d65')))
print('roofs ok')


# --- paint, grass, plaza paths --------------------------------------------------------------------------------
PAINT, PAINT_W = hx('#d6d1c3'), hx('#b9b4a8')  # off-white road paint, and where it has worn thin


def paint(kind, seed):
    """Lane dash / zebra stripes on a transparent tile, worn at the edges (drawn over the asphalt)."""
    r = random.Random(seed); im = Image.new('RGBA', (N, N), (0, 0, 0, 0)); px = im.load()
    def dab(x, y):
        v = r.random()
        if v < 0.06: return  # asphalt showing through
        px[x, y] = PAINT_W if v < 0.2 else PAINT
    if kind == 'lineH':
        for y in (15, 16):
            for x in range(8, 24): dab(x, y)
    elif kind == 'lineV':
        for x in (15, 16):
            for y in range(8, 24): dab(x, y)
    elif kind == 'zebraH':  # stripes run along the walking direction (vertical bars)
        for x in range(N):
            if x % 8 in (2, 3, 4, 5):
                for y in range(N): dab(x, y)
    elif kind == 'zebraV':
        for y in range(N):
            if y % 8 in (2, 3, 4, 5):
                for x in range(N): dab(x, y)
    return im


for k in ('lineH', 'lineV', 'zebraH', 'zebraV'): put(f'wangv-mark-{k}', paint(k, 130 + len(k)))

G, G_D, G_L, G_H = hx('#5d6b47'), hx('#515e3e'), hx('#687651'), hx('#76845b')


def grass(seed, flowers=None):
    r = random.Random(seed); im, px = tile(G)
    for _ in range(40):  # darker clumps
        x, y = r.randrange(N), r.randrange(N); px[x, y] = G_D
        if r.random() < 0.5: px[x, (y + 1) % N] = G_D
    for _ in range(26):  # blades catching the light: a light pixel over a dark one
        x, y = r.randrange(N), r.randrange(N); px[x, y] = G_L; px[x, (y + 1) % N] = G_D
    for _ in range(6):
        x, y = r.randrange(N), r.randrange(N); px[x, y] = G_H
    for _ in range(flowers[1] if flowers else 0):
        x, y = r.randrange(1, N - 1), r.randrange(1, N - 1); c = r.choice(flowers[0])
        px[x, y] = c; px[x + 1, y] = c; px[x, y + 1] = G_D
    return im


for i in range(4): put(f'wangv-grass-{i}', grass(100 + i))
put('wangv-flowers-0', grass(110, ([hx('#c9c2d6'), hx('#d9cf8f'), hx('#b68fae')], 9)))
put('wangv-flowers-1', grass(111, ([hx('#d9cf8f'), hx('#e0dcd2'), hx('#c58a7a')], 9)))


def dust(seed):
    """Polvo de ladrillo: the red brick dust of BA plaza paths, raked, with pebbles."""
    r = random.Random(seed); im, px = tile(hx('#a3654f'))
    for y in range(N):
        for x in range(N):
            v = r.random()
            if v < 0.08: px[x, y] = hx('#93593f')
            elif v < 0.13: px[x, y] = hx('#b0735c')
            elif v < 0.14: px[x, y] = hx('#c6a089')
    return im


put('wangv-path-ladrillo', dust(120))
print('paint/grass ok')
