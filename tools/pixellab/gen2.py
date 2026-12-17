"""Generate images with a style anchor (/generate-image-v2).

usage: python gen2.py OUT_DIR W H "description" [--style style.png] [--ref ref.png "how to use it"]... [--seed N] [--bg]
Writes OUT_DIR/<i>.png and OUT_DIR/sheet.png. 64-84px: 9 images, 86-170px: 4, above: 1.
"""
import base64, io, json, os, sys, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
sys.argv = ['x', 'noop']
exec(open(os.path.join(HERE, 'pl.py'), encoding='utf-8').read())  # req(), KEY, API
from PIL import Image


def img(p, usage=None):
    im = Image.open(p).convert('RGBA'); buf = io.BytesIO(); im.save(buf, 'PNG')
    r = {'image': {'type': 'base64', 'base64': base64.b64encode(buf.getvalue()).decode(), 'format': 'png'}, 'size': {'width': im.width, 'height': im.height}}
    if usage: r['usage_description'] = usage
    return r


seed, style, refs, bg = 11, None, [], False
while True:
    if '--seed' in args: i = args.index('--seed'); seed = int(args[i + 1]); del args[i:i + 2]
    elif '--style' in args: i = args.index('--style'); style = args[i + 1]; del args[i:i + 2]
    elif '--ref' in args: i = args.index('--ref'); refs.append((args[i + 1], args[i + 2])); del args[i:i + 3]
    elif '--bg' in args: args.remove('--bg'); bg = True
    else: break
out, w, h, desc = args[0], int(args[1]), int(args[2]), args[3]
os.makedirs(out, exist_ok=True)
body = {'description': desc, 'image_size': {'width': w, 'height': h}, 'seed': seed, 'no_background': not bg}
if style: body['style_image'] = img(style)
if refs: body['reference_images'] = [img(p, u) for p, u in refs]
r = req('POST', '/generate-image-v2', body)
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
ims = []
for k, im in enumerate(lr.get('images') or []):
    b = im.get('base64') if isinstance(im, dict) else im
    pic = Image.open(io.BytesIO(base64.b64decode(b.split(',')[-1]))).convert('RGBA')
    pic.save(os.path.join(out, f'{k}.png')); ims.append(pic)
print('images', len(ims), ims[0].size if ims else None, 'usage', j.get('usage') or lr.get('usage'))
if ims:
    W, H = ims[0].size; cols = min(4, len(ims))
    sh = Image.new('RGBA', (cols * (W + 4), ((len(ims) + cols - 1) // cols) * (H + 4)), (214, 198, 168, 255))
    for k, pic in enumerate(ims): sh.alpha_composite(pic, ((k % cols) * (W + 4), (k // cols) * (H + 4)))
    sh.resize((sh.width * 3, sh.height * 3), Image.NEAREST).save(os.path.join(out, 'sheet.png'))
