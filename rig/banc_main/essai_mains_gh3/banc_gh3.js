// BANC GH3 (19/12/2026) : contre-expertise 04, point 5. Banc autonome pour le Galaxy S25, copie isolée (aucun autre banc n'est modifié).
// Deux boutons : RAPIDE (≈ 6 min) et COMPLET (≈ 25 min). Export local des mesures image par image (fichier CSV téléchargé sur le téléphone, rien n'est envoyé).
// Chaque image enregistre séparément : temps processeur de l'image, attente gl.finish (protocole synchronisé seulement), intervalle entre deux images affichées
// (protocole d'animation réelle seulement), variation du tas JS (si le navigateur l'expose), envois à la carte graphique (appels et octets de bufferData / bufferSubData),
// appels de dessin (drawArrays / drawElements), temps carte graphique (EXT_disjoint_timer_query si disponible, sinon « indisponible »), et les événements de l'image
// (issue de chaque main, poses calculées dans l'image, préparation après l'image, recalculs exacts, réutilisations, interpolations, partages).
// Aucune cause n'est déduite : le résumé met côte à côte les images lentes et les événements de la même image.
(function(){const X=window.N63,O=X.O64,VAR=X.VAR_GH,G=()=>document.getElementById("gl63").getContext("webgl"),$=id=>document.getElementById(id);
const pause=()=>new Promise(r=>setTimeout(r,0)),raf=()=>new Promise(r=>requestAnimationFrame(r));
const q=(T,p)=>{if(!T.length)return NaN;const s=T.slice().sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.max(0,Math.ceil(p*s.length)-1))]},f2=x=>(x===undefined||isNaN(x))?"—":x.toFixed(2);
// variantes : historiques (telles que testées) puis les deux modifications isolées de la contre-expertise, mesurées SÉPARÉMENT
VAR.Q_CINPKB=Object.assign({},VAR.Q_CINPK,{q2Budget:true});VAR.TBQ2=Object.assign({},VAR.Q_CINPKB,{q2Differe:true,q2Anticipe:true});
const V3={T:{o:VAR.T},TBc:{o:VAR.TBc},TBQ:{o:VAR.TBQ},TBQ2:{o:VAR.TBQ2},"TBQ+N60":{o:VAR.TBQ,n60:"avant"},"TBQ+ctrl":{o:Object.assign({},VAR.TBQ,{interpAvant:true})},"TBQ2+N60":{o:VAR.TBQ2,n60:"avant"},"TBQ2S+N60":{o:Object.assign({},VAR.TBQ2,{q2Sur:true}),n60:"avant"},"TBQ2S-nœud+N60":{o:Object.assign({},VAR.TBQ2,{q2Sur:true,q2Noeud:false}),n60:"avant"}};
const NOM={T:"T (calcul intégral, témoin)",TBc:"TBc (témoin de stabilité)",TBQ:"TBQ (candidat, tel que testé le 19/12)",TBQ2:"TBQ2 (GH2)","TBQ+N60":"TBQ + mise à jour anticipée de N60.c (point 1, seule)","TBQ+ctrl":"TBQ + contrôle d'objet avant lecture des voisines (point 2, seul)","TBQ2+N60":"TBQ2 + mise à jour anticipée de N60.c","TBQ2S+N60":"TBQ2S (TBQ2 + contrôle des retournements par case) + mise à jour anticipée de N60.c","TBQ2S-nœud+N60":"TBQ2S sans nœud 0,998 + mise à jour anticipée de N60.c (meilleure qualité mesurée au point 3)"};
const regle=o=>{for(const k in O)O[k]=false;Object.assign(O,o)};
// remise à zéro complète entre deux variantes : bibliothèque, file de préparation, caches internes des mains (sinon une variante hérite des formes de la précédente)
function depart(v,ex,t){const d=V3[v];regle(d.o);window.__n60=d.n60;X.BIB.clear();X.Q2.cases.clear();X.Q2.file.length=0;X.Q2.dans.clear();X.Q2.vus.clear();X.ST.cfgForce=null;X.ST.ex=ex;X.ST.t=t||0;
 for(let i=0;i<2;i++)X.HL.cle[i]="";for(const k in X.PREC)delete X.PREC[k];X.TRAJ.clear();try{for(const m of MAINS){m.cleD=m.cleM="";delete m.c60}N60.c=0;CACHE.gen++}catch(e){}}
// ---------- instrumentation WebGL (posée une fois) ----------
let INS=null;function instr(){if(INS)return INS;const g=G();INS={env:0,oct:0,dess:0,ext:null,nomExt:"indisponible",req:[],gpu:new Map()};
 const bd=g.bufferData.bind(g),bs=g.bufferSubData.bind(g),da=g.drawArrays.bind(g),de=g.drawElements.bind(g);
 g.bufferData=(t,d,u)=>{INS.env++;INS.oct+=typeof d==="number"?d:d.byteLength;return bd(t,d,u)};g.bufferSubData=(t,o,d)=>{INS.env++;INS.oct+=d.byteLength;return bs(t,o,d)};
 g.drawArrays=(m,a,c)=>{INS.dess++;return da(m,a,c)};g.drawElements=(m,c,t,o)=>{INS.dess++;return de(m,c,t,o)};
 const e=g.getExtension("EXT_disjoint_timer_query");if(e){INS.ext=e;INS.nomExt="EXT_disjoint_timer_query (WebGL 1)"}return INS}
function gpuDebut(){const e=INS.ext;if(!e)return null;const qq=e.createQueryEXT();e.beginQueryEXT(e.TIME_ELAPSED_EXT,qq);return qq}
function gpuFin(qq,cle){const e=INS.ext;if(!e||!qq)return;e.endQueryEXT(e.TIME_ELAPSED_EXT);INS.req.push({qq,cle})}
// lecture différée, jamais bloquante ; mesure écartée si la carte signale une discontinuité
function gpuLit(){const e=INS.ext;if(!e)return;const g=G(),dis=g.getParameter(e.GPU_DISJOINT_EXT);const R=[];for(const r of INS.req){if(e.getQueryObjectEXT(r.qq,e.QUERY_RESULT_AVAILABLE_EXT)){if(!dis)INS.gpu.set(r.cle,e.getQueryObjectEXT(r.qq,e.QUERY_RESULT_EXT)/1e6);else INS.gpu.set(r.cle,"discontinu");e.deleteQueryEXT(r.qq)}else R.push(r)}INS.req=R}
const tas=()=>performance.memory?performance.memory.usedJSHeapSize:NaN;
// ---------- une image ----------
const ETAPES=["coude","main","raccord","monde","normales","rendu"],ET61=["contacts","deform"];
function image(rec,sync){const s={...X.T63},s6=window.__T61?{...window.__T61}:null,st={...X.STC},q0={...X.Q2.st},e0=INS.env,o0=INS.oct,d0=INS.dess,h0=tas();X.ISS[0]=X.ISS[1]=null;
 const qq=gpuDebut();const a=performance.now();X.image();const b=performance.now();gpuFin(qq,rec.cle);let fin=NaN;if(sync){G().finish();fin=performance.now()-b}
 rec.cpu=b-a;rec.fin=fin;rec.tot=sync?rec.cpu+fin:NaN;rec.env=INS.env-e0;rec.oct=INS.oct-o0;rec.dess=INS.dess-d0;rec.tas=tas()-h0;rec.iss0=X.ISS[0]||"";rec.iss1=X.ISS[1]||"";
 for(const k of ETAPES)rec[k]=X.T63[k]-s[k];if(s6)for(const k of ET61)rec["m_"+k]=window.__T61[k]-s6[k];
 for(const k of ["mainCalc","bibHit","interpMain","contactRecalc","mainCache","trajHit","trajMiss"])rec[k]=X.STC[k]-st[k];rec.partage=X.Q2.st.partage-q0.partage;rec.rempliImage=X.Q2.st.rempli-q0.rempli;
 // préparation TBQ2 dans le temps libre : mesurée APRÈS l'image, jamais comptée dans son temps
 rec.prep=0;if(O.q2Differe&&X.Q2.file.length){const lim=sync?(rec.tot+X.Q2.coutNoeud<=14.7):(rec.cpu+X.Q2.coutNoeud<=10);if(lim){rec.prep=X.q2Remplit(1).ms}}return rec}
// ---------- gestes ----------
const PRISES=["Prise d'une barre","Prise d'une barre fine","Prise d'une poignée épaisse"],RAYON={"Prise d'une barre fine":30,"Prise d'une barre":42,"Prise d'une poignée épaisse":75};
let GESTE=X.GESTE_GH; // geste historique (672 images, 3 prises, 6 phases), identique au test S25 du 19/12
const lignes=[],COLS=["essai","rep","ordre","variante","scenario","protocole","cible_ips","passe","image","phase","prise","rayon_natif","diametre_natif","cfg","cpu_ms","finish_ms","total_sync_ms","intervalle_affichage_ms","gpu_ms","tas_delta_octets","envois","envois_octets","dessins","coude_ms","main_ms","main_contacts_ms","main_deformation_ms","raccord_ms","monde_ms","normales_ms","rendu_ms","issue_main0","issue_main1","poses_calculees","reutilisations","interpolations","recalculs_exacts","cache_main","partages","noeuds_dans_image","preparation_apres_image_ms","traj_hit","traj_miss"];
function ligne(r){lignes.push([r.essai,r.rep,r.ordre,r.v,r.sc,r.proto,r.ips||"",r.passe,r.f,r.phase,r.prise,RAYON[r.prise]||"",RAYON[r.prise]?2*RAYON[r.prise]:"",r.cfg,r.cpu,r.fin,r.tot,r.int,"",r.tas,r.env,r.oct,r.dess,r.coude,r.main,r.m_contacts,r.m_deform,r.raccord,r.monde,r.normales,r.rendu,r.iss0,r.iss1,r.mainCalc,r.bibHit,r.interpMain,r.contactRecalc,r.mainCache,r.partage,r.rempliImage,r.prep,r.trajHit,r.trajMiss]);r.ligne=lignes.length-1}
// protocole SYNCHRONISÉ (historique) : image + gl.finish, enchaînées, pause tous les 30 ; protocole ANIMATION RÉELLE : une image par affichage (60 i/s) ou un affichage sur deux (30 i/s), sans gl.finish
async function passe(ctx,sc,proto,ips,np){const out=[];const bras=sc==="bras mobiles";
 for(let p=1;p<=np;p++){const L=[];let tPrec=NaN;for(let f=0;f<GESTE.length;f++){const g=GESTE[f];X.ST.cfgForce=g.cfg;if(bras)X.ST.t=(f%120)/120;
   const r={essai:ctx.essai,rep:ctx.rep,ordre:ctx.ordre,v:ctx.v,sc,proto,ips,passe:p,f,phase:g.phase,prise:g.prise,cfg:g.cfg,cle:lignes.length};
   if(proto==="sync"){image(r,true);r.int=NaN;if(f%30===29)await pause()}
   else{await raf();if(ips===30)await raf();const t=performance.now();r.int=isNaN(tPrec)?NaN:t-tPrec;tPrec=t;image(r,false)}
   ligne(r);L.push(r);if(f%60===59)gpuLit()}
  out.push(L);await pause()}return out}
// ---------- résumé ----------
const stat=(T)=>{T=T.filter(x=>!isNaN(x));return `méd. ${f2(q(T,.5))} / P95 ${f2(q(T,.95))} / P99 ${f2(q(T,.99))} / max ${f2(q(T,1))} ms (n ${T.length} ; > 16,67 : ${T.filter(x=>x>16.67).length} ; > 33,33 : ${T.filter(x=>x>33.33).length})`};
const evts=r=>`issues ${r.iss0||"—"} | ${r.iss1||"—"} ; poses calculées ${r.mainCalc}, réutilisations ${r.bibHit}, interpolations ${r.interpMain}, recalculs exacts ${r.contactRecalc}, partages ${r.partage}, nœuds ${r.rempliImage} ; envois ${r.env} (${(r.oct/1024).toFixed(0)} Ko), dessins ${r.dess} ; tas ${isNaN(r.tas)?"illisible":(r.tas/1048576).toFixed(2)+" Mo"} ; gpu ${gpuDe(r)}`;
const gpuDe=r=>{if(!INS.ext)return "indisponible";const v=INS.gpu.get(r.cle);return v===undefined?"non lu":typeof v==="number"?f2(v)+" ms":v};
function resume(L,proto){const T=L.map(r=>proto==="sync"?r.tot:r.cpu),m=k=>f2(q(L.map(r=>r[k]||0),.5));let s=`${stat(T)}`;
 if(proto==="sync")s+=` ; processeur méd. ${m("cpu")} + attente gl.finish méd. ${m("fin")}`;else{const I=L.map(r=>r.int).filter(x=>!isNaN(x));s+=` ; intervalle d'affichage ${stat(I)} ; cadence observée ${f2(1000/q(I,.5))} i/s`}
 s+=` ; main ${m("main")} (contacts ${m("m_contacts")}, déformation ${m("m_deform")}), coudes ${m("coude")}, envoi + dessin ${m("rendu")} ; envois méd. ${m("env")} (${(q(L.map(r=>r.oct),.5)/1024).toFixed(0)} Ko), dessins méd. ${m("dess")}`;return s}
function lents(L,proto,k){const key=proto==="sync"?"tot":"cpu";return L.slice().sort((a,b)=>b[key]-a[key]).slice(0,k).map(r=>`      image ${r.f} (${r.prise.replace("Prise d'une ","")}, ${r.phase}) ${f2(r[key])} ms${proto==="sync"?` = processeur ${f2(r.cpu)} + finish ${f2(r.fin)}`:` ; intervalle ${f2(r.int)}`} ; ${evts(r)}`)}
function serrage(L,proto){const key=proto==="sync"?"tot":"cpu",S=L.filter(r=>r.phase==="serrage");if(!S.length)return "";const r=S.slice().sort((a,b)=>b[key]-a[key])[0];return `      serrage : image la plus lente ${r.f} (${r.prise.replace("Prise d'une ","")}) ${f2(r[key])} ms ; ${evts(r)}`}
// ---------- le banc ----------
async function banc(o){o=o||{};GESTE=o.court?X.GESTE_GH.slice(0,o.court):X.GESTE_GH; /* o.court : contrôle de fonctionnement sur PC seulement */const C=!!o.complet,out=[],t0=performance.now(),dit=t=>{$("res63").textContent="Banc GH3 "+(C?"COMPLET":"RAPIDE")+" en cours ("+((performance.now()-t0)/1000).toFixed(0)+" s) : "+t+"\nNe touche pas à l'écran ; garde le téléphone branché, écran allumé."};
 lignes.length=0;instr();const e0=X.ST.ex,g=G(),dbg=g.getExtension("WEBGL_debug_renderer_info");
 out.push("BANC GH3 "+(C?"COMPLET":"RAPIDE")+" (contre-expertise 04, point 5), "+new Date().toLocaleString("fr-BE")+" ; "+navigator.userAgent);
 out.push(`Carte : ${dbg?g.getParameter(dbg.UNMASKED_RENDERER_WEBGL):"nom indisponible"} ; contexte WebGL 1 ; minuteur carte graphique : ${INS.nomExt} ; tas JS : ${performance.memory?"lisible (performance.memory, indicatif, ce n'est pas la mémoire totale)":"illisible"} ; écran ${screen.width}×${screen.height} à ${devicePixelRatio} ; canevas ${g.canvas.width}×${g.canvas.height} ; réglages effectifs : couture unique du poignet ${X.B.couture?"activée":"désactivée"}, détail du coude ${X.B.cell} px, morphologie ${X.B.morpho}, bibliothèque v1 plafonnée à 40 poses, budget TBQ2 ${X.Q2.budgetMo} Mo`);
 out.push("PROTOCOLE : geste historique de 672 images (barre r 42, barre fine r 30, poignée épaisse r 75 en px natifs, soit diamètres natifs 84 / 60 / 150), 6 phases. « sync » = image + gl.finish enchaînées (même périmètre que le test du 19/12) ; « anim 60 / anim 30 » = une image par affichage ou un affichage sur deux, sans gl.finish : on mesure le temps processeur et l'intervalle réellement affiché. « gestes fixes » = bras immobiles ; « bras mobiles » = curl des deux bras pendant le geste des mains. Ordre des variantes alterné à chaque répétition. Percentiles au rang le plus proche. 30 images de chauffe hors mesure avant chaque série. Ces mesures valent uniquement pour l'appareil et le navigateur indiqués en tête (un résultat PC n'est pas un résultat mobile).");
 const VS=C?["T","TBc","TBQ","TBQ2","TBQ+N60","TBQ+ctrl","TBQ2+N60","TBQ2S+N60","TBQ2S-nœud+N60"]:["T","TBc","TBQ","TBQ2","TBQ+N60","TBQ+ctrl","TBQ2S+N60"],NR=C?3:1;let essai=0;
 for(let rep=1;rep<=NR;rep++){const ordre=rep%2?"direct":"inverse",L0=ordre==="direct"?VS:VS.slice().reverse();out.push(`\n== Répétition ${rep} (ordre ${ordre} : ${L0.join(" → ")})`);
  for(const v of L0){for(const [sc,np] of [["gestes fixes",2],["bras mobiles",C?2:1]]){essai++;dit(`répétition ${rep}, ${v}, ${sc}, sync`);depart(v,"Curl avec haltère",.12);X.ST.cfgForce="Main ouverte";for(let r=0;r<30;r++)X.image();G().finish();await pause();
    const P=await passe({essai,rep,ordre,v},sc,"sync",0,np);P.forEach((L,j)=>{out.push(`${NOM[v]} · ${sc} · sync · passe ${j+1} : ${resume(L,"sync")}`);out.push(lents(L,"sync",C?3:2).join("\n"));const s=serrage(L,"sync");if(s)out.push(s)})}
   // animation réelle : 60 puis 30 i/s, gestes fixes, une passe (deux en complet)
   for(const ips of [60,30]){if(!C&&!["T","TBc","TBQ","TBQ2S+N60"].includes(v))continue;essai++;dit(`répétition ${rep}, ${v}, anim ${ips}`);depart(v,"Curl avec haltère",.12);X.ST.cfgForce="Main ouverte";for(let r=0;r<30;r++)X.image();G().finish();await pause();
    const P=await passe({essai,rep,ordre,v},"gestes fixes","anim",ips,C?2:1);P.forEach((L,j)=>{out.push(`${NOM[v]} · gestes fixes · anim ${ips} · passe ${j+1} : ${resume(L,"anim")}`);out.push(lents(L,"anim",2).join("\n"))})}
   await pause()}}
 // deux personnages, mesurés séparément (TBQ2 et TBQ2+N60), geste décalé de 150 images
 for(const v of (C?["TBQ2","TBQ2+N60","TBQ2S+N60","TBQ2S-nœud+N60"]:["TBQ2S+N60"])){dit("deux personnages "+v);depart(v,"Curl avec haltère",.12);for(const k of [1,0]){X.perso(k);regle(V3[v].o);X.ST.cfgForce="Main ouverte";X.image()}const L=[];
  for(let f=0;f<GESTE.length;f++){const r={essai:++essai,rep:0,ordre:"",v,sc:"deux personnages",proto:"sync",ips:0,passe:1,f,phase:GESTE[f].phase,prise:GESTE[f].prise,cfg:GESTE[f].cfg,cle:lignes.length};const a=performance.now();let cpu=0,env=0,oct=0,dess=0;
   for(let k=0;k<2;k++){X.perso(k);X.ST.cfgForce=GESTE[(f+k*150)%GESTE.length].cfg;const s=performance.now(),e0=INS.env,o0=INS.oct,d0=INS.dess;X.image();cpu+=performance.now()-s;env+=INS.env-e0;oct+=INS.oct-o0;dess+=INS.dess-d0}
   const b=performance.now();G().finish();r.fin=performance.now()-b;r.cpu=cpu;r.tot=performance.now()-a;r.env=env;r.oct=oct;r.dess=dess;r.prep=0;if(O.q2Differe&&X.Q2.file.length&&r.tot+X.Q2.coutNoeud<=14.7)r.prep=X.q2Remplit(1).ms;r.iss0=r.iss1="";r.tas=NaN;ligne(r);L.push(r);if(f%30===29)await pause()}
  X.perso(0);out.push(`\n${NOM[v]} · deux personnages (même bibliothèque, gestes décalés de 150 images), temps pour les deux : ${stat(L.map(r=>r.tot))}`)}
 // mémoire de la bibliothèque à la fin (charge utile, pas la mémoire totale)
 const mq=X.q2Memoire();out.push(`\nBibliothèque en fin de banc : ${mq.poses} poses, ${f2(mq.mo)} Mo de charge utile ; tampons d'interpolation ${f2(mq.tamponsMo)} Mo ; tas JS ${performance.memory?(performance.memory.usedJSHeapSize/1048576).toFixed(1)+" Mo (indicatif)":"illisible"}`);
 for(let k=0;k<10;k++){await raf();gpuLit()}
 // colonne gpu remplie après lecture différée
 let ng=0;for(const [cle,v] of INS.gpu){if(lignes[cle]){lignes[cle][18]=v;ng++}}out.push(`Minuteur carte graphique : ${INS.ext?ng+" images mesurées (les autres : résultat non disponible ou discontinu)":"indisponible sur ce contexte : aucune durée carte graphique n'est déduite par soustraction"}`);
 out.push(`Durée totale du banc ${((performance.now()-t0)/60000).toFixed(1)} min ; ${lignes.length} lignes image par image prêtes à exporter (bouton « Exporter les mesures »).`);
 depart("T",e0,0);regle({});window.__n60=undefined;X.ST.cfgForce=null;X.libere&&X.libere();const t=out.join("\n");$("res63").textContent=t;window.__GH3={texte:t,lignes,COLS};return t}
function exporte(){const R=window.__GH3;if(!R){alert0("Lance d'abord un test.");return}const esc=v=>{if(v===undefined||v===null||(typeof v==="number"&&isNaN(v)))return "";const s=typeof v==="number"?String(+v.toFixed(4)):String(v);return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
 const csv="\ufeff"+R.COLS.join(";")+"\n"+R.lignes.map(l=>l.map(esc).join(";")).join("\n");const nom="quest_gh3_s25_"+new Date().toISOString().replace(/[:T]/g,"-").slice(0,16)+".csv";
 const nomR=nom.replace(".csv","_resume.txt"),blob=(t,y)=>new Blob([t],{type:y});
 const parLien=()=>{const a=document.createElement("a");a.href=URL.createObjectURL(blob(csv,"text/csv"));a.download=nom;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
  const b=document.createElement("a");b.href=URL.createObjectURL(blob(R.texte,"text/plain"));b.download=nomR;document.body.appendChild(b);setTimeout(()=>{b.click();setTimeout(()=>{URL.revokeObjectURL(b.href);b.remove()},2000)},600)};
 // dans l'artifact privé : enregistrement local par la fonction de téléchargement de Claude (confirmation du téléphone), rien n'est envoyé ailleurs
 (async()=>{let d=null;try{d=window.claude&&window.claude.use?await Promise.race([window.claude.use("downloads"),new Promise(r=>setTimeout(()=>r(null),4000))]):null}catch(e){d=null}
  if(!d){parLien();return}
  const msg=[];for(const [n,t] of [[nom,csv],[nomR,R.texte]]){try{await d.save({filename:n,data:blob(t,"text/plain")});msg.push(n+" : enregistré")}catch(e){const c=e&&e.code||"erreur";msg.push(n+" : "+({declined:"refusé",host_unavailable:"impossible dans l'application Claude : ouvre le banc dans le navigateur du téléphone, ou utilise « Copier le résumé »",rate_limited:"une demande est déjà ouverte, réessaie"}[c]||c));if(c==="host_unavailable"||c==="unavailable")break}}
  alert0(R.texte+"\n\nExport : "+msg.join(" ; "))})()}
function alert0(t){$("res63").textContent=t}
async function copie(){const R=window.__GH3;if(!R){alert0("Lance d'abord un test.");return}try{await navigator.clipboard.writeText(R.texte);alert0(R.texte+"\n\n(résumé copié)")}catch(e){alert0(R.texte+"\n\n(copie automatique refusée : sélectionne le texte à la main)")}}
X.bancGH3=banc;X.exporteGH3=exporte;
const go=()=>{const r=$("gh3r"),c=$("gh3c"),e=$("gh3e"),p=$("gh3p");if(r){r.onclick=()=>banc();c.onclick=()=>banc({complet:true});e.onclick=exporte;p.onclick=copie}else setTimeout(go,200)};go();
})();
