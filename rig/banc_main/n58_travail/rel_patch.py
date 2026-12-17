#!/usr/bin/env python3
# N.58 : fabrique le modèle du banc « relaxation par la carte graphique » à partir du modèle du banc N.57 (qui n'est pas modifié).
# Réversible : l'interrupteur OPT.relg éteint, le banc calcule exactement comme le banc N.57 (relaxation de référence par le processeur).
import os
ICI = os.path.dirname(os.path.abspath(__file__)) + "/"
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + "/"
s = open(R + "main_gpu_modele.html", encoding="utf-8").read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:90])
    s = s.replace(a, b)
# 1 programme de sommets : la position d'attache devient une fonction ; un sommet de la zone de relaxation lit son déplacement relaxé dans la texture
rep("""vec3 deformeG(){float wp=g0.w;vec3 p=g0.xyz;
 if(wp<1.){p*=wp;if(g1.x>-.5)p+=doigt(g1.x,g2.x,g2.z,g3.x)*g1.z;if(g1.y>-.5)p+=doigt(g1.y,g2.y,g2.w,g3.y)*g1.w;}
 p+=gd;""", """uniform sampler2D sRel;uniform sampler2D sRel2;uniform vec4 relT;uniform vec2 relG;
vec3 attG(){float wp=g0.w;vec3 p=g0.xyz;
 if(wp<1.){p*=wp;if(g1.x>-.5)p+=doigt(g1.x,g2.x,g2.z,g3.x)*g1.z;if(g1.y>-.5)p+=doigt(g1.y,g2.y,g2.w,g3.y)*g1.w;}return p;}
vec3 litR(sampler2D s,float j){return texture2D(s,vec2((mod(j,relT.w)+.5)*relT.x,(floor(j/relT.w)+relT.z+.5)*relT.y)).xyz;}
vec3 deformeG(){vec3 p;
 if(relG.x>.5&&g3.w>.5){float j=g3.w-1.;vec3 d=litR(sRel,j);if(relG.y>0.)d=mix(litR(sRel2,j),d,relG.y);p=g0.xyz+d;}else p=attG();
 p+=gd;""")
rep("let GST=null;   //", open(ICI + "rel_bloc.js", encoding="utf-8").read() + "let GST=null;   //")
rep("if(GST)for(const b of GST.b)gl.deleteBuffer(b);const b=[a0,a1,a2,a3,a4,ai]", "relStatique(a3);if(GST)for(const b of GST.b)gl.deleteBuffer(b);const b=[a0,a1,a2,a3,a4,ai]")
rep('at(P,"g4",GST.b[4],4)}', 'at(P,"g4",GST.b[4],4);relUnis(P)}')
rep('at(P,"gd",G.bd,3)}', 'at(P,"gd",G.bd,3);relMain(P,m)}')
# 2 correctifs du processeur quand la relaxation est faite par la carte graphique : plus de relaxation ; le décalage de base d'un sommet de la zone vaut 0 s'il est relaxé par la carte graphique, sinon l'écart au repos
rep("st=++G.tampon,S=G.sales,c0=performance.now();\n for(let i=0;i<S.length;i++){const o=S[i]*3;D[o]=D0[o];D[o+1]=D0[o+1];D[o+2]=D0[o+2]}const avant=S.length;S.length=0;",
    """st=++G.tampon,S=G.sales,c0=performance.now(),RG=relActif();if(RG&&!REL.local)bouge=31;G.bouge=bouge;
 {let a=0;for(let f=0;f<5;f++){const ch=CH[NOMS[f]],t=m.tab[NOMS[f]],b=ch.tabRepos,o=(ch.n-1)*TC;a=Math.max(a,Math.hypot(t[o]-b[o],t[o+1]-b[o+1],t[o+2]-b[o+2])/(2*(ch.L[0]+ch.L[1]+ch.L[2])))}G.amp=a}
 if(G.modeRel!==RG){G.modeRel=RG;D.set(D0);S.length=0;G.envoiDelta=true}
 for(let i=0;i<S.length;i++){const o=S[i]*3;D[o]=D0[o];D[o+1]=D0[o+1];D[o+2]=D0[o+2]}let avant=S.length;S.length=0;
 if(RG){const mz=RST.mz;for(let i=0;i<Z.n;i++){const v=Z.idx[i],o=v*3;if(mz[v]&bouge){D[o]=0;D[o+1]=0;D[o+2]=0}else{D[o]=D0[o];D[o+1]=D0[o+1];D[o+2]=D0[o+2]}}avant=1;REL.sale=true;G.itf=relPasses(m);G.np=Math.ceil(G.itf-1e-6);G.frac=G.np-G.itf>1e-6?1-(G.np-G.itf):0;}""")
rep(" if(bouge&&RELAX.it>0){const T2=Z.tous;for(let i=0;i<T2.length;i++){const v=T2[i];attache(v);", """
 // position relaxée (mêmes passes de Jacobi que la carte graphique) des seuls sommets libres de la zone, calculée sur leur voisinage, pour l'appui
  if(RG&&CONTACT.actif&&RST.sv.length&&bouge){const mz=RST.mz;const L=relListe(Math.min(32,G.np)),n3=MESH.nv*3;let a=d,b=DSJ||(DSJ=new Float32Array(n3));if(b.length!==n3)b=DSJ=new Float32Array(n3);
   for(let i=0;i<L.v.length;i++){const v=L.v[i];attache(v);const o=v*3;a[o]=b[o]=att[o]-R[o];a[o+1]=b[o+1]=att[o+1]-R[o+1];a[o+2]=b[o+2]=att[o+2]-R[o+2]}
   const bg=REL.local?bouge:31,rw=REL.w;for(let it=0;it<G.np;it++){for(let q=0;q<L.z.length;q++){const i=L.z[q],o=Z.idx[i]*3;if(!(Z.masque[i]&bg)){b[o]=a[o];b[o+1]=a[o+1];b[o+2]=a[o+2];continue}const p0=Z.off[i],p1=Z.off[i+1];let sx=0,sy=0,sz=0;for(let k=p0;k<p1;k++){const w=Z.nb[k]*3;sx+=a[w];sy+=a[w+1];sz+=a[w+2]}const n=p1-p0,l=Z.lam[i]*rw;b[o]=a[o]+(sx/n-a[o])*l;b[o+1]=a[o+1]+(sy/n-a[o+1])*l;b[o+2]=a[o+2]+(sz/n-a[o+2])*l}const t=a;a=b;b=t}
   const fr=G.frac,SV=RST.sv;for(let i=0;i<SV.length;i++){const v=SV[i],o=v*3;if(!(mz[v]&bouge))continue;for(let c=0;c<3;c++){const x=fr>0?b[o+c]+(a[o+c]-b[o+c])*fr:a[o+c];out[o+c]=R[o+c]+x;att[o+c]=out[o+c]}rel[v]=st}}
 if(bouge&&RELAX.it>0&&!RG){const T2=Z.tous;for(let i=0;i<T2.length;i++){const v=T2[i];attache(v);""")
# appui : un sommet libre relaxé par la carte graphique (390 sommets du pouce) est testé à sa position d'attache, et seule la poussée est transmise (approximation mesurée)
rep("if(rel[v]!==st){if(inZ[v]){att[o]=A0[o];", "if(RG&&(RST.mz[v]&bouge)){if(rel[v]!==st)attache(v)}else if(rel[v]!==st){if(inZ[v]){att[o]=A0[o];")
rep("if(rel[v]!==st)S.push(v);NCG.appui++", "if(rel[v]!==st||RG)S.push(v);NCG.appui++")
rep("function tableGPU(m,memes){const G=m.G,W=GST.W,T4=G.data;", "function tableGPU(m,memes){const G=m.G,W=GST.W,T4=G.data;if(!memes)REL.sale=true;")
rep("function alloueG(m){", "function alloueG(m){REL.sale=true;")
# 3 rendu : les passes de relaxation sont jouées une fois par image, avant la scène, pour toutes les mains à la fois
rep("function rendu(){const t0=performance.now();", "function rendu(){const t0=performance.now();if(relActif())relaxeGPU();")
rep("function positionsGPU(m){const nv=MESH.nv,w=256,h=Math.ceil(nv/w);", "function positionsGPU(m){if(relActif())relaxeGPU();const nv=MESH.nv,w=256,h=Math.ceil(nv/w);")
rep("function passeGPU(mode,seule){", "function passeGPU(mode,seule){if(CARTE){passeCarte();return}")
rep(" Object.assign(window.__main,{ecartGPU,", open(ICI + "rel_ui.js", encoding="utf-8").read() + " Object.assign(window.__main,{REL,relaxeGPU,carte,RELAX,relEtat(){return RST?{sommets_texture:RST.nT,sommets_relaxes:RST.nZ,degre:RST.degre,trop:RST.trop,lignes_par_main:RST.hR,type:REL.type,ok:REL.ok,passes:REL.passes,octets:REL.octets}:null}});\n Object.assign(window.__main,{ecartGPU,")
rep("tri:\"N.57 : tri préalable de l'appui (mêmes résultats)\"}", "tri:\"N.57 : tri préalable de l'appui (mêmes résultats)\",relg:\"N.58 : relaxation par la carte graphique (demande la déformation par la carte graphique)\"}")
rep('<button id="bcopie">', '<br><button id="b58">N.58 : comparaison des relaxations (environ 4 minutes)</button> <button id="bs58">N.58 : stabilité sur 20 minutes</button> <button id="bf58">N.58 : écart sur cette pose</button> <button id="bc58">N.58 : carte thermique de cette pose</button> <label>passes de relaxation <input id="relit" type="number" min="1" max="40" step="1" value="6" style="width:4em"></label> <button id="bcopie">')
s = s.replace("Quest · Banc N.57 · déformation par la carte graphique (géométrie N.55, expérimental, non validé)", "Quest · Banc N.58 · relaxation par la carte graphique (géométrie N.55, expérimental, non validé)").replace("<title>Quest · Banc N.57 : carte graphique</title>", "<title>Quest · Banc N.58 : relaxation par la carte graphique</title>")
open(R + "main_relax_modele.html", "w", encoding="utf-8").write(s)
print("modèle N.58 écrit")
