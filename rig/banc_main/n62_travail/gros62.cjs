// gros plans du coude (pli, olécrane, épicondyles) : variantes × vues ; zoom ×3 centré sur le pivot du coude
const L=require('./lib62.cjs');const fs=require('fs');
const [,,out,VJ,PJ]=process.argv;fs.mkdirSync(out,{recursive:true});
(async()=>{const {b,p}=await L.ouvre();const V=JSON.parse(VJ),P=JSON.parse(PJ);
for(let vi=0;vi<V.length;vi++){await p.evaluate(c=>{const N=__coude.N62;if(c.morpho){__coude.changeMorpho(c.morpho)}Object.assign(N,{poidsAnat:false,rotInterp:false,contactPli:false,axePS:false,muscles:false,pliRenfl:0,pB:40},c);delete N.morpho;N.reprepare();Object.assign(__coude.ETAT,{squelette:false,mode:"mat",diag:!!c.diag});Object.assign(__coude.VUE,{s:2.6,x:563-260/2.6,y:532-380/2.6})},V[vi]);
 for(let i=0;i<P.length;i++){await p.evaluate(q=>{Object.assign(__coude.ETAT,q);__coude.rendu()},P[i]);await p.locator('#scene').screenshot({path:`${out}/v${vi}_p${i}.png`})}}
await b.close()})();
