// N.61 étape 3 : COHÉRENCE des volumes de contact des doigts (échantillons sphériques du résolveur) avec la peau réellement déformée.
// Pour chaque sommet porté par un seul doigt (wp < 0,01), distance au plus proche échantillon de ce doigt moins son rayon : > 0 = peau HORS du volume de contact (non protégée), < 0 = volume plus gros que la peau.
// Classé par doigt et par côté (paume, dos, flanc, bout). node coherence_doigts.cjs banc '["config",...]'
const {ouvre}=require('../n59_travail/lib.cjs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);const C=JSON.parse(process.argv[3]);
console.log(await p.evaluate(C=>{__main.CX.cache=false;__main.opt({gpu:false});const B=MESH.B,nv=MESH.nv,o=[];
 for(const c of C){__main.set("Main ouverte",1,0);__main.set(c,1,0);const m=MAINS[0],P=m.M.loc;o.push(c);
  for(let f=0;f<5;f++){const nom=NOMS[f],ch=CH[nom],E=echantillons(ch,m.sq[nom]);const uMin=ch.L[0]*.5;const S={};
   for(let v=0;v<nv;v++){if(B.wp[v]>=.01||B.ch[v*2]!==f||(B.ch[v*2+1]>=0&&B.w[v*2+1]>.05))continue;const u=B.u[v*2];if(u<uMin)continue;const l=B.l[v*2],h=B.h[v*2];
    const k=u>ch.uMax-.5*(ch.uMax-ch.U[2])&&u>ch.U[3]-15?"bout":Math.abs(l)>Math.abs(h)?"flanc":h<0?"paume":"dos";
    const x=P[v*3],y=P[v*3+1],z=P[v*3+2];let d=1e9;for(let i=0;i<E.length;i+=6){const q=Math.hypot(x-E[i],y-E[i+1],z-E[i+2])-E[i+3];if(q<d)d=q}(S[k]||(S[k]=[])).push(d)}
   const l=["  "+nom+" (échantillons à partir de u = "+uMin.toFixed(0)+")"];for(const k of ["paume","dos","flanc","bout"]){const a=S[k];if(!a)continue;a.sort((x,y)=>x-y);const q=t=>a[Math.floor(t*(a.length-1))].toFixed(1);l.push(k+" médiane "+q(.5)+" p95 "+q(.95)+" max "+q(1))}o.push(l.join(" | "))}}
 return o.join("\n")},C));await b.close()})();
