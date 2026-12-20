// CORRECTIFS N.62 (tous éteints par défaut = version minimale). Chacun répond à un défaut MESURÉ sur la version minimale (voir diagnostic_N62).
// C1 poidsAnat : poids anatomiques (olécrane et tendon du triceps portés par l'ulna, épicondyles par l'humérus)  ← D1 olécrane à 66 px de l'ulna, D5 épicondyles entraînés de 5 px
// C2 rotInterp : interpolation de l'angle au lieu des positions (distance au pivot conservée)                 ← D2 effondrement du côté de l'olécrane (50 → 13 px), arêtes écrasées à 1 %
// C3 contactPli : contact du pli antérieur (projection sur le plan bissecteur + renflement latéral)           ← D4 avant-bras jusqu'à 39 px dans le bras en flexion profonde
// C4 axePS : pronosupination autour de l'axe anatomique (tête radiale → tête ulnaire), ulna non tordue      ← D6 tête ulnaire déplacée par la torsion autour de l'os
"use strict";
(function(){const K=window.__coude,N=K.N62,A=K.ANAT,D2R=Math.PI/180;
Object.assign(N,{poidsAnat:false,rotInterp:false,contactPli:false,axePS:false,pliMarge:.6,pliSn:.25,pliMode:"projection",pliTr:.9,pliAZ:1,muscles:false,muTransfert:true,muMax:.2,muLam:6,muGarde:30,muCap:.3,muFlancs:false,psUlna:-115,psA0:0,psA1:180,psUlnaFixe:true,psPlancher:.35,pC:38,pB:40,pliLisse:6,pliLisseXY:false,pliFondu:12,pliTors:true,rotPost:false,pliRenfl:.45,pliBande:18,
 liste:[{cle:"poidsAnat",nom:"C1 poids anatomiques (olécrane avec l'ulna)"},{cle:"rotInterp",nom:"C2 interpolation de l'angle"},{cle:"contactPli",nom:"C3 contact du pli antérieur"},{cle:"axePS",nom:"C4 axe anatomique de pronosupination"},{cle:"muscles",nom:"C6 ventres musculaires (transfert du volume du pli + activation)"},{cle:"pointe",nom:"C8 pointe du coude adoucie (lissage de Taubin, sans perte de volume)"},{cle:"pliArc",nom:"C9 pli intérieur arqué (le biceps entre dans l'avant-bras au milieu)"},{cle:"butee",nom:"C7 butée naturelle par contact (angle atteint < angle demandé)"}],
 stats:{pli_n:0,pli_ms:0,contact_ms:0,ventres_ms:0},pointe:false,pointeIt:4,pointeR:60,pliArc:false,pliCourbe:.15,butee:false,buteeOmega1:.02,buteeOmega2:.179,buteePas:4,amplitude:150,tableMax:180});
function poids(M){const L1=A.L1,L2=A.L2;N.Q=N.rotPost?new Float32Array(M.nv):null;N.ANT=new Uint8Array(M.nv);N.DC=new Float32Array(M.nv);N.TH=new Float32Array(M.nv);for(let v=0;v<M.nv;v++){const x=M.P[v*3],y=M.P[v*3+1],z=M.P[v*3+2];
  if(!N.poidsAnat){M.W[v]=M.Wb[v];N.DC[v]=0;}else{const i=K.st(x),yy=y-K.TC[i],r=Math.hypot(yy,z)||1,sn=yy/r,c2=(z/r)**2,q=Math.max(0,-sn),a=Math.max(0,sn);
   // centre et largeur de la transition selon la direction dans la section : antérieur = pli (pivot), postérieur = au-dessus de l'olécrane, côtés = sous les épicondyles
   const c=L1-N.pC*q*q+14*c2,b=22*a*a+N.pB*q*q+11*c2,t=Math.max(0,Math.min(1,(x-(c-b))/(2*b)));M.W[v]=t*t*(3-2*t);N.DC[v]=c-L1}
  {const i=K.st(x),yy=y-K.TC[i],r=Math.hypot(yy,z)||1;N.ANT[v]=yy/r>N.pliSn?1:0;N.TH[v]=Math.atan2(yy,z)}
  if(N.Q){const i=K.st(x),yy=y-K.TC[i],r=Math.hypot(yy,z)||1,t=Math.max(0,Math.min(1,(-yy/r+.3)/.6));N.Q[v]=t*t*(3-2*t)}
  if(!N.axePS)M.S[v]=M.Sb[v];else{ // part de torsion : nulle sur la crête ulnaire et l'olécrane, pleine côté radial au poignet
   const i=K.st(x),yy=y-K.TC[i],r=Math.hypot(yy,z)||1,u=Math.max(0,Math.min(1,(x-L1)/L2)),th=Math.atan2(yy,z)*180/Math.PI;let da=Math.abs(th-N.psUlna);if(da>180)da=360-da;const t=Math.max(0,Math.min(1,(da-N.psA0)/N.psA1));M.S[v]=u*(N.psUlnaFixe?N.psPlancher+(1-N.psPlancher)*t*t*(3-2*t):1)}}} // ulna fixe : la peau sur la crête ulnaire ne tourne pas, le côté radial tourne en entier
N.prepare=function(M){tmp.L=null;poids(M);prepPS(M);prepMuscles(M);prepArc(M);prepPointe(M)};
N.reprepare=function(){tmp.L=null;const M=K.MESH;poids(M);prepPS(M);prepMuscles(M);prepArc(M);prepPointe(M);K.resetV0()};
// C4 : axe anatomique (repère local, neutre) : tête radiale (côté latéral-antérieur au coude) → tête ulnaire (côté postérieur au poignet)
// C9 : décalage du plan de contact selon la position latérale au repos : +pliCourbe·demi-largeur au milieu (z = 0), nul sur les flancs ; même surface pour les deux côtés (contact cohérent)
let ARC=null;function prepArc(M){ARC=new Float32Array(M.nv);for(let v=0;v<M.nv;v++){const x=M.P[v*3],z=M.P[v*3+2],i=K.st(x),Hz=K.TH[i]*K.TR[i],u=Math.max(0,1-(z/Hz)**2);ARC[v]=N.pliCourbe*K.TH[i]*u}}
// C8 : lissage de Taubin (λ .5 / μ −.53, sans rétrécissement) du côté postérieur près du coude, d'autant plus fort que le coude est plié ; masque fixé au repos
let PM=null,PL=null,PT=null;function prepPointe(M){const L1=A.L1,w=new Float32Array(M.nv),L=[];for(let v=0;v<M.nv;v++){const x=M.P[v*3],y=M.P[v*3+1],z=M.P[v*3+2],i=K.st(x),yy=y-K.TC[i],r=Math.hypot(yy,z)||1,q=Math.max(0,Math.min(1,(-yy/r+.1)/.6)),d=Math.max(0,1-Math.abs(x-L1)/N.pointeR),k=q*q*(3-2*q)*d*d*(3-2*d);if(k>0){w[v]=k;L.push(v)}}PM=w;PL=Uint32Array.from(L);PT=new Float32Array(L.length*3)}
function pointe(pose,out){const M=K.MESH,g=Math.min(1,pose.f/120);if(g<=0||!PL)return;for(let it=0;it<N.pointeIt*2;it++){const lam=it%2?-.53:.5;for(let q=0;q<PL.length;q++){const v=PL[q],Aj=M.adj[v];let sx=0,sy=0,sz=0;for(const u of Aj){sx+=out[u*3];sy+=out[u*3+1];sz+=out[u*3+2]}const n=Aj.length||1,k=lam*PM[v]*g;PT[q*3]=out[v*3]+k*(sx/n-out[v*3]);PT[q*3+1]=out[v*3+1]+k*(sy/n-out[v*3+1]);PT[q*3+2]=out[v*3+2]+k*(sz/n-out[v*3+2])}for(let q=0;q<PL.length;q++){const v=PL[q];out[v*3]=PT[q*3];out[v*3+1]=PT[q*3+1];out[v*3+2]=PT[q*3+2]}}}
let AX=null;function prepPS(M){const L1=A.L1,L2=A.L2,iA=K.st(L1+10),iB=K.st(L1+L2-6);const a=[L1+10,K.TC[iA]+.30*K.TH[iA],.35*K.TH[iA]*K.TR[iA]],b=[L1+L2-6,K.TC[iB]-.55*K.TH[iB],0],d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d);AX={a,u:d.map(c=>c/l)}}
function rotAxe(p,ang,out,o){const {a,u}=AX,px=p[0]-a[0],py=p[1]-a[1],pz=p[2]-a[2],c=Math.cos(ang),s=Math.sin(ang),dt=px*u[0]+py*u[1]+pz*u[2],cx=u[1]*pz-u[2]*py,cy=u[2]*px-u[0]*pz,cz=u[0]*py-u[1]*px;
 out[o]=a[0]+px*c+cx*s+u[0]*dt*(1-c);out[o+1]=a[1]+py*c+cy*s+u[1]*dt*(1-c);out[o+2]=a[2]+pz*c+cz*s+u[2]*dt*(1-c)}
function rotAxe3(P,o,ang,out){const {a,u}=AX,px=P[o]-a[0],py=P[o+1]-a[1],pz=P[o+2]-a[2],c=Math.cos(ang),s=Math.sin(ang),dt=(px*u[0]+py*u[1]+pz*u[2])*(1-c),cx=u[1]*pz-u[2]*py,cy=u[2]*px-u[0]*pz,cz=u[0]*py-u[1]*px;out[o]=a[0]+px*c+cx*s+u[0]*dt;out[o+1]=a[1]+py*c+cy*s+u[1]*dt;out[o+2]=a[2]+pz*c+cz*s+u[2]*dt}
// la torsion de C4 remplace celle de l'os : on l'applique AVANT la flexion, dans une copie du repos
const tmp={P:null};
N.avant=function(pose){if(!N.axePS){N.Ptw=null;return}const M=K.MESH;if(!tmp.P||tmp.P.length!==M.P.length||tmp.base!==M.P){tmp.P=new Float32Array(M.P.length);tmp.base=M.P;tmp.L=null}
 if(!tmp.L||tmp.M!==M||tmp.sig!==M.S){tmp.P.set(M.P);const L=[];for(let v=0;v<M.nv;v++)if(M.W[v]>0&&M.S[v]>0)L.push(v);tmp.L=Uint32Array.from(L);tmp.M=M;tmp.sig=M.S} // adaptatif : seuls les sommets tordus sont réécrits
 const pr=-pose.p*D2R,P=tmp.base,LS=tmp.L;for(let q=0;q<LS.length;q++){const v=LS[q];rotAxe3(P,v*3,pr*M.S[v],tmp.P)}N.Ptw=tmp.P};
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
 const liste=[];for(let v=0;v<nv;v++)if(k[v]>=0&&g[v]>0)liste.push(v);Object.assign(MU,{A:A_,N0,k,g,S,liste:Uint32Array.from(liste)})}
function ventres(pose,out){const tv=performance.now();let actif=false;for(const c in N.act)if(N.act[c]>0)actif=true;if(!actif&&!(N.contactPli&&N.muTransfert&&(PERTE[0]>0||PERTE[1]>0))){N.stats.ventres_ms=performance.now()-tv;return} // adaptatif : rien à gonfler
 const M=K.MESH,pr=K.PRIMS,f=pose.f*D2R,cf=Math.cos(f),sf=Math.sin(f),pa=-pose.p*D2R,amp={},L1=A.L1,nv=M.nv;
 if(!MU.att||MU.att.length!==nv)MU.att=new Float32Array(nv);const att=MU.att,fx=Math.cos(f),fy=Math.sin(f);let mx=fx-1,my=fy;const ml=Math.hypot(mx,my)||1;mx/=ml;my/=ml;let nx_=fx+1,ny_=fy;const nl=Math.hypot(nx_,ny_)||1;nx_/=nl;ny_/=nl;const B=N.muGarde,dyn={};
 // atténuation près du plan de contact (le gonflement se fait sur la face libre du ventre, pas contre l'autre segment)
 const LV=MU.liste;for(let q=0;q<LV.length;q++){const v=LV[q],j=MU.k[v];let a=1;if(pose.f>=8){const dx=out[v*3]-L1,dy=out[v*3+1],tm=dx*mx+dy*my;if(tm>0){const s=Math.abs(dx*nx_+dy*ny_-N.DC[v]*Math.cos(f/2)),u=Math.min(1,s/B);a=u*u*(3-2*u);if(N.muFlancs){const lz=Math.abs(MU.N0[v*3+2]);a=Math.max(a,lz*lz)}}}att[v]=a;const nm=pr[j].nom;dyn[nm]=(dyn[nm]||0)+MU.g[v]*a*MU.A[v]}
 for(const p of pr){const c=CLE[p.nom];if(!c)continue;amp[p.nom]=(N.act[c]||0)*N.muMax*K.rayonContour((p.xa+p.xb)/2,p.t)*p.ep}
 N.__dbg={S:MU.S,dyn,perte:PERTE.slice()};if(N.contactPli&&N.muTransfert)for(let sd=0;sd<2;sd++){const L=RECOIT[sd],tot=L.reduce((a,nm)=>a+(dyn[nm]||0),0);if(tot>0)for(const nm of L){const p=pr.find(q=>q.nom===nm),cap=N.muCap*K.rayonContour((p.xa+p.xb)/2,p.t)*p.ep;amp[nm]=(amp[nm]||0)+Math.min(cap,PERTE[sd]/tot)}}
 for(let q=0;q<LV.length;q++){const v=LV[q],j=MU.k[v];const b=amp[pr[j].nom];if(!b)continue;const d=b*MU.g[v]*att[v];if(!d)continue;let nx=MU.N0[v*3],ny=MU.N0[v*3+1],nz=MU.N0[v*3+2];
  if(M.W[v]>=.5){const a=pa*M.S[v],ca=Math.cos(a),sa=Math.sin(a),y1=ny*ca-nz*sa,z1=ny*sa+nz*ca;ny=y1;nz=z1;const x2=nx*cf-ny*sf,y2=nx*sf+ny*cf;nx=x2;ny=y2}
  out[v*3]+=nx*d;out[v*3+1]+=ny*d;out[v*3+2]+=nz*d}N.stats.ventres_ms=performance.now()-tv}
N.apres=function(pose,out){apres0(pose,out);if(N.pointe){const t=performance.now();pointe(pose,out);N.stats.pointe_ms=performance.now()-t}};
function apres0(pose,out){PERTE[0]=PERTE[1]=0;if(N.muscles&&(!N.contactPli||pose.f<8)){ventres(pose,out);return}if(!N.contactPli||pose.f<8)return;if(N.pliMode==="colonne"){const t0=performance.now();colonne(pose,out);N.stats.pli_ms=performance.now()-t0;return}const t0=performance.now(),M=K.MESH,L1=A.L1,f=pose.f*D2R,ux=-1,uy=0,fx=Math.cos(f),fy=Math.sin(f);
 let mx=ux+fx,my=uy+fy;const ml=Math.hypot(mx,my);mx/=ml;my/=ml;let nx=fx-ux,ny=fy-uy;const nl=Math.hypot(nx,ny);nx/=nl;ny/=nl;
 if(!CMP||CMP.length!==M.nv)CMP=new Float32Array(M.nv);CMP.fill(0);let n=0;const W=M.W,mg=N.pliMarge;
 for(let v=0;v<M.nv;v++){const o=v*3,dx=out[o]-L1,dy=out[o+1],tm=dx*mx+dy*my;if(tm<=0)continue;if(W[v]>=.5&&N.pliTors){if(Math.sin(N.TH[v]+pose.p*D2R*M.S[v])<=N.pliSn)continue}else if(!N.ANT[v])continue;/* test du demi-espace (bon marché) avant la sélection antérieure */const s=dx*nx+dy*ny,fd=Math.min(1,tm/N.pliFondu),fe=fd*fd*(3-2*fd);
  const sc=N.DC[v]*Math.cos(f/2)+(N.pliArc?ARC[v]*fe:0);if(W[v]>=.5&&s<sc+mg){const d=(sc+mg-s)*fe;out[o]+=nx*d;out[o+1]+=ny*d;CMP[v]=d;PERTE[1]+=d*MU.A[v];n++}else if(W[v]<.5&&s>sc-mg){const d=(s-sc+mg)*fe;out[o]-=nx*d;out[o+1]-=ny*d;CMP[v]=d;PERTE[0]+=d*MU.A[v];n++}}
 N.stats.contact_ms=performance.now()-t0;if(N.muscles)ventres(pose,out);
 // renflement : chaque sommet de la bande prend l'écrasement moyen de sa tranche (distance à la bissectrice le long de m) et s'élargit en z
 if(N.pliRenfl>0&&n){const B=N.pliBande,NB=64,acc=new Float32Array(NB),cnt=new Float32Array(NB),RM=new Float32Array(NB);
  for(let v=0;v<M.nv;v++){if(!CMP[v])continue;const o=v*3,dx=out[o]-L1,dy=out[o+1],k=Math.floor((dx*mx+dy*my)/4);if(k<0||k>=NB)continue;acc[k]+=CMP[v];cnt[k]++;RM[k]=Math.max(RM[k],Math.abs(out[o+2]))}
  for(let v=0;v<M.nv;v++){const o=v*3,dx=out[o]-L1,dy=out[o+1],t=dx*mx+dy*my;if(t<=0)continue;const k=Math.floor(t/4);if(k<0||k>=NB||!cnt[k])continue;const s=Math.abs(dx*nx+dy*ny);if(s>B)continue;const fall=.5+.5*Math.cos(Math.PI*s/B),moy=acc[k]/cnt[k],r=Math.max(20,RM[k]);out[o+2]*=1+Math.min(.3,N.pliRenfl*moy/r)*fall}}
 N.stats.pli_n=n;N.stats.pli_ms=performance.now()-t0}
// C7 BUTÉE NATURELLE PAR CONTACT (N.62, 20h43) : l'angle ATTEINT découle de la géométrie réelle de la morphologie, pas d'une valeur fixe.
// Table du RECOUVREMENT RIGIDE des volumes au repos (intérieur du champ implicite) : part du volume de l'avant-bras (x > L1+12) qui entrerait dans le bras (x < L1−12) si l'on tournait l'avant-bras de f,
// en % du volume du bras ; calculée pour l'activation 0 et pour les ventres antérieurs contractés (même gonflement que C6 : +muMax du rayon), interpolée selon l'activation (aucune boucle).
// Ω1 = 2 % : recouvrement où le transfert C6 sature (mesuré : 1,9 à 2,1 % pour les trois morphologies) ; jusque-là les tissus absorbent tout, angle atteint = angle demandé.
// Ω2 = recouvrement de tassement complet, étalonné UNE fois sur la morphologie de référence (athlétique : environ 143° atteints pour 150° demandés, ordre de grandeur de la flexion active d'un homme jeune) ;
// f1 et f* découlent ensuite de la géométrie de chaque morphologie. Au-delà de f1 : fE = f1 + Δ·tanh((fR − f1)/Δ), Δ = f* − f1 (pente 1 au début de la résistance, tend vers f*).
const BT={T0:null,T1:null,ms:0,morpho:null};
const ANTE=["biceps","brachial","brachio-radial","fléchisseurs","tendon du biceps"];
function tableRecouvrement(gonfle){const L1=A.L1,h=N.buteePas,pr=K.PRIMS;for(const p of pr)p.gonfle=ANTE.includes(p.nom)?gonfle:0;
 const pts=[];let va=0;for(let x=A.x0+h/2;x<A.x1;x+=h)for(let y=-78;y<78;y+=h)for(let z=-72;z<72;z+=h){if(Math.abs(x-L1)<12)continue;if(K.champ(x,y,z)<0){if(x>L1)pts.push(x,y,z);else va++}}
 const T=[];for(let f=0;f<=N.tableMax;f+=2){const c=Math.cos(f*D2R),s=Math.sin(f*D2R);let n=0;for(let i=0;i<pts.length;i+=3){const dx=pts[i]-L1,y=pts[i+1],px=L1+dx*c-y*s;if(px>=L1-12)continue;const py=dx*s+y*c;if(K.champ(px,py,pts[i+2])<0)n++}T.push(n/va)}
 for(const p of pr)p.gonfle=0;return T}
function prepareButee(){const cb=A.morpho+"|"+N.muMax+"|"+N.buteePas,c=N.buteeCache&&N.buteeCache[cb];if(c){BT.T0=c.T0;BT.T1=c.T1;BT.ms=0;BT.morpho=A.morpho;return}const t0=performance.now();BT.T0=tableRecouvrement(0);BT.T1=tableRecouvrement(N.muMax);BT.ms=performance.now()-t0;BT.morpho=A.morpho;if(N.buteeCache)N.buteeCache[cb]={T0:BT.T0,T1:BT.T1}}
N.apresMorpho=function(){BT.T0=null;if(N.butee)prepareButee()};
function activAnt(){const a=N.act;return ((a.biceps||0)+(a.brachial||0)+(a.brachioradial||0)+(a.flechisseurs||0))/4}
N.courbeButee=function(){if(!BT.T0||BT.morpho!==A.morpho)prepareButee();const a=N.muscles?activAnt():0,T=BT.T0.map((v,i)=>v+(BT.T1[i]-v)*a),at=(val)=>{if(T[0]>=val)return 0;for(let i=1;i<T.length;i++)if(T[i]>=val){const u=(val-T[i-1])/((T[i]-T[i-1])||1);return 2*(i-1+u)}return Infinity};
 return {T,f0:at(.001),f1:at(N.buteeOmega1),fs:at(N.buteeOmega2),activation:a,ms:BT.ms}};
N.angleAtteint=function(fR){const C=N.courbeButee(),amp=N.amplitude;fR=Math.max(0,Math.min(amp,fR));let f=fR;if(isFinite(C.f1)&&fR>C.f1){const d=(isFinite(C.fs)?C.fs:N.tableMax)-C.f1;f=C.f1+d*Math.tanh((fR-C.f1)/d)}
 const x=Math.min(C.T.length-1,f/2),i0=Math.floor(x),u=x-i0,i1=Math.min(C.T.length-1,i0+1),rec=C.T[i0]+(C.T[i1]-C.T[i0])*u;return {f,comp:rec/N.buteeOmega2,f0:C.f0,f1:C.f1,fs:C.fs,rec}};
// N.66 : instance (voir coude_n66.js) : tableaux par sommet, tables de butée (morphologie) et tampons de travail
N.instGet=()=>({ARC,PM,PL,PT,AX,CMP,DSP,ACT,DS2,tmp:Object.assign({},tmp),BT:Object.assign({},BT),MU:Object.assign({},MU),ANT:N.ANT,DC:N.DC,Ptw:N.Ptw,Q:N.Q,TH:N.TH});
N.instSet=s=>{ARC=s.ARC;PM=s.PM;PL=s.PL;PT=s.PT;AX=s.AX;CMP=s.CMP;DSP=s.DSP;ACT=s.ACT;DS2=s.DS2;for(const k of Object.keys(tmp))delete tmp[k];Object.assign(tmp,s.tmp);for(const k of Object.keys(BT))delete BT[k];Object.assign(BT,s.BT);for(const k of Object.keys(MU))delete MU[k];Object.assign(MU,s.MU);N.ANT=s.ANT;N.DC=s.DC;N.Ptw=s.Ptw;N.Q=s.Q;N.TH=s.TH};
})();
