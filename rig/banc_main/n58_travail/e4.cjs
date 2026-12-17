const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
console.log(await p.evaluate(()=>{__main.opt({rapide:true,resolveur:true,local:true});__main.set("Poing fermé",1,0);const o=[];let t=performance.now();const c=__main.controle();o.push("controle "+(performance.now()-t).toFixed(0)+" ms "+JSON.stringify(c).slice(0,1800));t=performance.now();const i=__main.intersectionsSurfaces();o.push("inter "+(performance.now()-t).toFixed(0)+" ms "+JSON.stringify(i).slice(0,600));
 o.push(Object.keys(__main).join(","));o.push(Object.keys(MAINS[0].pose).join(","));return o.join("\n")}));await b.close()})();
