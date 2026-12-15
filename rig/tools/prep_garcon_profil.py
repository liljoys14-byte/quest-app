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
D_ERODE = 7.0   # px — ancienne méthode « erosion » (gardée pour comparaison)
# Méthode par défaut depuis le 15/12 : « cuit ». On NE retire QUE le halo extérieur (fond blanc + halo
# rose/violet clair relié au bord). Le TRAIT NOIR et le LISERÉ VIOLET de P00 restent dans la texture :
# l'épaisseur variable du trait manga, les mèches et les détails fins sont conservés. Le rendu ne régénère
# plus que le halo. Bord anticrénelé : la couverture des pixels de transition est estimée d'après leur
# clarté, et leur couleur est ramenée à celle du trait (pas de frange rose).
MODE = os.environ.get('RIG_OUTLINE', 'cuit')
INK = np.array([4, 1, 12], float)

def flood_bg(rgb):
    a = rgb.astype(int)
    light = a.min(2) > 100                      # fond blanc + halo clair
    lab, _ = ndimage.label(light)
    border = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    return np.isin(lab, list(border))

def halo_mask(rgb):
    a = rgb.astype(int); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    light = a.min(2) > 150
    pink = (r > 120) & (b > 140) & (g < r) & (a.min(2) > 60)      # halo violet/rose (le liseré INTÉRIEUR est plus sombre)
    lab, _ = ndimage.label(light | pink)
    border = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    return np.isin(lab, list(border))

def baked_alpha(rgb):
    """(alpha, rgb corrigé) : tout sauf le halo extérieur ; bord de 2 px anticrénelé."""
    bg = halo_mask(rgb); a = (~bg).astype(float)
    d = ndimage.distance_transform_edt(~bg)
    edge = (d > 0) & (d <= 2.0)
    lum = rgb.astype(float).min(2)
    cov = np.clip((235.0 - lum) / 175.0, 0, 1)                     # 60 → opaque, 235 → transparent
    a[edge] = np.maximum(cov[edge], 0.0)
    # coins rentrants d'1 px : un pixel de fond entouré de corps reste couvert à moitié (pas de dents)
    nb = ndimage.uniform_filter((~bg).astype(float), 3)
    a[bg & (nb > 0.6)] = 0.5
    out = rgb.astype(float).copy(); fr = edge | (bg & (nb > 0.6))
    out[fr] = INK                                                   # frange = couleur du trait
    return a, out.astype(np.uint8)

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

if MODE == 'cuit':
    aB, bod = baked_alpha(bod); aP, p00c = baked_alpha(p00)
else:
    aB = core_alpha(bod); aP = core_alpha(p00); p00c = p00
def save(rgb, a, name):
    im = Image.fromarray(np.dstack([rgb, (a * 255).round().astype(np.uint8)]), 'RGBA'); im.save(OUT + name)
frag = 0
if MODE == 'cuit':
    # 1) fragments détachés du corps (traits résiduels de la composition, ressource) : retirés ET comptés
    lab, n = ndimage.label(aB > 0.5); sizes = ndimage.sum(np.ones_like(aB), lab, range(1, n + 1))
    if n > 1:
        keep = np.isin(lab, [i + 1 for i, sz in enumerate(sizes) if sz >= 0.02 * sizes.max()])
        frag = int(((aB > 0.5) & ~keep).sum()); aB = aB * ndimage.binary_dilation(keep, iterations=2)
    # 2) bras : le polygone coupait le trait du bord arrière. Tout pixel de P00 qui est du corps alors que S02
    #    (corps sans bras) est du fond appartient forcément au bras : on l'ajoute (trait et liseré compris).
    near = ndimage.binary_dilation(np.asarray(m) > 0, iterations=30)
    extra = (aP > 0.02) & (aB < 0.02) & near
    arm_m = np.maximum(arm_m, ndimage.gaussian_filter(extra.astype(float), 0.7) * extra + extra * 0)
    arm_m = np.maximum(arm_m, extra.astype(float))
save(bod, aB, 'body.png')
save(p00c, aP * arm_m, 'arm.png')
Image.fromarray(p00).save(OUT + 'ref.png')
json.dump({'W': W, 'H': H, 'MODE': MODE, 'D_ERODE': D_ERODE, 'ARM_POLY': ARM_POLY}, open(OUT + 'prep.json', 'w'))
print('ok', MODE, 'fragments retirés (px)', frag, W, H, 'body alpha px', int((aB > .5).sum()), 'arm px', int((aP * arm_m > .5).sum()))
