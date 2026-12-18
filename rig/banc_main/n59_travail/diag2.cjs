// rayon de la vraie peau (repos, coordonnées locales l,h du doigt) par tranche de u, comparé au rayon des échantillons du résolveur
const {ouvre}=require('./lib.cjs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);
console.log(await p.evaluate(()=>{const M=__main,B=MESH.B,nv=MESH.nv,out=[];for(const n of ["index","middle","thumb"]){const f=M.NOMS.indexOf(n),ch=CH[n],T={};
 for(let v=0;v<nv;v++)for(let s=0;s<2;s++)if(B.ch[v*2+s]===f&&B.w[v*2+s]>.5){const u=B.u[v*2+s],r=Math.hypot(B.l[v*2+s],B.h[v*2+s]),k=Math.round(u/40)*40;const t=T[k]||(T[k]={n:0,s:0,mx:0,ml:0,mh:0});t.n++;t.s+=r;t.mx=Math.max(t.mx,r);t.ml=Math.max(t.ml,Math.abs(B.l[v*2+s]));t.mh=Math.max(t.mh,Math.abs(B.h[v*2+s]))}
 const E=M.echantillons(ch,M.squelette(ch,{yaw:[0,0,0],pitch:[0,0,0],roll:[0,0,0]})),re={};for(let i=0;i<E.length;i+=6){const k=Math.round(E[i+4]/40)*40;re[k]=Math.max(re[k]||0,E[i+3])}
 out.push(n+" (u : peau moyenne / max / max lat / max haut ; échantillon)");for(const k of Object.keys(T).map(Number).sort((a,b)=>a-b)){const t=T[k];out.push("  u "+k+" : "+(t.s/t.n).toFixed(0)+" / "+t.mx.toFixed(0)+" / "+t.ml.toFixed(0)+" / "+t.mh.toFixed(0)+" ; "+(re[k]?re[k].toFixed(0):"-"))}}return out.join("\n")}));await b.close()})();
