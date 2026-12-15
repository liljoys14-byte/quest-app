"""Convertit les textures préparées (PNG, non versionnés) en WebP pour le labo et le paquet autonome.
Usage (depuis la racine du dépôt) : python3 rig/tools/webp.py [qualité=95]"""
import sys, os
from PIL import Image
q = int(sys.argv[1]) if len(sys.argv) > 1 else 95
A = 'rig/assets/garcon_profil'; D = 'rig/dist'; os.makedirs(D, exist_ok=True)
for k in ['body', 'arm', 'ref']:
    im = Image.open(f'{A}/{k}.png'); im.save(f'{A}/{k}.webp', 'WEBP', quality=q, method=6); im.save(f'{D}/{k}.webp', 'WEBP', quality=q, method=6)
    print(k, os.path.getsize(f'{A}/{k}.webp') // 1024, 'Ko')
