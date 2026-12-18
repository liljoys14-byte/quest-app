/* ===== N.59 · CONTACTS DE LA PEAU (option CX.peau) =====
   Chaque doigt est décrit par un CHAMP IMPLICITE tiré de sa propre peau au repos : pour chaque section (tous les 3 px le long des os) et chaque direction autour de l'os (NB secteurs),
   le rayon de la peau. Un point est dans le doigt si sa distance à l'os est plus petite que ce rayon (même règle de pli que la peau : saillie au dos, compression côté paume).
   Contact de deux surfaces : la profondeur d'un sommet dans l'autre doigt (ou d'un doigt dans la paume) est corrigée en partageant l'enfoncement entre les deux côtés,
   au prorata de l'ÉPAISSEUR DE TISSUS MOUS de chaque côté (hypothèses ANAT.tissus, en fraction du rayon local : pulpe et face palmaire épaisses, dos mince) : le côté le plus mou cède le plus.
   Aucune valeur en pixels : tout est proportionnel aux dimensions locales du doigt ou à l'épaisseur locale de la main. */
const NBS=24,CP={pret:false,ms:0,poussees:0,profonds:0,tests:0};
ANAT.tissus={palmaire:.35,lateral:.20,dorsal:.08,paume:.10};
function prepPeau(){const B=MESH.B,nv=MESH.nv,R=MESH.repos;CP.T=[];CP.L=[];
 for(let f=0;f<5;f++){const ch=CH[NOMS[f]],n=ch.n,T=new Float32Array(n*NBS);const L=[];
  for(let v=0;v<nv;v++)for(let s=0;s<2;s++){if(B.ch[v*2+s]!==f||B.w[v*2+s]<.5)continue;const u=B.u[v*2+s],l=B.l[v*2+s],h=B.h[v*2+s],i=Math.round((u-ch.u0)/ch.du);if(i<0||i>=n)continue;const r=Math.hypot(l,h);let a=Math.round((Math.atan2(h,l)/(2*Math.PI)+1)*NBS)%NBS;if(r>T[i*NBS+a])T[i*NBS+a]=r;if(u>ch.ZJ[0]&&B.dom[v]===f)L.push(v)}
  // secteurs vides : complétés par les voisins (angle, puis sections), puis lissés d'un cran
  for(let it=0;it<NBS;it++)for(let i=0;i<n;i++)for(let a=0;a<NBS;a++){if(T[i*NBS+a]>0)continue;const p=T[i*NBS+(a+NBS-1)%NBS],q=T[i*NBS+(a+1)%NBS];if(p>0||q>0)T[i*NBS+a]=p>0&&q>0?(p+q)/2:Math.max(p,q)}
  for(let it=0;it<n;it++){let ch2=false;for(let i=0;i<n;i++)for(let a=0;a<NBS;a++){if(T[i*NBS+a]>0)continue;const p=i>0?T[(i-1)*NBS+a]:0,q=i<n-1?T[(i+1)*NBS+a]:0;if(p>0||q>0){T[i*NBS+a]=Math.max(p,q);ch2=true}}if(!ch2)break}
  CP.T.push(T);CP.L.push(Uint32Array.from(L))}
 // sommets de la paume (non portés par un doigt) côté palmaire, pour qu'elle cède elle aussi sous un doigt
 const LP=[];for(let v=0;v<nv;v++)if(B.wp[v]>=.5&&B.dom[v]<0)LP.push(v);CP.LP=Uint32Array.from(LP);
 CP.d0=null;CP.pret=true}
// profondeur d'un point dans le doigt f (champ implicite), pour la pose donnée par tab / sq ; écrit CPR = [profondeur, direction sortante x, y, z, épaisseur molle du doigt en ce point] ; renvoie faux si le point est loin
const CPR=new Float64Array(5);
function dansDoigt(f,tab,sq,x,y,z){const ch=CH[NOMS[f]],P=sq.P;let bu=-1,bd=1e18;
 for(let k=0;k<3;k++){const a=P[k],b=P[k+1],abx=b[0]-a[0],aby=b[1]-a[1],abz=b[2]-a[2],L2=abx*abx+aby*aby+abz*abz;let t=((x-a[0])*abx+(y-a[1])*aby+(z-a[2])*abz)/L2;t=t<0?0:t>1?1:t;const dx=x-a[0]-abx*t,dy=y-a[1]-aby*t,dz=z-a[2]-abz*t,d=dx*dx+dy*dy+dz*dz;if(d<bd){bd=d;bu=ch.U[k]+t*ch.L[k]}}
 let u=bu;for(let it=0;it<2;it++){repere(ch,tab,u);u+=(x-FRM[0])*FRM[13]+(y-FRM[1])*FRM[14]+(z-FRM[2])*FRM[15];if(u<ch.u0)u=ch.u0;if(u>ch.uMax)return false}
 if(u<=ch.ZJ[0])return false;repere(ch,tab,u);const ox=x-FRM[0],oy=y-FRM[1],oz=z-FRM[2],l=ox*FRM[3]+oy*FRM[4]+oz*FRM[5],h=ox*FRM[6]+oy*FRM[7]+oz*FRM[8],ax=ox*FRM[13]+oy*FRM[14]+oz*FRM[15];if(Math.abs(ax)>ch.du*2)return false;
 const pli=FRM[16];let L=l,H=h;if(pli>0){L/=1+ANAT.pli.lateral*pli*(h>0?.5:1);H/=h>0?1+ANAT.pli.saillie*pli:1-ANAT.pli.compression*pli}
 const r=Math.hypot(L,H);const fi=(u-ch.u0)/ch.du,i=Math.min(ch.n-2,Math.max(0,Math.floor(fi))),ti=fi-i,an=(Math.atan2(H,L)/(2*Math.PI)+1)*NBS,a0=Math.floor(an)%NBS,ta=an-Math.floor(an),a1=(a0+1)%NBS,T=CP.T[f];
 const R=(T[i*NBS+a0]*(1-ta)+T[i*NBS+a1]*ta)*(1-ti)+(T[(i+1)*NBS+a0]*(1-ta)+T[(i+1)*NBS+a1]*ta)*ti;if(R<=0||r>=R)return false;
 CP.tests++;const s=H/(r||1),mou=ANAT.tissus.lateral+(s<0?-s*(ANAT.tissus.palmaire-ANAT.tissus.lateral):s*(ANAT.tissus.dorsal-ANAT.tissus.lateral));
 if(r<.3*R){CP.profonds++;return false}
 // direction sortante : radiale dans la section (dans le repère réel, pli compris)
 let dx=l*FRM[3]+h*FRM[6],dy=l*FRM[4]+h*FRM[7],dz=l*FRM[5]+h*FRM[8];const dl=Math.hypot(dx,dy,dz)||1;CPR[0]=(R-r)*(Math.hypot(l,h)/(r||1));CPR[1]=dx/dl;CPR[2]=dy/dl;CPR[3]=dz/dl;CPR[4]=mou*R;return true}
// épaisseur molle d'un sommet de doigt d'après sa place dans la section de repos (même règle)
function mouSommet(v,f){const B=MESH.B;for(let s=0;s<2;s++)if(B.ch[v*2+s]===f){const l=B.l[v*2+s],h=B.h[v*2+s],r=Math.hypot(l,h)||1,q=h/r;return (ANAT.tissus.lateral+(q<0?-q*(ANAT.tissus.palmaire-ANAT.tissus.lateral):q*(ANAT.tissus.dorsal-ANAT.tissus.lateral)))*r}return 1}
// sphère englobante d'un doigt pour la pose (centre et rayon : os + plus grand rayon de section)
function sphereDoigt(f,sq){const P=sq.P,ch=CH[NOMS[f]];let cx=(P[1][0]+P[3][0])/2,cy=(P[1][1]+P[3][1])/2,cz=(P[1][2]+P[3][2])/2,r=0;for(let k=1;k<4;k++)r=Math.max(r,Math.hypot(P[k][0]-cx,P[k][1]-cy,P[k][2]-cz));if(!ch._rmax){let m=0;for(const v of CP.T[f])if(v>m)m=v;ch._rmax=m}return [cx,cy,cz,r+ch._rmax+ch.ZJ[2]]}
const CPD={};
function contactsDoigts(tab,sqs,out,bouge){if(!CP.pret)prepPeau();const c0=performance.now(),nv=MESH.nv;let D=CPD.D;if(!D||D.length!==nv*3){D=CPD.D=new Float32Array(nv*3);CPD.vu=new Uint8Array(nv)}const vu=CPD.vu,list=[];
 const SP=[];for(let f=0;f<5;f++)SP.push(sphereDoigt(f,sqs[NOMS[f]]));
 const ajoute=(v,dx,dy,dz)=>{const o=v*3;if(!vu[v]){vu[v]=1;list.push(v);D[o]=dx;D[o+1]=dy;D[o+2]=dz}else{if(Math.abs(dx)>Math.abs(D[o]))D[o]=dx;if(Math.abs(dy)>Math.abs(D[o+1]))D[o+1]=dy;if(Math.abs(dz)>Math.abs(D[o+2]))D[o+2]=dz}};
 // 1 doigt contre doigt (le pouce compris), dans les deux sens : chacun cède au prorata de ses tissus mous
 for(let a=0;a<5;a++)for(let b=0;b<5;b++){if(a===b)continue;if(bouge!==undefined&&!((bouge>>a)&1)&&!((bouge>>b)&1))continue;const A=SP[a],Bs=SP[b];if(Math.hypot(A[0]-Bs[0],A[1]-Bs[1],A[2]-Bs[2])>A[3]+Bs[3])continue;
  const L=CP.L[a],tb=tab[NOMS[b]],sb=sqs[NOMS[b]];for(let i=0;i<L.length;i++){const v=L[i],o=v*3,x=out[o],y=out[o+1],z=out[o+2];if(Math.hypot(x-Bs[0],y-Bs[1],z-Bs[2])>Bs[3])continue;
   if(!dansDoigt(b,tb,sb,x,y,z))continue;const ma=mouSommet(v,a),k=CPR[0]*ma/(ma+CPR[4]);ajoute(v,CPR[1]*k,CPR[2]*k,CPR[3]*k)}}
 // 2 paume contre doigt : les sommets de la paume entrés dans un doigt cèdent de leur part (épaisseur molle = ANAT.tissus.paume × épaisseur locale de la main) ; la part du doigt est faite par l'appui
 if(ANAT.tissus.paume>0)for(let b=0;b<5;b++){if(bouge!==undefined&&!((bouge>>b)&1))continue;const Bs=SP[b],tb=tab[NOMS[b]],sb=sqs[NOMS[b]],L=CP.LP;for(let i=0;i<L.length;i++){const v=L[i],o=v*3,x=out[o],y=out[o+1],z=out[o+2];if(Math.abs(x-Bs[0])>Bs[3]||Math.abs(y-Bs[1])>Bs[3]||Math.abs(z-Bs[2])>Bs[3])continue;
   if(!dansDoigt(b,tb,sb,x,y,z))continue;let ep=20;if(paumeZ(x,y))ep=PZ[1]-PZ[0];const mp=ANAT.tissus.paume*ep,k=CPR[0]*mp/(mp+CPR[4]);ajoute(v,CPR[1]*k,CPR[2]*k,CPR[3]*k)}}
 for(const v of list){const o=v*3;out[o]+=D[o];out[o+1]+=D[o+1];out[o+2]+=D[o+2];vu[v]=0}CP.poussees=list.length;CP.ms+=performance.now()-c0}
// option CX.appuiTout : l'appui sur la paume s'applique à toute la peau du doigt au-delà du centre de l'articulation MCP (et non plus seulement à sa partie libre) : pli palmaire de la MCP
function listesAppui(){if(CP.LA)return CP.LA;const B=MESH.B,nv=MESH.nv,L=[[],[],[],[],[]];for(let v=0;v<nv;v++){const f=B.dom[v];if(f<0)continue;const uf=B.ch[v*2]===f?B.u[v*2]:B.u[v*2+1];if(uf>CX.uAppui*CH[NOMS[f]].ZJ[0])L[f].push(v)}return CP.LA=L.map(a=>Uint32Array.from(a))}
// option CX.biss : le PLI PALMAIRE DE LA MCP. Le plan bissecteur de chaque articulation MCP (déjà respecté par la peau du doigt) l'est aussi par la peau de la paume et des raccords voisins :
// un sommet de paume qui passerait du côté du doigt fléchi est ramené sur ce plan (la chair de la paume se comprime au lieu de traverser la phalange). Sommets concernés : au repos, à moins de CX.rBiss
// largeurs de doigt de l'articulation, et non portés majoritairement par ce doigt.
function listesBiss(){if(CP.LB&&CP.LBr===CX.rBiss)return CP.LB;const B=MESH.B,R=MESH.repos,nv=MESH.nv,L=[];for(let f=0;f<5;f++){const ch=CH[NOMS[f]],J=ch.J[0],rr=CX.rBiss*(ch.hnom||ch.rref||20),a=[];for(let v=0;v<nv;v++){if(B.dom[v]===f)continue;const d=Math.hypot(R[v*3]-J[0],R[v*3+1]-J[1]);if(d<rr)a.push(v)}L.push(Uint32Array.from(a))}CP.LBr=CX.rBiss;return CP.LB=L}
function bissMCP(pl,out,bouge){const L=listesBiss();let n=0;for(let f=0;f<5;f++){if(bouge!==undefined&&!((bouge>>f)&1))continue;const P=pl[NOMS[f]],mk=P.m[0];if(!mk)continue;const mp=P.mp[0],w=P.mw[0],A=L[f];
  for(let i=0;i<A.length;i++){const o=A[i]*3,q=-(out[o]*mk[0]+out[o+1]*mk[1]+out[o+2]*mk[2]-mp);if(q<.75){const e=-(.75-q)*w;out[o]+=mk[0]*e;out[o+1]+=mk[1]*e;out[o+2]+=mk[2]*e;n++}}}CP.biss=n}
