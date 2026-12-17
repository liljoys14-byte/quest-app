#!/usr/bin/env python3
# assemble les captures de vue.cjs en planche : python3 colle.py entree.json sortie.png colonnes [titre]
import sys,json,base64,io
from PIL import Image,ImageDraw,ImageFont
L=json.load(open(sys.argv[1]));nc=int(sys.argv[3]);ims=[Image.open(io.BytesIO(base64.b64decode(x['u'].split(',')[1]))).convert('RGB') for x in L]
w,h=ims[0].size;nl=(len(ims)+nc-1)//nc;f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
P=Image.new('RGB',(nc*w,nl*(h+20)+30),(20,19,26));d=ImageDraw.Draw(P)
if len(sys.argv)>4:d.text((8,6),sys.argv[4],fill=(235,235,245),font=f)
for i,(x,im) in enumerate(zip(L,ims)):
    X,Y=(i%nc)*w,30+(i//nc)*(h+20);P.paste(im,(X,Y+20));d.text((X+4,Y+3),(x['o']+' · '+x['c']+' · '+str(x['r']))[:int(w/7.5)],fill=(185,167,255),font=f)
P.save(sys.argv[2])
