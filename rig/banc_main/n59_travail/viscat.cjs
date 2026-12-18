// AUTO-INTERSECTIONS VISIBLES PAR CATÉGORIE : pour une configuration, chaque catégorie (régions, zones, faces) est coloriée seule et rendue sous les six orientations ;
// on compte ses pixels rouges visibles. node viscat.cjs fichier "Config" [nombre de catégories] ; réglages OPTJ / CXJ comme aivis.cjs
const {ouvre}=require('./lib.cjs');const fs=require('fs');const {execFileSync}=require('child_process');
(async()=>{const [,,F,C,NB]=process.argv;const {b,p}=await ouvre(F,process.env.OPTJ||'{"rapide":true,"resolveur":true,"cx":true}');await p.addScriptTag({content:fs.readFileSync(__dirname+'/autoint.js','utf8')});
await p.evaluate(cx=>{Object.assign(__main.CX,{cache:false},cx.CX||cx);if(cx.N60&&__main.N60)Object.assign(__main.N60,cx.N60);__main.taille(330,330,2);__main.aff({deux:false});__main.vue({x0:80,y0:560,w:820,h:820});__main.mode("geometrie")},JSON.parse(process.env.CXJ||'{}'));
const cats=await p.evaluate(c=>{__main.opt({gpu:false});__main.set(c,1,0);const pc={};const R=autoInter(MAINS[0].M.loc,{detail:true,parCat:pc});window.__pc=pc;return R.categories},C);
const d=process.env.VCD||'/tmp/viscat';fs.mkdirSync(d,{recursive:true});const out=[];
for(const [k,n] of cats.slice(0,+(NB||12))){const U=await p.evaluate(([c,k])=>{__main.opt({gpu:true});const E=new Float32Array(MESH.nv);for(const t of window.__pc[k])for(let j=0;j<3;j++)E[MESH.I[t*3+j]]=4;__main.set(c,1,0);__main.carte(E,4);const U=[];for(const v in VUES){__main.rot(VUES[v]);U.push(__main.url())}return U},[C,k]);
 U.forEach((u,j)=>fs.writeFileSync(`${d}/${j}.png`,Buffer.from(u.split(',')[1],'base64')));
 const r=execFileSync('python3',['-c',`from PIL import Image
import numpy as np
s=0
for j in range(${U.length}):
  a=np.asarray(Image.open('${d}/%d.png'%j).convert('RGB')).astype(int);s+=((a[:,:,0]>190)&(a[:,:,1]<90)&(a[:,:,2]<90)).sum()
print(s)`]).toString().trim();out.push([+r,n,k])}
out.sort((a,b)=>b[0]-a[0]);console.log(C);for(const [v,n,k] of out)console.log("  visibles "+v+" ; paires "+n+" : "+k);await b.close()})();
