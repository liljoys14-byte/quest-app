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
function prepareMains(){const t0=performance.now();Object.assign(OPT,REF61.OPT);Object.assign(N61,REF61.N61);if(MAINS.length<2)MAINS.push(Main([520,0]));const m=MAINS[0];poseMain(m,"Main ouverte",0,0);
 const nv=MESH.nv,R=new Float32Array(nv*3);for(let v=0;v<nv;v++)versCoude(m.M.pos[v*3],m.M.pos[v*3+1],m.M.pos[v*3+2],v*3,R);
 const L=A.L1+A.L2,xC=L+B.uCut,xW=L+B.uW,keep=[];const xR=B.couture?anneauBras().x:null,xMin=B.couture?xR+B.ecartC:xC-B.entree;for(let t=0;t<MESH.I.length;t+=3){let ok=true;for(let k=0;k<3;k++)if(R[MESH.I[t+k]*3]<xMin)ok=false;if(ok)keep.push(MESH.I[t],MESH.I[t+1],MESH.I[t+2])} // la main entre de 8 px sous la peau du coude (rentrée de 3 %) : pas de fente ni de scintillement à la couture
 // sections à xCut : coude (peau au repos) et main (posée sur l'os), rayon par direction (48 secteurs) autour de leur centre
 const NB=48,sect=(P,n,x0,cy,cz,tol)=>{const r=new Float32Array(NB);for(let v=0;v<n;v++){if(Math.abs(P[v*3]-x0)>tol)continue;const y=P[v*3+1]-cy,z=P[v*3+2]-cz,k=Math.floor(((Math.atan2(y,z)+Math.PI)/(2*Math.PI))*NB)%NB,d=Math.hypot(y,z);if(d>r[k])r[k]=d}
  for(let it=0;it<3;it++)for(let k=0;k<NB;k++)if(!r[k])r[k]=Math.max(r[(k+1)%NB],r[(k+NB-1)%NB]);return r};
 const xM=B.couture&&B.ancre?xR:xC,xS=B.couture&&B.ancre?xMin:xC; // couture : section du bras prise sur son dernier anneau, section de la main prise à son bord
 const MA=K.MESH,cA=[K.TC[K.st(xM)],0];let sy=0,sz=0,c=0;for(let v=0;v<nv;v++)if(Math.abs(R[v*3]-xS)<1.5){sy+=R[v*3+1];sz+=R[v*3+2];c++}const cH=[sy/c,sz/c];
 const rA=sect(MA.P,MA.nv,xM,cA[0],cA[1],B.couture?.8:Math.max(1.6,B.cell*.6)),rH=sect(R,nv,xS,cH[0],cH[1],B.couture?2.5:1.5);
 const TAP=new Float32Array(nv*3),SH=new Float32Array(nv);const sec=(r,y,z)=>{const f=((Math.atan2(y,z)+Math.PI)/(2*Math.PI))*NB-.5,k=Math.floor(f),t=f-k;return r[(k+NB)%NB]*(1-t)+r[(k+1+NB)%NB]*t};
 // N.65 (B.secArm) : l'avant-bras porté par la main prend, station par station, la section du modèle de l'avant-bras du coude (P00, suit la morphologie)
 // jusqu'au début de la zone souple du poignet, puis revient à la section propre de la main au poignet (où les deux dessins concordent à ±10 %)
 let STA=null;if(B.couture&&B.secArm){STA={};const x1=Math.ceil(L),tolA=Math.max(1.6,B.cell*.6);for(let xi=Math.floor(xS)-1;xi<=x1;xi++){const ca=[K.TC[K.st(Math.min(xi,L-.01))],0];let sy=0,sz=0,c=0;for(let v=0;v<nv;v++)if(Math.abs(R[v*3]-xi)<1.5){sy+=R[v*3+1];sz+=R[v*3+2];c++}if(!c)continue;const ch=[sy/c,sz/c];STA[xi]={ca,ch,rA:sect(MA.P,MA.nv,Math.min(xi,L-.5),ca[0],ca[1],tolA),rH:sect(R,nv,xi,ch[0],ch[1],1.5)}}}
 const xZ=L-130/5.12,xF=L-3;
 for(let v=0;v<nv;v++){const x=R[v*3],y=R[v*3+1],z=R[v*3+2];let ty=y,tz=z;if(STA&&x<xF){const xi=Math.round(x),st=STA[xi]||STA[xi-1]||STA[xi+1];if(st){const tb=Math.max(0,Math.min(1,(x-xZ)/(xF-xZ))),sb=tb*tb*(3-2*tb),yy=y-st.ch[0],zz=z-st.ch[1],k=sec(st.rA,yy,zz)/Math.max(1e-3,sec(st.rH,yy,zz)),my=st.ca[0]+yy*k,mz=st.ca[1]+zz*k;ty=my+(y-my)*sb;tz=mz+(z-mz)*sb}const t=Math.max(0,Math.min(1,(x-xS)/(xW-xS))),s=t*t*(3-2*t);SH[v]=S_C4(xC,ty,tz)+(1-S_C4(xC,ty,tz))*s}else if(x<xW){const t=Math.max(0,Math.min(1,(x-xS)/(xW-xS))),s=t*t*(3-2*t),yy=y-cH[0],zz=z-cH[1],ret=B.couture?1:x<xC?B.retrait+(1-B.retrait)*Math.max(0,1-(xC-x)/B.entree)*0:(x<xC+B.recouvre+1?B.retrait+(1-B.retrait)*(x-xC)/(B.recouvre+1):1),k=ret*sec(rA,yy,zz)/Math.max(1e-3,sec(rH,yy,zz)),my=cA[0]+yy*k,mz=cA[1]+zz*k;ty=my+(y-my)*s;tz=mz+(z-mz)*s;
   SH[v]=S_C4(xC,ty,tz)+(1-S_C4(xC,ty,tz))*s}else SH[v]=1;TAP[v*3]=0;TAP[v*3+1]=ty-y;TAP[v*3+2]=tz-z}
 HAND={IH:Uint32Array.from(keep),R,TAP,SH,nv,xC,xW,rA,rH,cA,cH,loc:[new Float32Array(nv*3),new Float32Array(nv*3)],ms:performance.now()-t0};HAND.cout=B.couture?prepCouture(xR,cA):null;HAND.ms=performance.now()-t0;return HAND}
// ---------- COUTURE UNIQUE DU POIGNET (N.64, option B.couture) ----------
// Une seule peau : le bras s'arrête sur son dernier anneau de sommets (x = xR), la main commence ecartC px plus loin (sans rentrée sous la peau),
// et une bande de triangles relie EXACTEMENT les sommets du bord du bras à ceux du bord de la main (sommets partagés : ni superposition, ni fente, ni rebord).
// Les normales de la bande sont celles des deux peaux à leurs bords (calculées sur leurs propres triangles voisins) : l'éclairage passe de l'une à l'autre sans arête.
function boucles(I){const E=new Map();for(let t=0;t<I.length;t+=3)for(let k=0;k<3;k++){const a=I[t+k],b=I[t+(k+1)%3],key=a<b?a+"_"+b:b+"_"+a;const e=E.get(key);if(e)e.n++;else E.set(key,{n:1,a,b})}
 const nx=new Map();for(const e of E.values())if(e.n===1)nx.set(e.a,e.b);const vu=new Set(),L=[];for(const s of nx.keys()){if(vu.has(s))continue;const l=[];let v=s;while(v!==undefined&&!vu.has(v)){vu.add(v);l.push(v);v=nx.get(v)}L.push(l)}return L}
function anneauBras(){const P=K.MESH.P,L=boucles(ARM.IA);let best=null,bx=-1e9;for(const l of L){let x=0;for(const v of l)x+=P[v*3];x/=l.length;if(x>bx){bx=x;best=l}}let mx=-1e9;for(const v of best)mx=Math.max(mx,P[v*3]);return {l:best,x:mx}}
function prepCouture(xR,cA){const P=K.MESH.P,R=HAND.R,TP=HAND.TAP,ann=anneauBras().l;let lH=null,bx=1e9;for(const l of boucles(HAND.IH)){let x=0;for(const v of l)x+=R[v*3];x/=l.length;if(x<bx){bx=x;lH=l}}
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
const O64={cStatique:false,cCache:false,cPartage:false,cNorm:false,q2Budget:false,q2Anticipe:false,q2:false,q2Stocke:false,q2Compact:false,q2Int16:false,q2Noeud:false,q2Partage:false,q2Differe:false,q2Sur:false,q2Cases:false,interpAvant:false,bibCopie:false,bibInterp:false,interp:false,bibMain:false,ouvreFerme:false,cuisson:false,trajPre:false,forcerMain:false,cacheMain:false,sansSortieMain:false,gpuMain:false,gpuPoignet:false,gpuBras:false,normBrasRegion:false,couleursFixes:false};window.O64=O64;
const HL={cle:["",""],loc:[null,null],ver:[0,0],dec:[null,null],mw:[null,null],cleP:["",""]};
// N.65 : CONTEXTES PAR PERSONNAGE. Partagé (immuable) : maillages, topologies, bande, régions, bibliothèque de formes, trajectoires (clés complètes).
// Propre à chaque personnage (dynamique) : état de la main par côté (HL), objets Main N.61 (pose et caches internes), zone A de la main (BD.pos / BD.nor), départs du solveur (PREC).
const STC={coudeCache:0,coudePartage:0,mainCalc:0,mainCache:0,bibHit:0,trajHit:0,trajMiss:0,invalid:0,interpMain:0,contactRecalc:0};const CTX=[];let CTXcur=0;
function sauveCtx(){return {cle:HL.cle,loc:HL.loc,ver:HL.ver,dec:HL.dec,mw:HL.mw,cleP:HL.cleP,mains:[MAINS[0],MAINS[1]],bd:BD,bdpos:BD?BD.pos:null,bdnor:BD?BD.nor:null}}
function chargeCtx(c){HL.cle=c.cle;HL.loc=c.loc;HL.ver=c.ver;HL.dec=c.dec;HL.mw=c.mw;HL.cleP=c.cleP;MAINS[0]=c.mains[0];MAINS[1]=c.mains[1];const D=bandeOK();if(c.bd===D&&c.bdpos){D.pos=c.bdpos;D.nor=c.bdnor}else{D.pos=[new Float32Array(D.nv*3),new Float32Array(D.nv*3)];D.nor=[new Float32Array(D.nv*3),new Float32Array(D.nv*3)];c.bd=D;c.bdpos=D.pos;c.bdnor=D.nor;HL.cle=c.cle=["",""];STC.invalid++}}
function libereCtx(){for(let k=1;k<CTX.length;k++)CTX[k]=null;CTX.length=1;if(CTXcur!==0){CTX[CTXcur]=null}}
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
function bandeOK(){if(!BD||BD.nv!==HAND.nv||BD.I!==HAND.IH||BD.P2!==!!O64.gpuPoignet)prepBande();return BD}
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
function mainLocale(i,S){const m=MAINS[i];if(O64.forcerMain){CACHE.gen++;HL.cle[i]=""}const P2=O64.gpuMain&&O64.gpuPoignet,cle=S.cfg+"|"+(P2?"P":S.wf+"|"+S.wd)+"|"+MESH.nv+"|"+HAND.nv;if(O64.gpuMain&&HL.cle[i]===cle&&HL.loc[i]){STC.mainCache++;ISS[i]="cache";return false}
 if(O64.q2&&O64.q2Partage&&O64.gpuMain&&P2&&!O64.forcerMain&&q2Partage(i,cle))return true;
 if(O64.q2&&O64.gpuMain&&P2&&!O64.forcerMain){const r=q2Interp(i,S,cle);if(r!==null)return r;const e=BIB.get(cle);if(e&&e.bd===bandeOK()){q2Lit(e,i);HL.cle[i]=cle;HL.ver[i]++;BIB.delete(cle);BIB.set(cle,e);BIBst.hit++;STC.bibHit++;ISS[i]="biblio";return true}}
 else if(O64.bibInterp&&O64.gpuMain&&P2&&!O64.forcerMain){const r=mainInterp(i,S,cle);if(r!==null)return r}
 if(O64.gpuMain&&P2&&O64.bibMain&&!O64.forcerMain){const e=BIB.get(cle);if(e&&e.bd===bandeOK()){HL.loc[i]=e.loc;HL.dec[i]=e.dec;HLP[i]=true;HL.cle[i]=cle;HL.ver[i]++;const D=e.bd;D.pos[i].set(e.pos);D.nor[i].set(e.nor);BIB.delete(cle);BIB.set(cle,e);BIBst.hit++;STC.bibHit++;ISS[i]="biblio";return true}BIBst.miss++}
 STC.mainCalc++;if(O64.bibCopie&&HLP[i]){HL.loc[i]=new Float32Array(HAND.nv*3);HL.dec[i]=new Float32Array(HAND.nv*3)}HLP[i]=false;if(P2)poseMain(m,S.cfg,0,0);else poseMain(m,S.cfg,S.wf,S.wd);if(!O64.gpuMain){ISS[i]="exact";return true}if(P2){if(!HL.dec[i]||HL.dec[i].length!==HAND.nv*3)HL.dec[i]=new Float32Array(HAND.nv*3);HL.dec[i].set(m.M.pos)}const H=m.M.pos,nv=HAND.nv,TP=HAND.TAP;if(!HL.loc[i]||HL.loc[i].length!==nv*3)HL.loc[i]=new Float32Array(nv*3);const L=HL.loc[i];
 for(let v=0;v<nv;v++){const o=v*3;versCoude(H[o],H[o+1],H[o+2],o,L);L[o]+=TP[o];L[o+1]+=TP[o+1];L[o+2]+=TP[o+2]}HL.cle[i]=cle;HL.ver[i]++;formeBande(i);if(P2&&O64.q2&&!O64.forcerMain&&O64.q2Stocke)q2Stocke(cle,i);if(P2&&O64.bibMain&&!O64.forcerMain){const D=bandeOK();BIB.set(cle,{bd:D,loc:Float32Array.from(L),dec:Float32Array.from(HL.dec[i]),pos:Float32Array.from(D.pos[i]),nor:Float32Array.from(D.nor[i])});while(BIB.size>BIBmax)BIB.delete(BIB.keys().next().value);HL.loc[i]=Float32Array.from(L)}ISS[i]="exact";return true}
const BIB=new Map(),BIBst={hit:0,miss:0};let BIBmax=40;const HLP=[false,false]; // ESSAI GH : la pose affichée partage-t-elle les tableaux d'une entrée de la bibliothèque ?
// ===== ESSAI GH (copie isolée, 19/12) : variante TBQ = poses de main réutilisables (bibliothèque sur une grille de 1/16 de la transition) + interpolation + contrôle du contact avec l'objet ; recalcul exact si l'interpolation pénètre l'objet plus que les deux poses voisines
const QI=16,TOLI=2,HLI={loc:[null,null],dec:[null,null]};const ESSAI={tolI:TOLI,dernier:null};
function barreDe(cfg){const j=cfg.lastIndexOf("@");if(j<0)return (CONFIG[cfg]||{}).barre||0;const [a,b]=cfg.slice(0,j).split(">"),k=+cfg.slice(j+1),A0=CONFIG[a]||{},B0=CONFIG[b]||{};return k>=.999?(B0.barre||0):(A0.barre||0)}
function penBarre(P,n){const a=BARRE.a,b=BARRE.b,r=BARRE.r,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],L2=ux*ux+uy*uy+uz*uz;let m=-1e9;for(let v=0;v<n;v++){const o=v*3,px=P[o]-a[0],py=P[o+1]-a[1],pz=P[o+2]-a[2];let t=(px*ux+py*uy+pz*uz)/L2;t=t<0?0:t>1?1:t;const dx=px-t*ux,dy=py-t*uy,dz=pz-t*uz,d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(r-d>m)m=r-d}return m}
function penSommets(P,n){const a=BARRE.a,b=BARRE.b,r=BARRE.r,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],L2=ux*ux+uy*uy+uz*uz,out=new Float32Array(n);for(let v=0;v<n;v++){const o=v*3,px=P[o]-a[0],py=P[o+1]-a[1],pz=P[o+2]-a[2];let t=(px*ux+py*uy+pz*uz)/L2;t=t<0?0:t>1?1:t;const dx=px-t*ux,dy=py-t*uy,dz=pz-t*uz;out[v]=r-Math.sqrt(dx*dx+dy*dy+dz*dz)}return out}
function entreeBib(i,S,cq){const c=cq+"|P|"+MESH.nv+"|"+HAND.nv;let e=BIB.get(c);if(e&&e.bd===bandeOK()){BIB.delete(c);BIB.set(c,e);BIBst.hit++;STC.bibHit++;return e}
 const sv=O64.bibMain,si=O64.bibInterp;O64.bibMain=true;O64.bibInterp=false;HL.cle[i]="";mainLocale(i,Object.assign({},S,{cfg:cq}));O64.bibMain=sv;O64.bibInterp=si;return BIB.get(c)}
function mainInterp(i,S,cle){const j=S.cfg.lastIndexOf("@");if(j<0)return null;const k=+S.cfg.slice(j+1),gq=k*QI,g0=Math.floor(gq+1e-9),u=gq-g0;if(u<1e-6||g0>=QI)return null; // sur la grille : chemin normal de la bibliothèque
 const base=S.cfg.slice(0,j+1);
 // GH3 (contre-expertise 04, point 2) : contrôle du changement d'état de l'objet AVANT de lire les deux poses voisines (O64.interpAvant ; sinon ordre d'origine)
 if(O64.interpAvant){const c0=base+(g0/QI),c1=base+((g0+1)/QI),g=barreDe(S.cfg);if(barreDe(c0)!==barreDe(c1)||barreDe(c0)!==g){STC.contactRecalc++;ESSAI.dernier={cfg:S.cfg,raison:"changement d'état de l'objet"};const si=O64.bibInterp,sb=O64.bibMain;O64.bibInterp=false;O64.bibMain=false;HL.cle[i]="";const r=mainLocale(i,S);O64.bibInterp=si;O64.bibMain=sb;HL.cle[i]=cle;ISS[i]="exact : "+ESSAI.dernier.raison;return r}}
 const e0=entreeBib(i,S,base+(g0/QI)),e1=entreeBib(i,S,base+((g0+1)/QI));if(!e0||!e1)return null;STC.interpMain++;
 const nv=HAND.nv*3;if(!HLI.loc[i]||HLI.loc[i].length!==nv){HLI.loc[i]=new Float32Array(nv);HLI.dec[i]=new Float32Array(nv)}const L=HLI.loc[i],Dc=HLI.dec[i],w=1-u;
 for(let v=0;v<nv;v++){L[v]=e0.loc[v]*w+e1.loc[v]*u;Dc[v]=e0.dec[v]*w+e1.dec[v]*u}
 // contact avec l'objet : seulement si la pose exacte tiendrait l'objet (même règle que poseMain)
 const c0=base+(g0/QI),c1=base+((g0+1)/QI),g=barreDe(S.cfg);
 // pas d'interpolation à travers un changement d'état de l'objet (objet absent d'un côté, présent de l'autre, ou objet différent) : calcul exact
 if(barreDe(c0)!==barreDe(c1)||barreDe(c0)!==g){STC.contactRecalc++;ESSAI.dernier={cfg:S.cfg,raison:"changement d'état de l'objet"};const si=O64.bibInterp,sb=O64.bibMain;O64.bibInterp=false;O64.bibMain=false;HL.cle[i]="";const r=mainLocale(i,S);O64.bibInterp=si;O64.bibMain=sb;HL.cle[i]=cle;ISS[i]="exact : "+ESSAI.dernier.raison;return r}
 if(g>.5){prepareBarre(g);const pv=e=>{if(!e.penV||e.penG!==g){e.penV=penSommets(e.dec,HAND.nv);e.penG=g}return e.penV};const P0=pv(e0),P1=pv(e1),Pi=penSommets(Dc,HAND.nv);let nb=0,mx=0;for(let v=0;v<HAND.nv;v++){const d=Pi[v]-Math.max(P0[v],P1[v],0);if(d>ESSAI.tolI){nb++;if(d>mx)mx=d}}
  if(nb>0){ESSAI.pen=mx;STC.contactRecalc++;ESSAI.dernier={cfg:S.cfg,raison:"pénétration",sommets:nb,max:mx};const si=O64.bibInterp,sb=O64.bibMain;O64.bibInterp=false;O64.bibMain=false;HL.cle[i]="";const r=mainLocale(i,S);O64.bibInterp=si;O64.bibMain=sb;HL.cle[i]=cle;ISS[i]="exact : "+ESSAI.dernier.raison;return r}}
 const D=bandeOK(),Pp=D.pos[i],Nn=D.nor[i],n2=Pp.length;for(let v=0;v<n2;v++)Pp[v]=e0.pos[v]*w+e1.pos[v]*u;for(let v=0;v<n2;v+=3){const x=e0.nor[v]*w+e1.nor[v]*u,y=e0.nor[v+1]*w+e1.nor[v+1]*u,z=e0.nor[v+2]*w+e1.nor[v+2]*u,l=Math.hypot(x,y,z)||1;Nn[v]=x/l;Nn[v+1]=y/l;Nn[v+2]=z/l}
 HL.loc[i]=L;HL.dec[i]=Dc;HLP[i]=false;HL.cle[i]=cle;HL.ver[i]++;ISS[i]="interp";return true}
// ===== ESSAI GH2 (19/12, suite de l'essai GitHub mains) : variante TBQ2, chaque amélioration derrière son propre interrupteur pour les comparer une à une
//  q2Compact : une pose mémorisée ne garde que les positions renumérotées et les normales (loc et dec sont recalculés : ce sont des copies transformées des mêmes données)
//  q2Int16   : positions et normales quantifiées sur 16 bits (pas de 1/s px du modèle, s choisi par pose ; normales à 1/32767)
//  q2Noeud   : un nœud de grille juste avant chaque changement d'état de l'objet (k = 0,998) : plus de calcul exact forcé dans la dernière case de l'approche
//  q2Partage : la deuxième main reprend la forme calculée par la première quand elles demandent exactement la même configuration dans la même image
//  q2Differe : un nœud manquant n'est jamais calculé dans l'image qui le demande : calcul exact de l'image seulement, nœud mis en file et préparé plus tard (X.q2Remplit)
//  q2Sur     : contrôle des retournements par case : une case où un triangle tourne de plus de 90° ou se retourne à mi-chemin est subdivisée (1/32 puis 1/64), sinon calcul exact
//  q2Cases   : contrôle du contact limité aux sommets candidats de la case (borne de Lipschitz : la pénétration interpolée ne dépasse pas max(p0, p1) + |p1 - p0| / 2)
const ISS=[null,null],ARMV=[0,0],COU={cle:[null,null],m:[null,null],L:[null,null]};const Q2={file:[],dans:new Set(),cases:new Map(),st:{partage:0,differe:0,rempli:0,subdiv:0,caseExacte:0,noeudBord:0,cases:0,candidats:0},KB:.998,QMAX:2,budgetMo:24,vus:new Set(),coutNoeud:9};
function q2Echelle(P,c){let m=0;for(let k=0;k<P.length;k++){const a=Math.abs(P[k]-c[k%3]);if(a>m)m=a}let s=1;while(s*2*m<32000&&s<1024)s*=2;return s}
function q2Centre(P){const c=[0,0,0],n=P.length/3;for(let k=0;k<P.length;k++)c[k%3]+=P[k];return c.map(x=>Math.round(x/n))}
function q2Stocke(cle,i){const D=bandeOK(),P=D.pos[i],N=D.nor[i];let e;if(O64.q2Int16){const c=q2Centre(P),s=q2Echelle(P,c),p=new Int16Array(P.length),n=new Int16Array(N.length);for(let k=0;k<P.length;k++)p[k]=Math.round((P[k]-c[k%3])*s);for(let k=0;k<N.length;k++)n[k]=Math.round(N[k]*32767);e={bd:D,q:1,s,c,pos:p,nor:n}}
 else e={bd:D,q:0,s:1,c:[0,0,0],pos:Float32Array.from(P),nor:Float32Array.from(N)};e.oct=e.pos.byteLength+e.nor.byteLength;BIB.set(cle,e);if(O64.q2Budget){let o=0;for(const x of BIB.values())o+=x.oct||((x.loc?x.loc.byteLength:0)+(x.dec?x.dec.byteLength:0)+x.pos.byteLength+x.nor.byteLength);while(o>Q2.budgetMo*1048576&&BIB.size>1){const k=BIB.keys().next().value,x=BIB.get(k);o-=x.oct||0;BIB.delete(k)}}else while(BIB.size>BIBmax){const k=BIB.keys().next().value;BIB.delete(k)}return e}
function q2Pos(e,k){return e.q?e.pos[k]/e.s+e.c[k%3]:e.pos[k]}
// loc (repère du coude) et dec (repère natif de la main) reconstruits à partir des positions renumérotées du côté i
function q2Loc(i){const D=bandeOK(),P=D.pos[i],PM=D.perm,nv=D.nv,TP=HAND.TAP;let L=HL.loc[i],Dc=HL.dec[i];const other=HL.loc[1-i],otherD=HL.dec[1-i];
 if(HLP[i]||!L||L.length!==nv*3||L===other||L===HLI.loc[0]||L===HLI.loc[1])L=HL.loc[i]=new Float32Array(nv*3);if(HLP[i]||!Dc||Dc.length!==nv*3||Dc===otherD||Dc===HLI.dec[0]||Dc===HLI.dec[1])Dc=HL.dec[i]=new Float32Array(nv*3);HLP[i]=false;
 for(let n=0;n<nv;n++){const o=PM[n]*3;L[o]=P[n*3];L[o+1]=P[n*3+1];L[o+2]=P[n*3+2]}
 for(let v=0;v<nv;v++){const o=v*3,u=(L[o]-TP[o]-A.L1-A.L2)*SC,l=(L[o+1]-TP[o+1])*SC;Dc[o]=W0[0]+u*AX[0]-l*AX[1];Dc[o+1]=W0[1]+u*AX[1]+l*AX[0];Dc[o+2]=(L[o+2]-TP[o+2])*SC}}
function q2Lit(e,i){const D=bandeOK(),Pp=D.pos[i],Nn=D.nor[i];if(e.q){const s=1/e.s,Q=e.pos,M=e.nor,c=e.c;for(let k=0;k<Pp.length;k+=3){Pp[k]=Q[k]*s+c[0];Pp[k+1]=Q[k+1]*s+c[1];Pp[k+2]=Q[k+2]*s+c[2]}for(let k=0;k<Nn.length;k++)Nn[k]=M[k]/32767}else{Pp.set(e.pos);Nn.set(e.nor)}q2Loc(i)}
function q2Exact(i,S,cle){const si=O64.bibInterp,sb=O64.bibMain,sq=O64.q2;O64.bibInterp=false;O64.bibMain=false;O64.q2=false;HL.cle[i]="";const r=mainLocale(i,S);O64.bibInterp=si;O64.bibMain=sb;O64.q2=sq;HL.cle[i]=cle;ISS[i]="exact : "+ESSAI.dernier.raison;return r}
// nœud de la bibliothèque : présent, ou calculé maintenant (TBQ d'origine), ou mis en file (q2Differe)
function q2Noeud(i,S,cq,peutCalculer){const c=cq+"|P|"+MESH.nv+"|"+HAND.nv;let e=BIB.get(c);if(e&&e.bd===bandeOK()){BIB.delete(c);BIB.set(c,e);BIBst.hit++;STC.bibHit++;return e}
 if(!peutCalculer){if(!Q2.dans.has(cq)){Q2.dans.add(cq);Q2.file.push({cq,S:Object.assign({},S,{cfg:cq})})}return null}
 const sq=O64.q2,si=O64.bibInterp,sb=O64.bibMain;O64.q2=false;O64.bibInterp=false;O64.bibMain=false;HL.cle[i]="";mainLocale(i,Object.assign({},S,{cfg:cq}));O64.q2=sq;O64.bibInterp=si;O64.bibMain=sb;Q2.st.rempli++;return q2Stocke(c,i)}
// préparation progressive : au plus n nœuds, dans le temps libre de l'image (appelé par le banc après le dessin)
function q2Remplit(n){let k=0;const t0=performance.now();while(Q2.file.length&&k<(n||1)){const j=Q2.file.shift();Q2.dans.delete(j.cq);const c=j.cq+"|P|"+MESH.nv+"|"+HAND.nv;const e=BIB.get(c);if(e&&e.bd===bandeOK())continue;const a=performance.now();q2Noeud(0,j.S,j.cq,true);Q2.coutNoeud=.7*Q2.coutNoeud+.3*(performance.now()-a);HL.cle[0]="";k++}return {n:k,ms:performance.now()-t0}}
// case de la grille : candidats au contact et contrôle des retournements (une fois par case)
function q2Case(c0,c1,e0,e1,g){const cle=c0+"#"+c1+"#"+g,D=bandeOK();let r=Q2.cases.get(cle);if(r&&r.bd===D&&r.e0===e0&&r.e1===e1)return r;Q2.st.cases++;r={bd:D,e0,e1,cand:null,risque:0};
 const nv=D.nv,PM=D.perm,TP=HAND.TAP;
 if(O64.q2Sur){const I=HAND.IH,inv=D.inv,nt=I.length/3;let nr=0;const p=(e,v,k)=>q2Pos(e,inv[v]*3+k),pm=(v,k)=>(p(e0,v,k)+p(e1,v,k))/2;
  for(let t=0;t<nt;t++){const a=I[t*3],b=I[t*3+1],c=I[t*3+2];const nn=f=>{const ux=f(b,0)-f(a,0),uy=f(b,1)-f(a,1),uz=f(b,2)-f(a,2),vx=f(c,0)-f(a,0),vy=f(c,1)-f(a,1),vz=f(c,2)-f(a,2);return [uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]};
   const n0=nn((v,k)=>p(e0,v,k)),n1=nn((v,k)=>p(e1,v,k)),nm=nn(pm),d=(x,y)=>x[0]*y[0]+x[1]*y[1]+x[2]*y[2];if(d(n0,n1)<0||d(nm,n0)<0||d(nm,n1)<0)nr++}r.risque=nr}
 if(g>.5&&O64.q2Cases){prepareBarre(g);const a=BARRE.a,b=BARRE.b,R=BARRE.r,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],L2=ux*ux+uy*uy+uz*uz,C=[],dec=(e,v,o)=>{const n=D.inv[v]*3,x=q2Pos(e,n)-TP[v*3],y=q2Pos(e,n+1)-TP[v*3+1],z=q2Pos(e,n+2)-TP[v*3+2],u=(x-A.L1-A.L2)*SC,l=y*SC;o[0]=W0[0]+u*AX[0]-l*AX[1];o[1]=W0[1]+u*AX[1]+l*AX[0];o[2]=z*SC},pen=q=>{const px=q[0]-a[0],py=q[1]-a[1],pz=q[2]-a[2];let t=(px*ux+py*uy+pz*uz)/L2;t=t<0?0:t>1?1:t;const dx=px-t*ux,dy=py-t*uy,dz=pz-t*uz;return R-Math.sqrt(dx*dx+dy*dy+dz*dz)};
  const q0=[0,0,0],q1=[0,0,0],P0=[],P1=[];for(let v=0;v<nv;v++){dec(e0,v,q0);dec(e1,v,q1);const p0=pen(q0),p1=pen(q1),dl=Math.hypot(q1[0]-q0[0],q1[1]-q0[1],q1[2]-q0[2]);if(Math.max(p0,p1)+dl/2-Math.max(p0,p1,0)>ESSAI.tolI){C.push(v);P0.push(p0);P1.push(p1)}}
  r.cand=Uint32Array.from(C);r.p0=Float32Array.from(P0);r.p1=Float32Array.from(P1);Q2.st.candidats+=C.length}
 Q2.cases.set(cle,r);if(Q2.cases.size>4*BIBmax)Q2.cases.delete(Q2.cases.keys().next().value);return r}
function q2Interp(i,S,cle){const j=S.cfg.lastIndexOf("@");if(j<0)return null;const k=+S.cfg.slice(j+1),base=S.cfg.slice(0,j+1),g=barreDe(S.cfg);
 if(O64.q2Anticipe&&!Q2.vus.has(base)){Q2.vus.add(base);const L=[];for(let g0=0;g0<=QI;g0++)L.push(g0/QI);if(O64.q2Noeud)L.push(Q2.KB);L.sort((a,b)=>Math.abs(a-k)-Math.abs(b-k));for(const kk of L){const cq=base+kk,c=cq+"|P|"+MESH.nv+"|"+HAND.nv;if(!BIB.has(c)&&!Q2.dans.has(cq)){Q2.dans.add(cq);Q2.file.push({cq,S:Object.assign({},S,{cfg:cq})})}}}
 // niveau de grille : 1/16, subdivisé si la case est risquée (q2Sur)
 for(let niv=0;niv<=(O64.q2Sur?Q2.QMAX:0);niv++){const QL=QI<<niv,gq=k*QL,g0=Math.floor(gq+1e-9);let u=gq-g0;if(u<1e-6||g0>=QL)return null;let k0=g0/QL,k1=(g0+1)/QL;
  let c0=base+k0,c1=base+k1;
  if(barreDe(c0)!==barreDe(c1)||barreDe(c0)!==g){if(O64.q2Noeud&&barreDe(c0)===g&&k<=Q2.KB&&k0<Q2.KB){k1=Q2.KB;c1=base+k1;u=(k-k0)/(k1-k0);Q2.st.noeudBord++}else{STC.contactRecalc++;ESSAI.dernier={cfg:S.cfg,raison:"changement d'état de l'objet"};return q2Exact(i,S,cle)}}
  const calc=!O64.q2Differe,e0=q2Noeud(i,S,c0,calc),e1=q2Noeud(i,S,c1,calc);if(!e0||!e1){Q2.st.differe++;STC.contactRecalc++;ESSAI.dernier={cfg:S.cfg,raison:"nœud en préparation"};return q2Exact(i,S,cle)}
  const R=q2Case(c0,c1,e0,e1,g);if(R.risque&&O64.q2Sur){if(niv<Q2.QMAX){Q2.st.subdiv++;continue}Q2.st.caseExacte++;STC.contactRecalc++;ESSAI.dernier={cfg:S.cfg,raison:"case à retournement"};return q2Exact(i,S,cle)}
  // interpolation : positions et normales renumérotées, puis loc et dec
  const D=bandeOK(),Pp=D.pos[i],Nn=D.nor[i],w=1-u,n2=Pp.length;
  if(e0.q){const s0=w/e0.s,s1=u/e1.s,C0=e0.c,C1=e1.c,cx=C0[0]*w+C1[0]*u,cy=C0[1]*w+C1[1]*u,cz=C0[2]*w+C1[2]*u,A0=e0.pos,A1=e1.pos;for(let v=0;v<n2;v+=3){Pp[v]=A0[v]*s0+A1[v]*s1+cx;Pp[v+1]=A0[v+1]*s0+A1[v+1]*s1+cy;Pp[v+2]=A0[v+2]*s0+A1[v+2]*s1+cz}for(let v=0;v<n2;v+=3){const x=e0.nor[v]*w+e1.nor[v]*u,y=e0.nor[v+1]*w+e1.nor[v+1]*u,z=e0.nor[v+2]*w+e1.nor[v+2]*u,l=Math.hypot(x,y,z)||1;Nn[v]=x/l;Nn[v+1]=y/l;Nn[v+2]=z/l}}
  else{for(let v=0;v<n2;v++)Pp[v]=e0.pos[v]*w+e1.pos[v]*u;for(let v=0;v<n2;v+=3){const x=e0.nor[v]*w+e1.nor[v]*u,y=e0.nor[v+1]*w+e1.nor[v+1]*u,z=e0.nor[v+2]*w+e1.nor[v+2]*u,l=Math.hypot(x,y,z)||1;Nn[v]=x/l;Nn[v+1]=y/l;Nn[v+2]=z/l}}
  q2Loc(i);
  // contact avec l'objet : même règle que TBQ (pénétration interpolée > max(p0, p1, 0) + 2 px natifs → calcul exact), sur les seuls candidats de la case
  if(g>.5){prepareBarre(g);const Dc=HL.dec[i];let nb=0;if(R.cand){const C=R.cand;for(let q=0;q<C.length;q++){const v=C[q],pi=penSommetGH(Dc,v);if(pi-Math.max(R.p0[q],R.p1[q],0)>ESSAI.tolI){nb++;break}}}
   else{const Pi=penSommets(Dc,HAND.nv);const d0=new Float32Array(3);for(let v=0;v<HAND.nv&&!nb;v++){/* sans candidats : contrôle complet (même coût que TBQ) */const n=D.inv[v]*3;const p0=penDec(e0,v),p1=penDec(e1,v);if(Pi[v]-Math.max(p0,p1,0)>ESSAI.tolI)nb++}}
   if(nb){STC.contactRecalc++;ESSAI.dernier={cfg:S.cfg,raison:"pénétration"};return q2Exact(i,S,cle)}}
  STC.interpMain++;HL.cle[i]=cle;HL.ver[i]++;ISS[i]="interp";return true}
 return null}
function penSommetGH(P,v){const a=BARRE.a,b=BARRE.b,r=BARRE.r,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],L2=ux*ux+uy*uy+uz*uz,o=v*3,px=P[o]-a[0],py=P[o+1]-a[1],pz=P[o+2]-a[2];let t=(px*ux+py*uy+pz*uz)/L2;t=t<0?0:t>1?1:t;const dx=px-t*ux,dy=py-t*uy,dz=pz-t*uz;return r-Math.sqrt(dx*dx+dy*dy+dz*dz)}
function penDec(e,v){const D=bandeOK(),TP=HAND.TAP,n=D.inv[v]*3,x=q2Pos(e,n)-TP[v*3],y=q2Pos(e,n+1)-TP[v*3+1],z=q2Pos(e,n+2)-TP[v*3+2],u=(x-A.L1-A.L2)*SC,l=y*SC,q=[W0[0]+u*AX[0]-l*AX[1],W0[1]+u*AX[1]+l*AX[0],z*SC];return penSommetGH(q,0)}
// la deuxième main reprend la forme de la première (même configuration, même image)
function q2Partage(i,cle){const j=1-i;if(HL.cle[j]!==cle||!HL.loc[j]||!HL.dec[j])return false;const D=bandeOK(),nv=HAND.nv*3;let L=HL.loc[i],Dc=HL.dec[i];
 if(HLP[i]||!L||L.length!==nv||L===HL.loc[j]||L===HLI.loc[0]||L===HLI.loc[1])L=HL.loc[i]=new Float32Array(nv);if(HLP[i]||!Dc||Dc.length!==nv||Dc===HL.dec[j]||Dc===HLI.dec[0]||Dc===HLI.dec[1])Dc=HL.dec[i]=new Float32Array(nv);HLP[i]=false;
 L.set(HL.loc[j]);Dc.set(HL.dec[j]);D.pos[i].set(D.pos[j]);D.nor[i].set(D.nor[j]);HL.cle[i]=cle;HL.ver[i]++;Q2.st.partage++;ISS[i]="partage";return true}
function q2Memoire(){let o=0,n=0,cand=0;for(const e of BIB.values()){n++;for(const k of ["loc","dec","pos","nor","penV"])if(e[k])o+=e[k].byteLength}for(const r of Q2.cases.values())if(r.cand)cand+=r.cand.byteLength+r.p0.byteLength+r.p1.byteLength;
 let tamp=0;for(const A of [HLI.loc,HLI.dec])for(const x of A)if(x)tamp+=x.byteLength;return {poses:n,mo:o/1048576,casesMo:cand/1048576,tamponsMo:tamp/1048576}}

function deformeCote(i,S){const t0=performance.now();N.act=S.act;const PE=K.poseEff({f:S.fR,p:S.p});if(S.bake){const q=S.bake.q[i],Dv=S.bake.reg.D,L=ARM.loc[i];for(let k=0;k<Dv.length;k++){const o=Dv[k]*3;L[o]=q[k*3]/32;L[o+1]=q[k*3+1]/32;L[o+2]=q[k*3+2]/32}ARMV[i]++;COU.cle[i]=null}
 else if(O64.cCache||O64.cPartage){const k=PE.f+"|"+PE.p+"|"+(PE.comp||0)+"|"+JSON.stringify(S.act);if(O64.cCache&&COU.cle[i]===k&&COU.m[i]===K.MESH&&COU.L[i]===ARM.loc[i]){STC.coudeCache++}else if(O64.cPartage&&COU.cle[1-i]===k&&COU.m[1-i]===K.MESH&&COU.L[1-i]===ARM.loc[1-i]){ARM.loc[i].set(ARM.loc[1-i]);ARMV[i]++;STC.coudePartage++}else{K.deformeLocal(PE,ARM.loc[i]);ARMV[i]++}COU.cle[i]=k;COU.m[i]=K.MESH;COU.L[i]=ARM.loc[i]}
 else{K.deformeLocal(PE,ARM.loc[i]);ARMV[i]++;COU.cle[i]=null}const t1=performance.now();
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
window.N63={ARMV,COU,ISS,Q2,q2Remplit,q2Memoire,ESSAI,BIB,penBarre,barreDe,setBIBmax:n=>{BIBmax=n},STC,changePersoMembres,libereCtx,get CTXcur(){return CTXcur},B,T63,anneauBras,boucles,REF61,C62,prepareCoude,prepareMains,deformeCote,versMonde,ikPlan,dist,demandePour,pointMain,rot,cross,dot,nrm,add,sub,get ARM(){return ARM},get HAND(){return HAND},S_C4,versCoude,O64,HL,get AXPS(){return AXPS},poseMain,rotAxe,flexion,get BD(){return bandeOK()},BIB,BIBst,get WZ(){return WZ}};
})();
