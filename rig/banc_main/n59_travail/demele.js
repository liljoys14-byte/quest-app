// DÉMÊLAGE HORS LIGNE de la peau (prototype des correctifs dépendant des poses) : à partir d'une pose déformée P, sépare itérativement les triangles qui se traversent,
// chaque sommet fautif repassant devant le plan du triangle traversé, partagé selon l'épaisseur de tissus mous ; le déplacement est ensuite ÉTALÉ par lissage (Jacobi) sur un voisinage
// géodésique, pour que le contact devienne une surface aplatie et non une marche. Coût sans importance (hors ligne) ; le résultat sert de cible aux correctifs.
window.demele=function(P,o){o=Object.assign({it:30,lisse:20,anneau:6,marge:.5,pas:1},o||{});const I=MESH.I,nv=MESH.nv,stats=[];
 if(!window.__adj){const S=Array.from({length:nv},()=>new Set());for(let t=0;t<I.length;t+=3)for(let k=0;k<3;k++){S[I[t+k]].add(I[t+(k+1)%3]);S[I[t+k]].add(I[t+(k+2)%3])}const off=new Uint32Array(nv+1);for(let v=0;v<nv;v++)off[v+1]=off[v]+S[v].size;const nb=new Uint32Array(off[nv]);for(let v=0;v<nv;v++){let k=off[v];for(const w of S[v])nb[k++]=w}window.__adj={off,nb}}
 const {off,nb}=window.__adj,D=new Float32Array(nv*3),C=new Float32Array(nv),zone=new Uint8Array(nv),P0=Float32Array.from(P);
 const nrm=(t)=>{const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],wx=P[c]-P[a],wy=P[c+1]-P[a+1],wz=P[c+2]-P[a+2];let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;const l=Math.hypot(nx,ny,nz)||1;return [nx/l,ny/l,nz/l,a]};
 for(let it=0;it<o.it;it++){const paires=[];const r=autoInter(P,{paires});stats.push(r.paires);if(!r.paires)break;D.fill(0);C.fill(0);
  for(let q=0;q<paires.length;q+=2)for(const [ta,tb] of [[paires[q],paires[q+1]],[paires[q+1],paires[q]]]){const [nx,ny,nz,a]=nrm(tb*3);for(let k=0;k<3;k++){const v=I[ta*3+k],p=v*3,s=(P[p]-P[a])*nx+(P[p+1]-P[a+1])*ny+(P[p+2]-P[a+2])*nz;if(s<0){const m=(-s+o.marge)*.5;D[p]+=nx*m;D[p+1]+=ny*m;D[p+2]+=nz*m;C[v]++}}}
  zone.fill(0);let front=[];for(let v=0;v<nv;v++)if(C[v]){const p=v*3;D[p]/=C[v];D[p+1]/=C[v];D[p+2]/=C[v];zone[v]=2;front.push(v)}
  const Z=front.slice();for(let r2=0;r2<o.anneau;r2++){const nf=[];for(const v of front)for(let k=off[v];k<off[v+1];k++){const w=nb[k];if(!zone[w]){zone[w]=1;nf.push(w);Z.push(w)}}front=nf}
  // étalement : les sommets poussés gardent leur poussée, les autres prennent la moyenne de leurs voisins (fonction harmonique : décroît doucement jusqu'au bord de la zone)
  for(let l=0;l<o.lisse;l++)for(const v of Z){if(zone[v]===2)continue;let sx=0,sy=0,sz=0;const n=off[v+1]-off[v];for(let k=off[v];k<off[v+1];k++){const w=nb[k]*3;sx+=D[w];sy+=D[w+1];sz+=D[w+2]}const p=v*3;D[p]=sx/n;D[p+1]=sy/n;D[p+2]=sz/n}
  for(const v of Z){const p=v*3;P[p]+=D[p]*o.pas;P[p+1]+=D[p+1]*o.pas;P[p+2]+=D[p+2]*o.pas}}
 let mx=0,sm=0,n=0;for(let v=0;v<nv;v++){const p=v*3,d=Math.hypot(P[p]-P0[p],P[p+1]-P0[p+1],P[p+2]-P0[p+2]);if(d>.01){n++;sm+=d}if(d>mx)mx=d}
 return {paires:stats,deplaces:n,depl_moy:n?+(sm/n).toFixed(2):0,depl_max:+mx.toFixed(1)}};
