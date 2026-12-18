#!/usr/bin/env python3
"""N.59 : fabrique le modèle du banc N.59 (reconstruction anatomique et refonte des contacts).
Base = modèle N.58 (géométrie N.55 + options d'optimisation N.56 + déformation par la carte graphique N.57 + relaxation par la carte graphique N.58, toutes conservées en options)
     + règles anatomiques N.56 (an_patch.py, rejoué tel quel sur cette base : toutes ses modifications s'appliquent)
     + modifications de N.59, lisibles une à une dans n59_bloc.js et ci-dessous.
La relaxation par la carte graphique est une option ÉTEINTE par défaut (décision de Kenny, 17/12 21h32)."""
import re, os, json
R = "/home/user/quest-app/rig/banc_main/"
src = open(R + "n56_travail/an_patch.py", encoding="utf-8").read()
src = src.replace('R + "main_consolidee_modele.html"', 'R + "main_relax_modele.html"')
src = src.replace('open(R + "main_n56_modele.html", "w", encoding="utf-8").write(s)', '').replace('print("modèle N.56 écrit")', '')
src = src.replace('rep("<title>Quest · Banc N.55 : main consolidée</title>"', 'rep("<title>Quest · Banc N.58 : relaxation par la carte graphique</title>"')
src = src.replace('rep("<h1>Quest · Banc N.55 · Main consolidée (expérimental, non validé)</h1>"', 'rep("<h1>Quest · Banc N.58 · relaxation par la carte graphique (géométrie N.55, expérimental, non validé)</h1>"')
g = {}
exec(compile(src, "an_patch(N.59)", "exec"), g)
s = g["s"]
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, "%d occurrences : %s" % (s.count(a), a[:90])
    s = s.replace(a, b)
s = s.replace("Banc N.56 : main, anatomie", "Banc N.59 : main, anatomie et contacts").replace("Banc N.56 · Main, anatomie (expérimental, non validé)", "Banc N.59 · Main, anatomie et contacts (expérimental, non validé)")
exec(open(R + "n59_travail/n59_modifs.py", encoding="utf-8").read())
open(R + "main_n59_modele.html", "w", encoding="utf-8").write(s)
print("modèle N.59 écrit", len(s))
