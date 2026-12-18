# assemble un gif aller-retour, deux variantes côte à côte : python3 gif61.py dossier sortie.gif "titre" ms
import sys,glob
from PIL import Image,ImageDraw,ImageFont
d,o,t,ms=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]);import os;NA,NB=os.environ.get('NA','N60'),os.environ.get('NB','N61');F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',18)
A=sorted(glob.glob(d+'/'+NA+'_*.png'));fr=[]
for i,f in enumerate(A):
    a=Image.open(f).convert('RGB');b=Image.open(f.replace('/'+NA+'_','/'+NB+'_')).convert('RGB');w,h=a.size;w2,h2=w//2,h//2
    s=Image.new('RGB',(w2*2,h2+40),(20,19,26));s.paste(a.resize((w2,h2)),(0,40));s.paste(b.resize((w2,h2)),(w2,40));D=ImageDraw.Draw(s)
    D.text((8,4),t+'  %d %%'%round(100*i/(len(A)-1)),font=F,fill=(235,235,240));D.text((8,22),NA,font=F,fill=(150,200,255));D.text((w2+8,22),NB,font=F,fill=(255,170,90));fr.append(s)
fr=fr+fr[-2:0:-1];fr[0].save(o,save_all=True,append_images=fr[1:],duration=ms,loop=0);print(o,len(fr))
