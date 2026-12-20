const L=require('./lib65.cjs');(async()=>{const {b,p}=await L.ouvre();p.setDefaultTimeout(0);
console.log(await p.evaluate(()=>{const X=N63,o=[];for(const c of [4.5,3]){X.construitNiveau(c,"athletique");X.prepareMains();o.push(c+' '+JSON.stringify(X.HAND.t66,(k,v)=>typeof v==='number'?+v.toFixed(1):v))}return o.join('\n')}));await b.close()})();
