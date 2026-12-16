#!/usr/bin/env python3
"""Construit le banc de test autonome du poing fermé (N.49) : main ouverte découpée (prep_hand_continu.py) + poing découpé (prep_poing.py).
Usage : python3 banc_main/construire_banc_poing.py <découpage de la main ouverte> <découpage du poing> <sortie.html>"""
import sys, json, base64, io, os, math
from PIL import Image
src, pg, out = sys.argv[1], sys.argv[2], sys.argv[3]
D = json.load(open(os.path.join(src, "main_continue_decoupage.json"), encoding="utf8")); P = json.load(open(os.path.join(pg, "poing_decoupage.json"), encoding="utf8"))
REF = json.load(open(os.path.join(os.path.dirname(__file__), "../assets/garcon_profil/poing_reference.json"), encoding="utf8"))
def webp(im):
    b = io.BytesIO(); im.save(b, "WEBP", quality=92, method=6, exact=True); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()
tex = {k: webp(Image.open(os.path.join(src, k + ".png"))) for k in D["ordre_repos_dessous_vers_dessus"]}
BOITE = [100, 620, 600, 600]                                    # région du dessin du poing utilisée (px natifs)
W0 = D["pivots_px"]["wrist"]; M = D["pivots_px"]["middle_mcp"]; ha = math.atan2(M[1] - W0[1], M[0] - W0[0])
reg = {}
for k in ("index", "middle", "ring", "little"):
    r = P["regions"][k]; reg[k] = {"bas": r["bas_le_long_de_la_main"], "lateral": r["lateral_moyen"]}
tb = P["regions"]["thumb"]["boite"]; reg["thumb_boite"] = [tb[0] - 8, tb[1] - 8, tb[2] + 16, tb[3] + 16]
poing = {"boite": BOITE, "inclinaison": REF["inclinaison_ressource_deg"], "regions": reg, "bande": [0.42, 0.72], "cote_pouce": [20, 50], 
         "base_doigts": REF["correctif_base_doigts"], "pouce_articulations": REF["pouce_articulations"], "pouce_rayons": REF["pouce_rayons_px"], "pouce_profondeurs": REF["pouce_profondeurs_px"],
         "tex": {k: webp(Image.open(os.path.join(pg, f"poing_{k}.png")).crop((BOITE[0], BOITE[1], BOITE[0] + BOITE[2], BOITE[1] + BOITE[3]))) for k in ("palm", "index", "middle", "ring", "little", "thumb")}}
tout = Image.new("RGBA", (BOITE[2], BOITE[3]), (0, 0, 0, 0))
for k in ("palm", "index", "middle", "ring", "little"):               # sans le pouce : il a son propre maillage articulé
    tout.alpha_composite(Image.open(os.path.join(pg, f"poing_{k}.png")).convert("RGBA").crop((BOITE[0], BOITE[1], BOITE[0] + BOITE[2], BOITE[1] + BOITE[3])))
poing["tex"]["tout"] = webp(tout)                               # dessin entier : sert au correctif de la base des doigts
data = {"ordre": D["ordre_repos_dessous_vers_dessus"], "boites": D["boites"], "pivots": D["pivots_px"], "zones": {k: v["rayon_px"] for k, v in D["zones_souples"].items()},
        "px_par_px_rig": D["px_par_px_rig"], "barre_rayon": 9.3 * D["px_par_px_rig"], "tex": tex, "poing": poing}
html = open(os.path.join(os.path.dirname(__file__), "banc_poing_modele.html"), encoding="utf8").read().replace("/*DATA*/", json.dumps(data))
open(out, "w", encoding="utf8").write(html); print(out, round(len(html) / 1e6, 2), "Mo")
