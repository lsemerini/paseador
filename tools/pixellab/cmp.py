import sys
from PIL import Image, ImageDraw
# usage: cmp.py out.png S label=path ...  (rendered on a sidewalk-beige and grass background)
out=sys.argv[1]; S=int(sys.argv[2]); items=[a.split('=',1) for a in sys.argv[3:]]
ims=[(l,Image.open(p).convert('RGBA')) for l,p in items]
W=sum(im.width*S+20 for _,im in ims)+20; H=max(im.height for _,im in ims)*S+40
sheet=Image.new('RGBA',(W,H*2),(0,0,0,255)); dr=ImageDraw.Draw(sheet)
for row,bg in enumerate([(216,199,166,255),(122,165,86,255)]):
    sheet.paste(bg,(0,row*H,W,row*H+H)); x=20
    for l,im in ims:
        big=im.resize((im.width*S,im.height*S),Image.NEAREST); sheet.alpha_composite(big,(x,row*H+H-10-big.height))
        if row==0: dr.text((x,4),f"{l} {im.size}",fill='black')
        x+=big.width+20
sheet.save(out); print(out, sheet.size)
