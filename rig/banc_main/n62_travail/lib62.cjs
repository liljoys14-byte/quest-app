// outils communs N.62 : ouvre le banc du coude (SwiftShader sur PC : les temps ne sont PAS des temps mobiles)
const {chromium}=require('playwright');const path=require('path');
exports.FICHIER=process.env.PAGE62||path.resolve(__dirname,'../../dist/coude_n62.html');
exports.ouvre=async(init)=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:700,height:1300}});p.on('pageerror',e=>console.log('PE',String(e)));p.on('console',m=>{if(m.type()==='error')console.log('CE',m.text())});
 if(init)await p.addInitScript(init);await p.goto('file://'+exports.FICHIER);await p.waitForFunction('window.__pret',{timeout:180000});return {b,p}};
