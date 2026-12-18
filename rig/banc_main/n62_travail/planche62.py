# assemble les images de planche62.cjs : lignes = poses, colonnes = six orientations
import sys,json
from PIL import Image,ImageDraw,ImageFont
d,titres,sortie=sys.argv[1],json.loads(sys.argv[2]),sys.argv[3]
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
w,h=260,380;P=Image.new('RGB',(6*w+150,len(titres)*h+30),(27,24,48));D=ImageDraw.Draw(P)
for j,y in enumerate([0,60,120,180,240,300]):D.text((150+j*w+100,6),f'{y}°',fill=(230,226,245),font=F)
for i,t in enumerate(titres):
  D.text((8,30+i*h+h//2),t,fill=(230,226,245),font=F)
  for j,y in enumerate([0,60,120,180,240,300]):P.paste(Image.open(f'{d}/p{i}_y{y}.png').convert('RGB').resize((w,h)),(150+j*w,30+i*h))
P.save(sortie,optimize=True);print(sortie,P.size)
