"""Rend transparents les fonds blancs ENFERMÉS d'une texture de correctif (ex. le blanc entre l'avant-bras, le bras et la tête
quand la main touche la tête : le nettoyage du halo part de l'extérieur et ne les atteint pas, ils sortaient en taches blanches).
Fond = pixels clairs ou roses (halo) formant une composante de plus de AIRE px ; les étoiles et reflets sont bien plus petits.
Usage : python3 tools/clean_holes.py texture.png [aire=400]"""
import sys, numpy as np, cv2
from PIL import Image
p = sys.argv[1]; amin = int(sys.argv[2]) if len(sys.argv) > 2 else 400
im = np.asarray(Image.open(p).convert('RGBA')).copy(); r, g, b, a = [im[..., i].astype(int) for i in range(4)]
bg = ((np.minimum(np.minimum(r, g), b) > 170) | ((r > 150) & (b > 170) & (g < r - 15) & (b >= r - 10))) & (a > 0)   # blanc, ou halo violet clair
n, lab, st, _ = cv2.connectedComponentsWithStats(bg.astype(np.uint8), connectivity=8)
kill = np.isin(lab, [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > amin]); kill = cv2.dilate(kill.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
print('composantes de fond enfermé :', int(sum(st[i, cv2.CC_STAT_AREA] > amin for i in range(1, n))), '; pixels rendus transparents :', int((kill & (a > 0)).sum()))
im[..., 3][kill] = 0; Image.fromarray(im).save(p)
