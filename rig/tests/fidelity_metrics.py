"""Métriques de fidélité au-delà de l'IoU (audit du 15/12, point 2). Usage : python3 fidelity_metrics.py rendu.png P00.png [rapport.json]
- IoU des silhouettes ; - écart de couleur ΔE (Lab, moyenne et 95e centile) dans la silhouette commune ;
- SSIM (structure, niveaux de gris, fenêtre gaussienne) sur la boîte englobante ;
- F-score des contours internes (Canny, tolérance 2 px) : encrage et lignes musculaires conservés ;
- étoiles : part des étoiles de P00 (maxima locaux très clairs) retrouvées à 2 px près ;
- écart de hauteur et de largeur de la silhouette (échelle et proportions)."""
import sys, json
import numpy as np, cv2
from PIL import Image
def run(a, b):
    R = cv2.cvtColor(np.asarray(Image.open(a).convert('RGB')), cv2.COLOR_RGB2BGR); P = cv2.cvtColor(np.asarray(Image.open(b).convert('RGB')), cv2.COLOR_RGB2BGR)
    sr, sp = R.min(2) < 200, P.min(2) < 200; both = sr & sp
    Rl, Pl = cv2.cvtColor(R, cv2.COLOR_BGR2LAB).astype(np.float32), cv2.cvtColor(P, cv2.COLOR_BGR2LAB).astype(np.float32)
    dE = np.sqrt(((Rl - Pl) ** 2).sum(2))[both]
    ys, xs = np.where(sp | sr); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    g1, g2 = [cv2.cvtColor(I, cv2.COLOR_BGR2GRAY)[y0:y1, x0:x1].astype(np.float64) for I in (R, P)]
    bl = lambda x: cv2.GaussianBlur(x, (0, 0), 1.5); m1, m2 = bl(g1), bl(g2); C1, C2 = (0.01 * 255) ** 2, (0.03 * 255) ** 2
    s = ((2 * m1 * m2 + C1) * (2 * (bl(g1 * g2) - m1 * m2) + C2)) / ((m1 ** 2 + m2 ** 2 + C1) * (bl(g1 * g1) - m1 ** 2 + bl(g2 * g2) - m2 ** 2 + C2))
    e1, e2 = [cv2.Canny(cv2.cvtColor(I, cv2.COLOR_BGR2GRAY), 60, 140) > 0 for I in (R, P)]; inner = cv2.erode(both.astype(np.uint8), np.ones((15, 15))) > 0
    e1, e2 = e1 & inner, e2 & inner; d1, d2 = [cv2.dilate(e.astype(np.uint8), np.ones((5, 5))) > 0 for e in (e1, e2)]
    prec, rec = (e1 & d2).sum() / max(1, e1.sum()), (e2 & d1).sum() / max(1, e2.sum())
    def stars(I, sil):
        g = cv2.cvtColor(I, cv2.COLOR_BGR2GRAY); mx = cv2.dilate(g, np.ones((5, 5))); return (g == mx) & (g > 200) & cv2.erode(sil.astype(np.uint8), np.ones((9, 9))).astype(bool)
    st1, st2 = stars(R, sr), stars(P, sp); found = (cv2.dilate(st1.astype(np.uint8), np.ones((5, 5))) > 0) & st2
    hw = lambda m: (np.ptp(np.where(m)[0]), np.ptp(np.where(m)[1]))
    (h1, w1), (h2, w2) = hw(sr), hw(sp)
    return {'iou_silhouette': round(float((sr & sp).sum() / (sr | sp).sum()), 4), 'deltaE_moyen': round(float(dE.mean()), 2), 'deltaE_p95': round(float(np.percentile(dE, 95)), 2),
            'ssim': round(float(s.mean()), 4), 'contours_internes_F': round(float(2 * prec * rec / max(1e-9, prec + rec)), 4), 'etoiles_retrouvees_pct': round(float(100 * found.sum() / max(1, st2.sum())), 1),
            'ecart_hauteur_pct': round(float(100 * (h1 - h2) / h2), 2), 'ecart_largeur_pct': round(float(100 * (w1 - w2) / w2), 2)}
if __name__ == '__main__':
    r = run(sys.argv[1], sys.argv[2]); print(json.dumps(r, ensure_ascii=False))
    if len(sys.argv) > 3: json.dump(r, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
