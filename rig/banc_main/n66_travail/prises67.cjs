// N.67 point 2 : PRISES du curl barre et des tractions, barre opaque visible. Géométrie (indépendante de l'appareil) mesurée image par image :
//  - glissement : traction = distance du centre de chaque prise à l'axe de la barre FIXE + déplacement le long de la barre depuis le départ ;
//                 curl barre = désaccord des deux mains sur la même barre (distance de la prise droite à l'axe de la gauche, angle entre axes) + variation de l'écartement ;
//  - orientation : écart angulaire résiduel du solveur (errOr) ;
//  - pénétrations : sommets DESSINÉS de la peau des mains (et des avant-bras) à l'intérieur du cylindre de la barre (profondeur, nombre > 1 px).
// Scénarios : poses préparées (hors ligne, interpolées) ; solveur avec historique depuis t = 0 ; solveur démarré à mi-cycle ; solveur après interruption (autre exercice puis reprise).
// Les pires images sont rendues aux tailles réelles (4 formats) et en gros plan ×4, barre opaque et prototype de torse visibles.
const L=require('./lib65.cjs'),fs=require('fs'),path=require('path');(async()=>{const {PNG}=require('/tmp/outils/node_modules/pngjs');const {b,p}=await L.ouvre();p.setDefaultTimeout(0);const OUT=process.argv[2]||'/tmp/prises67';fs.mkdirSync(OUT,{recursive:true});
const R=await p.evaluate(async()=>{const X=N63,B=X.B66,K=window.__coude,res={lignes:[],pires:[]};const W=X.B.epaules,mir=q=>[q[0],q[1],-q[2]-W];
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nrm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const distLigne=(q,a,u)=>{const d=sub(q,a),t=dot(d,u);return Math.hypot(d[0]-u[0]*t,d[1]-u[1]*t,d[2]-u[2]*t)};
 function mesure(ex,ref){const r=X.ETAT.c,Bm=X.barreMonde(ex,r);X.mondeComplet();const P=X.ETAT.P,o={errOr:Math.max(r[0].errOr||0,r[1].errOr||0),errPos:Math.max(r[0].errPos||0,r[1].errPos||0)};
  const ax=nrm(sub(Bm.b,Bm.a));if(X.EX[ex].type==="fixe"){if(!X.EX[ex]._G||X.EX[ex]._Gk!==X.B.morpho+0){const pr=Object.assign({},X.PREC);X.etatCote(ex,0,0,X.ACT(0));for(const k in X.PREC)delete X.PREC[k];Object.assign(X.PREC,pr)}const G=X.EX[ex]._G,G1=mir(G),u=nrm(sub(G1,G));o.ecartAxe=Math.max(distLigne(Bm.c[0],G,u),distLigne(Bm.c[1],G,u));o.long=ref?Math.max(Math.abs(dot(sub(Bm.c[0],ref.c[0]),u)),Math.abs(dot(sub(Bm.c[1],ref.c[1]),u))):0}
  else{o.ecartAxe=distLigne(Bm.c[1],Bm.c[0],Bm.u[0]);o.angle=Math.acos(Math.min(1,Math.abs(dot(Bm.u[0],Bm.u[1]))))*180/Math.PI;const e=Math.hypot(...sub(Bm.c[1],Bm.c[0]));o.long=ref?Math.abs(e-ref.e):0;o.e=e}
  // pénétrations : sommets dessinés des mains et des avant-bras dans le cylindre (segment a-b, rayon r)
  let pm=0,n1=0;const L2=Math.hypot(...sub(Bm.b,Bm.a));for(const [nom,I,nv] of [["main0",X.HAND.IH,X.HAND.nv],["main1",X.HAND.IH,X.HAND.nv],["bras0",X.ARM.IA,X.ARM.nv],["bras1",X.ARM.IA,X.ARM.nv]]){const Q=P[nom];if(!Q)continue;const u=new Uint8Array(nv);for(const i of I)u[i]=1;
   for(let v=0;v<nv;v++){if(!u[v])continue;const q=[Q[v*3],Q[v*3+1],Q[v*3+2]],d=sub(q,Bm.a),t=dot(d,ax);if(t<0||t>L2)continue;const dd=distLigne(q,Bm.a,ax),pr=Bm.r-dd;if(pr>pm)pm=pr;if(pr>1)n1++}}
  o.penMax=pm;o.pen1=n1;o.c=Bm.c;return o}
 const sweep=(ex,mode,t0,n,pas)=>{const L=[];let ref=null;for(let j=0;j<n;j++){const t=((t0+j*pas)%1+1)%1;X.ST.ex=ex;X.ST.t=t;X.calcule();const m=mesure(ex,ref);if(!ref)ref={c:m.c,e:m.e};m.t=t;m.j=j;L.push(m)}return L};
 const resume=(nom,L)=>{const mx=k=>L.reduce((a,m)=>m[k]!==undefined&&m[k]>a[0]?[m[k],m.t]:a,[0,0]);const f=(k,u)=>{const [v,t]=mx(k);return `${k} max ${v.toFixed(2)}${u} (t=${t.toFixed(3)})`};return `${nom} : ${f("ecartAxe"," px")} ; ${f("long"," px")} ; ${L[0].angle!==undefined?f("angle","°")+" ; ":""}${f("errOr","°")} ; ${f("errPos"," px")} ; ${f("penMax"," px")} ; sommets > 1 px max ${Math.max(...L.map(m=>m.pen1))}`};
 for(const ex of ["Curl avec barre (deux mains)","Traction en pronation","Traction en supination"]){
  const S=[];
  // A) poses préparées (TP), cycle complet par pas de 1/120, départ t=0 puis départ à mi-cycle
  X.libere();X.videCache();B.regle(B.V.TP);X.chargePosesHL(ex,X.B.morpho);S.push(["poses préparées, départ t=0",sweep(ex,"hl",0,120,1/120)]);S.push(["poses préparées, départ à mi-cycle",sweep(ex,"hl",.5,120,1/120)]);
  // B) solveur avec historique (sans cache), départ t=0, deux cycles (on mesure le 2e)
  const sol=(prep)=>{X.libere();X.videCache();B.regle(B.V.T);X.O64.trajPre=false;for(const q in X.PREC)delete X.PREC[q];prep&&prep()};
  sol();sweep(ex,"s",0,120,1/120);S.push(["solveur avec historique, 2e cycle",sweep(ex,"s",0,120,1/120)]);
  sol();S.push(["solveur démarré à mi-cycle",sweep(ex,"s",.5,120,1/120)]);
  sol(()=>{for(let j=0;j<40;j++){X.ST.ex="Pompe (paumes au sol)";X.ST.t=j/80;X.calcule()}});S.push(["solveur après interruption (pompe puis reprise à t=0,3)",sweep(ex,"s",.3,120,1/120)]);
  for(const [nom,L] of S){res.lignes.push(ex+" — "+resume(nom,L));const w=L.reduce((a,m)=>m.penMax+m.ecartAxe>a.penMax+a.ecartAxe?m:a,L[0]);res.pires.push({ex,nom,t:w.t,j:w.j,pen:w.penMax,ecart:w.ecartAxe,sc:nom})}}
 return res});
fs.writeFileSync(path.join(OUT,'res_prises67.txt'),R.lignes.join('\n')+'\n\nPires images (pénétration + écart à l\'axe) :\n'+R.pires.map(q=>`${q.ex} / ${q.nom} : t=${q.t.toFixed(3)} (image ${q.j}), pénétration ${q.pen.toFixed(2)} px, écart à l'axe ${q.ecart.toFixed(2)} px`).join('\n'));console.log(R.lignes.join('\n'));
// rendu des pires images : poses préparées contre solveur (même scénario rejoué), tailles réelles + gros plan
const FORMATS=[["360x640",.44,360,640],["360x800",.83,360,800],["412x915",.83,412,915],["gros_plan_x4",4,720,720]];
const SEUL=process.argv[3]==="rendu";
for(const q of R.pires.filter(q=>q.nom.startsWith("solveur")||q.nom.includes("départ t=0"))){const img=await p.evaluate(async([q,FORMATS])=>{const X=N63,B=X.B66,ST=X.ST,CV=document.getElementById("gl63"),out={};X.TORSE.on=true;X.TORSE.barre=true;
  X.libere();X.videCache();if(q.nom.startsWith("poses")){B.regle(B.V.TP);X.chargePosesHL(q.ex,X.B.morpho)}else{B.regle(B.V.T);X.O64.trajPre=false;for(const k in X.PREC)delete X.PREC[k];
   if(q.nom.includes("2e cycle")){for(let j=0;j<120;j++){ST.ex=q.ex;ST.t=j/120;X.calcule()}for(let j=0;j<=q.j;j++){ST.ex=q.ex;ST.t=j/120;X.calcule()}}
   else if(q.nom.includes("mi-cycle")){for(let j=0;j<=q.j;j++){ST.ex=q.ex;ST.t=(.5+j/120)%1;X.calcule()}}
   else{for(let j=0;j<40;j++){ST.ex="Pompe (paumes au sol)";ST.t=j/80;X.calcule()}for(let j=0;j<=q.j;j++){ST.ex=q.ex;ST.t=(.3+j/120)%1;X.calcule()}}}
  ST.ex=q.ex;ST.t=q.t;const r=X.calcule();const Bm=X.barreMonde(q.ex,r);
  const D=Math.PI/180,pr=P=>{const cy=Math.cos(ST.yaw*D),sy=Math.sin(ST.yaw*D),v=[P[0]-ST.cx,P[1]-ST.cy,P[2]+X.B.epaules/2];const x=v[0]*cy+v[2]*sy;let y=v[1],z=-v[0]*sy+v[2]*cy;const cp=Math.cos(ST.pitch*D),sp=Math.sin(ST.pitch*D);return [x,y*cp-z*sp]};
  const W=X.B.epaules,S1=[r[1].S[0],r[1].S[1],-r[1].S[2]-W],epa=[(r[0].S[0]+S1[0])/2,(r[0].S[1]+S1[1])/2,(r[0].S[2]+S1[2])/2],mil=[(Bm.c[0][0]+Bm.c[1][0])/2,(Bm.c[0][1]+Bm.c[1][1])/2,(Bm.c[0][2]+Bm.c[1][2])/2];
  const ce=pr([(epa[0]+mil[0])/2,(epa[1]+mil[1])/2+60,(epa[2]+mil[2])/2]),cg=pr(Bm.c[0]);
  for(const [fmt,zoom,w,h] of FORMATS){CV.width=w;CV.height=h;const z0=ST.zoom;ST.zoom=zoom;const c=zoom>2?cg:ce;ST.ox=c[0];ST.oy=c[1];X.dessine(r);out[fmt]=CV.toDataURL();ST.zoom=z0;ST.ox=0;ST.oy=0}
  CV.width=720;CV.height=900;X.TORSE.on=false;X.TORSE.barre=false;return out},[q,FORMATS]);
 for(const [fmt] of FORMATS)fs.writeFileSync(path.join(OUT,`prise_${q.ex.replace(/[^A-Za-z]+/g,'_')}_${q.nom.replace(/[^A-Za-z0-9]+/g,'_')}_${fmt}.png`),Buffer.from(img[fmt].split(',')[1],'base64'))}
await b.close()})();
