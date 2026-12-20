// lance le test rapide (ou prolongé) N.65 sur PC (référence PC seulement). node r65.cjs sortie.txt [p]
const L=require('./lib65.cjs');const fs=require('fs');const [,,out,mode]=process.argv;
(async()=>{const {b,p}=await L.ouvre();const t=await p.evaluate(async(m)=>m==="p"?await N63.prolonge65():await N63.rapide65(),mode||"r");console.log(t);fs.writeFileSync(out,t);await b.close()})();
