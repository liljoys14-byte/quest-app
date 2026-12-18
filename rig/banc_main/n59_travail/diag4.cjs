// triangles de paume touchés par le bout d'un doigt : profondeur de la vraie peau de paume par rapport à la surface du résolveur (PZ[0]) à la même place
const {ouvre}=require('./lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/autoint.js','utf8')});
console.log(await p.evaluate(([c,doigt])=>{const M=__main;M.CX.cache=false;M.set(c,1,0);const P=MAINS[0].M.loc,I=MESH.I,TG=MESH.TG,paires=[];autoInter(P,{paires});const f=M.NOMS.indexOf(doigt),vp=new Set(),vf=new Set();
 for(let q=0;q<paires.length;q+=2){const a=paires[q],b=paires[q+1];let t=-1,o=-1;if(TG[a]===f&&TG[b]<0){t=a;o=b}else if(TG[b]===f&&TG[a]<0){t=b;o=a}if(t<0)continue;for(let k=0;k<3;k++){vp.add(I[o*3+k]);vf.add(I[t*3+k])}}
 const st=(S)=>{let n=0,hors=0,dz=[];for(const v of S){const x=P[v*3],y=P[v*3+1],z=P[v*3+2];if(!paumeZ(x,y)){hors++;continue}dz.push(z-PZ[0]);n++}dz.sort((a,b)=>a-b);return {n,hors,z_moins_PZ0_min:dz.length?+dz[0].toFixed(1):null,med:dz.length?+dz[dz.length>>1].toFixed(1):null,max:dz.length?+dz[dz.length-1].toFixed(1):null}};
 return c+" "+doigt+" : sommets de paume "+JSON.stringify(st(vp))+" ; sommets du doigt "+JSON.stringify(st(vf))},[process.argv[3],process.argv[4]]));await b.close()})();
