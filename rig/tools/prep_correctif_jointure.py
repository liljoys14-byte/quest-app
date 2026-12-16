#!/usr/bin/env python3
"""Reporte un dessin de jointure pliée sur la surface du doigt (N.38).
Le dessin est fait par-dessus un rendu du banc ; la carte de surface du même rendu donne, pour chaque pixel,
sa position sur le doigt (u le long du doigt, angle autour). On en tire une pièce en coordonnées de surface :
lignes = le long du doigt, de -1 à +1 demi-étendue autour de l'articulation ; colonnes = 0,5 + 0,5 sin(tour), face dorsale.
Usage : python3 tools/prep_correctif_jointure.py <dessin.png> <carte.png> <reperes.json> <dossier du découpage> <sortie>"""
import sys, json, os
import numpy as np
from PIL import Image, ImageFilter
from scipy.interpolate import griddata
des, car, rf, dec, out = sys.argv[1:6]
R = json.load(open(rf, encoding="utf8")); nom = R["doigt"]; os.makedirs(out, exist_ok=True)
D = json.load(open(os.path.join(dec, "main_continue_decoupage.json"), encoding="utf8")); P = D["pivots_px"]
pts = [np.array(P[f"{nom}_{k}"], float) for k in ("mcp", "pip", "dip", "tip")]; L = [float(np.linalg.norm(pts[i + 1] - pts[i])) for i in range(3)]
U3 = sum(L); j = ("mcp", "pip", "dip").index(R["articulation"]); uj = sum(L[:j]); rj = R["demi_etendue_en_rayons_de_zone"] * D["zones_souples"][f"{nom}_{R['articulation']}"]["rayon_px"]
d = Image.open(des).convert("RGB"); d = d.crop((R["toile_decalage_x"], 0, R["toile_decalage_x"] + d.height, d.height)).rotate(R["rotation_deg"]).crop(tuple(R["cadre_carte_dans_1024"]))
c = np.array(Image.open(car).convert("RGBA")).astype(float); d = np.array(d.resize((c.shape[1], c.shape[0]), Image.LANCZOS)).astype(float)
ok = c[..., 3] > 250; u = (c[..., 0] + c[..., 1] / 255.) / 255. * U3; ph = c[..., 2] / 255. * 2 * np.pi
t = (u - uj) / rj; x = 0.5 + 0.5 * np.sin(ph); sel = ok & (np.cos(ph) > 0.12) & (np.abs(t) < 1.15) & (d.min(2) < 236)
W, H = R["taille"]; gx, gy = np.meshgrid((np.arange(W) + .5) / W, (np.arange(H) + .5) / H * 2 - 1)
pc = np.stack([x[sel], t[sel] * 0.5 + 0.5], 1); o = np.zeros((H, W, 4))
for k in range(3): o[..., k] = griddata(pc, d[sel][:, k], (gx, gy * 0.5 + 0.5), method="linear")
vu = ~np.isnan(o[..., 0]); o[~vu] = 0
# couleur ramenée vers le dos du doigt de référence, comme les bandes
ref = np.array(Image.open(os.path.join(dec, nom + ".png")).convert("RGBA")).astype(float); ref = ref[ref[..., 3] > 250][:, :3]; q = [10, 30, 50, 70, 90]; f = R["force_couleur"]; src = o[vu][:, :3]
for k in range(3):
    a = np.concatenate([[0], np.percentile(src[:, k], q), [255]]); b = np.concatenate([[0], np.percentile(ref[:, k], q), [255]]); o[..., k] = (1 - f) * o[..., k] + f * np.interp(o[..., k], a, b)
sm = lambda v, a, b: np.clip((b - v) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((b - v) / (b - a), 0, 1))
al = sm(np.abs(2 * gx - 1), *R["bord_tour"]) * sm(np.abs(gy), *R["bord_long"]) * vu
o[..., 3] = al * 255
Image.fromarray(o.clip(0, 255).astype("uint8"), "RGBA").save(os.path.join(out, f"{nom}_jointure.png"))
Image.fromarray(o[..., :3].clip(0, 255).astype("uint8")).resize((W * 3, H * 3), Image.LANCZOS).save(os.path.join(out, f"{nom}_jointure_apercu.png"))
print(json.dumps({"uj": uj, "demi_etendue_px": rj, "pixels_utilises": int(sel.sum()), "couverture": float(vu.mean()), "mediane": np.median(src, 0).tolist()}))
