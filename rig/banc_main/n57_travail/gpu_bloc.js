/* =====================================================================================================
   N.57 · DÉFORMATION PAR LA CARTE GRAPHIQUE (prototype RÉEL, indépendant et réversible : interrupteur OPT.gpu).
   Partage du travail (architecture hybride) :
   - PROCESSEUR : squelette, résolveur de contacts, repères des doigts (une table par doigt), plans des plis,
     et les CORRECTIFS de peau (relaxation des raccords, appui sur la paume), calculés seulement pour les sommets
     concernés et envoyés sous forme d'un DÉCALAGE par sommet ;
   - CARTE GRAPHIQUE (programme de sommets) : attaches de chaque sommet à la paume et à un ou deux doigts
     (mêmes formules que pointDoigt), plis, addition du décalage, poignet, rotation de l'avant-bras ;
     normales par dérivées dans le programme de fragments.
   Aucune lecture de la carte graphique pendant l'animation. La lecture des positions (positionsGPU) ne sert
   qu'au contrôle de fidélité, à la demande.
   ===================================================================================================== */
const FLT=gl.getExtension("OES_texture_float"),NVT=gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS),NATT=gl.getParameter(gl.MAX_VERTEX_ATTRIBS),HPF=gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision>0;
const GPU_OK=!!(FLT&&DERIV&&NVT>=1&&NATT>=8);
const gpuActif=()=>!!(OPT.gpu&&GPU_OK&&!VOUTE.actif);
const GDEF=`attribute vec4 g0;attribute vec4 g1;attribute vec4 g2;attribute vec4 g3;attribute vec4 g4;attribute vec3 gd;
uniform sampler2D sTab;uniform vec2 tabT;uniform vec4 chP[5];uniform vec3 chU[5];uniform vec3 chZ[5];uniform vec4 plM[15];uniform float plW[15];uniform vec3 pliK;
uniform vec4 poi;uniform vec4 mon;uniform vec2 axe;uniform vec4 twD;uniform vec2 utw;
vec4 tx(float i,float j,float f){return texture2D(sTab,vec2((i*4.+j+.5)*tabT.x,(f+.5)*tabT.y));}
vec3 tw(float j){return texture2D(sTab,vec2((j+.5)*tabT.x,5.5*tabT.y)).xyz;}
vec3 doigt(float f,float u,float l,float h){int fi=int(f+.5);vec4 P=chP[fi];float q=(u-P.x)/P.y,ex=0.;
 if(q<0.){ex=u-P.x;q=0.;}else if(q>P.z-1.){ex=u-P.w;q=P.z-1.;}
 float i=min(P.z-2.,floor(q)),a=q-i;
 vec4 A0=tx(i,0.,f),A1=tx(i,1.,f),A2=tx(i,2.,f),A3=tx(i,3.,f),B0=tx(i+1.,0.,f),B1=tx(i+1.,1.,f),B2=tx(i+1.,2.,f),B3=tx(i+1.,3.,f);
 vec3 pos=mix(A0.xyz,B0.xyz,a),lat=normalize(mix(A1.xyz,B1.xyz,a)),dor=normalize(mix(A2.xyz,B2.xyz,a)),nc=mix(A3.xyz,B3.xyz,a);float pli=mix(A0.w,B0.w,a),rho=mix(A1.w,B1.w,a);
 pos+=cross(lat,dor)*ex;
 if(pli>0.){l*=1.+pliK.x*pli*(h>0.?.5:1.);h*=h>0.?1.+pliK.y*pli:1.-pliK.z*pli;}
 vec3 p=l*lat+h*dor;float hc=dot(p,nc),hmax=.8*rho;if(hc>hmax)p+=nc*(hmax-hc);
 p+=pos;
 for(int k=0;k<3;k++){int j=fi*3+k;float w=plW[j];if(w<=0.)continue;float du=u-chU[fi][k];if(abs(du)>=chZ[fi][k])continue;float cote=du<0.?-1.:1.;float qq=(dot(p,plM[j].xyz)-plM[j].w)*cote;if(qq<.75)p+=plM[j].xyz*((.75-qq)*cote*w);}
 return p;}
float WZ(float u){if(u<=-mon.z)return 0.;if(u>=mon.w)return 1.;float t=(u+mon.z)/(mon.z+mon.w);return t*t*(3.-2.*t);}
vec3 deformeG(){float wp=g0.w;vec3 p=g0.xyz;
 if(wp<1.){p*=wp;if(g1.x>-.5)p+=doigt(g1.x,g2.x,g2.z,g3.x)*g1.z;if(g1.y>-.5)p+=doigt(g1.y,g2.y,g2.w,g3.y)*g1.w;}
 p+=gd;
 vec2 d=p.xy-mon.xy;float u=dot(d,axe),l=-d.x*axe.y+d.y*axe.x;
 if(u>-mon.z&&(poi.x!=0.||poi.y!=0.)){float f=min((u+mon.z)/utw.y,poi.w-1.001),j=floor(f),t=f-j;vec3 c=mix(tw(j),tw(j+1.),t);float s=WZ(u),a=poi.x*s,dd=poi.y*s,ou=p.z*sin(a);
  float U=c.x+ou*cos(dd)-l*sin(dd),L=c.y+ou*sin(dd)+l*cos(dd);p.z=c.z+p.z*cos(a);p.xy=mon.xy+U*axe+L*vec2(-axe.y,axe.x);}
 if(poi.z!=0.){float w=poi.z;vec2 c=twD.xy,t=twD.zw;if(u<utw.x){w=poi.z*g3.z;c=g4.xy;t=g4.zw;}
  vec2 v=p.xy-c,lx=vec2(-t.y,t.x);float al=dot(v,t),la=dot(v,lx),cw=cos(w),sw=sin(w),l2=la*cw-p.z*sw;p.z=la*sw+p.z*cw;p.xy=c+al*t+l2*lx;}
 return p;}
`;
const P1G=GPU_OK?prog(GDEF+`attribute vec3 t;uniform vec4 vue;uniform float rot;uniform vec2 pivot;uniform vec2 dec;varying vec2 r;varying float k;varying vec3 nv;varying vec3 pv;varying float prof;
void main(){vec3 a=deformeG();r=t.xy;k=t.z;vec2 d=a.xy-pivot;float u=dot(d,axe),l=-d.x*axe.y+d.y*axe.x;float cr=cos(rot),sr=sin(rot);float l2=l*cr+a.z*sr,z2=-l*sr+a.z*cr;vec2 q=pivot+u*axe+l2*vec2(-axe.y,axe.x)+dec;
 nv=vec3(0.,0.,1.);pv=vec3(u,l2,z2);prof=z2;vec2 p=(q-vue.xy)/vue.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,-z2/3000.,1.);}`,P1FS):null;
// lecture des positions calculées par la carte graphique (contrôle de fidélité seulement) : un sommet = un point = un pixel, une coordonnée par passage, codée sur 24 bits
const PGL=GPU_OK?prog(GDEF+`attribute float gi;uniform vec2 grille;uniform float comp;varying float val;
void main(){vec3 a=deformeG();val=comp<.5?a.x:comp<1.5?a.y:a.z;float cx=mod(gi,grille.x),cy=floor(gi/grille.x);gl_Position=vec4((cx+.5)/grille.x*2.-1.,(cy+.5)/grille.y*2.-1.,0.,1.);gl_PointSize=1.;}`,
`precision `+(HPF?"highp":"mediump")+` float;varying float val;void main(){float v=clamp((val+4096.)/8192.,0.,.999999);vec3 e=fract(v*vec3(1.,255.,65025.));e.xy-=e.yz/255.;gl_FragColor=vec4(e,1.);}`):null;
let GST=null;   // tampons statiques de la maille courante, partagés par toutes les mains
function chargeMailleGPU(){if(!GPU_OK)return;const nv=MESH.nv,B=MESH.B,R=MESH.anc,Q=MESH.repos,A0=MESH.att0,Z=MESH.RZ;
 const a0=new Float32Array(nv*4),a1=new Float32Array(nv*4),a2=new Float32Array(nv*4),a3=new Float32Array(nv*4),a4=new Float32Array(nv*4),ai=new Float32Array(nv),d0=new Float32Array(nv*3);
 for(let i=0;i<Z.n;i++){const o=Z.idx[i]*3;d0[o]=Q[o]-A0[o];d0[o+1]=Q[o+1]-A0[o+1];d0[o+2]=Q[o+2]-A0[o+2]}
 for(let v=0;v<nv;v++){a0[v*4]=R[v*3];a0[v*4+1]=R[v*3+1];a0[v*4+2]=R[v*3+2];a0[v*4+3]=B.wp[v];a1[v*4]=B.ch[v*2];a1[v*4+1]=B.ch[v*2+1];a1[v*4+2]=B.w[v*2];a1[v*4+3]=B.w[v*2+1];
  a2[v*4]=B.u[v*2];a2[v*4+1]=B.u[v*2+1];a2[v*4+2]=B.l[v*2];a2[v*4+3]=B.l[v*2+1];a3[v*4]=B.h[v*2];a3[v*4+1]=B.h[v*2+1];ai[v]=v;
  // rotation de l'avant-bras : centre, direction et part de rotation de la section où se trouve le sommet (au repos ; les sommets de l'avant-bras ne sont déplacés par aucun doigt)
  const x=R[v*3]+d0[v*3],y=R[v*3+1]+d0[v*3+1];let g=1,cx=ST[ITW][0],cy=ST[ITW][1],tx=STt[ITW][0],ty=STt[ITW][1];const u=(x-W0[0])*AX[0]+(y-W0[1])*AX[1];
  if(u<UTW){const s=stationDe(x,y);if(s<ITW){const ss=Math.max(0,s),k0=Math.min(NST-2,Math.floor(ss)),t=ss-k0,gg=ss/ITW;g=gg*gg*(3-2*gg);cx=ST[k0][0]+(ST[k0+1][0]-ST[k0][0])*t;cy=ST[k0][1]+(ST[k0+1][1]-ST[k0][1])*t;tx=STt[k0][0]+(STt[k0+1][0]-STt[k0][0])*t;ty=STt[k0][1]+(STt[k0+1][1]-STt[k0][1])*t;const tl=Math.hypot(tx,ty);tx/=tl;ty/=tl}}
  a3[v*4+2]=g;a4[v*4]=cx;a4[v*4+1]=cy;a4[v*4+2]=tx;a4[v*4+3]=ty}
 if(GST)for(const b of GST.b)gl.deleteBuffer(b);const b=[a0,a1,a2,a3,a4,ai].map(a=>{const q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);return q});
 let nmax=0;const cp=new Float32Array(20),cu=new Float32Array(15),cz=new Float32Array(15);NOMS.forEach((nom,f)=>{const ch=CH[nom];nmax=Math.max(nmax,ch.n);cp.set([ch.u0,ch.du,ch.n,ch.uMax],f*4);cu.set(ch.U.slice(0,3),f*3);cz.set(ch.ZP.slice(0,3),f*3)});
 const nt=MAINS.length?MAINS[0].monde.taille():Math.ceil((1500+RW)/4)+2,W=Math.max(nmax*4,nt);
 const inZ=new Uint8Array(nv);for(let i=0;i<Z.n;i++)inZ[Z.idx[i]]=1;
 GST={b,nv,W,nt,cp,cu,cz,d0,inZ,octets:(a0.byteLength*5+ai.byteLength)};
 /* TRI PRÉALABLE de l'appui (interrupteur OPT.tri) : les sommets libres d'un doigt portés par ce seul doigt sont rangés par tranches le long de l'os. Tous les sommets d'une tranche restent dans une boule
    de rayon connu autour d'un point de la ligne médiane ; si cette boule est loin de la paume, aucun sommet de la tranche ne peut la toucher et la tranche entière est écartée sans calcul.
    Les sommets partagés (paume, deux doigts, zone de relaxation) sont toujours examinés. */
 MESH.groupes=MESH.libres.map((L,f)=>{const ch=CH[NOMS[f]],NB=28,seul=[],tj=[];let u0=1e9,u1=-1e9;for(const v of L){if(B.wp[v]<1e-4&&B.ch[v*2]===f&&B.ch[v*2+1]<0&&!inZ[v]){seul.push(v);u0=Math.min(u0,B.u[v*2]);u1=Math.max(u1,B.u[v*2])}else tj.push(v)}
  const pas=(u1-u0)/NB||1,bins=[];for(let i=0;i<NB;i++)bins.push([]);for(const v of seul)bins[Math.min(NB-1,Math.floor((B.u[v*2]-u0)/pas))].push(v);
  const gu=[0],gr=[1e9],off=[0],vs=[...tj];off.push(vs.length);bins.forEach((bn,i)=>{if(!bn.length)return;const um=u0+(i+.5)*pas;let r=0;for(const v of bn)r=Math.max(r,Math.abs(B.u[v*2]-um)+1.25*Math.hypot(B.l[v*2],B.h[v*2]));gu.push(um);gr.push(r+2);for(const v of bn)vs.push(v);off.push(vs.length)});
  return {n:gu.length,u:Float32Array.from(gu),r:Float32Array.from(gr),off:Uint32Array.from(off),v:Uint16Array.from(vs),toujours:tj.length}})}
function alloueG(m){const o=m.G,nv=MESH.nv;if(o){gl.deleteBuffer(o.bd);gl.deleteTexture(o.tex)}const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
 for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
 const data=new Float32Array(GST.W*6*4);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,GST.W,6,0,gl.RGBA,gl.FLOAT,data);
 const delta=Float32Array.from(GST.d0),bd=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,bd);gl.bufferData(gl.ARRAY_BUFFER,delta,gl.DYNAMIC_DRAW);
 m.G={nv,tex,data,delta,bd,sales:[],propre:true,out:new Float32Array(nv*3),att:new Float32Array(nv*3),fait:new Uint32Array(nv),rel:new Uint32Array(nv),tampon:0,plM:new Float32Array(60),plW:new Float32Array(15),poi:new Float32Array(4),octets:data.byteLength+delta.byteLength,envoiDelta:false}}
const NCG={relax:0,appui:0,candidats:0,ecartes:0};
// CORRECTIFS calculés par le processeur, pour les seuls sommets concernés ; résultat : un décalage par sommet, ajouté par la carte graphique à la position donnée par les attaches
function correctifsGPU(m,bouge){const G=m.G,B=MESH.B,R=MESH.anc,Z=MESH.RZ,d=DSP,out=G.out,att=G.att,fait=G.fait,rel=G.rel,D=G.delta,D0=GST.d0,A0=MESH.att0,Q=MESH.repos,MQ=MESH.mq,st=++G.tampon,S=G.sales,c0=performance.now();
 for(let i=0;i<S.length;i++){const o=S[i]*3;D[o]=D0[o];D[o+1]=D0[o+1];D[o+2]=D0[o+2]}const avant=S.length;S.length=0;NCG.relax=NCG.appui=NCG.candidats=NCG.ecartes=0;
 const attache=v=>{if(fait[v]===st)return;fait[v]=st;const wp=B.wp[v],o=v*3;let x=R[o],y=R[o+1],z=R[o+2];
  if(wp<1&&!(MQ[v]&bouge)){x=A0[o];y=A0[o+1];z=A0[o+2]}else if(wp<1){x*=wp;y*=wp;z*=wp;for(let s=0;s<2;s++){const f=B.ch[v*2+s];if(f<0)continue;const nom=NOMS[f],w=B.w[v*2+s];pointDoigt(CH[nom],m.tab[nom],m.pl[nom],B.u[v*2+s],B.l[v*2+s],B.h[v*2+s]);x+=DP[0]*w;y+=DP[1]*w;z+=DP[2]*w}}
  att[o]=x;att[o+1]=y;att[o+2]=z;out[o]=x;out[o+1]=y;out[o+2]=z};
 // 1 relaxation des raccords, limitée aux doigts qui ont bougé (mêmes règles que l'interrupteur « local »)
 if(bouge&&RELAX.it>0){const T2=Z.tous;for(let i=0;i<T2.length;i++){const v=T2[i];attache(v);const o=v*3;d[o]=out[o]-R[o];d[o+1]=out[o+1]-R[o+1];d[o+2]=out[o+2]-R[o+2]}
  for(let it=0;it<RELAX.it;it++)for(let i=0;i<Z.n;i++){if(!(Z.masque[i]&bouge))continue;const a=Z.off[i],b=Z.off[i+1];let sx=0,sy=0,sz=0;for(let k=a;k<b;k++){const w=Z.nb[k]*3;sx+=d[w];sy+=d[w+1];sz+=d[w+2]}const n=b-a,l=Z.lam[i]*RELAX.w,o=Z.idx[i]*3;d[o]+=(sx/n-d[o])*l;d[o+1]+=(sy/n-d[o+1])*l;d[o+2]+=(sz/n-d[o+2])*l}
  for(let i=0;i<Z.n;i++){if(!(Z.masque[i]&bouge))continue;const v=Z.idx[i],o=v*3;out[o]=R[o]+d[o];out[o+1]=R[o+1]+d[o+1];out[o+2]=R[o+2]+d[o+2];rel[v]=st;D[o]=out[o]-att[o];D[o+1]=out[o+1]-att[o+1];D[o+2]=out[o+2]-att[o+2];S.push(v);NCG.relax++}}
 const c1=performance.now();
 // 2 appui de la peau sur la paume, pour la partie libre des doigts repliés (et du pouce)
 if(CONTACT.actif&&MESH.DRp){const DRp=MESH.DRp,e=2,j=JEU/2,inZ=GST.inZ;for(let f=0;f<5;f++){if(!m.act[f])continue;const L=MESH.libres[f],ch=CH[NOMS[f]],tab=m.tab[NOMS[f]],GR=OPT.tri?MESH.groupes[f]:null;
   const un=(v)=>{const o=v*3;if(rel[v]!==st){if(inZ[v]){att[o]=A0[o];att[o+1]=A0[o+1];att[o+2]=A0[o+2];out[o]=Q[o];out[o+1]=Q[o+1];out[o+2]=Q[o+2];fait[v]=st}else attache(v)}
    const x=out[o],y=out[o+1],z=out[o+2],lim=Math.min(DRp[v],j),dd=dPaume(x,y,z);NCG.candidats++;if(dd<lim){const gx=dPaume(x+e,y,z)-dPaume(x-e,y,z),gy=dPaume(x,y+e,z)-dPaume(x,y-e,z),gz=dPaume(x,y,z+e)-dPaume(x,y,z-e),l=HY(gx,gy,gz);if(l>1e-6){const k=(lim-dd)/l;D[o]=x+gx*k-att[o];D[o+1]=y+gy*k-att[o+1];D[o+2]=z+gz*k-att[o+2];if(rel[v]!==st)S.push(v);NCG.appui++}}};
   if(GR){for(let g=0;g<GR.n;g++){repere(ch,tab,GR.u[g]);if(dPaume(FRM[0],FRM[1],FRM[2])>GR.r[g]+j){NCG.ecartes+=GR.off[g+1]-GR.off[g];continue}for(let i=GR.off[g];i<GR.off[g+1];i++)un(GR.v[i])}}
   else for(let i=0;i<L.length;i++)un(L[i])}}
 G.envoiDelta=S.length>0||avant>0;TD.relax+=c1-c0;TD.appui+=performance.now()-c1}
// table des repères des cinq doigts + table du poignet : une petite texture de nombres par main, envoyée une fois par image
function tableGPU(m,memes){const G=m.G,W=GST.W,T4=G.data;if(!memes)NOMS.forEach((nom,f)=>{const tab=m.tab[nom],n=CH[nom].n,b=f*W*4,pl=m.pl[nom];for(let i=0;i<n;i++){const o=i*TC,q=b+i*16;T4[q]=tab[o];T4[q+1]=tab[o+1];T4[q+2]=tab[o+2];T4[q+3]=tab[o+13];T4[q+4]=tab[o+3];T4[q+5]=tab[o+4];T4[q+6]=tab[o+5];T4[q+7]=tab[o+12];T4[q+8]=tab[o+6];T4[q+9]=tab[o+7];T4[q+10]=tab[o+8];T4[q+12]=tab[o+9];T4[q+13]=tab[o+10];T4[q+14]=tab[o+11]}
   for(let k=0;k<3;k++){const j=f*3+k,mk=pl.m[k];G.plW[j]=mk?pl.mw[k]:0;if(mk){G.plM[j*4]=mk[0];G.plM[j*4+1]=mk[1];G.plM[j*4+2]=mk[2];G.plM[j*4+3]=pl.mp[k]}}});
 const tw=m.monde.table(),b=5*W*4;if(tw)for(let i=0,n=tw.length/3;i<n;i++){T4[b+i*4]=tw[i*3];T4[b+i*4+1]=tw[i*3+1];T4[b+i*4+2]=tw[i*3+2]}
 G.poi[0]=m.pose["wrist.flex"]*RAD;G.poi[1]=m.pose["wrist.dev"]*RAD;G.poi[2]=m.pose["forearm.rot"]*RAD;G.poi[3]=GST.nt}
function envoiGPU(m){const G=m.G;gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,G.tex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,GST.W,6,gl.RGBA,gl.FLOAT,G.data);gl.activeTexture(gl.TEXTURE0);
 if(G.envoiDelta){gl.bindBuffer(gl.ARRAY_BUFFER,G.bd);gl.bufferSubData(gl.ARRAY_BUFFER,0,G.delta);G.envoiDelta=false}}
function unisG(P,m){gl.uniform1i(U(P,"sTab"),5);gl.uniform2f(U(P,"tabT"),1/GST.W,1/6);gl.uniform4fv(U(P,"chP"),GST.cp);gl.uniform3fv(U(P,"chU"),GST.cu);gl.uniform3fv(U(P,"chZ"),GST.cz);gl.uniform3f(U(P,"pliK"),ANAT.pli.lateral,ANAT.pli.saillie,ANAT.pli.compression);
 gl.uniform4f(U(P,"mon"),W0[0],W0[1],RW,RWD);gl.uniform2f(U(P,"axe"),AX[0],AX[1]);gl.uniform4f(U(P,"twD"),ST[ITW][0],ST[ITW][1],STt[ITW][0],STt[ITW][1]);gl.uniform2f(U(P,"utw"),UTW,4);
 at(P,"g0",GST.b[0],4);at(P,"g1",GST.b[1],4);at(P,"g2",GST.b[2],4);at(P,"g3",GST.b[3],4);at(P,"g4",GST.b[4],4)}
function unisMainG(P,m){const G=m.G;gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,G.tex);gl.activeTexture(gl.TEXTURE0);gl.uniform4fv(U(P,"plM"),G.plM);gl.uniform1fv(U(P,"plW"),G.plW);gl.uniform4fv(U(P,"poi"),G.poi);at(P,"gd",G.bd,3)}
function unisP1(P,mode,ng){gl.useProgram(P);gl.uniform4f(U(P,"vue"),VUE.x0,VUE.y0,VUE.w,VUE.h);gl.uniform1f(U(P,"rot"),ROT*RAD);gl.uniform2f(U(P,"pivot"),W0[0],W0[1]);gl.uniform2f(U(P,"axe"),AX[0],AX[1]);gl.uniform1f(U(P,"mode"),mode);gl.uniform1f(U(P,"ngpu"),ng);
 gl.uniform1i(U(P,"sBase"),0);gl.uniform1i(U(P,"sEto"),1);gl.uniform1i(U(P,"sPeau"),2);gl.uniform1i(U(P,"sBaseP"),3);gl.uniform1i(U(P,"sEtoP"),4);gl.uniform4f(U(P,"couches"),AFF.textures?1:0,AFF.etoiles?1:0,AFF.correctifs?1:0,0);gl.uniform4f(U(P,"boiteP"),BOP[0],BOP[1],BOP[2],BOP[3]);gl.uniform2f(U(P,"taille"),D.taille[0],D.taille[1]);
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,TEX.peau);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,TEX.palm.base);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,TEX.palm.etoiles)}
function passeGPU(mode,seule){const ms=(AFF.deux?MAINS:MAINS.slice(0,1)).concat(FOULE);for(const m of ms)if(!m.G||m.G.nv!==MESH.nv){m.cleD=m.cleM="";m.maj()}for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);unisP1(P1G,mode,1);unisG(P1G);
 for(const m of ms){gl.uniform2f(U(P1G,"dec"),m.dec[0],m.dec[1]);unisMainG(P1G,m);for(const p of PIECES){if(p.equipement)continue;if(seule&&seule!==p.nom)continue;const tx=TEX[p.nom]||TEX.palm;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tx.etoiles);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tx.base);
   gl.uniform4f(U(P1G,"boite"),p.boite[0],p.boite[1],p.boite[2],p.boite[3]);gl.uniform1f(U(P1G,"genre"),0);gl.uniform1f(U(P1G,"id"),p.id);at(P1G,"t",p.bt,3);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.bi);gl.drawElements(gl.TRIANGLES,p.I.length,gl.UNSIGNED_SHORT,0)}}
 const pe=PIECES.find(p=>p.equipement);if(AFF.equipement&&(!seule||seule===pe.nom)&&ms.some(m=>m.pose.barre>0.5)){for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);unisP1(P1,mode,0);
  for(const m of ms){if(!(m.pose.barre>0.5))continue;gl.uniform2f(U(P1,"dec"),m.dec[0],m.dec[1]);const q=m.P[pe.nom];gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,TEX.palm.etoiles);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,TEX.palm.base);gl.uniform4f(U(P1,"boite"),pe.boite[0],pe.boite[1],pe.boite[2],pe.boite[3]);
   gl.uniform1f(U(P1,"genre"),2);gl.uniform1f(U(P1,"id"),pe.id);at(P1,"a",q.bp,3);at(P1,"n",q.bn,3);at(P1,"t",pe.bt,3);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,pe.bi);gl.drawElements(gl.TRIANGLES,pe.I.length,gl.UNSIGNED_SHORT,0)}}}
// FIDÉLITÉ : positions réellement calculées par la carte graphique pour la main m (lecture à la demande, jamais pendant l'animation)
let FBL=null;
function positionsGPU(m){const nv=MESH.nv,w=256,h=Math.ceil(nv/w);if(!FBL||FBL.h!==h){if(FBL){gl.deleteTexture(FBL.t);gl.deleteFramebuffer(FBL.f)}const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);FBL={t,f,h}}
 gl.bindFramebuffer(gl.FRAMEBUFFER,FBL.f);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);gl.useProgram(PGL);unisG(PGL);unisMainG(PGL,m);at(PGL,"gi",GST.b[5],1);gl.uniform2f(U(PGL,"grille"),w,h);
 const P=new Float32Array(nv*3),px=new Uint8Array(w*h*4);for(let c=0;c<3;c++){gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(U(PGL,"comp"),c);gl.drawArrays(gl.POINTS,0,nv);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px);for(let v=0;v<nv;v++)P[v*3+c]=(px[v*4]/255+px[v*4+1]/65025+px[v*4+2]/16581375)*8192-4096}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);return P}
// écart entre la peau calculée par le processeur (référence, interrupteur « local ») et celle calculée par la carte graphique, pour la pose courante de la main m
function ecartGPU(mi){const m=MAINS[mi||0],sv=Object.assign({},OPT);Object.assign(OPT,{gpu:false,local:true});m.cleD=m.cleM="";m.maj();const C=Float32Array.from(m.M.pos);Object.assign(OPT,sv,{gpu:true});m.cleD=m.cleM="";m.maj();const Gp=positionsGPU(m);Object.assign(OPT,sv);m.cleD=m.cleM="";m.maj();
 let mx=0,s=0,vm=-1,n1=0;const nv=MESH.nv;for(let v=0;v<nv;v++){const e=Math.hypot(Gp[v*3]-C[v*3],Gp[v*3+1]-C[v*3+1],Gp[v*3+2]-C[v*3+2]);s+=e;if(e>mx){mx=e;vm=v}if(e>.5)n1++}
 return {max_px:+mx.toFixed(4),moyen_px:+(s/nv).toFixed(5),sommets_au_dela_de_0_5_px:n1,sommet:vm,ou:vm<0?null:{wp:+MESH.B.wp[vm].toFixed(3),doigts:[MESH.B.ch[vm*2],MESH.B.ch[vm*2+1]],zone:GST.inZ[vm]},candidats_appui:NCG.candidats,appuis:NCG.appui,relaxes:NCG.relax,ecartes:NCG.ecartes}}
let FOULE=[];
