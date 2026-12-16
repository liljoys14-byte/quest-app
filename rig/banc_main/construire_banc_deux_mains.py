#!/usr/bin/env python3
"""Construit le banc de test autonome des DEUX mains à plat (un seul fichier HTML, textures incluses). Hors moteur.
Usage : python3 banc_main/construire_banc_deux_mains.py <découpage main proche> <découpage main éloignée> <sortie.html> <cinematique.json>
Les découpages viennent de tools/prep_main_plat.py (S06f et S06g)."""
import sys, json, base64, io, os, math
import numpy as np
from PIL import Image
srcs = {"proche": sys.argv[1], "eloignee": sys.argv[2]}; out = sys.argv[3]; cin = json.load(open(sys.argv[4], encoding="utf8"))
mains = {}
for c, src in srcs.items():
    D = json.load(open(os.path.join(src, "main_plat_decoupage.json"), encoding="utf8")); tex = {}
    # N.44 : ancre du coude dans le dessin, selon la convention du moteur (relevée sur le rendu du labo, cinematique["convention_coude"]) :
    # l'os passe à `ecart` px du rig du centre du bras dessiné, côté tête (le centre est côté pieds). Longueur de l'os inchangée.
    conv = cin.get("convention_coude"); axe = 0.0; coiffe = None
    if conv:
        al = np.array(Image.open(os.path.join(src, "main_sans_lisere.png")))[:, :, 3] > 128
        LP, FP = D["ligne_poignet"], D.get("pliage_poignet", 0.5); W0 = (LP[0][0] + (LP[1][0] - LP[0][0]) * FP, LP[0][1] + (LP[1][1] - LP[0][1]) * FP)
        L = 168.7 * D["px_par_px_rig"]; ye = W0[1] - L
        for _ in range(20):
            xs = np.where(al[int(round(max(2, ye)))])[0]; xe = (xs.min() + xs.max()) / 2 - conv["ecart_centre_os_px_rig"] * D["px_par_px_rig"]
            ye = W0[1] - math.sqrt(max(1.0, L * L - (xe - W0[0]) ** 2))
        axe = math.degrees(math.atan2(xe - W0[0], W0[1] - ye)); xs = np.where(al[int(round(ye))])[0]
        coiffe = {"coude": [xe, ye], "rayon": float(max(xs.max() - xe, xe - xs.min())), "u": [(xe - W0[0]) / L, (ye - W0[1]) / L]}
    for k in D["ordre_repos_dessous_vers_dessus"]:
        im = Image.open(os.path.join(src, k + ".png"))
        if coiffe and k == "palm":      # l'avant-bras dessiné dépasse le coude de 32 % : au-delà de la ligne du coude on ne garde que la coiffe ronde centrée sur le pivot
            a = np.array(im.convert("RGBA")); bx, by = D["boites"][k][:2]; yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; X = xx + bx - coiffe["coude"][0]; Y = yy + by - coiffe["coude"][1]
            au_dela = X * coiffe["u"][0] + Y * coiffe["u"][1]; r = np.hypot(X, Y); garde = np.where(au_dela > 0, np.clip((coiffe["rayon"] - r) / 6.0 + 0.5, 0, 1), 1.0)
            a[:, :, 3] = (a[:, :, 3] * garde).astype(np.uint8); a[a[:, :, 3] == 0] = 0; im = Image.fromarray(a)
        b = io.BytesIO(); im.save(b, "WEBP", quality=92, method=6, exact=True)
        tex[k] = "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
    mains[c] = {"ordre": D["ordre_repos_dessous_vers_dessus"], "ordre_profondeur": D["ordre_profondeur"], "boites": D["boites"], "pivots": D["pivots_px"], "chaines": D["chaines"],
                "zones": {k: v["rayon_px"] for k, v in D["zones_souples"].items()}, "ligne_poignet": D["ligne_poignet"], "pliage_poignet": D.get("pliage_poignet", 0.5), "centre_pli": D.get("centre_pli", D.get("pliage_poignet", 0.5)), "zone_poignet_main": D["zone_poignet_main_px"], "contacts": D["contacts"], "tex": tex, "axe_os_deg": round(axe, 3), "coiffe_coude": coiffe, "raccord_coude": (conv or {}).get("raccord")}
    print(c, "axe de l'os dans le dessin", round(axe, 2), "°", coiffe)
    ech = D["px_par_px_rig"]; elev = D["elevation_deg"]
data = {"mains": mains, "px_par_px_rig": ech, "elevation_deg": elev, "os": {"avant_bras_px": 168.7 * ech, "bras_px": 192.0 * ech},
        "cinematique": cin["images"], "decalage_eloignee": cin["decalage_eloignee_px_natifs"]}
html = open(os.path.join(os.path.dirname(__file__), "banc_deux_mains_modele.html"), encoding="utf8").read().replace("/*DATA*/", json.dumps(data))
open(out, "w", encoding="utf8").write(html); print(out, round(len(html) / 1e6, 2), "Mo")
