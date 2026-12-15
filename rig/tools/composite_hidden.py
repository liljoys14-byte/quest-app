"""Processus HYBRIDE NON DESTRUCTIF pour les zones cachées (audit du 15/12, point 2).
P00 reste la référence immuable : on ne garde de l'image générée QUE la zone cachée (masque), après
recalage et harmonisation des couleurs ; tous les autres pixels sont ceux de P00.
Usage : python3 composite_hidden.py P00.png genere.png masque.png sortie.png [rapport.json]
  masque.png : blanc = zone à reconstruire (ex. le bras proche dilaté de 12 px), noir = P00 conservé.
Étapes : 1) recalage affine (ECC, OpenCV) de l'image générée sur P00, calculé HORS masque ;
2) harmonisation Lab (moyenne/écart-type) mesurée sur un anneau autour du masque ;
3) composition avec fondu de 6 px ; 4) métriques de contrôle (voir fidelity_metrics.py).
"""
import sys, json
import numpy as np, cv2
from PIL import Image

def main(p00, gen, mask, out, rep=None):
    P = cv2.cvtColor(np.asarray(Image.open(p00).convert('RGB')), cv2.COLOR_RGB2BGR)
    G = cv2.cvtColor(np.asarray(Image.open(gen).convert('RGB')), cv2.COLOR_RGB2BGR)
    if G.shape != P.shape: G = cv2.resize(G, (P.shape[1], P.shape[0]), interpolation=cv2.INTER_CUBIC)
    M = (np.asarray(Image.open(mask).convert('L')) > 127).astype(np.uint8)
    # 1) recalage ECC hors masque, sur la silhouette floutée (robuste aux détails redessinés)
    sil = lambda I: cv2.GaussianBlur((I.min(2) < 200).astype(np.float32), (0, 0), 6)
    warp = np.eye(2, 3, dtype=np.float32); keep = (1 - cv2.dilate(M, np.ones((25, 25)))).astype(np.uint8)
    try:
        _, warp = cv2.findTransformECC(sil(P), sil(G), warp, cv2.MOTION_AFFINE, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 200, 1e-6), keep, 5)
    except cv2.error as e: print('ECC échoué, recalage identité :', e)
    Gr = cv2.warpAffine(G, warp, (P.shape[1], P.shape[0]), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderValue=(255, 255, 255))
    # 2) harmonisation Lab sur l'anneau (pixels de peau sombre seulement)
    ring = (cv2.dilate(M, np.ones((31, 31))) - M).astype(bool) & (P.min(2) < 200) & (Gr.min(2) < 200)
    Pl, Gl = cv2.cvtColor(P, cv2.COLOR_BGR2LAB).astype(np.float32), cv2.cvtColor(Gr, cv2.COLOR_BGR2LAB).astype(np.float32)
    if ring.sum() > 200:
        for c in range(3):
            mp, sp, mg, sg = Pl[..., c][ring].mean(), Pl[..., c][ring].std() + 1e-3, Gl[..., c][ring].mean(), Gl[..., c][ring].std() + 1e-3
            Gl[..., c] = (Gl[..., c] - mg) * (sp / sg) + mp
    Gh = cv2.cvtColor(np.clip(Gl, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
    # l'harmonisation, calculée sur la peau, ne s'applique QU'À la peau : le fond blanc reste blanc
    # (bug du 15/12 : appliquée partout, elle grisait le fond sous le bras retiré)
    dark = np.clip((235.0 - Gr.min(2)) / 60.0, 0, 1)[..., None]
    Gh = (Gr * (1 - dark) + Gh * dark).astype(np.uint8)
    # 3) composition : P00 partout, zone générée seulement sous le masque (fondu 6 px)
    # 3a) halo résiduel : le liseré lumineux du bras retiré déborde du masque. Dans une bande de 14 px
    # autour du masque, là où la retouche est du FOND et où P00 n'est pas de la peau sombre (halo, liseré
    # clair), on prend la retouche. Les pixels concernés sont comptés dans le rapport (rien n'est caché).
    # Le trait noir du bras retiré déborde aussi du masque : sur 14 px, tout pixel où la retouche est du
    # FOND pur est repris de la retouche (trait + halo du bras), même s'il est sombre dans P00.
    band = (cv2.dilate(M, np.ones((29, 29))) - M).astype(bool) & (Gr.min(2) > 235)
    M = np.maximum(M, band.astype(M.dtype))
    a = cv2.GaussianBlur(M.astype(np.float32), (0, 0), 3)[..., None]
    C = (P * (1 - a) + Gh * a).astype(np.uint8)
    Image.fromarray(cv2.cvtColor(C, cv2.COLOR_BGR2RGB)).save(out)
    # 4) contrôle
    sp_, sg_ = P.min(2) < 200, Gr.min(2) < 200; k = keep.astype(bool)
    r = {'recalage_affine': warp.tolist(), 'iou_silhouette_hors_masque': float((sp_ & sg_ & k).sum() / max(1, ((sp_ | sg_) & k).sum())),
         'deltaE_anneau_avant': float(np.abs(Pl - cv2.cvtColor(Gr, cv2.COLOR_BGR2LAB).astype(np.float32))[ring].mean()) if ring.any() else None,
         'deltaE_anneau_apres': float(np.abs(Pl - Gl)[ring].mean()) if ring.any() else None,
         'pixels_P00_conserves_pct': float(100 * (a[..., 0] < 1e-3).mean()), 'pixels_halo_nettoyes': int(band.sum())}
    print(json.dumps(r, ensure_ascii=False, indent=1))
    if rep: json.dump(r, open(rep, 'w'), ensure_ascii=False, indent=1)

if __name__ == '__main__': main(*sys.argv[1:])
