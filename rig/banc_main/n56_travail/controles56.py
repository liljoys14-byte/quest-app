"""Contrôles N.55 (mêmes calculs que N.54, plus : comparaison avec et sans l'option par configuration, surfaces qui se traversent par configuration nouvelle). Texte d'origine : Contrôles N.54 (ceux de N.52 et N.53, seuils inchangés, plus les mesures demandées pour N.54 ; la peau est UN maillage nommé « main ») : lit les résultats bruts de audit53.cjs (géométrie mesurée par le banc) et les images (transparence, trous, fragments).
Usage : python3 controles54.py <dossier de l'audit>  ->  controles.json (par pose) + synthese.json + tableau.
Aucune valeur n'est supposée : une mesure absente est écrite « non mesuré »."""
import sys, json, numpy as np
from PIL import Image
from scipy import ndimage as ndi
d = sys.argv[1]; L = json.load(open(d + '/liste.json')); R = []
for e in L:
    a = np.asarray(Image.open(f"{d}/a{e['id']}.png").convert('L')); m = a > 128
    lab, n = ndi.label(m); sz = ndi.sum(m, lab, range(1, n + 1)) if n else []; main = int(np.argmax(sz)) + 1 if n else 0
    frag = [int(s) for i, s in enumerate(sz) if i + 1 != main and s >= 4]
    plein = ndi.binary_fill_holes(m); tr = plein & ~m; lt, nt = ndi.label(tr); ts = ndi.sum(tr, lt, range(1, nt + 1)) if nt else []; trous = [int(s) for s in ts if s >= 4]
    # chaque vide entouré par la main : entre deux volumes (espace entre doigts, boucle d'un doigt replié) ou dans UNE seule pièce (déchirure possible)
    ids = np.asarray(Image.open(f"{d}/i{e['id']}.png").convert('L')) // 16; entre = dans = 0
    for k in range(1, nt + 1):
        if ts[k - 1] < 4: continue
        b = ndi.binary_dilation(lt == k, iterations=2) & m; v = set(np.unique(ids[b]).tolist()) - {0}
        if len(v) >= 2: entre += int(ts[k - 1])
        else: dans += int(ts[k - 1])
    r = dict(id=e['id'], serie=e['serie'], val=e['val'], vue=e['vue'], aire_px=int(m.sum()), fragments=len(frag), fragments_px=sum(frag), trous=len(trous), trous_px=sum(trous), vides_entre_pieces_px=entre, trous_dans_une_piece_px=dans)
    g = e.get('geometrie')
    if g:
        P = g['pieces']
        r['maillages_fermes'] = all(p['topologie']['aretes_de_bord'] == 0 and p['topologie']['aretes_non_varietes'] == 0 and p['topologie']['aretes_mal_orientees'] == 0 and p['topologie']['euler'] == 2 for p in P.values())
        r['aretes_de_bord'] = sum(p['topologie']['aretes_de_bord'] for p in P.values()); r['aretes_non_varietes'] = sum(p['topologie']['aretes_non_varietes'] for p in P.values())
        r['degeneres'] = sum(p['triangles_degeneres'] for p in P.values()); r['retournes_doigt'] = sum(p['triangles_retournes_doigt'] for p in P.values()); r['retournes_poignet'] = sum(p['triangles_retournes_poignet'] for p in P.values()); r['retournes_paume'] = sum(p.get('triangles_retournes_paume', 0) for p in P.values())
        r['retournes_par_piece'] = {k: p['triangles_retournes_doigt'] + p['triangles_retournes_poignet'] + p.get('triangles_retournes_paume', 0) for k, p in P.items()}
        r['etirement_max'] = max(p['etirement_arete_max'] for p in P.values()); r['etirement_max_piece'] = max(P, key=lambda k: P[k]['etirement_arete_max']); r['etirement_min'] = min(p['etirement_arete_min'] for p in P.values())
        r['volume_rel'] = {k: p['volume_rel'] for k, p in P.items()}; r['aire_rel'] = {k: p['aire_rel'] for k, p in P.items()}
        r['os_ecart_max_pc'] = max(abs(o['ecart_pc']) for o in g['os'].values()); r['os_pire'] = max(g['os'], key=lambda k: abs(g['os'][k]['ecart_pc']))
        r['peau_ecart_pc'] = {k: o['ecart_pc'] for k, o in g['peau'].items()}
        r['intersections'] = g['intersections']; r['intersection_max_px'] = max(g['intersections'].values()); r['intersection_pire'] = max(g['intersections'], key=g['intersections'].get)
        r['contact_demande_max_px'] = max(c['demande_px'] for c in g['contacts'].values()); r['contact_reste_max_px'] = max(c['reste_px'] for c in g['contacts'].values())
        r['racines'] = g['racines']; r['normales'] = g['normales']; r['paume'] = g['paume']
        r['jointures'] = {k: {a: b['relief_px'] for a, b in v.items()} for k, v in g['jointures'].items() if isinstance(v, dict)}; r['flexions'] = {k: {a: b['flexion_deg'] for a, b in v.items()} for k, v in g['jointures'].items() if isinstance(v, dict)}
        if 'volumes_locaux' in g:                                 # conservation LOCALE des volumes : chaque zone de chaque pièce, contre le repos
            vl = {p + ' · ' + z: o['rel'] for p, zs in g['volumes_locaux'].items() for z, o in zs.items() if not (z == 'MCP' and p != 'thumb') and z != 'base (CMC)'}; r['volumes'] = {p: {z: o['rel'] for z, o in zs.items()} for p, zs in g['volumes_locaux'].items()}
            r['volume_local_min'] = min(vl.values()); r['volume_local_min_zone'] = min(vl, key=vl.get); r['volume_local_max'] = max(vl.values()); r['volume_local_max_zone'] = max(vl, key=vl.get)
        mar = [j.get('marche_dorsale_px') for j in g['jonctions'].values() if j.get('marche_dorsale_px') is not None]
        if mar: r['marche_dorsale_max_px'] = max(abs(x) for x in mar)
        ec = [abs(c.get('ecart_ajoute_deg', 0)) for c in g['contacts'].values()]; r['ecart_entre_doigts_ajoute_max_deg'] = max(ec) if ec else 0
    sf = e.get('surfaces')
    if sf:                                                        # la surface se traverse-t-elle ? (triangle contre triangle, paires sans sommet commun), par région
        r['surface_dans_un_doigt'] = sum(sf['dans_un_doigt'].values()); r['surface_entre_doigts'] = sum(sf['entre_doigts'].values()); r['surface_doigt_contre_paume'] = sum(sf['doigt_contre_paume'].values())
        r['surface_dans_la_paume'] = sf['dans_la_paume_ou_l_avant_bras']; r['surface_triangles_en_cause'] = sf['triangles_en_cause']; r['surface_detail'] = sf
    tx = e.get('texture')
    if tx:
        r['texture_etirement_repos_max'] = max(t['etirement_repos_max'] for t in tx.values()); r['texture_etirement_repos_p95'] = max(t['etirement_repos_p95'] for t in tx.values())
        r['texture_deformation_pose_min'] = min(t['deformation_pose_min'] for t in tx.values()); r['texture_deformation_pose_max'] = max(t['deformation_pose_max'] for t in tx.values())
    v = e.get('visibilite')
    if v:
        r['occultation'] = {k: (None if o['seule_px'] == 0 else round(1 - o['visible_px'] / o['seule_px'], 3)) for k, o in v.items()}
        r['pieces_entierement_occultees'] = [k for k, o in v.items() if o['seule_px'] > 0 and o['visible_px'] == 0]      # normal : une autre partie du volume est devant
        r['pieces_absentes_du_rendu'] = [k for k, o in v.items() if o['seule_px'] == 0]                                  # anormal : la pièce ne produit aucun pixel même seule
    R.append(r)
json.dump(R, open(d + '/controles.json', 'w'))
ser = {}
for r in R: ser.setdefault(r['serie'], []).append(r)
S = {}
def mx(v, k): x = [r[k] for r in v if k in r]; return max(x) if x else 'non mesuré'
for s, v in ser.items():
    g = [r for r in v if 'degeneres' in r]; rest = next((r for r in g if r['val'] == 0), None)
    S[s] = dict(images=len(v), poses_mesurees=len(g), images_avec_vides=sum(1 for r in v if r['trous']), vides_px_max=max(r['trous_px'] for r in v), images_avec_trou_dans_une_piece=sum(1 for r in v if r['trous_dans_une_piece_px']), trou_dans_une_piece_px_max=max(r['trous_dans_une_piece_px'] for r in v), images_avec_fragments=sum(1 for r in v if r['fragments']), fragments_px_max=max(r['fragments_px'] for r in v),
                maillages_fermes=all(r['maillages_fermes'] for r in g) if g else 'non mesuré', degeneres_max=mx(g, 'degeneres'), retournes_doigt_max=mx(g, 'retournes_doigt'), retournes_poignet_max=mx(g, 'retournes_poignet'),
                etirement_max=mx(g, 'etirement_max'), os_ecart_max_pc=mx(g, 'os_ecart_max_pc'), intersection_max_px=mx(g, 'intersection_max_px'), intersection_au_repos_px=(rest['intersection_max_px'] if rest else 'non mesuré'),
                intersection_pire=(max(g, key=lambda r: r['intersection_max_px'])['intersection_pire'] if g else ''), contact_demande_max_px=mx(g, 'contact_demande_max_px'), contact_reste_max_px=mx(g, 'contact_reste_max_px'), retournes_paume_max=mx(g, 'retournes_paume'),
                volume_rel_min=min((min(r['volume_rel'].values()) for r in g), default='non mesuré'), volume_rel_max=max((max(r['volume_rel'].values()) for r in g), default='non mesuré'),
                volume_local_min=min((r['volume_local_min'] for r in g if 'volume_local_min' in r), default='non mesuré'), volume_local_min_zone=(min((r for r in g if 'volume_local_min' in r), key=lambda r: r['volume_local_min'])['volume_local_min_zone'] if any('volume_local_min' in r for r in g) else ''),
                volume_local_max=max((r['volume_local_max'] for r in g if 'volume_local_max' in r), default='non mesuré'), volume_local_max_zone=(max((r for r in g if 'volume_local_max' in r), key=lambda r: r['volume_local_max'])['volume_local_max_zone'] if any('volume_local_max' in r for r in g) else ''),
                surfaces_dans_un_doigt_max=mx(v, 'surface_dans_un_doigt'), surfaces_entre_doigts_max=mx(v, 'surface_entre_doigts'), surfaces_doigt_contre_paume_max=mx(v, 'surface_doigt_contre_paume'), surfaces_dans_la_paume_max=mx(v, 'surface_dans_la_paume'), surfaces_triangles_en_cause_max=mx(v, 'surface_triangles_en_cause'),
                texture_etirement_repos_max=mx(v, 'texture_etirement_repos_max'), texture_deformation_pose_min=(min((r['texture_deformation_pose_min'] for r in v if 'texture_deformation_pose_min' in r), default='non mesuré')), texture_deformation_pose_max=mx(v, 'texture_deformation_pose_max'),
                ecart_entre_doigts_ajoute_max_deg=mx(g, 'ecart_entre_doigts_ajoute_max_deg'), marche_dorsale_max_px=mx(g, 'marche_dorsale_max_px'),
                pieces_absentes=sorted(set(k for r in v for k in r.get('pieces_absentes_du_rendu', []))), pieces_entierement_occultees=sorted(set(f"{k} (vue {r['vue']})" for r in v for k in r.get('pieces_entierement_occultees', []))))
json.dump(S, open(d + '/synthese.json', 'w'), ensure_ascii=False, indent=1)
print('%-52s %4s | trous dans 1 pièce | frag | fermé | dég | ret.d | ret.p | étir. | os %% | inter px (repos) | reste | vol min/max' % ('série', 'img'))
for s, x in S.items():
    print('%-52s %4d | %2d %4d | %2d %3d | %-5s | %3s | %5s | %5s | %5s | %5s | %5s (%5s) %-13s | %5s | %s / %s' % (s[:52], x['images'], x['images_avec_trou_dans_une_piece'], x['trou_dans_une_piece_px_max'], x['images_avec_fragments'], x['fragments_px_max'], 'oui' if x['maillages_fermes'] is True else 'NON',
          x['degeneres_max'], x['retournes_doigt_max'], x['retournes_poignet_max'], x['etirement_max'], x['os_ecart_max_pc'], x['intersection_max_px'], x['intersection_au_repos_px'], x['intersection_pire'], x['contact_reste_max_px'], x['volume_rel_min'], x['volume_rel_max']))

# ---------- nouveaux contrôles N.53 ----------
N = {}
# rotation complète de la vue (séries R) : la silhouette doit varier régulièrement d'un pas de 5° au suivant ; ni fragment ni trou dans une pièce
rot = {}
for s, v in ser.items():
    if not s.startswith('R · '): continue
    v = sorted(v, key=lambda r: r['val']); A = np.array([r['aire_px'] for r in v], float); n = len(A)
    d2 = [abs(A[(i + 1) % n] - 2 * A[i] + A[i - 1]) / A[i] for i in range(n)]; d1 = [abs(A[(i + 1) % n] - A[i]) / A[i] for i in range(n)]
    rot[s[4:]] = dict(vues=n, aire_min_px=int(A.min()), aire_max_px=int(A.max()), variation_max_entre_deux_vues_pc=round(100 * max(d1), 2), saut_max_difference_seconde_pc=round(100 * max(d2), 2), vue_du_saut_max=v[int(np.argmax(d2))]['val'],
                     vues_avec_fragments=sum(1 for r in v if r['fragments']), vues_avec_trou_dans_une_piece=sum(1 for r in v if r['trous_dans_une_piece_px']), trou_dans_une_piece_px_max=max(r['trous_dans_une_piece_px'] for r in v), vides_entre_pieces_px_max=max(r['vides_entre_pieces_px'] for r in v))
N['rotation_complete'] = rot
# continuité du contour et régularité du liseré (séries L, toile de 720, liseré affiché)
def contour(e):
    a = np.asarray(Image.open(f"{d}/a{e['id']}.png").convert('L').resize((720, 720), Image.BOX)) > 128; c = np.asarray(Image.open(f"{d}/c{e['id']}.png").convert('RGB')).astype(int)
    per = lambda m: int((m & ~ndi.binary_erosion(m)).sum()); lisse = ndi.gaussian_filter(a.astype(float), 4) > .5
    ext = ndi.binary_dilation(a) & ~a                                                  # pixels juste à l'extérieur de la silhouette
    vio = (c[..., 2] > 120) & (c[..., 2] - c[..., 1] > 55) & (c[..., 0] > 60) & ~a     # pixels du liseré violet, hors silhouette
    loc = ndi.uniform_filter(vio.astype(float), 9) * 81; w = loc[ext]                    # quantité de liseré autour de chaque point du contour
    return dict(perimetre_px=per(a), perimetre_lisse_px=per(lisse), irregularite_du_contour_pc=round(100 * (per(a) / max(1, per(lisse)) - 1), 2),
                lisere_present_sur_pc_du_contour=round(100 * float((w > 0.5).mean()), 2), lisere_largeur_moyenne_px=round(float(vio.sum()) / max(1, int(ext.sum())), 2), lisere_variation_locale_pc=round(100 * float(w.std() / max(1e-6, w.mean())), 1))
N['contour_et_lisere'] = {f"{e['serie'][4:]} · vue {e['vue']}": contour(e) for e in L if e['serie'].startswith('L · ')}
if N['contour_et_lisere']:
    v = list(N['contour_et_lisere'].values()); N['contour_et_lisere_resume'] = {k: dict(min=min(x[k] for x in v), max=max(x[k] for x in v), moyenne=round(sum(x[k] for x in v) / len(v), 2)) for k in ('irregularite_du_contour_pc', 'lisere_present_sur_pc_du_contour', 'lisere_variation_locale_pc', 'lisere_largeur_moyenne_px')}
# fermeture puis ouverture progressives : plus grand saut d'angle entre deux pas de 2 %, et écart entre l'aller et le retour à la même étape
import os
if os.path.exists(d + '/progressif.json'):
    P = json.load(open(d + '/progressif.json')); pr = {}
    for c, S_ in P.items():
        saut = 0; ou = ''; ar = 0
        for i in range(1, len(S_)):
            for k in ('index', 'middle', 'ring', 'little', 'thumb'):
                for j in range(4):
                    dlt = abs(S_[i][k][j] - S_[i - 1][k][j])
                    if dlt > saut: saut = dlt; ou = f"{k} articulation {j} entre {S_[i-1]['t']:.2f} et {S_[i]['t']:.2f} ({S_[i]['sens']})"
        for i in range(51):
            for k in ('index', 'middle', 'ring', 'little', 'thumb'):
                for j in range(4): ar = max(ar, abs(S_[i][k][j] - S_[100 - i][k][j]))
        pr[c] = dict(saut_max_deg_par_pas_de_2pc=round(saut, 2), ou=ou, ecart_aller_retour_max_deg=round(ar, 3))
    N['fermeture_ouverture_progressives'] = pr
# occultation normale contre disparition anormale : une pièce ne doit jamais être absente de son propre rendu ; la part cachée par les autres est donnée par vue
occ = {}
for r in R:
    if 'occultation' in r: occ.setdefault(r['serie'], {})[f"t {r['val']} · vue {r['vue']}"] = dict(cachee_par_les_autres={k: v for k, v in r['occultation'].items() if v}, absentes=r['pieces_absentes_du_rendu'])
N['occultations'] = occ; N['pieces_absentes_du_rendu_total'] = sum(len(r.get('pieces_absentes_du_rendu', [])) for r in R)
json.dump(N, open(d + '/nouveaux_controles.json', 'w'), ensure_ascii=False, indent=1)
print('\nrotation complète :'); [print('  %-28s variation max %5.2f %% ; saut max (différence seconde) %5.2f %% à %s° ; fragments %d ; trous dans une pièce %d' % (k, x['variation_max_entre_deux_vues_pc'], x['saut_max_difference_seconde_pc'], x['vue_du_saut_max'], x['vues_avec_fragments'], x['vues_avec_trou_dans_une_piece'])) for k, x in rot.items()]
print('contour et liseré :', json.dumps(N.get('contour_et_lisere_resume'), ensure_ascii=False))
if 'fermeture_ouverture_progressives' in N:
    w = max(N['fermeture_ouverture_progressives'].items(), key=lambda kv: kv[1]['saut_max_deg_par_pas_de_2pc']); print('fermeture progressive : saut max', w[1]['saut_max_deg_par_pas_de_2pc'], '° dans', w[0], ':', w[1]['ou'], '; aller / retour max', max(x['ecart_aller_retour_max_deg'] for x in N['fermeture_ouverture_progressives'].values()))
print('pièces absentes de leur propre rendu :', N['pieces_absentes_du_rendu_total'])
S2 = {s: {k: x[k] for k in x if k.startswith(('volume_local', 'surfaces', 'texture', 'ecart_entre', 'marche'))} for s, x in S.items() if s.startswith(('T', 'N'))}
print('\n%-52s | vol. local min (zone) / max | surface qui se traverse : dans un doigt, entre doigts, doigt contre paume | écart ajouté' % 'série')
for s, x in S2.items(): print('%-52s | %s (%s) / %s | %s, %s, %s | %s°' % (s[:52], x['volume_local_min'], x['volume_local_min_zone'], x['volume_local_max'], x['surfaces_dans_un_doigt_max'], x['surfaces_entre_doigts_max'], x['surfaces_doigt_contre_paume_max'], x['ecart_entre_doigts_ajoute_max_deg']))

# ---------- mesures demandées pour N.54 ----------
G = [r for r in R if 'racines' in r]; M = {}
def zmin(nom):
    b = None
    for r in G:
        for z, v in r['volumes'].get(nom, {}).items():
            if z in ('MCP', 'base (CMC)') and nom != 'thumb' or z == 'base (CMC)': continue
            if b is None or v < b[0]: b = (v, z, r['serie'], r['val'])
    return b
def zmax(nom):
    b = None
    for r in G:
        for z, v in r['volumes'].get(nom, {}).items():
            if z in ('MCP', 'base (CMC)') and nom != 'thumb' or z == 'base (CMC)': continue
            if b is None or v > b[0]: b = (v, z, r['serie'], r['val'])
    return b
M['volume_par_zone_min'] = {n: zmin(n) for n in ('index', 'middle', 'ring', 'little', 'thumb')}; M['volume_par_zone_max'] = {n: zmax(n) for n in ('index', 'middle', 'ring', 'little', 'thumb')}
M['volume_doigt_entier'] = {n: [min(r['volumes'][n]['ensemble'] for r in G), max(r['volumes'][n]['ensemble'] for r in G)] for n in ('index', 'middle', 'ring', 'little', 'thumb')}
M['volume_main_entiere'] = [min(r['volume_rel']['main'] for r in G), max(r['volume_rel']['main'] for r in G)]
w = max(G, key=lambda r: r['racines']['etirement_max']); M['racines'] = dict(etirement_max=w['racines']['etirement_max'], ou=f"{w['serie']} {w['val']}", etirement_min=min(r['racines']['etirement_min'] for r in G), p99_max=max(r['racines']['etirement_p99'] for r in G), median_max=max(r['racines']['etirement_median'] for r in G))
M['normales'] = {c: dict(angle_p99_max_deg=max(r['normales'][c]['angle_p99_deg'] for r in G), aretes_a_plus_de_60_deg_max=max(r['normales'][c]['aretes_a_plus_de_60_deg'] for r in G), au_repos=next((r['normales'][c]['aretes_a_plus_de_60_deg'] for r in G if r['serie'] == 'T · Main ouverte'), None), sur=G[0]['normales'][c]['aretes']) for c in G[0]['normales']}
f = sorted([r for r in G if r['serie'] == 'C · fermeture_alignee'], key=lambda r: r['val'])
M['relief_des_jointures_pendant_la_fermeture_px'] = {n: {a: [r['jointures'][n][a] for r in f] for a in f[0]['jointures'][n]} for n in f[0]['jointures']} if f else 'non mesuré'
M['flexions_pendant_la_fermeture_deg'] = {n: {a: [r['flexions'][n][a] for r in f] for a in f[0]['flexions'][n]} for n in f[0]['flexions']} if f else 'non mesuré'
V = sorted([r for r in G if r['serie'].startswith('V · ')], key=lambda r: r['val'])
M['paume_option_desactivee'] = dict(deplacement_max_paume_px=max(r['paume']['deplacement_max_paume_px'] for r in G if not r['serie'].startswith('V · ')), deplacement_max_raccords_px=max(r['paume']['deplacement_max_raccords_px'] for r in G if not r['serie'].startswith('V · ')))
M['paume_option_metacarpiens_mobiles'] = {sv: [dict(t=r['val'], **r['paume']) for r in V if r['serie'] == sv] for sv in sorted(set(r['serie'] for r in V))} if V else 'non mesuré'
# N.55 : même configuration en fin de course, sans puis avec l'option
def fin(serie):
    r = next((r for r in R if r['serie'] == serie and r['val'] == 1 and 'racines' in r), None)
    if not r: return None
    return dict(surface=r.get('surface_detail'), volume_main=r['volume_rel']['main'], volumes_doigts={n: r['volumes'][n]['ensemble'] for n in r['volumes']}, enfoncement_max_px=r['intersection_max_px'], etirement_racines_max=r['racines']['etirement_max'], etirement_racines_p99=r['racines']['etirement_p99'], jointures=r['jointures'], flexions=r['flexions'], retournes=r.get('retournes_par_piece'))
M['avec_et_sans_metacarpiens_mobiles'] = {c: dict(sans=fin(('T · ' if c in ('Poing fermé', "Prise d'une barre") else 'N · ') + c), avec=fin('V · ' + c + ', métacarpiens mobiles')) for c in ('Poing fermé', "Prise d'une barre", "Prise d'un haltère")}
M['configurations_en_fin_de_course'] = {r['serie'][4:]: fin(r['serie']) for r in R if r['serie'].startswith(('T · ', 'N · ')) and r['val'] == 1 and 'racines' in r and r['vue'] == 0}
M['surface_qui_se_traverse_au_repos'] = next((r.get('surface_detail') for r in R if r['serie'] == 'T · Main ouverte' and 'surface_detail' in r), None)
M['surface_qui_se_traverse_poing'] = next((r.get('surface_detail') for r in R if r['serie'] == 'T · Poing fermé' and r['val'] == 1 and 'surface_detail' in r), None)
M['enfoncement_max_px'] = max((r['intersection_max_px'], r['intersection_pire'], r['serie'], r['val']) for r in G); M['seuil_appui_px'] = 3
M['poses_au_dela_du_seuil_d_appui'] = sum(1 for r in G if r['intersection_max_px'] > 3.0); M['poses_mesurees'] = len(G)
if os.path.exists(d + '/stabilite.json'): M['stabilite_fermeture_reouverture'] = json.load(open(d + '/stabilite.json'))
json.dump(M, open(d + '/mesures_N56.json', 'w'), ensure_ascii=False, indent=1)
print('\nN.55 :'); print(json.dumps({k: v for k, v in M.items() if k not in ('relief_des_jointures_pendant_la_fermeture_px', 'flexions_pendant_la_fermeture_deg', 'paume_option_metacarpiens_mobiles', 'avec_et_sans_metacarpiens_mobiles', 'configurations_en_fin_de_course', 'surface_qui_se_traverse_au_repos', 'surface_qui_se_traverse_poing')}, ensure_ascii=False, indent=1))
if f: print('relief MCP index', M['relief_des_jointures_pendant_la_fermeture_px']['index'])
