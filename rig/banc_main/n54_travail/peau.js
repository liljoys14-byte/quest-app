/* =====================================================================================================
   COUCHE 2d · PEAU CONTINUE (N.54). La main n'est plus un assemblage de pièces fermées posées les unes dans les autres :
   c'est UNE surface fermée, extraite une seule fois de la FUSION des volumes anatomiques (paume et avant-bras par sections,
   doigts et pouce par sections le long de leurs os). La fusion arrondit les raccords : racines des doigts, commissures,
   base du pouce. Chaque sommet de cette peau est ensuite attaché aux os qui le portent (paume, un ou deux doigts),
   avec des poids continus : la surface reste d'un seul tenant dans toutes les poses.
   L'extraction se fait doigts légèrement ÉCARTÉS (pose EXTR) : deux doigts voisins ne se soudent alors que jusqu'à leur
   commissure ; la peau est ensuite ramenée à la pose du dessin par les mêmes os que pour n'importe quelle autre pose.
   ===================================================================================================== */
const HV=DETAIL>1?17:12;                                  // pas de la grille d'extraction, en px natifs
const FUSION={doigt:.55,pouce:.95,sigma:1.5,palmure:7,thenar:1.2};   // rayon de fusion doigt / paume en demi-largeurs du doigt ; largeur du partage entre deux doigts (px), élargie dans la commissure
const EXTR={index:14,middle:3,ring:-9,little:-20,thumb:[4,24,8]};   // pose d'extraction : écartement des doigts (degrés) ; pouce : écartement de sa base, puis extension de ses deux articulations (son métacarpien et l'éminence thénar restent presque en place, seules ses phalanges s'écartent de l'index)
const NA=48,TC=14;let RT=null,ZM=null,MESH=null;
// profil polaire de chaque section de la paume et de l'avant-bras autour de son centre (rayon par angle), tiré des tables de surface TZ
function prepareChamp(){RT=new Float32Array(NST*NA);ZM=new Float32Array(NST);
 for(let k=0;k<NST;k++){const s=SEC[k],w=s.w,j0=NL/2,zm=(TZ[(k*(NL+1)+j0)*2]+TZ[(k*(NL+1)+j0)*2+1])/2;ZM[k]=zm;
  const dans=(x,z)=>{const l=x/w;if(l<=-1||l>=1)return false;const f=(l+1)*NL/2,j=Math.min(NL-1,Math.floor(f)),a=f-j,o=(k*(NL+1)+j)*2;return z>TZ[o]*(1-a)+TZ[o+2]*a&&z<TZ[o+1]*(1-a)+TZ[o+3]*a};
  for(let i=0;i<NA;i++){const th=2*Math.PI*i/NA,c=Math.cos(th),sn=Math.sin(th);let lo=0,hi=1.5;const lim=2*w+2*(s.hD+s.hP);while(hi<lim&&dans(hi*c,zm+hi*sn)){lo=hi;hi+=1.5}for(let it=0;it<10;it++){const m=(lo+hi)/2;if(dans(m*c,zm+m*sn))lo=m;else hi=m}RT[k*NA+i]=lo}}}
// distance approchée (négative dedans) au volume paume / avant-bras ; PD[1] = station (fractionnaire, au-delà de NST-1 dans l'arrondi des têtes)
const PD=[0,0];
function dPaume(x,y,z){let s=stationDe(x,y),ax=0,cap=0;if(s<0){ax=-dSt(0,x,y);s=0}let k,t;if(s>=NST-1){cap=s-(NST-1);k=NST-2;t=1}else{k=Math.floor(s);t=s-k}
 const A=ST[k],B=ST[k+1],la=(x-A[0])*A[2]+(y-A[1])*A[3],lb=(x-B[0])*B[2]+(y-B[1])*B[3];let lx=la*(1-t)+lb*t,qz=z-(ZM[k]*(1-t)+ZM[k+1]*t),ech=1;
 // arrondi des têtes métacarpiennes : la largeur est presque conservée, l'épaisseur s'annule (la section devient une lame entre les racines des doigts)
 if(cap>0){const c=cap<1?Math.max(.002,Math.sqrt(1-cap*cap)):0,rw=1-.10*(1-c);if(cap>=1){const d=Math.hypot(Math.max(0,Math.abs(lx)-ST[NST-1][4]*rw),qz,cap>1?(cap-1)*LC:0);PD[0]=d;PD[1]=NST-1+cap;return d}const r0=Math.hypot(lx,qz);lx/=rw;qz/=c;ech=r0/Math.max(1e-6,Math.hypot(lx,qz))}
 const r=Math.hypot(lx,qz);let th=Math.atan2(qz,lx);if(th<0)th+=2*Math.PI;const f=th*NA/(2*Math.PI),fi=Math.floor(f),i=fi%NA,a=f-fi,i2=(i+1)%NA,o=k*NA,o2=o+NA;
 let R=(RT[o+i]*(1-a)+RT[o+i2]*a)*(1-t)+(RT[o2+i]*(1-a)+RT[o2+i2]*a)*t,dR=((RT[o+i2]-RT[o+i])*(1-t)+(RT[o2+i2]-RT[o2+i])*t)*NA/(2*Math.PI),d;
 d=(r-R)*R/Math.sqrt(R*R+dR*dR+1e-6)*ech;
 if(ax>0)d=Math.max(d,ax);PD[0]=d;PD[1]=s<NST-1?s:NST-1+cap;return d}
// table des repères de la ligne centrale d'un doigt (un tous les 3 px) : position, latéral, dorsal, direction du centre de courbure, rayon de courbure, degré de pli
function tableChaine(ch,sq,tab){for(let i=0;i<ch.n;i++){const c=centre(ch,sq,ch.u0+i*ch.du),o=i*TC;tab[o]=c.pos[0];tab[o+1]=c.pos[1];tab[o+2]=c.pos[2];tab[o+3]=c.lat[0];tab[o+4]=c.lat[1];tab[o+5]=c.lat[2];tab[o+6]=c.dor[0];tab[o+7]=c.dor[1];tab[o+8]=c.dor[2];tab[o+9]=c.nc[0];tab[o+10]=c.nc[1];tab[o+11]=c.nc[2];tab[o+12]=Math.min(c.rho,1e6);tab[o+13]=c.pli}return tab}
// repère interpolé au paramètre u : écrit FRM (pos 0..2, lat 3..5, dor 6..8, nc 9..11, rho 12, T 13..15, pli 16) ; au-delà des extrémités, prolongé en ligne droite
const FRM=new Float64Array(17);
function repere(ch,tab,u){let f=(u-ch.u0)/ch.du,ex=0;if(f<0){ex=u-ch.u0;f=0}else if(f>ch.n-1){ex=u-ch.uMax;f=ch.n-1}const i=Math.min(ch.n-2,Math.floor(f)),a=f-i,o=i*TC,p=o+TC;
 for(let k=0;k<13;k++)FRM[k]=tab[o+k]*(1-a)+tab[p+k]*a;FRM[16]=tab[o+13]*(1-a)+tab[p+13]*a;
 let l=Math.hypot(FRM[3],FRM[4],FRM[5])||1;FRM[3]/=l;FRM[4]/=l;FRM[5]/=l;l=Math.hypot(FRM[6],FRM[7],FRM[8])||1;FRM[6]/=l;FRM[7]/=l;FRM[8]/=l;
 FRM[13]=FRM[4]*FRM[8]-FRM[5]*FRM[7];FRM[14]=FRM[5]*FRM[6]-FRM[3]*FRM[8];FRM[15]=FRM[3]*FRM[7]-FRM[4]*FRM[6];
 if(ex){FRM[0]+=FRM[13]*ex;FRM[1]+=FRM[14]*ex;FRM[2]+=FRM[15]*ex}}
// coordonnées d'un point dans le repère d'un doigt en pose d'extraction : LO = [u, latéral, dorsal] ; renvoie la distance aux os
const LO=[0,0,0];
function localRepos(ch,x,y,z,sq,tab){sq=sq||ch.sqR;tab=tab||ch.RT;let best=1e18,u=0;
 for(let k=-1;k<3;k++){const P=sq.P[k<0?0:k],T=k<0?sq.pre.T:sq.F[k].T;let a=(x-P[0])*T[0]+(y-P[1])*T[1]+(z-P[2])*T[2];const lo=k<0?ch.u0:0,hi=k<0?0:(k<2?ch.L[k]:ch.uMax-ch.U[2]);a=Math.max(lo,Math.min(hi,a));
  const dx=x-P[0]-T[0]*a,dy=y-P[1]-T[1]*a,dz=z-P[2]-T[2]*a,d2=dx*dx+dy*dy+dz*dz;if(d2<best){best=d2;u=(k<0?0:ch.U[k])+a}}
 const db=Math.sqrt(best);if(db>ch.rmax+70){LO[0]=u;LO[1]=db;LO[2]=0;return db}
 for(let it=0;it<3;it++){repere(ch,tab,u);u+=(x-FRM[0])*FRM[13]+(y-FRM[1])*FRM[14]+(z-FRM[2])*FRM[15]}
 repere(ch,tab,u);const dx=x-FRM[0],dy=y-FRM[1],dz=z-FRM[2];LO[0]=u;LO[1]=dx*FRM[3]+dy*FRM[4]+dz*FRM[5];LO[2]=dx*FRM[6]+dy*FRM[7]+dz*FRM[8];return db}
// section d'un doigt au paramètre u : SD = [demi-largeur, décalage latéral du centre, rayon dorsal, rayon palmaire]
const SD=[0,0,0,0];
function sectionDoigt(ch,u){let f=(u-ch.u0)/ch.du;f=Math.max(0,Math.min(ch.n-1.001,f));const i=Math.floor(f),a=f-i;SD[0]=Math.max(.6,ch.hwE[i]*(1-a)+ch.hwE[i+1]*a);SD[1]=ch.cenE[i]*(1-a)+ch.cenE[i+1]*a;SD[2]=Math.max(.5,ch.RD[i]*(1-a)+ch.RD[i+1]*a);SD[3]=Math.max(.5,ch.RP[i]*(1-a)+ch.RP[i+1]*a)}
// distance approchée (négative dedans) au volume d'un doigt ; remplit LO
function dDoigt(ch,x,y,z,sq,tab){const db=localRepos(ch,x,y,z,sq,tab);if(db>ch.rmax+70)return db-ch.rmax;const u=LO[0];sectionDoigt(ch,u);const ql=LO[1]-SD[1],qh=LO[2],e=qh>=0?SD[2]:SD[3],n=ANAT.doigt.exposant,R=SD[0];
 const rho=Math.pow(Math.pow(Math.abs(ql)/R,n)+Math.pow(Math.abs(qh)/e,n),1/n),r=Math.hypot(ql,qh);let d=rho>=1?r*(1-1/rho):(rho-1)*Math.min(R,e);
 const uc=Math.max(ch.u0,Math.min(ch.uMax,u));if(uc!==u){const ax=Math.abs(u-uc);d=d>0?Math.hypot(d,ax):Math.max(d,ax)}return d}
// DÉGAGEMENT : dans le dessin, deux doigts voisins partagent le même trait de contour ; leurs largeurs mesurées se touchent ou se recouvrent de quelques px.
// Chaque doigt cède la moitié du recouvrement plus un jeu de JEU / 2 px natifs, du seul côté concerné : au repos, deux peaux voisines ne se traversent jamais.
const JEU=2;
function degage(){const V={index:["middle","thumb"],middle:["index","ring"],ring:["middle","little"],little:["ring"],thumb:["index"]},D={};
 for(const nom of NOMS){const ch=CH[nom];ch.hwE=Float32Array.from(ch.hw);ch.cenE=Float32Array.from(ch.cen)}
 for(const nom of NOMS){const ch=CH[nom],d=D[nom]=[new Float32Array(ch.n),new Float32Array(ch.n)];for(let i=0;i<ch.n;i++){const u=ch.u0+i*ch.du;if(u<=0)continue;for(let s=0;s<2;s++){const sg=s?1:-1;repere(ch,ch.tabRepos,u);const l=ch.cen[i]+sg*ch.hw[i],x=FRM[0]+FRM[3]*l,y=FRM[1]+FRM[4]*l,z=FRM[2]+FRM[5]*l;let dl=0;
    for(const g of V[nom]){const e=dDoigt(CH[g],x,y,z,CH[g].sqRepos,CH[g].tabRepos);if(e<JEU)dl=Math.max(dl,(JEU-e)/2)}
    d[s][i]=Math.min(dl,.45*ch.hw[i])}}}
 for(const nom of NOMS){const ch=CH[nom];let mx=0;for(let s=0;s<2;s++){const sg=s?1:-1,a=D[nom][s];for(let i=0;i<ch.n;i++){let v=0,w=0;for(let j=-3;j<=3;j++){const q=a[Math.max(0,Math.min(ch.n-1,i+j))];v=Math.max(v,q*(1-Math.abs(j)/8))}mx=Math.max(mx,v);ch.hwE[i]-=v/2;ch.cenE[i]-=sg*v/2}}ch.degage_max_px=+mx.toFixed(1)}}
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
// rayon de fusion d'un doigt avec la paume, selon la position le long du doigt : entier à la racine, nul au-delà de la première phalange (du métacarpien pour le pouce)
function rayonFusion(ch,u){const k0=ch.pouce?FUSION.pouce*ch.rref:FUSION.doigt*ch.hnom,fin=ch.pouce?ch.U[1]+.25*ch.L[1]:.55*ch.L[0],lg=ch.pouce?.5*ch.L[1]:.35*ch.L[0];return 2+k0*(1-sm((u-fin)/lg))}
// champ de la main : fusion de chaque doigt avec la paume, puis réunion simple des doigts entre eux (deux doigts ne se soudent pas au-delà de leur commissure)
const CD=new Float64Array(5),CU=new Float64Array(15);
function champ(x,y,z,detail){const dp=dPaume(x,y,z);let F=dp;for(let f=0;f<5;f++){const ch=CH[NOMS[f]],d=dDoigt(ch,x,y,z);CD[f]=d;if(detail){CU[f*3]=LO[0];CU[f*3+1]=LO[1];CU[f*3+2]=LO[2]}if(d>200)continue;const v=smin(dp,d,rayonFusion(ch,LO[0]));if(v<F)F=v}return F}
// extraction de la surface (tétraèdres de Kuhn : six par cube, toujours compatibles entre voisins, donc surface fermée sans arête de bord)
function construitPeau(){const t0=performance.now();prepareChamp();
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;const et=(x,y,m)=>{x0=Math.min(x0,x-m);x1=Math.max(x1,x+m);y0=Math.min(y0,y-m);y1=Math.max(y1,y+m)};
 for(let k=0;k<NST;k++){const s=ST[k];et(s[0]+s[2]*s[4],s[1]+s[3]*s[4],4);et(s[0]-s[2]*s[4],s[1]-s[3]*s[4],4);z0=Math.min(z0,ZM[k]-SEC[k].hP-SEC[k].w*.3);z1=Math.max(z1,ZM[k]+SEC[k].hD+SEC[k].w*.15)}
 for(const nom of NOMS){const ch=CH[nom];for(let i=0;i<ch.n;i++){const o=i*TC;et(ch.RT[o],ch.RT[o+1],ch.rmax+4);z0=Math.min(z0,ch.RT[o+2]-ch.rmax);z1=Math.max(z1,ch.RT[o+2]+ch.rmax)}}
 x0-=HV;y0-=HV;z0-=HV*1.5;z1+=HV*1.5;
 // grille : pas HV sur la main, pas HV × GROS sur l'avant-bras (surface lisse, peu de détail), rangées recentrées sur la ligne médiane du bras
 const GROS=DETAIL>1?2.2:2.4,Y=[],F=[],XC=[],xh=(x0+x1)/2,zc=(z0+z1)/2;let hx=0,hz=0;
 for(let y=y0;y<y1+HV*GROS;){const a=(y-W0[1])*AX[1],w=sm((-a-30)/150),f=1+(GROS-1)*w;let kb=0,m=1e9;for(let k=0;k<NST;k++){const e=Math.abs(ST[k][1]-y);if(e<m){m=e;kb=k}}const cx=xh+w*(ST[kb][0]-xh);
  let ex=0,ez=0;if(w>0){const s=ST[kb];ex=Math.abs(s[0]-cx)+s[4]+30;ez=Math.max(Math.abs(z0-zc),Math.abs(z1-zc))}if(w<1){ex=Math.max(ex,(x1-x0)/2+HV);ez=Math.max(ez,Math.max(Math.abs(z0-zc),Math.abs(z1-zc)))}
  hx=Math.max(hx,ex/(HV*f));hz=Math.max(hz,ez/(HV*f));Y.push(y);F.push(f);XC.push(cx);y+=HV*f}
 const ic=Math.ceil(hx)+1,kc=Math.ceil(hz)+1,nx=2*ic+1,ny=Y.length,nz=2*kc+1,NG=nx*ny*nz,V=new Float32Array(NG),pos=id=>{const i=id%nx,j=Math.floor(id/nx)%ny,k=Math.floor(id/(nx*ny)),h=HV*F[j];return [XC[j]+(i-ic)*h,Y[j],zc+(k-kc)*h]};
 for(let o=0;o<NG;o++){const p=pos(o);let v=champ(p[0],p[1],p[2]);if(v===0)v=1e-4;V[o]=v}
 const som=[],tri=[],cle=new Map(),KUHN=[[0,1,3,7],[0,1,5,7],[0,2,3,7],[0,2,6,7],[0,4,5,7],[0,4,6,7]],co=new Int32Array(8);
 const arete=(a,b)=>{const lo=a<b?a:b,hi=a<b?b:a,key=lo*NG+hi;let v=cle.get(key);if(v!==undefined)return v;const pa=pos(lo),pb=pos(hi);let t=V[lo]/(V[lo]-V[hi]);t=Math.max(.12,Math.min(.88,t));v=som.length/3;som.push(pa[0]+(pb[0]-pa[0])*t,pa[1]+(pb[1]-pa[1])*t,pa[2]+(pb[2]-pa[2])*t);cle.set(key,v);return v};
 const face=(a,b,c,dedans,dehors)=>{const A=a*3,B=b*3,C=c*3,ux=som[B]-som[A],uy=som[B+1]-som[A+1],uz=som[B+2]-som[A+2],vx=som[C]-som[A],vy=som[C+1]-som[A+1],vz=som[C+2]-som[A+2],p=pos(dedans),q=pos(dehors);
  if((uy*vz-uz*vy)*(q[0]-p[0])+(uz*vx-ux*vz)*(q[1]-p[1])+(ux*vy-uy*vx)*(q[2]-p[2])<0)tri.push(a,c,b);else tri.push(a,b,c)};
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const b=i+j*nx+k*nx*ny;let ng=0;for(let c=0;c<8;c++){co[c]=b+(c&1)+((c>>1)&1)*nx+((c>>2)&1)*nx*ny;if(V[co[c]]<0)ng++}if(ng===0||ng===8)continue;
  for(const T of KUHN){const id=[co[T[0]],co[T[1]],co[T[2]],co[T[3]]],I=[],O=[];for(const q of id)(V[q]<0?I:O).push(q);
   if(I.length===1){face(arete(I[0],O[0]),arete(I[0],O[1]),arete(I[0],O[2]),I[0],O[0])}
   else if(I.length===3){face(arete(O[0],I[0]),arete(O[0],I[1]),arete(O[0],I[2]),I[0],O[0])}
   else if(I.length===2){const a=arete(I[0],O[0]),b2=arete(I[0],O[1]),c=arete(I[1],O[1]),d=arete(I[1],O[0]);face(a,b2,c,I[0],O[0]);face(a,c,d,I[0],O[0])}}}
 const nv=som.length/3;if(nv>65535)throw new Error("maillage trop dense : "+nv+" sommets");const P=new Float32Array(som),I=new Uint16Array(tri);
 // régularisation des triangles (deux passes de lissage par les voisins), puis retour exact sur la surface du champ
 const vo=Array.from({length:nv},()=>new Set());for(let i=0;i<I.length;i+=3){const a=I[i],b=I[i+1],c=I[i+2];vo[a].add(b).add(c);vo[b].add(a).add(c);vo[c].add(a).add(b)}
 const Q=new Float32Array(nv*3);for(let pass=0;pass<2;pass++){for(let v=0;v<nv;v++){let sx=0,sy=0,sz=0;for(const w of vo[v]){sx+=P[w*3];sy+=P[w*3+1];sz+=P[w*3+2]}const n=vo[v].size||1;Q[v*3]=P[v*3]*.5+sx/n*.5;Q[v*3+1]=P[v*3+1]*.5+sy/n*.5;Q[v*3+2]=P[v*3+2]*.5+sz/n*.5}P.set(Q)
  for(let it=0;it<2;it++)for(let v=0;v<nv;v++){const x=P[v*3],y=P[v*3+1],z=P[v*3+2],e=1.5,f=champ(x,y,z),gx=(champ(x+e,y,z)-champ(x-e,y,z))/(2*e),gy=(champ(x,y+e,z)-champ(x,y-e,z))/(2*e),gz=(champ(x,y,z+e)-champ(x,y,z-e))/(2*e),g2=gx*gx+gy*gy+gz*gz;if(g2<1e-4)continue;const s=Math.max(-HV*.5,Math.min(HV*.5,f/Math.sqrt(g2)))/Math.sqrt(g2);P[v*3]=x-gx*s;P[v*3+1]=y-gy*s;P[v*3+2]=z-gz*s}}
 // attaches : pour chaque sommet, part de la paume et des doigts (deux au plus), coordonnées dans le repère de chaque doigt ; ancre de la part « paume »
 const B={ch:new Int8Array(nv*2).fill(-1),w:new Float32Array(nv*2),u:new Float32Array(nv*2),l:new Float32Array(nv*2),h:new Float32Array(nv*2),wp:new Float32Array(nv),st:new Float32Array(nv),dom:new Int8Array(nv)},anc=new Float32Array(P);
 for(let v=0;v<nv;v++){const x=P[v*3],y=P[v*3+1],z=P[v*3+2];champ(x,y,z,true);const dp=PD[0],st=PD[1],cap=Math.max(0,st-(NST-1));B.st[v]=st;let dm=1e9,fm=-1;for(let f=0;f<5;f++)if(CD[f]<dm){dm=CD[f];fm=f}
  const ch=CH[NOMS[fm]],um=CU[fm*3],kb=Math.max(.6*rayonFusion(ch,um)+1,ch.pouce?5+9*(1-sm((um-ch.U[1])/(.4*ch.L[1]))):8);let Pp=1-sm((dp-dm+kb)/(2*kb));if(dm<45)Pp*=1-sm(cap/.7);if(dm>60)Pp=1;
  /* base du pouce : la part de la paume ne dépend plus de l'écart entre les deux volumes (le métacarpien du pouce est noyé dans la paume) mais de l'éloignement à l'axe du pouce, en rayons de sa section : la peau de la paume accompagne l'éminence thénar sur une large bande, sans frontière nette */
  if(ch.pouce&&dm<=60){sectionDoigt(ch,um);const ql=CU[fm*3+1]-SD[1],qh=CU[fm*3+2],ee=qh>=0?SD[2]:SD[3],nn=ANAT.doigt.exposant,rho=Math.pow(Math.pow(Math.abs(ql)/SD[0],nn)+Math.pow(Math.abs(qh)/ee,nn),1/nn),mix=sm((um-ch.U[1])/(.4*ch.L[1]));Pp=sm((rho-1)/FUSION.thenar)*(1-mix)+Pp*mix}
  /* partage entre deux doigts : seulement là où leurs deux surfaces se confondent (fond de la commissure), jamais sur le flanc libre d'un doigt */const a=[];let sa=0;for(let f=0;f<5;f++){const e=Math.max(0,CD[f]-dm),sg=FUSION.sigma+FUSION.palmure*(1-sm(e/6)),w=Math.exp(-e/sg);if(w>.03)a.push([w,f])}a.sort((p,q)=>q[0]-p[0]);a.length=Math.min(2,a.length);sa=a.reduce((s,q)=>s+q[0],0);
  if(Pp>.995){Pp=1}else{if(Pp<.005)Pp=0;a.forEach((q,i)=>{const f=q[1];B.ch[v*2+i]=f;B.w[v*2+i]=(1-Pp)*q[0]/sa;B.u[v*2+i]=CU[f*3];B.l[v*2+i]=CU[f*3+1];B.h[v*2+i]=CU[f*3+2]})}
  B.wp[v]=Pp;B.dom[v]=Pp>=.5?-1:a[0][1];
  // l'ancre suit le retour du doigt le plus proche de la pose d'extraction à la pose du dessin (déplacement nul avant le pivot, de quelques px dans la commissure)
  if(dm<kb+40){const g=1-sm((dm-kb)/40),u=CU[fm*3],l=CU[fm*3+1],h=CU[fm*3+2];pointDoigt(ch,ch.RT,ch.plR,u,l,h);const ax=DP[0],ay=DP[1],az=DP[2];pointDoigt(ch,ch.tabRepos,ch.plRepos,u,l,h);anc[v*3]+=g*(DP[0]-ax);anc[v*3+1]+=g*(DP[1]-ay);anc[v*3+2]+=g*(DP[2]-az)}}
 MESH={nv,extraction:P,anc,I,B,grille:[nx,ny,nz]};
 // pose du dessin (repos) : mêmes os, écartement nul ; normales au repos, coordonnées de texture, groupes de dessin (un par texture d'origine)
 const repos=new Float32Array(nv*3),tabs={},pls={};for(const n of NOMS){tabs[n]=CH[n].tabRepos;pls[n]=CH[n].plRepos}deforme(tabs,pls,null,repos,[0,0,0,0,1]);
 /* RÉ-ATTACHE AU REPOS : le retour de la pose d'extraction à la pose du dessin froisse un peu la peau au fond des commissures et à la base du pouce.
    Les sommets de ces zones (partagés entre deux doigts, ou bordant un pli de plus de 50° entre deux facettes) et leurs voisins sont lissés,
    puis TOUS les sommets sont ré-attachés à leurs os dans la pose du dessin : la pose de repos est exactement cette surface lissée. */
 {const zone=new Uint8Array(nv),E=new Map(),nf=new Float32Array(3),ng=new Float32Array(3),nor=(t,o)=>{const a=I[t*3]*3,b=I[t*3+1]*3,c=I[t*3+2]*3,x=repos[b]-repos[a],y=repos[b+1]-repos[a+1],z=repos[b+2]-repos[a+2],X=repos[c]-repos[a],Y=repos[c+1]-repos[a+1],Z=repos[c+2]-repos[a+2];o[0]=y*Z-z*Y;o[1]=z*X-x*Z;o[2]=x*Y-y*X;const l=Math.hypot(o[0],o[1],o[2])||1;o[0]/=l;o[1]/=l;o[2]/=l};
  for(let v=0;v<nv;v++)if(B.ch[v*2+1]>=0&&B.w[v*2+1]>.02)zone[v]=1;
  for(let t=0;t<I.length/3;t++)for(let k=0;k<3;k++){const a=I[t*3+k],b=I[t*3+(k+1)%3],key=a<b?a*65536+b:b*65536+a,o=E.get(key);if(o===undefined)E.set(key,t);else{nor(t,nf);nor(o,ng);if(nf[0]*ng[0]+nf[1]*ng[1]+nf[2]*ng[2]<.64){zone[a]=1;zone[b]=1}}}
  for(let r=0;r<3;r++){const z2=Uint8Array.from(zone);for(let v=0;v<nv;v++)if(zone[v])for(const w of vo[v])z2[w]=1;zone.set(z2)}
  let nz=0;for(let v=0;v<nv;v++)nz+=zone[v];for(let it=0;it<8;it++){Q.set(repos);for(let v=0;v<nv;v++){if(!zone[v])continue;let sx=0,sy=0,sz=0;for(const w of vo[v]){sx+=Q[w*3];sy+=Q[w*3+1];sz+=Q[w*3+2]}const n=vo[v].size;repos[v*3]=Q[v*3]*.5+sx/n*.5;repos[v*3+1]=Q[v*3+1]*.5+sy/n*.5;repos[v*3+2]=Q[v*3+2]*.5+sz/n*.5}}
  for(let v=0;v<nv;v++){const x=repos[v*3],y=repos[v*3+1],z=repos[v*3+2];anc[v*3]=x;anc[v*3+1]=y;anc[v*3+2]=z;for(let s2=0;s2<2;s2++){const f=B.ch[v*2+s2];if(f<0)continue;const c=CH[NOMS[f]];localRepos(c,x,y,z,c.sqRepos,c.tabRepos);B.u[v*2+s2]=LO[0];B.l[v*2+s2]=LO[1];B.h[v*2+s2]=LO[2]}}
  MESH.sommets_lisses=nz;deforme(tabs,pls,null,repos,[0,0,0,0,1])}
 const N=new Float32Array(nv*3);normales(repos,I,N);const t=new Float32Array(nv*3);for(let v=0;v<nv;v++){t[v*3]=repos[v*3];t[v*3+1]=repos[v*3+1];t[v*3+2]=N[v*3+2]}
 const G={palm:[]};for(const n of NOMS)G[n]=[];const TG=new Int8Array(I.length/3);for(let i=0;i<I.length;i+=3){const d=[B.dom[I[i]],B.dom[I[i+1]],B.dom[I[i+2]]],g=d[0]===d[1]||d[0]===d[2]?d[0]:d[1]===d[2]?d[1]:d[0];TG[i/3]=g;G[g<0?"palm":NOMS[g]].push(I[i],I[i+1],I[i+2])}
 for(const k in G)G[k]=new Uint16Array(G[k]);
 Object.assign(MESH,{repos,rest:repos,t,N,G,TG,construction_ms:Math.round(performance.now()-t0)});ZN=null;return MESH}
// --- mobilité des métacarpiens de l'annulaire et de l'auriculaire (OPTION, désactivée par défaut : deux articulations passives de plus, à valider) ---
// rotation autour d'un axe transversal placé à la base des métacarpiens (articulations carpo-métacarpiennes), vers la face palmaire ; elle suit la flexion MCP du doigt
const VOUTE={actif:/voute=1/.test(location.hash),max:[0,0,10,22,0],base:.18};let VC=null;
function prepareVoute(){const d=Math.hypot(PV.middle_mcp[0]-W0[0],PV.middle_mcp[1]-W0[1]),lat=n=>(CH[n].J[0][0]-W0[0])*LATM[0]+(CH[n].J[0][1]-W0[1])*LATM[1];VC={c:[W0[0]+AX[0]*d*VOUTE.base,W0[1]+AX[1]*d*VOUTE.base],zc:0,lm:lat("middle"),lr:lat("ring"),ll:lat("little"),d}}
function angleVoute(l,psi){const t1=(l-VC.lm)/(VC.lr-VC.lm);if(t1<=.3)return 0;if(t1<1)return psi[2]*sm((t1-.3)/.7);return psi[2]+(psi[3]-psi[2])*sm((l-VC.lr)/(VC.ll-VC.lr))}
const DP=[0,0,0];
function tourne(x,y,z,a){const dx=x-VC.c[0],dy=y-VC.c[1],du=dx*AX[0]+dy*AX[1];if(du<=0||!a){DP[0]=x;DP[1]=y;DP[2]=z;return}const l=dx*LATM[0]+dy*LATM[1],dz=z-VC.zc,c=Math.cos(a),s=Math.sin(a),u2=du*c+dz*s,z2=-du*s+dz*c;DP[0]=VC.c[0]+AX[0]*u2+LATM[0]*l;DP[1]=VC.c[1]+AX[1]*u2+LATM[1]*l;DP[2]=VC.zc+z2}
function paumeMobile(x,y,z,psi){const dx=x-VC.c[0],dy=y-VC.c[1],du=dx*AX[0]+dy*AX[1];if(du<=0){DP[0]=x;DP[1]=y;DP[2]=z;return}tourne(x,y,z,angleVoute(dx*LATM[0]+dy*LATM[1],psi)*sm(du/(.35*VC.d)))}
// déformation : chaque sommet suit la paume et les doigts qui le portent, selon ses poids
function plisDe(ch,sq){const m=[null,null,null],mp=[0,0,0],mw=[0,0,0],an=sq.an;for(let k=ch.pouce?1:0;k<3;k++){const fx=an?Math.abs(an.pitch[k])+(ch.pouce||k?Math.abs(an.yaw[k]):0):0;mw[k]=sm((fx-8*RAD)/(18*RAD));if(mw[k]<=0)continue;const A=k?sq.F[k-1]:sq.pre,Bq=sq.F[k],v=[A.T[0]+Bq.T[0],A.T[1]+Bq.T[1],A.T[2]+Bq.T[2]],l=Math.hypot(v[0],v[1],v[2]);if(l>1e-3){m[k]=[v[0]/l,v[1]/l,v[2]/l];mp[k]=dot(sq.P[k],m[k])}}return {m,mp,mw}}
function pointDoigt(ch,tab,pl,u,l,h){repere(ch,tab,u);const pli=FRM[16];if(pli>0)h*=h>0?1+ANAT.pli.saillie*pli:1-ANAT.pli.compression*pli;   // dans un pli : la jointure saille au dos, la chair se comprime côté paume
 let x=l*FRM[3]+h*FRM[6],y=l*FRM[4]+h*FRM[7],z=l*FRM[5]+h*FRM[8];
 const hc=x*FRM[9]+y*FRM[10]+z*FRM[11],hmax=.8*FRM[12];if(hc>hmax){const q=hmax-hc;x+=FRM[9]*q;y+=FRM[10]*q;z+=FRM[11]*q}          // jamais au-delà du centre de courbure
 x+=FRM[0];y+=FRM[1];z+=FRM[2];
 for(let k=0;k<3;k++){const mk=pl.m[k];if(!mk)continue;const du=u-ch.U[k];if(Math.abs(du)>=ch.ZP[k])continue;const cote=du<0?-1:1,q=(x*mk[0]+y*mk[1]+z*mk[2]-pl.mp[k])*cote;if(q<.75){const e=(.75-q)*cote*pl.mw[k];x+=mk[0]*e;y+=mk[1]*e;z+=mk[2]*e}}   // la peau ne franchit pas le plan bissecteur du pli
 DP[0]=x;DP[1]=y;DP[2]=z}
// APPUI : la peau d'un doigt ne traverse pas la paume. Un sommet qui y entrerait est ramené sur sa surface (jeu de JEU / 2 px), le long de la normale de la paume :
// la chair s'aplatit contre la paume au lieu de la pénétrer. Règle générale (pouce posé le long de la paume, pulpes dans le poing), sans réglage par pose.
function appui(){const x=DP[0],y=DP[1],z=DP[2],d=dPaume(x,y,z);if(d>=JEU/2)return;const e=2;let gx=dPaume(x+e,y,z)-dPaume(x-e,y,z),gy=dPaume(x,y+e,z)-dPaume(x,y-e,z),gz=dPaume(x,y,z+e)-dPaume(x,y,z-e);const l=Math.hypot(gx,gy,gz);if(l<1e-6)return;const k=(JEU/2-d)/l;DP[0]=x+gx*k;DP[1]=y+gy*k;DP[2]=z+gz*k}
function deforme(tab,pl,psi,out,act){const B=MESH.B,R=MESH.anc,nv=MESH.nv,vo=!!(VOUTE.actif&&psi&&(psi[2]||psi[3]));for(let v=0;v<nv;v++){const wp=B.wp[v];let x=R[v*3],y=R[v*3+1],z=R[v*3+2];
  if(vo&&wp>0){paumeMobile(x,y,z,psi);x=DP[0];y=DP[1];z=DP[2]}
  if(wp<1){x*=wp;y*=wp;z*=wp;for(let s=0;s<2;s++){const f=B.ch[v*2+s];if(f<0)continue;const nom=NOMS[f],w=B.w[v*2+s];pointDoigt(CH[nom],tab[nom],pl[nom],B.u[v*2+s],B.l[v*2+s],B.h[v*2+s]);if(act&&act[f]&&B.u[v*2+s]>CH[nom].uLibre)appui();if(vo&&psi[f])tourne(DP[0],DP[1],DP[2],psi[f]);x+=DP[0]*w;y+=DP[1]*w;z+=DP[2]*w}}
  out[v*3]=x;out[v*3+1]=y;out[v*3+2]=z}}
