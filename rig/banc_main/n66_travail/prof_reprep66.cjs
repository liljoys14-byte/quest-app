const L=require('./lib65.cjs');(async()=>{const {b,p}=await L.ouvre();p.setDefaultTimeout(0);
const r=await p.evaluate(()=>{const N=window.N62,o=[];o.push(Object.keys(N).filter(k=>typeof N[k]==='function').join(','));const src=N.reprepare.toString();o.push(src);return o.join('\n')});console.log(r.slice(0,3000));await b.close()})();
