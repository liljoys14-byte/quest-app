// ESSAI GH2 (19/12/2026) : diagnostics de la suite de l'essai GitHub mains (missions 1, 2, 3 et 5 de Kenny).
// Lecture seule : rien ici ne modifie le calcul de la main. Tout est mesuré à entrées identiques sur le même geste (X.GESTE_GH).
(function(){const X=window.N63,O=X.O64,SC=5.12,NOMF=["index","majeur","annulaire","auriculaire","pouce","paume"],NOMSEG=[["phalange proximale","phalange moyenne","phalange distale"],["phalange proximale","phalange moyenne","phalange distale"],["phalange proximale","phalange moyenne","phalange distale"],["phalange proximale","phalange moyenne","phalange distale"],["métacarpien du pouce","phalange proximale du pouce","phalange distale du pouce"]];
const CLES=[["index.mcp","index.pip","index.dip"],["middle.mcp","middle.pip","middle.dip"],["ring.mcp","ring.pip","ring.dip"],["little.mcp","little.pip","little.dip"],["thumb.opp","thumb.mcp","thumb.ip"]];
// ---------- régions anatomiques par sommet (pose du dessin, repère natif de la main) ----------
let REG=null;function regions(){if(REG)return REG;const R=MESH.repos,dom=MESH.B.dom,nv=MESH.nv,f=new Int8Array(nv),s=new Int8Array(nv);
 const T0=CH.thumb.J[0],T1=CH.thumb.J[1],I0=CH.index.J[0],dans=(p,a,b,c)=>{const d=(u,v,w)=>(u[0]-w[0])*(v[1]-w[1])-(v[0]-w[0])*(u[1]-w[1]);const d1=d(p,a,b),d2=d(p,b,c),d3=d(p,c,a);return !((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0))};
 // commissure du pouce : triangle (base du pouce, tête métacarpienne du pouce, tête métacarpienne de l'index), élargi de 25 px vers l'extérieur
 const cx=(T0[0]+T1[0]+I0[0])/3,cy=(T0[1]+T1[1]+I0[1])/3,gr=q=>{const dx=q[0]-cx,dy=q[1]-cy,l=Math.hypot(dx,dy);return [q[0]+dx/l*25,q[1]+dy/l*25]},TA=gr(T0),TB=gr(T1),TC=gr(I0);
 for(let v=0;v<nv;v++){const d=dom[v],p=[R[v*3],R[v*3+1]];if(d<0){f[v]=5;s[v]=dans(p,TA,TB,TC)?1:0;continue}f[v]=d;const J=CH[NOMS[d]].J;let best=1e9,bs=0,bt=0;
  for(let k=0;k<3;k++){const a=J[k],b=J[k+1],ux=b[0]-a[0],uy=b[1]-a[1],L2=ux*ux+uy*uy;let t=((p[0]-a[0])*ux+(p[1]-a[1])*uy)/L2;const tc=Math.max(0,Math.min(1,t)),dd=Math.hypot(p[0]-a[0]-tc*ux,p[1]-a[1]-tc*uy);if(dd<best){best=dd;bs=k;bt=t}}
  s[v]=(bs===0&&bt<0)?-1:bs}
 return REG={f,s}}
const nomReg=(f,s)=>f===5?(s===1?"commissure du pouce":"paume"):s<0?(f===4?"base du pouce (éminence thénar)":"tête métacarpienne "+(["de l'index","du majeur","de l'annulaire","de l'auriculaire"][f])):NOMF[f]+", "+NOMSEG[f][s];
function regTri(t){const I=MESH.I,{f,s}=regions(),a=I[t*3],b=I[t*3+1],c=I[t*3+2],k=[a,b,c].map(v=>f[v]*8+(s[v]+1)),m={};for(const x of k)m[x]=(m[x]||0)+1;let bk=k[0];for(const x in m)if(m[x]>m[bk])bk=+x;return {f:Math.floor(bk/8),s:bk%8-1}}
// ---------- adjacence des triangles (arêtes partagées) ----------
let ADJ=null;function adj(){if(ADJ)return ADJ;const I=MESH.I,nt=I.length/3,m=new Map(),A=new Int32Array(nt*3).fill(-1);for(let t=0;t<nt;t++)for(let e=0;e<3;e++){const a=I[t*3+e],b=I[t*3+(e+1)%3],k=a<b?a*65536+b:b*65536+a,o=m.get(k);if(o===undefined)m.set(k,t*3+e);else{A[t*3+e]=Math.floor(o/3);A[o]=t}}return ADJ=A}
function normalesTri(P,out){const I=MESH.I,nt=I.length/3;for(let t=0;t<nt;t++){const a=I[t*3]*3,b=I[t*3+1]*3,c=I[t*3+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];out[t*3]=uy*vz-uz*vy;out[t*3+1]=uz*vx-ux*vz;out[t*3+2]=ux*vy-uy*vx}return out}
function replis(N,out){const A=adj(),nt=N.length/3;for(let t=0;t<nt;t++){let x=0,y=0,z=0;for(let e=0;e<3;e++){const q=A[t*3+e];if(q<0)continue;const l=Math.hypot(N[q*3],N[q*3+1],N[q*3+2])||1;x+=N[q*3]/l;y+=N[q*3+1]/l;z+=N[q*3+2]/l}const l=Math.hypot(N[t*3],N[t*3+1],N[t*3+2])||1;out[t]=(N[t*3]*x+N[t*3+1]*y+N[t*3+2]*z)/l}return out}
// positions écran (mêmes transformations que l'affichage) : aire signée de chaque triangle à l'écran
function ecran(i,r){const V=X.vue65,c=r[i],n=MESH.nv,L=new Float32Array(3),W=new Float32Array(3),S=new Float32Array(n*3);for(let v=0;v<n;v++){V.mainLocV(i,v,L,0);V.versMondeV(L,0,c,i===1,W,0);const p=V.proj(W);S[v*3]=p[0];S[v*3+1]=p[1];S[v*3+2]=p[2]}return S}
function aireEcran(S,t){const I=MESH.I,a=I[t*3]*3,b=I[t*3+1]*3,c=I[t*3+2]*3;return ((S[b]-S[a])*(S[c+1]-S[a+1])-(S[c]-S[a])*(S[b+1]-S[a+1]))/2}
function angles(cfg,f){const j=cfg.lastIndexOf("@");let A,B,k=0;if(j<0){A=B=CONFIG[cfg]||{}}else{const [a,b]=cfg.slice(0,j).split(">");A=CONFIG[a]||{};B=CONFIG[b]||{};k=+cfg.slice(j+1)}return CLES[f].map(c=>Math.round(((A[c]||0)*(1-k)+(B[c]||0)*k)*10)/10)}
const regle=o=>{for(const k in O)O[k]=false;Object.assign(O,o)};
function depart(v,ex,t){regle(X.VAR_GH[v]);X.BIB.clear();X.ST.cfgForce=null;X.ST.ex=ex;X.ST.t=t||0;for(let i=0;i<2;i++)X.HL.cle[i]="";for(const k in X.PREC)delete X.PREC[k]}
const pause=()=>new Promise(r=>setTimeout(r,0));
// ---------- MISSION 2 : triangles retournés, variante contre calcul exact à la même entrée, image par image, deux mains ----------
async function triangles(v,o){o=o||{};const G=X.GESTE_GH,nt=MESH.I.length/3,nV=new Float32Array(nt*3),nE=new Float32Array(nt*3),fV=new Float32Array(nt),fE=new Float32Array(nt),R0=new Float32Array(nt*3),fR=new Float32Array(nt);
 normalesTri(MESH.repos,R0);replis(R0,fR);const AR=new Float32Array(nt);for(let t=0;t<nt;t++)AR[t]=Math.hypot(R0[t*3],R0[t*3+1],R0[t*3+2])/2;
 depart(v,"Curl avec haltère",.12);X.ST.cfgForce="Main ouverte";X.image();const L=[],resume={};let nIm=0;
 for(let f=0;f<G.length;f++){if(o.pas&&f%o.pas)continue;const g=G[f];X.ST.cfgForce=g.cfg;regle(X.VAR_GH[v]);const rV=X.image();const V=[0,1].map(i=>({dec:Float32Array.from(X.HL.dec[i]),scr:o.ecran?ecran(i,rV):null}));
  regle(Object.assign({},X.VAR_GH.T,{forcerMain:true,bibCopie:true}));const rE=X.image();const E=[0,1].map(i=>({dec:Float32Array.from(X.HL.dec[i]),scr:o.ecran?ecran(i,rE):null}));regle(X.VAR_GH[v]);for(let i=0;i<2;i++)X.HL.cle[i]="";nIm++;
  for(let i=0;i<2;i++){normalesTri(V[i].dec,nV);normalesTri(E[i].dec,nE);replis(nV,fV);replis(nE,fE);
   for(let t=0;t<nt;t++){const d=nV[t*3]*nE[t*3]+nV[t*3+1]*nE[t*3+1]+nV[t*3+2]*nE[t*3+2],aV=Math.hypot(nV[t*3],nV[t*3+1],nV[t*3+2])/2,aE=Math.hypot(nE[t*3],nE[t*3+1],nE[t*3+2])/2,ret=d<0,plV=fV[t]<0&&fR[t]>=0,plE=fE[t]<0&&fR[t]>=0;
    let sc=false;if(o.ecran){const sV=aireEcran(V[i].scr,t),sE=aireEcran(E[i].scr,t);sc=(sV>0)!==(sE>0)&&Math.abs(sV)>1e-4&&Math.abs(sE)>1e-4}
    if(!(ret||plV||plE||sc))continue;const rg=regTri(t),cos=d/((Math.hypot(nV[t*3],nV[t*3+1],nV[t*3+2])*Math.hypot(nE[t*3],nE[t*3+1],nE[t*3+2]))||1);
    L.push({f,prise:g.prise,phase:g.phase,cfg:g.cfg,main:i,t,region:nomReg(rg.f,rg.s),doigt:rg.f,angle:rg.f<5?angles(g.cfg,rg.f):null,ret,plV,plE,ecran:sc,ang:Math.round(Math.acos(Math.max(-1,Math.min(1,cos)))*180/Math.PI),aV:+(aV/SC/SC).toFixed(4),aE:+(aE/SC/SC).toFixed(4),aR:+(AR[t]/SC/SC).toFixed(4)})}}
  if(f%10===9)await pause()}
 regle({});X.ST.cfgForce=null;return {v,images:nIm,L}}
// ---------- MISSION 3 : contacts avec l'objet, sommet par sommet, par région et par diamètre (calcul exact) ----------
function penSommet(P,v){const a=BARRE.a,b=BARRE.b,r=BARRE.r,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],L2=ux*ux+uy*uy+uz*uz,o=v*3,px=P[o]-a[0],py=P[o+1]-a[1],pz=P[o+2]-a[2];let t=(px*ux+py*uy+pz*uz)/L2;const tb=t;t=t<0?0:t>1?1:t;const dx=px-t*ux,dy=py-t*uy,dz=pz-t*uz;
 // superposition visuelle : distance à l'axe dans le plan de la paume (x, y) seulement, sans la profondeur
 const ex=px-t*ux,ey=py-t*uy,l2=Math.hypot(ux,uy)||1,d2=Math.abs(ex*uy/l2-ey*ux/l2);return {p:r-Math.sqrt(dx*dx+dy*dy+dz*dz),p2:r-d2,t:tb}}
function contactsPose(cfg,P,pulpe,tol){const b=X.barreDe(cfg);if(b<.5)return null;prepareBarre(b);const {f,s}=regions(),n=MESH.nv,out={};const cle=v=>nomReg(f[v],s[v]);
 for(let v=0;v<n;v++){const q=penSommet(P,v),k=cle(v),o=out[k]||(out[k]={n:0,attendu:0,compression:0,penetration:0,superposition:0,max:-1e9,vmax:-1,tmax:0});o.n++;
  const souple=(s[v]===2&&f[v]<5)||(s[v]===2&&f[v]===4);const lim=souple?pulpe:tol;
  if(q.p>lim){o.penetration++}else if(q.p>0){o.compression++}else if(q.p>-tol){o.attendu++}else if(q.p2>0&&q.t>=0&&q.t<=1)o.superposition++;
  if(q.p>o.max){o.max=q.p;o.vmax=v;o.tmax=q.t}}
 return out}
async function contacts(o){o=o||{};const pulpe=o.pulpe||10,tol=o.tol||3,R={},G=X.GESTE_GH;depart("T","Curl avec haltère",.12);regle(Object.assign({},X.VAR_GH.T,{forcerMain:true,bibCopie:true}));
 const poses=o.poses||[];for(const P of ["Prise d'une barre fine","Prise d'une barre","Prise d'une poignée épaisse"]){poses.push(P,P+">Poing fermé@0.2",P+">Poing fermé@0.4")}
 for(const cfg of poses){X.ST.cfgForce=cfg;X.image();const res=[0,1].map(i=>contactsPose(cfg,X.HL.dec[i],pulpe,tol));R[cfg]={r:BARRE.r,res,dec:o.garde?Float32Array.from(X.HL.dec[0]):null}}
 // maximum par phase et par diamètre, avec la région responsable (calcul exact, main 0 et main 1)
 const PH={};for(let f=0;f<G.length;f+=o.pas||3){const g=G[f];if(X.barreDe(g.cfg)<.5)continue;X.ST.cfgForce=g.cfg;X.image();for(let i=0;i<2;i++){const c=contactsPose(g.cfg,X.HL.dec[i],pulpe,tol);let best=null;for(const k in c)if(!best||c[k].max>best.max)best=Object.assign({region:k},c[k]);
  const key=g.prise+" | "+g.phase+" | main "+i,e=PH[key]||(PH[key]={max:-1e9});if(best.max>e.max)Object.assign(e,{max:best.max,region:best.region,v:best.vmax,cfg:g.cfg,f})}if(f%12===0)await pause()}
 regle({});X.ST.cfgForce=null;return {R,PH,pulpe,tol}}
X.D2={regions,nomReg,regTri,triangles,contacts,contactsPose,penSommet,angles,ecran};
})();
