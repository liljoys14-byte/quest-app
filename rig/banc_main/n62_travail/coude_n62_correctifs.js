// CORRECTIFS N.62 (tous éteints par défaut = version minimale). Chacun répond à un défaut MESURÉ sur la version minimale (voir diagnostic_N62).
// C1 poidsAnat : poids anatomiques (olécrane et tendon du triceps portés par l'ulna, épicondyles par l'humérus)  ← D1 olécrane à 66 px de l'ulna, D5 épicondyles entraînés de 5 px
// C2 rotInterp : interpolation de l'angle au lieu des positions (distance au pivot conservée)                 ← D2 effondrement du côté de l'olécrane (50 → 13 px), arêtes écrasées à 1 %
// C3 contactPli : contact du pli antérieur (projection sur le plan bissecteur + renflement latéral)           ← D4 avant-bras jusqu'à 39 px dans le bras en flexion profonde
// C4 axePS : pronosupination autour de l'axe anatomique (tête radiale → tête ulnaire), ulna non tordue      ← D6 tête ulnaire déplacée par la torsion autour de l'os
"use strict";
(function(){const K=window.__coude,N=K.N62,A=K.ANAT,D2R=Math.PI/180;
Object.assign(N,{poidsAnat:false,rotInterp:false,contactPli:false,axePS:false,pliMarge:.6,pliSn:.25,pliFondu:12,pliTors:true,rotPost:false,pC:38,pB:24,pliRenfl:.45,pliBande:18,
 liste:[{cle:"poidsAnat",nom:"C1 poids anatomiques (olécrane avec l'ulna)"},{cle:"rotInterp",nom:"C2 interpolation de l'angle"},{cle:"contactPli",nom:"C3 contact du pli antérieur"},{cle:"axePS",nom:"C4 axe anatomique de pronosupination"}],
 stats:{pli_n:0,pli_ms:0}});
function poids(M){const L1=A.L1,L2=A.L2;N.Q=N.rotPost?new Float32Array(M.nv):null;N.ANT=new Uint8Array(M.nv);N.DC=new Float32Array(M.nv);N.TH=new Float32Array(M.nv);for(let v=0;v<M.nv;v++){const x=M.P[v*3],y=M.P[v*3+1],z=M.P[v*3+2];
  if(!N.poidsAnat){M.W[v]=M.Wb[v];N.DC[v]=0;}else{const i=K.st(x),yy=y-K.TC[i],r=Math.hypot(yy,z)||1,sn=yy/r,c2=(z/r)**2,q=Math.max(0,-sn),a=Math.max(0,sn);
   // centre et largeur de la transition selon la direction dans la section : antérieur = pli (pivot), postérieur = au-dessus de l'olécrane, côtés = sous les épicondyles
   const c=L1-N.pC*q*q+14*c2,b=22*a*a+N.pB*q*q+11*c2,t=Math.max(0,Math.min(1,(x-(c-b))/(2*b)));M.W[v]=t*t*(3-2*t);N.DC[v]=c-L1}
  {const i=K.st(x),yy=y-K.TC[i],r=Math.hypot(yy,z)||1;N.ANT[v]=yy/r>N.pliSn?1:0;N.TH[v]=Math.atan2(yy,z)}
  if(N.Q){const i=K.st(x),yy=y-K.TC[i],r=Math.hypot(yy,z)||1,t=Math.max(0,Math.min(1,(-yy/r+.3)/.6));N.Q[v]=t*t*(3-2*t)}
  if(!N.axePS)M.S[v]=M.Sb[v];else{ // part de torsion : nulle sur la crête ulnaire et l'olécrane, pleine côté radial au poignet
   const i=K.st(x),yy=y-K.TC[i],r=Math.hypot(yy,z)||1,u=Math.max(0,Math.min(1,(x-L1)/L2));M.S[v]=u}}}
N.prepare=function(M){poids(M);prepPS(M)};
N.reprepare=function(){const M=K.MESH;poids(M);prepPS(M);K.resetV0()};
// C4 : axe anatomique (repère local, neutre) : tête radiale (côté latéral-antérieur au coude) → tête ulnaire (côté postérieur au poignet)
let AX=null;function prepPS(M){const L1=A.L1,L2=A.L2,iA=K.st(L1+10),iB=K.st(L1+L2-6);const a=[L1+10,K.TC[iA]+.30*K.TH[iA],.35*K.TH[iA]*K.TR[iA]],b=[L1+L2-6,K.TC[iB]-.55*K.TH[iB],0],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d);AX={a,u:d.map(c=>c/l)}}
function rotAxe(p,ang,out,o){const {a,u}=AX,px=p[0]-a[0],py=p[1]-a[1],pz=p[2]-a[2],c=Math.cos(ang),s=Math.sin(ang),dt=px*u[0]+py*u[1]+pz*u[2],cx=u[1]*pz-u[2]*py,cy=u[2]*px-u[0]*pz,cz=u[0]*py-u[1]*px;
 out[o]=a[0]+px*c+cx*s+u[0]*dt*(1-c);out[o+1]=a[1]+py*c+cy*s+u[1]*dt*(1-c);out[o+2]=a[2]+pz*c+cz*s+u[2]*dt*(1-c)}
// la torsion de C4 remplace celle de l'os : on l'applique AVANT la flexion, dans une copie du repos
const tmp={P:null};
N.avant=function(pose){if(!N.axePS){N.Ptw=null;return}const M=K.MESH;if(!tmp.P||tmp.P.length!==M.P.length){tmp.P=new Float32Array(M.P.length);tmp.base=M.P}
 const pr=-pose.p*D2R,P=tmp.base;for(let v=0;v<M.nv;v++){const o=v*3;if(M.W[v]<=0||M.S[v]<=0){tmp.P[o]=P[o];tmp.P[o+1]=P[o+1];tmp.P[o+2]=P[o+2];continue}rotAxe([P[o],P[o+1],P[o+2]],pr*M.S[v],tmp.P,o)}N.Ptw=tmp.P};
// C3 : contact du pli. Côté intérieur de l'angle (m = bissectrice), séparation par le plan bissecteur (normale n). Les sommets passés de l'autre côté sont ramenés sur le plan ;
// la profondeur rendue est redistribuée en renflement latéral (z) dans une bande autour du plan (conservation approximative du volume : les muscles s'écrasent et s'élargissent).
let CMP=null;
N.apres=function(pose,out){if(!N.contactPli||pose.f<8)return;const t0=performance.now(),M=K.MESH,L1=A.L1,f=pose.f*D2R,ux=-1,uy=0,fx=Math.cos(f),fy=Math.sin(f);
 let mx=ux+fx,my=uy+fy;const ml=Math.hypot(mx,my);mx/=ml;my/=ml;let nx=fx-ux,ny=fy-uy;const nl=Math.hypot(nx,ny);nx/=nl;ny/=nl;
 if(!CMP||CMP.length!==M.nv)CMP=new Float32Array(M.nv);CMP.fill(0);let n=0;const W=M.W,mg=N.pliMarge;
 for(let v=0;v<M.nv;v++){if(W[v]>=.5&&N.pliTors){if(Math.sin(N.TH[v]+pose.p*D2R*M.S[v])<=N.pliSn)continue}else if(!N.ANT[v])continue;const o=v*3,dx=out[o]-L1,dy=out[o+1],tm=dx*mx+dy*my;if(tm<=0)continue;const s=dx*nx+dy*ny,fd=Math.min(1,tm/N.pliFondu),fe=fd*fd*(3-2*fd);
  const sc=N.DC[v]*Math.cos(f/2);if(W[v]>=.5&&s<sc+mg){const d=(sc+mg-s)*fe;out[o]+=nx*d;out[o+1]+=ny*d;CMP[v]=d;n++}else if(W[v]<.5&&s>sc-mg){const d=(s-sc+mg)*fe;out[o]-=nx*d;out[o+1]-=ny*d;CMP[v]=d;n++}}
 // renflement : chaque sommet de la bande prend l'écrasement moyen de sa tranche (distance à la bissectrice le long de m) et s'élargit en z
 if(N.pliRenfl>0&&n){const B=N.pliBande,NB=64,acc=new Float32Array(NB),cnt=new Float32Array(NB),RM=new Float32Array(NB);
  for(let v=0;v<M.nv;v++){if(!CMP[v])continue;const o=v*3,dx=out[o]-L1,dy=out[o+1],k=Math.floor((dx*mx+dy*my)/4);if(k<0||k>=NB)continue;acc[k]+=CMP[v];cnt[k]++;RM[k]=Math.max(RM[k],Math.abs(out[o+2]))}
  for(let v=0;v<M.nv;v++){const o=v*3,dx=out[o]-L1,dy=out[o+1],t=dx*mx+dy*my;if(t<=0)continue;const k=Math.floor(t/4);if(k<0||k>=NB||!cnt[k])continue;const s=Math.abs(dx*nx+dy*ny);if(s>B)continue;const fall=.5+.5*Math.cos(Math.PI*s/B),moy=acc[k]/cnt[k],r=Math.max(20,RM[k]);out[o+2]*=1+Math.min(.3,N.pliRenfl*moy/r)*fall}}
 N.stats.pli_n=n;N.stats.pli_ms=performance.now()-t0};
})();
