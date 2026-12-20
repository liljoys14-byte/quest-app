// N.67 — EXPORT FIABILISÉ DES MESURES (bancs N.66 et N.67). Aucune donnée ne quitte le banc privé de Kenny :
//  1. sauvegarde AUTOMATIQUE à la fin de chaque test dans la base privée du banc (lisible par Kenny et par Claude, personne d'autre) ;
//  2. copie locale dans le navigateur (IndexedDB) : partielle avant chaque scénario N.67, complète à la fin ; récupérable après fermeture si l'application la conserve ;
//  3. boutons indépendants : CSV seul, résumé seul, ZIP unique (CSV + résumé + version), copie des données brutes par blocs numérotés ;
//  4. journal de chaque tentative (fichier, résultat, code d'erreur) affiché et enregistré : un échec n'est plus silencieux.
(function(){const $=id=>document.getElementById(id),X=window.N63;
const VERSION_BANC="N.67 export fiabilisé (voir VERSION dans le ZIP)";
const COLS0=["section","scenario","image","travail_ms","intervalle_ms","calc_A_ms","dessin_A_ms","calc_B_ms","dessin_B_ms","reserve_ms","ex_A","t_A","ex_B","t_B","evenement"];
const JOURNAL=[];const note=t=>{const l=new Date().toLocaleTimeString()+" "+t;JOURNAL.push(l);const j=$("exj67");if(j)j.textContent=JOURNAL.slice(-12).join("\n");return l};
// ---------- série courante ----------
let SERIE=null; // {id, date, nom, texte, cols, lignes, complete}
const esc=v=>{if(v===undefined||v===null||(typeof v==="number"&&isNaN(v)))return "";const s=typeof v==="number"?String(+v.toFixed(4)):String(v);return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
const csvDe=S=>"\ufeff"+S.cols.join(";")+"\n"+S.lignes.map(l=>l.map(esc).join(";")).join("\n")+"\n";
const empreinte=t=>{let h=2166136261>>>0;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)>>>0}return ("0000000"+h.toString(16)).slice(-8)};
function serieDepuis(R,complete){const d=new Date(),id=(R.prefixe||"quest_n66_s25_").replace(/_$/,"")+"_"+d.toISOString().replace(/[:T]/g,"-").slice(0,19);
 return {id,date:d.toISOString(),texte:R.texte||"",cols:R.COLS||COLS0,lignes:(R.lignes||[]).map(l=>l.slice()),complete:!!complete,page:location.href.split("#")[0].slice(0,200),ua:navigator.userAgent}}
// ---------- 1. base privée du banc (db) ----------
// claude.use peut arriver après le premier passage du script : on réessaie tant que la réponse est nulle (sans mémoriser l'absence)
const attendClaude=()=>new Promise(r=>{const t0=Date.now();const w=()=>{if(window.claude&&claude.use)r(true);else if(Date.now()-t0>15000)r(false);else setTimeout(w,200)};w()});
let DB=null,DBpret=null;function db(){if(DB)return Promise.resolve(DB);if(!DBpret)DBpret=attendClaude().then(ok=>ok?claude.use("db"):null).then(d=>{DB=d;DBpret=null;return d}).catch(()=>{DBpret=null;return null});return DBpret}
const BLOC=180000; // caractères par document (< 256 Kio)
async function versBase(S){const d=await db();if(!d){note("base privée : indisponible dans cette vue (rien enregistré)");return false}
 const csv=csvDe(S),n=Math.ceil(csv.length/BLOC)||1;try{
  for(let i=0;i<n;i++){const morceau=csv.slice(i*BLOC,(i+1)*BLOC);await d.doc(`series/${S.id}/blocs/b${String(i).padStart(3,"0")}`).set({i,n,csv:morceau,empreinte:empreinte(morceau)})}
  await d.doc(`series/${S.id}`).set({id:S.id,date:S.date,complete:S.complete,nbLignes:S.lignes.length,nbBlocs:n,empreinteCSV:empreinte(csv),texte:S.texte.slice(0,200000),ua:S.ua.slice(0,300),journal:JOURNAL.slice(-40).join("\n")});
  note(`base privée : série ${S.id} enregistrée (${S.lignes.length} lignes, ${n} bloc${n>1?"s":""})${S.complete?"":" — PARTIELLE"}`);return true}
 catch(e){note(`base privée : ÉCHEC ${e&&e.code||e}`);return false}}
async function journalVersBase(){const d=await db();if(!d||!SERIE)return;try{await d.doc(`series/${SERIE.id}`).update({journal:JOURNAL.slice(-40).join("\n")})}catch(e){}}
// ---------- 2. copie locale (IndexedDB) ----------
function idb(){return new Promise((res,rej)=>{if(!window.indexedDB){rej("indisponible");return}const r=indexedDB.open("quest_banc67",1);r.onupgradeneeded=()=>r.result.createObjectStore("series");r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error&&r.error.name||"erreur")})}
async function versLocal(S){try{const b=await idb();await new Promise((res,rej)=>{const t=b.transaction("series","readwrite");t.objectStore("series").put(S,"derniere");t.oncomplete=res;t.onerror=()=>rej(t.error&&t.error.name)});note(`copie locale : ${S.lignes.length} lignes${S.complete?"":" (partielle)"}`);return true}catch(e){note("copie locale : ÉCHEC "+e);return false}}
async function depuisLocal(){try{const b=await idb();return await new Promise((res,rej)=>{const r=b.transaction("series").objectStore("series").get("derniere");r.onsuccess=()=>res(r.result||null);r.onerror=()=>rej(r.error)})}catch(e){return null}}
// ---------- 3. téléchargements (un seul fichier par appui) ----------
let DL=null;const dl=()=>DL?Promise.resolve(DL):attendClaude().then(ok=>ok?claude.use("downloads"):null).then(d=>DL=d).catch(()=>null);
const CODES={declined:"refusé",rate_limited:"une demande est déjà ouverte : réessaie dans quelques secondes",host_unavailable:"l'application ne sait pas enregistrer de fichier ici",unavailable:"indisponible dans cette vue",too_large:"trop gros",rejected_extension:"extension refusée",bad_request:"demande invalide"};
async function telecharge(nom,data){const d=await dl();if(!d){note(`${nom} : téléchargement indisponible dans cette vue → utilise la copie par blocs (rien de perdu : la série est dans la base privée)`);return false}
 try{const r=await d.save({filename:nom,data});note(`${nom} : ${r&&r.status==="saved"?"enregistré (confirmé par l'application)":r&&r.status}`);journalVersBase();return true}
 catch(e){const c=e&&e.code||"erreur";note(`${nom} : ÉCHEC ${c} (${CODES[c]||"inconnu"})`);journalVersBase();return false}}
// ZIP « stocké » (sans compression), CRC-32 standard : lisible par tout extracteur
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=u=>{let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
function zip(fichiers){const enc=new TextEncoder(),parts=[],cent=[];let off=0;const d=new Date(),dt=((d.getFullYear()-1980)<<9|(d.getMonth()+1)<<5|d.getDate())&0xFFFF,tm=(d.getHours()<<11|d.getMinutes()<<5|(d.getSeconds()>>1))&0xFFFF;
 for(const [nom,txt] of fichiers){const n=enc.encode(nom),u=enc.encode(txt),c=crc32(u),h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint16(8,0,true);h.setUint16(10,tm,true);h.setUint16(12,dt,true);h.setUint32(14,c,true);h.setUint32(18,u.length,true);h.setUint32(22,u.length,true);h.setUint16(26,n.length,true);h.setUint16(28,0,true);
  parts.push(h.buffer,n,u);const z=new DataView(new ArrayBuffer(46));z.setUint32(0,0x02014b50,true);z.setUint16(4,20,true);z.setUint16(6,20,true);z.setUint16(8,0x0800,true);z.setUint16(10,0,true);z.setUint16(12,tm,true);z.setUint16(14,dt,true);z.setUint32(16,c,true);z.setUint32(20,u.length,true);z.setUint32(24,u.length,true);z.setUint16(28,n.length,true);z.setUint32(42,off,true);cent.push(z.buffer,n);off+=30+n.length+u.length}
 const tc=cent.reduce((s,b)=>s+(b.byteLength!==undefined?b.byteLength:b.length),0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,fichiers.length,true);e.setUint16(10,fichiers.length,true);e.setUint32(12,tc,true);e.setUint32(16,off,true);return new Blob([...parts,...cent,e.buffer],{type:"application/zip"})}
const versionTxt=S=>`Série ${S.id}\ndate ${S.date}\n${S.complete?"complète":"PARTIELLE"}\nlignes ${S.lignes.length}\nempreinte CSV ${empreinte(csvDe(S))}\nappareil ${S.ua}\nbanc ${VERSION_BANC}\n\nJournal d'export :\n${JOURNAL.join("\n")}\n`;
// ---------- 4. copie par blocs ----------
const TBLOC=40000;let IB=0;
function blocs(S){const csv=csvDe(S).replace(/^\ufeff/,""),L=csv.split("\n"),B=[];let cur=[],len=0,l0=0;for(let i=0;i<L.length;i++){if(len+L[i].length>TBLOC&&cur.length){B.push({l0,l1:i-1,t:cur.join("\n")});cur=[];len=0;l0=i}cur.push(L[i]);len+=L[i].length+1}if(cur.length)B.push({l0,l1:L.length-1,t:cur.join("\n")});return B}
async function copieBloc(){const S=SERIE;if(!S){$("res63").textContent="Aucune série en mémoire : lance un test ou « Récupérer la dernière série ».";return}const B=blocs(S);if(IB>=B.length)IB=0;const b=B[IB],tete=`### QUEST ${S.id} BLOC ${IB+1}/${B.length} LIGNES ${b.l0+1}-${b.l1+1} EMPREINTE ${empreinte(b.t)}\n`,txt=tete+b.t+`\n### FIN BLOC ${IB+1}/${B.length}\n`;
 let ok=false;try{await navigator.clipboard.writeText(txt);ok=true}catch(e){}
 const zone=$("exz67");zone.style.display="block";zone.value=txt;if(!ok){zone.focus();zone.select()}
 note(`bloc ${IB+1}/${B.length} ${ok?"copié":"NON copié automatiquement : texte sélectionné dans la zone ci-dessous, copie-le à la main"}`);$("exb67").textContent=`Copier le bloc suivant (${Math.min(IB+2,B.length)}/${B.length})`;IB++}
// ---------- capture de la fin des tests (window.__N66 est écrit par les bancs N.66 et N.67) ----------
let N66v=window.__N66;Object.defineProperty(window,"__N66",{configurable:true,get(){return N66v},set(v){N66v=v;if(v&&v.lignes)fin(v)}});
async function fin(R){SERIE=serieDepuis(R,true);IB=0;note(`test terminé : ${SERIE.lignes.length} lignes ; sauvegarde automatique…`);await versLocal(SERIE);await versBase(SERIE);majInfo()}
// sauvegarde partielle avant chaque scénario du banc N.67 (hors mesure : avant le démarrage de l'animation)
const accroche=()=>{const B=X&&X.B66;if(!B||!B.setSEC){setTimeout(accroche,300);return}const s0=B.setSEC;let n=0,tPar=0;B.setSEC=v=>{s0(v);n++;const now=performance.now();if(now-tPar>20000){tPar=now;const L=B.getLIG();if(L&&L.length)versLocal(serieDepuis({texte:"(partiel)",lignes:L,prefixe:"partiel_"},false))}}};accroche();
function majInfo(){const i=$("exi67");if(!i)return;i.textContent=SERIE?`Série en mémoire : ${SERIE.id} — ${SERIE.lignes.length} lignes${SERIE.complete?"":" (PARTIELLE)"}`:"Aucune série en mémoire."}
// ---------- interface ----------
function ui(){const res=$("res63");if(!res||$("ex67")){if(!res)setTimeout(ui,300);return}const d=document.createElement("div");d.id="ex67";d.style.cssText="border:1px solid #7a3d1f;padding:6px;margin:6px 0;border-radius:6px";
 d.innerHTML=`<div><b>Export des mesures (N.67)</b> — chaque test est enregistré automatiquement dans la base privée du banc (Claude peut la lire) et dans le navigateur.</div><div id="exi67">Aucune série en mémoire.</div>
<button id="exc67">Télécharger le CSV</button><button id="exr67">Télécharger le résumé</button><button id="exzz67">Télécharger tout (ZIP)</button><button id="exb67">Copier les données par blocs (1/…)</button><button id="exl67">Récupérer la dernière série</button><button id="exs67">Réenregistrer dans la base privée</button><button id="ext67">Tester l'export (≈ 10 s, sans banc)</button>
<textarea id="exz67" style="display:none;width:100%;height:120px;font-size:10px" readonly></textarea><pre id="exj67" style="font-size:11px;margin:4px 0"></pre>`;
 res.parentNode.insertBefore(d,res);const S=()=>{if(!SERIE){note("aucune série en mémoire : lance un test ou « Récupérer la dernière série »");return null}return SERIE};
 $("exc67").onclick=()=>{const s=S();if(s)telecharge(s.id+".csv",new Blob([csvDe(s)]))};
 $("exr67").onclick=()=>{const s=S();if(s)telecharge(s.id+"_resume.txt",s.texte||"(vide)")};
 $("exzz67").onclick=()=>{const s=S();if(s)telecharge(s.id+".zip",zip([[s.id+".csv",csvDe(s)],[s.id+"_resume.txt",s.texte||""],["VERSION.txt",versionTxt(s)]]))};
 $("exb67").onclick=copieBloc;$("exs67").onclick=()=>{const s=S();if(s)versBase(s)};
 $("exl67").onclick=async()=>{const s=await depuisLocal();if(s){SERIE=s;IB=0;note(`série récupérée du navigateur : ${s.id}, ${s.lignes.length} lignes${s.complete?"":" (PARTIELLE)"}`);if(s.texte&&s.texte!=="(partiel)")$("res63").textContent=s.texte}else note("aucune copie locale trouvée (le navigateur ne l'a pas gardée)");majInfo()};
 // essai de l'export sans relancer de banc : série FACTICE de 5 000 lignes (marquée ESSAI), enregistrée comme une vraie, puis à télécharger avec les boutons
 $("ext67").onclick=async()=>{const L=[];for(let i=0;i<5000;i++)L.push(["ESSAI","essai d'export (données factices)",i,(i*7%23)/2,16.7,1,2,3,4,"","Curl avec barre (deux mains)",(i%60)/60,"",NaN,""]);
  SERIE=serieDepuis({texte:"ESSAI D'EXPORT : données factices, aucune mesure.\n"+navigator.userAgent,lignes:L,prefixe:"essai_export_"},true);IB=0;note("essai : série factice de 5 000 lignes créée");await versLocal(SERIE);await versBase(SERIE);majInfo();note("essai : appuie maintenant sur « Télécharger le CSV », puis « Télécharger tout (ZIP) », puis « Copier les données par blocs »")};
 // l'ancien bouton « Exporter les mesures » passe par le même mécanisme (un fichier par appui : le ZIP)
 const old=$("n66e");if(old){old.textContent="Exporter les mesures (ZIP)";old.onclick=()=>$("exzz67").click()}
 db();dl();majInfo()}
ui();X&&(X.EXPORT67={zip,crc32,csvDe,blocs,serieDepuis,versBase,versLocal,depuisLocal,JOURNAL,get SERIE(){return SERIE}});
})();
