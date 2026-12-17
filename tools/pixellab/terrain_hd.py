"""HD (32px per tile) terrain painted procedurally in the anchor's muted palette (omute_11), like ground_hd.py:
water of every kind with its shores, beach sand, Copacabana calcadao, brick plazas, the ciclovia marks, the Costa
Verde cliffs, Moon and Mars regolith and craters, the railway, patios and azotea tar patches.
Big materials are several cells wide (seamless, sampled per cell by render/hdGround.ts) so they don't repeat.
Writes src/art/hd/wangv-*.png. Run: python tools/pixellab/terrain_hd.py"""
import math, os, random
from PIL import Image

OUT = os.environ.get('OUT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'art', 'hd')
N = 32
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
CLEAR = (0, 0, 0, 0)


def put(name, im):
    im.save(os.path.join(OUT, name + '.png'))


def mixc(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3)) + (255,)


def vnoise(size, cells, seed):
    """Seamless value noise in 0..1 (grid wraps)."""
    r = random.Random(seed); g = [[r.random() for _ in range(cells)] for _ in range(cells)]
    s = size / cells; out = [[0.0] * size for _ in range(size)]
    for y in range(size):
        for x in range(size):
            fx, fy = x / s, y / s; x0, y0 = int(fx) % cells, int(fy) % cells; x1, y1 = (x0 + 1) % cells, (y0 + 1) % cells
            tx, ty = fx - int(fx), fy - int(fy); tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty)
            a = g[y0][x0] + (g[y0][x1] - g[y0][x0]) * tx; b = g[y1][x0] + (g[y1][x1] - g[y1][x0]) * tx
            out[y][x] = a + (b - a) * ty
    return out


def fbm(size, seed, octs=((4, 0.6), (8, 0.3), (16, 0.1))):
    ns = [(vnoise(size, c, seed + i * 17), w) for i, (c, w) in enumerate(octs)]
    return [[sum(n[y][x] * w for n, w in ns) for x in range(size)] for y in range(size)]


BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def dith(v, x, y):
    """Stochastic dither of a 0..1 fraction: scattered pixels at a pool's rim, solid inside (no grid pattern)."""
    h = ((x * 374761393 + y * 668265263) ^ (x * 2246822519)) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    return v * 1.6 > ((h ^ (h >> 16)) & 0xffff) / 65535


# --- water --------------------------------------------------------------------------------------------------
# (base, dark, light, glint, foam). Plata/muddy: the 'color leon' of the river; river: the murky Riachuelo /
# Dock / Mapocho silt; lake: the Palermo / Nordelta / Delta lakes; sea: Atlantic and Caribbean; pacific: deeper.
WATER = {
    'plata': ('#7f6449', '#715841', '#8f7457', '#ad9576', '#d6cbb5'),
    'muddy': ('#6c533e', '#604936', '#7b614a', '#9a8064', '#c9b99c'),
    'river': ('#4e534b', '#444942', '#5b6057', '#7a7e72', '#c2bfb2'),
    'lake': ('#4a6670', '#415b65', '#56737c', '#86a1a4', '#d9ddd5'),
    'sea': ('#3f6582', '#375a76', '#4b7290', '#93b3c3', '#e3e5dd'),
    'pacific': ('#34526c', '#2d4860', '#3e5f7b', '#7f9cb2', '#d9ddd8'),
}
WS = 256  # water textures: 8x8 cells


def water(kind, seed):
    base, dark, light, glint, _ = (hx(c) for c in WATER[kind])
    mid_d, mid_l = mixc(base, dark, 0.4), mixc(base, light, 0.35)
    r = random.Random(seed)
    im = Image.new('RGBA', (WS, WS), base); px = im.load()
    n = fbm(WS, seed)
    # Broad, flat tonal pools (crisp edges, no dither): deeper water and lighter sheens.
    for y in range(WS):
        for x in range(WS):
            v = n[y][x]
            if v < 0.38: px[x, y] = mid_d
            elif v > 0.66: px[x, y] = mid_l
    # Wavelets: a light crest whose ends dip into a darker trough, denser where the water is lighter.
    for _ in range(int(WS * WS / 90)):
        x, y = r.randrange(WS), r.randrange(WS)
        if r.random() > 0.3 + n[y][x] * 0.9: continue
        ln = r.choice([3, 4, 4, 5, 6, 6, 8])
        for k in range(ln): px[(x + k) % WS, y] = light
        px[(x - 1) % WS, (y + 1) % WS] = dark; px[(x + ln) % WS, (y + 1) % WS] = dark
        for k in range(ln): px[(x + k) % WS, (y + 1) % WS] = mid_d if px[(x + k) % WS, (y + 1) % WS] != light else light
        if r.random() < 0.15:  # sun glint on the crest
            gx = (x + ln // 2) % WS; px[gx, y] = glint
            if ln > 5: px[(gx + 1) % WS, y] = glint
    return im


def foam(kind, seed, top=True):
    """Surf where the water meets a beach above it (mirrored when the beach is below): 128px strip, 4 cells."""
    base, dark, light, glint, fo = (hx(c) for c in WATER[kind])
    r = random.Random(seed); W = 128
    im = Image.new('RGBA', (W, N), CLEAR); px = im.load()
    for x in range(W):
        h = 4 + round(2.2 * math.sin(2 * math.pi * x / 32) + 1.2 * math.sin(2 * math.pi * x / 128 * 3 + 1))
        for y in range(h): px[x, y] = fo if y < h - 1 or r.random() < 0.6 else glint
        if r.random() < 0.3: px[x, h] = glint
        px[x, h + 1 if px[x, h][3] else h] = light  # a shadow line under the lace
        h2 = 13 + round(2 * math.sin(2 * math.pi * x / 64 + 2))
        if (x // 6) % 3 != 2: px[x, h2] = fo if (x // 3) % 2 else glint
        if (x // 5) % 4 == 1: px[x, h2 + 7 + round(math.sin(x / 9))] = light
    return im if top else im.transpose(Image.FLIP_TOP_BOTTOM)


def river_wall(top=True):
    """The concrete channel wall of a river bank: coping, the wall face, and its shadow on the water."""
    im = Image.new('RGBA', (N, N), CLEAR); px = im.load()
    cop, cop_l, face, face_d, joint, shade = hx('#b4ada2'), hx('#c9c2b6'), hx('#8f897f'), hx('#7f7a71'), hx('#6c675f'), hx('#3e423c')
    rows = [cop_l, cop, cop, cop, joint, face, face, face, face_d, face_d, shade, shade] if top else [shade, face_d, face, face, face, face, joint, cop, cop, cop, cop_l, cop]
    y0 = 0 if top else N - len(rows)
    for j, c in enumerate(rows):
        for x in range(N):
            cc = c
            if c in (face, face_d) and x % 16 == 15: cc = joint
            if c == cop and x % 16 == 0: cc = joint
            px[x, y0 + j] = cc
    if top:  # streaks of damp under the coping
        for x in (3, 4, 19, 27):
            for y in range(6, 9): px[x, y] = face_d
    return im


G, G_D, G_L = hx('#5d6b47'), hx('#515e3e'), hx('#687651')
MUD, MUD_D = hx('#6b5a45'), hx('#56493a')


def lake_bank(side):
    """A grassy lake shore: a muddy rim and the shadow of the bank on the water (side N/S/E/W), or an outer corner
    rounded with grass (cNW...)."""
    im = Image.new('RGBA', (N, N), CLEAR); px = im.load()
    r = random.Random(hash(side) & 0xffff)
    def setp(x, y, c):
        if 0 <= x < N and 0 <= y < N: px[x, y] = c
    if side in 'NSEW':
        for i in range(N):
            wob = 1 if (i * 7 + 3) % 11 < 3 else 0
            for d, c in enumerate([MUD_D, MUD] + ([MUD] if wob else []) + [hx('#3b5058')] * (2 if side == 'N' else 0)):
                if side == 'N': setp(i, d, c)
                elif side == 'S': setp(i, N - 1 - d, c)
                elif side == 'W': setp(d, i, c)
                else: setp(N - 1 - d, i, c)
        for _ in range(4):  # reeds poking up on the rim
            i = r.randrange(2, N - 2)
            if side == 'N': setp(i, 2, G_D); setp(i, 3, G_D)
            elif side == 'S': setp(i, N - 3, G_L); setp(i, N - 4, G_D)
    else:
        cx = 0 if 'W' in side else N - 1; cy = 0 if 'N' in side else N - 1
        R = 13
        for y in range(N):
            for x in range(N):
                d = math.hypot(x - cx, y - cy)
                # Inside the quarter disc of radius R measured from the corner, flip: grass outside the arc.
                ax, ay = abs(x - cx), abs(y - cy)
                if ax < R and ay < R:
                    dd = math.hypot(R - ax, R - ay)
                    if dd > R: px[x, y] = G if (x * 3 + y) % 7 else G_D
                    elif dd > R - 1.5: px[x, y] = MUD_D
                    elif dd > R - 3: px[x, y] = MUD
    return im


# --- sand, calcadao, brick, cliffs ------------------------------------------------------------------------------
SAND, SAND_D, SAND_L, SAND_X = hx('#c9b48e'), hx('#b9a37d'), hx('#d6c3a0'), hx('#a8916b')


def sand(seed):
    S = 128; r = random.Random(seed); im = Image.new('RGBA', (S, S), SAND); px = im.load(); n = fbm(S, seed, ((4, 0.7), (16, 0.3)))
    for y in range(S):
        for x in range(S):
            v = n[y][x]
            if v < 0.4 and dith((0.4 - v) * 3, x, y): px[x, y] = SAND_D
            elif v > 0.63 and dith((v - 0.63) * 3, x, y): px[x, y] = SAND_L
            elif r.random() < 0.025: px[x, y] = r.choice([SAND_X, SAND_L, SAND_D])
    for _ in range(10):  # wind ripples
        x, y = r.randrange(S), r.randrange(S)
        for k in range(r.randrange(6, 14)): px[(x + k) % S, (y + (k // 5)) % S] = SAND_D
    for _ in range(6):  # shells and pebbles
        x, y = r.randrange(S), r.randrange(S); px[x, y] = hx('#e6ddcb'); px[(x + 1) % S, y] = hx('#cfc3ad'); px[x, (y + 1) % S] = SAND_X
    for _ in range(3):  # a line of footprints
        x, y = r.randrange(S), r.randrange(S)
        for k in range(5):
            fx, fy = (x + k * 6) % S, (y + (k % 2) * 4) % S
            for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1), (2, 1)): px[(fx + dx) % S, (fy + dy) % S] = SAND_X
    return im


def sand_wet():
    """The wet strip of a beach where the water is below it."""
    im = Image.new('RGBA', (N, N), CLEAR); px = im.load(); wet, wet_d = hx('#a6926f'), hx('#978262')
    for x in range(N):
        h = 9 + round(1.5 * math.sin(2 * math.pi * x / 32))
        for y in range(N - h, N): px[x, y] = wet_d if y > N - 4 or (x + y) % 9 == 0 else wet
        px[x, N - h - 1] = hx('#b9a37d')
    return im


def calcadao():
    """Copacabana's pedra portuguesa: black basalt and white limestone setts in waves along the beach."""
    S = 64; r = random.Random(5); im = Image.new('RGBA', (S, S)); px = im.load()
    blk, blk2, wht, wht2, grout = hx('#34313a'), hx('#3e3b44'), hx('#ddd7cb'), hx('#cfc8bb'), hx('#9d978e')
    for y in range(S):
        for x in range(S):
            off = 6 * math.sin(2 * math.pi * x / 64)
            band = math.floor((y + off + 64) / 8) % 2
            px[x, y] = blk if band else wht
    # The setts: an irregular 3-4px grid of stones with thin grout and a lit edge.
    for y in range(S):
        for x in range(S):
            gx, gy = (x + (y // 4) * 2) % 4, y % 4
            if gx == 3 or gy == 3:
                c = px[x, y]; px[x, y] = hx('#55515a') if c in (blk, blk2) else grout
            elif r.random() < 0.12:
                c = px[x, y]; px[x, y] = blk2 if c == blk else wht2 if c == wht else c
    return im


def brick(seed):
    """Brick paving (stretcher bond, 16x8 HD px bricks): Cartagena / Bogota plazas, Puerto Madero docks."""
    S = 128; r = random.Random(seed); im = Image.new('RGBA', (S, S)); px = im.load()
    mortar, mortar_d = hx('#8c7466'), hx('#7a6457')
    tones = [hx('#a35f48'), hx('#9a5843'), hx('#a8664d'), hx('#94543f'), hx('#ad6b52')]
    for row in range(S // 8):
        off = 8 if row % 2 else 0
        for col in range(S // 16 + 1):
            t = r.choice(tones); worn = r.random() < 0.12
            for j in range(8):
                for i in range(16):
                    x, y = (col * 16 + off + i) % S, row * 8 + j
                    if j == 7 or i == 15: c = mortar_d if j == 7 else mortar
                    elif j == 0: c = mixc(t, hx('#c58a70'), 0.35)
                    elif j == 6: c = mixc(t, hx('#6e3a2c'), 0.3)
                    else: c = t
                    if worn and 0 < j < 6 and r.random() < 0.3: c = mixc(c, hx('#9a8a80'), 0.4)
                    elif r.random() < 0.04: c = mixc(c, hx('#6e3a2c'), 0.25)
                    px[x, y] = c
    return im


def cliff(seed):
    """Costa Verde (Lima): a crumbly conglomerate of sand and rounded river stones, in wavy strata."""
    S = 128; r = random.Random(seed); base, dark, sand_, line = hx('#86705a'), hx('#6f5c49'), hx('#a48c6d'), hx('#5d4d3e')
    im = Image.new('RGBA', (S, S), base); px = im.load(); n = fbm(S, seed, ((4, 0.6), (8, 0.4)))
    for y in range(S):
        for x in range(S):
            m = (y + 5 * math.sin(2 * math.pi * x / 128) + 2 * math.sin(2 * math.pi * x / 32) + 64) % 26
            if m < 2 and r.random() < 0.85: px[x, y] = sand_
            elif 2 <= m < 3.2: px[x, y] = line
            elif n[y][x] < 0.42 and dith((0.42 - n[y][x]) * 3, x, y): px[x, y] = dark
    for _ in range(140):  # cobbles in the matrix
        x, y = r.randrange(S), r.randrange(S); w = r.choice([2, 3, 3, 4]); h = w - 1
        t = r.choice([hx('#9a948c'), hx('#a9a29a'), hx('#8a847e'), hx('#b4a68f')])
        for j in range(h):
            for i in range(w):
                if (i in (0, w - 1)) and (j in (0, h - 1)) and w > 2: continue
                px[(x + i) % S, (y + j) % S] = mixc(t, hx('#ffffff'), 0.25) if j == 0 else t
        px[(x + 1) % S, (y + h) % S] = line
    for _ in range(10):  # erosion gullies
        x, y = r.randrange(S), r.randrange(S)
        for k in range(r.randrange(8, 20)): px[x % S, (y + k) % S] = line; px[(x + 1) % S, (y + k) % S] = dark
    return im


def cliff_top():
    """Edge of the Malecon above the cliff: a grass lip and its white railing."""
    im = Image.new('RGBA', (N, N), CLEAR); px = im.load(); rail, rail_d = hx('#e6e1d6'), hx('#a8a39a')
    for x in range(N):
        for y in range(7): px[x, y] = G if (x + y * 3) % 5 else G_D
        px[x, 7] = G_D; px[x, 8] = hx('#5d4d3e')
        px[x, 1] = rail; px[x, 2] = rail_d
        if x % 8 in (2, 3):
            for y in range(1, 6): px[x, y] = rail if x % 8 == 2 else rail_d
    return im


def cliff_foot():
    """Rubble at the foot of the cliff."""
    r = random.Random(9); im = Image.new('RGBA', (N, N), CLEAR); px = im.load()
    for x in range(N):
        for y in range(20, N): px[x, y] = hx('#7d776f') if (x * 5 + y * 3) % 7 else hx('#6a655e')
    for _ in range(14):
        x, y = r.randrange(N), r.randrange(17, N - 2); w = r.choice([3, 4, 5]); t = r.choice([hx('#a19b92'), hx('#8f8a82'), hx('#b2aca2')])
        for j in range(3):
            for i in range(w):
                if 0 <= x + i < N: px[x + i, y + j] = hx('#c3bdb3') if j == 0 else t if j == 1 else hx('#5f5a54')
    return im


# --- Moon and Mars --------------------------------------------------------------------------------------------
SPACE = {  # base, dark, light, pit, deep
    'luna': ('#8a8690', '#7a7680', '#9c98a1', '#5e5a66', '#4a4652'),
    'marte': ('#a8694a', '#955b40', '#b97b5a', '#7b4433', '#5f3427'),
}


def regolith(body, seed):
    S = 128; base, dark, light, pit, deep = (hx(c) for c in SPACE[body]); r = random.Random(seed)
    im = Image.new('RGBA', (S, S), base); px = im.load(); n = fbm(S, seed)
    for y in range(S):
        for x in range(S):
            v = n[y][x]
            if v < 0.42 and dith((0.42 - v) * 3.5, x, y): px[x, y] = dark
            elif v > 0.62 and dith((v - 0.62) * 3, x, y): px[x, y] = light
            elif r.random() < 0.03: px[x, y] = r.choice([dark, light, pit])
    for _ in range(14):  # small craterlets: a lit rim on top, a shaded bowl
        cx, cy, R = r.randrange(S), r.randrange(S), r.choice([2, 3, 3, 4, 5])
        for j in range(-R - 1, R + 2):
            for i in range(-R - 1, R + 2):
                d = math.hypot(i, j * 1.2)
                x, y = (cx + i) % S, (cy + j) % S
                if d < R - 0.5: px[x, y] = dark if j < 0 else pit if d < R - 1.5 else dark
                elif d < R + 0.7: px[x, y] = light if j <= 0 else base
    for _ in range(26):  # pebbles with a shadow
        x, y = r.randrange(S), r.randrange(S); px[x, y] = light; px[(x + 1) % S, y] = light; px[(x + 1) % S, (y + 1) % S] = deep
    return im


def crater(body, seed):
    """The floor of a big crater (64px, 2x2 cells): dark, with dust and rocks."""
    S = 64; base, dark, light, pit, deep = (hx(c) for c in SPACE[body]); r = random.Random(seed)
    im = Image.new('RGBA', (S, S), pit); px = im.load(); n = fbm(S, seed, ((4, 0.7), (8, 0.3)))
    for y in range(S):
        for x in range(S):
            if n[y][x] < 0.45 and dith((0.45 - n[y][x]) * 3, x, y): px[x, y] = deep
            elif r.random() < 0.02: px[x, y] = dark
    for _ in range(8):
        x, y = r.randrange(S), r.randrange(S); px[x, y] = dark; px[(x + 1) % S, y] = dark; px[x, (y + 1) % S] = deep
    return im


def crater_rim(body, side):
    """The crater's edge on side N/W (lit rim, then the drop into shadow) or S/E (the far slope catching light)."""
    base, dark, light, pit, deep = (hx(c) for c in SPACE[body])
    im = Image.new('RGBA', (N, N), CLEAR); px = im.load()
    rows = [light, light, mixc(light, base, 0.5), base, dark, deep, deep, deep, mixc(deep, pit, 0.5)] if side in 'NW' else [dark, base, base, mixc(base, light, 0.4), base, base]
    for d, c in enumerate(rows):
        for i in range(N):
            wob = (i * 5 + d) % 13 == 0
            cc = mixc(c, deep, 0.3) if wob else c
            if side == 'N': px[i, d] = cc
            elif side == 'W': px[d, i] = cc
            elif side == 'S': px[i, N - len(rows) + d] = cc
            else: px[N - len(rows) + d, i] = cc
    return im


# --- railway ----------------------------------------------------------------------------------------------------
BAL, BAL_D, BAL_L = hx('#7b7670'), hx('#6a6560'), hx('#8f8a83')


def ballast(seed):
    r = random.Random(seed); im = Image.new('RGBA', (N, N), BAL); px = im.load()
    for y in range(N):
        for x in range(N):
            v = r.random()
            if v < 0.18: px[x, y] = BAL_D
            elif v < 0.3: px[x, y] = BAL_L
            elif v < 0.32: px[x, y] = hx('#7d6a58')  # rust from the rails
    return im


def track(seed):
    """Ballast, hardwood sleepers every 8 HD px and two rails running north-south."""
    im = ballast(seed); px = im.load(); wood, wood_d, wood_l = hx('#5e4a3a'), hx('#4b3a2e'), hx('#6f5946')
    for j in range(0, N, 8):
        for i in range(2, N - 2):
            px[i, j + 1] = wood_l; px[i, j + 2] = wood; px[i, j + 3] = wood_d
            if i % 9 == 4: px[i, j + 2] = wood_d
    for rx in (6, 24):
        for y in range(N):
            px[rx - 1, y] = hx('#4f4a48'); px[rx, y] = hx('#c9c6c2'); px[rx + 1, y] = hx('#8d8985'); px[rx + 2, y] = hx('#3f3b3a')
            if y % 8 in (1, 2, 3): px[rx - 2, y] = hx('#3f3b3a'); px[rx + 3, y] = hx('#3f3b3a')  # tie plates
    return im


def rail_fence(east):
    """The wire fence along the railway: posts every 8 HD px and two wires."""
    im = Image.new('RGBA', (N, N), CLEAR); px = im.load(); x0 = N - 4 if east else 0
    for y in range(N):
        px[x0 + 1, y] = hx('#8f8b88'); px[x0 + 2, y] = hx('#5a5655')
        if y % 8 in (0, 1, 2, 3): px[x0, y] = hx('#c9c5be'); px[x0 + 3, y] = hx('#45413f')
    return im


def crossing_rails():
    """A paso a nivel: the two rails set flush in the asphalt (transparent elsewhere)."""
    im = Image.new('RGBA', (N, N), CLEAR); px = im.load()
    for rx in (6, 22):
        for y in range(N):
            px[rx, y] = hx('#3a3638'); px[rx + 1, y] = hx('#bdb9b4'); px[rx + 2, y] = hx('#7f7b78'); px[rx + 3, y] = hx('#3a3638')
    return im


def barrier():
    """Paso a nivel barrier (HD px, 16x44): post with its red light and the white cruz de San Andres, the red and white
    boom raised beside it. Foot at (4, 43)."""
    W, H = 16, 44; im = Image.new('RGBA', (W, H), CLEAR); px = im.load()
    def s(x, y, c):
        if 0 <= x < W and 0 <= y < H: px[x, y] = c
    for y in range(9, H - 1): s(3, y, hx('#2e2a33')); s(4, y, hx('#4a4555')); s(5, y, hx('#2e2a33'))
    s(2, 24, hx('#c8443a')); s(1, 24, hx('#e06a5c')); s(2, 25, hx('#8a2e26'))
    for i in range(10):  # cruz de San Andres
        for x, c in ((-1 + i, hx('#f3efe6')), (9 - i, hx('#f3efe6'))):
            s(x, 4 + i, c); s(x, 5 + i, hx('#c8443a') if i in (0, 9) else hx('#b8b2a6'))
    s(4, 9, hx('#2e2a33'))
    for y in range(28, 34):  # counterweight and the raised boom
        for x in range(5, 11): s(x, y, hx('#5b5866') if y > 28 else hx('#6b6876'))
    for j in range(40):
        y = 30 - j
        if y < 0: break
        c = hx('#f3efe6') if (j // 5) % 2 else hx('#c8443a')
        s(8, y, c); s(9, y, mixc(c, hx('#000000'), 0.25))
    for x in range(0, 9): s(x, H - 1, (0, 0, 0, 70))
    return im


# --- the ciclovia and curbs -------------------------------------------------------------------------------------
def bike_mark():
    """The white bicycle painted on the ciclovia (transparent tile, worn)."""
    r = random.Random(3); im = Image.new('RGBA', (N, N), CLEAR); px = im.load(); P, Pw = hx('#d6d1c3'), hx('#b9b4a8')
    def dab(x, y):
        if r.random() > 0.08: px[x, y] = Pw if r.random() < 0.2 else P
    for cx in (9, 22):  # wheels
        for a in range(48):
            t = a / 48 * 2 * math.pi; dab(round(cx + 4.5 * math.cos(t)), round(16 + 4.5 * math.sin(t)))
    for x, y in [(9, 16), (10, 15), (11, 14), (12, 13), (13, 12), (14, 12), (15, 12), (16, 12), (17, 12), (18, 12), (19, 13), (20, 14), (21, 15), (22, 16),
                 (13, 13), (14, 14), (15, 15), (16, 16), (16, 15), (17, 14), (18, 13), (12, 11), (12, 10), (11, 10), (13, 10), (19, 11), (19, 10), (20, 10)]:
        dab(x, y)
    return im


def cone():
    """An orange traffic cone splitting two ciclovia lanes (transparent tile)."""
    im = Image.new('RGBA', (N, N), CLEAR); px = im.load(); o, od, w = hx('#d9803c'), hx('#b4632d'), hx('#eee8dc')
    for y in range(6, 22):
        half = 1 + (y - 6) // 3
        for x in range(16 - half, 16 + half):
            c = w if 12 <= y <= 14 else o
            px[x, y] = mixc(c, hx('#000000'), 0.18) if x >= 16 + half - 2 else c
    for y in range(22, 25):
        for x in range(8, 24): px[x, y] = od if y < 24 else hx('#2e2a33')
    for x in range(9, 25): px[x, 25] = (0, 0, 0, 60)
    return im


def curb(side):
    """The curb where a city pavement meets the street (same colours as the HD wang-street set)."""
    im = Image.new('RGBA', (N, N), CLEAR); px = im.load(); CL, C, SH = hx('#e2dbd0'), hx('#c9c2b6'), hx('#8a857d')
    rows = [SH, CL, C, C] if side == 'N' else [C, C, CL, SH]
    y0 = 0 if side == 'N' else N - len(rows)
    for j, c in enumerate(rows):
        for x in range(N): px[x, y0 + j] = c
    return im


def edge_line(side):
    """A thin dark joint where the ciclovia meets the vereda."""
    im = Image.new('RGBA', (N, N), CLEAR); px = im.load()
    for x in range(N):
        px[x, 0 if side == 'N' else N - 1] = hx('#454145'); px[x, 1 if side == 'N' else N - 2] = hx('#c9c2b6')
    return im


# --- filler, patios, azotea ---------------------------------------------------------------------------------------
def filler(seed):
    """Dark parkland under backdrops and around the city's edge (64px)."""
    S = 64; r = random.Random(seed); b, d, l = hx('#46553a'), hx('#3d4a33'), hx('#516142')
    im = Image.new('RGBA', (S, S), b); px = im.load(); n = fbm(S, seed, ((4, 0.7), (8, 0.3)))
    for y in range(S):
        for x in range(S):
            if n[y][x] < 0.45 and dith((0.45 - n[y][x]) * 3, x, y): px[x, y] = d
            elif r.random() < 0.05: px[x, y] = l; px[x, (y + 1) % S] = d
    return im


def patio(kind):
    """Patio floors of casas chorizo (32px, tileable): the black and white damero, red baldosas, calcareo."""
    im = Image.new('RGBA', (N, N)); px = im.load(); r = random.Random(len(kind))
    for y in range(N):
        for x in range(N):
            if kind == 'damero':
                c = hx('#d9d3c6') if ((x // 4) + (y // 4)) % 2 else hx('#3d3a40')
                if x % 4 == 3 or y % 4 == 3: c = mixc(c, hx('#8a857d'), 0.5)
            elif kind == 'rojo':
                c = hx('#b46a50') if x % 8 != 7 and y % 8 != 7 else hx('#93533e')
                if x % 8 == 0 or y % 8 == 0: c = mixc(c, hx('#d08a6e'), 0.5)
            else:
                c = hx('#d5cdbd') if x % 10 not in (9,) and y % 10 not in (9,) else hx('#aaa294')
                if (x % 10 in (4, 5)) and (y % 10 in (4, 5)): c = hx('#9a7f6a')
            if r.random() < 0.03: c = mixc(c, hx('#6f6a62'), 0.25)
            px[x, y] = c
    return im


def maceta(seed):
    """A clay pot with a geranium (HD px 10x12), for the patio's sunny side."""
    r = random.Random(seed); im = Image.new('RGBA', (10, 12), CLEAR); px = im.load()
    flower = [hx('#c8443a'), hx('#d9607e'), hx('#e4e0d4')][seed % 3]
    for y in range(7, 12):
        for x in range(2 + (y - 7) // 3, 8 - (y - 7) // 3): px[x, y] = hx('#b05a3c') if x < 6 else hx('#8a3e2e')
    for x in range(1, 9): px[x, 7] = hx('#c87a5a')
    for _ in range(26):
        x, y = r.randrange(0, 10), r.randrange(0, 7); px[x, y] = r.choice([hx('#557f40'), hx('#3c6338'), hx('#6b8f4c')])
    for _ in range(5):
        x, y = r.randrange(1, 9), r.randrange(0, 4); px[x, y] = flower
    return im


def parra():
    """A grapevine on its wires over the patio (HD px 20x24): leaves in three greens and bunches of black grapes."""
    r = random.Random(77); W, H = 20, 24; im = Image.new('RGBA', (W, H), CLEAR); px = im.load()
    for y in range(H):
        for x in range(W):
            e = min(y, H - 1 - y)
            n = r.random()
            if n < 0.18 + (0.3 if e < 2 else 0): continue
            px[x, y] = hx('#8fae55') if n < 0.42 else hx('#5f8a45') if n < 0.8 else hx('#41663a')
    for gx, gy in ((4, 12), (12, 18), (8, 6), (15, 9)):
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1), (0, 2), (1, 2), (2, 1)): px[gx + dx, gy + dy] = hx('#5e4a7e') if (dx + dy) % 2 else hx('#7f68a6')
    for x in range(W): px[x, 3] = hx('#6b6670') if x % 5 else px[x, 3]
    return im


# --- era ground: robots and espacio ------------------------------------------------------------------------------
def charge_post():
    """Robot charging post by a lamp (HD px 10x18, bottom-anchored): a slim graphite bollard, a lit cyan screen with a
    white bolt, green status LEDs, the cable socket and its concrete footing."""
    W, H = 10, 18; im = Image.new('RGBA', (W, H), CLEAR); px = im.load()
    body, body_l, body_d, edge = hx('#4f4b57'), hx('#625e6b'), hx('#3a3742'), hx('#2a2731')
    for y in range(0, 15):
        x0, x1 = (2, 8) if y > 8 else (1, 9)
        for x in range(x0, x1): px[x, y] = body_l if x == x0 else body_d if x == x1 - 1 else body
        px[x0 - 1, y] = edge; px[x1, y] = edge
    for x in range(1, 9): px[x, 0] = edge
    for x in range(2, 8): px[x, 1] = hx('#76727f')
    for y in range(3, 7):  # screen
        for x in range(2, 8): px[x, y] = hx('#7cc6d8') if y < 6 else hx('#5aa3b8')
    for x, y in ((5, 3), (4, 4), (5, 4), (4, 5)): px[x, y] = hx('#f4f1e6')
    px[3, 8] = hx('#8fd06a'); px[6, 8] = hx('#8fd06a')
    px[4, 11] = hx('#1f1d24'); px[5, 11] = hx('#1f1d24')  # socket
    for y in range(15, 18):
        for x in range(0, 10): px[x, y] = hx('#a8a39a') if y == 15 else hx('#8d8880') if y == 16 else (0, 0, 0, 60)
    return im


def climber():
    """A space-elevator climber pod riding the tether (HD px 16x9): white hull, a band of lit windows."""
    W, H = 16, 9; im = Image.new('RGBA', (W, H), CLEAR); px = im.load()
    for y in range(H):
        for x in range(W):
            if (x in (0, W - 1)) and (y in (0, H - 1)): continue
            e = x == 0 or x == W - 1 or y == 0 or y == H - 1
            px[x, y] = hx('#2e2a33') if e else hx('#ebe6dc') if y < 3 else hx('#c9c3b8') if y > 5 else hx('#dcd6cb')
    for x in range(2, W - 2, 3): px[x, 4] = hx('#7cc6d8'); px[x + 1, 4] = hx('#5aa3b8')
    return im


def tether_base():
    """Ground station of the space elevator from above (HD px 46x26): a ringed concrete pad, a lit glass collar."""
    W, H = 46, 26; im = Image.new('RGBA', (W, H), CLEAR); px = im.load(); rx, ry = 22.5, 12.5
    for y in range(H):
        for x in range(W):
            d = math.hypot((x - 22.5) / rx, (y - 12.5) / ry)
            if d > 1: continue
            if d > 0.9: c = hx('#2e2a33')
            elif d > 0.62:
                c = hx('#e2ddd2') if y < 12 else hx('#b9b2aa')
                if abs(math.atan2(y - 12.5, x - 22.5) * 4 / math.pi % 1) < 0.08: c = hx('#8d8794')
            elif d > 0.42: c = hx('#5b5866')
            elif d > 0.24: c = hx('#7cc6d8') if y < 13 else hx('#5aa3b8')
            else: c = hx('#f4f1e6')
            px[x, y] = c
    return im


def tether():
    """The space elevator's ribbon (HD px 14x32, repeats down): a bundle of white strands, a cyan glint, bands."""
    W, H = 14, 32; im = Image.new('RGBA', (W, H), CLEAR); px = im.load()
    cols = [hx('#2e2a33'), hx('#b8b0b4'), hx('#d9d3cc'), hx('#f4f1e6'), hx('#fbf8f1'), hx('#e9e3d9'), hx('#d9d3cc'),
            hx('#c9c3bb'), hx('#9fd2df'), hx('#7cb7c9'), hx('#b8b0b4'), hx('#9a939a'), hx('#6f6a73'), hx('#2e2a33')]
    for y in range(H):
        for x in range(W): px[x, y] = cols[x]
    for y in (12, 13):
        for x in range(1, W - 1): px[x, y] = hx('#8d8794') if y == 12 else hx('#6f6a73')
    return im


def cazuela():
    """A tree pit on the vereda (HD px 20x12): a worn brick and cement rim, dark soil, a few fallen leaves."""
    r = random.Random(31); W, H = 20, 12; im = Image.new('RGBA', (W, H), CLEAR); px = im.load()
    for y in range(H):
        for x in range(W):
            e = min(x, W - 1 - x, y, H - 1 - y)
            if e == 0: c = hx('#8a857d') if y < H - 1 else hx('#6f6a63')
            elif e == 1: c = hx('#a8a197') if y < 3 else hx('#958e84')
            else:
                c = hx('#4a3a2e') if r.random() < 0.7 else hx('#3d3027') if r.random() < 0.6 else hx('#5a4836')
                if y == 2: c = hx('#33281f')
            px[x, y] = c
    for x, y, c in ((6, 5, hx('#9c9a66')), (7, 5, hx('#8b7a4a')), (13, 7, hx('#a88a52')), (11, 4, hx('#6b8f4c'))): px[x, y] = c
    return im


def tar(seed):
    """A tar patch over an old leak on a flat azotea (HD px, ~20x8): black bitumen with a dull sheen."""
    r = random.Random(seed); W, H = r.choice([(18, 6), (22, 7), (14, 8)]); im = Image.new('RGBA', (W, H), CLEAR); px = im.load()
    for y in range(H):
        for x in range(W):
            e = min(x, W - 1 - x, y, H - 1 - y)
            if e == 0 and r.random() < 0.45: continue
            px[x, y] = hx('#2f2c30') if e else hx('#3c393d')
            if e and y == 1 and r.random() < 0.5: px[x, y] = hx('#4d4a52')
    return im


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for i, k in enumerate(WATER):
        put(f'wangv-water-{k}', water(k, 200 + i))
        put(f'wangv-wfoamN-{k}', foam(k, 220 + i, True)); put(f'wangv-wfoamS-{k}', foam(k, 220 + i, False))
    put('wangv-wwall-N', river_wall(True)); put('wangv-wwall-S', river_wall(False))
    for s in ('N', 'S', 'E', 'W', 'cNW', 'cNE', 'cSW', 'cSE'): put(f'wangv-wbank-{s}', lake_bank(s))
    print('water ok')
    put('wangv-sand', sand(300)); put('wangv-sand-wet', sand_wet()); put('wangv-calcadao', calcadao())
    put('wangv-brick', brick(310)); put('wangv-cliff', cliff(320)); put('wangv-cliff-top', cliff_top()); put('wangv-cliff-foot', cliff_foot())
    for i, b in enumerate(SPACE):
        put(f'wangv-regolith-{b}', regolith(b, 330 + i)); put(f'wangv-crater-{b}', crater(b, 340 + i))
        for s in 'NWSE': put(f'wangv-craterrim-{b}-{s}', crater_rim(b, s))
    print('sand/brick/cliff/space ok')
    put('wangv-rail-bed', ballast(400)); put('wangv-rail-track', track(401)); put('wangv-rail-fenceW', rail_fence(False)); put('wangv-rail-fenceE', rail_fence(True))
    put('wangv-rail-cross', crossing_rails()); put('wangv-rail-barrier', barrier())
    put('wangv-mark-bike', bike_mark()); put('wangv-mark-cone', cone())
    put('wangv-curb-N', curb('N')); put('wangv-curb-S', curb('S')); put('wangv-edge-N', edge_line('N')); put('wangv-edge-S', edge_line('S'))
    put('wangv-filler', filler(500))
    for k in ('damero', 'rojo', 'calcareo'): put(f'wangv-patio-{k}', patio(k))
    for i in range(3): put(f'wangv-patio-maceta{i}', maceta(i))
    for i in range(3): put(f'wangv-roof-tar{i}', tar(600 + i))
    put('wangv-patio-parra', parra())
    put('wangv-cazuela', cazuela())
    put('wangv-era-chargepost', charge_post()); put('wangv-era-climber', climber()); put('wangv-era-tetherbase', tether_base()); put('wangv-era-tether', tether())
    print('rail/marks/patio ok')
