import sys, os, json, base64, io, time, urllib.request, urllib.error
HERE = os.path.dirname(os.path.abspath(__file__))
args = sys.argv[1:]; sys.argv = ['x', 'noop']
exec(open(os.path.join(HERE, 'pl.py'), encoding='utf-8').read())
src, out, desc, seed = args[0], args[1], args[2], int(args[3])
b = base64.b64encode(open(src, 'rb').read()).decode()
r = req('POST', '/edit-image-pixen', {'image': {'type': 'base64', 'base64': b, 'format': 'png'}, 'description': desc, 'seed': seed, 'no_background': os.environ.get('NOBG', '1') == '1'})
jid = r.get('background_job_id'); print('job', jid, flush=True)
for _ in range(100):
    time.sleep(6)
    try:
        with urllib.request.urlopen(urllib.request.Request(f'{API}/background-jobs/{jid}', headers={'Authorization': 'Bearer ' + KEY}), timeout=60) as f: j = json.load(f)
    except urllib.error.HTTPError as e:
        if e.code in (423, 429, 500, 502, 503): continue
        print('HTTP', e.code, e.read().decode()[:300]); sys.exit(1)
    if j.get('status') == 'completed': break
    if j.get('status') == 'failed': print('failed', str(j)[:400]); sys.exit(1)
lr = j.get('last_response') or {}
im = lr.get('image') or (lr.get('images') or [None])[0]
bb = im.get('base64') if isinstance(im, dict) else im
open(out, 'wb').write(base64.b64decode(bb.split(',')[-1])); print('saved', j.get('usage') or lr.get('usage'))
