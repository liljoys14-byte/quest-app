// coût de la couture : node coutcout64.cjs
const L=require('./lib65.cjs');
(async()=>{const {b,p}=await L.ouvre();const r=await p.evaluate(async()=>{const X=N63,O=X.O64,out=[],q=(a,f)=>{a=a.slice().sort((x,y)=>x-y);return a[Math.floor(f*(a.length-1))]};
 const CF={R:{},T:{trajPre:true,cacheMain:true,sansSortieMain:true,gpuMain:true,gpuPoignet:true,gpuBras:true,normBrasRegion:true,couleursFixes:true}};CF.TC=Object.assign({bibMain:true,cuisson:true},CF.T);
 const gl=document.getElementById("gl63").getContext("webgl");
 for(const ex of ["Curl avec haltère","Pompe (paumes au sol)"])for(const cu of [false,true])for(const [nom,o] of Object.entries(CF)){for(const k in O)O[k]=false;Object.assign(O,o);X.couture(cu);for(const k in X.PREC)delete X.PREC[k];X.ST.ex=ex;
  for(let k=0;k<60;k++){X.ST.t=k/60;X.calcule()}const T=[],Rc=[],Nn=[];for(let rep=0;rep<2;rep++)for(let k=0;k<60;k++){X.ST.t=k/60;const s={...X.T63},t0=performance.now();X.image();gl.finish();T.push(performance.now()-t0);Rc.push(X.T63.raccord-s.raccord);Nn.push(X.T63.normales-s.normales)}
  out.push(`${ex} ${nom} couture ${cu?"oui":"non"} : méd. ${q(T,.5).toFixed(2)} / P95 ${q(T,.95).toFixed(2)} ms ; raccord ${q(Rc,.5).toFixed(2)} ms ; normales ${q(Nn,.5).toFixed(2)} ms`)}
 X.couture(false);return out});console.log(r.join("\n"));await b.close()})();
