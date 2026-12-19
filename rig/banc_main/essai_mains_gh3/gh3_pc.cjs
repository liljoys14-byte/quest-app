// lance le banc GH3 (rapide par défaut) dans Chromium logiciel (SwiftShader) : temps PC, PAS des temps mobiles ; écrit le résumé et le CSV exporté
const L=require('./lib65.cjs'),fs=require('fs');(async()=>{const {b,p}=await L.ouvre();const complet=process.argv[2]==='complet';const t0=Date.now();
 await p.evaluate(c=>{window.__fini=false;window.N63.bancGH3({complet:c}).then(()=>window.__fini=true,e=>{window.__fini=true;window.__err=String(e&&e.stack||e)})},complet);
 while(!(await p.evaluate(()=>window.__fini))){await new Promise(r=>setTimeout(r,30000));console.log(((Date.now()-t0)/60000).toFixed(1),'min :',(await p.evaluate(()=>document.getElementById('res63').textContent)).slice(0,160).replace(/\n/g,' '))}
 const err=await p.evaluate(()=>window.__err);if(err)console.log('ERREUR',err);
 const R=await p.evaluate(()=>window.__GH3?({texte:window.__GH3.texte,COLS:window.__GH3.COLS,lignes:window.__GH3.lignes}):null);if(!R){await b.close();return}
 const out=process.argv[3]||('res_gh3_'+(complet?'complet':'rapide')+'_pc');fs.writeFileSync(out+'.txt',R.texte);fs.writeFileSync(out+'.csv',R.COLS.join(';')+'\n'+R.lignes.map(l=>l.map(v=>v===null?'':typeof v==='number'?String(+v.toFixed(4)):String(v).includes(';')?'"'+v+'"':v).join(';')).join('\n'));
 console.log(R.texte.slice(0,2500));console.log('durée',(Date.now()-t0)/60000,'min');await b.close()})();
