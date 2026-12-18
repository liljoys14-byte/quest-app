// N.61 étape 7 : carte des poids de la PAUME (0 bleu → 1 rouge) sur la main ouverte, quatre vues, pour la variante de poids chargée (POIDS61).
// node cartes7.cjs banc dossier nom
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const [,,F,out,nom]=process.argv;fs.mkdirSync(out,{recursive:true});const {b,p}=await ouvre(F);
const U=await p.evaluate(()=>{__main.taille(600,600,2);__main.aff({deux:false});__main.vue({x0:80,y0:640,w:820,h:820});__main.mode("geometrie");__main.opt({gpu:true});__main.set("Main ouverte",1,0);
 const B=MESH.B,E=new Float32Array(MESH.nv);for(let v=0;v<MESH.nv;v++){let wt=0;for(let s=0;s<2;s++)if(B.ch[v*2+s]===4)wt+=B.w[v*2+s];E[v]=B.wp[v]}__main.carte(E,1);return [0,90,180,270].map(r=>{__main.rot(r);return __main.url()})});
U.forEach((u,k)=>fs.writeFileSync(`${out}/poids_${nom}_${k}.png`,Buffer.from(u.split(',')[1],'base64')));await b.close()})();
