// essai du démêlage hors ligne sur une configuration : node dm.cjs fichier Config '{opts}'
const {ouvre}=require('./lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/autoint.js','utf8')+fs.readFileSync(__dirname+'/demele.js','utf8')});
console.log(JSON.stringify(await p.evaluate(([c,o])=>{const M=__main;M.CX.cache=false;M.set(c,1,0);const P=Float32Array.from(MAINS[0].M.loc),t0=performance.now(),r=demele(P,o);r.ms=Math.round(performance.now()-t0);window.__P=P;return r},[process.argv[3],JSON.parse(process.argv[4]||'{}')])));await b.close()})();
