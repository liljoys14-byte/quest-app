// où se pose le bout du pouce dans le poing : doigt le plus proche, position le long de ce doigt (fraction de sa longueur), flexions obtenues ; balayage de réglages OPP (degrés)
const {ouvre}=require('./lib.cjs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);const c=process.argv[3]||"Poing fermé";
console.log(await p.evaluate(([c,L])=>{const M=__main,R=Math.PI/180,out=[];M.CX.cache=false;const o0=Object.assign({},M.OPP);
 for(const st of L){const s0=Object.assign({},M.OPP60);for(const k in st)M.OPP60[k]=st[k]*R;const pose=Object.assign({},M.DEF,M.CONFIG[c]),rap={};M.resout(pose,rap);M.set(c,1,0);const m=MAINS[0],T=m.sq.thumb.P[3];let best=[1e9];
  for(const n of ["index","middle","ring","little"]){const P=m.sq[n].P;for(let s=0;s<3;s++)for(let t=0;t<=1;t+=.1){const x=P[s][0]+(P[s+1][0]-P[s][0])*t,y=P[s][1]+(P[s+1][1]-P[s][1])*t,z=P[s][2]+(P[s+1][2]-P[s][2])*t,d=Math.hypot(T[0]-x,T[1]-y,T[2]-z);if(d<best[0])best=[d,n,["ph1","ph2","ph3"][s]+" "+Math.round(t*100)+"%"]}}
  Object.assign(M.OPP60,s0);out.push(JSON.stringify(st)+" : bout du pouce près de "+best[1]+" "+best[2]+" à "+best[0].toFixed(0)+" px ; pouce "+JSON.stringify(rap.thumb.angles_deg.map(Math.round))+" fermeture "+JSON.stringify(rap.thumb.fermeture_obtenue)+" reste "+rap.thumb.reste_px)}
 return out.join("\n")},[c,JSON.parse(process.argv[4]||'[{}]')]));await b.close()})();
