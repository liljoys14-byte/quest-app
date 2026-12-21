// N.66 — BANC S25 AUTOMATISÉ : test RAPIDE (≈ 8 min) et test COMPLET (≈ 20 min), export local des mesures image par image.
// Sépare : travail processeur par image (calcul + envoi + dessin, sans attente), attente de la carte graphique (gl.finish, protocole « individuel »),
// cadence réellement affichée (intervalles requestAnimationFrame). Un résultat PC n'est PAS un résultat mobile.
// Sections : 1 poses hors ligne contre solveur ; 2 niveaux de détail sans gel (Worker + niveaux résidents) ; 3 mémoire (cycles, plafond, allocations) ;
// 4 deux personnages indépendants (morphologies, programmes aléatoires, interruptions, coûts séparés et cumulés, contrôle d'indépendance) ;
// 5 RÉSERVE corps complet = CHARGE SIMULÉE (pas le corps complet) ; 6 fidélité (sauts entre modes de calcul).
(function(){const X=window.N63;const G=()=>document.getElementById("gl63").getContext("webgl");const $=id=>document.getElementById(id);
const q=(T,f)=>{if(!T.length)return NaN;T=T.slice().sort((a,b)=>a-b);return T[Math.min(T.length-1,Math.floor(f*T.length))]},f2=x=>isNaN(x)?"?":x.toFixed(2),f1=x=>isNaN(x)?"?":x.toFixed(1),f0=x=>isNaN(x)?"?":x.toFixed(0);
const pause=()=>new Promise(r=>setTimeout(r,0)),raf=()=>new Promise(r=>requestAnimationFrame(r));
const st=T=>`méd. ${f2(q(T,.5))} / P95 ${f2(q(T,.95))} / P99 ${f2(q(T,.99))} / max ${f2(q(T,1))} ms`;
const Mo=x=>(x/1048576).toFixed(1);
// ---------- mesures mémoire ----------
// tampons de la carte graphique : comptés à l'envoi (bufferData) et à la suppression ; tas JS : lecture indicative, signalée FIGÉE si elle ne bouge jamais
let SV=null;function suivi(){if(SV)return SV;const g=G();SV={map:new Map(),tot:0,max:0};const lie={},bb=g.bindBuffer.bind(g),bd=g.bufferData.bind(g),db=g.deleteBuffer.bind(g);
 g.bindBuffer=(t,b)=>{lie[t]=b;return bb(t,b)};g.bufferData=(t,d,u)=>{const b=lie[t],n=typeof d==="number"?d:d.byteLength;SV.tot+=n-(SV.map.get(b)||0);SV.map.set(b,n);if(SV.tot>SV.max)SV.max=SV.tot;return bd(t,d,u)};g.deleteBuffer=b=>{SV.tot-=SV.map.get(b)||0;SV.map.delete(b);return db(b)};return SV}
const TAS=[];function tas(){if(!performance.memory)return NaN;const v=performance.memory.usedJSHeapSize;TAS.push(v);return v}
function tasFige(){return TAS.length>3&&TAS.every(v=>v===TAS[0])}
// octets ATTEIGNABLES (tableaux typés exacts ; nombres ordinaires estimés à 8 octets) depuis une structure (sans double compte) : précalcul, poses, niveaux, tampons CPU des pièces
function octets(racines){const vu=new Set();let o=0;const pile=[...racines];while(pile.length){const x=pile.pop();if(typeof x==="number"){o+=8;continue}if(!x||typeof x!=="object"||vu.has(x))continue;vu.add(x);if(ArrayBuffer.isView(x)){if(!vu.has(x.buffer)){vu.add(x.buffer);o+=x.buffer.byteLength}continue}if(x instanceof WebGLBuffer||x instanceof WebGLProgram)continue;if(x instanceof Map){for(const v of x.values())pile.push(v);continue}if(Array.isArray(x)){for(const y of x)pile.push(y);continue}for(const k in x)pile.push(x[k])}return o}
function bilan(){const g=G(),fb=g.drawingBufferWidth*g.drawingBufferHeight*4*3;const poses=octets([...X.TRAJ.values()].map(r=>r.bake?[r[0],r[1]]:r));const peau=X.bakeOctets();let niv=0;for(const e of X.NIV.values())niv+=X.octetsNiveau(e);
 const tampCPU=octets(X.BUFS.filter(Boolean).map(B=>Object.values(B).map(p=>[p.N,p.C])));const h=tas();
 return {poses,peau,niv,tampCPU,gpu:suivi().tot,fb,h,txt:`poses en cache ${X.TRAJ.size} (${Mo(poses)} Mo) ; peau précalculée ${Mo(peau)} Mo ; niveaux résidents ${X.NIV.size} (${Mo(niv)} Mo) ; tampons CPU des pièces ${Mo(tampCPU)} Mo ; tampons carte graphique ${Mo(suivi().tot)} Mo (max ${Mo(suivi().max)}) + image ≈ ${Mo(fb)} Mo ; tas JS ${isNaN(h)?"illisible":Mo(h)+" Mo (indicatif)"}`}}
// allocations de tableaux typés : compteur par Proxy sur les constructeurs (activé seulement dans la sous-section dédiée, il coûte un peu)
const TYPES=["Float32Array","Float64Array","Int16Array","Int32Array","Uint16Array","Uint32Array","Uint8Array"],ORIG={};const ALLOC={n:0,o:0};
function comptageAlloc(on){for(const t of TYPES){if(on){if(ORIG[t])continue;ORIG[t]=window[t];window[t]=new Proxy(ORIG[t],{construct(c,a){const o=Reflect.construct(c,a);ALLOC.n++;ALLOC.o+=o.byteLength;return o}})}else if(ORIG[t]){window[t]=ORIG[t];delete ORIG[t]}}}
// ---------- voies ----------
const C=X.CONFIGS64,cf=n=>C.find(c=>c[0].startsWith(n))[1];
const V={T:cf("T "),TB:Object.assign({bibMain:true},cf("T ")),TP:Object.assign({interp:true},cf("T ")),TPB:Object.assign({interp:true,bibMain:true},cf("T ")),TCi:Object.assign({interp:true},cf("TC"))};
function regle(o){const O=X.O64;for(const k in O)O[k]=false;Object.assign(O,o)}
const EXS=()=>Object.keys(X.EX).filter(e=>!e.startsWith("__"));
// ---------- programmes (moteur sportif simplifié, indépendant du moteur d'animation : il ne donne que l'exercice et la phase) ----------
function programme(segs){const tot=segs.reduce((s,g)=>s+g.n,0);return f=>{let k=f%tot,i=0;while(k>=segs[i].n){k-=segs[i].n;i++}const g=segs[i],s=k/60;let t;
 if(g.type==="tenue")t=g.t;else if(g.type==="tempo"){const per=g.mon+g.des,x=(s+(g.t0||0)*per)%per;t=x<g.mon?.5*x/g.mon:.5+.5*(x-g.mon)/g.des}else t=((g.t0||0)+s*g.v)%1;return {ex:g.ex,t,seg:i,deb:k===0,nx:segs[(i+1)%segs.length].ex,reste:g.n-k}}}
function alea(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// programme ALÉATOIRE (graine fixe = reproductible) : exercice, type (cycle / tenue isométrique / tempo excentrique lent), vitesse, durée 15-120 images, phase d'entrée quelconque (= interruption en plein mouvement) ; changements de prise inclus (pronation / supination, haltère / barre)
function programmeAlea(seed,nTot){const r=alea(seed),E=EXS(),segs=[];let tot=0;while(tot<nTot){const ex=E[Math.floor(r()*E.length)],ty=r(),n=15+Math.floor(r()*106);
 segs.push(ty<.2?{ex,type:"tenue",t:r(),n}:ty<.45?{ex,type:"tempo",mon:.3+r()*.5,des:.6+r()*1.2,t0:r(),n}:{ex,type:"cycle",v:.3+r()*1.3,t0:r(),n});tot+=n}return programme(segs)}
const SOLO=ex=>[f=>({ex,t:(f/240)%1})];
// ---------- niveaux par personnage ----------
const NA={cell:4.5,morpho:"athletique"},NB={cell:6,morpho:"massif"};
function persos(n){X.NIVPERSO.length=0;if(n===2){X.NIVPERSO.push(NA,NB)}}
// ---------- réserve corps complet : CHARGE SIMULÉE ----------
// (un tampon par personnage, renvoyé en entier par bufferData : un bufferSubData sur un tampon encore utilisé par l'image précédente bloquait SwiftShader ≈ 3 s par image)
// par personnage : « skinning » processeur de S sommets à 2 os (torse + jambes + vêtements simulés), envoi et dessin de ces sommets (petits triangles derrière les personnages),
// puis par image : C couches plein écran semi-transparentes (interface + effets). Ce n'est PAS le corps complet : c'est un ordre de grandeur de charge à ajouter.
let RS=null;function reserve(niv){const g=G();if(!RS){const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);return o};const P=g.createProgram();
  g.attachShader(P,sh(g.VERTEX_SHADER,"attribute vec3 p;uniform float z;void main(){gl_Position=vec4(p.xy,z,1.0);gl_PointSize=1.0;}"));g.attachShader(P,sh(g.FRAGMENT_SHADER,"precision mediump float;uniform vec4 c;void main(){gl_FragColor=c;}"));g.linkProgram(P);
  RS={P,b:[],q:g.createBuffer(),S:0,src:null,dst:null,os:null}}
 const S=Math.round(niv*(2*X.ARM.nv+2*X.HAND.nv));if(RS.S!==S){RS.S=S;RS.src=new Float32Array(S*3);RS.dst=new Float32Array(S*3);RS.os=new Uint8Array(S*2);const r=alea(7);for(let i=0;i<S;i+=3){const cx=r()*1.2-.6,cy=r()*1.2-.6;for(let j=i;j<Math.min(S,i+3);j++){RS.src[j*3]=cx+(r()-.5)*.006;RS.src[j*3+1]=cy+(r()-.5)*.006;RS.src[j*3+2]=.99}}for(let i=0;i<S*2;i++)RS.os[i]=Math.floor(r()*24)}
 return RS}
function reserveImage(niv,couches,f,k=0){if(!niv&&!couches)return 0;const a=performance.now(),g=G(),R=reserve(niv||0),prev=g.getParameter(g.CURRENT_PROGRAM);
 if(niv){const M=new Float32Array(24*12);for(let o=0;o<24;o++){const c=Math.cos(f*.01+o),s=Math.sin(f*.01+o);M.set([c,-s,0,0,s,c,0,0,0,0,1,0],o*12)}const P=R.src,D=R.dst,O=R.os;
  for(let i=0,n=R.S;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],a0=O[i*2]*12,a1=O[i*2+1]*12;D[i*3]=.5*(M[a0]*x+M[a0+1]*y+M[a0+2]*z+M[a1]*x+M[a1+1]*y+M[a1+2]*z);D[i*3+1]=.5*(M[a0+4]*x+M[a0+5]*y+M[a0+6]*z+M[a1+4]*x+M[a1+5]*y+M[a1+6]*z);D[i*3+2]=z}}
 g.useProgram(R.P);const lp=g.getAttribLocation(R.P,"p");for(let i=0;i<8;i++)if(i!==lp)g.disableVertexAttribArray(i);
 if(niv){if(!R.b[k])R.b[k]=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,R.b[k]);g.bufferData(g.ARRAY_BUFFER,R.dst,g.DYNAMIC_DRAW);g.enableVertexAttribArray(lp);g.vertexAttribPointer(lp,3,g.FLOAT,false,0,0);g.uniform1f(g.getUniformLocation(R.P,"z"),.99);g.uniform4f(g.getUniformLocation(R.P,"c"),.12,.1,.2,1);g.drawArrays(g.TRIANGLES,0,R.S-R.S%3)}
 if(couches){g.bindBuffer(g.ARRAY_BUFFER,R.q);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,0,1,-1,0,-1,1,0,1,1,0]),g.STREAM_DRAW);g.enableVertexAttribArray(lp);g.vertexAttribPointer(lp,3,g.FLOAT,false,0,0);g.disable(g.DEPTH_TEST);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.uniform1f(g.getUniformLocation(R.P,"z"),0);g.uniform4f(g.getUniformLocation(R.P,"c"),.1,.08,.2,.04);for(let k=0;k<couches;k++)g.drawArrays(g.TRIANGLE_STRIP,0,4);g.disable(g.BLEND);g.enable(g.DEPTH_TEST)}
 g.disableVertexAttribArray(lp);g.useProgram(prev);return performance.now()-a}
// ---------- une image pour tous les personnages ----------
// mode.voies : voie par personnage ; mode.reserve : {niv, couches} ; renvoie le coût par personnage (calcul, dessin) et de la réserve
function image(f,progs,mode,M){const ST=X.ST;M=M||{};M.c=[];M.d=[];M.p=[];for(let k=0;k<progs.length;k++){X.perso(k);const p=progs[k](f);M.p.push(p);regle(mode.voies[k]);ST.ex=p.ex;ST.t=p.t;ST.ox=progs.length>1?(k?-260:260):0;X.sansEffacer=k>0;
  const a=performance.now(),r=X.calcule(),b=performance.now();X.dessine(r);M.c.push(b-a);M.d.push(performance.now()-b);
  if(mode.reserve&&mode.reserve.niv)M.r=(M.r||0)+reserveImage(mode.reserve.niv,0,f,k)}
 if(mode.reserve&&mode.reserve.couches)M.r=(M.r||0)+reserveImage(0,mode.reserve.couches,f);X.sansEffacer=false;ST.ox=0;X.perso(0);return M}
// préparation : poses hors ligne chargées pour chaque personnage (morphologie propre), peau précalculée au chargement si demandé
function prepare(progs,mode){X.libere();X.videCache();const t0=performance.now(),info={poses:0,peau:0};for(let k=0;k<progs.length;k++){X.perso(k);
  if(mode.horsLigne){const a=performance.now();for(const ex of EXS())X.chargePosesHL(ex,X.B.morpho);info.poses+=performance.now()-a}
  if(mode.cuit&&mode.cuit[k]){regle(mode.voies[k]);const a=performance.now();for(const ex of (mode.exs||EXS()))X.prepareEx(ex,1e9);info.peau+=performance.now()-a}}X.perso(0);
 for(let f=0;f<10;f++)image(f,progs,mode);G().finish();info.tot=performance.now()-t0;return info}
// animation réelle : requestAnimationFrame, aucun gl.finish ; lignes CSV image par image
let LIG=[],SEC="";const COLS=["section","scenario","image","travail_ms","intervalle_ms","calc_A_ms","dessin_A_ms","calc_B_ms","dessin_B_ms","reserve_ms","ex_A","t_A","ex_B","t_B","evenement"];
async function anim(nom,progs,mode,ms,surImage,minF=45,apres){const W=[],I=[],CA=[],CB=[],R=[],W0=[],I0=[],AP=[];let prev=0,f=0,t0=0,s0=null;const CH=3;
 await new Promise(res=>{const pas=now=>{/* N.67f : plafond de cadence (ex. 60 Hz sur un écran à 120 Hz) : on saute les vsync trop proches */if(window.CAP67&&prev&&now-prev<window.CAP67){requestAnimationFrame(pas);return}if(f===CH){t0=now;s0={...X.STC}}const iv=prev?now-prev:NaN,cpt=f>CH;if(prev&&cpt)I.push(iv);else if(prev)I0.push(iv);prev=now;const a=performance.now();const M=image(f,progs,mode);const ap=apres?apres(f,M):0;const w=performance.now()-a;if(ap)M.ap=ap;if(f<CH)W0.push(w);if(f>=CH){AP.push(ap||0);W.push(w);CA.push(M.c[0]+M.d[0]);if(M.c.length>1)CB.push(M.c[1]+M.d[1]);if(M.r)R.push(M.r)}
   const ev=surImage?surImage(f,M):"";const pa=M.p[0],pb=M.p[1];LIG.push([SEC,nom,f,w,iv,M.c[0],M.d[0],M.c[1],M.d[1],M.r,pa&&pa.ex,pa&&pa.t,pb&&pb.ex,pb&&pb.t,(pa&&pa.deb?"A:interruption ":"")+(pb&&pb.deb?"B:interruption ":"")+(ev||"")+(M.ev||"")]);f++;
   if(f<=CH||now-t0<ms||f-CH<minF)requestAnimationFrame(pas);else res()};requestAnimationFrame(pas)});tas();
 return {W,I,CA,CB,R,W0,I0,AP,cpt:Object.fromEntries(Object.keys(X.STC).map(k=>[k,X.STC[k]-(s0[k]||0)]))}}
async function individuel(progs,mode,n){const T=[],F=[];for(let f=0;f<n;f++){const a=performance.now();image(f*2,progs,mode);const b=performance.now();G().finish();const c=performance.now();T.push(c-a);F.push(c-b);if(f%30===29)await pause()}return {T,F}}
const cad=I=>1000*I.length/I.reduce((a,b)=>a+b,0);
const ligneA=(nom,r)=>`${nom} : travail ${st(r.W)} ; cadence ${f1(cad(r.I))} i/s, intervalle P99 ${f2(q(r.I,.99))} / max ${f2(q(r.I,1))} ms, ${r.I.filter(x=>x>20).length} > 20 ms et ${r.I.filter(x=>x>34).length} > 34 ms sur ${r.I.length}`+(r.CB.length?` ; coût séparé A méd. ${f2(q(r.CA,.5))} / P99 ${f2(q(r.CA,.99))}, B méd. ${f2(q(r.CB,.5))} / P99 ${f2(q(r.CB,.99))}`:"")+(r.R.length?` ; réserve simulée méd. ${f2(q(r.R,.5))} / P99 ${f2(q(r.R,.99))}`:"")+(r.cpt.trajMiss?` ; poses neuves calculées par le solveur ${r.cpt.trajMiss||0}`:"")+(r.cpt.bakeEvict?` ; peaux précalculées évincées ${r.cpt.bakeEvict}`:"");
const ligneI=(nom,r)=>`${nom} : total avec attente ${st(r.T)} ; dont attente gl.finish méd. ${f2(q(r.F,.5))} / P99 ${f2(q(r.F,.99))}`;
// ---------- capture géométrique (positions monde) ----------
function capture(){X.mondeComplet();const E=X.ETAT.P;return ["bras0","bras1","main0","main1"].map(k=>Float32Array.from(E[k]))}
function ecart(A,B,j0=0,j1=4){let m=0;for(let j=j0;j<j1;j++){if(A[j].length!==B[j].length)return NaN;for(let v=0;v<A[j].length;v+=3)m=Math.max(m,Math.hypot(A[j][v]-B[j][v],A[j][v+1]-B[j][v+1],A[j][v+2]-B[j][v+2]))}return m}
function masque(){const g=G(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);const m=new Uint8Array(w*h);for(let i=0;i<w*h;i++)m[i]=px[i*4+3]>0?1:0;return m}
function prochesDessines(A,ua,B,ub){const D=[];for(let i=0;i<A.length/3;i+=3){if(!ua[i])continue;let m=Infinity;for(let j=0;j<B.length/3;j++){if(!ub[j])continue;const x=A[i*3]-B[j*3],y=A[i*3+1]-B[j*3+1],z=A[i*3+2]-B[j*3+2],e=x*x+y*y+z*z;if(e<m){m=e;if(m<1e-6)break}}D.push(Math.sqrt(m))}D.sort((a,b)=>b-a);return {max:D[0],n1:D.filter(d=>d>1).length,n:D.length}}
function hausdorff(A,B){const d=(P,Q)=>{let m=0;for(let i=0;i<P.length;i+=30){let b=Infinity;for(let j=0;j<Q.length;j+=3){const x=P[i]-Q[j],y=P[i+1]-Q[j+1],z=P[i+2]-Q[j+2],e=x*x+y*y+z*z;if(e<b){b=e;if(b<1e-6)break}}if(b>m)m=b}return Math.sqrt(m)};return Math.max(d(A,B),d(B,A))}
const diffM=(a,b)=>{let n=0,u=0;for(let i=0;i<a.length;i++){if(a[i]!==b[i])n++;if(a[i]||b[i])u++}return {n,u}};

// ================= SECTION 1 : poses hors ligne contre solveur (un personnage) =================
async function s1(out,dit,ms){out.push("\n== 1. Poses hors ligne (préparées sur PC, chargées sans solveur) contre solveur à l'exécution — un personnage, animation réelle");
 for(const ex of ["Curl avec haltère","Traction en pronation"]){const P=SOLO(ex);
  for(const [nom,mode] of [["TP solveur (N.65)",{voies:[V.TP]}],["TP poses hors ligne",{voies:[V.TP],horsLigne:true}],["TCi poses hors ligne + peau précalculée au chargement",{voies:[V.TCi],horsLigne:true,cuit:[true],exs:[ex]}],["TCi poses hors ligne + peau précalculée À LA DEMANDE",{voies:[V.TCi],horsLigne:true}]]){
   dit(ex+" "+nom);const i=prepare(P,mode);SEC="1";const r=await anim(ex+" / "+nom,P,mode,ms);out.push(ligneA(`${ex}, ${nom} (chargement poses ${f1(i.poses)} ms, peau ${f1(i.peau)} ms)`,r))}}
 // coût du solveur pour UNE pose neuve et de la cuisson d'une pose (ce que les poses hors ligne retirent de l'exécution)
 X.libere();X.videCache();regle(V.TP);const Ts=[];for(let k=0;k<12;k++){X.ST.ex="Traction en pronation";X.ST.t=k/60;const a=performance.now();X.calcule();Ts.push(performance.now()-a)}
 X.videCache();X.chargePosesHL("Traction en pronation",X.B.morpho);regle(V.TCi);const Tc=[];for(let k=0;k<12;k++){X.ST.ex="Traction en pronation";X.ST.t=k/60;const a=performance.now();X.calcule();Tc.push(performance.now()-a)}
 out.push(`pose neuve par le solveur (traction, grille) ${st(Ts)} ; cuisson d'une pose depuis la pose hors ligne (sans solveur) ${st(Tc)}`);
 const D=window.__POSES66;out.push(`Poses hors ligne embarquées : ${D?Object.keys(D.ex).length+" exercices × "+Object.keys(D.ex[Object.keys(D.ex)[0]]).length+" morphologies × "+D.NG+" poses":"ABSENTES"}`)}

// ================= SECTION 2 : niveaux de détail sans gel =================
async function s2(out,dit,ms){out.push("\n== 2. Niveaux de détail du coude : ancienne reconstruction bloquante contre préparation en arrière-plan (Worker) + niveaux résidents (échange de références)");
 persos(1);X.libere();const P=SOLO("Curl avec haltère"),mode={voies:[V.TP],horsLigne:true};
 // a) ancienne méthode (référence) : reconstruction sur le fil principal pendant l'animation
 dit("niveaux : reconstruction bloquante");prepare(P,mode);SEC="2";let evt=0;const rb=await anim("reconstruction bloquante 3 px",P,mode,ms,f=>{if(f===12){const a=performance.now();X.construitNiveau(3,"mince");evt=performance.now()-a;X.activeNiveau(4.5,"athletique");return "reconstruction bloquante "+f0(evt)+" ms"}return ""});
 out.push(ligneA(`a) reconstruction BLOQUANTE (coude 3 px mince) en pleine animation, ${f0(evt)} ms sur le fil principal`,rb));X.oublieNiveau(3,"mince");
 // b) Worker : préparation en arrière-plan pendant l'animation, puis application sur le fil principal (résidu mesuré)
 for(const [c,m] of [[3,"athletique"],[6,"athletique"],[4.5,"massif"]]){if(X.NIV.has(X.cleNiv(c,m)))X.oublieNiveau(c,m);dit("niveaux : Worker "+c+" "+m);prepare(P,mode);let pr=null,fin=null,demande=-1;
  const r=await anim(`Worker ${c} px ${m}`,P,mode,Math.max(ms,2500),f=>{if(f===20){demande=f;pr=X.prepareNiveauFond(c,m).then(e=>{fin=e;X.activeNiveau(NA.cell,NA.morpho)})}return fin&&!fin.vu?(fin.vu=1,"niveau reçu, application "+f0(fin.msFil)+" ms"):""});
  if(pr&&!fin)await pr;out.push(ligneA(`b) Worker ${c} px ${m} : arrière-plan ${f0(fin.msWorker)} ms, application sur le fil principal ${f0(fin.msFil)} ms (${Object.entries(fin.parts).map(([k,v])=>k+" "+f0(v)).join(", ")})`,r))}
 // c) échanges de niveaux résidents en pleine animation (toutes les 30 images) : coût de l'échange, continuité des prises (sommets de la main) et des silhouettes
 dit("niveaux : échanges");prepare(P,mode);const L=[[4.5,"athletique"],[6,"athletique"],[3,"athletique"]],Tsw=[];let k=0;
 const rc=await anim("échanges de niveaux résidents",P,mode,ms,f=>{if(f%8===7){const [c,m]=L[++k%3];const a=performance.now();X.activeNiveau(c,m);Tsw.push(performance.now()-a);return "échange "+c+" px"}return ""});X.activeNiveau(NA.cell,NA.morpho);
 out.push(ligneA(`c) échange de niveau résident toutes les 8 images (coût de l'échange ${st(Tsw)})`,rc));
 const cont=[];for(const ex of ["Curl avec haltère","Traction en pronation","Pompe (paumes au sol)"])for(const t of [.41]){X.libere();X.videCache();regle(V.TP);X.chargePosesHL(ex,"athletique");const caps={},msk={};for(const [c,m] of L){X.activeNiveau(c,m);X.ST.ex=ex;X.ST.t=t;X.dessine(X.calcule());caps[c]=capture();msk[c]=masque();const u=new Uint8Array(X.HAND.nv);for(const i of X.HAND.IH)u[i]=1;caps[c].u=u}
  const a=diffM(msk[4.5],msk[6]),b=diffM(msk[4.5],msk[3]);cont.push(`${ex} t=${t} : ${(()=>{if(ex!=="Curl avec haltère")return "";const h=c=>{const r=prochesDessines(caps[4.5][2],caps[4.5].u,caps[c][2],caps[c].u);return `${f2(r.max)} px, ${r.n1} sommets sur ${r.n} à plus de 1 px`};return `main gauche dessinée (distance au plus proche, 1 sommet sur 3) 4,5↔6 ${h(6)} ; 4,5↔3 ${h(3)} ; `})()} silhouette 4,5↔6 ${a.n} px différents sur ${a.u} (${f2(100*a.n/a.u)} %), 4,5↔3 ${b.n} (${f2(100*b.n/b.u)} %)`)}X.activeNiveau(NA.cell,NA.morpho);
 out.push("continuité au changement de niveau (même phase ; pixels du modèle pour la main ; silhouette sur la surface de rendu du banc) :",...cont);
 out.push("Limite connue : le maillage de la MAIN (maille 1 / 2) n'est pas dans ce mécanisme ; son changement reste bloquant (0,75-1,4 s sur PC) et reste fixé pour la séance.")}

// ================= SECTION 3 : mémoire =================
async function s3(out,dit,cycles){out.push("\n== 3. Mémoire : cycles charger / changer / décharger, plafond du précalcul, allocations de tableaux. Le tas JS n'est PAS la mémoire totale");
 persos(1);out.push("départ : "+bilan().txt);const E=EXS(),P=e=>SOLO(e);
 for(let c=0;c<cycles;c++){dit("mémoire cycle "+(c+1));const a=E.slice(0,3),b=E.slice(3);X.libere();X.videCache();const m1={voies:[V.TCi],horsLigne:true,cuit:[true],exs:a};const t1=performance.now();prepare(P(a[0]),m1);const tc=performance.now()-t1;
  SEC="3";for(const e of a){await anim("cycle "+(c+1)+" "+e,P(e),{voies:[V.TCi]},700)}out.push(`cycle ${c+1} chargé (3 exercices TCi, ${f0(tc)} ms) : `+bilan().txt);
  const t2=performance.now();for(const e of b)X.prepareEx(e,1e9);const tb=performance.now()-t2;for(const e of b){await anim("cycle "+(c+1)+" "+e,P(e),{voies:[V.TCi]},700)}out.push(`cycle ${c+1} changé (+3 exercices, ${f0(tb)} ms, évictions cumulées depuis le début du banc ${X.STC.bakeEvict||0}) : `+bilan().txt);
  X.libere();X.videCache();await pause();await raf();out.push(`cycle ${c+1} déchargé : `+bilan().txt)}
 // plafond du précalcul : 6 exercices × 2 morphologies sous plafond réduit, éviction du moins récemment utilisé
 for(const cap of [64,16]){dit("plafond "+cap);X.B.capMo=cap;const e0=X.STC.bakeEvict||0;persos(2);const progs=[programmeAlea(11,3000),programmeAlea(29,3000)],mode={voies:[V.TCi,V.TCi],horsLigne:true};prepare(progs,mode);SEC="3";const r=await anim("plafond "+cap+" Mo",progs,mode,6000);
  out.push(ligneA(`plafond ${cap} Mo, 2 personnages TCi à la demande (programmes aléatoires) : évictions ${(X.STC.bakeEvict||0)-e0}, peau ${Mo(X.bakeOctets())} Mo`,r))}X.B.capMo=64;persos(1);
 // allocations de tableaux typés par image (compteur actif seulement ici)
 for(const [nom,v] of [["TP hors ligne",V.TP],["TCi",V.TCi]]){const mode={voies:[v],horsLigne:true,cuit:[v===V.TCi],exs:["Curl avec haltère"]};prepare(SOLO("Curl avec haltère"),mode);comptageAlloc(true);ALLOC.n=ALLOC.o=0;for(let f=0;f<120;f++)image(f,SOLO("Curl avec haltère"),mode);comptageAlloc(false);
  out.push(`allocations de tableaux typés, ${nom}, un personnage : ${f1(ALLOC.n/120)} tableaux et ${f1(ALLOC.o/120/1024)} Ko par image`)}
 const h=TAS.filter(x=>!isNaN(x));out.push(h.length?(tasFige()?`TAS JS FIGÉ à ${Mo(h[0])} Mo sur ${h.length} lectures : lecture NON FIABLE sur ce navigateur, aucune conclusion tirée`:`tas JS lu ${h.length} fois, de ${Mo(Math.min(...h))} à ${Mo(Math.max(...h))} Mo (indicatif)`):"tas JS non disponible sur ce navigateur")}

// ================= SECTION 4 : deux personnages indépendants =================
async function s4(out,dit,ms,complet){out.push(`\n== 4. Deux personnages INDÉPENDANTS : A = coude ${NA.cell} px ${NA.morpho}, B = coude ${NB.cell} px ${NB.morpho} ; programmes aléatoires différents (graines fixes) : exercices, prises, tenues, tempos, interruptions en pleine phase`);
 persos(2);for(const n of [NA,NB])if(!X.NIV.has(X.cleNiv(n.cell,n.morpho))){dit("préparation du niveau "+n.cell+" "+n.morpho);const e=await X.prepareNiveauFond(n.cell,n.morpho);out.push(`niveau ${n.cell} px ${n.morpho} préparé en arrière-plan : ${f0(e.msWorker)} ms (Worker), ${f0(e.msFil)} ms (fil principal)`)}X.activeNiveau(NA.cell,NA.morpho);
 const progs=[programmeAlea(101,6000),programmeAlea(202,6000)];
 const D=[["TP solveur des deux (N.65)",{voies:[V.TP,V.TP]}],["TP poses hors ligne",{voies:[V.TP,V.TP],horsLigne:true}],["TPB poses hors ligne",{voies:[V.TPB,V.TPB],horsLigne:true}],["TCi hors ligne, peau à la demande",{voies:[V.TCi,V.TCi],horsLigne:true}],["TCi hors ligne, peau des 6 exercices au chargement",{voies:[V.TCi,V.TCi],horsLigne:true,cuit:[true,true]}],["HYBRIDE A TCi (peau au chargement) + B TP hors ligne",{voies:[V.TCi,V.TP],horsLigne:true,cuit:[true,false]}]].concat(complet?[["T dynamique des deux",{voies:[V.T,V.T]}]]:[]);
 for(const [nom,mode] of D){dit("2 personnages "+nom);const i=prepare(progs,mode);SEC="4";const r=await anim(nom,progs,mode,ms);out.push(ligneA(`${nom} (préparation ${f0(i.tot)} ms dont poses ${f1(i.poses)}, peau ${f0(i.peau)} ; peau ${Mo(X.bakeOctets())} Mo)`,r));
  if(complet){const ind=await individuel(progs,mode,90);out.push("   "+ligneI(nom+" individuel",ind))}}
 // coût cumulé : un personnage seul contre deux (même voie), pour séparer le surcoût de l'alternance
 for(const [nom,mode1,mode2] of [["TP hors ligne",{voies:[V.TP],horsLigne:true},{voies:[V.TP,V.TP],horsLigne:true}]]){persos(2);prepare([progs[0]],mode1);SEC="4";const r1=await anim("seul A "+nom,[progs[0]],mode1,ms/2);out.push(ligneA(`A seul, ${nom}`,r1))}
 // contrôle d'indépendance : la géométrie de chaque personnage, calculée en alternance, est identique à celle du même personnage calculé SEUL
 dit("contrôle d'indépendance");const mode={voies:[V.TP,V.TP],horsLigne:true};prepare(progs,mode);const rec=[];for(let f=0;f<240;f++){const M=image(f,progs,mode);if(f%40===17)for(let k=0;k<2;k++){X.perso(k);regle(mode.voies[k]);X.ST.ex=M.p[k].ex;X.ST.t=M.p[k].t;X.calcule();rec.push({k,ex:M.p[k].ex,t:M.p[k].t,c:capture()});X.perso(0)}}
 let em=0;for(const R of rec){X.libere();X.videCache();X.perso(R.k);X.chargePosesHL(R.ex,X.B.morpho);regle(mode.voies[R.k]);X.ST.ex=R.ex;X.ST.t=R.t;X.calcule();em=Math.max(em,ecart(R.c,capture()));X.perso(0)}
 out.push(`contrôle d'indépendance (${rec.length} instants, géométrie en alternance contre personnage recalculé seul) : écart maximal ${f2(em)} px`);persos(1);X.activeNiveau(NA.cell,NA.morpho)}

// ================= SECTION 5 : réserve corps complet (CHARGE SIMULÉE) =================
async function s5(out,dit,ms){out.push("\n== 5. RÉSERVE POUR LE CORPS COMPLET : CHARGE SIMULÉE ajoutée aux deux personnages réels (ce n'est PAS la mesure du corps complet, qui reste à construire)");
 out.push(`charge 1 = par personnage ${2*X.ARM.nv+2*X.HAND.nv} sommets de plus (autant que les membres supérieurs : torse + jambes) déformés sur le processeur (2 os), envoyés et dessinés derrière les personnages (petits triangles) + 3 couches plein écran (interface, effets) ; charge 2 = le double et 6 couches`);
 persos(2);const progs=[programmeAlea(101,6000),programmeAlea(202,6000)];
 for(const [nom,base] of [["HYBRIDE A TCi + B TP hors ligne",{voies:[V.TCi,V.TP],horsLigne:true,cuit:[true,false]}],["TP hors ligne des deux",{voies:[V.TP,V.TP],horsLigne:true}]])for(const [rn,res] of [["sans charge",null],["charge 1",{niv:1,couches:3}],["charge 2",{niv:2,couches:6}]]){
  const mode=Object.assign({},base,{reserve:res});dit("réserve "+nom+" "+rn);prepare(progs,mode);SEC="5";const r=await anim(nom+" + "+rn,progs,mode,ms,null,20);out.push(ligneA(`${nom}, ${rn}`,r))}persos(1)}

// ================= SECTION 6 : fidélité, sauts entre modes de calcul =================
function s6(out){out.push("\n== 6. Fidélité : sauts à une même phase entre modes de calcul. Géométrie en pixels du modèle (×0,83 à la taille réelle en 360×800 et 412×915, ×0,44 en 360×640) ; silhouette en pixels de la surface du banc");
 persos(1);X.activeNiveau(NA.cell,NA.morpho);const vue=()=>{X.dessine(X.ETAT.c);return masque()};
 for(const ex of EXS()){let sol=0,sil=0,tpci=0,tpciU=0;
  // a) solveur avec historique (animation N.65 entrée à mi-cycle, pas de 1/120) contre pose hors ligne (départ à froid, phases 0 → 1), mêmes phases de grille
  X.libere();X.videCache();regle(V.T);X.O64.trajPre=false;for(const q in X.PREC)delete X.PREC[q];const S={},Ms={};for(let j=0;j<120;j++){const t=(.5+j/120)%1,k=Math.round(t*60);X.ST.ex=ex;X.ST.t=t;X.calcule();if(j%2===0&&k%6===3){S[k]=capture();Ms[k]=vue()}}
  X.videCache();X.chargePosesHL(ex,X.B.morpho);regle(V.TP);for(const k in S){X.ST.ex=ex;X.ST.t=k/60;X.calcule();sol=Math.max(sol,ecart(S[k],capture()));sil=Math.max(sil,diffM(Ms[k],vue()).n)}
  // b) bascule TP ↔ TCi en milieu d'intervalle de grille (squelette interpolé + peau calculée, contre peaux précalculées interpolées) : silhouette
  for(let k=1;k<60;k+=8){const t=(k+.5)/60;regle(V.TP);X.ST.ex=ex;X.ST.t=t;X.calcule();const a=vue();regle(V.TCi);X.ST.t=t;X.calcule();const d=diffM(a,vue());if(d.n>tpci){tpci=d.n;tpciU=d.u}}
  out.push(`${ex} : solveur avec historique ↔ pose hors ligne ${f2(sol)} px (silhouette ${sil} px différents) ; bascule TP ↔ TCi en milieu d'intervalle : silhouette ${tpci} px différents sur ${tpciU}`)}
 out.push("Lecture : l'écart solveur ↔ hors ligne vient de la dépendance du solveur à son point de départ (plusieurs solutions) ; avec les poses hors ligne, une phase donne toujours la même pose, quel que soit l'historique.")}

// ================= tests =================
function entete(out,titre){const g=G(),dbg=g.getExtension("WEBGL_debug_renderer_info");out.push(titre+" (à lancer sur le téléphone ; un résultat sur PC n'est pas un résultat mobile).");
 out.push(navigator.userAgent+(dbg?" ; "+g.getParameter(dbg.UNMASKED_RENDERER_WEBGL):""));out.push(`Surface de rendu ${g.drawingBufferWidth} × ${g.drawingBufferHeight} (densité ${devicePixelRatio}) ; Worker ${typeof Worker!=="undefined"?"disponible":"INDISPONIBLE"} ; minuterie carte graphique ${g.getExtension("EXT_disjoint_timer_query")?"disponible":"indisponible"}`)}
async function banc(opt={}){suivi();LIG=[];TAS.length=0;const complet=!!opt.complet,out=[],dit=t=>{$("res63").textContent=`TEST ${complet?"COMPLET":"RAPIDE"} N.66 en cours (ne touche pas l'écran)…\n`+out.join("\n")+"\n→ "+t};const e0=X.ST.ex,t0=performance.now(),cap0=X.B.capMo;
 entete(out,`TEST S25 N.66 ${complet?"COMPLET":"RAPIDE"}`);
 // niveau de départ résident (préparation initiale, hors mesure de gel)
 if(!X.NIV.has(X.cleNiv(NA.cell,NA.morpho))){dit("niveau de départ");const a=performance.now();X.construitNiveau(NA.cell,NA.morpho);out.push(`niveau de départ ${NA.cell} px ${NA.morpho} construit au lancement : ${f0(performance.now()-a)} ms (au chargement, pas en animation)`)}
 out.push("mémoire au départ : "+bilan().txt);
 try{await s1(out,dit,complet?3000:2000);await s2(out,dit,complet?3000:2000);await s4(out,dit,complet?6000:4000,complet);await s5(out,dit,complet?5000:3000);await s3(out,dit,complet?3:2);s6(out);
  if(complet){out.push("\n== 7. Stabilité : 2 personnages hybrides + charge 1 pendant 3 min, par tranches de 30 s");persos(2);const progs=[programmeAlea(303,20000),programmeAlea(404,20000)],mode={voies:[V.TCi,V.TP],horsLigne:true,cuit:[true,false],reserve:{niv:1,couches:3}};prepare(progs,mode);
   for(let w=0;w<6;w++){dit("stabilité "+(w+1)+"/6");SEC="7";const r=await anim("stabilité "+(w+1),progs,mode,30000);out.push(ligneA(`${(w+1)*30} s`,r)+" ; "+bilan().txt)}persos(1)}
 }catch(e){out.push("ERREUR : "+(e&&e.stack||e))}
 regle({});persos(1);X.B.capMo=cap0;X.libere();X.videCache();X.activeNiveau(NA.cell,NA.morpho);X.ST.ex=e0;out.push(`\nDurée du banc ${((performance.now()-t0)/60000).toFixed(1)} min ; ${LIG.length} lignes image par image prêtes (bouton « Exporter les mesures »).`);
 const t=out.join("\n");$("res63").textContent=t;window.__N66={texte:t,lignes:LIG,COLS};return t}
function exporte(){const R=window.__N66;if(!R){$("res63").textContent="Lance d'abord un test.";return}const esc=v=>{if(v===undefined||v===null||(typeof v==="number"&&isNaN(v)))return "";const s=typeof v==="number"?String(+v.toFixed(4)):String(v);return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
 const csv="\ufeff"+R.COLS.join(";")+"\n"+R.lignes.map(l=>l.map(esc).join(";")).join("\n");const nom=(R.prefixe||"quest_n66_s25_")+new Date().toISOString().replace(/[:T]/g,"-").slice(0,16)+".csv",nomR=nom.replace(".csv","_resume.txt"),blob=(t,y)=>new Blob([t],{type:y});
 const parLien=()=>{for(const [n,t,y,d] of [[nom,csv,"text/csv",0],[nomR,R.texte,"text/plain",600]])setTimeout(()=>{const a=document.createElement("a");a.href=URL.createObjectURL(blob(t,y));a.download=n;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)},d)};
 // dans l'artifact privé : enregistrement local par la fonction de téléchargement de Claude (confirmation sur le téléphone) ; rien n'est envoyé ailleurs
 (async()=>{let d=null;try{d=window.claude&&window.claude.use?await Promise.race([window.claude.use("downloads"),new Promise(r=>setTimeout(()=>r(null),4000))]):null}catch(e){d=null}
  if(!d){parLien();return}const msg=[];for(const [n,t] of [[nom,csv],[nomR,R.texte]]){try{await d.save({filename:n,data:blob(t,"text/plain")});msg.push(n+" : enregistré")}catch(e){const c=e&&e.code||"erreur";msg.push(n+" : "+({declined:"refusé",host_unavailable:"impossible dans l'application Claude : ouvre le banc dans le navigateur du téléphone, ou utilise « Copier le résumé »",rate_limited:"une demande est déjà ouverte, réessaie"}[c]||c));if(c==="host_unavailable"||c==="unavailable")break}}
  $("res63").textContent=R.texte+"\n\nExport : "+msg.join(" ; ")})()}
async function copie(){const R=window.__N66;if(!R){$("res63").textContent="Lance d'abord un test.";return}try{await navigator.clipboard.writeText(R.texte);$("res63").textContent=R.texte+"\n\n(résumé copié)"}catch(e){$("res63").textContent=R.texte+"\n\n(copie automatique refusée : sélectionne le texte à la main)"}}
X.banc66=banc;X.exporte66=exporte;X.B66={programme,SOLO,EXS,st,q,f0,f1,f2,Mo,ligneA,ligneI,cad,diffM,masque,tas,entete,suivi,pause,setSEC:v=>{SEC=v},getLIG:()=>LIG,setLIG:v=>{LIG=v},G,image,prepare,anim,individuel,regle,V,programmeAlea,capture,ecart,bilan,reserveImage,persos,s1,s2,s3,s4,s5,s6,NA,NB};
const go=()=>{const r=$("n66r"),c=$("n66c"),e=$("n66e"),p=$("n66p");if(r){r.onclick=()=>banc();c.onclick=()=>banc({complet:true});e.onclick=exporte;p.onclick=copie}else setTimeout(go,200)};go();
})();
