// N.60 : gros plans des défauts, N.59 (OPT.n60 éteint) contre N.60, auto-intersections réelles coloriées en rouge (calcul processeur, rendu carte graphique), deux vues par configuration.
// node gros60.cjs banc dossier '[["config",rot1,rot2],...]' ; écrit dossier/g<i>_<59|60>_<k>.png
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const [,,F,out,J]=process.argv;fs.mkdirSync(out,{recursive:true});const {b,p}=await ouvre(F);await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
await p.evaluate(()=>{__main.CX.cache=false;__main.taille(600,600,2);__main.aff({deux:false});__main.vue({x0:80,y0:640,w:820,h:820});__main.mode("geometrie")});
let i=0;for(const [c,...rots] of JSON.parse(J)){for(const n60 of [false,true]){const U=await p.evaluate(([c,rots,n60])=>{__main.opt({gpu:false,n60});__main.set(c,1,0);const L=[];autoInter(MAINS[0].M.loc,{liste:L});__main.opt({gpu:true,n60});const E=new Float32Array(MESH.nv);for(const t of L)for(let k=0;k<3;k++)E[MESH.I[t*3+k]]=4;__main.set(c,1,0);__main.carte(E,4);return rots.map(r=>{__main.rot(r);return __main.url()})},[c,rots,n60]);
 U.forEach((u,k)=>fs.writeFileSync(`${out}/g${i}_${n60?60:59}_${k}.png`,Buffer.from(u.split(',')[1],'base64')))}i++}
await b.close()})();
