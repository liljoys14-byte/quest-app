import sys,glob
from PIL import Image
d,out,ms,k,ar=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5])
fr=[]
for f in sorted(glob.glob(d+'/f*_0.png')):
    ims=[Image.open(f.replace('_0.png','_%d.png'%i)).convert('RGB') for i in range(k)];w,h=ims[0].size;s=Image.new('RGB',(w*k,h))
    for i,im in enumerate(ims):s.paste(im,(i*w,0))
    fr.append(s.quantize(96))
if ar:fr=fr+fr[-2:0:-1]
fr[0].save(out,save_all=True,append_images=fr[1:],duration=ms,loop=0,optimize=True);print(out,len(fr))
