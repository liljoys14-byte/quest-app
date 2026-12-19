// outils communs N.63 : ouvre le banc combiné (SwiftShader sur PC : les temps ne sont PAS des temps mobiles)
const {chromium}=require('playwright');const path=require('path');
exports.FICHIER=process.env.PAGE65||path.resolve(__dirname,'../../dist/essai_mains_gh3.html');
exports.ouvre=async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:780,height:1400}});p.on('pageerror',e=>console.log('PE',String(e)));p.on('console',m=>{if(m.type()==='error')console.log('CE',m.text())});
 await p.goto('file://'+exports.FICHIER);await p.waitForFunction('window.__pret63||document.getElementById("res63")&&document.getElementById("res63").textContent.startsWith("Erreur")',{timeout:300000});const err=await p.evaluate(()=>document.getElementById("res63").textContent);if(err.startsWith("Erreur"))console.log(err);return {b,p}};
