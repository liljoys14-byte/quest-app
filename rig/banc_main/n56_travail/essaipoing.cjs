const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});const V=JSON.parse(process.argv[4]),rots=JSON.parse(process.argv[5]);const out=[];
for(const v of V){const r=await p.evaluate(([v,rots])=>{__main.taille(300,300,2);__main.mode('geometrie');const P=Object.assign({},CONFIG["Poing fermé"],v);const U=[];for(const r of rots){__main.set(P,1,r);U.push(__main.url())}const R=__main.rapport().thumb;return {U,t:R.fermeture_obtenue.join('/')+' r'+R.reste_px}},[v,rots]);console.log(JSON.stringify(v),r.t);r.U.forEach((u,i)=>out.push({o:JSON.stringify(v),c:r.t,r:rots[i],u}))}
fs.writeFileSync(process.argv[3],JSON.stringify(out));await b.close()})();
