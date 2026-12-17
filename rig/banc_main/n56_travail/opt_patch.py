#!/usr/bin/env python3
"""N.56 : fabrique le modèle du BANC D'OPTIMISATION à partir du modèle N.55 (géométrie N.55 inchangée).
Chaque piste d'optimisation est un interrupteur OPT.* ; tout éteint = calcul de N.55. Usage : python3 opt_patch.py"""
import re, os
R = "/home/user/quest-app/rig/banc_main/"
s = open(R + "main_consolidee_modele.html", encoding="utf-8").read()
def rep(a, b, n=1):
    global s
    assert s.count(a) >= 1, "introuvable : " + a[:80]
    if n: assert s.count(a) == n, "%d occurrences : %s" % (s.count(a), a[:80])
    s = s.replace(a, b)

# --- titres
rep("<title>Quest · Banc N.55 : main consolidée</title>", "<title>Quest · Banc d'optimisation N.56</title>")
rep("<h1>Quest · Banc N.55 · Main consolidée (expérimental, non validé)</h1>", "<h1>Quest · Banc d'optimisation N.56 (géométrie N.55, expérimental)</h1>")
s = re.sub(r"<p><small>La main est une seule surface fermée.*?</small></p>", "<p><small>Même main que le banc N.55. Chaque piste d'optimisation est un interrupteur : tout éteint, le calcul est celui de N.55. Rien n'est supposé efficace : tout se mesure ici, sur cet appareil.</small></p>", s, count=1, flags=re.S)

# --- interrupteurs
rep('const RAD=Math.PI/180,', '''/* N.56 BANC D'OPTIMISATION. Interrupteurs indépendants ; tout éteint = N.55.
   rapide    : mêmes calculs, écrits sans appels coûteux (racine carrée directe au lieu de Math.hypot, sinus et cosinus calculés une seule fois) : résultat identique à l'arrondi près
   resolveur : contacts avec la barre sans création d'objets, test d'englobant entre doigts : résultat identique
   cache     : pose identique à l'image précédente = aucun calcul ; doigts identiques mais poignet ou avant-bras en mouvement = ni contacts ni déformation
   local     : relaxation et appui limités aux doigts qui ont quitté le repos : résultat identique
   maille    : finesse du maillage (1 référence … 4 grossier) ; les os, les pivots et le résolveur ne changent PAS avec la maille
   (normales par la carte graphique : interrupteur AFF.normalesGPU, déjà présent) */
const OPT=Object.assign({rapide:false,resolveur:false,cache:false,local:false,maille:1},window.__opt||{});
const HYR=function(a,b,c){return Math.sqrt(a*a+b*b+(c===undefined?0:c*c))};let HY=OPT.rapide?HYR:Math.hypot;const CACHE={tout:0,doigts:0,calcul:0};
const RAD=Math.PI/180,''')
n = s.count("Math.hypot(")
s = s.replace("Math.hypot(", "HY(")
s = s.replace("let HY=OPT.rapide?HYR:HY;", "let HY=OPT.rapide?HYR:Math.hypot;")
assert "let HY=OPT.rapide?HYR:Math.hypot;" in s

# --- maille réglable
rep("const HV=DETAIL>1?17:12;", "const MAILLES={1:12,1.5:15,2:17,3:24,4:34};let HV=MAILLES[OPT.maille]||12;")
rep('if(nv>65535)throw new Error("maillage trop dense : "+nv+" sommets");', 'if(nv>65535)throw new Error("maillage trop dense : "+nv+" sommets");')

# --- résolveur : distance à la barre sans allocation
rep("if(barre){const p=r+BARRE.r-distSeg([x,y,z],BARRE.a,BARRE.b);", "if(barre){const p=r+BARRE.r-(OPT.resolveur?distSeg3(x,y,z,BARRE.a,BARRE.b):distSeg([x,y,z],BARRE.a,BARRE.b));")
rep("// pénétration maximale (px natifs) d'un jeu d'échantillons", "function distSeg3(px,py,pz,a,b){const abx=b[0]-a[0],aby=b[1]-a[1],abz=b[2]-a[2];px-=a[0];py-=a[1];pz-=a[2];let t=(px*abx+py*aby+pz*abz)/(abx*abx+aby*aby+abz*abz);t=t<0?0:t>1?1:t;const x=px-abx*t,y=py-aby*t,z=pz-abz*t;return Math.sqrt(x*x+y*y+z*z)}\n// pénétration maximale (px natifs) d'un jeu d'échantillons")
# test entre doigts : la pénétration est positive seulement si la distance est inférieure à la somme des rayons ; on compare les carrés avant de prendre la racine
rep("if(autres)for(const A of autres)for(let j=0;j<A.length;j+=6){const p=(lateral?E[i+5]+A[j+5]:r+A[j+3])-HY(x-A[j],y-A[j+1],z-A[j+2]);if(p>m){m=p;ou=\"doigt\"}}}",
    "if(autres)for(const A of autres)for(let j=0;j<A.length;j+=6){const sr=(lateral?E[i+5]+A[j+5]:r+A[j+3]);if(OPT.resolveur){const dx=x-A[j],dy=y-A[j+1],dz=z-A[j+2],d2=dx*dx+dy*dy+dz*dz,q=sr-m;if(q<=0||d2>=q*q)continue;m=sr-Math.sqrt(d2);ou=\"doigt\";continue}const p=sr-HY(x-A[j],y-A[j+1],z-A[j+2]);if(p>m){m=p;ou=\"doigt\"}}}")

# --- poignet : sinus et cosinus calculés une fois
rep("s=WZ(u),a=fl*s,d=dv*s,ou=z*Math.sin(a);\n     const U=cu+ou*Math.cos(d)-l*Math.sin(d),Lq=cl+ou*Math.sin(d)+l*Math.cos(d);z=cz+z*Math.cos(a);x=W0[0]+U*ca-Lq*sa;y=W0[1]+U*sa+Lq*ca}",
    "s=WZ(u),a=fl*s,d=dv*s;if(OPT.rapide){const sA=Math.sin(a),cA=Math.cos(a),sD=dv?Math.sin(d):0,cD=dv?Math.cos(d):1,ou=z*sA,U=cu+ou*cD-l*sD,Lq=cl+ou*sD+l*cD;z=cz+z*cA;x=W0[0]+U*ca-Lq*sa;y=W0[1]+U*sa+Lq*ca}else{const ou=z*Math.sin(a);\n     const U=cu+ou*Math.cos(d)-l*Math.sin(d),Lq=cl+ou*Math.sin(d)+l*Math.cos(d);z=cz+z*Math.cos(a);x=W0[0]+U*ca-Lq*sa;y=W0[1]+U*sa+Lq*ca}}")

# --- correctifs localisés : masque des doigts concernés par chaque sommet de la zone de relaxation, listes des sommets libres par doigt
rep(" MESH.DRp=DRp}", ''' MESH.DRp=DRp;
 // N.56 (interrupteur « local ») : quels doigts peuvent déplacer chaque sommet ? masque propagé de proche en proche sur 8 arêtes (plus que la portée de la relaxation), donc résultat identique
 {let mq=new Uint8Array(nv);for(let v=0;v<nv;v++)for(let s2=0;s2<2;s2++){const f=B.ch[v*2+s2];if(f>=0)mq[v]|=1<<f}for(let r=0;r<8;r++){const m2=Uint8Array.from(mq);for(let v=0;v<nv;v++){let q=mq[v];for(const w of vo[v])q|=mq[w];m2[v]=q}mq=m2}
  const Z=MESH.RZ;Z.masque=new Uint8Array(Z.n);const tous=new Set();for(let i=0;i<Z.n;i++){Z.masque[i]=mq[Z.idx[i]];tous.add(Z.idx[i]);for(let k=Z.off[i];k<Z.off[i+1];k++)tous.add(Z.nb[k])}Z.tous=Uint16Array.from(tous);Z.mqt=Uint8Array.from(Z.tous,v=>mq[v]);
  const L=[[],[],[],[],[]];for(let v=0;v<nv;v++){const f=B.dom[v];if(f<0)continue;const uf=B.ch[v*2]===f?B.u[v*2]:B.u[v*2+1];if(uf>CH[NOMS[f]].uLibre)L[f].push(v)}MESH.libres=L.map(a=>Uint16Array.from(a))}}''')
rep("function relaxe(out){const Z=MESH.RZ;if(!Z||RELAX.it<=0)return;const R=MESH.anc,d=DSP,n3=MESH.nv*3;for(let i=0;i<n3;i++)d[i]=out[i]-R[i];",
    '''function relaxe(out,bouge){const Z=MESH.RZ;if(!Z||RELAX.it<=0)return;const R=MESH.anc,d=DSP,n3=MESH.nv*3;
 if(OPT.local&&bouge!==undefined&&MESH.repos){if(!bouge){const Q=MESH.repos;for(let i=0;i<Z.n;i++){const o=Z.idx[i]*3;out[o]=Q[o];out[o+1]=Q[o+1];out[o+2]=Q[o+2]}return}const T2=Z.tous;for(let i=0;i<T2.length;i++){const o=T2[i]*3;d[o]=out[o]-R[o];d[o+1]=out[o+1]-R[o+1];d[o+2]=out[o+2]-R[o+2]}
  for(let it=0;it<RELAX.it;it++)for(let i=0;i<Z.n;i++){if(!(Z.masque[i]&bouge))continue;const a=Z.off[i],b=Z.off[i+1];let sx=0,sy=0,sz=0;for(let k=a;k<b;k++){const w=Z.nb[k]*3;sx+=d[w];sy+=d[w+1];sz+=d[w+2]}const n=b-a,l=Z.lam[i]*RELAX.w,o=Z.idx[i]*3;d[o]+=(sx/n-d[o])*l;d[o+1]+=(sy/n-d[o+1])*l;d[o+2]+=(sz/n-d[o+2])*l}
  {const Q=MESH.repos;for(let i=0;i<Z.n;i++){const o=Z.idx[i]*3;if(!(Z.masque[i]&bouge)){out[o]=Q[o];out[o+1]=Q[o+1];out[o+2]=Q[o+2];continue}out[o]=R[o]+d[o];out[o+1]=R[o+1]+d[o+1];out[o+2]=R[o+2]+d[o+2]}}return}
 for(let i=0;i<n3;i++)d[i]=out[i]-R[i];''')
rep("function contactsPeau(tab,sqs,out,act){if(!CONTACT.actif||!MESH.DRp)return;const B=MESH.B,nv=MESH.nv,DRp=MESH.DRp,e=2,j=JEU/2;NCT.paume=0;",
    '''function contactsPeau(tab,sqs,out,act){if(!CONTACT.actif||!MESH.DRp)return;const B=MESH.B,nv=MESH.nv,DRp=MESH.DRp,e=2,j=JEU/2;NCT.paume=0;
 if(OPT.local&&act){for(let f=0;f<5;f++){if(!act[f])continue;const L=MESH.libres[f];for(let i=0;i<L.length;i++){const v=L[i],o=v*3,x=out[o],y=out[o+1],z=out[o+2],lim=Math.min(DRp[v],j),d=dPaume(x,y,z);if(d<lim){const gx=dPaume(x+e,y,z)-dPaume(x-e,y,z),gy=dPaume(x,y+e,z)-dPaume(x,y-e,z),gz=dPaume(x,y,z+e)-dPaume(x,y,z-e),l=HY(gx,gy,gz);if(l>1e-6){const k=(lim-d)/l;out[o]=x+gx*k;out[o+1]=y+gy*k;out[o+2]=z+gz*k;NCT.paume++}}}}return}''')
rep("function deforme(tab,pl,psi,out,act,sqs){", "function deforme(tab,pl,psi,out,act,sqs,bouge){")
# « local » : un sommet dont aucun doigt porteur n'a quitté le repos garde sa position de repos (aucun calcul)
rep("for(let v=0;v<nv;v++){const wp=B.wp[v];let x=R[v*3],y=R[v*3+1],z=R[v*3+2];\n  if(wp<1){x*=wp;", "const loc=OPT.local&&bouge!==undefined&&!vo,MQ=MESH.mq;for(let v=0;v<nv;v++){const wp=B.wp[v];let x=R[v*3],y=R[v*3+1],z=R[v*3+2];\n  if(loc&&wp<1&&!(MQ[v]&bouge)){const A0=MESH.att0;x=A0[v*3];y=A0[v*3+1];z=A0[v*3+2]}else if(wp<1){x*=wp;")
rep("  const Z=MESH.RZ;Z.masque=new Uint8Array(Z.n);", "  {const m0=new Uint8Array(nv);for(let v=0;v<nv;v++)for(let s2=0;s2<2;s2++){const f=B.ch[v*2+s2];if(f>=0)m0[v]|=1<<f}MESH.mq=m0}\n  const Z=MESH.RZ;Z.masque=new Uint8Array(Z.n);")
rep("const c1=performance.now();relaxe(out);", "const c1=performance.now();relaxe(out,bouge);")

# --- caches dans la mise à jour d'une main
rep("m.maj=function(){if(m.M.n!==MESH.nv)alloue();const M=m.M;let t0=performance.now();const eff=resout(m.pose,m.rapport);let t1=performance.now();T.contacts+=t1-t0;",
    '''m.maj=function(){if(m.M.n!==MESH.nv){alloue();m.cleD=m.cleM=""}const M=m.M;let t0=performance.now(),memes=false;const ng=AFF.normalesGPU&&DERIV;
  if(OPT.cache){let kd="",km="";for(const k in m.pose){if(k==="wrist.flex"||k==="wrist.dev"||k==="forearm.rot")km+=m.pose[k]+";";else kd+=m.pose[k]+";"}kd+=(VOUTE.actif?1:0)+";"+MESH.nv+";"+CACHE.gen;km+=ng?1:0;
   if(kd===m.cleD&&km===m.cleM){CACHE.tout++;return}memes=kd===m.cleD;m.cleD=kd;m.cleM=km;if(memes)CACHE.doigts++;else CACHE.calcul++}else m.cleD=m.cleM="";
  let t1=t0;if(!memes){const eff=resout(m.pose,m.rapport);t1=performance.now();T.contacts+=t1-t0;''')
rep("for(let f=0;f<4;f++){const an=eff[NOMS[f]].an;m.act[f]=an.pitch[0]+an.pitch[1]>60*RAD?1:0}deforme(m.tab,m.pl,m.psi,M.loc,m.act,m.sq);",
    '''for(let f=0;f<4;f++){const an=eff[NOMS[f]].an;m.act[f]=an.pitch[0]+an.pitch[1]>60*RAD?1:0}
  let bouge;if(OPT.local){bouge=0;for(let f=0;f<5;f++){const a=m.tab[NOMS[f]],b=CH[NOMS[f]].tabRepos;for(let i=0;i<a.length;i++)if(Math.abs(a[i]-b[i])>1e-5){bouge|=1<<f;break}}if(VOUTE.actif)bouge=31}
  deforme(m.tab,m.pl,m.psi,M.loc,m.act,m.sq,bouge);''')
rep("if(m.pose.barre>0.5)ecritBarre(B.loc);else B.loc.set(pb.rest);let t2=performance.now();T.deform+=t2-t1;",
    "if(m.pose.barre>0.5)ecritBarre(B.loc);else B.loc.set(pb.rest)}let t2=performance.now();T.deform+=t2-t1;")
rep("const ng=AFF.normalesGPU&&DERIV;if(!ng){normales(M.pos,MESH.I,M.nor);normales(B.pos,pb.I,B.nor)}", "if(!ng){normales(M.pos,MESH.I,M.nor);normales(B.pos,pb.I,B.nor)}")
rep("const CACHE={tout:0,doigts:0,calcul:0};", "const CACHE={tout:0,doigts:0,calcul:0,gen:0};")
rep("function reconstruit(){geometrieRepos();chargePeau();", "function reconstruit(){CACHE.gen++;geometrieRepos();chargePeau();")
rep("regle(o){Object.assign(K,o);reconstruit()}", "regle(o){Object.assign(K,o);reconstruit()},opt(o){if(o.maille!==undefined&&o.maille!==OPT.maille){OPT.maille=o.maille;HV=MAILLES[o.maille];Object.assign(OPT,o);HY=OPT.rapide?HYR:Math.hypot;reconstruit()}else{Object.assign(OPT,o);HY=OPT.rapide?HYR:Math.hypot;CACHE.gen++;appliquePose()}return Object.assign({},OPT)},OPT,CACHE,MAILLES")
open(R + "main_optimisation_modele.html", "w", encoding="utf-8").write(s)
print("hypot remplacés :", n, "; modèle écrit")

s=open(R+"main_optimisation_modele.html",encoding="utf-8").read()
a="MESH.sommets_lisses=nz;prepareRelax(vo);deforme(tabs,pls,null,repos,null)}"
assert a in s
s=s.replace(a,"MESH.sommets_lisses=nz;prepareRelax(vo);{const sv=RELAX.it,sc=CONTACT.actif;RELAX.it=0;CONTACT.actif=false;MESH.att0=new Float32Array(nv*3);deforme(tabs,pls,null,MESH.att0,null);RELAX.it=sv;CONTACT.actif=sc}deforme(tabs,pls,null,repos,null)}")
open(R+"main_optimisation_modele.html","w",encoding="utf-8").write(s)
