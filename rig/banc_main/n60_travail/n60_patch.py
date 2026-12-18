#!/usr/bin/env python3
"""N.60 : fabrique le modèle du banc N.60 (consolidation anatomique, « défauts visibles d'abord », Kenny 18/12 10h14).
Base = modèle N.59 (tout N.59 conservé, options comprises). Les corrections N.60 sont commandées par l'interrupteur OPT.n60 (allumé par défaut ; éteint = N.59 exactement)
et lisibles une à une dans n60_modifs.py."""
R = "/home/user/quest-app/rig/banc_main/"
s = open(R + "main_n59_modele.html", encoding="utf-8").read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, "%d occurrences : %s" % (s.count(a), a[:90])
    s = s.replace(a, b)
s = s.replace("Banc N.59 : main, anatomie et contacts", "Banc N.60 : main, consolidation anatomique").replace("Banc N.59 · Main, anatomie et contacts (expérimental, non validé)", "Banc N.60 · Main, consolidation anatomique (expérimental, non validé)")
exec(open(R + "n60_travail/n60_modifs.py", encoding="utf-8").read())
open(R + "main_n60_modele.html", "w", encoding="utf-8").write(s)
print("modèle N.60 écrit", len(s))
