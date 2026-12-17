const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
console.log(await p.evaluate(()=>{const o=[];const m=MAINS[0],base={rapide:true,resolveur:true,cache:false,local:true,tri:true,maille:1};const nv=MESH.nv;
 const pos=(opt)=>{__main.opt(Object.assign({},base,opt));m.cleD=m.cleM="";m.maj();return OPT.gpu?positionsGPU(m):Float32Array.from(m.M.pos)};
 const lib=new Int8Array(nv).fill(-1);MESH.libres.forEach((L,f)=>{for(const v of L)lib[v]=f});
 for(const c of ["Prise d'une barre","Pince pouce-majeur"]){__main.set(c,1,0);REL.it=6;RELAX.itJ=6;const cj=pos({gpu:false,jacobi:true,relg:false}),gr=pos({gpu:true,jacobi:false,relg:true});const bg=m.G.bouge;
  let n=0;const cas={};for(let v=0;v<nv;v++){const e=Math.hypot(cj[v*3]-gr[v*3],cj[v*3+1]-gr[v*3+1],cj[v*3+2]-gr[v*3+2]);if(e>.05){n++;const k="libre"+lib[v]+" mz"+RST.mz[v]+" inZ"+GST.inZ[v]+" mq"+MESH.mq[v]+" act"+(lib[v]>=0?m.act[lib[v]]:"-");cas[k]=(cas[k]||0)+1}}
  o.push(c+" bouge "+bg+" : "+n+" sommets > 0,05 px ; "+JSON.stringify(cas))}
 return o.join("\n")}));await b.close()})();
