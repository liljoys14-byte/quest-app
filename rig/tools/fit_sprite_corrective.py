"""Correctif de pose « SPRITE » à partir d'une ressource dessinée (méthode de référence hybride, 15/12).
Principe : à l'angle de référence θ* (pose du rig qui ressemble le plus à la ressource), on calcule une
correspondance dense (flux optique DIS sur silhouette + luminance) entre le rendu du rig et la ressource.
Pour chaque sommet du maillage visé : delta = déplacement vers la ressource (forme), uv2 = coordonnée du
même point de matière dans la ressource (texture). Au rendu, forme et texture passent progressivement de
P00 à la ressource selon une courbe d'influence f(θ) ; même maillage, donc pas de fantôme.
Un masque limite le correctif à la région voulue (ex. épaule + bras pour S03a ; la main reste celle de P00).
Usage : python3 tools/fit_sprite_corrective.py dump_theta.json ressource.png sortie_prefix mesh bones_masque angle_ref os_ref
   ex.  ... /tmp/s03a/m80_0.json S03a.png assets/garcon_profil/corr_S03a armN scap_l,humerus_l 80 humerus_l
Sorties : <prefix>.png (texture RGBA, halo extérieur retiré comme prep) + <prefix>.json (uv2, delta, masque, rapport)."""
import sys, json, os, numpy as np, cv2
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from raster_mesh import render, load_tex, over_white
import importlib.util
spec = importlib.util.spec_from_file_location('prep', os.path.join(os.path.dirname(__file__), 'prep_garcon_profil.py'))

def baked(rgb):   # même retrait du halo extérieur que prep_garcon_profil (mode « cuit »), sans exécuter le script
    src = open(os.path.join(os.path.dirname(__file__), 'prep_garcon_profil.py')).read()
    head = src.split('ARM_POLY')[0]; g = {'__name__': 'prep_head'}; sys_argv = sys.argv; sys.argv = ['x', '/tmp/']; exec(head, g); sys.argv = sys_argv
    return g['baked_alpha'](rgb)

def prep_flow(I):
    g = I.min(2); sil = (g < 0.6).astype(np.float32)
    dist = np.minimum(cv2.distanceTransform((sil > 0).astype(np.uint8), cv2.DIST_L2, 5), 25) / 25
    return (np.clip(0.5 * dist + 0.5 * sil * (1 - I.mean(2)) * 3, 0, 1) * 255).astype(np.uint8)

def structure(I):
    """Carte des REPÈRES ANATOMIQUES dessinés : traits d'encre internes (séparations musculaires) et reflets
    clairs (arêtes des muscles), indépendante de la teinte. C'est ce qui doit coïncider entre deux dessins pour
    éviter les doubles traits pendant le fondu."""
    g = cv2.cvtColor((I * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)
    sil = (I.min(2) < 0.6).astype(np.uint8); inner = cv2.erode(sil, np.ones((7, 7))) > 0
    bl = cv2.GaussianBlur(g, (0, 0), 6)
    dark = np.clip((bl - g) / 25, 0, 1); light = np.clip((g - bl) / 35, 0, 1)   # traits plus sombres / reflets plus clairs que le voisinage
    m = np.where(inner, np.maximum(dark, light), 0)
    return (cv2.GaussianBlur(m, (0, 0), 1.5) * 255).astype(np.uint8)

def compose(F1, F2):
    """flux composé : x → x + F1(x) puis + F2(x + F1(x))... ici F2 est calculé APRÈS le recalage par F1,
    dans le repère du rig : x → x + F2(x) → (x + F2) + F1(x + F2)."""
    H, W = F1.shape[:2]; gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    F1w = cv2.remap(F1, gx + F2[..., 0], gy + F2[..., 1], cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return F2 + F1w

def refine(R, S, F, mask):
    """2e étage : la ressource est d'abord ramenée sur le rig avec le flux de silhouette F ; on calcule alors un
    flux RÉSIDUEL entre les cartes de repères (traits et reflets) et on le compose. Le résidu est lissé et borné."""
    H, W = R.shape[:2]; gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    Sb = cv2.remap(S, gx + F[..., 0], gy + F[..., 1], cv2.INTER_LINEAR, borderValue=(1, 1, 1))
    a, b = structure(R), structure(Sb)
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setPatchSize(16); dis.setGradientDescentIterations(40); dis.setVariationalRefinementIterations(10)
    F2 = dis.calc(a, b, None); F2 = cv2.GaussianBlur(F2, (0, 0), 3)
    n = np.linalg.norm(F2, axis=2, keepdims=True); F2 = F2 * np.minimum(1, 12 / np.maximum(n, 1e-6))   # résidu borné à 12 px
    F2 *= cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 6)[..., None]
    return compose(F, F2), a, b

def line_score(a, b, mask):
    """corrélation des cartes de repères dans le masque (1 = traits parfaitement superposés)"""
    x, y = a[mask].astype(float), b[mask].astype(float); x -= x.mean(); y -= y.mean()
    return float((x * y).sum() / (np.sqrt((x * x).sum() * (y * y).sum()) + 1e-9))

def main(dump_p, res_p, prefix, mesh, mask_bones, theta_ref, ref_bone):
    A = os.path.join(os.path.dirname(__file__), '..', 'assets', 'garcon_profil') + '/'
    d = json.load(open(dump_p)); tex = {'body': load_tex(A + 'body.png'), 'arm': load_tex(A + 'arm.png')}
    S8 = np.asarray(Image.open(res_p).convert('RGB')); S = S8.astype(np.float32) / 255; H, W = S.shape[:2]
    R = over_white(render(d, tex, (W, H)))
    dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setFinestScale(1); dis.setPatchSize(12); dis.setGradientDescentIterations(25)
    F = cv2.GaussianBlur(dis.calc(prep_flow(R), prep_flow(S), None), (0, 0), 4)
    m = d['meshes'][mesh]
    # région du maillage visé (pour le résidu et les scores)
    Om = np.array(m['out'], np.float32).reshape(-1, 2); reg = np.zeros((H, W), np.uint8)
    for L in d['layers']:
        if L['mesh'] != mesh: continue
        for t in np.array(L['idx']).reshape(-1, 3): cv2.fillConvexPoly(reg, np.round(Om[t]).astype(np.int32), 1)
    reg = reg.astype(bool) & (R.min(2) < 0.6)
    gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32))
    Sb1 = cv2.remap(S, gx + F[..., 0], gy + F[..., 1], cv2.INTER_LINEAR, borderValue=(1, 1, 1))
    score1 = line_score(structure(R), structure(Sb1), reg)
    if os.environ.get('NO_REFINE') != '1':
        for _ in range(int(os.environ.get('REFINE_PASSES', '2'))): F, _, _ = refine(R, S, F, reg)
        Sb2 = cv2.remap(S, gx + F[..., 0], gy + F[..., 1], cv2.INTER_LINEAR, borderValue=(1, 1, 1)); score2 = line_score(structure(R), structure(Sb2), reg)
    else: score2 = score1
    print('correspondance des repères (corrélation des traits/reflets) : silhouette seule', round(score1, 3), '→ affinée', round(score2, 3))
    O = np.array(m['out'], np.float32).reshape(-1, 2)
    xi = np.clip(np.round(O[:, 0]).astype(int), 0, W - 1); yi = np.clip(np.round(O[:, 1]).astype(int), 0, H - 1)
    delta = F[yi, xi]; q = O + delta; uv2 = q / [W, H]
    # masque : poids des os choisis au REPOS (rest) → transmis par l'appelant JS ; ici on exporte la liste des os
    a, rgb = baked(S8)
    Image.fromarray(np.dstack([rgb, (a * 255).astype(np.uint8)])).save(prefix + '.png')
    phi = d['bones'][ref_bone]['phi']
    per_vertex = os.environ.get('REPERE') == 'sommet'
    # delta exprimé dans le repère de l'os de référence (pour suivre sa rotation autour de θ*)
    # DELTA=residuel : on ne garde que la forme LOCALE. Par segment (os du masque), on ajuste une similitude
    # rig → ressource ; la partie expliquée par ces similitudes (longueur, position, angle du segment : le dessin
    # n'a pas exactement les proportions du rig) est RETIRÉE. Les longueurs d'os et les pivots du rig ne changent pas ;
    # seuls les reliefs (rotule, mollet aplati, galbe) sont repris. Mélange continu entre segments par l'angle du sommet.
    if os.environ.get('DELTA') == 'residuel':
        bones = mask_bones.split(','); dom = np.array(m['dom']); angv = np.array(m['ang']); tgt = O + delta; fits = []; rep_fit = {}
        def simil(Pn, Qn):
            cp, cq = Pn.mean(0), Qn.mean(0); A_ = Pn - cp; B_ = Qn - cq; Hm = A_.T @ B_; U, Sg, Vt = np.linalg.svd(Hm); Rm = Vt.T @ U.T
            if np.linalg.det(Rm) < 0: Vt[-1] *= -1; Rm = Vt.T @ U.T
            sc = Sg.sum() / (A_ ** 2).sum(); return lambda X: sc * (Rm @ (X - cp).T).T + cq, sc, np.degrees(np.arctan2(Rm[1, 0], Rm[0, 0]))
        phis = [d['bones'][b]['phi'] for b in bones]
        for b, ph_b in zip(bones, phis):
            k = (dom == b) & (np.abs(angv - ph_b) < 0.03); f, sc, rot = simil(O[k], tgt[k]); fits.append(f); rep_fit[b] = {'echelle': round(float(sc), 3), 'rotation_deg': round(float(rot), 1), 'sommets': int(k.sum())}
        if len(bones) == 2:
            t = np.clip((angv - phis[0]) / (phis[1] - phis[0] if abs(phis[1] - phis[0]) > 1e-6 else 1), 0, 1)[:, None]; pred = (1 - t) * fits[0](O) + t * fits[1](O)
        else: pred = fits[0](O)
        full = np.linalg.norm(delta, axis=1).mean(); delta = (tgt - pred).astype(np.float32)
        # borne douce (tanh) : un relief local ne dépasse pas DELTA_MAX px ; au-delà c'est un désaccord de pose, pas un relief
        # lissage laplacien sur le maillage (le flux optique est bruité à l'échelle du triangle : contour en dents de scie sinon)
        nb = [[] for _ in range(len(O))]
        for L in d['layers']:
            if L['mesh'] != mesh: continue
            for a_, b_, c_ in np.array(L['idx']).reshape(-1, 3): nb[a_] += [b_, c_]; nb[b_] += [a_, c_]; nb[c_] += [a_, b_]
        nb = [np.unique(x) if len(x) else np.array([i]) for i, x in enumerate(nb)]
        for _ in range(int(os.environ.get('DELTA_SMOOTH', '12'))): delta = np.array([0.5 * delta[i] + 0.5 * delta[n_].mean(0) for i, n_ in enumerate(nb)], np.float32)
        dmax = float(os.environ.get('DELTA_MAX', '16')); nrm = np.linalg.norm(delta, axis=1, keepdims=True); delta = delta * (dmax * np.tanh(nrm / dmax) / np.maximum(nrm, 1e-6))
        print('delta résiduel : moyen', round(float(np.linalg.norm(delta, axis=1).mean()), 1), 'px (complet', round(float(full), 1), 'px) ; similitudes retirées :', rep_fit)
    ang = np.array(m['ang']) if per_vertex else np.full(len(delta), phi)
    c, s = np.cos(-ang), np.sin(-ang); dl = np.stack([c * delta[:, 0] - s * delta[:, 1], s * delta[:, 0] + c * delta[:, 1]], 1)
    gx, gy = np.meshgrid(np.arange(W), np.arange(H)); Sb = cv2.remap(S, (gx + F[..., 0]).astype(np.float32), (gy + F[..., 1]).astype(np.float32), cv2.INTER_LINEAR, borderValue=(1, 1, 1))
    roi = np.zeros((H, W), bool); ys, xs = O[:, 1], O[:, 0]; roi[int(max(0, ys.min() - 20)):int(ys.max() + 20), int(max(0, xs.min() - 20)):int(xs.max() + 20)] = True
    sr, sg, sb = R.min(2) < 0.6, S.min(2) < 0.6, Sb.min(2) < 0.6
    rep = {'repere': 'sommet' if per_vertex else 'os', 'ressource': os.path.basename(res_p), 'maillage': mesh, 'angle_ref_deg': float(theta_ref), 'os_ref': ref_bone, 'phi_ref': phi, 'os_masque': mask_bones.split(','),
           'iou_rig_vs_ressource_avant': float((sr & sg & roi).sum() / max(1, ((sr | sg) & roi).sum())),
           'iou_ressource_ramenee_sur_rig': float((sr & sb & roi).sum() / max(1, ((sr | sb) & roi).sum())),
           'reperes_correlation_silhouette_seule': score1, 'reperes_correlation_affinee': score2, 'deplacement_max_px': float(np.abs(delta).max()), 'deplacement_moyen_px': float(np.linalg.norm(delta, axis=1).mean())}
    json.dump({**rep, 'uv2': np.round(uv2, 5).ravel().tolist(), 'delta': np.round(dl, 2).ravel().tolist()}, open(prefix + '.json', 'w'))
    print(json.dumps(rep, ensure_ascii=False, indent=1))

if __name__ == '__main__': main(*sys.argv[1:8])
