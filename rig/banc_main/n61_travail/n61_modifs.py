# N.61 · modifications du modèle N.60 (exécuté par n61_patch.py ; s = texte du modèle, rep = remplacement unique vérifié)

# RÈGLE 1 · le corps de la boucle du résolveur devient une fonction UN(nom, extra) : on peut résoudre à nouveau un doigt
# avec des obstacles supplémentaires (extra), sans rien changer au premier passage (même code, même ordre).
rep("for(const nom of ORDRE_R){const ck=cc?cleDoigt(nom,pose,cc):null;", "const UN=(nom,extra)=>{const ck=cc&&!extra?cleDoigt(nom,pose,cc):null;")
rep("h.rap;CX.reutil++;continue}}CX.calc++;", "h.rap;CX.reutil++;return}}CX.calc++;")
rep(":ech[n]):[EM];let av=0,ec=0,cible=angles(nom,pose,0);", ":ech[n]):(extra?[EM].concat(extra):[EM]);let av=0,ec=0,cible=angles(nom,pose,0);")
rep("if(cc)cc[nom]={k:ck,r,rap:rap?rap[nom]:null,v:++CX.v}}\n return eff}",
    "if(cc&&!extra)cc[nom]={k:ck,r,rap:rap?rap[nom]:null,v:++CX.v}};\n for(const nom of ORDRE_R)UN(nom);if(OPT.n61)rev61(UN,eff,ech,barre);\n return eff}")

# RÈGLE 2 · contacts simultanés index / pouce / paume. Au premier passage, les doigts ne connaissent que la base du pouce (EM),
# puis le pouce se règle sur eux. N61.rev : après le pouce, chaque doigt qui pénètre le pouce au-delà de TOL est résolu à nouveau
# avec le pouce comme obstacle, puis le pouce est résolu à nouveau (N61.it itérations au plus ; arrêt dès qu'aucun doigt ne change).
rep("function penetration(E,barre,autres,lateral,chm){",
"""const N61={rev:false,it:1,seuil:0,n:0,iters:0,pouce2:true,dernier:null};
function penAutres(E,A,ch){const pz=paumeZ;paumeZ=()=>false;try{return penetration(E,false,A,false,ch)[0]}finally{paumeZ=pz}}
function rev61(UN,eff,ech,barre){if(!N61.rev||barre||!eff.thumb)return;const d=N61.dernier={avant:{},apres:{},refaits:[],iters:0};
 for(const n of NOMS.slice(0,4))d.avant[n]=+penAutres(eff[n].E,[ech.thumb],CH[n]).toFixed(2);
 for(let it=0;it<N61.it;it++){let chg=false;for(const n of NOMS.slice(0,4)){const p=penAutres(eff[n].E,[ech.thumb],CH[n]);if(p>TOL+N61.seuil){UN(n,[ech.thumb]);chg=true;N61.n++;d.refaits.push(n)}}d.iters++;N61.iters++;if(!chg)break;if(N61.pouce2)UN("thumb")}
 for(const n of NOMS.slice(0,4))d.apres[n]=+penAutres(eff[n].E,[ech.thumb],CH[n]).toFixed(2)}
function penetration(E,barre,autres,lateral,chm){""")

# interrupteur et accès
rep("relg:false,cx:false,n60:true}", "relg:false,cx:false,n60:true,n61:true}")
rep("window.__main={OPP,", "window.__main={N61,OPP,")

# RÈGLE 3 · VOLUME DE CONTACT THÉNAR MOBILE (N61.th). Constat (étape 3b) : la peau de l'éminence thénar, portée en partie par le métacarpien du pouce,
# avance jusqu'à 32 px devant le modèle fixe de la paume quand le pouce s'oppose ; les doigts (bout de l'index dans le poing) y entrent sans que les contacts le voient.
# À chaque pose, AVANT les doigts, les sommets partagés paume / pouce sont placés avec le squelette de la base du pouce (le même que l'obstacle EM)
# et rangés dans une grille du plan de la main (hauteur côté paume par case) ; le contact des doigts avec la paume utilise la plus basse des deux surfaces.
# Le pouce lui-même n'est pas concerné (c'est sa propre peau). Compression admise : N61.thC × épaisseur locale du renflement (proportionnelle, pas en pixels).
rep("const N61={rev:false,", "const N61={th:false,thC:0,thW:.05,thCase:6,th_n:0,th_ms:0,rev:false,")
rep("function penAutres(E,A,ch){",
"""const TH61={on:false};
function prepTH61(){const B=MESH.B,nv=MESH.nv,R=MESH.anc,L=[];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let v=0;v<nv;v++){let w=0;for(let s=0;s<2;s++)if(B.ch[v*2+s]===4)w+=B.w[v*2+s];if(w>N61.thW&&B.wp[v]>.02){L.push(v);x0=Math.min(x0,R[v*3]);x1=Math.max(x1,R[v*3]);y0=Math.min(y0,R[v*3+1]);y1=Math.max(y1,R[v*3+1])}}
 const c=N61.thCase,m=200;x0-=m;y0-=m;x1+=m;y1+=m;const nx=Math.ceil((x1-x0)/c)+2,ny=Math.ceil((y1-y0)/c)+2;
 Object.assign(TH61,{V:Uint32Array.from(L),x0,y0,c,nx,ny,lo:new Float32Array(nx*ny).fill(1e9),ref:new Float32Array(nx*ny),tab:new Float32Array(CH.thumb.n*TC),touche:[],nv})}
function majTH61(sq){const t0=performance.now();if(!TH61.V||TH61.nv!==MESH.nv)prepTH61();const T=TH61,B=MESH.B,R=MESH.anc,ch=CH.thumb;for(const k of T.touche)T.lo[k]=1e9;T.touche.length=0;
 tableChaine(ch,sq,T.tab);const pl=plisDe(ch,sq);
 for(const v of T.V){const wp=B.wp[v];let x=R[v*3]*wp,y=R[v*3+1]*wp,z=R[v*3+2]*wp;for(let s=0;s<2;s++){const f=B.ch[v*2+s];if(f<0)continue;const w=B.w[v*2+s];if(f===4){pointDoigt(ch,T.tab,pl,B.u[v*2+s],B.l[v*2+s],B.h[v*2+s]);x+=DP[0]*w;y+=DP[1]*w;z+=DP[2]*w}else{x+=R[v*3]*w;y+=R[v*3+1]*w;z+=R[v*3+2]*w}}
  const i=Math.floor((x-T.x0)/T.c),j=Math.floor((y-T.y0)/T.c);if(i<1||j<1||i>=T.nx-1||j>=T.ny-1)continue;
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const k=i+di+(j+dj)*T.nx;if(T.lo[k]>1e8){T.touche.push(k);T.lo[k]=z;T.ref[k]=R[v*3+2]}else if(z<T.lo[k]){T.lo[k]=z;T.ref[k]=R[v*3+2]}}}
 T.on=true;N61.th_n++;N61.th_ms+=performance.now()-t0}
function pz61(x,y,chm){const r=paumeZ(x,y);if(!TH61.on||(chm&&chm.pouce))return r;const T=TH61,i=Math.floor((x-T.x0)/T.c),j=Math.floor((y-T.y0)/T.c);if(i<0||j<0||i>=T.nx||j>=T.ny)return r;const k=i+j*T.nx,lo=T.lo[k];if(lo>1e8)return r;
 // la surface du renflement, moins la compression admise (fraction de son avancée devant la paume au repos)
 const a=lo+N61.thC*Math.max(0,T.ref[k]-lo);if(!r){PZ[0]=a;PZ[1]=a+1;return true}if(PZ[0]<=PZ[1]){if(a<PZ[0])PZ[0]=a}else{if(a>PZ[0])PZ[0]=a}return true}
function penAutres(E,A,ch){""")
rep("if(!lateral){if(E[i+4]>0&&paumeZ(x,y)){", "if(!lateral){if(E[i+4]>0&&pz61(x,y,chm)){")
rep("const MOINS=OPT.cx?CX.moins:0,cc=", "TH61.on=false;if(OPT.n61&&N61.th&&!barre){const ch=CH.thumb,c=angles(\"thumb\",pose,avT);majTH61(squelette(ch,{yaw:[c.yaw[0],0,0],pitch:[c.pitch[0],0,0],roll:[c.roll[0],0,0]}))}\n const MOINS=OPT.cx?CX.moins:0,cc=")
# le contact est coupé après la résolution (aucun autre usage de paumeZ n'est modifié)
rep("for(const nom of ORDRE_R)UN(nom);if(OPT.n61)rev61(UN,eff,ech,barre);", "for(const nom of ORDRE_R)UN(nom);if(OPT.n61)rev61(UN,eff,ech,barre);TH61.on=false;")

# RÈGLE 4 · réglages d'essai de la pondération, lus AVANT la construction de la peau (window.__fus61 = {thenar:…} ; absent = N.60 inchangé)
rep("const FUSION={doigt:.55,pouce:.95,sigma:1.5,palmure:7,thenar:1.2};", "const FUSION={doigt:.55,pouce:.95,sigma:1.5,palmure:7,thenar:1.2};Object.assign(FUSION,window.__fus61||{});")

# RÈGLE 5 · volumes tirés de la peau (CX.rpeau) et volumes orientés (CX.ell) SANS le pouce (N61.sansPouce) : mesuré à l'étape 3b,
# sur le pouce ces deux options approfondissent le repli thénar (opposition, pinces : jusqu'à 44 px) ; sur les quatre doigts elles réduisent la ligne.
rep("const N61={th:false,", "const N61={sansPouce:false,th:false,")
rep("if(CX.rpeau&&MESH.B)rayonsPeau(ch,SF,n,RD,RP);", "if(CX.rpeau&&MESH.B&&!(OPT.n61&&N61.sansPouce&&ch.pouce))rayonsPeau(ch,SF,n,RD,RP);")
rep("const EL=OPT.cx&&CX.ell&&E.ex;", "const EL=OPT.cx&&CX.ell&&E.ex&&!(OPT.n61&&N61.sansPouce&&chm&&chm.pouce);")

# RÈGLE 6 · coût du volume thénar mobile : calcul PARESSEUX (seulement quand un échantillon de doigt arrive à moins de N61.thMarge × LMAIN de la paume,
# dans l'emprise de la grille) et SOUS-ÉCHANTILLONNÉ (un sommet sur N61.thPas, la grille garde sa dilatation d'une case).
rep("const N61={sansPouce:false,", "const N61={thPas:1,thMarge:.1,thLazy:false,sansPouce:false,")
rep("for(const v of T.V){const wp=B.wp[v];", "for(let iv=0;iv<T.V.length;iv+=N61.thPas){const v=T.V[iv],wp=B.wp[v];")
rep("function pz61(x,y,chm){const r=paumeZ(x,y);if(!TH61.on||(chm&&chm.pouce))return r;",
    "function pz61(x,y,chm,z,rr){const r=paumeZ(x,y);if(!TH61.on||(chm&&chm.pouce))return r;if(TH61.attente){const T=TH61;if(x<T.bx0||x>T.bx1||y<T.by0||y>T.by1)return r;if(r&&z+rr-PZ[0]<-N61.thMarge*629)return r;TH61.attente=false;majTH61(TH61.sqA);if(r)paumeZ(x,y)}")
rep("if(!lateral){if(E[i+4]>0&&pz61(x,y,chm)){", "if(!lateral){if(E[i+4]>0&&pz61(x,y,chm,z,r)){")
rep("majTH61(squelette(ch,{yaw:[c.yaw[0],0,0],pitch:[c.pitch[0],0,0],roll:[c.roll[0],0,0]}))}",
    "const sqA=squelette(ch,{yaw:[c.yaw[0],0,0],pitch:[c.pitch[0],0,0],roll:[c.roll[0],0,0]});if(N61.thLazy){if(!TH61.V||TH61.nv!==MESH.nv)prepTH61();TH61.sqA=sqA;TH61.attente=true;TH61.on=true}else majTH61(sqA)}")
rep("TH61.on=false;if(OPT.n61&&N61.th&&!barre){", "TH61.on=false;TH61.attente=false;if(OPT.n61&&N61.th&&!barre){")
# emprise de la grille (sommets thénar au repos ± 200 px) pour le test paresseux
rep("Object.assign(TH61,{V:Uint32Array.from(L),x0,y0,c,nx,ny,", "Object.assign(TH61,{bx0:x0,by0:y0,bx1:x1,by1:y1,V:Uint32Array.from(L),x0,y0,c,nx,ny,")
# emprise du test paresseux : sommets thénar au repos ± N61.thMarge × LMAIN (et non la grille entière)
rep("Object.assign(TH61,{bx0:x0,by0:y0,bx1:x1,by1:y1,", "const mg=N61.thMarge*629;Object.assign(TH61,{bx0:x0+m-mg,by0:y0+m-mg,bx1:x1-m+mg,by1:y1-m+mg,")

# RÈGLE 7 · le volume thénar ne prend que la peau du MÉTACARPIEN du pouce (u < U1 + N61.thU × L1) : au-delà, c'est la peau de la première phalange,
# dont la place réelle dépend de la flexion du pouce, inconnue avant la résolution (contrôle de l'étape 3b : sans cette borne, la grille contenait une « phalange fantôme » à −176).
rep("const N61={thPas:1,", "const N61={thU:99,thPas:1,")
rep("if(w>N61.thW&&B.wp[v]>.02){", "let uu=-1e9;for(let s=0;s<2;s++)if(B.ch[v*2+s]===4)uu=B.u[v*2+s];if(w>N61.thW&&B.wp[v]>.02&&uu<CH.thumb.U[1]+N61.thU*CH.thumb.L[1]){")
# (règle 7 essayée : SANS EFFET, tous les sommets retenus sont déjà sur le métacarpien ; la grille descend à −176 parce que, pouce opposé à 77°, la colonne
#  du plan de la main contient tout le métacarpien et l'éminence : l'espace entre eux et la paume est bien de la chair. Borne laissée à 99 = sans effet.)

# RÈGLE 8 · déclencheur paresseux fidèle : le volume thénar est calculé dès qu'un échantillon de doigt approche un échantillon de la BASE DU POUCE (EM)
# à moins de (r + N61.thK × r_EM) ; l'ancien test (distance au modèle de la paume) ratait le contact quand l'éminence avance de 100 px (saut de 5,6° dans le poing à 76 %).
rep("const N61={thU:99,", "const N61={thK:3,thU:99,")
rep("if(TH61.attente){const T=TH61;if(x<T.bx0||x>T.bx1||y<T.by0||y>T.by1)return r;if(r&&z+rr-PZ[0]<-N61.thMarge*629)return r;",
    "if(TH61.attente){const M=TH61.EM;let pres=false;for(let j=0;j<M.length;j+=6){const dx=x-M[j],dy=y-M[j+1],dz=z-M[j+2],q=rr+N61.thK*M[j+3];if(dx*dx+dy*dy+dz*dz<q*q){pres=true;break}}if(!pres)return r;")
rep("TH61.sqA=sqA;TH61.attente=true;", "TH61.sqA=sqA;TH61.EM=EM;TH61.attente=true;")

# RÈGLE 9 · PLI THÉNAR (N61.pli : 0 éteint, 1 avant la relaxation, 2 après, 3 les deux). Constat étape 4 : quand le pouce s'oppose, la peau palmaire
# partagée paume / pouce (éminence) glisse vers le centre de la paume et passe DERRIÈRE la peau fixe de la paume (repli de 11 à 22 px).
# Correctif localisé : la face palmaire de la paume fixe (sommets portés à 100 % par la paume) forme une surface de référence (grille du plan de la main) ;
# un sommet partagé paume / pouce, côté paume, qui arrive au-dessus de cette surface ne peut pas passer derrière elle : il est posé dessus, à N61.pliJeu × LMAIN,
# avec une transition douce sur N61.pliDoux × LMAIN (compression : la peau s'empile au lieu de se traverser). L'éminence elle-même n'est pas touchée
# (aucune référence sous elle : seule la peau fixe en sert), donc son volume est conservé.
rep("const N61={thK:3,", "const N61={pli:0,pliJeu:.001,pliDoux:.012,pliCase:6,pli_n:0,thK:3,")
rep("function penAutres(E,A,ch){",
"""const PL61={};
function prepPL61(){const B=MESH.B,nv=MESH.nv,R=MESH.anc,c=N61.pliCase;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let v=0;v<nv;v++){x0=Math.min(x0,R[v*3]);x1=Math.max(x1,R[v*3]);y0=Math.min(y0,R[v*3+1]);y1=Math.max(y1,R[v*3+1])}
 const nx=Math.ceil((x1-x0)/c)+2,ny=Math.ceil((y1-y0)/c)+2,H=new Float32Array(nx*ny).fill(1e9),V=[];
 for(let v=0;v<nv;v++){if(B.wp[v]>=.999&&B.ch[v*2]<0&&B.ch[v*2+1]<0){const i=Math.floor((R[v*3]-x0)/c),j=Math.floor((R[v*3+1]-y0)/c),k=i+j*nx;if(R[v*3+2]<H[k])H[k]=R[v*3+2]}
  let w=0,h=0;for(let s=0;s<2;s++)if(B.ch[v*2+s]===4){w+=B.w[v*2+s];h=B.h[v*2+s]}if(w>.02&&B.wp[v]>.02&&h<0)V.push(v)}
 // seules les cases où la paume fixe a une face PALMAIRE (z sous le plan médian) servent de référence
 Object.assign(PL61,{x0,y0,c,nx,ny,H,V:Uint32Array.from(V),nv})}
function pli61(out){if(!PL61.H||PL61.nv!==MESH.nv)prepPL61();const T=PL61,jeu=N61.pliJeu*629,dx=N61.pliDoux*629;
 for(const v of T.V){const x=out[v*3],y=out[v*3+1],z=out[v*3+2],i=Math.floor((x-T.x0)/T.c),j=Math.floor((y-T.y0)/T.c);if(i<0||j<0||i>=T.nx||j>=T.ny)continue;const Hs=T.H[i+j*T.nx];if(Hs>1e8||Hs>0)continue;
  const lim=Hs-jeu,e=z-lim+dx;if(e<=0)continue;   // e = avancée au-delà du début de la transition
  // transition douce : z' = lim − dx·exp(−e/dx) (vaut z loin devant, tend vers lim derrière, sans cassure)
  out[v*3+2]=lim-dx*Math.exp(-e/dx);N61.pli_n++}}
function penAutres(E,A,ch){""")
rep("const c1=performance.now();if(OPT.cx&&CX.biss2av)bissMCP2(pl,out);relaxe(out,bouge);",
    "if(OPT.n61&&(N61.pli&1))pli61(out);const c1=performance.now();if(OPT.cx&&CX.biss2av)bissMCP2(pl,out);relaxe(out,bouge);if(OPT.n61&&(N61.pli&2))pli61(out);")

# RÈGLE 9b · même contrainte, mais la correction est un CHAMP LISSE : la poussée de chaque sommet contraint est diffusée à ses voisins de la bande thénar
# (N61.pliIt passes, atténuation N61.pliAtt), pour ne pas créer de nouveaux plis en déplaçant des sommets isolés (leçon de N.59). N61.pli = 4 (avant relaxation) ou 8 (après).
rep("const N61={pli:0,", "const N61={pliIt:6,pliAtt:.8,pli:0,")
rep("Object.assign(PL61,{x0,y0,c,nx,ny,H,V:Uint32Array.from(V),nv})}",
"""const VV=Uint32Array.from(V),pos=new Int32Array(nv).fill(-1);VV.forEach((v,i)=>pos[v]=i);const nb=VV.length,ad=Array.from({length:nb},()=>new Set()),I=MESH.I;
 for(let t=0;t<I.length;t+=3)for(let a=0;a<3;a++){const p=pos[I[t+a]],q=pos[I[t+(a+1)%3]];if(p>=0&&q>=0){ad[p].add(q);ad[q].add(p)}}
 Object.assign(PL61,{x0,y0,c,nx,ny,H,V:VV,nv,ad:ad.map(s=>Int32Array.from(s)),d:new Float32Array(nb),d2:new Float32Array(nb)})}
function pli61b(out){if(!PL61.H||PL61.nv!==MESH.nv)prepPL61();const T=PL61,jeu=N61.pliJeu*629,V=T.V,d=T.d,d2=T.d2;let k=0;
 for(let i=0;i<V.length;i++){const v=V[i],x=out[v*3],y=out[v*3+1],z=out[v*3+2],ci=Math.floor((x-T.x0)/T.c),cj=Math.floor((y-T.y0)/T.c);d[i]=0;if(ci<0||cj<0||ci>=T.nx||cj>=T.ny)continue;const Hs=T.H[ci+cj*T.nx];if(Hs>1e8||Hs>0)continue;const e=z-(Hs-jeu);if(e>0){d[i]=e;k++}}
 if(!k)return;for(let it=0;it<N61.pliIt;it++){for(let i=0;i<V.length;i++){const A=T.ad[i];let m=0;for(let j=0;j<A.length;j++)m+=d[A[j]];m=A.length?m/A.length*N61.pliAtt:0;d2[i]=Math.max(d[i],m)}d.set(d2)}
 for(let i=0;i<V.length;i++)if(d[i]>0){out[V[i]*3+2]-=d[i];N61.pli_n++}}""")
rep("if(OPT.n61&&(N61.pli&1))pli61(out);", "if(OPT.n61&&(N61.pli&1))pli61(out);if(OPT.n61&&(N61.pli&4))pli61b(out);")
rep("if(OPT.n61&&(N61.pli&2))pli61(out);", "if(OPT.n61&&(N61.pli&2))pli61(out);if(OPT.n61&&(N61.pli&8))pli61b(out);")

# RÈGLE 10 · essai : échantillons de contact depuis u ≥ N61.uEch × L0 (0,5 = N.60) : la région MCP n'a aucun échantillon, donc les contacts
# entre doigts voisins à la base (commissure annulaire / auriculaire : 23 px) sont invisibles au résolveur.
rep("const N61={pliIt:6,", "const N61={uEch:.5,pliIt:6,")
s=s.replace("if(u<ch.L[0]*0.5)continue;","if(u<ch.L[0]*(OPT.n61?N61.uEch:.5))continue;").replace("if(ch.ur[r]<ch.L[0]*0.5)continue;","if(ch.ur[r]<ch.L[0]*(OPT.n61?N61.uEch:.5))continue;")
rep("Q=ch.ech59=echPrep(ch,CX.pas);", "Q=ch.ech59=echPrep(ch,CX.pas);Q.ue=N61.uEch;")
rep("if(!Q||Q.pas!==CX.pas||Q.rp!==CX.rpeau)", "if(!Q||Q.pas!==CX.pas||Q.rp!==CX.rpeau||Q.ue!==N61.uEch)")

# RÈGLE 11 · la clé du cache par doigt (CX.cache) inclut les réglages N61 qui changent les obstacles (volume thénar, échantillons) : pas de résultat périmé quand on bascule une option.
rep("function cleDoigt(nom,pose,cc){let k=CACHE.gen+\"|\"", "function cleDoigt(nom,pose,cc){let k=(OPT.n61?[N61.th,N61.thLazy,N61.thPas,N61.thK,N61.uEch,N61.rev].join(\":\"):\"-\")+\"|\"+CACHE.gen+\"|\"")

# RÈGLE 12 · MARGE CONTINUE du pouce autour d'un équipement (N61.margeC). Autopsie du saut de 10,7° (poignée épaisse à 33 %) : la marge de 0,3
# (« le pouce passe un peu au-delà de l'objet ») n'était ajoutée que si l'opposition demandée ne dégageait pas l'objet ; quand elle le dégage, la marge disparaît d'un coup.
# Version continue : av = max(o, h0 + 0,3), h0 = plus petite avance qui dégage l'objet (cherchée dans [o − 0,3, AVX]) : même résultat loin du seuil, sans saut au seuil.
rep("const N61={uEch:.5,", "const N61={margeC:false,uEch:.5,")
rep("function penAutres(E,A,ch){", """function marge61(o,dg,MOINS){if(dg(o-.3))return o;let lo=o-.3,hi=dg(o)?o:AVX;if(!dg(hi))return Math.min(AVX,hi+.3);for(let it=0;it<9-MOINS;it++){const q=(lo+hi)/2;if(dg(q))hi=q;else lo=q}return Math.min(AVX,Math.max(o,hi+.3))}
function penAutres(E,A,ch){""")
rep("if(o>=.5){av=o;if(!degage(o)){", "if(o>=.5){av=o;if(OPT.n61&&N61.margeC)av=marge61(o,degage,MOINS);else if(!degage(o)){")
rep("let ab=o;if(!dgb(o)){", "let ab=o;if(OPT.n61&&N61.margeC)ab=marge61(o,dgb,MOINS);else if(!dgb(o)){")
