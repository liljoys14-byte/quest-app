// usage : node gif.cjs dossier mode config rots(csv) x0,y0,w n [rotation complète: 1]
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();
const [,,out,mode,cfg,rots,vue,n,tour]=process.argv;fs.mkdirSync(out,{recursive:true});await p.goto('file:///home/user/quest-app/rig/dist/main_consolidee.html');await p.waitForFunction("window.__pret",{timeout:120000});const V=vue.split(',').map(Number),R=rots.split(',').map(Number);
await p.evaluate(([mode,V])=>{__main.taille(300,300,2);__main.mode(mode);__main.vue({x0:V[0],y0:V[1],w:V[2],h:V[2]})},[mode,V]);
for(let i=0;i<+n;i++){const t=tour?1:i/(+n-1);for(let k=0;k<R.length;k++){const r=tour?R[k]+360*i/(+n):R[k];const u=await p.evaluate(([cfg,t,r])=>{__main.set(cfg,t,r);return __main.url()},[cfg,tour?(k?1:0):t,r]);fs.writeFileSync(`${out}/f${String(i).padStart(3,'0')}_${k}.png`,Buffer.from(u.split(',')[1],'base64'))}}
await b.close()})();
