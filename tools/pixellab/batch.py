"""
Batch art pipeline: generate -> trim -> AI resize to the current sprite size ->
quantize to the game palette -> pad back into the current frame (bottom-centred).

usage: python batch.py specs.json CUR_DIR OUT_DIR
  specs.json: [{"key": "palm", "desc": "...", "view": "low top-down", "seeds": [11, 23],
                "scale": 1.0}]   # scale: size relative to the current sprite (default 1)
  CUR_DIR: current textures exported as <key>.png (single frame)
  OUT_DIR: writes raw/, <key>_<seed>.png finals and review_<n>.png sheets
"""
import json, os, sys, time, math, base64, io, re, concurrent.futures as cf
sys.argv, ARGS = sys.argv[:1] + ['noop'], sys.argv[1:]
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'pl.py')).read())
from PIL import Image, ImageDraw

PAL = [tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) for h in sorted(set(re.findall(r"'(#[0-9a-fA-F]{6})'", open(os.path.expanduser('~/work/paseador/src/art/palette.ts')).read())))]
PALETTE_PNG = os.path.join(HERE, 'palette.png')
_near = {}


def near(c):
    if c not in _near:
        r, g, b = c
        _near[c] = min(PAL, key=lambda p: 2 * (p[0] - r) ** 2 + 4 * (p[1] - g) ** 2 + 3 * (p[2] - b) ** 2)
    return _near[c]


def quantize(im):
    im = im.convert('RGBA'); px = im.load()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            px[x, y] = (0, 0, 0, 0) if a < 128 else (*near((r, g, b)), 255)
    return im


def trim(im):
    bb = im.getbbox()
    return im.crop(bb) if bb else im


def png_b64(im):
    buf = io.BytesIO(); im.save(buf, 'PNG')
    return {"type": "base64", "base64": base64.b64encode(buf.getvalue()).decode(), "format": "png"}


def retry(fn, tries=60):
    for i in range(tries):
        try:
            return fn()
        except SystemExit:
            time.sleep(min(20, 4 + i * 2))  # 429: Tier 1 allows 8 concurrent jobs
        except Exception as e:  # network hiccup
            print('  err', str(e)[:80]); time.sleep(min(20, 4 + i * 2))
    raise RuntimeError('gave up')


def submit(spec, seed, gw, gh):
    body = {"description": spec['desc'], "image_size": {"width": gw, "height": gh},
            "view": spec.get('view', 'low top-down'), "outline": "single color outline",
            "shading": spec.get('shading', 'medium shading'), "detail": spec.get('detail', 'medium detail'), "seed": seed}
    return retry(lambda: req('POST', '/map-objects', body))['object_id']


def wait(oid):
    """Poll a map object: returns the image, or None if the job failed or is gone."""
    for _ in range(120):
        r = urllib.request.Request(f'{API}/map-objects/{oid}', headers={'Authorization': 'Bearer ' + KEY})
        try:
            with urllib.request.urlopen(r, timeout=60) as f:
                j = json.load(f)
            if j.get('status') == 'completed' and j.get('download_url'):
                with urllib.request.urlopen(urllib.request.Request(j['download_url'], headers={'User-Agent': 'Mozilla/5.0'}), timeout=60) as f:
                    return Image.open(io.BytesIO(f.read())).convert('RGBA')
            if j.get('status') == 'failed':
                return None
        except urllib.error.HTTPError as e:
            if e.code in (404, 410):
                print('  job gone:', e.read().decode()[:160]); return None
            # 423 = still generating; 429/5xx = retry
        except Exception as e:
            print('  poll err', str(e)[:80])
        time.sleep(5)
    return None


def ai_resize(obj, tw, th, desc, view, seed):
    """Resize trimmed obj to exactly fit tw x th (keeping aspect), padding to satisfy area limits."""
    s = min(tw / obj.width, th / obj.height)
    if s >= 0.92:  # close enough: no AI resize needed
        return obj
    if max(obj.width, obj.height) > 190:  # /resize takes references up to 200px
        k = 190 / max(obj.width, obj.height)
        obj = obj.resize((max(1, round(obj.width * k)), max(1, round(obj.height * k))), Image.NEAREST)
        s = min(tw / obj.width, th / obj.height)
        if s >= 0.92:
            return obj
    ow, oh = obj.width, obj.height
    # pad so the target canvas is >= 16 on each side and area >= 256
    tcw, tch = max(16, math.ceil(ow * s)), max(16, math.ceil(oh * s))
    while tcw * tch < 256:
        tcw += 1; tch += 1
    scw, sch = max(ow, round(tcw / s)), max(oh, round(tch / s))
    while scw * sch > 40000 or tcw * tch > 40000:
        raise RuntimeError('too big for /resize')
    src = Image.new('RGBA', (scw, sch)); src.paste(obj, ((scw - ow) // 2, sch - oh - (sch - oh) // 2))
    body = {"description": desc, "reference_image": png_b64(src), "reference_image_size": {"width": scw, "height": sch},
            "target_size": {"width": tcw, "height": tch}, "view": view, "no_background": True,
            "color_image": b64(PALETTE_PNG), "seed": seed}
    r = retry(lambda: req('POST', '/resize', body))
    return Image.open(io.BytesIO(base64.b64decode(r['image']['base64'].split(',')[-1]))).convert('RGBA')


def fit_into_frame(new, cur):
    """Place trimmed `new` in a canvas the size of `cur`, bottom-centred on cur's own bbox."""
    bb = cur.getbbox() or (0, 0, cur.width, cur.height)
    out = Image.new('RGBA', cur.size)
    cx = (bb[0] + bb[2]) / 2; bottom = bb[3]
    x = round(cx - new.width / 2); y = bottom - new.height
    out.alpha_composite(new, (max(0, min(x, cur.width - new.width)) if new.width <= cur.width else x, max(y, 0) if new.height <= cur.height else y))
    return out


def process(spec, cur_dir, out_dir):
    key = spec['key']
    cur = Image.open(os.path.join(cur_dir, key + '.png')).convert('RGBA')
    ct = trim(cur); scale = spec.get('scale', 1.0)
    tw, th = max(4, round(ct.width * scale)), max(4, round(ct.height * scale))
    k = max(1.12, 40 / min(tw, th))
    gw, gh = min(400, max(32, round(tw * k))), min(400, max(32, round(th * k)))
    gw, gh = gw - gw % (4 if gw > 200 else 2), gh - gh % (4 if gh > 200 else 2)  # PixelLab needs even canvas sizes
    seeds = spec.get('seeds', [11, 23])
    rawp = lambda seed: os.path.join(out_dir, 'raw', f'{key}_{seed}.png')
    oids = [(seed, None if os.path.exists(rawp(seed)) else submit(spec, seed, gw, gh)) for seed in seeds]
    results = []
    for seed, oid in oids:
        raw = Image.open(rawp(seed)).convert('RGBA') if oid is None else wait(oid)
        if raw is None:
            print(' ', key, seed, 'failed'); continue
        os.makedirs(os.path.join(out_dir, 'raw'), exist_ok=True)
        raw.save(os.path.join(out_dir, 'raw', f'{key}_{seed}.png'))
        obj = trim(quantize(raw))
        try:
            small = trim(quantize(ai_resize(obj, tw, th, spec['desc'], spec.get('view', 'low top-down'), seed)))
        except Exception as e:
            print(' ', key, seed, 'resize failed', e); continue
        if small.width > tw + 2 or small.height > th + 2:  # resize overshot: nearest-fit as last resort
            f = min(tw / small.width, th / small.height)
            small = small.resize((max(1, round(small.width * f)), max(1, round(small.height * f))), Image.NEAREST)
        canvas = cur if scale == 1.0 else Image.new('RGBA', (max(cur.width, tw + 2), max(cur.height, th + 2)))
        final = fit_into_frame(small, cur if scale == 1.0 else canvas)
        final.save(os.path.join(out_dir, f'{key}_{seed}.png'))
        results.append(seed)
    print(' ', key, 'gen', (gw, gh), 'target', (tw, th), 'ok', results, flush=True)
    return key, results


def review(specs, cur_dir, out_dir, per=6):
    S = 3
    for n in range(0, len(specs), per):
        chunk = specs[n:n + per]
        rows = []
        for spec in chunk:
            key = spec['key']; ims = [('cur', Image.open(os.path.join(cur_dir, key + '.png')).convert('RGBA'))]
            for seed in spec.get('seeds', [11, 23]):
                p = os.path.join(out_dir, f'{key}_{seed}.png')
                if os.path.exists(p): ims.append((str(seed), Image.open(p).convert('RGBA')))
            rows.append((key, ims))
        cellw = max(max(im.width for _, im in ims) for _, ims in rows) * S + 12
        H = sum(max(im.height for _, im in ims) * S + 20 for _, ims in rows)
        sheet = Image.new('RGBA', (cellw * 4 + 10, H), (216, 199, 166, 255)); dr = ImageDraw.Draw(sheet); y = 0
        for key, ims in rows:
            h = max(im.height for _, im in ims) * S + 20
            dr.rectangle((0, y, sheet.width, y), fill=(120, 110, 100, 255))
            for i, (lbl, im) in enumerate(ims):
                big = im.resize((im.width * S, im.height * S), Image.NEAREST)
                bg = Image.new('RGBA', big.size, (122, 165, 86, 255) if i % 2 else (216, 199, 166, 255))
                X = 10 + i * cellw; sheet.alpha_composite(big, (X, y + h - 4 - big.height))
                dr.text((X, y + 3), f'{key[:26]} {lbl}' if i == 0 else lbl, fill='black')
            y += h
        p = os.path.join(out_dir, f'review_{n // per:02d}.png'); sheet.save(p); print('sheet', p)


if __name__ == '__main__':
    specs = json.load(open(ARGS[0])); cur_dir, out_dir = ARGS[1], ARGS[2]
    os.makedirs(out_dir, exist_ok=True)
    todo = [s for s in specs if not all(os.path.exists(os.path.join(out_dir, f"{s['key']}_{sd}.png")) for sd in s.get('seeds', [11, 23]))]
    with cf.ThreadPoolExecutor(3) as ex:
        list(ex.map(lambda s: process(s, cur_dir, out_dir), todo))
    review(specs, cur_dir, out_dir)
    print('balance', req('GET', '/balance')['credits'])
