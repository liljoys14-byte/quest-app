// N.66 point 7 : écart entre pose exacte et pose interpolée. Référence : solveur à départ à froid parcourant t = j/120 dans l'ordre (déterministe).
// Grille : poses hors ligne (grille 60, même protocole). « bruit du solveur » = écart aux nœuds communs (j pair) : dépendance au point de départ.
const L=require('./lib65.cjs');(async()=>{const {b,p}=await L.ouvre();p.setDefaultTimeout(0);
console.log(await p.evaluate(()=>{const X=N63,O=X.O64,o=[];const C=X.CONFIGS64,cf=n=>C.find(c=>c[0].startsWith(n))[1];const regle=x=>{for(const k in O)O[k]=false;Object.assign(O,x)};const T=cf("T ");
 const cap=()=>{X.mondeComplet();const E=X.ETAT.P;return ["bras0","bras1","main0","main1"].map(k=>Float32Array.from(E[k]))};const ec=(A,B)=>{let m=0;for(let j=0;j<4;j++)for(let v=0;v<A[j].length;v+=3)m=Math.max(m,Math.hypot(A[j][v]-B[j][v],A[j][v+1]-B[j][v+1],A[j][v+2]-B[j][v+2]));return m};
 for(const ex of Object.keys(X.EX).filter(e=>!e.startsWith("__"))){X.ST.ex=ex;const ref=[];regle(Object.assign({},T,{trajPre:false}));for(const k in X.PREC)delete X.PREC[k];X.TRAJ.clear();for(let j=0;j<120;j++){X.ST.t=j/120;X.calcule();if(j%2===1||j%10===0)ref[j]=cap()}
  const R={bruit:0,lin:0,cub:0,linAt:"",cubAt:""};X.TRAJ.clear();X.chargePosesHL(ex,X.B.morpho);
  for(let j=0;j<120;j+=10){regle(T);X.ST.t=j/120;X.calcule();R.bruit=Math.max(R.bruit,ec(ref[j],cap()))}
  for(let j=1;j<120;j+=2){regle(Object.assign({interp:true},T));X.ST.t=j/120;X.calcule();const e1=ec(ref[j],cap());if(e1>R.lin){R.lin=e1;R.linAt=j}regle(Object.assign({interp:true,interpCub:true},T));X.ST.t=j/120;X.calcule();const e2=ec(ref[j],cap());if(e2>R.cub){R.cub=e2;R.cubAt=j}}
  o.push(`${ex} : bruit du solveur aux nœuds ${R.bruit.toFixed(2)} px ; interpolation linéaire ${R.lin.toFixed(2)} px (t=${R.linAt}/120) ; cubique ${R.cub.toFixed(2)} px (t=${R.cubAt}/120)`)}
 return o.join('\n')}));await b.close()})();
