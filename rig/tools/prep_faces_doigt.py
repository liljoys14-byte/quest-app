#!/usr/bin/env python3
"""Redresse les vues latérale et palmaire d'un doigt (planche S06m) en bandes pour le tube du banc (N.36).
Bande : lignes = longueur du doigt (jointure MCP -> bout), colonnes = tour (latérale : bord dorsal -> bord palmaire).
Usage : python3 tools/prep_faces_doigt.py <planche.png> <reperes.json> <dossier du découpage> <sortie>
L'échelle le long du doigt est celle de la planche entre IPP et bout (aucun étirement) ; la couleur est ramenée
sur celle du dos du même doigt dans la référence continue (même courbe pour les trois vues)."""
import sys, json, os
import numpy as np
from PIL import Image, ImageFilter
pl, rf, dec, out = sys.argv[1:5]
R = json.load(open(rf, encoding="utf8")); nom = R["doigt"]; os.makedirs(out, exist_ok=True)
D = json.load(open(os.path.join(dec, "main_continue_decoupage.json"), encoding="utf8")); P = D["pivots_px"]
pts = [np.array(P[f"{nom}_{k}"], float) for k in ("mcp", "pip", "dip", "tip")]
L = [float(np.linalg.norm(pts[i + 1] - pts[i])) for i in range(3)]; u1, u2, U3 = L[0], L[0] + L[1], sum(L)
a = np.array(Image.open(pl).convert("RGB")).astype(float); m = a.min(2) < 236
ech = (R["x_bout"] - R["x_pip"]) / (U3 - u1)          # px de la planche par px natif de la référence
def xde(u):                                           # IPP, IPD et bout calés ; en amont, même échelle
    if u >= u2: return R["x_dip"] + (u - u2) * (R["x_bout"] - R["x_dip"]) / (U3 - u2)
    if u >= u1: return R["x_pip"] + (u - u1) * (R["x_dip"] - R["x_pip"]) / (u2 - u1)
    return R["x_pip"] - (u1 - u) * ech
def bords(vue):
    y0, y1 = R["vues"][vue]; W = a.shape[1]; t = np.full(W, np.nan); b = np.full(W, np.nan)
    for x in range(W):
        c = np.where(m[y0:y1, x])[0]
        if len(c) > 6: t[x], b[x] = y0 + c.min(), y0 + c.max()
    return t, b
def courbe():                                         # couleur : dos de la planche -> dos du doigt de référence
    y0, y1 = R["vues"]["dorsal"]; t, b = bords("dorsal"); px = []
    for x in range(int(xde(u1 * .6)), int(R["x_bout"] - 60)):
        px.append(a[int(t[x] + 14):int(b[x] - 14), x])
    src = np.concatenate(px); ref = np.array(Image.open(os.path.join(dec, nom + ".png")).convert("RGBA")).astype(float)
    ref = ref[ref[..., 3] > 250][:, :3]; q = [10, 30, 50, 70, 90]
    return [(np.concatenate([[0], np.percentile(src[:, k], q), [255]]), np.concatenate([[0], np.percentile(ref[:, k], q), [255]])) for k in range(3)], np.median(src, 0), np.median(ref, 0)
C, ms, mr = courbe()
def bande(vue):
    NB, NA = R["bande"]; t, b = bords(vue); o = np.zeros((NA, NB, 3)); ins0 = R["retrait_contour_px"]; xmin = np.where(~np.isnan(t))[0].min() + 4
    for i in range(NA):
        x = min(max(xde(i / (NA - 1) * U3), xmin), R["x_bout"] - 10); x0 = int(x); f = x - x0
        yt = t[x0] * (1 - f) + t[x0 + 1] * f; yb = b[x0] * (1 - f) + b[x0 + 1] * f; ins = min(ins0, .3 * (yb - yt))
        ys = yt + ins + (yb - yt - 2 * ins) * np.linspace(0, 1, NB); yi = np.clip(ys.astype(int), 0, a.shape[0] - 2); g = (ys - yi)[:, None]
        col = lambda X: a[yi, X] * (1 - g) + a[yi + 1, X] * g
        o[i] = col(x0) * (1 - f) + col(x0 + 1) * f
    brut = o.copy()
    # racine : en amont de la commissure la planche montre le dos de la main (et son étoile), pas une face du doigt ;
    # on y prolonge la peau de la phalange proximale (aller-retour dans la zone source), avec un fondu
    r0, lo, hi = [int(round(v / U3 * (NA - 1))) for v in R["racine_u"][vue]]; src = o.copy()
    for i in range(r0 + 10):
        k = (r0 - i) % (2 * (hi - lo)); k = lo + (k if k < hi - lo else 2 * (hi - lo) - k); w = min(1., max(0., (r0 + 10 - i) / 20.))
        o[i] = src[i] * (1 - w) + src[k] * w
    f = R.get("force_couleur", 1.0)                    # 1 = couleur du dos de la référence, 0 = couleur de la planche
    for k in range(3): o[..., k] = (1 - f) * o[..., k] + f * np.interp(o[..., k], C[k][0], C[k][1])
    return brut, o, t, b
info = {"doigt": nom, "longueurs_reference_px": L, "echelle_planche_par_px_natif": ech, "mediane_dos_planche": ms.tolist(), "mediane_dos_reference": mr.tolist(), "x_jointure_mcp_theorique": xde(0), "vues": {}}
dt, db = bords("dorsal")
for vue in ("lateral", "palmar"):
    brut, o, t, b = bande(vue)
    Image.fromarray(brut.clip(0, 255).astype("uint8")).save(os.path.join(out, f"{nom}_{vue}_brut.png"))
    im = Image.fromarray(o.clip(0, 255).astype("uint8"))
    if R.get("nettete"): im = im.filter(ImageFilter.UnsharpMask(radius=R["nettete"][0], percent=R["nettete"][1], threshold=2))
    im.save(os.path.join(out, f"{nom}_{vue}.png"))
    xs = [int(xde(u)) for u in (u1 * .75, (u1 + u2) / 2, (u2 + U3) / 2)]
    info["vues"][vue] = {"hauteur_px_planche": [float(b[x] - t[x]) for x in xs], "rapport_a_la_largeur_du_dos": [float((b[x] - t[x]) / (db[x] - dt[x])) for x in xs], "mediane_bande": np.median(o.reshape(-1, 3), 0).tolist()}
# profils mesurés sur la planche, en px natifs de la référence, tous les 2 px depuis la jointure MCP :
# demi-épaisseur dorsale et palmaire (vue de côté, autour de l'axe ajusté sur les phalanges) et largeur (vue de dos)
lt, lb = bords("lateral"); us = np.arange(0, U3 + 0.01, 2.0); xs = np.array([min(max(xde(u), 96), R["x_bout"] + 6) for u in us]).astype(int)
mid = (lt[xs] + lb[xs]) / 2; sel = (us > 0.5 * u1) & (us < u2); ax = np.polyfit(xs[sel], mid[sel], 1); axe_y = np.polyval(ax, xs)
prof = {"du": 2.0, "hd": ((axe_y - lt[xs]) / ech).round(2).tolist(), "hp": ((lb[xs] - axe_y) / ech).round(2).tolist(), "wd": ((db[xs] - dt[xs]) / ech).round(2).tolist()}
json.dump(prof, open(os.path.join(out, f"{nom}_profil.json"), "w")); info["profil"] = {"pente_axe": float(ax[0]), "hd_min_max": [min(prof["hd"]), max(prof["hd"])], "hp_min_max": [min(prof["hp"]), max(prof["hp"])]}
json.dump(info, open(os.path.join(out, f"faces_{nom}.json"), "w", encoding="utf8"), indent=1, ensure_ascii=False); print(json.dumps(info, indent=1, ensure_ascii=False))
