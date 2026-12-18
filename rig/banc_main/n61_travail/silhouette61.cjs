// N.61 étape 4 : silhouettes sous les six orientations (rendu géométrie mat), écrites en PNG pour comparaison (silhouette61.py).
// node silhouette61.cjs banc dossier '[{"nom":"N60"},{"nom":"N61","N61":{...}}]' "config1,config2"
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const [,,F,out,VJ,CJ]=process.argv;fs.mkdirSync(out,{recursive:true});const {b,p}=await ouvre(F);
await p.evaluate(()=>{__main.CX.cache=false;window.N61d=Object.assign({},__main.N61);__main.taille(330,330,1);__main.aff({deux:false});__main.vue({x0:60,y0:440,w:760,h:760});__main.mode("geometrie")});
const VUES={"dorsale":0,"tq_pouce":-45,"lat_pouce":-90,"palmaire":180,"lat_auric":90,"tq_auric":45};
for(const v of JSON.parse(VJ))for(const c of CJ.split(',')){const U=await p.evaluate(([c,v,VU])=>{Object.assign(__main.N61,N61d,v.N61||{});if(window.TH61)TH61.V=null;__main.opt({gpu:true});__main.set("Main ouverte",1,0);__main.set(c,1,0);const o={};for(const k in VU){__main.rot(VU[k]);o[k]=__main.url()}return o},[c,v,VUES]);
 for(const k in U)fs.writeFileSync(`${out}/${v.nom}__${c.replace(/[^a-zA-Z0-9]+/g,'_')}__${k}.png`,Buffer.from(U[k].split(',')[1],'base64'))}
await b.close()})();
