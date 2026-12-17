"""Animate a sprite from one frame (/animate-pixminimax, or /animate-with-text-v3 with --v3).
usage: python anim.py IN.png OUT_DIR "motion" [--frames N] [--seed N] [--dir east] [--view side] [--subject "..."] [--v3]
Writes OUT_DIR/<i>.png (0 = the input frame) and OUT_DIR/strip.png (x4)."""
import base64, io, json, os, sys, time, urllib.error, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]; sys.argv = ['x', 'noop']
exec(open(os.path.join(HERE, 'pl.py'), encoding='utf-8').read())
from PIL import Image
def opt(name, default=None, flag=False):
    if name not in args: return default
    i = args.index(name)
    if flag: del args[i]; return True
    v = args[i + 1]; del args[i:i + 2]; return v
frames, seed, direction, view, subject, v3 = int(opt('--frames', 4)), int(opt('--seed', 7)), opt('--dir'), opt('--view'), opt('--subject'), opt('--v3', flag=True)
src, out, motion = args
os.makedirs(out, exist_ok=True)
im = Image.open(src).convert('RGBA'); buf = io.BytesIO(); im.save(buf, 'PNG')
b64 = {'type': 'base64', 'base64': base64.b64encode(buf.getvalue()).decode(), 'format': 'png'}
if v3:
    body = {'first_frame': b64, 'action': motion, 'frame_count': frames, 'seed': seed, 'no_background': True}; path = '/animate-with-text-v3'
else:
    body = {'first_frame': b64, 'description': motion, 'frame_count': frames, 'seed': seed, 'no_background': True}; path = '/animate-pixminimax'
    if direction: body['direction'] = direction
    if view: body['view'] = view
    if subject: body['subject_description'] = subject
for attempt in range(30):
    r = urllib.request.Request(API + path, method='POST', data=json.dumps(body).encode(), headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(r, timeout=120) as f: r = json.load(f); break
    except urllib.error.HTTPError as e:
        msg = e.read().decode()[:300]
        if e.code == 429: time.sleep(15); continue
        print('HTTP', e.code, msg); sys.exit(1)
jid = r.get('background_job_id') or r.get('job_id')
for _ in range(200):
    time.sleep(5)
    try:
        with urllib.request.urlopen(urllib.request.Request(f'{API}/background-jobs/{jid}', headers={'Authorization': 'Bearer ' + KEY}), timeout=60) as f: j = json.load(f)
    except urllib.error.HTTPError as e:
        if e.code in (423, 429, 500, 502, 503): continue
        print('HTTP', e.code); sys.exit(1)
    if j.get('status') == 'completed': break
    if j.get('status') == 'failed': print('failed', str(j)[:300]); sys.exit(1)
lr = j.get('last_response') or {}
ims = []
for k, x in enumerate(lr.get('images') or []):
    b = x.get('base64') if isinstance(x, dict) else x
    p = Image.open(io.BytesIO(base64.b64decode(b.split(',')[-1]))).convert('RGBA'); p.save(os.path.join(out, f'{k}.png')); ims.append(p)
print(out, 'frames', len(ims), ims[0].size if ims else None, 'usage', j.get('usage') or lr.get('usage'))
if ims:
    W, H = ims[0].size; s = Image.new('RGBA', (len(ims) * (W + 2), H), (150, 146, 138, 255))
    for k, p in enumerate(ims): s.alpha_composite(p, (k * (W + 2), 0))
    s.resize((s.width * 4, s.height * 4), Image.NEAREST).save(os.path.join(out, 'strip.png'))
