// N.60 : images d'une animation (transition du banc 0 → 100 %, aller-retour assemblé par gif.py) pour plusieurs vues côte à côte.
// node gif60.cjs banc dossier mode "config" rots(csv) n ['{opt}']
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
const [,,F,out,mode,cfg,rots,n,oj]=process.argv;fs.mkdirSync(out,{recursive:true});await p.goto('file://'+F);await p.waitForFunction("window.__pret",{timeout:180000});const R=rots.split(',').map(Number);
await p.evaluate(([mode,oj])=>{if(oj)__main.opt(JSON.parse(oj));if(__main.CX)__main.CX.cache=false;__main.taille(300,300,2);__main.aff({deux:false,os:false});__main.mode(mode);__main.vue({x0:80,y0:640,w:820,h:820});__main.set("Main ouverte",1,0)},[mode,oj||""]);
for(let i=0;i<+n;i++){const t=i/(+n-1);for(let k=0;k<R.length;k++){const u=await p.evaluate(([cfg,t,r])=>{__main.set(cfg,t,r);return __main.url()},[cfg,t,R[k]]);fs.writeFileSync(`${out}/f${String(i).padStart(3,'0')}_${k}.png`,Buffer.from(u.split(',')[1],'base64'))}}
await b.close()})();
