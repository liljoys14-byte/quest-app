// usage : node v.cjs sortie.png "mode" "config" t rots(csv) [cadre] [extra json aff] ; FICHIER=dist/xxx.html HASH=#...
const {chromium}=require('playwright');const fs=require('fs');const {execSync}=require('child_process');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();const errs=[];p.on('console',m=>{if(/ERREUR|rror/.test(m.text()))errs.push(m.text())});p.on('pageerror',e=>errs.push(String(e)));
await p.goto('file:///home/user/quest-app/rig/'+(process.env.FICHIER||'dist/main_consolidee.html')+(process.env.HASH||''));try{await p.waitForFunction('window.__pret',{timeout:90000})}catch(e){console.log('PAS PRET',errs);await b.close();return}
const [,,out,mode,cfg,t,rots,cadre,extra]=process.argv;const TT=+(process.env.T||420);const R=rots.split(',').map(Number);
await p.evaluate(([mode,cadre,extra,TT])=>{__main.taille(TT,TT,2);__main.mode(mode);if(cadre)__main.vue(cadre[0]==='{'?JSON.parse(cadre):__main.CADRES[cadre]);if(extra)__main.aff(JSON.parse(extra))},[mode,cadre,extra,TT]);
if(process.env.PRE)await p.evaluate(process.env.PRE);const urls=[];for(const r of R)urls.push(await p.evaluate(([cfg,t,r])=>{__main.set(cfg[0]==='{'?JSON.parse(cfg):cfg,t,r);return __main.url()},[cfg,+t,r]));
fs.writeFileSync(out+'.json',JSON.stringify(urls));console.log(errs.slice(0,5).join('\n'));
if(process.env.EVAL)console.log(JSON.stringify(await p.evaluate(process.env.EVAL)));await b.close();
execSync(`python3 /home/user/quest-app/rig/banc_main/n55_travail/colle.py ${out}`)})();
