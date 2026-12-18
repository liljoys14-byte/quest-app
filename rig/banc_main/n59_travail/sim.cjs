// node sim.cjs fichier Config '{opts}'
const {ouvre}=require('./lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/autoint.js','utf8')+fs.readFileSync(__dirname+'/simule.js','utf8')});
console.log(JSON.stringify(await p.evaluate(([c,o])=>{__main.CX.cache=false;const t0=performance.now(),r=simule(c,o);delete r.P;r.ms=Math.round(performance.now()-t0);return r},[process.argv[3],JSON.parse(process.argv[4]||'{}')])));await b.close()})();
