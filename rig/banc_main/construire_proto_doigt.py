#!/usr/bin/env python3
"""N.51 : construit le prototype « doigt en volume fermé + jonction avec la paume » à partir des ressources EXISTANTES (découpage N34 de la main ouverte S06e).
Usage : python3 banc_main/construire_proto_doigt.py <découpage de la main ouverte> <sortie.html>"""
import sys, json, base64, io, os, math, numpy as np
from PIL import Image
from scipy import ndimage as ndi
src, out = sys.argv[1], sys.argv[2]
D = json.load(open(os.path.join(src, "main_continue_decoupage.json"), encoding="utf8")); PV = D["pivots_px"]; BO = D["boites"]
def webp(im):
    b = io.BytesIO(); im.save(b, "WEBP", quality=92, method=6, exact=True); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
def flou(im, r):                                                # teinte de peau : couleur opaque la plus proche étendue partout, puis floutée (image entièrement opaque)
    a = np.asarray(im.convert("RGBA")).astype(float); op = a[..., 3] > 200
    idx = ndi.distance_transform_edt(~op, return_distances=False, return_indices=True); rgb = a[..., :3][idx[0], idx[1]]
    col = np.dstack([ndi.gaussian_filter(rgb[..., i], r) for i in range(3)])
    return Image.fromarray(np.dstack([col, np.full(col.shape[:2], 255.0)]).clip(0, 255).astype(np.uint8), "RGBA")
palm = Image.open(os.path.join(src, "palm.png")).convert("RGBA"); index = Image.open(os.path.join(src, "index.png")).convert("RGBA")
# profil du doigt le long de ses os (demi-largeur et centre mesurés sur le dessin)
x0, y0, w, h = BO["index"]; al = np.asarray(index)[..., 3] > 128
J = [PV[k] for k in ("index_mcp", "index_pip", "index_dip", "index_tip")]
L = [math.dist(J[i], J[i + 1]) for i in range(3)]; A = [math.atan2(J[i + 1][1] - J[i][1], J[i + 1][0] - J[i][0]) for i in range(3)]; U = [0, L[0], L[0] + L[1], sum(L)]
ZJ = [D["zones_souples"][k]["rayon_px"] * 0.75 for k in ("index_mcp", "index_pip", "index_dip")]
S = lambda x: 0 if x <= -1 else 1 if x >= 1 else 0.5 + 0.5 * math.sin(x * math.pi / 2)
rest = lambda u: A[0] + (A[1] - A[0]) * S((u - U[1]) / ZJ[1]) + (A[2] - A[1]) * S((u - U[2]) / ZJ[2])
u0, du = -90.0, 3.0; n = int((U[3] + 40 - u0) / du) + 1; i0 = round(-u0 / du); cx = [0.0] * n; cy = [0.0] * n; cx[i0], cy[i0] = J[0]
for i in range(i0 + 1, n): t = rest(u0 + (i - 0.5) * du); cx[i] = cx[i - 1] + du * math.cos(t); cy[i] = cy[i - 1] + du * math.sin(t)
for i in range(i0 - 1, -1, -1): t = rest(u0 + (i + 0.5) * du); cx[i] = cx[i + 1] - du * math.cos(t); cy[i] = cy[i + 1] - du * math.sin(t)
hw, cen = [], []
for i in range(n):
    t = rest(u0 + i * du); lo, hi = None, None
    for l in range(-90, 91):
        x = int(round(cx[i] - l * math.sin(t) - x0)); y = int(round(cy[i] + l * math.cos(t) - y0))
        if 0 <= x < w and 0 <= y < h and al[y, x]: lo = l if lo is None else lo; hi = l
    hw.append(0.0 if lo is None else (hi - lo) / 2); cen.append(0.0 if lo is None else (hi + lo) / 2)
ref = [k for k in range(n) if 12 <= u0 + k * du <= 40]; hr = float(np.median([hw[k] for k in ref])); cr = float(np.median([cen[k] for k in ref]))
for i in range(n):                                              # racine : le doigt se prolonge DANS la paume avec son rayon de base (jonction fermée) ; bout : arrondi
    if u0 + i * du < 14: hw[i], cen[i] = hr, cr
hw = list(ndi.gaussian_filter1d(np.array(hw), 2.0)); last = max(i for i in range(n) if hw[i] > 1.0)
hw = [round(max(0.0, v), 2) if i <= last else 0.0 for i, v in enumerate(hw)]; n = last + 2; hw = hw[:n]; cen = [round(v, 2) for v in cen[:n]]; hw[0] = 0.0
# paume gonflée : épaisseur depuis la distance au bord de la silhouette (paume + index seulement : les trois autres racines se referment en arrondi)
px0, py0, pw, ph = BO["palm"]; H, W = 1536, 1024; tot = np.zeros((H, W), bool)
tot[py0:py0 + ph, px0:px0 + pw] |= np.asarray(palm)[..., 3] > 128; tot[y0:y0 + h, x0:x0 + w] |= al
d = ndi.distance_transform_edt(tot); RP, TM = 70.0, 52.0; ep = TM * np.sqrt(np.clip(1 - (1 - np.minimum(d, RP) / RP) ** 2, 0, 1))
PAS = 6; nx, ny = math.ceil(pw / PAS), math.ceil(ph / PAS)
# maillage FERMÉ : les sommets juste hors de la silhouette sont ramenés SUR son bord avec une épaisseur nulle (les deux faces s'y rejoignent), les cellules extérieures sont retirées
ind = ndi.distance_transform_edt(~tot, return_distances=False, return_indices=True)
gx = [[min(W - 1, int(round(px0 + pw * i / nx))) for i in range(nx + 1)] for j in range(ny + 1)]; gy = [[min(H - 1, int(round(py0 + ph * j / ny))) for i in range(nx + 1)] for j in range(ny + 1)]
ins = np.array([[bool(tot[gy[j][i], gx[j][i]]) for i in range(nx + 1)] for j in range(ny + 1)]); near = ndi.binary_dilation(ins, structure=np.ones((3, 3), bool)) & ~ins
vx, vy, epv = [], [], []
for j in range(ny + 1):
    for i in range(nx + 1):
        x, y = gx[j][i], gy[j][i]
        if ins[j, i]: vx.append(x); vy.append(y); epv.append(round(float(ep[y, x]), 1))
        elif near[j, i]: vx.append(int(ind[1][y, x])); vy.append(int(ind[0][y, x])); epv.append(0.0)
        else: vx.append(x); vy.append(y); epv.append(0.0)
ok = ins | near; cel = [j * nx + i for j in range(ny) for i in range(nx) if ok[j, i] and ok[j, i + 1] and ok[j + 1, i] and ok[j + 1, i + 1] and (ins[j, i] or ins[j, i + 1] or ins[j + 1, i] or ins[j + 1, i + 1])]
data = {"pivots": PV, "boites": BO, "zones": {k: v["rayon_px"] for k, v in D["zones_souples"].items()}, "profil": {"u0": u0, "du": du, "hw": hw, "cen": cen},
        "paume": {"nx": nx, "ny": ny, "ep": epv, "x": vx, "y": vy, "cel": cel}, "tex": {"palm": webp(palm), "palm_flou": webp(flou(palm, 14)), "index": webp(index), "index_flou": webp(flou(index, 10))}}
html = open(os.path.join(os.path.dirname(__file__), "proto_doigt_volume_modele.html"), encoding="utf8").read().replace("/*DATA*/", json.dumps(data))
open(out, "w", encoding="utf8").write(html); print(out, round(len(html) / 1e6, 2), "Mo", "profil", n, "paume", nx, ny)
