"""Edit one image with /edit-images-v2 (Pro), up to 512x512, keeping its structure.

usage: python edit2.py SRC[,SRC...] OUT[,OUT...] "description" [--ref style.png] [--seed N] [--nobg]
  --ref: edit_with_reference (match the reference's style; the description is ignored by that method).
Output = SRC size. Used for HD landmarks (Scale2x'd 16px painting -> 32px detail), see README.
"""
import base64, io, json, os, sys, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
sys.argv = ['x', 'noop']
exec(open(os.path.join(HERE, 'pl.py'), encoding='utf-8').read())  # req(), KEY, API
from PIL import Image


def enc(im):
    buf = io.BytesIO(); im.save(buf, 'PNG')
    return {'type': 'base64', 'base64': base64.b64encode(buf.getvalue()).decode(), 'format': 'png'}


seed, ref, nobg = 11, None, False
while True:
    if '--seed' in args: i = args.index('--seed'); seed = int(args[i + 1]); del args[i:i + 2]
    elif '--ref' in args: i = args.index('--ref'); ref = args[i + 1]; del args[i:i + 2]
    elif '--nobg' in args: args.remove('--nobg'); nobg = True
    else: break
srcs, outs, desc = args[0].split(','), args[1].split(','), args[2]
srcim = [Image.open(p).convert('RGBA') for p in srcs]
W, H = max(max(i.width for i in srcim), 32), max(max(i.height for i in srcim), 32)
def padded(i):
    c = Image.new('RGBA', (W, H)); c.alpha_composite(i, ((W - i.width) // 2, H - i.height)); return c
body = {'method': 'edit_with_reference' if ref else 'edit_with_text',
        'edit_images': [{'image': enc(padded(i)), 'width': W, 'height': H} for i in srcim],
        'image_size': {'width': W, 'height': H}, 'description': desc, 'seed': seed, 'no_background': nobg}
if ref:
    r = Image.open(ref).convert('RGBA')
    body['reference_image'] = {'image': enc(r), 'width': r.width, 'height': r.height}
r = req('POST', '/edit-images-v2', body)
jid = r.get('background_job_id') or r.get('job_id')
for _ in range(150):
    time.sleep(6)
    try:
        with urllib.request.urlopen(urllib.request.Request(f'{API}/background-jobs/{jid}', headers={'Authorization': 'Bearer ' + KEY}), timeout=60) as f:
            j = json.load(f)
    except urllib.error.HTTPError as e:
        if e.code in (423, 429, 500, 502, 503): continue
        print('HTTP', e.code, e.read().decode()[:300]); sys.exit(1)
    if j.get('status') == 'completed': break
    if j.get('status') == 'failed': print('failed', str(j)[:300]); sys.exit(1)
else:
    print('timeout'); sys.exit(1)
lr = j.get('last_response') or {}
ims = lr.get('images') or ([lr['image']] if lr.get('image') else [])
for k, (i, out) in enumerate(zip(srcim, outs)):
    b = ims[k].get('base64') if isinstance(ims[k], dict) else ims[k]
    res = Image.open(io.BytesIO(base64.b64decode(b.split(',')[-1]))).convert('RGBA')
    x0 = (W - i.width) // 2; res.crop((x0, H - i.height, x0 + i.width, H)).save(out)
print('saved', len(ims), 'usage', j.get('usage') or lr.get('usage'))
