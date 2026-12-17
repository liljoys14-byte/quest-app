// profil de N.53 (pas de maillage unique) : node prof53.cjs fichier [hash]
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1300,height:1000}});
await p.goto('file://'+process.argv[2]+(process.argv[3]||''));await p.waitForFunction("window.__pret",{timeout:120000});
const r=await p.evaluate(()=>{__main.mode('manga');__main.taille(440,440,2);__main.vue({x0:-220,y0:330,w:1900,h:1300});__main.perf(20);return {a:__main.perf(120)}});
console.log(JSON.stringify(r));await b.close()})();
