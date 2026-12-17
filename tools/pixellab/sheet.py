import sys, os
from PIL import Image, ImageDraw
d=sys.argv[1]; out=sys.argv[2]; n=int(sys.argv[3]) if len(sys.argv)>3 else 3; S=4
fs=sorted([f for f in os.listdir(d) if f.endswith('.png')], key=lambda f:int(''.join(c for c in f if c.isdigit()) or 0))
ims=[Image.open(os.path.join(d,f)).convert('RGBA') for f in fs]
w,h=ims[0].size; cell=w*n*S+12; cols=4
sheet=Image.new('RGBA',(cols*cell, ((len(ims)+cols-1)//cols)*(h*n*S+24)),(40,40,48,255)); dr=ImageDraw.Draw(sheet)
for i,(f,im) in enumerate(zip(fs,ims)):
    t=Image.new('RGBA',(w*n,h*n))
    for y in range(n):
        for x in range(n): t.paste(im,(x*w,y*h))
    t=t.resize((w*n*S,h*n*S),Image.NEAREST); X=(i%cols)*cell; Y=(i//cols)*(h*n*S+24)
    sheet.alpha_composite(t,(X,Y+18)); dr.text((X+2,Y+2),f"{i} {f} {im.size}",fill='white')
sheet.save(out); print(out, sheet.size)
