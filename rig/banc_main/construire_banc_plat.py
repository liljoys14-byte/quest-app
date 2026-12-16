#!/usr/bin/env python3
"""Construit le banc de test autonome de la main à plat (un seul fichier HTML, textures incluses).
Usage : python3 banc_main/construire_banc_plat.py <dossier du découpage (tools/prep_main_plat.py)> <sortie.html> [cinematique.json]"""
import sys, json, base64, io, os
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
D = json.load(open(os.path.join(src, "main_plat_decoupage.json"), encoding="utf8"))
tex = {}
for k in D["ordre_repos_dessous_vers_dessus"]:
    b = io.BytesIO(); Image.open(os.path.join(src, k + ".png")).save(b, "WEBP", quality=92, method=6, exact=True)
    tex[k] = "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
ech = D["px_par_px_rig"]
data = {"ordre": D["ordre_repos_dessous_vers_dessus"], "boites": D["boites"], "pivots": D["pivots_px"], "chaines": D["chaines"],
        "zones": {k: v["rayon_px"] for k, v in D["zones_souples"].items()}, "ligne_poignet": D["ligne_poignet"], "pliage_poignet": D.get("pliage_poignet", 0.5), "contacts": D["contacts"],
        "px_par_px_rig": ech, "elevation_deg": D["elevation_deg"], "os": {"avant_bras_px": 168.7 * ech, "bras_px": 192.0 * ech}, "tex": tex}
if len(sys.argv) > 3: data["cinematique"] = json.load(open(sys.argv[3], encoding="utf8"))["images"]
html = open(os.path.join(os.path.dirname(__file__), "banc_plat_modele.html"), encoding="utf8").read().replace("/*DATA*/", json.dumps(data))
open(out, "w", encoding="utf8").write(html); print(out, round(len(html) / 1e6, 2), "Mo")
