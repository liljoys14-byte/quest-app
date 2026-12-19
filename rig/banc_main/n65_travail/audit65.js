// N.65 — AUDIT DES PROTOCOLES DE MESURE (curl). Sépare : calcul processeur, envoi/dessin, affichage du texte, attente de fin (gl.finish), cadence affichée.
// Protocoles :
//  A  individuel, t sur une grille de 60 valeurs (positions déjà résolues), gl.finish après chaque image   = protocole du test N.64
//  B  individuel, grille de 60, SANS gl.finish
//  C  individuel, t continu (une valeur neuve à chaque image : rien n'est en cache), gl.finish
//  D  animation réelle (requestAnimationFrame), t arrondi à la grille de 60
//  E  animation réelle, t continu                                                                          = protocole « cadence » N.64
//  F  animation réelle, t continu, gl.finish à la fin du travail (l'attente de la carte graphique devient visible dans le travail)
(function(){const X=window.N63;
const q=(T,f)=>{if(!T.length)return NaN;T=T.slice().sort((a,b)=>a-b);return T[Math.min(T.length-1,Math.floor(f*T.length))]},f2=x=>isNaN(x)?"?":x.toFixed(2),pause=()=>new Promise(r=>setTimeout(r,0));
const gl=()=>document.getElementById("gl63").getContext("webgl");
function regle(o){const O=X.O64;for(const k in O)O[k]=false;Object.assign(O,o)}
function prepare(o,ex){regle(o);for(const k in X.PREC)delete X.PREC[k];X.TRAJ.clear();X.ST.ex=ex;X.ST.t=0;if(o.trajPre)for(let k=0;k<60;k++){X.ST.t=k/60;X.calcule()}for(let k=0;k<20;k++){X.ST.t=k/60;X.image()}gl().finish()}
function un(t,fin,aff){const ST=X.ST;ST.t=t;const n0=X.TRAJ.size,a=performance.now();const r=X.calcule();const b=performance.now();X.dessine(r);const c=performance.now();if(aff)X.affiche(r);const d=performance.now();if(fin)gl().finish();const e=performance.now();
 return {calc:b-a,dess:c-b,aff:d-c,fin:e-d,tot:e-a,manque:X.TRAJ.size>n0?1:0}}
function resume(nom,L,iv){const k=x=>L.map(o=>o[x]);const m=L.reduce((s,o)=>s+o.manque,0);
 let s=`${nom} : total méd. ${f2(q(k("tot"),.5))} / P95 ${f2(q(k("tot"),.95))} / P99 ${f2(q(k("tot"),.99))} / max ${f2(q(k("tot"),1))} ms ; calcul ${f2(q(k("calc"),.5))}, envoi+dessin ${f2(q(k("dess"),.5))}, texte ${f2(q(k("aff"),.5))}, attente gl.finish ${f2(q(k("fin"),.5))} (P95 ${f2(q(k("fin"),.95))}) ; positions non encore résolues : ${m} / ${L.length} images`;
 if(iv){const fps=1000*iv.length/iv.reduce((a,b)=>a+b,0);s+=` ; cadence ${fps.toFixed(1)} i/s, intervalle méd. ${f2(q(iv,.5))} / P95 ${f2(q(iv,.95))} / P99 ${f2(q(iv,.99))}, ${iv.filter(x=>x>20).length} > 20 ms sur ${iv.length}`}return s}
async function individuel(o,mode,n){prepare(o,"Curl avec haltère");const L=[];let tc=Math.random();for(let i=0;i<n;i++){let t;if(mode==="grille")t=(i%60)/60;else{tc=(tc+0.0137)%1;t=tc}L.push(un(t,!o.__sansFin,true));if(i%30===29)await pause()}return L}
async function anim(o,mode,ms,fin){prepare(o,"Curl avec haltère");const L=[],iv=[];let prev=0;const t0=performance.now();
 await new Promise(res=>{const pas=now=>{if(prev)iv.push(now-prev);prev=now;let t=((now-t0)/4000)%1;if(mode==="grille")t=Math.round(t*60)%60/60;L.push(un(t,fin,true));if(now-t0<ms)requestAnimationFrame(pas);else res()};requestAnimationFrame(pas)});return {L,iv}}
async function audit65(opts){opts=opts||{};const out=[],$=id=>document.getElementById(id),dit=t=>{$("res63").textContent="AUDIT N.65 en cours…\n"+out.join("\n")+"\n"+t};
 const C=X.CONFIGS64,cf=n=>C.find(c=>c[0].startsWith(n))[1],G=gl(),n=opts.n||120,ms=opts.ms||6000;
 const dbg=G.getExtension("WEBGL_debug_renderer_info"),tq=G.getExtension("EXT_disjoint_timer_query");
 out.push("AUDIT DES MESURES N.65 (curl haltère, détail du coude "+X.B.cell+" px). Un résultat sur PC n'est pas un résultat mobile.");
 out.push(navigator.userAgent+(dbg?" ; "+G.getParameter(dbg.UNMASKED_RENDERER_WEBGL):""));
 out.push(`Surface de rendu : ${G.drawingBufferWidth} × ${G.drawingBufferHeight} pixels (toile ${document.getElementById("gl63").clientWidth} × ${document.getElementById("gl63").clientHeight} CSS, densité ${devicePixelRatio}) ; minuterie de la carte graphique (EXT_disjoint_timer_query) : ${tq?"disponible":"indisponible"}`);
 const cfgs=[["R",cf("R ")],["T",cf("T ")],["TP (T + poses de la grille interpolées)",Object.assign({interp:true},cf("T "))],["TC",cf("TC")],["TCi (TC + interpolation)",Object.assign({interp:true},cf("TC"))]];const ordre=opts.inverse?cfgs.slice().reverse():cfgs;
 for(const [nom,o] of ordre){
  dit(nom+" A");out.push(`\n== ${nom}`);out.push(resume("A individuel, grille, gl.finish",await individuel(o,"grille",n)));
  dit(nom+" B");out.push(resume("B individuel, grille, sans gl.finish",await individuel(Object.assign({},o,{__sansFin:true}),"grille",n)));
  dit(nom+" C");out.push(resume("C individuel, t continu, gl.finish",await individuel(o,"continu",n)));
  dit(nom+" D");{const r=await anim(o,"grille",ms,false);out.push(resume("D animation, grille",r.L,r.iv))}
  dit(nom+" E");{const r=await anim(o,"continu",ms,false);out.push(resume("E animation, t continu (protocole N.64)",r.L,r.iv))}
  dit(nom+" F");{const r=await anim(o,"continu",ms,true);out.push(resume("F animation, t continu, gl.finish",r.L,r.iv))}
  out.push(`taille du cache des positions après E et F : ${X.TRAJ.size} entrées${X.octetsCuisson?" ; précalcul en mémoire : "+(X.octetsCuisson().octets/1048576).toFixed(1)+" Mo":""}`)}
 regle({});X.TRAJ.clear();$("res63").textContent=out.join("\n");return out.join("\n")}
X.audit65=audit65;
})();
