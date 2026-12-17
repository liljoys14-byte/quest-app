// Captures en série : node cap.cjs travaux.json  ; travaux = [{fichier, hash, T, travaux:[{sortie, mode, cfg, t, rots, vue, aff}]}] ; écrit sortie.json (liste d'images)
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const J of JSON.parse(fs.readFileSync(process.argv[2]))){const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));await p.goto('file://'+J.fichier+(J.hash||''));await p.waitForFunction('window.__pret',{timeout:120000});
 for(const j of J.travaux){const urls=await p.evaluate(([j,T])=>{__main.taille(j.T||T,j.T||T,2);__main.aff(Object.assign({os:false,deux:false,voute:false,lisere:true},j.aff||{}));__main.mode(j.mode);__main.vue(typeof j.vue==='string'?__main.CADRES[j.vue]:j.vue);const U=[];const C=Array.isArray(j.cfg)?j.cfg:[j.cfg];for(const c of C)for(const r of j.rots){__main.set(c,j.t===undefined?1:j.t,r);U.push(__main.url())}return U},[j,J.T||360]);fs.writeFileSync(j.sortie+'.json',JSON.stringify(urls))}
 await p.close()}await b.close()})();
