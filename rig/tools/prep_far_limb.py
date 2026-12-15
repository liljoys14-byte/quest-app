"""Préparation d'un membre éloigné dessiné (S04 jambe, S05 bras) : recalage sur la silhouette du membre proche
(mêmes pivots, mêmes longueurs : c'est le DESSIN qui est ajusté, jamais le squelette), retrait du halo extérieur
(même méthode « cuit » que tools/prep_garcon_profil.py), pose dans le cadre 1086×1448 de P00.
Usage : python3 tools/prep_far_limb.py dessin.png base_recadree.png x0 y0 sortie.png [y_min_recalage=0]
  dessin.png : image générée (même cadrage que la base) ; base_recadree.png : rendu du membre proche envoyé comme base ;
  x0 y0 : coin du recadrage dans le cadre de P00 ; y_min_recalage : ignorer le haut (bout arrondi ajouté) pour le recalage."""
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage, optimize
INK = np.array([4, 1, 12], float); W, H = 1086, 1448

def halo_mask(rgb):
    a = rgb.astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    light = a.min(2) > 150; pink = (r > 120) & (b > 140) & (g < r) & (a.min(2) > 60)
    lab, _ = ndimage.label(light | pink); border = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    return np.isin(lab, list(border))

def baked_alpha(rgb):
    bg = halo_mask(rgb); a = (~bg).astype(float); d = ndimage.distance_transform_edt(~bg); edge = (d > 0) & (d <= 2.0)
    cov = np.clip((235.0 - rgb.astype(float).min(2)) / 175.0, 0, 1); a[edge] = cov[edge]
    nb = ndimage.uniform_filter((~bg).astype(float), 3); a[bg & (nb > 0.6)] = 0.5
    out = rgb.astype(float).copy(); out[edge | (bg & (nb > 0.6))] = INK
    return a, out.astype(np.uint8)

src, base, x0, y0, dst = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]; ymin = int(sys.argv[6]) if len(sys.argv) > 6 else 0
B = np.asarray(Image.open(base).convert('RGB')); h, w = B.shape[:2]
D0 = Image.open(src).convert('RGB').resize((w, h), Image.LANCZOS); mb = ~halo_mask(B)
def warp(p, im=None, order=1):
    sx, sy, tx, ty = p; im = D0 if im is None else im
    return im.transform((w, h), Image.AFFINE, (1 / sx, 0, -tx / sx, 0, 1 / sy, -ty / sy), resample=Image.BICUBIC, fillcolor=(255, 255, 255))
def iou(p):
    m = ~halo_mask(np.asarray(warp(p))); a, b = m[ymin:], mb[ymin:]; return (a & b).sum() / max(1, (a | b).sum())
md = ~halo_mask(np.asarray(D0)); ys, xs = np.nonzero(md[ymin:]); yb, xb = np.nonzero(mb[ymin:])
sx = (xb.max() - xb.min()) / (xs.max() - xs.min()); sy = (yb.max() + ymin - (yb.min() + ymin)) / (ys.max() - ys.min())
p = np.array([sx, sy, xb.min() - xs.min() * sx, (yb.max() + ymin) - (ys.max() + ymin) * sy]); i0 = iou([1, 1, 0, 0])
r = optimize.minimize(lambda q: -iou(q), p, method='Nelder-Mead', options={'xatol': 0.002, 'fatol': 1e-5, 'maxiter': 400, 'initial_simplex': p + np.vstack([np.zeros(4), np.diag([0.02, 0.02, 3, 3])])})
p = r.x; out = np.asarray(warp(p)); a, rgb = baked_alpha(out)
# nettoyage : on ne garde que le membre (ouverture de 5 px contre les traits parasites reliés, puis plus grande composante)
core = ndimage.binary_opening(a > 0.5, iterations=5); lab, n = ndimage.label(core)
if n: core = lab == (1 + np.argmax(ndimage.sum(core, lab, range(1, n + 1))))
a = a * ndimage.binary_dilation(core, iterations=7)
full = np.zeros((H, W, 4), np.uint8); full[y0:y0 + h, x0:x0 + w, :3] = rgb; full[y0:y0 + h, x0:x0 + w, 3] = (a * 255).round()
Image.fromarray(full, 'RGBA').save(dst)
print(json.dumps({'iou_brut': round(float(i0), 4), 'iou_recale': round(float(-r.fun), 4), 'echelle': [round(float(p[0]), 4), round(float(p[1]), 4)], 'decalage': [round(float(p[2]), 1), round(float(p[3]), 1)]}))
