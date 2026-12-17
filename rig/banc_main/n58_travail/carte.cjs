// N.58 : cartes thermiques des écarts entre la référence du processeur et la relaxation par la carte graphique (px natifs), sous les six orientations. node carte.cjs fichier dossier passes poids echelle_px
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
const [,,f,out,it,w,ech]=process.argv;fs.mkdirSync(out,{recursive:true});await p.goto('file://'+f);await p.waitForFunction('window.__pret',{timeout:180000});
const POSES=[["Poing fermé",1],["Majeur fermé seul",1],["Auriculaire fermé seul",1],["Pince pouce-majeur",1],["Prise d'une barre",.75],["Prise d'un haltère",1],["Opposition du pouce",1],["Index tendu",1]];
const L=[],S=[];for(const [c,t] of POSES){const r=await p.evaluate(([c,t,it,w,ech])=>{const m=MAINS[0],nv=MESH.nv,base={rapide:true,resolveur:true,cache:false,local:true,tri:true,maille:1,jacobi:false};REL.it=it;REL.w=w;__main.taille(300,300,2);__main.mode("geometrie");__main.aff({deux:false});__main.vue({x0:-220,y0:330,w:1300,h:1300});
  __main.carte(null);__main.opt(Object.assign({},base,{gpu:false,relg:false}));__main.set("Main ouverte",1,0);__main.set(c,t,0);m.cleD=m.cleM="";m.maj();const A=Float32Array.from(m.M.pos);
  __main.opt(Object.assign({},base,{gpu:true,relg:true}));__main.set("Main ouverte",1,0);__main.set(c,t,0);m.cleD=m.cleM="";m.maj();const G=positionsGPU(m),E=new Float32Array(nv);let mx=0;for(let v=0;v<nv;v++){E[v]=Math.hypot(A[v*3]-G[v*3],A[v*3+1]-G[v*3+1],A[v*3+2]-G[v*3+2]);if(E[v]>mx)mx=E[v]}
  __main.carte(E,ech);const U=[];for(const k in VUES){__main.rot(VUES[k]);U.push({o:k,u:__main.url()})}__main.carte(null);return {U,mx}},[c,t,+it,+w,+ech]);
 for(const u of r.U)L.push({o:u.o,c:c+(t<1?" à "+t*100+" %":"")+" · max "+r.mx.toFixed(1)+" px",r:"",u:u.u});S.push(c+" "+t+" max "+r.mx.toFixed(2))}
fs.writeFileSync(out+'/cartes.json',JSON.stringify(L));console.log(S.join("\n"));await b.close()})();
