// erreur de l'interpolation entre poses de la grille (60 par cycle) : TP et TCi comparés au calcul exact T, au milieu de chaque intervalle. node interp65.cjs
const L=require('./lib65.cjs');
(async()=>{const {b,p}=await L.ouvre();const r=await p.evaluate(async()=>{const X=N63,O=X.O64,C=X.CONFIGS64,T=C.find(c=>c[0].startsWith("T "))[1],TC=C.find(c=>c[0].startsWith("TC"))[1],out=[];
 const regle=o=>{for(const k in O)O[k]=false;Object.assign(O,o)};const cap=()=>{X.mondeComplet();const E=X.ETAT.P;return ["bras0","bras1","main0","main1"].map(k=>Float32Array.from(E[k]))};
 for(const ex of Object.keys(X.EX).filter(e=>!e.startsWith("__"))){const res={};for(const [nom,o] of [["TP",Object.assign({interp:true},T)],["TCi",Object.assign({interp:true},TC)]]){const D=[];
   for(let k=0;k<60;k+=3){const t=(k+.5)/60;regle(T);for(const q in X.PREC)delete X.PREC[q];X.TRAJ.clear();X.ST.ex=ex;X.ST.t=t;X.calcule();const A=cap();
    regle(o);X.TRAJ.clear();X.ST.t=t;X.calcule();const B=cap();for(let j=0;j<4;j++){const a=A[j],bb=B[j];for(let v=0;v<a.length;v+=3)D.push(Math.hypot(a[v]-bb[v],a[v+1]-bb[v+1],a[v+2]-bb[v+2]))}}
   D.sort((a,b)=>a-b);res[nom]=`méd. ${D[D.length>>1].toFixed(2)} / P99 ${D[Math.floor(.99*D.length)].toFixed(2)} / max ${D[D.length-1].toFixed(2)} px`}
  out.push(`${ex} : TP ${res.TP} ; TCi ${res.TCi}`)}return out});console.log("Écart de position (pixels du modèle ; ×0,83 = pixels physiques à la taille réelle) entre l'interpolation et le calcul exact, au milieu des intervalles de la grille");console.log(r.join("\n"));await b.close()})();
