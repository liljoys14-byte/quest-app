# N.61 étape 6 : planches (1) géométrie mate sans annotation, (2) diagnostic (auto-intersections en rouge), (3) gros plans recadrés sur les défauts :
# mate et diagnostic côte à côte, candidat / étape 6. python3 planche_e6.py dossier sortie_prefixe
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
d,out=sys.argv[1],sys.argv[2]
C=["Pince pouce-index","Pince pouce-majeur","Pince pouce-annulaire","Pince pouce-auriculaire","Poing fermé","Index tendu","Opposition du pouce","Index fermé seul","Main semi-fermée","Annulaire fermé seul","Écartement des doigts"]
VU=["dos 0°","profil 90°","paume 180°","profil 270°"]
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20);G=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',26)
def planche(V,lab,titre,f):
    s=300;L=250;P=Image.new('RGB',(L+s*4,70+s*len(C)*len(V)),(20,20,26));D=ImageDraw.Draw(P);D.text((10,14),titre,font=G,fill=(235,235,240))
    for k,v in enumerate(VU):D.text((L+k*s+8,44),v,font=F,fill=(200,200,210))
    y=70
    for i,c in enumerate(C):
        for n,l in zip(V,lab):
            for k in range(4):P.paste(Image.open(f'{d}/g{i}_{n}_{k}.png').convert('RGB').resize((s,s)),(L+k*s,y))
            D.text((10,y+s//2-30),c[:22],font=F,fill=(235,235,240));D.text((10,y+s//2+2),l,font=G,fill=(150,200,255) if 'cand' in n else (255,170,90));y+=s
    P.save(f);print(f,P.size)
planche(["candidat","etape6"],["candidat","étape 6"],"N.61 étape 6 : géométrie MATE sans annotation, candidat / étape 6",out+"_geometrie_mate.png")
planche(["candidatD","etape6D"],["candidat","étape 6"],"N.61 étape 6 : DIAGNOSTIC, auto-intersections réelles en rouge",out+"_diagnostic.png")
# gros plans : cadre tiré des images de diagnostic (pixels rouges des deux variantes), appliqué aux quatre images
S=260;rows=[]
for i,c in enumerate(C):
    for k in range(4):
        A=[np.asarray(Image.open(f'{d}/g{i}_{n}_{k}.png').convert('RGB')).astype(int) for n in ("candidatD","etape6D")]
        m=sum(((a[:,:,0]>180)&(a[:,:,1]<90)&(a[:,:,2]<90)).astype(int) for a in A)>0
        if m.sum()<30: continue
        ys,xs=np.nonzero(m);cx,cy=int(np.median(xs)),int(np.median(ys));r=max(70,int(max(np.percentile(xs,95)-np.percentile(xs,5),np.percentile(ys,95)-np.percentile(ys,5))*0.7))
        rows.append((c,VU[k],i,k,(cx-r,cy-r,cx+r,cy+r),int(m.sum())))
rows.sort(key=lambda x:-x[5]);rows=rows[:22]
P=Image.new('RGB',(330+S*4,100+S*len(rows)),(20,20,26));D=ImageDraw.Draw(P);D.text((10,14),"N.61 étape 6 : gros plans des défauts (doigts, commissures, plis), mate et diagnostic",font=G,fill=(235,235,240))
for j,t in enumerate(["candidat mate","étape 6 mate","candidat diagnostic","étape 6 diagnostic"]):D.text((330+j*S+8,60),t,font=F,fill=(150,200,255) if 'cand' in t else (255,170,90))
for q,(c,vu,i,k,box,_) in enumerate(rows):
    y=100+q*S;D.text((10,y+S//2-24),c[:26],font=F,fill=(235,235,240));D.text((10,y+S//2+4),vu,font=F,fill=(200,200,210))
    for j,n in enumerate(("candidat","etape6","candidatD","etape6D")):P.paste(Image.open(f'{d}/g{i}_{n}_{k}.png').convert('RGB').crop(box).resize((S,S)),(330+j*S,y))
P.save(out+"_gros_plans.png");print(out+"_gros_plans.png",P.size)
