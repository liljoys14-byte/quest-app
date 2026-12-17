/* =====================================================================================================
   N.58 · RELAXATION DES RACCORDS PAR LA CARTE GRAPHIQUE (expérimental, réversible : interrupteur OPT.relg).
   La relaxation du processeur (Gauss-Seidel, 4 passes, N.55) reste la RÉFÉRENCE et la solution de repli.
   Principe : le déplacement d'attache (position donnée par les os − ancre) des sommets de la zone de relaxation et de
   leurs voisins est écrit dans une texture de nombres (un sommet = un texel) ; chaque passe de Jacobi relit la texture
   précédente et écrit la suivante ; le programme de sommets de la peau lit le résultat. Rien ne revient vers le processeur.
   REGROUPEMENT : toutes les mains (et, plus tard, toutes les régions du corps) partagent la même texture, une bande par
   main : le nombre de passages de rendu par image est 1 + nombre de passes, quel que soit le nombre de mains.
   CACHE : si aucun doigt d'aucune main n'a bougé, aucune passe n'est rejouée.
   ===================================================================================================== */
const CBF=gl.getExtension("WEBGL_color_buffer_float"),HFL=gl.getExtension("OES_texture_half_float"),CBH=gl.getExtension("EXT_color_buffer_half_float");
const REL={ok:false,type:"aucun",W:128,it:6,w:.8,local:true,adapt:false,itMin:2,ampMax:.5,tex:[null,null],fb:[null,null],H:0,nb:0,fin:0,sale:true,cle:"",passes:0,rejoue:0,saute:0,ms:0,itEff:0,frac:0};
let RST=null,CARTE=null;
const relActif=()=>!!(OPT.relg&&REL.ok&&RST&&!RST.trop&&gpuActif());
const PRA=GPU_OK?prog(GDEF+`varying vec3 val;void main(){val=attG()-g0.xyz;float j=abs(g3.w)-1.;gl_Position=vec4((mod(j,relT.w)+.5)*relT.x*2.-1.,(floor(j/relT.w)+relT.z+.5)*relT.y*2.-1.,0.,1.);gl_PointSize=1.;}`,
 `precision `+(HPF?"highp":"mediump")+` float;varying vec3 val;void main(){gl_FragColor=vec4(val,1.);}`):null;
const PRJ=GPU_OK?prog(`attribute vec4 g3;attribute vec4 n0;attribute vec4 n1;attribute vec4 n2;uniform sampler2D sRel;uniform vec4 relT;uniform float bouge;uniform float rw;varying vec3 val;
vec3 lit(float j){return texture2D(sRel,vec2((mod(j,relT.w)+.5)*relT.x,(floor(j/relT.w)+relT.z+.5)*relT.y)).xyz;}
float commun(float m,float b){float r=0.;for(int k=0;k<5;k++){if(mod(m,2.)>.5&&mod(b,2.)>.5)r=1.;m=floor(m/2.);b=floor(b/2.);}return r;}
void main(){float j=abs(g3.w)-1.;vec3 d=lit(j);
 if(g3.w>.5&&commun(n2.w,bouge)>.5){vec3 s=vec3(0.);float c=0.;
  if(n0.x>-.5){s+=lit(n0.x);c+=1.;}if(n0.y>-.5){s+=lit(n0.y);c+=1.;}if(n0.z>-.5){s+=lit(n0.z);c+=1.;}if(n0.w>-.5){s+=lit(n0.w);c+=1.;}
  if(n1.x>-.5){s+=lit(n1.x);c+=1.;}if(n1.y>-.5){s+=lit(n1.y);c+=1.;}if(n1.z>-.5){s+=lit(n1.z);c+=1.;}if(n1.w>-.5){s+=lit(n1.w);c+=1.;}
  if(n2.x>-.5){s+=lit(n2.x);c+=1.;}if(n2.y>-.5){s+=lit(n2.y);c+=1.;}
  if(c>0.)d+=(s/c-d)*n2.z*rw;}
 val=d;gl_Position=vec4((mod(j,relT.w)+.5)*relT.x*2.-1.,(floor(j/relT.w)+relT.z+.5)*relT.y*2.-1.,0.,1.);gl_PointSize=1.;}`,
 `precision `+(HPF?"highp":"mediump")+` float;varying vec3 val;void main(){gl_FragColor=vec4(val,1.);}`):null;
// carte thermique : un nombre par sommet (écart en px natifs), dessiné sur la peau déformée par la carte graphique
const PEC=GPU_OK?prog(GDEF+`attribute float ec;uniform vec4 vue;uniform float rot;uniform vec2 pivot;uniform vec2 dec;varying float ve;varying vec3 pv;
void main(){vec3 a=deformeG();ve=ec;vec2 d=a.xy-pivot;float u=dot(d,axe),l=-d.x*axe.y+d.y*axe.x;float cr=cos(rot),sr=sin(rot);float l2=l*cr+a.z*sr,z2=-l*sr+a.z*cr;vec2 q=pivot+u*axe+l2*vec2(-axe.y,axe.x)+dec;pv=vec3(u,l2,z2);vec2 p=(q-vue.xy)/vue.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,-z2/3000.,1.);}`,
 "#extension GL_OES_standard_derivatives : enable\nprecision mediump float;varying float ve;varying vec3 pv;uniform float emax;void main(){vec3 n=normalize(cross(dFdx(pv),dFdy(pv)));float o=.5+.5*abs(n.z);float t=clamp(ve/emax,0.,1.);vec3 c=t<.25?mix(vec3(.30,.31,.38),vec3(.12,.42,.95),t*4.):t<.5?mix(vec3(.12,.42,.95),vec3(.10,.80,.35),(t-.25)*4.):t<.75?mix(vec3(.10,.80,.35),vec3(1.,.85,.10),(t-.5)*4.):mix(vec3(1.,.85,.10),vec3(1.,.12,.10),(t-.75)*4.);gl_FragColor=vec4(c*o,1.);}"):null;
// données statiques de la maille courante : rang de chaque sommet dans la texture (g3.w : +rang+1 pour un sommet relaxé, −(rang+1) pour un simple voisin), voisins, poids, doigts concernés
function relStatique(a3){const Z=MESH.RZ,nv=MESH.nv,T2=Z.tous,rg=new Int32Array(nv).fill(-1);for(let j=0;j<T2.length;j++)rg[T2[j]]=j;const mz=new Uint8Array(nv);
 for(let i=0;i<Z.n;i++)mz[Z.idx[i]]=Z.masque[i]||32;for(let j=0;j<T2.length;j++){const v=T2[j];a3[v*4+3]=mz[v]?j+1:-(j+1)}
 const n0=new Float32Array(nv*4).fill(-1),n1=new Float32Array(nv*4).fill(-1),n2=new Float32Array(nv*4).fill(-1);let dg=0,hors=0;
 for(let i=0;i<Z.n;i++){const v=Z.idx[i],a=Z.off[i],b=Z.off[i+1];dg=Math.max(dg,b-a);for(let k=a;k<b&&k-a<10;k++){const j=rg[Z.nb[k]],q=k-a;if(j<0)hors++;if(q<4)n0[v*4+q]=j;else if(q<8)n1[v*4+q-4]=j;else n2[v*4+q-8]=j}n2[v*4+2]=Z.lam[i];n2[v*4+3]=Z.masque[i]}
 if(RST){for(const b of RST.b)gl.deleteBuffer(b);gl.deleteBuffer(RST.ei)}
 const b=[n0,n1,n2].map(a=>{const q=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,q);gl.bufferData(gl.ARRAY_BUFFER,a,gl.STATIC_DRAW);return q}),ei=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ei);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,Uint16Array.from(T2),gl.STATIC_DRAW);
 // sommets à la fois libres (testés contre la paume) et relaxés : leur position relaxée est recalculée par le processeur, sur leur seul voisinage (anneaux), pour que l'appui parte de la bonne position
 const rgz=new Int32Array(nv).fill(-1);for(let i=0;i<Z.n;i++)rgz[Z.idx[i]]=i;const ann=new Uint8Array(Z.n).fill(255),sv=[];let file=[];MESH.libres.forEach(L=>{for(const v of L)if(rgz[v]>=0){sv.push(v);ann[rgz[v]]=0;file.push(rgz[v])}});
 for(let k=1;k<=32&&file.length;k++){const nx=[];for(const i of file)for(let q=Z.off[i];q<Z.off[i+1];q++){const r=rgz[Z.nb[q]];if(r>=0&&ann[r]===255){ann[r]=k;nx.push(r)}}file=nx}
 RST={nT:T2.length,nZ:Z.n,hR:Math.ceil(T2.length/REL.W),b,ei,degre:dg,trop:dg>10||hors>0,mz,rgz,ann,sv:Int32Array.from(sv),listes:{},octets:nv*48+T2.length*2};REL.sale=true;REL.cle="";REL.H=0;relAlloue(Math.max(2,REL.nb||0))}
function relAlloue(nb){const H=RST.hR*nb;if(REL.H===H&&REL.tex[0])return REL.ok;for(let k=0;k<2;k++){if(REL.tex[k])gl.deleteTexture(REL.tex[k]);if(REL.fb[k])gl.deleteFramebuffer(REL.fb[k])}
 const essai=(type)=>{for(let k=0;k<2;k++){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const [p,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,p,v);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,REL.W,H,0,gl.RGBA,type,null);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);const ok=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;REL.tex[k]=t;REL.fb[k]=f;
   if(!ok){for(let q=0;q<=k;q++){gl.deleteTexture(REL.tex[q]);gl.deleteFramebuffer(REL.fb[q]);REL.tex[q]=REL.fb[q]=null}return false}}return true};
 REL.type="aucun";REL.ok=false;if(REL.forceDemi!==true&&FLT&&essai(gl.FLOAT)){REL.type="flottant 32 bits";REL.ok=true}else if(HFL&&essai(HFL.HALF_FLOAT_OES)){REL.type="flottant 16 bits";REL.ok=true}
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);REL.H=REL.ok?H:0;REL.nb=nb;REL.octets=REL.ok?2*REL.W*H*(REL.type==="flottant 32 bits"?16:8):0;REL.cle="";return REL.ok}
function relListe(n){let L=RST.listes[n];if(L)return L;const Z=MESH.RZ,z=[],vu=new Uint8Array(MESH.nv),v=[];for(let i=0;i<Z.n;i++)if(RST.ann[i]<=n){z.push(i);const a=Z.idx[i];if(!vu[a]){vu[a]=1;v.push(a)}for(let q=Z.off[i];q<Z.off[i+1];q++){const w=Z.nb[q];if(!vu[w]){vu[w]=1;v.push(w)}}}
 return RST.listes[n]={z:Int32Array.from(z),v:Int32Array.from(v)}}
const relMains=()=>(AFF.deux?MAINS:MAINS.slice(0,1)).concat(FOULE);
// nombre de passes de l'image : fixe (REL.it, éventuellement fractionnaire) ou ADAPTATIF (selon l'amplitude de la fermeture des doigts de la main la plus fermée : peu de passes près du repos, REL.it à pleine flexion)
function relPasses(m){let itf=REL.it;if(REL.adapt){const s=Math.max(0,Math.min(1,(m.G&&m.G.amp||0)/REL.ampMax));itf=REL.itMin+(REL.it-REL.itMin)*s*s*(3-2*s)}return Math.max(1,itf)}
function relaxeGPU(){const ms=relMains();if(!RST||RST.trop||!relAlloue(ms.length))return;for(const m of ms)if(!m.G||m.G.nv!==MESH.nv){m.cleD=m.cleM="";m.maj()}
 let np=1,cle=ms.length+"|"+REL.it+"|"+REL.adapt+"|"+REL.itMin+"|"+REL.w+"|"+REL.local+"|"+MESH.nv;for(const m of ms){if(m.G.itf===undefined){m.G.itf=relPasses(m);m.G.np=Math.ceil(m.G.itf-1e-6);m.G.frac=m.G.np-m.G.itf>1e-6?1-(m.G.np-m.G.itf):0}np=Math.max(np,m.G.np)}if(!REL.sale&&cle===REL.cle){REL.saute++;return}
 const t0=performance.now();REL.cle=cle;REL.sale=false;REL.itEff=np;
 gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.viewport(0,0,REL.W,REL.H);for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);
 // 1 déplacement d'attache de chaque sommet de la zone et de ses voisins
 gl.bindFramebuffer(gl.FRAMEBUFFER,REL.fb[0]);gl.useProgram(PRA);unisG(PRA);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,RST.ei);ms.forEach((m,k)=>{m.G.bande=k;unisMainG(PRA,m);gl.drawElements(gl.POINTS,RST.nT,gl.UNSIGNED_SHORT,0)});
 // 2 passes de Jacobi, d'une texture vers l'autre
 for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);gl.useProgram(PRJ);at(PRJ,"g3",GST.b[3],4);at(PRJ,"n0",RST.b[0],4);at(PRJ,"n1",RST.b[1],4);at(PRJ,"n2",RST.b[2],4);gl.uniform1i(U(PRJ,"sRel"),6);gl.uniform1f(U(PRJ,"rw"),REL.w);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,RST.ei);
 for(let it=0;it<np;it++){const src=it%2,dst=1-src;gl.bindFramebuffer(gl.FRAMEBUFFER,REL.fb[dst]);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,REL.tex[src]);
  ms.forEach((m,k)=>{gl.uniform4f(U(PRJ,"relT"),1/REL.W,1/REL.H,k*RST.hR,REL.W);gl.uniform1f(U(PRJ,"bouge"),it<np-m.G.np?0:REL.local?m.G.bouge||0:31);gl.drawElements(gl.POINTS,RST.nT,gl.UNSIGNED_SHORT,0)})}
 REL.fin=np%2;gl.activeTexture(gl.TEXTURE0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);REL.passes=1+np;REL.rejoue++;REL.ms+=performance.now()-t0}
function relUnis(P){const on=relActif()&&REL.tex[0]&&REL.H>0;REL.on=on;gl.uniform1i(U(P,"sRel"),6);gl.uniform1i(U(P,"sRel2"),7);
 gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,on?REL.tex[REL.fin]:null);gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,on?REL.tex[1-REL.fin]:null);gl.activeTexture(gl.TEXTURE0)}
function relMain(P,m){gl.uniform2f(U(P,"relG"),REL.on?1:0,REL.on?m.G.frac||0:0);gl.uniform4f(U(P,"relT"),1/REL.W,1/(REL.H||1),(m.G.bande||0)*(RST?RST.hR:0),REL.W)}
function passeCarte(){const ms=relMains();gl.useProgram(PEC);for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);gl.uniform4f(U(PEC,"vue"),VUE.x0,VUE.y0,VUE.w,VUE.h);gl.uniform1f(U(PEC,"rot"),ROT*RAD);gl.uniform2f(U(PEC,"pivot"),W0[0],W0[1]);gl.uniform1f(U(PEC,"emax"),CARTE.max);unisG(PEC);
 const m=ms[0];gl.uniform2f(U(PEC,"dec"),m.dec[0],m.dec[1]);unisMainG(PEC,m);at(PEC,"ec",CARTE.b,1);for(const p of PIECES){if(p.equipement)continue;gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.bi);gl.drawElements(gl.TRIANGLES,p.I.length,gl.UNSIGNED_SHORT,0)}for(let i=0;i<8;i++)gl.disableVertexAttribArray(i)}
function carte(E,max){if(CARTE){gl.deleteBuffer(CARTE.b);CARTE=null}if(E){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,Float32Array.from(E),gl.STATIC_DRAW);CARTE={b,max:max||1}}rendu()}
