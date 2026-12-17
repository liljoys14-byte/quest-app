#!/usr/bin/env python3
"""N.54 : construit le banc « main à peau continue » (suite de N.53, construire_main_sections.py conservé).
Ajout de N.54 : mesure du centrage des pivots dans la largeur dessinée de chaque doigt, et jeu de pivots RECENTRÉS (longueurs d'os conservées) :
  pouce (autorisé par Kenny le 17/12) : ses articulations plient dans le plan du dessin ; l'axe est placé à 25 % de la demi-largeur du côté dorsal du centre de la section
  doigts : vus de dos, leurs os passent au milieu de la largeur ; les pivots MCP ne bougent pas, les suivants sont ramenés sur la ligne médiane du doigt dessiné
Les pivots d'origine du découpage ne sont PAS modifiés : les deux jeux sont écrits dans le banc (#pivots=origine pour l'ancien).

Texte de N.53 : construit le banc « main par sections anatomiques » (architecture D) à partir des ressources EXISTANTES (découpage N34 de la main ouverte S06e).
Aucune image générée. Usage : python3 banc_main/construire_main_sections.py <découpage de la main ouverte> <sortie.html>

Différence avec N.52 (construire_main_volume.py, conservé) : la silhouette dorsale ne donne plus que des LARGEURS.
Ce script mesure, sur les dessins existants :
  stations  : sections successives de l'avant-bras, du poignet et de la paume, perpendiculaires à la ligne médiane (centre, direction, demi-largeur)
  doigts    : étendue latérale de chaque doigt le long de ses os, dans son secteur (racines et commissures comprises)
  pouce     : idem, la base du pouce (métacarpien, éminence thénar mobile, première commissure) appartient à la chaîne du pouce et non à la paume
Les ÉPAISSEURS, les formes de section, les saillies et les creux ne sont PAS tirés de l'image : ce sont des paramètres anatomiques
(hypothèses de travail documentées dans le modèle main_sections_modele.html, bloc ANAT), à valider par Kenny.
Textures : dessin de chaque pièce sans ses étoiles, étoiles à part, teinte de peau (dessin entier très flouté) pour les faces non dessinées."""
import sys, json, base64, io, os, math, numpy as np
from PIL import Image
from scipy import ndimage as ndi
src, out = sys.argv[1], sys.argv[2]
D = json.load(open(os.path.join(src, "main_continue_decoupage.json"), encoding="utf8")); PV = D["pivots_px"]; BO = D["boites"]; ZS = D["zones_souples"]
W, H = D["taille"]
def webp(im, q=90):
    b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=6, exact=True); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
def couches(im):
    """Sépare un dessin en : base (étoiles retirées, comblées par la couleur voisine) et étoiles (pixels clairs et peu saturés)."""
    a = np.asarray(im.convert("RGBA")).astype(float); rgb = a[..., :3]; al = a[..., 3]; op = al > 200
    lum = rgb.mean(axis=2); sat = rgb.max(axis=2) - rgb.min(axis=2)
    et = op & (lum > 150) & (sat < 70); et = ndi.binary_dilation(et, iterations=2) & op & (lum > 105)
    idx = ndi.distance_transform_edt(et | ~op, return_distances=False, return_indices=True); comble = rgb[idx[0], idx[1]]
    lisse = np.dstack([ndi.gaussian_filter(comble[..., i], 3) for i in range(3)])
    base = a.copy(); base[..., :3] = np.where(et[..., None], lisse, rgb)
    eto = np.zeros_like(a); k = np.clip((lum - 105) / 60, 0, 1) * et; eto[..., :3] = rgb; eto[..., 3] = 255 * k
    return Image.fromarray(base.clip(0, 255).astype(np.uint8), "RGBA"), Image.fromarray(eto.clip(0, 255).astype(np.uint8), "RGBA"), int(et.sum())
NOMS = ("palm", "thumb", "little", "ring", "middle", "index")
ims = {k: Image.open(os.path.join(src, k + ".png")).convert("RGBA") for k in NOMS}
tex = {}; stats = {}; bases = {}
for k, im in ims.items():
    b, e, n = couches(im); tex[k] = {"base": webp(b), "etoiles": webp(e)}; stats[k] = n; bases[k] = b
# teinte de peau : la main entière au repos, étoiles retirées, très floutée (aucun trait, aucun reflet net) : sert aux faces que le dessin ne montre pas
comp = Image.new("RGBA", (W, H), (0, 0, 0, 0))
for k in NOMS: comp.alpha_composite(bases[k], (BO[k][0], BO[k][1]))
ca = np.asarray(comp).astype(float); op = ca[..., 3] > 200; op_in = ndi.binary_erosion(op, iterations=10)        # loin du trait de contour
idx = ndi.distance_transform_edt(~op_in, return_distances=False, return_indices=True); plein = ca[..., :3][idx[0], idx[1]]
peau = np.dstack([ndi.gaussian_filter(plein[..., i], 45) for i in range(3)])
pim = Image.fromarray(np.dstack([peau, np.full((H, W), 255.0)]).clip(0, 255).astype(np.uint8), "RGBA").resize((W // 8, H // 8), Image.LANCZOS)
tex["peau"] = webp(pim, 88)
# ---------- masques ----------
def masque(k):
    m = np.zeros((H, W), bool); x0, y0, w, h = BO[k]; m[y0:y0 + h, x0:x0 + w] = np.asarray(ims[k])[..., 3] > 128; return m
MP = masque("palm"); MP = ndi.binary_opening(MP, iterations=2); lab, nl = ndi.label(MP); MP = lab == (1 + int(np.argmax(ndi.sum(MP, lab, range(1, nl + 1)))))
MU = MP.copy()
for k in NOMS[1:]: MU |= masque(k)
yy, xx = np.mgrid[0:H, 0:W].astype(float)
def dseg(a, b):
    ax, ay = a; bx, by = b; vx, vy = bx - ax, by - ay; t = np.clip(((xx - ax) * vx + (yy - ay) * vy) / (vx * vx + vy * vy), 0, 1); return np.hypot(xx - ax - t * vx, yy - ay - t * vy)
CH = {"index": ("index_mcp", "index_pip", "index_dip", "index_tip"), "middle": ("middle_mcp", "middle_pip", "middle_dip", "middle_tip"), "ring": ("ring_mcp", "ring_pip", "ring_dip", "ring_tip"),
      "little": ("little_mcp", "little_pip", "little_dip", "little_tip"), "thumb": ("thumb_cmc", "thumb_mcp", "thumb_ip", "thumb_tip")}
w0 = PV["wrist"]; ha = math.atan2(PV["middle_mcp"][1] - w0[1], PV["middle_mcp"][0] - w0[0]); AX = (math.cos(ha), math.sin(ha)); LAT = (-AX[1], AX[0])
# ligne des têtes métacarpiennes (droite ajustée sur les quatre pivots MCP) : la paume s'arrête là, ce qui est au-delà appartient aux doigts
mc = np.array([PV[k + "_mcp"] for k in ("index", "middle", "ring", "little")]); mcen = mc.mean(axis=0); _, _, vt = np.linalg.svd(mc - mcen); emcp = vt[0]
if emcp[0] * LAT[0] + emcp[1] * LAT[1] < 0: emcp = -emcp                 # direction latérale : vers le pouce (côté radial)
tmcp = np.array([emcp[1], -emcp[0]])
if tmcp[0] * AX[0] + tmcp[1] * AX[1] < 0: tmcp = -tmcp                   # direction distale
dmcp = (xx - mcen[0]) * tmcp[0] + (yy - mcen[1]) * tmcp[1]
# secteurs : chaque pixel est rattaché à la chaîne d'os la plus proche (doigts : phalanges prolongées vers la paume ; pouce : métacarpien et phalanges ;
# index : son métacarpien, de la rangée du carpe à sa tête, pour que la frontière pouce / paume passe entre le premier et le deuxième métacarpien)
dist = {}
for nom, js in CH.items():
    J = [PV[k] for k in js]; d = np.minimum(np.minimum(dseg(J[0], J[1]), dseg(J[1], J[2])), dseg(J[2], J[3]))
    if nom != "thumb":
        a = math.atan2(J[1][1] - J[0][1], J[1][0] - J[0][0]); d = np.minimum(d, dseg((J[0][0] - 88 * math.cos(a), J[0][1] - 88 * math.sin(a)), J[0]))
    dist[nom] = d
lati = (PV["index_mcp"][0] - w0[0]) * LAT[0] + (PV["index_mcp"][1] - w0[1]) * LAT[1]
base_i = (w0[0] + AX[0] * 45 + LAT[0] * lati * 0.45, w0[1] + AX[1] * 45 + LAT[1] * lati * 0.45)
dist["index"] = np.minimum(dist["index"], dseg(base_i, PV["index_mcp"]))
ordre = ["index", "middle", "ring", "little", "thumb"]; pile = np.stack([dist[k] for k in ordre]); label = np.argmin(pile, axis=0)
autre = np.min(pile[:4], axis=0)
cm, tm = PV["thumb_cmc"], PV["thumb_mcp"]; at = math.atan2(tm[1] - cm[1], tm[0] - cm[0]); proj_t = (xx - cm[0]) * math.cos(at) + (yy - cm[1]) * math.sin(at)
REG_T = MU & (label == 4) & (proj_t >= -30)                              # région du pouce (base mobile comprise)
REG_T_INT = REG_T & ((autre - dist["thumb"]) > 70)                       # son intérieur, à plus de 35 px de la frontière : retiré de la paume
PP = MP & ~REG_T_INT                                                     # paume proprement dite (recouvre la base du pouce sur 35 px)
lab, nl = ndi.label(PP); PP = lab == (1 + int(np.argmax(ndi.sum(PP, lab, range(1, nl + 1)))))
# ---------- stations de l'avant-bras, du poignet et de la paume ----------
rows = [y for y in range(H) if (PP[y] & (dmcp[y] < 0)).any()]
cl = []
for y in rows:
    xs = np.nonzero(PP[y] & (dmcp[y] < 0))[0]; cl.append(((xs[0] + xs[-1]) / 2, y))
cl = np.array(cl, float); cl[:, 0] = ndi.gaussian_filter1d(cl[:, 0], 40, mode="nearest")
# avant-bras : milieu de la silhouette ; main : droite du poignet au milieu de la ligne des MCP (la base du pouce ne doit pas dévier l'axe de la paume)
cl = cl[cl[:, 1] <= w0[1] - 60]; fin = mcen + tmcp * 2; nb = int(np.hypot(*(fin - cl[-1])) / 1.0)
cl = np.vstack([cl, np.array([cl[-1] + (fin - cl[-1]) * (k + 1) / nb for k in range(nb)])])
cl = np.dstack([ndi.gaussian_filter1d(cl[:, i], 50, mode="nearest") for i in range(2)])[0]
# prolongée jusqu'à la ligne des MCP puis rééchantillonnée à pas constant
seg = np.hypot(np.diff(cl[:, 0]), np.diff(cl[:, 1])); arc = np.concatenate([[0], np.cumsum(seg)])
DS = 6.0; n = int(arc[-1] / DS); pts = np.array([[np.interp(i * DS, arc, cl[:, 0]), np.interp(i * DS, arc, cl[:, 1])] for i in range(n + 1)])
tg = np.gradient(pts, axis=0); tg = np.dstack([ndi.gaussian_filter1d(tg[:, i], 6, mode="nearest") for i in range(2)])[0]; tg /= np.linalg.norm(tg, axis=1)[:, None]
dend = (pts[:, 0] - mcen[0]) * tmcp[0] + (pts[:, 1] - mcen[1]) * tmcp[1]  # distance (négative) à la ligne des MCP
stations = []
for i in range(n + 1):
    if dend[i] > -1: break
    f = min(1.0, max(0.0, 1 + dend[i] / 160.0)); f = f * f * (3 - 2 * f)   # sur les 160 derniers px, la section pivote pour devenir parallèle à la ligne des MCP
    t = tg[i] * (1 - f) + tmcp * f; t /= np.linalg.norm(t); e = np.array([-t[1], t[0]])
    if e[0] * LAT[0] + e[1] * LAT[1] < 0: e = -e
    ext = []
    for s in (1, -1):
        l = 0; ok = True
        while True:
            x = int(round(pts[i][0] + s * e[0] * (l + 1))); y = int(round(pts[i][1] + s * e[1] * (l + 1)))
            if not (0 <= x < W and 0 <= y < H): ok = False; break
            if not PP[y, x]: break
            l += 1
            if y < 14: ok = False; break
        ext.append(l if ok else None)
    if ext[0] is None or ext[1] is None: continue                        # section coupée par le bord du cadre : pas une vraie largeur
    stations.append([pts[i][0], pts[i][1], e[0], e[1], ext[0], ext[1], i * DS])
# dernière station exactement sur la ligne des MCP
last = stations[-1]; q = np.array(last[:2]); t = tmcp; q2 = q + t * (-((q[0] - mcen[0]) * t[0] + (q[1] - mcen[1]) * t[1]))
ext = []
for s in (1, -1):
    l = 0
    while True:
        x = int(round(q2[0] + s * emcp[0] * (l + 1))); y = int(round(q2[1] + s * emcp[1] * (l + 1)))
        if not (0 <= x < W and 0 <= y < H) or not PP[y, x]: break
        l += 1
    ext.append(l)
stations.append([q2[0], q2[1], emcp[0], emcp[1], ext[0], ext[1], last[6] + float(np.linalg.norm(q2 - q))])
S = np.array(stations); rad = ndi.gaussian_filter1d(S[:, 4], 2.5, mode="nearest"); uln = ndi.gaussian_filter1d(S[:, 5], 2.5, mode="nearest")
sta = []
for i, s in enumerate(S):
    c = (s[0] + s[2] * (rad[i] - uln[i]) / 2, s[1] + s[3] * (rad[i] - uln[i]) / 2); sta.append([round(c[0], 2), round(c[1], 2), round(s[2], 5), round(s[3], 5), round((rad[i] + uln[i]) / 2, 2), round(s[6] - S[0, 6], 2)])
print("stations :", len(sta), "; demi-largeurs px natifs : haut", sta[0][4], "min", min(s[4] for s in sta), "fin (MCP)", sta[-1][4], "; longueur", sta[-1][5])
# ---------- doigts et pouce : étendue latérale le long des os, dans le secteur de chaque chaîne ----------
DU = 3.0
def secteurs(PV):
    dist = {}
    for nom, js in CH.items():
        J = [PV[k] for k in js]; d = np.minimum(np.minimum(dseg(J[0], J[1]), dseg(J[1], J[2])), dseg(J[2], J[3]))
        if nom != "thumb":
            a = math.atan2(J[1][1] - J[0][1], J[1][0] - J[0][0]); d = np.minimum(d, dseg((J[0][0] - 88 * math.cos(a), J[0][1] - 88 * math.sin(a)), J[0]))
        dist[nom] = d
    dist["index"] = np.minimum(dist["index"], dseg(base_i, PV["index_mcp"]))
    pile = np.stack([dist[k] for k in ordre]); label = np.argmin(pile, axis=0)
    cm, tm = PV["thumb_cmc"], PV["thumb_mcp"]; at = math.atan2(tm[1] - cm[1], tm[0] - cm[0]); proj_t = (xx - cm[0]) * math.cos(at) + (yy - cm[1]) * math.sin(at)
    return label, MU & (label == 4) & (proj_t >= -30)
def mesure_doigts(PV):
    label, REG_T = secteurs(PV); doigts = {}
    for nom, js in CH.items():
        num = ordre.index(nom); J = [PV[k] for k in js]; L = [math.dist(J[i], J[i + 1]) for i in range(3)]; A = [math.atan2(J[i + 1][1] - J[i][1], J[i + 1][0] - J[i][0]) for i in range(3)]; U = [0, L[0], L[0] + L[1], sum(L)]
        ZJ = [min(ZS[k]["rayon_px"] * 0.75, 0.45 * L[i], 0.45 * (L[i - 1] if i else 1e9)) for i, k in enumerate(js[:3])]
        pouce = nom == "thumb"; u0 = -40.0 if pouce else -88.0; n = int((U[3] + 48 - u0) / DU) + 1; reg = REG_T if pouce else (MU & (label == num))
        def axe(u):
            k = 0 if u < U[1] else 1 if u < U[2] else 2; return J[k][0] + (u - U[k]) * math.cos(A[k]), J[k][1] + (u - U[k]) * math.sin(A[k]), A[k]
        lo, hi = [], []
        for i in range(n):
            cx, cy, t = axe(u0 + i * DU); e = []
            for s in (1, -1):
                l = 0; lim = False
                while l < 260:
                    x = int(round(cx - s * (l + 1) * math.sin(t))); y = int(round(cy + s * (l + 1) * math.cos(t)))
                    if not (0 <= x < W and 0 <= y < H) or not MU[y, x]: break
                    if not reg[y, x]: lim = True; break                      # arrêt à la frontière du secteur, pas au bord de la main
                    l += 1
                x = int(round(cx)); y = int(round(cy))
                if not (0 <= x < W and 0 <= y < H and reg[y, x]): l = 0; lim = False
                e.append((l, lim and l > 0))
            # côté voisin (arrêt sur une frontière de secteur) : un doigt se prolonge de 5 px sous son voisin (aucune fente entre deux volumes) ;
            # le pouce, lui, est pris symétrique autour de son os : sa moitié cachée sous la paume vaut au moins sa moitié visible
            v = [x[0] for x in e]
            for q in (0, 1):
                if e[q][1]: v[q] = max(v[q], v[1 - q]) if pouce else v[q] + 5
            hi.append(v[0]); lo.append(-v[1])
        lo = np.array(lo, float); hi = np.array(hi, float)
        if not pouce:                                                        # racine noyée dans la paume : largeur du doigt juste après sa tête métacarpienne
            ref = [k for k in range(n) if 6 <= u0 + k * DU <= 26]; a, b = float(np.median(lo[ref])), float(np.median(hi[ref]))
            for k in range(n):
                if u0 + k * DU < 6: lo[k], hi[k] = a, b
        hw = (hi - lo) / 2; cen = (hi + lo) / 2; last = max(i for i in range(n) if hw[i] > 2.0); prem = min(i for i in range(n) if hw[i] > 2.0)
        cen[last + 1:] = cen[last]; cen[:prem] = cen[prem]
        hw = ndi.gaussian_filter1d(hw, 2.0); cen = ndi.gaussian_filter1d(cen, 4.0); hw[last + 1:] = 0; hw[:prem] = 0
        for i in range(prem, last + 1):                                      # bouts arrondis
            r0 = hw[i]
            for d in ((i - prem + 1) * DU, (last + 1 - i) * DU):
                if d < r0 * 0.9: hw[i] = min(hw[i], r0 * math.sqrt(max(0.0, 1 - (1 - d / (r0 * 0.9)) ** 2)))
        i0 = max(0, prem - 1); i1 = last + 2; hw = [round(float(max(0, v)), 2) for v in hw[i0:i1]]; hw[0] = 0.0; hw[-1] = 0.0
        doigts[nom] = {"J": J, "ZJ": [round(z, 1) for z in ZJ], "u0": u0 + i0 * DU, "du": DU, "hw": hw, "cen": [round(float(v), 2) for v in cen[i0:i1]], "boite": BO[nom]}
    return doigts
def centrage(doigts):
    """Position du centre de la section dessinée par rapport à l'os, en part de la demi-largeur, à chaque articulation et au bout."""
    T = {}
    for nom, d in doigts.items():
        J = d["J"]; L = [math.dist(J[i], J[i + 1]) for i in range(3)]; U = [0, L[0], L[0] + L[1], sum(L) - 0.35 * L[2]]; lig = []
        for k in range(4):
            i = max(0, min(len(d["hw"]) - 1, int(round((U[k] - d["u0"]) / d["du"])))); lig.append([round(d["cen"][i], 1), round(d["hw"][i], 1), round(d["cen"][i] / max(1.0, d["hw"][i]), 3)])
        T[nom] = lig
    return T
def recentre(PV, doigts):
    """Nouveaux pivots : même premier pivot, mêmes longueurs d'os ; chaque pivot suivant est tourné vers sa position idéale dans la section dessinée."""
    N = dict(PV); cible = {"thumb": AXE_POUCE}
    for nom, js in CH.items():
        d = doigts[nom]; J = [np.array(PV[k], float) for k in js]; L = [float(np.linalg.norm(J[i + 1] - J[i])) for i in range(3)]; A = [math.atan2(*(J[i + 1] - J[i])[::-1]) for i in range(3)]; U = [0, L[0], L[0] + L[1], sum(L) - 0.35 * L[2]]
        ideal = [J[0]]
        for k in (1, 2, 3):
            a = A[min(k, 2)] if k < 3 else A[2]; a = A[k - 1] if k == 3 else a; i = max(0, min(len(d["hw"]) - 1, int(round((U[k] - d["u0"]) / d["du"])))); n = np.array([-math.sin(a), math.cos(a)])
            dep = d["cen"][i] + cible.get(nom, 0.0) * d["hw"][i]; base = J[k] if k < 3 else J[2] + (J[3] - J[2]) * 0.65
            ideal.append(base + n * dep)
        Q = [J[0]]
        for k in (1, 2):
            v = ideal[k] - Q[-1]; Q.append(Q[-1] + v / np.linalg.norm(v) * L[k - 1])
        v = ideal[3] - Q[2]; Q.append(Q[2] + v / np.linalg.norm(v) * L[2])
        for k, nomk in enumerate(js): N[nomk] = [round(float(Q[k][0]), 2), round(float(Q[k][1]), 2)]
    return N
AXE_POUCE = 0.25        # pouce : axe des articulations à 25 % de la demi-largeur du côté dorsal du centre (tête de phalange : son centre est à environ 37 % de l'épaisseur depuis le dos)
doigts_origine = mesure_doigts(PV); c0 = centrage(doigts_origine)
PVN = recentre(PV, doigts_origine); dN = mesure_doigts(PVN)
PVN = recentre(PVN, dN); doigts = mesure_doigts(PVN); c1 = centrage(doigts)        # deux passes : la mesure se fait le long des nouveaux os
pivots_rapport = {}
for nom, js in CH.items():
    lo = [math.dist(PV[js[i]], PV[js[i + 1]]) for i in range(3)]; ln = [math.dist(PVN[js[i]], PVN[js[i + 1]]) for i in range(3)]
    pivots_rapport[nom] = {"pivots": list(js), "avant": [PV[k] for k in js], "apres": [PVN[k] for k in js], "deplacement_px": [round(math.dist(PV[k], PVN[k]), 2) for k in js],
                           "longueurs_avant": [round(v, 3) for v in lo], "longueurs_apres": [round(v, 3) for v in ln], "centrage_avant": c0[nom], "centrage_apres": c1[nom],
                           "rotation_des_os_deg": [round(math.degrees(math.atan2(PVN[js[i + 1]][1] - PVN[js[i]][1], PVN[js[i + 1]][0] - PVN[js[i]][0]) - math.atan2(PV[js[i + 1]][1] - PV[js[i]][1], PV[js[i + 1]][0] - PV[js[i]][0])), 2) for i in range(3)]}
    print(nom, "déplacements px", pivots_rapport[nom]["deplacement_px"], "centrage avant", [c[2] for c in c0[nom]], "après", [c[2] for c in c1[nom]], "rotation des os °", pivots_rapport[nom]["rotation_des_os_deg"])
data = {"taille": [W, H], "pivots": PVN, "pivots_origine": PV, "doigts_origine": doigts_origine, "pivots_rapport": pivots_rapport, "zones": {k: v["rayon_px"] for k, v in ZS.items()}, "doigts": doigts, "stations": sta, "boites": BO, "tex": tex, "etoiles_px": stats,
        "mcp": {"centre": [round(float(v), 2) for v in mcen], "e": [round(float(v), 5) for v in emcp], "t": [round(float(v), 5) for v in tmcp]}}
if os.environ.get("N54_DEBUG"):
    dbg = np.zeros((H, W, 3), np.uint8); dbg[MU] = (60, 60, 70); dbg[PP] = (90, 90, 140); dbg[REG_T & ~PP] = (140, 90, 60); dbg[REG_T & PP] = (140, 90, 140)
    for s in sta[::4]:
        for l in np.linspace(-s[4], s[4], 200):
            x, y = int(s[0] + s[2] * l), int(s[1] + s[3] * l)
            if 0 <= x < W and 0 <= y < H: dbg[y, x] = (255, 220, 60)
    Image.fromarray(dbg).resize((W // 2, H // 2)).save(os.environ["N54_DEBUG"])
html = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "main_optimisation_modele.html"), encoding="utf8").read().replace("/*DATA*/", json.dumps(data, separators=(",", ":")))
open(out, "w", encoding="utf8").write(html); print(out, round(len(html) / 1e6, 2), "Mo ; anneaux mesurés par doigt :", {k: len(v["hw"]) for k, v in doigts.items()}, "; étoiles px :", stats)
