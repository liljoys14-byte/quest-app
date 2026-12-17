// Performances seules, deux mains actives, protocole de N.52 inchangé ; à lancer SEUL sur la machine (rien d'autre en cours).
// Usage : node perf53.cjs <banc.html> <sortie.json> [detail]
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1300,height:1000}});
await p.goto('file://'+process.argv[2]+(process.argv[4]?'#detail='+process.argv[4]:''));await p.waitForFunction('window.__pret');await p.evaluate(()=>{if(__main.mode)__main.mode('manga')});
const perf=await p.evaluate(()=>{const o={};__main.aff({lisere:true});for(const [w,ss] of [[440,1],[440,2],[720,2]]){__main.taille(w,w,ss);__main.vue({x0:-220,y0:330,w:1900,h:1300});__main.perf(20);o[w+'_x'+ss]=__main.perf(120)}
 if(__main.AFF&&'normalesGPU' in __main.AFF){__main.taille(440,440,2);__main.aff({normalesGPU:true});__main.perf(20);o['440_x2_normales_carte_graphique']=__main.perf(120);__main.aff({normalesGPU:false})}return o});
fs.writeFileSync(process.argv[3],JSON.stringify(perf,null,1));const q=perf['440_x2'];console.log(JSON.stringify({cpu:q.cpu_ms,contacts:q.contacts_ms,deform:q.deform_ms,monde:q.monde_ms,normales:q.normales_ms,rendu:q.rendu_ms,sommets:q.sommets_deux_mains,r440x1:perf['440_x1'].rendu_ms,r720:perf['720_x2'].rendu_ms,gpuN:perf['440_x2_normales_carte_graphique']&&perf['440_x2_normales_carte_graphique'].cpu_ms}));await b.close()})();
