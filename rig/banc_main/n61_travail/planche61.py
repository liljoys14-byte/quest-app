# assemble les gros plans de gros61.cjs en une planche : une ligne par (configuration, variante), une colonne par vue, avec légendes
# python3 planche61.py dossier sortie.png "titre" "conf1;conf2" "N60;N61" "vue1;vue2;vue3"
import sys
from PIL import Image,ImageDraw,ImageFont
d,out,titre,C,V,VU=sys.argv[1:7];C=C.split(';');V=V.split(';');VU=VU.split(';')
try: F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22);G=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',28)
except: F=G=ImageFont.load_default()
im0=Image.open(f'{d}/g0_{V[0]}_0.png');w,h=im0.size;s=0.6;W,H=int(w*s),int(h*s);L=260
P=Image.new('RGB',(L+W*len(VU),70+H*len(C)*len(V)),(20,20,26));D=ImageDraw.Draw(P);D.text((12,18),titre,font=G,fill=(235,235,240))
for k,v in enumerate(VU): D.text((L+k*W+10,46),v,font=F,fill=(200,200,210))
y=70
for i,c in enumerate(C):
    for n in V:
        for k in range(len(VU)): P.paste(Image.open(f'{d}/g{i}_{n}_{k}.png').resize((W,H)),(L+k*W,y))
        D.text((10,y+H//2-30),c[:22],font=F,fill=(235,235,240));D.text((10,y+H//2+2),n,font=G,fill=(255,170,90) if n!=V[0] else (150,200,255))
        y+=H
P.save(out);print(out,P.size)
