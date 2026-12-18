// recherche d'une pince pouce-doigt : écart entre les bouts (centres des dernières phalanges, moins les rayons), sur une grille de réglages
const {ouvre}=require('./lib.cjs');
(async()=>{const {b,p}=await ouvre(require('path').resolve('../../dist/main_n59.html'));const doigt=process.argv[2];
console.log(await p.evaluate(d=>{const M=__main,res=[];M.CX.cache=false;
 const gap=pose=>{const r={};M.resout(pose,r);const m=MAINS[0];m.pose=pose;m.maj();const T=m.sq.thumb.P[3],F=m.sq[d].P[3];return Math.hypot(T[0]-F[0],T[1]-F[1],T[2]-F[2])};
 for(const abd of [-30,-45,-60])for(const tm of [10,25,40])for(const ti of [10,30])for(const fm of [30,50,70])for(const fp of [60,85]){const pose=Object.assign({},M.DEF,{"thumb.opp":100,"thumb.abd":abd,"thumb.mcp":tm,"thumb.ip":ti,[d+".mcp"]:fm,[d+".pip"]:fp,[d+".dip"]:fp/2});res.push([gap(pose),abd,tm,ti,fm,fp])}
 res.sort((a,b)=>a[0]-b[0]);return res.slice(0,6).map(r=>r.map(x=>+(+x).toFixed(1)).join(" ")).join("\n")},doigt));await b.close()})();
