# compare les silhouettes de deux variantes (silhouette61.cjs) : aire, intersection sur union, pixels changés, par configuration et par vue
import sys,glob,os
from PIL import Image
import numpy as np
D,A,B=sys.argv[1:4]
def m(f):
    a=np.asarray(Image.open(f).convert('L')).astype(int);bg=a[0,0];return np.abs(a-bg)>12
rows=[]
for fa in sorted(glob.glob(os.path.join(D,A+'__*.png'))):
    fb=fa.replace('/'+A+'__','/'+B+'__')
    if not os.path.exists(fb): continue
    x,y=m(fa),m(fb);i=(x&y).sum();u=(x|y).sum()
    _,c,v=os.path.basename(fa)[:-4].split('__')
    rows.append((c,v,x.sum(),y.sum(),i/u if u else 1,(x^y).sum()))
print('configuration | vue | aire %s | aire %s | IoU | pixels changés (rendu 330 px)'%(A,B))
for r in rows: print('%s | %s | %d | %d | %.4f | %d'%r)
print('IoU minimale : %.4f (%s, %s)'%min((r[4],r[0],r[1]) for r in rows))
