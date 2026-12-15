"""Texture d'un correctif local à partir d'un dessin composé sur le rendu du rig (fond blanc) :
retrait du halo extérieur (même règle « cuit » que P00), fonds enfermés rendus transparents, étoiles séparées, WebP.
Usage : python3 tools/build_corrective_texture.py composite.png assets/garcon_profil/corr_XXX
Sorties : corr_XXX.png (non versionné), corr_XXX.webp, corr_XXX_ns.webp (sans étoiles)."""
import sys, os, subprocess, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from fit_sprite_corrective import baked
src, prefix = sys.argv[1:3]; here = os.path.dirname(__file__)
rgb = np.asarray(Image.open(src).convert('RGB')); a, rgb = baked(rgb); a = (np.clip(a, 0, 1) * 255).round().astype(np.uint8)
Image.fromarray(np.dstack([rgb, a]), 'RGBA').save(prefix + '.png')
if os.environ.get('HOLES', '1') != '0': subprocess.run([sys.executable, os.path.join(here, 'clean_holes.py'), prefix + '.png'], check=True)   # HOLES=0 : pas de fond enfermé dans ce dessin (sinon un long liseré violet peut être pris pour du fond)
subprocess.run([sys.executable, os.path.join(here, 'split_stars.py'), prefix + '.png', '/tmp/_bct'], check=True)
Image.open(prefix + '.png').save(prefix + '.webp', 'WEBP', quality=95, method=6)
Image.open('/tmp/_bct_ns.png').save(prefix + '_ns.webp', 'WEBP', quality=95, method=6)
