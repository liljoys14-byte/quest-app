#!/usr/bin/env python3
# N.58 : assemble les planches à partir des captures de planches58.cjs et de carte.cjs. python3 planches58.py dossier_captures dossier_cartes sortie
import sys,json,base64,io
from PIL import Image,ImageDraw,ImageFont
D,C,S=sys.argv[1:4];f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14);fb=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',15)
im=lambda x:Image.open(io.BytesIO(base64.b64decode(x['u'].split(',')[1]))).convert('RGB')
FOND=(20,19,26);BL=(235,235,245);VI=(185,167,255);JA=(255,210,90)
def legende(d,x,y):
    for k,c in enumerate([(77,79,97),(31,107,242),(26,204,89),(255,217,26),(255,31,26)]):
        d.rectangle((x+k*52,y,x+k*52+44,y+14),fill=c);d.text((x+k*52+4,y+16),str(k)+(' px' if k<4 else ' px +'),fill=BL,font=f)
# 1 six orientations
L=json.load(open(D+'/p1.json'));ims=[im(x) for x in L];w,h=ims[0].size;G=170;P=Image.new('RGB',(G+6*w,6*(h+4)+64),FOND);d=ImageDraw.Draw(P)
d.text((8,6),"N.58 · même pose : relaxation de référence (processeur, Gauss-Seidel 4 passes) et relaxation par la carte graphique (Jacobi 6 passes, poids 0,8) · géométrie seule, six orientations",fill=BL,font=fb)
for k in range(6):d.text((G+k*w+6,34),L[k]['r'],fill=VI,font=f)
for i,x in enumerate(L):
    r,c=i//6,i%6;Y=58+r*(h+4);P.paste(ims[i],(G+c*w,Y))
    if c==0:d.text((6,Y+20),x['c'],fill=BL,font=f);d.text((6,Y+44),x['o'],fill=JA if 'carte' in x['o'] else VI,font=f)
P.save(S+'/N58_1_reference_et_carte_graphique_six_orientations.png')
# 2 cartes thermiques
L=json.load(open(C+'/cartes.json'));ims=[im(x) for x in L];w,h=ims[0].size
def carte(sel,nom,titre):
    nl=len(sel)//6;P=Image.new('RGB',(G+6*w,nl*(h+4)+110),FOND);d=ImageDraw.Draw(P);d.text((8,6),titre,fill=BL,font=fb);legende(d,8,34)
    for k in range(6):d.text((G+k*w+6,78),L[sel[k]]['o'],fill=VI,font=f)
    for i,j in enumerate(sel):
        X,Y=G+(i%6)*w,102+(i//6)*(h+4);P.paste(ims[j],(X,Y))
        if i%6==0:
            t=L[j]['c'].split(' · ');d.text((6,Y+20),t[0],fill=BL,font=f);d.text((6,Y+44),t[1],fill=JA,font=f)
    P.save(nom)
T="N.58 · carte thermique des écarts entre la référence du processeur et la relaxation par la carte graphique (6 passes, poids 0,8) · px natifs, main de 629 px"
carte(list(range(0,24)),S+'/N58_2a_carte_thermique_des_ecarts.png',T);carte(list(range(24,48)),S+'/N58_2b_carte_thermique_des_ecarts.png',T+" (suite)")
# 3 gros plans
L=json.load(open(D+'/p3.json'));ims=[im(x) for x in L];w,h=ims[0].size;nl=len(L)//5;P=Image.new('RGB',(5*w,nl*(h+26)+96),FOND);d=ImageDraw.Draw(P)
d.text((8,6),"N.58 · gros plans des plis et des articulations : référence, carte graphique, carte des écarts, puis rendu manga",fill=BL,font=fb);legende(d,8,34)
for k in range(5):d.text((k*w+6,74),L[k]['o'],fill=VI,font=f)
for i,x in enumerate(L):
    r,c=i//5,i%5;Y=96+r*(h+26);P.paste(ims[i],(c*w,Y+22))
    if c==0:d.text((6,Y+3),x['c']+' · '+x['r'],fill=JA,font=f)
P.save(S+'/N58_3_gros_plans_plis_et_articulations.png')
