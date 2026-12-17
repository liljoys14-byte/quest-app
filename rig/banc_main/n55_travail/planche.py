# Assemble une planche : python3 planche.py sortie.png "Titre" "étiquettes de colonnes séparées par |" ligne1.png.json:"étiquette" ...
import sys,json,base64,io
from PIL import Image,ImageDraw,ImageFont
out,titre,cols=sys.argv[1],sys.argv[2],sys.argv[3].split('|');rows=[a.split('::') for a in sys.argv[4:]]
def F(s):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',):
        try: return ImageFont.truetype(p,s)
        except Exception: pass
    return ImageFont.load_default()
ims=[[Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).convert('RGB') for x in json.load(open(f))] for f,_ in rows]
w,h=ims[0][0].size;L=250;T=96;W=L+w*len(cols);H=T+h*len(rows)+10;S=Image.new('RGB',(W,H),(20,19,26));d=ImageDraw.Draw(S)
d.text((16,12),titre,font=F(26),fill=(240,240,245))
for i,c in enumerate(cols): d.text((L+i*w+10,62),c,font=F(17),fill=(190,170,240))
for j,(f,lab) in enumerate(rows):
    y=T+j*h
    for k,line in enumerate(lab.split('\\n')): d.text((14,y+h//2-22+k*22),line,font=F(17),fill=(230,230,235))
    for i,im in enumerate(ims[j][:len(cols)]): S.paste(im.resize((w,h)),(L+i*w,y))
S.save(out);print(out,S.size)
