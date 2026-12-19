// lance le test S25 N.64 sur PC (référence PC seulement). node t64.cjs sortie.txt [n] [long_ms]
const L=require('./lib64.cjs');const fs=require('fs');const [,,out,n,lg]=process.argv;
(async()=>{const {b,p}=await L.ouvre();const t=await p.evaluate(async([n,lg])=>await N63.test64({n:n,long:lg}),[+(n||150),+(lg||0)]);console.log(t);fs.writeFileSync(out,t);await b.close()})();
