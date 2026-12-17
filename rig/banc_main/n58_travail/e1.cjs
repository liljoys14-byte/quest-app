// premier contrôle : GPU avec relaxation GPU contre (a) processeur Jacobi de mêmes passes (doit coïncider) et (b) référence Gauss-Seidel
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log('C',m.text().slice(0,300))});
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
console.log(await p.evaluate(()=>{const o=[];const m=MAINS[0],base={rapide:true,resolveur:true,cache:false,local:true,tri:true,maille:1};const nv=MESH.nv;
 const pos=(opt)=>{__main.opt(Object.assign({},base,opt));m.cleD=m.cleM="";m.maj();return OPT.gpu?positionsGPU(m):Float32Array.from(m.M.pos)};
 const ec=(A,B)=>{let mx=0,s=0,vm=0;for(let v=0;v<nv;v++){const e=Math.hypot(A[v*3]-B[v*3],A[v*3+1]-B[v*3+1],A[v*3+2]-B[v*3+2]);s+=e;if(e>mx){mx=e;vm=v}}return mx.toFixed(3)+" / "+(s/nv).toFixed(4)+" (sommet "+vm+" zone "+GST.inZ[vm]+")"};
 o.push(JSON.stringify(__main.relEtat()));
 for(const c of ["Main ouverte","Poing fermé","Index fermé seul","Pince pouce-majeur","Prise d'une barre","Opposition du pouce"]){__main.set(c,1,0);REL.it=6;RELAX.itJ=6;
  const ref=pos({gpu:false,jacobi:false,relg:false}),cj=pos({gpu:false,jacobi:true,relg:false}),gh=pos({gpu:true,jacobi:false,relg:false}),gr=pos({gpu:true,jacobi:false,relg:true});
  o.push(c+" | hybride N.57 / référence : "+ec(gh,ref)+" | GPU relax / Jacobi processeur : "+ec(gr,cj)+" | GPU relax / référence : "+ec(gr,ref)+" | passes "+REL.passes+" "+REL.type)}
 return o.join("\n")}));await b.close()})();
