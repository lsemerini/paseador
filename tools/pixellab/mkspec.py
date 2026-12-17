import sys, json, base64
from PIL import Image
src, desc, strength, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
im = Image.open(src); w, h = im.size
body = {"description": desc, "image_size": {"width": w, "height": h}, "view": "low top-down",
        "outline": "single color outline", "shading": "medium shading", "detail": "high detail",
        "init_image": {"type": "base64", "base64": base64.b64encode(open(src,'rb').read()).decode(), "format": "png"},
        "init_image_strength": strength, "seed": 11}
json.dump(body, open(out, 'w'))
