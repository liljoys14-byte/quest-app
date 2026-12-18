// N.61 étape 6 : conservation des volumes par l'os d'aide. Pour les sommets de l'aide (bande paume / pouce) : épaisseur des tissus = distance à l'axe du métacarpien du pouce
// rapportée à la même distance au repos (1 = conservée ; < 1 = écrasée ; > 1 = gonflée) ; volume de toute la main (% du repos) ; déplacement dû à l'aide (max, 95e centile).
const {ouvre}=require('../n59_travail/lib.cjs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);console.log(await p.evaluate((V)=>{__main.opt({gpu:false});Object.assign(__main.CX,{cache:false});const N=__main.N61,N0=Object.assign({},N),o=[];
 const vol=P=>{const I=MESH.I;let s=0;for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;s+=P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])-P[a+1]*(P[b]*P[c+2]-P[b+2]*P[c])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c])}return s/6};
 const v0=vol(MESH.anc);Object.assign(N,N0,V[1].N61);__main.set("Main ouverte",1,0);if(!OA61.thenar)prepAide61();const S=OA61.thenar.V,sq0=squelette(CH.thumb,REPOS);
 const dax=(P,sq,v)=>{const A=sq.P[0],B=sq.P[1],x=P[v*3]-A[0],y=P[v*3+1]-A[1],z=P[v*3+2]-A[2],bx=B[0]-A[0],by=B[1]-A[1],bz=B[2]-A[2],t=Math.max(0,Math.min(1,(x*bx+y*by+z*bz)/(bx*bx+by*by+bz*bz)));return Math.hypot(x-bx*t,y-by*t,z-bz*t)};
 const d0=Array.from(S,v=>dax(MESH.anc,sq0,v));
 for(const c of ["Opposition du pouce","Poing fermé","Pince pouce-majeur","Pince pouce-auriculaire","Index tendu","Main semi-fermée","Prise d'une poignée épaisse"]){const L=[c];let Pc=null;
  for(const v of V){Object.assign(N,N0,v.N61);TH61.V=null;__main.set("Main ouverte",1,0);__main.set(c,1,0);const P=Float32Array.from(MAINS[0].M.loc),sq=MAINS[0].sq.thumb;const r=Array.from(S,(w,i)=>dax(P,sq,w)/Math.max(1,d0[i])).sort((a,b)=>a-b);
   let dm=0,dd=[];if(Pc){for(const w of S){const e=Math.hypot(P[w*3]-Pc[w*3],P[w*3+1]-Pc[w*3+1],P[w*3+2]-Pc[w*3+2]);dd.push(e)}dd.sort((a,b)=>a-b);dm=dd[dd.length-1]}else Pc=P;
   L.push(v.nom+" : épaisseur min "+r[Math.floor(r.length*.02)].toFixed(2)+" / médiane "+r[r.length>>1].toFixed(2)+" / max "+r[Math.floor(r.length*.98)].toFixed(2)+" ; volume "+(vol(P)/v0*100).toFixed(2)+" %"+(dd.length?" ; déplacement dû à l'aide max "+dm.toFixed(1)+" px, 95e "+dd[Math.floor(dd.length*.95)].toFixed(1)+" px":""))}
  o.push(L.join("\n   "))}return o.join("\n")},JSON.parse(process.argv[3])));await b.close()})();
