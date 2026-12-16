// ---------- N.36 / N.37 : doigt en volume complet (solution D), générique : un tube fermé autour de la chaîne d'os ----------
// Faces : dos = dessin validé (pièce du doigt), côtés et paume = bandes redressées (dessinées si fournies, sinon provisoires par calcul).
// Aucun os ni contrôleur n'est modifié : le tube lit la même ligne centrale (courbe()) que les autres doigts.
const TUBES=["middle"], TB_={}, VC={roulis:0,tangage:0};
let KCONT=1, CONTACT={actif:false,k:1,penetration:0};
const PT=prog(`attribute vec2 a;attribute float dz;attribute vec2 uvD;attribute vec3 sv;attribute float nz;attribute vec2 kn;attribute vec3 va;uniform vec4 vue;
varying vec2 vD;varying vec3 vs;varying float vn;varying vec2 vk;varying vec3 vv;
void main(){vD=uvD;vs=sv;vn=nz;vk=kn;vv=va;vec2 p=(a-vue.xy)/vue.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,-dz/3000.,1);}`,
`precision mediump float;varying vec2 vD;varying vec3 vs;varying float vn;varying vec2 vk;varying vec3 vv;
uniform sampler2D sD;uniform sampler2D sB;uniform sampler2D sL;uniform sampler2D sP;uniform sampler2D sK;uniform vec3 ju;uniform vec3 jr;uniform vec3 jf;uniform float carte;uniform float passe;uniform float fm;uniform vec4 teinte;
void main(){float c=cos(vs.y),s=sin(vs.y);
 if(carte>.5){if(passe>1.5)discard;float uu=clamp(vs.x,0.,1.)*255.;gl_FragColor=vec4(floor(uu)/255.,fract(uu),vs.y/6.2832,1.);return;}   // carte de surface (u, tour) pour reporter un dessin sur le doigt
 // N.38 : correctif DESSINÉ de la jointure pliée, attaché à la surface du doigt, dosé par l'angle de chaque articulation (IPP, IPD)
 vec4 kc=vec4(0.);for(int j=1;j<3;j++){float uj=j==1?ju.y:ju.z,rj=j==1?jr.y:jr.z,fj=j==1?jf.y:jf.z,t=(vs.z-uj)/rj;if(abs(t)<1.&&c>0.){vec4 k=texture2D(sK,vec2(.5+.5*s,.5+.5*t));float w=k.a*fj;kc=vec4(mix(kc.rgb,k.rgb,w/max(w+kc.a*(1.-w),.001)),w+kc.a*(1.-w));}}
 // N.37 : chaque face dessinée pèse selon l'orientation de la surface ET selon la vue (dos, côté, paume) sous laquelle la phalange est regardée
 float wd=pow(max(c,0.),1.5)*pow(.12+max(vv.x,0.),2.),wl0=pow(abs(s),1.5)*pow(.12+abs(vv.y),2.),wp=pow(max(-c,0.),1.5)*pow(.12+max(vv.z,0.),2.);
 vec4 d=mix(texture2D(sD,vD),texture2D(sB,vD),clamp(vk.x*.45,0.,1.)*(1.-kc.a));float da=d.a;vec3 dc=d.rgb/max(da,.001);
 dc+=vec3(.13,.12,.22)*clamp(vk.x,0.,1.)*pow(max(c,0.),4.)*.55*(1.-kc.a);dc=mix(dc,kc.rgb,kc.a*step(.5,da));   // tête de l'os sous la peau tendue de la jointure pliée
 float af=smoothstep(mix(0.,10.,fm),mix(26.,24.,fm),vs.z);            // racine : sous la jointure, seul le dos dessiné (fondu dans la paume) existe
 wd*=mix(1.,step(.5,da),af);float wl=wl0;
 vec3 lc=texture2D(sL,vec2((1.-c)*.5,vs.x)).rgb,pc=texture2D(sP,vec2(.5+.5*s,vs.x)).rgb;
 float pli=clamp(vk.y,0.,1.);pc*=1.-.42*pli;lc*=1.-.42*pli*clamp(.35-c,0.,1.);
 vec3 col=(dc*wd+lc*wl+pc*wp)/max(wd+wl+wp,.001);
 col*=.95+.05*clamp(vn,0.,1.);
 col*=mix(.20,1.,smoothstep(.02,.17,abs(vn)));   // trait d'encre sur le contour du volume, y compris devant la paume
 float al=mix(da*clamp(c*4.,0.,1.)*(1.-fm),1.,af);   // jointure pliée : la tête de l'os appartient à la paume, le doigt ne la recouvre plus
 if(passe<1.5&&al<.6)discard;if(passe>1.5&&(al>=.6||al<.01))discard;
 col=mix(col,teinte.rgb,teinte.a);gl_FragColor=vec4(col*al,al);}`);
function axe(c,cv,uu){const fi=Math.min(c.n-1.001,Math.max(0,(uu-c.U0)/c.du)),i=Math.floor(fi),t=fi-i,L=(A)=>A[i]+(A[i+1]-A[i])*t;return [L(cv.cx),L(cv.cy),L(cv.ph),L(cv.th),L(cv.zc)]}
function reposXY(c,uu,l){const fi=Math.min(c.n-1.001,Math.max(0,(uu-c.U0)/c.du)),i=Math.floor(fi),t=fi-i,th=c.rest(uu);return [c.cx[i]+(c.cx[i+1]-c.cx[i])*t-l*Math.sin(th),c.cy[i]+(c.cy[i+1]-c.cy[i])*t+l*Math.cos(th)]}
function texDe(src){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
 for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
async function tubeInit(nom,im){const c=CH[nom],[x0,y0,w,h]=D.boites[nom],T={nom,c,NP:24};
 const U0=-44,U3=c.u[3];T.us=[];for(let u=U0;u<U3-0.01;u+=(u>U3-40?2:4))T.us.push(u);T.us.push(U3);
 const NU=T.us.length,NP=T.NP,nv=NU*(NP+1);T.NU=NU;
 T.uvD=new Float32Array(nv*2);T.sv=new Float32Array(nv*3);T.pos=new Float32Array(nv*2);T.dz=new Float32Array(nv);T.nz=new Float32Array(nv);T.kn=new Float32Array(nv*2);T.p3=new Float32Array(nv*3);T.n3=new Float32Array(nv*3);
 T.rw=new Float32Array(NU);T.cap=new Float32Array(NU);T.ce=new Float32Array(NU);T.hd=new Float32Array(NU);T.hp=new Float32Array(NU);T.va=new Float32Array(nv*3);T.ud=new Float32Array(NU);T.fin=new Float32Array(NU).fill(1);
 const hwT=demiLargeur(c,U3-34);
 for(let i=0;i<NU;i++){const u=T.us[i];let r=demiLargeur(c,Math.max(u,30));const q=(U3-u)/hwT;T.cap[i]=q>=1?1:Math.sqrt(Math.max(0,1-(1-q)*(1-q)));if(q<1)r=Math.min(r,hwT)*Math.max(T.cap[i],.02);T.rw[i]=r;T.ce[i]=centre(c,Math.min(Math.max(u,30),U3-34));T.hd[i]=T.hp[i]=EP*r;T.ud[i]=u;
  for(let j=0;j<=NP;j++){const k=i*(NP+1)+j,ph=j/NP*2*Math.PI,xy=reposXY(c,u,centre(c,Math.max(u,30))+0.88*r*Math.sin(ph));T.uvD[k*2]=(xy[0]-x0)/w;T.uvD[k*2+1]=(xy[1]-y0)/h;T.sv[k*3]=Math.min(1,Math.max(0,u/U3));T.sv[k*3+1]=ph;T.sv[k*3+2]=u}}
 // N.37 : volume de chaque phalange d'après la planche dessinée (vue de côté : demi-épaisseurs dorsale et palmaire ; vue de dos : largeur du bout)
 const PF=D.profils&&D.profils[nom];T.profil=!!PF;
 if(PF){const at=(A,u)=>{const f=Math.min(A.length-1.001,Math.max(0,u/PF.du)),i=Math.floor(f);return A[i]+(A[i+1]-A[i])*(f-i)};
  const rs=[];for(let u=c.u[1]*.7;u<c.u[2]+.5*(U3-c.u[2]);u+=4)rs.push(2*demiLargeur(c,u)/at(PF.wd,u));rs.sort((a,b)=>a-b);const kp=rs[rs.length>>1];T.k_planche=kp;
  const UR=0.5*c.u[1];   // en amont, la planche montre la main : on garde le rapport épaisseur / largeur mesuré à cet endroit
  for(let i=0;i<NU;i++){const u=T.us[i],qq=Math.min(1,Math.max(0,(U3-u)/14)),fin=Math.max(.04,Math.sqrt(1-(1-qq)*(1-qq)));
   if(u>U3-46){const w=Math.min(1,(u-(U3-46))/14);T.rw[i]=(T.rw[i]*(1-w)+w*kp*at(PF.wd,u)/2)*(w<1?1:fin)}
   const uu=Math.max(u,UR),sc=u<UR?demiLargeur(c,Math.max(u,30))/demiLargeur(c,UR):1;T.hd[i]=kp*at(PF.hd,uu)*sc*fin;T.hp[i]=kp*at(PF.hp,uu)*sc*fin;T.fin[i]=fin}
  for(let i=0;i<NU;i++)for(let j=0;j<=NP;j++){const k=i*(NP+1)+j,u=T.us[i],xy=reposXY(c,u,centre(c,Math.max(u,30))+0.88*T.rw[i]*Math.sin(j/NP*2*Math.PI));T.uvD[k*2]=(xy[0]-x0)/w;T.uvD[k*2+1]=(xy[1]-y0)/h}}
 T.box=[x0,y0,w,h];
 const I=[];for(let i=0;i<NU-1;i++)for(let j=0;j<NP;j++){const a=i*(NP+1)+j,b=a+1,d=a+NP+1,e=d+1;I.push(a,b,d,b,e,d)}T.idx=new Uint16Array(I);
 // textures : dos, dos lissé (peau tendue des jointures pliées), bandes latérale et palmaire
 const k=document.createElement("canvas");k.width=w;k.height=h;let g=k.getContext("2d");g.drawImage(im,0,0);const px=g.getImageData(0,0,w,h).data;
 const kb=document.createElement("canvas");kb.width=w;kb.height=h;g=kb.getContext("2d");g.filter="blur(5px)";g.drawImage(im,0,0);g.filter="none";g.globalCompositeOperation="destination-in";g.drawImage(im,0,0);
 T.tD=TEX[nom];T.tB=texDe(kb);
 const NA=256,NB=64,rd=document.createElement("canvas");rd.width=NB;rd.height=NA;g=rd.getContext("2d");const id=g.createImageData(NB,NA),uN=c.u[2]+0.30*(U3-c.u[2]);
 for(let a=0;a<NA;a++){const u=Math.min(a/(NA-1)*U3,uN),r=demiLargeur(c,Math.max(u,30));for(let b=0;b<NB;b++){const xy=reposXY(c,u,centre(c,Math.max(u,30))+(2*b/(NB-1)-1)*0.5*r),X=Math.round(xy[0]-x0),Y=Math.round(xy[1]-y0),o=(a*NB+b)*4;
   if(X>=0&&Y>=0&&X<w&&Y<h){const q=(Y*w+X)*4;id.data[o]=px[q];id.data[o+1]=px[q+1];id.data[o+2]=px[q+2];id.data[o+3]=255}else id.data[o+3]=255}}
 g.putImageData(id,0,0);
 const bande=async(cle,prov)=>{const cvs=document.createElement("canvas"),gd=D.faces&&D.faces[nom]&&D.faces[nom][cle]?2:1;cvs.width=NB*2*gd;cvs.height=NA*2*gd;const q=cvs.getContext("2d");
  if(D.faces&&D.faces[nom]&&D.faces[nom][cle]){const fi=new Image();fi.src=D.faces[nom][cle];await fi.decode();q.drawImage(fi,0,0,cvs.width,cvs.height);T.faces=T.faces||{};T.faces[cle]="dessinée"}
  else{q.filter="blur(7px)";q.drawImage(rd,-8,-8,cvs.width+16,cvs.height+16);q.filter="none";prov(q,cvs.width,cvs.height);T.faces=T.faces||{};T.faces[cle]="provisoire (calculée à partir du dos)"}
  T["c_"+cle]=cvs;return texDe(cvs)};
 T.tL=await bande("lateral",(q,W,H)=>{const gr=q.createLinearGradient(0,0,W,0);gr.addColorStop(0,"rgba(120,120,200,.08)");gr.addColorStop(.6,"rgba(8,6,28,.04)");gr.addColorStop(1,"rgba(6,4,22,.22)");q.fillStyle=gr;q.fillRect(0,0,W,H)});
 T.tP=await bande("palmar",(q,W,H)=>{q.fillStyle="rgba(8,6,26,.10)";q.fillRect(0,0,W,H);q.strokeStyle="rgba(4,3,16,.55)";q.lineWidth=3;
  for(const uj of [0.02*U3,c.u[1],c.u[2]]){const y=uj/U3*H;q.beginPath();q.moveTo(0,y-3);q.quadraticCurveTo(W/2,y+5,W,y-3);q.stroke()}});
 T.KJ=1.1;if(D.correctifs&&D.correctifs[nom]&&D.correctifs[nom].jointure){const ki=new Image();ki.src=D.correctifs[nom].jointure;await ki.decode();gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);T.tK=texDe(ki);gl.bindTexture(gl.TEXTURE_2D,T.tK);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,ki);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);T.correctif="dessiné"}
 else{const k0=document.createElement("canvas");k0.width=k0.height=2;T.tK=texDe(k0);T.correctif="aucun"}
 T.b={p:buf(T.pos),z:buf(T.dz),v:buf(T.va),u:buf(T.uvD),s:buf(T.sv,gl.ARRAY_BUFFER,gl.STATIC_DRAW),n:buf(T.nz),k:buf(T.kn),i:buf(T.idx,gl.ELEMENT_ARRAY_BUFFER,gl.STATIC_DRAW)};
 TB_[nom]=T;tubeCalc(T,null,true)}
// géométrie : anneau (u, φ) -> point 3D dans le repère de la main (x, y écran natifs ; z vers l'observateur)
function tubeCalc(T,cv,repos){const c=T.c,nom=T.nom,NP=T.NP,NU=T.NU;if(!cv)cv=courbeRepos(c);
 const f=repos?[0,0,0]:[valeur(nom+".mcp")*RAD,valeur(nom+".pip")*RAD,valeur(nom+".dip")*RAD];
 const o=axe(c,cv,0),d0=[Math.cos(c.a[0]),Math.sin(c.a[0])],n0=[-d0[1],d0[0]],cr=Math.cos(VC.roulis*RAD),sr=Math.sin(VC.roulis*RAD),ct=Math.cos(VC.tangage*RAD),st=Math.sin(VC.tangage*RAD),vue=AFF.isole&&!repos;
 // N.37 : la peau du dos glisse : l'allongement du côté tendu est réparti entre les milieux des phalanges au lieu d'étirer la seule jointure
 const U3=c.u[3],anc=[T.us[0],0.5*c.u[1],0.5*(c.u[1]+c.u[2]),0.5*(c.u[2]+U3),U3];let tmax=1;
 if(!repos&&T.profil){const Sd=new Float32Array(NU);for(let i=1;i<NU;i++){const dth=Math.abs(axe(c,cv,T.us[i])[3]-axe(c,cv,T.us[i-1])[3]);Sd[i]=Sd[i-1]+(T.us[i]-T.us[i-1])+0.5*(T.hd[i]+T.hd[i-1])*dth}
  let a=0;for(let i=0;i<NU;i++){const u=T.us[i];while(a<anc.length-2&&u>anc[a+1])a++;const ia=T.us.findIndex(v=>v>=anc[a]),ib=T.us.findIndex(v=>v>=anc[a+1]),t=(Sd[i]-Sd[ia])/Math.max(1e-6,Sd[ib]-Sd[ia]);T.ud[i]=T.us[ia]+(T.us[ib]-T.us[ia])*Math.min(1,Math.max(0,t));
   if(i&&u>0&&u<U3-20){const e=(Sd[i]-Sd[i-1])/Math.max(1e-6,T.ud[i]-T.ud[i-1]);tmax=Math.max(tmax,e)}}}
 else for(let i=0;i<NU;i++)T.ud[i]=T.us[i];
 T.etirement_texture_dos=tmax;const bx=T.box;
 for(let i=0;i<NU;i++){const u=T.us[i],A=axe(c,cv,u),rw0=T.rw[i];let bd=0,pn=0,ks=0,kp=0,pb=0,lg=0;
  for(let j=0;j<3;j++){const sg=Math.sin(Math.min(Math.abs(f[j]),2)/2),e=(u-c.u[j])/(0.75*c.r[j]),gl_=Math.exp(-e*e),e2=(u-c.u[j])/(0.34*c.r[j]),gn=Math.exp(-e2*e2);
   const e3=(u-c.u[j]-0.95*c.r[j])/(0.6*c.r[j]),e4=(u-c.u[j]+0.95*c.r[j])/(0.6*c.r[j]);
   bd+=0.14*sg*gl_;pn+=0.38*sg*gn;pb+=0.20*sg*(Math.exp(-e3*e3)+Math.exp(-e4*e4));lg+=0.07*sg*gl_;ks=Math.max(ks,sg*gl_*1.15);kp=Math.max(kp,sg*gn)}
  const fer=(vue&&i==0)?0.02:1,rw=rw0*(1+lg)*fer;   // chairs comprimées : la pulpe gonfle de part et d'autre du pli, la jointure s'élargit un peu
  let zD=Math.cos(A[3]),zL=0;if(vue){zD=Math.sin(A[3])*st+Math.cos(A[3])*cr*ct;zL=-sr*ct}
  const sn=Math.sin(A[3]),cs=Math.cos(A[3]),dx=Math.cos(A[2]),dy=Math.sin(A[2]);
  for(let j=0;j<=NP;j++){const k=i*(NP+1)+j,ph=j/NP*2*Math.PI,sp=Math.sin(ph),cp=Math.cos(ph);
   const rt=fer*(cp>0?T.hd[i]*(1+bd*cp):T.hp[i]*Math.max(.35,1-pn*-cp+pb*-cp)),l=T.ce[i]+rw*sp,h=rt*cp;
   T.va[k*3]=zD;T.va[k*3+1]=zL;T.va[k*3+2]=-zD;
   if(T.profil){const xy=reposXY(c,T.ud[i],centre(c,Math.max(T.ud[i],30))+0.88*rw0*sp);T.uvD[k*2]=(xy[0]-bx[0])/bx[2];T.uvD[k*2+1]=(xy[1]-bx[1])/bx[3]}
   const qf=T.fin[i],qa=Math.sqrt(1-qf*qf);   // bout arrondi : la normale se couche vers l'axe du doigt
   let x=A[0]-l*dy+h*sn*dx,y=A[1]+l*dx+h*sn*dy,z=A[4]+h*cs,nl=qf*sp,na=qf*cp*sn+qa*cs,nzz=qf*cp*cs-qa*sn;
   T.p3[k*3]=x;T.p3[k*3+1]=y;T.p3[k*3+2]=z;T.n3[k*3]=nl;T.n3[k*3+1]=na;T.n3[k*3+2]=nzz;
   if(vue){let vx=x-o[0],vy=y-o[1],al=vx*d0[0]+vy*d0[1],la=vx*n0[0]+vy*n0[1];
    let la2=la*cr+z*sr,z2=-la*sr+z*cr,nl2=nl*cr+nzz*sr,nz2=-nl*sr+nzz*cr;const al2=al*ct-z2*st;z=al*st+z2*ct;nzz=na*st+nz2*ct;
    x=o[0]+al2*d0[0]+la2*n0[0];y=o[1]+al2*d0[1]+la2*n0[1]}
   if(!repos){const q=poignet(x,y);T.pos[k*2]=q[0];T.pos[k*2+1]=q[1];T.dz[k]=z+BIAIS+q[2];T.nz[k]=nzz;T.kn[k*2]=ks;T.kn[k*2+1]=kp}}}
 if(repos){T.r3=new Float32Array(T.p3)}}
function courbeRepos(c){return {cx:c.cx,cy:c.cy,ph:Float32Array.from({length:c.n},(_,i)=>c.rest(c.U0+i*c.du)),th:new Float32Array(c.n),zc:new Float32Array(c.n)}}
// contact avec la paume : la face palmaire de la paume est un plan sous l'axe ; si le doigt replié y entre, IPP et IPD sont retenues
function penetration(c,cv){const L1=c.u[1],o=axe(c,cv,0),d0=[Math.cos(c.a[0]),Math.sin(c.a[0])],ZV=-EP*demiLargeur(c,30)*1.15;let p=0;
 for(let u=0.6*L1;u<=c.u[3];u+=6){const A=axe(c,cv,u);if(A[3]<1.75)continue;const al=(A[0]-o[0])*d0[0]+(A[1]-o[1])*d0[1];if(al>0.5*L1)continue;
  const rt=EP*demiLargeur(c,u);if(A[4]<ZV+rt)p=Math.max(p,A[4]+rt-ZV)}return p}
function contactResout(nom){const c=CH[nom];KCONT=1;let p=penetration(c,courbe(c,nom));CONTACT={actif:false,k:1,penetration:+p.toFixed(1)};if(p<=0||!AFF.contact)return;
 let lo=0,hi=1;for(let i=0;i<11;i++){KCONT=(lo+hi)/2;if(penetration(c,courbe(c,nom))>0)hi=KCONT;else lo=KCONT}KCONT=lo;CONTACT={actif:true,k:+lo.toFixed(3),penetration:+penetration(c,courbe(c,nom)).toFixed(1)}}
function tubeDessine(T,passe){gl.useProgram(PT);gl.uniform4f(gl.getUniformLocation(PT,"vue"),VUE.x0,VUE.y0,VUE.w,VUE.h);gl.uniform1f(gl.getUniformLocation(PT,"passe"),passe);gl.uniform1f(gl.getUniformLocation(PT,"fm"),Math.min(1,Math.max(0,Math.sin(Math.abs(valeur(T.nom+".mcp"))*RAD)*1.6)));
 const t=TEINTES[T.nom];gl.uniform4f(gl.getUniformLocation(PT,"teinte"),t[0],t[1],t[2],AFF.pieces?0.5:0);
 const c=T.c,fx=j=>AFF.correctif===false?0:Math.min(1,Math.max(0,(Math.sin(Math.min(Math.abs(valeur(T.nom+"."+["mcp","pip","dip"][j])),120)*RAD/2)-0.09)/0.52));
 gl.uniform3f(gl.getUniformLocation(PT,"ju"),c.u[0],c.u[1],c.u[2]);gl.uniform3f(gl.getUniformLocation(PT,"jr"),T.KJ*c.r[0],T.KJ*c.r[1],T.KJ*c.r[2]);gl.uniform3f(gl.getUniformLocation(PT,"jf"),0,fx(1),fx(2));gl.uniform1f(gl.getUniformLocation(PT,"carte"),AFF.carte?1:0);
 [["sD",T.tD],["sB",T.tB],["sL",T.tL],["sP",T.tP],["sK",T.tK]].forEach(([n,tx],i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tx);gl.uniform1i(gl.getUniformLocation(PT,n),i)});gl.activeTexture(gl.TEXTURE0);
 const at=(n,b,sz,d)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);if(d)gl.bufferData(gl.ARRAY_BUFFER,d,gl.DYNAMIC_DRAW);const l=gl.getAttribLocation(PT,n);if(l<0)return;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,sz,gl.FLOAT,false,0,0)};
 at("a",T.b.p,2,T.pos);at("dz",T.b.z,1,T.dz);at("uvD",T.b.u,2,T.uvD);at("va",T.b.v,3,T.va);at("sv",T.b.s,3);at("nz",T.b.n,1,T.nz);at("kn",T.b.k,2,T.kn);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,T.b.i);gl.drawElements(gl.TRIANGLES,T.idx.length,gl.UNSIGNED_SHORT,0);
 for(const n of ["uvD","sv","nz","kn","va"]){const l=gl.getAttribLocation(PT,n);if(l>=0)gl.disableVertexAttribArray(l)}}
// indicateurs adaptés au volume (N.36) : calculés dans l'espace 3D local du doigt, avant toute orientation de contrôle
function indicateurs(T){const c=T.c,cv=CVS[T.nom],NP=T.NP,NU=T.NU,P=T.p3,R=T.r3,o={};
 // 1. longueurs anatomiques : longueur 3D de l'axe de chaque phalange
 let em=0;for(let j=0;j<3;j++){let L=0,a=axe(c,cv,c.u[j]);for(let u=c.u[j]+2;u<=c.u[j+1]+0.01;u+=2){const b=axe(c,cv,u);L+=Math.hypot(b[0]-a[0],b[1]-a[1],b[4]-a[4]);a=b}let L0=0,cr=courbeRepos(c),a0=axe(c,cr,c.u[j]);for(let u=c.u[j]+2;u<=c.u[j+1]+0.01;u+=2){const b=axe(c,cr,u);L0+=Math.hypot(b[0]-a0[0],b[1]-a0[1]);a0=b}em=Math.max(em,Math.abs(L/L0-1))}o.longueurs_ecart_max_pct=+(em*100).toFixed(2);
 // 2. maillage dans son espace local : faces dont la normale 3D pointe vers l'intérieur
 let inv=0,tri=0;for(let t=0;t<T.idx.length;t+=3){const a=T.idx[t]*3,b=T.idx[t+1]*3,d=T.idx[t+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[d]-P[a],vy=P[d+1]-P[a+1],vz=P[d+2]-P[a+2];
  const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nzv=ux*vy-uy*vx,ar=Math.hypot(nx,ny,nzv);if(ar<1e-4)continue;tri++;
  const rx=R[b]-R[a],ry=R[b+1]-R[a+1],rz=R[b+2]-R[a+2],sx=R[d]-R[a],sy=R[d+1]-R[a+1],sz=R[d+2]-R[a+2],mx=ry*sz-rz*sy,my=rz*sx-rx*sz,mz=rx*sy-ry*sx;
  // même orientation qu'au repos par rapport à la normale sortante du tube
  const i0=T.idx[t];const A=axe(c,cv,T.us[Math.floor(i0/(NP+1))]);const ox=P[a]-A[0],oy=P[a+1]-A[1],oz=P[a+2]-A[4];const A0=axe(c,courbeRepos(c),T.us[Math.floor(i0/(NP+1))]);const qx=R[a]-A0[0],qy=R[a+1]-A0[1],qz=R[a+2]-A0[4];
  if((nx*ox+ny*oy+nzv*oz)*(mx*qx+my*qy+mz*qz)<0)inv++}
 o.faces=tri;o.faces_inversees=inv;
 // 3. continuité : étirement et compression de la surface le long du doigt (dos et paume), angle maximal entre deux anneaux
 let emax=0,cmin=9,amax=0;for(let i=0;i<NU-1;i++){for(const j of [0,NP/2]){const a=(i*(NP+1)+j)*3,b=((i+1)*(NP+1)+j)*3,L=Math.hypot(P[b]-P[a],P[b+1]-P[a+1],P[b+2]-P[a+2]),L0=Math.hypot(R[b]-R[a],R[b+1]-R[a+1],R[b+2]-R[a+2]);if(L0>1&&T.us[i]>-30&&T.us[i+1]<c.u[3]-40){const r=L/L0;if(j==0)emax=Math.max(emax,r);else cmin=Math.min(cmin,r)}}
  const t1=axe(c,cv,T.us[i])[3],t2=axe(c,cv,T.us[i+1])[3];amax=Math.max(amax,Math.abs(t2-t1)/RAD)}
 o.dos_etirement_max=+emax.toFixed(2);o.paume_compression_min=+cmin.toFixed(2);o.angle_max_entre_anneaux_deg=+amax.toFixed(1);
 // 4. intersections : sommets entrés dans une autre partie du même doigt (hors voisinage immédiat)
 let it=0;const ax=[];for(let u=0;u<=c.u[3];u+=8){const A=axe(c,cv,u);ax.push([u,A[0],A[1],A[4],EP*demiLargeur(c,Math.max(u,30))])}
 for(let i=0;i<NU;i+=2)for(let j=0;j<NP;j+=3){const k=(i*(NP+1)+j)*3,u=T.us[i];if(u<0)continue;for(const q of ax){if(Math.abs(q[0]-u)<2.4*T.rw[i]+30)continue;if(Math.hypot(P[k]-q[1],P[k+1]-q[2],P[k+2]-q[3])<0.7*q[4]){it++;break}}}
 o.auto_intersections=it;o.contact=CONTACT;
 // 7. volume : volume du tube rapporté au repos, longueur apparente à l'écran
 let V=0,V0=0;const CR=courbeRepos(c);for(let i=0;i<NU-1;i++){const du=T.us[i+1]-T.us[i];if(T.us[i]<0)continue;const a=(i*(NP+1))*3,b=(i*(NP+1)+NP/2)*3,A=axe(c,cv,T.us[i]);const hd=Math.hypot(P[a]-A[0],P[a+1]-A[1],P[a+2]-A[4]),hp=Math.hypot(P[b]-A[0],P[b+1]-A[1],P[b+2]-A[4]);const A0=axe(c,CR,T.us[i]),h0=Math.hypot(R[a]-A0[0],R[a+1]-A0[1],R[a+2]-A0[4]),p0=Math.hypot(R[b]-A0[0],R[b+1]-A0[1],R[b+2]-A0[4]);V+=Math.PI*T.rw[i]*(hd+hp)/2*du;V0+=Math.PI*T.rw[i]*(h0+p0)/2*du}
 o.volume_rapport=+(V/V0).toFixed(3);
 let zmin=1e9,zmax=-1e9;for(let k=0;k<T.dz.length;k++){zmin=Math.min(zmin,T.dz[k]);zmax=Math.max(zmax,T.dz[k])}o.profondeur_min_max=[Math.round(zmin),Math.round(zmax)];
 o.faces_graphiques=T.faces;o.etirement_texture_dos=+(T.etirement_texture_dos||0).toFixed(2);o.profil_dessine=!!T.profil;o.correctif_jointure=T.correctif;return o}
