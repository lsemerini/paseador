import json, os, re, sys, time, urllib.request
ENV = os.path.expanduser('~/work/truquera/.env.local')
KEY = next(l.split('=',1)[1].strip().strip('"') for l in open(ENV) if l.startswith('PIXELLAB_API_KEY'))
API = 'https://api.pixellab.ai/v2'
def req(method, path, body=None):
    r = urllib.request.Request(API+path, method=method, data=json.dumps(body).encode() if body else None,
        headers={'Authorization':'Bearer '+KEY,'Content-Type':'application/json'})
    for attempt in range(120):  # 429 = the account's 8 concurrent jobs are busy (several agents share it): wait
        try:
            with urllib.request.urlopen(r, timeout=120) as f: return json.load(f)
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < 119:
                time.sleep(10 + (attempt % 5) * 3)
                r = urllib.request.Request(API+path, method=method, data=json.dumps(body).encode() if body else None,
                    headers={'Authorization':'Bearer '+KEY,'Content-Type':'application/json'})
                continue
            print('HTTP', e.code, e.read().decode()[:800]); sys.exit(1)
def palette():
    src = open(os.path.expanduser('~/work/paseador/src/art/palette.ts')).read()
    return sorted(set(re.findall(r"'(#[0-9a-fA-F]{6})'", src)))
def dl(u, path):
    for h in ({'User-Agent':'Mozilla/5.0'}, {'User-Agent':'Mozilla/5.0','Authorization':'Bearer '+KEY}):
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers=h), timeout=60) as f: open(path,'wb').write(f.read()); return
        except urllib.error.HTTPError as e: err=e
    raise err
def save(g, outdir):
    os.makedirs(outdir, exist_ok=True)
    for k,u in g['storage_urls'].items():
        if isinstance(u, dict): u = u.get('url') or next(iter(u.values()))
        dl(u, os.path.join(outdir, k+'.png'))
def tiles(body, outdir):
    r = req('POST','/create-tiles-pro', body); print('submitted', r.get('tile_id'), r.get('usage'))
    tid = r['tile_id']
    for _ in range(90):
        time.sleep(5)
        try: g = req('GET', f'/tiles-pro/{tid}')
        except SystemExit: continue
        if g.get('storage_urls'): break
    os.makedirs(outdir, exist_ok=True)
    save(g, outdir)
    print('saved', len(g['storage_urls']), 'usage', g.get('usage'))
if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'balance': print(req('GET','/balance'))
    elif cmd == 'fetch':
        g=req('GET', f'/tiles-pro/{sys.argv[2]}'); print({k:str(v)[:150] for k,v in g.items() if k!='storage_urls'}); print(str(g['storage_urls'])[:200]); save(g, sys.argv[3]); print('ok')
    elif cmd == 'obj':
        body = json.load(open(sys.argv[2])); out = sys.argv[3]
        r = req('POST','/map-objects', body); print('resp', {k:str(v)[:200] for k,v in r.items()})
        oid = r.get('object_id') or r.get('id') or (r.get('data') or {}).get('object_id')
        for _ in range(90):
            if r.get('image') or (isinstance(r.get('data'),dict) and r['data'].get('image')): break
            time.sleep(4)
            try: r = req('GET', f'/map-objects/{oid}')
            except SystemExit: continue
            if r.get('status') not in ('processing','pending',None) or r.get('image') or r.get('storage_url'): break
        json.dump(r, open(out+'.json','w'))
        img = r.get('image') or (r.get('data') or {}).get('image') or {}
        import base64
        b64 = img.get('base64') if isinstance(img, dict) else None
        if b64: open(out, 'wb').write(base64.b64decode(b64.split(',')[-1])); print('saved', out)
        elif r.get('storage_url'): dl(r['storage_url'], out); print('saved', out)
        else: print('no image; keys', list(r.keys()))
    elif cmd == 'tiles':
        body = json.load(open(sys.argv[2]))
        if body.pop('use_palette', False): body['target_palette'] = {'colors': palette(), 'name':'paseador'}
        tiles(body, sys.argv[3])

def b64(path):
    import base64
    return {"type": "base64", "base64": base64.b64encode(open(path, 'rb').read()).decode(), "format": "png"}

def bitforge(init_path, desc, strength, out, seed=11, color_path=None, **kw):
    """Synchronous full-canvas redraw of an existing image (same size)."""
    import base64
    from_size = __import__('struct').unpack('>II', open(init_path, 'rb').read()[16:24])
    body = {"description": desc, "image_size": {"width": from_size[0], "height": from_size[1]},
            "init_image": b64(init_path), "init_image_strength": strength, "seed": seed,
            "outline": "single color black outline", "shading": "medium shading", "detail": "highly detailed",
            "view": "low top-down", "no_background": False}
    if color_path: body["color_image"] = b64(color_path)
    body.update(kw)
    r = req('POST', '/create-image-bitforge', body)
    data = r['image']['base64'].split(',')[-1]
    open(out, 'wb').write(base64.b64decode(data)); print('saved', out, r.get('usage'))

def resize(src, desc, tw, th, out, seed=1):
    import base64, struct
    w, h = struct.unpack('>II', open(src, 'rb').read()[16:24])
    body = {"description": desc, "reference_image": b64(src), "reference_image_size": {"width": w, "height": h},
            "target_size": {"width": tw, "height": th}, "view": "low top-down", "no_background": True,
            "color_image": b64('palette.png'), "seed": seed}
    r = req('POST', '/resize', body)
    img = r.get('image') or {}
    open(out, 'wb').write(base64.b64decode(img['base64'].split(',')[-1])); print('saved', out, r.get('usage'))
