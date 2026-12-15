"""Retire d'une texture de corps les FRAGMENTS détachés de la silhouette dans une zone (restes semi-transparents de l'ancienne
tenue autour du corps nu : la tenue était plus large que le corps). On garde la plus grande composante opaque, dilatée de 3 px.
Usage : python3 tools/clean_fragments.py texture.png x0 y0 x1 y1   (réécrit texture.png et texture.webp)"""
import sys, numpy as np, cv2
from PIL import Image
p = sys.argv[1]; x0, y0, x1, y1 = map(int, sys.argv[2:6]); im = np.array(Image.open(p).convert('RGBA')); a = im[..., 3]
core = cv2.morphologyEx((a > 128).astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); n, lab, st, _ = cv2.connectedComponentsWithStats(core, 8)
big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); keep = cv2.dilate((lab == big).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))) > 0
zone = np.zeros_like(keep); zone[y0:y1, x0:x1] = True; kill = zone & ~keep & (a > 0); print('pixels retirés', int(kill.sum()), '; somme alpha', int(a[kill].sum()))
im[kill] = 0; Image.fromarray(im, 'RGBA').save(p); Image.open(p).save(p[:-4] + '.webp', 'WEBP', quality=95, method=6)
