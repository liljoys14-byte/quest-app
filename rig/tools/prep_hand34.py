#!/usr/bin/env python3
"""Découpage anatomique de la main trois-quarts S06d (référence maîtresse validée par Kenny le 15/12/2026).

PRÉPARATION SEULEMENT : aucune pièce n'est branchée dans le moteur. Le dessin n'est JAMAIS redimensionné
ni déformé : les pièces sont des découpes de l'image maîtresse à sa résolution native.

Usage : python3 tools/prep_hand34.py <S06d_maitresse_1254.png> <dossier de sortie> [reference.json]
"""
import sys, json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC, OUT = sys.argv[1], sys.argv[2]
REF = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(__file__), "..", "assets", "garcon_profil", "main34_reference.json")
R = json.load(open(REF, encoding="utf8"))
os.makedirs(OUT, exist_ok=True)

im = Image.open(SRC).convert("RGB")
A = np.asarray(im).astype(np.float32)
H, W = A.shape[:2]
r, g, b = A[..., 0], A[..., 1], A[..., 2]
lum = A.mean(-1)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

# ---------- 1. silhouette : fond blanc et liseré magenta retirés ----------
fond = (lum > 232) & (np.abs(r - g) < 14) & (np.abs(b - g) < 14)
magenta = (r - g > 40) & (b - g > 40) & (lum > 110)
core = ~fond & ~magenta
lab, n = ndi.label(core)
core = lab == (1 + np.argmax(ndi.sum(core, lab, range(1, n + 1))))
core = ndi.binary_fill_holes(core)
core = ndi.binary_opening(core, iterations=1)
core = ndi.binary_fill_holes(core)
# bord : alpha adouci, couleur du bord reprise à l'intérieur (pas de frange magenta)
inner = ndi.binary_erosion(core, iterations=2)
_, idx = ndi.distance_transform_edt(~inner, return_indices=True)
C = A.copy()
bord = core & ~inner
C[bord] = A[idx[0][bord], idx[1][bord]]
ext = ~core
C[ext] = A[idx[0][ext], idx[1][ext]]          # couleur prolongée hors silhouette (pour l'anticrénelage)
alpha = np.clip(ndi.gaussian_filter(core.astype(np.float32), 0.7) * 2 - 0.5, 0, 1) * ndi.binary_dilation(core, iterations=1)
mask = alpha > 0

# ---------- 2. repères ----------
P = {k: np.array(v, np.float32) for k, v in R["pivots"].items()}
DOIGTS = R["doigts"]                      # nom -> [mcp, ip1, ip2, bout]
def seg_dist(p, a, c):
    """distance du champ de pixels au segment a-c, et paramètre de projection"""
    d = c - a; L2 = float(d @ d)
    t = ((xx - a[0]) * d[0] + (yy - a[1]) * d[1]) / L2
    tc = np.clip(t, 0, 1)
    return np.hypot(xx - (a[0] + tc * d[0]), yy - (a[1] + tc * d[1])), t

def poly_dist(pts):
    best = np.full((H, W), 1e9, np.float32); seg = np.zeros((H, W), np.int8); tt = np.zeros((H, W), np.float32)
    for i in range(len(pts) - 1):
        d, t = seg_dist(None, pts[i], pts[i + 1])
        m = d < best
        best[m] = d[m]; seg[m] = i; tt[m] = t[m]
    return best, seg, tt

# courbe des commissures : limite distale de la paume (fonction de x)
cw = np.array(R["courbe_commissures"], np.float32)
yc = np.interp(xx, cw[:, 0], cw[:, 1]).astype(np.float32)
sous = yy - yc                               # > 0 : côté doigts (distal)
# ligne du pouce : du creux pouce / index vers la base du premier métacarpien
Wp, Qp = np.array(R["ligne_pouce"][0], np.float32), np.array(R["ligne_pouce"][1], np.float32)
tdir = (Qp - Wp) / np.linalg.norm(Qp - Wp)
nrm = np.array([-tdir[1], tdir[0]], np.float32)            # vers la paume (x croissant)
if nrm[0] < 0: nrm = -nrm
dT = (xx - Wp[0]) * nrm[0] + (yy - Wp[1]) * nrm[1]         # > 0 : côté paume
ytop = R["pouce_haut_y"]

ov = R["recouvrement"]                   # px natifs
# ---------- 3. zones ----------
names = ["index", "middle", "ring", "little"]
dist = {}
for k in names:
    pts = [P[j] for j in DOIGTS[k]]
    up = pts[0] + (pts[0] - pts[1]) / np.linalg.norm(pts[0] - pts[1]) * ov["racine_doigt"]
    dist[k] = poly_dist([up] + pts)
stack = np.stack([dist[k][0] for k in names])
order = np.sort(stack, 0)
libre = mask & (sous > 0) & (dT > -4)                       # partie libre des doigts (sous les commissures)
labL, _ = ndi.label(libre)
pieces = {}
for i, k in enumerate(names):
    pip = P[DOIGTS[k][1]].astype(int)
    comp = labL == labL[pip[1], pip[0]]
    racine = mask & (sous <= 0) & (sous > -ov["hauteur_racine"]) & (stack[i] <= order[0] + ov["lateral"]) & (dT > -4)
    pieces[k] = comp | racine
# pouce : partie libre + éminence thénar, prolongé sous la paume
pouce = mask & (dT < ov["pouce_sous_paume"]) & (yy > ytop - ov["pouce_haut"])
labP, _ = ndi.label(pouce)
tip = P["thumb_tip"].astype(int)
pieces["thumb"] = labP == labP[tip[1] - 12, tip[0] + 6]
for k in names: pieces[k] &= ~(pieces["thumb"] & (dT < -4))
# paume (dos de la main, poignet, amorce d'avant-bras) : bords fondus au-dessus des doigts et du pouce
a_c = np.clip(-sous / ov["fondu_paume"], 0, 1)             # 0 sur la courbe, 1 à « fondu » px au-dessus
a_t = np.maximum(np.clip(dT / ov["fondu_pouce"], 0, 1), np.clip((ytop - yy) / ov["fondu_pouce_haut"], 0, 1))
a_palm = alpha * np.minimum(a_c, a_t)

def save_piece(name, a):
    ys, xs = np.where(a > 0)
    x0, x1, y0, y1 = xs.min() - 2, xs.max() + 3, ys.min() - 2, ys.max() + 3
    x0, y0 = max(x0, 0), max(y0, 0)
    rgba = np.dstack([C[y0:y1, x0:x1], (a[y0:y1, x0:x1] * 255)]).round().clip(0, 255).astype(np.uint8)
    Image.fromarray(rgba, "RGBA").save(os.path.join(OUT, f"{name}.png"))
    return [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]

alphas = {k: alpha * pieces[k] for k in pieces}
alphas["palm"] = a_palm
ORDRE = ["thumb", "little", "ring", "middle", "index", "palm"]     # du dessous vers le dessus, au repos
boxes = {k: save_piece(k, alphas[k]) for k in ORDRE}

# ---------- 4. reconstruction au repos ----------
rec = np.zeros((H, W, 3), np.float32); ra = np.zeros((H, W), np.float32)
for k in ORDRE:
    a = alphas[k][..., None]
    rec = C * a + rec * (1 - a); ra = alphas[k] + ra * (1 - alphas[k])
ref = np.dstack([C, alpha])
d = np.abs(rec - C * alpha[..., None]).mean(-1)
ecart = {"alpha_max": float(np.abs(ra - alpha).max()), "couleur_moy": float(d[mask].mean()), "couleur_max": float(d.max()),
         "pixels_ecart_sup_2": int((d > 2).sum()), "pixels_main": int(mask.sum())}
Image.fromarray(np.dstack([rec / np.maximum(ra, 1e-6)[..., None], ra * 255]).round().clip(0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, "reconstruction_repos.png"))
Image.fromarray(np.dstack([C, alpha * 255]).round().clip(0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, "main_sans_lisere.png"))

# ---------- 5. masques de chevauchement (ce que chaque pièce cache des pièces du dessous, au repos) ----------
occ = {}
for i, k in enumerate(ORDRE):
    dessus = np.zeros((H, W), np.float32)
    for j in ORDRE[i + 1:]: dessus = 1 - (1 - dessus) * (1 - alphas[j])
    m = alphas[k] * dessus
    occ[k] = int((m > 0.5).sum())
    Image.fromarray((m * 255).astype(np.uint8)).save(os.path.join(OUT, f"occlusion_{k}.png"))

# ---------- 6. phalanges, zones souples, mesures ----------
def largeur(p, axe):
    """largeur de la silhouette, perpendiculaire à l'axe, au point p"""
    n = np.array([-axe[1], axe[0]]); out = []
    for s in (1, -1):
        t = 0
        while t < 400:
            q = p + n * s * t; x, y = int(round(q[0])), int(round(q[1]))
            if not (0 <= x < W and 0 <= y < H) or not core[y, x]: break
            t += 1
        out.append(t)
    return float(sum(out))
mes = {}; zones = {}
for k, js in {**DOIGTS, "thumb": R["pouce"]}.items():
    pts = [P[j] for j in js]
    L = [float(np.linalg.norm(pts[i + 1] - pts[i])) for i in range(len(pts) - 1)]
    lw = []
    for i in range(len(pts) - 1):
        ax = (pts[i + 1] - pts[i]) / L[i]
        # à la racine (MCP, CMC) la silhouette est celle de toute la main : largeur non mesurable, estimée d'après l'articulation suivante
        w = largeur(pts[i], ax) if i > 0 else None
        lw.append(w)
    lw[0] = lw[1] * 1.2
    if k == "thumb": lw[1] = lw[2] * 1.25; lw[0] = lw[1] * 1.3
    mes[k] = {"longueurs_px": [round(v, 1) for v in L], "largeurs_aux_articulations_px": [None if v is None else round(v, 1) for v in lw]}
    for i, j in enumerate(js[:-1]):
        w = lw[i]
        zones[j] = {"centre": [float(pts[i][0]), float(pts[i][1])], "rayon_px": round((w if w else 120) * R["zone_souple_facteur"], 1)}
# étiquette de phalange par pixel (pour la planche et les poids futurs)
phal = np.zeros((H, W), np.int16); code = {}
c = 1
for k in names:
    d0, seg, _ = dist[k]
    for s, nom in zip((1, 2, 3), ("prox", "mid", "dist")):
        m = pieces[k] & (np.maximum(seg, 1) == s)
        phal[m] = c; code[c] = f"{k}_{nom}"; c += 1
tp = [P[j] for j in R["pouce"]]
dth, segt, _ = poly_dist(tp)
for s, nom in zip((0, 1, 2), ("mc", "prox", "dist")):
    m = pieces["thumb"] & (segt == s); phal[m] = c; code[c] = f"thumb_{nom}"; c += 1
np.save(os.path.join(OUT, "phalanges.npy"), phal)

ech = R["echelle_px_par_px_rig"]
res = {"source": os.path.basename(SRC), "taille": [W, H], "ordre_repos_dessous_vers_dessus": ORDRE, "boites": boxes,
       "pivots_px": {k: [float(v[0]), float(v[1])] for k, v in P.items()}, "mesures": mes, "zones_souples": zones,
       "phalanges": code, "ecart_reconstruction": ecart, "occlusion_px": occ, "recouvrement_px": ov,
       "echelle_px_par_px_rig": ech, "note": "PRÉPARATION : rien n'est branché dans le moteur. Pivots posés à l'œil sur les plis dessinés (± 8 px natifs)."}
json.dump(res, open(os.path.join(OUT, "main34_decoupage.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
print(json.dumps({"ecart": ecart, "occlusion": occ, "mesures": mes, "boites": boxes}, ensure_ascii=False, indent=1))
