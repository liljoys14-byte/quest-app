"""Sépare un ÉQUIPEMENT cuit dans la texture du corps (ici le short de P00) du corps lui-même (Kenny, 15/12 13h28 :
le short est un équipement interchangeable, pas une partie de l'anatomie).
Entrées : texture du corps avec l'équipement (body.png), dessin du corps SOUS l'équipement composé sur la même toile
(S09, fond blanc), masque grossier de l'équipement (couleur), masque de composition.
Sorties : body_nu.(png|webp) = corps sans équipement (même toile, mêmes uv, même maillage) ; equip_<nom>.(png|webp) =
l'équipement seul (RGBA, mêmes uv). Contrôle : équipement posé sur le corps nu = texture d'origine.
Le bord haut et le bord bas de l'équipement sont lissés par colonne (médiane), les côtés suivent la silhouette.
Usage : python3 tools/split_equipment.py body.png S09_composite.png masque_grossier.png masque_composition.png nom"""
import sys, os, numpy as np, cv2
from PIL import Image
from scipy.ndimage import median_filter, gaussian_filter1d
sys.path.insert(0, os.path.dirname(__file__)); from fit_sprite_corrective import baked
bp, cp, sp, mp, name = sys.argv[1:6]; A = os.path.dirname(bp) + '/'
body = np.asarray(Image.open(bp).convert('RGBA')).copy(); C = np.asarray(Image.open(cp).convert('RGB'))
seg = cv2.imread(sp, 0) > 0; M = cv2.imread(mp, 0) > 0; H, W = seg.shape
cols = np.where(seg.sum(0) >= 30)[0]; x0, x1 = cols.min(), cols.max()
top = np.array([np.argmax(seg[:, x]) for x in cols], float); bot = np.array([H - 1 - np.argmax(seg[::-1, x]) for x in cols], float)
sm = lambda v: gaussian_filter1d(median_filter(v, 41, mode='nearest'), 3, mode='nearest')
top, bot = sm(top), sm(bot); xs = np.arange(W); T = np.interp(xs, cols, top); B = np.interp(xs, cols, bot)
yy = np.arange(H)[:, None]; band = (yy >= T[None, :]) & (yy <= B[None, :])
cov = np.clip(np.minimum(yy - T[None, :] + 1, B[None, :] - yy + 1), 0, 1)          # bords haut et bas anticrénelés
sa = (body[..., 3] > 0) * cov * band
a9, rgb9 = baked(C); a9 = (np.clip(a9, 0, 1) * 255).astype(np.uint8)
m = cv2.GaussianBlur((M & (yy >= T[None, :] - 22) & (yy <= B[None, :] + 22)).astype(np.float32), (0, 0), 4)[..., None]   # corps remplacé sous l'équipement ET sur 22 px autour (trait et ombre de l'équipement sur la peau), sur toute la largeur
nu = np.clip(np.dstack([rgb9, a9]).astype(np.float32) * m + body.astype(np.float32) * (1 - m), 0, 255).astype(np.uint8); Image.fromarray(nu, 'RGBA').save(f'{A}body_nu.png')
# l'ombre portée et le trait de l'équipement sur la peau (bandes de 22 px au-dessus et au-dessous) appartiennent à l'ÉQUIPEMENT :
# là où P00 est plus sombre que le corps nu, l'équipement porte un voile noir d'opacité équivalente
L0 = body[..., :3].astype(np.float32).max(2); L9 = nu[..., :3].astype(np.float32).max(2); strip = ((yy > B[None, :]) & (yy <= B[None, :] + 22)) | ((yy < T[None, :]) & (yy >= T[None, :] - 22))
sh = np.clip((L9 - L0) / np.maximum(L9, 24), 0, 1) * strip * (body[..., 3] > 128) * (nu[..., 3] > 128); sh = cv2.GaussianBlur(sh.astype(np.float32), (0, 0), 0.8)
short = body.copy(); short[..., 3] = (body[..., 3] * sa).astype(np.uint8); only = (sa <= 0) & (sh > 0.03); short[only, :3] = 0; short[only, 3] = (sh[only] * 255).astype(np.uint8); Image.fromarray(short, 'RGBA').save(f'{A}equip_{name}.png')
for n in [f'equip_{name}', 'body_nu']: Image.open(f'{A}{n}.png').save(f'{A}{n}.webp', 'WEBP', quality=95, method=6)
bn = nu.astype(np.float32) / 255; s = short.astype(np.float32) / 255; ref = body.astype(np.float32) / 255
out = s[..., :3] * s[..., 3:] + bn[..., :3] * bn[..., 3:] * (1 - s[..., 3:]); oa = s[..., 3] + bn[..., 3] * (1 - s[..., 3]); err = np.abs(out - ref[..., :3] * ref[..., 3:]).max(2)
print('équipement : colonnes', int(x0), int(x1), '; haut', round(float(T[x0:x1].min()), 1), '; bas', round(float(B[x0:x1].max()), 1), '; aire', int((sa > 0.5).sum()))
print('recomposition : écart moyen', round(float(err.mean() * 255), 3), '/255 ; pixels au-delà de 16/255 :', int((err > 16 / 255).sum()), '; alpha différent :', int((np.abs(oa - ref[..., 3]) > 16 / 255).sum()))
if os.environ.get('DEBUG'):
    box = (380, 500, 700, 920); show = lambda q: Image.fromarray(((q[..., :3] / 255. * (q[..., 3:] / 255.) + np.array([0, 1, 0]) * (1 - q[..., 3:] / 255.)) * 255).astype(np.uint8)).crop(box)
    P = Image.new('RGB', (4 * 320, 420))
    for i, im in enumerate([show(body), show(nu), show(short), Image.fromarray((np.clip(err * 8, 0, 1) * 255).astype(np.uint8)).convert('RGB').crop(box)]): P.paste(im, (i * 320, 0))
    P.save(os.environ['DEBUG'])
