// gros plans du poignet, couture off / on : node couture64.cjs dossier '<options O64 json>'
const L=require('./lib64.cjs');const [,,dir,OJ]=process.argv;
const POSES=[["Curl avec haltère",.5,35],["Curl avec haltère",.5,-40],["Curl avec haltère",0,90],["Traction en pronation",.5,35],["Traction en supination",.5,35],["Pompe (paumes au sol)",.5,35],["Pompe (paumes au sol)",.5,-60],["Développé couché",.5,35],["Curl avec barre (deux mains)",.6,20]];
(async()=>{const {b,p}=await L.ouvre();const res=[];
for(const on of [false,true]){await p.evaluate(([on,OJ])=>{const X=N63,O=X.O64;for(const k in O)O[k]=false;Object.assign(O,JSON.parse(OJ||"{}"));X.couture(on)},[on,OJ]);
 for(const [ex,t,yaw] of POSES){const m=await p.evaluate(([ex,t,yaw])=>{const X=N63,ST=X.ST,K=window.__coude;for(const k in X.PREC)delete X.PREC[k];ST.ex=ex;ST.t=0;X.calcule();for(let q=1;q<=Math.round(t*40);q++){ST.t=q/40;X.calcule()}ST.t=t;ST.yaw=yaw;ST.pitch=0;ST.squelette=false;const r=X.calcule();X.N63?0:0;window.N63.mondeComplet();
  const P0=K.MESH.P,PW=X.ETAT.P.bras0,x0=X.ARM.xC;const q=[0,0,0];let n=0;for(let v=0;v<P0.length/3;v++)if(Math.abs(P0[v*3]-x0)<2.5){q[0]+=PW[v*3];q[1]+=PW[v*3+1];q[2]+=PW[v*3+2];n++}for(let k=0;k<3;k++)q[k]/=n;
  const cy=Math.cos(ST.yaw*Math.PI/180),sy=Math.sin(ST.yaw*Math.PI/180),cp=Math.cos(ST.pitch*Math.PI/180),sp=Math.sin(ST.pitch*Math.PI/180),W=X.B.epaules;const x=q[0]*cy+(q[2]+W/2)*sy,z=-q[0]*sy+(q[2]+W/2)*cy,y=q[1]*cp-z*sp;ST.ox=x;ST.oy=y;ST.zoom=5;ST.cx=ST.cy=0;X.dessine(r);return n},[ex,t,yaw]);
  const f=`${dir}/${on?"on":"off"}_${ex.split(" ")[0]}${ex.includes("pronation")?"P":ex.includes("supination")?"S":ex.includes("barre")?"B":""}_${t}_${yaw}.png`;await p.locator('#sc63').screenshot({path:f});res.push(f)}}
console.log(res.join("\n"));await b.close()})();
