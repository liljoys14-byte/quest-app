const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const nom of ['H','K','I','L']){const p=await b.newPage();await p.goto('file:///home/user/quest-app/rig/dist/main_optimisation.html');await p.waitForFunction('window.__pret',{timeout:180000});
const r=await p.evaluate(async(nom)=>{const c=__main.LISTE.find(x=>x.nom.startsWith(nom+' '));const cc=Object.assign({},c);if(nom!=='L')cc.toile=64;const r=await __main.mesure(cc);return [r.nom,r.calcul_ms,r.contacts_ms,r.deformation_ms,r.poignet_ms,r.normales_ms,r.sommets].join(' | ')},nom);console.log(r);await p.close()}
await b.close()})();
