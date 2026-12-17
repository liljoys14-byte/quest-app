#!/usr/bin/env python3
# N.57 : fabrique le modèle du banc « déformation par la carte graphique » à partir du modèle du banc d'optimisation N.56 (qui n'est pas modifié).
# Tout est réversible : l'interrupteur OPT.gpu éteint, le banc calcule exactement comme le banc d'optimisation.
import os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/"
s = open(R + "main_optimisation_modele.html", encoding="utf-8").read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:90])
    s = s.replace(a, b)
# réglages
s = s.replace("{rapide:false,resolveur:false,cache:false,local:false,maille:1}", "{rapide:false,resolveur:false,cache:false,local:false,maille:1,gpu:false,tri:false}")
# le programme de fragments de la peau devient une constante partagée par les deux programmes de sommets (processeur et carte graphique)
i = s.index("const P1=prog(`"); j = s.index("`,\n(DERIV?", i); k = s.index("`);\nconst P2=prog(", j)
vs, fs = s[i + len("const P1=prog(`"):j], s[j + 3:k + 1]
s = s[:i] + "const P1FS=" + fs + ";\nconst P1=prog(`" + vs + "`,P1FS);\n" + open(os.path.dirname(os.path.abspath(__file__)) + "/gpu_bloc.js", encoding="utf-8").read() + s[k + 3:]
# le poignet donne accès à sa table (elle est envoyée à la carte graphique)
rep(" return {regle(p){fl=p[\"wrist.flex\"]*RAD;", " return {table(){return tab},taille(){return Math.ceil((1500+RW)/PAS)+2},regle(p){fl=p[\"wrist.flex\"]*RAD;")
# tampons statiques de la maille
rep("gl.bindBuffer(gl.ARRAY_BUFFER,BT);gl.bufferData(gl.ARRAY_BUFFER,MESH.t,gl.STATIC_DRAW)}", "gl.bindBuffer(gl.ARRAY_BUFFER,BT);gl.bufferData(gl.ARRAY_BUFFER,MESH.t,gl.STATIC_DRAW);chargeMailleGPU()}")
# mise à jour d'une main
rep("const M=m.M;let t0=performance.now(),memes=false;const ng=AFF.normalesGPU&&DERIV;", "const M=m.M;let t0=performance.now(),memes=false;const GP=gpuActif(),ng=GP||(AFF.normalesGPU&&DERIV);if(GP&&(!m.G||m.G.nv!==MESH.nv))alloueG(m);")
rep("+CACHE.gen;km+=ng?1:0;", "+CACHE.gen+(GP?\"g\":\"\");km+=ng?1:0;")
rep("let bouge;if(OPT.local){", "let bouge;if(OPT.local||GP){")
rep("deforme(m.tab,m.pl,m.psi,M.loc,m.act,m.sq,bouge);", "if(GP)correctifsGPU(m,bouge);else deforme(m.tab,m.pl,m.psi,M.loc,m.act,m.sq,bouge);")
rep("m.monde.regle(m.pose);m.monde.applique(M.loc,M.pos,M.n);", "m.monde.regle(m.pose);if(GP)tableGPU(m,memes);else m.monde.applique(M.loc,M.pos,M.n);")
rep("if(!ng){normales(M.pos,MESH.I,M.nor);normales(B.pos,pb.I,B.nor)}", "if(!ng){normales(M.pos,MESH.I,M.nor);normales(B.pos,pb.I,B.nor)}else if(GP)normales(B.pos,pb.I,B.nor);")
rep("for(const q of [M,B]){gl.bindBuffer(gl.ARRAY_BUFFER,q.bp);gl.bufferData(gl.ARRAY_BUFFER,q.pos,gl.DYNAMIC_DRAW);if(!ng){", "if(GP)envoiGPU(m);for(const q of GP?[B]:[M,B]){gl.bindBuffer(gl.ARRAY_BUFFER,q.bp);gl.bufferData(gl.ARRAY_BUFFER,q.pos,gl.DYNAMIC_DRAW);if(!ng||GP){")
# passe de dessin
rep("function passe(mode,seule){gl.useProgram(P1);", "function passe(mode,seule){if(gpuActif()){passeGPU(mode,seule);return}gl.useProgram(P1);")
rep("Object.assign(window.__main,{testOpt,", "Object.assign(window.__main,{ecartGPU,positionsGPU,GPU_OK,NCG,testOpt,")
# tests et interface
rep("const ms=AFF.deux?MAINS:MAINS.slice(0,1),sc=SCENES[c.scene||\"anime\"]", "const ms=(AFF.deux?MAINS:MAINS.slice(0,1)).concat(FOULE),sc=SCENES[c.scene||\"anime\"]")
rep("const tot=(performance.now()-t0)/N;rendu.fin=false;", "const tot=(performance.now()-t0)/N;rendu.fin=false;const tdr=TD.relax/N,tda=TD.appui/N;")
rep("sommets:(AFF.deux?2:1)*(MESH.nv+42),mains:AFF.deux?2:1,", "sommets:ms.length*(MESH.nv+42),mains:ms.length,relax_ms:+tdr.toFixed(2),appui_ms:+tda.toFixed(2),")
rep("const ms=AFF.deux?MAINS:MAINS.slice(0,1);for(const m of ms){gl.uniform2f(U(P1,\"dec\")", "const ms=(AFF.deux?MAINS:MAINS.slice(0,1)).concat(FOULE);for(const m of ms){gl.uniform2f(U(P1,\"dec\")")
rep("local:\"Correctifs limités aux doigts en mouvement\"}", "local:\"Correctifs limités aux doigts en mouvement\",gpu:\"N.57 : déformation par la carte graphique\",tri:\"N.57 : tri préalable de l'appui (mêmes résultats)\"}")
rep(" Object.assign(window.__main,{ecartGPU,", open(os.path.dirname(os.path.abspath(__file__)) + "/gpu_ui.js", encoding="utf-8").read() + " Object.assign(window.__main,{ecartGPU,")
rep(" window.__pret=true})()", " window.__tpret=Math.round(performance.now());window.__pret=true})()")
rep('<button id="bcopie">', '<br><button id="b57">N.57 : comparaison processeur / carte graphique (environ 3 minutes)</button> <button id="bs57">N.57 : stabilité sur 10 minutes</button> <button id="bf57">N.57 : fidélité sur cette pose</button> <button id="bcopie">')
s = s.replace("Quest · Banc d'optimisation N.56 (géométrie N.55, expérimental)", "Quest · Banc N.57 · déformation par la carte graphique (géométrie N.55, expérimental, non validé)").replace("<title>Quest · Banc d'optimisation N.56</title>", "<title>Quest · Banc N.57 : carte graphique</title>")
open(R + "main_gpu_modele.html", "w", encoding="utf-8").write(s)
print("modèle N.57 écrit")
