#!/usr/bin/env python3
"""Construit le banc de test autonome de la main (un seul fichier HTML, textures incluses).
Usage : python3 banc_main/construire_banc.py <dossier du découpage (prep_hand_continu.py)> <sortie.html> [dossier des faces dessinées]"""
import sys, json, base64, io, os
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
D = json.load(open(os.path.join(src, "main_continue_decoupage.json"), encoding="utf8"))
tex = {}
for k in D["ordre_repos_dessous_vers_dessus"]:
    b = io.BytesIO(); Image.open(os.path.join(src, k + ".png")).save(b, "WEBP", quality=92, method=6, exact=True)
    tex[k] = "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
data = {"ordre": D["ordre_repos_dessous_vers_dessus"], "boites": D["boites"], "pivots": D["pivots_px"],
        "zones": {k: v["rayon_px"] for k, v in D["zones_souples"].items()}, "px_par_px_rig": D["px_par_px_rig"],
        "barre_rayon": 9.3 * D["px_par_px_rig"], "tex": tex}
if len(sys.argv) > 3:  # faces dessinées (tools/prep_faces_doigt.py) : <dossier>/<doigt>_lateral.png et _palmar.png
    data["faces"] = {}; data["profils"] = {}
    for f in sorted(os.listdir(sys.argv[3])):
        if f.endswith("_profil.json"): data["profils"][f[:-12]] = json.load(open(os.path.join(sys.argv[3], f)))
        if f.endswith("_jointure.png"): data.setdefault("correctifs", {}).setdefault(f[:-13], {})["jointure"] = "data:image/png;base64," + base64.b64encode(open(os.path.join(sys.argv[3], f), "rb").read()).decode()
    for f in sorted(os.listdir(sys.argv[3])):
        if f.endswith(("_lateral.png", "_palmar.png")):
            nom, cle = f[:-4].rsplit("_", 1); b = io.BytesIO(); Image.open(os.path.join(sys.argv[3], f)).save(b, "WEBP", quality=92, method=6)
            data["faces"].setdefault(nom, {})[cle] = "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
html = open(os.path.join(os.path.dirname(__file__), "banc_modele.html"), encoding="utf8").read().replace("/*TUBE*/", open(os.path.join(os.path.dirname(__file__), "tube.js"), encoding="utf8").read()).replace("/*DATA*/", json.dumps(data))
open(out, "w", encoding="utf8").write(html); print(out, round(len(html) / 1e6, 2), "Mo")
