// planche : quadrillage provisoire au raccord, couture N.64, plusieurs exercices et morphologies. node quad65.cjs dossier
const L=require('./lib65.cjs');const [,,dir]=process.argv;
(async()=>{const {b,p}=await L.ouvre();const fs=require('fs');const res=[];
 for(const morpho of ["mince","athletique","massif"])for(const [ex,t,yaw] of [["Curl avec haltère",.5,35],["Traction en supination",.5,35],["Pompe (paumes au sol)",.5,-30],["Curl avec haltère",0,90]]){
  await p.evaluate(([morpho,ex,t,yaw])=>{const X=N63,ST=X.ST,K=window.__coude;if(X.B.morpho!==morpho){X.B.morpho=morpho;for(const k in X.EX)delete X.EX[k]._G;for(const k in X.PREC)delete X.PREC[k];X.prepareCoude();X.prepareMains();X.chargeTout();X.TRAJ.clear()}if(!X.B.couture)X.couture(true);X.B.ortho=true;ST.quad=true;
   for(const k in X.PREC)delete X.PREC[k];ST.ex=ex;ST.t=0;X.calcule();for(let q=1;q<=Math.round(t*40);q++){ST.t=q/40;X.calcule()}ST.t=t;ST.yaw=yaw;ST.pitch=0;ST.squelette=false;const r=X.calcule();X.mondeComplet();
   const P0=K.MESH.P,PW=X.ETAT.P.bras0,x0=X.ARM.xC;const q=[0,0,0];let n=0;for(let v=0;v<P0.length/3;v++)if(Math.abs(P0[v*3]-x0)<2.5){q[0]+=PW[v*3];q[1]+=PW[v*3+1];q[2]+=PW[v*3+2];n++}for(let k=0;k<3;k++)q[k]/=n;const cy=Math.cos(yaw*Math.PI/180),sy=Math.sin(yaw*Math.PI/180),W=X.B.epaules;ST.ox=q[0]*cy+(q[2]+W/2)*sy;ST.oy=q[1];ST.zoom=3.2;ST.cx=ST.cy=0;X.dessine(r)},[morpho,ex,t,yaw]);
  const f=`${dir}/quad_${morpho}_${ex.split(" ")[0]}${ex.includes("supination")?"S":""}_${t}_${yaw}.png`;await p.locator('#sc63').screenshot({path:f});res.push(f)}
 console.log(res.join("\n"));await b.close()})();
