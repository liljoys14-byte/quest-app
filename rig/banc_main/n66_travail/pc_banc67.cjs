// N.67 : lance le banc S25 automatisé sur PC (SwiftShader : temps NON mobiles), écrit le résumé et le CSV
const L=require('./lib65.cjs'),fs=require('fs');(async()=>{const {b,p}=await L.ouvre();p.setDefaultTimeout(0);const complet=process.argv[2]==='prolonge',nom=process.argv[3]||'res_banc67_pc';
 const t=await p.evaluate(async c=>await N63.banc67({prolonge:c}),complet);const R=await p.evaluate(()=>window.__N66);
 fs.writeFileSync(nom+'.txt',t);fs.writeFileSync(nom+'.csv','\ufeff'+R.COLS.join(';')+'\n'+R.lignes.map(l=>l.map(v=>v==null||(typeof v==='number'&&isNaN(v))?'':typeof v==='number'?+v.toFixed(4):v).join(';')).join('\n'));
 await p.screenshot({path:'/tmp/n67_fin.png'});console.log(t);await b.close()})();
