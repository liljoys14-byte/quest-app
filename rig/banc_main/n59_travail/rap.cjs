// rapport du résolveur pour une configuration : node rap.cjs fichier "Poing fermé" [fraction] ['{opt}'] ['{cx}']
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.addInitScript('window.__opt='+(process.argv[5]||'{"rapide":true,"resolveur":true}'));await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
console.log(await p.evaluate(([nom,f,cx])=>{const M=__main,C=M.CONFIG,base=Object.assign({},M.DEF),pose=Object.assign({},base);if(M.CX)Object.assign(M.CX,cx);for(const k in C[nom])pose[k]=(k!=="barre"&&k!=="equip")?(base[k]||0)+(C[nom][k]-(base[k]||0))*f:C[nom][k];
 const rap={};let out="consigne "+JSON.stringify(C[nom])+"\n";for(const n of M.NOMS){M.N59.essais=0;}M.N59.essais=0;M.resout(pose,rap);out+="essais "+M.N59.essais+"\n";for(const n of M.NOMS)out+=n+" "+JSON.stringify(rap[n])+"\n";return out},[process.argv[3],+(process.argv[4]||1),JSON.parse(process.argv[6]||'{}')]));await b.close()})();
