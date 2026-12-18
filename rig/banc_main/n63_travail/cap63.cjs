// captures N.63 : node cap63.cjs dossier '<liste json>' ; chaque entrée {ex, morpho, t, yaw, pitch, mode:"mat"|"diag", sq, nom, cadre:"auto"|[cx,cy,zoom], act}
// cadrage automatique : boîte englobante projetée de toutes les pièces, marge 8 %. Rendus MATS : aucune annotation (squelette masqué sauf demande).
const L=require('./lib63.cjs');const fs=require('fs');const [,,dir,J]=process.argv;fs.mkdirSync(dir,{recursive:true});
(async()=>{const {b,p}=await L.ouvre();let morpho=null;
for(const e of JSON.parse(J)){const r=await p.evaluate(async(e)=>{const X=N63,ST=X.ST;if(e.morpho&&e.morpho!==X.B.morpho){X.B.morpho=e.morpho;for(const k in X.PREC)delete X.PREC[k];for(const k in X.EX)delete X.EX[k]._G;X.prepareCoude();X.prepareMains();X.chargeTout()}
  if(ST.ex!==e.ex||e.reset){for(const k in X.PREC)delete X.PREC[k];delete X.EX[e.ex]._G;ST.ex=e.ex;ST.t=0;X.calcule();for(let q=1;q<=Math.round(e.t*40);q++){ST.t=q/40;X.calcule()}}
  ST.actG=ST.actD=e.act||0;ST.t=e.t;ST.yaw=e.yaw||0;ST.pitch=e.pitch||0;ST.squelette=!!e.sq;ST.diag=e.mode==="diag";X.calcule();if(ST.diag)X.diagnostic();else X.ETAT.diag=null;
  if(e.cadre==="auto"||!e.cadre){const cy=Math.cos(ST.yaw*Math.PI/180),sy=Math.sin(ST.yaw*Math.PI/180),cp=Math.cos(ST.pitch*Math.PI/180),sp=Math.sin(ST.pitch*Math.PI/180);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const W=X.B.epaules;
   for(const k of ["bras0","bras1","main0","main1"]){const P=X.ETAT.P[k];for(let v=0;v<P.length;v+=9){const q=[P[v],P[v+1],P[v+2]+W/2];const x=q[0]*cy+q[2]*sy,z=-q[0]*sy+q[2]*cy,y=q[1]*cp-z*sp;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}
   const z=Math.min(720/((x1-x0)*1.16),900/((y1-y0)*1.16));ST.zoom=z;// centre : on cherche (cx,cy) monde tel que le centre de la boîte tombe au milieu
   ST.cx=0;ST.cy=0;ST.ox=(x0+x1)/2;ST.oy=(y0+y1)/2}
  else if(e.cadre==="poignet"||e.cadre==="coude"){const K=window.__coude,pt=e.cadre==="poignet",P0=pt?X.HAND.R:K.MESH.P,PW=X.ETAT.P[pt?"main0":"bras0"],x0=pt?X.HAND.xC:K.ANAT.L1;const q=[0,0,0];let n=0;for(let v=0;v<P0.length/3;v++)if(Math.abs(P0[v*3]-x0)<2){q[0]+=PW[v*3];q[1]+=PW[v*3+1];q[2]+=PW[v*3+2];n++}for(let k=0;k<3;k++)q[k]/=n;const cy=Math.cos(ST.yaw*Math.PI/180),sy=Math.sin(ST.yaw*Math.PI/180),cp=Math.cos(ST.pitch*Math.PI/180),sp=Math.sin(ST.pitch*Math.PI/180),W=X.B.epaules;const x=q[0]*cy+(q[2]+W/2)*sy,z=-q[0]*sy+(q[2]+W/2)*cy,y=q[1]*cp-z*sp;ST.ox=x;ST.oy=y;ST.zoom=e.zoom||6;ST.cx=ST.cy=0}
  else{[ST.ox,ST.oy,ST.zoom]=e.cadre;ST.cx=ST.cy=0}
  const d=X.dessine(X.ETAT.c);return {zoom:ST.zoom,c:X.ETAT.c.map(q=>({fR:q.fR,fE:q.fE,wf:q.wf,wd:q.wd,p:q.p,errPos:q.errPos,errOr:q.errOr}))}},e);
 await p.locator('#sc63').screenshot({path:`${dir}/${e.nom}.png`});if(e.log)console.log(e.nom,r.zoom,JSON.stringify(r.c))}
await b.close()})();
