// N.61 étape 5 : visualisation des données de l'os d'aide : (1) poids d'aide wa par sommet (carte thermique, main ouverte, trois vues) ;
// (2) déplacement dû à l'aide (|avec − sans|, en px) dans plusieurs configurations. node poids61.cjs banc dossier
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const [,,F,out]=process.argv;fs.mkdirSync(out,{recursive:true});const {b,p}=await ouvre(F);
await p.evaluate(()=>{__main.taille(600,600,2);__main.aff({deux:false});__main.vue({x0:80,y0:640,w:820,h:820});__main.mode("geometrie")});
const J={th:true,thLazy:true,thPas:2,aide:true,aideP:1,aideA:.35,aideY:[-40,-65]};
const r=await p.evaluate((J)=>{const o={};const N=__main.N61;__main.opt({gpu:false,cache:false});Object.assign(N,J);__main.set("Main ouverte",1,0);if(!OA61.thenar)prepAide61();const O=OA61.thenar,E=new Float32Array(MESH.nv);
 for(let i=0;i<O.V.length;i++)E[O.V[i]]=O.W[i*3];__main.opt({gpu:true});__main.set("Main ouverte",1,0);__main.carte(E,1);o.poids=[0,90,180].map(r=>{__main.rot(r);return __main.url()});
 o.stats={sommets:O.V.length,wa_max:Math.max(...O.W.filter((_,i)=>i%3==0)).toFixed(3)};o.dep={};
 for(const c of ["Opposition du pouce","Poing fermé","Pince pouce-majeur","Pince pouce-annulaire","Index tendu"]){__main.opt({gpu:false});Object.assign(N,J,{aide:false});TH61.V=null;__main.set(c,1,0);const A=Float32Array.from(MAINS[0].M.loc);Object.assign(N,J);TH61.V=null;__main.set(c,1,0);const Bp=MAINS[0].M.loc,D=new Float32Array(MESH.nv);let mx=0;
  for(let v=0;v<MESH.nv;v++){D[v]=Math.hypot(Bp[v*3]-A[v*3],Bp[v*3+1]-A[v*3+1],Bp[v*3+2]-A[v*3+2]);if(D[v]>mx)mx=D[v]}__main.opt({gpu:true});__main.set(c,1,0);__main.carte(D,30);o.dep[c]={max:mx.toFixed(1),img:[0,180].map(r=>{__main.rot(r);return __main.url()})}}
 __main.carte(null);return o},J);
const w=(n,u)=>fs.writeFileSync(`${out}/${n}.png`,Buffer.from(u.split(',')[1],'base64'));r.poids.forEach((u,k)=>w('poids_'+k,u));let i=0;for(const c in r.dep){r.dep[c].img.forEach((u,k)=>w(`dep${i}_${k}`,u));i++}
console.log(JSON.stringify({stats:r.stats,dep:Object.fromEntries(Object.entries(r.dep).map(([k,v])=>[k,v.max]))}));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
