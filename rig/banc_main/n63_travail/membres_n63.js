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
const B={cell:4.5,morpho:"athletique",epaules:240,uCut:-40,uW:-10,recouvre:2,entree:8,retrait:.97,hyp:{scapula:20}};
window.B63=B;
const T63={coude:0,main:0,raccord:0,monde:0,normales:0,rendu:0,n:0};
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
function poseMain(m,cfg,wf,wd){m.pose=Object.assign({},DEF,CONFIG[cfg]||{});m.pose["wrist.flex"]=wf||0;m.pose["wrist.dev"]=wd||0;m.pose["forearm.rot"]=0;m.maj()}
function prepareMains(){const t0=performance.now();Object.assign(OPT,REF61.OPT);Object.assign(N61,REF61.N61);if(MAINS.length<2)MAINS.push(Main([520,0]));const m=MAINS[0];poseMain(m,"Main ouverte",0,0);
 const nv=MESH.nv,R=new Float32Array(nv*3);for(let v=0;v<nv;v++)versCoude(m.M.pos[v*3],m.M.pos[v*3+1],m.M.pos[v*3+2],v*3,R);
 const L=A.L1+A.L2,xC=L+B.uCut,xW=L+B.uW,keep=[];for(let t=0;t<MESH.I.length;t+=3){let ok=true;for(let k=0;k<3;k++)if(R[MESH.I[t+k]*3]<xC-B.entree)ok=false;if(ok)keep.push(MESH.I[t],MESH.I[t+1],MESH.I[t+2])} // la main entre de 8 px sous la peau du coude (rentrée de 3 %) : pas de fente ni de scintillement à la couture
 // sections à xCut : coude (peau au repos) et main (posée sur l'os), rayon par direction (48 secteurs) autour de leur centre
 const NB=48,sect=(P,n,x0,cy,cz,tol)=>{const r=new Float32Array(NB);for(let v=0;v<n;v++){if(Math.abs(P[v*3]-x0)>tol)continue;const y=P[v*3+1]-cy,z=P[v*3+2]-cz,k=Math.floor(((Math.atan2(y,z)+Math.PI)/(2*Math.PI))*NB)%NB,d=Math.hypot(y,z);if(d>r[k])r[k]=d}
  for(let it=0;it<3;it++)for(let k=0;k<NB;k++)if(!r[k])r[k]=Math.max(r[(k+1)%NB],r[(k+NB-1)%NB]);return r};
 const MA=K.MESH,cA=[K.TC[K.st(xC)],0];let sy=0,sz=0,c=0;for(let v=0;v<nv;v++)if(Math.abs(R[v*3]-xC)<1.5){sy+=R[v*3+1];sz+=R[v*3+2];c++}const cH=[sy/c,sz/c];
 const rA=sect(MA.P,MA.nv,xC,cA[0],cA[1],Math.max(1.6,B.cell*.6)),rH=sect(R,nv,xC,cH[0],cH[1],1.5);
 const TAP=new Float32Array(nv*3),SH=new Float32Array(nv);const sec=(r,y,z)=>{const f=((Math.atan2(y,z)+Math.PI)/(2*Math.PI))*NB-.5,k=Math.floor(f),t=f-k;return r[(k+NB)%NB]*(1-t)+r[(k+1+NB)%NB]*t};
 for(let v=0;v<nv;v++){const x=R[v*3],y=R[v*3+1],z=R[v*3+2];let ty=y,tz=z;if(x<xW){const t=Math.max(0,Math.min(1,(x-xC)/(xW-xC))),s=t*t*(3-2*t),yy=y-cH[0],zz=z-cH[1],ret=x<xC?B.retrait+(1-B.retrait)*Math.max(0,1-(xC-x)/B.entree)*0:(x<xC+B.recouvre+1?B.retrait+(1-B.retrait)*(x-xC)/(B.recouvre+1):1),k=ret*sec(rA,yy,zz)/Math.max(1e-3,sec(rH,yy,zz)),my=cA[0]+yy*k,mz=cA[1]+zz*k;ty=my+(y-my)*s;tz=mz+(z-mz)*s;
   SH[v]=S_C4(xC,ty,tz)+(1-S_C4(xC,ty,tz))*s}else SH[v]=1;TAP[v*3]=0;TAP[v*3+1]=ty-y;TAP[v*3+2]=tz-z}
 HAND={IH:Uint32Array.from(keep),R,TAP,SH,nv,xC,xW,rA,rH,cA,cH,loc:[new Float32Array(nv*3),new Float32Array(nv*3)],ms:performance.now()-t0};return HAND}
// ---------- déformation d'un côté (repère local du coude) ----------
function rotAxe(x,y,z,ang,out,o){if(N.axePS){const {a,u}=AXPS,px=x-a[0],py=y-a[1],pz=z-a[2],c=Math.cos(ang),s=Math.sin(ang),dt=(px*u[0]+py*u[1]+pz*u[2])*(1-c),cx=u[1]*pz-u[2]*py,cy=u[2]*px-u[0]*pz,cz=u[0]*py-u[1]*px;out[o]=a[0]+px*c+cx*s+u[0]*dt;out[o+1]=a[1]+py*c+cy*s+u[1]*dt;out[o+2]=a[2]+pz*c+cz*s+u[2]*dt}else{const c=Math.cos(ang),s=Math.sin(ang);out[o]=x;out[o+1]=y*c-z*s;out[o+2]=y*s+z*c}}
function flexion(out,o,f){const cf=Math.cos(f*D2R),sf=Math.sin(f*D2R),dx=out[o]-A.L1,y=out[o+1];out[o]=A.L1+dx*cf-y*sf;out[o+1]=dx*sf+y*cf}
// point du repère de la main (après poignet, sans torsion) → local du coude déformé (main entière : torsion complète, flexion rigide)
function pointMain(x,y,z,pose,out,o){versCoude(x,y,z,o,out);rotAxe(out[o],out[o+1],out[o+2],-pose.p*D2R,out,o);flexion(out,o,pose.f)}
function deformeCote(i,S){const t0=performance.now();N.act=S.act;const PE=K.poseEff({f:S.fR,p:S.p});K.deformeLocal(PE,ARM.loc[i]);const t1=performance.now();
 const m=MAINS[i];poseMain(m,S.cfg,S.wf,S.wd);const t2=performance.now();const H=m.M.pos,L=HAND.loc[i],pr=-PE.p*D2R,TP=HAND.TAP,SH=HAND.SH,nv=HAND.nv;
 for(let v=0;v<nv;v++){const o=v*3;versCoude(H[o],H[o+1],H[o+2],o,L);L[o+1]+=TP[o+1];L[o+2]+=TP[o+2];rotAxe(L[o],L[o+1],L[o+2],pr*SH[v],L,o);flexion(L,o,PE.f)}
 T63.coude+=t1-t0;T63.main+=t2-t1;T63.raccord+=performance.now()-t2;return PE}
// ---------- monde ----------
// repère du bras : h (humérus, x local), a (sens de la flexion, y local), n = h × a (axe de flexion, z local) ; miroir pour le bras éloigné
function versMonde(loc,n,Rm,S,out){const [h,a,z]=Rm;for(let v=0;v<n;v++){const o=v*3,x=loc[o],y=loc[o+1],w=loc[o+2];out[o]=S[0]+h[0]*x+a[0]*y+z[0]*w;out[o+1]=S[1]+h[1]*x+a[1]*y+z[1]*w;out[o+2]=S[2]+h[2]*x+a[2]*y+z[2]*w}return out}
const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2],nrm=u=>{const l=Math.hypot(...u)||1;return u.map(c=>c/l)},add=(u,v,k=1)=>u.map((c,i)=>c+v[i]*k),sub=(u,v)=>u.map((c,i)=>c-v[i]);
function rot(v,ax,ang){const c=Math.cos(ang),s=Math.sin(ang),k=dot(ax,v)*(1-c),cr=cross(ax,v);return v.map((x,i)=>x*c+cr[i]*s+ax[i]*k)}
// cinématique inverse plane : épaule S, poignet W, normale du plan n (axe de flexion, z local), longueurs L1, L2 INCHANGÉES ; renvoie l'angle de coude nécessaire et le repère du bras
function ikPlan(S,W,n){const L1=A.L1,L2=A.L2,dv=sub(W,S),d=Math.hypot(...dv),dd=Math.max(Math.abs(L1-L2)+1e-6,Math.min(L1+L2,d)),w=nrm(dv);const cf=(dd*dd-L1*L1-L2*L2)/(2*L1*L2),f=Math.acos(Math.max(-1,Math.min(1,cf)))*180/Math.PI;
 const cb=(L1*L1+dd*dd-L2*L2)/(2*L1*dd),b=Math.acos(Math.max(-1,Math.min(1,cb)));const h=nrm(rot(w,n,-b)),a=nrm(cross(n,h));return {f,h,a,z:n,d,dd}}
const dist=(f)=>{const L1=A.L1,L2=A.L2;return Math.sqrt(L1*L1+L2*L2+2*L1*L2*Math.cos(f*D2R))};
// angle demandé qui donne l'angle atteint voulu (inverse de la butée, monotone) ; null si inaccessible
function demandePour(fE,act){N.act=act;if(!N.butee)return fE<=N.amplitude?fE:null;if(N.angleAtteint(N.amplitude).f<fE-1e-6)return null;let lo=fE,hi=N.amplitude;for(let i=0;i<40;i++){const m=(lo+hi)/2;N.angleAtteint(m).f<fE?lo=m:hi=m}return hi}
window.N63={B,T63,REF61,C62,prepareCoude,prepareMains,deformeCote,versMonde,ikPlan,dist,demandePour,pointMain,rot,cross,dot,nrm,add,sub,get ARM(){return ARM},get HAND(){return HAND},S_C4,versCoude};
})();
