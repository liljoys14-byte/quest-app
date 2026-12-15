"""Préparation NON DESTRUCTIVE des textures du prototype « âme garçon, profil gauche ».
Lit les originaux (jamais modifiés) et écrit des copies de travail dans rig/assets/garcon_profil/.

Entrées (dossier du projet) :
  P00 = Squelette_P00_maitresse_essai1.png  : pose de référence maître (immuable), bras proche compris
  B   = body_on_p00.png                      : corps sans bras redessiné, recalé sur P00 (IoU 0,87)
Sorties :
  body.png : corps sans bras (B), contour cuit RETIRÉ (le contour est régénéré globalement au rendu)
  arm.png  : bras proche découpé dans P00 (deltoïde → doigts), contour cuit retiré côté fond
  ref.png  : P00 réduit à la même taille, pour la comparaison de fidélité
Méthode du retrait du contour cuit : le fond est inondé depuis le bord (pixels clairs : fond blanc +
halo violet clair), puis on érode de D px vers l'intérieur (trait noir + liseré violet intérieur),
avec un bord doux. Les étoiles blanches internes ne sont jamais touchées (elles ne sont pas reliées au fond).
"""
import sys, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = '/mnt/project-files/sources/Quest_Visuels_V1/Squelette/'
P00 = ROOT + 'garcon_profil/Squelette_P00_maitresse_essai1.png'
import os
BOD = os.environ.get('RIG_BODY', ROOT + 'garcon_squat/body_on_p00.png')   # corps sans bras : composite hybride (tools/composite_hidden.py) si fourni
OUT = sys.argv[1] if len(sys.argv) > 1 else 'rig/assets/garcon_profil/'
D_ERODE = 7.0   # px (mesuré : halo 3-4 px, trait noir 2 px, liseré intérieur 2 px)

def flood_bg(rgb):
    a = rgb.astype(int)
    light = a.min(2) > 100                      # fond blanc + halo clair
    lab, _ = ndimage.label(light)
    border = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    return np.isin(lab, list(border))

def core_alpha(rgb):
    bg = flood_bg(rgb)
    d = ndimage.distance_transform_edt(~bg)       # distance au fond
    return np.clip((d - D_ERODE) / 1.5, 0, 1)

p00 = np.asarray(Image.open(P00).convert('RGB'))
bod = np.asarray(Image.open(BOD).convert('RGB'))
H, W = p00.shape[:2]

ARM_POLY = [(530,300),(560,291),(600,295),(623,314),(634,345),(629,380),(623,420),(618,460),(613,500),(604,545),
            (594,600),(587,650),(573,688),(562,706),(559,740),(557,775),(547,806),(526,827),(494,824),(478,801),
            (476,760),(483,724),(498,699),(513,670),(523,620),(530,560),(537,515),(528,480),(518,440),(512,400),
            (505,360),(502,330),(512,308)]
m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(ARM_POLY, fill=255)
arm_m = np.asarray(m.filter(ImageFilter.GaussianBlur(3.0))).astype(float) / 255

aB = core_alpha(bod)
aP = core_alpha(p00)
def save(rgb, a, name):
    im = Image.fromarray(np.dstack([rgb, (a * 255).round().astype(np.uint8)]), 'RGBA'); im.save(OUT + name)
save(bod, aB, 'body.png')
save(p00, aP * arm_m, 'arm.png')
Image.fromarray(p00).save(OUT + 'ref.png')
json.dump({'W': W, 'H': H, 'D_ERODE': D_ERODE, 'ARM_POLY': ARM_POLY}, open(OUT + 'prep.json', 'w'))
print('ok', W, H, 'body alpha px', int((aB > .5).sum()), 'arm px', int((aP * arm_m > .5).sum()))
