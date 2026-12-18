// profil du résolveur de contacts : node prof.cjs fichier [options JSON]  → essais et durée par configuration (résolveur seul, sans déformation ni rendu)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
const o=JSON.parse(process.argv[3]||'{"rapide":true,"resolveur":true,"cache":true,"local":true}');await p.addInitScript('window.__opt='+JSON.stringify(o));await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
const r=await p.evaluate(()=>{const M=__main,C=M.CONFIG,out=[];const base={};for(const k in M.DEF)base[k]=M.DEF[k];
 for(const nom of Object.keys(C)){for(const f of [.25,.5,.75,1]){const pose=Object.assign({},base);for(const k in C[nom])pose[k]=typeof C[nom][k]==="number"&&k!=="barre"&&k!=="equip"?base[k]+(C[nom][k]-(base[k]||0))*f:C[nom][k];
   M.N59.essais=0;M.resout(pose,null);const ne=M.N59.essais;const t0=performance.now();for(let i=0;i<40;i++)M.resout(pose,null);const dt=(performance.now()-t0)/40;const rap={};M.resout(pose,rap);
   out.push([nom,f,ne,+dt.toFixed(3),Object.keys(rap).map(n=>n[0]+":"+rap[n].reste_px+(rap[n].contre?"/"+rap[n].contre[0]:"")).join(" ")])}}
 return out});
let se=0,st=0;for(const l of r){se+=l[2];st+=l[3];if(process.argv[4])console.log(l.join(" | "))}console.log("configurations × fractions :",r.length,"; essais moyens",(se/r.length).toFixed(1),"; ms moyens par main",(st/r.length).toFixed(3),"; max ms",Math.max(...r.map(l=>l[3])),"; max essais",Math.max(...r.map(l=>l[2])));
require('fs').writeFileSync('/tmp/n59/prof_'+(process.argv[5]||'x')+'.json',JSON.stringify(r));await b.close()})();
