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
// JSON à clés triées : deux contenus égaux donnent toujours le même texte, quel que soit l'ordre d'écriture
function canonique(x) {
  if (x === null || typeof x !== 'object') return JSON.stringify(x === undefined ? null : x);
  if (Array.isArray(x)) return '[' + x.map(canonique).join(',') + ']';
  return '{' + Object.keys(x).filter(k => x[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canonique(x[k])).join(',') + '}';
}
const egal = (a, b) => canonique(a) === canonique(b);

/* ====================== STOCKAGE ====================== */
let db = null; const mem = {};
// Génération (voir l'en-tête). genConnu = null tant que l'état n'a pas été lu au démarrage : les écritures du démarrage l'adoptent.
const GEN = 'gen', GEN_LS = 'quest_gen', MOTEUR_LS = 'quest_moteur';
let genConnu = null, perime = false, surPerime = null, occupe = 0, perimeEnAttente = null;
const genDe = v => (Number.isInteger(v) && v >= 0 ? v : 0);
function devenirPerime(motif) { perime = true; if (occupe > 0) { perimeEnAttente = perimeEnAttente || motif; return; } if (surPerime) { try { surPerime(motif); } catch (e) { console.error(e); } } }
// Une opération en plusieurs étapes (fin de séance) se déclare occupée : le rechargement d'un onglet périmé attend qu'elle ait fini.
function occuper(n) { occupe = Math.max(0, occupe + n); if (!occupe && perimeEnAttente) { const m = perimeEnAttente; perimeEnAttente = null; devenirPerime(m); } }
const genEcrite = g => { if (genConnu == null || g > genConnu) genConnu = g; lsSet(GEN_LS, String(g)); };
// Générations que CET onglet est en train d'écrire (transactions lancées, pas encore confirmées) : elles ne le rendent pas périmé.
const miennes = new Set(), aMoi = g => genConnu == null || g === genConnu || miennes.has(g);
const jEcris = g => { miennes.add(g); if (miennes.size > 64) miennes.delete(miennes.values().next().value); };
try { window.addEventListener('storage', e => { if (e.storageArea !== localStorage) return;
  if (e.key === GEN_LS && e.newValue != null && genConnu != null && !aMoi(+e.newValue)) devenirPerime('données');
  else if (e.key === MOTEUR_LS && e.newValue !== moteurAuChargement) devenirPerime('journal du corps'); }); } catch (e) {}
const moteurAuChargement = lsGet(MOTEUR_LS);   // ce que le moteur du corps de cet onglet a lu : un avis tardif pour cette même valeur ne rend pas l'onglet périmé
const ouvrir = () => new Promise(res => { try { const r = indexedDB.open('quest', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => { db = r.result; res(true); }; r.onerror = () => res(false); r.onblocked = () => res(false); } catch (e) { res(false); } });
// SECOURS : écrit dans localStorage ce qu'IndexedDB n'a pas pris. « partiel » = IndexedDB répondait mais cette écriture a échoué.
function secoursEcrire(obj) { const mode = db ? 'partiel' : 'complet'; let ok = true;
  for (const k of Object.keys(obj)) ok = lsSet('quest_' + k, JSON.stringify(obj[k] === undefined ? null : obj[k])) && ok;
  const m = lsJson(K.secours, null); if (!m || (m.mode === 'partiel' && mode === 'complet')) lsSet(K.secours, JSON.stringify({ mode, le: Date.now() }));
  return ok; }
const lire = k => new Promise(res => { if (db) { try { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(mem[k]); return; } catch (e) {} }
  try { const v = localStorage.getItem('quest_' + k); res(v ? JSON.parse(v) : mem[k]); } catch (e) { res(mem[k]); } });
// Écrit une ou plusieurs clés EN ENTIER. Dans IndexedDB : UNE transaction (tout ou rien), qui vérifie d'abord que cet onglet est à jour.
// Rend une promesse : true si IndexedDB a tout pris. Onglet périmé : rien n'est écrit (ni ici ni dans le secours) et l'onglet se recharge.
function lot(obj, o) { const sansSecours = o && o.sansSecours;   // sansSecours : en cas d'échec, ne rien écrire ailleurs (copies techniques volumineuses)
  for (const k of Object.keys(obj)) mem[k] = obj[k];
  if (db) { try { const tx = db.transaction('kv', 'readwrite'), st = tx.objectStore('kv'); let g = null, refus = false;
    const q = st.get(GEN); q.onsuccess = () => { g = genDe(q.result);
      if (!aMoi(g)) { refus = true; try { tx.abort(); } catch (e) {} return; }
      for (const k of Object.keys(obj)) st.put(obj[k] === undefined ? null : obj[k], k); st.put(g + 1, GEN); jEcris(g + 1); };
    return new Promise(res => { tx.oncomplete = () => { genEcrite(g + 1);
      for (const k of Object.keys(obj)) if (lsGet('quest_' + k) != null && ((lsJson(K.secours, null) || {}).mode === 'partiel')) lsDel('quest_' + k);
      if (estObjet(obj.profil) && obj.profil.onboard) lsSet(K.vu, '1'); res(true); };
      tx.onabort = () => { if (refus) { devenirPerime('données'); return res(false); } miennes.delete(g + 1); if (!sansSecours) secoursEcrire(obj); res(false); }; }); } catch (e) {} }
  if (!sansSecours) secoursEcrire(obj); return Promise.resolve(false);
}
const ecrire = (k, v, o) => lot({ [k]: v }, o);
/* modifier(cles, fn) : UNE transaction. Lit les valeurs ENREGISTRÉES de ces clés, appelle fn(lu), qui rend { clé: nouvelle valeur } ou
 * null (ne rien écrire), puis écrit. Le résultat ne dépend pas de la mémoire de l'onglet : c'est ce qui est enregistré qui est modifié.
 * Rend { ok, lu, ecrit, perime, secours }. perime = un autre onglet avait écrit depuis le chargement de celui-ci : la modification est
 * faite quand même (elle part de l'état enregistré), puis l'onglet se recharge. secours = IndexedDB a refusé l'écriture (C17). */
function modifier(cles, fn) {
  const appliquer = lu => { let w = null; try { w = fn(lu); } catch (e) { console.error(e); w = null; } return estObjet(w) && Object.keys(w).length ? w : null; };
  if (db) { try { const tx = db.transaction('kv', 'readwrite'), st = tx.objectStore('kv'), lu = {}; let g = null, w = null, vieux = false, n = cles.length + 1;
    const suite = () => { if (--n) return; vieux = !aMoi(g); w = appliquer(lu);
      if (w) { for (const k of Object.keys(w)) st.put(w[k] === undefined ? null : w[k], k); st.put(g + 1, GEN); if (!vieux) jEcris(g + 1); } };
    const qg = st.get(GEN); qg.onsuccess = () => { g = genDe(qg.result); suite(); };
    for (const k of cles) { const q = st.get(k); q.onsuccess = () => { lu[k] = q.result; suite(); }; }
    return new Promise(res => { tx.oncomplete = () => { if (w) { for (const k of Object.keys(w)) mem[k] = w[k]; if (vieux) lsSet(GEN_LS, String(g + 1)); else genEcrite(g + 1); }
        if (vieux) devenirPerime('données'); res({ ok: !!w, lu, ecrit: w, perime: vieux }); };
      tx.onabort = () => { miennes.delete(g + 1); if (w) secoursEcrire(w); res({ ok: !!w, lu, ecrit: w, perime: vieux, secours: true }); }; }); } catch (e) {} }
  const lu = {}; for (const k of cles) { try { const s = localStorage.getItem('quest_' + k); lu[k] = s ? JSON.parse(s) : copie(mem[k]); } catch (e) { lu[k] = copie(mem[k]); } }
  const w = appliquer(lu); if (w) { for (const k of Object.keys(w)) mem[k] = w[k]; secoursEcrire(w); } return Promise.resolve({ ok: !!w, lu, ecrit: w, perime: false });
}
// L'onglet est-il à jour ? Compare la génération enregistrée à celle que cet onglet connaît (lecture seule).
function aJour() { if (!db || genConnu == null) return Promise.resolve(!perime); return lire(GEN).then(g => { if (!aMoi(genDe(g))) { devenirPerime('données'); return false; } return !perime; }); }
function lirePlusieurs(cles) { if (db) { try { const tx = db.transaction('kv'), st = tx.objectStore('kv'), out = {};
  for (const k of cles) { const q = st.get(k); q.onsuccess = () => { out[k] = q.result; }; }
  return new Promise(res => { tx.oncomplete = () => res(out); tx.onabort = () => res(out); }); } catch (e) {} }
  const out = {}; for (const k of cles) { try { const v = localStorage.getItem('quest_' + k); out[k] = v ? JSON.parse(v) : mem[k]; } catch (e) { out[k] = mem[k]; } } return Promise.resolve(out); }
function effacer(cles) { for (const k of cles) delete mem[k];
  if (db) { try { const tx = db.transaction('kv', 'readwrite'), st = tx.objectStore('kv'); let g = null, refus = false;
    const q = st.get(GEN); q.onsuccess = () => { g = genDe(q.result); if (!aMoi(g)) { refus = true; try { tx.abort(); } catch (e) {} return; } for (const k of cles) st.delete(k); st.put(g + 1, GEN); jEcris(g + 1); };
    return new Promise(res => { tx.oncomplete = () => { genEcrite(g + 1); res(true); }; tx.onabort = () => { if (refus) devenirPerime('données'); else miennes.delete(g + 1); res(false); }; }); } catch (e) {} }
  for (const k of cles) lsDel('quest_' + k); return Promise.resolve(false); }
// Lecture du secours présent dans localStorage (sans rien modifier)
function secoursLire(illisibles) { const out = {}; for (const k of CLES) { const s = lsGet('quest_' + k); if (s == null) continue; try { out[k] = JSON.parse(s); } catch (e) { if (illisibles) illisibles.push({ le: Date.now(), cle: 'secours.' + k, raison: 'donnée de secours illisible, gardée telle quelle', valeur: s }); } } return out; }
// Les données de localStorage (journal du corps, garde-fou des quêtes, registre, file) sont communes aux deux « mondes ».
// Quand le joueur continue pendant une panne d'IndexedDB, on garde donc d'abord celles du monde d'origine, pour les lui rendre au retour.
function panneDebut() { if (lsGet(K.avantPanne) != null) return; const o = {}; for (const k of CLES_LS) { const v = lsGet(k); if (v != null) o[k] = v; } lsSet(K.avantPanne, JSON.stringify(o)); }
function lsMonde() { const o = {}; for (const k of CLES_LS) { const v = lsGet(k); if (v != null) o[k] = v; } return o; }
function lsMondeRemettre(av) { for (const k of CLES_LS) { if (typeof av[k] === 'string') lsSet(k, av[k]); else lsDel(k); } lsDel(K.avantPanne); }
function secoursEffacer() { for (const k of CLES) lsDel('quest_' + k); lsDel(K.secours); }
const stockage = { open: ouvrir, get: lire, set: ecrire, lot, modifier, lirePlusieurs, effacer, aJour, occuper, get idb() { return !!db; }, get perime() { return perime; },
  surPerime(f) { surPerime = f; if (perime && !occupe) devenirPerime('données'); } };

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

// Met une donnée de côté sans l'effacer (quarantaine). Sans IndexedDB : petite liste de secours dans localStorage.
async function mettreDeCote(cle, raison, valeur) { const x = { le: Date.now(), cle, raison, valeur: copie(valeur) };
  if (db) { const q = await lire(K.quar); return ecrire(K.quar, (Array.isArray(q) ? q : []).concat([x]).slice(-200), { sansSecours: true }); }
  return lsSet('quest_quarantaine', JSON.stringify(lsJson('quest_quarantaine', []).concat([x]).slice(-50))); }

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
      const idb = {}; for (const k of ['profil', 'seances', 'modeles', 'courses', 'plan']) if (p[k] != null) idb[k] = p[k];
      const ls = {}; if (typeof p.moteur === 'string') ls.quest_moteur = p.moteur; if (typeof p.quetesOk === 'string') ls.quest_quetes_ok = p.quetesOk;
      p = { type: 'quest-sauvegarde', format: 1, app: '', le: fini(p.le) ? p.le : null, id: 'export1_' + (fini(p.le) ? p.le : 0), proprietaire: (p.compte && p.compte.id) || null, contenu: { idb, ls }, empreinte: null };
      R.alertes.push('Export de données personnelles (ancien format) : pas de contrôle d\'intégrité, et ni la séance en cours ni la file du classement n\'y figurent.');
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
    try { JSON.parse(c.ls[k]); } catch (e) { return err('Sauvegarde illisible : ' + k + ' est abîmé.'); } }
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
async function pointCreer(motif, contenu) { const c = contenu || await instantane(); if (!significatif(c.idb)) return null;
  const L = (await lire(K.points)) || [], pt = { id: idUnique(), le: Date.now(), motif, contenu: c };
  const liste = (Array.isArray(L) ? L : []).concat([pt]).slice(-MAX_POINTS); return (await ecrire(K.points, liste, { sansSecours: true })) ? pt.id : null; }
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
function retenirAttente(deLaSauvegarde) { const r = fusionAttente(fusionAttente(lsJson(K.retenue, []), lsJson(K.attente, [])), deLaSauvegarde);
  lsSet(K.retenue, JSON.stringify(r)); lsSet(K.attente, '[]'); return r.length; }
const attenteRetenue = () => { const r = lsJson(K.retenue, []); return Array.isArray(r) ? r : []; };
function attenteLiberer() { const r = attenteRetenue(); lsSet(K.attente, JSON.stringify(fusionAttente(lsJson(K.attente, []), r))); lsDel(K.retenue); return r.length; }
function attenteAbandonner() { const n = attenteRetenue().length; lsDel(K.retenue); return n; }

/* appliquer(contenu, {id, motif}) : remplace l'état du joueur par un contenu DÉJÀ VALIDÉ.
 * 1. point de restauration de l'état actuel + copie du contenu entrant (une transaction IndexedDB) ;
 * 2. marqueur « en cours » ; 3. localStorage ; 4. IndexedDB (une transaction, qui retire aussi la copie entrante) ; 5. fin.
 * Une coupure après 2 est reprise au démarrage suivant par finirRestauration(). */
async function appliquer(contenu, o) { o = o || {};
  if (!db) throw new Error('Le stockage principal du téléphone ne répond pas : restauration impossible pour l\'instant. Rien n\'a été modifié.');
  const avant = await instantane(), L = (await lire(K.points)) || [];
  const pts = significatif(avant.idb) ? (Array.isArray(L) ? L : []).concat([{ id: idUnique(), le: Date.now(), motif: o.motif || 'avant restauration', contenu: avant }]).slice(-MAX_POINTS) : L;
  const entrante = { id: o.id || idUnique(), le: Date.now(), contenu: copie(contenu) };
  const ok = await lot({ [K.points]: pts, [K.entrante]: entrante }, { sansSecours: true });
  if (!ok) throw new Error('Le téléphone a refusé l\'écriture du point de restauration. Rien n\'a été modifié.');
  lsSet(K.enCours, JSON.stringify({ id: entrante.id, le: Date.now() }));
  await finirRestauration(entrante); return entrante.id; }
async function finirRestauration(entrante) { const c = entrante.contenu, ls = c.ls || {};
  for (const k of ['quest_moteur', 'quest_quetes_ok', 'quest_fin_seances']) { if (typeof ls[k] === 'string') lsSet(k, ls[k]); else lsDel(k); }
  let att = []; try { att = JSON.parse(ls.quest_attente || '[]'); } catch (e) {} retenirAttente(att);
  lsDel('quest_quetes_en_cours');   // une intention de paiement de quête d'avant la restauration ne vaut plus
  const n = normaliser(copie(c.idb || {}), Date.now()), obj = {}; for (const k of CLES) obj[k] = n.etat[k] === undefined ? null : n.etat[k];
  const quar = (await lire(K.quar)) || []; obj[K.quar] = (Array.isArray(quar) ? quar : []).concat(Array.isArray((c.idb || {}).quarantaine) ? c.idb.quarantaine : [], n.quarantaine).slice(-200);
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
  if (!ok) { // IndexedDB ne répond pas : l'app tourne sur le secours. Si IndexedDB contenait un profil, il faut le DIRE au joueur.
    R.indisponible = lsGet(K.vu) === '1'; const brut = await lirePlusieurs(CLES), n = normaliser(brut);
    R.etat = n.etat; if (n.quarantaine.length) { R.avis.push(avisQuarantaine(n.quarantaine)); lsSet('quest_quarantaine', JSON.stringify(lsJson('quest_quarantaine', []).concat(n.quarantaine).slice(-50))); const o = {}; for (const k of n.change) o[k] = n.etat[k] === undefined ? null : n.etat[k]; secoursEcrire(o); }
    return R; }
  // 1. restauration interrompue : on la termine avant de lire quoi que ce soit
  const marque = lsJson(K.enCours, null); let ent = await lire(K.entrante);
  if (ent && marque) { try { await finirRestauration(ent); R.recharger = true; lsSet('quest_avis_reprise', 'La restauration interrompue a été terminée.'); } catch (e) { R.avis.push('La restauration interrompue n\'a pas pu être terminée : ' + e.message); } }
  else if (ent && !marque) await ecrire(K.entrante, null);            // rien n'avait encore été appliqué : on abandonne la copie entrante
  else if (!ent && marque) { const L = lsJson(K.restaurations, []); if (Array.isArray(L) && !L.some(x => x.id === marque.id)) { L.push({ id: marque.id, le: Date.now() }); lsSet(K.restaurations, JSON.stringify(L.slice(-30))); } lsDel(K.enCours); }
  // 2. stockage de secours (C17)
  const lireTout = async () => { const r = await lirePlusieurs(CLES.concat([K.meta, K.quar, K.conflit, GEN])); genConnu = genDe(r[GEN]); return r; };   // l'état lu et sa génération : même transaction
  let brut = await lireTout();
  const illis = [], sec = secoursLire(illis);
  if (illis.length) { const quar = Array.isArray(brut[K.quar]) ? brut[K.quar] : []; if (await ecrire(K.quar, quar.concat(illis).slice(-200), { sansSecours: true })) { for (const x of illis) lsDel('quest_' + x.cle.slice(8)); R.avis.push(avisQuarantaine(illis)); brut[K.quar] = quar.concat(illis); } }
  if (Object.keys(sec).length) { const mode = (lsJson(K.secours, null) || {}).mode || 'complet', idbEtat = {}; for (const k of CLES) idbEtat[k] = brut[k];
    if (mode === 'partiel') { // IndexedDB répondait, quelques écritures ont été rattrapées dans le secours : ce sont les plus récentes
      if (await lot(sec, { sansSecours: true })) { secoursEffacer(); R.avis.push('Des données mises à l\'abri pendant une panne d\'écriture ont été récupérées.'); } }
    else if (CLES.every(k => sec[k] === undefined || egal(sec[k], idbEtat[k]))) { secoursEffacer(); lsDel(K.avantPanne); }   // identiques : rien à récupérer
    else if (!significatif(sec)) { const quar = Array.isArray(brut[K.quar]) ? brut[K.quar] : []; if (await ecrire(K.quar, quar.concat([{ le: Date.now(), cle: 'secours', raison: 'stockage de secours sans contenu significatif, mis de côté', valeur: sec }]).slice(-200), { sansSecours: true })) secoursEffacer(); }
    else if (!significatif(idbEtat)) { // IndexedDB est vide : adoption sans conflit, en une transaction, puis vérification avant nettoyage
      if (await lot(sec, { sansSecours: true })) { const relu = await lirePlusieurs(CLES); if (Object.keys(sec).every(k => egal(relu[k], sec[k]))) { secoursEffacer(); lsDel(K.avantPanne); R.avis.push('Tes données gardées en secours ont été récupérées.'); } } }
    else { // deux états différents : on garde les deux et le joueur décidera
      const anciens = brut[K.conflit], av = lsJson(K.avantPanne, null), c = { le: Date.now(), donnees: sec };
      if (estObjet(av)) c.ls = lsMonde();      // localStorage tel que l'a laissé la période de panne : il voyage avec les données gardées à part
      const garde = anciens ? !!(await pointCreer('données de secours (second conflit)', { idb: sec, ls: c.ls || {} })) : await ecrire(K.conflit, c, { sansSecours: true });
      if (garde) { secoursEffacer(); if (estObjet(av)) { lsMondeRemettre(av); R.recharger = true; } } }
    brut = await lireTout(); }
  if (brut[K.conflit] && estObjet(brut[K.conflit].donnees)) { const a = {}, b = brut[K.conflit].donnees; for (const k of CLES) a[k] = brut[k];
    R.conflit = { le: brut[K.conflit].le, actuel: resume({ idb: a, ls: {} }), secours: resume({ idb: b, ls: {} }) }; }
  // 3. format et lecture tolérante (C1)
  const meta = estObjet(brut[K.meta]) ? brut[K.meta] : null, etatBrut = {}; for (const k of CLES) etatBrut[k] = brut[k];
  if (meta && Number.isInteger(meta.format) && meta.format > FORMAT) { R.format = meta.format; R.avis.push('Ces données viennent d\'une version plus récente de Quest. Mets l\'app à jour : en attendant, rien n\'est effacé.'); }
  const n = normaliser(etatBrut); R.etat = n.etat;
  const obj = {};
  if (n.quarantaine.length) { R.avis.push(avisQuarantaine(n.quarantaine)); obj[K.quar] = (Array.isArray(brut[K.quar]) ? brut[K.quar] : []).concat(n.quarantaine).slice(-200); for (const k of n.change) obj[k] = n.etat[k] === undefined ? null : n.etat[k]; }
  if (!meta) { if (significatif(etatBrut)) await pointCreer('avant le format 2 des données'); obj[K.meta] = { format: FORMAT, cree: Date.now(), maj: Date.now() }; }
  if (Object.keys(obj).length) await lot(obj);
  if (significatif(n.etat)) lsSet(K.vu, '1');
  const reprise = lsGet('quest_avis_reprise'); if (reprise && !R.recharger) { R.avis.push(reprise); lsDel('quest_avis_reprise'); }
  return R; }
function avisQuarantaine(Q) { return Q.length + ' donnée' + (Q.length > 1 ? 's' : '') + ' illisible' + (Q.length > 1 ? 's ont été mises' : ' a été mise') + ' de côté sans être effacée' + (Q.length > 1 ? 's' : '') + ' (Mon âme, Sauvegarde sur ce téléphone).'; }
// Résolution explicite d'un conflit de secours (C17). choix = 'actuel' | 'secours'. L'état écarté devient un point de restauration.
async function conflitResoudre(choix) { const c = await lire(K.conflit); if (!c || !estObjet(c.donnees)) return false;
  if (choix === 'secours') { const cont = await instantane(); for (const k of CLES) { if (c.donnees[k] === undefined) delete cont.idb[k]; else cont.idb[k] = c.donnees[k]; }
    if (estObjet(c.ls)) cont.ls = c.ls;
    await appliquer(cont, { motif: 'données actuelles, avant reprise du secours', id: 'secours_' + c.le }); await ecrire(K.conflit, null, { sansSecours: true }); return true; }
  const L = (await lire(K.points)) || []; const pts = (Array.isArray(L) ? L : []).concat([{ id: idUnique(), le: Date.now(), motif: 'données de secours écartées', contenu: { idb: c.donnees, ls: estObjet(c.ls) ? c.ls : {} } }]).slice(-MAX_POINTS);
  return await lot({ [K.points]: pts, [K.conflit]: null }, { sansSecours: true }); }

window.QuestDonnees = { FORMAT, CLES, CLES_LS, MAX_OCTETS, stockage, charger, normaliser, mettreDeCote, significatif, canonique, egal,
  instantane, empreinte, fabriquer, valider, resume, appliquer, pointCreer, pointsLister, pointContenu,
  retenirAttente, attenteRetenue, attenteLiberer, attenteAbandonner, conflitResoudre, secoursLire, panneDebut,
  quarantaine: async () => { const q = await lire(K.quar); return Array.isArray(q) ? q : lsJson('quest_quarantaine', []); } };
})();
