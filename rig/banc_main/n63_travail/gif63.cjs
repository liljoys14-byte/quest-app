// animations N.63 : node gif63.cjs dossier '<liste json>' ; entrée {ex, morpho, yaw, pitch, n, nom, act} ; cadrage FIXE (union des boîtes sur 9 phases), rendu mat
const L=require('./lib63.cjs');const fs=require('fs');const [,,dir,J]=process.argv;fs.mkdirSync(dir,{recursive:true});
(async()=>{const {b,p}=await L.ouvre();
for(const e of JSON.parse(J)){const info=await p.evaluate(async(e)=>{const X=N63,ST=X.ST;if(e.morpho&&e.morpho!==X.B.morpho){X.B.morpho=e.morpho;for(const k in X.EX)delete X.EX[k]._G;X.prepareCoude();X.prepareMains();X.chargeTout()}
  for(const k in X.PREC)delete X.PREC[k];delete X.EX[e.ex]._G;ST.ex=e.ex;ST.actG=ST.actD=e.act||0;ST.yaw=e.yaw||0;ST.pitch=e.pitch||0;ST.squelette=false;ST.diag=false;X.ETAT.diag=null;
  const cy=Math.cos(ST.yaw*Math.PI/180),sy=Math.sin(ST.yaw*Math.PI/180),cp=Math.cos(ST.pitch*Math.PI/180),sp=Math.sin(ST.pitch*Math.PI/180),W=X.B.epaules;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  for(let q=0;q<=40;q++){ST.t=q/40;X.calcule();if(q%5)continue;for(const k of ["bras0","bras1","main0","main1"]){const P=X.ETAT.P[k];for(let v=0;v<P.length;v+=9){const x=P[v]*cy+(P[v+2]+W/2)*sy,z=-P[v]*sy+(P[v+2]+W/2)*cy,y=P[v+1]*cp-z*sp;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}}
  ST.zoom=Math.min(720/((x1-x0)*1.12),900/((y1-y0)*1.12));ST.ox=(x0+x1)/2;ST.oy=(y0+y1)/2;ST.cx=ST.cy=0;for(const k in X.PREC)delete X.PREC[k];ST.t=0;X.calcule();return 1},e);
 const n=e.n||32;for(let i=0;i<=n;i++){const c=await p.evaluate(t=>{const X=N63;X.ST.t=t;const r=X.calcule();X.dessine(r);return r.map(q=>[q.fR,q.fE])},i/n);await p.locator('#sc63').screenshot({path:`${dir}/${e.nom}_${String(i).padStart(3,'0')}.png`});fs.appendFileSync(`${dir}/${e.nom}.txt`,JSON.stringify(c)+"\n")}}
await b.close()})();
