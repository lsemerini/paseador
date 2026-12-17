"""Install generated HD objects: python hdobj.py SRC_DIR INDEX KEY [frames]
Crops to the sprite's bounding box (keeps the feet at the bottom) -> src/art/hd/KEY.png, or with frames>1 a
spritesheet KEY@WxH.png of the same frame repeated (vehicles: 2 wheel frames)."""
import os, sys
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'art', 'hd')
src, idx, key = sys.argv[1], sys.argv[2], sys.argv[3]
frames = int(sys.argv[4]) if len(sys.argv) > 4 else 1
for f in os.listdir(OUT):
    if f == f'{key}.png' or f.startswith(f'{key}@'): os.remove(os.path.join(OUT, f))
im = Image.open(os.path.join(src, f'{idx}.png')).convert('RGBA')
a = im.getchannel('A').point(lambda v: 255 if v > 40 else 0)
im.putalpha(a); fr = im.crop(a.getbbox())
if frames == 1:
    fr.save(os.path.join(OUT, f'{key}.png'))
else:
    w, h = fr.size; w += w % 2; h += h % 2  # even, so the halved frame is whole
    sh = Image.new('RGBA', (w * frames, h))
    for k in range(frames): sh.paste(fr, (k * w, h - fr.height))
    sh.save(os.path.join(OUT, f'{key}@{w}x{h}.png'))
print(key, fr.size)
