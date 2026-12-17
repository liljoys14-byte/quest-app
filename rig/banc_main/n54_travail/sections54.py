"""Coupes anatomiques avant / après : maillages AU REPOS de N.53 (pièces séparées) et de N.54 (peau continue), mêmes plans de coupe.
Usage : python3 sections54.py <sortie de sections54.cjs> <figure.png> <mesures.json>"""
import sys, json, math, numpy as np
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
D = json.load(open(sys.argv[1]))
def segs(v, c, n, noms=None):
    """Segments d'intersection de tous les triangles de la version v avec le plan (c, n)."""
    S = []; P0 = None
    for nom, p in D[v]['pieces'].items():
        if p['rest'] is not None: P = np.asarray(p['rest']).reshape(-1, 3); P0 = P if nom == 'palm' else P0
        else: P = P0
        if noms and nom not in noms and v == 'N53': continue
        I = np.asarray(p['I']).reshape(-1, 3); d = (P - c) @ n; s = d[I] > 0; m = s.any(1) & ~s.all(1)
        for t in I[m]:
            q = []
            for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0])):
                if (d[a] > 0) != (d[b] > 0): q.append(P[a] + (P[b] - P[a]) * d[a] / (d[a] - d[b]))
            if len(q) == 2: S.append(q)
    return np.array(S)
ST = D['N54']['stations']; T = D['N54']['t']; inf = D['N54']['infos']; IW, NST = inf['IW'], inf['NST']; AW, AE, A0 = ST[IW][5], ST[NST - 1][5], ST[0][5]
g = lambda k: (ST[k][5] - AW) / (AE - AW) if ST[k][5] >= AW else -(AW - ST[k][5]) / (AW - A0)
station = lambda gc: min(range(NST), key=lambda k: abs(g(k) - gc))
REP = [(-0.9, "haut de l'avant-bras"), (-0.5, "milieu de l'avant-bras"), (-0.15, "avant-bras, près du poignet"), (0.0, "poignet"), (0.3, "base de la paume"), (0.6, "milieu de la paume"), (0.95, "têtes métacarpiennes")]
fig, ax = plt.subplots(3, 4, figsize=(24, 15), facecolor='#14131a'); ax = ax.ravel(); M = {'sections_transversales': [], 'note': "px natifs ; largeur et épaisseur maximale de la coupe, limitée à la demi-largeur de la station plus 25 px (le pouce est écarté de la mesure)"}
col = {'N53': '#e0734a', 'N54': '#8fd0ff'}
def trace(a, S, e1, e2, c, v):
    for q in S: a.plot([(q[0] - c) @ e1, (q[1] - c) @ e1], [(q[0] - c) @ e2, (q[1] - c) @ e2], color=col[v], lw=1.6 if v == 'N54' else 1.1, alpha=.95)
def deco(a, t):
    a.set_facecolor('#14131a'); a.set_aspect('equal'); a.set_title(t, color='#eee', fontsize=13); a.tick_params(colors='#999', labelsize=8)
    for s in a.spines.values(): s.set_color('#444')
for a, (gc, nom) in zip(ax, REP):
    k = station(gc); c = np.array([ST[k][0], ST[k][1], 0.0]); n = np.array([T[k][0], T[k][1], 0.0]); e = np.array([ST[k][2], ST[k][3], 0.0]); z = np.array([0, 0, 1.0]); lig = dict(repere=nom, abscisse=gc)
    for v in ('N53', 'N54'):
        S = segs(v, c, n); S = S[(np.abs((S[:, 0] - c) @ e) < ST[k][4] + 25) & (np.abs((S[:, 1] - c) @ e) < ST[k][4] + 25)] if len(S) else S; trace(a, S, e, z, c, v)
        pts = S.reshape(-1, 3); l = (pts - c) @ e; lig[v] = dict(largeur_px=round(float(l.max() - l.min()), 1), epaisseur_max_px=round(float(pts[:, 2].max() - pts[:, 2].min()), 1), rapport=round(float((pts[:, 2].max() - pts[:, 2].min()) / (l.max() - l.min())), 3))
    M['sections_transversales'].append(lig); deco(a, nom)
# coupes LONGITUDINALES : plan contenant l'axe d'un doigt et la direction dorsale ; elles montrent le raccord du doigt avec la paume
for a, (nom, fr) in zip(ax[7:], (('index', "index : coupe le long du doigt"), ('middle', "majeur : coupe le long du doigt"), ('little', "auriculaire : coupe le long du doigt"), ('thumb', "pouce : coupe le long de son métacarpien"))):
    d = D['N54']['doigts'][nom]; J = d['J']; an = d['A'][0]; c = np.array([J[0][0], J[0][1], 0.0]); t = np.array([math.cos(an), math.sin(an), 0.0]); n = np.array([-math.sin(an), math.cos(an), 0.0]); z = np.array([0, 0, 1.0])
    for v in ('N53', 'N54'):
        S = segs(v, c, n, noms=('palm', nom)); u = (S[:, 0] - c) @ t; S = S[(u > -260) & (u < (230 if nom == 'thumb' else 420))]; trace(a, S, t, z, c, v)
    a.plot([0], [d['z0']], 'o', color='#ff5a5a', ms=7); deco(a, fr + " (point rouge : pivot)")
a = ax[11]; a.axis('off'); a.text(0, .9, "N.53 en orange : pièces fermées séparées,\nle doigt est un tube enfoncé dans la paume\n(deux contours qui se croisent à la racine).\n\nN.54 en bleu : une seule peau,\nun seul contour de la paume au bout du doigt.\n\nDos de la main en haut, paume en bas.\nUnités : px natifs du dessin.", color='#eee', fontsize=15, va='top')
fig.suptitle("N.54 · Coupes au repos, mêmes plans pour N.53 et N.54 · 7 coupes transversales (avant-bras, poignet, paume) et 4 coupes le long des doigts", color='#eee', fontsize=17)
fig.tight_layout(); fig.savefig(sys.argv[2], dpi=80, facecolor='#14131a'); json.dump(M, open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
for l in M['sections_transversales']: print('%-30s N.53 %6.1f × %6.1f (%.3f) | N.54 %6.1f × %6.1f (%.3f)' % (l['repere'], l['N53']['largeur_px'], l['N53']['epaisseur_max_px'], l['N53']['rapport'], l['N54']['largeur_px'], l['N54']['epaisseur_max_px'], l['N54']['rapport']))
