// N.61 étape 6 (PROTOTYPE injecté) : contact pouce / éminence. Correctif LOCAL de la peau, activé seulement par un contact réel :
// 1. modèle du pouce tiré de SA PEAU DÉFORMÉE à cette image : rayon extérieur par tranche (le long du métacarpien et de la première phalange) et par secteur angulaire ;
// 2. la peau de la paume (wp > 0) qui entre dans ce volume est repoussée à sa surface (compression de l'éminence par le pouce) ;
// 3. le déplacement est diffusé sur quelques anneaux de voisins (pas de pointe, pas de marche), sommets en contact fixés.
// Réglages : window.CPE = {on, marge (fraction du rayon local), anneaux, it, wpMin}
(function(){
window.CPE=Object.assign({on:false,mode:0,cel:12,dmax:30,tol:1,jeu:1,pw:.5,marge:.03,anneaux:4,it:8,wpMin:.05,tw:.7,uMax:330,sMin:.4,dbg:null},window.CPE||{});
const NB=10,NS=12;let PR=null;
function prep(){const B=MESH.B,nv=MESH.nv,TV=[],PV=[];for(let v=0;v<nv;v++){let wt=0,u=0;for(let s=0;s<2;s++)if(B.ch[v*2+s]===4){wt+=B.w[v*2+s];u=B.u[v*2+s]}if(wt>=CPE.tw&&u<=CPE.uMax)TV.push(v);if(B.wp[v]>=CPE.wpMin&&wt<CPE.tw)PV.push(v)}
 // voisins (arêtes) des sommets de paume
 const est=new Uint8Array(nv);for(const v of PV)est[v]=1;const adj=new Map();const I=MESH.I;for(let t=0;t<I.length;t+=3)for(let k=0;k<3;k++){const a=I[t+k],b=I[t+(k+1)%3];if(est[a]&&est[b]){(adj.get(a)||adj.set(a,[]).get(a)).push(b);(adj.get(b)||adj.set(b,[]).get(b)).push(a)}}
 PR={nv,TV:Uint32Array.from(TV),PV:Uint32Array.from(PV),adj,d:new Float32Array(nv*3),fixe:new Uint32Array(nv),dans:new Uint32Array(nv),st:0}}
// projection sur la ligne métacarpien + première phalange : renvoie [s (longueur), secteur, distance radiale, ux,uy,uz (direction radiale)]
const Q=[0,0,0,0,0,0,0];
function proj(P,F,L,x,y,z){let best=1e9;for(let k=0;k<2;k++){const A=P[k],T=F[k].T,ax=x-A[0],ay=y-A[1],az=z-A[2];let t=ax*T[0]+ay*T[1]+az*T[2];const tc=Math.max(0,Math.min(L[k],t));const rx=ax-T[0]*tc,ry=ay-T[1]*tc,rz=az-T[2]*tc,r=Math.hypot(rx,ry,rz);
  if(r<best){best=r;const la=F[k].lat,d=F[k].dor,c1=rx*la[0]+ry*la[1]+rz*la[2],c2=rx*d[0]+ry*d[1]+rz*d[2];let sec=Math.floor((Math.atan2(c2,c1)+Math.PI)/(2*Math.PI)*NS);if(sec>=NS)sec=NS-1;Q[0]=(k?L[0]:0)+tc;Q[1]=sec;Q[2]=r;Q[3]=r>1e-6?rx/r:0;Q[4]=r>1e-6?ry/r:0;Q[5]=r>1e-6?rz/r:0;Q[6]=(t<0||t>L[k])?1:0}}return Q}
window.cpe61=function(out,sqs){if(!CPE.on||!sqs||!sqs.thumb)return;if(!PR||PR.nv!==MESH.nv)prep2();const t0=performance.now(),C=CPE.cel;
 // 1 normales de la peau du pouce (triangles qui touchent ses sommets), grille de hachage
 const N=PR.N;N.fill(0);const I=MESH.I;for(const t of PR.TT){const a=I[t*3],b=I[t*3+1],c=I[t*3+2],ax=out[b*3]-out[a*3],ay=out[b*3+1]-out[a*3+1],az=out[b*3+2]-out[a*3+2],bx=out[c*3]-out[a*3],by=out[c*3+1]-out[a*3+1],bz=out[c*3+2]-out[a*3+2],nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;for(const v of [a,b,c]){N[v*3]+=nx;N[v*3+1]+=ny;N[v*3+2]+=nz}}
 const G=new Map();const key=(x,y,z)=>(Math.floor(x/C)+512)*1048576+(Math.floor(y/C)+512)*1024+(Math.floor(z/C)+512);
 for(const v of PR.TV){const o=v*3,k=key(out[o],out[o+1],out[o+2]);(G.get(k)||G.set(k,[]).get(k)).push(v)}
 const st=++PR.st,d=PR.d,fixe=PR.fixe,dans=PR.dans,act=[];let n=0,mx=0;
 for(const v of PR.PV){const o=v*3,x=out[o],y=out[o+1],z=out[o+2],cx=Math.floor(x/C),cy=Math.floor(y/C),cz=Math.floor(z/C);let bq=-1,bd=CPE.dmax*CPE.dmax;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const L=G.get((cx+i+512)*1048576+(cy+j+512)*1024+(cz+k+512));if(!L)continue;for(const q of L){const dx=x-out[q*3],dy=y-out[q*3+1],dz=z-out[q*3+2],e=dx*dx+dy*dy+dz*dz;if(e<bd){bd=e;bq=q}}}
  if(bq<0)continue;const nx=N[bq*3],ny=N[bq*3+1],nz=N[bq*3+2],nl=Math.hypot(nx,ny,nz);if(nl<1e-9)continue;const s=((x-out[bq*3])*nx+(y-out[bq*3+1])*ny+(z-out[bq*3+2])*nz)/nl;
  if(s<-CPE.tol){const k=-s+CPE.jeu;let ux=nx/nl,uy=ny/nl,uz=nz/nl,kk=k;if(CPE.mode===1){const R=MESH.anc,rx=R[o]-x,ry=R[o+1]-y,rz=R[o+2]-z,rl=Math.hypot(rx,ry,rz);if(rl>1e-6){const c=(rx*ux+ry*uy+rz*uz)/rl;if(c>.3){kk=Math.min(rl,k/c);ux=rx/rl;uy=ry/rl;uz=rz/rl}}}d[o]=ux*kk;d[o+1]=uy*kk;d[o+2]=uz*kk;fixe[v]=st;act.push(v);n++;if(k>mx)mx=k}}
 if(!n){CPE.dbg={n:0,ms:performance.now()-t0};return}
 const reg=act.slice();for(const v of act)dans[v]=st;let front=act;for(let r=0;r<CPE.anneaux;r++){const nf=[];for(const v of front){const A=PR.adj.get(v);if(!A)continue;for(const w of A)if(dans[w]!==st){dans[w]=st;d[w*3]=d[w*3+1]=d[w*3+2]=0;reg.push(w);nf.push(w)}}front=nf}
 for(let it=0;it<CPE.it;it++)for(const v of reg){if(fixe[v]===st)continue;const A=PR.adj.get(v);if(!A)continue;let sx=0,sy=0,sz=0,c=0;for(const w of A)if(dans[w]===st){sx+=d[w*3];sy+=d[w*3+1];sz+=d[w*3+2];c++}if(c){const o=v*3;d[o]=sx/c;d[o+1]=sy/c;d[o+2]=sz/c}}
 for(const v of reg){const o=v*3;out[o]+=d[o];out[o+1]+=d[o+1];out[o+2]+=d[o+2]}
 CPE.dbg={n,reg:reg.length,max:+mx.toFixed(1),ms:+(performance.now()-t0).toFixed(2)}};
function prep2(){const B=MESH.B,nv=MESH.nv,TV=[],PV=[],L0=CH.thumb.L[0];for(let v=0;v<nv;v++){let wt=0,u=0;for(let s=0;s<2;s++)if(B.ch[v*2+s]===4){wt+=B.w[v*2+s];u=B.u[v*2+s]}if(wt>=CPE.tw&&u>=CPE.sMin*L0)TV.push(v);if(B.wp[v]>=CPE.wpMin&&wt<=CPE.pw)PV.push(v)}
 const est=new Uint8Array(nv),et=new Uint8Array(nv);for(const v of PV)est[v]=1;for(const v of TV)et[v]=1;const adj=new Map(),TT=[];const I=MESH.I;for(let t=0;t<I.length/3;t++){let tt=0;for(let k=0;k<3;k++){const a=I[t*3+k],b=I[t*3+(k+1)%3];if(et[a])tt=1;if(est[a]&&est[b]){(adj.get(a)||adj.set(a,[]).get(a)).push(b)}}if(tt)TT.push(t)}
 PR={nv,TV:Uint32Array.from(TV),PV:Uint32Array.from(PV),TT:Uint32Array.from(TT),adj,N:new Float32Array(nv*3),d:new Float32Array(nv*3),fixe:new Uint32Array(nv),dans:new Uint32Array(nv),st:0}}
const cp0=window.contactsPeau;window.contactsPeau=function(tab,sqs,out,act){cp0(tab,sqs,out,act);if(CPE.on)cpe61(out,sqs)};
})();
