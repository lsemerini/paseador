"""Text-to-image scene/mockup (/create-image-pixen, up to 512x512 area).

usage: python scene.py OUT.png W H "description" [--seed N] [--outline "selective outline"] [--view "high top-down"]
"""
import base64, json, os, sys, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]
sys.argv = ['x', 'noop']
exec(open(os.path.join(HERE, 'pl.py'), encoding='utf-8').read())  # req(), KEY, API


def opt(name, default):
    if name in args:
        i = args.index(name); v = args[i + 1]; del args[i:i + 2]; return v
    return default


seed = int(opt('--seed', 11)); outline = opt('--outline', 'selective outline'); view = opt('--view', 'high top-down')
out, w, h, desc = args[0], int(args[1]), int(args[2]), args[3]
r = req('POST', '/create-image-pixen', {'description': desc, 'image_size': {'width': w, 'height': h}, 'outline': outline,
                                         'detail': 'highly detailed', 'view': view, 'seed': seed, 'no_background': False})
img = r.get('image')
if not img and (r.get('background_job_id')):
    jid = r['background_job_id']
    for _ in range(100):
        time.sleep(5)
        try:
            with urllib.request.urlopen(urllib.request.Request(f'{API}/background-jobs/{jid}', headers={'Authorization': 'Bearer ' + KEY}), timeout=60) as f:
                j = json.load(f)
        except urllib.error.HTTPError as e:
            if e.code in (423, 429, 500, 502, 503): continue
            raise
        if j.get('status') == 'completed': break
        if j.get('status') == 'failed': print('failed', str(j)[:300]); sys.exit(1)
    lr = j.get('last_response') or {}
    img = lr.get('image') or (lr.get('images') or [None])[0]
    r = j
b = img.get('base64') if isinstance(img, dict) else img
open(out, 'wb').write(base64.b64decode(b.split(',')[-1]))
print('saved', out, r.get('usage'))
