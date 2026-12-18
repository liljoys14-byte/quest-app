// prototype N.61 étape 3 : ENVELOPPE DE CONTACT DE LA PAUME TIRÉE DE LA PEAU. Le modèle paumeZ (épaisseur entre stations) est complété, cellule par cellule (grille du plan de la main),
// par l'étendue réelle de la peau portée majoritairement par la paume (wp ≥ ENV.wp) au repos : le contact se fait sur la vraie surface, là où le modèle est plus mince (racine des doigts, éminence thénar).
// Correction locale (seules les cellules où la peau dépasse changent), sans coût notable (une lecture de grille).
window.__pz0=window.__pz0||paumeZ;window.ENV={on:true,wp:.7,c:6,marge:0,pouce:true,dil:1};
window.envPrep=function(PP){const P=PP||MESH.repos,B=MESH.B,nv=MESH.nv,c=ENV.c;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(let v=0;v<nv;v++){x0=Math.min(x0,P[v*3]);x1=Math.max(x1,P[v*3]);y0=Math.min(y0,P[v*3+1]);y1=Math.max(y1,P[v*3+1])}
 const nx=Math.ceil((x1-x0)/c)+3,ny=Math.ceil((y1-y0)/c)+3,lo=new Float32Array(nx*ny).fill(1e9),hi=new Float32Array(nx*ny).fill(-1e9);
 for(let v=0;v<nv;v++){if(ENV.filtre?!ENV.filtre(v):B.wp[v]<ENV.wp)continue;if(!ENV.pouce&&(B.ch[v*2]===4||B.ch[v*2+1]===4))continue;const i=Math.floor((P[v*3]-x0)/c)+1,j=Math.floor((P[v*3+1]-y0)/c)+1,k=i+j*nx,z=P[v*3+2];if(z<lo[k])lo[k]=z;if(z>hi[k])hi[k]=z}
 for(let d=0;d<ENV.dil;d++){const L=Float32Array.from(lo),H=Float32Array.from(hi);for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const k=i+j*nx;if(L[k]<1e8)continue;let a=1e9,b=-1e9;for(const q of [k-1,k+1,k-nx,k+nx])if(L[q]<1e8){a=Math.min(a,L[q]);b=Math.max(b,H[q])}if(a<1e8){lo[k]=a;hi[k]=b}}}
 window.ENVG={x0,y0,c,nx,ny,lo,hi}};
window.paumeZ=function(x,y){const r=__pz0(x,y);if(!ENV.on)return r;const G=window.ENVG;if(!G)return r;const i=Math.floor((x-G.x0)/G.c)+1,j=Math.floor((y-G.y0)/G.c)+1;if(i<0||j<0||i>=G.nx||j>=G.ny)return r;const k=i+j*G.nx;if(G.lo[k]>1e8)return r;
 const a=G.lo[k]-ENV.marge,b=G.hi[k]+ENV.marge;if(!r){PZ[0]=a;PZ[1]=b;return true}const lo=Math.min(PZ[0],PZ[1]),hi=Math.max(PZ[0],PZ[1]);const nl=Math.min(lo,a),nh=Math.max(hi,b);if(PZ[0]<=PZ[1]){PZ[0]=nl;PZ[1]=nh}else{PZ[0]=nh;PZ[1]=nl}return true};
envPrep();
