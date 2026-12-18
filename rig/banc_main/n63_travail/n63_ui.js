// BANC N.63 : pilotage, rendu (WebGL propre au banc combiné), mesures, test S25 combiné.
"use strict";
(function(){
const X=window.N63,K=window.__coude,N=K.N62,A=K.ANAT,D2R=Math.PI/180,{sub,add,nrm,dot,cross}=X;
const ST={ex:"Curl avec haltère",t:0,actG:0,actD:0,yaw:30,pitch:0,mode:"mat",zoom:1,cx:565,cy:560,lecture:false,vitesse:1,diag:false};window.ST63=ST;
let gl,PR,CV,OV,ctx,BUF={};const PIECES63=[];
// ---------- état d'une image ----------
const ETAT={c:[null,null],P:{},mes:{}};window.ETAT63=ETAT;
function miroirZ(P,n){const W=X.B.epaules;for(let v=0;v<n;v++)P[v*3+2]=-P[v*3+2]-W}
function calcule(){const t0=performance.now(),E=X.EX[ST.ex],acts=[X.ACT(ST.actG),X.ACT(ST.actD)];
 let r=[0,1].map(i=>X.etatCote(ST.ex,i,ST.t,acts[i]));
 if(E.type==="lie"&&Math.abs(r[0].fE-r[1].fE)>.01){ // barre liée : le bras qui plie le plus se règle sur l'autre (demande réduite, jamais d'os allongé)
  const k=r[0].fE>r[1].fE?0:1,cible=r[1-k].fE,fR=X.demandePour(cible,acts[k]);const E2=Object.assign({},E,{fR:()=>fR});X.EX.__tmp=E2;r[k]=X.etatCote("__tmp",k,ST.t,acts[k]);r[k].coordonne=true;delete X.EX.__tmp}
 ETAT.c=r;const tA=performance.now();
 for(let i=0;i<2;i++){const c=r[i],side={fR:c.fR,p:c.p,act:acts[i],cfg:E.cfg,wf:c.wf,wd:c.wd};X.T63.n++;X.deformeCote(i,side)}
 const tB=performance.now();
 for(let i=0;i<2;i++){const c=r[i];const nA=X.ARM.nv,nH=X.HAND.nv;const tamp=(k,n)=>(ETAT.P[k]&&ETAT.P[k].length===n*3)?ETAT.P[k]:new Float32Array(n*3); /* taille revue à chaque image : la morphologie et le détail changent le nombre de sommets */ETAT.P["bras"+i]=X.versMonde(X.ARM.loc[i],nA,c.Rm,c.S,tamp("bras"+i,nA));ETAT.P["main"+i]=X.versMonde(X.HAND.loc[i],nH,c.Rm,c.S,tamp("main"+i,nH));
  if(i===1){miroirZ(ETAT.P.bras1,nA);miroirZ(ETAT.P.main1,nH)}}
 X.T63.monde+=performance.now()-tB;return r}
// ---------- normales et rendu ----------
function normales(P,I,Nn,inv){Nn.fill(0);for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;Nn[a]+=nx;Nn[a+1]+=ny;Nn[a+2]+=nz;Nn[b]+=nx;Nn[b+1]+=ny;Nn[b+2]+=nz;Nn[c]+=nx;Nn[c+1]+=ny;Nn[c+2]+=nz}
 const s=inv?-1:1;for(let i=0;i<Nn.length;i+=3){const l=(Math.hypot(Nn[i],Nn[i+1],Nn[i+2])||1)*s;Nn[i]/=l;Nn[i+1]/=l;Nn[i+2]/=l}return Nn}
const VS=`attribute vec3 p;attribute vec3 n;attribute vec3 c;uniform vec4 V;uniform vec2 R;uniform vec3 Q;uniform vec2 O;varying vec3 vn;varying vec3 vc;void main(){vec3 q=p-vec3(V.x,V.y,Q.z);float cy=cos(Q.x),sy=sin(Q.x),cp=cos(Q.y),sp=sin(Q.y);vec3 r=vec3(q.x*cy+q.z*sy,q.y,-q.x*sy+q.z*cy);r=vec3(r.x,r.y*cp-r.z*sp,r.y*sp+r.z*cp);vec3 m=n;m=vec3(m.x*cy+m.z*sy,m.y,-m.x*sy+m.z*cy);m=vec3(m.x,m.y*cp-m.z*sp,m.y*sp+m.z*cp);vn=m;vc=c;gl_Position=vec4((r.x-O.x)*V.z*2.0/R.x,-(r.y-O.y)*V.z*2.0/R.y,-r.z/2000.0,1.0);}`;
const FS=`precision mediump float;varying vec3 vn;varying vec3 vc;void main(){vec3 n=normalize(vn);vec3 L=normalize(vec3(-.45,-.55,.7));float d=max(dot(n,L),0.0);float r=pow(max(dot(reflect(-L,n),vec3(0,0,1)),0.0),24.0);gl_FragColor=vec4(vc*(.42+.62*d)+vec3(.10)*r,1.0);}`;
function initGL(){CV=document.getElementById("gl63");gl=CV.getContext("webgl",{antialias:true,preserveDrawingBuffer:true});gl.getExtension("OES_element_index_uint");
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};PR=gl.createProgram();gl.attachShader(PR,sh(gl.VERTEX_SHADER,VS));gl.attachShader(PR,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(PR);gl.useProgram(PR);
 OV=document.getElementById("ov63");ctx=OV.getContext("2d")}
function piece(nom,I,n,inv,coul){let p=BUF[nom];if(!p){p=BUF[nom]={b:{p:gl.createBuffer(),n:gl.createBuffer(),c:gl.createBuffer(),i:gl.createBuffer()},N:null,C:null,I:null}}
 if(p.I!==I){gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.b.i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,I,gl.STATIC_DRAW);p.I=I;p.N=new Float32Array(n*3);p.C=new Float32Array(n*3)}p.inv=inv;p.coul=coul;p.n=n;return p}
function chargeTout(){for(const k in BUF)BUF[k].I=null}
function equipements(r){const E=X.EX[ST.ex],L=[];if(E.prise==="barre"&&r[0].pts){}return L}
function dessine(r){const t0=performance.now();const W=CV.width,H=CV.height;gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.uniform4f(gl.getUniformLocation(PR,"V"),ST.cx,ST.cy,ST.zoom,0);gl.uniform2f(gl.getUniformLocation(PR,"R"),W,H);gl.uniform3f(gl.getUniformLocation(PR,"Q"),ST.yaw*D2R,ST.pitch*D2R,-X.B.epaules/2);gl.uniform2f(gl.getUniformLocation(PR,"O"),ST.ox||0,ST.oy||0);
 const tn=performance.now();const L=[["bras0",X.ARM.IA,X.ARM.nv,false],["bras1",X.ARM.IA,X.ARM.nv,true],["main0",X.HAND.IH,X.HAND.nv,false],["main1",X.HAND.IH,X.HAND.nv,true]];
 for(const [nom,I,n,inv] of L){const p=piece(nom,I,n,inv);normales(ETAT.P[nom],I,p.N,inv)}const tr=performance.now();X.T63.normales+=tr-tn;
 for(const [nom,I,n] of L){const p=BUF[nom],dg=ETAT.diag&&ETAT.diag[nom];const c=nom.startsWith("main")?[.86,.82,.80]:[.86,.83,.80];for(let v=0;v<n;v++){p.C[v*3]=c[0];p.C[v*3+1]=c[1];p.C[v*3+2]=c[2]}if(dg&&ST.diag)for(const v of dg){p.C[v*3]=.95;p.C[v*3+1]=.12;p.C[v*3+2]=.12}
  for(const [k,a] of [["p",ETAT.P[nom]],["n",p.N],["c",p.C]]){gl.bindBuffer(gl.ARRAY_BUFFER,p.b[k]);gl.bufferData(gl.ARRAY_BUFFER,a,gl.DYNAMIC_DRAW);const l=gl.getAttribLocation(PR,k);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0)}
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.b.i);gl.drawElements(gl.TRIANGLES,I.length,gl.UNSIGNED_INT,0)}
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
window.N63.image=image;window.N63.calcule=calcule;window.N63.dessine=dessine;window.N63.mesureImage=mesureImage;window.N63.ST=ST;window.N63.ETAT=ETAT;window.N63.chargeTout=chargeTout;window.N63.normales=normales;
// ---------- interface ----------
window.N63.init=function(){X.prepareCoude();X.prepareMains();initGL();const $=id=>document.getElementById(id);
 const exs=$("ex63");for(const k in X.EX){const o=document.createElement("option");o.value=o.textContent=k;exs.appendChild(o)}exs.onchange=e=>{ST.ex=e.target.value;image()};
 $("t63").oninput=e=>{ST.t=+e.target.value;image()};$("y63").oninput=e=>{ST.yaw=+e.target.value;image()};$("aG").oninput=e=>{ST.actG=+e.target.value;image()};$("aD").oninput=e=>{ST.actD=+e.target.value;image()};
 $("m63").onchange=e=>{const t0=performance.now();X.B.morpho=e.target.value;for(const k in X.EX)delete X.EX[k]._G;for(const k in X.PREC)delete X.PREC[k];X.prepareCoude();X.prepareMains();chargeTout();image();$("cout63").textContent="changement de morphologie : "+(performance.now()-t0).toFixed(0)+" ms (peau du coude reconstruite + tables de butée)"};
 $("d63").onchange=e=>{const t0=performance.now();X.B.cell=+e.target.value;X.prepareCoude();X.prepareMains();chargeTout();image();$("cout63").textContent="changement de détail : "+(performance.now()-t0).toFixed(0)+" ms"};
 $("sq63").onchange=e=>{ST.squelette=e.target.checked;image()};
 let raf=0;$("lire63").onclick=()=>{if(raf){cancelAnimationFrame(raf);raf=0;return}const t0=performance.now(),d=4000;const pas=()=>{ST.t=((performance.now()-t0)/d)%1;$("t63").value=ST.t;image();raf=requestAnimationFrame(pas)};pas()};
 $("mes63").onclick=()=>{const m=mesureImage();$("res63").textContent=JSON.stringify(m,(k,v)=>typeof v==="number"?+v.toFixed(2):v,1)};
 $("s2563").onclick=()=>testS25();
 ST.squelette=true;image();window.__pret63=true};
// ---------- TEST S25 du banc combiné : deux bras + deux mains, trois niveaux de détail du coude ; temps par étape ; rendu animé 10 s ----------
async function testS25(){const $=id=>document.getElementById(id),out=[],q=(T,f)=>{T=T.slice().sort((a,b)=>a-b);return T[Math.min(T.length-1,Math.floor(f*T.length))]},pause=()=>new Promise(r=>setTimeout(r,0)),c0=X.B.cell;
 out.push("Banc combiné N.63, exercice « "+ST.ex+" », morphologie "+X.B.morpho+" ; main N.61 référence « étape 6 + contrainte », calcul processeur ; "+navigator.userAgent);
 for(const cell of [3,4.5,6]){X.B.cell=cell;X.prepareCoude();X.prepareMains();chargeTout();const E={tot:[],coude:[],main:[],raccord:[],monde:[],normales:[],rendu:[]};
  for(let r=0;r<30;r++){ST.t=r/30;image()}await pause();
  for(let r=0;r<150;r++){ST.t=(r%75)/75;const s={...X.T63};const t0=performance.now();image();gl.finish();const t1=performance.now();for(const k of ["coude","main","raccord","monde","normales","rendu"])E[k].push(X.T63[k]-s[k]);E.tot.push(t1-t0);if(r%25===24)await pause()}
  out.push(`Détail du coude ${cell} px (${X.ARM.nv} + ${X.HAND.nv} sommets par côté) : image complète méd. ${q(E.tot,.5).toFixed(1)} / 95 % ${q(E.tot,.95).toFixed(1)} / 99 % ${q(E.tot,.99).toFixed(1)} ms ; deux coudes ${q(E.coude,.5).toFixed(2)}, deux mains N.61 ${q(E.main,.5).toFixed(2)}, raccord + pronation ${q(E.raccord,.5).toFixed(2)}, monde ${q(E.monde,.5).toFixed(2)}, normales ${q(E.normales,.5).toFixed(2)}, envoi + dessin ${q(E.rendu,.5).toFixed(2)} ms (médianes)`);$("res63").textContent="TEST S25 combiné en cours…\n"+out.join("\n")}
 X.B.cell=c0;X.prepareCoude();X.prepareMains();chargeTout();let n=0,pire=0,lents=0,prev=performance.now();const t0=prev;
 await new Promise(res=>{const pas=()=>{const now=performance.now(),d=now-prev;if(n>0){pire=Math.max(pire,d);if(d>20)lents++}prev=now;ST.t=((now-t0)/4000)%1;image();n++;if(now-t0<10000)requestAnimationFrame(pas);else res()};requestAnimationFrame(pas)});
 out.push(`Rendu animé 10 s (détail ${c0} px) : ${(n/10).toFixed(1)} images/s, pire intervalle ${pire.toFixed(1)} ms, ${lents} intervalles > 20 ms`);$("res63").textContent="TEST S25 COMBINÉ (à lancer sur le téléphone ; un résultat sur PC n'est pas un résultat mobile)\n"+out.join("\n")}
window.N63.testS25=testS25;
})();
