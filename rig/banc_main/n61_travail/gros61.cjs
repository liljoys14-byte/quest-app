// N.61 : gros plans avant / après, auto-intersections réelles en rouge (calcul processeur, rendu carte graphique), plusieurs vues par configuration.
// node gros61.cjs banc dossier '[["config",rot1,rot2],...]' '[{"nom":"N60"},{"nom":"th","N61":{"th":true}}]' ; écrit dossier/g<i>_<nom>_<k>.png
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const [,,F,out,J,VJ]=process.argv;fs.mkdirSync(out,{recursive:true});const {b,p}=await ouvre(F);await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
await p.evaluate((VU)=>{__main.CX.cache=false;window.N61d=Object.assign({},__main.N61);__main.taille(600,600,2);__main.aff({deux:false});__main.vue(VU);__main.mode("geometrie")},JSON.parse(process.env.VUE||'{"x0":80,"y0":640,"w":820,"h":820}'));
let i=0;for(const [c,...rots] of JSON.parse(J)){for(const v of JSON.parse(VJ)){const U=await p.evaluate(([c,rots,v])=>{Object.assign(__main.N61,N61d,v.N61||{});__main.opt({gpu:false});__main.set("Main ouverte",1,0);__main.set(c,1,0);const L=[];autoInter(MAINS[0].M.loc,{liste:L});__main.opt({gpu:true});const E=new Float32Array(MESH.nv);for(const t of L)for(let k=0;k<3;k++)E[MESH.I[t*3+k]]=4;__main.set("Main ouverte",1,0);__main.set(c,1,0);__main.carte(E,4);return rots.map(r=>{__main.rot(r);return __main.url()})},[c,rots,v]);
 U.forEach((u,k)=>fs.writeFileSync(`${out}/g${i}_${v.nom}_${k}.png`,Buffer.from(u.split(',')[1],'base64')))}i++}
await b.close()})();
