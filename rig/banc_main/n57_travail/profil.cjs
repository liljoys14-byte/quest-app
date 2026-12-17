// profil du processeur par fonction (Chrome DevTools Protocol) : node profil.cjs fichier [expression avant]
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();
if(process.env.INIT)await p.addInitScript(process.env.INIT);
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});if(process.argv[3])await p.evaluate(process.argv[3]);
const c=await p.context().newCDPSession(p);await c.send('Profiler.enable');await c.send('Profiler.setSamplingInterval',{interval:200});
await p.evaluate(()=>{__main.perf(30)});await c.send('Profiler.start');
// rendu neutralisé : on ne profile que le calcul
await p.evaluate(()=>{const N=200;for(let i=0;i<N;i++){const w=.5-.5*Math.cos(i/(N-1)*2*Math.PI);MAINS.forEach((m,j)=>{const c=CONFIG[j?"Prise d'une barre":"Poing fermé"];for(const k in DEF)m.pose[k]=(c[k]||0)*w;m.pose.barre=j?1:0;m.pose["wrist.flex"]=-30*w;m.maj()})}});
const {profile}=await c.send('Profiler.stop');const self={};const dt=profile.timeDeltas,ids=profile.samples,byId={};for(const n of profile.nodes)byId[n.id]=n;
let tot=0;for(let i=0;i<ids.length;i++){const n=byId[ids[i]],k=n.callFrame.functionName||'(anonyme:'+n.callFrame.lineNumber+')';self[k]=(self[k]||0)+dt[i];tot+=dt[i]}
const L=Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,28);console.log('total ms par image (deux mains)',(tot/1000/200).toFixed(2));for(const [k,v] of L)console.log((v/1000/200).toFixed(3).padStart(8),'ms ',(100*v/tot).toFixed(1).padStart(5),'% ',k);await b.close()})();
