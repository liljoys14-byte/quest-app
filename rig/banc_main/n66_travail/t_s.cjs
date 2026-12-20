const L=require('./lib65.cjs');(async()=>{const {b,p}=await L.ouvre();p.setDefaultTimeout(0);p.on('console',m=>console.log('>',m.text().slice(0,300)));
const quoi=process.argv[2]||'s2';
const t=await p.evaluate(async q=>{const X=N63,B=X.B66,out=[];X.construitNiveau(4.5,"athletique");const t0=performance.now();const dit=m=>console.log((performance.now()-t0).toFixed(0)+' '+m+' | '+(out[out.length-1]||'').slice(0,200));
 console.log('HAND.nv',X.HAND.nv,'ARM.nv',X.ARM.nv);
 if(q==='s6')B.s6(out);else await B[q](out,dit,1500);return out.join("\n")},quoi);console.log(t);await b.close()})();
