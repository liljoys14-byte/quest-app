#!/usr/bin/env python3
"""Découpage de la main à plat S06f (avant-bras + poignet + main en appui, vue de côté relevée).

PRÉPARATION POUR LE BANC SEULEMENT : rien n'est branché dans le moteur. Aucun redimensionnement du dessin, aucun os modifié.
Les limites entre doigts suivent les traits d'encre (ligne de partage des eaux à partir des axes des doigts).
Les parties d'un doigt cachées par un doigt plus proche ne sont PAS dessinées : elles sont prolongées par code (couleur la plus proche).
Usage : python3 tools/prep_main_plat.py <S06f.png> <sortie> [reference.json]
"""
import sys, json, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

SRC, OUT = sys.argv[1], sys.argv[2]
REF = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(__file__), "..", "assets", "garcon_profil", "main_plat_reference.json")
R = json.load(open(REF, encoding="utf8")); os.makedirs(OUT, exist_ok=True)
A = np.asarray(Image.open(SRC).convert("RGB")).astype(np.float32)
r, g, b = A[..., 0], A[..., 1], A[..., 2]; lum = A.mean(-1)
fond = (lum > 232) & (np.abs(r - g) < 14) & (np.abs(b - g) < 14)
violet = (r - g > 40) & (b - g > 40) & (lum > 110)
core = ~fond & ~violet
lab, n = ndi.label(core); core = lab == (1 + np.argmax(ndi.sum(core, lab, range(1, n + 1))))
core = ndi.binary_fill_holes(ndi.binary_opening(ndi.binary_fill_holes(core), iterations=1))
inner = ndi.binary_erosion(core, iterations=2)
_, idx = ndi.distance_transform_edt(~inner, return_indices=True)
C = A.copy(); m = ~inner; C[m] = A[idx[0][m], idx[1][m]]
alpha = np.clip(ndi.gaussian_filter(core.astype(np.float32), 0.7) * 2 - 0.5, 0, 1) * ndi.binary_dilation(core, iterations=1)
H, W = alpha.shape; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
P = {k: np.array(v, np.float32) for k, v in R["pivots"].items()}
CH = {**R["doigts"], "thumb": R["pouce"]}; ORD = R["ordre_profondeur"]; rc = R["racine"]

def poly_coord(pts):
    """pour chaque pixel : abscisse u le long de la ligne brisée (0 au premier point), écart latéral signé l, distance"""
    best = np.full((H, W), 1e9, np.float32); U = np.zeros((H, W), np.float32); Lt = np.zeros((H, W), np.float32); u0 = 0.0
    for i in range(len(pts) - 1):
        a, c = pts[i], pts[i + 1]; d = c - a; L = float(np.hypot(*d)); e = d / L
        t = (xx - a[0]) * e[0] + (yy - a[1]) * e[1]; tc = np.clip(t, 0 if i else -1e9, L if i < len(pts) - 2 else 1e9)
        px, py = a[0] + tc * e[0], a[1] + tc * e[1]; dd = np.hypot(xx - px, yy - py); mm = dd < best
        best[mm] = dd[mm]; U[mm] = (u0 + tc)[mm]; Lt[mm] = (-(xx - a[0]) * e[1] + (yy - a[1]) * e[0])[mm]; u0 += L
    return U, Lt, best
coord = {k: poly_coord([P[j] for j in js]) for k, js in CH.items()}
long_ = {k: [float(np.hypot(*(P[js[i + 1]] - P[js[i]]))) for i in range(3)] for k, js in CH.items()}

# ---- cellules des doigts : partage des eaux sur les traits d'encre, graines = axes des doigts ----
sombre = np.clip(255 - ndi.gaussian_filter(lum, 1.0) * 3.2, 0, 255).astype(np.uint8)
mk = Image.new("I", (W, H), 0); dr = ImageDraw.Draw(mk)
for i, k in enumerate(ORD):
    pts = [P[j] for j in CH[k]]; debut = pts[0] + (pts[1] - pts[0]) * (0.6 if k == "thumb" else 0.25)
    dr.line([tuple(map(float, debut))] + [tuple(map(float, p)) for p in pts[1:3]] + [tuple(map(float, pts[2] + (pts[3] - pts[2]) * 0.8))], fill=i + 1, width=9)
markers = np.asarray(mk).astype(np.int16).copy(); markers[~core] = -1
cell = ndi.watershed_ift(sombre, markers)
_, ic = ndi.distance_transform_edt(~(core & (cell > 0)), return_indices=True); cellf = cell[ic[0], ic[1]]   # trait d'encre du bord et frange anticrénelée : rattachés à la cellule la plus proche
cell = np.where(core, cellf, 0)      # frange anticrénelée : rattachée à la cellule la plus proche

# ---- pièces des doigts : partie libre (cellule) + racine fondue + partie cachée prolongée ----
alphas = {}; cols = {}; hw = {}; cache = {}; miroirs = {}
for i, k in enumerate(ORD):
    U, Lt, D = coord[k]; own = (cell == i + 1) & core & (D < 70)
    u_deb = rc["pouce_debut"] * long_[k][0] if k == "thumb" else 0.0
    ramp = np.clip((U - u_deb + rc["au_dessus"]) / (rc["au_dessus"] + rc["plein"]), 0, 1)
    utot = sum(long_[k])
    # demi-largeur du doigt le long de u, mesurée sur le côté VISIBLE (bord éloigné, jamais recouvert)
    nb = int(utot + 60); lo = np.zeros(nb); hi = np.zeros(nb)
    ui = np.clip(U[own].astype(int), 0, nb - 1); lv = Lt[own]
    np.minimum.at(lo, ui, lv); np.maximum.at(hi, ui, lv)
    demi = np.maximum(np.abs(lo), np.abs(hi)); demi = ndi.median_filter(demi, 25); demi = ndi.gaussian_filter1d(demi, 6)
    hw[k] = demi
    bande = (np.abs(Lt) <= demi[np.clip(U.astype(int), 0, nb - 1)] * 0.97) & (U > u_deb + rc["plein"]) & (U < utot + 40) & core
    plus_proche = np.isin(cell, [j + 1 for j in range(i + 1, len(ORD))])
    cachee = bande & plus_proche & ~own
    _, ix = ndi.distance_transform_edt(~ndi.binary_erosion(own, iterations=8), return_indices=True)       # loin du trait d'encre : la partie cachée prend la couleur de la peau, pas celle du contour
    Ck = C.copy(); Ck[cachee] = C[ix[0][cachee], ix[1][cachee]]
    # N.43 : la partie cachée reprend le dessin du côté VISIBLE du même doigt, en miroir autour de son axe (ombre et trait compris) ; à défaut, la couleur de peau la plus proche
    pts = [P[j] for j in CH[k]]; cum = np.cumsum([0] + long_[k]); yc, xc = np.where(cachee); Uc, Lc = U[yc, xc], Lt[yc, xc]
    sg = np.clip(np.searchsorted(cum, Uc, side="right") - 1, 0, 2); mx = np.zeros(len(Uc)); my = np.zeros(len(Uc))
    for s_ in range(3):
        e = (pts[s_ + 1] - pts[s_]) / long_[k][s_]; q = sg == s_; t = Uc[q] - cum[s_]
        mx[q] = pts[s_][0] + t * e[0] + Lc[q] * e[1]; my[q] = pts[s_][1] + t * e[1] - Lc[q] * e[0]
    mxi = np.clip(mx.round().astype(int), 0, W - 1); myi = np.clip(my.round().astype(int), 0, H - 1); ok = own[myi, mxi] & (lum[myi, mxi] < 105)      # pas de reflet ni d'étoile recopiés
    Ck[yc[ok], xc[ok]] = C[myi[ok], mxi[ok]]; miroir = int(ok.sum())
    lim = min(74.0, 1.25 * float(np.median(demi[10:max(int(utot), 20)])) + 4.0)      # N.43 : la cellule ne déborde pas sur les doigts voisins (filets parasites)
    a = alpha * ((cellf == i + 1) & (D < lim)) * ramp; a = np.where(cachee, np.clip((U - u_deb - rc["plein"]) / 40.0, 0, 1), a)      # la partie cachée apparaît progressivement après la racine
    alphas[k] = a.astype(np.float32); cols[k] = Ck; cache[k] = int(cachee.sum()); miroirs[k] = miroir

# ---- paume + poignet + avant-bras : tout le dessin, sans les parties libres des doigts ----
libre = np.zeros((H, W), np.float32)
for i, k in enumerate(ORD):
    U = coord[k][0]; u_deb = rc["pouce_debut"] * long_[k][0] if k == "thumb" else 0.0
    # N.43 : la paume se prolonge sous la racine de chaque doigt et s'arrête par un bord NET et arrondi (plus de voile flou quand un doigt se lève)
    Lt_ = coord[k][1]; dm = np.maximum(hw[k][np.clip(U.astype(int), 0, len(hw[k]) - 1)], 12.0)
    libre = np.maximum(libre, ((cellf == i + 1) & (coord[k][2] < 74)) * np.clip((U - u_deb - rc["plein"] - rc.get("moignon", 26) + 0.55 * Lt_ * Lt_ / dm) / 3.0, 0, 1))
ap = alpha * (1 - libre); Cp = C.copy()
# N.43 : surfaces cachées de la paume. La racine d'un doigt recouverte par un doigt plus proche est prolongée (couleur de la paume visible la plus proche, loin du trait) : pas de trou quand le doigt qui la cachait se lève. Prolongée par code, NON dessinée.
_, ipn = ndi.distance_transform_edt(~ndi.binary_erosion(ap > 0.9, iterations=6), return_indices=True); cache_paume = 0
for i, k in enumerate(ORD):
    U, Lt_, _d = coord[k]; u_deb = rc["pouce_debut"] * long_[k][0] if k == "thumb" else 0.0
    dm = np.maximum(hw[k][np.clip(U.astype(int), 0, len(hw[k]) - 1)], 12.0)
    band = (np.abs(Lt_) <= dm * 0.97) & (U > u_deb - 80) & (U < u_deb + rc["plein"] + rc.get("moignon", 26) - 0.55 * Lt_ * Lt_ / dm) & core & (ap < 0.9) & (alpha > 0.9)
    Cp[band] = C[ipn[0][band], ipn[1][band]]; ap[band] = 1.0; cache_paume += int(band.sum())
alphas["palm"] = ap; cols["palm"] = Cp
ORDRE = ["palm"] + ORD

def save_piece(name):
    a = alphas[name]; ys, xs = np.where(a > 0)
    x0, x1, y0, y1 = max(xs.min() - 2, 0), min(xs.max() + 3, W), max(ys.min() - 2, 0), min(ys.max() + 3, H)
    Image.fromarray(np.dstack([cols[name][y0:y1, x0:x1], a[y0:y1, x0:x1] * 255]).round().clip(0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, f"{name}.png"))
    return [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]
boxes = {k: save_piece(k) for k in ORDRE}
Image.fromarray(np.dstack([C, alpha * 255]).round().clip(0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, "main_sans_lisere.png"))

# ---- reconstruction au repos, carte des pièces ----
rec = np.zeros((H, W, 3), np.float32); ra = np.zeros((H, W), np.float32)
for k in ORDRE:
    a = alphas[k][..., None]; rec = cols[k] * a + rec * (1 - a); ra = alphas[k] + ra * (1 - alphas[k])
d = np.abs(rec - C * alpha[..., None]).mean(-1); zone = alpha > 0
ecart = {"pixels": int(zone.sum()), "couleur_moy": float(d[zone].mean()), "couleur_max": float(d[zone].max()), "pixels_ecart_sup_8": int((d[zone] > 8).sum()), "alpha_ecart_sup_10pc": int((np.abs(ra - alpha) > 0.1).sum())}
Image.fromarray(np.dstack([rec / np.maximum(ra, 1e-6)[..., None], ra * 255]).round().clip(0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, "reconstruction_repos.png"))
T = {"palm": (128, 128, 150), "thumb": (190, 80, 240), "index": (255, 80, 80), "middle": (255, 165, 40), "ring": (80, 200, 80), "little": (80, 130, 255)}
carte = np.full((H, W, 3), 255, np.float32)
for k in ORDRE:
    a = alphas[k][..., None] * 0.62; carte = (C * 0.5 + np.array(T[k], np.float32) * 0.5) * a / 0.62 * 0.62 + carte * (1 - a) if False else (C * 0.45 + np.array(T[k], np.float32) * 0.55) * alphas[k][..., None] + carte * (1 - alphas[k][..., None])
Image.fromarray(carte.round().clip(0, 255).astype(np.uint8)).save(os.path.join(OUT, "carte_pieces.png"))

# ---- mesures : longueurs dessinées comparées aux os existants, zones souples ----
ech = R["px_par_px_rig"]; mes = {}; zones = {}
try: OS = json.load(open(os.path.join(os.path.dirname(REF), "main_continue_decoupage.json"), encoding="utf8"))["mesures"]
except Exception: OS = {}
for k, js in CH.items():
    L = long_[k]; lw = [float(hw[k][int(min(sum(L[:i]), len(hw[k]) - 1))]) * 2 for i in range(3)]
    if lw[0] < 20: lw[0] = lw[1] * 1.15
    os_ = OS.get(k, {}).get("longueurs_px_rig")
    mes[k] = {"longueurs_dessinees_px_rig": [round(v / ech, 1) for v in L], "longueurs_os_px_rig": os_, "rapport_dessin_sur_os": [round(v / ech / o, 2) for v, o in zip(L, os_)] if os_ else None, "largeurs_px_rig": [round(v / ech, 1) for v in lw], "pixels_caches_prolonges": cache[k], "pixels_caches_en_miroir": miroirs[k]}
    for i, j in enumerate(js[:-1]): zones[j] = {"centre": [float(P[j][0]), float(P[j][1])], "rayon_px": round(max(lw[i], 30) * R["zone_souple_facteur"], 1)}
zones["wrist"] = {"centre": [float(P["wrist"][0]), float(P["wrist"][1])], "rayon_px": float(R["zone_poignet_px"])}
res = {"source": os.path.basename(SRC), "taille": [W, H], "px_par_px_rig": ech, "elevation_deg": R["elevation_deg"], "ordre_repos_dessous_vers_dessus": ORDRE, "boites": boxes,
       "cote": R.get("cote", "proche"), "ordre_profondeur": ORD, "pivots_px": {k: [float(v[0]), float(v[1])] for k, v in P.items()}, "chaines": CH, "zones_souples": zones, "ligne_poignet": R["ligne_poignet"], "pliage_poignet": R.get("pliage_poignet", 0.5), "centre_pli": R.get("centre_pli", R.get("pliage_poignet", 0.5)), "zone_poignet_main_px": R.get("zone_poignet_main_px", R["zone_poignet_px"]), "contacts": R["contacts"],
       "mesures": mes, "ecart_reconstruction": ecart, "pixels_caches_paume": cache_paume, "note": "PRÉPARATION POUR LE BANC : rien n'est branché dans le moteur. Parties cachées prolongées par code, non dessinées."}
json.dump(res, open(os.path.join(OUT, "main_plat_decoupage.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
print(json.dumps({"ecart": ecart, "mesures": mes}, ensure_ascii=False))
