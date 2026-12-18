# N.61 étape 7 : planches (1) cartes des poids de la paume, (2) géométrie MATE sans annotation et (3) DIAGNOSTIC aux états critiques des trajets,
# pour l'étape 6 et les essais de l'étape 7 ; (4) gros plans recadrés sur les défauts. python3 planche_e7.py dossier_gros dossier_cartes prefixe
import sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
d,dc,out=sys.argv[1],sys.argv[2],sys.argv[3]
C=["Pince auriculaire 75 %","Pince auriculaire 100 %","Pince annulaire 75 %","Poing fermé 45 %","Opposition 90 %","Semi-fermée 95 %"]
VU=["dos 0°","profil 90°","paume 180°","profil 270°"]
V=[("e6","étape 6"),("Q","rotation"),("H1","géodésique"),("H2","tête au pouce")]
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',19);G=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
COL={"e6":(150,200,255),"Q":(255,170,90),"H1":(160,230,150),"H2":(230,150,230),"H5":(230,220,120)}
def planche(suf,titre,f):
    s=250;L=260;P=Image.new('RGB',(L+s*4,70+s*len(C)*len(V)),(20,20,26));D=ImageDraw.Draw(P);D.text((10,14),titre,font=G,fill=(235,235,240))
    for k,v in enumerate(VU):D.text((L+k*s+8,44),v,font=F,fill=(200,200,210))
    y=70
    for i,c in enumerate(C):
        for n,l in V:
            for k in range(4):P.paste(Image.open(f'{d}/g{i}_{n}{suf}_{k}.png').convert('RGB').resize((s,s)),(L+k*s,y))
            D.text((10,y+s//2-30),c,font=F,fill=(235,235,240));D.text((10,y+s//2+2),l,font=G,fill=COL[n]);y+=s
    P.save(f);print(f,P.size)
planche("","N.61 étape 7 : géométrie MATE sans annotation, états critiques des trajets",out+"_geometrie_mate.png")
planche("D","N.61 étape 7 : DIAGNOSTIC, auto-intersections réelles en rouge",out+"_diagnostic.png")
# cartes des poids
s=300;W=[("e6","étape 6 (rayon autour de l'axe)"),("H1","géodésique, mêmes noyaux"),("H2","tête du métacarpien et base de P1 au pouce"),("H5","bande élargie sur l'éminence")]
P=Image.new('RGB',(330+s*4,110+s*len(W)),(20,20,26));D=ImageDraw.Draw(P);D.text((10,14),"N.61 étape 7 : poids de la PAUME (rouge 1, bleu 0, gris = doigt seul), main ouverte",font=G,fill=(235,235,240))
for k,v in enumerate(VU):D.text((330+k*s+8,80),v,font=F,fill=(200,200,210))
for j,(n,l) in enumerate(W):
    for k in range(4):P.paste(Image.open(f'{dc}/poids_{n}_{k}.png').convert('RGB').resize((s,s)),(330+k*s,110+j*s))
    D.text((10,110+j*s+s//2-12),l[:30],font=F,fill=COL[n]);D.text((10,110+j*s+s//2+14),l[30:],font=F,fill=COL[n])
P.save(out+"_cartes_poids.png");print(out+"_cartes_poids.png",P.size)
# gros plans : cadre tiré des pixels rouges des diagnostics des quatre variantes
S=230;rows=[]
for i,c in enumerate(C):
    for k in range(4):
        A=[np.asarray(Image.open(f'{d}/g{i}_{n}D_{k}.png').convert('RGB')).astype(int) for n,_ in V]
        m=sum(((a[:,:,0]>180)&(a[:,:,1]<90)&(a[:,:,2]<90)).astype(int) for a in A)>0
        if m.sum()<30: continue
        ys,xs=np.nonzero(m);cx,cy=int(np.median(xs)),int(np.median(ys));r=max(70,int(max(np.percentile(xs,95)-np.percentile(xs,5),np.percentile(ys,95)-np.percentile(ys,5))*0.7))
        rows.append((c,VU[k],i,k,(cx-r,cy-r,cx+r,cy+r),int(m.sum())))
rows.sort(key=lambda x:-x[5]);rows=rows[:12]
P=Image.new('RGB',(300+S*8,110+S*len(rows)),(20,20,26));D=ImageDraw.Draw(P);D.text((10,14),"N.61 étape 7 : gros plans des défauts, mate puis diagnostic pour chaque variante",font=G,fill=(235,235,240))
for j,(n,l) in enumerate(V):D.text((300+j*2*S+8,70),l+" (mate | diag.)",font=F,fill=COL[n])
for r,(c,vu,i,k,bx,_) in enumerate(rows):
    y=110+r*S;D.text((10,y+S//2-24),c,font=F,fill=(235,235,240));D.text((10,y+S//2+4),vu,font=F,fill=(200,200,210))
    for j,(n,_) in enumerate(V):
        for q,suf in enumerate(("","D")):P.paste(Image.open(f'{d}/g{i}_{n}{suf}_{k}.png').convert('RGB').crop(bx).resize((S,S)),(300+(2*j+q)*S,y))
P.save(out+"_gros_plans.png");print(out+"_gros_plans.png",P.size)
