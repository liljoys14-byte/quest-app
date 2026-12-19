// N.65 — BANC S25 : test RAPIDE (≈ 4 min) et test PROLONGÉ (≈ 9 min), séparés.
// Distingue : coût processeur par image (calcul, envoi + dessin), attente de fin de la carte graphique (gl.finish, protocole « individuel » seulement),
// travail réel dans requestAnimationFrame (sans attente forcée), cadence affichée et intervalles irréguliers.
// Voies : R (référence N.63), T (dynamique), TB (T + bibliothèque de formes de main), TP (poses de la grille interpolées, peau calculée),
//         TPB (TP + bibliothèque), TCi (poses + peau précalculées, interpolées). Hybride = voie choisie PAR PERSONNAGE.
// Le moteur sportif (programme → exercice et phase t) est séparé du moteur d'animation : ici un simple programme de segments.
(function(){const X=window.N63;const G=()=>document.getElementById("gl63").getContext("webgl");
const q=(T,f)=>{if(!T.length)return NaN;T=T.slice().sort((a,b)=>a-b);return T[Math.min(T.length-1,Math.floor(f*T.length))]},f2=x=>isNaN(x)?"?":x.toFixed(2),f1=x=>isNaN(x)?"?":x.toFixed(1),pause=()=>new Promise(r=>setTimeout(r,0));
const st=T=>`méd. ${f2(q(T,.5))} / P95 ${f2(q(T,.95))} / P99 ${f2(q(T,.99))} / max ${f2(q(T,1))} ms`;
// ---------- mémoire : tas JavaScript (si le navigateur le donne), tampons de la carte graphique (comptés à l'envoi), précalcul ----------
let SV=null;function suivi(){if(SV)return SV;const g=G();SV={map:new Map(),tot:0};const lie={},bb=g.bindBuffer.bind(g),bd=g.bufferData.bind(g),db=g.deleteBuffer.bind(g);
 g.bindBuffer=(t,b)=>{lie[t]=b;return bb(t,b)};g.bufferData=(t,d,u)=>{const b=lie[t],n=typeof d==="number"?d:d.byteLength;SV.tot+=n-(SV.map.get(b)||0);SV.map.set(b,n);return bd(t,d,u)};g.deleteBuffer=b=>{SV.tot-=SV.map.get(b)||0;SV.map.delete(b);return db(b)};return SV}
const Mo=x=>(x/1048576).toFixed(1);
function memoire(){const g=G(),fb=g.drawingBufferWidth*g.drawingBufferHeight*4*3;const h=performance.memory?Mo(performance.memory.usedJSHeapSize)+" Mo (tas JS utilisé) / "+Mo(performance.memory.totalJSHeapSize)+" Mo alloués":"tas JS non disponible";
 return `${h} ; tampons carte graphique ${Mo(suivi().tot)} Mo (comptés à l'envoi) + image ≈ ${Mo(fb)} Mo ; précalcul de la peau ${Mo(X.bakeOctets())} Mo ; poses en cache ${X.TRAJ.size}`}
// ---------- voies ----------
const C=X.CONFIGS64,cf=n=>C.find(c=>c[0].startsWith(n))[1];
const V={R:{},T:cf("T "),TB:Object.assign({bibMain:true},cf("T ")),TP:Object.assign({interp:true},cf("T ")),TPB:Object.assign({interp:true,bibMain:true},cf("T ")),TCi:Object.assign({interp:true},cf("TC"))};
function regle(o){const O=X.O64;for(const k in O)O[k]=false;Object.assign(O,o)}
// ---------- programmes (moteur sportif simplifié : segments → exercice et phase) ----------
// cycle : vitesse en cycles/s ; tenue : phase fixe (isométrique) ; tempo : montée (concentrique) rapide, descente (excentrique) lente ; les changements de segment sont des interruptions
function programme(segs){const tot=segs.reduce((s,g)=>s+g.n,0);return f=>{let k=f%tot,i=0;while(k>=segs[i].n){k-=segs[i].n;i++}const g=segs[i],s=k/60;let t;
 if(g.type==="tenue")t=g.t;else if(g.type==="tempo"){const per=g.mon+g.des,x=(s+(g.t0||0)*per)%per;t=x<g.mon?.5*x/g.mon:.5+.5*(x-g.mon)/g.des}else t=((g.t0||0)+s*g.v)%1;return {ex:g.ex,t,seg:i}}}
const COMBAT=[programme([{ex:"Curl avec haltère",type:"tenue",t:.25,n:60},{ex:"Développé couché",type:"cycle",v:1.5,n:60},{ex:"Curl avec haltère",type:"tenue",t:.3,n:40},{ex:"Curl avec barre (deux mains)",type:"tempo",mon:.4,des:1.2,n:96},{ex:"Traction en pronation",type:"cycle",v:.6,t0:.4,n:120},{ex:"Développé couché",type:"cycle",v:1.2,n:84}]),
 programme([{ex:"Pompe (paumes au sol)",type:"cycle",v:.5,t0:.3,n:200},{ex:"Pompe (paumes au sol)",type:"tenue",t:.5,n:60},{ex:"Traction en supination",type:"tempo",mon:.6,des:1.4,n:120},{ex:"Curl avec haltère",type:"cycle",v:.8,t0:.7,n:80}])];
const SOLO=[f=>({ex:"Curl avec haltère",t:(f/240)%1})];
const DUO_MEME=[f=>({ex:"Curl avec haltère",t:(f/240)%1}),f=>({ex:"Curl avec haltère",t:(f/240+.37)%1})];
const DUO_DIFF=[f=>({ex:"Curl avec haltère",t:(f/240)%1}),f=>({ex:"Pompe (paumes au sol)",t:(f/300+.2)%1})];
// ---------- une image pour tous les personnages ----------
// mode.propres : contexte (main, solveur, tampons) propre à chaque personnage ; mode.voies : voie par personnage (hybride) ; mode.anticipe : préparation de l'exercice suivant pendant le temps libre
function image(f,progs,mode){const ST=X.ST,M={calc:0,dess:0};for(let k=0;k<progs.length;k++){if(mode.propres)X.perso(k);const p=progs[k](f);if(mode.voies)regle(mode.voies[k]);ST.ex=p.ex;ST.t=p.t;const a=performance.now(),r=X.calcule(),b=performance.now();X.dessine(r);M.calc+=b-a;M.dess+=performance.now()-b;
  if(mode.anticipe){const pn=progs[k](f+30);if(pn.ex!==p.ex)X.prepareEx(pn.ex,mode.anticipe)}}if(mode.propres)X.perso(0);return M}
function exercicesDe(progs){const S=new Set();for(const P of progs)for(let f=0;f<1200;f+=4)S.add(P(f).ex);return [...S]}
function prepare(progs,mode){X.libere();regle(mode.voies?mode.voies[0]:mode.o);X.videCache();if(mode.charge){const t0=performance.now();for(let k=0;k<progs.length;k++){if(mode.voies)regle(mode.voies[k]);for(const ex of exercicesDe([progs[k]]))X.prepareEx(ex,1e9)}mode.tCharge=performance.now()-t0}for(let f=0;f<20;f++)image(f,progs,mode);G().finish()}
async function individuel(progs,mode,n){prepare(progs,mode);const T=[],F=[];const s0={...X.STC};for(let f=0;f<n;f++){const a=performance.now(),M=image(f*2,progs,mode),b=performance.now();G().finish();const c=performance.now();T.push(c-a);F.push(c-b);if(f%30===29)await pause()}
 return {T,F,cpt:Object.fromEntries(Object.keys(X.STC).map(k=>[k,X.STC[k]-(s0[k]||0)]))}}
async function anim(progs,mode,ms){prepare(progs,mode);const W=[],I=[],H=[];let prev=0,f=0;const t0=performance.now(),s0={...X.STC};
 await new Promise(res=>{const pas=now=>{if(prev)I.push(now-prev);prev=now;const a=performance.now();image(f++,progs,mode);W.push(performance.now()-a);if(performance.memory&&f%60===0)H.push(performance.memory.usedJSHeapSize);if(now-t0<ms)requestAnimationFrame(pas);else res()};requestAnimationFrame(pas)});
 return {W,I,H,cpt:Object.fromEntries(Object.keys(X.STC).map(k=>[k,X.STC[k]-(s0[k]||0)]))}}
const ligneA=(nom,r)=>`${nom} : travail ${st(r.W)} ; cadence ${f1(1000*r.I.length/r.I.reduce((a,b)=>a+b,0))} i/s, intervalle méd. ${f2(q(r.I,.5))} / P99 ${f2(q(r.I,.99))} / max ${f2(q(r.I,1))}, ${r.I.filter(x=>x>20).length} > 20 ms et ${r.I.filter(x=>x>34).length} > 34 ms sur ${r.I.length}`+(r.H.length>1?` ; tas JS ${Mo(r.H[0])} → ${Mo(r.H[r.H.length-1])} Mo`:"");
const ligneI=(nom,r)=>`${nom} : total avec attente ${st(r.T)} ; dont attente gl.finish méd. ${f2(q(r.F,.5))} / P99 ${f2(q(r.F,.99))} ; main calculée ${r.cpt.mainCalc}×, cache ${r.cpt.mainCache}×, bibliothèque ${r.cpt.bibHit}×`;
// ---------- transitions entre voies : écart de position à une même phase (= saut au changement de voie) ----------
function capture(){X.mondeComplet();const E=X.ETAT.P;return ["bras0","bras1","main0","main1"].map(k=>Float32Array.from(E[k]))}
function ecart(A,B){const D=[];for(let j=0;j<4;j++)for(let v=0;v<A[j].length;v+=3)D.push(Math.hypot(A[j][v]-B[j][v],A[j][v+1]-B[j][v+1],A[j][v+2]-B[j][v+2]));D.sort((a,b)=>a-b);return {med:D[D.length>>1],p99:D[Math.floor(.99*D.length)],max:D[D.length-1]}}
function transitions(){const out=[];X.libere();for(const ex of ["Curl avec haltère","Traction en pronation","Pompe (paumes au sol)"]){let m={T_TP:0,T_TCi:0,TP_TCi:0},p99=0;for(let k=0;k<8;k++){const t=(k*7+.43)/60%1;const cap={};for(const v of ["T","TP","TCi"]){regle(V[v]);X.ST.ex=ex;X.ST.t=t;X.calcule();cap[v]=capture()}
  const a=ecart(cap.T,cap.TP),b=ecart(cap.T,cap.TCi),c=ecart(cap.TP,cap.TCi);m.T_TP=Math.max(m.T_TP,a.max);m.T_TCi=Math.max(m.T_TCi,b.max);m.TP_TCi=Math.max(m.TP_TCi,c.max);p99=Math.max(p99,a.p99,b.p99)}
  out.push(`${ex} : saut maximal au changement de voie T↔TP ${f2(m.T_TP)} px, T↔TCi ${f2(m.T_TCi)} px, TP↔TCi ${f2(m.TP_TCi)} px (99e centile ≤ ${f2(p99)} px ; pixels du modèle, ×0,83 à la taille réelle)`)}return out}
// ---------- niveaux de détail : main (maille N.61) × coude ----------
async function niveaux(out,ms){const c0=X.B.cell,m0=1;for(const [ma,cell] of [[1,4.5],[2,4.5],[2,6],[1,6],[1,3]]){X.libere();const h0=performance.memory?performance.memory.usedJSHeapSize:0,g0=suivi().tot,t0=performance.now();window.__main.opt({maille:ma});X.B.cell=cell;X.prepareCoude();X.prepareMains();X.chargeTout();const tc=performance.now()-t0;
  const ind=await individuel(SOLO,{o:V.T},60),a=await anim(SOLO,{o:V.T},ms),ac=await anim(SOLO,{o:V.TCi},ms);
  out.push(`main maille ${ma} (${X.HAND.nv} sommets par main), coude ${cell} px (${X.ARM.nv} sommets par bras) ; changement BLOQUANT ${f1(tc)} ms ; T individuel ${st(ind.T)} ; T animation travail méd. ${f2(q(a.W,.5))} / P99 ${f2(q(a.W,.99))}, ${a.I.filter(x=>x>20).length} > 20 ms ; TCi animation travail méd. ${f2(q(ac.W,.5))} / P99 ${f2(q(ac.W,.99))} ; mémoire ${memoire()}`);await pause()}
 X.libere();window.__main.opt({maille:m0});X.B.cell=c0;X.prepareCoude();X.prepareMains();X.chargeTout()}
// ---------- mémoire et précalcul ----------
async function memoireTest(out){X.libere();out.push("départ (après libération) : "+memoire());regle(V.TCi);for(const ex of ["Curl avec haltère","Pompe (paumes au sol)"])X.prepareEx(ex,1e9);out.push("après précalcul de 2 exercices (TCi, grille "+X.grille()+") : "+memoire());
 const a=await anim(COMBAT,{voies:[V.TCi,V.TCi],propres:true},4000);out.push("pendant / après 4 s de combat simplifié TCi : "+memoire()+` ; travail méd. ${f2(q(a.W,.5))} ms`);
 const t0=performance.now();for(const ex of Object.keys(X.EX).filter(e=>!e.startsWith("__")))X.prepareEx(ex,1e9);out.push(`après précalcul des 6 exercices (${f1(performance.now()-t0)} ms ; plafond ${X.B.capMo} Mo, précalculs évincés ${X.STC.bakeEvict||0}) : `+memoire());
 regle(V.TP);X.videCache();for(const ex of Object.keys(X.EX).filter(e=>!e.startsWith("__")))X.prepareEx(ex,1e9);out.push("poses seules des 6 exercices (TP, sans peau précalculée) : "+memoire());
 for(const ng of [30,120]){X.setGrille(ng);regle(V.TCi);const t1=performance.now();X.prepareEx("Curl avec haltère",1e9);out.push(`grille ${ng} poses par cycle, curl TCi : préparation ${f1(performance.now()-t1)} ms ; `+memoire())}X.setGrille(60);
 X.libere();await pause();out.push("après libération : "+memoire()+" (le ramasse-miettes peut rendre la mémoire plus tard)")}
// ---------- changements d'exercice : pics, avec et sans préparation anticipée ----------
async function changements(out,ms){for(const [nom,mode] of [["TCi sans anticipation",{voies:[V.TCi,V.TCi],propres:true}],["TCi avec anticipation (3 ms par image)",{voies:[V.TCi,V.TCi],propres:true,anticipe:3}],["TP sans anticipation",{voies:[V.TP,V.TP],propres:true}],["TP avec anticipation (3 ms par image)",{voies:[V.TP,V.TP],propres:true,anticipe:3}]]){
  const r=await anim(COMBAT,mode,ms);out.push(ligneA("combat, "+nom,r))}}
// ---------- tests ----------
function entete(out,titre){const g=G(),dbg=g.getExtension("WEBGL_debug_renderer_info");out.push(titre+" (à lancer sur le téléphone ; un résultat sur PC n'est pas un résultat mobile). Morphologie "+X.B.morpho+", couture "+(X.B.couture?"oui":"non")+", repère orthonormé "+(X.B.ortho?"oui":"non")+".");
 out.push(navigator.userAgent+(dbg?" ; "+g.getParameter(dbg.UNMASKED_RENDERER_WEBGL):""));out.push(`Surface de rendu ${g.drawingBufferWidth} × ${g.drawingBufferHeight} (densité ${devicePixelRatio}) ; minuterie de la carte graphique : ${g.getExtension("EXT_disjoint_timer_query")?"disponible":"indisponible"} ; mémoire au départ : ${memoire()}`)}
async function rapide65(){suivi();const out=[],$=id=>document.getElementById(id),dit=t=>{$("res63").textContent="TEST RAPIDE N.65 en cours…\n"+out.join("\n")+"\n"+t};const e0=X.ST.ex;entete(out,"TEST S25 RAPIDE N.65");
 out.push("\n== 1. Un personnage, curl, phase continue (comme une vraie animation). « individuel » = image + gl.finish ; « animation » = requestAnimationFrame sans attente forcée");
 for(const ordre of [["R","T","TB","TP","TPB","TCi"],["TCi","TPB","TP","TB","T","R"]]){out.push("-- ordre "+ordre.join(" → "));for(const v of ordre){dit("solo "+v);out.push(ligneI(v+" individuel",await individuel(SOLO,{o:V[v]},90)));out.push(ligneA(v+" animation",await anim(SOLO,{o:V[v]},3000)))}}
 out.push("\n== 2. Deux personnages indépendants (combat simplifié : gardes tenues, attaques rapides, changement de prise, tempo excentrique lent, interruptions, phases décalées)");
 const D=[["T contexte partagé (N.64)",{o:V.T}],["T contextes propres",{o:V.T,propres:true}],["TB contextes propres",{o:V.TB,propres:true}],["TP contextes propres",{o:V.TP,propres:true}],["TPB contextes propres",{o:V.TPB,propres:true}],["TCi contextes propres",{o:V.TCi,propres:true}],["TCi préparé au chargement (exercices du programme)",{o:V.TCi,propres:true,charge:true}],["TCi préparation anticipée (3 ms par image)",{o:V.TCi,propres:true,anticipe:3}],["HYBRIDE A en TCi (programmé) + B en TPB",{voies:[V.TCi,V.TPB],propres:true}],["HYBRIDE A TCi + B TPB, préparés au chargement",{voies:[V.TCi,V.TPB],propres:true,charge:true}],["HYBRIDE A en TCi + B en T (dynamique)",{voies:[V.TCi,V.T],propres:true}]];
 for(const [nom,m] of D){dit("combat "+nom);const mm=Object.assign({},m);if(!mm.voies)mm.voies=[m.o,m.o];out.push(ligneI(nom+" individuel",await individuel(COMBAT,mm,90)));const ci=mm.tCharge;out.push(ligneA(nom+" animation",await anim(COMBAT,mm,4000))+(ci!==undefined?` ; préparation au chargement ${f1(ci)} ms puis ${f1(mm.tCharge)} ms ; `+memoire():""))}
 out.push("\n== 3. Deux personnages, exercices fixes");for(const [nom,P] of [["même exercice décalé",DUO_MEME],["exercices différents",DUO_DIFF]])for(const v of ["T","TPB","TCi"]){dit(nom+" "+v);out.push(ligneA(`${nom}, ${v}, contextes propres`,await anim(P,{voies:[V[v],V[v]],propres:true},3000)))}
 out.push("\n== 4. Changements de voie en cours de mouvement (même phase)");dit("transitions");out.push(...transitions());
 out.push("\n== 5. Mémoire");dit("mémoire");await memoireTest(out);
 out.push("\n== 6. Niveaux de détail réels (main × coude), voie T puis TCi, curl");dit("niveaux");await niveaux(out,2500);
 regle({});X.libere();X.ST.ex=e0;const t=out.join("\n");$("res63").textContent=t;return t}
async function prolonge65(){suivi();const out=[],$=id=>document.getElementById(id),dit=t=>{$("res63").textContent="TEST PROLONGÉ N.65 en cours…\n"+out.join("\n")+"\n"+t};const e0=X.ST.ex;entete(out,"TEST S25 PROLONGÉ N.65");
 out.push("\n== 1. Séries répétées, ordre alterné (A B B A), un personnage, animation 3 s");const S=["T","TP","TCi"];for(let rep=0;rep<2;rep++)for(const ordre of [S,S.slice().reverse()])for(const v of ordre){dit("série "+v);const r=await anim(SOLO,{o:V[v]},3000);out.push(`rep ${rep+1} ${v} : travail méd. ${f2(q(r.W,.5))} / P99 ${f2(q(r.W,.99))} ; ${r.I.filter(x=>x>20).length} > 20 ms sur ${r.I.length}`)}
 out.push("\n== 2. Changements d'exercice (combat simplifié, 8 s)");dit("changements");await changements(out,8000);
 out.push("\n== 3. Stabilité : combat hybride (A TCi + B TPB) pendant 5 min, par tranches de 30 s");const mode={voies:[V.TCi,V.TPB],propres:true,anticipe:3};prepare(COMBAT,mode);
 for(let w=0;w<10;w++){dit("stabilité "+(w+1)+"/10");const r=await (async()=>{const W=[],I=[];let prev=0;const t0=performance.now();let f=w*1800;await new Promise(res=>{const pas=now=>{if(prev)I.push(now-prev);prev=now;const a=performance.now();image(f++,COMBAT,mode);W.push(performance.now()-a);if(now-t0<30000)requestAnimationFrame(pas);else res()};requestAnimationFrame(pas)});return {W,I}})();
  out.push(`${(w+1)*30} s : travail méd. ${f2(q(r.W,.5))} / P99 ${f2(q(r.W,.99))} / max ${f2(q(r.W,1))} ; cadence ${f1(1000*r.I.length/r.I.reduce((a,b)=>a+b,0))} i/s ; ${r.I.filter(x=>x>20).length} > 20 ms, ${r.I.filter(x=>x>34).length} > 34 ms ; ${memoire()}`)}
 regle({});X.libere();X.ST.ex=e0;const t=out.join("\n");$("res63").textContent=t;return t}
X.rapide65=rapide65;X.B65={individuel,anim,image,prepare,regle};X.prolonge65=prolonge65;X.V65=V;X.COMBAT65=COMBAT;
window.addEventListener("load",()=>{const b1=document.getElementById("r65"),b2=document.getElementById("p65"),b3=document.getElementById("a65");if(b1)b1.onclick=()=>rapide65();if(b2)b2.onclick=()=>prolonge65();if(b3)b3.onclick=()=>X.audit65({})});
})();
