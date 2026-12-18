// N.61 : images d'une transition complète (0 → 100 %) pour deux variantes côte à côte, auto-intersections en rouge ; assemblées par gif61.py.
// node gif61.cjs banc dossier "config" rot n '[{"nom":"N60"},{"nom":"N61","N61":{...}}]'
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const [,,F,out,c,rot,n,VJ]=process.argv;fs.mkdirSync(out,{recursive:true});const {b,p}=await ouvre(F);await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
await p.evaluate(()=>{__main.CX.cache=false;window.N61d=Object.assign({},__main.N61);__main.taille(300,300,2);__main.aff({deux:false});__main.vue({x0:60,y0:440,w:760,h:760});__main.mode("geometrie")});
for(const v of JSON.parse(VJ))for(let i=0;i<=+n;i++){const u=await p.evaluate(([c,t,v,rot])=>{Object.assign(__main.N61,N61d,v.N61||{});__main.opt({gpu:false});__main.set(c,t,0);const L=[];autoInter(MAINS[0].M.loc,{liste:L});__main.opt({gpu:true});const E=new Float32Array(MESH.nv);for(const q of L)for(let k=0;k<3;k++)E[MESH.I[q*3+k]]=4;__main.set(c,t,0);__main.carte(E,4);__main.rot(rot);return __main.url()},[c,i/+n,v,+rot]);
 fs.writeFileSync(`${out}/${v.nom}_${String(i).padStart(3,'0')}.png`,Buffer.from(u.split(',')[1],'base64'))}
await b.close()})();
