// N.67 — BANC S25 (suite de N.66, copie isolée, expérimental, rien n'est validé ni intégré dans rig/src).
// Réutilise les outils du banc N.66 (X.B66). Sections :
//  P1 politique de peau TCi LIMITÉE à l'exercice en cours + le suivant (préparée par tranches d'une pose par image, jamais à la demande en pleine répétition :
//     tant que la peau de l'exercice en cours n'est pas prête, le personnage passe par TP) ; comparée à TP (référence 1 personnage) et à l'hybride 2 personnages ;
//  P3 niveaux du coude préparés en arrière-plan (Worker) et APPLIQUÉS ENTRE DEUX EXERCICES, maille des mains fixe ; réception, préparation des mains, première image mesurées à part ; plafond des niveaux résidents ;
//  P4 A9 : deux personnages avec activations musculaires NON NULLES et différentes ; contrôle d'indépendance ;
//  P5 bras seuls contre bras + PROTOTYPE torse + 2 épaules (réel) sur les mêmes séquences, 1 et 2 personnages ; CHARGE SIMULÉE mesurée à part ;
//  premières images (3 images de chauffe) rapportées à part de la cadence stabilisée ; test PROLONGÉ séparé ; contrôle A10 (ouverture à froid).
// Un résultat PC n'est PAS un résultat mobile.
(function(){const X=window.N63;const $=id=>document.getElementById(id);
const go0=()=>{if(!X.B66||!X.TORSE){setTimeout(go0,200);return}init()};go0();
function init(){const B=X.B66,V=B.V,{st,q,f0,f1,f2,Mo,ligneA,cad}=B;const NA=B.NA,NB=B.NB;
const premieres=r=>r.W0&&r.W0.length?` ; premières images (hors cadence) travail ${r.W0.map(f1).join(" / ")} ms, intervalles ${r.I0.map(f1).join(" / ")} ms`:"";
const L67=(nom,r)=>ligneA(nom,r)+premieres(r);
const seqFixe=(n,v)=>B.programme(B.EXS().map((ex,i)=>({ex,type:"cycle",v:v||.8,t0:(i*.37)%1,n})));
// ---------- P1 : politique TCi « en cours + suivant » ----------
// ks = personnages qui suivent la politique ; les autres gardent leur voie (mode.voies). Renvoie {progs, apres, S}
function politique(base,mode,ks){const S={repli:0,images:0,tranches:[],libere:0,maxPeau:0,prepInit:0};const morpho=[];
 const progs=base.map((p,k)=>ks.includes(k)?(f=>{const r=p(f);S.images++;const pret=X.peauPrete(r.ex)>=1;mode.voies[k]=pret?V.TCi:V.TP;if(!pret)S.repli++;morpho[k]=X.B.morpho;return r}):p);
 const apres=(f,M)=>{let tot=0;
  // libération en début de segment : on garde, pour chaque personnage suivi, l'exercice en cours et le suivant
  if(ks.some(k=>M.p[k]&&M.p[k].deb)){const g=new Set();for(const k of ks){const p=M.p[k];if(!p)continue;g.add(p.ex+"|"+morpho[k]);g.add(p.nx+"|"+morpho[k])}const a=performance.now();S.libere+=X.liberePeau(c=>g.has(c));tot+=performance.now()-a}
  // une seule pose cuite par image (tous personnages confondus) : d'abord l'exercice en cours d'un personnage en repli, sinon le suivant
  let fait=false;for(const urg of [true,false]){if(fait)break;for(const k of ks){const p=M.p[k];if(!p)continue;X.perso(k);B.regle(V.TCi);const cible=urg?p.ex:p.nx;if(X.peauPrete(cible)<1){const a=performance.now();X.prepareEx(cible,0);const d=performance.now()-a;S.tranches.push(d);tot+=d;fait=true;break}}}
  X.perso(0);S.maxPeau=Math.max(S.maxPeau,X.bakeOctets());return tot};
 return {progs,apres,S}}
// ---------- P1b (N.67b) : politique LRU PAR EXERCICE + cuisson PAR BUDGET ----------
// Différences avec « en cours + suivant » : rien n'est libéré au changement d'exercice ; on garde les peaux des exercices récemment utilisés
// tant que le total reste sous capMo (éviction de l'exercice le moins récemment utilisé, jamais l'exercice en cours ni le suivant d'un personnage) ;
// une pose n'est cuite que si le travail de l'image (calcul + dessin mesurés) + le coût estimé d'une tranche tient dans budgetMs ;
// garde-fou : si l'exercice EN COURS attend depuis plus de 20 images (repli TP), les tranches sont cuites quand même jusqu'à ce qu'il soit prêt (sinon repli sans fin quand le budget n'est jamais libre).
// Aucun seuil de qualité n'est touché : une image sans peau prête passe par TP (même géométrie, calcul plus cher).
function politiqueLRU(base,mode,ks,capMo,budgetMs,VV,OP){VV=VV||{c:V.TCi,p:V.TP};OP=OP||{};const anticip=OP.anticip!==false,J=!!OP.journal;const S={repli:0,images:0,tranches:[],libere:0,maxPeau:0,prepInit:0,reportees:0,urgHors:0,cap:capMo,budget:budgetMs};const morpho=[],vu=new Map(),FORCE=20;let H=0,est=9,attU=0;S.forcees=0;
 const progs=base.map((p,k)=>ks.includes(k)?(f=>{const r=p(f);S.images++;const pret=X.peauPrete(r.ex)>=1;mode.voies[k]=pret?VV.c:VV.p;if(!pret){S.repli++;if(J)S.tag=(S.tag||"")+"repliTP"+"AB"[k]+" "}morpho[k]=X.B.morpho;vu.set(r.ex+"|"+X.B.morpho,++H);return r}):p);
 const evince=(M)=>{const prot=new Set();for(const k of ks){const p=M.p[k];if(!p)continue;prot.add(p.ex+"|"+morpho[k]);prot.add(p.nx+"|"+morpho[k])}
  const m=X.peauParCle();let tot=0;for(const v of m.values())tot+=v;const cap=capMo*1048576;
  while(tot>cap){let c=null,u=Infinity;for(const [k] of m){if(prot.has(k))continue;const x=vu.get(k)||0;if(x<u){u=x;c=k}}if(!c)break;S.libere+=X.liberePeau(k=>k!==c);tot-=m.get(c);m.delete(c)}};
 const apres=(f,M)=>{const a0=performance.now();const travail=(M.c||[]).reduce((s,x)=>s+(x||0),0)+(M.d||[]).reduce((s,x)=>s+(x||0),0)+(M.r||0);
  let cible=null,kc=-1,urg=false;for(const u of (anticip?[true,false]:[true])){for(const k of ks){const p=M.p[k];if(!p)continue;X.perso(k);B.regle(V.TCi);const c=u?p.ex:p.nx;if(X.peauPrete(c)<1){cible=c;kc=k;urg=u;break}}if(cible)break}
  if(!cible||!urg)attU=0;if(cible){if(urg)attU++;const force=urg&&attU>FORCE;if(force)S.forcees++;if(travail+est<=budgetMs||force){X.perso(kc);B.regle(V.TCi);const a=performance.now();X.prepareEx(cible,0);const d=performance.now()-a;S.tranches.push(d);est=.8*est+.2*d;const l0=S.libere;evince(M);if(J)S.tag=(S.tag||"")+`cuisson=${d.toFixed(1)}ms(${urg?"en_cours":"anticipee"}${force?",forcee":""}) `+(S.libere>l0?`eviction=${S.libere-l0}poses `:"")}else{S.reportees++;if(urg)S.urgHors++;if(J)S.tag=(S.tag||"")+`reportee(${urg?"en_cours":"anticipee"}) `}}
  X.perso(0);S.maxPeau=Math.max(S.maxPeau,X.bakeOctets());if(S.tag){M.ev=(M.ev||"")+S.tag;S.tag=""}return performance.now()-a0};
 return {progs,apres,S}}
const ligneLRU=S=>`plafond ${S.cap} Mo, budget ${S.budget} ms ; images en repli TP ${S.repli} sur ${S.images} (${f1(100*S.repli/Math.max(1,S.images))} %) ; tranches de cuisson ${S.tranches.length} : ${S.tranches.length?st(S.tranches):"aucune"} ; tranches reportées faute de budget ${S.reportees} (dont exercice en cours ${S.urgHors}) ; tranches forcées après 20 images de repli ${S.forcees} ; exercices évincés ${S.libere} poses ; peau max ${Mo(S.maxPeau)} Mo ; cuisson initiale ${f0(S.prepInit)} ms`;
const ligneP=S=>`images en repli TP ${S.repli} sur ${S.images} (${f1(100*S.repli/Math.max(1,S.images))} %) ; tranches de cuisson ${S.tranches.length} : ${S.tranches.length?st(S.tranches):"aucune"} ; peaux libérées ${S.libere} ; peau max ${Mo(S.maxPeau)} Mo ; cuisson initiale ${f0(S.prepInit)} ms`;
function cuitInitial(progs,ks,S){const a=performance.now();for(const k of ks){X.perso(k);B.regle(V.TCi);const p=progs[k](0);X.prepareEx(p.ex,1e9)}X.perso(0);S.prepInit=performance.now()-a}
async function p1(out,dit,ms){out.push("\n== P1. Peau TCi LIMITÉE à l'exercice en cours + le suivant (une pose cuite par image au plus, repli TP tant que la peau n'est pas prête ; pas de cuisson à la demande en pleine répétition)");
 B.persos(1);X.activeNiveau(NA.cell,NA.morpho);
 for(const [pn,prog] of [["séquence des 6 exercices (2 s chacun)",seqFixe(120)],["programme aléatoire (graine 101)",B.programmeAlea(101,6000)]]){
  for(const [nom,lim,mode] of [["TP poses hors ligne (référence 1 personnage)",false,{voies:[V.TP],horsLigne:true}],["TCi limité en cours + suivant",true,{voies:[V.TCi],horsLigne:true}],["TCi peau des 6 exercices au chargement (N.66)",false,{voies:[V.TCi],horsLigne:true,cuit:[true]}]]){
   dit(pn+" : "+nom);const i=B.prepare([prog],mode);let progs=[prog],apres=null,S=null;if(lim){const P=politique([prog],mode,[0]);progs=P.progs;apres=P.apres;S=P.S;X.liberePeau(()=>false);cuitInitial([prog],[0],S)}
   const ev0=X.STC.bakeEvict||0;B.setSEC("P1");const r=await B.anim(pn+" / "+nom,progs,mode,ms,null,45,apres);
   out.push(L67(`${pn}, ${nom} (préparation ${f0(i.tot)} ms, peau ${f0(i.peau)} ms ; peau ${Mo(X.bakeOctets())} Mo ; évictions LRU ${(X.STC.bakeEvict||0)-ev0})`,r)+(S?"\n   "+ligneP(S)+` ; travail de cuisson par image ${st(r.AP.filter(x=>x>0))}`:""))}}
 out.push("-- deux personnages (programmes aléatoires 101 / 202, morphologies différentes)");B.persos(2);
 const base=[B.programmeAlea(101,6000),B.programmeAlea(202,6000)];
 for(const [nom,ks,mode] of [["HYBRIDE A TCi limité + B TP hors ligne",[0],{voies:[V.TCi,V.TP],horsLigne:true}],["TCi limité des deux",[0,1],{voies:[V.TCi,V.TCi],horsLigne:true}],["HYBRIDE N.66 : A TCi peau des 6 exercices au chargement + B TP",[],{voies:[V.TCi,V.TP],horsLigne:true,cuit:[true,false]}],["TP hors ligne des deux",[],{voies:[V.TP,V.TP],horsLigne:true}]]){
  dit("2 personnages : "+nom);const i=B.prepare(base,mode);let progs=base,apres=null,S=null;if(ks.length){const P=politique(base,mode,ks);progs=P.progs;apres=P.apres;S=P.S;X.liberePeau(()=>false);cuitInitial(base,ks,S)}
  const ev0=X.STC.bakeEvict||0;B.setSEC("P1");const r=await B.anim("2 persos / "+nom,progs,mode,ms,null,45,apres);
  out.push(L67(`${nom} (préparation ${f0(i.tot)} ms, peau ${f0(i.peau)} ms ; peau ${Mo(X.bakeOctets())} Mo ; évictions LRU ${(X.STC.bakeEvict||0)-ev0})`,r)+(S?"\n   "+ligneP(S)+` ; travail de cuisson par image ${st(r.AP.filter(x=>x>0))}`:""))}
 B.persos(1);X.libere();X.videCache()}
// ---------- P3 : niveaux appliqués entre deux exercices ----------
async function p3(out,dit,ms,capMo){out.push(`\n== P3. Niveaux du coude préparés en arrière-plan (Worker) et appliqués ENTRE DEUX EXERCICES ; maille des mains fixe ; plafond des niveaux résidents ${capMo} Mo (le niveau courant et ceux des personnages sont protégés)`);
 for(const np of [1,2]){B.persos(np);X.activeNiveau(NA.cell,NA.morpho);const base=np===1?[seqFixe(90)]:[seqFixe(90),B.programmeAlea(202,6000)];const mode={voies:np===1?[V.TP]:[V.TP,V.TP],horsLigne:true};B.prepare(base,mode);
  const cycle=[3,6,4.5],ev=[],nvH0=X.HAND.nv,tri=[X.HAND.IH.length/3];let att=null,recu=null,cur=NA.cell,j=0,appl=-1;const E={wmains:[],recep:[],worker:[],morpho:[],mains:[],reste:[],appli:[],evict:0,resid:[]};
  const apres=(f,M)=>{let tot=0;
   if(!att&&!recu&&f>5&&appl<0){const c=cycle[j%cycle.length]===cur?cycle[(j+1)%cycle.length]:cycle[j%cycle.length];j++;const t=performance.now();att=X.recoitNiveauFond(c,NA.morpho).then(d=>{d.tDem=t;recu=d;att=null}).catch(e=>{att=null;ev.push("ERREUR "+e)})}
   if(recu&&M.p[0].deb){const d=recu;recu=null;const a=performance.now();const e=X.appliqueNiveauRecu(d);if(np===2){X.NIVPERSO[0]={cell:d.cell,morpho:d.morpho}}else X.activeNiveau(d.cell,d.morpho);X.perso(0);
    const a2=performance.now();const pl=X.plafonneNiveaux(capMo);const tp=performance.now()-a2;tot+=performance.now()-a;cur=d.cell;
    E.recep.push(d.tRecu-d.tDem);E.worker.push(d.ms);E.morpho.push(e.t67.morpho);E.mains.push(e.t67.mains);E.wmains.push(d.msMains||0);E.reste.push(e.t67.reste);E.appli.push(performance.now()-a);E.evict+=pl.ev.length;tri.push(X.HAND.IH.length/3);E.resid.push(pl.mo);appl=f;ev.push(f)}
   if(appl>=0&&f>appl+30)appl=-1;return tot};
  B.setSEC("P3");const nom=`${np} personnage${np>1?"s":""}, niveau de A changé à chaque changement d'exercice`;const L0=B.getLIG().length;dit(nom);const r=await B.anim(nom,base,mode,ms,null,45,apres);
  // lecture des lignes image par image autour de chaque application : image d'application (travail), intervalle suivant, première image avec le nouveau niveau
  const LG=B.getLIG().slice(L0),Wap=[],Iap=[],W1=[],I2=[];for(const f of ev){if(typeof f!=="number")continue;const i=LG.findIndex(l=>l[2]===f);if(i<0||!LG[i+2])continue;Wap.push(LG[i][3]);Iap.push(LG[i+1][4]);W1.push(LG[i+1][3]);I2.push(LG[i+2][4])}
  out.push(L67(nom,r));out.push(`   ${Wap.length} applications : réception (demande → données reçues, Worker) ${st(E.recep)} dont calcul Worker ${st(E.worker)} (préparation des mains DANS le Worker ${st(E.wmains)}) ; application sur le fil principal ${st(E.appli)} = morphologie ${st(E.morpho)} + préparation des mains sur le fil principal ${st(E.mains)} + reste ${st(E.reste)}`);
  out.push(`   image d'application : travail ${st(Wap)} ; intervalle affiché suivant ${st(Iap)} ; première image avec le nouveau niveau : travail ${st(W1)}, intervalle ${st(I2)} ; niveaux évincés par le plafond ${E.evict}, niveaux résidents après plafond ${E.resid.map(f1).join(" / ")} Mo ; maille de base des mains (sommets) inchangée ${X.HAND.nv===nvH0?"oui":"NON"} ; triangles de la main gardés à la couture selon le coude ${tri.join(" → ")}`+(ev.some(e=>typeof e!=="number")?" ; "+ev.filter(e=>typeof e!=="number").join(" ; "):""))}
 B.persos(1);X.activeNiveau(NA.cell,NA.morpho)}
// ---------- P4 : A9, activations non nulles différentes par personnage ----------
async function p4(out,dit,ms){out.push("\n== P4. A9 : deux personnages avec activations musculaires NON NULLES et différentes (A : bras proche 0,35 / éloigné 0,20 ; B : 0,70 / 0,55). Les poses hors ligne n'existent qu'à activation nulle : le solveur calcule les poses à l'exécution (coût mesuré)");
 B.persos(2);const ACT=[[.35,.2],[.7,.55]],base=[B.SOLO("Curl avec barre (deux mains)")[0],B.SOLO("Traction en pronation")[0]];
 const progs=base.map((p,k)=>f=>{const r=p(f);X.ST.actG=ACT[k][0];X.ST.actD=ACT[k][1];return r});const mode={voies:[V.TP,V.TP],horsLigne:true};
 dit("A9 animation");const i=B.prepare(progs,mode);const m0=X.STC.trajMiss||0;B.setSEC("P4");const r=await B.anim("A9 activations différentes",progs,mode,ms);out.push(L67(`TP, activations différentes (préparation ${f0(i.tot)} ms ; poses chargées hors ligne refusées à activation non nulle)`,r));
 // clés : une entrée de grille par activation et par morphologie
 const cles=[...X.TRAJ.keys()],nA=cles.filter(c=>c.includes(ACT[0].map(v=>v.toFixed(3)).join("|"))).length,nB=cles.filter(c=>c.includes(ACT[1].map(v=>v.toFixed(3)).join("|"))).length;out.push(`clés de cache : ${nA} pour l'activation de A, ${nB} pour celle de B ; « [object Object] » présent : ${cles.some(c=>c.includes("[object"))?"OUI (A9 non corrigé)":"non"}`);
 // indépendance : même séquence d'images rejouée (1) en ALTERNANCE A/B puis (2) pour chaque personnage SEUL, caches vidés avant chaque passe : le solveur dépend de son historique, il faut donc le même historique
 const NF=90,INST=[17,41,65,89];const passe=ks=>{X.libere();X.videCache();for(const k of [0,1]){X.perso(k);for(const q in X.PREC)delete X.PREC[q]}X.perso(0);const C={};for(let f=0;f<NF;f++){for(const k of ks){X.perso(k);const p=progs[k](f);B.regle(mode.voies[k]);X.ST.ex=p.ex;X.ST.t=p.t;X.calcule();if(INST.includes(f))C[k+"|"+f]=B.capture()}}X.perso(0);return C};
 dit("A9 contrôle d'indépendance");const Calt=passe([0,1]),C0=passe([0]),C1=passe([1]);let em=0;for(const f of INST){em=Math.max(em,B.ecart(Calt["0|"+f],C0["0|"+f]),B.ecart(Calt["1|"+f],C1["1|"+f]))}
 // témoin : A rejoué seul avec l'activation de B doit DIFFÉRER (sinon l'activation n'aurait pas d'effet et le contrôle ne prouverait rien)
 const sauve=ACT[0];ACT[0]=ACT[1];const Cx=passe([0]);ACT[0]=sauve;let tm=0;for(const f of INST)tm=Math.max(tm,B.ecart(C0["0|"+f],Cx["0|"+f]));
 out.push(`indépendance (${INST.length} instants × 2 personnages, même historique) : écart maximal ${f2(em)} px entre alternance et personnage seul ; témoin : A avec l'activation de B ${f2(tm)} px (doit être > 0)`);
 X.ST.actG=0;X.ST.actD=0;B.persos(1);X.libere();X.videCache()}
// ---------- P5 : bras seuls contre bras + torse / épaules (prototype réel), charge simulée à part ----------
async function p5(out,dit,ms){const T=X.TORSE;out.push("\n== P5. Bras seuls contre bras + PROTOTYPE torse + 2 épaules (+ barre opaque quand l'exercice en a une), mêmes séquences. Le prototype est RÉEL (maillage dessiné) ; la charge simulée (N.66) est mesurée à part et n'est PAS le corps complet");
 const avec=(on,f)=>{T.on=on;T.barre=on;T.epaules=on;return f};
 B.persos(1);X.activeNiveau(NA.cell,NA.morpho);
 for(const ex of ["Curl avec barre (deux mains)","Traction en pronation","Pompe (paumes au sol)"]){const P=B.SOLO(ex),mode={voies:[V.TP],horsLigne:true};
  for(const on of [false,true]){avec(on);dit(ex+(on?" + torse":" bras seuls"));B.prepare(P,mode);X.T63.extra=0;B.setSEC("P5");const r=await B.anim(ex+(on?" + torse":" bras seuls"),P,mode,ms);const n=r.W.length+r.W0.length;
   const ind=await B.individuel(P,mode,60);out.push(L67(`1 perso TP, ${ex}, ${on?"bras + torse + épaules":"bras seuls"}`,r)+(on?` ; dessin du prototype ≈ ${f2(X.T63.extra/Math.max(1,n+60))} ms par image (processeur, envoi compris)`:"")+`\n   individuel (avec gl.finish) total ${st(ind.T)} ; attente carte graphique méd. ${f2(q(ind.F,.5))} / P99 ${f2(q(ind.F,.99))}`)}}
 B.persos(2);const progs=[B.programmeAlea(101,6000),B.programmeAlea(202,6000)];
 for(const [nom,base] of [["HYBRIDE A TCi (peau au chargement) + B TP",{voies:[V.TCi,V.TP],horsLigne:true,cuit:[true,false]}],["TP hors ligne des deux",{voies:[V.TP,V.TP],horsLigne:true}]])
  for(const [on,res] of [[false,null],[true,null],[true,{niv:1,couches:3}]]){avec(on);const mode=Object.assign({},base,{reserve:res});const lib=`${nom}, ${on?"bras + torse + épaules":"bras seuls"}${res?" + CHARGE SIMULÉE 1":""}`;dit("2 persos "+lib);B.prepare(progs,mode);B.setSEC("P5");const r=await B.anim(lib,progs,mode,ms,null,res?20:45);out.push(L67(lib,r))}
 avec(false);B.persos(1)}
// ---------- tests ----------
// ---------- P1b : comparaison des politiques de peau sur programmes aléatoires (changements d'exercice fréquents) ----------
async function p1b(out,dit,ms1,ms2){out.push("\n== P1b (N.67b). Peaux : LRU PAR EXERCICE plafonné + cuisson PAR BUDGET, comparé à « en cours + suivant » (N.67) et à la peau cuite au chargement (N.66). Programmes ALÉATOIRES (changements toutes les 15-120 images : cas défavorable)");
 const cap0=X.B.capMo;const lance=async(nom,base,mode,ks,pol,ms)=>{dit(nom);const i=B.prepare(base,mode);let progs=base,apres=null,S=null,lig=null;
   if(pol){const P=pol==="lim"?politique(base,mode,ks):politiqueLRU(base,mode,ks,pol.cap,pol.bud);progs=P.progs;apres=P.apres;S=P.S;lig=pol==="lim"?ligneP:ligneLRU;X.liberePeau(()=>false);cuitInitial(base,ks,S)}
   const ev0=X.STC.bakeEvict||0;B.setSEC("P1b");const r=await B.anim(nom,progs,mode,ms,null,45,apres);
   out.push(L67(`${nom} (préparation ${f0(i.tot)} ms, peau ${f0(i.peau)} ms ; peau en fin ${Mo(X.bakeOctets())} Mo ; évictions LRU par pose ${(X.STC.bakeEvict||0)-ev0})`,r)+(S?"\n   "+lig(S)+` ; travail de cuisson par image ${st(r.AP.filter(x=>x>0))}`:""));X.libere();X.videCache()};
 B.persos(1);X.activeNiveau(NA.cell,NA.morpho);const p1=B.programmeAlea(101,6000);
 for(const [nom,pol,mode] of [["1 perso : TCi limité en cours + suivant (N.67)","lim",{voies:[V.TCi],horsLigne:true}],["1 perso : TCi LRU 24 Mo, budget 16 ms",{cap:24,bud:16},{voies:[V.TCi],horsLigne:true}],["1 perso : TCi LRU 44 Mo, budget 16 ms",{cap:44,bud:16},{voies:[V.TCi],horsLigne:true}],["1 perso : TCi peau des 6 exercices au chargement (N.66)",null,{voies:[V.TCi],horsLigne:true,cuit:[true]}]])await lance(nom,[p1],mode,[0],pol,ms1);
 B.persos(2);X.TORSE.on=X.TORSE.barre=X.TORSE.epaules=true;const b2=()=>[B.programmeAlea(303,40000),B.programmeAlea(404,40000)];
 for(const [nom,pol,cuit] of [["2 persos + torse : HYBRIDE A limité en cours + suivant (N.67) + B TP","lim",null],["2 persos + torse : HYBRIDE A LRU 32 Mo, budget 16 ms + B TP",{cap:32,bud:16},null],["2 persos + torse : HYBRIDE A LRU 44 Mo, budget 16 ms + B TP",{cap:44,bud:16},null],["2 persos + torse : HYBRIDE A LRU 44 Mo SANS budget + B TP",{cap:44,bud:1e9},null],["2 persos + torse : HYBRIDE N.66 A peau au chargement + B TP",null,[true,false]]]){
  const mode={voies:[V.TCi,V.TP],horsLigne:true};if(cuit)mode.cuit=cuit;await lance(nom,b2(),mode,[0],pol,ms2)}
 X.TORSE.on=X.TORSE.barre=X.TORSE.epaules=false;X.B.capMo=cap0;B.persos(1)}
// ---------- N.67c : BIBLIOTHÈQUE DES FORMES DE LA MAIN (option bibMain existante depuis N.64, voies TPB / TCiB) ----------
// Trace PROLONGÉ N.67b : les 128 ralentissements qui suivent une interruption programmée tombent TOUS sur un CHANGEMENT d'exercice
// (aucun sur une reprise du même exercice) et viennent du calcul : la forme de la main est recalculée quand la prise change
// (curl haltère, pompe ; barre / traction / développé partagent la même prise). La bibliothèque garde les formes déjà calculées
// (clé = prise + maille du coude + maille de la main) : résultat identique (écart 0,0000 sur PC, trans67.cjs). Remplie au chargement
// pour les 6 exercices et chaque personnage ; vidée avec le reste (X.libere) et invalidée par un changement de niveau (clé).
V.TCiB=Object.assign({},V.TCi,{bibMain:true});
function remplitMains(n){const a=performance.now(),b0=X.BIB?X.BIB.size:0;for(const ex of B.EXS()){const pr=[];for(let k=0;k<n;k++)pr.push(()=>({ex,t:.5}));B.image(0,pr,{voies:pr.map(()=>V.TPB)})}return {ms:performance.now()-a,formes:(X.BIB?X.BIB.size:0)-b0}}
async function p1c(out,dit,ms1,ms2){out.push("\n== P1c (N.67c). Bibliothèque des formes de la main (remplie au chargement) contre N.67b (référence conservée). Même politique de peau (LRU 44 Mo + budget 16 ms), mêmes programmes aléatoires");
 const lance=async(nom,base,np,bib,ms)=>{dit(nom);const mode={voies:np===1?[V.TCi]:[V.TCi,V.TP],horsLigne:true};const i=B.prepare(base,mode);let R=null;if(bib)R=remplitMains(np);
   const P=politiqueLRU(base,mode,[0],44,16,bib?{c:V.TCiB,p:V.TPB}:null);if(np===2&&bib)mode.voies[1]=V.TPB;X.liberePeau(()=>false);cuitInitial(base,[0],P.S);
   const s0={...X.STC};B.setSEC("P1c");const r=await B.anim(nom,P.progs,mode,ms,null,45,P.apres);const d=k=>(X.STC[k]||0)-(s0[k]||0);
   out.push(L67(`${nom} (préparation ${f0(i.tot)} ms${R?` ; bibliothèque remplie en ${f0(R.ms)} ms, ${R.formes} formes`:""})`,r)+`\n   formes de main calculées ${d("mainCalc")}, reprises de la bibliothèque ${d("bibHit")}, inchangées ${d("mainCache")} ; `+ligneLRU(P.S));X.libere();X.videCache()};
 B.persos(1);X.activeNiveau(NA.cell,NA.morpho);for(const bib of [false,true])await lance(`1 perso : ${bib?"N.67c bibliothèque des mains":"N.67b référence"}`,[B.programmeAlea(101,6000)],1,bib,ms1);
 B.persos(2);X.TORSE.on=X.TORSE.barre=X.TORSE.epaules=true;for(const bib of [false,true])await lance(`2 persos + torse : ${bib?"N.67c bibliothèque des mains":"N.67b référence"}`,[B.programmeAlea(303,40000),B.programmeAlea(404,40000)],2,bib,ms2);
 X.TORSE.on=X.TORSE.barre=X.TORSE.epaules=false;B.persos(1)}
// ---------- N.67d : JOURNAL PAR IMAGE (diagnostic demandé par la contre-expertise) ----------
// ajoute à la colonne « evenement » : changement de prise par personnage, formes de main calculées / reprises de la bibliothèque,
// poses calculées par le solveur, visibilité de la page (horodatée), et, par la politique : repli TP, cuisson (durée, en cours /
// anticipée, forcée), report faute de budget, éviction. Le journal coûte un peu de temps (concaténation de texte) : mesuré, pas masqué.
const VIS=[];document.addEventListener("visibilitychange",()=>VIS.push(`visibilite=${document.visibilityState}@${performance.now().toFixed(0)}ms`));
function diag(apres){let s0={...X.STC};const prise=[];return (f,M)=>{const a=performance.now();const t=apres?apres(f,M):0;let e="";
  for(let k=0;k<M.p.length;k++){const p=M.p[k];if(!p)continue;const E=X.EX[p.ex],c=E&&(E.cfg||E.prise);if(prise[k]!==undefined&&c!==prise[k])e+="prise"+"AB"[k]+"="+String(c).replace(/[ ;]/g,"_")+" ";prise[k]=c}
  const d=k=>(X.STC[k]||0)-(s0[k]||0);if(d("mainCalc"))e+=`main_calculee=${d("mainCalc")} `;if(d("bibHit"))e+=`main_bibliotheque=${d("bibHit")} `;if(d("trajMiss"))e+=`pose_solveur=${d("trajMiss")} `;s0={...X.STC};
  if(document.visibilityState!=="visible")e+="page_cachee ";if(VIS.length)e+=VIS.splice(0).join(" ")+" ";if(e)M.ev=(M.ev||"")+e;return t+(performance.now()-a)}}
async function p1d(out,dit,ms){out.push("\n== P1d (N.67d) DIAGNOSTIC : 2 personnages + torse, graines 303 / 404, plafond 44 Mo, journal par image (colonne evenement). Même géométrie, mêmes graines : AVEC anticipation de l'exercice suivant (= N.67b, référence) / SANS anticipation / SANS budget (A14, visibilité horodatée)");
 B.persos(2);X.TORSE.on=X.TORSE.barre=X.TORSE.epaules=true;
 for(const [nom,bud,anticip] of [["AVEC anticipation, budget 16 ms (N.67b référence)",16,true],["SANS anticipation, budget 16 ms",16,false],["AVEC anticipation, SANS budget (A14)",1e9,true]]){dit(nom);
  const base=[B.programmeAlea(303,40000),B.programmeAlea(404,40000)],mode={voies:[V.TCi,V.TP],horsLigne:true};const i=B.prepare(base,mode);const P=politiqueLRU(base,mode,[0],44,bud,null,{anticip,journal:true});X.liberePeau(()=>false);cuitInitial(base,[0],P.S);
  B.setSEC("P1d");const r=await B.anim(nom,P.progs,mode,ms,null,45,diag(P.apres));
  out.push(L67(`${nom} (préparation ${f0(i.tot)} ms)`,r)+"\n   "+ligneLRU(P.S));X.libere();X.videCache()}
 X.TORSE.on=X.TORSE.barre=X.TORSE.epaules=false;B.persos(1)}
// ---------- N.67e : PROLONGÉ A/B ALTERNÉ (N.67b référence / N.67c bibliothèque), même séance, mêmes graines, minutes alternées ----------
// But : comparer les deux variantes dans les MÊMES conditions du téléphone (température, arrière-plan), ce que deux PROLONGÉS
// faits à des heures différentes ne permettent pas. Ordre b, c, c, b, b, c, c, b, b, c (équilibré dans le temps). Sans journal.
async function prolongeAB(out,dit,ms){out.push("\n== PROLONGÉ A/B ALTERNÉ (N.67e) : 2 personnages + torse, LRU 44 Mo + budget 16 ms ; minutes alternées N.67b (référence) / N.67c (bibliothèque des mains), ordre b c c b b c c b b c, mêmes graines 303 / 404 à chaque minute");
 B.persos(2);X.TORSE.on=X.TORSE.barre=X.TORSE.epaules=true;const ordre="bccbbccbbc",R={b:{I:[],W:[]},c:{I:[],W:[]}};
 for(let w=0;w<ordre.length;w++){const v=ordre[w],bib=v==="c";dit(`A/B ${w+1}/10 (${bib?"N.67c":"N.67b"})`);const base=[B.programmeAlea(303,40000),B.programmeAlea(404,40000)],mode={voies:[V.TCi,V.TP],horsLigne:true};B.prepare(base,mode);
  let RB=null;if(bib){RB=remplitMains(2);mode.voies[1]=V.TPB}const P=politiqueLRU(base,mode,[0],44,16,bib?{c:V.TCiB,p:V.TPB}:null);X.liberePeau(()=>false);cuitInitial(base,[0],P.S);
  B.setSEC("AB");const s0={...X.STC};const r=await B.anim(`${w+1} ${bib?"N.67c":"N.67b"}`,P.progs,mode,ms,null,45,P.apres);R[v].I.push(...r.I);R[v].W.push(...r.W);
  out.push(L67(`${w+1} min ${bib?"N.67c bibliothèque":"N.67b référence"}`,r)+` ; main calculée ${(X.STC.mainCalc||0)-(s0.mainCalc||0)}, bibliothèque ${(X.STC.bibHit||0)-(s0.bibHit||0)} ; repli TP ${f1(100*P.S.repli/Math.max(1,P.S.images))} %, forcées ${P.S.forcees}`);X.libere();X.videCache()}
 for(const v of ["b","c"]){const I=R[v].I;out.push(`TOTAL ${v==="b"?"N.67b référence":"N.67c bibliothèque"} : cadence ${f2(cad(I))} i/s, ${I.filter(x=>x>20).length} > 20 ms (${f2(100*I.filter(x=>x>20).length/I.length)} %), ${I.filter(x=>x>34).length} > 34 ms sur ${I.length} ; travail P99 ${f2(q(R[v].W,.99))} / max ${f2(q(R[v].W,1))} ms`)}
 X.TORSE.on=X.TORSE.barre=X.TORSE.epaules=false;B.persos(1)}
// ---------- N.67f : N.67b / N.67c À 60 Hz ET 120 Hz, MÊME SÉANCE, SONDE DU PROCESSEUR ----------
// 60 Hz = plafond logiciel (une vsync sur deux sautée quand l'écran est à 120 Hz) ; 120 Hz = cadence native de l'écran.
// Avant chaque minute : SONDE = (1) boucle de calcul fixe en JavaScript (indépendante du moteur) ; (2) calcul fixe du moteur
// (traction, même pose, voie TP, recalcul complet de la main) ; médianes de 7 essais. Si les sondes ralentissent, le même travail
// coûte plus cher : cela mesure l'état du processeur sans en supposer la cause. Budget de cuisson inchangé (16 ms) = configuration actuelle.
function sonde(){const js=[],mo=[];for(let r=0;r<7;r++){let a=performance.now(),x=0;for(let i=0;i<2e6;i++)x+=Math.sqrt(i*1.0001)%3;js.push(performance.now()-a+(x<0?1:0))}
 const sv=X.CTXcur;B.regle(Object.assign({},V.TP,{forcerMain:true}));X.chargePosesHL("Traction en pronation",X.B.morpho);for(let r=0;r<7;r++){X.ST.ex="Traction en pronation";X.ST.t=.31;const a=performance.now();X.calcule();mo.push(performance.now()-a)}
 const md=v=>v.sort((a,b)=>a-b)[3];return {js:md(js),mo:md(mo)}}
async function prolongeHz(out,dit,ms){const iv=[];await new Promise(r=>{let p=0,n=0;const t=now=>{if(p)iv.push(now-p);p=now;if(++n<40)requestAnimationFrame(t);else r()};requestAnimationFrame(t)});const hz=1000/iv.sort((a,b)=>a-b)[iv.length>>1];
 out.push(`\n== N.67f : N.67b (témoin) / N.67c (référence) à 60 Hz ET 120 Hz, même séance ; fréquence de l'écran mesurée au départ ≈ ${f0(hz)} Hz` + (hz<90?" (ATTENTION : l'écran n'est pas à 120 Hz : le cas « 120 Hz » sera en fait à la cadence native)":"")+" ; ordre b60 c60 c120 b120 b120 c120 c60 b60 ; 2 personnages + torse, LRU 44 Mo + budget 16 ms, graines 303 / 404");
 B.persos(2);X.TORSE.on=X.TORSE.barre=X.TORSE.epaules=true;const ordre=[["b",60],["c",60],["c",120],["b",120],["b",120],["c",120],["c",60],["b",60]],R={};
 for(let w=0;w<ordre.length;w++){const [v,h]=ordre[w],bib=v==="c",nom=`${bib?"N.67c":"N.67b"} ${h} Hz`;dit(`${w+1}/8 ${nom}`);const S0=sonde();
  window.CAP67=h===60?1000/60-4:0;const base=[B.programmeAlea(303,40000),B.programmeAlea(404,40000)],mode={voies:[V.TCi,V.TP],horsLigne:true};B.prepare(base,mode);
  if(bib){remplitMains(2);mode.voies[1]=V.TPB}const P=politiqueLRU(base,mode,[0],44,16,bib?{c:V.TCiB,p:V.TPB}:null);X.liberePeau(()=>false);cuitInitial(base,[0],P.S);
  B.setSEC("HZ");const s0={...X.STC};const r=await B.anim(`${w+1} ${nom}`,P.progs,mode,ms,null,45,P.apres);window.CAP67=0;const k=v+h;(R[k]=R[k]||{I:[],W:[]});R[k].I.push(...r.I);R[k].W.push(...r.W);
  out.push(L67(`${w+1} ${nom} (sonde avant : boucle JS ${f2(S0.js)} ms, calcul moteur fixe ${f2(S0.mo)} ms)`,r)+` ; main calculée ${(X.STC.mainCalc||0)-(s0.mainCalc||0)}, bibliothèque ${(X.STC.bibHit||0)-(s0.bibHit||0)} ; repli TP ${f1(100*P.S.repli/Math.max(1,P.S.images))} %, forcées ${P.S.forcees}, reportées ${P.S.reportees}`);X.libere();X.videCache()}
 const S1=sonde();out.push(`sonde finale : boucle JS ${f2(S1.js)} ms, calcul moteur fixe ${f2(S1.mo)} ms`);
 for(const k of ["b60","c60","b120","c120"]){const I=R[k].I,c=k[0]==="b"?"N.67b témoin":"N.67c référence",lim=k.endsWith("60")?20:12;out.push(`TOTAL ${c} ${k.slice(1)} Hz : cadence ${f2(cad(I))} i/s, ${I.filter(x=>x>lim).length} > ${lim} ms (${f2(100*I.filter(x=>x>lim).length/I.length)} %), ${I.filter(x=>x>20).length} > 20 ms, ${I.filter(x=>x>34).length} > 34 ms sur ${I.length} ; travail méd. ${f2(q(R[k].W,.5))} / P99 ${f2(q(R[k].W,.99))} / max ${f2(q(R[k].W,1))} ms`)}
 X.TORSE.on=X.TORSE.barre=X.TORSE.epaules=false;B.persos(1)}
let EN=false;
async function banc67(opt={}){if(EN)return;EN=true;B.suivi();B.setLIG([]);const pro=!!opt.prolonge,out=[],t0=performance.now(),e0=X.ST.ex,dit=t=>{$("res63").textContent=`TEST ${pro?"PROLONGÉ":"RAPIDE"} N.67${opt.hz?"f":opt.ab?"e":opt.diag?"d":opt.bib?"c":opt.lru?"b":""} en cours (ne touche pas l'écran, garde l'écran allumé)…\n`+out.join("\n")+"\n→ "+t};
 B.entete(out,`TEST S25 N.67${opt.hz?"f 60 Hz / 120 Hz":opt.ab?"e PROLONGÉ A/B ALTERNÉ":opt.diag?"d DIAGNOSTIC":opt.bib?"c BIBLIOTHÈQUE DES MAINS":opt.lru?"b PEAUX LRU":""} ${pro?"PROLONGÉ":"RAPIDE"}`);if(!X.NIV.has(X.cleNiv(NA.cell,NA.morpho))){dit("niveau de départ");const a=performance.now();X.construitNiveau(NA.cell,NA.morpho);out.push(`niveau de départ construit au lancement : ${f0(performance.now()-a)} ms (au chargement)`)}
 out.push("mémoire au départ : "+B.bilan().txt);
 try{if(opt.hz){await prolongeHz(out,dit,opt.ms||60000);out.push("\nmémoire à la fin : "+B.bilan().txt)}else if(opt.ab){await prolongeAB(out,dit,opt.ms||60000);out.push("\nmémoire à la fin : "+B.bilan().txt)}else if(opt.diag){await p1d(out,dit,opt.ms||60000);out.push("\nmémoire à la fin : "+B.bilan().txt)}else if(opt.bib&&!pro){await p1c(out,dit,20000,40000);out.push("\nmémoire à la fin : "+B.bilan().txt)}else if(opt.lru&&!pro){await p1b(out,dit,20000,30000);out.push("\nmémoire à la fin : "+B.bilan().txt)}else if(!pro){await p1(out,dit,4000);await p3(out,dit,8000,20);await p4(out,dit,2500);await p5(out,dit,2500);out.push("\nmémoire à la fin : "+B.bilan().txt)}
  else{out.push("\n== PROLONGÉ : 2 personnages, HYBRIDE A TCi "+(opt.bib?"LRU 44 Mo + budget 16 ms + BIBLIOTHÈQUE DES MAINS (N.67c ; B en TP + bibliothèque)":opt.lru?"LRU 44 Mo + budget 16 ms (N.67b)":"limité (en cours + suivant)")+" + B TP, bras + torse + épaules, 10 min par tranches de 60 s (calcul et intervalles affichés séparés ; chauffe possible du téléphone : noter la température si possible)");
   B.persos(2);X.TORSE.on=X.TORSE.barre=X.TORSE.epaules=true;const base=[B.programmeAlea(303,40000),B.programmeAlea(404,40000)],mode={voies:[V.TCi,V.TP],horsLigne:true};B.prepare(base,mode);let RB=null;if(opt.bib){RB=remplitMains(2);mode.voies[1]=V.TPB}const P=opt.bib?politiqueLRU(base,mode,[0],44,16,{c:V.TCiB,p:V.TPB}):opt.lru?politiqueLRU(base,mode,[0],44,16):politique(base,mode,[0]);X.liberePeau(()=>false);cuitInitial(base,[0],P.S);if(RB)out.push(`bibliothèque des mains remplie en ${f0(RB.ms)} ms (${RB.formes} formes)`);
   for(let w=0;w<10;w++){dit("prolongé "+(w+1)+"/10");B.setSEC("PRO");const r=await B.anim("prolongé "+(w+1),P.progs,mode,60000,null,45,P.apres);out.push(L67(`${w+1} min`,r)+` ; calcul A méd. ${f2(q(r.CA,.5))} / P99 ${f2(q(r.CA,.99))}, B méd. ${f2(q(r.CB,.5))} / P99 ${f2(q(r.CB,.99))} ; `+B.bilan().txt)}
   out.push("   "+(opt.lru||opt.bib?ligneLRU:ligneP)(P.S));X.TORSE.on=X.TORSE.barre=X.TORSE.epaules=false;B.persos(1)}
 }catch(e){out.push("ERREUR : "+(e&&e.stack||e))}
 B.regle({});B.persos(1);X.ST.actG=0;X.ST.actD=0;X.libere();X.videCache();X.activeNiveau(NA.cell,NA.morpho);X.ST.ex=e0;out.push(`\nDurée du banc ${((performance.now()-t0)/60000).toFixed(1)} min ; ${B.getLIG().length} lignes image par image prêtes (bouton « Exporter les mesures »).`);
 const t=out.join("\n");$("res63").textContent=t;window.__N66={texte:t,lignes:B.getLIG(),COLS:["section","scenario","image","travail_ms","intervalle_ms","calc_A_ms","dessin_A_ms","calc_B_ms","dessin_B_ms","reserve_ms","ex_A","t_A","ex_B","t_B","evenement"],prefixe:"quest_n67"+(opt.hz?"f":opt.ab?"e":opt.diag?"d":opt.bib?"c":opt.lru?"b":"")+"_s25_"+(pro||opt.ab||opt.hz?"prolonge_":"rapide_")};EN=false;return t}
// A10 : à lancer JUSTE APRÈS l'ouverture de la page (avant tout autre test) ; compare le tout premier calcul de traction aux suivants
function a10(){const g=B.G(),w=g.drawingBufferWidth,h=g.drawingBufferHeight;const lit=()=>{const px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);return px};
 const un=()=>{X.libere();X.videCache();B.regle(V.TP);X.chargePosesHL("Traction en pronation",X.B.morpho);X.ST.ex="Traction en pronation";X.ST.t=31/60;const a=performance.now();const r=X.calcule();const tc=performance.now()-a;X.dessine(r);g.finish();return {c:B.capture(),px:lit(),tc}};
 const R=[un(),un(),un()],d=(a,b)=>{let n=0,s=0;for(let i=0;i<a.length;i+=4){if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])n++;if((a[i+3]>0)!==(b[i+3]>0))s++}return {n,s}};const d12=d(R[0].px,R[1].px),d23=d(R[1].px,R[2].px);
 const t=`CONTRÔLE A10 (${new Date().toLocaleTimeString()}, à lancer juste après une ouverture neuve) : positions 1er↔2e calcul ${f2(B.ecart(R[0].c,R[1].c))} px, 2e↔3e ${f2(B.ecart(R[1].c,R[2].c))} px ; pixels différents 1↔2 ${d12.n} (silhouette ${d12.s}), 2↔3 ${d23.n} (silhouette ${d23.s}) ; calcul ${R.map(x=>f1(x.tc)).join(" / ")} ms`;
 window.__A10=(window.__A10||[]).concat([t]);$("res63").textContent=t+"\n(ferme puis rouvre le banc pour une nouvelle ouverture à froid ; recopie chaque ligne)";X.ST.ex="Curl avec haltère";return t}
X.banc67=banc67;X.a1067=a10;X.B67={p1,p1b,p1c,p1d,diag,remplitMains,p3,p4,p5,politique,politiqueLRU,cuitInitial};
const go=()=>{const r=$("n67r"),p=$("n67p"),a=$("n67a");if(r){r.onclick=()=>banc67();p.onclick=()=>banc67({prolonge:true});a.onclick=a10;const lr=$("n67lr"),lp=$("n67lp");if(lr){lr.onclick=()=>banc67({lru:true});lp.onclick=()=>banc67({lru:true,prolonge:true})}const cr=$("n67cr"),cp=$("n67cp");if(cr){cr.onclick=()=>banc67({bib:true});cp.onclick=()=>banc67({bib:true,prolonge:true})}const dg=$("n67d");if(dg)dg.onclick=()=>banc67({diag:true});const ab=$("n67e");if(ab)ab.onclick=()=>banc67({ab:true});const hz=$("n67f");if(hz)hz.onclick=()=>banc67({hz:true})}else setTimeout(go,200)};go()}
})();
