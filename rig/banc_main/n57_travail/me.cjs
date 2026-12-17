// coût côté processeur d'un réglage dans une page neuve : node me.cjs fichier '{"gpu":true,...}' [scene]
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
const o=JSON.parse(process.argv[3]);await p.addInitScript('window.__opt='+JSON.stringify(o));await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
const r=await p.evaluate(async([o,sc])=>{const r=await __main.mesure({nom:"x",opt:o,toile:64,n:60,scene:sc||undefined,ngpu:!!o.ngpu});return [r.calcul_seul_ms,r.calcul_ms,r.contacts_ms,r.deformation_ms,r.poignet_ms,r.normales_ms,r.envoi_ms,r.rendu_attendu_ms].join(" | ")},[o,process.argv[4]]);console.log(process.argv[3],r);await b.close()})();
