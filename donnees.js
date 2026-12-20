/* Quest — données du joueur : stockage, format versionné, lecture tolérante, stockage de secours,
 * points de restauration et fichier de sauvegarde (lot 1B, correctifs C1, C2, C17).
 * Chargé AVANT app.js. Ce fichier ne connaît ni l'interface, ni le moteur du corps, ni le serveur.
 *
 * MAGASINS
 *  - IndexedDB « quest », magasin « kv » (inchangé) : profil, modeles, seances, active, plan, courses, courseActive,
 *    et depuis le format 2 : meta, quarantaine, points_restauration, sauvegarde_entrante, repli_conflit.
 *  - localStorage : quest_moteur, quest_quetes_ok, quest_attente (inchangés), quest_fin_seances (registre de fin de séance),
 *    et le SECOURS « quest_<clé> » quand IndexedDB ne répond pas.
 * RÈGLE : les clés d'origine gardent leur forme. Le code d'avant le lot 1B relit donc ces données sans conversion.
 * LIMITE : une transaction IndexedDB ne couvre jamais localStorage. Les deux magasins sont réconciliés, pas rendus atomiques.
 *
 * PLUSIEURS ONGLETS (ou l'app installée + un onglet du navigateur) partagent ces magasins, mais chacun garde sa copie en mémoire.
 *  - GÉNÉRATION : la clé IndexedDB « gen » avance à chaque écriture. Un onglet dont la génération connue n'est plus celle qui est
 *    enregistrée est PÉRIMÉ : ses écritures « en entier » (lot, set) sont refusées dans la transaction même, puis il se recharge.
 *  - modifier() : lit les valeurs ENREGISTRÉES et écrit leur version modifiée dans la même transaction. Deux onglets qui modifient
 *    en même temps ne s'écrasent donc pas (récompense de quête, fin de séance).
 *  - Après chaque écriture, « quest_gen » (localStorage) prévient les autres onglets, qui se rechargent. Un changement du journal du
 *    corps (« quest_moteur », écrit par moteur.js depuis la mémoire de chaque onglet) les prévient de la même façon.
 *
 * CLÔTURE DU LOT 1B (commit suivant eaff15a)
 *  - Toute écriture rend son résultat : { idb, secours, persiste }. « persiste » = IndexedDB OU le secours a confirmé. Quand aucun des
 *    deux n'a confirmé, surEchec() prévient l'app : rien n'est annoncé comme enregistré.
 *  - Secours PARTIEL : chaque clé mise à l'abri garde l'empreinte de la valeur qu'IndexedDB contenait à ce moment-là. Au retour, le
 *    secours n'est tenu pour plus récent que si IndexedDB contient encore cette valeur ; sinon les deux versions sont gardées (conflit).
 *  - Quarantaine : plus de plafond qui efface en silence. Elle ne se vide que sur demande explicite du joueur.
 *  - Fichier importé : ses valeurs sont assainies avant tout usage (assainir), ses performances ne vont jamais au classement.
 *
 * ARBITRAGES FINAUX DU LOT 1B (17/12)
 *  - Secours, lot de plusieurs clés : s'il est impossible de noter d'abord l'état d'avant (marqueur refusé), le lot est REFUSÉ en entier,
 *    dans les deux modes. Plus aucun lot n'est commencé sans pouvoir être défait.
 *  - Concurrence dans le secours : toute opération sur le secours (écriture, lot interrompu, récupération au démarrage) se fait sous le
 *    verrou « quest-secours » (Web Locks), partagé par les onglets. Secours complet (IndexedDB absent) : le marqueur porte un compteur
 *    (g) ; l'écriture d'un objet entier par un onglet qui n'a pas vu la dernière écriture d'un autre est refusée (comme la génération
 *    d'IndexedDB), et l'onglet se recharge. Secours partiel : un onglet dont la copie à l'abri est remplacée par celle d'un autre
 *    garde la sienne dans les données mises de côté. La récupération ne retire du secours que ce qu'elle y a lu.
 *    Limite : localStorage n'est pas transactionnel entre processus ; un navigateur sans Web Locks garde l'ancien comportement.
 *  - Restauration interrompue : une copie entrante qui ne dit pas « origine interne » est traitée comme un fichier importé.
 */
(function () {
'use strict';
const FORMAT = 2;
const CLES = ['profil', 'modeles', 'seances', 'active', 'plan', 'courses', 'courseActive'];      // données du joueur, IndexedDB
const CLES_LS = ['quest_moteur', 'quest_quetes_ok', 'quest_fin_seances', 'quest_attente'];       // données du joueur, localStorage (chaînes)
const CLES_FICHIER = CLES.concat(['quarantaine']);
const SECRETS = /^(quest_session|session|access_token|refresh_token|token|jeton|password|mot_de_passe|motdepasse|mdp|secret|apikey|api_key|authorization)$/i;
const MAX_OCTETS = 50 * 1024 * 1024;   // taille maximale d'un fichier de sauvegarde (export refusé au-delà, import refusé avant lecture)
const MAX_POINTS = 3;                  // points de restauration gardés
const K = { meta: 'meta', quar: 'quarantaine', points: 'points_restauration', entrante: 'sauvegarde_entrante', conflit: 'repli_conflit',
  vu: 'quest_idb_vu', secours: 'quest_secours', enCours: 'quest_restauration_en_cours', restaurations: 'quest_restaurations',
  retenue: 'quest_attente_retenue', attente: 'quest_attente', avantPanne: 'quest_ls_avant_panne' };

const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } };
const lsDel = k => { try { localStorage.removeItem(k); } catch (e) {} };
const lsJson = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
const estObjet = x => !!x && typeof x === 'object' && !Array.isArray(x);
const fini = x => typeof x === 'number' && isFinite(x);
const copie = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
const idUnique = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
// empreinte courte d'un texte (cyrb53) : sert à comparer deux valeurs sans les garder, pas à prouver quoi que ce soit
const hache = t => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
// JSON à clés triées : deux contenus égaux donnent toujours le même texte, quel que soit l'ordre d'écriture
function canonique(x) {
  if (x === null || typeof x !== 'object') return JSON.stringify(x === undefined ? null : x);
  if (Array.isArray(x)) return '[' + x.map(canonique).join(',') + ']';
  return '{' + Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canonique(x[k])).join(',') + '}';
}
const egal = (a, b) => canonique(a) === canonique(b);
const court = v => hache(canonique(v === undefined ? null : v));

/* ====================== STOCKAGE ====================== */
let db = null; const mem = {};
// Génération (voir l'en-tête). genConnu = null tant que l'état n'a pas été lu au démarrage : les écritures du démarrage l'adoptent.
const GEN = 'gen', GEN_LS = 'quest_gen', MOTEUR_LS = 'quest_moteur';
let genConnu = null, perime = false, surPerime = null, occupe = 0, perimeEnAttente = null, surEchec = null, surRefus = null;
// Aucun magasin n'a confirmé l'écriture de ces clés : l'app doit le dire au joueur (jamais de réussite annoncée sans persistance).
let genSec = null;          // secours COMPLET : compteur du marqueur (m.g) connu de cet onglet ; null tant que le démarrage ne l'a pas lu
// Verrou commun aux onglets pour tout ce qui touche au secours. Lot 1C-0 (réserve R01) : le droit de repasser sans attendre appartient à
// l'OPÉRATION qui tient le verrou (son jeton, transmis à fn), plus à l'onglet. Toute autre opération, du même onglet ou d'un autre, fait la
// queue, même quand celle qui tient le verrou attend une lecture. Une opération ne repasse que si elle donne son propre jeton.
let jetonEnCours = null, nJetons = 0;
const sousVerrouSecours = (fn, jeton) => { if (jeton && jeton === jetonEnCours) return Promise.resolve().then(() => fn(jeton));
  try { if (navigator.locks && navigator.locks.request) return navigator.locks.request('quest-secours', async () => { const j = { n: ++nJetons }; jetonEnCours = j;
    try { return await fn(j); } finally { if (jetonEnCours === j) jetonEnCours = null; } }); } catch (e) {}
  return Promise.resolve().then(() => fn(null)); };
const aLAbri = new Map();   // clé -> texte exact que CET onglet a mis dans le secours partiel : il ne retire que cette copie-là (audit B01)
let marqueurAMoi = null;    // dernier texte du marqueur de secours écrit par cet onglet (un autre texte = un autre onglet a mis des données à l'abri)
const signalerEchec = cles => { if (surEchec) { try { surEchec({ cles: cles.slice() }); } catch (e) { console.error(e); } } };
// Écriture refusée parce que l'onglet est périmé : ce que le joueur venait de faire est confié à l'app, qui le met de côté et le lui dit.
const signalerRefus = obj => { const o = {}; for (const k of Object.keys(obj)) if (CLES.includes(k)) o[k] = obj[k]; if (surRefus && Object.keys(o).length) { try { surRefus(o); } catch (e) { console.error(e); } } };
const genDe = v => (Number.isInteger(v) && v >= 0 ? v : 0);
function devenirPerime(motif) { perime = true; if (occupe > 0) { perimeEnAttente = perimeEnAttente || motif; return; } if (surPerime) { try { surPerime(motif); } catch (e) { console.error(e); } } }
// Une opération en plusieurs étapes (fin de séance) se déclare occupée : le rechargement d'un onglet périmé attend qu'elle ait fini.
function occuper(n) { occupe = Math.max(0, occupe + n); if (!occupe && perimeEnAttente) { const m = perimeEnAttente; perimeEnAttente = null; devenirPerime(m); } }
const genEcrite = g => { if (genConnu == null || g > genConnu) genConnu = g; lsSet(GEN_LS, String(g)); };
// Générations que CET onglet est en train d'écrire (transactions lancées, pas encore confirmées) : elles ne le rendent pas périmé.
const miennes = new Set(), aMoi = g => genConnu == null || g === genConnu || miennes.has(g);
const jEcris = g => { miennes.add(g); if (miennes.size > 64) miennes.delete(miennes.values().next().value); };
try { window.addEventListener('storage', e => { if (e.storageArea !== localStorage) return;
  if (JOURNAL && e.key && e.key.startsWith(JP)) { if (e.newValue == null || !jCharge) return;   // journal sans verrou : une entrée d'un autre onglet = il a écrit ; une consolidation ne change aucune valeur
    let x = null; try { x = JSON.parse(e.newValue); } catch (y) {} if (x && x.t !== ONGLET && !x.c) devenirPerime('données'); return; }
  if (e.key === GEN_LS && e.newValue != null && genConnu != null && !aMoi(+e.newValue)) devenirPerime('données');
  else if (e.key === K.secours && e.newValue != null && e.newValue !== marqueurAMoi && (genConnu != null || genSec != null)) {   // audit B01 : un autre onglet vient d'écrire dans le secours ; celui-ci ne l'a pas : il se met à jour avant d'écrire à son tour
    if (aLAbri.size) { occuper(1); setTimeout(() => { sousVerrouSecours(mesCopiesRemplacees).catch(() => {}).then(() => occuper(-1)); }, 300); }   // avant de se recharger, il garde ce qu'il avait mis à l'abri et qu'un autre vient de remplacer
    devenirPerime('données'); }
  else if (e.key === MOTEUR_LS && e.newValue !== moteurAuChargement) devenirPerime('journal du corps'); }); } catch (e) {}
const moteurAuChargement = lsGet(MOTEUR_LS);   // ce que le moteur du corps de cet onglet a lu : un avis tardif pour cette même valeur ne rend pas l'onglet périmé
const ouvrir = () => new Promise(res => { try { const r = indexedDB.open('quest', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => { db = r.result; res(true); }; r.onerror = () => res(false); r.onblocked = () => res(false); } catch (e) { res(false); } });
/* ====================== SANS WEB LOCKS : JOURNAL DE SECOURS SANS ÉCRASEMENT (copie isolée du 19/12, non validée) ======================
 * Quand navigator.locks manque (page hors contexte sécurisé, navigateur ancien), rien n'empêche deux onglets, dans deux processus, de
 * lire puis de réécrire la même clé de localStorage, et localStorage n'offre ni transaction ni « comparer puis échanger » entre
 * processus ; ses écritures peuvent même n'être vues par les autres processus qu'avec retard. Élire un onglet « principal » ne se
 * démontre pas sans primitive atomique, surtout quand deux onglets s'ouvrent au même instant. Le secours n'écrase donc plus rien :
 *  1. Chaque écriture de secours est UNE entrée nouvelle, sous une clé qui n'a jamais existé (quest_sj:<onglet>:<n>) : un seul
 *     setItem, donc tout ou rien même pour un lot de plusieurs clés, et aucune autre écriture ne vise jamais cette clé.
 *  2. Une entrée n'est jamais modifiée. Elle n'est supprimée que par son propre onglet (quand ses entrées plus récentes la remplacent
 *     toutes) ou par un onglet qui l'a LUE et a d'abord confirmé une écriture qui la contient (consolidation, récupération).
 *  3. Chaque valeur dit quelles valeurs elle remplace EN CONNAISSANCE DE CAUSE (u : celles que l'onglet avait lues). Deux valeurs
 *     écrites sans s'être vues sont gardées toutes les deux : la plus récente est la valeur courante, l'autre va dans les données
 *     mises de côté. Rien n'est jamais remplacé en silence.
 * Invariant : une valeur annoncée « enregistrée » reste la valeur courante, ou est remplacée par une valeur qui l'a vue, ou est dans les
 * données mises de côté. Le retard de visibilité entre processus ne peut que faire garder deux valeurs, jamais en perdre une.
 * Ce mode n'est actif QUE sans Web Locks : avec Web Locks, le code du commit 62060d6 est inchangé. */
let jCharge = false;   // le démarrage a lu le journal
const JOURNAL = (() => { try { return !(navigator.locks && navigator.locks.request); } catch (e) { return true; } })();
const JP = 'quest_sj:', ONGLET = idUnique(); let jn = 0;
const jConnus = {};   // clé -> origines (s) des valeurs que CET onglet a lues ou écrites : il ne remplace en connaissance de cause que celles-là
const jConnaitre = (k, L) => { const S = jConnus[k] || (jConnus[k] = new Set()); for (const x of L || []) S.add(x); };
// Toutes les entrées présentes (clé, texte exact, contenu). Une entrée illisible est laissée en place et signalée.
function jLire() { const E = []; let n = 0; try { n = localStorage.length; } catch (e) {}
  for (let i = 0; i < n; i++) { let c = null; try { c = localStorage.key(i); } catch (e) {} if (!c || !c.startsWith(JP)) continue;
    const t = lsGet(c); if (t == null) continue; let e = null; try { e = JSON.parse(t); } catch (x) {} E.push({ cle: c, txt: t, e: estObjet(e) && estObjet(e.r) ? e : null }); }
  return E; }
// Vue : pour chaque clé, les valeurs que personne n'a remplacées en connaissance de cause (têtes). La plus récente est la valeur ;
// les autres têtes différentes vont dans les données mises de côté (garde). Une tête « retirée » (v null) = plus rien dans le secours.
function jVue(E) { const cand = {}, gardes = new Map(), consommes = new Set(), V = { val: {}, b: {}, tete: {}, garde: [], illisibles: [] };
  for (const x of E) { const e = x.e; if (!e) { V.illisibles.push(x); continue; }
    for (const [k, r] of Object.entries(e.r)) { if (!estObjet(r) || typeof r.s !== 'string') continue; const M = cand[k] || (cand[k] = new Map()), p = M.get(r.s);
      if (!p) M.set(r.s, { v: typeof r.v === 'string' ? r.v : null, s: r.s, le: fini(r.le) ? r.le : (fini(e.le) ? e.le : 0), b: r.b, u: new Set(Array.isArray(r.u) ? r.u : []) });
      else for (const y of Array.isArray(r.u) ? r.u : []) p.u.add(y); }
    for (const g of Array.isArray(e.g) ? e.g : []) if (estObjet(g) && typeof g.id === 'string') gardes.set(g.id, g);
    for (const y of Array.isArray(e.gu) ? e.gu : []) consommes.add(y); }
  for (const [k, M] of Object.entries(cand)) { const sup = new Set(); for (const r of M.values()) for (const y of r.u) if (y !== r.s) sup.add(y);
    const tetes = [...M.values()].filter(r => !sup.has(r.s)).sort((a, b) => (b.le - a.le) || (a.s < b.s ? 1 : -1)); if (!tetes.length) continue;
    const w = tetes[0]; V.tete[k] = { s: w.s, le: w.le, tetes: tetes.map(t => t.s), toutes: [...M.keys()] };
    if (w.v != null) { V.val[k] = w.v; V.b[k] = w.b; }
    for (const t of tetes.slice(1)) if (t.v != null && t.v !== w.v) { const id = 'conc:' + t.s + ':' + k; if (!consommes.has(id)) gardes.set(id, { id, le: t.le, cle: 'secours.' + k, raison: 'écrite au même moment qu\'une autre, dans un autre onglet (navigateur sans verrou) : gardée ici', valeur: t.v }); } }
  V.garde = [...gardes.values()].filter(g => !consommes.has(g.id)); return V; }
const jVueMaintenant = () => jVue(jLire());
// Écrit UNE entrée nouvelle et vérifie qu'elle se relit telle quelle. Rend la clé, ou null si le téléphone a refusé.
function jPoser(contenu) { const id = ONGLET + ':' + (++jn).toString(36), cle = JP + id, e = { ...contenu, id, le: Date.now(), t: ONGLET };
  for (const r of Object.values(e.r || {})) { if (r.s === '@') r.s = id; if (!fini(r.le)) r.le = e.le; }
  const t = JSON.stringify(e); if (!lsSet(cle, t) || lsGet(cle) !== t) { lsDel(cle); return null; } return { cle, e }; }
// Supprime une entrée seulement si elle est encore exactement celle qui a été lue (elles ne changent jamais : simple prudence).
const jSuppr = x => { if (lsGet(x.cle) === x.txt) lsDel(x.cle); };
// Ses propres entrées qu'une entrée plus récente du MÊME onglet remplace entièrement (toutes leurs clés) : supprimées.
function jRangerLesMiennes() { const E = jLire().filter(x => x.e && x.e.t === ONGLET && !x.e.c).sort((a, b) => (a.e.le - b.e.le) || (a.cle < b.cle ? -1 : 1));
  for (let i = 0; i < E.length - 1; i++) { const r = E[i].e.r, apres = E.slice(i + 1); if (Array.isArray(E[i].e.g) && E[i].e.g.length) continue;
    if (Object.keys(r).every(k => apres.some(y => y.e.r[k] && Array.isArray(y.e.r[k].u) && y.e.r[k].u.includes(r[k].s)))) jSuppr(E[i]); } }
// Écriture de secours (même contrat que secoursEcrire). lu : l'onglet vient de LIRE la vue pour calculer ces valeurs (modifier) ; sinon
// il écrit depuis sa mémoire et ne remplace en connaissance de cause que ce qu'il connaissait. Un autre onglet a écrit depuis : la valeur
// est gardée quand même (les deux le sont), puis cet onglet se met à jour.
function jEcrire(obj, bases, o) { o = o || {}; const V = o.vue || jVueMaintenant(), r = {}; let autre = false;
  for (const k of Object.keys(obj)) { const t = V.tete[k], connus = jConnus[k] || new Set();
    const u = o.lu ? (t ? t.toutes : []) : (t ? t.toutes.filter(s => connus.has(s)) : []);
    if (t && t.tetes.some(s => !connus.has(s)) && !o.lu) autre = true;
    r[k] = { v: JSON.stringify(obj[k] === undefined ? null : obj[k]), s: '@', u, b: db ? (bases && typeof bases[k] === 'string' ? bases[k] : '?') : undefined }; }
  const p = jPoser({ r }); if (!p) return false;
  for (const k of Object.keys(r)) jConnaitre(k, [p.e.r[k].s].concat(p.e.r[k].u));
  jRangerLesMiennes(); if (autre) devenirPerime('données'); return true; }
// Cet onglet vient d'écrire ces clés dans IndexedDB : ses propres copies de secours sont dépassées (celles d'un autre onglet restent).
function jRetirerMiennes(cles) { const E = jLire(), r = {};
  for (const k of cles) { const miennes = E.filter(x => x.e && x.e.t === ONGLET && x.e.r[k] && x.e.r[k].v != null).map(x => x.e.r[k].s); if (miennes.length) r[k] = { v: null, s: '@', u: miennes }; }
  if (!Object.keys(r).length) return; const p = jPoser({ r }); if (p) { for (const k of Object.keys(r)) jConnaitre(k, [p.e.r[k].s].concat(p.e.r[k].u)); jRangerLesMiennes(); } }
// Données mises de côté sans réécrire une liste commune : chaque ajout est une entrée.
const jGarder = items => !!jPoser({ r: {}, g: items.map(x => ({ id: idUnique(), ...x })) });
// Consolidation (secours complet, au démarrage) : une entrée qui contient toute la vue, puis suppression des entrées LUES seulement.
// 20/12 : une donnée mise de côté par le journal est ANNONCÉE au joueur une fois (V.neufs = combien ne l'avaient pas encore été) ;
// elle est ensuite marquée « annonce » et ce marquage la suit d'un format à l'autre (pas de second avis pour la même donnée).
function jConsolider(E) { const V = jVue(E), neufs = V.garde.filter(g => !g.annonce).length; V.neufs = neufs; if (E.filter(x => x.e).length < 2 && !neufs) return V;
  const r = {}; for (const [k, t] of Object.entries(V.tete)) r[k] = { v: V.val[k] != null ? V.val[k] : null, s: t.s, le: t.le, u: t.toutes, b: V.b[k] };
  const p = jPoser({ r, g: V.garde.map(g => ({ ...g, annonce: 1 })), c: 1 }); if (!p) return V;
  for (const x of E) if (x.e && x.cle !== p.cle) jSuppr(x); const V2 = jVue(jLire()); V2.neufs = neufs; return V2; }
// Passage au journal (une seule fois, à chaque démarrage tant qu'il en reste) : le secours de l'ancien format (quest_<clé> + marqueur)
// devient UNE entrée, dont les origines sont calculées à partir du contenu : deux onglets qui migrent au même instant écrivent la même
// chose. Un lot de l'ancien format resté annoncé : ses clés reprennent leur valeur d'avant, ce qu'il avait commencé à écrire est gardé.
// L'ancienne liste « quest_quarantaine » devient des données mises de côté. Les clés de l'ancien format ne sont retirées qu'après la
// confirmation de l'entrée, et seulement si elles n'ont pas changé depuis leur lecture.
const ANCIENNES = CLES.concat(['meta', 'points_restauration', 'sauvegarde_entrante', 'repli_conflit', 'sauvegarde_avant_accueil_beta']);
function jMigrer() { const m = lsJson(K.secours, null), lot = estObjet(m) && estObjet(m.lot) && Array.isArray(m.lot.cles) ? m.lot : null, bases = estObjet(m) && estObjet(m.bases) ? m.bases : {};
  const r = {}, g = [], lus = {}, le = estObjet(m) && fini(m.le) ? m.le : 0;
  for (const k of ANCIENNES) { const t = lsGet('quest_' + k); lus[k] = t; let v = t;
    if (lot && lot.cles.includes(k)) { const av = estObjet(lot.avant) && typeof lot.avant[k] === 'string' ? lot.avant[k] : null; if (t != null && t !== av) g.push({ id: 'ancien:lot:' + k + ':' + hache(t), le, cle: 'secours.' + k, raison: 'écriture interrompue avant la fin (ancien format) : non appliquée, gardée ici', valeur: t }); v = av; }
    if (v != null) r[k] = { v, s: 'ancien:' + k + ':' + hache(v), le, b: db ? (typeof bases[k] === 'string' ? bases[k] : '?') : undefined, u: [] }; }
  const q = lsGet('quest_quarantaine'); let ql = null; try { ql = JSON.parse(q || 'null'); } catch (e) {}
  if (Array.isArray(ql)) for (const x of ql) if (estObjet(x)) g.push({ ...x, id: typeof x.id === 'string' ? x.id : 'ancien:q:' + hache(JSON.stringify(x)), annonce: 1 });   // un id déjà donné est gardé : aller-retour entre les deux formats sans doublon
  if (!Object.keys(r).length && !g.length) { if (m) lsDel(K.secours); return true; }
  if (!jPoser({ r, g, c: 1 })) return false;
  for (const k of ANCIENNES) if (lus[k] != null && lsGet('quest_' + k) === lus[k]) lsDel('quest_' + k);
  if (q != null && lsGet('quest_quarantaine') === q) lsDel('quest_quarantaine'); if (lsGet(K.secours) != null) lsDel(K.secours); return true; }
// RETOUR DE WEB LOCKS (copie isolée du 20/12, non validée). Le mode est choisi à chaque démarrage : un même téléphone peut passer
// d'une période sans verrou (journal) à une période avec verrou (secours « classique »), et inversement. Sans cette reprise, ce que le
// journal gardait restait dans localStorage mais n'était plus lu avec verrou : invisible, sans avertissement (contrôle de ChatGPT du 20/12).
// Au démarrage avec verrou, sous le verrou du secours et AVANT toute lecture, chaque valeur du journal redevient une valeur du secours
// (même mode : complet, ou partiel avec son empreinte d'IndexedDB) ; ses données mises de côté rejoignent la liste habituelle
// (dédoublonnées par leur id). Si le secours avec verrou a DÉJÀ une autre valeur pour la même clé, celle-ci (écrite avec verrou, donc la
// plus récente en pratique) reste courante et la valeur du journal va dans les données mises de côté : rien n'est remplacé en silence.
// Le journal n'est effacé qu'après confirmation de tout cela ; une reprise coupée (coupure, téléphone plein) laisse le journal en place
// et sera refaite au démarrage suivant. Le sens inverse (secours avec verrou -> journal) est jMigrer.
// Rend null (aucun journal), true (repris) ou le message pour le joueur.
async function jVersAncien(idbOk) { const E = jLire(); if (!E.length) return null;
  const V = jVue(E), obj = {}, bases = {}, gardes = []; let neufs = 0;
  for (const [k, v] of Object.entries(V.val)) { const ov = lsGet('quest_' + k);
    if (ov == null || ov === v) { obj[k] = v; if (typeof V.b[k] === 'string') bases[k] = V.b[k]; }
    else gardes.push({ id: 'repris:' + V.tete[k].s + ':' + k, le: V.tete[k].le, cle: 'secours.' + k, raison: 'enregistrée pendant une période sans verrou ; le secours avec verrou avait une autre valeur, gardée comme valeur courante : celle-ci est gardée ici', valeur: v }); }
  for (const g of V.garde) gardes.push(g);
  for (const x of V.illisibles) gardes.push({ id: 'illisible:' + hache(x.cle + '|' + x.txt), le: Date.now(), cle: 'secours.journal', raison: 'entrée du journal de secours illisible, gardée telle quelle', valeur: x.txt });
  const plein = 'Des données enregistrées pendant une période sans verrou n\'ont pas pu être reprises (téléphone plein ?) : elles restent gardées telles quelles et seront reprises au prochain démarrage. Libère de la place puis rouvre Quest.';
  if (gardes.length) { const q = idbOk ? await lire(K.quar) : quarLs(), L = Array.isArray(q) ? q : [], dej = new Set(L.map(x => estObjet(x) && x.id).filter(Boolean)), aj = gardes.filter(g => !dej.has(g.id));
    neufs = aj.filter(g => !g.annonce).length; const ajm = aj.map(g => ({ ...g, annonce: 1 }));
    const ok = !aj.length || (idbOk ? await ecrire(K.quar, L.concat(ajm), { sansSecours: true }) : lsSet('quest_quarantaine', JSON.stringify(L.concat(ajm))));
    if (!ok) return plein; }
  const cles = Object.keys(obj);
  if (cles.length) { const val = {}; for (const k of cles) { try { val[k] = JSON.parse(obj[k]); } catch (e) { return plein; } }
    const mode = idbOk && cles.every(k => typeof V.b[k] === 'string') ? 'partiel' : 'complet';
    if (secoursEcrire(val, mode === 'partiel' ? bases : null, { mode }) !== true) return plein;
    for (const k of cles) if (lsGet('quest_' + k) !== JSON.stringify(val[k])) return plein; }   // relu avant d'effacer quoi que ce soit
  for (const x of E) jSuppr(x);
  return neufs ? avisGarde(neufs) : true; }
const avisGarde = n => (n > 1 ? n + ' données de secours ont été mises de côté sans être effacées' : '1 donnée de secours a été mise de côté sans être effacée') + ' (écrite au même moment qu\'une autre valeur, écriture interrompue ou donnée illisible). Tu la retrouves dans Mon âme, « Sauvegarde », données mises de côté.';
// Lecture d'une clé dans la vue (null si absente)
const jValeur = (V, k) => { if (V.val[k] == null) return undefined; try { return JSON.parse(V.val[k]); } catch (e) { return undefined; } };
// SECOURS : écrit dans localStorage ce qu'IndexedDB n'a pas pris. « partiel » = IndexedDB répondait mais cette écriture a échoué.
// Rend true seulement si TOUT a été écrit (données et marqueur). bases (mode partiel) : pour chaque clé, l'empreinte de la valeur
// qu'IndexedDB contenait quand l'écriture a échoué ; « ? » = inconnue. Elle sert au retour, dans charger().
// AUDIT B01, tout ou rien :
//  - Le marqueur est écrit D'ABORD : s'il est refusé, aucune donnée n'est posée.
//  - Un lot de plusieurs clés est annoncé dans le marqueur (m.lot : ses clés et leur valeur d'avant) avant la première clé, et retiré du
//    marqueur après la dernière. Si une clé est refusée, celles déjà posées sont remises comme avant et l'écriture rend false. Si
//    l'app est coupée entre deux clés, le lot annoncé est retrouvé au démarrage suivant et défait (secoursLotInterrompu), jamais
//    appliqué à moitié. Si le téléphone n'a pas la place de noter les valeurs d'avant, le lot est annoncé sans elles.
//  - Mode partiel, deux onglets sur la même clé : une copie déjà présente qui n'est pas celle de cet onglet n'est jamais écrasée en
//    silence ; elle est d'abord gardée dans les données mises de côté. Si cela même est refusé, l'écriture rend false.
//  - ARBITRAGES FINAUX. Si le marqueur qui annonce le lot (avec les valeurs d'avant) est refusé, le lot est refusé : rien n'est posé.
//    Secours complet : o.entier = l'appelant écrit des objets entiers depuis sa mémoire ; si un autre onglet a écrit depuis (compteur g
//    du marqueur), l'écriture rend 'perime' et rien n'est posé. Sans o.entier (modifier : lecture puis écriture sous le verrou),
//    l'écriture est faite puis l'onglet se met à jour. À appeler sous le verrou du secours.
function secoursEcrire(obj, bases, o) { if (JOURNAL) return jEcrire(obj, bases, o);   // sans Web Locks : journal sans écrasement
  const mode = (o && o.mode) || (db ? 'partiel' : 'complet'), cles = Object.keys(obj);   // o.mode : reprise du journal au retour de Web Locks (le mode d'origine est gardé)
  const coupe = secoursLotInterrompu(); if (coupe === false) return false;   // un lot laissé incomplet par une coupure doit être défait avant toute nouvelle écriture
  if (coupe) lsSet('quest_avis_reprise', coupe);   // le joueur en sera prévenu au prochain démarrage
  const brutM = lsGet(K.secours), lu = lsJson(K.secours, null), m = estObjet(lu) ? lu : {};
  const gLu = genDe(m.g), vieux = mode === 'complet' && genSec != null && gLu !== genSec;   // un autre onglet a écrit dans le secours complet depuis la dernière lecture de celui-ci
  if (vieux && o && o.entier) return 'perime';
  if (mode === 'complet') m.g = gLu + 1;
  const textes = {}, avant = {}; for (const k of cles) { textes[k] = JSON.stringify(obj[k] === undefined ? null : obj[k]); avant[k] = lsGet('quest_' + k); }
  if (mode === 'partiel') { const autres = cles.filter(k => avant[k] != null && avant[k] !== textes[k] && aLAbri.get(k) !== avant[k]);
    if (autres.length && !lsSet('quest_quarantaine', JSON.stringify(quarLs().concat(autres.map(k => ({ le: Date.now(), cle: 'secours.' + k, raison: 'copie de secours d\'un autre onglet, remplacée par une écriture plus récente : gardée ici', valeur: avant[k] })))))) return false; }
  if (!m.mode || (m.mode === 'partiel' && mode === 'complet')) { m.mode = mode; m.le = Date.now(); }
  const basesAvant = estObjet(m.bases) ? { ...m.bases } : null;
  if (mode === 'partiel') { m.bases = estObjet(m.bases) ? m.bases : {}; for (const k of cles) m.bases[k] = bases && typeof bases[k] === 'string' ? bases[k] : '?'; m.n = (Number.isInteger(m.n) ? m.n : 0) + 1; }
  const poser = () => { const t = JSON.stringify(m); if (!lsSet(K.secours, t)) return false; marqueurAMoi = t; return true; };
  const remettre = faites => { let ok = true; for (const k of faites) { if (avant[k] == null) lsDel('quest_' + k); else ok = lsSet('quest_' + k, avant[k]) && ok; }
    if (ok) { if (brutM == null) lsDel(K.secours); else if (lsSet(K.secours, brutM)) marqueurAMoi = brutM; } return ok; };   // si la remise échoue, le lot annoncé reste dans le marqueur : il sera défait au démarrage
  if (cles.length > 1) m.lot = { cles, avant, bases: basesAvant };   // l'état d'avant est noté AVANT la première clé
  if (!poser()) return false;                                        // impossible de le noter (ou d'écrire le marqueur) : refus, rien n'est posé
  const faites = []; for (const k of cles) { if (!lsSet('quest_' + k, textes[k])) { remettre(faites); return false; } faites.push(k); }
  if (m.lot) { delete m.lot; if (!poser()) { remettre(faites); return false; } }
  if (mode === 'partiel') for (const k of cles) aLAbri.set(k, textes[k]);
  else { genSec = gLu + 1; if (vieux) devenirPerime('données'); }
  return true; }
// Secours partiel : un autre onglet vient d'écrire dans le secours. Si l'une des copies que CET onglet y avait mises (et annoncées
// « enregistrées ») n'y est plus telle quelle, elle est gardée dans les données mises de côté. Sous le verrou du secours.
function mesCopiesRemplacees() { const Q = quarLs(), gardees = [];
  for (const [k, mienne] of [...aLAbri]) { const cur = lsGet('quest_' + k); if (cur === mienne) continue; aLAbri.delete(k); if (cur == null) continue;   // retirée après récupération par un autre onglet : rien à garder
    if (!Q.some(x => estObjet(x) && x.cle === 'secours.' + k && x.valeur === mienne)) gardees.push({ le: Date.now(), cle: 'secours.' + k, raison: 'copie de secours remplacée par celle d\'un autre onglet : gardée ici', valeur: mienne }); }
  if (gardees.length) lsSet('quest_quarantaine', JSON.stringify(Q.concat(gardees))); }
// Au démarrage, et avant toute écriture de secours : un lot annoncé dans le marqueur et jamais terminé (coupure entre deux clés).
// Ce qu'il avait commencé à écrire est d'abord gardé dans les données mises de côté, puis chaque clé retrouve sa valeur d'avant.
// Rend null (rien à faire), false (impossible pour l'instant : rien n'est touché) ou le message pour le joueur.
function secoursLotInterrompu() { if (JOURNAL) return null;   // journal : un lot est une seule entrée, jamais posé à moitié
  const m = lsJson(K.secours, null); if (!estObjet(m) || !estObjet(m.lot) || !Array.isArray(m.lot.cles)) return null;
  const lot = m.lot, cles = lot.cles.filter(k => typeof k === 'string'), avant = estObjet(lot.avant) ? lot.avant : null, partiel = m.mode === 'partiel';
  const gardees = []; for (const k of cles) { const cur = lsGet('quest_' + k); if (cur != null && (avant ? cur !== avant[k] : partiel)) gardees.push({ le: Date.now(), cle: 'secours.' + k, raison: 'écriture interrompue avant la fin (lot incomplet) : non appliquée, gardée ici', valeur: cur }); }
  if (gardees.length && !lsSet('quest_quarantaine', JSON.stringify(quarLs().concat(gardees)))) return false;
  let message = 'Une écriture interrompue a été annulée : rien n\'a été appliqué à moitié. Ce qu\'elle avait commencé à écrire est gardé dans les données mises de côté (Mon âme).';
  if (avant) { for (const k of cles) { if (typeof avant[k] === 'string') { if (!lsSet('quest_' + k, avant[k])) return false; } else lsDel('quest_' + k); } }
  else if (partiel) for (const k of cles) lsDel('quest_' + k);   // les valeurs d'IndexedDB restent celles d'avant le lot
  else message = 'Une écriture a été interrompue avant la fin et le téléphone n\'avait pas la place de noter l\'état d\'avant : vérifie ta dernière action (séance, brouillon ou modèle).';
  delete m.lot; if (estObjet(lot.bases)) m.bases = lot.bases; else if (partiel && estObjet(m.bases)) for (const k of cles) delete m.bases[k];
  const t = JSON.stringify(m); if (!lsSet(K.secours, t)) return false; marqueurAMoi = t;
  for (const k of cles) aLAbri.delete(k);
  return message; }
// Cet onglet a réussi à écrire la clé dans IndexedDB : sa propre copie de secours est dépassée. Il ne retire qu'elle : si un autre
// onglet l'a remplacée entre-temps par la sienne, celle-là reste (audit B01).
const retirerMaCopie = k => { if (!aLAbri.has(k)) return; const mienne = aLAbri.get(k); aLAbri.delete(k); sousVerrouSecours(() => { if (lsGet('quest_' + k) === mienne && !aLAbri.has(k)) lsDel('quest_' + k); }).catch(() => {}); };
// Après une écriture mise à l'abri : relit dans IndexedDB la valeur restée en place. Elle n'est retenue comme base que si personne
// n'a écrit entre l'échec et cette lecture (même génération) ; sinon la base reste inconnue.
function basesApres(cles, g) { if (!db) return; lirePlusieurs(cles.concat([GEN])).then(v => sousVerrouSecours(() => { if (genDe(v[GEN]) !== g) return;
  const m = lsJson(K.secours, null); if (!estObjet(m) || m.mode !== 'partiel' || !estObjet(m.bases)) return;
  for (const k of cles) if (m.bases[k] === '?' && lsGet('quest_' + k) != null) m.bases[k] = court(v[k]); const t = JSON.stringify(m); if (lsSet(K.secours, t)) marqueurAMoi = t; })).catch(() => {}); }
const lire = k => new Promise(res => { if (db) { try { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(mem[k]); return; } catch (e) {} }
  if (JOURNAL) { const v = jValeur(jVueMaintenant(), k); return res(v !== undefined ? v : mem[k]); }
  try { const v = localStorage.getItem('quest_' + k); res(v ? JSON.parse(v) : mem[k]); } catch (e) { res(mem[k]); } });
// Écrit une ou plusieurs clés EN ENTIER. Dans IndexedDB : UNE transaction (tout ou rien), qui vérifie d'abord que cet onglet est à jour.
// lotR rend { idb, secours, persiste, perime } : idb = IndexedDB a tout pris ; secours = l'écriture a été mise à l'abri en entier ;
// persiste = l'un des deux a confirmé ; perime = refusée parce qu'un autre onglet avait écrit (rien n'est écrit, l'onglet se recharge).
// Si rien n'a confirmé, surEchec() est appelé. lot() rend seulement « idb », comme avant.
function lotR(obj, o) { const sansSecours = o && o.sansSecours, cles = Object.keys(obj);   // sansSecours : en cas d'échec, ne rien écrire ailleurs (copies techniques volumineuses)
  for (const k of cles) mem[k] = obj[k];
  const abri = () => { const r = { idb: false, secours: false, persiste: false, perime: false }; if (sansSecours) return Promise.resolve(r);
    return sousVerrouSecours(() => { const s = secoursEcrire(obj, null, { entier: true });
      if (s === 'perime') { r.perime = true; signalerRefus(obj); devenirPerime('données'); return r; }   // secours complet : un autre onglet a écrit entre-temps ; rien n'est posé, l'onglet se recharge
      r.secours = s === true; r.persiste = r.secours; if (!r.persiste) signalerEchec(cles); return r; }).catch(e => { console.error(e); signalerEchec(cles); return r; }); };
  if (db) { try { const tx = db.transaction('kv', 'readwrite'), st = tx.objectStore('kv'); let g = null, refus = false;
    const q = st.get(GEN); q.onsuccess = () => { g = genDe(q.result);
      if (!aMoi(g)) { refus = true; try { tx.abort(); } catch (e) {} return; }
      for (const k of cles) st.put(obj[k] === undefined ? null : obj[k], k); st.put(g + 1, GEN); jEcris(g + 1); };
    return new Promise(res => { tx.oncomplete = () => { genEcrite(g + 1);
      if (JOURNAL) jRetirerMiennes(cles); else for (const k of cles) retirerMaCopie(k);   // sa propre copie de secours est dépassée ; celle d'un autre onglet n'est pas touchée
      if (estObjet(obj.profil) && obj.profil.onboard) lsSet(K.vu, '1'); res({ idb: true, secours: false, persiste: true, perime: false }); };
      tx.onabort = () => { if (refus) { signalerRefus(obj); devenirPerime('données'); return res({ idb: false, secours: false, persiste: false, perime: true }); }
        miennes.delete(g + 1);
        if (JOURNAL && !sansSecours) { lirePlusieurs(cles.concat([GEN])).then(v => { const b = {}; for (const k of cles) b[k] = g != null && genDe(v[GEN]) === g ? court(v[k]) : '?';
            const r = { idb: false, secours: false, persiste: false, perime: false }; r.secours = jEcrire(obj, b) === true; r.persiste = r.secours; if (!r.persiste) signalerEchec(cles); res(r); }); return; }   // journal : la base est lue AVANT l'écriture de l'entrée
        abri().then(r => { if (r.secours && g != null) basesApres(cles, g); res(r); }); }; }); } catch (e) {} }
  return abri();
}
const lot = (obj, o) => lotR(obj, o).then(r => r.idb);
const ecrire = (k, v, o) => lot({ [k]: v }, o);
/* modifier(cles, fn) : UNE transaction. Lit les valeurs ENREGISTRÉES de ces clés, appelle fn(lu), qui rend { clé: nouvelle valeur } ou
 * null (ne rien écrire), puis écrit. Le résultat ne dépend pas de la mémoire de l'onglet : c'est ce qui est enregistré qui est modifié.
 * Rend { ok, lu, ecrit, perime, secours, persiste }. perime = un autre onglet avait écrit depuis le chargement de celui-ci : la
 * modification est faite quand même (elle part de l'état enregistré), puis l'onglet se recharge. secours = IndexedDB a refusé
 * l'écriture (C17). persiste = IndexedDB ou le secours a confirmé (vrai aussi quand il n'y avait rien à écrire). */
function modifier(cles, fn) {
  const appliquer = lu => { let w = null; try { w = fn(lu); } catch (e) { console.error(e); w = null; } return estObjet(w) && Object.keys(w).length ? w : null; };
  if (db) { try { const tx = db.transaction('kv', 'readwrite'), st = tx.objectStore('kv'), lu = {}; let g = null, w = null, vieux = false, n = cles.length + 1;
    const suite = () => { if (--n) return; vieux = !aMoi(g); w = appliquer(lu);
      if (w) { for (const k of Object.keys(w)) st.put(w[k] === undefined ? null : w[k], k); st.put(g + 1, GEN); if (!vieux) jEcris(g + 1); } };
    const qg = st.get(GEN); qg.onsuccess = () => { g = genDe(qg.result); suite(); };
    for (const k of cles) { const q = st.get(k); q.onsuccess = () => { lu[k] = q.result; suite(); }; }
    return new Promise(res => { tx.oncomplete = () => { if (w) { for (const k of Object.keys(w)) { mem[k] = w[k]; if (!JOURNAL) retirerMaCopie(k); } if (JOURNAL) jRetirerMiennes(Object.keys(w)); if (vieux) lsSet(GEN_LS, String(g + 1)); else genEcrite(g + 1); }
        if (vieux) devenirPerime('données'); res({ ok: !!w, lu, ecrit: w, perime: vieux, persiste: true }); };
      tx.onabort = () => { miennes.delete(g + 1); let p = true;
        const fin = p => res({ ok: !!w, lu, ecrit: w, perime: vieux, secours: true, persiste: p });
        if (!w) return fin(true);
        const bases = {}; for (const k of Object.keys(w)) bases[k] = k in lu ? court(lu[k]) : '?';
        sousVerrouSecours(() => secoursEcrire(w, bases) === true).then(fin, e => { console.error(e); fin(false); }); }; }); } catch (e) {} }   // échec complet : l'appelant le lit dans « persiste » et le dit au joueur
  // Sans IndexedDB : lecture, calcul et écriture se font sous le verrou du secours, pour qu'un autre onglet ne s'intercale pas.
  if (JOURNAL) { const V = jVueMaintenant(), lu = {}; for (const k of cles) { const v = jValeur(V, k); lu[k] = v !== undefined ? v : copie(mem[k]); }   // journal : ce qui est lu est remplacé en connaissance de cause ; une écriture concurrente reste gardée
    const w = appliquer(lu); let p = true; if (w) { for (const k of Object.keys(w)) mem[k] = w[k]; p = jEcrire(w, null, { lu: true, vue: V }) === true; }
    return Promise.resolve({ ok: !!w, lu, ecrit: w, perime: false, persiste: p }); }
  return sousVerrouSecours(() => { const lu = {}; for (const k of cles) { try { const s = localStorage.getItem('quest_' + k); lu[k] = s ? JSON.parse(s) : copie(mem[k]); } catch (e) { lu[k] = copie(mem[k]); } }
    const w = appliquer(lu); let p = true; if (w) { for (const k of Object.keys(w)) mem[k] = w[k]; p = secoursEcrire(w) === true; }
    return { ok: !!w, lu, ecrit: w, perime: false, persiste: p }; });
}
// L'onglet est-il à jour ? Compare la génération enregistrée à celle que cet onglet connaît (lecture seule).
function aJour() { if (!db || genConnu == null) return Promise.resolve(!perime); return lire(GEN).then(g => { if (!aMoi(genDe(g))) { devenirPerime('données'); return false; } return !perime; }); }
function lirePlusieurs(cles) { if (db) { try { const tx = db.transaction('kv'), st = tx.objectStore('kv'), out = {};
  for (const k of cles) { const q = st.get(k); q.onsuccess = () => { out[k] = q.result; }; }
  return new Promise(res => { tx.oncomplete = () => res(out); tx.onabort = () => res(out); }); } catch (e) {} }
  const out = {}; if (JOURNAL) { const V = jVueMaintenant(); for (const k of cles) { const v = jValeur(V, k); out[k] = v !== undefined ? v : mem[k]; } return Promise.resolve(out); }
  for (const k of cles) { try { const v = localStorage.getItem('quest_' + k); out[k] = v ? JSON.parse(v) : mem[k]; } catch (e) { out[k] = mem[k]; } } return Promise.resolve(out); }
function effacer(cles) { for (const k of cles) delete mem[k];
  if (db) { try { const tx = db.transaction('kv', 'readwrite'), st = tx.objectStore('kv'); let g = null, refus = false;
    const q = st.get(GEN); q.onsuccess = () => { g = genDe(q.result); if (!aMoi(g)) { refus = true; try { tx.abort(); } catch (e) {} return; } for (const k of cles) st.delete(k); st.put(g + 1, GEN); jEcris(g + 1); };
    return new Promise(res => { tx.oncomplete = () => { genEcrite(g + 1); res(true); }; tx.onabort = () => { if (refus) devenirPerime('données'); else miennes.delete(g + 1); res(false); }; }); } catch (e) {} }
  if (JOURNAL) { const V = jVueMaintenant(), r = {}; for (const k of cles) if (V.tete[k]) r[k] = { v: null, s: '@', u: V.tete[k].toutes };   // journal : un effacement est une entrée qui retire en connaissance de cause
    const p = Object.keys(r).length ? jPoser({ r }) : true; if (p && p !== true) for (const k of Object.keys(r)) jConnaitre(k, [p.e.r[k].s].concat(p.e.r[k].u)); return Promise.resolve(false); }
  for (const k of cles) lsDel('quest_' + k); return Promise.resolve(false); }
// Lecture du secours présent dans localStorage (sans rien modifier)
function secoursLire(illisibles) { if (JOURNAL) { const V = jVueMaintenant(), out = {}; for (const k of CLES) { const v = jValeur(V, k); if (v !== undefined) out[k] = v; } return out; }
  const out = {}; for (const k of CLES) { const s = lsGet('quest_' + k); if (s == null) continue; try { out[k] = JSON.parse(s); } catch (e) { if (illisibles) illisibles.push({ le: Date.now(), cle: 'secours.' + k, raison: 'donnée de secours illisible, gardée telle quelle', valeur: s }); } } return out; }
// Les données de localStorage (journal du corps, garde-fou des quêtes, registre, file) sont communes aux deux « mondes ».
// Quand le joueur continue pendant une panne d'IndexedDB, on garde donc d'abord celles du monde d'origine, pour les lui rendre au retour.
function panneDebut() { if (lsGet(K.avantPanne) != null) return; const o = {}; for (const k of CLES_LS) { const v = lsGet(k); if (v != null) o[k] = v; } lsSet(K.avantPanne, JSON.stringify(o)); }
function lsMonde() { const o = {}; for (const k of CLES_LS) { const v = lsGet(k); if (v != null) o[k] = v; } return o; }
function lsMondeRemettre(av) { for (const k of CLES_LS) { if (typeof av[k] === 'string') lsSet(k, av[k]); else lsDel(k); } lsDel(K.avantPanne); journalRemplace(); }
// Le journal du corps vient d'être remplacé en bloc : moteur.js ne doit pas y refaire les actions notées avant (audit B05).
const journalRemplace = () => lsSet('quest_moteur_remplace', Date.now().toString(36) + '.' + Math.random().toString(36).slice(2, 8));
// Vide le secours après récupération. vus (clé -> texte lu au début de la récupération) : une copie qui n'est plus celle qui a été lue
// (un autre onglet vient d'y mettre une écriture) reste en place, avec le marqueur ; elle sera récupérée au démarrage suivant.
function secoursEffacer(vus) { let reste = false; for (const k of CLES) { const cur = lsGet('quest_' + k); if (cur == null) continue; if (!vus || cur === vus[k]) lsDel('quest_' + k); else reste = true; }
  if (!reste) lsDel(K.secours); }
const stockage = { get modeSecours() { return JOURNAL ? 'journal' : 'verrou'; }, open: ouvrir, get: lire, set: ecrire, lot, lotR, modifier, lirePlusieurs, effacer, aJour, occuper, get idb() { return !!db; }, get perime() { return perime; },
  surPerime(f) { surPerime = f; if (perime && !occupe) devenirPerime('données'); }, surEchec(f) { surEchec = f; }, surRefus(f) { surRefus = f; } };

/* ====================== C1 : LECTURE TOLÉRANTE ====================== */
// « significatif » : l'état contient-il quelque chose que le joueur regretterait de perdre ?
function significatif(e) { e = e || {}; return !!((estObjet(e.profil) && (e.profil.onboard || e.profil.xpQ)) || (Array.isArray(e.seances) && e.seances.length) || (Array.isArray(e.modeles) && e.modeles.length)
  || e.active || (Array.isArray(e.courses) && e.courses.length) || e.courseActive || (estObjet(e.plan) && Array.isArray(e.plan.items) && e.plan.items.length)); }
const itemValide = it => estObjet(it) && it.ex != null && Array.isArray(it.sets) && it.sets.every(estObjet);
// champs dérivés d'une séance que les écrans parcourent : s'ils n'ont pas la forme attendue, ils sont retirés (l'original part en quarantaine)
const DERIVES = { xpDetail: ['détail de l\'XP illisible', d => Array.isArray(d) && d.every(x => Array.isArray(x) && fini(x[1]))],
  records: ['records illisibles', r => Array.isArray(r) && r.every(x => estObjet(x) && fini(x.v) && fini(x.avant))],
  xpMuscles: ['XP par muscle illisible', m => estObjet(m) && Object.values(m).every(fini)],
  corps: ['texte du corps illisible', c => estObjet(c) && (c.texte == null || typeof c.texte === 'string')],
  nbSeries: ['nombre de séries illisible', fini], volume: ['volume illisible', fini] };
/* normaliser(brut) : ne jette rien. Tout ce qui est illisible ou corrigé part d'abord en quarantaine (copie de l'original).
 * Ne crée jamais d'XP ni de performance : une XP absente reste absente, une date absente reste inconnue (0).
 * Rend { etat, quarantaine:[{cle,raison,valeur}], change:[clés à réécrire] }. Fonction pure. */
function normaliser(brut, maintenant) {
  const now = maintenant || Date.now(), e = {}, Q = [], change = new Set();
  const q = (cle, raison, valeur) => { Q.push({ le: now, cle, raison, valeur: copie(valeur) }); change.add(cle.split(/[.[]/)[0]); };
  brut = brut || {};
  // profil
  if (brut.profil != null) { if (!estObjet(brut.profil)) q('profil', 'profil illisible (type invalide)', brut.profil); else { const p = e.profil = brut.profil;
    if (p.xpQ != null && !fini(p.xpQ)) { const n = typeof p.xpQ === 'string' && p.xpQ.trim() !== '' ? Number(p.xpQ) : NaN; q('profil.xpQ', "XP des quêtes illisible", p.xpQ); if (fini(n)) p.xpQ = n; else delete p.xpQ; }
    if (p.qok != null && !estObjet(p.qok)) { q('profil.qok', 'marqueurs de quêtes illisibles : reconstruits depuis le garde-fou local, sans XP', p.qok); const r = lsJson('quest_quetes_ok', {}); p.qok = {}; if (estObjet(r)) for (const k of Object.keys(r)) p.qok[k] = 1; }
    if (p.quete != null && !estObjet(p.quete)) { q('profil.quete', "quête d'éveil illisible", p.quete); delete p.quete; }
    if (p.eq != null && !Array.isArray(p.eq)) { q('profil.eq', 'matériel illisible', p.eq); delete p.eq; } } }
  // séances terminées
  if (brut.seances != null) { if (!Array.isArray(brut.seances)) { q('seances', 'historique illisible (type invalide)', brut.seances); e.seances = []; } else { e.seances = [];
    brut.seances.forEach((s, i) => {
      if (!estObjet(s)) return q('seances[' + i + ']', 'séance illisible (type invalide)', s);
      const pb = [];   // la séance reste dans l'historique (son XP continue de compter) ; l'original complet part en quarantaine
      if (!Array.isArray(s.items)) pb.push('liste d\'exercices absente');
      else if (!s.items.every(itemValide)) pb.push('exercices illisibles retirés de l\'affichage');
      if (s.id == null || s.id === '') pb.push('identifiant absent');
      if (!fini(s.debut) || !fini(s.fin)) pb.push('date absente ou illisible');
      if (s.xp != null && !fini(s.xp)) pb.push('XP illisible');
      const der = Object.keys(DERIVES).filter(k => s[k] != null && !DERIVES[k][1](s[k])); for (const k of der) pb.push(DERIVES[k][0]);
      if (pb.length) { q('seances[' + i + ']', pb.join(' ; '), s);
        s.items = Array.isArray(s.items) ? s.items.filter(itemValide) : [];
        if (s.id == null || s.id === '') s.id = 'rec' + i + '_' + (fini(s.debut) ? s.debut : fini(s.fin) ? s.fin : now).toString(36);
        if (!fini(s.debut)) s.debut = fini(s.fin) ? s.fin : 0; if (!fini(s.fin)) s.fin = s.debut;
        if (s.xp != null && !fini(s.xp)) { const n = typeof s.xp === 'string' && s.xp.trim() !== '' ? Number(s.xp) : NaN; if (fini(n)) s.xp = n; else delete s.xp; }
        for (const k of der) delete s[k]; }   // jamais remplacés par une valeur inventée : nbSeries est recompté sur les séries présentes, le reste s'affiche vide
      e.seances.push(s); }); } }
  // modèles
  if (brut.modeles != null) { if (!Array.isArray(brut.modeles)) { q('modeles', 'modèles illisibles (type invalide)', brut.modeles); e.modeles = []; } else { e.modeles = [];
    brut.modeles.forEach((m, i) => { if (!estObjet(m) || !Array.isArray(m.items) || !m.items.every(itemValide)) return q('modeles[' + i + ']', 'modèle illisible', m);
      if (m.id == null || m.id === '') { q('modeles[' + i + ']', 'identifiant de modèle absent', m); m.id = 'rec' + i + '_' + now.toString(36); } e.modeles.push(m); }); } }
  // brouillon
  if (brut.plan != null) { if (!estObjet(brut.plan) || !Array.isArray(brut.plan.items) || !brut.plan.items.every(itemValide)) q('plan', 'brouillon illisible', brut.plan); else e.plan = brut.plan; }
  // séance en cours
  if (brut.active != null) { const a = brut.active;
    if (!estObjet(a) || !Array.isArray(a.items) || !a.items.length || !a.items.every(itemValide)) { q('active', 'séance en cours illisible', a); e.active = null; }
    else { e.active = a; const pb = [];
      if (a.id == null || a.id === '') pb.push('identifiant absent'); if (!fini(a.debut)) pb.push('heure de début absente'); if (!Number.isInteger(a.cur) || a.cur < 0 || a.cur >= a.items.length) pb.push('position illisible');
      if (pb.length) { q('active', pb.join(' ; '), a); if (a.id == null || a.id === '') a.id = 'rec_' + now.toString(36);
        if (!fini(a.debut)) { const ts = a.items.flatMap(it => it.sets).map(s => s.ts).filter(fini); a.debut = ts.length ? Math.min(...ts) : now; }
        if (!Number.isInteger(a.cur) || a.cur < 0 || a.cur >= a.items.length) a.cur = 0; } } }
  // courses
  if (brut.courses != null) { if (!Array.isArray(brut.courses)) { q('courses', 'courses illisibles (type invalide)', brut.courses); e.courses = []; } else { e.courses = [];
    brut.courses.forEach((c, i) => { if (!estObjet(c)) return q('courses[' + i + ']', 'course illisible', c); e.courses.push(c); }); } }
  if (brut.courseActive != null) { if (!estObjet(brut.courseActive)) { q('courseActive', 'course en cours illisible', brut.courseActive); e.courseActive = null; } else e.courseActive = brut.courseActive; }
  return { etat: e, quarantaine: Q, change: [...change].filter(k => CLES.includes(k)) };
}

// Met une donnée de côté sans l'effacer (quarantaine). Sans IndexedDB : liste de secours dans localStorage.
// AUCUN plafond : rien n'en sort tant que le joueur ne la vide pas lui-même (quarantaineVider). Rend true si la mise de côté est enregistrée.
const quarLs = () => { if (JOURNAL) return jVueMaintenant().garde.map(({ id, ...x }) => x); const q = lsJson('quest_quarantaine', []); return Array.isArray(q) ? q : []; };
async function mettreDeCote(cle, raison, valeur) { const x = { le: Date.now(), cle, raison, valeur: copie(valeur) };
  if (db) { const q = await lire(K.quar); return ecrire(K.quar, (Array.isArray(q) ? q : []).concat([x]), { sansSecours: true }); }
  if (JOURNAL) return jGarder([x]);   // journal : un ajout = une entrée, aucune liste commune réécrite
  return lsSet('quest_quarantaine', JSON.stringify(quarLs().concat([x]))); }
// Vidage EXPLICITE, demandé par le joueur (jamais automatique). Rend le nombre d'éléments retirés, ou -1 si l'écriture a échoué.
async function quarantaineVider() { const q = db ? await lire(K.quar) : null, n = (Array.isArray(q) ? q.length : 0) + quarLs().length;
  if (db && !(await ecrire(K.quar, [], { sansSecours: true }))) return -1;
  if (JOURNAL) { const V = jVueMaintenant(), r = {}; if (!db && V.tete[K.quar]) r[K.quar] = { v: '[]', s: '@', u: V.tete[K.quar].toutes };
    if ((Object.keys(r).length || V.garde.length) && !jPoser({ r, gu: V.garde.map(g => g.id) })) return -1; return n; }
  lsDel('quest_quarantaine'); return n; }

/* ====================== FICHIER IMPORTÉ : ASSAINISSEMENT (clôture du lot 1B) ====================== */
/* Un fichier vient de l'extérieur : rien de ce qu'il contient n'est tenu pour sûr, même si son empreinte est juste (elle prouve qu'il
 * n'est pas abîmé, pas qui l'a écrit). assainir() parcourt TOUT le contenu avant tout usage, sans compter sur la CSP de la page :
 *  - nom de champ : lettres, chiffres, _ . @ : - (80 au plus) ; jamais __proto__, constructor, prototype ;
 *  - champ numérique connu (kg, reps, xp, dates…) : nombre fini, ou texte fait de chiffres ; sinon retiré ;
 *  - texte libre connu (nom, pseudo, ville, texte…) : gardé, sans caractères de contrôle, 300 caractères au plus ; les écrans
 *    l'échappent à l'affichage ;
 *  - tout autre texte : aucun caractère actif en HTML (< > & " ' ` \), aucune adresse (javascript:, http://, //…) ; sinon il est retiré ;
 *  - image : uniquement « data:image/(png|jpeg|webp);base64,… » ;
 *  - 12 niveaux de profondeur au plus.
 * Ce qui est retiré n'est pas jeté : l'original est rendu dans « retire » et part en quarantaine (compté, jamais affiché). Fonction pure. */
const TEXTES = new Set(['nom', 'pseudo', 'ville', 'texte', 'note', 'notes', 'effet', 'raison', 'motif', 'cle', 'xpDetail', 'app', 'version']);
// Champs dont un TEXTE doit être un nombre écrit en chiffres. Seuls des noms sans ambiguïté y figurent ; un objet ou une liste rangé
// sous l'un de ces noms est parcouru comme le reste (jamais retiré d'un bloc).
const NOMBRES = new Set(['kg', 'reps', 'sec', 'xp', 'xpQ', 'debut', 'fin', 'rest', 'restEnd', 'restTot', 'cur', 'dist', 'duree', 'poids', 'taille', 'age', 'avant',
  'volume', 'nbSeries', 'prot', 'kcal', 'sport', 'gras', 'maigre', 'sauveLe', 'santeOk', 'cou', 'hanches']);
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u2028\u2029\u202A-\u202E\u2066-\u2069]/g;
const INERTE = /^[\p{L}\p{N} _.,:;@+\-\/()%°·#!?=*~|\[\]]*$/u, NUMERIQUE = /^-?\d{1,9}(?:[.,]\d{1,6})?$/, CLE_SURE = /^[\p{L}\p{N}_.@:\-]{1,80}$/u;
const ADRESSE = /^\s*(?:javascript|vbscript|data|blob|file|https?|ftp|wss?)\s*:|\/\//i;   // aucune adresse dans un champ technique (ni lien actif, ni ressource extérieure)
const IMAGE = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+\/]+=*$/, INTERDITES = new Set(['__proto__', 'constructor', 'prototype']), RETIRER = {};
function assainir(x, racine) { const retire = [], note = (cle, raison, valeur) => { retire.push({ cle, raison, valeur: copie(valeur) }); return RETIRER; };
  const va = (v, cle, ch, prof) => {
    if (v === null || typeof v === 'boolean') return v;
    if (typeof v === 'number') return isFinite(v) ? v : note(ch, 'nombre invalide', String(v));
    if (typeof v === 'string') {
      if (NOMBRES.has(cle)) return v === '' || NUMERIQUE.test(v) ? v : note(ch, 'nombre attendu', v);
      if (v.startsWith('data:')) return v.length <= 6e6 && IMAGE.test(v) ? v : note(ch, 'image refusée', v.slice(0, 200));
      if (TEXTES.has(cle)) { const t = v.replace(CTRL, '').slice(0, 300); if (t !== v) note(ch, 'texte nettoyé (caractères de contrôle ou longueur)', v); return t; }
      return v.length <= 200 && INERTE.test(v) && !ADRESSE.test(v) ? v : note(ch, 'texte inattendu dans un champ technique', v); }
    if (prof >= 12) return note(ch, 'structure trop profonde', null);
    if (Array.isArray(v)) { const out = []; v.forEach((e, i) => { const r = va(e, cle, ch + '[' + i + ']', prof + 1); if (r !== RETIRER) out.push(r); }); return out; }
    if (typeof v === 'object') { const out = {}; for (const k of Object.keys(v)) { if (INTERDITES.has(k) || !CLE_SURE.test(k)) { note(ch + '.?', 'nom de champ inattendu', [String(k).slice(0, 200), v[k]]); continue; }
        const r = va(v[k], k, ch + '.' + k, prof + 1); if (r !== RETIRER) out[k] = r; } return out; }
    return note(ch, 'type inattendu', String(v)); };
  const valeur = va(x, '', racine || '', 0); return { valeur: valeur === RETIRER ? null : valeur, retire }; }
/* assainirContenu(c) : applique assainir à tout le contenu d'un fichier (les deux magasins), en place. Rend ce qui a été retiré.
 * La quarantaine du fichier garde ses « valeur » telles quelles (elles ne sont jamais affichées) ; ses libellés sont nettoyés. */
function assainirContenu(c) { const retire = [];
  const q = Array.isArray(c.idb.quarantaine) ? c.idb.quarantaine : null; if (q) delete c.idb.quarantaine;
  const a = assainir(c.idb, 'idb'); c.idb = estObjet(a.valeur) ? a.valeur : {}; retire.push(...a.retire);
  if (q) c.idb.quarantaine = q.filter(estObjet).map(x => ({ le: fini(x.le) ? x.le : 0, cle: String(x.cle == null ? '' : x.cle).replace(CTRL, '').slice(0, 300), raison: String(x.raison == null ? '' : x.raison).replace(CTRL, '').slice(0, 300), valeur: x.valeur === undefined ? null : x.valeur }));
  for (const k of Object.keys(c.ls)) { let v; try { v = JSON.parse(c.ls[k]); } catch (e) { continue; }
    const b = assainir(v, 'ls.' + k); if (b.retire.length) { c.ls[k] = JSON.stringify(b.valeur); retire.push(...b.retire); } }
  return retire; }

/* ====================== C2 : INSTANTANÉ, POINTS DE RESTAURATION, FICHIER ====================== */
// Instantané cohérent des deux magasins. Jamais de jeton : seules les clés des deux listes blanches sont lues.
async function instantane() { const idb = await lirePlusieurs(CLES_FICHIER), ls = {};
  for (const k of Object.keys(idb)) if (idb[k] === undefined) delete idb[k];
  for (const k of CLES_LS) { const v = lsGet(k); if (v != null) ls[k] = v; }
  return copie({ idb, ls }); }
async function empreinte(contenu) { if (!(window.crypto && crypto.subtle)) throw new Error('Contrôle d\'intégrité indisponible sur ce navigateur.');
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonique(contenu)));
  return 'sha256:' + [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''); }
// Fichier de sauvegarde de progression (C2). proprietaire = identifiant du compte connecté, ou null.
async function fabriquer(o) { o = o || {}; const contenu = await instantane();
  const p = { type: 'quest-sauvegarde', format: FORMAT, app: o.app || '', le: Date.now(), id: idUnique(), proprietaire: o.proprietaire || null, contenu };
  p.empreinte = await empreinte(contenu); return p; }
function clesSecretes(x, chemin, out) { out = out || []; chemin = chemin || '';
  if (Array.isArray(x)) x.forEach((v, i) => clesSecretes(v, chemin + '[' + i + ']', out));
  else if (estObjet(x)) for (const k of Object.keys(x)) { if (SECRETS.test(k)) out.push(chemin + '.' + k); clesSecretes(x[k], chemin + '.' + k, out); }
  return out; }
function resume(contenu) { const i = (contenu && contenu.idb) || {}, S = Array.isArray(i.seances) ? i.seances : [], C = Array.isArray(i.courses) ? i.courses : [], P = estObjet(i.profil) ? i.profil : {};
  const xp = S.reduce((a, s) => a + (fini(s && s.xp) ? s.xp : 0), 0) + C.reduce((a, c) => a + (fini(c && c.xp) ? c.xp : 0), 0) + (fini(P.xpQ) ? P.xpQ : 0);
  const fins = S.map(s => s && s.fin).filter(fini); let att = []; try { att = JSON.parse((contenu.ls || {}).quest_attente || '[]'); } catch (e) {}
  return { seances: S.length, courses: C.length, modeles: Array.isArray(i.modeles) ? i.modeles.length : 0, xp, niveau: Math.floor(Math.sqrt(xp / 100)) + 1,
    derniere: fins.length ? Math.max(...fins) : null, enCours: !!i.active, corps: !!(contenu.ls && contenu.ls.quest_moteur), attente: Array.isArray(att) ? att.length : 0,
    quarantaine: Array.isArray(i.quarantaine) ? i.quarantaine.length : 0, profil: !!P.onboard }; }
/* valider(texte, {compte}) : ne modifie RIEN. Rend { ok, erreurs:[], alertes:[], paquet, resume }.
 * L'empreinte prouve que le fichier n'est pas abîmé ; elle ne prouve pas qui l'a écrit. */
async function valider(texte, o) { o = o || {}; const R = { ok: false, erreurs: [], alertes: [], paquet: null, resume: null }, err = m => { R.erreurs.push(m); return R; };
  if (typeof texte !== 'string' || !texte.trim()) return err('Fichier vide.');
  if (texte.length > MAX_OCTETS) return err('Fichier trop volumineux (plus de ' + Math.round(MAX_OCTETS / 1048576) + ' Mo).');
  let p; try { p = JSON.parse(texte); } catch (e) { return err('Fichier illisible : ce n\'est pas un fichier Quest valide (JSON malformé).'); }
  if (!estObjet(p)) return err('Fichier illisible : contenu inattendu.');
  if (p.type !== 'quest-sauvegarde') {
    // ancien « Télécharger mes données » (v:1) : c'est un export de données personnelles, pas une sauvegarde de progression
    if (p.v === 1 && estObjet(p.profil) && Array.isArray(p.seances)) {
      // A3 : l'ancien export reste accepté, mais chaque champ doit avoir exactement la forme attendue (sinon refus, rien n'est deviné)
      if (p.type != null && p.type !== 'quest-export-donnees') return err('Ce fichier n\'est pas une sauvegarde Quest.');
      const FORME = { modeles: Array.isArray, courses: Array.isArray, plan: estObjet, moteur: x => typeof x === 'string', quetesOk: x => typeof x === 'string', le: fini, compte: estObjet };
      for (const k of Object.keys(FORME)) if (p[k] != null && !FORME[k](p[k])) return err('Ancien export illisible : « ' + k + ' » n\'a pas la forme attendue. Rien n\'a été modifié.');
      const idb = {}; for (const k of ['profil', 'seances', 'modeles', 'courses', 'plan']) if (p[k] != null) idb[k] = p[k];
      const ls = {}; if (typeof p.moteur === 'string') ls.quest_moteur = p.moteur; if (typeof p.quetesOk === 'string') ls.quest_quetes_ok = p.quetesOk;
      const pid = p.compte && typeof p.compte.id === 'string' && CLE_SURE.test(p.compte.id) ? p.compte.id : null;
      p = { type: 'quest-sauvegarde', format: 1, app: '', le: fini(p.le) ? p.le : null, id: 'export1_' + (fini(p.le) ? p.le : 0), proprietaire: pid, contenu: { idb, ls }, empreinte: null };
      R.alertes.push('Ancien export de données personnelles : il n\'a pas de contrôle d\'intégrité, son contenu ne peut donc pas être vérifié. Ne le restaure que s\'il vient de toi. Ni la séance en cours ni la file du classement n\'y figurent.');
    } else return err('Ce fichier n\'est pas une sauvegarde Quest.'); }
  if (!Number.isInteger(p.format) || p.format < 1) return err('Sauvegarde illisible : version de format absente.');
  if (p.format > FORMAT) return err('Sauvegarde créée par une version plus récente de Quest (format ' + p.format + '). Mets l\'app à jour avant de la restaurer.');
  const c = p.contenu; if (!estObjet(c) || !estObjet(c.idb) || (c.ls != null && !estObjet(c.ls))) return err('Sauvegarde incomplète : contenu absent.');
  c.ls = c.ls || {};
  if (p.format >= 2) { if (typeof p.empreinte !== 'string') return err('Sauvegarde incomplète : contrôle d\'intégrité absent.');
    let h; try { h = await empreinte(c); } catch (e) { return err(e.message); }
    if (h !== p.empreinte) return err('Sauvegarde abîmée ou modifiée : le contrôle d\'intégrité ne correspond pas.');
    if (!fini(p.le)) return err('Sauvegarde incomplète : date absente.'); if (typeof p.id !== 'string' || !p.id) return err('Sauvegarde incomplète : identifiant absent.'); }
  const secrets = clesSecretes(c).concat(Object.keys(c.ls).filter(k => SECRETS.test(k)).map(k => 'ls.' + k));
  if (secrets.length) return err('Sauvegarde refusée : elle contient des informations de connexion (' + secrets[0].replace(/^\./, '') + ').');
  for (const k of Object.keys(c.idb)) if (!CLES_FICHIER.includes(k)) { R.alertes.push('Donnée inconnue ignorée : ' + k + '.'); delete c.idb[k]; }
  for (const k of Object.keys(c.ls)) { if (!CLES_LS.includes(k)) { R.alertes.push('Donnée inconnue ignorée : ' + k + '.'); delete c.ls[k]; continue; }
    if (typeof c.ls[k] !== 'string') return err('Sauvegarde illisible : ' + k + ' n\'a pas la forme attendue.');
    let v; try { v = JSON.parse(c.ls[k]); } catch (e) { return err('Sauvegarde illisible : ' + k + ' est abîmé.'); }
    if (k === K.attente ? !Array.isArray(v) : !(estObjet(v) || (k === 'quest_moteur' && v === null))) return err('Sauvegarde illisible : ' + k + ' n\'a pas la forme attendue.'); }
  // Les performances en attente du FICHIER ne sont jamais transmises au classement : leur authenticité ne peut pas être vérifiée.
  // Elles ne sont pas perdues : ce sont des séries des séances du fichier, qui restent dans l'historique personnel.
  // Elles ne sont pas effacées non plus : la file du fichier est mise de côté (quarantaine), d'où elle ne peut pas partir.
  let perfs = 0, file = []; try { file = JSON.parse(c.ls[K.attente] || '[]'); perfs = file.length; } catch (e) {} delete c.ls[K.attente];
  if (perfs) R.alertes.push(perfs + ' performance' + (perfs > 1 ? 's' : '') + ' en attente dans ce fichier : ' + (perfs > 1 ? 'elles ne seront pas transmises' : 'elle ne sera pas transmise') + ' au classement, car un fichier ne prouve pas qu\'' + (perfs > 1 ? 'elles ont été réalisées' : 'elle a été réalisée') + '. Les séances restent dans ton historique.');
  if (typeof p.app !== 'string') p.app = ''; p.app = p.app.replace(CTRL, '').slice(0, 120);
  if (p.proprietaire != null && !(typeof p.proprietaire === 'string' && CLE_SURE.test(p.proprietaire))) return err('Sauvegarde illisible : propriétaire invalide.');
  if (typeof p.id !== 'string' || !CLE_SURE.test(p.id)) { if (p.format >= 2) return err('Sauvegarde illisible : identifiant invalide.'); p.id = 'export1_0'; }
  // Assainissement de toutes les valeurs AVANT tout usage (aperçu compris). Ce qui est retiré part en quarantaine à la restauration.
  const retire = assainirContenu(c);
  if (retire.length) { R.alertes.push(retire.length + ' valeur' + (retire.length > 1 ? 's' : '') + ' inattendue' + (retire.length > 1 ? 's' : '') + ' dans ce fichier : ' + (retire.length > 1 ? 'elles sont neutralisées et mises' : 'elle est neutralisée et mise') + ' de côté, jamais affichée' + (retire.length > 1 ? 's' : '') + '.');
    c.idb.quarantaine = (Array.isArray(c.idb.quarantaine) ? c.idb.quarantaine : []).concat(retire.map(x => ({ le: Date.now(), cle: 'fichier.' + x.cle, raison: 'valeur d\'un fichier importé : ' + x.raison, valeur: x.valeur }))); }
  if (perfs) c.idb.quarantaine = (Array.isArray(c.idb.quarantaine) ? c.idb.quarantaine : []).concat([{ le: Date.now(), cle: 'fichier.quest_attente', raison: 'performances en attente d\'un fichier importé : gardées ici, jamais transmises au classement', valeur: assainir(file, 'ls.quest_attente').valeur }]);
  R.neutralisees = retire.length;
  if (!estObjet(c.idb.profil)) return err('Sauvegarde incomplète : profil absent.');
  if (!Array.isArray(c.idb.seances)) return err('Sauvegarde incomplète : historique des séances absent.');
  if (c.idb.quarantaine != null && !Array.isArray(c.idb.quarantaine)) return err('Sauvegarde illisible : quarantaine invalide.');
  const n = normaliser(copie(c.idb), p.le || Date.now());
  if (n.quarantaine.length) R.alertes.push(n.quarantaine.length + ' élément' + (n.quarantaine.length > 1 ? 's' : '') + ' illisible' + (n.quarantaine.length > 1 ? 's' : '') + ' : mis de côté à la restauration, sans être effacé' + (n.quarantaine.length > 1 ? 's' : '') + '.');
  if (p.proprietaire && o.compte && p.proprietaire !== o.compte) return err('Cette sauvegarde appartient à un autre compte que celui qui est connecté.');
  if (p.proprietaire && !o.compte) R.alertes.push('Cette sauvegarde a été faite avec un compte connecté. Tu n\'es pas connecté : rien ne sera envoyé en ligne.');
  if (!p.proprietaire && o.compte) R.alertes.push('Cette sauvegarde a été faite sans compte. Elle deviendra la progression de ton compte à la prochaine sauvegarde en ligne.');
  const deja = lsJson(K.restaurations, []).find(x => x && x.id === p.id);
  if (deja) R.alertes.push('Cette sauvegarde a déjà été restaurée le ' + new Date(deja.le).toLocaleString('fr-FR') + '. La restaurer encore effacera ce que tu as fait depuis.');
  R.deja = !!deja; R.ok = true; R.paquet = p; R.resume = resume(c); return R; }

// Point de restauration interne (sauvegarde technique). Gardé dans IndexedDB : il ne survit pas à la perte d'IndexedDB.
// A10 : un point n'est créé que si l'état diffère du dernier point gardé. Un simple changement d'affichage, qui ne modifie aucune
// donnée, n'empile donc jamais de copies. Rend l'identifiant du point qui contient cet état, ou null (rien à garder, ou écriture refusée).
async function pointCreer(motif, contenu) { const c = contenu || await instantane(); if (!significatif(c.idb)) return null;
  const L0 = (await lire(K.points)) || [], L = Array.isArray(L0) ? L0 : [], der = L[L.length - 1];
  if (der && estObjet(der.contenu) && egal(der.contenu, c)) return der.id;
  const pt = { id: idUnique(), le: Date.now(), motif, contenu: c };
  return (await ecrire(K.points, L.concat([pt]).slice(-MAX_POINTS), { sansSecours: true })) ? pt.id : null; }
// A10 : à appeler AVANT toute transition d'interface susceptible de modifier les données du joueur (changement de format, passage
// d'un accueil à l'autre, migration). Le point est pris à cet instant : il est donc à jour. Les sauvegardes ne se multiplient pas :
//  - rien n'est créé si l'état est déjà celui du dernier point ;
//  - il n'existe jamais qu'UN point par transition (même motif) : le nouveau, plus récent, remplace le précédent.
// À ne pas appeler pour un simple changement d'affichage (onglet, rechargement, nouvel affichage d'un écran). Rend l'identifiant, ou null.
async function pointAvantTransition(motif) { motif = motif || 'avant un changement de Quest'; const c = await instantane(); if (!significatif(c.idb)) return null;
  const L0 = (await lire(K.points)) || [], L = Array.isArray(L0) ? L0 : [], der = L[L.length - 1];
  if (der && estObjet(der.contenu) && egal(der.contenu, c)) return der.id;
  const pt = { id: idUnique(), le: Date.now(), motif, contenu: c }, reste = L.filter(p => !(p && p.motif === motif));
  return (await ecrire(K.points, reste.concat([pt]).slice(-MAX_POINTS), { sansSecours: true })) ? pt.id : null; }
// AUDIT B04 : point de restauration OBLIGATOIRE avant une transition. Rend { ok, id }. ok = vrai seulement si le point est relu dans
// IndexedDB après son écriture (sa présence est confirmée), ou s'il n'y a encore aucune donnée à protéger. ok = faux : le point n'a pas
// pu être créé (téléphone plein, IndexedDB indisponible) ; l'appelant NE DOIT PAS faire la transition.
async function pointObligatoire(motif) { const c = await instantane(); if (!significatif(c.idb)) return { ok: true, id: null };
  const id = await pointAvantTransition(motif); if (!id) return { ok: false, id: null };
  const L = await lire(K.points); return { ok: Array.isArray(L) && L.some(p => p && p.id === id), id }; }
async function pointsLister() { const L = (await lire(K.points)) || [], out = (Array.isArray(L) ? L : []).map(p => ({ id: p.id, le: p.le, motif: p.motif, resume: resume(p.contenu) }));
  const a = await lire('sauvegarde_avant_accueil_beta'); // ancien point de restauration (15/12), jamais relu avant le lot 1B
  if (estObjet(a) && significatif(a)) out.unshift({ id: 'avant_accueil', le: a.date, motif: 'avant le nouvel accueil', resume: resume(ancienPoint(a)) });
  return out; }
function ancienPoint(a) { const idb = {}; for (const k of CLES) if (a[k] != null) idb[k] = a[k]; const ls = {};
  for (const k of ['quest_moteur', 'quest_quetes_ok']) if (a.local && typeof a.local[k] === 'string') ls[k] = a.local[k]; return { idb, ls }; }
async function pointContenu(id) { if (id === 'avant_accueil') { const a = await lire('sauvegarde_avant_accueil_beta'); return estObjet(a) ? ancienPoint(a) : null; }
  const L = (await lire(K.points)) || []; const p = (Array.isArray(L) ? L : []).find(x => x.id === id); return p ? p.contenu : null; }

// File du classement : après une restauration, elle est RETENUE. Rien n'est renvoyé sans décision du joueur.
function fusionAttente(a, b) { const out = []; for (const p of [].concat(Array.isArray(a) ? a : [], Array.isArray(b) ? b : [])) { if (!estObjet(p) || p.exo == null) continue;
  const i = out.findIndex(x => x.exo === p.exo); if (i < 0) out.push(p); else if (p.kg * (1 + p.reps / 30) > out[i].kg * (1 + out[i].reps / 30)) out[i] = p; } return out; }
function retenir(deLaSauvegarde) { const r = fusionAttente(fusionAttente(lsJson(K.retenue, []), lsJson(K.attente, [])), deLaSauvegarde);
  const ok = lsSet(K.retenue, JSON.stringify(r)) && lsSet(K.attente, '[]'); return { n: r.length, ok }; }
const retenirAttente = deLaSauvegarde => retenir(deLaSauvegarde).n;
const attenteRetenue = () => { const r = lsJson(K.retenue, []); return Array.isArray(r) ? r : []; };
function attenteLiberer() { const r = attenteRetenue(), t = JSON.stringify(fusionAttente(lsJson(K.attente, []), r));
  if (!lsSet(K.attente, t) || lsGet(K.attente) !== t) return -1;   // clôture, correction 1 : la file retenue n'est retirée que si la file du classement a bien été écrite
  lsDel(K.retenue); return r.length; }
function attenteAbandonner() { const n = attenteRetenue().length; lsDel(K.retenue); return n; }

/* appliquer(contenu, {id, motif, origine}) : remplace l'état du joueur par un contenu DÉJÀ VALIDÉ.
 * 1. point de restauration de l'état actuel + copie du contenu entrant (une transaction IndexedDB) ;
 * 2. marqueur « en cours » ; 3. localStorage ; 4. IndexedDB (une transaction, qui retire aussi la copie entrante) ; 5. fin.
 * CHAQUE écriture est vérifiée. Si l'une échoue avant la fin, ce qui a déjà été écrit est remis comme avant, la copie entrante et le
 * marqueur sont retirés, et l'erreur dit « Rien n'a été modifié » seulement si c'est vrai. Une COUPURE après 2 est reprise au
 * démarrage suivant par finirRestauration().
 * origine = 'fichier' : le contenu vient d'un fichier importé. Ses performances ne sont jamais transmises au classement : la file du
 * fichier n'est pas reprise, et ses séances (et les séries déjà validées de sa séance en cours) sont marquées « importe ». */
async function appliquer(contenu, o) { o = o || {};
  if (!db) throw new Error('Le stockage principal du téléphone ne répond pas : restauration impossible pour l\'instant. Rien n\'a été modifié.');
  const avant = await instantane(), L = (await lire(K.points)) || [];
  const pts = significatif(avant.idb) ? (Array.isArray(L) ? L : []).concat([{ id: idUnique(), le: Date.now(), motif: o.motif || 'avant restauration', contenu: avant }]).slice(-MAX_POINTS) : L;
  const entrante = { id: o.id || idUnique(), le: Date.now(), origine: o.origine === 'fichier' ? 'fichier' : 'interne', contenu: copie(contenu) };
  const ok = await lot({ [K.points]: pts, [K.entrante]: entrante }, { sansSecours: true });
  if (!ok) throw new Error('Le téléphone a refusé l\'écriture du point de restauration. Rien n\'a été modifié.');
  const abandon = async () => { lsDel(K.enCours); await ecrire(K.entrante, null, { sansSecours: true }); };   // sans marqueur, une copie entrante restante est de toute façon abandonnée au démarrage
  if (!lsSet(K.enCours, JSON.stringify({ id: entrante.id, le: Date.now() }))) { await abandon(); throw new Error('Le téléphone a refusé d\'écrire (stockage local plein ou indisponible). Rien n\'a été modifié.'); }
  const defaire = []; // remet localStorage comme avant
  try { await finirRestauration(entrante, defaire); }
  catch (e) { let remis = true; for (const f of defaire) remis = f() && remis; await abandon();
    throw new Error(remis ? 'Le téléphone a refusé l\'écriture : la restauration est annulée. Rien n\'a été modifié.' : 'Le téléphone a refusé l\'écriture et la restauration est restée incomplète. Tes données d\'avant sont dans les points de restauration (Mon âme, Sauvegarde sur ce téléphone).'); }
  return entrante.id; }
function marquerImport(idb, id) { if (Array.isArray(idb.seances)) for (const se of idb.seances) if (estObjet(se) && !se.importe) se.importe = id;
  const a = idb.active; if (estObjet(a) && Array.isArray(a.items)) for (const it of a.items) if (estObjet(it) && Array.isArray(it.sets)) for (const x of it.sets) if (estObjet(x) && x.done && !x.importe) x.importe = id; }
// defaire (facultatif) : reçoit de quoi remettre localStorage comme avant si une écriture échoue. Lève une erreur au premier échec.
async function finirRestauration(entrante, defaire) { const c = entrante.contenu, ls = c.ls || {}, fichier = entrante.origine !== 'interne';   // arbitrage final 7 : dans le doute (origine absente ou inconnue), la copie est traitée comme un fichier importé
  const CL = ['quest_moteur', 'quest_quetes_ok', 'quest_fin_seances'], touchees = CL.concat([K.retenue, K.attente, 'quest_quetes_en_cours']), avant = {};
  for (const k of touchees) avant[k] = lsGet(k);
  if (defaire) defaire.push(() => { let ok = true; for (const k of touchees) { if (lsGet(k) === avant[k]) continue;   // déjà comme avant : rien à réécrire
    if (avant[k] == null) lsDel(k); else ok = lsSet(k, avant[k]) && ok; } return ok; });
  for (const k of CL) { if (typeof ls[k] === 'string') { if (!lsSet(k, ls[k])) throw new Error('écriture locale refusée (' + k + ')'); } else lsDel(k); }
  journalRemplace();
  // File du classement. Fichier importé : sa file n'est PAS reprise (authenticité invérifiable). Ce qui attendait sur ce téléphone est retenu.
  let att = []; if (!fichier) { try { att = JSON.parse(ls.quest_attente || '[]'); } catch (e) {} }
  if (!retenir(att).ok) throw new Error('écriture locale refusée (file du classement)');
  lsDel('quest_quetes_en_cours');   // une intention de paiement de quête d'avant la restauration ne vaut plus
  const brut = copie(c.idb || {}); if (fichier) marquerImport(brut, entrante.id);
  const n = normaliser(brut, Date.now()), obj = {}; for (const k of CLES) obj[k] = n.etat[k] === undefined ? null : n.etat[k];
  // Quarantaine : celle du téléphone + celle qui arrive + ce que la lecture tolérante vient d'écarter. Rien n'en sort ; seul un élément
  // strictement identique à un autre (même date, même clé, même valeur : revenir deux fois au même point) n'est pas recopié.
  const quar = (await lire(K.quar)) || [], vus = new Set();
  obj[K.quar] = (Array.isArray(quar) ? quar : []).concat(Array.isArray((c.idb || {}).quarantaine) ? c.idb.quarantaine : [], n.quarantaine).filter(x => { const f = estObjet(x) && typeof x.cle === 'string' && x.cle.startsWith('fichier.');   // ce qu'un même fichier fait mettre de côté à chaque restauration ne diffère que par l'heure
      const e = f ? canonique([x.cle, x.raison, x.valeur]) : canonique(x); if (vus.has(e)) return false; vus.add(e); return true; });
  obj[K.entrante] = null; obj[K.meta] = { ...((await lire(K.meta)) || {}), format: FORMAT, maj: Date.now() };
  const ok = await lot(obj, { sansSecours: true }); if (!ok) throw new Error('Le téléphone a refusé l\'écriture. Tes données d\'avant sont dans les points de restauration.');
  const R = lsJson(K.restaurations, []); (Array.isArray(R) ? R : []).push({ id: entrante.id, le: Date.now() }); lsSet(K.restaurations, JSON.stringify((Array.isArray(R) ? R : []).slice(-30)));
  lsDel(K.enCours); if (db && significatif(n.etat)) lsSet(K.vu, '1'); }

/* ====================== DÉMARRAGE : reprise, secours (C17), format (C1) ====================== */
/* charger() rend { etat, avis:[], conflit|null, indisponible:boolean, format, recharger }. app.js garde ses valeurs par défaut pour les clés absentes.
 * recharger = vrai : des données de localStorage viennent d'être remises en place alors que le moteur du corps les avait déjà lues ;
 * app.js recharge la page une fois, pour que tout reparte du même état. */
async function charger() { const R = { etat: {}, avis: [], conflit: null, indisponible: false, format: FORMAT, recharger: false };
  const ok = await ouvrir();
  if (JOURNAL && !jMigrer()) R.avis.push('Le secours de l\'ancien format n\'a pas pu être converti (téléphone plein) : il est laissé tel quel, rien n\'est effacé.');
  const lotCoupe = await sousVerrouSecours(secoursLotInterrompu);   // audit B01 : un lot de secours coupé entre deux clés est défait avant toute lecture
  if (lotCoupe) R.avis.push(lotCoupe); else if (lotCoupe === false) R.avis.push('Une écriture interrompue n\'a pas pu être annulée (téléphone plein) : libère de la place puis rouvre Quest. Rien n\'est effacé.');
  if (!JOURNAL) { const rep = await sousVerrouSecours(() => jVersAncien(ok)); if (typeof rep === 'string') R.avis.push(rep); }   // retour de Web Locks : le journal d'une période sans verrou est repris avant toute lecture
  if (!ok) { // IndexedDB ne répond pas : l'app tourne sur le secours. Si IndexedDB contenait un profil, il faut le DIRE au joueur.
    // Lot 1C-0 (réserve R02) : le compteur du secours complet et les données sont lus ensemble, sous le verrou ; le compteur est relu après
    // les données et la lecture recommence s'il a changé (un onglet sans verrou ne peut pas glisser une écriture entre les deux).
    const compteur = () => genDe((lsJson(K.secours, null) || {}).g); let luSec = null;
    if (!JOURNAL) await sousVerrouSecours(async () => { for (let i = 0; i < 5 && !luSec; i++) { const g = compteur(), b = await lirePlusieurs(CLES); if (compteur() === g) { genSec = g; luSec = b; } } });
    if (!luSec) genSec = compteur();
    if (JOURNAL) { const V = jConsolider(jLire()); for (const [k, t] of Object.entries(V.tete)) jConnaitre(k, t.toutes); jCharge = true; if (V.neufs) R.avis.push(avisGarde(V.neufs)); }   // journal : consolidé, puis ce qui est lu est connu de cet onglet
    R.indisponible = lsGet(K.vu) === '1'; const brut = luSec || await lirePlusieurs(CLES), n = normaliser(brut);
    R.etat = n.etat; if (n.quarantaine.length) { // la donnée d'origine n'est réécrite que si sa copie a bien été mise de côté ; sinon elle reste en place, telle quelle
      if (JOURNAL ? jGarder(n.quarantaine) : lsSet('quest_quarantaine', JSON.stringify(quarLs().concat(n.quarantaine)))) { R.avis.push(avisQuarantaine(n.quarantaine)); const o = {}; for (const k of n.change) o[k] = n.etat[k] === undefined ? null : n.etat[k]; await sousVerrouSecours(() => secoursEcrire(o, null, { lu: true })); }
      else R.avis.push(n.quarantaine.length + ' donnée' + (n.quarantaine.length > 1 ? 's' : '') + ' illisible' + (n.quarantaine.length > 1 ? 's' : '') + ' : le téléphone n\'a plus de place pour les mettre de côté. Elles sont laissées à leur place, rien n\'est effacé.'); }
    return R; }
  // 1. restauration interrompue : on la termine avant de lire quoi que ce soit
  const marque = lsJson(K.enCours, null); let ent = await lire(K.entrante);
  if (ent && marque) { try { await finirRestauration(ent); R.recharger = true; lsSet('quest_avis_reprise', 'La restauration interrompue a été terminée.'); } catch (e) { R.avis.push('La restauration interrompue n\'a pas pu être terminée : ' + e.message); } }
  else if (ent && !marque) await ecrire(K.entrante, null);            // rien n'avait encore été appliqué : on abandonne la copie entrante
  else if (!ent && marque) { const L = lsJson(K.restaurations, []); if (Array.isArray(L) && !L.some(x => x.id === marque.id)) { L.push({ id: marque.id, le: Date.now() }); lsSet(K.restaurations, JSON.stringify(L.slice(-30))); } lsDel(K.enCours); }
  // 2. stockage de secours (C17)
  const lireTout = async () => { const r = await lirePlusieurs(CLES.concat([K.meta, K.quar, K.conflit, GEN])); genConnu = genDe(r[GEN]); return r; };   // l'état lu et sa génération : même transaction
  let brut = await lireTout();
  await sousVerrouSecours(async () => {   // arbitrages finaux : la récupération tient le verrou du secours ; un autre onglet ne peut pas y écrire au milieu
  const illis = [], EJ = JOURNAL ? jLire() : null, VJ = JOURNAL ? jVue(EJ) : null, sec = secoursLire(illis), vus = {}; for (const k of CLES) vus[k] = lsGet('quest_' + k);
  let gardeOk = true;
  if (JOURNAL && VJ.garde.length) { const quar = Array.isArray(brut[K.quar]) ? brut[K.quar] : [], dej = new Set(quar.map(x => x && x.id).filter(Boolean)), aj = VJ.garde.filter(g => !dej.has(g.id));   // journal : ce qui était gardé passe dans IndexedDB AVANT toute suppression
    const neufs = aj.filter(g => !g.annonce).length, ajm = aj.map(g => ({ ...g, annonce: 1 }));
    gardeOk = !aj.length || await ecrire(K.quar, quar.concat(ajm), { sansSecours: true }); if (gardeOk && aj.length) { brut[K.quar] = quar.concat(ajm); if (neufs) R.avis.push(avisGarde(neufs)); } }
  const secoursEffacerLu = () => { if (!JOURNAL) return secoursEffacer(vus); if (!gardeOk) return;
    const reste = {}; for (const [k, t] of Object.entries(VJ.tete)) if (!CLES.includes(k) && VJ.val[k] != null) reste[k] = { v: VJ.val[k], s: t.s, le: t.le, u: t.toutes };   // clés hors données du joueur : reportées telles quelles
    if (Object.keys(reste).length && !jPoser({ r: reste, c: 1 })) return; for (const x of EJ) if (x.e) jSuppr(x); };
  if (illis.length) { const quar = Array.isArray(brut[K.quar]) ? brut[K.quar] : []; if (await ecrire(K.quar, quar.concat(illis), { sansSecours: true })) { for (const x of illis) lsDel('quest_' + x.cle.slice(8)); R.avis.push(avisQuarantaine(illis)); brut[K.quar] = quar.concat(illis); } }
  if (JOURNAL && !Object.keys(sec).length && EJ.some(x => x.e)) secoursEffacerLu();   // journal sans donnée du joueur (retraits, gardes déjà reportées) : rangé
  if (Object.keys(sec).length) { const metaSec = JOURNAL ? { mode: Object.keys(sec).every(k => typeof VJ.b[k] === 'string') ? 'partiel' : 'complet', bases: VJ.b } : (lsJson(K.secours, null) || {}), mode = metaSec.mode || 'complet', idbEtat = {}; for (const k of CLES) idbEtat[k] = brut[k];
    // Deux états différents : on garde les deux et le joueur décidera. partiel = seules quelques clés diffèrent, les autres restent celles d'IndexedDB.
    const garderLesDeux = async (donnees, partiel) => { const anciens = brut[K.conflit], av = partiel ? null : lsJson(K.avantPanne, null), c = { le: Date.now(), donnees };
      if (partiel) c.partiel = true;
      if (estObjet(av)) c.ls = lsMonde();      // localStorage tel que l'a laissé la période de panne : il voyage avec les données gardées à part
      const entier = partiel ? { ...idbEtat, ...donnees } : donnees; for (const k of Object.keys(entier)) if (entier[k] === undefined) delete entier[k];
      const garde = anciens ? !!(await pointCreer('données de secours (second conflit)', { idb: entier, ls: c.ls || (partiel ? lsMonde() : {}) })) : await ecrire(K.conflit, c, { sansSecours: true });
      if (garde) { secoursEffacerLu(); if (estObjet(av)) { lsMondeRemettre(av); R.recharger = true; } } };
    if (mode === 'partiel') { // IndexedDB répondait, quelques écritures ont été rattrapées dans le secours.
      // On NE PRÉSUME PAS qu'elles sont les plus récentes : une clé du secours n'est reprise que si IndexedDB contient encore la valeur
      // qu'il avait quand l'écriture a échoué (même empreinte). Si IndexedDB a changé depuis (autre onglet, restauration), ou si
      // cette valeur d'origine est inconnue, les deux versions sont gardées et le joueur choisit.
      const bases = estObjet(metaSec.bases) ? metaSec.bases : {}, diff = Object.keys(sec).filter(k => !egal(sec[k], idbEtat[k]));
      const sures = diff.filter(k => typeof bases[k] === 'string' && bases[k] !== '?' && bases[k] === court(idbEtat[k]));
      if (!diff.length) secoursEffacerLu();                                   // identiques : rien à récupérer
      else if (sures.length === diff.length) { const o = {}; for (const k of diff) o[k] = sec[k];
        if (await lot(o, { sansSecours: true })) { secoursEffacerLu(); R.avis.push('Des données mises à l\'abri pendant une panne d\'écriture ont été récupérées.'); } }
      else { const d = {}; for (const k of diff) d[k] = sec[k]; await garderLesDeux(d, true); } }
    else if (CLES.every(k => sec[k] === undefined || egal(sec[k], idbEtat[k]))) { secoursEffacerLu(); lsDel(K.avantPanne); }   // identiques : rien à récupérer
    else if (!significatif(sec)) { const quar = Array.isArray(brut[K.quar]) ? brut[K.quar] : []; if (await ecrire(K.quar, quar.concat([{ le: Date.now(), cle: 'secours', raison: 'stockage de secours sans contenu significatif, mis de côté', valeur: sec }]), { sansSecours: true })) secoursEffacerLu(); }
    else if (!significatif(idbEtat)) { // IndexedDB est vide : adoption sans conflit, en une transaction, puis vérification avant nettoyage
      if (await lot(sec, { sansSecours: true })) { const relu = await lirePlusieurs(CLES); if (Object.keys(sec).every(k => egal(relu[k], sec[k]))) { secoursEffacerLu(); lsDel(K.avantPanne); R.avis.push('Tes données gardées en secours ont été récupérées.'); } } }
    else await garderLesDeux(sec, false);
    brut = await lireTout(); }
  if (JOURNAL) jCharge = true;
  });
  if (brut[K.conflit] && estObjet(brut[K.conflit].donnees)) { const a = {}, d = brut[K.conflit].donnees; for (const k of CLES) a[k] = brut[k];
    const b = brut[K.conflit].partiel ? { ...a, ...d } : d;   // conflit partiel : les clés qui ne diffèrent pas sont celles d'aujourd'hui
    R.conflit = { le: brut[K.conflit].le, partiel: !!brut[K.conflit].partiel, actuel: resume({ idb: a, ls: {} }), secours: resume({ idb: b, ls: {} }) }; }
  // 3. format et lecture tolérante (C1)
  const meta = estObjet(brut[K.meta]) ? brut[K.meta] : null, etatBrut = {}; for (const k of CLES) etatBrut[k] = brut[k];
  if (meta && Number.isInteger(meta.format) && meta.format > FORMAT) { R.format = meta.format; R.avis.push('Ces données viennent d\'une version plus récente de Quest. Mets l\'app à jour : en attendant, rien n\'est effacé.'); }
  const n = normaliser(etatBrut); R.etat = n.etat;
  const obj = {};
  if (n.quarantaine.length) { R.avis.push(avisQuarantaine(n.quarantaine)); obj[K.quar] = (Array.isArray(brut[K.quar]) ? brut[K.quar] : []).concat(n.quarantaine); for (const k of n.change) obj[k] = n.etat[k] === undefined ? null : n.etat[k]; }
  // A10 : passer à un nouveau format de données est une transition qui peut modifier les données : un point à jour est pris juste avant.
  // Audit B04 : la version de format n'est inscrite que si ce point existe (présence confirmée). Sinon la conversion est reportée au
  // démarrage suivant et le joueur est prévenu ; les données enregistrées ne sont pas converties.
  if (!meta || (Number.isInteger(meta.format) && meta.format < FORMAT)) { const pt = significatif(etatBrut) ? await pointObligatoire('avant le format ' + FORMAT + ' des données') : { ok: true };
    if (pt.ok) obj[K.meta] = { ...(meta || {}), format: FORMAT, cree: (meta && meta.cree) || Date.now(), maj: Date.now() };
    else R.avis.push('Le point de restauration d\'avant la mise à jour du format des données n\'a pas pu être créé (téléphone plein ?) : cette mise à jour est reportée au prochain démarrage.'); }
  if (Object.keys(obj).length) await lot(obj);
  if (significatif(n.etat)) lsSet(K.vu, '1');
  const reprise = lsGet('quest_avis_reprise'); if (reprise && !R.recharger) { R.avis.push(reprise); lsDel('quest_avis_reprise'); }
  return R; }
function avisQuarantaine(Q) { return Q.length + ' donnée' + (Q.length > 1 ? 's' : '') + ' illisible' + (Q.length > 1 ? 's ont été mises' : ' a été mise') + ' de côté sans être effacée' + (Q.length > 1 ? 's' : '') + ' (Mon âme, Sauvegarde sur ce téléphone).'; }
// Résolution explicite d'un conflit de secours (C17). choix = 'actuel' | 'secours'. L'état écarté devient un point de restauration.
async function conflitResoudre(choix) { const c = await lire(K.conflit); if (!c || !estObjet(c.donnees)) return false;
  if (choix === 'secours') { const cont = await instantane(); for (const k of CLES) { if (c.donnees[k] !== undefined) cont.idb[k] = c.donnees[k]; else if (!c.partiel) delete cont.idb[k]; }   // conflit partiel : les autres clés restent celles d'aujourd'hui
    if (estObjet(c.ls)) cont.ls = c.ls;
    await appliquer(cont, { motif: 'données actuelles, avant reprise du secours', id: 'secours_' + c.le }); await ecrire(K.conflit, null, { sansSecours: true }); return true; }
  let ecarte = { idb: c.donnees, ls: estObjet(c.ls) ? c.ls : {} };
  if (c.partiel) { ecarte = await instantane(); for (const k of CLES) if (c.donnees[k] !== undefined) ecarte.idb[k] = c.donnees[k]; }   // un point de restauration doit être un état entier
  const L = (await lire(K.points)) || []; const pts = (Array.isArray(L) ? L : []).concat([{ id: idUnique(), le: Date.now(), motif: 'données de secours écartées', contenu: ecarte }]).slice(-MAX_POINTS);
  return await lot({ [K.points]: pts, [K.conflit]: null }, { sansSecours: true }); }

window.QuestDonnees = { FORMAT, CLES, CLES_LS, MAX_OCTETS, stockage, charger, normaliser, mettreDeCote, significatif, canonique, egal, assainir, court,
  instantane, empreinte, fabriquer, valider, resume, appliquer, pointCreer, pointAvantTransition, pointObligatoire, pointsLister, pointContenu, quarantaineVider,
  retenirAttente, attenteRetenue, attenteLiberer, attenteAbandonner, conflitResoudre, secoursLire, panneDebut,
  quarantaine: async () => { const q = db ? await lire(K.quar) : null; return (Array.isArray(q) ? q : []).concat(quarLs()); } };   // 20/12 : sans IndexedDB, lire(K.quar) relisait quest_quarantaine, déjà dans quarLs() : chaque donnée était comptée deux fois
})();
