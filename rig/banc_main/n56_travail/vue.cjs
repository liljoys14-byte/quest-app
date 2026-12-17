// planche rapide : node vue.cjs fichier sortie.png '[opts...]' 'config' etape rot [taille]
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const opts=JSON.parse(process.argv[4]),cfgs=JSON.parse(process.argv[5]),rots=JSON.parse(process.argv[6]),ta=+(process.argv[7]||360),mode=process.argv[8]||'geometrie';const out=[];
for(const o of opts){const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));await p.addInitScript('window.__opt='+JSON.stringify(o.opt||o));await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
 if(o.pre)await p.evaluate(o.pre);
 for(const c of cfgs)for(const r of rots){const u=await p.evaluate(([c,r,ta,mode])=>{__main.taille(ta,ta,2);__main.mode(mode);__main.set(c[0],c[1],r);return __main.url()},[c,r,ta,mode]);out.push({o:JSON.stringify(o.nom||o),c:c[0],r,u})}await p.close()}
fs.writeFileSync(process.argv[3],JSON.stringify(out));await b.close()})();
