const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file:///home/user/quest-app/rig/dist/main_consolidee.html'+(process.env.HASH||''));await p.waitForFunction('window.__pret',{timeout:120000});if(process.env.EVAL)await p.evaluate(process.env.EVAL);
for(const c of (process.env.CFG||"Poing fermé").split('|')){const r=await p.evaluate(c=>{__main.set(c[0]==='{'?JSON.parse(c):c,1,0);return __main.intersectionsSurfaces(0,true).ou},c);console.log(c,Object.entries(r).sort((a,b)=>b[1]-a[1]).slice(0,22).map(e=>e[0]+'='+e[1]).join(' | '))}
await b.close()})();
