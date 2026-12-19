// repère du bras : orthonormalité et erreurs de prise, sans / avec correction B.ortho. node ortho65.cjs
const L=require('./lib65.cjs');
(async()=>{const {b,p}=await L.ouvre();const r=await p.evaluate(()=>{const X=N63,out=[];const d=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2];
 for(const ex of Object.keys(X.EX).filter(e=>!e.startsWith("__")))for(const o of [false,true]){X.B.ortho=o;for(const k in X.PREC)delete X.PREC[k];for(const k in X.EX)delete X.EX[k]._G;X.TRAJ.clear();X.ST.ex=ex;let mh=0,ep=0,eo=0;for(let k=0;k<=20;k++){X.ST.t=k/20;const r=X.calcule();for(const c of r){const [h,a,z]=c.Rm;mh=Math.max(mh,Math.abs(d(h,z)),Math.abs(d(h,a)),Math.abs(d(a,z)));ep=Math.max(ep,c.errPos||0);eo=Math.max(eo,c.errOr||0)}}
  out.push(`${ex} ${o?"AVEC":"sans"} correction : max |h·n|,|h·a|,|a·n| ${mh.toFixed(3)} ; erreur de position de la prise max ${ep.toFixed(2)} px ; erreur d'orientation max ${eo.toFixed(2)}`)}X.B.ortho=false;return out});console.log(r.join("\n"));await b.close()})();
