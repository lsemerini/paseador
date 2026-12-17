"""Generate a PixelLab Wang tileset (pro mode, palette-locked, styled after a game screenshot).

usage: python tileset.py NAME "lower desc" "upper desc" OUT_DIR [transition_size] [style.png] [seed]
Writes OUT_DIR/NAME.json (corners + pattern per tile), OUT_DIR/NAME/<i>.png and OUT_DIR/NAME_sheet.png.
"""
import base64, io, json, os, re, sys, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
sys.argv, ARGS = ['x', 'noop'], sys.argv[1:]
exec(open(os.path.join(HERE, 'pl.py'), encoding='utf-8').read())  # req(), KEY, API
from PIL import Image

name, lower, upper, out = ARGS[:4]
trans = float(ARGS[4]) if len(ARGS) > 4 else 0.0
style = ARGS[5] if len(ARGS) > 5 else None
seed = int(ARGS[6]) if len(ARGS) > 6 else 11
os.makedirs(os.path.join(out, name), exist_ok=True)

pal = sorted(set(re.findall(r'#[0-9a-fA-F]{6}', open(os.path.join(HERE, '..', '..', 'src', 'art', 'palette.ts'), encoding='utf-8').read())))
body = {
    'lower_description': lower, 'upper_description': upper, 'tile_size': {'width': 16, 'height': 16},
    'mode': 'pro', 'transition_size': trans, 'view': 'high top-down', 'shading': 'medium shading',
    'detail': 'medium detail', 'target_palette': {'colors': pal}, 'seed': seed,
}
body.update(json.loads(os.environ.get('TS_EXTRA', '{}')))  # e.g. {"raggedness": 0, "roundness": 0}
if style:
    buf = io.BytesIO(); Image.open(style).convert('RGBA').save(buf, 'PNG')
    del body['target_palette']  # the style image sets the colours (API refuses both)
    body['style_image'] = {'type': 'base64', 'base64': base64.b64encode(buf.getvalue()).decode(), 'format': 'png'}

r = req('POST', '/create-tileset', body)
tid = r.get('tileset_id') or r.get('id') or (r.get('data') or {}).get('tileset_id')
print('submitted', tid, r.get('usage'), flush=True)
for i in range(120):
    time.sleep(10)
    try:
        g = urllib.request.urlopen(urllib.request.Request(f'{API}/tilesets/{tid}', headers={'Authorization': 'Bearer ' + KEY}), timeout=60)
        j = json.load(g)
        if j.get('tiles') or (j.get('tileset') or {}).get('tiles'):
            break
    except urllib.error.HTTPError as e:
        if e.code not in (423, 429, 500, 502, 503):
            print('HTTP', e.code, e.read().decode()[:300]); sys.exit(1)
else:
    print('timeout'); sys.exit(1)

tiles = j.get('tiles') or j['tileset']['tiles']
meta = []
for k, t in enumerate(tiles):
    img = t.get('image') or {}
    b = img.get('base64') if isinstance(img, dict) else img
    Image.open(io.BytesIO(base64.b64decode(b.split(',')[-1]))).convert('RGBA').save(os.path.join(out, name, f'{k}.png'))
    meta.append({'i': k, 'corners': t.get('corners'), 'pattern': t.get('pattern_4x4')})
json.dump({'lower': lower, 'upper': upper, 'transition': trans, 'tiles': meta}, open(os.path.join(out, name + '.json'), 'w'), indent=1)
n = len(tiles); cols = 8 if n > 16 else 4
sheet = Image.new('RGBA', (cols * 17, ((n + cols - 1) // cols) * 17), (255, 0, 255, 255))
for k in range(n):
    sheet.paste(Image.open(os.path.join(out, name, f'{k}.png')), ((k % cols) * 17, (k // cols) * 17))
sheet.resize((sheet.width * 6, sheet.height * 6), Image.NEAREST).save(os.path.join(out, name + '_sheet.png'))
print('done', n, 'tiles; corners of tile 0:', meta[0]['corners'])
