// N.61 : angles de l'index et du pouce, profondeur et ligne, pas à pas le long de la transition du poing (échantillons intermédiaires autour du cas difficile).
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
const r=await p.evaluate(([V,c,a,z,pas])=>{__main.opt({gpu:false});Object.assign(__main.CX,{cache:false});Object.assign(__main.N61,V);const out=[];for(let t=a;t<=z+1e-9;t+=pas){__main.set(c,t,0);const X=autoInter(MAINS[0].M.loc,{detail:true,parCat:{}}),R=__main.rapport();
  out.push([Math.round(t*100),R.index.angles_deg.slice(0,3).map(x=>x.toFixed(1)).join("/"),R.index.fermeture_obtenue.join("/"),R.index.contre,(X.longueur_rel*100).toFixed(1),X.profondeur_px.toFixed(1)].join(" | "))}return out},[JSON.parse(process.argv[3]),process.argv[4],+process.argv[5],+process.argv[6],+process.argv[7]]);
console.log("t % | index MCP/IPP/IPD | fermeture | contre | ligne % | profondeur px");for(const l of r)console.log(l);await b.close()})();
