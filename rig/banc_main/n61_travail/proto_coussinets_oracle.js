// essai TÉMOIN N.61 étape 3b : coussinets de la racine des doigts. Le contact des doigts avec la paume utilise aussi la VRAIE peau déformée (pose précédente)
// des sommets partagés paume / doigt (racine des doigts), chaque case retenant le doigt propriétaire : un doigt ignore la peau de sa propre racine.
window.__pz61=window.__pz61||pz61;window.CO={on:false,c:6};
window.coPrep=function(P){const B=MESH.B,nv=MESH.nv,c=CO.c;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const L=[];for(let v=0;v<nv;v++){let wf=0,f=-1;for(let s=0;s<2;s++){const q=B.ch[v*2+s];if(q>=0&&q<4&&B.w[v*2+s]>wf){wf=B.w[v*2+s];f=q}}if(f<0||wf<.05||B.wp[v]<.05)continue;L.push([v,f]);x0=Math.min(x0,P[v*3]);x1=Math.max(x1,P[v*3]);y0=Math.min(y0,P[v*3+1]);y1=Math.max(y1,P[v*3+1])}
 const nx=Math.ceil((x1-x0)/c)+3,ny=Math.ceil((y1-y0)/c)+3,lo=new Float32Array(nx*ny).fill(1e9),own=new Int8Array(nx*ny).fill(-1);
 for(const [v,f] of L){const i=Math.floor((P[v*3]-x0)/c)+1,j=Math.floor((P[v*3+1]-y0)/c)+1;for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const k=i+di+(j+dj)*nx;if(k<0||k>=nx*ny)continue;const z=P[v*3+2];if(z<lo[k]){lo[k]=z;own[k]=f}}}
 window.COG={x0,y0,c,nx,ny,lo,own,n:L.length}};
window.pz61=function(x,y,chm,z,rr){CO.n=(CO.n||0)+1;const r=__pz61(x,y,chm,z,rr);if(!CO.on||!window.COG||(chm&&chm.pouce))return r;const G=COG,i=Math.floor((x-G.x0)/G.c)+1,j=Math.floor((y-G.y0)/G.c)+1;if(i<0||j<0||i>=G.nx||j>=G.ny)return r;const k=i+j*G.nx;if(G.lo[k]>1e8)return r;
 const f=chm?NOMS.indexOf(chm.nom):-2;if(G.own[k]===f)return r;const a=G.lo[k];CO.hit=(CO.hit||0)+1;if(r&&a<Math.min(PZ[0],PZ[1]))CO.plus=(CO.plus||0)+1;if(!r){PZ[0]=a;PZ[1]=a+1;return true}if(PZ[0]<=PZ[1]){if(a<PZ[0])PZ[0]=a}else{if(a>PZ[0])PZ[0]=a}return true};
