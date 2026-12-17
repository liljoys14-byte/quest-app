// test complet N.58 sur PC (SwiftShader : la part de la carte graphique n'y est pas mesurable) : node t58.cjs fichier sortie [court]
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:900,height:900}});p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
const r=await p.evaluate(async(court)=>{const R=await __main.test58(null,court?__main.LISTE58.filter(c=>/^(A  |H  |R6 |M  |N  |P  )/.test(c.nom)):null);const S=await __main.testStab58(null,court?46000:46000);return {R,t:__main.texte58(R),S,ts:__main.texteStab58(S)}},process.argv[4]==='court');
fs.writeFileSync(process.argv[3]+'.txt',r.t+"\n\n"+r.ts);fs.writeFileSync(process.argv[3]+'.json',JSON.stringify({R:r.R,S:r.S},null,1));console.log(r.t+"\n\n"+r.ts);await b.close()})();
