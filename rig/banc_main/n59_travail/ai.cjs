// auto-intersections réelles de la peau : node ai.cjs fichier "Poing fermé" [t] ['{opt}'] ['{ANAT}']
const {ouvre}=require('./lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2],process.argv[5]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/autoint.js','utf8')});
const r=await p.evaluate(([c,t,an,cx])=>{Object.assign(__main.ANAT,an);Object.assign(__main.CX,cx);__main.set(c,t,0);const t0=performance.now(),R=autoInter(MAINS[0].M.loc,{detail:true});R.ms=+(performance.now()-t0).toFixed(0);R.cp=JSON.stringify({ms:__main.CP.ms,poussees:__main.CP.poussees,profonds:__main.CP.profonds,tests:__main.CP.tests});return R},[process.argv[3],+(process.argv[4]||1),JSON.parse(process.argv[6]||'{}'),JSON.parse(process.env.CXJ||'{}')]);
console.log(r.cp);console.log(process.argv[3],"paires",r.paires,"triangles",r.triangles,r.ms+" ms");for(const [k,v] of r.categories.slice(0,+(process.argv[7]||14)))console.log("  ",v,k);await b.close()})();
