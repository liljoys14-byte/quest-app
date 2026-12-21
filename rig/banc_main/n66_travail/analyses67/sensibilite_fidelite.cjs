// CONTRÔLE DE SENSIBILITÉ : même test que fidelite_memoire_bib.cjs mais SANS l'invalidation A16 (doit détecter un écart).
// N.67c : (1) FIDÉLITÉ de la bibliothèque des mains pour TOUTES les prises, morphologies et transitions (avec cuissons intercalées,
// 2 personnages alternés) contre un recalcul complet de la main (forcerMain) ; (2) MÉMOIRE de la bibliothèque (octets des tableaux).
// PC (SwiftShader) : la géométrie est déterministe, les temps ne sont PAS mobiles.
const L=require('../lib65.cjs');(async()=>{const {b,p}=await L.ouvre();p.setDefaultTimeout(0);
console.log(await p.evaluate(async()=>{window.SANS_INVAL67=true;const X=N63,B=X.B66,V=B.V,E=B.EXS(),o=[];const D=window.__POSES66;const morphos=D.morphos||Object.keys(D.ex[E[0]]);
 o.push(`morphologies : ${morphos.join(", ")} ; exercices : ${E.length} ; prises : ${[...new Set(E.map(e=>X.EX[e].cfg))].join(" / ")}`);
 const ref=(q)=>{B.image(0,[()=>q],{voies:[Object.assign({},V.TP,{forcerMain:true})]});return B.capture()};
 let pire={e:0},n=0,par={};
 for(const m of morphos){X.B.morpho=m;for(const nv of [{cell:4.5},{cell:6}]){X.activeNiveau(nv.cell,m);B.persos(1);const mode={voies:[V.TPB],horsLigne:true};B.prepare([()=>({ex:E[0],t:0})],mode);X.B67.remplitMains(1);
  for(const a of E)for(const c of E){if(a===c)continue;for(const t0 of [0,.37,.81]){
   // transition a -> c en plein mouvement, avec une cuisson d'un TROISIÈME exercice intercalée (cas A16)
   const z=E.find(e=>e!==a&&e!==c);for(let k=0;k<3;k++)B.image(0,[()=>({ex:a,t:(t0+k*.05)%1})],mode);B.regle(V.TCi);X.prepareEx(z,0);
   const q={ex:c,t:t0};B.image(0,[()=>q],mode);const c1=B.capture();const c2=ref(q);const e=B.ecart(c1,c2);n++;const key=m+" "+X.EX[a].cfg+" → "+X.EX[c].cfg;par[key]=Math.max(par[key]||0,e);if(e>pire.e)pire={e,m,a,c,t0,cell:nv.cell}}}
  X.libere();X.videCache()}}
 o.push(`${n} transitions contrôlées (morphologie × niveau × paire d'exercices × phase) : écart max ${pire.e.toFixed(4)}`+(pire.e>0?` (${pire.m} ${pire.a} → ${pire.c} t=${pire.t0} niveau ${pire.cell})`:""));
 o.push("écart max par morphologie et changement de prise : "+Object.entries(par).map(([k,v])=>k+" "+v.toFixed(4)).join(" ; "));
 // 2 personnages alternés, morphologies et niveaux différents (NA / NB), programmes aléatoires, politique N.67c complète
 B.persos(2);X.TORSE.on=X.TORSE.barre=X.TORSE.epaules=true;const base=[B.programmeAlea(303,40000),B.programmeAlea(404,40000)],mode={voies:[V.TCi,V.TPB],horsLigne:true};B.prepare(base,mode);X.B67.remplitMains(2);
 const P=X.B67.politiqueLRU(base,mode,[0],44,1e9,{c:V.TCiB,p:V.TPB});X.liberePeau(()=>false);X.B67.cuitInitial(base,[0],P.S);let m2=0,nb=0,tp=0;
 for(let f=0;f<1500;f++){const M=B.image(f,P.progs,mode);P.apres(f,M);if(f%10===0&&mode.voies[0]===V.TPB||f%10===0&&mode.voies[0]===V.TP){tp++}
  if(f%10===0){// personnage B (toujours TP + bibliothèque) : capture de B seul contre recalcul complet de B
   X.perso(1);const q=base[1](f);const cB=(()=>{B.image(f,[()=>q],{voies:[V.TPB]});return B.capture()})();const rB=(()=>{B.image(f,[()=>q],{voies:[Object.assign({},V.TP,{forcerMain:true})]});return B.capture()})();X.perso(0);m2=Math.max(m2,B.ecart(cB,rB));nb++}}
 o.push(`2 personnages, politique N.67c complète sur 1 500 images : ${nb} contrôles du personnage B contre recalcul complet : écart max ${m2.toFixed(4)}`);
 // mémoire de la bibliothèque
 const BIB=X.BIB;let oct=0,ent=0;const vu=new Set();for(const [k,e] of BIB){ent++;for(const a of [e.loc,e.dec,e.pos,e.nor])if(a&&!vu.has(a)){vu.add(a);oct+=a.byteLength}}
 o.push(`bibliothèque après ce scénario : ${ent} formes, ${(oct/1048576).toFixed(2)} Mo de tableaux (${ent?(oct/ent/1048576).toFixed(3):0} Mo par forme) ; plafond du code ${40} formes`);
 X.TORSE.on=X.TORSE.barre=X.TORSE.epaules=false;X.libere();X.videCache();B.persos(1);return o.join("\n")}));await b.close()})();
