// mesure d'une configuration d'optimisation dans une page neuve : node mes.cjs fichier '{"rapide":true}' [normalesGPU]
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
const o=process.argv[3]||'{}';await p.addInitScript('window.__opt='+o);await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
const r=await p.evaluate((ng)=>{if(ng)AFF.normalesGPU=true;__main.taille(64,64,1);__main.perf(40);const a=[__main.perf(120),__main.perf(120),__main.perf(120)].sort((x,y)=>x.cpu_ms-y.cpu_ms)[1];return {cpu:a.cpu_ms,contacts:a.contacts_ms,deform:a.deform_ms,att:a.deform_attaches_ms,relax:a.deform_relaxation_ms,appui:a.deform_appui_ms,monde:a.monde_ms,normales:a.normales_ms,envoi:a.envoi_ms,sommets:a.sommets_deux_mains}},process.argv[4]==='ng');
console.log(o,process.argv[4]||'',JSON.stringify(r));await b.close()})();
