// N.61 étape 3 : COHÉRENCE du modèle de contact de la paume (paumeZ : épaisseur interpolée entre stations, fixe dans le repère de la main) avec la peau de la paume RÉELLEMENT DÉFORMÉE,
// configuration par configuration. Pour chaque sommet porté au moins en partie par la paume (wp > 0,01), on mesure de combien la peau déformée sort du volume du modèle (px ; positif = au-delà),
// classé par part de la paume (wp) ; node coherence_paume.cjs banc '["config",...]'
const {ouvre}=require('../n59_travail/lib.cjs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);const C=JSON.parse(process.argv[3]);
console.log(await p.evaluate(C=>{__main.CX.cache=false;__main.opt({gpu:false});const B=MESH.B,nv=MESH.nv,o=[];
 const cls=w=>w>=.99?"paume seule":w>=.5?"paume dominante":"doigt dominant";
 for(const c of C){__main.set("Main ouverte",1,0);__main.set(c,1,0);const P=MAINS[0].M.loc;const S={};let hors=0;
  for(let v=0;v<nv;v++){const w=B.wp[v];if(w<=.01)continue;const x=P[v*3],y=P[v*3+1],z=P[v*3+2];const pc=B.ch[v*2]===4||B.ch[v*2+1]===4;const k=(pc?"[pouce] ":"[doigts] ")+cls(w);const s=S[k]||(S[k]=[]);if(!paumeZ(x,y)){hors++;continue}const lo=Math.min(PZ[0],PZ[1]),hi=Math.max(PZ[0],PZ[1]),mid=(lo+hi)/2;s.push([z<mid?lo-z:z-hi,v])}
  const l=[c+" (hors du contour du modèle : "+hors+")"];for(const k of Object.keys(S).sort()){const a=S[k];if(!a||!a.length)continue;a.sort((p,q)=>q[0]-p[0]);const n8=a.filter(q=>q[0]>8).length;const v=a[0][1];l.push("   "+k+" : n "+a.length+", au-delà de 3 px "+a.filter(q=>q[0]>3).length+", de 8 px "+n8+", max "+a[0][0].toFixed(1)+" px (station "+stationDe(P[v*3],P[v*3+1]).toFixed(1)+", doigt "+(B.ch[v*2]>=0?NOMS[B.ch[v*2]]:"—")+")")}o.push(l.join("\n"))}
 return "stations NST = "+NST+"\n"+o.join("\n")},C));await b.close()})();
