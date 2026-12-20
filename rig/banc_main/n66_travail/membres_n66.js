// BANC N.63 : MEMBRES SUPÉRIEURS COMBINÉS (expérimental, indépendant du moteur AAE ; rien n'est écrit dans rig/src).
// Assemble dans une seule page : deux bras + coudes + avant-bras du banc N.62 (candidat C1 + C3 + C4 + C6 + butée C7) et deux mains du banc N.61
// (référence expérimentale provisoire « étape 6 + contrainte », reference_N61.json). Aucune pièce n'est modifiée dans son banc d'origine.
// REPÈRES
//  - coude (N.62), repère LOCAL bras tendu : x le long de l'os (épaule 0, coude L1, poignet L1+L2), y antérieur, z latéral (vers la caméra pour le bras proche) ; unité = px P00.
//  - main (N.61), repère du découpage S06e (px du découpage = 5,12 px P00 ; cadre_rig [440,545]) : poignet W0, axe de l'avant-bras AX, dos de la main = +z (vérifié : la flexion des doigts va vers −z).
//  - POSE DE LA MAIN SUR LES OS (comme N.44) : u (le long de AX, depuis W0) → x = L1+L2+u/5,12 ; l (perpendiculaire, côté pouce +) → y (antérieur : pouce en avant en position neutre) ; z → z.
//    Le dessin S06e place son poignet à 14 px et 9° de celui du moteur : on pose la main sur l'OS du poignet, on ne déplace aucun pivot, on n'allonge aucun os.
//  - monde : écran P00 (X droite, Y bas, Z vers la caméra). Le personnage regarde vers la gauche. Le bras éloigné est le MIROIR du bras proche (z → −z), décalé de la largeur d'épaules.
// RACCORD AVANT-BRAS / MAIN : la main N.61 porte presque tout un avant-bras (dessin S06e), 40 % plus fin que celui du coude (dessin arm.png de P00 : défaut connu depuis N.44).
//  On garde l'avant-bras du coude jusqu'à xCut (40 px au-dessus du poignet) et la main N.61 à partir de xCut ; dans la bande [xCut, xW] la section de la main est AJUSTÉE
//  (homothétie par direction autour du centre de section) pour coïncider avec celle du coude à xCut, puis revient à sa forme propre au poignet. Hypothèse du banc, documentée.
// PRONOSUPINATION : la main est portée par le radius ; elle tourne de p en entier autour de l'axe anatomique C4 ; dans la bande de raccord, la part de torsion passe
//  de celle de la peau du coude à xCut (même formule que C4, par direction) à 1 au poignet : la couture tourne exactement comme la peau qu'elle prolonge. forearm.rot de N.61 = 0.
"use strict";
(function(){
const K=window.__coude,N=K.N62,A=K.ANAT,D2R=Math.PI/180,SC=5.12;
const REF61={OPT:{rapide:true,resolveur:true,cx:true,n60:true,n61:true,gpu:false},N61:{th:true,thLazy:true,thPas:2,aide:true,aideP:1,aideA:.35,aideY:[-40,-65],aideT:[10,40],base:true}};
const C62={poidsAnat:true,contactPli:true,axePS:true,muscles:true,butee:true,pointe:false,pliArc:false};
const B={cell:4.5,morpho:"athletique",epaules:240,uCut:-40,uW:-10,recouvre:2,entree:8,retrait:.97,hyp:{scapula:20},couture:true,ecartC:2,soude:true,nette:true,ancre:true,ortho:true,secArm:false,capMo:64};
window.B63=B;
const T63={coude:0,main:0,raccord:0,monde:0,normales:0,rendu:0,prises:0,n:0};
// ---------- préparation ----------
let ARM=null,HAND=null;
function prepareCoude(){const t0=performance.now();K.appliqueMorpho(B.morpho);K.prepareStations();K.preparePrims();K.resetV0();K.prepareMaillage(B.cell);Object.assign(N,C62);N.reprepare();if(N.apresMorpho)N.apresMorpho();
 const M=K.MESH,L=A.L1+A.L2,xC=L+B.uCut,keep=[];for(let t=0;t<M.I.length;t+=3){let ok=true;for(let k=0;k<3;k++)if(M.P[M.I[t+k]*3]>xC+B.recouvre)ok=false;if(ok)keep.push(M.I[t],M.I[t+1],M.I[t+2])}
 ARM={IA:Uint32Array.from(keep),nv:M.nv,loc:[new Float32Array(M.nv*3),new Float32Array(M.nv*3)],xC,ms:performance.now()-t0};prepPS();return ARM}
// axe anatomique C4 (même définition que coude_n62_correctifs.js, prepPS)
let AXPS=null;function prepPS(){const L1=A.L1,L2=A.L2,iA=K.st(L1+10),iB=K.st(L1+L2-6);const a=[L1+10,K.TC[iA]+.30*K.TH[iA],.35*K.TH[iA]*K.TR[iA]],b=[L1+L2-6,K.TC[iB]-.55*K.TH[iB],0],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d);AXPS={a,u:d.map(c=>c/l)}}
function S_C4(x,y,z){const L1=A.L1,L2=A.L2,u=Math.max(0,Math.min(1,(x-L1)/L2));if(!N.axePS)return u;const i=K.st(x),yy=y-K.TC[i],th=Math.atan2(yy,z)*180/Math.PI;let da=Math.abs(th-N.psUlna);if(da>180)da=360-da;const t=Math.max(0,Math.min(1,(da-N.psA0)/N.psA1));return u*(N.psUlnaFixe?N.psPlancher+(1-N.psPlancher)*t*t*(3-2*t):1)}
// main : passage repère du découpage → repère local du coude (sans raccord)
function versCoude(x,y,z,o,out){const dx=x-W0[0],dy=y-W0[1],u=dx*AX[0]+dy*AX[1],l=-dx*AX[1]+dy*AX[0];out[o]=A.L1+A.L2+u/SC;out[o+1]=l/SC;out[o+2]=z/SC}
function poseMain(m,cfg,wf,wd){const j=cfg.indexOf("@");if(j>0){const [a,b]=cfg.slice(0,j).split(">"),k=+cfg.slice(j+1),A0=CONFIG[a]||{},B0=CONFIG[b]||{};m.pose=Object.assign({},DEF);for(const q in DEF)m.pose[q]=(A0[q]||0)*(1-k)+(B0[q]||0)*k;if(B0.barre!==undefined||A0.barre!==undefined)m.pose.barre=k>=.999?(B0.barre||0):(A0.barre||0)}else m.pose=Object.assign({},DEF,CONFIG[cfg]||{});m.pose["wrist.flex"]=wf||0;m.pose["wrist.dev"]=wd||0;m.pose["forearm.rot"]=0;m.maj()}
// N.67 (A5) : données de la main nécessaires au Worker (main ouverte au repos, indices, repère du poignet) ; calculées une fois sur une main dédiée (n'altère pas les mains affichées)
let DMW=null;function donneesMainsW(){if(DMW)return DMW;Object.assign(OPT,REF61.OPT);Object.assign(N61,REF61.N61);const m=Main([520,0]);poseMain(m,"Main ouverte",0,0);DMW={MP:Float32Array.from(m.M.pos),I:Uint32Array.from(MESH.I),nv:MESH.nv,W0:[W0[0],W0[1]],AX:[AX[0],AX[1]],src:[prepareMains,prepCouture,boucles,anneauBras,S_C4,versCoude].map(f=>f.toString()).join("\n")};return DMW}
function prepareMains(){const t0=performance.now();Object.assign(OPT,REF61.OPT);Object.assign(N61,REF61.N61);if(MAINS.length<2)MAINS.push(Main([520,0]));const m=MAINS[0];poseMain(m,"Main ouverte",0,0);
 const T66=[performance.now()];const nv=MESH.nv,R=new Float32Array(nv*3);for(let v=0;v<nv;v++)versCoude(m.M.pos[v*3],m.M.pos[v*3+1],m.M.pos[v*3+2],v*3,R);
 const L=A.L1+A.L2,xC=L+B.uCut,xW=L+B.uW,keep=[];const xR=B.couture?anneauBras().x:null,xMin=B.couture?xR+B.ecartC:xC-B.entree;for(let t=0;t<MESH.I.length;t+=3){let ok=true;for(let k=0;k<3;k++)if(R[MESH.I[t+k]*3]<xMin)ok=false;if(ok)keep.push(MESH.I[t],MESH.I[t+1],MESH.I[t+2])} // la main entre de 8 px sous la peau du coude (rentrée de 3 %) : pas de fente ni de scintillement à la couture
 T66.push(performance.now()); // sections à xCut : coude (peau au repos) et main (posée sur l'os), rayon par direction (48 secteurs) autour de leur centre
 const NB=48,sect=(P,n,x0,cy,cz,tol)=>{const r=new Float32Array(NB);for(let v=0;v<n;v++){if(Math.abs(P[v*3]-x0)>tol)continue;const y=P[v*3+1]-cy,z=P[v*3+2]-cz,k=Math.floor(((Math.atan2(y,z)+Math.PI)/(2*Math.PI))*NB)%NB,d=Math.hypot(y,z);if(d>r[k])r[k]=d}
  for(let it=0;it<3;it++)for(let k=0;k<NB;k++)if(!r[k])r[k]=Math.max(r[(k+1)%NB],r[(k+NB-1)%NB]);return r};
 const xM=B.couture&&B.ancre?xR:xC,xS=B.couture&&B.ancre?xMin:xC; // couture : section du bras prise sur son dernier anneau, section de la main prise à son bord
 const MA=K.MESH,cA=[K.TC[K.st(xM)],0];let sy=0,sz=0,c=0;for(let v=0;v<nv;v++)if(Math.abs(R[v*3]-xS)<1.5){sy+=R[v*3+1];sz+=R[v*3+2];c++}const cH=[sy/c,sz/c];
 const rA=sect(MA.P,MA.nv,xM,cA[0],cA[1],B.couture?.8:Math.max(1.6,B.cell*.6)),rH=sect(R,nv,xS,cH[0],cH[1],B.couture?2.5:1.5);
 const TAP=new Float32Array(nv*3),SH=new Float32Array(nv);const sec=(r,y,z)=>{const f=((Math.atan2(y,z)+Math.PI)/(2*Math.PI))*NB-.5,k=Math.floor(f),t=f-k;return r[(k+NB)%NB]*(1-t)+r[(k+1+NB)%NB]*t};
 // N.65 (B.secArm) : l'avant-bras porté par la main prend, station par station, la section du modèle de l'avant-bras du coude (P00, suit la morphologie)
 // jusqu'au début de la zone souple du poignet, puis revient à la section propre de la main au poignet (où les deux dessins concordent à ±10 %)
 T66.push(performance.now());let STA=null;if(B.couture&&B.secArm){STA={};const x1=Math.ceil(L),tolA=Math.max(1.6,B.cell*.6);
  // N.66 : mêmes calculs, mais chaque station ne parcourt que les sommets proches (seaux par x entier, indices remis dans l'ordre croissant : sommes identiques au bit près)
  const xlo=Math.floor(xS)-1-Math.ceil(tolA)-2,seau=(P,n)=>{const S=new Map();for(let v=0;v<n;v++){const x=P[v*3];if(x<xlo-2||x>x1+Math.ceil(tolA)+2)continue;const k=Math.floor(x);let a=S.get(k);if(!a)S.set(k,a=[]);a.push(v)}return S},
   proches=(S,x0,tol)=>{const L2=[];for(let k=Math.floor(x0-tol)-1;k<=Math.floor(x0+tol)+1;k++){const a=S.get(k);if(a)for(const v of a)L2.push(v)}return L2.sort((a,b)=>a-b)},
   sectL=(P,Lv,x0,cy,cz,tol)=>{const r=new Float32Array(NB);for(const v of Lv){if(Math.abs(P[v*3]-x0)>tol)continue;const y=P[v*3+1]-cy,z=P[v*3+2]-cz,k=Math.floor(((Math.atan2(y,z)+Math.PI)/(2*Math.PI))*NB)%NB,d=Math.hypot(y,z);if(d>r[k])r[k]=d}
    for(let it=0;it<3;it++)for(let k=0;k<NB;k++)if(!r[k])r[k]=Math.max(r[(k+1)%NB],r[(k+NB-1)%NB]);return r},SR=seau(R,nv),SA=seau(MA.P,MA.nv);
  for(let xi=Math.floor(xS)-1;xi<=x1;xi++){const ca=[K.TC[K.st(Math.min(xi,L-.01))],0];let sy=0,sz=0,c=0;const LH=proches(SR,xi,1.5);for(const v of LH)if(Math.abs(R[v*3]-xi)<1.5){sy+=R[v*3+1];sz+=R[v*3+2];c++}if(!c)continue;const ch=[sy/c,sz/c],xa=Math.min(xi,L-.5);STA[xi]={ca,ch,rA:sectL(MA.P,proches(SA,xa,tolA),xa,ca[0],ca[1],tolA),rH:sectL(R,LH,xi,ch[0],ch[1],1.5)}}}
 T66.push(performance.now());const xZ=L-130/5.12,xF=L-3;
 for(let v=0;v<nv;v++){const x=R[v*3],y=R[v*3+1],z=R[v*3+2];let ty=y,tz=z;if(STA&&x<xF){const xi=Math.round(x),st=STA[xi]||STA[xi-1]||STA[xi+1];if(st){const tb=Math.max(0,Math.min(1,(x-xZ)/(xF-xZ))),sb=tb*tb*(3-2*tb),yy=y-st.ch[0],zz=z-st.ch[1],k=sec(st.rA,yy,zz)/Math.max(1e-3,sec(st.rH,yy,zz)),my=st.ca[0]+yy*k,mz=st.ca[1]+zz*k;ty=my+(y-my)*sb;tz=mz+(z-mz)*sb}const t=Math.max(0,Math.min(1,(x-xS)/(xW-xS))),s=t*t*(3-2*t);SH[v]=S_C4(xC,ty,tz)+(1-S_C4(xC,ty,tz))*s}else if(x<xW){const t=Math.max(0,Math.min(1,(x-xS)/(xW-xS))),s=t*t*(3-2*t),yy=y-cH[0],zz=z-cH[1],ret=B.couture?1:x<xC?B.retrait+(1-B.retrait)*Math.max(0,1-(xC-x)/B.entree)*0:(x<xC+B.recouvre+1?B.retrait+(1-B.retrait)*(x-xC)/(B.recouvre+1):1),k=ret*sec(rA,yy,zz)/Math.max(1e-3,sec(rH,yy,zz)),my=cA[0]+yy*k,mz=cA[1]+zz*k;ty=my+(y-my)*s;tz=mz+(z-mz)*s;
   SH[v]=S_C4(xC,ty,tz)+(1-S_C4(xC,ty,tz))*s}else SH[v]=1;TAP[v*3]=0;TAP[v*3+1]=ty-y;TAP[v*3+2]=tz-z}
 T66.push(performance.now());HAND={IH:Uint32Array.from(keep),R,TAP,SH,nv,xC,xW,rA,rH,cA,cH,loc:[new Float32Array(nv*3),new Float32Array(nv*3)],ms:performance.now()-t0};HAND.cout=B.couture?prepCouture(xR,cA):null;T66.push(performance.now());HAND.ms=performance.now()-t0;HAND.t66={pose:T66[0]-t0,versCoude_coupe:T66[1]-T66[0],sections:T66[2]-T66[1],stations:T66[3]-T66[2],forme:T66[4]-T66[3],couture:T66[5]-T66[4]};return HAND}
// ---------- COUTURE UNIQUE DU POIGNET (N.64, option B.couture) ----------
// Une seule peau : le bras s'arrête sur son dernier anneau de sommets (x = xR), la main commence ecartC px plus loin (sans rentrée sous la peau),
// et une bande de triangles relie EXACTEMENT les sommets du bord du bras à ceux du bord de la main (sommets partagés : ni superposition, ni fente, ni rebord).
// Les normales de la bande sont celles des deux peaux à leurs bords (calculées sur leurs propres triangles voisins) : l'éclairage passe de l'une à l'autre sans arête.
function boucles(I){const E=new Map();for(let t=0;t<I.length;t+=3)for(let k=0;k<3;k++){const a=I[t+k],b=I[t+(k+1)%3],key=a<b?a*1048576+b:b*1048576+a; /* N.66 : clé numérique au lieu de texte (même ordre d'insertion, même résultat) */const e=E.get(key);if(e)e.n++;else E.set(key,{n:1,a,b})}
 const nx=new Map();for(const e of E.values())if(e.n===1)nx.set(e.a,e.b);const vu=new Set(),L=[];for(const s of nx.keys()){if(vu.has(s))continue;const l=[];let v=s;while(v!==undefined&&!vu.has(v)){vu.add(v);l.push(v);v=nx.get(v)}L.push(l)}return L}
function anneauBras(){const P=K.MESH.P,L=boucles(ARM.IA);let best=null,bx=-1e9;for(const l of L){let x=0;for(const v of l)x+=P[v*3];x/=l.length;if(x>bx){bx=x;best=l}}let mx=-1e9;for(const v of best)mx=Math.max(mx,P[v*3]);return {l:best,x:mx}}
function prepCouture(xR,cA){const P=K.MESH.P,R=HAND.R,TP=HAND.TAP,ann=anneauBras().l;let lH=null,bx=1e9;
 // N.67 (A5) : le bord de la main à la couture est cherché parmi les seuls triangles proches de la coupe (x < xR + 40) ; les bords artificiels créés par ce tri
 // sont plus loin en x et ne sont donc jamais retenus (on garde la boucle de x moyen minimal, comme avant) ; résultat contrôlé identique sur PC
 const IHp=[];{const I=HAND.IH,lim=xR+40;for(let t=0;t<I.length;t+=3){if(R[I[t]*3]<lim||R[I[t+1]*3]<lim||R[I[t+2]*3]<lim)IHp.push(I[t],I[t+1],I[t+2])}}
 for(const l of boucles(O64.bordComplet?HAND.IH:IHp)){let x=0;for(const v of l)x+=R[v*3];x/=l.length;if(x<bx){bx=x;lH=l}}
 // bord de la main ramené au repos sur la station x0 = xR + ecartC (bord net, bande de largeur régulière) ; seul le décalage en x de ces sommets change
 const x0=xR+B.ecartC;if(B.nette)for(const v of lH)TP[v*3]=x0-R[v*3];
 const ang=(y,z)=>Math.atan2(y-cA[0],z-cA[1]);const tri=(l,f)=>{const a=l.map(f);let s=0;for(let k=0;k<a.length;k++){let d=a[(k+1)%a.length]-a[k];if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;s+=d}return s<0?l.slice().reverse():l};
 const fA=v=>ang(P[v*3+1],P[v*3+2]),fH=v=>ang(R[v*3+1]+TP[v*3+1],R[v*3+2]+TP[v*3+2]);const A0=tri(ann,fA),H0=tri(lH,fH);
 const rot=(l,f)=>{let k0=0,m=1e9;l.forEach((v,k)=>{const a=f(v);if(a<m){m=a;k0=k}});return l.slice(k0).concat(l.slice(0,k0))};const Aa=rot(A0,fA),Hh=rot(H0,fH);
 const nA=Aa.length,nH=Hh.length,I=[];let i=0,j=0;const un=a=>a<0?a+2*Math.PI:a,tA=k=>un(fA(Aa[k%nA]))+(k>=nA?2*Math.PI:0)-(un(fA(Aa[0]))),tH=k=>un(fH(Hh[k%nH]))+(k>=nH?2*Math.PI:0)-(un(fH(Hh[0])));
 const tAu=k=>{let a=un(fA(Aa[k%nA]))-un(fA(Aa[0]));if(a<0)a+=2*Math.PI;if(k>=nA)a+=2*Math.PI;return a},tHu=k=>{let a=un(fH(Hh[k%nH]))-un(fH(Hh[0]));if(a<0)a+=2*Math.PI;if(k>=nH)a+=2*Math.PI;return a};
 const d0=un(fH(Hh[0]))-un(fA(Aa[0])); // décalage d'origine entre les deux boucles
 while(i<nA||j<nH){const aN=i<nA?tAu(i+1):1e9,hN=j<nH?tHu(j+1)+d0:1e9;if(aN<=hN){I.push(i%nA,(i+1)%nA,nA+j%nH);i++}else{I.push(i%nA,nA+(j+1)%nH,nA+j%nH);j++}}
 // orientation : normale de chaque triangle vers l'extérieur (au repos)
 const V=Aa.map(v=>[P[v*3],P[v*3+1],P[v*3+2]]).concat(Hh.map(v=>[R[v*3]+TP[v*3],R[v*3+1]+TP[v*3+1],R[v*3+2]+TP[v*3+2]]));let inv=0;
 for(let t=0;t<I.length;t+=3){const a=V[I[t]],b=V[I[t+1]],c=V[I[t+2]],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],w=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],m=[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3-cA[0],(a[2]+b[2]+c[2])/3-cA[1]];if(n[1]*m[1]+n[2]*m[2]<0){const q=I[t+1];I[t+1]=I[t+2];I[t+2]=q;inv++}}
 // triangles voisins (pour les normales des bords, mêmes triangles que les maillages complets)
 const sA=new Set(Aa),sH=new Set(Hh),TA=[],TH=[];for(let t=0;t<ARM.IA.length;t+=3)if(sA.has(ARM.IA[t])||sA.has(ARM.IA[t+1])||sA.has(ARM.IA[t+2]))TA.push(ARM.IA[t],ARM.IA[t+1],ARM.IA[t+2]);for(let t=0;t<HAND.IH.length;t+=3)if(sH.has(HAND.IH[t])||sH.has(HAND.IH[t+1])||sH.has(HAND.IH[t+2]))TH.push(HAND.IH[t],HAND.IH[t+1],HAND.IH[t+2]);
 const vH=[...new Set(TH)],posA=new Map(Aa.map((v,k)=>[v,k])),posH=new Map(Hh.map((v,k)=>[v,k]));return {posA,posH,A:Uint32Array.from(Aa),H:Uint32Array.from(Hh),I:Uint32Array.from(I),n:nA+nH,TA:Uint32Array.from(TA),TH:Uint32Array.from(TH),vH:Uint32Array.from(vH),xR,inversees:inv}}
// ---------- déformation d'un côté (repère local du coude) ----------
function rotAxe(x,y,z,ang,out,o){if(N.axePS){const {a,u}=AXPS,px=x-a[0],py=y-a[1],pz=z-a[2],c=Math.cos(ang),s=Math.sin(ang),dt=(px*u[0]+py*u[1]+pz*u[2])*(1-c),cx=u[1]*pz-u[2]*py,cy=u[2]*px-u[0]*pz,cz=u[0]*py-u[1]*px;out[o]=a[0]+px*c+cx*s+u[0]*dt;out[o+1]=a[1]+py*c+cy*s+u[1]*dt;out[o+2]=a[2]+pz*c+cz*s+u[2]*dt}else{const c=Math.cos(ang),s=Math.sin(ang);out[o]=x;out[o+1]=y*c-z*s;out[o+2]=y*s+z*c}}
function flexion(out,o,f){const cf=Math.cos(f*D2R),sf=Math.sin(f*D2R),dx=out[o]-A.L1,y=out[o+1];out[o]=A.L1+dx*cf-y*sf;out[o+1]=dx*sf+y*cf}
// point du repère de la main (après poignet, sans torsion) → local du coude déformé (main entière : torsion complète, flexion rigide)
function pointMain(x,y,z,pose,out,o){versCoude(x,y,z,o,out);rotAxe(out[o],out[o+1],out[o+2],-pose.p*D2R,out,o);flexion(out,o,pose.f)}
// N.64 : options d'architecture (toutes éteintes = N.63 à l'identique). Chacune se mesure seule.
//  cacheMain : la main N.61 ne refait résolveur + peau que si la pose des DOIGTS change (OPT.cache de N.61 : clé doigts / clé poignet).
//  sansSortieMain : la main ne calcule plus ses normales dans son propre repère et n'envoie plus ses tampons à SON WebGL (inutilisés par le banc combiné).
//  gpuMain : la main est envoyée une fois par changement de forme (repère local du coude, avant torsion) ; torsion par sommet, flexion, monde et miroir dans le programme de sommets.
//  gpuBras : le bras est envoyé dans son repère local (déformé) ; monde et miroir dans le programme de sommets ; normales calculées dans le repère local.
const O64={interp:false,bibMain:false,ouvreFerme:false,cuisson:false,trajPre:false,forcerMain:false,cacheMain:false,sansSortieMain:false,gpuMain:false,gpuPoignet:false,gpuBras:false,normBrasRegion:false,couleursFixes:false};window.O64=O64;
const HL={cle:["",""],loc:[null,null],ver:[0,0],dec:[null,null],mw:[null,null],cleP:["",""]};
// N.65 : CONTEXTES PAR PERSONNAGE. Partagé (immuable) : maillages, topologies, bande, régions, bibliothèque de formes, trajectoires (clés complètes).
// Propre à chaque personnage (dynamique) : état de la main par côté (HL), objets Main N.61 (pose et caches internes), zone A de la main (BD.pos / BD.nor), départs du solveur (PREC).
const STC={mainCalc:0,mainCache:0,bibHit:0,trajHit:0,trajMiss:0,invalid:0};const CTX=[];let CTXcur=0;
function sauveCtx(){return {pret:HL.pret||[false,false],cle:HL.cle,loc:HL.loc,ver:HL.ver,dec:HL.dec,mw:HL.mw,cleP:HL.cleP,mains:[MAINS[0],MAINS[1]],bd:BD,bdpos:BD?BD.pos:null,bdnor:BD?BD.nor:null}}
function chargeCtx(c){HL.pret=c.pret||[false,false];c.pret=HL.pret;HL.cle=c.cle;HL.loc=c.loc;HL.ver=c.ver;HL.dec=c.dec;HL.mw=c.mw;HL.cleP=c.cleP;MAINS[0]=c.mains[0];MAINS[1]=c.mains[1];const D=bandeOK();if(c.bd===D&&c.bdpos){D.pos=c.bdpos;D.nor=c.bdnor}else{D.pos=[new Float32Array(D.nv*3),new Float32Array(D.nv*3)];D.nor=[new Float32Array(D.nv*3),new Float32Array(D.nv*3)];c.bd=D;c.bdpos=D.pos;c.bdnor=D.nor;HL.cle=c.cle=["",""];STC.invalid++}}
function libereCtx(){for(let k=1;k<CTX.length;k++)CTX[k]=null;CTX.length=1;if(CTXcur!==0){CTX[CTXcur]=null}}
// N.66 : bascule de personnage AVEC son niveau. Le contexte du personnage quitté est sauvé AVANT l'échange de niveau (sinon ses clés de main étaient effacées
// et sa bande rattachée au niveau suivant : main recalculée à chaque image, mesuré 10-18 ms par personnage sur PC). Un changement de niveau du même personnage invalide sa bande (chargeCtx).
function basculePerso(k,nk){if(k===CTXcur&&(!nk||cleNiv(nk.cell,nk.morpho)===NIVcur))return;CTX[CTXcur]=sauveCtx();if(nk)activeNiveau(nk.cell,nk.morpho,true);if(!CTX[k]){const m=[Main([520,0]),Main([520,0])];CTX[k]={cle:["",""],loc:[null,null],ver:[0,0],dec:[null,null],mw:[null,null],cleP:["",""],mains:m,bd:null}}chargeCtx(CTX[k]);CTXcur=k}
function changePersoMembres(k){if(k===CTXcur)return;CTX[CTXcur]=sauveCtx();if(!CTX[k]){const m=[Main([520,0]),Main([520,0])];CTX[k]={cle:["",""],loc:[null,null],ver:[0,0],dec:[null,null],mw:[null,null],cleP:["",""],mains:m,bd:null}}chargeCtx(CTX[k]);CTXcur=k} // main dans le repère local du coude AVANT torsion (versCoude + raccord), par côté
// gpuMain, BANDE DE TORSION : dans la bande de raccord la torsion varie d'un sommet à l'autre ; tourner la normale du repos d'un angle par sommet donne jusqu'à 24° d'erreur (mesuré).
// On renumérote les sommets de la main : d'abord la zone A (sommets des triangles qui touchent la bande), dont les normales sont recalculées à chaque image sur le processeur
// (quelques milliers de sommets), puis le reste (normales du repos tournées par la carte graphique, exactes car la torsion y est uniforme). Envoi partiel : seulement la zone A.
let BD=null;function prepBande(){const nv=HAND.nv,I=HAND.IH,SH=HAND.SH,us=new Uint8Array(nv),P2=!!O64.gpuPoignet;for(const v of I)us[v]=1;const bd=new Uint8Array(nv),cl=new Uint8Array(nv),L=K.ANAT.L1+K.ANAT.L2;
 // gpuPoignet : classes 0 (avant la zone souple du poignet), 1 (main rigide au-delà), 2 (zone souple ou bande de torsion) ; un triangle dont les sommets ne sont pas tous de la même classe rigide est « non uniforme »
 for(let v=0;v<nv;v++){const w=P2?WZ((HAND.R[v*3]-L)*SC):1;cl[v]=SH[v]<0.999999||(w>0&&w<1)?2:(w>=1?1:0);if(us[v]&&(P2?cl[v]===2:SH[v]<0.999999))bd[v]=1}
 const A=new Uint8Array(nv);for(let t=0;t<I.length;t+=3){const a=I[t],b=I[t+1],c=I[t+2];if(bd[a]||bd[b]||bd[c]||(P2&&(cl[a]!==cl[b]||cl[a]!==cl[c]))){A[a]=A[b]=A[c]=1}}
 const TA=[],A2=new Uint8Array(nv);for(let t=0;t<I.length;t+=3)if(A[I[t]]||A[I[t+1]]||A[I[t+2]]){TA.push(I[t],I[t+1],I[t+2]);A2[I[t]]=A2[I[t+1]]=A2[I[t+2]]=1}
 const perm=[];for(let v=0;v<nv;v++)if(A[v])perm.push(v);const k0=perm.length;for(let v=0;v<nv;v++)if(!A[v])perm.push(v);const inv=new Uint32Array(nv);perm.forEach((o,n)=>inv[o]=n);
 const IHp=new Uint32Array(I.length);for(let k=0;k<I.length;k++)IHp[k]=inv[I[k]];const shp=new Float32Array(nv);for(let n=0;n<nv;n++){const o=perm[n];shp[n]=P2?(n<k0?3:cl[o]):SH[o]+(n<k0?2:0)}
 const L2=[];for(let v=0;v<nv;v++)if(A2[v])L2.push(v);
 BD={P2,cl,nv,I,k0,perm:Uint32Array.from(perm),inv,IHp,shp,TA:Uint32Array.from(TA),A,L2:Uint32Array.from(L2),tw:new Float32Array(nv*3),pos:[new Float32Array(nv*3),new Float32Array(nv*3)],nor:[new Float32Array(nv*3),new Float32Array(nv*3)],nb:bd.reduce((a,b)=>a+b,0)};return BD}
// N.66 : une bande par niveau ET par mode du poignet (P2), gardée dans le niveau : sans cela, deux personnages de niveaux différents (ou une voie TCi à côté d'une voie TP)
// reconstruisaient la bande à chaque échange (prepBande, ≈ 10 ms PC par personnage et par image, mesuré).
function bandeOK(){const p2=!!O64.gpuPoignet;if(!BD||BD.nv!==HAND.nv||BD.I!==HAND.IH||BD.P2!==p2){const e=NIVcur?NIV.get(NIVcur):null,alt=e&&e.BDs?e.BDs[p2]:null;if(alt&&alt.nv===HAND.nv&&alt.I===HAND.IH){BD=alt;STC.bandeReprise=(STC.bandeReprise||0)+1}else{prepBande();STC.bandeNeuve=(STC.bandeNeuve||0)+1}if(e){e.BDs=e.BDs||{};e.BDs[p2]=BD}}return BD}
// normales de la zone A, dans le repère local tordu (avant flexion), écrites en tête du tableau renuméroté
function normalesBande(i,pr){const D=bandeOK(),H=HL.loc[i],SH=HAND.SH,T=D.tw,L2=D.L2,TA=D.TA,A=D.A,N=D.nor[i],tmp=D.tmpN||(D.tmpN=new Float32Array(D.nv*3));
 for(let k=0;k<L2.length;k++){const v=L2[k],o=v*3;rotAxe(H[o],H[o+1],H[o+2],pr*SH[v],T,o);tmp[o]=tmp[o+1]=tmp[o+2]=0}
 for(let t=0;t<TA.length;t+=3){const a=TA[t]*3,b=TA[t+1]*3,c=TA[t+2]*3,ux=T[b]-T[a],uy=T[b+1]-T[a+1],uz=T[b+2]-T[a+2],vx=T[c]-T[a],vy=T[c+1]-T[a+1],vz=T[c+2]-T[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;tmp[a]+=nx;tmp[a+1]+=ny;tmp[a+2]+=nz;tmp[b]+=nx;tmp[b+1]+=ny;tmp[b+2]+=nz;tmp[c]+=nx;tmp[c+1]+=ny;tmp[c+2]+=nz}
 const P=D.perm;for(let n=0;n<D.k0;n++){const o=P[n]*3,l=Math.hypot(tmp[o],tmp[o+1],tmp[o+2])||1;N[n*3]=tmp[o]/l;N[n*3+1]=tmp[o+1]/l;N[n*3+2]=tmp[o+2]/l}}
// au changement de forme : positions renumérotées (avant torsion) + normales du repos pour la zone hors A
function formeBande(i){const D=bandeOK(),H=HL.loc[i],P=D.perm,nv=D.nv,Pp=D.pos[i],N=D.nor[i],I=HAND.IH,tmp=new Float32Array(nv*3);
 for(let n=0;n<nv;n++){const o=P[n]*3;Pp[n*3]=H[o];Pp[n*3+1]=H[o+1];Pp[n*3+2]=H[o+2]}
 for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=H[b]-H[a],uy=H[b+1]-H[a+1],uz=H[b+2]-H[a+2],vx=H[c]-H[a],vy=H[c+1]-H[a+1],vz=H[c+2]-H[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;tmp[a]+=nx;tmp[a+1]+=ny;tmp[a+2]+=nz;tmp[b]+=nx;tmp[b+1]+=ny;tmp[b+2]+=nz;tmp[c]+=nx;tmp[c+1]+=ny;tmp[c+2]+=nz}
 for(let n=D.k0;n<nv;n++){const o=P[n]*3,l=Math.hypot(tmp[o],tmp[o+1],tmp[o+2])||1;N[n*3]=tmp[o]/l;N[n*3+1]=tmp[o+1]/l;N[n*3+2]=tmp[o+2]/l}}
function versDecoupage(x,y,z){const u=(x-A.L1-A.L2)*SC,l=y*SC;return [W0[0]+u*AX[0]-l*AX[1],W0[1]+u*AX[1]+l*AX[0],z*SC]}
function affine4(P,Q){const d=k=>[P[k][0]-P[0][0],P[k][1]-P[0][1],P[k][2]-P[0][2]],e=k=>[Q[k][0]-Q[0][0],Q[k][1]-Q[0][1],Q[k][2]-Q[0][2]],D=[d(1),d(2),d(3)],E=[e(1),e(2),e(3)];
 const m=[[D[0][0],D[1][0],D[2][0]],[D[0][1],D[1][1],D[2][1]],[D[0][2],D[1][2],D[2][2]]],det=m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
 const inv=[[(m[1][1]*m[2][2]-m[1][2]*m[2][1])/det,(m[0][2]*m[2][1]-m[0][1]*m[2][2])/det,(m[0][1]*m[1][2]-m[0][2]*m[1][1])/det],[(m[1][2]*m[2][0]-m[1][0]*m[2][2])/det,(m[0][0]*m[2][2]-m[0][2]*m[2][0])/det,(m[0][2]*m[1][0]-m[0][0]*m[1][2])/det],[(m[1][0]*m[2][1]-m[1][1]*m[2][0])/det,(m[0][1]*m[2][0]-m[0][0]*m[2][1])/det,(m[0][0]*m[1][1]-m[0][1]*m[1][0])/det]];
 const Em=[[E[0][0],E[1][0],E[2][0]],[E[0][1],E[1][1],E[2][1]],[E[0][2],E[1][2],E[2][2]]],M=[0,1,2].map(r=>[0,1,2].map(c=>Em[r][0]*inv[0][c]+Em[r][1]*inv[1][c]+Em[r][2]*inv[2][c]));
 const t=[0,1,2].map(r=>Q[0][r]-(M[r][0]*P[0][0]+M[r][1]*P[0][1]+M[r][2]*P[0][2]));return {M,t}}
function poignetGPU(i,S,pr){const D=bandeOK(),m=MAINS[i],H=HL.dec[i],nv=D.nv,TP=HAND.TAP,SH=HAND.SH;const ps={"wrist.flex":S.wf||0,"wrist.dev":S.wd||0,"forearm.rot":0};m.monde.regle(ps);
 // affine du poignet (classe 1) : 4 points au-delà de la zone souple
 const u0=RWD+40,base=[[W0[0]+u0*AX[0],W0[1]+u0*AX[1],0]];base.push([base[0][0]+100*AX[0],base[0][1]+100*AX[1],0],[base[0][0]-100*AX[1],base[0][1]+100*AX[0],0],[base[0][0],base[0][1],100]);
 const src=new Float32Array(12),dst=new Float32Array(12);base.forEach((q,k)=>{src[k*3]=q[0];src[k*3+1]=q[1];src[k*3+2]=q[2]});m.monde.applique(src,dst,4);const P=[],Q=[],o3=new Float32Array(3);
 for(let k=0;k<4;k++){versCoude(src[k*3],src[k*3+1],src[k*3+2],0,o3);P.push([o3[0],o3[1],o3[2]]);versCoude(dst[k*3],dst[k*3+1],dst[k*3+2],0,o3);Q.push([o3[0],o3[1],o3[2]])}HL.mw[i]=affine4(P,Q);
 // zone A et voisins : chaîne exacte (poignet → os → raccord → torsion), puis normales de A
 const L2=D.L2,n2=L2.length;if(!D.s2||D.s2.length!==n2*3){D.s2=new Float32Array(n2*3);D.d2=new Float32Array(n2*3)}for(let k=0;k<n2;k++){const o=L2[k]*3;D.s2[k*3]=H[o];D.s2[k*3+1]=H[o+1];D.s2[k*3+2]=H[o+2]}m.monde.applique(D.s2,D.d2,n2);
 const T=D.tw,tmp=D.tmpN||(D.tmpN=new Float32Array(nv*3));for(let k=0;k<n2;k++){const v=L2[k],o=v*3;versCoude(D.d2[k*3],D.d2[k*3+1],D.d2[k*3+2],o,T);T[o]+=TP[o];T[o+1]+=TP[o+1];T[o+2]+=TP[o+2];rotAxe(T[o],T[o+1],T[o+2],pr*SH[v],T,o);tmp[o]=tmp[o+1]=tmp[o+2]=0}
 const TA=D.TA;for(let t=0;t<TA.length;t+=3){const a=TA[t]*3,b=TA[t+1]*3,c=TA[t+2]*3,ux=T[b]-T[a],uy=T[b+1]-T[a+1],uz=T[b+2]-T[a+2],vx=T[c]-T[a],vy=T[c+1]-T[a+1],vz=T[c+2]-T[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;tmp[a]+=nx;tmp[a+1]+=ny;tmp[a+2]+=nz;tmp[b]+=nx;tmp[b+1]+=ny;tmp[b+2]+=nz;tmp[c]+=nx;tmp[c+1]+=ny;tmp[c+2]+=nz}
 const Pp=D.pos[i],N=D.nor[i],PM=D.perm;for(let n=0;n<D.k0;n++){const o=PM[n]*3,l=Math.hypot(tmp[o],tmp[o+1],tmp[o+2])||1;N[n*3]=tmp[o]/l;N[n*3+1]=tmp[o+1]/l;N[n*3+2]=tmp[o+2]/l;Pp[n*3]=T[o];Pp[n*3+1]=T[o+1];Pp[n*3+2]=T[o+2]}}
function mainLocale(i,S){const m=MAINS[i];if(O64.forcerMain){CACHE.gen++;HL.cle[i]=""}const P2=O64.gpuMain&&O64.gpuPoignet,cle=S.cfg+"|"+(P2?"P":S.wf+"|"+S.wd)+"|"+MESH.nv+"|"+HAND.nv;if(O64.gpuMain&&HL.cle[i]===cle&&HL.loc[i]){STC.mainCache++;return false}
 if(O64.gpuMain&&P2&&O64.bibMain&&!O64.forcerMain){const e=BIB.get(cle);if(e&&e.bd===bandeOK()){/* N.67 A16 : un calcul de main hors bibliothèque (cuisson) écrivait dans l'entrée partagée *//* N.67 A16b : partage sans copie, mais COPIE À L'ÉCRITURE : un calcul hors bibliothèque alloue de nouveaux tableaux (HL.pret) */HL.loc[i]=e.loc;HL.dec[i]=e.dec;(HL.pret||(HL.pret=[false,false]))[i]=true;HL.cle[i]=cle;HL.ver[i]++;const D=e.bd;D.pos[i].set(e.pos);D.nor[i].set(e.nor);BIB.delete(cle);BIB.set(cle,e);BIBst.hit++;STC.bibHit++;return true}BIBst.miss++}
 STC.mainCalc++;if(P2)poseMain(m,S.cfg,0,0);else poseMain(m,S.cfg,S.wf,S.wd);if(!O64.gpuMain)return true;const pret=HL.pret&&HL.pret[i];if(pret)HL.pret[i]=false;if(P2){if(pret||!HL.dec[i]||HL.dec[i].length!==HAND.nv*3)HL.dec[i]=new Float32Array(HAND.nv*3);HL.dec[i].set(m.M.pos)}const H=m.M.pos,nv=HAND.nv,TP=HAND.TAP;if(pret||!HL.loc[i]||HL.loc[i].length!==nv*3)HL.loc[i]=new Float32Array(nv*3);const L=HL.loc[i];
 for(let v=0;v<nv;v++){const o=v*3;versCoude(H[o],H[o+1],H[o+2],o,L);L[o]+=TP[o];L[o+1]+=TP[o+1];L[o+2]+=TP[o+2]}HL.cle[i]=cle;HL.ver[i]++;formeBande(i);if(P2&&O64.bibMain&&!O64.forcerMain){const D=bandeOK();BIB.set(cle,{bd:D,loc:Float32Array.from(L),dec:Float32Array.from(HL.dec[i]),pos:Float32Array.from(D.pos[i]),nor:Float32Array.from(D.nor[i])});while(BIB.size>BIBmax)BIB.delete(BIB.keys().next().value);HL.loc[i]=Float32Array.from(L)}return true}
const BIB=new Map(),BIBst={hit:0,miss:0};let BIBmax=40;
function deformeCote(i,S){const t0=performance.now();N.act=S.act;const PE=K.poseEff({f:S.fR,p:S.p});if(S.bake){const q=S.bake.q[i],Dv=S.bake.reg.D,L=ARM.loc[i];for(let k=0;k<Dv.length;k++){const o=Dv[k]*3;L[o]=q[k*3]/32;L[o+1]=q[k*3+1]/32;L[o+2]=q[k*3+2]/32}}else K.deformeLocal(PE,ARM.loc[i]);const t1=performance.now();
 OPT.cache=!!O64.cacheMain;window.__sansSortie61=!!O64.sansSortieMain;const m=MAINS[i];const change=mainLocale(i,S);const t2=performance.now();
 if(!O64.gpuMain){const H=m.M.pos,L=HAND.loc[i],pr=-PE.p*D2R,TP=HAND.TAP,SH=HAND.SH,nv=HAND.nv;
  for(let v=0;v<nv;v++){const o=v*3;versCoude(H[o],H[o+1],H[o+2],o,L);L[o]+=TP[o];L[o+1]+=TP[o+1];L[o+2]+=TP[o+2];rotAxe(L[o],L[o+1],L[o+2],pr*SH[v],L,o);flexion(L,o,PE.f)}}
 if(O64.gpuMain){if(O64.gpuPoignet&&S.bake){const D=bandeOK(),hp=S.bake.hp[i],hn=S.bake.hn[i],Pp=D.pos[i],Np=D.nor[i];for(let k=0;k<hp.length;k++){Pp[k]=hp[k]/32;Np[k]=hn[k]/32767}HL.mw[i]=S.bake.mw[i]}else if(O64.gpuPoignet)poignetGPU(i,S,-PE.p*D2R);else normalesBande(i,-PE.p*D2R)}T63.coude+=t1-t0;T63.main+=t2-t1;T63.raccord+=performance.now()-t2;PE.changeMain=change;return PE}
// ---------- monde ----------
// repère du bras : h (humérus, x local), a (sens de la flexion, y local), n = h × a (axe de flexion, z local) ; miroir pour le bras éloigné
function versMonde(loc,n,Rm,S,out){const [h,a,z]=Rm;for(let v=0;v<n;v++){const o=v*3,x=loc[o],y=loc[o+1],w=loc[o+2];out[o]=S[0]+h[0]*x+a[0]*y+z[0]*w;out[o+1]=S[1]+h[1]*x+a[1]*y+z[1]*w;out[o+2]=S[2]+h[2]*x+a[2]*y+z[2]*w}return out}
const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2],nrm=u=>{const l=Math.hypot(...u)||1;return u.map(c=>c/l)},add=(u,v,k=1)=>u.map((c,i)=>c+v[i]*k),sub=(u,v)=>u.map((c,i)=>c-v[i]);
function rot(v,ax,ang){const c=Math.cos(ang),s=Math.sin(ang),k=dot(ax,v)*(1-c),cr=cross(ax,v);return v.map((x,i)=>x*c+cr[i]*s+ax[i]*k)}
// cinématique inverse plane : épaule S, poignet W, normale du plan n (axe de flexion, z local), longueurs L1, L2 INCHANGÉES ; renvoie l'angle de coude nécessaire et le repère du bras
function ikPlan(S,W,n){const L1=A.L1,L2=A.L2,dv=sub(W,S),d=Math.hypot(...dv),dd=Math.max(Math.abs(L1-L2)+1e-6,Math.min(L1+L2,d)),w=nrm(dv);const cf=(dd*dd-L1*L1-L2*L2)/(2*L1*L2),f=Math.acos(Math.max(-1,Math.min(1,cf)))*180/Math.PI;
 if(B.ortho){const k=dot(n,w);n=nrm([n[0]-k*w[0],n[1]-k*w[1],n[2]-k*w[2]])} // N.65 : normale du plan du bras rendue perpendiculaire à épaule→poignet (repère orthonormé, plus de cisaillement)
 const cb=(L1*L1+dd*dd-L2*L2)/(2*L1*dd),b=Math.acos(Math.max(-1,Math.min(1,cb)));const h=nrm(rot(w,n,-b)),a=nrm(cross(n,h));return {f,h,a,z:n,d,dd}}
const dist=(f)=>{const L1=A.L1,L2=A.L2;return Math.sqrt(L1*L1+L2*L2+2*L1*L2*Math.cos(f*D2R))};
// angle demandé qui donne l'angle atteint voulu (inverse de la butée, monotone) ; null si inaccessible
function demandePour(fE,act){N.act=act;if(!N.butee)return fE<=N.amplitude?fE:null;if(N.angleAtteint(N.amplitude).f<fE-1e-6)return null;let lo=fE,hi=N.amplitude;for(let i=0;i<40;i++){const m=(lo+hi)/2;N.angleAtteint(m).f<fE?lo=m:hi=m}return hi}
window.N63={STC,donneesMainsW,prepCouture,changePersoMembres,basculePerso,libereCtx,get CTXcur(){return CTXcur},B,T63,anneauBras,boucles,REF61,C62,prepareCoude,prepareMains,deformeCote,versMonde,ikPlan,dist,demandePour,pointMain,rot,cross,dot,nrm,add,sub,get ARM(){return ARM},get HAND(){return HAND},S_C4,versCoude,O64,HL,get AXPS(){return AXPS},poseMain,rotAxe,flexion,get BD(){return bandeOK()},BIB,BIBst,get WZ(){return WZ}};
// ---------- N.66 : NIVEAUX RÉSIDENTS ET INSTANCES DE COUDE (détail × morphologie) ----------
// Un niveau = tout ce que prepareCoude + prepareMains + prepRegion construisent pour un détail du coude et une morphologie :
// instance du module du coude (maillage extrait, tables de stations, poids, tables de butée), ARM, HAND, AXPS, bande du poignet, région des normales.
// construitNiveau est BLOQUANT (1 à 3 s) : seulement au chargement, ou remplacé par les données préparées hors ligne.
// activeNiveau ne reconstruit rien : il échange des références (mesuré : voir banc66). La main garde son maillage (maille fixe pour la séance).
const NIV=new Map();let NIVcur=null;const cleNiv=(cell,morpho)=>cell+"|"+morpho;
function construitNiveau(cell,morpho){const t0=performance.now();B.cell=cell;B.morpho=morpho;prepareCoude();prepareMains();if(window.N63.chargeTout)window.N63.chargeTout();bandeOK();if(window.N63.regPrep)window.N63.regPrep();
 const e={cle:cleNiv(cell,morpho),cell,morpho,K:K.instGet(),N:N.instGet(),ARM,HAND,AXPS,BD,REG:window.N63.regGet?window.N63.regGet():null,ms:0};e.ms=performance.now()-t0;NIV.set(e.cle,e);NIVcur=e.cle;for(let i=0;i<2;i++)HL.cle[i]="";return e}
function construitNiveauDepuis(cell,morpho,ki,ni,w){const t0=performance.now();K.instSet(ki);N.instSet(ni);B.cell=cell;B.morpho=morpho;
 const M=K.MESH,xC=w.xC;
 const tp=[performance.now()];ARM={IA:w.IA,nv:M.nv,loc:[new Float32Array(M.nv*3),new Float32Array(M.nv*3)],xC,ms:0};prepPS();tp.push(performance.now());if(w.HAND&&!O64.mainsFil){HAND=w.HAND;HAND.loc=[new Float32Array(HAND.nv*3),new Float32Array(HAND.nv*3)];STC.mainsWorker=(STC.mainsWorker||0)+1}else prepareMains();tp.push(performance.now());if(window.N63.chargeTout)window.N63.chargeTout();bandeOK();tp.push(performance.now());if(window.N63.regDepuisDyn)window.N63.regDepuisDyn(w.dyn);tp.push(performance.now());
 const e={parts:{coupe:tp[0]-t0,arm:tp[1]-tp[0],mains:tp[2]-tp[1],bande:tp[3]-tp[2],region:tp[4]-tp[3]},cle:cleNiv(cell,morpho),cell,morpho,K:K.instGet(),N:N.instGet(),ARM,HAND,AXPS,BD,REG:window.N63.regGet?window.N63.regGet():null,ms:performance.now()-t0};NIV.set(e.cle,e);NIVcur=e.cle;for(let i=0;i<2;i++)HL.cle[i]="";return e}
// N.67 : plafond de mémoire des niveaux résidents (éviction du moins récemment activé ; jamais le niveau courant ni ceux des personnages)
function plafonneNiveaux(maxMo){const garde=new Set([NIVcur,...(window.N63.NIVPERSO||[]).map(n=>cleNiv(n.cell,n.morpho))]);let tot=0;const L=[...NIV.values()];for(const e of L){if(e.oct===undefined)e.oct=octetsNiveau(e);tot+=e.oct}const ev=[];L.sort((a,b)=>(a.u||0)-(b.u||0));for(const e of L){if(tot<=maxMo*1048576)break;if(garde.has(e.cle))continue;NIV.delete(e.cle);tot-=e.oct;ev.push(e.cle)}STC.nivEvict=(STC.nivEvict||0)+ev.length;return {mo:tot/1048576,ev}}
function oublieNiveau(cell,morpho){const c=cleNiv(cell,morpho);if(c===NIVcur)return false;return NIV.delete(c)}
function activeNiveau(cell,morpho,garde){const c=cleNiv(cell,morpho);if(c===NIVcur)return 0;const e=NIV.get(c);if(!e)return -1;const t0=performance.now();e.u=t0;
 K.instSet(e.K);N.instSet(e.N);ARM=e.ARM;HAND=e.HAND;AXPS=e.AXPS;BD=e.BD;if(window.N63.regSet)window.N63.regSet(e.REG);B.cell=cell;B.morpho=morpho;if(!garde)for(let i=0;i<2;i++)HL.cle[i]="";NIVcur=c;STC.nivSwitch=(STC.nivSwitch||0)+1;return performance.now()-t0}
function octetsNiveau(e){const vu=new Set();let o=0;const f=x=>{if(!x||typeof x!=="object"||vu.has(x))return;vu.add(x);if(ArrayBuffer.isView(x)){o+=x.byteLength;return}if(Array.isArray(x)){for(const y of x)f(y);return}for(const k in x)f(x[k])};f([e.K,e.N,e.ARM,e.HAND,e.AXPS,e.BD,e.BDs,e.REG]);return o}
Object.assign(window.N63,{NIVPERSO:[],NIV,plafonneNiveaux,construitNiveau,construitNiveauDepuis,oublieNiveau,activeNiveau,octetsNiveau,get NIVcur(){return NIVcur},cleNiv});
})();
