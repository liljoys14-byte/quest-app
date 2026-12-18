// AUTO-INTERSECTIONS VISIBLES : triangles en intersection colorés, rendus sous les six orientations ; on compte les pixels rouges visibles (la profondeur cache ceux qui sont à l'intérieur du poing)
// node aivis.cjs fichier '["Config",...]' [t] ; réglages CX dans CXJ ; écrit aussi /tmp/n59/vis_<i>.png
const {ouvre}=require('./lib.cjs');const fs=require('fs');const {execFileSync}=require('child_process');
(async()=>{const [,,F,CJ,T]=process.argv;const {b,p}=await ouvre(F,process.env.OPTJ||'{"rapide":true,"resolveur":true,"cx":true}');await p.addScriptTag({content:fs.readFileSync(__dirname+'/autoint.js','utf8')});
await p.evaluate(cx=>{Object.assign(__main.CX,{cache:false},cx.CX||cx);if(cx.N60&&__main.N60)Object.assign(__main.N60,cx.N60);if(cx.N61&&__main.N61){Object.assign(__main.N61,cx.N61);if(window.TH61)TH61.V=null}if(cx.OPP60&&__main.OPP60){for(const k in cx.OPP60)__main.OPP60[k]=cx.OPP60[k]*Math.PI/180};__main.taille(330,330,2);__main.aff({deux:false});__main.vue({x0:80,y0:560,w:820,h:820});__main.mode("geometrie")},JSON.parse(process.env.CXJ||'{}'));
const d=process.env.VCD||'/tmp/n59/vis';fs.mkdirSync(d,{recursive:true});const res=[];let i=0;
for(const c of JSON.parse(CJ)){const r=await p.evaluate(([c,t])=>{__main.opt({gpu:false});__main.set(c,t,0);const L=[],R=autoInter(MAINS[0].M.loc,{liste:L});__main.opt({gpu:true});const E=new Float32Array(MESH.nv);for(const t of L)for(let k=0;k<3;k++)E[MESH.I[t*3+k]]=4;__main.set(c,t,0);__main.carte(E,4);const U=[];for(const k in VUES){__main.rot(VUES[k]);U.push(__main.url())}return {paires:R.paires,U}},[c,+(T||1)]);
 r.U.forEach((u,k)=>fs.writeFileSync(`${d}/${i}_${k}.png`,Buffer.from(u.split(',')[1],'base64')));
 const out=execFileSync('python3',['-c',`from PIL import Image
import numpy as np
v=[]
for k in range(${r.U.length}):
  a=np.asarray(Image.open('${d}/${i}_%d.png'%k).convert('RGB')).astype(int)
  bg=a[2,2];main=(np.abs(a-bg).sum(2)>30).sum();rouge=((a[:,:,0]>190)&(a[:,:,1]<90)&(a[:,:,2]<90)).sum()
  v.append('%d/%d'%(rouge,main))
print(' '.join(v))`]).toString().trim();res.push(c+" : paires "+r.paires+" ; pixels rouges / main par vue : "+out);console.log(res[res.length-1]);i++}
await b.close()})();
