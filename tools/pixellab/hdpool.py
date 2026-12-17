"""Install a pool of HD sprites: python hdpool.py SRC_DIR KIND i,j,k...  -> src/art/hd/hdroof-KIND-<n>.png
(bbox crop, alpha cut at 40, padded to even sides so the halved sprite is whole). Replaces the kind's old pool."""
import os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'art', 'hd')
src, kind, picks = sys.argv[1], sys.argv[2], [int(v) for v in sys.argv[3].split(',')]
prefix = sys.argv[4] if len(sys.argv) > 4 else 'hdroof'
for f in os.listdir(OUT):
    if f.startswith(f'{prefix}-{kind}-'): os.remove(os.path.join(OUT, f))
for n, i in enumerate(picks):
    im = Image.open(os.path.join(src, f'{i}.png')).convert('RGBA')
    a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0); im.putalpha(a)
    fr = im.crop(a.getbbox()); w, h = fr.width + fr.width % 2, fr.height + fr.height % 2
    o = Image.new('RGBA', (w, h)); o.paste(fr, (0, h - fr.height)); o.save(os.path.join(OUT, f'{prefix}-{kind}-{n}.png'))
print(kind, len(picks))
