// différence de section avant-bras du coude (dessin arm.png P00) / avant-bras porté par la main (découpage S06e), au repos, par morphologie et par station. node section65.cjs
const L=require('./lib65.cjs');
(async()=>{const {b,p}=await L.ouvre();const r=await p.evaluate(()=>{const X=N63,K=window.__coude,A=K.ANAT,out=[];
 for(const morpho of ["mince","athletique","massif"]){X.B.morpho=morpho;X.prepareCoude();X.prepareMains();const P=K.MESH.P,R=X.HAND.R,L=A.L1+A.L2;
  const sec=(Q,n,x0,tol)=>{let ymin=1e9,ymax=-1e9,zmin=1e9,zmax=-1e9,c=0;for(let v=0;v<n;v++)if(Math.abs(Q[v*3]-x0)<tol){const y=Q[v*3+1],z=Q[v*3+2];ymin=Math.min(ymin,y);ymax=Math.max(ymax,y);zmin=Math.min(zmin,z);zmax=Math.max(zmax,z);c++}return c?{l:ymax-ymin,e:zmax-zmin,c}:null};
  const lig=[];for(const du of [-60,-40,-25,-10,-3]){const x=L+du,a=sec(P,K.MESH.nv,x,1.5),h=sec(R,X.HAND.nv,x,1.5);if(a&&h)lig.push(`u ${du} px : coude ${a.l.toFixed(1)} × ${a.e.toFixed(1)}, main ${h.l.toFixed(1)} × ${h.e.toFixed(1)} (rapport largeur ${(h.l/a.l).toFixed(2)}, épaisseur ${(h.e/a.e).toFixed(2)})`)}
  out.push(`${morpho} (L1 ${A.L1.toFixed(1)}, L2 ${A.L2.toFixed(1)} px du modèle) :\n  `+lig.join("\n  "))}X.B.morpho="athletique";X.prepareCoude();X.prepareMains();return out});
 console.log("Section au repos (largeur dans le plan du dessin y × épaisseur z, pixels du modèle P00) ; u = distance au poignet le long de l'avant-bras");console.log(r.join("\n"));await b.close()})();
