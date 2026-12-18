// coût CPU du coude seul (PC, SwiftShader : PAS un résultat mobile) par niveau de détail et par correctif ; 200 poses variées, médiane et 95e centile
const L=require('./lib62.cjs');
(async()=>{const {b,p}=await L.ouvre();const R=await p.evaluate(async()=>{const K=__coude,N=K.N62,out=[];
 const V={minimal:{},"C1":{poidsAnat:true},"C1+C3":{poidsAnat:true,contactPli:true,pliRenfl:0},"C1+C3+renfl":{poidsAnat:true,contactPli:true,pliRenfl:.25},"C1+C3+C4":{poidsAnat:true,contactPli:true,pliRenfl:0,axePS:true}};
 for(const cell of [3,4.5,6]){K.changeDetail(cell);const M=K.MESH,loc=new Float32Array(M.nv*3),w=new Float32Array(M.nv*3),Nn=new Float32Array(M.nv*3);
  for(const [nom,c] of Object.entries(V)){Object.assign(N,{poidsAnat:false,contactPli:false,axePS:false,rotInterp:false,pliRenfl:0},c);N.reprepare();const Td=[],Tn=[];
   for(let r=0;r<220;r++){const pose={f:75+75*Math.sin(r*.37),p:80*Math.sin(r*.23)};const t0=performance.now();K.deformeLocal(pose,loc);const t1=performance.now();K.versMonde(loc,w,0,K.ANAT.coude);K.normales(w,M.I,Nn);const t2=performance.now();if(r>=20){Td.push(t1-t0);Tn.push(t2-t1)}if(r%40===0)await new Promise(r=>setTimeout(r,0))}
   const q=(T,f)=>{T=T.slice().sort((a,b)=>a-b);return T[Math.floor(f*(T.length-1))]};out.push({cell,nv:M.nv,nt:M.I.length/3,nom,def_med:q(Td,.5),def_95:q(Td,.95),norm_med:q(Tn,.5)})}}
 return out});
 for(const r of R)console.log(`cellule ${r.cell} px, ${r.nv} sommets, ${r.nt} triangles | ${r.nom.padEnd(12)} déformation ${r.def_med.toFixed(2)} ms (95 % ${r.def_95.toFixed(2)}) + monde et normales ${r.norm_med.toFixed(2)} ms`);await b.close()})();
