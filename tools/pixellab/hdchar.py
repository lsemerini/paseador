"""Install HD characters as spritesheets in src/art/hd (frames share one canvas, feet on the bottom edge).

  python hdchar.py walker S0 Sa Sb N0 Na Nb E0 Ea Eb      (png paths: down/up/side x stand,stepA,stepB; side faces right)
  python hdchar.py dog BREED standA standB walkA walkB sniffA sniffB blink jump [--collar red|green]

Walker -> walker@WxH.png and employee-<i>@WxH.png (hoodie recoloured per EMPLOYEE_LOOKS).
Dog -> dog-<breed>-<c>@WxH.png for the 4 collar colours, and its collar point (world px, right-facing) in hd/meta.json.
"""
import colorsys, json, os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'art', 'hd')
META = os.path.join(OUT, 'meta.json')
hx = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
COLLARS = [hx('#c8443a'), hx('#7cb7e0'), hx('#f2c94c'), hx('#7aa556')]  # red celeste yellow grass (COLLAR_COLORS)


def load(paths):
    ims = []
    for p in paths:
        im = Image.open(p).convert('RGBA'); a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0); im.putalpha(a); ims.append(im)
    return ims


def sheet(ims, key):
    """Crop every frame to the union bbox (all frames come from same-size canvases), even sides, one row."""
    box = None
    for im in ims:
        b = im.getchannel('A').getbbox()
        box = b if box is None else (min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    fr = [im.crop(box) for im in ims]
    w, h = fr[0].size; W, H = w + w % 2, h + h % 2
    s = Image.new('RGBA', (W * len(fr), H))
    for k, f in enumerate(fr): s.paste(f, (k * W + (W - w), H - h))
    for f in os.listdir(OUT):
        if f.startswith(key + '@'): os.remove(os.path.join(OUT, f))
    s.save(os.path.join(OUT, f'{key}@{W}x{H}.png'))
    return s, box, (W, H), (W - w, H - h)


def recolour(im, test, target):
    """Pixels passing test() take the target hue/saturation, keeping their own lightness ramp."""
    im = im.copy(); px = im.load(); tr, tg, tb = [v / 255 for v in target]; th, tl, ts = colorsys.rgb_to_hls(tr, tg, tb)
    sel = [(x, y) for y in range(im.height) for x in range(im.width) if px[x, y][3] and test(px[x, y])]
    if not sel: return im
    mean = sum(colorsys.rgb_to_hls(*[v / 255 for v in px[p][:3]])[1] for p in sel) / len(sel)
    for p in sel:
        r, g, b, a = px[p]; _, l, _ = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
        nl = max(0.05, min(0.95, tl + (l - mean)))
        nr, ng, nb = colorsys.hls_to_rgb(th, nl, ts)
        px[p] = (round(nr * 255), round(ng * 255), round(nb * 255), a)
    return im


def hue_test(lo, hi, smin=0.45, lmin=0.12, lmax=0.85):
    def t(c):
        h, l, s = colorsys.rgb_to_hls(*[v / 255 for v in c[:3]])
        return (lo <= h * 360 <= hi or (lo > hi and (h * 360 >= lo or h * 360 <= hi))) and s >= smin and lmin <= l <= lmax
    return t


def meta():
    return json.load(open(META)) if os.path.exists(META) else {}


cmd = sys.argv[1]
if cmd == 'walker':
    ims = load(sys.argv[2:11])
    s, box, (W, H), _ = sheet(ims, 'walker')
    # Employees: hoodie (orange) in each look's colour (EMPLOYEE_LOOKS j: palette hexes, same order).
    looks = ['#7aa556', '#7cb7e0', '#a68ad0', '#f2c94c', '#c8443a', '#d98a8f', '#ec86a8', '#2b4170', '#d7a861', '#e08a3a', '#557f40', '#775fa6']
    hoodie = hue_test(12, 40, 0.5, 0.2, 0.8)
    for i, c in enumerate(looks):
        e = recolour(s, hoodie, hx(c))
        for f in os.listdir(OUT):
            if f.startswith(f'employee-{i}@'): os.remove(os.path.join(OUT, f))
        e.save(os.path.join(OUT, f'employee-{i}@{W}x{H}.png'))
    print('walker', (W, H))
elif cmd == 'dog':
    breed = sys.argv[2]; collar = 'red'
    rest = sys.argv[3:]
    if '--collar' in rest: i = rest.index('--collar'); collar = rest[i + 1]; del rest[i:i + 2]
    ims = load(rest[:8])
    test = hue_test(345, 10, 0.4, 0.2, 0.75) if collar == 'red' else hue_test(85, 160, 0.35, 0.15, 0.85)
    # Green collars: nothing else on a dog is green, so search the whole sprite (the head moves when sniffing).
    # A red collar (the mestizo pilot) sits on the neck: front half, above the belly.
    def collar_px(im):
        b = im.getchannel('A').getbbox(); px = im.load()
        ys = range(b[1], b[3]) if collar == 'green' else range(b[1], b[1] + (b[3] - b[1]) * 2 // 3)
        xs = range(b[0], b[2]) if collar == 'green' else range((b[0] + b[2]) // 2, b[2])
        return [(x, y) for y in ys for x in xs if px[x, y][3] and test(px[x, y])]
    sel = collar_px(ims[0])
    masked = [(im, set(collar_px(im))) for im in ims]
    s, box, (W, H), (ox, oy) = sheet(ims, f'dog-{breed}-0')
    for c, rgb in enumerate(COLLARS):
        # recolour only the collar pixels of each frame
        out = []
        for im, cp in masked:
            im2 = im.copy(); px = im2.load()
            if cp:
                sub = Image.new('RGBA', im.size); sp = sub.load()
                for p in cp: sp[p] = px[p]
                sub = recolour(sub, lambda q: q[3] > 0, rgb); sp = sub.load()
                for p in cp: px[p] = sp[p]
            out.append(im2)
        sheet(out, f'dog-{breed}-{c}')
    if sel:
        cx = sum(p[0] for p in sel) / len(sel) - box[0] + ox; cy = sum(p[1] for p in sel) / len(sel) - box[1] + oy
    else:
        cx, cy = W * 0.7, H * 0.35
    m = meta(); m[f'dog-{breed}'] = {'collar': [round(cx / 2, 1), round(cy / 2, 1)], 'size': [W // 2, H // 2]}
    json.dump(m, open(META, 'w'), indent=1, sort_keys=True)
    print('dog', breed, (W, H), 'collar px', len(sel), m[f'dog-{breed}'])
