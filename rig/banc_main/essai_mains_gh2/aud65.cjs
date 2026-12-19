const L=require('./lib65.cjs');const fs=require('fs');const [,,out,inv]=process.argv;
(async()=>{const {b,p}=await L.ouvre();const t=await p.evaluate(async(inv)=>await N63.audit65({n:90,ms:4000,inverse:inv}),inv==="1");console.log(t);fs.writeFileSync(out,t);await b.close()})();
