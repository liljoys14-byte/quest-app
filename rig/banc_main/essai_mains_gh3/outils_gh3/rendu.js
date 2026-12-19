// GH3 point 3 : rendu logiciel hors ligne de la main (repère natif du dessin, projection orthogonale le long de z), avec l'objet OPAQUE ou TRANSPARENT,
// contour de silhouette calculé (approximation du liseré manga : le banc combiné ne dessine pas le liseré). Pas une capture du jeu, pas une mesure de temps.
const {PNG}=require('/tmp/outils/node_modules/pngjs');const G=X.GESTE_GH,SC=5.12,NV=MESH.nv,I=MESH.I,NT=I.length/3,REG=X.D2.regions();
const FR=ARGS[0].split(',').map(Number),VARS=ARGS[1].split(','),OUT=ARGS[2]||'img';
function remise(){for(const c of [1,0]){X.changePersoMembres(c);for(const m of MAINS){m.cleD=m.cleM="";delete m.c60}}N60.c=0;CACHE.gen++}
const VDEF={T:['T',undefined],TBQ:['TBQ',undefined],TBQ2:['TBQ2',undefined],TBc:['TBc',undefined],'T+N60':['T','avant'],'TBQ+N60':['TBQ','avant'],'TBQ2+N60':['TBQ2','avant'],'TBQ2S+N60':['TBQ2S','avant']};
const cap={};for(const v of VARS){const [m,n60]=VDEF[v];window.__n60=n60;remise();setMode(m);for(let z=0;z<30;z++)step('Main ouverte');const max=Math.max(...FR);for(let f=0;f<=max;f++){step(G[f].cfg);if(FR.includes(f))cap[v+'@'+f]=[Float32Array.from(X.HL.dec[0]),Float32Array.from(X.HL.dec[1])];if(m.startsWith('TBQ2'))X.q2Remplit(1)}}
// cadre : pouce + commissure + doigts en contact, élargi
function cadre(P,lst,m){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const v of lst){const o=v*3;x0=Math.min(x0,P[o]);x1=Math.max(x1,P[o]);y0=Math.min(y0,P[o+1]);y1=Math.max(y1,P[o+1])}return [x0-m,y0-m,x1+m,y1+m]}
const tout=[...Array(NV).keys()],pouce=tout.filter(v=>REG.f[v]===4||(REG.f[v]===5&&REG.s[v]===1));
function rend(P,box,ech,cote,objet,mode){const [x0,y0,x1,y1]=box,W=Math.ceil((x1-x0)*ech),H=Math.ceil((y1-y0)*ech),Z=new Float32Array(W*H).fill(-1e9),C=new Float32Array(W*H*3).fill(1),M=new Uint8Array(W*H),IN=new Uint8Array(W*H);
 const L=[.35,-.45,.82],ln=Math.hypot(...L);const B=objet?BARRE:null;
 for(let t=0;t<NT;t++){const a=I[t*3]*3,b=I[t*3+1]*3,c=I[t*3+2]*3;const ax=(P[a]-x0)*ech,ay=(P[a+1]-y0)*ech,bx=(P[b]-x0)*ech,by=(P[b+1]-y0)*ech,cx=(P[c]-x0)*ech,cy=(P[c+1]-y0)*ech;const az=cote*P[a+2],bz=cote*P[b+2],cz=cote*P[c+2];
  const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=(ux*vy-uy*vx);const nl=Math.hypot(nx,ny,nz)||1;nz*=cote;const sh=.35+.65*Math.abs((nx*L[0]+ny*L[1]+nz*L[2])/nl/ln);
  const d=(bx-ax)*(cy-ay)-(cx-ax)*(by-ay);if(Math.abs(d)<1e-12)continue;const mnx=Math.max(0,Math.floor(Math.min(ax,bx,cx))),mxx=Math.min(W-1,Math.ceil(Math.max(ax,bx,cx))),mny=Math.max(0,Math.floor(Math.min(ay,by,cy))),mxy=Math.min(H-1,Math.ceil(Math.max(ay,by,cy)));
  for(let y=mny;y<=mxy;y++)for(let x=mnx;x<=mxx;x++){const px=x+.5,py=y+.5,w1=((bx-px)*(cy-py)-(cx-px)*(by-py))/d,w2=((cx-px)*(ay-py)-(ax-px)*(cy-py))/d,w3=1-w1-w2;if(w1<-1e-6||w2<-1e-6||w3<-1e-6)continue;const z=w1*az+w2*bz+w3*cz,k=y*W+x;if(z<=Z[k])continue;Z[k]=z;M[k]=1;
   let inside=0;if(B){const X3=x/ech+x0,Y3=y/ech+y0,Z3=z*cote;const ux2=B.b[0]-B.a[0],uy2=B.b[1]-B.a[1],uz2=B.b[2]-B.a[2],L2=ux2*ux2+uy2*uy2+uz2*uz2;let tt=((X3-B.a[0])*ux2+(Y3-B.a[1])*uy2+(Z3-B.a[2])*uz2)/L2;tt=Math.max(0,Math.min(1,tt));const dx=X3-B.a[0]-tt*ux2,dy=Y3-B.a[1]-tt*uy2,dz=Z3-B.a[2]-tt*uz2;inside=Math.hypot(dx,dy,dz)<B.r?1:0}
   IN[k]=inside;C[k*3]=.86*sh;C[k*3+1]=.82*sh;C[k*3+2]=.80*sh}}
 // objet : capsule, intersection rayon-capsule par pixel (rayon le long de z vers l'observateur)
 if(B){for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,X3=x/ech+x0,Y3=y/ech+y0;let best=-1e9;const ux2=B.b[0]-B.a[0],uy2=B.b[1]-B.a[1],uz2=B.b[2]-B.a[2];
   for(let s=0;s<=64;s++){const tt=s/64,cx2=B.a[0]+tt*ux2,cy2=B.a[1]+tt*uy2,cz2=B.a[2]+tt*uz2,dd=B.r*B.r-(X3-cx2)**2-(Y3-cy2)**2;if(dd>=0){const z=cote*cz2+Math.sqrt(dd);if(z>best)best=z}}
   if(best>-1e9){if(mode==='opaque'){if(best>=Z[k]){C[k*3]=.30;C[k*3+1]=.40;C[k*3+2]=.72;M[k]=2;Z[k]=best}}else{C[k*3]=C[k*3]*.6+.3*.4;C[k*3+1]=C[k*3+1]*.6+.4*.4;C[k*3+2]=C[k*3+2]*.6+.72*.4}}}}
 if(mode!=='opaque')for(let k=0;k<W*H;k++)if(IN[k]&&M[k]===1){C[k*3]=.9;C[k*3+1]=.1;C[k*3+2]=.1}
 // contour de silhouette (main seule) : bord du masque ou saut de profondeur > 4 px natifs
 const E=new Uint8Array(W*H);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const k=y*W+x;if(M[k]!==1)continue;for(const q of [k-1,k+1,k-W,k+W]){if(M[q]!==1||Math.abs(Z[q]-Z[k])>Math.max(4,6/ech)){E[k]=1;break}}}
 for(let k=0;k<W*H;k++)if(E[k]){C[k*3]=C[k*3+1]=C[k*3+2]=.08}
 return {W,H,C}}
function png(R,f,up){up=up||1;const p=new PNG({width:R.W*up,height:R.H*up});for(let y=0;y<R.H*up;y++)for(let x=0;x<R.W*up;x++){const k=(Math.floor(y/up)*R.W+Math.floor(x/up))*3,o=(y*R.W*up+x)*4;p.data[o]=R.C[k]*255;p.data[o+1]=R.C[k+1]*255;p.data[o+2]=R.C[k+2]*255;p.data[o+3]=255}fs.writeFileSync(f,PNG.sync.write(p))}
// planche : colonnes = variantes, une image par cas (concaténation horizontale avec séparateur)
function planche(L,f,up){const H=Math.max(...L.map(r=>r.H)),W=L.reduce((s,r)=>s+r.W+4,0);const C=new Float32Array(W*H*3).fill(.2);let ox=0;for(const r of L){for(let y=0;y<r.H;y++)for(let x=0;x<r.W;x++)for(let j=0;j<3;j++)C[(y*W+ox+x)*3+j]=r.C[(y*r.W+x)*3+j];ox+=r.W+4}png({W,H,C},f,up)}
const FMT=[["360x640",.44],["360x780",.81],["360x800",.83],["412x915",.83]];const resum=[];
for(const f of FR){const g=G[f],gb=X.barreDe(g.cfg),obj=gb>.5;if(obj)prepareBarre(gb);for(const i of [0,1]){const T=cap[VARS[0]+'@'+f][i];const box=cadre(T,tout.filter(v=>X.BD.inv[v]>=X.BD.k0),40);
  for(const cote of [1,-1])for(const mode of (obj?['opaque','transparent']:['opaque'])){const L=VARS.map(v=>rend(cap[v+'@'+f][i],box,.8,cote,obj,mode));planche(L,`${OUT}/GH3_f${f}_main${i}_gros_plan_${cote>0?'cote_plus_z':'cote_moins_z'}_${mode}.png`,1)}
  // échelle réelle des 4 formats (main entière), puis agrandie ×4 pour l'examen
  const full=cadre(T,tout,30);for(const [fm,s] of FMT){const L=VARS.map(v=>rend(cap[v+'@'+f][i],full,s/SC,1,obj,'opaque'));planche(L,`${OUT}/GH3_f${f}_main${i}_echelle_${fm}_x4.png`,4);planche(L,`${OUT}/GH3_f${f}_main${i}_echelle_${fm}_reelle.png`,1)}
  // écarts à la première variante (témoin) au pouce, à la commissure et au poignet (sommets du bord de la bande)
  for(const v of VARS.slice(1)){const Q=cap[v+'@'+f][i];let mp=0,mc=0,mw=0,mx=0;for(let k=0;k<NV;k++){const o=k*3,d=Math.hypot(Q[o]-T[o],Q[o+1]-T[o+1],Q[o+2]-T[o+2])/SC;mx=Math.max(mx,d);if(REG.f[k]===4)mp=Math.max(mp,d);if(REG.f[k]===5&&REG.s[k]===1)mc=Math.max(mc,d);if(X.BD.inv[k]<X.BD.k0)mw=Math.max(mw,d)}
   resum.push(`image ${f} (${g.prise}, ${g.phase}) main ${i} ${v} contre ${VARS[0]} : max ${mx.toFixed(3)} px modèle ; pouce ${mp.toFixed(3)} ; commissure ${mc.toFixed(3)} ; bande du poignet ${mw.toFixed(3)}`)}}}
fs.writeFileSync(OUT+'/resume_rendu.txt',resum.join('\n'));console.log(resum.join('\n'))
