// planches N.62 : six orientations × poses, pour une variante ; mode mat ou diagnostic (intersections en rouge) ou poids ; images pour planche62.py
const L=require('./lib62.cjs');const fs=require('fs');
const [,,out,VJ,PJ,mode,diag]=process.argv;fs.mkdirSync(out,{recursive:true});
(async()=>{const {b,p}=await L.ouvre();await p.evaluate(([c,mode,diag])=>{const N=__coude.N62;if(c.morpho){__coude.changeMorpho(c.morpho)}Object.assign(N,{poidsAnat:false,rotInterp:false,contactPli:false,axePS:false,muscles:false,pliRenfl:0},c);delete N.morpho;N.reprepare();Object.assign(__coude.ETAT,{squelette:mode!=="mat",mode,diag:diag==="1"})},[JSON.parse(VJ),mode,diag]);
const P=JSON.parse(PJ);for(let i=0;i<P.length;i++)for(const y of [0,60,120,180,240,300]){await p.evaluate(([q,y])=>{Object.assign(__coude.ETAT,q,{yaw:y});__coude.rendu()},[P[i],y]);await p.locator('#scene').screenshot({path:`${out}/p${i}_y${y}.png`})}
await b.close()})();
