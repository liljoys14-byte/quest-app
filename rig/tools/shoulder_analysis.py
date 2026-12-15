"""Décomposition de l'écart rig ↔ ressource à l'épaule (Kenny, 15/12 11h41).
À partir de la correspondance dense (corr_*.json), on ajuste une transformation RIGIDE sur le fût de l'humérus
(sommets de mi-bras, loin des zones souples) : rotation résiduelle dθ = erreur d'ANGLE gléno-huméral + omoplate ;
image du pivot du rig par cette transformation = position du centre de l'épaule IMPLIQUÉE par le dessin.
L'écart de pivot est exprimé en vertical (élévation : omoplate + clavicule) et horizontal (pro/rétraction ou thorax).
Même chose sur l'avant-bras → erreur d'angle du coude. Usage : python3 tools/shoulder_analysis.py"""
import json, numpy as np, os
A = os.path.join(os.path.dirname(__file__), '..', 'assets', 'garcon_profil')
def rigid(P, Q):
    cp, cq = P.mean(0), Q.mean(0); Hm = (P - cp).T @ (Q - cq); U, S, Vt = np.linalg.svd(Hm); R = Vt.T @ U.T
    if np.linalg.det(R) < 0: Vt[-1] *= -1; R = Vt.T @ U.T
    return R, cq - R @ cp, float(np.sqrt((((R @ P.T).T + (cq - R @ cp) - Q) ** 2).sum(1).mean()))
def run(name, dump):
    c = json.load(open(f'{A}/corr_{name}.json')); d = json.load(open(dump)); m = d['meshes']['armN']
    rest = np.array(m['rest']).reshape(-1, 2); out = np.array(m['out']).reshape(-1, 2); dl = np.array(c['delta']).reshape(-1, 2)
    ph = c['phi_ref']; co, si = np.cos(ph), np.sin(ph); tgt = out + np.stack([co * dl[:, 0] - si * dl[:, 1], si * dl[:, 0] + co * dl[:, 1]], 1)
    piv = np.array(d['bones']['humerus_l']['H']); elb = np.array(d['bones']['ulna_l']['H']); r = {}
    for seg, (y0, y1), J in [('humérus', (410, 490), piv), ('avant-bras', (580, 660), elb)]:
        k = (rest[:, 1] > y0) & (rest[:, 1] < y1); R, t, rms = rigid(out[k], tgt[k]); dth = np.degrees(np.arctan2(R[1, 0], R[0, 0])); Jd = R @ J + t
        r[seg] = {'rotation_residuelle_deg': round(float(dth), 1), 'articulation_rig': J.round(1).tolist(), 'articulation_dessin': Jd.round(1).tolist(), 'ecart_px_x_y': (Jd - J).round(1).tolist(), 'rms_px': round(rms, 1), 'sommets': int(k.sum())}
    r['coude_flexion_dessinee_deg'] = round(r['avant-bras']['rotation_residuelle_deg'] - r['humérus']['rotation_residuelle_deg'], 1)
    return r
if __name__ == '__main__':
    import sys
    res = {'S03a (rig à 80°)': run('S03a', sys.argv[1]), 'S03b (rig à 180°)': run('S03b', sys.argv[2])}
    print(json.dumps(res, ensure_ascii=False, indent=1)); json.dump(res, open(os.path.join(os.path.dirname(__file__), '..', 'tests', 'shoulder_analysis.json'), 'w'), ensure_ascii=False, indent=1)
