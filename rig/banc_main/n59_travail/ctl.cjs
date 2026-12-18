// contrôle anatomique du banc (fonction controle du banc) pour une configuration : node ctl.cjs fichier "Poing fermé" [t] ['{opt}'] ['{ANAT}']
const {ouvre}=require('./lib.cjs');
(async()=>{const {b,p}=await ouvre(process.argv[2],process.argv[5]);
const r=await p.evaluate(([c,t,an])=>{Object.assign(__main.ANAT,an);__main.set(c,t,0);const R=__main.controle(0);const o={};for(const k in R){const v=R[k];o[k]=typeof v==="object"?JSON.stringify(v).slice(0,600):v}return o},[process.argv[3],+(process.argv[4]||1),JSON.parse(process.argv[6]||'{}')]);
for(const k in r)console.log(k,":",r[k]);await b.close()})();
