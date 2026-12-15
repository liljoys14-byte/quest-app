"""Correction des proportions d'une ressource dessinée SEGMENT PAR SEGMENT, le long d'un axe horizontal :
les repères du dessin (bout, plis des articulations, poignet…) sont amenés sur les positions voulues par le rig.
La correspondance est une courbe monotone lisse (PCHIP) : pas de cassure d'échelle aux articulations.
Le squelette n'est jamais modifié ; l'original est conservé à part.
Usage : python3 tools/correct_segments.py entree.png sortie.png "x_src:x_dst,x_src:x_dst,..." """
import sys, json, numpy as np, cv2
from scipy.interpolate import PchipInterpolator
src, dst, spec = sys.argv[1:4]; pts = sorted(tuple(float(v) for v in p.split(':')) for p in spec.split(','))
im = cv2.imread(src, cv2.IMREAD_UNCHANGED); h, w = im.shape[:2]
xs = [0.0] + [p[0] for p in pts] + [w - 1.0]; xd = [0.0] + [p[1] for p in pts] + [w - 1.0]
inv = PchipInterpolator(xd, xs); X = inv(np.arange(w)).astype(np.float32)
mapx = np.repeat(X[None, :], h, 0); mapy = np.repeat(np.arange(h, dtype=np.float32)[:, None], w, 1)
out = cv2.remap(im, mapx, mapy, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REPLICATE); cv2.imwrite(dst, out)
d = np.gradient(X); print(json.dumps({"echelle_locale_min": round(float(1 / d.max()), 3), "echelle_locale_max": round(float(1 / d.min()), 3), "segments": [[pts[i][0], pts[i + 1][0], round((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]), 3)] for i in range(len(pts) - 1)]}))
