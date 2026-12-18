// N.60 : cohérence processeur / carte graphique (modèle hybride N.57) avec et sans les corrections N.60 ; écart max / moyen en px (main de 629 px). Usage : node cg.cjs <banc absolu>
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
console.log(await p.evaluate(()=>{const o=[];const m=MAINS[0],base={rapide:true,resolveur:true,cache:false,local:true,tri:true,maille:1,cx:true,jacobi:false,relg:false};const nv=MESH.nv;
 const pos=(opt)=>{__main.opt(Object.assign({},base,opt));m.cleD=m.cleM="";m.maj();return OPT.gpu?positionsGPU(m):Float32Array.from(m.M.pos)};
 const ec=(A,B)=>{let mx=0,s=0;for(let v=0;v<nv;v++){const e=Math.hypot(A[v*3]-B[v*3],A[v*3+1]-B[v*3+1],A[v*3+2]-B[v*3+2]);s+=e;if(e>mx)mx=e}return mx.toFixed(3)+" / "+(s/nv).toFixed(4)};
 o.push((()=>{__main.set("Poing fermé",1,0);const a=pos({gpu:false,n60:true}),g=pos({gpu:true,n60:true});N60.toile=0;const a0=pos({gpu:false,n60:true}),g0=pos({gpu:true,n60:true});N60.toile=.7;return "effet de la toile, poing : CPU "+ec(a,a0)+" ; GPU "+ec(g,g0)+" ; GPU avec toile / CPU sans "+ec(g,a0)})());
 for(const c of ["Main ouverte","Poing fermé","Opposition du pouce","Pince pouce-index","Pince pouce-majeur","Prise d'une barre","Prise d'une poignée épaisse","Prise sphérique (balle)"]){__main.set(c,1,0);
  const r={};for(const n60 of [false,true]){const a=pos({gpu:false,n60}),g=pos({gpu:true,n60});r[n60]=ec(g,a)}
  o.push(c+" | N.59 GPU / CPU : "+r[false]+" | N.60 GPU / CPU : "+r[true]+" | toile c="+(m.c60||0).toFixed(2))}
 return o.join("\n")}));await b.close()})();
