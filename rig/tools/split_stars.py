"""Séparation ÉTOILES / GRAPHISME ANATOMIQUE d'une texture (prototype local au genou, Kenny 15/12 12h03).
Étoiles = petites structures claires et COMPACTES (points, étoiles à 4 branches) ; les reflets des muscles et le
liseré clair du contour sont allongés et restent dans le graphisme anatomique.
Méthode : chapeau haut-de-forme blanc (image − ouverture morphologique) → composantes connexes → tri par
forme (étendue en croix dans le repère principal des pixels) et par pic central.
Sorties : <prefix>_ns.png (texture SANS étoiles, trous comblés par diffusion) et <prefix>_stars.png (étoiles seules,
calque RGBA à poser PAR-DESSUS : texture = sans étoiles × (1 − alpha) + couleur × alpha, à l'arrondi près).
Usage : python3 tools/split_stars.py texture.png prefix [rayon=9]"""
import sys, json, numpy as np, cv2
from PIL import Image

def split(rgba, rad=9):
    a = rgba[..., 3].astype(np.float32) / 255; rgb = rgba[..., :3].astype(np.float32) / 255
    lum = rgb.max(2); k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * rad + 1, 2 * rad + 1))
    th = lum - cv2.morphologyEx(lum, cv2.MORPH_OPEN, k); inner = cv2.erode((a > 0.9).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0   # pas le liseré du bord
    cand = ((th > 0.10) & inner).astype(np.uint8); n, lab, st, cen = cv2.connectedComponentsWithStats(cand, connectivity=8)
    keep = np.zeros(n, bool); info = {'points': 0, 'etoiles': 0, 'reflets_gardes': 0}
    ys, xs = np.nonzero(cand); order = np.argsort(lab[ys, xs]); ys, xs = ys[order], xs[order]; bounds = np.searchsorted(lab[ys, xs], np.arange(n + 1))
    for i in range(1, n):
        y, x = ys[bounds[i]:bounds[i + 1]], xs[bounds[i]:bounds[i + 1]]; area = len(y)
        if area <= 30: keep[i] = True; info['points'] += 1; continue
        w = th[y, x]; cx, cy = (x * w).sum() / w.sum(), (y * w).sum() / w.sum(); C = np.cov(np.stack([x - cx, y - cy]), aweights=w); ev = np.linalg.eigvalsh(C); el = ev[1] / max(ev[0], 1e-6)
        V = np.linalg.eigh(C)[1]; pa = (x - cx) * V[0, 1] + (y - cy) * V[1, 1]; pb = (x - cx) * V[0, 0] + (y - cy) * V[1, 0]
        ext = (pb.max() - pb.min() + 1) / (pa.max() - pa.min() + 1)   # étendue transversale / longitudinale : une étoile à 4 branches est en croix (≥ 0,45), un reflet est un trait (≤ 0,3)
        j = w.argmax(); peak_off = np.hypot(x[j] - cx, y[j] - cy) / max(1.0, 0.25 * (pa.max() - pa.min()))   # une étoile a son maximum au centre
        if ext >= 0.45 and peak_off < 0.8 and lum[y[j], x[j]] > 0.6: keep[i] = True; info['etoiles'] += 1
        else: info['reflets_gardes'] += 1
    m = keep[lab].astype(np.uint8); m = cv2.dilate(m, np.ones((5, 5), np.uint8))
    ns = cv2.inpaint((rgb * 255).astype(np.uint8), m, 4, cv2.INPAINT_TELEA).astype(np.float32) / 255
    soft = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2)[..., None]; ns = rgb * (1 - soft) + ns * soft
    # étoiles en calque « par-dessus » : alpha = part de l'étoile dans le pixel, couleur = couleur d'origine (pas d'addition, donc pas de dérive de teinte sur une autre base)
    al = np.clip(((rgb - ns) / np.maximum(1 - ns, 1e-3)).max(2), 0, 1) * a
    return ns, np.dstack([rgb, al]), a, info

if __name__ == '__main__':
    src, prefix = sys.argv[1], sys.argv[2]; rad = int(sys.argv[3]) if len(sys.argv) > 3 else 9
    rgba = np.asarray(Image.open(src).convert('RGBA')); ns, stars, a, info = split(rgba, rad)
    Image.fromarray(np.dstack([(ns * 255).round().astype(np.uint8), rgba[..., 3]])).save(prefix + '_ns.png')
    Image.fromarray((stars * 255).round().astype(np.uint8), 'RGBA').save(prefix + '_stars.png')
    info['couverture_etoiles_px'] = float(stars[..., 3].sum()); print(json.dumps(info, ensure_ascii=False))
