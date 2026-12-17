import sys, re, os
from PIL import Image
PAL=[tuple(int(h[i:i+2],16) for i in (1,3,5)) for h in sorted(set(re.findall(r"'(#[0-9a-fA-F]{6})'", open(os.path.expanduser('~/work/paseador/src/art/palette.ts')).read())))]
def near(c):
    r,g,b=c; return min(PAL,key=lambda p:2*(p[0]-r)**2+4*(p[1]-g)**2+3*(p[2]-b)**2)
def proc(src,dst,shadow_rows=0,quant=True):
    im=Image.open(src).convert('RGBA'); px=im.load()
    for y in range(im.height):
        for x in range(im.width):
            r,g,b,a=px[x,y]
            if a<128: px[x,y]=(0,0,0,0); continue
            px[x,y]=(*near((r,g,b)),255) if quant else (r,g,b,255)
    # strip flat dark shadow strip at bottom: rows that are wider than the trunk and mostly dark grey
    bb=im.getbbox(); im=im.crop(bb)
    if shadow_rows: im=im.crop((0,0,im.width,im.height-shadow_rows)); im=im.crop(im.getbbox())
    im.save(dst); print(dst, im.size)
if __name__=='__main__':
    a=sys.argv; proc(a[1],a[2],int(a[3]) if len(a)>3 else 0, (a[4]!='raw') if len(a)>4 else True)
