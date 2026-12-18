// outils communs des contrôles N.59 : ouvre le banc et installe poseT (la pose d'une configuration à l'étape t, par la TRANSITION DU BANC : main en C puis arrivée de l'équipement à 34 %)
const {chromium}=require('playwright');
exports.ouvre=async(fichier,opt)=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
 if(process.env.POIDS61)await p.addInitScript('window.__poids61='+process.env.POIDS61);await p.addInitScript('window.__opt='+(opt||'{"rapide":true,"resolveur":true,"cx":true}'));await p.goto('file://'+fichier);await p.waitForFunction('window.__pret',{timeout:180000});
 await p.evaluate(()=>{const sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},A=.34;window.poseT=(c,t)=>{const M=__main,C=typeof c==="string"?M.CONFIG[c]:c,pr=C.barre>0.5,e1=pr?sm(t/A):t,e2=pr?Math.max(0,(t-A)/(1-A)):t,p={};for(const k in M.DEF)p[k]=k==="barre"?(C.barre&&t>=A?C.barre:0):(C[k]||0)*(k==="thumb.opp"||k==="thumb.abd"?e1:e2);p.equip=pr&&t<A?C.barre:0;return p}});
 return {b,p}};
