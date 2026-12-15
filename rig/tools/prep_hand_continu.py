#!/usr/bin/env python3
"""Découpage de la pièce continue avant-bras + poignet + main (S06e), avec surfaces cachées dessinées.

PRÉPARATION SEULEMENT : rien n'est branché dans le moteur. Aucun redimensionnement du dessin.
Entrées : la main complète (S06e essai 2) et le « dessous » dessiné sans doigts ni pouce (même cadre).
Usage : python3 tools/prep_hand_continu.py <main_complete.png> <dessous_sans_doigts.png> <sortie> [reference.json]
"""
import sys, json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC, UND, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
REF = sys.argv[4] if len(sys.argv) > 4 else os.path.join(os.path.dirname(__file__), "..", "assets", "garcon_profil", "main_continue_reference.json")
R = json.load(open(REF, encoding="utf8")); os.makedirs(OUT, exist_ok=True)

def charge(path):
    """image -> couleur prolongée (sans frange), alpha adouci, masque dur ; fond blanc et liseré violet retirés"""
    A = np.asarray(Image.open(path).convert("RGB")).astype(np.float32)
    r, g, b = A[..., 0], A[..., 1], A[..., 2]; lum = A.mean(-1)
    fond = (lum > 232) & (np.abs(r - g) < 14) & (np.abs(b - g) < 14)
    violet = (r - g > 40) & (b - g > 40) & (lum > 110)
    core = ~fond & ~violet
    lab, n = ndi.label(core)
    core = lab == (1 + np.argmax(ndi.sum(core, lab, range(1, n + 1))))
    core = ndi.binary_fill_holes(ndi.binary_opening(ndi.binary_fill_holes(core), iterations=1))
    inner = ndi.binary_erosion(core, iterations=2)
    _, idx = ndi.distance_transform_edt(~inner, return_indices=True)
    C = A.copy(); m = ~inner; C[m] = A[idx[0][m], idx[1][m]]
    alpha = np.clip(ndi.gaussian_filter(core.astype(np.float32), 0.7) * 2 - 0.5, 0, 1) * ndi.binary_dilation(core, iterations=1)
    return A, C, alpha, core

A, C, alpha, core = charge(SRC)
ADOUCI = float(os.environ.get("ADOUCIR", "0"))       # 0 = dessin d'origine ; 0.45 = reflets des IPP / IPD comprimés de 45 % (hors étoiles)
if ADOUCI > 0:
    Hh, Ww = alpha.shape; Y, X = np.mgrid[0:Hh, 0:Ww].astype(np.float32); poids = np.zeros((Hh, Ww), np.float32)
    for k in list(R["doigts"].values()) + [R["pouce"]]:
        for j in k[1:3]:
            px, py = R["pivots"][j]; poids = np.maximum(poids, np.exp(-((X - px) ** 2 + (Y - py) ** 2) / (2 * 42.0 ** 2)))
    lumC = C.mean(-1); seuil = 62.0
    etoile = ndi.binary_dilation(lumC > 215, iterations=3)
    gain = np.where((lumC > seuil) & ~etoile, (seuil + (lumC - seuil) * (1 - ADOUCI * poids)) / np.maximum(lumC, 1), 1.0)
    gain = ndi.gaussian_filter(gain.astype(np.float32), 1.2)
    C = C * gain[..., None]
    Image.fromarray(np.dstack([C, alpha * 255]).round().clip(0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, "main_adoucie.png"))
_, CU, alphaU, coreU = charge(UND)
H, W = alpha.shape
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
mask = alpha > 0
P = {k: np.array(v, np.float32) for k, v in R["pivots"].items()}
DOIGTS = R["doigts"]; rc = R["racine"]

def poly_dist(pts):
    best = np.full((H, W), 1e9, np.float32); seg = np.zeros((H, W), np.int8)
    for i in range(len(pts) - 1):
        a, c = pts[i], pts[i + 1]; d = c - a
        t = np.clip(((xx - a[0]) * d[0] + (yy - a[1]) * d[1]) / float(d @ d), 0, 1)
        dd = np.hypot(xx - (a[0] + t * d[0]), yy - (a[1] + t * d[1]))
        m = dd < best; best[m] = dd[m]; seg[m] = i
    return best, seg

cw = np.array(R["courbe_commissures"], np.float32)
sous = yy - np.interp(xx, cw[:, 0], cw[:, 1]).astype(np.float32)          # > 0 : côté libre des doigts
lp = np.array(R["ligne_pouce"], np.float32)
xT = lp[0][0] + (yy - lp[0][1]) * (lp[1][0] - lp[0][0]) / (lp[1][1] - lp[0][1])   # limite pouce / dos de la main
ytop = R["pouce_haut_y"]

# ---- cellules : graines = parties libres nettement sous les commissures (doigts séparés par du blanc), puis plus proche graine ----
names = ["index", "middle", "ring", "little"]
xTc = np.where(yy <= lp[1][1], xT, lp[1][0])
graines = mask & (((sous > 14) & (xx > lp[1][0] - 60)) | ((yy > lp[1][1] + 12) & (xx < lp[1][0] - 2)))
labG, _ = ndi.label(graines)
ids = {k: labG[int(P[DOIGTS[k][1]][1]), int(P[DOIGTS[k][1]][0])] for k in names}
ids["thumb"] = labG[int(P["thumb_ip"][1]), int(P["thumb_ip"][0])]
assert len(set(ids.values())) == 5 and 0 not in ids.values(), ids
seed = np.isin(labG, list(ids.values()))
_, idx = ndi.distance_transform_edt(~seed, return_indices=True)
cell = labG[idx[0], idx[1]]
dcell = {k: ndi.distance_transform_edt(cell != v) for k, v in ids.items()}       # distance à la cellule (0 dedans)

# ---- pouce (au-dessus de la paume, fondu vers le dos de la main et vers le poignet) ----
zp = mask & (cell == ids["thumb"]) & (xx < xTc) & (yy > ytop)
a_thumb = alpha * zp * np.where(yy <= lp[1][1], np.clip((xTc - xx) / rc["fondu_pouce"], 0, 1), 1.0) * np.clip((yy - ytop) / rc["fondu_pouce_haut"], 0, 1)

# ---- doigts (au-dessus de la paume ; racine prolongée jusqu'au-dessus de la jointure, fondue) ----
dist = {}; proj = {}; alphas = {}
for k in names:
    pts = [P[j] for j in DOIGTS[k]]
    ax = (pts[1] - pts[0]) / np.linalg.norm(pts[1] - pts[0])
    dist[k] = poly_dist([pts[0] - ax * 160] + pts)
    proj[k] = (xx - pts[0][0]) * ax[0] + (yy - pts[0][1]) * ax[1]        # distance le long du doigt depuis la jointure
    libre = mask & (cell == ids[k]) & (sous > 0)
    racine = mask & (sous <= 0) & (dcell[k] <= rc["lateral"]) & (proj[k] > -rc["au_dessus_mcp"]) & (xx > xTc - rc["fondu_pouce"])
    ramp = np.clip((proj[k] + rc["au_dessus_mcp"]) / (rc["au_dessus_mcp"] + rc["plein_sous_mcp"]), 0, 1)
    alphas[k] = alpha * np.where(libre, 1.0, racine * ramp)
alphas["thumb"] = a_thumb

# ---- paume + poignet + avant-bras : dessin visible, et DESSOUS dessiné sous les doigts et le pouce ----
ORDRE = ["palm", "thumb", "little", "ring", "middle", "index"]             # du dessous vers le dessus, au repos
couv = np.zeros((H, W), np.float32)
for k in ORDRE[1:]: couv = np.maximum(couv, alphas[k])
dedans = couv >= 0.999                                              # zone entièrement couverte par une pièce du dessus, au repos
w = np.clip(ndi.distance_transform_edt(dedans) / 10.0, 0, 1).astype(np.float32)   # 0 au bord de cette zone, 1 à 10 px à l'intérieur
m = w
C_palm = C * (1 - w[..., None]) + CU * w[..., None]
# sous les autres pièces, la paume s'arrête à la silhouette du DESSOUS dessiné (bord anticrénelé), jamais à celle des doigts ou du pouce
bordU = np.clip(ndi.gaussian_filter(ndi.binary_dilation(coreU, iterations=1).astype(np.float32), 0.8) * 2 - 0.5, 0, 1)
# base du pouce : sous le pouce, la surface cachée suit une courbe CONTINUE du poignet jusqu'au creux pouce / index (pas de moignon ni d'encoche)
from PIL import ImageDraw
cb = np.array(R["courbe_base_pouce"], np.float32); tt = np.linspace(0, 1, 60)[:, None]
bez = (1 - tt) ** 2 * cb[0] + 2 * (1 - tt) * tt * cb[1] + tt ** 2 * cb[2]
poly = [(float(x), float(y)) for x, y in bez] + [(W + 10, float(cb[2][1])), (W + 10, float(cb[0][1]))]
imc = Image.new("L", (W, H), 0); ImageDraw.Draw(imc).polygon(poly, fill=255)
bande = (yy >= cb[0][1]) & (yy <= cb[2][1])
clipT = np.where(bande, ndi.gaussian_filter(np.asarray(imc).astype(np.float32) / 255, 0.8), 1.0)
sous_pouce = dedans & (cell == ids["thumb"])
bordU = np.where(sous_pouce, np.minimum(bordU, clipT), bordU)
bordU = np.where(sous_pouce & (yy > cb[2][1]), 0.0, bordU)          # sous le creux pouce / index : rien (c'est du vide au repos)
iml = Image.new("L", (W, H), 0); ImageDraw.Draw(iml).line([(float(x), float(y)) for x, y in bez], fill=255, width=9)
trait = ndi.gaussian_filter(np.asarray(iml).astype(np.float32) / 255, 1.0) * sous_pouce
C_palm = C_palm * (1 - trait[..., None]) + np.array([8, 6, 14], np.float32) * trait[..., None]      # trait d'encre du bord caché
a_palm = (alpha * (1 - w) + alphaU * w) * np.where(dedans, bordU, 1.0)
# aucune frange : là où une autre pièce porte le dessin et où le dessous n'a rien, la paume est vide
porte = np.zeros((H, W), bool)
for k in ORDRE[1:]: porte |= alphas[k] > 0
a_palm = np.where(ndi.binary_dilation(porte & (bordU <= 0), iterations=2) & (bordU <= 0.02), 0, a_palm)
labp, npz = ndi.label(a_palm > 0)                                   # miettes : composantes isolées de moins de 400 px retirées
if npz > 1:
    tailles = ndi.sum(a_palm > 0, labp, range(1, npz + 1))
    a_palm = np.where(np.isin(labp, [i + 1 for i, t in enumerate(tailles) if t < 400]), 0, a_palm)
if os.environ.get("DEBUG_PT"):
    for (x, y) in [(225, 925), (215, 1000), (240, 960), (180, 900)]:
        print("DEBUG_PT", x, y, "alpha", alpha[y, x], "alphaU", alphaU[y, x], "dedans", dedans[y, x], "cell", cell[y, x], ids, "w", w[y, x], "bordU", bordU[y, x], "a_thumb", alphas["thumb"][y, x], "a_palm", a_palm[y, x], "C", C[y, x], "CU", CU[y, x])
alphas["palm"] = a_palm
cols = {k: C for k in ORDRE}; cols["palm"] = C_palm

def save_piece(name):
    a = alphas[name]; ys, xs = np.where(a > 0)
    x0, x1, y0, y1 = max(xs.min() - 2, 0), min(xs.max() + 3, W), max(ys.min() - 2, 0), min(ys.max() + 3, H)
    Image.fromarray(np.dstack([cols[name][y0:y1, x0:x1], a[y0:y1, x0:x1] * 255]).round().clip(0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, f"{name}.png"))
    return [int(x0), int(y0), int(x1 - x0), int(y1 - y0)]
boxes = {k: save_piece(k) for k in ORDRE}
Image.fromarray(np.dstack([C, alpha * 255]).round().clip(0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, "main_sans_lisere.png"))
Image.fromarray(np.dstack([CU, alphaU * 255]).round().clip(0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, "dessous_sans_lisere.png"))
Image.fromarray((m * 255).astype(np.uint8)).save(os.path.join(OUT, "zone_dessous_utilise.png"))

# ---- reconstruction au repos ----
rec = np.zeros((H, W, 3), np.float32); ra = np.zeros((H, W), np.float32)
for k in ORDRE:
    a = alphas[k][..., None]; rec = cols[k] * a + rec * (1 - a); ra = alphas[k] + ra * (1 - alphas[k])
d = np.abs(rec - C * alpha[..., None]).mean(-1)
hand = mask & (yy > P["wrist"][1] - 60)
ecart = {"region": "main et poignet seulement (sous y = poignet - 60 px)", "pixels": int(hand.sum()), "couleur_moy": float(d[hand].mean()), "couleur_max": float(d[hand].max()),
         "pixels_ecart_sup_8": int((d[hand] > 8).sum()), "alpha_ecart_sup_10pc": int((np.abs(ra - alpha)[hand | (ra > 0)] > 0.1).sum())}
Image.fromarray(np.dstack([rec / np.maximum(ra, 1e-6)[..., None], ra * 255]).round().clip(0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, "reconstruction_repos.png"))
Image.fromarray((255 - np.clip(np.maximum(d, np.abs(ra - alpha) * 255) * 8, 0, 255)).astype(np.uint8)).save(os.path.join(OUT, "ecart_reconstruction.png"))

# ---- occlusion, phalanges, zones souples, mesures ----
occ = {}
for i, k in enumerate(ORDRE):
    dessus = np.zeros((H, W), np.float32)
    for j in ORDRE[i + 1:]: dessus = 1 - (1 - dessus) * (1 - alphas[j])
    mm = alphas[k] * dessus; occ[k] = int((mm > 0.5).sum())
    Image.fromarray((mm * 255).astype(np.uint8)).save(os.path.join(OUT, f"occlusion_{k}.png"))
def largeur(p, axe):
    n = np.array([-axe[1], axe[0]]); tot = 0
    for s in (1, -1):
        t = 0
        while t < 300:
            q = p + n * s * t; x, y = int(round(q[0])), int(round(q[1]))
            if not (0 <= x < W and 0 <= y < H) or not core[y, x]: break
            t += 1
        tot += t
    return float(tot)
ech = R["px_par_px_rig"]; mes = {}; zones = {}
for k, js in {**DOIGTS, "thumb": R["pouce"]}.items():
    pts = [P[j] for j in js]; L = [float(np.linalg.norm(pts[i + 1] - pts[i])) for i in range(3)]
    lw = [None] + [largeur(pts[i], (pts[i + 1] - pts[i]) / L[i]) for i in (1, 2)]
    lw[0] = lw[1] * 1.15
    if k == "thumb": lw[1] = lw[2] * 1.2; lw[0] = lw[1] * 1.3
    mes[k] = {"longueurs_px_rig": [round(v / ech, 1) for v in L], "total_px_rig": round(sum(L) / ech, 1), "largeurs_px_rig": [round(v / ech, 1) for v in lw]}
    for i, j in enumerate(js[:-1]): zones[j] = {"centre": [float(pts[i][0]), float(pts[i][1])], "rayon_px": round(lw[i] * R["zone_souple_facteur"], 1), "rayon_px_rig": round(lw[i] * R["zone_souple_facteur"] / ech, 1)}
wr = P["wrist"]; zones["wrist"] = {"centre": [float(wr[0]), float(wr[1])], "rayon_px": 130.0, "rayon_px_rig": round(130 / ech, 1)}
phal = np.zeros((H, W), np.int16); code = {}; c = 1
for k in names:
    seg = dist[k][1]
    for s, nom in zip((1, 2, 3), ("prox", "mid", "dist")):
        phal[(alphas[k] > 0.5) & (np.maximum(seg, 1) == s)] = c; code[c] = f"{k}_{nom}"; c += 1
_, segt = poly_dist([P[j] for j in R["pouce"]])
for s, nom in zip((0, 1, 2), ("mc", "prox", "dist")):
    phal[(alphas["thumb"] > 0.5) & (segt == s)] = c; code[c] = f"thumb_{nom}"; c += 1
np.save(os.path.join(OUT, "phalanges.npy"), phal)
res = {"source": os.path.basename(SRC), "dessous": os.path.basename(UND), "taille": [W, H], "cadre_rig": R["cadre_rig"], "px_par_px_rig": ech,
       "ordre_repos_dessous_vers_dessus": ORDRE, "boites": boxes, "pivots_px": {k: [float(v[0]), float(v[1])] for k, v in P.items()},
       "pivots_rig": {k: [round(R["cadre_rig"][0] + float(v[0]) / ech, 1), round(R["cadre_rig"][1] + float(v[1]) / ech, 1)] for k, v in P.items()},
       "mesures": mes, "zones_souples": zones, "phalanges": code, "ecart_reconstruction": ecart, "occlusion_px": occ,
       "note": "PRÉPARATION : rien n'est branché dans le moteur."}
json.dump(res, open(os.path.join(OUT, "main_continue_decoupage.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
print(json.dumps({"ecart": ecart, "occlusion": occ, "mesures": mes}, ensure_ascii=False))
