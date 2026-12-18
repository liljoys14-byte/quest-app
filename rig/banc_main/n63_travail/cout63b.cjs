// test S25 combiné lancé sur PC (SwiftShader) : référence PC uniquement, PAS un résultat mobile. node cout63b.cjs sortie.txt
const L=require('./lib63.cjs');const fs=require('fs');
(async()=>{const {b,p}=await L.ouvre();await p.evaluate(()=>{N63.ST.ex="Curl avec haltère"});await p.click('#s2563');
 await p.waitForFunction(()=>document.getElementById("res63").textContent.startsWith("TEST S25 COMBINÉ"),null,{timeout:900000,polling:1000});
 const t=await p.evaluate(()=>document.getElementById("res63").textContent);console.log(t);fs.writeFileSync(process.argv[2],t);await b.close()})();
