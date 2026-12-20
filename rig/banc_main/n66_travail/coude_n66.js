// COPIE N.66 (rig/banc_main/n66_travail) du module N.62 : seule différence = instGet / instSet en fin de fichier.
// BANC N.62 : preuve de concept anatomique du COUDE (indépendant du moteur AAE ; rien n'est écrit dans rig/src).
// Référence N.45 : pivots du moteur (vue garçon profil, échelle P00 1086×1448) épaule [565,335], coude [563,532], poignet [548,700] ;
// largeurs du bras mesurées sur assets/garcon_profil/arm.png perpendiculairement aux os (voir mesures_bras_arm_png.txt).
// Repère LOCAL « bras tendu » : x le long de l'os (épaule 0, coude L1, poignet L1+L2), y antérieur (+) / postérieur (−), z latéral (+, vers la caméra en profil) / médial (−).
// Peau : UNE surface fermée extraite d'un champ implicite (manchon mesuré + volumes musculaires et osseux), tétraèdres de Kuhn.
// Version MINIMALE (N62 tout éteint) : deux os + torsion linéaire de l'avant-bras, poids automatiques par projection sur l'axe, AUCUN correctif.
"use strict";
(function(){
const D2R=Math.PI/180;
const ANAT={
 L1:197.0,L2:168.7, // longueurs des os = pivots du moteur (px P00)
 epaule:[565,335],coude:[563,532],poignet:[548,700],
 kS:.86, // le manchon occupe 86 % de la demi-largeur mesurée ; les muscles donnent le relief jusqu'au contour
 kU:7,   // rayon de fusion (px)
 // stations [x, centre (+ antérieur), demi-largeur vue de profil, rapport profondeur / largeur (hypothèse anatomique, voir diagnostic)]
 ST:[[0,-1.5,68,.92],[39,-3.5,65.5,.92],[79,-5,59,.92],[118,-7,55.5,.92],[138,-8.5,50.5,.95],[158,-8,44,1.0],[177,-9,42.5,1.08],[197,-9,42,1.15],
     [214,-9.5,43.5,1.05],[231,-9.5,43.5,1.0],[248,-7.5,42.5,.95],[264,-5,40,.9],[281,-2,38,.84],[298,-1,38,.78],[315,.5,38.5,.72],[332,3,37,.68],[350,5,34,.64],[366,6,32,.62]],
 x0:-2,x1:364,
 fosse:{x:203,th:88,ax:16,r:7,prof:3}, // fosse cubitale (creux entre brachio-radial et rond pronateur) : creusée de 3 px
 // volumes : os (0 humérus, 1 avant-bras) n'intervient PAS dans les poids de la version minimale ; il sert aux marqueurs et aux correctifs
 // forme fusiforme : de xa à xb, direction θ dans la section (0 = latéral, 90 = antérieur, −90 = postérieur, 180 = médial), atteinte (fraction du rayon local), épaisseur (fraction du rayon local)
 M:[
  {nom:"deltoïde (insertion)",os:0,xa:-30,xb:85,th:15,at:1.0,ep:.42},
  {nom:"biceps",os:0,xa:30,xb:192,th:92,at:1.0,ep:.50,pw:.75},
  {nom:"tendon du biceps",os:1,xa:175,xb:228,th:85,at:.80,ep:.16},
  {nom:"brachial",os:0,xa:105,xb:214,th:55,at:.97,ep:.36},
  {nom:"triceps long",os:0,xa:15,xb:175,th:-105,at:1.0,ep:.44},
  {nom:"triceps latéral",os:0,xa:25,xb:165,th:-55,at:1.0,ep:.40},
  {nom:"tendon du triceps",os:0,xa:140,xb:198,th:-90,at:.97,ep:.30},
  {nom:"brachio-radial",os:1,xa:150,xb:310,th:50,at:1.0,ep:.44,pw:.8},
  {nom:"extenseurs",os:1,xa:200,xb:335,th:-15,at:1.0,ep:.42},
  {nom:"fléchisseurs",os:1,xa:192,xb:330,th:160,at:1.0,ep:.46},
  {nom:"crête ulnaire",os:1,xa:205,xb:355,th:-115,at:1.0,ep:.17},
 ],
 E:[ // reliefs osseux : centre (x, θ, atteinte) et demi-axes (x, rayon)
  {nom:"épicondyle médial",os:0,x:190,th:176,at:.95,ax:14,r:7},
  {nom:"épicondyle latéral",os:0,x:192,th:6,at:.89,ax:12,r:6},
  {nom:"olécrane",os:2,x:191,th:-92,at:1.0,ax:17,r:11},
 ],
};
// MORPHOLOGIES (N.62 butée) : dérivées des paramètres du moteur de l'app (moteur.js, MORPHO.garcon : ffmi 21 = référence athlétique, puissant 22,5, massif 24 ; CRANS : mince = FMI 3 à 4,5).
// HYPOTHÈSE documentée : demi-largeur des stations × fh = 0,30 + 0,70·FFMI/21 + 0,02·(FMI − 5) (part osseuse fixe 30 %, tissus mous proportionnels à la masse maigre ; tour de bras ≈ 30 / 35 / 41 cm),
// atténuée de 60 % vers le poignet (os et tendons) pour garder le raccord de la main ; épaisseur relative des ventres × √(FFMI/21). Os, longueurs, pivots et reliefs osseux INCHANGÉS.
const MORPHOS={mince:{nom:"mince",ffmi:18,fmi:3.75},athletique:{nom:"athlétique (référence P00)",ffmi:21,fmi:5},massif:{nom:"fortement musclée",ffmi:25,fmi:5}};
const BASE_ANAT={ST:ANAT.ST.map(s=>s.slice()),ep:ANAT.M.map(m=>m.ep)};ANAT.morpho="athletique";
function appliqueMorpho(nom){const m=MORPHOS[nom];ANAT.morpho=nom;const fh=.30+.70*m.ffmi/21+.02*(m.fmi-5),km=Math.sqrt(m.ffmi/21);
 ANAT.ST=BASE_ANAT.ST.map(([x,c,h,r])=>{const u=Math.max(0,Math.min(1,(x-290)/76)),g=1+(fh-1)*(1-.6*u*u*(3-2*u));return [x,c*g,h*g,r]});ANAT.M.forEach((mu,i)=>{mu.ep=BASE_ANAT.ep[i]*km});return {fh,km}}
const N62={}; // correctifs (tous éteints dans la version minimale) ; complétés plus bas
window.N62=N62;

// ---------- stations lissées (table tous les 1 px) ----------
const TX0=-40,TN=460;const TC=new Float32Array(TN),TH=new Float32Array(TN),TR=new Float32Array(TN);
function prepareStations(){const S=ANAT.ST;for(let i=0;i<TN;i++){const x=TX0+i;let k=0;while(k<S.length-2&&x>S[k+1][0])k++;let t=(x-S[k][0])/(S[k+1][0]-S[k][0]);t=Math.max(0,Math.min(1,t));TC[i]=S[k][1]+(S[k+1][1]-S[k][1])*t;TH[i]=S[k][2]+(S[k+1][2]-S[k][2])*t;TR[i]=S[k][3]+(S[k+1][3]-S[k][3])*t}
 for(const T of [TC,TH,TR])for(let pass=0;pass<3;pass++){const c=T.slice();for(let i=0;i<TN;i++){let s=0,n=0;for(let j=-6;j<=6;j++){const q=i+j;if(q>=0&&q<TN){s+=c[q];n++}}T[i]=s/n}}}
function st(x){let i=Math.round(x-TX0);i=i<0?0:i>=TN?TN-1:i;return i}
function rayon(x,th){const i=st(x),Ay=TH[i]*ANAT.kS,Az=TH[i]*TR[i]*ANAT.kS,sy=Math.sin(th),cz=Math.cos(th);return 1/Math.sqrt((sy/Ay)**2+(cz/Az)**2)}
function rayonContour(x,th){const i=st(x),Ay=TH[i],Az=TH[i]*TR[i],sy=Math.sin(th),cz=Math.cos(th);return 1/Math.sqrt((sy/Ay)**2+(cz/Az)**2)}
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};

// ---------- champ implicite (négatif à l'intérieur) ----------
let PRIMS=[];
function preparePrims(){PRIMS=ANAT.M.map(m=>{const th=m.th*D2R;return {...m,t:th,cy:Math.sin(th),cz:Math.cos(th),len:m.xb-m.xa}});if(ANAT.fosse){const e=ANAT.fosse,th=e.th*D2R,R=rayonContour(e.x,th)*ANAT.kS*1.02,i=st(e.x);PRIMS.fosse={...e,py:TC[i]+Math.sin(th)*(R+e.r-e.prof),pz:Math.cos(th)*(R+e.r-e.prof)}}PRIMS.E=ANAT.E.map(e=>{const th=e.th*D2R,R=rayonContour(e.x,th)*e.at;const i=st(e.x);return {...e,py:TC[i]+Math.sin(th)*(R-e.r),pz:Math.cos(th)*(R-e.r)}})}
function manchon(x,y,z){const i=st(x),Ay=TH[i]*ANAT.kS,Az=TH[i]*TR[i]*ANAT.kS,yy=y-TC[i];const k0=Math.hypot(yy/Ay,z/Az),k1=Math.hypot(yy/(Ay*Ay),z/(Az*Az));return k1>1e-9?k0*(k0-1)/k1:-Math.min(Ay,Az)}
function muscle(m,x,y,z){const s=(x-m.xa)/m.len,sc=s<0?0:s>1?1:s,pr=Math.pow(Math.sin(Math.PI*sc),m.pw||.7),xs=m.xa+sc*m.len,R=rayonContour(xs,m.t),rmax=R*m.ep,rm=Math.max(.5,rmax*pr)*(1+(m.gonfle||0)),d=R*m.at-rmax,i=st(xs),py=TC[i]+m.cy*d,pz=m.cz*d,dx=(s-sc)*m.len;return Math.sqrt(dx*dx+(y-py)**2+(z-pz)**2)-rm}
function relief(e,x,y,z){const qx=(x-e.x)/e.ax,qy=(y-e.py)/e.r,qz=(z-e.pz)/e.r,k0=Math.hypot(qx,qy,qz),k1=Math.hypot(qx/e.ax,qy/e.r,qz/e.r);return k1>1e-9?k0*(k0-1)/k1:-e.r}
function champ(x,y,z){let F=manchon(x,y,z);for(const m of PRIMS){if(x<m.xa-30||x>m.xb+30)continue;F=smin(F,muscle(m,x,y,z),ANAT.kU)}for(const e of PRIMS.E){if(Math.abs(x-e.x)>40)continue;F=smin(F,relief(e,x,y,z),ANAT.kU*2.2)}if(ANAT.fosse&&Math.abs(x-ANAT.fosse.x)<40){const e=PRIMS.fosse;if(e){const d=relief(e,x,y,z),k=ANAT.kU;const h=Math.max(k-Math.abs(-d-F),0)/k;F=Math.max(F,-d)+h*h*k*.25}}return Math.max(F,ANAT.x0-x,x-ANAT.x1)}

// ---------- extraction : tétraèdres de Kuhn ----------
function extrait(cell){const t0=performance.now(),x0=ANAT.x0-4,x1=ANAT.x1+4,ym=78,zm=72,nx=Math.ceil((x1-x0)/cell)+1,ny=Math.ceil(2*ym/cell)+1,nz=Math.ceil(2*zm/cell)+1;
 const V=new Float32Array(nx*ny*nz),id=(i,j,k)=>(i*ny+j)*nz+k,gx=i=>x0+i*cell,gy=j=>-ym+j*cell,gz=k=>-zm+k*cell;
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++)for(let k=0;k<nz;k++)V[id(i,j,k)]=champ(gx(i),gy(j),gz(k));
 const P=[],I=[],cache=new Map();
 const sommet=(a,b)=>{const key=a<b?a*16777216+b:b*16777216+a;let r=cache.get(key);if(r!==undefined)return r;const va=V[a],vb=V[b],t=va/(va-vb),ka=a%nz,ja=((a-ka)/nz)%ny,ia=Math.floor(a/(ny*nz)),kb=b%nz,jb=((b-kb)/nz)%ny,ib=Math.floor(b/(ny*nz));
  P.push(gx(ia)+(gx(ib)-gx(ia))*t,gy(ja)+(gy(jb)-gy(ja))*t,gz(ka)+(gz(kb)-gz(ka))*t);r=P.length/3-1;cache.set(key,r);return r};
 const TET=[[0,1,3,7],[0,3,2,7],[0,2,6,7],[0,6,4,7],[0,4,5,7],[0,5,1,7]];
 const tri=(a,b,c)=>{I.push(a,b,c)};
 for(let i=0;i<nx-1;i++)for(let j=0;j<ny-1;j++)for(let k=0;k<nz-1;k++){const c=[id(i,j,k),id(i,j,k+1),id(i,j+1,k),id(i,j+1,k+1),id(i+1,j,k),id(i+1,j,k+1),id(i+1,j+1,k),id(i+1,j+1,k+1)];
  let neg=0;for(let q=0;q<8;q++)if(V[c[q]]<0)neg++;if(neg===0||neg===8)continue;
  for(const T of TET){const g=T.map(q=>c[q]),inn=g.filter(q=>V[q]<0),out=g.filter(q=>V[q]>=0);
   if(inn.length===1){tri(sommet(inn[0],out[0]),sommet(inn[0],out[1]),sommet(inn[0],out[2]))}
   else if(inn.length===3){tri(sommet(out[0],inn[0]),sommet(out[0],inn[1]),sommet(out[0],inn[2]))}
   else if(inn.length===2){const a=sommet(inn[0],out[0]),b=sommet(inn[0],out[1]),cc=sommet(inn[1],out[0]),d=sommet(inn[1],out[1]);tri(a,b,d);tri(a,d,cc)}}}
 // orientation sortante (gradient du champ)
 const Pf=new Float32Array(P),It=new Uint32Array(I),h=.5;
 for(let t=0;t<It.length;t+=3){const a=It[t]*3,b=It[t+1]*3,c=It[t+2]*3,ux=Pf[b]-Pf[a],uy=Pf[b+1]-Pf[a+1],uz=Pf[b+2]-Pf[a+2],vx=Pf[c]-Pf[a],vy=Pf[c+1]-Pf[a+1],vz=Pf[c+2]-Pf[a+2],nx_=uy*vz-uz*vy,ny_=uz*vx-ux*vz,nz_=ux*vy-uy*vx,cx=(Pf[a]+Pf[b]+Pf[c])/3,cy=(Pf[a+1]+Pf[b+1]+Pf[c+1])/3,cz=(Pf[a+2]+Pf[b+2]+Pf[c+2])/3;
  const g=[champ(cx+h,cy,cz)-champ(cx-h,cy,cz),champ(cx,cy+h,cz)-champ(cx,cy-h,cz),champ(cx,cy,cz+h)-champ(cx,cy,cz-h)];if(nx_*g[0]+ny_*g[1]+nz_*g[2]<0){const s=It[t+1];It[t+1]=It[t+2];It[t+2]=s}}
 // triangles dégénérés retirés
 const J=[];for(let t=0;t<It.length;t+=3){const a=It[t],b=It[t+1],c=It[t+2];if(a===b||b===c||a===c)continue;J.push(a,b,c)}
 return {P:Pf,I:new Uint32Array(J),ms:performance.now()-t0,cell,grille:[nx,ny,nz]}}

// ---------- maillage, régions, poids ----------
let MESH=null;
const REG=["bras","coude","avant-bras"];
function prepareMaillage(cell,Mpre){const M=Mpre||extrait(cell),nv=M.P.length/3,L1=ANAT.L1,L2=ANAT.L2;
 M.nv=nv;M.region=new Uint8Array(nv);M.face=new Int8Array(nv);M.W=new Float32Array(nv);M.S=new Float32Array(nv);M.Wb=new Float32Array(nv);M.Sb=new Float32Array(nv);
 for(let v=0;v<nv;v++){const x=M.P[v*3],y=M.P[v*3+1];M.region[v]=x<L1-40?0:x<=L1+40?1:2;M.face[v]=y-TC[st(x)]>=0?1:-1;
  // POIDS DE LA VERSION MINIMALE : projection sur l'axe des os, transition lisse de ±BW autour du pivot du coude (poids « automatiques » usuels) ; torsion linéaire coude → poignet
  const BW=22,t=Math.max(0,Math.min(1,(x-(L1-BW))/(2*BW)));M.Wb[v]=t*t*(3-2*t);M.Sb[v]=Math.max(0,Math.min(1,(x-L1)/L2))}
 M.W.set(M.Wb);M.S.set(M.Sb);
 M.TG=new Uint8Array(M.I.length/3);for(let t=0;t<M.TG.length;t++)M.TG[t]=M.region[M.I[t*3]];
 // voisinage (pour les correctifs et le lissage)
 const adj=Array.from({length:nv},()=>new Set());for(let t=0;t<M.I.length;t+=3){const a=M.I[t],b=M.I[t+1],c=M.I[t+2];adj[a].add(b).add(c);adj[b].add(a).add(c);adj[c].add(a).add(b)}M.adj=adj.map(s=>Uint32Array.from(s));
 M.out=new Float32Array(nv*3);M.loc=new Float32Array(nv*3);M.N=new Float32Array(nv*3);
 M.marq=marqueurs(M);MESH=M;if(N62.prepare)N62.prepare(M);return M}
// marqueurs anatomiques : sommets de la peau au plus près des reliefs (suivi de leur écart à l'os qui les porte)
function marqueurs(M){const R={};const proche=(x,y,z)=>{let b=-1,d=1e9;for(let v=0;v<M.nv;v++){const q=(M.P[v*3]-x)**2+(M.P[v*3+1]-y)**2+(M.P[v*3+2]-z)**2;if(q<d){d=q;b=v}}return b};
 for(const e of PRIMS.E){const R0=rayonContour(e.x,e.th*D2R)*e.at+8,i=st(e.x);R[e.nom]={v:proche(e.x,TC[i]+Math.sin(e.th*D2R)*R0,Math.cos(e.th*D2R)*R0),os:e.os}}
 const m=(nom,x,th,os)=>{const R0=rayonContour(x,th*D2R)+8,i=st(x);R[nom]={v:proche(x,TC[i]+Math.sin(th*D2R)*R0,Math.cos(th*D2R)*R0),os}};
 m("sommet du biceps",115,90,0);m("pli antérieur (milieu)",ANAT.L1,90,-1);m("bord du triceps",160,-90,0);m("masse des fléchisseurs",235,160,1);m("brachio-radial",225,50,1);m("poignet (radial)",355,90,1);m("poignet (ulnaire)",355,-90,2);m("crête ulnaire",280,-115,2);
 return R}

// ---------- déformation ----------
// pose : f flexion du coude (°, 0 = tendu), p pronation (°, + pronation, − supination, 0 = neutre pouce en avant)
const ROT=(a)=>[Math.cos(a),Math.sin(a)];
const TEMPS={avant:0,base:0,apres:0};
function deformeLocal(pose,out){const t0=performance.now();if(N62.avant)N62.avant(pose);const t1=performance.now();const M=MESH,P=N62.Ptw||M.P,nv=M.nv,L1=ANAT.L1,[cf,sf]=ROT(pose.f*D2R),pr=N62.Ptw?0:-pose.p*D2R,W=M.W,S=M.S;
 for(let v=0;v<nv;v++){const o=v*3,x=P[o],y=P[o+1],z=P[o+2],w=W[v];if(w<=0){out[o]=x;out[o+1]=y;out[o+2]=z;continue}
  // avant-bras : torsion autour de l'axe de l'os, puis flexion autour du pivot (axe z)
  const a=pr*S[v],ca=Math.cos(a),sa=Math.sin(a),y1=y*ca-z*sa,z1=y*sa+z*ca,dx=x-L1;
  if(N62.rotInterp){const g=pose.f*D2R*w,cg=Math.cos(g),sg=Math.sin(g),h=N62.Q?N62.Q[v]:1;if(h>=1){out[o]=L1+dx*cg-y1*sg;out[o+1]=dx*sg+y1*cg;out[o+2]=z1;continue}const qx=L1+dx*cf-y1*sf,qy=dx*sf+y1*cf,lx=x+(qx-x)*w,ly=y+(qy-y)*w,lz=z+(z1-z)*w;out[o]=lx+(L1+dx*cg-y1*sg-lx)*h;out[o+1]=ly+(dx*sg+y1*cg-ly)*h;out[o+2]=lz+(z1-lz)*h;continue} // correctif C2 : interpolation de l'ANGLE (distance au pivot conservée)
  const qx=L1+dx*cf-y1*sf,qy=dx*sf+y1*cf;
  out[o]=x+(qx-x)*w;out[o+1]=y+(qy-y)*w;out[o+2]=z+(z1-z)*w}
 const t2=performance.now();if(N62.apres)N62.apres(pose,out);TEMPS.avant=t1-t0;TEMPS.base=t2-t1;TEMPS.apres=performance.now()-t2;return out}
// BUTÉE : angle atteint à partir de l'angle demandé (voir coude_n62_correctifs.js, N62.angleAtteint) ; sans butée, angle atteint = angle demandé
function poseEff(p){if(N62.butee&&N62.angleAtteint){const r=N62.angleAtteint(p.f);return {...p,fR:p.f,f:r.f,comp:r.comp}}return {...p,fR:p.f,comp:0}}
// passage repère local → monde (écran P00) + orientation de la vue (rotation autour de la verticale de l'écran)
function repere(){const [ex,ey]=ANAT.epaule,[cx,cy]=ANAT.coude,L=Math.hypot(cx-ex,cy-ey),dx=(cx-ex)/L,dy=(cy-ey)/L;return {o:[ex,ey],d:[dx,dy],a:[-dy,dx]}}
function versMonde(loc,out,yaw,pivotMonde){const R=repere(),n=loc.length/3,cy_=Math.cos(yaw*D2R),sy_=Math.sin(yaw*D2R),px=pivotMonde[0];
 for(let v=0;v<n;v++){const o=v*3,x=loc[o],y=loc[o+1],z=loc[o+2];let X=R.o[0]+R.d[0]*x+R.a[0]*y,Y=R.o[1]+R.d[1]*x+R.a[1]*y,Z=z;const rx=X-px;out[o]=px+rx*cy_+Z*sy_;out[o+1]=Y;out[o+2]=-rx*sy_+Z*cy_}return out}
function normales(P,I,N){N.fill(0);for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;N[a]+=nx;N[a+1]+=ny;N[a+2]+=nz;N[b]+=nx;N[b+1]+=ny;N[b+2]+=nz;N[c]+=nx;N[c+1]+=ny;N[c+2]+=nz}
 for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}return N}

// ---------- mesures géométriques ----------
// auto-intersections réelles (même méthode que autoint.js de la main, régions du bras)
function autoInter(P,opts){opts=opts||{};const M=MESH,I=M.I,nt=I.length/3,cs=6,mn=[1e9,1e9,1e9];for(let i=0;i<P.length;i+=3)for(let k=0;k<3;k++)if(P[i+k]<mn[k])mn[k]=P[i+k];
 const G=new Map(),bb=new Float32Array(nt*6);for(let t=0;t<nt;t++){let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(let k=0;k<3;k++){const o=I[t*3+k]*3;x0=Math.min(x0,P[o]);x1=Math.max(x1,P[o]);y0=Math.min(y0,P[o+1]);y1=Math.max(y1,P[o+1]);z0=Math.min(z0,P[o+2]);z1=Math.max(z1,P[o+2])}bb.set([x0,y0,z0,x1,y1,z1],t*6);
  const a=Math.floor((x0-mn[0])/cs),b=Math.floor((x1-mn[0])/cs),c=Math.floor((y0-mn[1])/cs),d=Math.floor((y1-mn[1])/cs),e=Math.floor((z0-mn[2])/cs),f=Math.floor((z1-mn[2])/cs);for(let i=a;i<=b;i++)for(let j=c;j<=d;j++)for(let k=e;k<=f;k++){const key=(i*2048+j)*2048+k;let L=G.get(key);if(!L)G.set(key,L=[]);L.push(t)}}
 const segT=(p,q,t)=>{const a=I[t*3]*3,b=I[t*3+1]*3,c=I[t*3+2]*3,e1x=P[b]-P[a],e1y=P[b+1]-P[a+1],e1z=P[b+2]-P[a+2],e2x=P[c]-P[a],e2y=P[c+1]-P[a+1],e2z=P[c+2]-P[a+2],dx=P[q]-P[p],dy=P[q+1]-P[p+1],dz=P[q+2]-P[p+2];
  const hx=dy*e2z-dz*e2y,hy=dz*e2x-dx*e2z,hz=dx*e2y-dy*e2x,det=e1x*hx+e1y*hy+e1z*hz;if(Math.abs(det)<1e-12)return null;const iv=1/det,sx=P[p]-P[a],sy=P[p+1]-P[a+1],sz=P[p+2]-P[a+2],u=(sx*hx+sy*hy+sz*hz)*iv;if(u<0||u>1)return null;
  const qx=sy*e1z-sz*e1y,qy=sz*e1x-sx*e1z,qz=sx*e1y-sy*e1x,v=(dx*qx+dy*qy+dz*qz)*iv;if(v<0||u+v>1)return null;const tt=(e2x*qx+e2y*qy+e2z*qz)*iv;return tt>=0&&tt<=1?[P[p]+dx*tt,P[p+1]+dy*tt,P[p+2]+dz*tt]:null};
 const nrm=t=>{const a=I[t*3]*3,b=I[t*3+1]*3,c=I[t*3+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz)||1;return [nx/l,ny/l,nz/l,a,Math.max(Math.hypot(ux,uy,uz),Math.hypot(vx,vy,vz))]};
 const enf=(t1,t2)=>{const n=nrm(t2);let m=0;for(let k=0;k<3;k++){const v=I[t1*3+k]*3,d=(P[v]-P[n[3]])*n[0]+(P[v+1]-P[n[3]+1])*n[1]+(P[v+2]-P[n[3]+2])*n[2];if(d<0&&-d<3*n[4])m=Math.max(m,-d)}return m};
 const nom=t=>REG[M.TG[t]]+(M.face[I[t*3]]>0?" ant.":" post.");
 const vu=new Set(),tris=new Set(),cat={},lgc={},pfc={};let paires=0,lg=0,pf=0;
 for(const L of G.values())for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const t1=Math.min(L[i],L[j]),t2=Math.max(L[i],L[j]),key=t1*1048576+t2;if(vu.has(key))continue;vu.add(key);
  const o1=t1*6,o2=t2*6;if(bb[o1]>bb[o2+3]||bb[o2]>bb[o1+3]||bb[o1+1]>bb[o2+4]||bb[o2+1]>bb[o1+4]||bb[o1+2]>bb[o2+5]||bb[o2+2]>bb[o1+5])continue;
  let partage=false;for(let a=0;a<3&&!partage;a++)for(let b=0;b<3;b++)if(I[t1*3+a]===I[t2*3+b]){partage=true;break}if(partage)continue;
  const Q=[];for(let k=0;k<3;k++){let r=segT(I[t1*3+k]*3,I[t1*3+(k+1)%3]*3,t2);if(r)Q.push(r);r=segT(I[t2*3+k]*3,I[t2*3+(k+1)%3]*3,t1);if(r)Q.push(r)}if(!Q.length)continue;
  paires++;tris.add(t1);tris.add(t2);const a=nom(t1),b=nom(t2),k=a<b?a+" / "+b:b+" / "+a;cat[k]=(cat[k]||0)+1;let l=0;for(let p=0;p<Q.length;p++)for(let q=p+1;q<Q.length;q++)l=Math.max(l,Math.hypot(Q[p][0]-Q[q][0],Q[p][1]-Q[q][1],Q[p][2]-Q[q][2]));lg+=l;lgc[k]=(lgc[k]||0)+l;const e=Math.max(enf(t1,t2),enf(t2,t1));pf=Math.max(pf,e);pfc[k]=Math.max(pfc[k]||0,e)}
 if(opts.liste)opts.liste.push(...tris);const LB=ANAT.L1+ANAT.L2;
 return {paires,triangles:tris.size,longueur_px:lg,longueur_rel:lg/LB,profondeur_px:pf,longueurs:lgc,profondeurs:pfc,categories:Object.entries(cat).sort((a,b)=>b[1]-a[1])}}
// volumes par région (théorème de la divergence, origine au pivot du coude : la contribution d'une partie rigide autour du pivot ne change pas)
function volumes(P){const M=MESH,I=M.I,o=[ANAT.L1,0,0],V=[0,0,0];for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ax=P[a]-o[0],ay=P[a+1],az=P[a+2],bx=P[b]-o[0],by=P[b+1],bz=P[b+2],cx=P[c]-o[0],cy=P[c+1],cz=P[c+2];V[M.TG[t/3]]+=(ax*(by*cz-bz*cy)-ay*(bx*cz-bz*cx)+az*(bx*cy-by*cx))/6}return V}
// épaisseur du coude sur la bissectrice (vue de profil) : côté du pli (antérieur) et côté de l'olécrane (postérieur), depuis le pivot
function epaisseurCoude(P,f){const M=MESH,h=f*D2R/2,tx=Math.cos(h),ty=Math.sin(h),nx=-ty,ny=tx;let ant=0,post=0;for(let v=0;v<M.nv;v++){const o=v*3,dx=P[o]-ANAT.L1,dy=P[o+1];if(Math.abs(dx*tx+dy*ty)>1.6)continue;const s=dx*nx+dy*ny;if(s>ant)ant=s;if(-s>post)post=-s}return {ant,post,total:ant+post}}
// écart des marqueurs à leur os (position rigide attendue)
function ecartMarqueurs(P,pose){const M=MESH,R={},[cf,sf]=ROT(pose.f*D2R),L1=ANAT.L1;for(const k in M.marq){const {v,os}=M.marq[k];if(os<0)continue;const x=M.P[v*3],y=M.P[v*3+1],z=M.P[v*3+2];let ex=x,ey=y,ez=z;if(os>=1){const a=os===2?0:-pose.p*D2R*M.Sb[v],ca=Math.cos(a),sa=Math.sin(a),y1=y*ca-z*sa,z1=y*sa+z*ca,dx=x-L1;ex=L1+dx*cf-y1*sf;ey=dx*sf+y1*cf;ez=z1}R[k]=Math.hypot(P[v*3]-ex,P[v*3+1]-ey,P[v*3+2]-ez)}return R}
// étirement et compression des arêtes (rapport des longueurs, extrêmes)
// étirement principal par triangle (plus grande valeur singulière du gradient de déformation 2D dans le plan du triangle) ; triangles trop fins au repos exclus (hauteur < 0,3 cellule)
function etirements(P){const M=MESH,I=M.I,h0=.3*M.cell,S=[];let nbad=0;for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,R=M.P;
 const e1=[R[b]-R[a],R[b+1]-R[a+1],R[b+2]-R[a+2]],e2=[R[c]-R[a],R[c+1]-R[a+1],R[c+2]-R[a+2]],l1=Math.hypot(...e1);if(l1<1e-6)continue;const u=e1.map(x=>x/l1),d=e2[0]*u[0]+e2[1]*u[1]+e2[2]*u[2],w=[e2[0]-d*u[0],e2[1]-d*u[1],e2[2]-d*u[2]],hh=Math.hypot(...w);if(hh<h0||l1<h0){nbad++;continue}
 const f1=[P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]],f2=[P[c]-P[a],P[c+1]-P[a+1],P[c+2]-P[a+2]],g1=f1.map(x=>x/l1),g2=f2.map((x,k)=>(x-g1[k]*d)/hh);
 const A=g1[0]*g1[0]+g1[1]*g1[1]+g1[2]*g1[2],B=g1[0]*g2[0]+g1[1]*g2[1]+g1[2]*g2[2],C=g2[0]*g2[0]+g2[1]*g2[1]+g2[2]*g2[2],tr=A+C,dt=Math.sqrt(Math.max(0,(A-C)**2/4+B*B));S.push([Math.sqrt(tr/2+dt),Math.sqrt(Math.max(0,tr/2-dt)),t/3])}
 const s1=S.map(x=>x[0]).sort((p,q)=>q-p),s2=S.map(x=>x[1]).sort((p,q)=>p-q),n=s1.length;return {max:s1[0],p999:s1[Math.floor(n*.001)],p99:s1[Math.floor(n*.01)],sup2:s1.filter(x=>x>2).length,comp_min:s2[0],comp_p999:s2[Math.floor(n*.001)],exclus:nbad,pires:S.sort((p,q)=>q[0]-p[0]).slice(0,8).map(x=>x[2])}}
function aretes(P){const M=MESH,I=M.I;let mn=9,mx=0,sMn=0,n=0;for(let t=0;t<I.length;t+=3)for(let k=0;k<3;k++){const a=I[t+k]*3,b=I[t+(k+1)%3]*3,l0=Math.hypot(M.P[b]-M.P[a],M.P[b+1]-M.P[a+1],M.P[b+2]-M.P[a+2]);if(l0<.3)continue;const r=Math.hypot(P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2])/l0;if(r<mn)mn=r;if(r>mx)mx=r;n++;if(r<.5)sMn++}return {min:mn,max:mx,sous50:sMn/n}}
// PÉNÉTRATION VOLUMIQUE (indépendante du maillage) : profondeur des sommets de l'avant-bras dans le VOLUME du bras au repos (le bras est l'os fixe), et inversement (sommets du bras ramenés dans le repère de l'avant-bras)
// le volume de chaque segment est le champ implicite restreint à son côté du coude (x < L1 − 12 pour le bras, x > L1 + 12 pour l'avant-bras) : la zone du pli elle-même est exclue
function penetration(P,pose){const M=MESH,L1=ANAT.L1,[cf,sf]=ROT(pose.f*D2R),pr=-pose.p*D2R;let ab=0,ba=0,nab=0,nba=0,somme=0;
 for(let v=0;v<M.nv;v++){const o=v*3,x=P[o],y=P[o+1],z=P[o+2],w=M.Wb[v],x0=M.P[o];
  if(x0>L1+12&&x<L1-12){const d=-champ(x,y,z);if(d>0){nab++;somme+=d;if(d>ab)ab=d}}
  else if(x0<L1-12){const dx=x-L1,qx=L1+dx*cf+y*sf,qy=-dx*sf+y*cf;if(qx>L1+12){const a=-pr*Math.max(0,Math.min(1,(qx-L1)/ANAT.L2)),ca=Math.cos(a),sa=Math.sin(a),y2=qy*ca-z*sa,z2=qy*sa+z*ca,d=-champ(qx,y2,z2);if(d>0){nba++;somme+=d;if(d>ba)ba=d}}}}
 return {avant_dans_bras:ab,bras_dans_avant:ba,max:Math.max(ab,ba),sommets:nab+nba,moyenne:(nab+nba)?somme/(nab+nba):0}}
// VOLUME DE L'UNION (fiable malgré les auto-intersections) : nombre d'enroulement le long de z (croisements signés), grille de pas h,
// limité à une boule de rayon R autour du pivot du coude (une partie rigide qui tourne autour du pivot y garde son volume).
function volumeUnion(P,R,h,filtre){const M=MESH,I=M.I,cx=ANAT.L1,n=Math.ceil(2*R/h),bins=new Map(),key=(i,j)=>i*4096+j;
 for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,x0=Math.min(P[a],P[b],P[c]),x1=Math.max(P[a],P[b],P[c]),y0=Math.min(P[a+1],P[b+1],P[c+1]),y1=Math.max(P[a+1],P[b+1],P[c+1]);
  if(x1<cx-R||x0>cx+R||y1<-R||y0>R)continue;const i0=Math.max(0,Math.ceil((x0-(cx-R))/h-.5)),i1=Math.min(n-1,Math.floor((x1-(cx-R))/h-.5)),j0=Math.max(0,Math.ceil((y0+R)/h-.5)),j1=Math.min(n-1,Math.floor((y1+R)/h-.5));
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const k=key(i,j);let L=bins.get(k);if(!L)bins.set(k,L=[]);L.push(t)}}
 let V=0;const R2=R*R;for(const [k,L] of bins){const i=Math.floor(k/4096),j=k%4096,px=cx-R+(i+.5)*h,py=-R+(j+.5)*h,cr=[];
  for(const t of L){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ax=P[a]-px,ay=P[a+1]-py,bx=P[b]-px,by=P[b+1]-py,qx=P[c]-px,qy=P[c+1]-py,d=(bx-ax)*(qy-ay)-(by-ay)*(qx-ax);if(Math.abs(d)<1e-12)continue;
   const w1=(bx*qy-by*qx)/d,w2=(qx*ay-qy*ax)/d,w3=1-w1-w2;if(w1<0||w2<0||w3<0)continue;cr.push([w1*P[a+2]+w2*P[b+2]+w3*P[c+2],d>0?1:-1])}
  if(!cr.length)continue;cr.sort((u,v)=>u[0]-v[0]);const dz=R2-(px-cx)**2-py*py;if(dz<=0)continue;const zm=Math.sqrt(dz);let w=0;
  for(let q=0;q<cr.length;q++){const wp=w;w+=cr[q][1];if(q+1<cr.length&&(w!==0)){const z0=Math.max(cr[q][0],-zm),z1=Math.min(cr[q+1][0],zm);if(z1>z0&&(!filtre||filtre(px,py)))V+=(z1-z0)*h*h}}}
 return V}
let V0=null,VU0=null;
function mesure(pose){pose=poseEff(pose);const M=MESH,P=deformeLocal(pose,new Float32Array(M.nv*3));if(!V0)V0=volumes(M.P);const V=volumes(P),ai=autoInter(P),ep=epaisseurCoude(P,pose.f),ep0=epaisseurCoude(M.P,0);
 if(!VU0)VU0=[volumeUnion(M.P,85,2),volumeUnion(M.P,420,3)];const VU=volumeUnion(P,85,2),VG=volumeUnion(P,420,3);
 return {pose,volume_union:(VU/VU0[0]-1)*100,volume_union_total:(VG/VU0[1]-1)*100,autoint:ai,volumes:V.map((v,i)=>(v/V0[i]-1)*100),volume_total:((V[0]+V[1]+V[2])/(V0[0]+V0[1]+V0[2])-1)*100,epaisseur:ep,epaisseur_repos:ep0,marqueurs:ecartMarqueurs(P,pose),aretes:aretes(P),etirement:etirements(P),penetration:penetration(P,pose)}}

// ---------- rendu WebGL ----------
let gl,prog,buf={},CV,OV,ctx,VUE={x:362,y:300,s:1.45,w:520,h:760};
const VS=`attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform vec4 V;varying vec3 vn;varying vec3 vc;void main(){vn=n;vc=c;gl_Position=vec4((p.x-V.x)*V.z*2.0/${'${W}'}.0-1.0,1.0-(p.y-V.y)*V.z*2.0/${'${H}'}.0,-p.z/900.0,1.0);}`;
function initGL(canvas){CV=canvas;gl=canvas.getContext("webgl",{antialias:true,preserveDrawingBuffer:true});const W=canvas.width,H=canvas.height;
 const vs=VS.replace("${W}",W).replace("${H}",H),fs=`precision mediump float;varying vec3 vn;varying vec3 vc;uniform float mode;void main(){vec3 n=normalize(vn);vec3 L=normalize(vec3(-.45,-.55,.7));float d=max(dot(n,L),0.0);float r=pow(max(dot(reflect(-L,n),vec3(0,0,1)),0.0),24.0);vec3 col=vc*(.42+.62*d)+vec3(.10)*r;gl_FragColor=vec4(col,1.0);}`;
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
 prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,vs));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);gl.useProgram(prog);
 gl.getExtension("OES_element_index_uint");for(const k of ["p","n","c"])buf[k]=gl.createBuffer();buf.i=gl.createBuffer()}
function chargeGL(){const M=MESH;gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,M.I,gl.STATIC_DRAW);M.C=new Float32Array(M.nv*3)}
const COUL={mat:[.86,.83,.80]};
function couleurs(mode,diagTris){const M=MESH,C=M.C;for(let v=0;v<M.nv;v++){let c=COUL.mat;if(mode==="poids"){const w=M.W[v];c=[.25+.7*w,.35+.3*(1-Math.abs(w-.5)*2),.95-.7*w]}else if(mode==="torsion"){const s=M.S[v]*M.W[v];c=[.85,.85-.6*s,.3+.5*(1-s)]}else if(mode==="regions"){c=[[.75,.8,.95],[.95,.85,.6],[.75,.95,.8]][M.region[v]]}C.set(c,v*3)}
 if(diagTris)for(const t of diagTris)for(let k=0;k<3;k++)C.set([.95,.12,.12],M.I[t*3+k]*3)}
function dessine(P,N){const M=MESH;gl.viewport(0,0,CV.width,CV.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 for(const [k,a] of [["p",P],["n",N],["c",M.C]]){gl.bindBuffer(gl.ARRAY_BUFFER,buf[k]);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);const l=gl.getAttribLocation(prog,k);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0)}
 gl.uniform4f(gl.getUniformLocation(prog,"V"),VUE.x,VUE.y,VUE.s,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buf.i);gl.drawElements(gl.TRIANGLES,M.I.length,gl.UNSIGNED_INT,0)}

// ---------- état du banc ----------
const ETAT={f:4.5,p:0,yaw:0,mode:"mat",diag:false,squelette:true,ref:false,cell:3};
window.__coude={ANAT,N62,ETAT,VUE,champ,muscle,get PRIMS(){return PRIMS},extrait,prepareMaillage,deformeLocal,versMonde,normales,autoInter,volumes,epaisseurCoude,ecartMarqueurs,mesure,aretes,etirements,repere,penetration,volumeUnion,get MESH(){return MESH},prepareStations,preparePrims,couleurs,dessine,rayonContour,TC,TH,TR,st,MORPHOS,appliqueMorpho,poseEff,TEMPS};

function pivotsMonde(pose,yaw){const L1=ANAT.L1,L2=ANAT.L2,[cf,sf]=ROT(pose.f*D2R),loc=new Float32Array([0,0,0,L1,0,0,L1+L2*cf,L2*sf,0]),out=new Float32Array(9);return versMonde(loc,out,yaw,ANAT.coude)}
let DERN={P:null,N:null,ms:0,msN:0};
function rendu(){const M=MESH,PE=poseEff(ETAT),t0=performance.now();deformeLocal(PE,M.loc);const t1=performance.now();versMonde(M.loc,M.out,ETAT.yaw,ANAT.coude);normales(M.out,M.I,M.N);const t2=performance.now();
 let diag=null;if(ETAT.diag){const L=[];autoInter(M.loc,{liste:L});diag=L}couleurs(ETAT.mode,diag);const t3=performance.now();dessine(M.out,M.N);DERN={ms:t1-t0,msN:t2-t1,msC:t3-t2,msR:performance.now()-t3,pose:PE,T:{...TEMPS}};
 if(ctx){ctx.clearRect(0,0,OV.width,OV.height);const tr=(X,Y)=>[(X-VUE.x)*VUE.s,(Y-VUE.y)*VUE.s];
  if(ETAT.ref&&window.__refImg&&window.__refImg.complete){ctx.globalAlpha=.38;const [x,y]=tr(window.__refPos[0],window.__refPos[1]);ctx.drawImage(window.__refImg,x,y,window.__refImg.width*VUE.s,window.__refImg.height*VUE.s);ctx.globalAlpha=1}
  if(ETAT.squelette){const q=pivotsMonde(PE,ETAT.yaw);ctx.strokeStyle="rgba(40,30,120,.85)";ctx.lineWidth=2;ctx.beginPath();let [x,y]=tr(q[0],q[1]);ctx.moveTo(x,y);for(let i=1;i<3;i++){[x,y]=tr(q[i*3],q[i*3+1]);ctx.lineTo(x,y)}ctx.stroke();ctx.fillStyle="rgba(40,30,120,.9)";for(let i=0;i<3;i++){[x,y]=tr(q[i*3],q[i*3+1]);ctx.beginPath();ctx.arc(x,y,3.5,0,7);ctx.fill()}}}
 return DERN}
window.__coude.rendu=rendu;window.__coude.pivotsMonde=pivotsMonde;

function init(){prepareStations();preparePrims();const t0=performance.now();prepareMaillage(ETAT.cell);window.__coude.tExtraction=performance.now()-t0;
 const c=document.getElementById("gl");initGL(c);OV=document.getElementById("ov");ctx=OV.getContext("2d");chargeGL();rendu();if(window.interfaceBanc)window.interfaceBanc();window.__pret=true}
window.__coude.init=init;window.__coude.changeDetail=function(cell){ETAT.cell=cell;V0=null;prepareMaillage(cell);chargeGL();rendu();return MESH.nv};
window.__coude.resetV0=()=>{V0=null;VU0=null};
window.__coude.changeMorpho=function(nom){appliqueMorpho(nom);prepareStations();preparePrims();V0=null;VU0=null;prepareMaillage(ETAT.cell);chargeGL();if(N62.apresMorpho)N62.apresMorpho();rendu();return MESH.nv};
// N.66 : INSTANCE du coude = tout l'état qui dépend du détail (cell) et de la morphologie, pour garder plusieurs niveaux résidents
// et une morphologie par personnage sans rien reconstruire (instGet copie les tables de stations, partage les maillages, qui ne sont jamais modifiés en place)
window.__coude.instGet=()=>({morpho:ANAT.morpho,ST:ANAT.ST,ep:ANAT.M.map(m=>m.ep),TC:TC.slice(),TH:TH.slice(),TR:TR.slice(),PRIMS,MESH,V0,VU0,cell:ETAT.cell});
window.__coude.instSet=s=>{ANAT.morpho=s.morpho;ANAT.ST=s.ST;ANAT.M.forEach((m,i)=>{m.ep=s.ep[i]});TC.set(s.TC);TH.set(s.TH);TR.set(s.TR);PRIMS=s.PRIMS;MESH=s.MESH;V0=s.V0;VU0=s.VU0;ETAT.cell=s.cell};
})();
