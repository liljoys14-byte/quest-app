# N.60 : assemble les gifs (aller-retour de la transition du banc, trois vues côte à côte, nom de la configuration en tête). python3 gifs60.py dossier_images dossier_sortie
import sys,glob
from PIL import Image,ImageDraw,ImageFont
D,O=sys.argv[1],sys.argv[2]
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
NOMS=["Poing fermé","Prise d'une barre","Prise d'un haltère","Prise sphérique (balle)","Index fermé seul","Majeur fermé seul","Annulaire fermé seul","Auriculaire fermé seul","Pouce fermé seul","Index tendu, poignet incliné et fléchi","Poing, poignet en extension, avant-bras tourné","Semi-fermée, doigts écartés, rotation","Prise d'une barre, poignet en extension"]
VUES=["trois-quarts côté pouce","palmaire","latérale côté auriculaire"]
G={"N60_4_poing":[0],"N60_5_prises":[1,2,3],"N60_6_doigts_independants":[4,5,6,7,8],"N60_7_poignet_et_doigts":[9,10,11,12]}
for nom,L in G.items():
    fr=[]
    for i in L:
        fs=sorted(glob.glob('%s/%d/f*_0.png'%(D,i)));seq=[]
        for n,f in enumerate(fs):
            ims=[Image.open(f.replace('_0.png','_%d.png'%k)).convert('RGB') for k in range(3)];w,h=ims[0].size
            s=Image.new('RGB',(w*3,h+56),(20,19,26));d=ImageDraw.Draw(s)
            d.text((10,6),"N.60 · "+NOMS[i]+" · %d %%"%round(100*n/(len(fs)-1)),font=F(17),fill=(240,240,245))
            for k in range(3): d.text((k*w+10,32),VUES[k],font=F(13),fill=(190,170,240));s.paste(ims[k],(k*w,56))
            seq.append(s.quantize(96))
        seq=seq+[seq[-1]]*4+seq[-2:0:-1]+[seq[0]]*3
        fr+=seq
    fr[0].save('%s/%s.gif'%(O,nom),save_all=True,append_images=fr[1:],duration=110,loop=0,optimize=True);print(nom,len(fr))
