#!/usr/bin/env python3
"""N.52 : construit le banc « main volumique complète » (architecture D) à partir des ressources EXISTANTES (découpage N34 de la main ouverte S06e).
Aucune image générée. Usage : python3 banc_main/construire_main_volume.py <découpage de la main ouverte> <sortie.html>

Ce script ne produit que des DONNÉES, rangées par couche :
  structure : pivots des 15 os, zones souples, profils de rayon mesurés sur les dessins, volume de la paume (maillage fermé)
  textures  : dessin de chaque pièce SANS ses étoiles, teinte de peau (dessin flouté) pour les faces non dessinées
  etoiles   : étoiles et éclats extraits des dessins (couche séparée)
L'encre, le liseré, les correctifs et les équipements sont des couches du banc (voir main_volume_modele.html)."""
import sys, json, base64, io, os, math, numpy as np
from PIL import Image
from scipy import ndimage as ndi
src, out = sys.argv[1], sys.argv[2]
D = json.load(open(os.path.join(src, "main_continue_decoupage.json"), encoding="utf8")); PV = D["pivots_px"]; BO = D["boites"]; ZS = D["zones_souples"]
W, H = D["taille"]
def webp(im, q=90):
    b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=6, exact=True); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
def couches(im):
    """Sépare un dessin en : base (étoiles retirées, comblées par la couleur voisine), étoiles (pixels clairs et peu saturés), teinte de peau (floue, opaque, basse résolution)."""
    a = np.asarray(im.convert("RGBA")).astype(float); rgb = a[..., :3]; al = a[..., 3]; op = al > 200
    lum = rgb.mean(axis=2); sat = rgb.max(axis=2) - rgb.min(axis=2)
    et = op & (lum > 150) & (sat < 70); et = ndi.binary_dilation(et, iterations=2) & op & (lum > 105)
    idx = ndi.distance_transform_edt(et | ~op, return_distances=False, return_indices=True); comble = rgb[idx[0], idx[1]]
    lisse = np.dstack([ndi.gaussian_filter(comble[..., i], 3) for i in range(3)])
    base = a.copy(); base[..., :3] = np.where(et[..., None], lisse, rgb)
    eto = np.zeros_like(a); k = np.clip((lum - 105) / 60, 0, 1) * et; eto[..., :3] = rgb; eto[..., 3] = 255 * k
    idx = ndi.distance_transform_edt(~op, return_distances=False, return_indices=True); plein = base[..., :3][idx[0], idx[1]]
    peau = np.dstack([ndi.gaussian_filter(plein[..., i], 12) for i in range(3)])
    pim = Image.fromarray(np.dstack([peau, np.full(peau.shape[:2], 255.0)]).clip(0, 255).astype(np.uint8), "RGBA")
    pim = pim.resize((max(8, pim.width // 6), max(8, pim.height // 6)), Image.LANCZOS)
    return Image.fromarray(base.clip(0, 255).astype(np.uint8), "RGBA"), Image.fromarray(eto.clip(0, 255).astype(np.uint8), "RGBA"), pim, int(et.sum())
S = lambda x: 0 if x <= -1 else 1 if x >= 1 else 0.5 + 0.5 * math.sin(x * math.pi / 2)
ims = {k: Image.open(os.path.join(src, k + ".png")).convert("RGBA") for k in ("palm", "index", "middle", "ring", "little", "thumb")}
tex = {}; stats = {}
for k, im in ims.items():
    b, e, p, n = couches(im); tex[k] = {"base": webp(b), "etoiles": webp(e), "peau": webp(p, 85)}; stats[k] = n
# ---------- doigts : profil de rayon le long des os, mesuré sur chaque dessin ----------
CH = {"index": ("index_mcp", "index_pip", "index_dip", "index_tip"), "middle": ("middle_mcp", "middle_pip", "middle_dip", "middle_tip"), "ring": ("ring_mcp", "ring_pip", "ring_dip", "ring_tip"),
      "little": ("little_mcp", "little_pip", "little_dip", "little_tip"), "thumb": ("thumb_cmc", "thumb_mcp", "thumb_ip", "thumb_tip")}
DU = 4.0; doigts = {}
for nom, js in CH.items():
    x0, y0, w, h = BO[nom]; al = np.asarray(ims[nom])[..., 3] > 128
    J = [PV[k] for k in js]; L = [math.dist(J[i], J[i + 1]) for i in range(3)]; A = [math.atan2(J[i + 1][1] - J[i][1], J[i + 1][0] - J[i][0]) for i in range(3)]; U = [0, L[0], L[0] + L[1], sum(L)]
    ZJ = [min(ZS[k]["rayon_px"] * 0.75, 0.45 * L[i], 0.45 * (L[i - 1] if i else 1e9)) for i, k in enumerate(js[:3])]
    u0 = -88.0 if nom != "thumb" else -40.0; n = int((U[3] + 48 - u0) / DU) + 1
    def axe(u):                                                 # ligne des os au repos (segments droits : la mesure du profil se fait le long des os)
        k = 0 if u < U[1] else 1 if u < U[2] else 2; return J[k][0] + (u - U[k]) * math.cos(A[k]), J[k][1] + (u - U[k]) * math.sin(A[k]), A[k]
    hw, cen = [], []
    for i in range(n):
        cx, cy, t = axe(u0 + i * DU); lo = hi = None
        for l in range(-95, 96):
            x = int(round(cx - l * math.sin(t) - x0)); y = int(round(cy + l * math.cos(t) - y0))
            if 0 <= x < w and 0 <= y < h and al[y, x]: lo = l if lo is None else lo; hi = l
        hw.append(0.0 if lo is None else (hi - lo) / 2); cen.append(0.0 if lo is None else (hi + lo) / 2)
    mxh = max(hw); prem = next(k for k in range(n) if hw[k] >= 0.6 * mxh)   # premier endroit où le dessin montre le doigt sur toute sa largeur
    ua = max(14.0, u0 + prem * DU + 8)                          # en deçà : pas de dessin fiable (racine cachée dans la paume) -> rayon de base prolongé
    ref = [k for k in range(n) if ua <= u0 + k * DU <= ua + 30]; hr = float(np.median([hw[k] for k in ref])); cr = float(np.median([cen[k] for k in ref]))
    for i in range(n):
        if u0 + i * DU < ua: hw[i], cen[i] = hr, cr
    hw = np.array(hw); last = max(i for i in range(n) if hw[i] > 2.0)
    for i in range(last + 1, n): cen[i] = cen[last]
    hw = ndi.gaussian_filter1d(hw, 1.5); cen = ndi.gaussian_filter1d(np.array(cen), 3.0); hw[last + 1:] = 0
    # bouts arrondis : le rayon retombe à zéro en quart de cercle aux deux extrémités
    for i in range(n):
        u = u0 + i * DU; ue = u0 + last * DU; r0 = hw[min(i, last)]
        d1 = u - u0; d2 = ue + DU - u
        for d in (d1, d2):
            if d < r0 * 0.9: hw[i] = min(hw[i], r0 * math.sqrt(max(0.0, 1 - (1 - d / (r0 * 0.9)) ** 2)))
    n = last + 2; hw = [round(float(max(0, v)), 2) for v in hw[:n]]; hw[0] = 0.0; hw[-1] = 0.0
    doigts[nom] = {"J": J, "ZJ": [round(z, 1) for z in ZJ], "u0": u0, "du": DU, "hw": hw, "cen": [round(float(v), 2) for v in cen[:n]], "boite": BO[nom]}
# ---------- paume, poignet et avant-bras : silhouette dessinée gonflée en VOLUME FERMÉ ----------
px0, py0, pw, ph = BO["palm"]; m = np.zeros((H, W), bool); m[py0:py0 + ph, px0:px0 + pw] = np.asarray(ims["palm"])[..., 3] > 128
m = ndi.binary_opening(m, iterations=2); lab, nl = ndi.label(m); m = lab == (1 + int(np.argmax(ndi.sum(m, lab, range(1, nl + 1)))))
d = ndi.distance_transform_edt(np.pad(m, ((60, 0), (0, 0)), constant_values=True))[60:]     # le haut du cadre (coupe de l'avant-bras) n'est pas un bord
Dl = np.maximum(ndi.maximum_filter(d, size=241), 1.0)           # demi-largeur locale
w0 = PV["wrist"]; ha = math.atan2(PV["middle_mcp"][1] - w0[1], PV["middle_mcp"][0] - w0[0]); RW = ZS["wrist"]["rayon_px"]
yy, xx = np.mgrid[0:H, 0:W]; uu = (xx - w0[0]) * math.cos(ha) + (yy - w0[1]) * math.sin(ha)
K = 0.70 + (0.34 - 0.70) * (0.5 + 0.5 * np.sin(np.clip(uu / (RW * 1.6), -1, 1) * math.pi / 2))   # avant-bras presque rond, paume plate
ep = K * Dl * np.sqrt(np.clip(1 - (1 - np.minimum(d / Dl, 1)) ** 2, 0, 1))
bord = np.clip(d / 45.0, 0, 1)
def bosse(c, s, a): return a * np.exp(-((xx - c[0]) ** 2 + (yy - c[1]) ** 2) / (2 * s * s)) * bord
cm, mc = PV["thumb_cmc"], PV["thumb_mcp"]; lm = PV["little_mcp"]
then = [cm[0] + 0.45 * (mc[0] - cm[0]) + 25, cm[1] + 0.45 * (mc[1] - cm[1]) + 10]; hyp = [w0[0] + 0.42 * (lm[0] - w0[0]) + 18, w0[1] + 0.42 * (lm[1] - w0[1])]
epD = ep * 0.9; epP = ep + bosse(then, 62, 26) + bosse(hyp, 58, 16)   # dos plus plat ; éminences thénar et hypothénar côté paume
PAS = 8; nx, ny = math.ceil(pw / PAS), math.ceil(ph / PAS)
gx = np.array([[min(W - 1, int(round(px0 + pw * i / nx))) for i in range(nx + 1)] for j in range(ny + 1)]); gy = np.array([[min(H - 1, int(round(py0 + ph * j / ny))) for i in range(nx + 1)] for j in range(ny + 1)])
ins = m[gy, gx] & (d[gy, gx] >= 1.5); near = ndi.binary_dilation(ins, structure=np.ones((3, 3), bool)) & ~ins
ok = ins | near; cel = np.zeros((ny, nx), bool)
for j in range(ny):
    for i in range(nx): cel[j, i] = ok[j, i] and ok[j, i + 1] and ok[j + 1, i] and ok[j + 1, i + 1] and (ins[j, i] or ins[j, i + 1] or ins[j + 1, i] or ins[j + 1, i + 1])
def C(j, i): return 0 <= j < ny and 0 <= i < nx and cel[j, i]
chg = True
while chg:                                                      # pas de contact par un seul coin entre deux cellules (la surface y serait pincée)
    chg = False
    for j in range(1, ny):
        for i in range(1, nx):
            a, b, c, e = C(j - 1, i - 1), C(j - 1, i), C(j, i - 1), C(j, i)
            if a and e and not b and not c: cel[j, i] = False; chg = True
            if b and c and not a and not e: cel[j, i - 1] = False; chg = True
# un sommet est sur le BORD de la surface si l'une de ses quatre cellules manque : là, les deux faces partagent le même sommet (épaisseur nulle) ; ailleurs elles ont chacune le leur
inc = lambda j, i: [C(j - 1, i - 1), C(j - 1, i), C(j, i - 1), C(j, i)]
ind = ndi.distance_transform_edt(~m, return_distances=False, return_indices=True)
def topo(T):
    E = {}
    for t in T:
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): E.setdefault((min(a, b), max(a, b)), []).append(a < b)
    return sum(1 for v in E.values() if len(v) == 1), [k for k, v in E.items() if len(v) > 2], sum(1 for v in E.values() if len(v) == 2 and v[0] == v[1]), len(E)
force = set()
def maille():
    V = []; nd = -np.ones((ny + 1, nx + 1), int); npal = -np.ones((ny + 1, nx + 1), int); org = {}
    for j in range(ny + 1):
        for i in range(nx + 1):
            q = inc(j, i)
            if not any(q): continue
            x, y = int(gx[j, i]), int(gy[j, i]); coupe = (j == 0 and m[y, x])   # haut du cadre : coupe de l'avant-bras, épaisse, refermée par une paroi
            if all(q) or coupe:
                zd, zp = max(1.0, float(epD[y, x])), max(1.0, float(epP[y, x]))
            else:                                               # bord : ramené sur la silhouette dessinée, sans jamais quitter sa propre maille (aucun sommet confondu)
                xs, ys = int(ind[1][y, x]), int(ind[0][y, x]); lim = 0.45 * PAS
                if (j, i) in libre: x, y = xs, ys                # posé exactement sur la silhouette quand cela ne replie aucune maille
                else: x = round(x + max(-lim, min(lim, xs - x)), 1); y = round(y + max(-lim, min(lim, ys - y)), 1)
                zd = zp = 1.0 if (j, i) in force else 0.0
            if zd > 0: nd[j, i] = len(V); org[len(V)] = (j, i); V.append([x, y, round(zd, 1), 0]); npal[j, i] = len(V); org[len(V)] = (j, i); V.append([x, y, round(-zp, 1), 1])
            else: nd[j, i] = npal[j, i] = len(V); org[len(V)] = (j, i); V.append([x, y, 0.0, 0])
    T = []
    def tri(a, b, c):
        if a != b and b != c and a != c: T.append((a, b, c))
    for j in range(ny):
        for i in range(nx):
            if not cel[j, i]: continue
            q = [(j, i), (j, i + 1), (j + 1, i), (j + 1, i + 1)]
            a, b, c, e = (nd[k] for k in q); tri(a, c, b); tri(b, c, e)
            a, b, c, e = (npal[k] for k in q); tri(a, b, c); tri(b, e, c)
    # parois : toute arête de bord dont un sommet au moins est épais est refermée entre les deux faces
    pal = {}
    for j in range(ny + 1):
        for i in range(nx + 1):
            if nd[j, i] >= 0: pal[nd[j, i]] = npal[j, i]
    Ed = {}
    for t in T:
        if all(V[k][3] == 0 for k in t):
            for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): Ed[(a, b)] = 1
    for (a, b) in list(Ed):
        if (b, a) not in Ed and (pal[a] != a or pal[b] != b): tri(b, a, pal[a]); tri(b, pal[a], pal[b])
    return V, T, org
# sommets de bord posés exactement sur la silhouette : essai sur tous, puis retrait de ceux qui replient ou écrasent une maille
libre = set((j, i) for j in range(ny + 1) for i in range(nx + 1))
for essai in range(8):
    V, T, org = maille(); mauvais = set()
    for t in T:
        a, b, c = (V[k] for k in t)
        if a[3] == 0 and b[3] == 0 and c[3] == 0:
            ar = ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2
            if ar > -PAS * PAS * 0.06: mauvais.update(org[k] for k in t)   # face dorsale : aire signée attendue négative et pas trop petite
    mauvais &= libre
    if not mauvais: break
    libre -= mauvais
print("paume : sommets de bord posés exactement sur la silhouette :", sum(1 for k in set(org.values()) if k in libre and not all(inc(*k))), "; ramenés partiellement :", sum(1 for k in set(org.values()) if k not in libre and not all(inc(*k))))
for tour in range(12):                                          # une arête intérieure dont les deux bouts sont sur le bord pincerait la surface : un des deux bouts reçoit une épaisseur minimale
    V, T, org = maille(); nm = topo(T)[1]
    if not nm: break
    for a, b in nm: force.add(org[a])
print("paume : sommets de bord épaissis pour éviter un pincement :", len(force), "en", tour + 1, "tours")
# lissage du bord : les sommets de bord qui n'ont pas pu être posés sur la silhouette sont ramenés entre leurs deux voisins de bord (jamais au prix d'une maille repliée)
def aires_ok(V, T, idx):
    for t in T:
        if idx & set(t):
            a, b, c = (V[k] for k in t)
            if a[3] == 0 and b[3] == 0 and c[3] == 0 and ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2 > -PAS * PAS * 0.05: return False
    return True
cnt = {}
for t in T:
    if all(V[k][3] == 0 for k in t):
        for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])): cnt[(min(a, b), max(a, b))] = cnt.get((min(a, b), max(a, b)), 0) + 1
vois = {}
for (a, b), n in cnt.items():
    if n == 1: vois.setdefault(a, []).append(b); vois.setdefault(b, []).append(a)
jum = {}                                                        # sommet dorsal -> sommet palmaire de même position (bords épaissis)
for k, v in enumerate(V):
    if v[3] == 1 and k and V[k - 1][3] == 0 and V[k - 1][0] == v[0] and V[k - 1][1] == v[1]: jum[k - 1] = k
tri_de = {}
for n_, t in enumerate(T):
    for k in t: tri_de.setdefault(k, []).append(t)
lisses = 0
for it in range(6):
    for k, nb in vois.items():
        if len(nb) != 2 or org[k] in libre or org[k][0] == 0: continue
        nx_, ny_ = (V[nb[0]][0] + V[nb[1]][0]) / 2, (V[nb[0]][1] + V[nb[1]][1]) / 2; old = V[k][:2]
        V[k][0], V[k][1] = round(0.5 * old[0] + 0.5 * nx_, 1), round(0.5 * old[1] + 0.5 * ny_, 1)
        if not aires_ok(V, tri_de[k], {k}): V[k][0], V[k][1] = old
        else:
            lisses += it == 0
            if k in jum: V[jum[k]][0], V[jum[k]][1] = V[k][0], V[k][1]
print("paume : sommets de bord lissés :", lisses)
# vérification topologique à la construction (revérifiée dans le banc à chaque audit)
t0 = topo(T)
print("paume : sommets", len(V), "triangles", len(T), "| arêtes de bord", t0[0], "| arêtes non variétés", len(t0[1]), "| arêtes mal orientées", t0[2], "| Euler", len(V) - t0[3] + len(T))
epg = [round(float(epP[gy[j, i], gx[j, i]]) if m[gy[j, i], gx[j, i]] else 0.0, 1) for j in range(ny + 1) for i in range(nx + 1)]
epd = [round(float(epD[gy[j, i], gx[j, i]]) if m[gy[j, i], gx[j, i]] else 0.0, 1) for j in range(ny + 1) for i in range(nx + 1)]
data = {"taille": [W, H], "pivots": PV, "zones": {k: v["rayon_px"] for k, v in ZS.items()}, "doigts": doigts,
        "paume": {"boite": BO["palm"], "V": [float(c) for v in V for c in v], "T": [int(i) for t in T for i in t], "nx": nx, "ny": ny, "epP": epg, "epD": epd},
        "tex": tex, "etoiles_px": stats}
html = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "main_volume_modele.html"), encoding="utf8").read().replace("/*DATA*/", json.dumps(data, separators=(",", ":")))
open(out, "w", encoding="utf8").write(html); print(out, round(len(html) / 1e6, 2), "Mo ; anneaux par doigt :", {k: len(v["hw"]) for k, v in doigts.items()}, "; étoiles px :", stats)
