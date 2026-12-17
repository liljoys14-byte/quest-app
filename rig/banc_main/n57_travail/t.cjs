const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));p.on('console',m=>{if(/ERREUR|WebGL|GL_|ERROR/.test(m.text()))console.log(m.text().slice(0,600))});
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});const r=await p.evaluate(process.argv[3]);console.log(typeof r==='string'?r:JSON.stringify(r));await b.close()})();
