// rapport du résolveur pour une configuration : node rap.cjs fichier 'config' [etape] [pre]
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});if(process.env.PRE)await p.evaluate(process.env.PRE);
const r=await p.evaluate(([c,e])=>{__main.taille(64,64,1);__main.set(c,e);const R=__main.rapport(),o={};for(const k in R)o[k]=[R[k].demande_px,R[k].reste_px,R[k].contre,R[k].fermeture_obtenue.join('/'),R[k].angles_deg.join(',')].join(' | ');return o},[process.argv[3],+(process.argv[4]||1)]);
for(const k in r)console.log(k.padEnd(7),r[k]);await b.close()})();
