// Démonstration (18/12) : mouvements possibles avec la référence provisoire « Étape 6 + contrainte » ; rendu mat, sans annotations.
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const [,,F,out,n]=process.argv;fs.mkdirSync(out,{recursive:true});const R=JSON.parse(fs.readFileSync(__dirname+'/reference_N61.json','utf8'));const {b,p}=await ouvre(F);
await p.evaluate(r=>{Object.assign(__main.N61,r);__main.taille(300,300,2);__main.aff({deux:false});__main.vue({x0:60,y0:440,w:760,h:760});__main.mode("geometrie")},R.N61);
const C=["Poing fermé","Pince pouce-index","Prise d'un haltère","Prise d'une barre","Appui de pompe","Poing, poignet en extension, avant-bras tourné"];
for(let ci=0;ci<C.length;ci++)for(let i=0;i<=+n;i++){const u=await p.evaluate(([c,t])=>{__main.set(c,t,0);__main.rot(0);return __main.url()},[C[ci],i/+n]);fs.writeFileSync(`${out}/c${ci}_${String(i).padStart(3,'0')}.png`,Buffer.from(u.split(',')[1],'base64'))}
await b.close()})();
