// CONTACT DE PEAU RÉEL (option CX.mc) : la peau déformée contre elle-même, sans volume de substitution.
// Principe (inspiré de la « peau implicite », Vaillant et al. 2013, mais appliqué directement à la surface) :
// 1 seules les zones où des régions différentes se rapprochent sont examinées (boîtes englobantes par région : paume, doigts, et chaque doigt contre lui-même aux plis) ;
// 2 un sommet est en PÉNÉTRATION s'il est passé derrière la surface d'en face (sommet voisin le plus proche, éloigné AU REPOS d'au moins CX.mcT × LMAIN : ce n'est pas un voisin de peau) ;
// 3 l'enfoncement est partagé selon l'ÉPAISSEUR DE TISSUS MOUS de chaque côté (ANAT.tissus, en fraction du rayon local : la pulpe cède plus que le dos) : le contact devient une surface commune ;
// 4 relaxation TANGENTIELLE du déplacement autour des sommets poussés (le pli s'étale au lieu de faire une marche).
// Indépendant de la résolution : seuils en fraction de LMAIN, épaisseurs en fraction des rayons anatomiques.
const MC={ms:0,candidats:0,penetres:0,iter:0,pmax:0,pmoy:0};
function prepMC(){const nv=MESH.nv,I=MESH.I,TG=MESH.TG,R=MESH.repos,rg=new Int8Array(nv).fill(5),deg=new Uint16Array(nv);
 for(let t=0;t<I.length/3;t++){const f=TG[t];for(let k=0;k<3;k++){const v=I[t*3+k];if(f>=0)rg[v]=f}}
 const nbS=Array.from({length:nv},()=>new Set());for(let t=0;t<I.length;t+=3)for(let k=0;k<3;k++){nbS[I[t+k]].add(I[t+(k+1)%3]);nbS[I[t+k]].add(I[t+(k+2)%3])}
 const off=new Uint32Array(nv+1);for(let v=0;v<nv;v++)off[v+1]=off[v]+nbS[v].size;const nb=new Uint32Array(off[nv]);for(let v=0;v<nv;v++){let k=off[v];for(const w of nbS[v])nb[k++]=w}
 // épaisseur molle de chaque sommet (px natifs, issue des rayons anatomiques)
 const mou=new Float32Array(nv);for(let v=0;v<nv;v++){const f=rg[v];if(f<5)mou[v]=mouSommet(v,f);else{const x=R[v*3],y=R[v*3+1];mou[v]=ANAT.tissus.paume*(paumeZ(x,y)?PZ[1]-PZ[0]:20)}}
 MC.prep={rg,off,nb,mou,N:new Float32Array(nv*3),D:new Float32Array(nv*3),W:new Float32Array(nv),touche:new Uint8Array(nv),liste:new Int32Array(nv)}}
function normalesMC(P,N){const I=MESH.I;N.fill(0);for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],wx=P[c]-P[a],wy=P[c+1]-P[a+1],wz=P[c+2]-P[a+2],nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx;
  N[a]+=nx;N[a+1]+=ny;N[a+2]+=nz;N[b]+=nx;N[b+1]+=ny;N[b+2]+=nz;N[c]+=nx;N[c+1]+=ny;N[c+2]+=nz}
 for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}}
function contactMaille(out){const t0=performance.now();if(!MC.prep)prepMC();const S=MC.prep,nv=MESH.nv,R=MESH.repos,rg=S.rg,N=S.N,D=S.D,W=S.W,touche=S.touche,LM=MC.L||(MC.L=window.__main.LMAIN),T=CX.mcT*LM,T2=T*T,h=CX.mcH*LM;
 // 1 candidats : sommets de chaque région situés dans la boîte d'une AUTRE région (élargie de h) ; aux plis, un doigt contre lui-même passe par le seuil au repos
 const bb=[];for(let r=0;r<6;r++)bb.push([1e9,1e9,1e9,-1e9,-1e9,-1e9]);for(let v=0;v<nv;v++){const b=bb[rg[v]],o=v*3;for(let k=0;k<3;k++){if(out[o+k]<b[k])b[k]=out[o+k];if(out[o+k]>b[k+3])b[k+3]=out[o+k]}}
 const L=S.liste;let nL=0;for(let v=0;v<nv;v++){const o=v*3,x=out[o],y=out[o+1],z=out[o+2],r0=rg[v];let pris=CX.mcSoi?1:0;if(!pris)for(let r=0;r<6;r++){if(r===r0)continue;const b=bb[r];if(x>=b[0]-h&&x<=b[3]+h&&y>=b[1]-h&&y<=b[4]+h&&z>=b[2]-h&&z<=b[5]+h){pris=1;break}}if(pris)L[nL++]=v}
 MC.candidats=nL;let pen=0,pmax=0,psom=0;
 for(let it=0;it<CX.mcIt;it++){normalesMC(out,N);
  // grille des candidats
  const G=new Map(),key=(i,j,k)=>(i*4096+j)*4096+k;for(let q=0;q<nL;q++){const v=L[q],o=v*3,kk=key(Math.floor(out[o]/h)+2048,Math.floor(out[o+1]/h)+2048,Math.floor(out[o+2]/h)+2048);let c=G.get(kk);if(!c)G.set(kk,c=[]);c.push(v)}
  D.fill(0);W.fill(0);pen=0;pmax=0;psom=0;
  for(let q=0;q<nL;q++){const v=L[q],o=v*3,x=out[o],y=out[o+1],z=out[o+2],ci=Math.floor(x/h)+2048,cj=Math.floor(y/h)+2048,ck=Math.floor(z/h)+2048;let best=-1,bd=h*h;
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const c=G.get(key(ci+i,cj+j,ck+k));if(!c)continue;for(const w of c){if(w===v)continue;const p=w*3,dx=out[p]-x,dy=out[p+1]-y,dz=out[p+2]-z,d2=dx*dx+dy*dy+dz*dz;if(d2>=bd)continue;
     const rx=R[p]-R[o],ry=R[p+1]-R[o+1],rz=R[p+2]-R[o+2];if(rx*rx+ry*ry+rz*rz<T2)continue;// voisin de peau au repos : pas un contact
     if(N[o]*N[p]+N[o+1]*N[p+1]+N[o+2]*N[p+2]>-CX.mcOpp)continue;// surfaces qui ne se font pas face
     bd=d2;best=w}}
   if(best<0)continue;const p=best*3,d=(out[p]-x)*N[p]+(out[p+1]-y)*N[p+1]+(out[p+2]-z)*N[p+2];// > 0 : v est derrière la surface d'en face
   if(d<=0)continue;pen++;psom+=d;if(d>pmax)pmax=d;const part=S.mou[v]/(S.mou[v]+S.mou[best]||1),m=d*part;
   D[o]+=N[p]*m;D[o+1]+=N[p+1]*m;D[o+2]+=N[p+2]*m;W[v]+=1}
  if(!pen)break;
  // 2 application, puis relaxation tangentielle du déplacement autour des sommets poussés
  for(let q=0;q<nL;q++){const v=L[q];if(!W[v])continue;const o=v*3;out[o]+=D[o];out[o+1]+=D[o+1];out[o+2]+=D[o+2]}
  if(CX.mcLisse>0){const ring=[];touche.fill(0);for(let q=0;q<nL;q++){const v=L[q];if(W[v]){touche[v]=2;ring.push(v)}}const n0=ring.length;for(let a=0;a<n0;a++){const v=ring[a];for(let k=S.off[v];k<S.off[v+1];k++){const w=S.nb[k];if(!touche[w]){touche[w]=1;ring.push(w)}}}
   // les voisins non poussés suivent une partie du déplacement moyen (pas de marche) ; les poussés gardent leur contact
   for(let pass=0;pass<CX.mcLisse;pass++)for(let a=n0;a<ring.length;a++){const v=ring[a];let sx=0,sy=0,sz=0,n=0;for(let k=S.off[v];k<S.off[v+1];k++){const w=S.nb[k];if(touche[w]===2){const p=w*3;sx+=D[p];sy+=D[p+1];sz+=D[p+2];n++}}if(!n)continue;const o=v*3,f=.5*n/(S.off[v+1]-S.off[v]);out[o]+=sx/n*f;out[o+1]+=sy/n*f;out[o+2]+=sz/n*f;D[o]=sx/n*f;D[o+1]=sy/n*f;D[o+2]=sz/n*f;touche[v]=2}}
  MC.iter=it+1}
 MC.penetres=pen;MC.pmax=+pmax.toFixed(2);MC.pmoy=pen?+(psom/pen).toFixed(2):0;MC.ms=+(performance.now()-t0).toFixed(2)}
// PLI DE LA MCP DES DEUX CÔTÉS (option CX.biss2), APRÈS la relaxation : autour de la MCP de chaque doigt (rayon CX.rBiss × hauteur nominale du doigt, au repos), la peau de la paume reste du côté
// proximal du plan bissecteur et la peau du doigt du côté distal, chacune à CX.jeuBiss × rayon de référence du plan : le pli devient un contact entre deux surfaces, sans traversée.
function listesBiss2(){if(MC.LB&&MC.LBr===CX.rBiss)return MC.LB;const B=MESH.B,R=MESH.repos,nv=MESH.nv,L=[];for(let f=0;f<5;f++){const ch=CH[NOMS[f]],J=ch.J[0],rr=CX.rBiss*(ch.hnom||ch.rref||20),a=[],s=[];for(let v=0;v<nv;v++){const d=B.dom[v];if(d!==-1&&d!==f)continue;if(Math.hypot(R[v*3]-J[0],R[v*3+1]-J[1])<rr){a.push(v);s.push(d===f?1:-1)}}L.push({v:Uint32Array.from(a),s:Int8Array.from(s),g:ch.rref||20})}MC.LBr=CX.rBiss;return MC.LB=L}
function bissMCP2(pl,out){const L=listesBiss2();let n=0;for(let f=0;f<5;f++){const P=pl[NOMS[f]],mk=P.m[0];if(!mk)continue;const mp=P.mp[0],w=P.mw[0],A=L[f],g=CX.jeuBiss*A.g;
  for(let i=0;i<A.v.length;i++){const o=A.v[i]*3,c=A.s[i],q=(out[o]*mk[0]+out[o+1]*mk[1]+out[o+2]*mk[2]-mp)*c;if(q<g){const e=(g-q)*c*w;out[o]+=mk[0]*e;out[o+1]+=mk[1]*e;out[o+2]+=mk[2]*e;n++}}}MC.biss2=n}
