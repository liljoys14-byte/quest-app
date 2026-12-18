// image des auto-intersections (triangles concernés en rouge) sous les six orientations : node aivue.cjs fichier sortie.png "Poing fermé" [t] ['{opt}']   (réglages CX dans la variable CXJ)
const {ouvre}=require('./lib.cjs');const fs=require('fs');const {execFileSync}=require('child_process');
(async()=>{const [,,F,OUT,C,T,O]=process.argv;const {b,p}=await ouvre(F,O||'{"rapide":true,"resolveur":true,"cx":true,"local":true}');await p.addScriptTag({content:fs.readFileSync(__dirname+'/autoint.js','utf8')});
const U=await p.evaluate(([c,t,cx])=>{Object.assign(__main.CX,cx);__main.taille(330,330,2);__main.aff({deux:false});__main.vue({x0:80,y0:560,w:820,h:820});__main.mode("geometrie");__main.set("Main ouverte",1,0);__main.set(c,t,0);
 const L=[];autoInter(MAINS[0].M.loc,{liste:L});const E=new Float32Array(MESH.nv);for(const t of L)for(let k=0;k<3;k++)E[MESH.I[t*3+k]]=4;__main.opt({gpu:true});__main.set(c,t,0);__main.carte(E,4);const U=[];for(const k in VUES){__main.rot(VUES[k]);U.push(__main.url())}return U},[C,+(T||1),JSON.parse(process.env.CXJ||'{}')]);
const d='/tmp/n59/_a';fs.mkdirSync(d,{recursive:true});U.forEach((u,i)=>fs.writeFileSync(`${d}/${i}.png`,Buffer.from(u.split(',')[1],'base64')));
execFileSync('python3',['-c',`from PIL import Image
ims=[Image.open('${d}/%d.png'%i) for i in range(${U.length})]
w,h=ims[0].size
o=Image.new('RGB',(w*3,h*2))
for i,im in enumerate(ims): o.paste(im,((i%3)*w,(i//3)*h))
o.save('${OUT}')`]);await b.close()})();
