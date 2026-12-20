// BANC N.63 : pilotage, rendu (WebGL propre au banc combiné), mesures, test S25 combiné.
"use strict";
(function(){
const X=window.N63,K=window.__coude,N=K.N62,A=K.ANAT,D2R=Math.PI/180,{sub,add,nrm,dot,cross}=X;
const ST={ex:"Curl avec haltère",t:0,actG:0,actD:0,yaw:30,pitch:0,mode:"mat",zoom:1,cx:565,cy:560,lecture:false,vitesse:1,diag:false};window.ST63=ST;
let gl,PR,CV,OV,ctx,BUF={};const BUFS=[BUF];window.__persoBUF=k=>{if(!BUFS[k])BUFS[k]={};BUF=BUFS[k]};window.N63.BUFS=BUFS;const PIECES63=[];
// ---------- état d'une image ----------
const ETAT={c:[null,null],P:{},CN:{},mes:{},PE:[null,null]};window.ETAT63=ETAT;
function miroirZ(P,n){const W=X.B.epaules;for(let v=0;v<n;v++)P[v*3+2]=-P[v*3+2]-W}
// N.65 : poses de la grille (60 par cycle) résolues une fois ; entre deux poses de la grille, interpolation (squelette, et précalcul de la peau si cuisson) : aucun calcul ni précalcul neuf en cours d'animation
let NG=60;// N.66 : interpolation CUBIQUE (Catmull-Rom sur 4 poses voisines de la grille) du squelette, option O64.interpCub ; la peau cuite (TCi) reste interpolée linéairement entre 2 poses
function lerpC(a,b,c,d,u){if(typeof b==="number"&&typeof a==="number"&&typeof c==="number"&&typeof d==="number"){const u2=u*u,u3=u2*u;return .5*(2*b+(-a+c)*u+(2*a-5*b+4*c-d)*u2+(-a+3*b-3*c+d)*u3)}
 if(Array.isArray(b)&&Array.isArray(a)&&Array.isArray(c)&&Array.isArray(d)&&a.length===b.length&&c.length===b.length&&d.length===b.length)return b.map((x,k)=>lerpC(a[k],x,c[k],d[k],u));
 if(b&&typeof b==="object"&&a&&c&&d&&typeof a==="object"&&!(b instanceof Int16Array)&&!(b instanceof Float32Array)){const o={};for(const k in b){if(k==="bake")continue;o[k]=(k in a&&k in c&&k in d)?lerpC(a[k],b[k],c[k],d[k],u):lerpR(b[k],c[k],u)}return o}return lerpR(b,c,u)}
function lerpR(a,b,u){if(typeof a==="number"&&typeof b==="number")return a+(b-a)*u;if(Array.isArray(a)&&Array.isArray(b)&&a.length===b.length)return a.map((x,k)=>lerpR(x,b[k],u));if(a&&b&&typeof a==="object"&&typeof b==="object"&&!(a instanceof Int16Array)&&!(a instanceof Float32Array)){const o={};for(const k in a){if(k==="bake")continue;o[k]=k in b?lerpR(a[k],b[k],u):a[k]}return o}return a}
const BI={};function lerpBake(a,b,u){const o=BI.o&&BI.o.reg===a.reg&&BI.o.bd===a.bd?BI.o:(BI.o={reg:a.reg,bd:a.bd,q:[],n:[],hp:[],hn:[],mw:[],octets:0,interp:true});
 for(const k of ["q","n","hp","hn"])for(let i=0;i<2;i++){const A=a[k][i],B=b[k][i];if(!o[k][i]||o[k][i].length!==A.length)o[k][i]=new Int16Array(A.length);const R=o[k][i];for(let j=0;j<A.length;j++)R[j]=Math.round(A[j]+(B[j]-A[j])*u)}
 for(let i=0;i<2;i++)o.mw[i]={M:lerpR(a.mw[i].M,b.mw[i].M,u),t:lerpR(a.mw[i].t,b.mw[i].t,u)};return o}
const STI={grille:0,interp:0,neuf:0};window.N63.STI=STI;
window.N63.setGrille=n=>{NG=n;TRAJ.clear();BAKES.length=0;BAKEo=0};
// ---------- N.66 : POSES ARTICULAIRES PRÉPARÉES HORS LIGNE ----------
// Données produites par gen_poses66.cjs (solveur des prises, départ à froid par exercice, grille parcourue dans l'ordre) et livrées avec la page :
// window.__POSES66 = {NG, morphos, ex:{nom:{morpho:[pose k=0..NG-1]}}}, une pose = [côté 0, côté 1] tels que le solveur les rend.
// chargePosesHL remplit le cache des trajectoires sans lancer le solveur. Ne contient AUCUNE peau : la peau reste calculée (T, TP) ou cuite (TC, TCi).
window.N63.poseGrille=poseGrille;window.N63.cleGrille=cleGrille;window.N63.NG=()=>NG;
window.N63.chargePosesHL=(ex,morpho)=>{const D=window.__POSES66;if(!D||D.NG!==NG||!D.ex[ex]||!D.ex[ex][morpho])return -1;if((+ST.actG||0)!==0||(+ST.actD||0)!==0)return -2;/* poses préparées à activation nulle seulement */const t0=performance.now(),e0=ST.ex,m0=X.B.morpho,L=D.ex[ex][morpho];ST.ex=ex;X.B.morpho=morpho;let n=0;
 for(let k=0;k<NG;k++){const c=cleGrille(k);if(TRAJ.has(c))continue;const r=[Object.assign({},L[k][0]),Object.assign({},L[k][1])];TRAJ.set(c,r);n++}ST.ex=e0;X.B.morpho=m0;X.STC.posesHL=(X.STC.posesHL||0)+n;return performance.now()-t0};
window.N63.grille=()=>NG;
// préparation anticipée d'un exercice (poses de la grille et précalcul), par tranches de budget ms ; renvoie true quand c'est fini
window.N63.prepareEx=(ex,budget)=>{const e0=ST.ex,t0=ST.t,d=performance.now();ST.ex=ex;let fini=true,cuit1=false;for(let k=0;k<NG;k++){const c=cleGrille(k),r=TRAJ.get(c),O=X.O64,cuit=O.cuisson&&O.gpuBras&&O.normBrasRegion&&O.gpuMain&&O.gpuPoignet;if(r&&(!cuit||r.bake))continue;if(performance.now()-d>budget){fini=false;break}poseGrille(k);cuit1=true}ST.ex=e0;ST.t=t0;/* N.67 A16 : une cuisson laisse dans le cache de la main (HL) la forme et la bande d'une AUTRE pose ; si la prise est la même, l'image suivante les réutilisait (écart jusqu'à 8,9 px sur PC). On invalide le cache après toute cuisson. */if(cuit1&&!X.O64.sansInvalidation67){X.HL.cle[0]=X.HL.cle[1]="";X.HL.cleP[0]=X.HL.cleP[1]=""}return fini};
window.N63.libere=()=>{if(X.CTXcur!==0)window.N63.perso(0);TRAJ.clear();BAKES.length=0;BAKEo=0;if(X.BIB)X.BIB.clear();for(let k=1;k<BUFS.length;k++){const B=BUFS[k];if(!B)continue;for(const n in B)for(const q in B[n].b)gl.deleteBuffer(B[n].b[q]);BUFS[k]=null}BUFS.length=1;BUF=BUFS[0];ETATS.length=0;PRECS.length=0;X.libereCtx();for(const k in UVC)delete UVC[k]};
function poseGrille(k){const t=ST.t;ST.t=k/NG;const r=calculeExact();ST.t=t;return r}
function calcule(){const O=X.O64;if(O.trajPre&&O.interp){const g=ST.t*NG,k0=Math.floor(g+1e-9)%NG,u=g-Math.floor(g+1e-9);if(u>1e-6){const t0=performance.now();const c=cleGrille(k0),c1=cleGrille((k0+1)%NG);let r0=TRAJ.get(c),r1=TRAJ.get(c1);
   const cuit=O.cuisson&&O.gpuBras&&O.normBrasRegion&&O.gpuMain&&O.gpuPoignet;if(!r0||(cuit&&!r0.bake)){STI.neuf++;r0=poseGrille(k0)}if(!r1||(cuit&&!r1.bake)){STI.neuf++;r1=poseGrille((k0+1)%NG)}
   let r;if(O.interpCub){const km=(k0-1+NG)%NG,k2=(k0+2)%NG;let rm=TRAJ.get(cleGrille(km)),r2=TRAJ.get(cleGrille(k2));if(!rm){STI.neuf++;rm=poseGrille(km)}if(!r2){STI.neuf++;r2=poseGrille(k2)}r=lerpC(rm,r0,r1,r2,u)}else r=lerpR(r0,r1,u);r.length=2;if(cuit&&r0.bake&&r1.bake){r0.u=++HORL;r1.u=HORL;r.bake=lerpBake(r0.bake,r1.bake,u)}STI.interp++;ETAT.c=r;X.T63.prises+=performance.now()-t0;return suiteCalcule(r)}STI.grille++}return calculeExact()}
// N.67 (A9) : la clé portait l'objet d'activation (« [object Object] ») ; elle porte maintenant les deux activations numériques
const cleAct=()=>(+ST.actG||0).toFixed(3)+"|"+(+ST.actD||0).toFixed(3);window.N63.cleAct=cleAct;
function cleGrille(k){return ST.ex+"|"+(k/NG).toFixed(5)+"|"+cleAct()+"|"+X.B.morpho}
function calculeExact(){const t0=performance.now(),E=X.EX[ST.ex],acts=[X.ACT(ST.actG),X.ACT(ST.actD)];
 const O=X.O64,cleT=ST.ex+"|"+ST.t.toFixed(5)+"|"+cleAct()+"|"+X.B.morpho;let r=O.trajPre?TRAJ.get(cleT):null;
 if(r){X.STC.trajHit++;ETAT.c=r;X.T63.prises+=performance.now()-t0;return suiteCalcule(r)}if(O.trajPre)X.STC.trajMiss++;
 r=[0,1].map(i=>X.etatCote(ST.ex,i,ST.t,acts[i]));
 if(E.type==="lie"&&Math.abs(r[0].fE-r[1].fE)>.01){ // barre liée : le bras qui plie le plus se règle sur l'autre (demande réduite, jamais d'os allongé)
  const k=r[0].fE>r[1].fE?0:1,cible=r[1-k].fE,fR=X.demandePour(cible,acts[k]);const E2=Object.assign({},E,{fR:()=>fR});X.EX.__tmp=E2;r[k]=X.etatCote("__tmp",k,ST.t,acts[k]);r[k].coordonne=true;delete X.EX.__tmp}
 ETAT.c=r;if(O.trajPre&&(!O.interp||Math.abs(ST.t*NG-Math.round(ST.t*NG))<1e-6))TRAJ.set(cleT,r);X.T63.prises+=performance.now()-t0;return suiteCalcule(r)}
const TRAJ=new Map();window.N63.TRAJ=TRAJ;
function suiteCalcule(r){const acts=[X.ACT(ST.actG),X.ACT(ST.actD)],E=X.EX[ST.ex];
 const O=X.O64,cuit=O.cuisson&&O.trajPre&&O.gpuBras&&O.normBrasRegion&&O.gpuMain&&O.gpuPoignet,lit=cuit&&r.bake&&r.bake.reg===REG&&r.bake.bd===X.BD;ETAT.bake=lit?r.bake:null;if(lit)r.u=++HORL;
 const cfgK=O.ouvreFerme?"Main ouverte>"+E.cfg+"@"+(Math.round(16*(1-Math.abs(2*((ST.t*2)%1)-1)))/16):E.cfg;
 for(let i=0;i<2;i++){const c=r[i],side={fR:c.fR,p:c.p,act:acts[i],cfg:cfgK,wf:c.wf,wd:c.wd,bake:lit?r.bake:null};X.T63.n++;ETAT.PE[i]=X.deformeCote(i,side)}
 if(cuit&&!lit)cuire(r);
 const tB=performance.now();
 mondeCPU(r,false);
 X.T63.monde+=performance.now()-tB;coutureMonde(r);return r}
// monde sur le processeur : toujours pour les pièces non GPU ; pour toutes si tout=true (mesures, cadrage, intersections)
function mondeCPU(r,tout){const O=X.O64;
 for(let i=0;i<2;i++){const c=r[i];const nA=X.ARM.nv,nH=X.HAND.nv;const tamp=(k,n)=>(ETAT.P[k]&&ETAT.P[k].length===n*3)?ETAT.P[k]:new Float32Array(n*3); /* taille revue à chaque image : la morphologie et le détail changent le nombre de sommets */if(tout||!O.gpuBras){ETAT.P["bras"+i]=X.versMonde(X.ARM.loc[i],nA,c.Rm,c.S,tamp("bras"+i,nA));if(i===1)miroirZ(ETAT.P.bras1,nA)}
  if(tout||!O.gpuMain){if(O.gpuMain)mainCPU(i);ETAT.P["main"+i]=X.versMonde(X.HAND.loc[i],nH,c.Rm,c.S,tamp("main"+i,nH));if(i===1)miroirZ(ETAT.P.main1,nH)}}}
// main du chemin GPU recalculée sur le processeur (mêmes opérations que le programme de sommets) : mesures et contrôle d'équivalence
function mainCPU(i){if(X.O64.gpuPoignet)return mainCPU2(i);const PE=ETAT.PE[i],L=X.HAND.loc[i],H=X.HL.loc[i],SH=X.HAND.SH,nv=X.HAND.nv,pr=-PE.p*D2R;for(let v=0;v<nv*3;v++)L[v]=H[v];for(let v=0;v<nv;v++){const o=v*3;X.rotAxe(L[o],L[o+1],L[o+2],pr*SH[v],L,o);X.flexion(L,o,PE.f)}}
function mainCPU2(i){const PE=ETAT.PE[i],D=X.BD,L=X.HAND.loc[i],H=X.HL.loc[i],nv=D.nv,w=X.HL.mw[i],pr=-PE.p*D2R;for(let n=0;n<nv;n++){const o=D.perm[n]*3;if(n<D.k0){L[o]=D.pos[i][n*3];L[o+1]=D.pos[i][n*3+1];L[o+2]=D.pos[i][n*3+2]}else{let x=H[o],y=H[o+1],z=H[o+2];if(D.cl[D.perm[n]]===1){const M=w.M;const a=M[0][0]*x+M[0][1]*y+M[0][2]*z+w.t[0],b=M[1][0]*x+M[1][1]*y+M[1][2]*z+w.t[1],c=M[2][0]*x+M[2][1]*y+M[2][2]*z+w.t[2];x=a;y=b;z=c}X.rotAxe(x,y,z,pr,L,o)}X.flexion(L,o,PE.f)}}
window.N63.mondeComplet=()=>mondeCPU(ETAT.c,true);
// couture du poignet : positions et normales de la bande, sur le processeur (≈ 100 sommets par côté), à partir des positions locales EXACTES des deux peaux
const SCR={};function scr(k,n){if(!SCR[k]||SCR[k].length<n)SCR[k]=new Float32Array(n);return SCR[k]}
function mainLocV(i,v,L,o){const O=X.O64,PE=ETAT.PE[i],pr=-PE.p*D2R;if(!O.gpuMain){const S=X.HAND.loc[i];L[o]=S[v*3];L[o+1]=S[v*3+1];L[o+2]=S[v*3+2];return}const H=X.HL.loc[i];
 if(O.gpuPoignet){const D=X.BD,n=D.inv[v];if(n<D.k0){L[o]=D.pos[i][n*3];L[o+1]=D.pos[i][n*3+1];L[o+2]=D.pos[i][n*3+2]}else{let x=H[v*3],y=H[v*3+1],z=H[v*3+2];if(D.cl[v]===1){const w=X.HL.mw[i],M=w.M;const a=M[0][0]*x+M[0][1]*y+M[0][2]*z+w.t[0],b=M[1][0]*x+M[1][1]*y+M[1][2]*z+w.t[1],c=M[2][0]*x+M[2][1]*y+M[2][2]*z+w.t[2];x=a;y=b;z=c}X.rotAxe(x,y,z,pr,L,o)}X.flexion(L,o,PE.f);return}
 X.rotAxe(H[v*3],H[v*3+1],H[v*3+2],pr*X.HAND.SH[v],L,o);X.flexion(L,o,PE.f)}
function versMondeV(L,o,c,mir,out,q){const [h,a,z]=c.Rm,S=c.S,x=L[o],y=L[o+1],w=L[o+2];out[q]=S[0]+h[0]*x+a[0]*y+z[0]*w;out[q+1]=S[1]+h[1]*x+a[1]*y+z[1]*w;out[q+2]=S[2]+h[2]*x+a[2]*y+z[2]*w;if(mir)out[q+2]=-out[q+2]-X.B.epaules}
function normBord(W,T,vs,inv,out,off){const acc=scr("acc",W.length);for(const v of vs){acc[v*3]=acc[v*3+1]=acc[v*3+2]=0}for(let t=0;t<T.length;t+=3){const a=T[t]*3,b=T[t+1]*3,c=T[t+2]*3,ux=W[b]-W[a],uy=W[b+1]-W[a+1],uz=W[b+2]-W[a+2],vx=W[c]-W[a],vy=W[c+1]-W[a+1],vz=W[c+2]-W[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const q of [a,b,c]){acc[q]+=nx;acc[q+1]+=ny;acc[q+2]+=nz}}
 const s=inv?-1:1;vs.forEach((v,k)=>{const l=(Math.hypot(acc[v*3],acc[v*3+1],acc[v*3+2])||1)*s;out[(off+k)*3]=acc[v*3]/l;out[(off+k)*3+1]=acc[v*3+1]/l;out[(off+k)*3+2]=acc[v*3+2]/l})}
function coutureMonde(r){const C=X.HAND.cout;if(!C)return;const t0=performance.now(),O=X.O64,nA=C.A.length,n=C.n;
 // normales SOUDÉES : chaque sommet du bord reçoit la somme des faces de sa peau ET de la bande, calculée dans le repère local du coude ; la même normale sert à la bande et aux deux peaux
 for(let i=0;i<2;i++){const c=r[i],mir=i===1,P=(ETAT.P["cout"+i]&&ETAT.P["cout"+i].length===n*3)?ETAT.P["cout"+i]:(ETAT.P["cout"+i]=new Float32Array(n*3)),N=(ETAT.CN["cout"+i]&&ETAT.CN["cout"+i].length===n*3)?ETAT.CN["cout"+i]:(ETAT.CN["cout"+i]=new Float32Array(n*3));
  const NL=(ETAT.CN["loc"+i]&&ETAT.CN["loc"+i].length===n*3)?ETAT.CN["loc"+i]:(ETAT.CN["loc"+i]=new Float32Array(n*3));
  const LA=X.ARM.loc[i],LH=scr("lh"+i,X.HAND.nv*3);for(const v of C.vH)mainLocV(i,v,LH,v*3);const PL=scr("pl"+i,n*3);
  C.A.forEach((v,k)=>{PL[k*3]=LA[v*3];PL[k*3+1]=LA[v*3+1];PL[k*3+2]=LA[v*3+2]});C.H.forEach((v,k)=>{const o=(nA+k)*3;PL[o]=LH[v*3];PL[o+1]=LH[v*3+1];PL[o+2]=LH[v*3+2]});
  NL.fill(0);const fa=(Pa,a,Pb,b,Pc,cc)=>{const ux=Pb[b]-Pa[a],uy=Pb[b+1]-Pa[a+1],uz=Pb[b+2]-Pa[a+2],vx=Pc[cc]-Pa[a],vy=Pc[cc+1]-Pa[a+1],vz=Pc[cc+2]-Pa[a+2];return [uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]};const add=(k,f)=>{NL[k*3]+=f[0];NL[k*3+1]+=f[1];NL[k*3+2]+=f[2]};
  for(let t=0;t<C.TA.length;t+=3){const f=fa(LA,C.TA[t]*3,LA,C.TA[t+1]*3,LA,C.TA[t+2]*3);for(let q=0;q<3;q++){const k=C.posA.get(C.TA[t+q]);if(k!==undefined)add(k,f)}}
  for(let t=0;t<C.TH.length;t+=3){const f=fa(LH,C.TH[t]*3,LH,C.TH[t+1]*3,LH,C.TH[t+2]*3);for(let q=0;q<3;q++){const k=C.posH.get(C.TH[t+q]);if(k!==undefined)add(nA+k,f)}}
  for(let t=0;t<C.I.length;t+=3){const f=fa(PL,C.I[t]*3,PL,C.I[t+1]*3,PL,C.I[t+2]*3);for(let q=0;q<3;q++)add(C.I[t+q],f)}
  const [h,a,z]=c.Rm,cr=(u,w)=>[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],C0=cr(a,z),C1=cr(z,h),C2=cr(h,a);
  for(let k=0;k<n;k++){const o=k*3,l=Math.hypot(NL[o],NL[o+1],NL[o+2])||1;NL[o]/=l;NL[o+1]/=l;NL[o+2]/=l;const x=NL[o],y=NL[o+1],w=NL[o+2];let wx=C0[0]*x+C1[0]*y+C2[0]*w,wy=C0[1]*x+C1[1]*y+C2[1]*w,wz=C0[2]*x+C1[2]*y+C2[2]*w;const m=Math.hypot(wx,wy,wz)||1;N[o]=wx/m;N[o+1]=wy/m;N[o+2]=(mir?-wz:wz)/m;versMondeV(PL,o,c,mir,P,o)}
  if(O.gpuMain){const D=X.BD,f=-ETAT.PE[i].f*D2R,cf=Math.cos(f),sf=Math.sin(f);C.H.forEach((v,k)=>{const q=D.inv[v];if(q>=D.k0)return;const o=(nA+k)*3,x=NL[o],y=NL[o+1];D.nor[i][q*3]=x*cf-y*sf;D.nor[i][q*3+1]=x*sf+y*cf;D.nor[i][q*3+2]=NL[o+2]})}}
 X.T63.raccord+=performance.now()-t0}
// après le calcul des normales des pièces : les sommets du bord prennent la normale soudée
function soudeNormales(){const C=X.HAND.cout;if(!C||!X.B.soude)return;const O=X.O64,nA=C.A.length;for(let i=0;i<2;i++){const pa=BUF["bras"+i],ph=BUF["main"+i],N=ETAT.CN["cout"+i],NL=ETAT.CN["loc"+i];if(!N)continue;
 const SA=O.gpuBras?NL:N;if(pa&&pa.N)C.A.forEach((v,k)=>{pa.N[v*3]=SA[k*3];pa.N[v*3+1]=SA[k*3+1];pa.N[v*3+2]=SA[k*3+2]});
 if(ph&&ph.N&&!O.gpuMain)C.H.forEach((v,k)=>{const o=(nA+k)*3;ph.N[v*3]=N[o];ph.N[v*3+1]=N[o+1];ph.N[v*3+2]=N[o+2]})}}
// ---------- normales et rendu ----------
function normales(P,I,Nn,inv){Nn.fill(0);for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;Nn[a]+=nx;Nn[a+1]+=ny;Nn[a+2]+=nz;Nn[b]+=nx;Nn[b+1]+=ny;Nn[b+2]+=nz;Nn[c]+=nx;Nn[c+1]+=ny;Nn[c+2]+=nz}
 const s=inv?-1:1;for(let i=0;i<Nn.length;i+=3){const l=(Math.hypot(Nn[i],Nn[i+1],Nn[i+2])||1)*s;Nn[i]/=l;Nn[i+1]/=l;Nn[i+2]/=l}return Nn}
let REG=null;X.regGet=()=>REG;X.regSet=r=>{REG=r};X.regPrep=()=>{if(!REG||REG.nv!==X.ARM.nv||REG.I!==X.ARM.IA)prepRegion()};X.regDepuisDyn=d=>prepRegion(d);function prepRegion(dynW){const M=K.MESH,nv=X.ARM.nv,I=X.ARM.IA,P0=M.P,tmp=new Float32Array(nv*3),dyn=dynW||new Uint8Array(nv);const sv=K.N62.act;
 if(!dynW){for(const f of [0,40,80,120,150])for(const p of [-90,0,90])for(const act of [0,1]){K.N62.act=act;const PE=K.poseEff({f,p});K.deformeLocal(PE,tmp);for(let v=0;v<nv;v++)if(!dyn[v]&&(Math.abs(tmp[v*3]-P0[v*3])>1e-5||Math.abs(tmp[v*3+1]-P0[v*3+1])>1e-5||Math.abs(tmp[v*3+2]-P0[v*3+2])>1e-5))dyn[v]=1}K.N62.act=sv;K.resetV0()}
 const aff=new Uint8Array(nv);for(let t=0;t<I.length;t+=3)if(dyn[I[t]]||dyn[I[t+1]]||dyn[I[t+2]]){aff[I[t]]=aff[I[t+1]]=aff[I[t+2]]=1}
 const T=[];for(let t=0;t<I.length;t+=3)if(aff[I[t]]||aff[I[t+1]]||aff[I[t+2]])T.push(I[t],I[t+1],I[t+2]);const V=[];for(let v=0;v<nv;v++)if(aff[v])V.push(v);
 const N0=new Float32Array(nv*3);normales(P0,I,N0,false);let nd=0;for(let v=0;v<nv;v++)nd+=dyn[v];const Dl=[];for(let v=0;v<nv;v++)if(dyn[v])Dl.push(v);REG={nv,I,T:Uint32Array.from(T),V:Uint32Array.from(V),N0,dyn:nd,aff,D:Uint32Array.from(Dl)};return REG}
function normalesRegion(P,I,p){if(!REG||REG.nv!==X.ARM.nv||REG.I!==I)prepRegion();const Nn=p.N,V=REG.V,T=REG.T;if(p.reg!==REG){Nn.set(REG.N0);p.reg=REG}for(let k=0;k<V.length;k++){const o=V[k]*3;Nn[o]=Nn[o+1]=Nn[o+2]=0}
 for(let t=0;t<T.length;t+=3){const a=T[t]*3,b=T[t+1]*3,c=T[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
  const F=REG.aff;if(F[T[t]]){Nn[a]+=nx;Nn[a+1]+=ny;Nn[a+2]+=nz}if(F[T[t+1]]){Nn[b]+=nx;Nn[b+1]+=ny;Nn[b+2]+=nz}if(F[T[t+2]]){Nn[c]+=nx;Nn[c+1]+=ny;Nn[c+2]+=nz}}
 for(let k=0;k<V.length;k++){const o=V[k]*3,l=Math.hypot(Nn[o],Nn[o+1],Nn[o+2])||1;Nn[o]/=l;Nn[o+1]/=l;Nn[o+2]/=l}}
window.N63.prepRegion=prepRegion;window.N63.matNormale=R=>matNormale(R);
// matrice des normales = inverse transposée du repère du bras (le repère N.63 n'est pas exactement orthonormé : h·n jusqu'à −0,077 en traction, mesuré)
function matNormale(R){const [h,a,z]=R,M=[[h[0],a[0],z[0]],[h[1],a[1],z[1]],[h[2],a[2],z[2]]],c=(i,j)=>{const r=[0,1,2].filter(k=>k!==i),q=[0,1,2].filter(k=>k!==j);return M[r[0]][q[0]]*M[r[1]][q[1]]-M[r[0]][q[1]]*M[r[1]][q[0]]},C=[0,1,2].map(i=>[0,1,2].map(j=>((i+j)%2?-1:1)*c(i,j)));/* cofacteurs = det·(M⁻¹)ᵀ : la longueur est renormalisée dans le programme de fragments */return [C[0][0],C[1][0],C[2][0],C[0][1],C[1][1],C[2][1],C[0][2],C[1][2],C[2][2]]}
const QP=32,QN=32767;function memeCote(r){const a=r[0],b=r[1];return X.ST.actG===X.ST.actD&&Math.abs(a.fR-b.fR)<1e-9&&Math.abs(a.p-b.p)<1e-9&&Math.abs((a.wf||0)-(b.wf||0))<1e-9&&Math.abs((a.wd||0)-(b.wd||0))<1e-9}
function cuire(r){if(!REG||REG.nv!==X.ARM.nv||REG.I!==X.ARM.IA)prepRegion();const D=X.BD,bk={reg:REG,bd:D,q:[],n:[],hp:[],hn:[],mw:[],octets:0},tmpP={N:new Float32Array(X.ARM.nv*3),reg:null};
 for(let i=0;i<2;i++){const L=X.ARM.loc[i],Dv=REG.D,q=new Int16Array(Dv.length*3);for(let k=0;k<Dv.length;k++){const o=Dv[k]*3;q[k*3]=Math.round(L[o]*QP);q[k*3+1]=Math.round(L[o+1]*QP);q[k*3+2]=Math.round(L[o+2]*QP)}
  normalesRegion(L,X.ARM.IA,tmpP);const V=REG.V,n=new Int16Array(V.length*3);for(let k=0;k<V.length;k++){const o=V[k]*3;n[k*3]=Math.round(tmpP.N[o]*QN);n[k*3+1]=Math.round(tmpP.N[o+1]*QN);n[k*3+2]=Math.round(tmpP.N[o+2]*QN)}
  const hp=new Int16Array(D.k0*3),hn=new Int16Array(D.k0*3);for(let k=0;k<D.k0*3;k++){hp[k]=Math.round(D.pos[i][k]*QP);hn[k]=Math.round(D.nor[i][k]*QN)}bk.q.push(q);bk.n.push(n);bk.hp.push(hp);bk.hn.push(hn);bk.mw.push(X.HL.mw[i]);bk.octets+=q.byteLength+n.byteLength+hp.byteLength+hn.byteLength;
  if(i===0&&memeCote(r)){bk.q.push(q);bk.n.push(n);bk.hp.push(hp);bk.hn.push(hn);bk.mw.push(X.HL.mw[0]);bk.partage=true;break}}
 r.bake=bk;r.u=++HORL;r.cle67=ST.ex+"|"+X.B.morpho;BAKES.push(r);BAKEo+=bk.octets;const cap=(X.B.capMo||1e9)*1048576;
 // éviction du moins récemment UTILISÉ (N.65 : l'ancienne file évinçait le plus ancien cuit, même s'il servait encore → re-cuisson en boucle à 2 personnages)
 while(BAKEo>cap&&BAKES.length>1){let j=-1,m=Infinity;for(let k=0;k<BAKES.length;k++){const v=BAKES[k];if(v!==r&&v.u<m){m=v.u;j=k}}if(j<0)break;const v=BAKES.splice(j,1)[0];if(v.bake){BAKEo-=v.bake.octets;v.bake=null;X.STC.bakeEvict=(X.STC.bakeEvict||0)+1}}}
const BAKES=[];let BAKEo=0,HORL=0;window.N63.videCache=()=>{TRAJ.clear();BAKES.length=0;BAKEo=0};window.N63.bakeOctets=()=>BAKEo;
// N.67 : libère les peaux précalculées dont la clé de pose ne doit pas être gardée (politique « exercice en cours + suivant »)
window.N63.liberePeau=garder=>{let n=0;for(let k=BAKES.length-1;k>=0;k--){const r=BAKES[k];if(r.cle67&&garder(r.cle67))continue;if(r.bake){BAKEo-=r.bake.octets;r.bake=null;n++}BAKES.splice(k,1)}X.STC.bakeLibere=(X.STC.bakeLibere||0)+n;return n};
// N.67b : octets de peau précalculée par clé « exercice|morphologie » (politique LRU par exercice)
window.N63.peauParCle=()=>{const m=new Map();for(const r of BAKES)if(r.bake&&r.cle67)m.set(r.cle67,(m.get(r.cle67)||0)+r.bake.octets);return m};
window.N63.peauPrete=(ex)=>{const e0=ST.ex;ST.ex=ex;let n=0;for(let k=0;k<NG;k++){const r=TRAJ.get(cleGrille(k));if(r&&r.bake)n++}ST.ex=e0;return n/NG};
function lisNormalesCuites(p,i){const B=ETAT.bake,V=REG.V,n=B.n[i],Nn=p.N;if(p.reg!==REG){Nn.set(REG.N0);p.reg=REG}for(let k=0;k<V.length;k++){const o=V[k]*3;Nn[o]=n[k*3]/QN;Nn[o+1]=n[k*3+1]/QN;Nn[o+2]=n[k*3+2]/QN}}
window.N63.octetsCuisson=()=>{let t=0,nf=0;for(const r of X.TRAJ.values())if(r.bake){t+=r.bake.octets;nf++}return {octets:t,images:nf}};
const VS=`attribute vec3 p;attribute vec3 n;attribute vec3 c;attribute float sh;uniform vec4 V;uniform vec2 R;uniform vec3 Q;uniform vec2 O;
attribute vec2 uv;varying vec2 vu;uniform float G,mir,W,tw,fl,L1,axe;uniform mat3 Mw;uniform vec3 Tw;uniform mat3 Nm;uniform vec3 Rh,Ra,Rz,Sw,Pa,Pu;varying vec3 vn;varying vec3 vc;
vec3 rod(vec3 v,vec3 u,float a){float c=cos(a),s=sin(a);return v*c+cross(u,v)*s+u*dot(u,v)*(1.0-c);}
void main(){vec3 q=p,m=n;
 if(G>2.5){if(sh<2.5){if(sh>0.5){q=Mw*q+Tw;m=Mw*m;}if(axe>0.5){q=Pa+rod(q-Pa,Pu,tw);m=rod(m,Pu,tw);}else{float c=cos(tw),s=sin(tw);q=vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c);m=vec3(m.x,m.y*c-m.z*s,m.y*s+m.z*c);}}
  float cf=cos(fl),sf=sin(fl),dx=q.x-L1;q=vec3(L1+dx*cf-q.y*sf,dx*sf+q.y*cf,q.z);m=vec3(m.x*cf-m.y*sf,m.x*sf+m.y*cf,m.z);}
 else if(G>1.5){float zA=step(1.5,sh),a=tw*(sh-2.0*zA);vec3 m0=m;if(axe>0.5){q=Pa+rod(q-Pa,Pu,a);m=rod(m,Pu,a);}else{float c=cos(a),s=sin(a);q=vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c);m=vec3(m.x,m.y*c-m.z*s,m.y*s+m.z*c);}m=mix(m,m0,zA);
  float cf=cos(fl),sf=sin(fl),dx=q.x-L1;q=vec3(L1+dx*cf-q.y*sf,dx*sf+q.y*cf,q.z);m=vec3(m.x*cf-m.y*sf,m.x*sf+m.y*cf,m.z);}
 if(G>0.5){q=Sw+Rh*q.x+Ra*q.y+Rz*q.z;m=Nm*m;if(mir>0.5){q.z=-q.z-W;m.z=-m.z;}}
 q=q-vec3(V.x,V.y,Q.z);float cy=cos(Q.x),sy=sin(Q.x),cp=cos(Q.y),sp=sin(Q.y);vec3 r=vec3(q.x*cy+q.z*sy,q.y,-q.x*sy+q.z*cy);r=vec3(r.x,r.y*cp-r.z*sp,r.y*sp+r.z*cp);m=vec3(m.x*cy+m.z*sy,m.y,-m.x*sy+m.z*cy);m=vec3(m.x,m.y*cp-m.z*sp,m.y*sp+m.z*cp);vn=m;vc=c;vu=uv;gl_Position=vec4((r.x-O.x)*V.z*2.0/R.x,-(r.y-O.y)*V.z*2.0/R.y,-r.z/2000.0,1.0);}`;
const FS=`precision mediump float;varying vec3 vn;varying vec3 vc;varying vec2 vu;uniform float quad;void main(){vec3 n=normalize(vn);vec3 L=normalize(vec3(-.45,-.55,.7));float d=max(dot(n,L),0.0);float r=pow(max(dot(reflect(-L,n),vec3(0,0,1)),0.0),24.0);vec3 col=vc;if(quad>0.5){vec2 f=fract(vu);float li=step(f.x,.07)+step(f.y,.07);float ca=mod(floor(vu.x)+floor(vu.y),2.0);col=mix(col*(ca>0.5?1.0:.86),vec3(.18,.16,.45),min(li,1.0));}gl_FragColor=vec4(col*(.42+.62*d)+vec3(.10)*r,1.0);}`;
function initGL(){CV=document.getElementById("gl63");gl=CV.getContext("webgl",{antialias:true,preserveDrawingBuffer:true});gl.getExtension("OES_element_index_uint");
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};PR=gl.createProgram();gl.attachShader(PR,sh(gl.VERTEX_SHADER,VS));gl.attachShader(PR,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(PR);gl.useProgram(PR);
 OV=document.getElementById("ov63");ctx=OV.getContext("2d")}
function piece(nom,I,n,inv,coul){let p=BUF[nom];if(!p){p=BUF[nom]={b:{p:gl.createBuffer(),n:gl.createBuffer(),c:gl.createBuffer(),i:gl.createBuffer()},N:null,C:null,I:null}}
 if(p.I!==I){p.I=I;p.Ix=null;p.N=new Float32Array(n*3);p.C=new Float32Array(n*3);p.cc=null;p.reg=null;p.ver=-1}p.inv=inv;p.coul=coul;p.n=n;return p}
function chargeTout(){for(const k in UVC)delete UVC[k];for(const B of BUFS)for(const k in B){B[k].I=null;B[k].Ix=null}}
function equipements(r){const E=X.EX[ST.ex],L=[];if(E.prise==="barre"&&r[0].pts){}return L}
// N.65 : coordonnées de texture PROVISOIRES (quadrillage de contrôle) : u le long de l'avant-bras / du bras, v autour de l'axe, en cases de 8 px du modèle ; les deux peaux et la couture utilisent la même paramétrisation au repos
const UVC={};function uvPiece(nom,n,perm){const K=window.__coude,H=X.HAND,cle=nom.replace(/[01]$/,"")+"|"+n+"|"+(perm?"p":"")+"|"+(H.cout?H.cout.n:0);if(UVC[cle])return UVC[cle];const U=new Float32Array(n*2),R0=27,cA=H.cA;
 const ang=(y,z,cy,cz)=>Math.atan2(y-cy,z-cz);
 const bras=v=>{const P=K.MESH.P,x=P[v*3],i=K.st(x);return [x/8,ang(P[v*3+1],P[v*3+2],K.TC[i],0)*R0/8]};
 const main=v=>{const R=H.R,T=H.TAP;return [(R[v*3]+T[v*3])/8,ang(R[v*3+1]+T[v*3+1],R[v*3+2]+T[v*3+2],cA[0],cA[1])*R0/8]};
 if(nom.startsWith("bras"))for(let v=0;v<n;v++){const q=bras(v);U[v*2]=q[0];U[v*2+1]=q[1]}
 else if(nom.startsWith("main"))for(let v=0;v<n;v++){const o=perm?X.BD.perm[v]:v,q=main(o);U[v*2]=q[0];U[v*2+1]=q[1]}
 else{const C=H.cout;C.A.forEach((v,k)=>{const q=bras(v);U[k*2]=q[0];U[k*2+1]=q[1]});C.H.forEach((v,k)=>{const q=main(v),o=C.A.length+k;U[o*2]=q[0];U[o*2+1]=q[1]})}
 UVC[cle]=U;return U}
function dessine(r){const t0=performance.now();const W=CV.width,H=CV.height;gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);if(!X.sansEffacer)gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.uniform4f(gl.getUniformLocation(PR,"V"),ST.cx,ST.cy,ST.zoom,0);gl.uniform2f(gl.getUniformLocation(PR,"R"),W,H);gl.uniform3f(gl.getUniformLocation(PR,"Q"),ST.yaw*D2R,ST.pitch*D2R,-X.B.epaules/2);gl.uniform2f(gl.getUniformLocation(PR,"O"),ST.ox||0,ST.oy||0);
 const tn=performance.now(),O=X.O64,U=k=>gl.getUniformLocation(PR,k);const L=[["bras0",X.ARM.IA,X.ARM.nv,false,0],["bras1",X.ARM.IA,X.ARM.nv,true,1],["main0",X.HAND.IH,X.HAND.nv,false,0],["main1",X.HAND.IH,X.HAND.nv,true,1]];if(X.HAND.cout){const C=X.HAND.cout;L.push(["cout0",C.I,C.n,false,0],["cout1",C.I,C.n,true,1])}
 for(const [nom,I,n,inv,i] of L){const p=piece(nom,I,n,inv),main=nom.startsWith("main");if(nom.startsWith("cout")){p.N.set(ETAT.CN[nom]);p.reg=null;continue}
  if(main&&O.gpuMain){} // normales de la main : préparées par membres_n64.js (forme + zone A de la bande)
  else if(!main&&O.gpuBras){if(ETAT.bake)lisNormalesCuites(p,i);else if(O.normBrasRegion)normalesRegion(X.ARM.loc[i],I,p);else{normales(X.ARM.loc[i],I,p.N,false);p.reg=null}}
  else{normales(ETAT.P[nom],I,p.N,inv);p.reg=null}}
 soudeNormales();const tr=performance.now();X.T63.normales+=tr-tn;
 for(const [nom,I,n,inv,i] of L){const p=BUF[nom],main=nom.startsWith("main"),dg=ETAT.diag&&ETAT.diag[nom]&&ST.diag,g=nom.startsWith("cout")?0:main?(O.gpuMain?(O.gpuPoignet?3:2):0):(O.gpuBras?1:0);
  const cle=(dg?"d"+ETAT.diag.v:"m")+n+"g"+g;if(!O.couleursFixes||p.cc!==cle){const c=main?[.86,.82,.80]:[.86,.83,.80];for(let v=0;v<n;v++){p.C[v*3]=c[0];p.C[v*3+1]=c[1];p.C[v*3+2]=c[2]}if(dg)for(const v0 of ETAT.diag[nom]){const v=g>=2?X.BD.inv[v0]:v0;p.C[v*3]=.95;p.C[v*3+1]=.12;p.C[v*3+2]=.12}if(nom.startsWith("cout")){const nA=X.HAND.cout.A.length;for(let v=nA;v<n;v++){p.C[v*3]=.86;p.C[v*3+1]=.82;p.C[v*3+2]=.80}}p.cc=cle;p.envoiC=true}
  const env=[];let sub=null,subP=null;if(g>=2){const D=X.BD;if(p.ver!==X.HL.ver[i]||p.vn!==n||p.bd!==D||p.g!==g){env.push(["p",D.pos[i]],["n",D.nor[i]]);p.ver=X.HL.ver[i];p.vn=n;p.bd=D;p.g=g}else{sub=D.nor[i].subarray(0,D.k0*3);if(g===3)subP=D.pos[i].subarray(0,D.k0*3)}}else if(g===1){env.push(["p",X.ARM.loc[i]],["n",p.N]);p.ver=-1}else{env.push(["p",ETAT.P[nom]],["n",p.N]);p.ver=-1}
  if(p.envoiC||!O.couleursFixes){env.push(["c",p.C]);p.envoiC=false}
  for(const [k,a] of env){gl.bindBuffer(gl.ARRAY_BUFFER,p.b[k]);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW)}if(sub){gl.bindBuffer(gl.ARRAY_BUFFER,p.b.n);gl.bufferSubData(gl.ARRAY_BUFFER,0,sub)}if(subP){gl.bindBuffer(gl.ARRAY_BUFFER,p.b.p);gl.bufferSubData(gl.ARRAY_BUFFER,0,subP)}
  for(const k of ["p","n","c"]){gl.bindBuffer(gl.ARRAY_BUFFER,p.b[k]);const l=gl.getAttribLocation(PR,k);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0)}{const lu=gl.getAttribLocation(PR,"uv");gl.uniform1f(gl.getUniformLocation(PR,"quad"),ST.quad?1:0);if(lu>=0){if(!p.b.u)p.b.u=gl.createBuffer();const U=uvPiece(nom,n,g>=2);gl.bindBuffer(gl.ARRAY_BUFFER,p.b.u);if(p.uv!==U){gl.bufferData(gl.ARRAY_BUFFER,U,gl.STATIC_DRAW);p.uv=U}gl.enableVertexAttribArray(lu);gl.vertexAttribPointer(lu,2,gl.FLOAT,false,0,0)}}
  const ls=gl.getAttribLocation(PR,"sh");if(g>=2){if(!p.b.s){p.b.s=gl.createBuffer();p.sn=null}if(p.sn!==X.BD){gl.bindBuffer(gl.ARRAY_BUFFER,p.b.s);gl.bufferData(gl.ARRAY_BUFFER,X.BD.shp,gl.STATIC_DRAW);p.sn=X.BD}gl.bindBuffer(gl.ARRAY_BUFFER,p.b.s);gl.enableVertexAttribArray(ls);gl.vertexAttribPointer(ls,1,gl.FLOAT,false,0,0)}else{gl.disableVertexAttribArray(ls);gl.vertexAttrib1f(ls,0)}
  const c=r[i],PE=ETAT.PE[i];gl.uniform1f(U("G"),g);gl.uniform1f(U("mir"),i===1?1:0);gl.uniform1f(U("W"),X.B.epaules);gl.uniform3fv(U("Rh"),c.Rm[0]);gl.uniform3fv(U("Ra"),c.Rm[1]);gl.uniform3fv(U("Rz"),c.Rm[2]);gl.uniform3fv(U("Sw"),c.S);gl.uniformMatrix3fv(U("Nm"),false,matNormale(c.Rm));
  if(g===3){const w=X.HL.mw[i];gl.uniformMatrix3fv(U("Mw"),false,[w.M[0][0],w.M[1][0],w.M[2][0],w.M[0][1],w.M[1][1],w.M[2][1],w.M[0][2],w.M[1][2],w.M[2][2]]);gl.uniform3fv(U("Tw"),w.t)}
  if(g>=2){const AX=X.AXPS;gl.uniform1f(U("axe"),K.N62.axePS?1:0);gl.uniform3fv(U("Pa"),AX.a);gl.uniform3fv(U("Pu"),AX.u);gl.uniform1f(U("tw"),-PE.p*D2R);gl.uniform1f(U("fl"),PE.f*D2R);gl.uniform1f(U("L1"),A.L1)}
  const Ix=g>=2?X.BD.IHp:I;if(p.Ix!==Ix){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.b.i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,Ix,gl.STATIC_DRAW);p.Ix=Ix}gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.b.i);gl.drawElements(gl.TRIANGLES,Ix.length,gl.UNSIGNED_INT,0)}
 if(X.dessineExtra){const te=performance.now();X.dessineExtra(gl,PR,r);X.T63.extra=(X.T63.extra||0)+performance.now()-te}
 X.T63.rendu+=performance.now()-tr;
 // sur-impression : squelette, supports, mesures
 ctx.clearRect(0,0,OV.width,OV.height);const pr=(P)=>{const cy=Math.cos(ST.yaw*D2R),sy=Math.sin(ST.yaw*D2R),q=[P[0]-ST.cx,P[1]-ST.cy,P[2]+X.B.epaules/2];const x=q[0]*cy+q[2]*sy;let y=q[1],z=-q[0]*sy+q[2]*cy;const cp=Math.cos(ST.pitch*D2R),sp=Math.sin(ST.pitch*D2R);y=y*cp-z*sp;return [W/2+(x-(ST.ox||0))*ST.zoom,H/2+(y-(ST.oy||0))*ST.zoom]};
 const E=X.EX[ST.ex];ctx.lineWidth=3;
 if((E.type==="fixe"&&E._G)||(E.type==="guide"&&r[0].G)){const G=E._G||r[0].G,a=pr([G[0],G[1],60]),b=pr([G[0],G[1],-X.B.epaules-60-2*E.large]);ctx.strokeStyle="rgba(150,150,170,.9)";ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()}
 if(E.type==="pompe"){const y=900,a=pr([300,y,80]),b=pr([1600,y,80]),c=pr([1600,y,-X.B.epaules-80]),d=pr([300,y,-X.B.epaules-80]);ctx.fillStyle="rgba(120,110,160,.25)";ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.lineTo(...c);ctx.lineTo(...d);ctx.fill()}
 if(ST.squelette){ctx.strokeStyle="rgba(255,210,122,.9)";ctx.lineWidth=2;for(let i=0;i<2;i++){const c=r[i],S=c.S,Ew=add(S,c.Rm[0],A.L1),fe=c.fE*D2R,Fd=add(c.Rm[0].map(x=>x*Math.cos(fe)),c.Rm[1],Math.sin(fe)),Ww=add(Ew,Fd,A.L2);let P=[S,Ew,Ww];if(i===1)P=P.map(q=>[q[0],q[1],-q[2]-X.B.epaules]);ctx.beginPath();ctx.moveTo(...pr(P[0]));ctx.lineTo(...pr(P[1]));ctx.lineTo(...pr(P[2]));ctx.stroke()}}
 return performance.now()-t0}
// ---------- une image ----------
function image(){const r=calcule();const td=dessine(r);affiche(r);return r}
function affiche(r){const el=document.getElementById("info63");if(!el)return;const E=X.EX[ST.ex];const f=x=>x.toFixed(1);
 el.textContent=E.desc+"\n"+r.map((c,i)=>`${i?"bras éloigné":"bras proche"} : demandé ${f(c.fR)}° → atteint ${f(c.fE)}°${c.fInt!==undefined?" (voulu "+f(c.fInt)+"°)":""}, compression ${f((c.comp||0)*100)} %, poignet flex ${f(c.wf)}° incl ${f(c.wd)}°, rotation de l'avant-bras ${f(c.p)}°, prise : position ${f(c.errPos)} px, orientation ${f(c.errOr)}°, épaule : ceinture ${f(c.scapula)} px, tronc ${f(c.tronc)} px${c.coordonne?" (demande réduite pour garder la barre de niveau)":""}`).join("\n")}
// ---------- mesures d'une image ----------
function longueurs(r){return r.map(c=>{const S=c.S,Ew=add(S,c.Rm[0],A.L1),fe=c.fE*D2R,Ww=add(Ew,add(c.Rm[0].map(x=>x*Math.cos(fe)),c.Rm[1],Math.sin(fe)),A.L2);return [Math.hypot(...sub(Ew,S)),Math.hypot(...sub(Ww,Ew))]})}
// intersections dans la bande du raccord (repère local du coude) entre l'avant-bras du coude et la main
function deflechit(P,f){const c=Math.cos(-f*D2R),s=Math.sin(-f*D2R),Q=new Float32Array(P.length);for(let v=0;v<P.length;v+=3){const dx=P[v]-A.L1,y=P[v+1];Q[v]=A.L1+dx*c-y*s;Q[v+1]=dx*s+y*c;Q[v+2]=P[v+2]}return Q}
function interRaccord(i,f){const PA=deflechit(X.ARM.loc[i],f),IA=X.ARM.IA,PH=deflechit(X.HAND.loc[i],f),IH=X.HAND.IH,x0=X.HAND.xC-25,x1=X.HAND.xC+40,cs=6,G=new Map(),TA=[],TH=[];
 const sel=(P,I,L)=>{for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,mx=Math.max(P[a],P[b],P[c]),mn=Math.min(P[a],P[b],P[c]);if(mx<x0||mn>x1)continue;L.push(t)}};
 // repère : on compare dans le repère non fléchi de l'avant-bras (la flexion est rigide au-delà du coude ; même rotation pour les deux pièces)
 sel(PA,IA,TA);sel(PH,IH,TH);
 const key=(x,y,z)=>((Math.floor(x/cs)+512)*1024+(Math.floor(y/cs)+512))*1024+(Math.floor(z/cs)+512);
 for(const t of TA){const a=IA[t]*3,b=IA[t+1]*3,c=IA[t+2]*3;const mn=[0,1,2].map(k=>Math.min(PA[a+k],PA[b+k],PA[c+k])),mx=[0,1,2].map(k=>Math.max(PA[a+k],PA[b+k],PA[c+k]));for(let x=Math.floor(mn[0]/cs);x<=Math.floor(mx[0]/cs);x++)for(let y=Math.floor(mn[1]/cs);y<=Math.floor(mx[1]/cs);y++)for(let z=Math.floor(mn[2]/cs);z<=Math.floor(mx[2]/cs);z++){const k=((x+512)*1024+(y+512))*1024+(z+512);let L=G.get(k);if(!L)G.set(k,L=[]);L.push(t)}}
 const seg=(P,p,q,Q,I,t)=>{const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,e1=[Q[b]-Q[a],Q[b+1]-Q[a+1],Q[b+2]-Q[a+2]],e2=[Q[c]-Q[a],Q[c+1]-Q[a+1],Q[c+2]-Q[a+2]],d=[P[q]-P[p],P[q+1]-P[p+1],P[q+2]-P[p+2]],h=cross(d,e2),det=dot(e1,h);if(Math.abs(det)<1e-12)return null;const iv=1/det,s=[P[p]-Q[a],P[p+1]-Q[a+1],P[p+2]-Q[a+2]],u=dot(s,h)*iv;if(u<0||u>1)return null;const qq=cross(s,e1),v=dot(d,qq)*iv;if(v<0||u+v>1)return null;const tt=dot(e2,qq)*iv;return tt>=0&&tt<=1?[P[p]+d[0]*tt,P[p+1]+d[1]*tt,P[p+2]+d[2]*tt]:null};
 let lg=0,paires=0;const somA=new Set(),somH=new Set();
 for(const th of TH){const a=IH[th]*3,b=IH[th+1]*3,c=IH[th+2]*3;const mn=[0,1,2].map(k=>Math.min(PH[a+k],PH[b+k],PH[c+k])),mx=[0,1,2].map(k=>Math.max(PH[a+k],PH[b+k],PH[c+k]));const cand=new Set();for(let x=Math.floor(mn[0]/cs);x<=Math.floor(mx[0]/cs);x++)for(let y=Math.floor(mn[1]/cs);y<=Math.floor(mx[1]/cs);y++)for(let z=Math.floor(mn[2]/cs);z<=Math.floor(mx[2]/cs);z++){const L=G.get(((x+512)*1024+(y+512))*1024+(z+512));if(L)for(const t of L)cand.add(t)}
  for(const ta of cand){const Q=[];for(let k=0;k<3;k++){let q=seg(PH,IH[th+k]*3,IH[th+(k+1)%3]*3,PA,IA,ta);if(q)Q.push(q);q=seg(PA,IA[ta+k]*3,IA[ta+(k+1)%3]*3,PH,IH,th);if(q)Q.push(q)}if(!Q.length)continue;paires++;for(let k=0;k<3;k++){somA.add(IA[ta+k]);somH.add(IH[th+k])}let l=0;for(let p=0;p<Q.length;p++)for(let q=p+1;q<Q.length;q++)l=Math.max(l,Math.hypot(Q[p][0]-Q[q][0],Q[p][1]-Q[q][1],Q[p][2]-Q[q][2]));lg+=l}}
 return {paires,longueur:lg,somA,somH}}
// écart du raccord : pour chaque direction autour de l'axe, distance entre l'anneau de peau du coude et celui de la main à xCut (repère non fléchi : on défléchit les deux pièces)
function ecartRaccord(i,pose){const f=-pose.f*D2R,cf=Math.cos(f),sf=Math.sin(f),un=(P,v)=>{const dx=P[v*3]-A.L1,y=P[v*3+1];return [A.L1+dx*cf-y*sf,dx*sf+y*cf,P[v*3+2]]};const NB=36,rA=new Float32Array(NB),rH=new Float32Array(NB),xC=X.HAND.xC,cy=K.TC[K.st(xC)];
 const ring=(P,n,r,tol,P0)=>{for(let v=0;v<n;v++){if(Math.abs(P0[v*3]-xC)>tol)continue;const q=un(P,v);const y=q[1]-cy,z=q[2],k=Math.floor(((Math.atan2(y,z)+Math.PI)/(2*Math.PI))*NB)%NB,d=Math.hypot(y,z);if(d>r[k])r[k]=d}};
 ring(X.ARM.loc[i],X.ARM.nv,rA,Math.max(1.6,X.B.cell*.6),K.MESH.P);ring(X.HAND.loc[i],X.HAND.nv,rH,1.5,X.HAND.R);let mx=0,s=0,n=0;for(let k=0;k<NB;k++)if(rA[k]&&rH[k]){const d=Math.abs(rA[k]-rH[k]);mx=Math.max(mx,d);s+=d;n++}return {max:mx,moy:n?s/n:0}}
function mesureImage(){const r=image(),E=X.EX[ST.ex],out={t:ST.t,cotes:[]};const lg=longueurs(r);
 for(let i=0;i<2;i++){const c=r[i],ai=K.autoInter(X.ARM.loc[i]),m=MAINS[i];let ah={longueur_px:NaN,profondeur_px:NaN};if(window.autoInter){const a=autoInter(m.M.pos);ah={longueur_px:a.longueur_px!==undefined?a.longueur_px/5.12:a.longueur/5.12,profondeur_px:(a.profondeur_px!==undefined?a.profondeur_px:a.profondeur)/5.12}}
  const rc=interRaccord(i,c.fE),er=ecartRaccord(i,{f:c.fE});const VU=K.volumeUnion(X.ARM.loc[i],85,3);
  out.cotes.push({fR:c.fR,fE:c.fE,fInt:c.fInt,comp:c.comp,wf:c.wf,wd:c.wd,errPos:c.errPos,errOr:c.errOr,scapula:c.scapula,tronc:c.tronc,L:lg[i],bras_lignes:ai.longueur_px,bras_prof:ai.profondeur_px,main_lignes:ah.longueur_px,main_prof:ah.profondeur_px,raccord_lignes:rc.longueur,raccord_ecart:er,volU:VU,coordonne:!!c.coordonne,S:c.S})}
 if(E.prise==="barre"&&E.type!=="fixe"){}return out}
// diagnostic superposé : sommets des triangles qui s'intersectent (bras, main, raccord) en rouge
function diagnostic(){const r=ETAT.c,D={};for(let i=0;i<2;i++){const LA=[];K.autoInter(X.ARM.loc[i],{liste:LA});const sA=new Set();for(const t of LA)for(let k=0;k<3;k++)sA.add(K.MESH.I[t*3+k]);
  const LH=[];if(window.autoInter)autoInter(MAINS[i].M.pos,{liste:LH});const sH=new Set();for(const t of LH)for(let k=0;k<3;k++)sH.add(MESH.I[t*3+k]);const rc=interRaccord(i,r[i].fE);for(const v of rc.somA)sA.add(v);for(const v of rc.somH)sH.add(v);D["bras"+i]=[...sA];D["main"+i]=[...sH]}ETAT.diag=D;return D}
window.N63.diagnostic=diagnostic;
// trajet complet (aller et retour) sans rendu : échantillonnage régulier + raffinement adaptatif autour des sauts (pics courts de N.61)
function trajet(ex,n0,profond){ST.ex=ex;const R=[],snap=[],cle=["bras0","main0"];let prev=null;const saut=()=>{let m=0;const P=cle.map(k=>ETAT.P[k]);if(prev)for(let j=0;j<2;j++){const a=P[j],b=prev[j];for(let v=0;v<a.length;v+=3){const d=(a[v]-b[v])**2+(a[v+1]-b[v+1])**2+(a[v+2]-b[v+2])**2;if(d>m)m=d}}prev=P.map(a=>a.slice());return Math.sqrt(m)};
 const t0=performance.now();for(let k=0;k<=n0;k++){ST.t=k/n0;snap.push(JSON.parse(JSON.stringify(X.PREC)));const c=calcule(),j=saut();const L=longueurs(c);R.push({t:ST.t,saut:j,c:c.map((q,i)=>({fR:q.fR,fE:q.fE,fInt:q.fInt,comp:q.comp,wf:q.wf,wd:q.wd,p:q.p,psi:q.psi||0,errPos:q.errPos,errOr:q.errOr,scapula:q.scapula,tronc:q.tronc,coord:!!q.coordonne,L1:L[i][0],L2:L[i][1],S:q.S}))})}
 const ms=(performance.now()-t0)/(n0+1);const med=R.map(x=>x.saut).slice(1).sort((a,b)=>a-b)[Math.floor(n0/2)];const fins=[];
 for(let k=1;k<=n0;k++){const loc=Math.max(R[k-1>0?k-1:k].saut,R[k+1<=n0?k+1:k].saut,med);if(R[k].saut>2.5*Math.max(med,.5)){ // raffinement : on rejoue l'intervalle au pas 1/(n0·2^profond) à partir de l'état mémorisé
   for(const kk in X.PREC)delete X.PREC[kk];Object.assign(X.PREC,JSON.parse(JSON.stringify(snap[k-1])));const m=2**profond;ST.t=(k-1)/n0;calcule();saut();let mx=0,at=0;for(let q=1;q<=m;q++){ST.t=(k-1+q/m)/n0;calcule();const j=saut();if(j>mx){mx=j;at=ST.t}}fins.push({t:k/n0,saut_grossier:R[k].saut,saut_fin:mx,ou:at,rapport:mx/(R[k].saut/m)})}}
 return {ex,morpho:X.B.morpho,n0,ms_par_image:ms,saut_median:med,R,fins}}
window.N63.trajet=trajet;
window.N63.mesureImageSansRendu=function(i,r){const c=r[i],rc=interRaccord(i,c.fE),er=ecartRaccord(i,{f:c.fE}),VU=K.volumeUnion(X.ARM.loc[i],85,3);if(!window.__VU0)window.__VU0={};const kk=X.B.morpho+X.B.cell;if(!window.__VU0[kk])window.__VU0[kk]=K.volumeUnion(K.MESH.P,85,3);return {raccord_lignes:rc.longueur,raccord_paires:rc.paires,raccord_ecart_max:er.max,raccord_ecart_moy:er.moy,vol_coude:(VU/window.__VU0[kk]-1)*100,fE:c.fE,fR:c.fR}};
window.N63.couture=on=>{X.B.couture=!!on;X.prepareMains();chargeTout();for(const k in X.PREC)delete X.PREC[k];X.TRAJ.clear();image()};const ETATS=[],PRECS=[];window.N63.perso=k=>{const cur=X.CTXcur;if(k===cur){X.basculePerso(k,X.NIVPERSO&&X.NIVPERSO[k]);return}ETATS[cur]={c:ETAT.c,P:ETAT.P,CN:ETAT.CN,mes:ETAT.mes,PE:ETAT.PE,bake:ETAT.bake};PRECS[cur]=Object.assign({},X.PREC);
 const e=ETATS[k]||{c:[null,null],P:{},CN:{},mes:{},PE:[null,null],bake:null};Object.assign(ETAT,e);for(const q in X.PREC)delete X.PREC[q];Object.assign(X.PREC,PRECS[k]||{});window.__persoBUF(k);X.basculePerso(k,X.NIVPERSO&&X.NIVPERSO[k])};
window.N63.image=image;window.N63.affiche=affiche;window.N63.calcule=calcule;window.N63.suiteCalcule=suiteCalcule;window.N63.dessine=dessine;window.N63.mesureImage=mesureImage;window.N63.ST=ST;window.N63.ETAT=ETAT;window.N63.chargeTout=chargeTout;window.N63.normales=normales;
// ---------- interface ----------
window.N63.init=function(){X.prepareCoude();X.prepareMains();initGL();const $=id=>document.getElementById(id);
 const exs=$("ex63");for(const k in X.EX){const o=document.createElement("option");o.value=o.textContent=k;exs.appendChild(o)}exs.onchange=e=>{ST.ex=e.target.value;image()};
 $("t63").oninput=e=>{ST.t=+e.target.value;image()};$("y63").oninput=e=>{ST.yaw=+e.target.value;image()};$("aG").oninput=e=>{ST.actG=+e.target.value;image()};$("aD").oninput=e=>{ST.actD=+e.target.value;image()};
 $("m63").onchange=e=>{const t0=performance.now();X.B.morpho=e.target.value;for(const k in X.EX)delete X.EX[k]._G;for(const k in X.PREC)delete X.PREC[k];X.prepareCoude();X.prepareMains();chargeTout();image();$("cout63").textContent="changement de morphologie : "+(performance.now()-t0).toFixed(0)+" ms (peau du coude reconstruite + tables de butée)"};
 $("d63").onchange=e=>{const t0=performance.now();X.B.cell=+e.target.value;X.prepareCoude();X.prepareMains();chargeTout();image();$("cout63").textContent="changement de détail : "+(performance.now()-t0).toFixed(0)+" ms"};
 $("sq63").onchange=e=>{ST.squelette=e.target.checked;image()};if($("qd65"))$("qd65").onchange=e=>{ST.quad=e.target.checked;image()};
 let raf=0;$("lire63").onclick=()=>{if(raf){cancelAnimationFrame(raf);raf=0;return}const t0=performance.now(),d=4000;const pas=()=>{ST.t=((performance.now()-t0)/d)%1;$("t63").value=ST.t;image();raf=requestAnimationFrame(pas)};pas()};
 $("mes63").onclick=()=>{const m=mesureImage();$("res63").textContent=JSON.stringify(m,(k,v)=>typeof v==="number"?+v.toFixed(2):v,1)};
 $("s2563").onclick=()=>testS25();if($("s2564"))$("s2564").onclick=()=>window.N63.test64({});if($("s2564l"))$("s2564l").onclick=()=>window.N63.test64({long:180000});
 const o64=$("opt64");if(o64){o64.textContent="Architecture N.64 : ";for(const k in X.O64){const l=document.createElement("label"),c=document.createElement("input");c.type="checkbox";c.checked=X.O64[k];c.onchange=()=>{X.O64[k]=c.checked;image()};l.appendChild(c);l.appendChild(document.createTextNode(" "+k+" "));o64.appendChild(l)}const l=document.createElement("label"),c=document.createElement("input");c.type="checkbox";c.id="couture64";c.checked=X.B.couture;c.onchange=()=>{window.N63.couture(c.checked)};l.appendChild(c);l.appendChild(document.createTextNode(" COUTURE UNIQUE DU POIGNET (N.64) "));l.style.fontWeight="bold";o64.appendChild(l)}
 ST.squelette=true;image();window.__t64pret=performance.now();window.__pret63=true};
// ---------- TEST S25 du banc combiné : deux bras + deux mains, trois niveaux de détail du coude ; temps par étape ; rendu animé 10 s ----------
async function testS25(){const $=id=>document.getElementById(id),out=[],q=(T,f)=>{T=T.slice().sort((a,b)=>a-b);return T[Math.min(T.length-1,Math.floor(f*T.length))]},pause=()=>new Promise(r=>setTimeout(r,0)),c0=X.B.cell;
 out.push("Banc combiné N.63, exercice « "+ST.ex+" », morphologie "+X.B.morpho+" ; main N.61 référence « étape 6 + contrainte », calcul processeur ; "+navigator.userAgent);
 for(const cell of [3,4.5,6]){X.B.cell=cell;X.prepareCoude();X.prepareMains();chargeTout();const E={tot:[],coude:[],main:[],raccord:[],monde:[],normales:[],rendu:[]};
  for(let r=0;r<30;r++){ST.t=r/30;image()}await pause();
  for(let r=0;r<150;r++){ST.t=(r%75)/75;const s={...X.T63};const t0=performance.now();image();gl.finish();const t1=performance.now();for(const k of ["coude","main","raccord","monde","normales","rendu"])E[k].push(X.T63[k]-s[k]);E.tot.push(t1-t0);if(r%25===24)await pause()}
  out.push(`Détail du coude ${cell} px (${X.ARM.nv} + ${X.HAND.nv} sommets par côté) : image complète méd. ${q(E.tot,.5).toFixed(1)} / 95 % ${q(E.tot,.95).toFixed(1)} / 99 % ${q(E.tot,.99).toFixed(1)} ms ; deux coudes ${q(E.coude,.5).toFixed(2)}, deux mains N.61 ${q(E.main,.5).toFixed(2)}, raccord + pronation ${q(E.raccord,.5).toFixed(2)}, monde ${q(E.monde,.5).toFixed(2)}, normales ${q(E.normales,.5).toFixed(2)}, envoi + dessin ${q(E.rendu,.5).toFixed(2)} ms (médianes)`);$("res63").textContent="TEST S25 combiné en cours…\n"+out.join("\n")}
 X.B.cell=c0;X.prepareCoude();X.prepareMains();X.chargeTout();let n=0,pire=0,lents=0,prev=performance.now();const t0=prev;
 await new Promise(res=>{const pas=()=>{const now=performance.now(),d=now-prev;if(n>0){pire=Math.max(pire,d);if(d>20)lents++}prev=now;ST.t=((now-t0)/4000)%1;image();n++;if(now-t0<10000)requestAnimationFrame(pas);else res()};requestAnimationFrame(pas)});
 out.push(`Rendu animé 10 s (détail ${c0} px) : ${(n/10).toFixed(1)} images/s, pire intervalle ${pire.toFixed(1)} ms, ${lents} intervalles > 20 ms`);$("res63").textContent="TEST S25 COMBINÉ (à lancer sur le téléphone ; un résultat sur PC n'est pas un résultat mobile)\n"+out.join("\n")}
window.N63.testS25=testS25;
})();
// ---------- TEST S25 N.64 : référence N.63 contre candidats, option par option ; trois scénarios ; niveaux de détail ; pics ; mémoire ; cadence ; stabilité ; plusieurs personnages ----------
(function(){const X=window.N63,O=X.O64;
const CONFIGS=[["R  référence N.63",{}],["C1 cache de la main",{cacheMain:true}],["C2 sans sorties inutiles de la main",{sansSortieMain:true}],["C3 main sur la carte graphique",{gpuMain:true}],["C3b C3 + poignet sur la carte graphique",{gpuMain:true,gpuPoignet:true}],["C4 bras sur la carte graphique",{gpuBras:true}],["C5 C4 + normales du bras par région",{gpuBras:true,normBrasRegion:true}],["C6 couleurs fixes",{couleursFixes:true}],["C7 trajectoires précalculées",{trajPre:true}],
 ["T  tout (calcul à chaque image)",{trajPre:true,cacheMain:true,sansSortieMain:true,gpuMain:true,gpuPoignet:true,gpuBras:true,normBrasRegion:true,couleursFixes:true}],["TB T + bibliothèque de formes de la main",{bibMain:true,trajPre:true,cacheMain:true,sansSortieMain:true,gpuMain:true,gpuPoignet:true,gpuBras:true,normBrasRegion:true,couleursFixes:true}],["TC T + bras et poignets précalculés (animations déterministes)",{bibMain:true,cuisson:true,trajPre:true,cacheMain:true,sansSortieMain:true,gpuMain:true,gpuPoignet:true,gpuBras:true,normBrasRegion:true,couleursFixes:true}]];
const SCEN=[["curl haltère (prise fixe, doigts immobiles)","Curl avec haltère",{}],["pompe (poignet qui bouge, appui fixe)","Pompe (paumes au sol)",{}],["curl, doigts recalculés à chaque image (pire cas)","Curl avec haltère",{forcerMain:true}],["curl, main qui s'ouvre et se ferme (17 poses, deux fois par cycle)","Curl avec haltère",{ouvreFerme:true}]];
const q=(T,f)=>{T=T.slice().sort((a,b)=>a-b);return T[Math.min(T.length-1,Math.floor(f*T.length))]},pause=()=>new Promise(r=>setTimeout(r,0)),f2=x=>x.toFixed(2),mem=()=>performance.memory?performance.memory.usedJSHeapSize:NaN;
function regle(o){for(const k in O)O[k]=false;Object.assign(O,o)}
function reset(ex){for(const k in X.PREC)delete X.PREC[k];X.ST.ex=ex;X.ST.t=0}
async function serie(o,ex,n,tq){regle(o);reset(ex);const ST=X.ST,gl=document.getElementById("gl63").getContext("webgl");const nb=60;
 if(o.trajPre){X.TRAJ.clear();const tb=performance.now();for(let k=0;k<nb;k++){ST.t=k/nb;X.calcule()}tq.cuisson=performance.now()-tb}
 for(let r=0;r<30;r++){ST.t=(r%nb)/nb;X.image()}await pause();const E={tot:[],prises:[],coude:[],main:[],raccord:[],monde:[],normales:[],rendu:[],tas:[]},pics=[];
 for(let r=0;r<n;r++){ST.t=(r%nb)/nb;const s={...X.T63},m0=mem(),t0=performance.now();X.image();gl.finish();const t1=performance.now(),m1=mem();for(const k of ["prises","coude","main","raccord","monde","normales","rendu"])E[k].push(X.T63[k]-s[k]);E.tot.push(t1-t0);E.tas.push(m1-m0);
  if(r>=10){const med=q(E.tot,.5);if(t1-t0>2*med&&t1-t0>8)pics.push({image:r,ms:+f2(t1-t0),tas_ko:+((m1-m0)/1024).toFixed(0),etapes:Object.fromEntries(["prises","coude","main","raccord","monde","normales","rendu"].map(k=>[k,+f2(X.T63[k]-s[k])]))})}
  if(r%25===24)await pause()}
 return {E,pics}}
function ligne(nom,{E,pics}){return `${nom} : méd. ${f2(q(E.tot,.5))} / P95 ${f2(q(E.tot,.95))} / P99 ${f2(q(E.tot,.99))} / max ${f2(q(E.tot,1))} ms ; prises ${f2(q(E.prises,.5))}, coudes ${f2(q(E.coude,.5))}, mains ${f2(q(E.main,.5))}, raccord ${f2(q(E.raccord,.5))}, monde ${f2(q(E.monde,.5))}, normales ${f2(q(E.normales,.5))}, envoi + dessin ${f2(q(E.rendu,.5))}`+(pics.length?` ; ${pics.length} pic(s) > 2× la médiane : `+pics.slice(0,4).map(p=>`n°${p.image} ${p.ms} ms (tas ${isNaN(p.tas_ko)?"?":p.tas_ko} ko ; ${Object.entries(p.etapes).filter(([k,v])=>v>1).map(([k,v])=>k+" "+v).join(", ")})`).join(" | "):"")}
async function cadence(o,ex,duree){regle(o);reset(ex);const iv=[];let prev=0,trav=[];const t0=performance.now();await new Promise(res=>{const pas=now=>{if(prev)iv.push(now-prev);prev=now;X.ST.t=((now-t0)/4000)%1;const a=performance.now();X.image();trav.push(performance.now()-a);if(now-t0<duree)requestAnimationFrame(pas);else res()};requestAnimationFrame(pas)});
 return `${(1000*iv.length/iv.reduce((a,b)=>a+b,0)).toFixed(1)} images/s, intervalle méd. ${f2(q(iv,.5))} / P95 ${f2(q(iv,.95))} / P99 ${f2(q(iv,.99))} ms, ${iv.filter(x=>x>20).length} intervalles > 20 ms sur ${iv.length} ; travail méd. ${f2(q(trav,.5))} / P99 ${f2(q(trav,.99))} ms`}
async function plusieurs(o,K,melange,propres){regle(o);const exs=melange?["Curl avec haltère","Pompe (paumes au sol)","Traction en supination","Développé couché"]:["Curl avec haltère"];const gl=document.getElementById("gl63").getContext("webgl");
 if(o.trajPre){X.TRAJ.clear();for(const ex of exs){reset(ex);for(let k=0;k<60;k++){X.ST.t=k/60;X.calcule()}}}const T=[];
 for(let r=0;r<70;r++){const t0=performance.now();for(let k=0;k<K;k++){const ex=exs[k%exs.length];if(X.ST.ex!==ex){X.ST.ex=ex}X.ST.t=((r+k*7)%60)/60;if(propres)window.__persoBUF(k);X.image()}window.__persoBUF(0);gl.finish();if(r>=10)T.push(performance.now()-t0);if(r%20===19)await pause()}
 return `${K} personnage(s) ${melange?"aux exercices différents":"au même exercice"}${propres?", tampons propres à chaque personnage":", tampons partagés"} : méd. ${f2(q(T,.5))} / P95 ${f2(q(T,.95))} / P99 ${f2(q(T,.99))} ms par image`}
async function test64(opts){opts=opts||{};const $=id=>document.getElementById(id),out=[],dit=t=>{$("res63").textContent="TEST S25 N.64 en cours…\n"+out.join("\n")+"\n"+t},c0=X.B.cell,ex0=X.ST.ex,dbg=document.getElementById("gl63").getContext("webgl").getExtension("WEBGL_debug_renderer_info");
 const tq={};out.push("TEST S25 N.64 (à lancer sur le téléphone ; un résultat sur PC n'est pas un résultat mobile). Morphologie "+X.B.morpho+", main N.61 « étape 6 + contrainte ».");out.push(navigator.userAgent+(dbg?" ; carte graphique : "+document.getElementById("gl63").getContext("webgl").getParameter(dbg.UNMASKED_RENDERER_WEBGL):""));
 out.push("Chargement de la page jusqu'au banc prêt : "+f2(window.__t64pret||NaN)+" ms ; mémoire JavaScript : "+(performance.memory?(performance.memory.usedJSHeapSize/1048576).toFixed(1)+" Mo utilisés / "+(performance.memory.totalJSHeapSize/1048576).toFixed(1)+" Mo alloués":"non mesurable sur ce navigateur")+" ; temps de la carte graphique : non mesurable en WebGL 1 (minuteries désactivées), seul le temps processeur + attente de fin (gl.finish) est mesuré.");
 const n=opts.n||150;
 for(const [sn,ex,so] of SCEN){out.push("\n== Scénario : "+sn+" (détail du coude "+X.B.cell+" px)");for(const [cn,o] of CONFIGS){dit(sn+" / "+cn);const r=await serie({...o,...so},ex,n,tq);out.push(ligne(cn,r)+(tq.cuisson&&o.trajPre?` ; précalcul de 60 images : ${f2(tq.cuisson)} ms`:""));tq.cuisson=0}}
 out.push("\n== Couture unique du poignet (N.64) : même scénario curl, avec et sans couture");for(const cu of [false,true]){X.couture(cu);for(const R of ["R  référence N.63","T  tout (calcul à chaque image)","TC T + bras et poignets précalculés (animations déterministes)"]){dit("couture "+cu+" "+R);const o=CONFIGS.find(c=>c[0]===R)[1];const r=await serie(o,"Curl avec haltère",n,tq);out.push((cu?"avec couture   ":"sans couture   ")+ligne(R,r))}}X.couture(false);
 out.push("\n== Niveaux de détail du coude, configuration T, curl haltère");for(const cell of [3,4.5,6]){dit("détail "+cell);const t0=performance.now();X.B.cell=cell;X.prepareCoude();X.prepareMains();X.chargeTout();const tc=performance.now()-t0;for(const R of ["R  référence N.63","T  tout (calcul à chaque image)","TC T + bras et poignets précalculés (animations déterministes)"]){const o=CONFIGS.find(c=>c[0]===R)[1];const r=await serie(o,"Curl avec haltère",n,tq);out.push(`détail ${cell} px (${X.ARM.nv} + ${X.HAND.nv} sommets par côté ; changement ${f2(tc)} ms) ${ligne(R,r)}`)}}
 X.B.cell=c0;X.prepareCoude();X.prepareMains();X.chargeTout();
 out.push("\n== Cadence réelle (requestAnimationFrame, 10 s, curl haltère)");for(const R of ["R  référence N.63","T  tout (calcul à chaque image)","TC T + bras et poignets précalculés (animations déterministes)"]){dit("cadence "+R);out.push(R+" : "+await cadence(CONFIGS.find(c=>c[0]===R)[1],"Curl avec haltère",10000))}
 out.push("\n== Plusieurs personnages simulés (chaque personnage = deux bras + deux mains, calculés et dessinés)");const T=CONFIGS.find(c=>c[0].startsWith("T  tout"))[1];for(const pr of [false,true]){for(const K of [1,2,4,8]){dit("personnages "+K);out.push("T : "+await plusieurs(T,K,false,pr))}for(const K of [2,4]){dit("personnages mélangés "+K);out.push("T : "+await plusieurs(T,K,true,pr))}}const TC=CONFIGS.find(c=>c[0].startsWith("TC"))[1];for(const pr of [false,true]){for(const K of [1,4,8]){dit("personnages TC "+K);out.push("TC : "+await plusieurs(TC,K,false,pr))}for(const K of [4]){dit("personnages TC mélangés "+K);out.push("TC : "+await plusieurs(TC,K,true,pr))}}out.push("Mémoire des trajectoires précalculées (bras, poignets) : "+(()=>{const o=window.N63.octetsCuisson();return (o.octets/1048576).toFixed(1)+" Mo pour "+o.images+" images"})())
 if(opts.long){out.push("\n== Stabilité prolongée, configuration T, "+(opts.long/1000)+" s");dit("stabilité");out.push(await cadence(T,"Pompe (paumes au sol)",opts.long))}
 regle({});X.ST.ex=ex0;$("res63").textContent=out.join("\n");return out.join("\n")}
window.N63.test64=test64;window.N63.CONFIGS64=CONFIGS;
window.addEventListener("load",()=>{});
})();
