"""Correctif « sprite » LOCAL à une articulation (15/12, après le diagnostic du genou S08).
Constat : une ressource dessinée n'a jamais exactement les proportions du rig (S08 : jambe 34 % plus courte,
largeur conservée). Une correspondance dense sur tout le membre étire donc la texture (étoiles déformées) et
laisse un « relief » de 10 px partout (faux). Ici le correctif est limité à la RÉGION de l'articulation :
 1. modèle rigide local : la ressource est posée sur le rig par une similitude par segment (même échelle pour les
    deux segments, une rotation par segment, mélange continu dans la zone souple), ancrée sur l'articulation.
    Les 5 paramètres (position de l'articulation dessinée, échelle, 2 rotations) sont optimisés sur la
    silhouette et les repères dessinés dans la région seulement ;
 2. relief : flux optique entre le rig et la ressource ainsi posée → déplacement des sommets, composante le long du
    membre retirée loin de l'articulation (c'est un désaccord de proportion, pas un relief), lissé, borné ;
 3. texture : uv2 = modèle rigide (position finale du sommet). La texture n'est donc JAMAIS étirée par la
    correspondance ; elle ne suit que le relief réel ;
 4. masque par sommet = région (plein jusqu'à r0, nul à r1, distance au repos) : hors de la région, P00 est gardé.
Usage : python3 tools/fit_local_corrective.py dump.json ressource.png prefix maillage os_parent os_enfant r0 r1
Variables : P0 (départ dx,dy,échelle,rot_parent,rot_enfant), REG (poids de l'a priori « dessiné dans la pose de référence »),
ISOLE=1 (ne comparer que le maillage visé), SILH=1 (relief par distance aux silhouettes au lieu du flux optique ; PROF = profondeur d'atténuation), TAN_R, DELTA_MAX, DELTA_SMOOTH, DEBUG (image de contrôle).
Sortie : <prefix>.json (uv2, delta repère sommet, mask, rapport). La texture <prefix>.png/.webp n'est pas refaite."""
import sys, json, os, numpy as np, cv2
from PIL import Image
from scipy.optimize import minimize
from scipy.ndimage import distance_transform_edt
sys.path.insert(0, os.path.dirname(__file__))
from raster_mesh import render, load_tex, over_white
from fit_sprite_corrective import prep_flow, structure, line_score

def sst(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)

def main(dump_p, res_p, prefix, mesh, par, chi, r0, r1):
    r0, r1 = float(r0), float(r1); TAN = float(os.environ.get('TAN_R', '50')); REG = float(os.environ.get('REG', '0')); REG_R = float(os.environ.get('REG_R', os.environ.get('REG', '0'))); DMAX = float(os.environ.get('DELTA_MAX', '12'))
    A = os.path.join(os.path.dirname(__file__), '..', 'assets', 'garcon_profil') + '/'
    d = json.load(open(dump_p)); tex = {'body': load_tex(A + os.environ.get('BODY', 'body.png')), 'arm': load_tex(A + 'arm.png')}   # BODY=body_nu.png : corps sans équipement (hanche)
    S = np.asarray(Image.open(res_p).convert('RGB')).astype(np.float32) / 255; H, W = S.shape[:2]
    # ISOLE=1 : seul le maillage visé est rendu et comparé (articulation proche d'une autre partie du corps, ex. coude près du torse)
    iso = os.environ.get('ISOLE') == '1'; R = over_white(render(d, tex, (W, H), only=[mesh] if iso else None))
    m = d['meshes'][mesh]; O = np.array(m['out'], np.float32).reshape(-1, 2); rest = np.array(m['rest'], np.float32).reshape(-1, 2); ang = np.array(m['ang'], np.float32)
    J = np.array(d['bones'][chi]['H'][:2], np.float32); J0 = np.array(d['bones'][chi]['head0'], np.float32); pf, pt = d['bones'][par]['phi'], d['bones'][chi]['phi']
    tv = np.clip((ang - pf) / (pt - pf), 0, 1)                         # 0 = segment parent, 1 = segment enfant
    w = 1 - sst((np.linalg.norm(rest - J0, axis=1) - r0) / (r1 - r0))  # région (au repos)
    tris = np.concatenate([np.array(L['idx']).reshape(-1, 3) for L in d['layers'] if L['mesh'] == mesh and not L['provisional']])
    tris = tris[(w[tris] > 0).any(1)]
    # carte t par pixel (triangles de la région), prolongée au plus proche voisin
    tm = np.full((H, W), -1, np.float32)
    for t in tris: cv2.fillConvexPoly(tm, np.round(O[t]).astype(np.int32), float(tv[t].mean()))
    idx = distance_transform_edt(tm < 0, return_distances=False, return_indices=True); tm = cv2.GaussianBlur(tm[idx[0], idx[1]], (0, 0), 3)
    RO = int(r1 + 40); x0, y0 = int(max(0, J[0] - RO)), int(max(0, J[1] - RO)); x1, y1 = int(min(W, J[0] + RO)), int(min(H, J[1] + RO))
    gx, gy = np.meshgrid(np.arange(x0, x1, dtype=np.float32), np.arange(y0, y1, dtype=np.float32)); tc = tm[y0:y1, x0:x1]
    disc = (gx - J[0]) ** 2 + (gy - J[1]) ** 2 < (r1 + 20) ** 2
    if iso:
        fp = np.zeros((H, W), np.uint8)
        for t in tris: cv2.fillConvexPoly(fp, np.round(O[t]).astype(np.int32), 1)
        disc &= cv2.dilate(fp, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61)))[y0:y1, x0:x1] > 0
    Rc = R[y0:y1, x0:x1]; sR = Rc.min(2) < 0.6; stR = structure(Rc)
    def model(p, X, T):   # rig → ressource
        a = np.radians(p[3] + T * (p[4] - p[3])); c, s = np.cos(a) * p[2], np.sin(a) * p[2]; dx, dy = X[..., 0] - J[0], X[..., 1] - J[1]
        return np.stack([J[0] + p[0] + c * dx - s * dy, J[1] + p[1] + s * dx + c * dy], -1)
    def warp(p):
        q = model(p, np.stack([gx, gy], -1), tc); return cv2.remap(S, q[..., 0].astype(np.float32), q[..., 1].astype(np.float32), cv2.INTER_LINEAR, borderValue=(1, 1, 1))
    def cost(p):
        Sb = warp(p); sS = Sb.min(2) < 0.6; iou = (sR & sS & disc).sum() / max(1, ((sR | sS) & disc).sum())
        # a priori : la ressource a été dessinée dans la pose de référence, à l'échelle du rig (évite les solutions aberrantes sur une petite région)
        return -(iou + 0.3 * line_score(stR, structure(Sb), disc & sR)) + REG * 2 * (p[2] - 1) ** 2 + REG_R * 0.5 * (np.radians(p[3]) ** 2 + np.radians(p[4]) ** 2)
    p0 = np.array([float(x) for x in os.environ.get('P0', '28,20,0.9,6,2').split(',')])
    best = None
    for st in [p0, p0 + [0, 0, 0.08, 0, 0], p0 + [-10, -10, 0, -5, 5], p0 + [10, 10, -0.05, 5, -5]]:
        r = minimize(cost, st, method='Nelder-Mead', options={'xatol': 0.05, 'fatol': 1e-4, 'maxiter': 600, 'initial_simplex': st + np.vstack([np.zeros(5), np.diag([6, 6, 0.05, 4, 4])])})
        if best is None or r.fun < best.fun: best = r
    p = best.x; Sb = warp(p); sS = Sb.min(2) < 0.6
    iou = float((sR & sS & disc).sum() / max(1, ((sR | sS) & disc).sum())); ls = float(line_score(stR, structure(Sb), disc & sR))
    print('modèle local : articulation dessinée décalée de', p[:2].round(1), 'px, échelle', round(p[2], 3), ', rotations', p[3:].round(1), '° ; IoU région', round(iou, 3), ', repères', round(ls, 3))
    # relief : flux rig → ressource posée (dans le repère du rig)
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setFinestScale(1); dis.setPatchSize(12); dis.setGradientDescentIterations(25)
    F = cv2.GaussianBlur(dis.calc(prep_flow(Rc), prep_flow(Sb), None), (0, 0), 4)
    xi = np.clip(np.round(O[:, 0]).astype(int) - x0, 0, x1 - x0 - 1); yi = np.clip(np.round(O[:, 1]).astype(int) - y0, 0, y1 - y0 - 1)
    delta = F[yi, xi].astype(np.float32)
    if os.environ.get('SILH') == '1':
        # RELIEF PAR LA SILHOUETTE (plus robuste que le flux quand le rig est « en tube » et le dessin très différent) :
        # champs de distance signée (négatif dedans) du rig et de la ressource posée ; un sommet à la profondeur p sous le contour du
        # rig est amené à la même profondeur sous le contour dessiné : delta = −(φ_dessin − φ_rig)·∇φ_dessin, atténué en profondeur
        # (plein au contour, nul à PROF px à l'intérieur). Le contour du maillage vient donc se poser sur le contour dessiné.
        PROF = float(os.environ.get('PROF', '40'))
        sdf = lambda M: (distance_transform_edt(~M) - distance_transform_edt(M)).astype(np.float32)
        pR, pS = sdf(sR), cv2.GaussianBlur(sdf(sS), (0, 0), 2); gyS, gxS = np.gradient(pS); gn = np.maximum(np.hypot(gxS, gyS), 1e-3)
        dep = np.clip(-pR[yi, xi], 0, None); att = 1 - sst(dep / PROF); diff = (pS - pR)[yi, xi]
        delta = (-(diff * att)[:, None] * np.stack([gxS[yi, xi] / gn[yi, xi], gyS[yi, xi] / gn[yi, xi]], 1)).astype(np.float32)
    delta[w <= 0] = 0; raw = float(np.linalg.norm(delta[w > 0.5], axis=1).mean())
    # loin de l'articulation, on ne garde que la composante perpendiculaire au membre (le relief), pas le glissement le long de l'os
    ax0 = np.array(d['bones'][chi]['head0'], np.float32) - np.array(d['bones'][par]['head0'], np.float32)   # axe du membre au repos
    if np.linalg.norm(ax0) < 1e-3: ax0 = rest[tv > 0.5].mean(0) - J0   # os parent et enfant de même origine (épaule : omoplate / humérus) : axe = vers le centre du segment enfant
    ax0 /= np.linalg.norm(ax0)
    axv = np.stack([np.cos(ang) * ax0[0] - np.sin(ang) * ax0[1], np.sin(ang) * ax0[0] + np.cos(ang) * ax0[1]], 1)
    keep = 1 - sst((np.linalg.norm(O - J, axis=1) - TAN) / TAN); tang = (delta * axv).sum(1, keepdims=True) * axv; delta = delta - (1 - keep)[:, None] * tang
    nb = [[] for _ in range(len(O))]
    for a_, b_, c_ in tris: nb[a_] += [b_, c_]; nb[b_] += [a_, c_]; nb[c_] += [a_, b_]
    act = [i for i, x in enumerate(nb) if x]; nb = {i: np.unique(nb[i]) for i in act}
    for _ in range(int(os.environ.get('DELTA_SMOOTH', '8'))):
        nd = delta.copy()
        for i in act: nd[i] = 0.5 * delta[i] + 0.5 * delta[nb[i]].mean(0)
        delta = nd
    nrm = np.linalg.norm(delta, axis=1, keepdims=True); delta = delta * (DMAX * np.tanh(nrm / DMAX) / np.maximum(nrm, 1e-6)) * w[:, None]
    uv2 = model(p, O + delta, tv) / [W, H]
    c, s = np.cos(-ang), np.sin(-ang); dl = np.stack([c * delta[:, 0] - s * delta[:, 1], s * delta[:, 0] + c * delta[:, 1]], 1)
    # anisotropie de la correspondance de texture (1 = aucune déformation), triangles de la région pleine
    Tq = tris[(w[tris] > 0.5).all(1)]; q = uv2 * [W, H]; an = []
    for t in Tq:
        E = np.stack([rest[t[1]] - rest[t[0]], rest[t[2]] - rest[t[0]]], 1); G = np.stack([q[t[1]] - q[t[0]], q[t[2]] - q[t[0]]], 1)
        if abs(np.linalg.det(E)) < 1e-3: continue
        sv = np.linalg.svd(G @ np.linalg.inv(E), compute_uv=False); an.append(sv[0] / max(sv[1], 1e-6))
    rep = {'repere': 'sommet', 'methode': 'local', 'ressource': os.path.basename(res_p), 'maillage': mesh, 'os_ref': chi, 'phi_ref': pt, 'region_px': [r0, r1],
           'modele': {'decalage_px': p[:2].round(2).tolist(), 'echelle': round(float(p[2]), 4), 'rotations_deg': p[3:].round(2).tolist()},
           'iou_region': iou, 'reperes_correlation_region': ls, 'sommets_region': int((w > 0).sum()),
           'deplacement_brut_moyen_px': raw, 'deplacement_max_px': float(np.linalg.norm(delta, axis=1).max()), 'deplacement_moyen_region_px': float(np.linalg.norm(delta[w > 0.5], axis=1).mean()),
           'anisotropie_texture_mediane': float(np.median(an)), 'anisotropie_texture_p95': float(np.percentile(an, 95))}
    json.dump({**rep, 'uv2': np.round(uv2, 5).ravel().tolist(), 'delta': np.round(dl, 2).ravel().tolist(), 'mask': np.round(w, 4).tolist()}, open(prefix + '.json', 'w'))
    print(json.dumps(rep, ensure_ascii=False, indent=1))
    if os.environ.get('DEBUG'): Image.fromarray((np.hstack([Rc, Sb, 0.5 * Rc + 0.5 * Sb]) * 255).astype(np.uint8)).save(os.environ['DEBUG'])

if __name__ == '__main__': main(*sys.argv[1:9])
