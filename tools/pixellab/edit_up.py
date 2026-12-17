"""Pixen edit that re-renders a 16px image at twice its size (1 generation): /edit-image-pixen with a target canvas.

usage: python edit_up.py SRC OUT "description" [--seed N] [--scale 2] [--bg]
SRC sides are padded (transparent, bottom/right) to multiples of 4; OUT is cropped back to scale x SRC size.
Limits: SRC <= 256 per side, target area <= 256*256. --bg keeps painted ground (no_background false).
"""
import base64, io, json, os, sys, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
sys.argv = ['x', 'noop']
exec(open(os.path.join(HERE, 'pl.py'), encoding='utf-8').read())  # req(), KEY, API
from PIL import Image

seed, scale, bg = 11, 2, False
while True:
    if '--seed' in args: i = args.index('--seed'); seed = int(args[i + 1]); del args[i:i + 2]
    elif '--scale' in args: i = args.index('--scale'); scale = int(args[i + 1]); del args[i:i + 2]
    elif '--bg' in args: args.remove('--bg'); bg = True
    else: break
src, out, desc = args[0], args[1], args[2]
im = Image.open(src).convert('RGBA')
W, H = (im.width + 3) // 4 * 4, (im.height + 3) // 4 * 4
pad = Image.new('RGBA', (W, H)); pad.alpha_composite(im)
buf = io.BytesIO(); pad.save(buf, 'PNG')
assert W <= 256 and H <= 256 and W * H * scale * scale <= 65536, (W, H)
r = req('POST', '/edit-image-pixen', {'image': {'type': 'base64', 'base64': base64.b64encode(buf.getvalue()).decode(), 'format': 'png'},
        'description': desc, 'seed': seed, 'no_background': not bg, 'width': W * scale, 'height': H * scale})
jid = r.get('background_job_id')
for _ in range(150):
    time.sleep(6)
    try:
        with urllib.request.urlopen(urllib.request.Request(f'{API}/background-jobs/{jid}', headers={'Authorization': 'Bearer ' + KEY}), timeout=60) as f: j = json.load(f)
    except urllib.error.HTTPError as e:
        if e.code in (423, 429, 500, 502, 503): continue
        print('HTTP', e.code, e.read().decode()[:300]); sys.exit(1)
    if j.get('status') == 'completed': break
    if j.get('status') == 'failed': print('failed', str(j)[:400]); sys.exit(1)
else:
    print('timeout'); sys.exit(1)
lr = j.get('last_response') or {}
o = lr.get('image') or (lr.get('images') or [None])[0]
b = o.get('base64') if isinstance(o, dict) else o
res = Image.open(io.BytesIO(base64.b64decode(b.split(',')[-1]))).convert('RGBA')
if res.size != (W * scale, H * scale): res = res.resize((W * scale, H * scale), Image.NEAREST); print('note: resized from', res.size)
res.crop((0, 0, im.width * scale, im.height * scale)).save(out)
print('saved', out, j.get('usage') or lr.get('usage'))
