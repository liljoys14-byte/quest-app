"""Correctif sprite côté TRONC (aisselle, grand dorsal, pectoral étiré) : la ressource composée (méthode hybride)
est alignée au pixel sur P00, donc pour le tronc la correspondance est l'IDENTITÉ (uv2 = position de repos) et il
n'y a pas de déplacement. Seul un masque par sommet est nécessaire : zone retouchée (masque de composition, adouci)
limitée au tronc. Cause traitée : le maillage du bras s'arrête au deltoïde ; sans ce correctif le tronc garde le
moignon d'épaule de S02 sous le bras levé (zone sombre sous l'aisselle, constat du 15/12).
Usage : python3 tools/fit_torso_corrective.py dump.json ressource.png masque.png prefix [ymax]"""
import sys, json, os, numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from fit_sprite_corrective import baked
def main(dump_p, res_p, mask_p, prefix, ymax=640):
    d = json.load(open(dump_p)); m = d['meshes']['bodyN']; rest = np.array(m['rest'], np.float32).reshape(-1, 2)
    S8 = np.asarray(Image.open(res_p).convert('RGB')); H, W = S8.shape[:2]
    M = (np.asarray(Image.open(mask_p).convert('L')) > 127).astype(np.float32); M[int(ymax):] = 0
    # on RETIRE du masque la silhouette du bras dessiné (maillage du bras à la pose de référence, après correspondance) :
    # sinon le bras dessiné dans la ressource apparaît sur le tronc comme un 2e bras dès que le vrai bras s'en écarte
    # (constaté à 135° et 160°, 15/12). Sous le bras, le tronc reste celui de S02 (zone cachée déjà validée).
    c = json.load(open(prefix + '.json')); am = d['meshes']['armN']; O = np.array(am['out'], np.float32).reshape(-1, 2); dl = np.array(c['delta'], np.float32).reshape(-1, 2)
    ph = c['phi_ref']; co, si = np.cos(ph), np.sin(ph); T = O + np.stack([co * dl[:, 0] - si * dl[:, 1], si * dl[:, 0] + co * dl[:, 1]], 1)
    arm = np.zeros((H, W), np.uint8)
    for L in d['layers']:
        if L['mesh'] != 'armN': continue
        for t in np.array(L['idx']).reshape(-1, 3): cv2.fillConvexPoly(arm, np.round(T[t]).astype(np.int32), 1)
    arm = cv2.dilate(arm, np.ones((int(os.environ.get('ARM_GROW', '9')),) * 2))
    M = cv2.GaussianBlur(cv2.erode(M, np.ones((9, 9))) * (1 - arm), (0, 0), 4) * (1 - cv2.GaussianBlur(arm.astype(np.float32), (0, 0), 2))
    xi = np.clip(np.round(rest[:, 0]).astype(int), 0, W - 1); yi = np.clip(np.round(rest[:, 1]).astype(int), 0, H - 1)
    mask = M[yi, xi]; a, rgb = baked(S8)
    if not os.path.exists(prefix + '.png'): Image.fromarray(np.dstack([rgb, (a * 255).astype(np.uint8)])).save(prefix + '.png')
    json.dump({'ressource': os.path.basename(res_p), 'maillage': 'bodyN', 'identite': True, 'phi_ref': 0, 'sommets_masques': int((mask > 0.05).sum()),
               'uv2': np.round(rest / [W, H], 5).ravel().tolist(), 'delta': [0] * (2 * len(rest)), 'mask': np.round(mask, 3).tolist()}, open(prefix + '_tronc.json', 'w'))
    print('ok', prefix, 'sommets masqués', int((mask > 0.05).sum()), '/', len(rest))
if __name__ == '__main__': main(*sys.argv[1:6])
