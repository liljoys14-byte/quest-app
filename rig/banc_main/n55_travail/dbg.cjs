const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file:///home/user/quest-app/rig/dist/main_consolidee.html');await p.waitForFunction('window.__pret',{timeout:120000});
console.log(JSON.stringify(await p.evaluate(process.env.EVAL)));await b.close()})();
