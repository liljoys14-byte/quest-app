/* ===== N.59 · REFONTE DES CONTACTS (options OPT.cx, toutes réversibles : OPT.cx éteint = résolveur N.56 inchangé) =====
   CX.rapide   essai allégé : les mêmes échantillons, calculés sans objets intermédiaires (résultat identique)
   CX.cache    réutilisation par doigt : un doigt dont ni la consigne ni les obstacles n'ont changé garde son résultat (résultat identique)
   CX.pas      un échantillon tous les « pas » anneaux (2 = N.56 ; 4 = volumes de collision simplifiés)
   CX.moins    itérations retirées à chaque recherche (0 = N.56 ; calcul adaptatif : précision moindre quand la main est petite à l'écran)
   CX.appui    appui hiérarchique : les sommets d'un doigt ne sont comparés à la paume que si le doigt, puis l'anneau, en sont assez près (résultat identique) */
const CX={rpeau:false,biss2av:false,comp:false,tolK:3/629,biss2:false,jeuBiss:.02,margeP:0,mc:false,mcT:.04,mcH:.016,mcIt:3,mcOpp:.2,mcSoi:0,mcLisse:2,decale:false,ell:false,biss:false,rBiss:1.5,peau:false,appuiTout:false,uAppui:0,rapide:true,cache:true,hier:true,partiel:true,seq:false,prec:.25,marche:6,bloque:0,repli:0,repli2:0,pas:2,moins:0,appui:true,v:0,reutil:0,calc:0,ann:0,annTot:0},CXM=new WeakMap();
function echPrep(ch,pas){const S=[];for(let r=0;r<ch.nr;r+=pas){const u=ch.ur[r];if(u<ch.L[0]*0.5)continue;const i=ch.ri[r],rr=(ch.rd[r]+ch.rp[r])/2;let z=-1,k=u<ch.U[1]?0:u<ch.U[2]?1:2,s=0;
   for(let q=0;q<3;q++){const Z=ch.ZJ[q],du=u-ch.U[q];if(du>-Z&&du<Z){z=q;s=(du+Z)/(2*Z);break}}
   S.push(z,k,s,u-ch.U[k],ch.pouce?0:ch.cen[i],ch.pouce&&u<ch.U[1]?Math.min(rr,ch.rref):rr,u<ch.uLibre?-u:u,ch.pouce&&u<ch.U[1]?Math.min(ch.hw[i],ch.rref):ch.hw[i])}
 const n=S.length/8,T=[],Z=new Int32Array(n),K=new Int32Array(n),RD=new Float64Array(n),RP=new Float64Array(n);{let j=0;for(let r=0;r<ch.nr;r+=pas){if(ch.ur[r]<ch.L[0]*0.5)continue;RD[j]=ch.rd[r];RP[j]=ch.rp[r];j++}}for(let i=0;i<n;i++){Z[i]=S[i*8];K[i]=S[i*8+1]}for(let i=0;i<16;i++){const t=new Float64Array(n*6);t.ex=new Float64Array(n*5);T.push(t)}const D=[0,0,0,n];for(let i=0;i<n;i++){const dep=Z[i]>=0?Z[i]:K[i];if(dep<1)D[1]=i+1;if(dep<2)D[2]=i+1}const TS=[0,1,2].map(g=>{const t=new Float64Array((n-D[g])*6);t.ex=new Float64Array((n-D[g])*5);return t});const SF=Float64Array.from(S);if(CX.rpeau&&MESH.B)rayonsPeau(ch,SF,n,RD,RP);return {S:SF,Z,K,n,T,i:0,pas,D,TS,RD,RP,rp:CX.rpeau}}
// VOLUMES TIRÉS DE LA PEAU (option CX.rpeau) : l'épaisseur de chaque anneau d'échantillons (côté dos, côté paume, et son rayon moyen) est mesurée sur la VRAIE peau au repos
// (sommets portés à plus de moitié par ce doigt, dans la tranche de l'anneau), au lieu des sections estimées ; même règle pour tout membre (rien de propre à la main).
function rayonsPeau(ch,S,n,RD,RP){const B=MESH.B,nv=MESH.nv,f=NOMS.findIndex(m=>CH[m]===ch);if(f<0)return;const U=[];for(let j=0;j<n;j++)U.push(S[j*8+3]+ch.U[S[j*8+1]]);
 const d=n>1?Math.abs(U[1]-U[0])/2+1:10,mxD=new Float64Array(n),mxP=new Float64Array(n);for(let v=0;v<nv;v++)for(let s=0;s<2;s++){if(B.ch[v*2+s]!==f||B.w[v*2+s]<.5)continue;const u=B.u[v*2+s],h=B.h[v*2+s];for(let j=0;j<n;j++){if(Math.abs(u-U[j])>d)continue;if(h>mxD[j])mxD[j]=h;if(-h>mxP[j])mxP[j]=-h}}
 for(let j=0;j<n;j++){if(!mxD[j]||!mxP[j])continue;RD[j]=mxD[j];RP[j]=mxP[j];S[j*8+5]=(mxD[j]+mxP[j])/2}}
// les essais écrivent dans 16 tampons tournants par doigt ; le résultat retenu d'un doigt est copié à la fin de sa résolution (voir resout)
function echR(ch,sq,seg){let Q=ch.ech59;if(!Q||Q.pas!==CX.pas||Q.rp!==CX.rpeau)Q=ch.ech59=echPrep(ch,CX.pas);const S=Q.S,ZZ=Q.Z,KK=Q.K,F=sq.F,P=sq.P;let j0=0,n=Q.n,E;if(seg===undefined){N59.essais++;E=Q.T[Q.i=(Q.i+1)&15]}else{N59.partiels++;j0=Q.D[seg];E=Q.TS[seg]}
 for(let j=j0,e=0,q=j0*8;j<n;j++,e+=6,q+=8){let x,y,z,lx,ly,lz;const o=S[q+4];
  if(ZZ[j]>=0){const k=ZZ[j],A=k?F[k-1]:sq.pre,B=F[k],Z=ch.ZJ[k],s=S[q+2],p=P[k],a=(1-s)*(1-s),c=s*s,AT=A.T,BT=B.T,ca=c-a;
   x=p[0]+(BT[0]*c-AT[0]*a)*Z;y=p[1]+(BT[1]*c-AT[1]*a)*Z;z=p[2]+(BT[2]*c-AT[2]*a)*Z;
   if(o){let tx=(1-s)*AT[0]+s*BT[0],ty=(1-s)*AT[1]+s*BT[1],tz=(1-s)*AT[2]+s*BT[2];const tl=Math.sqrt(tx*tx+ty*ty+tz*tz);tx/=tl;ty/=tl;tz/=tl;const AL=A.lat,BL=B.lat;
    lx=(1-s)*AL[0]+s*BL[0];ly=(1-s)*AL[1]+s*BL[1];lz=(1-s)*AL[2]+s*BL[2];const d=lx*tx+ly*ty+lz*tz;lx-=tx*d;ly-=ty*d;lz-=tz*d;const ll=Math.sqrt(lx*lx+ly*ly+lz*lz)||1;x+=lx/ll*o;y+=ly/ll*o;z+=lz/ll*o}}
  else{const k=KK[j],f=F[k],p=P[k],T=f.T,du=S[q+3];x=p[0]+T[0]*du;y=p[1]+T[1]*du;z=p[2]+T[2]*du;if(o){const L=f.lat;x+=L[0]*o;y+=L[1]*o;z+=L[2]*o}}
  E[e]=x;E[e+1]=y;E[e+2]=z;E[e+3]=S[q+5];E[e+4]=S[q+6];E[e+5]=S[q+7];
  if(CX.ell){const X=E.ex,g=(e/6)*5;let dx,dy,dz;if(ZZ[j]>=0){const k=ZZ[j],A=k?F[k-1]:sq.pre,B=F[k],s=S[q+2];dx=(1-s)*A.dor[0]+s*B.dor[0];dy=(1-s)*A.dor[1]+s*B.dor[1];dz=(1-s)*A.dor[2]+s*B.dor[2]}else{const f=F[KK[j]];dx=f.dor[0];dy=f.dor[1];dz=f.dor[2]}const dl=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;X[g]=dx/dl;X[g+1]=dy/dl;X[g+2]=dz/dl;X[g+3]=Q.RD[j];X[g+4]=Q.RP[j]}}
 return E}
function ECH(ch,sq,seg){return OPT.cx&&CX.rapide?echR(ch,sq,CX.partiel?seg:undefined):(OPT.cx&&CX.pas!==2?echPas(ch,sq):echantillons(ch,sq))}
function echPas(ch,sq){const E=echantillons(ch,sq),p=CX.pas/2;if(p===1)return E;const o=[];for(let i=0;i<E.length;i+=6*p)for(let j=0;j<6;j++)o.push(E[i+j]);return o}
const CXF={index:"index.mcp;index.pip;index.dip;index.abd".split(";"),middle:"middle.mcp;middle.pip;middle.dip;middle.abd".split(";"),ring:"ring.mcp;ring.pip;ring.dip;ring.abd".split(";"),little:"little.mcp;little.pip;little.dip;little.abd".split(";"),thumb:"thumb.abd;thumb.opp;thumb.mcp;thumb.ip".split(";")},
 CXC="barre;equip;thumb.abd;thumb.opp;index.mcp;index.pip;middle.mcp;middle.pip".split(";");
// clé d'un doigt : sa consigne, ce qui fixe la base du pouce et l'équipement, et la version du résultat de chaque doigt dont il dépend (voisin pour un doigt ; les quatre doigts pour le pouce)
function cleDoigt(nom,pose,cc){let k=CACHE.gen+"|"+ANAT.pulpe+"|"+(ANAT.pulpeK||0)+"|"+CX.pas+"|"+CX.moins+"|"+(CX.seq?CX.prec+"m"+CX.marche:0)+"|"+(CX.rapide?1:0)+(CX.partiel?1:0);for(const a of CXF[nom])k+="|"+pose[a];for(const a of CXC)k+="|"+pose[a];
 if(nom==="thumb"){for(const n of ["index","middle","ring","little"])k+="|"+(cc[n]?cc[n].v:-1)}else{const vz=VOISIN[nom];if(vz)k+="|"+(cc[vz[0]]?cc[vz[0]].v:-1)}return k}
// détection hiérarchique : sphère englobante des centres d'un doigt (bs = centre, rayon des centres, plus grand rayon d'échantillon) ; un échantillon trop loin de cette sphère ne peut pas toucher ce doigt
function bsDe(E){const n=E.length/6;if(!n)return E;let cx=0,cy=0,cz=0;for(let i=0;i<E.length;i+=6){cx+=E[i];cy+=E[i+1];cz+=E[i+2]}cx/=n;cy/=n;cz/=n;let R=0,ra=0;for(let i=0;i<E.length;i+=6){const dx=E[i]-cx,dy=E[i+1]-cy,dz=E[i+2]-cz,d=dx*dx+dy*dy+dz*dz;if(d>R)R=d;if(E[i+3]>ra)ra=E[i+3];if(E[i+5]>ra)ra=E[i+5];if(E.ex){const g=(i/6)*5;ra=Math.max(ra,E.ex[g+3],E.ex[g+4])}}E.bs=[cx,cy,cz,Math.sqrt(R),ra];return E}
// RÉSOLUTION SÉQUENTIELLE (N.59), une seule règle pour les doigts et le pouce, pour tous les obstacles (paume, équipement, autres doigts) :
// de la base vers le bout, chaque articulation se ferme vers sa consigne en portant le reste du doigt TENDU, et s'arrête à la PREMIÈRE RENCONTRE (ou à sa consigne si elle y est libre).
// C'est le geste réel de fermeture : autour d'un objet chaque phalange vient se poser dessus l'une après l'autre (enroulement) ; dans le poing le bout se pose sur la paume.
// Chaque recherche ne mesure que la partie du doigt située au-delà de l'articulation (mesure partielle), par une marche de CX.marche pas puis une fausse position dans l'intervalle trouvé.
function illinois(f,fa,fb,fin){let a=0,b=1,cote=0;for(let it=0;it<12&&b-a>fin;it++){let q=a+(b-a)*(-fa)/(fb-fa);if(!(q>a+fin*.5))q=a+fin*.5;if(!(q<b-fin*.5))q=b-fin*.5;const fq=f(q);if(fq<=0){a=q;fa=fq;if(cote===-1)fb*=.5;cote=-1}else{b=q;fb=fq;if(cote===1)fa*=.5;cote=1}}return [a,b]}
// la flexion la plus proche de la consigne qui soit libre : marche descendante depuis la consigne (CX.marche pas), puis fausse position dans l'intervalle trouvé ; si rien n'est libre, la moins mauvaise (signalée)
function premier(f,fin){let fb=f(1);if(fb<=0)return 1;const N=CX.marche;let b=1,mq=1,mf=fb;for(let i=1;i<=N;i++){const a=1-i/N,fa=f(a);if(fa<=0){const r=illinois(q=>f(a+(b-a)*q),fa,fb,fin*N);return a+(b-a)*r[0]}if(fa<mf){mf=fa;mq=a}b=a;fb=fa}CX.bloque++;return mq}
function seqDoigt(ch,cible,ec,barre,autres,thr){const k=[0,0,0],an={yaw:[cible.yaw[0]+ec,0,0],pitch:[0,0,0],roll:REPOS.roll};
 for(let st=0;st<3;st++){const am=cible.pitch[st];if(am<=1e-4){k[st]=1;continue}
  k[st]=premier(q=>{k[st]=q;an.pitch[0]=cible.pitch[0]*k[0];an.pitch[1]=cible.pitch[1]*k[1];an.pitch[2]=cible.pitch[2]*k[2];return penetration(echR(ch,squelette(ch,an),st),barre,autres,false,ch)[0]-thr},CX.prec*RAD/am)}
 return k}
function seqPouce(ch,pose,av0,barre,autres,thr){let av=av0,k1=0,k2=0;
 const g=(a,q1,q2,seg)=>{const c=angles("thumb",pose,a);return penetration(echR(ch,squelette(ch,{yaw:[c.yaw[0],c.yaw[1]*q1,c.yaw[2]*q2],pitch:[c.pitch[0],0,0],roll:[c.roll[0],0,0]}),seg),barre,autres,false,ch)[0]-thr};
 // pouce TENDU : il doit être libre ; sinon l'antépulsion augmente jusqu'à la plus petite valeur qui le dégage (il passe devant ce qui le gêne), au plus AVX
 {const fb=g(av,0,0,0);if(fb>0&&av<AVX){const fa=g(AVX,0,0,0);if(fa>0){CX.bloque++;if(fa<fb)av=AVX}else{const a0=av;av=AVX+(a0-AVX)*illinois(q=>g(AVX+(a0-AVX)*q,0,0,0),fa,fb,.01/Math.max(.01,AVX-a0))[0]}}}
 const C=angles("thumb",pose,av),F1=Math.abs(C.yaw[1]),F2=Math.abs(C.yaw[2]);
 if(F1>1e-4)k1=premier(q=>g(av,q,0,1),CX.prec*RAD/F1);else k1=1;
 if(F2>1e-4)k2=premier(q=>g(av,k1,q,2),CX.prec*RAD/F2);else k2=1;
 return {av,k:[1,k1,k2]}}
// VOLUMES DE COLLISION ANATOMIQUES (option CX.ell) : le rayon d'un échantillon dépend de la direction (ellipse de la section : demi-largeur sur les côtés, rayon dorsal au dos, rayon palmaire côté paume),
// au lieu d'une sphère de rayon moyen. Les volumes du résolveur suivent ainsi la peau réelle (la pulpe et le dos de la phalange n'ont pas la même épaisseur).
function rDir(E,i,nx,ny,nz){const X=E.ex;if(!X)return E[i+3];const g=(i/6)*5,a=nx*X[g]+ny*X[g+1]+nz*X[g+2],rh=a>0?X[g+3]:X[g+4],hw=E[i+5],b2=Math.max(0,1-a*a);return 1/Math.sqrt(b2/(hw*hw)+a*a/(rh*rh))}
// COMPRESSION VUE PAR LES AUTRES CONTACTS (option CX.decale) : un échantillon de doigt accepté en appui dans la paume (compression de la pulpe) a sa peau visible repoussée hors de la paume ;
// les doigts résolus ensuite (le pouce en dernier) le voient à cette place visible, et non à la place de son volume rigide. Sinon le pouce se pose sur le volume enfoncé et traverse la peau aplatie.
function decaleEch(E){if(!E||!E.length)return E;const D=Float64Array.from(E);if(E.ex)D.ex=E.ex;if(E.bs)D.bs=E.bs;let n=0;for(let i=0;i<D.length;i+=6){if(D[i+4]<=0||!paumeZ(D[i],D[i+1]))continue;const r=E.ex&&OPT.cx&&CX.ell?rDir(E,i,0,0,1):D[i+3],p=D[i+2]+r-PZ[0];if(p>0&&D[i+2]<PZ[0]){D[i+2]-=p;n++}}if(n)bsDe(D);return D}

// MARGE DU POUCE (option CX.margeP, fraction du rayon local de chaque échantillon) : le pouce s'arrête plus tôt contre les doigts, pour mesurer l'écart entre les échantillons du résolveur et la vraie peau.
function gonfle(E,m){if(!E||!E.length||!m)return E;const D=Float64Array.from(E);if(E.ex)D.ex=E.ex;for(let i=0;i<D.length;i+=6)D[i+3]*=1+m;bsDe(D);return D}
ANAT.pulpeK=.35;
