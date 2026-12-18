// profil par fonction du résolveur seul (toutes les configurations × 10 fractions) : node profr.cjs fichier '{opt}' '{cx}'
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.addInitScript('window.__opt='+(process.argv[3]||'{"rapide":true,"resolveur":true}'));await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
const c=await p.context().newCDPSession(p);await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:100});await c.send('Profiler.start');
await p.evaluate((cx)=>{const M=__main,C=M.CONFIG,base=Object.assign({},M.DEF);if(M.CX)Object.assign(M.CX,{cache:false},cx);const poses=[];for(const nom of Object.keys(C))for(const f of [.1,.2,.3,.4,.5,.6,.7,.8,.9,1]){const pose=Object.assign({},base);for(const k in C[nom])pose[k]=(k!=="barre"&&k!=="equip")?(base[k]||0)+(C[nom][k]-(base[k]||0))*f:C[nom][k];poses.push(pose)}
 for(let r=0;r<30;r++)for(const q of poses)M.resout(Object.assign({},q),null)},JSON.parse(process.argv[4]||'{}'));
const {profile}=await c.send('Profiler.stop');const self={};const dt=profile.timeDeltas,ids=profile.samples,byId={};for(const n of profile.nodes)byId[n.id]=n;let tot=0;for(let i=0;i<ids.length;i++){const n=byId[ids[i]],k=n.callFrame.functionName||'(anonyme)';self[k]=(self[k]||0)+dt[i];tot+=dt[i]}
console.log(Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>k+" "+(100*v/tot).toFixed(1)+" %").join("\n"));await b.close()})();
