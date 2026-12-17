import json, sys, time, glob
sys.argv=['x']; import importlib.util
spec=importlib.util.spec_from_file_location('pl','pl.py'); pl=importlib.util.module_from_spec(spec); spec.loader.exec_module(pl)
for j in sorted(glob.glob('pl/obj/*.png.json')):
    oid=json.load(open(j))['object_id']; out=j[:-5]
    for _ in range(120):
        try: r=pl.req('GET', f'/map-objects/{oid}')
        except SystemExit: time.sleep(5); continue
        if r.get('status')=='completed' and r.get('download_url'): pl.dl(r['download_url'], out); print('saved', out, r.get('usage')); break
        if r.get('status')=='failed': print('failed', out); break
        time.sleep(5)
