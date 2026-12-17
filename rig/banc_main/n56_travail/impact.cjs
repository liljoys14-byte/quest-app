// impact visuel de chaque optimisation : écart d'image avec la référence (maille 1, tout éteint), rendu manga, à plusieurs tailles de main à l'écran
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
const r=await p.evaluate(async()=>{const T={rapide:true,resolveur:true,local:true,cache:true},off={rapide:false,resolveur:false,local:false,cache:false,maille:1};
 const V=[["les quatre interrupteurs",Object.assign({},off,T),false],["normales par la carte graphique",off,true],["maille 1,5",Object.assign({},off,{maille:1.5}),false],["maille 2",Object.assign({},off,{maille:2}),false],["maille 3",Object.assign({},off,{maille:3}),false],["maille 4",Object.assign({},off,{maille:4}),false]];
 const poses=[["Main ouverte",1,0],["Main ouverte",1,180],["Poing fermé",1,0],["Poing fermé",1,-45],["Poing fermé",.5,180],["Pince pouce-index",1,-45],["Prise d'une barre",1,180],["Opposition du pouce",1,-90]];
 const L=__main.LMAIN,tailles=[600,420,280,170,100,60],R={longueur_native_de_la_main:Math.round(L),tailles:{}};
 const lit=()=>{const c=document.createElement("canvas");c.width=cv.width;c.height=cv.height;const g=c.getContext("2d");g.drawImage(cv,0,0);return g.getImageData(0,0,c.width,c.height).data};
 for(const px of tailles){const ta=Math.round(px*1300/L);const refs=[];__main.opt(off);AFF.normalesGPU=false;__main.taille(ta,ta,2);__main.mode("manga");__main.vue({x0:-220,y0:330,w:1300,h:1300});
  for(const q of poses){__main.set(q[0],q[1],q[2]);refs.push(lit())}const fond=[refs[0][0],refs[0][1],refs[0][2]];
  const o={toile:ta};for(const [nom,op,ng] of V){AFF.normalesGPU=ng;__main.opt(op);let sm=0,n=0,gros=0,mx=0,sil=0;poses.forEach((q,i)=>{__main.set(q[0],q[1],q[2]);const a=lit(),b=refs[i];for(let k=0;k<a.length;k+=4){const fa=Math.abs(a[k]-fond[0])+Math.abs(a[k+1]-fond[1])+Math.abs(a[k+2]-fond[2])>12,fb=Math.abs(b[k]-fond[0])+Math.abs(b[k+1]-fond[1])+Math.abs(b[k+2]-fond[2])>12;if(!fa&&!fb)continue;n++;if(fa!==fb)sil++;const d=(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2]))/3;sm+=d;if(d>24)gros++;if(d>mx)mx=d}});
   o[nom]={ecart_moyen_sur_255:+(sm/n).toFixed(2),pixels_tres_differents_pc:+(100*gros/n).toFixed(2),silhouette_differente_pc:+(100*sil/n).toFixed(2)}}
  AFF.normalesGPU=false;R.tailles[px]=o}return R});
fs.writeFileSync(process.argv[3],JSON.stringify(r,null,1));const t=r.tailles;for(const px in t){console.log('main de',px,'px (toile',t[px].toile,')');for(const k in t[px])if(k!=='toile')console.log('  ',k.padEnd(34),JSON.stringify(t[px][k]))}await b.close()})();
