#!/usr/bin/env python3
"""N.61 : fabrique le modèle du banc N.61 (reconstruction de la région MCP et des contacts, Kenny 18/12 11h09 à 11h48).
Base = modèle N.60 (tout N.60 conservé). Les changements N.61 sont commandés par l'interrupteur OPT.n61 (éteint = N.60 exactement)
et lisibles un à un dans n61_modifs.py."""
R = "/home/user/quest-app/rig/banc_main/"
s = open(R + "main_n60_modele.html", encoding="utf-8").read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, "%d occurrences : %s" % (s.count(a), a[:90])
    s = s.replace(a, b)
s = s.replace("Banc N.60 : main, consolidation anatomique", "Banc N.61 : main, région MCP et contacts").replace("Banc N.60 · Main, consolidation anatomique (expérimental, non validé)", "Banc N.61 · Main, région MCP et contacts (expérimental, non validé)")
exec(open(R + "n61_travail/n61_modifs.py", encoding="utf-8").read())
open(R + "main_n61_modele.html", "w", encoding="utf-8").write(s)
print("modèle N.61 écrit", len(s))
