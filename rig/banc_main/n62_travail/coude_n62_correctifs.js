// CORRECTIFS N.62 (tous éteints par défaut = version minimale). Chacun répond à un défaut MESURÉ sur la version minimale (voir diagnostic_N62).
// C1 poidsAnat : poids anatomiques (olécrane et tendon du triceps portés par l'ulna, épicondyles par l'humérus)  ← D1 olécrane à 66 px de l'ulna, D5 épicondyles entraînés de 5 px
// C2 rotInterp : interpolation de l'angle au lieu des positions (distance au pivot conservée)                 ← D2 effondrement du côté de l'olécrane (50 → 13 px), arêtes écrasées à 1 %
// C3 contactPli : contact du pli antérieur (projection sur le plan bissecteur + renflement latéral)           ← D4 avant-bras jusqu'à 39 px dans le bras en flexion profonde
// C4 axePS : pronosupination autour de l'axe anatomique (tête radiale → tête ulnaire), ulna non tordue      ← D6 tête ulnaire déplacée par la torsion autour de l'os
"use strict";
(function(){const K=window.__coude,N=K.N62,A=K.ANAT,D2R=Math.PI/180;
Object.assign(N,{poidsAnat:false,rotInterp:false,contactPli:false,axePS:false,pliMarge:.6,pliSn:.25,pliMode:"projection",pliTr:.9,pliAZ:1,muscles:false,muTransfert:true,muMax:.2,muLam:6,muGarde:30,muCap:.3,muFlancs:false,psUlna:-115,psA0:0,psA1:180,psUlnaFixe:true,psPlancher:.35,pC:38,pB:40,pliLisse:6,pliLisseXY:false,pliFondu:12,pliTors:true,rotPost:false,pliRenfl:.45,pliBande:18,
 liste:[{cle:"poidsAnat",nom:"C1 poids anatomiques (olécrane avec l'ulna)"},{cle:"rotInterp",nom:"C2 interpolation de l'angle"},{cle:"contactPli",nom:"C3 contact du pli antérieur"},{cle:"axePS",nom:"C4 axe anatomique de pronosupination"},{cle:"muscles",nom:"C6 ventres musculaires (transfert du volume du pli + activation)"}],
 stats:{pli_n:0,pli_ms:0}});
function poids(M){const L1=A.L1,L2=A.L2;N.Q=N.rotPost?new Float32Array(M.nv):null;N.ANT=new Uint8Array(M.nv);N.DC=new Float32Array(M.nv);N.TH=new Float32Array(M.nv);for(let v=0;v<M.nv;v++){const x=M.P[v*3],y=M.P[v*3+1],z=M.P[v*3+2];
  if(!N.poidsAnat){M.W[v]=M.Wb[v];N.DC[v]=0;}else{const i=K.st(x),yy=y-K.TC[i],r=Math.hypot(yy,z)||1,sn=yy/r,c2=(z/r)**2,q=Math.max(0,-sn),a=Math.max(0,sn);
   // centre et largeur de la transition selon la direction dans la section : antérieur = pli (pivot), postérieur = au-dessus de l'olécrane, côtés = sous les épicondyles
   const c=L1-N.pC*q*q+14*c2,b=22*a*a+N.pB*q*q+11*c2,t=Math.max(0,Math.min(1,(x-(c-b))/(2*b)));M.W[v]=t*t*(3-2*t);N.DC[v]=c-L1}
  {const i=K.st(x),yy=y-K.TC[i],r=Math.hypot(yy,z)||1;N.ANT[v]=yy/r>N.pliSn?1:0;N.TH[v]=Math.atan2(yy,z)}
  if(N.Q){const i=K.st(x),yy=y-K.TC[i],r=Math.hypot(yy,z)||1,t=Math.max(0,Math.min(1,(-yy/r+.3)/.6));N.Q[v]=t*t*(3-2*t)}
  if(!N.axePS)M.S[v]=M.Sb[v];else{ // part de torsion : nulle sur la crête ulnaire et l'olécrane, pleine côté radial au poignet
   const i=K.st(x),yy=y-K.TC[i],r=Math.hypot(yy,z)||1,u=Math.max(0,Math.min(1,(x-L1)/L2)),th=Math.atan2(yy,z)*180/Math.PI;let da=Math.abs(th-N.psUlna);if(da>180)da=360-da;const t=Math.max(0,Math.min(1,(da-N.psA0)/N.psA1));M.S[v]=u*(N.psUlnaFixe?N.psPlancher+(1-N.psPlancher)*t*t*(3-2*t):1)}}} // ulna fixe : la peau sur la crête ulnaire ne tourne pas, le côté radial tourne en entier
N.prepare=function(M){poids(M);prepPS(M);prepMuscles(M)};
N.reprepare=function(){const M=K.MESH;poids(M);prepPS(M);prepMuscles(M);K.resetV0()};
// C4 : axe anatomique (repère local, neutre) : tête radiale (côté latéral-antérieur au coude) → tête ulnaire (côté postérieur au poignet)
let AX=null;function prepPS(M){const L1=A.L1,L2=A.L2,iA=K.st(L1+10),iB=K.st(L1+L2-6);const a=[L1+10,K.TC[iA]+.30*K.TH[iA],.35*K.TH[iA]*K.TR[iA]],b=[L1+L2-6,K.TC[iB]-.55*K.TH[iB],0],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d);AX={a,u:d.map(c=>c/l)}}
function rotAxe(p,ang,out,o){const {a,u}=AX,px=p[0]-a[0],py=p[1]-a[1],pz=p[2]-a[2],c=Math.cos(ang),s=Math.sin(ang),dt=px*u[0]+py*u[1]+pz*u[2],cx=u[1]*pz-u[2]*py,cy=u[2]*px-u[0]*pz,cz=u[0]*py-u[1]*px;
 out[o]=a[0]+px*c+cx*s+u[0]*dt*(1-c);out[o+1]=a[1]+py*c+cy*s+u[1]*dt*(1-c);out[o+2]=a[2]+pz*c+cz*s+u[2]*dt*(1-c)}
function rotAxe3(P,o,ang,out){const {a,u}=AX,px=P[o]-a[0],py=P[o+1]-a[1],pz=P[o+2]-a[2],c=Math.cos(ang),s=Math.sin(ang),dt=(px*u[0]+py*u[1]+pz*u[2])*(1-c),cx=u[1]*pz-u[2]*py,cy=u[2]*px-u[0]*pz,cz=u[0]*py-u[1]*px;out[o]=a[0]+px*c+cx*s+u[0]*dt;out[o+1]=a[1]+py*c+cy*s+u[1]*dt;out[o+2]=a[2]+pz*c+cz*s+u[2]*dt}
// la torsion de C4 remplace celle de l'os : on l'applique AVANT la flexion, dans une copie du repos
const tmp={P:null};
N.avant=function(pose){if(!N.axePS){N.Ptw=null;return}const M=K.MESH;if(!tmp.P||tmp.P.length!==M.P.length){tmp.P=new Float32Array(M.P.length);tmp.base=M.P}
 const pr=-pose.p*D2R,P=tmp.base;for(let v=0;v<M.nv;v++){const o=v*3;if(M.W[v]<=0||M.S[v]<=0){tmp.P[o]=P[o];tmp.P[o+1]=P[o+1];tmp.P[o+2]=P[o+2];continue}rotAxe3(P,o,pr*M.S[v],tmp.P)}N.Ptw=tmp.P};
// C3 : contact du pli. Côté intérieur de l'angle (m = bissectrice), séparation par le plan bissecteur (normale n). Les sommets passés de l'autre côté sont ramenés sur le plan ;
// la profondeur rendue est redistribuée en renflement latéral (z) dans une bande autour du plan (conservation approximative du volume : les muscles s'écrasent et s'élargissent).
let CMP=null;
// C5 (consolidation) : COMPRESSION EN COLONNE. Au lieu d'écraser la peau sur le plan, chaque côté comprime son épaisseur de tissu mou T (fraction de la demi-largeur locale, donc proportionnelle à la morphologie)
// entre le plan de contact et l'intérieur ; le rapport de compression r de la tranche donne l'élargissement latéral r^(−aZ) (tissu incompressible) qui s'éteint vers l'intérieur.
// lissage du champ de déplacement (Jacobi sur le voisinage du maillage) : supprime la couture entre les deux côtés du pli
let DSP=null,ACT=null,DS2=null;
function lisseDep(M,out){const nv=M.nv;let act=[];for(let v=0;v<nv;v++)if(ACT[v])act.push(v);if(!act.length)return;
 for(let r=0;r<2;r++){const nw=[];for(const v of act)for(const u of M.adj[v])if(!ACT[u]){ACT[u]=1;nw.push(u)}act=act.concat(nw)}
 for(let it=0;it<N.pliLisse;it++){for(const v of act){const A_=M.adj[v];let sx=DSP[v*3],sy=DSP[v*3+1],sz=DSP[v*3+2];for(const u of A_){sx+=DSP[u*3];sy+=DSP[u*3+1];sz+=DSP[u*3+2]}const k=1/(A_.length+1);DS2[v*3]=sx*k;DS2[v*3+1]=sy*k;DS2[v*3+2]=sz*k}for(const v of act){if(N.pliLisseXY){DSP[v*3]=DS2[v*3];DSP[v*3+1]=DS2[v*3+1]}DSP[v*3+2]=DS2[v*3+2]}}
 for(const v of act){out[v*3]+=DSP[v*3];out[v*3+1]+=DSP[v*3+1];out[v*3+2]+=DSP[v*3+2]}}
function colonne(pose,out){if(!DSP||DSP.length!==K.MESH.nv*3){DSP=new Float32Array(K.MESH.nv*3);DS2=new Float32Array(K.MESH.nv*3);ACT=new Uint8Array(K.MESH.nv)}DSP.fill(0);ACT.fill(0);const M=K.MESH,L1=A.L1,f=pose.f*D2R,fx=Math.cos(f),fy=Math.sin(f);let mx=fx-1,my=fy;const ml=Math.hypot(mx,my);mx/=ml;my/=ml;let nx=fx+1,ny=fy;const nl=Math.hypot(nx,ny);nx/=nl;ny/=nl;
 const W=M.W,mg=N.pliMarge,NB=80,PAS=4,D=[new Float32Array(NB),new Float32Array(NB)],T=N.pliTr*K.TH[K.st(L1)],cf=Math.cos(f/2);
 const sel=v=>{if(W[v]>=.5&&N.pliTors)return Math.sin(N.TH[v]+pose.p*D2R*M.S[v])>N.pliSn;return !!N.ANT[v]};
 for(let v=0;v<M.nv;v++){if(!sel(v))continue;const o=v*3,dx=out[o]-L1,dy=out[o+1],tm=dx*mx+dy*my;if(tm<=0)continue;const k=Math.floor(tm/PAS);if(k>=NB)continue;const sd=W[v]>=.5?1:0,s=dx*nx+dy*ny,sc=N.DC[v]*cf,so=sd?s-sc:sc-s;if(so<mg){const p=mg-so;if(p>D[sd][k])D[sd][k]=p}}
 for(const Ds of D){const c=Ds.slice();for(let k=0;k<NB;k++){let m=0;for(let j=-3;j<=3;j++){const q=k+j;if(q>=0&&q<NB)m=Math.max(m,c[q]*(1-Math.abs(j)/4))}Ds[k]=m}}
 let n=0;for(let v=0;v<M.nv;v++){if(!sel(v))continue;const o=v*3,dx=out[o]-L1,dy=out[o+1],tm=dx*mx+dy*my;if(tm<=0)continue;const k=Math.min(NB-1,Math.floor(tm/PAS)),sd=W[v]>=.5?1:0,Dk=D[sd][k];if(Dk<=0)continue;
  const s=dx*nx+dy*ny,sc=N.DC[v]*cf,so=sd?s-sc:sc-s;if(so>=T)continue;const fd=Math.min(1,tm/N.pliFondu),fe=fd*fd*(3-2*fd),so2=mg+(so+Dk-mg)*(T-mg)/(T+Dk-mg),dl=(so2-so)*fe,sg=sd?1:-1;
  DSP[o]=nx*dl*sg;DSP[o+1]=ny*dl*sg;const r=(T-mg)/(T+Dk-mg),u=Math.max(0,Math.min(1,so2/T)),fall=1-u*u*(3-2*u);DSP[o+2]=out[o+2]*(N.pliAZ==='aire'?Dk/(.5*T):Math.pow(r,-N.pliAZ)-1)*fall*fe;ACT[v]=1;n++}
 lisseDep(M,out); // 'aire' : conservation exacte de l'aire de la tranche (écrasement D sur la largeur = élargissement intégré sur l'épaisseur T, moyenne de la décroissance 0,5)
 N.stats.pli_n=n}
// C6 VENTRES MUSCULAIRES : (a) transfert du volume écrasé dans le pli vers les ventres voisins du même côté (bras : biceps et brachial ; avant-bras : fléchisseurs et brachio-radial), calculé pour rendre exactement le volume retiré ;
// (b) ACTIVATION indépendante de l'angle (0 = détendu, 1 = contracté) : gonflement de chaque ventre de 12 % de son rayon au maximum (proportionnel à la morphologie).
// Déplacement le long de la normale de repos tournée avec son os ; appartenance au muscle par la distance à sa surface implicite, profil en fuseau.
const PERTE=[0,0],MU={A:null,N0:null,k:null,g:null,S:null};
N.act={biceps:0,triceps:0,brachial:0,brachioradial:0,flechisseurs:0,extenseurs:0};
const CLE={"biceps":"biceps","brachial":"brachial","triceps long":"triceps","triceps latéral":"triceps","brachio-radial":"brachioradial","fléchisseurs":"flechisseurs","extenseurs":"extenseurs"};
const RECOIT=[["biceps","brachial"],["fléchisseurs","brachio-radial"]];
function prepMuscles(M){const nv=M.nv,A_=new Float32Array(nv),I=M.I,P=M.P;for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],ar=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)/6;A_[I[t]]+=ar;A_[I[t+1]]+=ar;A_[I[t+2]]+=ar}
 const N0=K.normales(P,I,new Float32Array(nv*3)),pr=K.PRIMS,k=new Int8Array(nv).fill(-1),g=new Float32Array(nv);
 for(let v=0;v<nv;v++){const x=P[v*3],y=P[v*3+1],z=P[v*3+2];let best=-1,bd=1e9;for(let j=0;j<pr.length;j++){if(!CLE[pr[j].nom])continue;const m=pr[j];if(x<m.xa-5||x>m.xb+5)continue;const d=K.muscle(m,x,y,z);if(d<bd){bd=d;best=j}}
  if(best<0)continue;const m=pr[best],sm=(x-m.xa)/m.len,prof=Math.pow(Math.sin(Math.PI*Math.max(0,Math.min(1,sm))),1.2),near=Math.max(0,1-Math.max(0,bd)/N.muLam);k[v]=best;g[v]=near*near*prof}
 const S={};for(let v=0;v<nv;v++)if(k[v]>=0){const nm=pr[k[v]].nom;S[nm]=(S[nm]||0)+g[v]*A_[v]}
 Object.assign(MU,{A:A_,N0,k,g,S})}
function ventres(pose,out){const M=K.MESH,pr=K.PRIMS,f=pose.f*D2R,cf=Math.cos(f),sf=Math.sin(f),pa=-pose.p*D2R,amp={},L1=A.L1,nv=M.nv;
 if(!MU.att||MU.att.length!==nv)MU.att=new Float32Array(nv);const att=MU.att,fx=Math.cos(f),fy=Math.sin(f);let mx=fx-1,my=fy;const ml=Math.hypot(mx,my)||1;mx/=ml;my/=ml;let nx_=fx+1,ny_=fy;const nl=Math.hypot(nx_,ny_)||1;nx_/=nl;ny_/=nl;const B=N.muGarde,dyn={};
 // atténuation près du plan de contact (le gonflement se fait sur la face libre du ventre, pas contre l'autre segment)
 for(let v=0;v<nv;v++){const j=MU.k[v];if(j<0){att[v]=0;continue}let a=1;if(pose.f>=8){const dx=out[v*3]-L1,dy=out[v*3+1],tm=dx*mx+dy*my;if(tm>0){const s=Math.abs(dx*nx_+dy*ny_-N.DC[v]*Math.cos(f/2)),u=Math.min(1,s/B);a=u*u*(3-2*u);if(N.muFlancs){const lz=Math.abs(MU.N0[v*3+2]);a=Math.max(a,lz*lz)}}}att[v]=a;const nm=pr[j].nom;dyn[nm]=(dyn[nm]||0)+MU.g[v]*a*MU.A[v]}
 for(const p of pr){const c=CLE[p.nom];if(!c)continue;amp[p.nom]=(N.act[c]||0)*N.muMax*K.rayonContour((p.xa+p.xb)/2,p.t)*p.ep}
 N.__dbg={S:MU.S,dyn,perte:PERTE.slice()};if(N.contactPli&&N.muTransfert)for(let sd=0;sd<2;sd++){const L=RECOIT[sd],tot=L.reduce((a,nm)=>a+(dyn[nm]||0),0);if(tot>0)for(const nm of L){const p=pr.find(q=>q.nom===nm),cap=N.muCap*K.rayonContour((p.xa+p.xb)/2,p.t)*p.ep;amp[nm]=(amp[nm]||0)+Math.min(cap,PERTE[sd]/tot)}}
 for(let v=0;v<nv;v++){const j=MU.k[v];if(j<0)continue;const b=amp[pr[j].nom];if(!b)continue;const d=b*MU.g[v]*att[v];if(!d)continue;let nx=MU.N0[v*3],ny=MU.N0[v*3+1],nz=MU.N0[v*3+2];
  if(M.W[v]>=.5){const a=pa*M.S[v],ca=Math.cos(a),sa=Math.sin(a),y1=ny*ca-nz*sa,z1=ny*sa+nz*ca;ny=y1;nz=z1;const x2=nx*cf-ny*sf,y2=nx*sf+ny*cf;nx=x2;ny=y2}
  out[v*3]+=nx*d;out[v*3+1]+=ny*d;out[v*3+2]+=nz*d}}
N.apres=function(pose,out){PERTE[0]=PERTE[1]=0;if(N.muscles&&(!N.contactPli||pose.f<8)){ventres(pose,out);return}if(!N.contactPli||pose.f<8)return;if(N.pliMode==="colonne"){const t0=performance.now();colonne(pose,out);N.stats.pli_ms=performance.now()-t0;return}const t0=performance.now(),M=K.MESH,L1=A.L1,f=pose.f*D2R,ux=-1,uy=0,fx=Math.cos(f),fy=Math.sin(f);
 let mx=ux+fx,my=uy+fy;const ml=Math.hypot(mx,my);mx/=ml;my/=ml;let nx=fx-ux,ny=fy-uy;const nl=Math.hypot(nx,ny);nx/=nl;ny/=nl;
 if(!CMP||CMP.length!==M.nv)CMP=new Float32Array(M.nv);CMP.fill(0);let n=0;const W=M.W,mg=N.pliMarge;
 for(let v=0;v<M.nv;v++){if(W[v]>=.5&&N.pliTors){if(Math.sin(N.TH[v]+pose.p*D2R*M.S[v])<=N.pliSn)continue}else if(!N.ANT[v])continue;const o=v*3,dx=out[o]-L1,dy=out[o+1],tm=dx*mx+dy*my;if(tm<=0)continue;const s=dx*nx+dy*ny,fd=Math.min(1,tm/N.pliFondu),fe=fd*fd*(3-2*fd);
  const sc=N.DC[v]*Math.cos(f/2);if(W[v]>=.5&&s<sc+mg){const d=(sc+mg-s)*fe;out[o]+=nx*d;out[o+1]+=ny*d;CMP[v]=d;PERTE[1]+=d*MU.A[v];n++}else if(W[v]<.5&&s>sc-mg){const d=(s-sc+mg)*fe;out[o]-=nx*d;out[o+1]-=ny*d;CMP[v]=d;PERTE[0]+=d*MU.A[v];n++}}
 if(N.muscles)ventres(pose,out);
 // renflement : chaque sommet de la bande prend l'écrasement moyen de sa tranche (distance à la bissectrice le long de m) et s'élargit en z
 if(N.pliRenfl>0&&n){const B=N.pliBande,NB=64,acc=new Float32Array(NB),cnt=new Float32Array(NB),RM=new Float32Array(NB);
  for(let v=0;v<M.nv;v++){if(!CMP[v])continue;const o=v*3,dx=out[o]-L1,dy=out[o+1],k=Math.floor((dx*mx+dy*my)/4);if(k<0||k>=NB)continue;acc[k]+=CMP[v];cnt[k]++;RM[k]=Math.max(RM[k],Math.abs(out[o+2]))}
  for(let v=0;v<M.nv;v++){const o=v*3,dx=out[o]-L1,dy=out[o+1],t=dx*mx+dy*my;if(t<=0)continue;const k=Math.floor(t/4);if(k<0||k>=NB||!cnt[k])continue;const s=Math.abs(dx*nx+dy*ny);if(s>B)continue;const fall=.5+.5*Math.cos(Math.PI*s/B),moy=acc[k]/cnt[k],r=Math.max(20,RM[k]);out[o+2]*=1+Math.min(.3,N.pliRenfl*moy/r)*fall}}
 N.stats.pli_n=n;N.stats.pli_ms=performance.now()-t0};
})();
