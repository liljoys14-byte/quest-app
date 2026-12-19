// ESSAI GH (19/12/2026) : copie isolée du banc N.65, référence intacte (dist/membres_n65.html).
// Compare sur des entrées IDENTIQUES et dans le même ordre :
//   T    calcul de la main à chaque changement (référence de travail N.64/N.65)
//   TB   T + bibliothèque de formes de la main telle que livrée en N.64 (avec son défaut d'écrasement)
//   TBc  TB + correction du défaut (une pose mémorisée n'est plus jamais réécrite) : un seul changement
//   TBQ  TBc + poses réutilisables sur une grille de 1/16 de la transition + interpolation + contrôle du contact
//        avec l'objet et recalcul exact si l'interpolation pénètre l'objet : un seul changement de plus
// Mesures : temps par image (image + gl.finish, même périmètre que N.64), étapes (bras, main : résolution des doigts
// et contacts / déformation et correctifs / monde / normales, raccord, normales du bras, envoi + dessin),
// octets et appels envoyés à la carte graphique, écarts à la pose exacte, pénétration dans l'objet, triangles retournés.
(function(){const X=window.N63,O=X.O64,G=()=>document.getElementById("gl63").getContext("webgl");
const BASE={trajPre:true,cacheMain:true,sansSortieMain:true,gpuMain:true,gpuPoignet:true,gpuBras:true,normBrasRegion:true,couleursFixes:true};
const VAR={T:BASE,TB:Object.assign({},BASE,{bibMain:true}),TBc:Object.assign({},BASE,{bibMain:true,bibCopie:true}),TBQ:Object.assign({},BASE,{bibMain:true,bibCopie:true,bibInterp:true})};
// ESSAI GH2 : améliorations de TBQ ajoutées UNE PAR UNE (chaque étape = la précédente + un seul changement), puis TBQ2 = toutes
const Q2B=Object.assign({},BASE,{q2:true,q2Stocke:true});
VAR.Q_C=Q2B;VAR.Q_CI=Object.assign({},Q2B,{q2Int16:true});VAR.Q_CIN=Object.assign({},VAR.Q_CI,{q2Noeud:true});VAR.Q_CINP=Object.assign({},VAR.Q_CIN,{q2Partage:true});VAR.Q_CINPK=Object.assign({},VAR.Q_CINP,{q2Cases:true});
VAR.Q_CINPKS=Object.assign({},VAR.Q_CINPK,{q2Sur:true});VAR.TBQ2=Object.assign({},VAR.Q_CINPKS,{q2Differe:true});
const NOMV={Q_C:"TBQ + poses compactes",Q_CI:"… + 16 bits",Q_CIN:"… + nœud avant l'objet",Q_CINP:"… + partage entre les mains",Q_CINPK:"… + candidats au contact",Q_CINPKS:"… + contrôle des retournements",TBQ2:"TBQ2 (… + préparation différée)",T:"T (calcul)",TB:"TB (bibliothèque N.64)",TBc:"TBc (bibliothèque corrigée)",TBQ:"TBQ (poses réutilisables + contacts contrôlés)"};
function regle(o){for(const k in O)O[k]=false;Object.assign(O,o)}
const q=(T,f)=>{if(!T.length)return NaN;T=T.slice().sort((a,b)=>a-b);return T[Math.min(T.length-1,Math.floor(f*T.length))]},f2=x=>isNaN(x)?"—":x.toFixed(2),f1=x=>isNaN(x)?"—":x.toFixed(1),pause=()=>new Promise(r=>setTimeout(r,0));
const st=T=>`méd. ${f2(q(T,.5))} / P95 ${f2(q(T,.95))} / P99 ${f2(q(T,.99))} / max ${f2(q(T,1))} ms`;
// ---------- octets et appels envoyés ----------
let ENV=null;function compteur(){if(ENV)return ENV;const g=G();ENV={o:0,n:0};const bd=g.bufferData.bind(g),bs=g.bufferSubData.bind(g);
 g.bufferData=(t,d,u)=>{ENV.n++;ENV.o+=typeof d==="number"?d:d.byteLength;return bd(t,d,u)};g.bufferSubData=(t,o,d)=>{ENV.n++;ENV.o+=d.byteLength;return bs(t,o,d)};return ENV}
// ---------- geste de prise : ouverture, approche, contact, serrage, maintien, relâchement ; positions inédites (phase continue) ----------
const PRISES=["Prise d'une barre","Prise d'une barre fine","Prise d'une poignée épaisse"];
const fk=v=>String(+(+v).toFixed(5));
function geste(P){const out=[],sm=x=>x*x*(3-2*x),f=(n,ph,fn)=>{for(let j=0;j<n;j++)out.push({phase:ph,prise:P,cfg:fn((j+.37)/n)})};
 f(20,"main ouverte",()=>"Main ouverte");
 f(60,"approche puis contact",x=>"Main ouverte>"+P+"@"+fk(Math.min(1,sm(x)*1.04)));
 f(36,"serrage",x=>P+">Poing fermé@"+fk(.4*sm(x)));
 f(30,"maintien",()=>P+">Poing fermé@0.4");
 f(30,"relâchement",x=>P+">Poing fermé@"+fk(.4*(1-sm(x))));
 f(48,"réouverture",x=>"Main ouverte>"+P+"@"+fk(1-sm(x)));return out}
const GESTE=[].concat(...PRISES.map(geste));const PHASES=["main ouverte","approche puis contact","serrage","maintien","relâchement","réouverture"];
// ---------- une image mesurée ----------
const ETAPES=["prises","coude","main","raccord","monde","normales","rendu"],ET61=["contacts","deform","monde","normales"];
function mesure(){const s={...X.T63},s6=window.__T61?{...window.__T61}:null,e0={...compteur()},a=performance.now();X.image();G().finish();const t=performance.now()-a;
 const d={tot:t,octets:ENV.o-e0.o,appels:ENV.n-e0.n};for(const k of ETAPES)d[k]=X.T63[k]-s[k];if(s6)for(const k of ET61)d["m_"+k]=window.__T61[k]-s6[k];return d}
function resume(L){const o={tot:L.map(d=>d.tot)};for(const k of ETAPES)o[k]=q(L.map(d=>d[k]),.5);for(const k of ET61)o["m_"+k]=q(L.map(d=>d["m_"+k]||0),.5);o.octets=q(L.map(d=>d.octets),.5);o.appels=q(L.map(d=>d.appels),.5);return o}
const ligneEt=o=>`main ${f2(o.main)} (dont doigts + contacts ${f2(o.m_contacts)}, déformation + correctifs ${f2(o.m_deform)}, monde ${f2(o.m_monde)}, normales ${f2(o.m_normales)}), coudes ${f2(o.coude)}, raccord ${f2(o.raccord)}, normales du bras ${f2(o.normales)}, envoi + dessin ${f2(o.rendu)} ; envoyé ${(o.octets/1024).toFixed(0)} Ko en ${o.appels} appels par image (médianes)`;
function stc(){return {...X.STC}}function dstc(a){const b=X.STC,o={};for(const k in b){const v=b[k]-(a[k]||0);if(v)o[k]=v}return o}
const memBib=()=>{let o=0;for(const e of X.BIB.values())o+=e.loc.byteLength+e.dec.byteLength+e.pos.byteLength+e.nor.byteLength;return {n:X.BIB.size,mo:o/1048576}};
function depart(v,ex,t){regle(VAR[v]);X.BIB.clear();X.ST.cfgForce=null;X.ST.ex=ex;X.ST.t=t||0;for(let i=0;i<2;i++)X.HL.cle[i]="";for(const k in X.PREC)delete X.PREC[k]}
// ---------- 1. contrôles : prise immobile, pompe, traction ; 2. les 17 poses répétées (ouverture / fermeture) ----------
async function controle(v,ex,extra,n){depart(v,ex);Object.assign(O,extra||{});X.TRAJ.clear();const tb=performance.now();for(let k=0;k<60;k++){X.ST.t=k/60;X.calcule()}const prep=performance.now()-tb;
 for(let r=0;r<30;r++){X.ST.t=(r%60)/60;X.image()}await pause();const L=[],s0=stc();for(let r=0;r<n;r++){X.ST.t=(r%60)/60;L.push(mesure());if(r%25===24)await pause()}return {L,prep,c:dstc(s0)}}
// ---------- 3. geste continu : passe chronométrée (sans contrôle de qualité) ----------
async function passeGeste(v,repete){depart(v,"Curl avec haltère",.12);X.TRAJ.clear();X.ST.cfgForce="Main ouverte";for(let r=0;r<30;r++)X.image();await pause(); // échauffement sur une pose immobile
 const R=[];for(let p=0;p<(repete?2:1);p++){const L=[],s0=stc(),t0=performance.now();for(let f=0;f<GESTE.length;f++){X.ST.cfgForce=GESTE[f].cfg;const d=mesure();d.phase=GESTE[f].phase;d.prise=GESTE[f].prise;L.push(d);if(f%30===29)await pause()}R.push({L,c:dstc(s0),duree:performance.now()-t0})}
 X.ST.cfgForce=null;return R}
// ---------- 4. qualité : écart à la pose exacte, contact, triangles retournés (les deux côtés) ----------
function capture(i){const D=X.bandeOK?X.bandeOK():null;return {dec:Float32Array.from(X.HL.dec[i]),loc:Float32Array.from(X.HL.loc[i])}}
function ecartMax(a,b){let m=0;for(let v=0;v<a.length;v+=3){const d=Math.hypot(a[v]-b[v],a[v+1]-b[v+1],a[v+2]-b[v+2]);if(d>m)m=d}return m}
function retournes(a,b){const I=MESH.I;let n=0;for(let t=0;t<I.length;t+=3){const p=I[t]*3,qq=I[t+1]*3,r=I[t+2]*3;let ux=a[qq]-a[p],uy=a[qq+1]-a[p+1],uz=a[qq+2]-a[p+2],vx=a[r]-a[p],vy=a[r+1]-a[p+1],vz=a[r+2]-a[p+2];const x1=uy*vz-uz*vy,y1=uz*vx-ux*vz,z1=ux*vy-uy*vx;ux=b[qq]-b[p];uy=b[qq+1]-b[p+1];uz=b[qq+2]-b[p+2];vx=b[r]-b[p];vy=b[r+1]-b[p+1];vz=b[r+2]-b[p+2];if(x1*(uy*vz-uz*vy)+y1*(uz*vx-ux*vz)+z1*(ux*vy-uy*vx)<0)n++}return n}
function nrmT(P,a,b,c){const ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2];return [uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx]}
const SC=5.12; // pixels natifs de la main → pixels du modèle
async function qualite(v){depart(v,"Curl avec haltère",.12);X.ST.cfgForce="Main ouverte";X.image();const P={};
 for(let f=0;f<GESTE.length;f++){const g=GESTE[f];X.ST.cfgForce=g.cfg;regle(VAR[v]);X.image();const V=[capture(0),capture(1)];
  regle(Object.assign({},VAR.T,{forcerMain:true,bibCopie:true}));X.image();const E=[capture(0),capture(1)];regle(VAR[v]);for(let i=0;i<2;i++)X.HL.cle[i]="";
  const b=X.barreDe(g.cfg);let pv=NaN,pe=NaN;if(b>.5){prepareBarre(b);pv=X.penBarre(V[0].dec,MESH.nv)/SC;pe=X.penBarre(E[0].dec,MESH.nv)/SC}
  const k=g.phase,o=P[k]||(P[k]={dev:0,devLoc:0,pv:-1e9,pe:-1e9,inv:0,n:0});o.n++;for(let i=0;i<2;i++){o.dev=Math.max(o.dev,ecartMax(V[i].dec,E[i].dec)/SC);o.devLoc=Math.max(o.devLoc,ecartMax(V[i].loc,E[i].loc))}
  if(!isNaN(pv)){o.pv=Math.max(o.pv,pv);o.pe=Math.max(o.pe,pe)}if(f%6===0)o.inv=Math.max(o.inv,retournes(V[0].dec,E[0].dec));if(f%20===19)await pause()}
 X.ST.cfgForce=null;return P}
// ---------- 5. invalidation : morphologie et niveau de détail ----------
async function invalidation(){const out=[];depart("TBc","Curl avec haltère",.12);for(const c of ["Prise d'une barre","Main ouverte>Prise d'une barre@0.5"]){X.ST.cfgForce=c;X.image()}
 const s0=stc();X.B.morpho="massif";for(const k in X.EX)delete X.EX[k]._G;for(const k in X.PREC)delete X.PREC[k];X.prepareCoude();X.prepareMains();X.chargeTout();for(let i=0;i<2;i++)X.HL.cle[i]="";
 X.ST.cfgForce="Main ouverte>Prise d'une barre@0.5";X.image();const V=capture(0);regle(Object.assign({},VAR.T,{forcerMain:true,bibCopie:true}));X.image();const E=capture(0);const c=dstc(s0);
 out.push(`changement de morphologie (athlétique → fortement musclée) : réutilisations ${c.bibHit||0}, recalculs ${c.mainCalc||0} ; écart à la pose exacte après le changement ${f2(ecartMax(V.loc,E.loc))} px`);
 X.B.morpho="athletique";for(const k in X.EX)delete X.EX[k]._G;for(const k in X.PREC)delete X.PREC[k];X.prepareCoude();X.prepareMains();X.chargeTout();X.ST.cfgForce=null;return out}
// ---------- 6. fuite d'état : traction à froid, puis après un curl et une pompe ----------
function pixels(){const g=G(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,a=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,a);return a}
async function fuite(){const out=[];for(const v of ["T","TBc","TBQ"]){X.libere();depart(v,"Traction en pronation",.3);X.image();const A=pixels(),la=[Float32Array.from(X.ARM.loc[0]),Float32Array.from(X.HL.loc[0])];
 for(const ex of ["Curl avec haltère","Pompe (paumes au sol)"]){X.ST.ex=ex;for(let k=0;k<60;k++){X.ST.t=k/60;X.image()}}await pause();X.ST.ex="Traction en pronation";X.ST.t=.3;X.image();const B=pixels();
 let n=0;for(let p=0;p<A.length;p+=4)if(Math.abs(A[p]-B[p])>16||Math.abs(A[p+1]-B[p+1])>16||Math.abs(A[p+2]-B[p+2])>16||Math.abs(A[p+3]-B[p+3])>16)n++;
 out.push(`${NOMV[v]} : ${n} pixels différents (seuil 16/255) ; bras déplacé de ${f2(ecartMax(la[0],X.ARM.loc[0]))} px, main de ${f2(ecartMax(la[1],X.HL.loc[0]))} px`)}return out}
// ---------- test complet ----------
async function essai(o){o=o||{};const R=!!o.rapide;compteur();const $=id=>document.getElementById(id),out=[],dit=t=>{$("res63").textContent="ESSAI GITHUB MAINS en cours…\n"+out.join("\n")+"\n"+t},e0=X.ST.ex,g=G(),dbg=g.getExtension("WEBGL_debug_renderer_info");
 out.push((R?"ESSAI GITHUB MAINS, TEST RAPIDE":"ESSAI GITHUB MAINS, TEST COMPLET")+" (copie isolée du banc N.65 ; un résultat sur PC n'est pas un résultat mobile)");out.push(navigator.userAgent+(dbg?" ; "+g.getParameter(dbg.UNMASKED_RENDERER_WEBGL):""));
 out.push(`Surface ${g.drawingBufferWidth} × ${g.drawingBufferHeight} (densité ${devicePixelRatio}) ; temps = image + gl.finish (calcul processeur + envoi + attente de la carte graphique : ce n'est PAS un temps GPU isolé) ; minuterie GPU ${g.getExtension("EXT_disjoint_timer_query")?"disponible":"indisponible"} ; mémoire JS ${performance.memory?(performance.memory.usedJSHeapSize/1048576).toFixed(1)+" Mo":"illisible"} ; mémoire de l'appareil ${navigator.deviceMemory||"?"} Go`);
 const ordre=["T","TB","TBc","TBQ"],inv=ordre.slice().reverse();
 out.push("\n== 1. Contrôles (90 images par série, phases de la grille, ordre alterné)");
 for(const [nom,ex,extra] of [["curl, prise immobile","Curl avec haltère",{}],["pompe","Pompe (paumes au sol)",{}],["traction en pronation","Traction en pronation",{}],["curl, main qui s'ouvre et se ferme (17 poses répétées)","Curl avec haltère",{ouvreFerme:true}]]){
  for(const [k,ord] of (R?[[1,ordre]]:[[1,ordre],[2,inv]]))for(const v of ord){dit(nom+" "+v);const r=await controle(v,ex,extra,R?60:90);const s=resume(r.L);out.push(`${nom} · ${NOMV[v]} · série ${k} : ${st(s.tot)} ; ${ligneEt(s)} ; préparation ${f1(r.prep)} ms ; main calculée ${r.c.mainCalc||0}×, cache ${r.c.mainCache||0}×, bibliothèque ${r.c.bibHit||0}×${r.c.interpMain?", interpolée "+r.c.interpMain+"×":""}`)}}
 out.push(`\n== 2. Geste continu, positions inédites : ${GESTE.length} images = 3 diamètres (barre 42, barre fine 30, poignée épaisse 75 px natifs) × (main ouverte, approche puis contact, serrage, maintien, relâchement, réouverture) ; bras immobile (curl, phase 0,12) ; passe 1 = bibliothèque vide, passe 2 = même geste rejoué`);
 for(const [k,ord] of (R?[[1,["T","TBc","TBQ"]]]:[[1,ordre],[2,inv]]))for(const v of ord){dit("geste "+v);const PG=await passeGeste(v,!R);PG.forEach((p,j)=>{const s=resume(p.L);out.push(`${NOMV[v]} · ordre ${k} · passe ${j+1} (${p.L.length} images, ${f1(p.duree/1000)} s) : ${st(s.tot)} ; ${ligneEt(s)} ; main calculée ${p.c.mainCalc||0}×, bibliothèque ${p.c.bibHit||0}×, interpolée ${p.c.interpMain||0}×, contact recalculé ${p.c.contactRecalc||0}×`);
   if(j===0&&k===1)out.push("   par phase (méd. / max ms) : "+PHASES.map(ph=>{const T=p.L.filter(d=>d.phase===ph).map(d=>d.tot);return `${ph} ${f2(q(T,.5))} / ${f2(q(T,1))}`}).join(" ; "))});
  const m=memBib();out.push(`   bibliothèque après le geste : ${m.n} poses, ${m.mo.toFixed(1)} Mo`);await pause()}
 out.push("\n== 3. Qualité sur tout le geste (deux mains ; px du modèle ; référence = calcul exact à la même entrée)");
 for(const v of (R?["TBQ"]:["TB","TBc","TBQ"])){dit("qualité "+v);const P=await qualite(v);out.push(NOMV[v]+" :");for(const ph of PHASES){const o=P[ph];if(!o)continue;out.push(`   ${ph} : écart max de la main ${f2(o.dev)} px (dans le repère du coude ${f2(o.devLoc)} px) ; pénétration dans l'objet ${o.pv>-1e8?f2(o.pv)+" px (calcul exact "+f2(o.pe)+" px)":"sans objet"} ; triangles retournés ${o.inv}`)}}
 out.push("\n== 4. Invalidation de la bibliothèque");dit("invalidation");out.push(...await invalidation());
 out.push("\n== 5. Fuite d'état : traction à froid puis après un curl et une pompe (même phase)");dit("fuite");out.push(...await fuite());
 regle({});X.libere();X.ST.ex=e0;X.ST.cfgForce=null;const t=out.join("\n");$("res63").textContent=t;return t}
X.essaiGH=essai;X.GESTE_GH=GESTE;X.VAR_GH=VAR;
const go=()=>{const b=document.getElementById("egh"),r=document.getElementById("eghr");if(b){b.onclick=()=>essai();if(r)r.onclick=()=>essai({rapide:true})}else setTimeout(go,200)};go();
})();
