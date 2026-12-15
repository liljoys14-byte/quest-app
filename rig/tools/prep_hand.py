"""Préparation des ressources de la MAIN vue par la tranche (S06a paume, S06b doigts) pour le moteur.
Repère de la main « H », en px du rig : origine = pivot du poignet, +X vers le bout des doigts, +Y vers la paume.
Chaque pièce est une texture à KP px par px du rig, avec une transformation affine texture -> H et ses pivots.
Les originaux ne sont jamais modifiés. Corrections appliquées, toutes paramétrées par main_reference.json :
  1. longueurs des phalanges, segment par segment (courbe monotone lisse) ;
  2. épaisseur PROGRESSIVE des doigts (profil f(u), 1 au bout, jusqu'à 1,30 à la base), autour de l'axe du doigt ;
  3. paume : doigt de S06a retiré (bord fondu au-delà du MCP), pouce et éminence thénar retirés (remplacés par le pouce articulé).
Usage : python3 tools/prep_hand.py <dossier S06a> <dossier S06b> <sortie>"""
import sys, json, numpy as np, cv2
from scipy import ndimage as ndi
from scipy.interpolate import PchipInterpolator
A_DIR, B_DIR, OUT = sys.argv[1:4]
REF = json.load(open(OUT + '/main_reference.json'))
KP = REF['px_texture_par_px_rig']
KB = 1345 / 1536 * 8            # capture de S06b : px par px du rig
SA = 0.2104                     # capture de S06a (911 px) : px du rig par px
WRI_A, AXE_A = (710.0, 438.0), 434.0
src = cv2.imread(B_DIR + '/S06b_brut.png', cv2.IMREAD_UNCHANGED)[:, :, :3]
boxes = {'thumb': (443, 1128, 23, 195), 'index': (554, 1120, 232, 350), 'middle': (412, 1122, 387, 512), 'ring': (525, 1119, 547, 670), 'little': (662, 1111, 719, 810)}
rep = REF['reperes_S06b_px']    # bout, pli IPD, pli IPP, bulbe MCP lus sur le dessin
def body_mask(bgr):
    b, g, r = [bgr[:, :, i].astype(int) for i in range(3)]
    nonw = np.minimum(np.minimum(b, g), r) < 232
    halo = (r > 120) & (b > 150) & (g < r - 25) & ((r + g + b) > 330)
    m = ndi.binary_opening(nonw & ~halo, iterations=1); lab, n = ndi.label(m)
    if n > 1: m = lab == (1 + np.argmax(ndi.sum(m, lab, range(1, n + 1))))
    return ndi.binary_fill_holes(m)
def rgba_of(bgr, m, feather=0.7): return np.dstack([bgr, (cv2.GaussianBlur(m.astype(np.float32), (0, 0), feather) * 255).astype(np.uint8)])
def warp_x(img, xs, xd):
    h, w = img.shape[:2]; X = PchipInterpolator(xd, xs)(np.arange(w)).astype(np.float32)
    return cv2.remap(img, np.repeat(X[None], h, 0), np.repeat(np.arange(h, dtype=np.float32)[:, None], w, 1), cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_CONSTANT, borderValue=(255, 255, 255, 0))
PROFIL = REF['epaisseur']['profil_u_facteur']
def thicken(img, x_tip, x_mcp):
    """épaisseur progressive : chaque colonne est dilatée autour de son axe d'un facteur f(u), u = 0 au bout, 1 au MCP"""
    h, w = img.shape[:2]; a = img[:, :, 3] > 128; cy = np.full(w, h / 2.0)
    for x in range(w):
        ys = np.where(a[:, x])[0]
        if len(ys): cy[x] = (ys.min() + ys.max()) / 2
    cy = ndi.uniform_filter1d(cy, 31, mode='nearest')
    u = np.clip((np.arange(w) - x_tip) / (x_mcp - x_tip), 0, 2); f = np.interp(u, [p[0] for p in PROFIL], [p[1] for p in PROFIL])
    yy = np.arange(h, dtype=np.float32)[:, None]; my = (cy[None, :] + (yy - cy[None, :]) / f[None, :]).astype(np.float32)
    mx = np.repeat(np.arange(w, dtype=np.float32)[None], h, 0)
    return cv2.remap(img, mx, my, cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_CONSTANT, borderValue=(255, 255, 255, 0)), f
def save(name, rgba):
    cv2.imwrite(f'{OUT}/{name}.png', rgba); cv2.imwrite(f'{OUT}/{name}.webp', rgba, [cv2.IMWRITE_WEBP_QUALITY, 92])
pieces = {}; P = 40
src = cv2.copyMakeBorder(src, P, P, P, P, cv2.BORDER_CONSTANT, value=(255, 255, 255))
boxes = {k: (a + P, b + P, c + P, d + P) for k, (a, b, c, d) in boxes.items()}; rep = {k: [v + P for v in r] for k, r in rep.items()}
for n, (x0, x1, y0, y1) in boxes.items():
    crop = src[y0 - P:y1 + P + 1, x0 - P:x1 + P + 1]; rgba = rgba_of(crop, body_mask(crop)); o = x0 - P; L = REF['longueurs_px_rig'][n]; w = rgba.shape[1]
    if n != 'thumb':
        tip, dip, pip, mcp = [v - o for v in rep[n]]
        t_mcp = mcp; t_pip = t_mcp - L[0] * KB; t_dip = t_pip - L[1] * KB; t_tip = t_dip - L[2] * KB
        cor = warp_x(rgba, [0, tip, dip, pip, mcp, w - 1], [t_tip - tip, t_tip, t_dip, t_pip, t_mcp, w - 1]) if t_tip - tip >= 0 else None
        if cor is None:
            pad = int(tip - t_tip) + 2; rgba = cv2.copyMakeBorder(rgba, 0, 0, pad, 0, cv2.BORDER_CONSTANT, value=(255, 255, 255, 0)); tip, dip, pip, mcp, t_tip, t_dip, t_pip, t_mcp = [v + pad for v in (tip, dip, pip, mcp, t_tip, t_dip, t_pip, t_mcp)]
            cor = warp_x(rgba, [0, tip, dip, pip, mcp, rgba.shape[1] - 1], [t_tip - tip, t_tip, t_dip, t_pip, t_mcp, rgba.shape[1] - 1])
        ech = [round(L[0] * KB / (mcp - pip), 3), round(L[1] * KB / (pip - dip), 3), round(L[2] * KB / (dip - tip), 3)]
        cor, f = thicken(cor, t_tip, t_mcp)
        piv = [t_mcp, t_pip, t_dip, t_tip]; end = min(cor.shape[1], int(t_mcp + REF['debord_base_px_rig'] * KB))
    else:
        tip, ip = rep[n][0] - o, rep[n][1] - o; cor = rgba; ech = None
        t_mcp = ip + L[1] * KB; t_cmc = t_mcp + L[0] * KB; piv = [t_cmc, t_mcp, ip, tip]; end = min(cor.shape[1], int(t_cmc + REF['debord_base_px_rig'] * KB))
    # fondu de la base (elle passe sous la paume) puis recadrage et mise à l'échelle KP
    al = cor[:, :, 3].astype(np.float32); ramp = np.clip((end - np.arange(cor.shape[1])) / (2.0 * KB), 0, 1)
    if n == 'thumb':   # base du pouce : fondue dans le poignet (8 px du rig) et coin palmaire coupé le long du bord du poignet
        T = REF['pouce']; th = np.deg2rad(T['angle_repos_deg']); a0 = cor[:, :, 3] > 128; yy = np.where(a0[:, int(piv[1])])[0]; ya = (yy.min() + yy.max()) / 2
        tt = (piv[0] - np.arange(cor.shape[1]))[None, :] / KB; ww = (np.arange(cor.shape[0])[:, None] - ya) / KB
        XH = T['cmc_H'][0] + tt * np.cos(th) - ww * np.sin(th); YH = T['cmc_H'][1] + tt * np.sin(th) + ww * np.cos(th)
        ramp = np.clip((tt + 2) / 8.0, 0, 1) * np.clip((T['bord_poignet'][0] + T['bord_poignet'][1] * np.maximum(XH, 0) - YH) / 1.5 + 0.5, 0, 1) + 0 * al
        cor[:, :, 3] = (al * ramp).astype(np.uint8)
    else: cor[:, :, 3] = (al * ramp[None]).astype(np.uint8)
    ys, xs = np.where(cor[:, :, 3] > 8); bx0, bx1, by0, by1 = xs.min() - 6, xs.max() + 7, ys.min() - 6, ys.max() + 7; cor = cor[by0:by1, bx0:bx1]
    a = cor[:, :, 3] > 128; ax = int(piv[1] - bx0); yy = np.where(a[:, ax])[0]; axe = (yy.min() + yy.max()) / 2
    k = KP / KB; small = cv2.resize(cor, (int(round(cor.shape[1] * k)), int(round(cor.shape[0] * k))), interpolation=cv2.INTER_AREA); save(n, small)
    pl = [round((p - bx0) * k, 2) for p in piv]; al2 = small[:, :, 3] > 128; ep = []
    for i in range(3):
        xm = int((pl[i] + pl[i + 1]) / 2); yy = np.where(al2[:, xm])[0]; ep.append(round((yy.max() - yy.min() + 1) / KP, 1))
    pieces[n] = dict(tex='main_' + n, taille=[small.shape[1], small.shape[0]], pivots_px=pl, axe_px=round(axe * k, 2), echelles_longueur=ech, epaisseurs_px_rig=ep, longueurs_px_rig=L)
# ---- paume (S06a corrigé) ----
A = cv2.imread(A_DIR + '/S06a_corrige_entier.png', cv2.IMREAD_UNCHANGED)[:, :, :3]; ma = body_mask(A); Hh, Ww = ma.shape
MCPX = WRI_A[0] - REF['mcp_majeur_px_rig'] / SA
pa = cv2.GaussianBlur(ma.astype(np.float32), (0, 0), 0.7); X = np.arange(Ww)[None, :].repeat(Hh, 0); Y = np.arange(Hh)[:, None].repeat(Ww, 1)
C = REF['paume']; xcut = MCPX - C['recouvrement_doigts_px_rig'] / SA
ramp = np.clip((X - (xcut - C['fondu_px'] / 2)) / C['fondu_px'], 0, 1); (lx0, ly0), (lx1, ly1) = C['coupe_pouce_px']
line = ly0 + (X - lx0) * (ly1 - ly0) / (lx1 - lx0)
below = np.clip((line - Y) / 2.0 + 0.5, 0, 1)                     # 1 au-dessus de la ligne de coupe du pouce
keep = np.where(X < lx0, ramp * np.clip((ly0 - Y) / 2.0 + 0.5, 0, 1), np.where(X <= lx1, below, 1.0))
keep = keep * np.clip((Ww - 1 - X) * SA / C['fondu_avant_bras_px_rig'], 0, 1)   # l'amorce d'avant-bras se fond dans le bras du rig
palm = np.dstack([A, (pa * keep * 255).astype(np.uint8)])
edge = (np.abs(line - Y) < 2.2) & (X >= lx0) & (X <= lx1) & ma       # trait d'encre le long de la coupe (bord palmaire de la paume)
palm[edge, :3] = (18, 10, 14)
ys, xs = np.where(palm[:, :, 3] > 8); bx0, bx1, by0, by1 = xs.min() - 4, xs.max() + 1, ys.min() - 4, ys.max() + 5; palm = palm[by0:by1, bx0:bx1]
k = KP * SA; small = cv2.resize(palm, (int(round(palm.shape[1] * k)), int(round(palm.shape[0] * k))), interpolation=cv2.INTER_AREA); save('palm', small)
wr = [(WRI_A[0] - bx0) * k, (WRI_A[1] - by0) * k]
out = dict(note="Repère H : origine au pivot du poignet, +X vers le bout des doigts, +Y vers la paume, px du rig. Texture -> H : X = ox - x/KP, Y = oy + y/KP (les dessins ont les doigts vers la gauche).", px_texture_par_px_rig=KP, pieces={})
out['pieces']['palm'] = dict(tex='main_palm', taille=[small.shape[1], small.shape[0]], o=[round(wr[0] / KP, 3), round(-wr[1] / KP, 3)], rot=0, pivot=[0, 0])
dec = REF['recul_mcp_px_rig']; Y0 = (AXE_A - WRI_A[1]) * SA
for n in ['index', 'middle', 'ring', 'little']:
    p = pieces[n]; Xm = REF['mcp_majeur_px_rig'] - dec[n]
    p.update(o=[round(Xm + p['pivots_px'][0] / KP, 3), round(Y0 - p['axe_px'] / KP, 3)], rot=0, pivots_H=[[round(Xm + (p['pivots_px'][0] - q) / KP, 2), round(Y0, 2)] for q in p['pivots_px']]); out['pieces'][n] = p
p = pieces['thumb']; T = REF['pouce']; th = np.deg2rad(T['angle_repos_deg']); c, s = np.cos(th), np.sin(th)
p.update(pivot_tex=[p['pivots_px'][0], p['axe_px']], pivot=T['cmc_H'], rot=T['angle_repos_deg'], pivots_H=[[round(T['cmc_H'][0] + (p['pivots_px'][0] - q) / KP * c, 2), round(T['cmc_H'][1] + (p['pivots_px'][0] - q) / KP * s, 2)] for q in p['pivots_px']]); out['pieces']['thumb'] = p
out = json.loads(json.dumps(out, default=float))
json.dump(out, open(OUT + '/main_tranche.json', 'w'), indent=1, ensure_ascii=False)
import os   # module lu par le moteur (pas d'import JSON dans le navigateur) : généré, ne pas modifier à la main
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'main_garcon_profil.js'), 'w').write('/* GÉNÉRÉ par tools/prep_hand.py — ne pas modifier à la main. Pièces de la main vue par la tranche (repère H, px du rig). */\nexport const MAIN_TRANCHE = ' + json.dumps(out, ensure_ascii=False) + ';\n')
for n, q in out['pieces'].items(): print(n, {k: v for k, v in q.items() if k in ('taille', 'echelles_longueur', 'epaisseurs_px_rig', 'pivots_H', 'o')})
