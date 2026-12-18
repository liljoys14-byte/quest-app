#!/usr/bin/env python3
# Construit dist/coude_n62.html (banc N.62 du coude, autonome) à partir de coude_n62.js, coude_n62_correctifs.js (s'il existe) et coude_n62_ui.js.
# Référence visuelle : découpe de assets/garcon_profil/arm.png (bras proche du moteur, N.45) en webp, superposable en option.
import base64, io, os, sys
from PIL import Image
ICI = os.path.dirname(os.path.abspath(__file__))
RIG = os.path.abspath(os.path.join(ICI, '..', '..'))
CROP = (440, 270, 690, 850)
im = Image.open(os.path.join(RIG, 'assets/garcon_profil/arm.png')).crop(CROP)
b = io.BytesIO(); im.save(b, 'WEBP', quality=85)
ref = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
js = open(os.path.join(ICI, 'coude_n62.js'), encoding='utf-8').read()
cor = os.path.join(ICI, 'coude_n62_correctifs.js')
jc = open(cor, encoding='utf-8').read() if os.path.exists(cor) else ''
ui = open(os.path.join(ICI, 'coude_n62_ui.js'), encoding='utf-8').read()
html = f'''<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Banc N.62 : coude (preuve de concept)</title><meta name="claude:search" content="Banc d'essai interactif d'un coude anatomique en 2,5D : un bras et un avant-bras à peau continue, trois morphologies, butée naturelle par contact (angle demandé et angle atteint), curseurs de flexion, de rotation de l'avant-bras et d'orientation de la vue. Positions sportives, animations, cases de correctifs, mesures géométriques et test de performances.">
<style>body{{margin:0;background:#1b1830;color:#e9e6f5;font:13px system-ui,sans-serif}}#scene{{position:relative;width:520px;height:760px;max-width:100vw;background:#2a2547;margin:0 auto}}
#scene canvas{{position:absolute;left:0;top:0;width:100%;height:100%}}#pan{{max-width:640px;margin:6px auto;padding:0 8px}}button{{margin:2px;padding:5px 8px;background:#3d3570;color:#fff;border:0;border-radius:4px}}
input[type=range]{{width:100%}}pre{{white-space:pre-wrap;background:#120f22;padding:6px;font-size:12px}}label{{margin-right:10px;display:inline-block}}h3{{margin:8px 0 2px;font-size:13px;color:#b9b0ff}}</style></head><body>
<div id="scene"><canvas id="gl" width="520" height="760"></canvas><canvas id="ov" width="520" height="760"></canvas></div>
<div id="pan"><div>Banc N.62 : coude seul, indépendant du moteur AAE. Version minimale = aucun correctif coché.</div>
<h3>Morphologie <select id="morpho"><option value="mince">mince (FFMI 18)</option><option value="athletique" selected>athlétique (FFMI 21, référence P00)</option><option value="massif">fortement musclée (FFMI 25)</option></select></h3>
<h3>Flexion DEMANDÉE du coude <span id="vf"></span> <span id="vfe" style="color:#ffd27a"></span></h3><input id="f" type="range" min="0" max="150" step=".5">
<h3>Pronation (+) / supination (−) <span id="vp"></span></h3><input id="p" type="range" min="-85" max="80" step="1">
<h3>Orientation de la vue <span id="vy"></span></h3><input id="y" type="range" min="0" max="345" step="15">
<div><label>Rendu <select id="mode"><option value="mat">mat</option><option value="poids">poids de l'avant-bras</option><option value="torsion">torsion</option><option value="regions">régions</option></select></label>
<label><input type="checkbox" id="diag"> intersections en rouge</label><label><input type="checkbox" id="sq" checked> squelette</label><label><input type="checkbox" id="ref"> référence N.45 (dessin du moteur)</label>
<label>Détail <select id="lod"><option value="3">fin (3 px)</option><option value="4.5">moyen (4,5 px)</option><option value="6">léger (6 px)</option></select></label></div>
<canvas id="courbe" width="600" height="170" style="width:100%;background:#120f22"></canvas>
<h3>Positions</h3><div id="poses"></div><h3>Animations</h3><div id="anims"></div><h3>Correctifs (tous éteints = version minimale)</h3><div id="corr"></div><h3>Activation musculaire (0 détendu, 1 contracté)</h3><div id="act"></div>
<div><button id="mes">Mesurer cette pose</button><button id="s25">Test S25 (coût et cadence)</button></div><pre id="cout"></pre><pre id="res"></pre></div>
<script>window.__refImg=new Image();window.__refImg.src="{ref}";window.__refPos=[{CROP[0]},{CROP[1]}];</script>
<script>{js}</script><script>{jc}</script><script>{ui}</script><script>window.__coude.init();</script></body></html>'''
out = os.environ.get('SORTIE62') or os.path.join(RIG, 'dist', 'coude_n62.html')
open(out, 'w', encoding='utf-8').write(html)
print(out, len(html))
