// où se trouvent, le long de chaque doigt, les sommets des triangles en intersection pouce/index, comparé à la couverture des échantillons du résolveur
const {ouvre}=require('./lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/autoint.js','utf8')});
console.log(await p.evaluate(()=>{const M=__main;M.CX.cache=false;M.set("Poing fermé",1,0);const P=MAINS[0].M.loc,I=MESH.I,TG=MESH.TG,B=MESH.B,liste=[];autoInter(P,{liste});
 const out={};for(const t of liste){const f=TG[t];if(f!==1&&f!==4)continue;for(let k=0;k<3;k++){const v=I[t*3+k];for(let s=0;s<2;s++)if(B.ch[v*2+s]===f){const u=B.u[v*2+s],r=Math.hypot(B.l[v*2+s],B.h[v*2+s]);const key=M.NOMS[f];(out[key]=out[key]||[]).push([u,r])}}}
 const res={};for(const k in out){const a=out[k];a.sort((x,y)=>x[0]-y[0]);res[k]={n:a.length,u_min:a[0][0].toFixed(1),u_max:a[a.length-1][0].toFixed(1),r_moy:(a.reduce((s,x)=>s+x[1],0)/a.length).toFixed(1)}}
 for(const n of ["index","thumb"]){const ch=CH[n];res[n+"_os"]={U:ch.U.map(x=>+x.toFixed(1)),L:ch.L.map(x=>+x.toFixed(1)),u0:ch.u0,uMax:ch.uMax&&+ch.uMax.toFixed(1)};const pose={};const r={};M.resout(Object.assign({},M.DEF,M.CONFIG["Poing fermé"]),r);}
 const E=M.echantillons(CH.index,M.squelette(CH.index,{yaw:[0,0,0],pitch:[0,0,0],roll:[0,0,0]}));let su=[];for(let i=0;i<E.length;i+=6)su.push([+E[i+4].toFixed(0),+E[i+3].toFixed(1)]);res.ech_index=JSON.stringify(su.filter((x,i)=>i%3===0));
 const E2=M.echantillons(CH.thumb,M.squelette(CH.thumb,{yaw:[0,0,0],pitch:[0,0,0],roll:[0,0,0]}));su=[];for(let i=0;i<E2.length;i+=6)su.push([+E2[i+4].toFixed(0),+E2[i+3].toFixed(1)]);res.ech_pouce=JSON.stringify(su.filter((x,i)=>i%3===0));
 return JSON.stringify(res,null,1)}));await b.close()})();
