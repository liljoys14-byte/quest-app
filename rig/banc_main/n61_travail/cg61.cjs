// N.61 étape 5 : cohérence processeur / carte graphique avec l'os d'aide (règle 14) ; écart max / moyen en px (main de 629 px), et effet de l'aide sur chaque chemin.
// node cg61.cjs <banc absolu>
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
console.log(await p.evaluate(()=>{const o=[];const m=MAINS[0],base={rapide:true,resolveur:true,cache:false,local:true,tri:true,maille:1,cx:true,jacobi:false,relg:false,n60:true,n61:true};const nv=MESH.nv,N=__main.N61;
 const pos=(opt,aide)=>{Object.assign(N,{th:true,thLazy:true,thPas:2,aide,aideP:1,aideA:.35,aideY:[-40,-65]});TH61.V=null;__main.opt(Object.assign({},base,opt));m.cleD=m.cleM="";m.maj();return OPT.gpu?positionsGPU(m):Float32Array.from(m.M.pos)};
 const ec=(A,B)=>{let mx=0,s=0;for(let v=0;v<nv;v++){const e=Math.hypot(A[v*3]-B[v*3],A[v*3+1]-B[v*3+1],A[v*3+2]-B[v*3+2]);s+=e;if(e>mx)mx=e}return mx.toFixed(3)+" / "+(s/nv).toFixed(4)};
 for(const c of ["Main ouverte","Poing fermé","Opposition du pouce","Pince pouce-index","Pince pouce-majeur","Pince pouce-annulaire","Pince pouce-auriculaire","Index tendu","Prise d'une barre","Prise d'une poignée épaisse","Prise sphérique (balle)","Poing, poignet en extension, avant-bras tourné"]){__main.set(c,1,0);
  const a0=pos({gpu:false},false),g0=pos({gpu:true},false),a1=pos({gpu:false},true),g1=pos({gpu:true},true);
  o.push(c+" | sans aide GPU/CPU "+ec(g0,a0)+" | avec aide GPU/CPU "+ec(g1,a1)+" | effet de l'aide CPU "+ec(a1,a0)+" ; GPU "+ec(g1,g0))}
 return o.join("\n")}));await b.close()})();
