# gros plans automatiques : recadre chaque paire (N60, N61) autour des pixels rouges (auto-intersections) de l'image N60, avec une marge, et agrandit.
# python3 recadre61.py dossier nb_configs nb_vues sortie.png "titre" "conf1;conf2"
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
d,nc,nv,out,titre,C=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4],sys.argv[5],sys.argv[6].split(';')
import os;NA,NB=os.environ.get('NA','N60'),os.environ.get('NB','N61')
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20);G=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
S=300;P=Image.new('RGB',(240+S*2*nv,60+S*nc),(20,20,26));D=ImageDraw.Draw(P);D.text((10,14),titre,font=G,fill=(235,235,240))
for i in range(nc):
    D.text((10,60+i*S+S//2-12),C[i][:20],font=F,fill=(235,235,240))
    for k in range(nv):
        a=Image.open(f'{d}/g{i}_{NA}_{k}.png').convert('RGB');b=Image.open(f'{d}/g{i}_{NB}_{k}.png').convert('RGB');A=np.asarray(a).astype(int);B=np.asarray(b).astype(int)
        m=((A[:,:,0]>180)&(A[:,:,1]<90)&(A[:,:,2]<90))|((B[:,:,0]>180)&(B[:,:,1]<90)&(B[:,:,2]<90))
        if m.sum()<5: cx,cy,r=a.width//2,a.height//2,a.width//3
        else:
            ys,xs=np.nonzero(m);cx,cy=int(np.median(xs)),int(np.median(ys));r=max(60,int(max(np.percentile(xs,95)-np.percentile(xs,5),np.percentile(ys,95)-np.percentile(ys,5))*0.8))
        box=(cx-r,cy-r,cx+r,cy+r)
        for j,im in enumerate((a,b)): P.paste(im.crop(box).resize((S,S)),(240+(2*k+j)*S,60+i*S))
        D.text((240+2*k*S+6,60+i*S+4),NA,font=F,fill=(150,200,255));D.text((240+(2*k+1)*S+6,60+i*S+4),NB,font=F,fill=(255,170,90))
P.save(out);print(out,P.size)
