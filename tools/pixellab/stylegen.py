"""Generate sprites in the style of existing ones (/generate-with-style-v2).

usage: python stylegen.py OUT_DIR "description" ref1.png [ref2.png ...] [--seed N] [--style "style text"]
Output size = the largest side of the refs (64 images up to 32px, 25 at 42-50px...).
Writes OUT_DIR/<i>.png and OUT_DIR/sheet.png (4x zoom, numbered grid order).
"""
import base64, io, json, os, sys, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
sys.argv = ['x', 'noop']
exec(open(os.path.join(HERE, 'pl.py'), encoding='utf-8').read())  # req(), KEY, API
from PIL import Image

seed = 11
style = None
if '--seed' in args:
    i = args.index('--seed'); seed = int(args[i + 1]); del args[i:i + 2]
if '--style' in args:
    i = args.index('--style'); style = args[i + 1]; del args[i:i + 2]
out, desc, refs = args[0], args[1], args[2:]
os.makedirs(out, exist_ok=True)


def b64img(p):
    im = Image.open(p).convert('RGBA'); buf = io.BytesIO(); im.save(buf, 'PNG')
    return {'image': {'type': 'base64', 'base64': base64.b64encode(buf.getvalue()).decode(), 'format': 'png'}, 'width': im.width, 'height': im.height}


body = {'style_images': [b64img(p) for p in refs], 'description': desc, 'seed': seed, 'no_background': True}
if style:
    body['style_description'] = style
r = req('POST', '/generate-with-style-v2', body)
jid = r.get('background_job_id') or r.get('job_id')
print('job', jid, r.get('usage'), flush=True)
for _ in range(120):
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
imgs = lr.get('images') or lr.get('image') or []
if isinstance(imgs, dict): imgs = [imgs]
ims = []
for k, im in enumerate(imgs):
    b = im.get('base64') if isinstance(im, dict) else im
    pic = Image.open(io.BytesIO(base64.b64decode(b.split(',')[-1]))).convert('RGBA')
    pic.save(os.path.join(out, f'{k}.png')); ims.append(pic)
print('images', len(ims), ims[0].size if ims else None, 'usage', j.get('usage') or lr.get('usage'))
if ims:
    w, h = ims[0].size; cols = 8
    sh = Image.new('RGBA', (cols * (w + 2), ((len(ims) + cols - 1) // cols) * (h + 2)), (214, 198, 168, 255))
    for k, pic in enumerate(ims): sh.alpha_composite(pic, ((k % cols) * (w + 2), (k // cols) * (h + 2)))
    sh.resize((sh.width * 4, sh.height * 4), Image.NEAREST).save(os.path.join(out, 'sheet.png'))
