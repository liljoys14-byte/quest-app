#!/usr/bin/env python3
"""N.64 (copie de N.63 + options d'architecture) : construit le banc COMBINÉ des membres supérieurs (dist/membres_n64.html).
Base : dist/main_n61.html (banc de la main N.61, inchangé, construit par n61_travail/b61.sh) ; on y ajoute le banc du coude N.62 (coude_n62.js + correctifs, sans son interface),
autoint.js (mesure des intersections de la main) et les modules N.63 (raccord, exercices, rendu, mesures). L'interface de N.61 est masquée, pas supprimée.
Usage : python3 banc_main/n63_travail/construire_membres_n63.py [sortie]"""
import os, sys
ICI = os.path.dirname(os.path.abspath(__file__)); RIG = os.path.dirname(os.path.dirname(ICI))
lit = lambda p: open(p, encoding='utf-8').read()
base = lit(os.path.join(RIG, 'dist', 'main_n61.html'))
js = [lit(os.path.join(RIG, 'banc_main', 'n59_travail', 'autoint.js')), lit(os.path.join(ICI, 'coude_n62.js')), lit(os.path.join(ICI, 'coude_n62_correctifs.js')),
      lit(os.path.join(ICI, 'membres_n65.js')), lit(os.path.join(ICI, 'exercices_n65.js')), lit(os.path.join(ICI, 'n65_ui.js')), lit(os.path.join(ICI, 'audit65.js')), lit(os.path.join(ICI, 'banc65.js')), lit(os.path.join(ICI, 'essai_gh.js')), lit(os.path.join(ICI, 'diag_gh2.js')), lit(os.path.join(ICI, 'banc_gh2.js')), lit(os.path.join(ICI, 'banc_gh3.js'))]
panneau = '''<style>#app{display:none!important}#b63{max-width:760px;margin:0 auto;font:13px system-ui,sans-serif;color:#e9e6f5}#b63 select,#b63 button{margin:2px;padding:4px 7px;background:#3d3570;color:#fff;border:0;border-radius:4px}
#sc63{position:relative;width:720px;height:900px;max-width:100vw;background:#2a2547;margin:0 auto}#sc63 canvas{position:absolute;left:0;top:0;width:100%;height:100%}#b63 pre{white-space:pre-wrap;background:#120f22;padding:6px;font-size:12px}#b63 input[type=range]{width:100%}
body{background:#1b1830}</style>
<div id="b63"><div style="background:#1f7a4d;padding:6px;border-radius:4px;margin-bottom:4px"><b>BANC GH3</b> (contre-expertise 04 ; copie isolée). <button id="gh3r" style="background:#120f22">Banc GH3 : test S25 RAPIDE (≈ 6 min)</button><button id="gh3c" style="background:#120f22">Banc GH3 : test S25 COMPLET (≈ 25 min)</button><button id="gh3e" style="background:#120f22">Exporter les mesures (fichier local)</button><button id="gh3p" style="background:#120f22">Copier le résumé</button></div><div style="background:#b8324a;padding:6px;border-radius:4px"><b>BANC GH2</b> (suite de l'essai GitHub mains ; copie isolée, les bancs N.65 et Essai GitHub mains ne sont pas modifiés). <button id="gh2r" style="background:#120f22">Banc GH2 : test S25 RAPIDE (≈ 6 min)</button><button id="gh2a" style="background:#120f22">Banc GH2 : test S25 APPROFONDI (≈ 30 min)</button> Le résultat s'affiche en bas de la page, à copier en entier ; les vignettes de comparaison apparaissent sous le résultat. <span style="opacity:.7">Anciens tests : <button id="eghr">Essai GitHub mains RAPIDE</button><button id="egh">COMPLET</button></span></div><div>Banc N.65 : architecture hybride des membres supérieurs (copie du banc N.63 : deux bras N.62 avec butée C7, deux mains N.61 « étape 6 + contrainte »). Expérimental, indépendant du moteur AAE. Rien n'est validé.</div>
<div><label>Exercice <select id="ex63"></select></label><label>Morphologie <select id="m63"><option value="mince">mince</option><option value="athletique" selected>athlétique (P00)</option><option value="massif">fortement musclée</option></select></label>
<label>Détail du coude <select id="d63"><option value="3">fin (3 px)</option><option value="4.5" selected>moyen (4,5 px)</option><option value="6">léger (6 px)</option></select></label><label><input type="checkbox" id="sq63" checked> squelette</label> <label><input type="checkbox" id="qd65"> quadrillage provisoire (contrôle de la peau)</label></div>
<div id="sc63"><canvas id="gl63" width="720" height="900"></canvas><canvas id="ov63" width="720" height="900"></canvas></div>
<div>Phase du mouvement (aller puis retour)<input id="t63" type="range" min="0" max="1" step="0.0025" value="0"></div>
<div>Orientation de la vue<input id="y63" type="range" min="-180" max="180" step="5" value="30"></div>
<div>Contraction des fléchisseurs, bras proche<input id="aG" type="range" min="0" max="1" step="0.05" value="0"> bras éloigné<input id="aD" type="range" min="0" max="1" step="0.05" value="0"></div>
<div id="opt64"></div><div><button id="lire63">Lecture / arrêt</button><button id="mes63">Mesurer cette image</button><button id="s2563">Test S25 N.63 (ancien)</button><button id="r65" style="background:#b8324a">Test S25 N.65 RAPIDE (≈ 5 min)</button><button id="p65" style="background:#b8324a">Test S25 N.65 PROLONGÉ (≈ 9 min)</button><button id="a65">Audit des protocoles N.65</button><button id="s2564">Test S25 N.64 (≈ 4 min)</button><button id="s2564l">Test S25 N.64 + stabilité 3 min</button></div><pre id="info63"></pre><pre id="cout63"></pre><pre id="res63"></pre><div id="vis_gh2"></div></div>
<script>(function w(){if(window.__pret&&window.N63&&window.N63.init){try{window.N63.init()}catch(e){document.getElementById("res63").textContent="Erreur : "+e.stack}}else setTimeout(w,50)})();</script>'''
scripts = ''.join('<script>' + j + '</script>' for j in js)
a0 = 'const T={contacts:0,deform:0,monde:0,normales:0,envoi:0,rendu:0,n:0};'
assert a0 in base; base = base.replace(a0, a0 + 'window.__T61=T;')
a1 = 'if(!ng){normales(M.pos,MESH.I,M.nor);normales(B.pos,pb.I,B.nor)}else if(GP)normales(B.pos,pb.I,B.nor);'
assert a1 in base; base = base.replace(a1, 'if(!window.__sansSortie61){' + a1 + '}')
a2 = 'if(GP)envoiGPU(m);for(const q of GP?[B]:[M,B]){'
assert a2 in base; base = base.replace(a2, 'if(GP)envoiGPU(m);if(!window.__sansSortie61)for(const q of GP?[B]:[M,B]){')
a3 = 'if(degage(hi)){for(let it=0;it<8-MOINS;it++){const q=(lo+hi)/2;if(degage(q))hi=q;else lo=q}}av=Math.min(AVX,hi+.3)}}'
assert base.count(a3) == 1; base = base.replace(a3, a3.replace('hi+.3', 'hi+(window.__margePouce===undefined?.3:window.__margePouce)'))  # ESSAI GH2 : marge du pouce réglable (0,3 = référence)
a4 = 'let t1=t0;if(!memes){const eff=resout(m.pose,m.rapport);'
assert base.count(a4) == 1; base = base.replace(a4, 'let t1=t0;if(!memes){if(window.__n60==="avant")N60.c=OPT.n60&&N60.toile>0?N60.toile*sm(Math.max(0,m.pose["thumb.opp"]||0)/100):0;else if(window.__n60==="main")N60.c=m.c60||0;const eff=resout(m.pose,m.rapport);')  # GH3 : lecture de N60.c par le pouce (original / mise à jour anticipée / état par main)
html = base.replace('</script></body></html>', '</script>' + panneau + scripts + '</body></html>')
html = html.replace('<title>', '<title>Banc GH3 (contre-expertise 04) · ', 1)
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(RIG, 'dist', 'essai_mains_gh3.html')
open(out, 'w', encoding='utf-8').write(html); print(out, len(html))
