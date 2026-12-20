// N.67 — PROTOTYPE MINIMAL DU TORSE ET DES DEUX ÉPAULES raccordés aux bras N.66 (copie isolée ; ni jambes, ni production graphique).
// Torse = volume RIGIDE (sections elliptiques le long du rachis), placé chaque image depuis les deux épaules calculées par le solveur
// (épaule réelle moins le déplacement de la ceinture scapulaire), orienté par l'exercice (debout, suspendu, planche de pompe).
// Épaules = calottes (deltoïdes) qui suivent l'humérus : elles recouvrent la coupe supérieure du bras. Le raccord est un RECOUVREMENT de
// volumes (ligne d'intersection), pas une peau cousue : c'est dit et mesuré (recouvrement minimal par image), rien n'est masqué par un effet.
// Proportions (rig/src/anatomy.js, WINTER) : H = L1 / 0,186 ; tronc épaule → hanche 0,288 H (0,818 − 0,530 H) ; largeur des hanches 0,191 H.
// Hypothèses du banc (non sourcées, à valider) : profils de largeur et de profondeur du thorax ci-dessous ; facteurs de morphologie.
// Barre opaque : cylindre dessiné entre les deux prises (rayon de la barre du module de la main, converti à l'échelle du monde).
(function(){const X=window.N63,K=window.__coude,A=K.ANAT;
const TORSE={on:false,barre:false,epaules:true};X.TORSE=TORSE;
const nrm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/l,v[1]/l,v[2]/l]},sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const H=()=>A.L1/.186,LT=()=>.288*H();
// sections : s (fraction du tronc depuis la ligne des épaules, vers le bas), demi-largeur, demi-profondeur, décalage antérieur (px modèle à H = 1 059)
const SEC=[[-.135,40,34,-4],[-.10,70,48,-4],[-.05,104,60,-2],[0,118,66,0],[.12,116,71,4],[.30,108,69,5],[.50,94,60,2],[.68,92,57,0],[.85,98,60,-2],[.98,101,62,-3],[1.06,80,50,-3],[1.11,42,27,-2],[1.13,0,0,-2]];
const MORPHO={mince:.93,athletique:1,massif:1.1};
const NA=40;const MTS=new Map();function torseDe(){const cle=X.B.morpho+"|"+A.L1;let m=MTS.get(cle);if(!m){m=maillageTorse(X.B.morpho);MTS.set(cle,m)}return m}
function maillageTorse(morpho){const f=MORPHO[morpho]||1,h=H()/1059,lt=LT(),P=[],I=[];const C=(a,b,c,d,u)=>{const u2=u*u,u3=u2*u;return .5*(2*b+(-a+c)*u+(2*a-5*b+4*c-d)*u2+(-a+3*b-3*c+d)*u3)};
 const anneaux=[];for(let j=0;j<SEC.length-1;j++)for(let q=0;q<4;q++){const u=q/4,g=k=>SEC[Math.max(0,Math.min(SEC.length-1,k))];const a=g(j-1),b=g(j),c=g(j+1),d=g(j+2);anneaux.push([0,1,2,3].map(m=>C(a[m],b[m],c[m],d[m],u)))}anneaux.push(SEC[SEC.length-1]);
 for(const [s,w,dp,y0] of anneaux)for(let k=0;k<NA;k++){const t=2*Math.PI*k/NA;P.push(s*lt,(y0+dp*Math.sin(t))*f*h,w*Math.cos(t)*f*h)}
 const nR=anneaux.length;for(let j=0;j<nR-1;j++)for(let k=0;k<NA;k++){const a=j*NA+k,b=j*NA+(k+1)%NA,c=a+NA,d=b+NA;I.push(a,c,b,b,c,d)}
 const top=P.length/3;P.push(anneaux[0][0]*lt-6*h,anneaux[0][3]*f*h,0);for(let k=0;k<NA;k++)I.push(top,k,(k+1)%NA);/* même sens de parcours que les flancs (le sens inverse donnait des normales rentrantes : tache sombre à l'encolure, visible en pompe) */
 const m=finit(P,I,{lt,f,anneaux});orienteDehors(m,[.5*lt,0,0]);return m}
function finit(P,I,extra){P=new Float32Array(P);const N=new Float32Array(P.length);for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,u=sub([P[b],P[b+1],P[b+2]],[P[a],P[a+1],P[a+2]]),v=sub([P[c],P[c+1],P[c+2]],[P[a],P[a+1],P[a+2]]),n=cross(u,v);for(const o of [a,b,c]){N[o]+=n[0];N[o+1]+=n[1];N[o+2]+=n[2]}}
 for(let o=0;o<N.length;o+=3){const l=Math.hypot(N[o],N[o+1],N[o+2])||1;N[o]/=l;N[o+1]/=l;N[o+2]/=l}return Object.assign({P,N,I:new Uint32Array(I),n:P.length/3},extra)}
// calotte d'épaule (repère du bras : x le long de l'humérus) : rayon = anneau supérieur du bras + 4 px, mesuré sur le niveau courant
function rayonAnneau(){const L=X.ARM.loc[0];let m=0,n=0;const u=new Uint8Array(L.length/3);for(const i of X.ARM.IA)u[i]=1;for(let v=0;v<L.length/3;v++)if(u[v]&&L[v*3]<6){m=Math.max(m,Math.hypot(L[v*3+1],L[v*3+2]));n++}return n?m:60}
function maillageCalotte(R){const P=[],I=[],nU=16,nV=24,rx=.78*R;for(let i=0;i<=nU;i++){const th=Math.PI*i/nU;for(let k=0;k<nV;k++){const ph=2*Math.PI*k/nV;P.push(6+rx*Math.cos(th),R*Math.sin(th)*Math.cos(ph),R*Math.sin(th)*Math.sin(ph))}}
 for(let i=0;i<nU;i++)for(let k=0;k<nV;k++){const a=i*nV+k,b=i*nV+(k+1)%nV,c=a+nV,d=b+nV;I.push(a,b,c,b,d,c)}const m=finit(P,I,{R,rx});orienteDehors(m,[6,0,0]);return m}
function orienteDehors(m,c){let s=0;for(let v=0;v<m.n;v++)s+=(m.P[v*3]-c[0])*m.N[v*3]+(m.P[v*3+1]-c[1])*m.N[v*3+1]+(m.P[v*3+2]-c[2])*m.N[v*3+2];if(s<0)for(let o=0;o<m.N.length;o++)m.N[o]=-m.N[o]}
function maillageBarre(a,b,r){const P=[],I=[],n=20,u=nrm(sub(b,a)),t1=nrm(cross(u,Math.abs(u[1])<.9?[0,1,0]:[1,0,0])),t2=cross(u,t1);for(const e of [a,b])for(let k=0;k<n;k++){const ph=2*Math.PI*k/n,d=add(t1.map(x=>x*Math.cos(ph)),t2,Math.sin(ph));P.push(e[0]+d[0]*r,e[1]+d[1]*r,e[2]+d[2]*r)}
 for(let k=0;k<n;k++){const a0=k,b0=(k+1)%n,c0=k+n,d0=(k+1)%n+n;I.push(a0,c0,b0,b0,c0,d0)}const m=finit(P,I,{});// normales radiales exactes
 for(let v=0;v<m.n;v++){const ph=2*Math.PI*(v%n)/n,d=add(t1.map(x=>x*Math.cos(ph)),t2,Math.sin(ph));m.N[v*3]=d[0];m.N[v*3+1]=d[1];m.N[v*3+2]=d[2]}return m}
// ---------- placement du torse ----------
const W=()=>X.B.epaules,miroir=p=>[p[0],p[1],-p[2]-W()];
function dcDe(E){return E.type==="fixe"||E.type==="guide"?[0,1,0]:E.type==="pompe"?[0,-1,0]:[0,0,0]}
function repereTorse(ex,r){const E=X.EX[ex],dc=dcDe(E);const S0=r[0].S,S1=miroir(r[1].S);const b0=add(S0,dc,-(r[0].scapula||0)),b1=add(S1,dc,-(r[1].scapula||0));const O=[(b0[0]+b1[0])/2,(b0[1]+b1[1])/2,(b0[2]+b1[2])/2];
 let D=[0,1,0],sup=false;if(E.type==="pompe"){D=nrm(sub([565+950,900,-W()/2],O))}else if(E.type==="guide"){D=[1,0,0];sup=true}
 let Av=[-D[1],D[0],0];if(sup)Av=Av.map(x=>-x);const L=cross(D,Av);return {O,R:[D,Av,L],dc}}
X.repereTorse=repereTorse;
// ---------- barre opaque : axe entre les deux prises (monde), rayon converti ----------
function barreMonde(ex,r){const E=X.EX[ex];if(!E||E.prise!=="barre"||ex==="Curl avec haltère")return null;const M=window.__main,q=M.EQUIP[1];const c=[],u=[];
 for(let i=0;i<2;i++){const s=r[i],pts=X.priseMonde(MAINS[i],E.cfg,s.wf||0,s.wd||0,"barre",{f:s.fE,p:s.p},s.Rm,s.S);const p0=i?miroir(pts[0]):pts[0],p1=i?miroir(pts[1]):pts[1];c.push(p0);u.push(sub(p1,p0))}
 const ech=Math.hypot(...u[0])/200,ax=nrm(sub(c[1],c[0])),deb=E.type==="fixe"?110:70;return {a:add(c[0],ax,-deb),b:add(c[1],ax,deb),r:q.r*ech,c,u:u.map(nrm),ax}}
X.barreMonde=barreMonde;
// ---------- dessin (appelé par dessine après les membres) ----------
const BUFX=new Map();
function buf(nom){const k=X.CTXcur+"|"+nom;let b=BUFX.get(k);if(!b){const gl=document.getElementById("gl63").getContext("webgl");b={p:gl.createBuffer(),n:gl.createBuffer(),c:gl.createBuffer(),i:gl.createBuffer(),m:null};BUFX.set(k,b)}return b}
const CAL=new Map();
function piece(gl,PR,nom,m,col,g,mir,R,S,dyn){const b=buf(nom),U=k=>gl.getUniformLocation(PR,k);
 if(b.m!==m||dyn){gl.bindBuffer(gl.ARRAY_BUFFER,b.p);gl.bufferData(gl.ARRAY_BUFFER,m.P,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,b.n);gl.bufferData(gl.ARRAY_BUFFER,m.N,dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);const C=new Float32Array(m.n*3);for(let v=0;v<m.n;v++)C.set(col,v*3);gl.bindBuffer(gl.ARRAY_BUFFER,b.c);gl.bufferData(gl.ARRAY_BUFFER,C,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.I,gl.STATIC_DRAW);b.m=m}
 for(const k of ["p","n","c"]){const l=gl.getAttribLocation(PR,k);gl.bindBuffer(gl.ARRAY_BUFFER,b[k]);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,3,gl.FLOAT,false,0,0)}
 for(const k of ["uv","sh"]){const l=gl.getAttribLocation(PR,k);if(l>=0){gl.disableVertexAttribArray(l);if(k==="sh")gl.vertexAttrib1f(l,0);else gl.vertexAttrib2f(l,0,0)}}
 gl.uniform1f(U("quad"),0);gl.uniform1f(U("G"),g);gl.uniform1f(U("mir"),mir);gl.uniform1f(U("W"),W());
 if(g>0.5){gl.uniform3fv(U("Rh"),R[0]);gl.uniform3fv(U("Ra"),R[1]);gl.uniform3fv(U("Rz"),R[2]);gl.uniform3fv(U("Sw"),S);gl.uniformMatrix3fv(U("Nm"),false,X.matNormale(R))}
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.i);gl.drawElements(gl.TRIANGLES,m.I.length,gl.UNSIGNED_INT,0)}
const PEAU=[.86,.83,.80],METAL=[.30,.30,.34];
X.dessineExtra=(gl,PR,r)=>{if(!TORSE.on&&!TORSE.barre)return;const ex=X.ST.ex;
 if(TORSE.on){const MT=torseDe(),T=repereTorse(ex,r);TORSE.dernier=T;piece(gl,PR,"torse",MT,PEAU,1,0,T.R,T.O);
  if(TORSE.epaules){let C=CAL.get(X.ARM);if(!C){C=maillageCalotte(rayonAnneau()+4);CAL.set(X.ARM,C)}for(let i=0;i<2;i++)piece(gl,PR,"cal"+i,C,PEAU,1,i,r[i].Rm,r[i].S)}}
 if(TORSE.barre){const B=barreMonde(ex,r);if(B){piece(gl,PR,"barre",maillageBarre(B.a,B.b,B.r),METAL,0,0,null,null,true)}}};
// ---------- mesures du raccord : recouvrement calotte ↔ torse (px), par côté ----------
// profondeur à laquelle le centre de la calotte est DANS le torse (positif = recouvrement assuré, négatif = trou possible) ; approximation par section elliptique
X.raccordTorse=(ex,r)=>{const T=repereTorse(ex,r),m=torseDe(),C=CAL.get(X.ARM)||maillageCalotte(rayonAnneau()+4),out=[];
 for(let i=0;i<2;i++){const S=i?miroir(r[i].S):r[i].S,d=sub(S,T.O),x=d[0]*T.R[0][0]+d[1]*T.R[0][1]+d[2]*T.R[0][2],y=d[0]*T.R[1][0]+d[1]*T.R[1][1]+d[2]*T.R[1][2],z=d[0]*T.R[2][0]+d[1]*T.R[2][1]+d[2]*T.R[2][2];
  const s=x/m.lt;let w=0,dp=0;for(let j=0;j<SEC.length-1;j++)if(s>=SEC[j][0]&&s<=SEC[j+1][0]){const u=(s-SEC[j][0])/(SEC[j+1][0]-SEC[j][0]);w=(SEC[j][1]+u*(SEC[j+1][1]-SEC[j][1]))*m.f*H()/1059;dp=(SEC[j][2]+u*(SEC[j+1][2]-SEC[j][2]))*m.f*H()/1059}
  const e=Math.hypot(z/Math.max(1,w),y/Math.max(1,dp));// 1 = sur la surface du torse
  out.push({ecartLateral:Math.abs(z)-w,recouvrement:C.R-(Math.abs(z)-w),s,e})}return out};
})();
