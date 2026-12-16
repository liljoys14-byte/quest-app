#!/usr/bin/env python3
"""N.49 : découpe le dessin du poing fermé (même cadre que la pièce continue S06e) en régions liées aux os :
dos de la main (avec l'avant-bras), quatre doigts repliés, pouce replié. Les régions sont séparées par partage des eaux sur les traits d'encre.
Usage : python3 tools/prep_poing.py <dessin du poing 1024x1536> <dossier de sortie>"""
import sys, json, os, numpy as np
from PIL import Image
from scipy import ndimage as ndi
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
REF = json.load(open(os.path.join(os.path.dirname(__file__), "../assets/garcon_profil/poing_reference.json"), encoding="utf8"))
a = np.array(Image.open(src).convert("RGB")).astype(float); H, W = a.shape[:2]
gris = a.mean(2)
# N.50 : le liseré violet peint dans le dessin (halo clair à l'extérieur du trait d'encre) est retiré de la silhouette : le banc trace déjà le sien, sinon double contour
clair, _ = ndi.label(gris > 150); bord = np.unique(np.concatenate([clair[0], clair[-1], clair[:, 0], clair[:, -1]])); fond = np.isin(clair, bord[bord > 0])
sil = ndi.binary_fill_holes(~fond); sil = ndi.binary_opening(sil, iterations=2); al = ndi.gaussian_filter(sil.astype(float), 1.0)
cout = np.clip(255 - gris * 3.2, 0, 255)            # traits d'encre = coût élevé
cout = ndi.gaussian_filter(cout, 1.5).astype(np.uint8)
mk = np.zeros((H, W), np.int16); noms = ["palm", "index", "middle", "ring", "little", "thumb"]
for i, n in enumerate(noms):
    for seg in REF["graines"][n]:
        (x0, y0), (x1, y1) = seg
        for t in np.linspace(0, 1, 60):
            x, y = int(round(x0 + (x1 - x0) * t)), int(round(y0 + (y1 - y0) * t)); mk[y - 3:y + 4, x - 3:x + 4] = i + 1
cout[~sil] = 255
lab = ndi.watershed_ift(cout, mk); lab[~ndi.binary_dilation(sil, iterations=2)] = 0
wrist = np.array(REF["poignet"], float); ax = np.array(REF["axe_main"], float); ax /= np.linalg.norm(ax)
yy, xx = np.mgrid[0:H, 0:W]; along = (xx - wrist[0]) * ax[0] + (yy - wrist[1]) * ax[1]; lat = -(xx - wrist[0]) * ax[1] + (yy - wrist[1]) * ax[0]
info = {"source": os.path.basename(src), "taille": [W, H], "regions": {}, "poignet": REF["poignet"], "jointures": REF["jointures"]}
carte = np.zeros((H, W, 3), np.uint8); COL = [(120, 120, 150), (255, 80, 80), (255, 170, 40), (80, 200, 80), (80, 130, 255), (190, 80, 240)]
for i, n in enumerate(noms):
    m = ndi.binary_fill_holes(lab == i + 1) if n != "palm" else (lab == i + 1)
    w = ndi.gaussian_filter(ndi.binary_dilation(m, iterations=REF["recouvrement_px"]).astype(float), 1.5) * al   # léger recouvrement : pas de fissure entre régions
    rgba = np.dstack([a, w * 255]).clip(0, 255).astype(np.uint8); Image.fromarray(rgba, "RGBA").save(os.path.join(out, f"poing_{n}.png"))
    ys, xs = np.nonzero(m & sil); carte[m & sil] = COL[i]
    r = {"boite": [int(xs.min()), int(ys.min()), int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)], "pixels": int((m & sil).sum()),
         "centre": [round(float(xs.mean()), 1), round(float(ys.mean()), 1)], "bas_le_long_de_la_main": round(float(along[m & sil].max()), 1), "lateral_moyen": round(float(lat[m & sil].mean()), 1)}
    info["regions"][n] = r
Image.fromarray(carte).save(os.path.join(out, "carte_regions.png"))
json.dump(info, open(os.path.join(out, "poing_decoupage.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1); print(json.dumps(info["regions"]))
