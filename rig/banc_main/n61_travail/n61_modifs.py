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

# ===== RÈGLE 13 · OS D'AIDE DE L'ÉMINENCE THÉNAR (option N61.aide ; choix de Kenny du 18/12 13h35) =====
# OS PRINCIPAUX : les 15 os, inchangés. OS AUXILIAIRE : « aide thénar », SANS commande propre : sa rotation est une FRACTION (N61.aideA) de la rotation
# du métacarpien du pouce par rapport au repos, autour du même pivot (trapézo-métacarpienne). DONNÉES DE DÉFORMATION : un poids d'aide par sommet,
# recalculé localement pour la peau partagée paume / pouce : wa = N61.aideK × 2·min(wp, wt), pris pour moitié à la paume et pour moitié au pouce
# (la somme des poids reste 1 ; un sommet porté par un seul des deux maîtres n'est pas touché ; transition continue).
# Position : x = (wp − wa/2)·R + (wt − wa/2)·T + wa·Aide(R), R = position de repos, T = position portée par le pouce, Aide = rotation partielle.
# Système générique (OA61) : une entrée = {maître, fraction, pivot, sommets, poids} ; seule l'aide thénar est définie ici.
rep("const N61={margeC:false,", "const N61={aide:false,aideA:.5,aideK:1,aideC:null,aideP:0,aideFace:0,aideH:15,aideG:null,aideY:null,aideT:null,cmc:0,cmcY:-40,aide_ms:0,aide_n:0,margeC:false,")
rep("function penAutres(E,A,ch){", r"""const OA61={thenar:null,g:1};
// rotation partielle : matrice de rotation du métacarpien (repère courant × repère de repos transposé), puis quaternion, puis fraction a de l'angle
function rotPart(F,F0,a){const B=[F.T,F.lat,F.dor],B0=[F0.T,F0.lat,F0.dor],M=[[0,0,0],[0,0,0],[0,0,0]];for(let i=0;i<3;i++)for(let j=0;j<3;j++){let s=0;for(let k=0;k<3;k++)s+=B[k][i]*B0[k][j];M[i][j]=s}
 const tr=M[0][0]+M[1][1]+M[2][2];let w,x,y,z;if(tr>0){const S=Math.sqrt(tr+1)*2;w=.25*S;x=(M[2][1]-M[1][2])/S;y=(M[0][2]-M[2][0])/S;z=(M[1][0]-M[0][1])/S}else if(M[0][0]>M[1][1]&&M[0][0]>M[2][2]){const S=Math.sqrt(1+M[0][0]-M[1][1]-M[2][2])*2;w=(M[2][1]-M[1][2])/S;x=.25*S;y=(M[0][1]+M[1][0])/S;z=(M[0][2]+M[2][0])/S}else if(M[1][1]>M[2][2]){const S=Math.sqrt(1+M[1][1]-M[0][0]-M[2][2])*2;w=(M[0][2]-M[2][0])/S;x=(M[0][1]+M[1][0])/S;y=.25*S;z=(M[1][2]+M[2][1])/S}else{const S=Math.sqrt(1+M[2][2]-M[0][0]-M[1][1])*2;w=(M[1][0]-M[0][1])/S;x=(M[0][2]+M[2][0])/S;y=(M[1][2]+M[2][1])/S;z=.25*S}
 if(w<0){w=-w;x=-x;y=-y;z=-z}const th=2*Math.acos(Math.min(1,w)),sn=Math.sqrt(x*x+y*y+z*z)||1,ax=x/sn,ay=y/sn,az=z/sn,h=th*a/2,c=Math.cos(h),s=Math.sin(h),qw=c,qx=ax*s,qy=ay*s,qz=az*s;
 return [1-2*(qy*qy+qz*qz),2*(qx*qy-qz*qw),2*(qx*qz+qy*qw),2*(qx*qy+qz*qw),1-2*(qx*qx+qz*qz),2*(qy*qz-qx*qw),2*(qx*qz-qy*qw),2*(qy*qz+qx*qw),1-2*(qx*qx+qy*qy)]}
function prepAide61(){const B=MESH.B,nv=MESH.nv,V=[],W=[],sq0=squelette(CH.thumb,REPOS),F0=sq0.F[0],P0=sq0.P[0],PI=squelette(CH.index,REPOS).P[0];for(let v=0;v<nv;v++){let wt=0,autre=0;for(let s=0;s<2;s++){const f=B.ch[v*2+s];if(f===4)wt+=B.w[v*2+s];else if(f>=0)autre+=B.w[v*2+s]}const wp=B.wp[v];if(autre>1e-4||wt<=1e-4||wp<=1e-4)continue;let wa=N61.aideK*(N61.aideP?4*wp*wt:2*Math.min(wp,wt));
  // N61.aideFace : 1 = seulement la face palmaire du métacarpien du pouce (fondu sur ±N61.aideH px autour du plan du métacarpien)
  if(N61.aideFace){const d=(MESH.anc[v*3]-P0[0])*F0.dor[0]+(MESH.anc[v*3+1]-P0[1])*F0.dor[1]+(MESH.anc[v*3+2]-P0[2])*F0.dor[2];wa*=Math.min(1,Math.max(0,.5-d/(2*N61.aideH)))}
  // N61.aideG = [g0, g1] en fractions de LMAIN : garde de la commissure pouce-index, l'aide s'efface près de la MCP de l'index (0 à g0, plein à g1)
  if(N61.aideG){const dx=MESH.anc[v*3]-PI[0],dy=MESH.anc[v*3+1]-PI[1],dz=MESH.anc[v*3+2]-PI[2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)/(HY(CH.middle.J[0][0]-W0[0],CH.middle.J[0][1]-W0[1])+CH.middle.L[0]+CH.middle.L[1]+CH.middle.L[2]),g=Math.min(1,Math.max(0,(d-N61.aideG[0])/(N61.aideG[1]-N61.aideG[0])));wa*=g*g*(3-2*g)}
  if(wa<1e-4)continue;V.push(v);W.push(wa,wp,wt)}
 OA61.thenar={maitre:"thumb",os:0,fraction:N61.aideA,V:Uint32Array.from(V),W:Float32Array.from(W),nv,k:N61.aideK,cle:N61.aideK+"|"+N61.aideP+"|"+N61.aideFace+"|"+N61.aideH+"|"+N61.aideG,F0};OA61.idx=new Int32Array(nv).fill(-1);for(let i=0;i<V.length;i++)OA61.idx[V[i]]=i}
function aideMat(sq){if(!OA61.thenar||OA61.thenar.nv!==MESH.nv||OA61.thenar.cle!==N61.aideK+"|"+N61.aideP+"|"+N61.aideFace+"|"+N61.aideH+"|"+N61.aideG)prepAide61();
 // N61.aideC = [fraction abduction (yaw), fraction antépulsion (pitch), fraction rotation propre (roll)] : l'os d'aide suit chaque composante de la base du pouce séparément
 if(N61.aideC){const an=sq.an,C=N61.aideC,a2={yaw:[an.yaw[0]*C[0],0,0],pitch:[an.pitch[0]*C[1],0,0],roll:[(an.roll?an.roll[0]:0)*C[2],0,0]};return rotPart(squelette(CH.thumb,a2).F[0],OA61.thenar.F0,1)}
 // N61.aideY = [y0, y1] en degrés (abduction du métacarpien, négative = vers le bord cubital) : l'aide s'efface quand le pouce traverse la paume vers les doigts cubitaux,
 // car sa première phalange se pose alors sur l'éminence (correctif dépendant de l'angle, défini sur l'articulation, pas sur une configuration)
 OA61.g=1;
 // N61.aideT = [t0, t1] degrés : l'influence de l'aide croît avec l'amplitude réelle de la rotation du métacarpien (nulle sous t0, pleine au-delà de t1)
 if(N61.aideT){const M0=rotPart(sq.F[0],OA61.thenar.F0,1),th=Math.acos(Math.max(-1,Math.min(1,(M0[0]+M0[4]+M0[8]-1)/2)))*180/Math.PI,g=Math.min(1,Math.max(0,(th-N61.aideT[0])/(N61.aideT[1]-N61.aideT[0])));OA61.g*=g*g*(3-2*g)}
 if(N61.aideY){const y=sq.an.yaw[0]*180/Math.PI,g=Math.min(1,Math.max(0,(y-N61.aideY[1])/(N61.aideY[0]-N61.aideY[1])));OA61.g*=g*g*(3-2*g)}
 return rotPart(sq.F[0],OA61.thenar.F0,N61.aideA)}
// applique l'aide à un sommet : x0 = position de repos, T = position portée par le pouce, renvoie la position finale dans DA
const DA=[0,0,0];
function aideSommet(M,P0,R,v3,wp,wt,wa,Tx,Ty,Tz){wa*=OA61.g;const rx=R[v3]-P0[0],ry=R[v3+1]-P0[1],rz=R[v3+2]-P0[2],ax=P0[0]+M[0]*rx+M[1]*ry+M[2]*rz,ay=P0[1]+M[3]*rx+M[4]*ry+M[5]*rz,az=P0[2]+M[6]*rx+M[7]*ry+M[8]*rz,a=wp-wa/2,b=wt-wa/2;
 DA[0]=a*R[v3]+b*Tx+wa*ax;DA[1]=a*R[v3+1]+b*Ty+wa*ay;DA[2]=a*R[v3+2]+b*Tz+wa*az}
// passe sur la peau : la position linéaire calculée par deforme vaut wp·R + wt·T, d'où T = (x − wp·R) / wt
function aide61(out,sqs){if(!sqs||!sqs.thumb)return;const t0=performance.now(),M=aideMat(sqs.thumb),O=OA61.thenar,R=MESH.anc,P0=sqs.thumb.P[0];
 for(let i=0;i<O.V.length;i++){const v=O.V[i],v3=v*3,wa=O.W[i*3],wp=O.W[i*3+1],wt=O.W[i*3+2],Tx=(out[v3]-wp*R[v3])/wt,Ty=(out[v3+1]-wp*R[v3+1])/wt,Tz=(out[v3+2]-wp*R[v3+2])/wt;aideSommet(M,P0,R,v3,wp,wt,wa,Tx,Ty,Tz);out[v3]=DA[0];out[v3+1]=DA[1];out[v3+2]=DA[2]}
 N61.aide_n++;N61.aide_ms+=performance.now()-t0}
function penAutres(E,A,ch){""")
# la peau : l'aide s'applique juste après les attaches, avant la relaxation
rep("if(OPT.n61&&(N61.pli&1))pli61(out);", "if(OPT.n61&&N61.aide)aide61(out,sqs);if(OPT.n61&&(N61.pli&1))pli61(out);")
# le volume de contact thénar mobile utilise la même peau (compatibilité du modèle de contact)
rep("for(let iv=0;iv<T.V.length;iv+=N61.thPas){const v=T.V[iv],wp=B.wp[v];let x=R[v*3]*wp,y=R[v*3+1]*wp,z=R[v*3+2]*wp;for(let s=0;s<2;s++){const f=B.ch[v*2+s];if(f<0)continue;const w=B.w[v*2+s];if(f===4){pointDoigt(ch,T.tab,pl,B.u[v*2+s],B.l[v*2+s],B.h[v*2+s]);x+=DP[0]*w;y+=DP[1]*w;z+=DP[2]*w}else{x+=R[v*3]*w;y+=R[v*3+1]*w;z+=R[v*3+2]*w}}",
    "const AM=OPT.n61&&N61.aide?aideMat(sq):null;for(let iv=0;iv<T.V.length;iv+=N61.thPas){const v=T.V[iv],wp=B.wp[v];let x=R[v*3]*wp,y=R[v*3+1]*wp,z=R[v*3+2]*wp,wt=0,Tx=0,Ty=0,Tz=0;for(let s=0;s<2;s++){const f=B.ch[v*2+s];if(f<0)continue;const w=B.w[v*2+s];if(f===4){pointDoigt(ch,T.tab,pl,B.u[v*2+s],B.l[v*2+s],B.h[v*2+s]);x+=DP[0]*w;y+=DP[1]*w;z+=DP[2]*w;wt+=w;Tx+=DP[0]*w;Ty+=DP[1]*w;Tz+=DP[2]*w}else{x+=R[v*3]*w;y+=R[v*3+1]*w;z+=R[v*3+2]*w}}if(AM&&wt>1e-4&&wp>1e-4&&OA61.idx[v]>=0){const wa=OA61.thenar.W[OA61.idx[v]*3];aideSommet(AM,sq.P[0],R,v*3,wp,wt,wa,Tx/wt,Ty/wt,Tz/wt);x=DA[0];y=DA[1];z=DA[2]}")
rep("window.__main={N61,", "window.__main={OA61,N61,")

# ===== RÈGLE 14 · OS D'AIDE SUR LE CHEMIN CARTE GRAPHIQUE (étape 5) =====
# La carte graphique calcule les attaches LINÉAIRES (inchangées) ; le processeur ajoute, pour les sommets de l'os d'aide, le décalage (aide − linéaire)
# dans le tampon de correctifs déjà existant (un décalage par sommet). La relaxation locale et l'appui sur la paume partent de la position avec aide,
# exactement comme sur le chemin processeur. Limite : relaxation par la carte graphique (OPT.relg, expérimentale, éteinte) non prise en charge.
rep("function correctifsGPU(m,bouge){const G=m.G,", "function correctifsGPU(m,bouge){const AG=OPT.n61&&N61.aide&&(bouge&16)&&m.sq&&m.sq.thumb?aideMat(m.sq.thumb):null,G=m.G,")
rep("att[o]=x;att[o+1]=y;att[o+2]=z;out[o]=x;out[o+1]=y;out[o+2]=z};",
    "att[o]=x;att[o+1]=y;att[o+2]=z;const ia=AG?OA61.idx[v]:-1;if(ia>=0){const W=OA61.thenar.W,wa=W[ia*3],wp2=W[ia*3+1],wt=W[ia*3+2];aideSommet(AG,m.sq.thumb.P[0],R,o,wp2,wt,wa,(x-wp2*R[o])/wt,(y-wp2*R[o+1])/wt,(z-wp2*R[o+2])/wt);out[o]=DA[0];out[o+1]=DA[1];out[o+2]=DA[2]}else{out[o]=x;out[o+1]=y;out[o+2]=z}};")
rep("if(rel[v]!==st||RG)S.push(v);NCG.appui++", "if(rel[v]!==st||RG)S.push(v);if(G.ap)G.ap[v]=st;NCG.appui++")
rep("G.envoiDelta=S.length>0||avant>0;TD.relax+=c1-c0;",
    "if(AG&&!RG){const t0=performance.now(),O=OA61.thenar;if(!G.ap||G.ap.length!==MESH.nv)G.ap=new Uint32Array(MESH.nv);for(let i=0;i<O.V.length;i++){const v=O.V[i],o=v*3;attache(v);if(rel[v]===st||G.ap[v]===st)continue;D[o]=out[o]-att[o];D[o+1]=out[o+1]-att[o+1];D[o+2]=out[o+2]-att[o+2];S.push(v)}N61.aide_n++;N61.aide_ms+=performance.now()-t0}G.envoiDelta=S.length>0||avant>0;TD.relax+=c1-c0;")

# ===== RÈGLE 15 · COUPLAGE BIOMÉCANIQUE DE LA TRAPÉZO-MÉTACARPIENNE (étape 6, option N61.cmc = pente, éteinte à 0) =====
# Le métacarpien du pouce ne traverse pas la paume vers les doigts cubitaux en restant dans son plan : au-delà d'une adduction N61.cmcY (degrés),
# chaque degré d'adduction supplémentaire s'accompagne de N61.cmc degré d'antépulsion (il passe devant la paume ; entrée douce e²/(e+10)).
# Rien n'est limité : l'adduction demandée est entièrement conservée, seule la trajectoire du métacarpien change. Règle articulaire (toute pose, toute animation).
rep("function angles(nom,p,av){if(nom===\"thumb\"){", "function angles(nom,p,av){if(nom===\"thumb\"&&OPT.n61&&N61.cmc>0){const r=angles0(nom,p,av),y=r.yaw[0]*180/Math.PI,ex=N61.cmcY-y;if(ex>0)r.pitch[0]+=N61.cmc*ex*ex/(ex+10)*Math.PI/180;return r}return angles0(nom,p,av)}\nfunction angles0(nom,p,av){if(nom===\"thumb\"){")

# ===== RÈGLE 16 · TEST SUR APPAREIL N.61 (étape 6) : candidat sans / avec os d'aide, GPU / CPU, deux et huit mains (n61_ui.js, dérivé du protocole N.60) =====
rep(" Object.assign(window.__main,{test58,", open(R + "n61_travail/n61_ui.js", encoding="utf-8").read() + " Object.assign(window.__main,{test58,")
rep('<button id="b60">', '<button id="b61">N.61 : sans / avec os d\'aide thénar sur cet appareil (environ 3 minutes)</button> <button id="b60">')

# ===== RÈGLE 17 · description de la page pour l'artifact (balise claude:search) =====
rep("<title>Quest · Banc N.61 : main, région MCP et contacts</title>", "<title>Quest · Banc N.61 : main, région MCP et contacts</title>\n<meta name=\"claude:search\" content=\"Banc d'essai d'une main 2D articulée rendue en volume : quinze os, peau continue, contacts entre doigts, pouce et paume. On choisit une configuration (poing, pinces, prises d'équipements), on tourne la main et on lance un test de performances sur l'appareil. Outil de mise au point d'un squelette d'animation.\">")
