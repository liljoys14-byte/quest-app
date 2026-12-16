#!/usr/bin/env python3
"""Construit le banc de test autonome des DEUX mains à plat (un seul fichier HTML, textures incluses). Hors moteur.
Usage : python3 banc_main/construire_banc_deux_mains.py <découpage main proche> <découpage main éloignée> <sortie.html> <cinematique.json>
Les découpages viennent de tools/prep_main_plat.py (S06f et S06g)."""
import sys, json, base64, io, os
from PIL import Image
srcs = {"proche": sys.argv[1], "eloignee": sys.argv[2]}; out = sys.argv[3]; cin = json.load(open(sys.argv[4], encoding="utf8"))
mains = {}
for c, src in srcs.items():
    D = json.load(open(os.path.join(src, "main_plat_decoupage.json"), encoding="utf8")); tex = {}
    for k in D["ordre_repos_dessous_vers_dessus"]:
        b = io.BytesIO(); Image.open(os.path.join(src, k + ".png")).save(b, "WEBP", quality=92, method=6, exact=True)
        tex[k] = "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
    mains[c] = {"ordre": D["ordre_repos_dessous_vers_dessus"], "ordre_profondeur": D["ordre_profondeur"], "boites": D["boites"], "pivots": D["pivots_px"], "chaines": D["chaines"],
                "zones": {k: v["rayon_px"] for k, v in D["zones_souples"].items()}, "ligne_poignet": D["ligne_poignet"], "pliage_poignet": D.get("pliage_poignet", 0.5), "centre_pli": D.get("centre_pli", D.get("pliage_poignet", 0.5)), "zone_poignet_main": D["zone_poignet_main_px"], "contacts": D["contacts"], "tex": tex}
    ech = D["px_par_px_rig"]; elev = D["elevation_deg"]
data = {"mains": mains, "px_par_px_rig": ech, "elevation_deg": elev, "os": {"avant_bras_px": 168.7 * ech, "bras_px": 192.0 * ech},
        "cinematique": cin["images"], "decalage_eloignee": cin["decalage_eloignee_px_natifs"]}
html = open(os.path.join(os.path.dirname(__file__), "banc_deux_mains_modele.html"), encoding="utf8").read().replace("/*DATA*/", json.dumps(data))
open(out, "w", encoding="utf8").write(html); print(out, round(len(html) / 1e6, 2), "Mo")
