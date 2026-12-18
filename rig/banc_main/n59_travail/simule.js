// SIMULATION QUASI STATIQUE HORS LIGNE (prototype des correctifs dépendant des poses) : la main part d'une pose sans contact et va vers la pose demandée par petits pas ;
// à chaque pas, un sommet qui passerait de l'autre côté d'un triangle (non voisin) est arrêté à jeu px devant lui, du côté où il était au pas précédent.
// Partant d'un état démêlé, rien ne s'emmêle (contrairement au démêlage après coup). Coût sans importance : le résultat sert de cible aux correctifs d'exécution.
window.simule=function(c,o){o=Object.assign({pas:20,iter:3,jeu:.5,voisin:10,maxp:25,cell:8,depart:"Main ouverte"},o||{});const M=__main,I=MESH.I,nt=I.length/3,nv=MESH.nv,R=MESH.repos;
 M.set(o.depart,1,0);let Pp=Float32Array.from(MAINS[0].M.loc);const st=[];let corr=0;
 for(let s=1;s<=o.pas;s++){M.set(c,s/o.pas,0);const P=Float32Array.from(MAINS[0].M.loc);
  for(let it=0;it<o.iter;it++){const G=new Map(),key=(i,j,k)=>(i*4096+j)*4096+k,cs=o.cell;let nc=0;
   for(let t=0;t<nt;t++){let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(let k=0;k<3;k++){const q=I[t*3+k]*3;x0=Math.min(x0,P[q]);x1=Math.max(x1,P[q]);y0=Math.min(y0,P[q+1]);y1=Math.max(y1,P[q+1]);z0=Math.min(z0,P[q+2]);z1=Math.max(z1,P[q+2])}
    for(let i=Math.floor(x0/cs);i<=Math.floor(x1/cs);i++)for(let j=Math.floor(y0/cs);j<=Math.floor(y1/cs);j++)for(let k=Math.floor(z0/cs);k<=Math.floor(z1/cs);k++){const kk=key(i+2048,j+2048,k+2048);let L=G.get(kk);if(!L)G.set(kk,L=[]);L.push(t)}}
   for(let v=0;v<nv;v++){const p=v*3,kk=key(Math.floor(P[p]/cs)+2048,Math.floor(P[p+1]/cs)+2048,Math.floor(P[p+2]/cs)+2048),L=G.get(kk);if(!L)continue;
    for(const t of L){const a=I[t*3],b=I[t*3+1],cc=I[t*3+2];if(a===v||b===v||cc===v)continue;const ra=a*3;if(Math.hypot(R[ra]-R[p],R[ra+1]-R[p+1],R[ra+2]-R[p+2])<o.voisin)continue;
     const side=(Q,x,y,z)=>{const A=a*3,B=b*3,C=cc*3,ux=Q[B]-Q[A],uy=Q[B+1]-Q[A+1],uz=Q[B+2]-Q[A+2],wx=Q[C]-Q[A],wy=Q[C+1]-Q[A+1],wz=Q[C+2]-Q[A+2];let nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
       const px=x-Q[A],py=y-Q[A+1],pz=z-Q[A+2],d=px*nx+py*ny+pz*nz,qx=px-d*nx,qy=py-d*ny,qz=pz-d*nz,d00=ux*ux+uy*uy+uz*uz,d01=ux*wx+uy*wy+uz*wz,d11=wx*wx+wy*wy+wz*wz,d20=qx*ux+qy*uy+qz*uz,d21=qx*wx+qy*wy+qz*wz,den=d00*d11-d01*d01,bv=(d11*d20-d01*d21)/den,bw=(d00*d21-d01*d20)/den;return [d,bv>=-.05&&bw>=-.05&&bv+bw<=1.05,nx,ny,nz]};
     const sp=side(Pp,Pp[p],Pp[p+1],Pp[p+2]);if(sp[0]<=0||sp[0]>o.maxp)continue;const sn=side(P,P[p],P[p+1],P[p+2]);if(!sn[1]||sn[0]>=o.jeu||sn[0]<-o.maxp)continue;
     const e=o.jeu-sn[0];P[p]+=sn[2]*e;P[p+1]+=sn[3]*e;P[p+2]+=sn[4]*e;nc++}}
   corr+=nc;if(!nc)break}
  Pp=P;if(s%5===0||s===o.pas)st.push(autoInter(P,{}).paires)}
 return {paires:st,corrections:corr,P:Pp}};
