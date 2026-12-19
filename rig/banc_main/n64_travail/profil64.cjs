// N.64 profilage PC (SwiftShader : RÉFÉRENCE PC, pas mobile) du banc combiné N.63 : échantillonneur CDP (temps propre par fonction) + allocations échantillonnées + compteurs T (main N.61) et T63.
// node profil64.cjs "<exercice>" sortie.json [n]
const L=require('../n63_travail/lib63.cjs');const fs=require('fs');const [,,ex,out,nArg]=process.argv;const N=+(nArg||120);
(async()=>{const {b,p}=await L.ouvre();const cdp=await p.context().newCDPSession(p);
 await p.evaluate(ex=>{const X=N63;X.ST.ex=ex;for(const k in X.PREC)delete X.PREC[k];X.ST.t=0;for(let q=0;q<=40;q++){X.ST.t=q/40;X.image()}},ex);
 const comp=()=>p.evaluate(()=>({T:Object.assign({},T),T63:Object.assign({},N63.T63),heap:performance.memory.usedJSHeapSize}));
 await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:100});await cdp.send('HeapProfiler.enable');
 const a=await comp();await cdp.send('Profiler.start');await cdp.send('HeapProfiler.startSampling',{samplingInterval:4096});
 const tt=await p.evaluate(async([N])=>{const X=N63,d=[];for(let k=0;k<N;k++){X.ST.t=(k%60)/60;const t0=performance.now();X.image();d.push(performance.now()-t0)}return d},[N]);
 const {profile}=await cdp.send('Profiler.stop');const {profile:hp}=await cdp.send('HeapProfiler.stopSampling');const z=await comp();
 // temps propre par fonction
 const id={};for(const n of profile.nodes)id[n.id]=n;const self={};const dt=profile.timeDeltas;let tot=0;
 for(let i=0;i<profile.samples.length;i++){const n=id[profile.samples[i]],cf=n.callFrame,k=(cf.functionName||'(anonyme)')+':'+cf.lineNumber+':'+cf.columnNumber;self[k]=(self[k]||0)+(dt[i]||0)/1000;tot+=(dt[i]||0)/1000}
 const par={};for(const n of profile.nodes)for(const c of n.children||[])par[c]=n.id;const incl={},sousMain={};
 for(let i=0;i<profile.samples.length;i++){let nid=profile.samples[i];const vus=new Set(),pile=[];while(nid!==undefined){const cf=id[nid].callFrame,k=(cf.functionName||'(anonyme)')+':'+cf.lineNumber;pile.push(k);if(!vus.has(k)){vus.add(k);incl[k]=(incl[k]||0)+(dt[i]||0)/1000}nid=par[nid]}
  if(pile.some(k=>k.startsWith('Main.m.maj'))){const j=pile.findIndex(k=>k.startsWith('Main.m.maj'));const ch=pile.slice(0,j).reverse().slice(0,3).join(' > ');sousMain[ch]=(sousMain[ch]||0)+(dt[i]||0)/1000}}
 const topI=Object.entries(incl).sort((x,y)=>y[1]-x[1]).slice(0,60).map(([k,v])=>[k,+(v/N).toFixed(3)]);const topM=Object.entries(sousMain).sort((x,y)=>y[1]-x[1]).slice(0,60).map(([k,v])=>[k,+(v/N).toFixed(3)]);
 const top=Object.entries(self).sort((x,y)=>y[1]-x[1]).slice(0,40).map(([k,v])=>[k,+(v/N).toFixed(3)]);
 // allocations par fonction (octets échantillonnés)
 const al={};const walk=(n)=>{const cf=n.callFrame,k=(cf.functionName||'(anonyme)')+':'+cf.lineNumber;al[k]=(al[k]||0)+n.selfSize;for(const c of n.children||[])walk(c)};walk(hp.head);
 const topA=Object.entries(al).sort((x,y)=>y[1]-x[1]).slice(0,20).map(([k,v])=>[k,Math.round(v/N)]);
 const d=k=>+(((z.T[k]-a.T[k]))/N).toFixed(3),d63=k=>+(((z.T63[k]-a.T63[k]))/N).toFixed(3);
 const s=tt.slice().sort((x,y)=>x-y),q=f=>+s[Math.min(s.length-1,Math.floor(f*s.length))].toFixed(2);
 const R={ex,N,image_ms:{med:q(.5),p95:q(.95),p99:q(.99),max:q(1)},T61_par_image:{resout:d('contacts'),deforme:d('deform'),monde:d('monde'),normales:d('normales'),envoi:d('envoi')},T63_par_image:{coude:d63('coude'),main:d63('main'),raccord:d63('raccord'),monde:d63('monde'),normales:d63('normales'),rendu:d63('rendu')},tas_octets_par_image:Math.round((z.heap-a.heap)/N),profil_total_ms_par_image:+(tot/N).toFixed(2),temps_propre_ms_par_image:top,temps_inclus_ms_par_image:topI,sous_main_maj_3niveaux:topM,allocations_octets_par_image:topA};
 fs.writeFileSync(out,JSON.stringify(R,null,1));console.log(JSON.stringify({ex,image_ms:R.image_ms,T61:R.T61_par_image,T63:R.T63_par_image,tas:R.tas_octets_par_image}));await b.close()})();
