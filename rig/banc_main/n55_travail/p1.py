import re
p='/home/user/quest-app/rig/banc_main/main_consolidee_modele.html';s=open(p,encoding='utf8').read()
a=s.index("function deforme(tab,pl,psi,out,act){");b=s.index("/* =====",a)
new=r'''/* N.55 : la déformation se fait en QUATRE temps, tous généraux (aucun réglage par pose) :
   1 attaches : chaque sommet suit la paume et les doigts qui le portent, selon ses poids ;
   2 RELAXATION : dans les zones de raccord (racines, commissures, base du pouce) le DÉPLACEMENT des sommets est moyenné avec celui des voisins,
     ce qui répartit l'étirement de la peau au lieu de le concentrer sur quelques arêtes ; au repos le déplacement est nul, la pose du dessin est inchangée ;
   3 CONTACTS DE LA PEAU : un sommet de doigt qui entrerait dans la paume ou dans un doigt voisin plus profondément qu'au repos est ramené en surface
     (la chair s'aplatit) ; deux doigts qui se touchent cèdent chacun la moitié ;
   4 option métacarpiens mobiles, appliquée à la fin à toute la surface (les contacts sont résolus avant elle). */
const RELAX={it:4,w:.8,anneaux:3},CONTACT={actif:true,part:.55,voisins:true};let DSP=null;
const PART=[[1,4],[0,2,4],[1,3,4],[2,4],[0,1,2,3]];
function prepareRelax(vo){const B=MESH.B,nv=MESH.nv,R=MESH.anc;let lam=new Float32Array(nv);for(let v=0;v<nv;v++){const wp=B.wp[v];if((wp>.003&&wp<.997)||(B.ch[v*2+1]>=0&&B.w[v*2+1]>.02))lam[v]=1}
 for(let r=1;r<=RELAX.anneaux;r++){const l2=Float32Array.from(lam),val=1-r/(RELAX.anneaux+1);for(let v=0;v<nv;v++)if(lam[v]>0)for(const w of vo[v])if(lam[w]<=0)l2[w]=val;lam=l2}
 const idx=[],off=[0],nb=[],la=[];for(let v=0;v<nv;v++)if(lam[v]>0){idx.push(v);la.push(lam[v]);for(const w of vo[v])nb.push(w);off.push(nb.length)}
 MESH.RZ={n:idx.length,idx:new Uint16Array(idx),lam:new Float32Array(la),off:new Uint32Array(off),nb:new Uint16Array(nb)};DSP=new Float32Array(nv*3);
 // profondeur AU REPOS de chaque sommet de doigt dans la paume et dans les doigts voisins : c'est la limite que le contact ne laisse pas dépasser
 const DRp=new Float32Array(nv).fill(1e9),DRn=new Float32Array(nv*4).fill(1e9);for(let v=0;v<nv;v++){const f=B.dom[v];if(f<0)continue;const x=R[v*3],y=R[v*3+1],z=R[v*3+2];DRp[v]=dPaume(x,y,z);const P=PART[f];for(let k=0;k<P.length;k++){const c=CH[NOMS[P[k]]];DRn[v*4+k]=dDoigt(c,x,y,z,c.sqRepos,c.tabRepos)}}
 MESH.DRp=DRp;MESH.DRn=DRn}
function relaxe(out){const Z=MESH.RZ;if(!Z||RELAX.it<=0)return;const R=MESH.anc,d=DSP,n3=MESH.nv*3;for(let i=0;i<n3;i++)d[i]=out[i]-R[i];
 for(let it=0;it<RELAX.it;it++)for(let i=0;i<Z.n;i++){const a=Z.off[i],b=Z.off[i+1];let sx=0,sy=0,sz=0;for(let k=a;k<b;k++){const w=Z.nb[k]*3;sx+=d[w];sy+=d[w+1];sz+=d[w+2]}const n=b-a,l=Z.lam[i]*RELAX.w,o=Z.idx[i]*3;d[o]+=(sx/n-d[o])*l;d[o+1]+=(sy/n-d[o+1])*l;d[o+2]+=(sz/n-d[o+2])*l}
 for(let i=0;i<Z.n;i++){const o=Z.idx[i]*3;out[o]=R[o]+d[o];out[o+1]=R[o+1]+d[o+1];out[o+2]=R[o+2]+d[o+2]}}
function distOs2(sq,x,y,z){let m=1e18;for(let k=0;k<3;k++){const A=sq.P[k],T=sq.F[k].T,dx=x-A[0],dy=y-A[1],dz=z-A[2];let t=dx*T[0]+dy*T[1]+dz*T[2];const Bq=sq.P[k+1],L=Math.hypot(Bq[0]-A[0],Bq[1]-A[1],Bq[2]-A[2]);t=t<0?0:t>L?L:t;const ex=dx-T[0]*t,ey=dy-T[1]*t,ez=dz-T[2]*t,q=ex*ex+ey*ey+ez*ez;if(q<m)m=q}return m}
const NCT={paume:0,voisin:0};
function contactsPeau(tab,sqs,out,act){if(!CONTACT.actif||!MESH.DRp)return;const B=MESH.B,nv=MESH.nv,DRp=MESH.DRp,DRn=MESH.DRn,e=2,j=JEU/2;NCT.paume=0;NCT.voisin=0;
 for(let v=0;v<nv;v++){const f=B.dom[v];if(f<0)continue;const o=v*3;let x=out[o],y=out[o+1],z=out[o+2],mv=false;
  if(!act||act[f]){const lim=Math.min(DRp[v],j),d=dPaume(x,y,z);if(d<lim){const gx=dPaume(x+e,y,z)-dPaume(x-e,y,z),gy=dPaume(x,y+e,z)-dPaume(x,y-e,z),gz=dPaume(x,y,z+e)-dPaume(x,y,z-e),l=Math.hypot(gx,gy,gz);if(l>1e-6){const k=(lim-d)/l;x+=gx*k;y+=gy*k;z+=gz*k;mv=true;NCT.paume++}}}
  if(sqs&&CONTACT.voisins){const P=PART[f];for(let k=0;k<P.length;k++){const nom=NOMS[P[k]],cg=CH[nom],sg=sqs[nom],r=cg.rmax+4;if(distOs2(sg,x,y,z)>r*r)continue;const lim=Math.min(DRn[v*4+k],j),tg=tab[nom],d=dDoigt(cg,x,y,z,sg,tg);if(d>=lim)continue;
    const gx=dDoigt(cg,x+e,y,z,sg,tg)-d,gy=dDoigt(cg,x,y+e,z,sg,tg)-d,gz=dDoigt(cg,x,y,z+e,sg,tg)-d,l=Math.hypot(gx,gy,gz);if(l>1e-6){const q=(lim-d)*CONTACT.part/l;x+=gx*q;y+=gy*q;z+=gz*q;mv=true;NCT.voisin++}}}
  if(mv){out[o]=x;out[o+1]=y;out[o+2]=z}}}
function deforme(tab,pl,psi,out,act,sqs){const B=MESH.B,R=MESH.anc,nv=MESH.nv,vo=!!(VOUTE.actif&&psi&&(psi[2]||psi[3]));for(let v=0;v<nv;v++){const wp=B.wp[v];let x=R[v*3],y=R[v*3+1],z=R[v*3+2];
  if(wp<1){x*=wp;y*=wp;z*=wp;for(let s=0;s<2;s++){const f=B.ch[v*2+s];if(f<0)continue;const nom=NOMS[f],w=B.w[v*2+s];pointDoigt(CH[nom],tab[nom],pl[nom],B.u[v*2+s],B.l[v*2+s],B.h[v*2+s]);x+=DP[0]*w;y+=DP[1]*w;z+=DP[2]*w}}
  out[v*3]=x;out[v*3+1]=y;out[v*3+2]=z}
 relaxe(out);contactsPeau(tab,sqs,out,act);
 if(vo)for(let v=0;v<nv;v++){const wp=B.wp[v],x=out[v*3],y=out[v*3+1],z=out[v*3+2];let X=0,Y=0,Z=0;if(wp>0){paumeMobile(x,y,z,psi);X=DP[0]*wp;Y=DP[1]*wp;Z=DP[2]*wp}
  if(wp<1)for(let s=0;s<2;s++){const f=B.ch[v*2+s];if(f<0)continue;const w=B.w[v*2+s];tourne(x,y,z,psi[f]);X+=DP[0]*w;Y+=DP[1]*w;Z+=DP[2]*w}out[v*3]=X;out[v*3+1]=Y;out[v*3+2]=Z}}

'''
s=s[:a]+new+s[b:]
# appel au chargement : zones de relaxation et profondeurs de repos, juste après la ré-attache
k="MESH.sommets_lisses=nz;deforme(tabs,pls,null,repos,[0,0,0,0,1])}";assert k in s
s=s.replace(k,"MESH.sommets_lisses=nz;prepareRelax(vo);deforme(tabs,pls,null,repos,null)}")
k="deforme(m.tab,m.pl,m.psi,M.loc,m.act)";assert k in s;s=s.replace(k,"deforme(m.tab,m.pl,m.psi,M.loc,null,m.sq)")
open(p,'w',encoding='utf8').write(s)
