import sys,json,base64,io
from PIL import Image
o=sys.argv[1];U=json.load(open(o+'.json'));ims=[Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB') for u in U]
n=len(ims);c=min(n,int(sys.argv[2]) if len(sys.argv)>2 else 3);r=(n+c-1)//c;w,h=ims[0].size;S=Image.new('RGB',(c*w,r*h))
for i,im in enumerate(ims):S.paste(im,((i%c)*w,(i//c)*h))
S.save(o)
