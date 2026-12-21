/* Quest — CONTRÔLEUR DE SÉANCE (lot 1C, « fiabilité des séances »). Contrat : CONTRAT_ENTRAINEMENT_V1.md (dossier de livraison du lot 1C).
 * Le temps métier d'une série (décompte, effort, pause, repos) est tenu ICI, et seulement ici. L'interface et le rendu (fondu, futur
 * squelette de l'âme, AAE) lisent un instantané en lecture seule (contrat de rendu v1) ; ils ne valident rien et ne comptent rien.
 * Aucun stockage propre : la séance en cours reste S.active, écrite par la persistance du lot 1B (save('active') de app.js).
 * Aucune règle d'XP, de barème, de quête ou de formule physiologique n'est ici : app.js (finir) et moteur.js les gardent inchangées.
 *
 * DÉCISIONS DE KENNY (16/12) APPLIQUÉES : D01 repos à échéance absolue ; D02 guidé figé en arrière-plan ; D03 effort au temps prolongeable ;
 * D04 objectif et résultat séparés ; D05 confirmation ou correction ; D07 départ manuel ; D08 décompte réglable ; D09/D16 réglages de la
 * série suivante pendant le repos ; D11 passer un exercice ; D13/D14 structure gauche/droite (NON ACTIVÉE, liste vide) ; D15 protocoles
 * extensibles ; D17 correction avant clôture ; D18 contrat de rendu commun.
 * PROPOSITIONS TECHNIQUES (non décidées par Kenny, appliquées en attendant sa réponse) : pause du repos ; cycle incomplet recommencé sans
 * double compte ; décompte 0, 3, 5 ou 10 s ; effort au temps qui continue en arrière-plan, durée estimée à confirmer.
 *
 * COMMANDES : exec(nom, { sessionId, rev, op, ... }). sessionId = id de la séance en cours ; rev = révision attendue (A.rev) ; op =
 * identifiant d'opération (unique). Commande d'une autre séance, périmée (révision dépassée) ou rejouée (op déjà vue) : refusée, sans effet.
 * Les commandes passent l'une après l'autre (file). Une confirmation, une correction ou un retrait n'est annoncé qu'après l'écriture
 * confirmée par le stockage (IndexedDB ou secours) ; refusée par les deux, la série revient exactement à son état d'avant.
 *
 * HORLOGES : un segment d'effort actif se mesure à l'horloge monotone (performance.now) ; le repos à une échéance murale (Date.now)
 * persistée ; des points de reprise (dernier instant fiable) sont écrits aux transitions et toutes les 5 s pendant l'effort.
 * Un « trou » = plus de SEUIL_TROU_MS (2,5 s) sans battement, ou un désaccord de plus de 2,5 s entre horloge murale et monotone.
 *  - guidé : la série est figée au dernier cycle COMPLET observé et passe en pause ; aucun cycle n'est crédité pendant l'absence ;
 *  - au temps : le chrono continue (proposition technique), la partie non observée est ESTIMÉE et signalée à la confirmation ;
 *  - changement d'heure sans trou (l'horloge monotone a continué normalement) : seule l'horloge monotone compte, aucune durée négative.
 * Le temps écoulé depuis le dernier battement est CONSTATÉ avant chaque commande (constater) : arrêter, mettre en pause ou masquer juste
 * après une suspension donne le même résultat que si le battement était passé avant (audit du 21/12, ordre des rappels du navigateur).
 * Arrière-plan, au temps : l'intervalle entre le masquage et le retour (ou l'arrêt, la pause, la fermeture) est gardé tel quel (E.masque,
 * puis une interruption « arriere_plan ») et compté ESTIMÉ (incertainMs), que les battements aient continué ou non.
 */
(function (G) {
'use strict';
const VERSION_RENDU = 1, SCHEMA_SERIE = 1, SEUIL_TROU_MS = 2500, CK_MS = 5000, TICK_MS = 200, MAX_OPS = 64;
// Deux fenêtres : une page qui tient un effort écrit un point de reprise au moins toutes les CK_MS. Tant qu'elle donne signe de vie
// (moins de VIVANT_MS) et n'est pas finie (pagehide noté dans FINIES_LS), aucune autre page ne touche à cet effort.
const VIVANT_MS = 3 * CK_MS, FINIES_LS = 'quest_seance_pages_finies';
// Point de reprise (toutes les CK_MS pendant un effort) : écrit à part, dans POINT_LS, et non dans la séance. Il ne rend donc pas
// les autres onglets périmés (ils ne se rechargent pas toutes les 5 s) ; la séance enregistrée reste celle de la dernière transition.
// Relu à la reprise (même effort, même page, plus récent). Si cette clé ne peut pas être écrite, la séance entière est écrite comme avant.
const POINT_LS = 'quest_seance_point';
const DECOMPTES = [0, 3, 5, 10], DECOMPTE_DEFAUT = 3;
// D15 : protocoles connus. Les méthodes avancées sont RÉSERVÉES (nom retenu, aucune implémentation) : une série qui en porterait une
// est traitée comme un protocole classique (reps ou temps selon l'exercice), sans erreur et sans perte de données.
const PROTOCOLES = { reps: { mesure: 'reps' }, temps: { mesure: 'sec' } };
const RESERVES = ['circuit', 'superset', 'dropset', 'hiit', 'emom', 'amrap', 'pyramide'];
// D13 : exercices faits côté par côté. VIDE = structure gauche/droite prête mais NON ACTIVÉE (liste à valider par Kenny, arbitrage 1).
const UNILATERAUX = [];
const PAGE = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);   // identifie CE chargement de page : un segment d'une autre page = fermeture
let horloge = { mur: () => Date.now(), mono: () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) };
let ctx = null, minuteur = null, seq = 0, file = Promise.resolve();
const abonnes = new Set();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const fini = x => typeof x === 'number' && Number.isFinite(x);
const num = v => { if (v === '' || v == null) return null; const n = +String(v).replace(',', '.'); return Number.isFinite(n) ? n : null; };   // inconnu = null, jamais 0
const txt = v => v == null ? '' : String(v);
let debutPage = null;   // heure de la reprise de la séance par cette page (restaurer, au démarrage)
const journal = [];   // échecs et reprises (lisible par Quest.seance.journal(), et dans les essais)
const noter = (type, d) => { journal.push(Object.assign({ le: horloge.mur(), type }, d || {})); if (journal.length > 200) journal.shift(); };

/* ---------- séance et séries ---------- */
const A_ = () => (ctx && ctx.active ? ctx.active() : null);
const serieDe = (A, id) => { if (!A || !Array.isArray(A.items)) return null; for (let ii = 0; ii < A.items.length; ii++) { const it = A.items[ii]; if (!it || !Array.isArray(it.sets)) continue;
  const si = it.sets.findIndex(s => s && s.id === id); if (si >= 0) return { it, ii, s: it.sets[si], si }; } return null; };
const cibleDe = s => ({ reps: num(s.reps), kg: num(s.kg), sec: num(s.sec) });
const protocoleDe = (mode) => mode === 'temps' ? 'temps' : 'reps';
// Série au format 1C : champs AJOUTÉS, jamais retirés. Une série d'une ancienne version garde ses valeurs ; ce qu'on ne sait pas reste inconnu.
function preparerSerie(s, modeExo, neuve, idStable) {
  if (!s || typeof s !== 'object') return s;
  if (!s.id) s.id = idStable || 'se-' + uid();
  if (s.schemaVersion == null) s.schemaVersion = SCHEMA_SERIE;
  if (!s.protocole || typeof s.protocole !== 'object') s.protocole = { type: protocoleDe(modeExo), version: 1 };
  if (!s.etat) s.etat = s.done ? 'confirmee' : 'prevue';
  if (neuve && s.cibleInitiale === undefined) s.cibleInitiale = cibleDe(s);   // objectif du plan, au lancement de la séance
  if (s.revision == null) s.revision = 0;
  return s; }
// Séance ouverte par une version d'avant le lot 1C : identifiants et révision ajoutés, rien d'autre (aucune cible inventée).
function migrer(A, modeDe) {
  if (!A || typeof A !== 'object' || !Array.isArray(A.items)) return false; let ch = false;
  if (!fini(A.rev)) { A.rev = 0; ch = true; } if (!Array.isArray(A.ops)) { A.ops = []; ch = true; }
  // identifiant tiré de la séance et de la position : deux onglets qui reprennent la même ancienne séance donnent les mêmes identifiants
  const pris = new Set(); for (const it of A.items) if (it && Array.isArray(it.sets)) for (const s of it.sets) if (s && s.id) pris.add(s.id);
  A.items.forEach((it, i) => { if (it && Array.isArray(it.sets)) it.sets.forEach((s, j) => { if (s && typeof s === 'object' && (!s.id || s.schemaVersion == null)) {
    let id = null; if (!s.id) { id = 'se-' + String(A.id || 'seance').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40) + '-' + i + '-' + j; if (pris.has(id)) id = null; else pris.add(id); }
    preparerSerie(s, modeDe ? modeDe(it.ex) : null, false, id); ch = true; } }); });
  return ch; }

/* ---------- état métier ---------- */
function etat(A) {
  A = A || A_(); if (!A) return 'aucune';
  if (A.effort) return A.effort.etat;
  if (A.restPause && fini(A.restPause.resteMs)) return 'repos_pause';
  if (fini(A.restEnd) && A.restEnd > horloge.mur()) return 'repos';
  return 'pret'; }
const ecoule = (E, m) => Math.max(0, (E.accMs || 0) + (E.seg && E.seg.page === PAGE ? Math.max(0, m - E.seg.mono) : 0));
function demarrerSegment(E, m, w) { E.seg = { mono: m, mur: w, page: PAGE }; E.dernier = { mono: m, mur: w, accMs: E.accMs || 0 }; E.ck = w; if (E.debutMur == null) E.debutMur = w; }
// Fige l'effort (pause). Guidé : on revient au début du cycle incomplet (proposition technique) : rien n'est compté deux fois ni perdu.
function figer(E, accMs, motif, w) {
  E.seg = null; E.accMs = Math.max(0, accMs);
  if (E.mode === 'guide') { E.cycles = Math.min(E.cible.reps, Math.floor(E.accMs / E.cycleMs)); E.accMs = E.cycles * E.cycleMs; }
  E.dernier = { mono: null, mur: w, accMs: E.accMs }; E.etat = 'pause'; E.motif = motif; (E.interruptions = E.interruptions || []).push({ type: motif, le: w, accMs: E.accMs }); }
function proposer(E) {
  if (E.mode === 'guide') return { reps: E.cycles, kg: E.cibleAuDepart.kg, sec: null };
  const ms = E.accMs; return { reps: null, kg: null, sec: Math.max(1, Math.round(ms / 1000)), ambiguMs: E.ambiguMs || 0 }; }
function versConfirmation(E) { E.etat = 'confirmation'; E.seg = null; E.propose = proposer(E); }

/* ---------- signaux (son, vibration : une seule fois par passage logique, pas de promesse de notification du système) ---------- */
const signal = (type, d) => { try { ctx && ctx.signal && ctx.signal(type, d || {}); } catch (e) { console.error(e); } };
const emettre = (ev, d) => { try { ctx && ctx.emit && ctx.emit(ev, d); } catch (e) { console.error(e); } };

/* ---------- commandes ---------- */
const refus = (motif, d) => { noter('refus', Object.assign({ motif }, d || {})); return { ok: false, motif }; };
const valeursValides = (v, proto) => {
  const r = { reps: num(v && v.reps), kg: num(v && v.kg), sec: num(v && v.sec) };
  if (r.kg != null && (r.kg < 0 || r.kg > 1000)) return null;
  if (proto === 'temps') { if (!(r.sec >= 1 && r.sec <= 86400)) return null; r.sec = Math.round(r.sec); r.reps = null; }
  else { if (!(r.reps >= 1 && r.reps <= 1000)) return null; r.reps = Math.round(r.reps); r.sec = null; }
  return r; };
function ecrireHistorique(s, r) {   // adaptateur : les champs historiques (lus par l'XP, les records, le classement, le journal du corps) = le résultat confirmé
  s.reps = r.reps != null ? txt(r.reps) : (s.protocole && s.protocole.type === 'temps' ? s.reps : '');
  s.sec = r.sec != null ? txt(r.sec) : s.sec; s.kg = r.kg != null ? txt(r.kg) : ''; }
function avancer(A, ii) {   // après une série confirmée : même logique que l'ancien validate() (exercice suivant sans retour au composeur, D10)
  const it = A.items[ii], plus = it.sets.some(x => !x.done && x.etat !== 'passee'), dernier = !plus && ii >= A.items.length - 1 && !A.items.slice(ii + 1).some(x => x.sets.some(y => !y.done && y.etat !== 'passee'));
  if (!plus && ii < A.items.length - 1) A.cur = ii + 1;
  if (dernier) { A.restEnd = null; A.restPause = null; return { dernier: true }; }
  A.restEnd = horloge.mur() + (+it.rest || 0) * 1000; A.restTot = +it.rest || 0; A.restPause = null; A.restSignale = null; return { dernier: false }; }
const CMD = {
  // départ manuel d'une série (D07), en guidé ou au temps ; avec décompte si réglé (D08). Démarrer pendant le repos = passer le repos.
  demarrer(A, c) {
    const st = etat(A); if (!['pret', 'repos', 'repos_pause'].includes(st)) return refus('etat', { etat: st });
    const x = serieDe(A, c.serieId); if (!x || x.ii !== A.cur) return refus('serie'); const { s, ii, it } = x;
    if (s.done) return refus('deja_confirmee');
    const mode = c.mode === 'temps' ? 'temps' : c.mode === 'guide' ? 'guide' : null; if (!mode) return refus('mode');
    const cible = cibleDe(s); if (mode === 'guide' && !(cible.reps >= 1)) return refus('cible'); if (mode === 'temps' && !(cible.sec >= 1)) cible.sec = 30;
    const ph = Array.isArray(c.phases) ? c.phases.filter(p => p && fini(p.d) && p.d > 0).map(p => ({ k: String(p.k), d: p.d, w: txt(p.w) })) : [];
    if (mode === 'guide' && !ph.length) return refus('tempo');
    const w = horloge.mur(), m = horloge.mono(), dec = DECOMPTES.includes(+c.decompte) ? +c.decompte : DECOMPTE_DEFAUT;
    s.cibleAuDepart = cible; s.mode = mode; if (s.etat === 'passee') s.etat = 'prevue'; s.etat = 'en_cours';
    A.restEnd = null; A.restPause = null;
    const E = A.effort = { id: 'ef-' + uid(), serieId: s.id, ii, mode, etat: 'effort', tempo: mode === 'guide' ? txt(c.tempo) : null, phases: ph, cycleMs: Math.round(ph.reduce((a, p) => a + p.d, 0) * 1000) || null,
      depart: c.depart === 1 ? 1 : 0, cible: mode === 'guide' ? { reps: cible.reps } : { sec: cible.sec }, cibleAuDepart: cible, accMs: 0, cycles: 0, seg: null, dernier: { mono: null, mur: w, accMs: 0 },
      cibleSignalee: false, debutMur: null, interruptions: [], motif: null, propose: null, incertainMs: 0 };
    if (dec > 0) { E.etat = 'decompte'; E.decompte = { totalMs: dec * 1000, finMono: m + dec * 1000, murFin: w + dec * 1000, page: PAGE }; } else demarrerSegment(E, m, w);
    it.dernierMode = mode; if (mode === 'guide') A.dernierMode = mode;   // D16 : le mode est gardé pour la série suivante (et l'exercice suivant)
    return { ok: true }; },
  pause(A, c) {
    const E = A.effort, st = etat(A), w = horloge.mur();
    if (st === 'decompte') { annulerEffort(A, 'decompte_interrompu'); return { ok: true, res: { retour: 'pret' } }; }
    if (st === 'pause') return { ok: true, res: { deja: true } };   // déjà en pause (une suspension vient d'être constatée) : rien à faire
    if (st !== 'effort') return refus('etat', { etat: st });
    const m = horloge.mono(); fermerMasque(E, m, w); figer(E, ecoule(E, m), c.motif || 'manuel', w); return { ok: true }; },
  reprendre(A) {
    const E = A.effort; if (etat(A) !== 'pause') return refus('etat', { etat: etat(A) });
    E.etat = 'effort'; E.motif = null; E.reprise = null; demarrerSegment(E, horloge.mono(), horloge.mur()); return { ok: true }; },
  // arrêt volontaire : ouvre la confirmation (D05) avec les valeurs observées, modifiables ; rien n'est validé ici
  arreter(A) {
    const E = A.effort, st = etat(A); if (st !== 'effort' && st !== 'pause') return refus('etat', { etat: st });
    if (st === 'effort') { const m = horloge.mono(); fermerMasque(E, m, horloge.mur()); const el = ecoule(E, m); E.accMs = el; if (E.mode === 'guide') E.cycles = Math.min(E.cible.reps, Math.floor(el / E.cycleMs)); }
    versConfirmation(E); return { ok: true, res: { propose: E.propose } }; },
  // abandon explicite (décompte, effort, pause ou confirmation) : l'effort non confirmé est écarté, rien n'est crédité (1C-10)
  annuler(A) { if (!A.effort) return refus('etat', { etat: etat(A) }); annulerEffort(A, 'abandon'); return { ok: true }; },
  confirmer(A, c) {
    const x = serieDe(A, c.serieId); if (!x) return refus('serie'); const { s, ii, it } = x;
    if (s.done) return refus('deja_confirmee');
    const E = A.effort, st = etat(A), proto = (s.protocole && s.protocole.type) || 'reps';
    let source, mode;
    if (E) { if (st !== 'confirmation' || E.serieId !== s.id) return refus('etat', { etat: st }); mode = E.mode; }
    else { if (!['pret', 'repos', 'repos_pause'].includes(st) || ii !== A.cur) return refus('etat', { etat: st }); mode = c.declare ? 'declare' : 'libre'; }
    const v = valeursValides(c.valeurs, proto); if (!v) return refus('valeurs');
    if (mode === 'guide') source = v.reps === E.propose.reps ? 'guide' : 'guide_corrige';
    else if (mode === 'temps') source = v.sec !== E.propose.sec ? 'temps_corrige' : E.incertainMs > 0 ? 'temps_estime' : 'temps';
    else source = mode;
    const w = horloge.mur();
    s.resultat = { reps: v.reps, kg: v.kg, sec: v.sec, source, cyclesGuides: mode === 'guide' ? E.cycles : null, dureeEffortMs: E ? E.accMs : null, incertainMs: E && E.incertainMs ? E.incertainMs : null, ambiguMs: E && E.ambiguMs ? E.ambiguMs : null, le: w };
    if (!s.cibleAuDepart) s.cibleAuDepart = s.cibleCourante || cibleDe(s);
    s.mode = mode; s.etat = 'confirmee'; s.validationId = s.validationId || 'va-' + uid(); s.revision = (s.revision || 0) + 1;
    if (mode === 'libre') { it.dernierMode = 'libre'; A.dernierMode = 'libre'; }   // D16 : ✓ dans le tableau = choix du mode libre, repris ensuite
    if (E) { s.effort = { debut: E.debutMur, fin: w, interruptions: E.interruptions.length ? E.interruptions : null }; }
    const premiere = !s.valide; s.valide = true;
    // adaptateur historique : done, ts, reps/kg/sec ; guide = tempo (bonus guidé de 20 %, règle actuelle INCHANGÉE) ; declare (hors classement)
    s.done = true; s.ts = w; ecrireHistorique(s, v); s.guide = mode === 'guide' ? (E.tempo || 'controle') : undefined; if (mode === 'declare') s.declare = true; else delete s.declare;
    A.effort = null;
    const av = avancer(A, ii);
    return { ok: true, critique: true, res: { dernier: av.dernier, source }, apres: () => { if (premiere) emettre('serie:validee', { seance: A, exo: it.ex, serie: s }); } }; },
  // D17 : correction d'une série confirmée avant la clôture. Même validationId, révision + 1, provenance gardée. Aucun effet externe :
  // les effets (XP, journal du corps, classement) ne partent qu'à « seance:terminee » (l'écouteur « serie:validee » de moteur.js ne fait rien).
  corriger(A, c) {
    const x = serieDe(A, c.serieId); if (!x) return refus('serie'); const { s } = x; if (!s.done || s.etat !== 'confirmee') return refus('etat');
    const v = valeursValides(c.valeurs, (s.protocole && s.protocole.type) || 'reps'); if (!v) return refus('valeurs');
    const r0 = s.resultat || { reps: num(s.reps), kg: num(s.kg), sec: num(s.sec), source: s.declare ? 'declare' : s.guide ? 'guide' : 'inconnue' };
    if (r0.reps === v.reps && r0.kg === v.kg && r0.sec === v.sec) return refus('identique');
    const src = r0.source === 'guide' || r0.source === 'guide_corrige' ? 'guide_corrige' : r0.source === 'declare' ? 'declare' : 'corrige';
    s.resultat = Object.assign({}, r0, { reps: v.reps, kg: v.kg, sec: v.sec, source: src, sourceInitiale: r0.sourceInitiale || r0.source, corrigeLe: horloge.mur() });
    s.revision = (s.revision || 0) + 1; ecrireHistorique(s, v);
    return { ok: true, critique: true, apres: () => emettre('serie:corrigee', { seance: A, exo: x.it.ex, serie: s }) }; },
  // retrait d'une validation avant la clôture (l'interface actuelle le permettait déjà) : la série redevient prévue, sans crédit
  retirer(A, c) {
    const x = serieDe(A, c.serieId); if (!x) return refus('serie'); const { s } = x; if (!s.done) return refus('etat'); if (A.effort) return refus('etat', { etat: etat(A) });
    s.done = false; s.etat = 'prevue'; s.guide = undefined; delete s.declare; s.resultatRetire = s.resultat || null; s.resultat = null; s.revision = (s.revision || 0) + 1;
    if (s.cibleAuDepart) { const k = s.cibleAuDepart; if (k.reps != null) s.reps = txt(k.reps); if (k.sec != null) s.sec = txt(k.sec); s.kg = k.kg != null ? txt(k.kg) : ''; }
    return { ok: true, critique: true }; },
  // D11 : passer l'exercice. Les séries confirmées restent ; les autres sont marquées « passées », sans crédit. Retour possible avant clôture.
  passer(A, c) {
    if (A.effort) return refus('etat', { etat: etat(A) }); const ii = fini(c.ii) ? c.ii : A.cur; const it = A.items[ii]; if (!it || ii !== A.cur) return refus('exercice');
    for (const s of it.sets) if (!s.done) s.etat = 'passee';
    A.restEnd = null; A.restPause = null; const der = ii >= A.items.length - 1; if (!der) A.cur = ii + 1;
    return { ok: true, res: { dernier: der } }; },
  // D09 / D16 : réglage de la série SUIVANTE (charge, cible, tempo), hors effort. Une série confirmée ne change pas ici.
  regler(A, c) {
    const st = etat(A); if (!['pret', 'repos', 'repos_pause'].includes(st)) return refus('etat', { etat: st });
    const x = serieDe(A, c.serieId); if (!x) return refus('serie'); const { s, it } = x; if (s.done) return refus('deja_confirmee');
    const v = c.valeurs || {}; for (const k of ['reps', 'kg', 'sec']) if (k in v) { const n = num(v[k]); if (n != null && (n < 0 || n > (k === 'sec' ? 86400 : 1000))) return refus('valeurs'); }
    // saisie dans le tableau avant ✓ (série libre) = le résultat qu'on va confirmer, pas un nouvel objectif : l'objectif affiché avant est gardé
    // (contrat : cibleAuDepart 12, résultat 10). Réglage pendant le repos (D09) ou au départ d'un effort = nouvel objectif.
    if (c.saisie && !s.cibleCourante) s.cibleCourante = cibleDe(s);
    for (const k of ['reps', 'kg', 'sec']) if (k in v) { const n = num(v[k]); s[k] = n == null ? '' : txt(n); }
    if (c.tempo) it.tempo = txt(c.tempo);
    if (!c.saisie) { s.cibleCourante = cibleDe(s); s.cibleModifiee = true; }
    return { ok: true, sansRevision: true }; },   // préparation, pas une transition : la révision ne bouge pas (une saisie suivie d'un ✓ n'est pas périmée)
  // « − Série » : retire une série PRÉVUE (jamais une série confirmée, partielle ou en cours ; jamais la dernière de l'exercice).
  // Passe par la file et l'écriture confirmée comme une validation : refusée par le stockage, la série revient.
  supprimerSerie(A, c) {
    const x = serieDe(A, c.serieId); if (!x) return refus('serie'); const { s, it } = x;
    if (s.done || s.valide || s.etat === 'confirmee' || s.etat === 'partielle' || (A.effort && A.effort.serieId === s.id)) return refus('deja_confirmee');
    if (it.sets.length <= 1) return refus('derniere');
    it.sets.splice(x.si, 1); return { ok: true, critique: true }; },
  repos(A, c) {   // D01 : ± 15 s (jamais négatif), pause manuelle (proposition technique), passer
    const st = etat(A), w = horloge.mur();
    if (c.action === 'passer') { if (st !== 'repos' && st !== 'repos_pause') return refus('etat', { etat: st }); A.restEnd = null; A.restPause = null; return { ok: true }; }
    if (c.action === 'pause') { if (st !== 'repos') return refus('etat', { etat: st }); A.restPause = { resteMs: Math.max(0, A.restEnd - w) }; A.restEnd = null; return { ok: true }; }
    if (c.action === 'reprendre') { if (st !== 'repos_pause') return refus('etat', { etat: st }); A.restEnd = w + A.restPause.resteMs; A.restPause = null; return { ok: true }; }
    if (c.action === 'ajuster') { const d = fini(c.deltaS) ? c.deltaS : 0;
      if (st === 'repos') { A.restEnd = Math.max(w, A.restEnd + d * 1000); if (d > 0) A.restTot = (A.restTot || 0) + d; return { ok: true }; }
      if (st === 'repos_pause') { A.restPause.resteMs = Math.max(0, A.restPause.resteMs + d * 1000); return { ok: true }; }
      return refus('etat', { etat: st }); }
    return refus('action'); },
  // D12 : déclaration VOLONTAIRE de séries faites sans l'app, valeurs explicites confirmées une par une (aucune validation implicite du reste).
  // Provenance « declare » : exclue du classement par la règle actuelle (compte.js). Écriture confirmée, ou rien.
  declarer(A, c) {
    if (A.effort) return refus('etat', { etat: etat(A) }); const L = Array.isArray(c.series) ? c.series : []; if (!L.length) return refus('vide');
    const faits = [];
    for (const d of L) { const x = serieDe(A, d && d.serieId); if (!x || x.s.done) return refus('serie'); const v = valeursValides(d.valeurs, (x.s.protocole && x.s.protocole.type) || 'reps'); if (!v) return refus('valeurs'); faits.push([x, v]); }
    const w = horloge.mur();
    for (const [x, v] of faits) { const s = x.s; if (!s.cibleAuDepart) s.cibleAuDepart = s.cibleCourante || cibleDe(s); s.resultat = { reps: v.reps, kg: v.kg, sec: v.sec, source: 'declare', cyclesGuides: null, dureeEffortMs: null, incertainMs: null, le: w };
      s.mode = 'declare'; s.etat = 'confirmee'; s.validationId = s.validationId || 'va-' + uid(); s.revision = (s.revision || 0) + 1; s.valide = true; s.done = true; s.ts = w; ecrireHistorique(s, v); s.guide = undefined; s.declare = true; }
    A.restEnd = null; A.restPause = null;
    return { ok: true, critique: true, res: { n: faits.length }, apres: () => { for (const [x] of faits) emettre('serie:validee', { seance: A, exo: x.it.ex, serie: x.s }); } }; },
  // D13 / D14 (structure, NON ACTIVÉE) : résultat d'un côté. Deux côtés confirmés = UNE série programmée (une XP) ; un seul = effort partiel,
  // gardé, sans aucune règle d'XP (arbitrage 2 attendu). Les côtés ne remplissent pas reps/kg historiques : leur agrégation n'est pas décidée.
  confirmerCote(A, c) {
    const x = serieDe(A, c.serieId); if (!x) return refus('serie'); const { s, ii, it } = x; if (s.done) return refus('deja_confirmee'); if (A.effort) return refus('etat');
    if (c.cote !== 'gauche' && c.cote !== 'droite') return refus('cote');
    const v = valeursValides(c.valeurs, (s.protocole && s.protocole.type) || 'reps'); if (!v) return refus('valeurs');
    s.cotes = s.cotes || { gauche: null, droite: null, ordre: [] };
    s.cotes[c.cote] = { cible: cibleDe(s), resultat: Object.assign({ source: 'libre' }, v), etat: 'confirmee', le: horloge.mur() }; if (!s.cotes.ordre.includes(c.cote)) s.cotes.ordre.push(c.cote);
    s.revision = (s.revision || 0) + 1;
    if (s.cotes.gauche && s.cotes.droite) { s.etat = 'confirmee'; s.validationId = s.validationId || 'va-' + uid(); s.done = true; s.ts = horloge.mur(); s.reps = ''; s.kg = ''; s.mode = 'libre'; s.valide = true; s.resultat = null;
      const av = avancer(A, ii); return { ok: true, critique: true, res: { complete: true, dernier: av.dernier }, apres: () => emettre('serie:validee', { seance: A, exo: it.ex, serie: s }) }; }
    s.etat = 'partielle'; return { ok: true, critique: true, res: { complete: false } }; }
};
function annulerEffort(A, motif) { const E = A.effort; if (!E) return; const x = serieDe(A, E.serieId); if (x && !x.s.done) x.s.etat = 'prevue'; noter('effort_ecarte', { motif, serieId: E.serieId, accMs: E.accMs }); A.effort = null; }

// ---- effort tenu par une autre page (deux onglets ou fenêtres) ----
const pageDe = E => !E ? null : E.etat === 'decompte' ? (E.decompte && E.decompte.page) || null : E.etat === 'effort' ? (E.seg && E.seg.page) || null : null;
const etranger = E => !!E && (E.etat === 'decompte' || E.etat === 'effort') && pageDe(E) !== PAGE;
function pagesFinies() { try { const l = JSON.parse(localStorage.getItem(FINIES_LS) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
function finPage() {   // notée seulement si cette page tient encore une série ou un décompte : un simple rechargement n'écrit rien
  try { const A = A_(); if (!A || !A.effort || pageDe(A.effort) !== PAGE) return; const l = pagesFinies().filter(p => p !== PAGE); l.push(PAGE); localStorage.setItem(FINIES_LS, JSON.stringify(l.slice(-20))); } catch (e) {} }
function vivantAilleurs(E, w) {   // l'autre page tient encore cet effort : pas finie, signe de vie récent (heure murale dans les deux sens bornée)
  if (!etranger(E)) return false; const p = pageDe(E); if (!p || pagesFinies().includes(p)) return false;
  const d = E.dernier && fini(E.dernier.mur) ? E.dernier.mur : 0, v = E.etat === 'decompte' ? Math.max(d, E.decompte && fini(E.decompte.murFin) ? E.decompte.murFin : 0)
    : Math.max(d, fini(E.ck) ? E.ck : 0, E.seg && fini(E.seg.mur) ? E.seg.mur : 0, (pointDe(A_(), E) || {}).ck || 0);
  return v > 0 && w - v < VIVANT_MS && v - w < VIVANT_MS; }
function ecrirePoint(A, E) { try { localStorage.setItem(POINT_LS, JSON.stringify({ sessionId: A.id, effortId: E.id, page: PAGE, ck: E.ck, dernier: E.dernier, masque: E.masque || null })); return true; } catch (e) { return false; } }
function pointDe(A, E) { try { const P = JSON.parse(localStorage.getItem(POINT_LS) || 'null');
  return P && A && E && P.sessionId === A.id && P.effortId === E.id && E.etat === 'effort' && E.seg && P.page === E.seg.page && fini(P.ck) && P.ck > (fini(E.ck) ? E.ck : 0) && P.dernier ? P : null; } catch (e) { return null; } }
function fusionnerPoint(A, E) { const P = pointDe(A, E); if (!P) return false; E.dernier = P.dernier; E.ck = P.ck; if (P.masque && !E.masque) E.masque = P.masque; return true; }
const perimeIci = () => { try { return !!(ctx && ctx.perime && ctx.perime()); } catch (e) { return false; } };   // un autre onglet a écrit : cette page ne doit plus rien reprendre
function reprendreEtranger(A, E, w, motif) { if (E.etat === 'decompte') annulerEffort(A, motif); else { fusionnerPoint(A, E); restaurerEffort(A, E, w); } }

function exec(nom, c) { const p = file.then(() => executer(nom, c || {})); file = p.catch(() => {}); return p; }
async function executer(nom, c) {
  const A = A_(); if (!A) return refus('aucune_seance');
  if (c.sessionId !== A.id) return refus('seance', { nom });
  if (!fini(A.rev)) A.rev = 0; if (!Array.isArray(A.ops)) A.ops = [];
  if (c.rev !== A.rev) return refus('revision', { nom, attendu: c.rev, actuel: A.rev });
  if (!c.op || A.ops.includes(c.op)) return refus('operation_repetee', { nom });
  const f = CMD[nom]; if (!f) return refus('commande_inconnue', { nom });
  if (etranger(A.effort)) return refus('ailleurs', { nom });   // série tenue par une autre page (le battement la reprend si cette page-là a disparu)
  const constat = constater(A);   // une suspension survenue avant cette commande est traitée d'abord, battement passé ou non
  const avant = JSON.stringify(A);
  let r; try { r = f(A, c); } catch (e) { console.error(e); restaurerObjet(A, JSON.parse(avant)); r = refus('erreur', { nom, err: String(e) }); }
  if (!r || !r.ok) { if (constat) { A.rev++; ecrireBattement(); publier(); } return r || refus('erreur'); }
  if (!r.sansRevision) A.rev++; A.ops.push(c.op); if (A.ops.length > MAX_OPS) A.ops.splice(0, A.ops.length - MAX_OPS);
  if (!r.critique) publier();   // pause, reprise, réglages : affichés tout de suite ; une validation n'est publiée qu'après l'écriture confirmée
  let persiste = false; try { persiste = !!(await ctx.ecrire()); } catch (e) { console.error(e); }
  if (!persiste && r.critique) { restaurerObjet(A, JSON.parse(avant)); noter('ecriture_refusee', { nom }); publier(); return { ok: false, motif: perimeIci() ? 'perime' : 'ecriture' }; }
  if (!persiste) noter('ecriture_non_confirmee', { nom });
  if (r.critique) publier();
  if (r.apres) r.apres();
  return Object.assign({ ok: true, persiste }, r.res || {}); }
const restaurerObjet = (cible, src) => { for (const k of Object.keys(cible)) delete cible[k]; Object.assign(cible, src); };

/* ---------- battement : transitions dues au temps (décompte fini, cible atteinte, trou, repos expiré) ---------- */
let dernierPhase = '';
function tick() {
  const A = A_(); if (!A) return false; const m = horloge.mono(), w = horloge.mur(); let ch = false, ck = false; const E = A.effort;
  if (etranger(E)) { if (!perimeIci() && !vivantAilleurs(E, w)) { reprendreEtranger(A, E, w, 'decompte_ferme'); ch = true; } }   // l'autre page a disparu : reprise ici
  else if (E && E.etat === 'decompte') {
    if (m >= E.decompte.finMono) { E.etat = 'effort'; E.decompte = null; demarrerSegment(E, m, w); signal('depart'); ch = true; } }
  else if (E && E.etat === 'effort') {
    {
      if (constater(A)) ch = true;
      else {
        const el = ecoule(E, m); E.dernier = { mono: m, mur: w, accMs: el };
        if (E.mode === 'guide') { const c = Math.min(E.cible.reps, Math.floor(el / E.cycleMs));
          if (c >= E.cible.reps) { E.cycles = E.cible.reps; E.accMs = E.cible.reps * E.cycleMs; versConfirmation(E); signal('cible', { mode: 'guide' }); ch = true; }
          else { if (c > E.cycles) E.cycles = c; phaseEvt(A, E, el); } }
        if (E.mode === 'temps' && !E.cibleSignalee && el >= E.cible.sec * 1000) { E.cibleSignalee = true; signal('cible', { mode: 'temps' }); ch = true; }
        if (!ch && w - (E.ck || 0) >= CK_MS) { E.ck = w; ck = true; } } } }
  // heure du téléphone reculée pendant le repos : l'échéance ne peut pas dépasser la durée du repos (aucune attente fictive)
  // Ces deux corrections du repos ne sont PAS écrites quand elles ne font que constater le passé : une séance relue (rechargement,
  // sauvegarde restaurée) reste identique à ce qui est stocké tant que le joueur n'agit pas (contrat du lot 1B, SR10 et SR11).
  let vu = false;
  if (fini(A.restEnd) && A.restEnd - w > (A.restTot || 0) * 1000 + SEUIL_TROU_MS) { A.restEnd = w + (A.restTot || 0) * 1000; noter('horloge_recule_repos'); vu = true; }
  if (fini(A.restEnd) && w >= A.restEnd) {
    if (debutPage != null && A.restEnd <= debutPage) { A.restSignale = A.restEnd; A.restEnd = null; vu = true; }   // repos fini avant l'ouverture de cette page : ni signal ni écriture
    else { if (A.restSignale !== A.restEnd) { A.restSignale = A.restEnd; signal('repos_fini'); } A.restEnd = null; ch = true; } }   // D01 : prêt, aucun départ automatique (D07)
  if (ch) { A.rev = (fini(A.rev) ? A.rev : 0) + 1; ecrireBattement(); publier(); }
  else { if (vu) publier(); if (ck && !ecrirePoint(A, E)) ecrireBattement(); }   // point de reprise : écrit à part, sans changer la révision
  return ch; }
function ecrireBattement() { try { const p = ctx.ecrire(); p && p.then && p.then(ok => { if (!ok) noter('point_de_reprise_non_ecrit'); }, () => noter('point_de_reprise_non_ecrit')); } catch (e) { console.error(e); } }
function phaseEvt(A, E, el) {   // adaptateur « rep:phase » {exo, rep, phase, duree} : une fois par phase observée, jamais pendant une pause
  const p = phaseA(E, el); const key = E.id + ':' + p.cycleIndex + ':' + p.j; if (key === dernierPhase) return; dernierPhase = key;
  const it = A.items[E.ii]; emettre('rep:phase', { exo: it && it.ex, rep: p.cycleIndex + 1, phase: p.ph.k, duree: p.ph.d }); }
// Constat du temps passé depuis le dernier battement (même règle pour le battement, les commandes, le masquage et le retour).
function constater(A) {
  const E = A && A.effort; if (!E || E.etat !== 'effort' || !E.seg || E.seg.page !== PAGE || !E.dernier || !fini(E.dernier.mono)) return false;
  const m = horloge.mono(), w = horloge.mur(), d = E.dernier, dm = m - d.mono, dw = w - d.mur;
  if (dm > SEUIL_TROU_MS || Math.abs(dw - dm) > SEUIL_TROU_MS) { trou(E, m, w, dm, dw); return true; }
  return false; }
// Fin d'un intervalle en arrière-plan (au temps) : tout le temps compté depuis le masquage est ESTIMÉ, quelle qu'ait été la fréquence des battements.
function fermerMasque(E, m, w) {
  const K = E && E.masque; if (!K) return 0; E.masque = null;
  const el = E.etat === 'effort' && E.seg && E.seg.page === PAGE ? ecoule(E, m) : (E.accMs || 0), est = Math.max(0, el - (K.accMs || 0));
  E.incertainMs = (E.incertainMs || 0) + est; E.interruptions.push({ type: 'arriere_plan', le: K.mur, fin: w, estimeMs: est }); noter('arriere_plan', { estimeMs: est });
  return est; }
function trou(E, m, w, dm, dw) {
  const d = E.dernier;
  if (E.mode === 'guide') { figer(E, d.accMs, 'suspension', w); noter('trou_guide', { perduMs: Math.max(dm, dw), cycles: E.cycles }); return; }
  // au temps : si l'horloge monotone a avancé normalement, le saut ne vient que de l'horloge murale (changement d'heure) : elle est ignorée.
  // Pendant un intervalle en arrière-plan CONNU (masque), une avance de l'horloge murale que l'horloge monotone n'a pas suivie est AMBIGUË :
  // téléphone en veille (horloge monotone arrêtée) ou heure changée à la main. Elle n'est jamais créditée : gardée à part (ambiguMs),
  // montrée au joueur à la confirmation, qui corrige s'il a continué l'effort. Hors arrière-plan : protection inchangée (ignorée).
  const dmo = Math.max(0, dm), amb = E.masque && dw - dmo > SEUIL_TROU_MS ? dw - dmo : 0;
  let ajout, type;
  if (dm <= SEUIL_TROU_MS) { ajout = dmo; type = amb ? 'ambigu' : 'horloge'; }
  else { ajout = amb ? dmo : Math.max(0, dm, dw); type = 'suspension'; if (!E.masque) E.incertainMs = (E.incertainMs || 0) + ajout; }   // en arrière-plan : compté à la fermeture de l'intervalle
  if (amb) E.ambiguMs = (E.ambiguMs || 0) + amb;
  E.accMs = d.accMs + ajout; demarrerSegment(E, m, w);
  E.interruptions.push({ type, le: w, estimeMs: type === 'suspension' ? ajout : null, horlogeMurMs: dw, ambiguMs: amb || undefined, enArrierePlan: E.masque ? true : undefined }); noter('trou_temps', { type, ajout, dw, dm, amb }); }
// Rechargement ou fermeture brutale pendant l'effort (ANO3c) : on repart du DERNIER POINT DE REPRISE écrit. Rien n'est crédité d'office.
function restaurerEffort(A, E, w) {
  const d = E.dernier || { accMs: E.accMs || 0, mur: E.debutMur || w }, connu = Math.max(0, d.accMs || 0);
  if (E.mode === 'guide') { figer(E, connu, 'fermeture', w); E.reprise = { connuMs: E.accMs, cycles: E.cycles }; noter('reprise_guide', { cycles: E.cycles }); return; }
  // fermée pendant l'arrière-plan : seule la partie observée (avant le masquage) est sûre, le reste est l'intervalle incertain
  const K = E.masque, sur = K ? Math.min(connu, Math.max(0, K.accMs || 0)) : connu, depuis = K && fini(K.mur) ? K.mur : d.mur, ecart = fini(depuis) ? w - depuis : 0;
  if (K) { E.masque = null; E.interruptions.push({ type: 'arriere_plan', le: K.mur, fin: null, estimeMs: null }); }
  figer(E, sur, 'fermeture', w); E.reprise = { connuMs: sur, maxMs: sur + Math.max(0, ecart), horlogeRecule: ecart < 0 };
  noter('reprise_temps', E.reprise); }
// Au démarrage de l'app (après charger()) : séance d'une ancienne version complétée, effort d'une autre page repris en pause.
function restaurer(modeDe) {
  const A = A_(); if (!A) return false; let ch = migrer(A, modeDe); const E = A.effort, w = horloge.mur(); debutPage = w;
  if (etranger(E)) { if (vivantAilleurs(E, w)) noter('effort_ailleurs', { serieId: E.serieId }); else { reprendreEtranger(A, E, w, 'decompte_ferme'); ch = true; } }
  if (A.restPause && !fini(A.restPause.resteMs)) { A.restPause = null; ch = true; }
  if (ch) { A.rev = (fini(A.rev) ? A.rev : 0) + 1; ecrireBattement(); }
  publier(); return ch; }
// Masquage, verrouillage, pagehide : guidé figé (D02), décompte annulé (1C-14), au temps : point de reprise écrit (l'effort continue).
function surMasquage(motif) {
  const A = A_(); if (!A || !A.effort) return false; const E = A.effort, w = horloge.mur(), m = horloge.mono();
  if (E.etat === 'decompte' && E.decompte && E.decompte.page === PAGE) { annulerEffort(A, 'decompte_masque'); }
  else if (E.etat === 'effort' && E.seg && E.seg.page === PAGE) {
    const constat = constater(A);   // un trou survenu avant ce rappel est constaté d'abord (guidé : déjà figé au dernier cycle observé)
    if (E.etat !== 'effort') {}
    else if (E.mode === 'guide') figer(E, ecoule(E, m), motif || 'masquage', w);
    else { if (!E.masque) E.masque = { mono: m, mur: w, accMs: ecoule(E, m) }; E.dernier = { mono: m, mur: w, accMs: ecoule(E, m) }; E.ck = w;
      if (constat) A.rev = (fini(A.rev) ? A.rev : 0) + 1; ecrireBattement(); if (constat) publier(); return constat; } }
  else return false;
  A.rev = (fini(A.rev) ? A.rev : 0) + 1; ecrireBattement(); publier(); return true; }

// Retour au premier plan : un trou est constaté ; au temps, l'intervalle en arrière-plan est fermé (compté estimé) et écrit.
function surRetour() {
  const A = A_(); if (!A || !A.effort) { tick(); return false; } const E = A.effort, constat = constater(A);
  if (E.etat === 'effort' && E.masque && E.seg && E.seg.page === PAGE) { const m = horloge.mono(), w = horloge.mur(); fermerMasque(E, m, w); E.dernier = { mono: m, mur: w, accMs: ecoule(E, m) }; E.ck = w; ecrireBattement(); publier(); return true; }
  if (constat) { A.rev = (fini(A.rev) ? A.rev : 0) + 1; ecrireBattement(); publier(); return true; }
  tick(); return false; }
// D16 : mode proposé pour la prochaine série d'un exercice aux répétitions : le dernier choisi dans cet exercice, sinon dans la séance, sinon guidé.
function modePrefere(A, ii) { A = A || A_(); if (!A) return 'guide'; const it = A.items && A.items[fini(ii) ? ii : A.cur], ok = x => x === 'guide' || x === 'libre';
  return it && ok(it.dernierMode) ? it.dernierMode : ok(A.dernierMode) ? A.dernierMode : 'guide'; }

/* ---------- contrat de rendu v1 (D18) : instantané en lecture seule ---------- */
function phaseA(E, el) {
  const cyc = E.cycleMs, ci = Math.min(E.cible.reps - 1, Math.floor(el / cyc)); let r = (el - ci * cyc) / 1000, j = 0;
  while (j < E.phases.length - 1 && r >= E.phases[j].d) { r -= E.phases[j].d; j++; }
  const ph = E.phases[j], f = Math.max(0, Math.min(1, r / ph.d)); return { cycleIndex: ci, j, ph, f, cycleProgress: Math.max(0, Math.min(1, (el - ci * cyc) / cyc)) }; }
// position de pose : 0 = haut, 1 = bas (sémantique du clip de fondu à 3 poses) ; e = retour (excentrique), c = effort (concentrique), h/b = maintien
function pose(k, f, depart) { const e = f < .5 ? 2 * f * f : 1 - ((-2 * f + 2) ** 2) / 2;
  if (k === 'e') return depart === 0 ? e : 1 - e; if (k === 'c') return depart === 0 ? 1 - e : e; return k === 'b' ? (depart === 0 ? 1 : 0) : (depart === 0 ? 0 : 1); }
const DIRECTION = { c: 'effort', e: 'retour', h: 'maintien_haut', b: 'maintien_bas' };
const ETAT_RENDU = { decompte: 'countdown', effort: 'active', pause: 'paused', confirmation: 'confirming', repos: 'resting', repos_pause: 'resting_paused', pret: 'ready', aucune: 'idle' };
function instantane(mono) {
  const A = A_(), m = fini(mono) ? mono : horloge.mono(), st = etat(A), E = A && A.effort;
  const o = { version: VERSION_RENDU, sessionId: A ? A.id : null, serieId: null, exerciseId: null, variantId: null, protocole: null, mode: null, state: ETAT_RENDU[st] || st, side: null,
    cycleIndex: null, completedCycles: null, phaseId: null, direction: null, phaseProgress: null, cycleProgress: null, poseProgress: null, elapsedMs: null, phaseDurationMs: null,
    countdownRemainingMs: null, restRemainingMs: null, tempo: null, target: null, equipmentRefs: [], revision: A && fini(A.rev) ? A.rev : 0, sequence: ++seq, ailleurs: !!(A && etranger(A.effort)) };
  if (!A) return Object.freeze(o);
  const it = A.items && A.items[E ? E.ii : A.cur]; o.exerciseId = it ? String(it.ex) : null;
  if (st === 'repos') o.restRemainingMs = Math.max(0, A.restEnd - horloge.mur()); if (st === 'repos_pause') o.restRemainingMs = A.restPause.resteMs;
  if (!E) { const s = it && it.sets.find(x => !x.done); if (s) { o.serieId = s.id || null; o.protocole = (s.protocole && s.protocole.type) || null; o.target = Object.freeze(cibleDe(s)); } return Object.freeze(o); }
  o.serieId = E.serieId; o.mode = E.mode; o.protocole = E.mode === 'temps' ? 'temps' : 'reps'; o.target = Object.freeze(Object.assign({}, E.cibleAuDepart));
  if (E.etat === 'decompte') { o.countdownRemainingMs = E.decompte && E.decompte.page === PAGE ? Math.max(0, E.decompte.finMono - m) : 0; o.phaseId = 'decompte'; }
  // l'instantané ne crédite jamais un temps non observé : au-delà du seuil sans battement, il reste au dernier instant fiable
  let el = E.etat === 'effort' && E.seg && E.seg.page === PAGE && E.dernier && fini(E.dernier.mono) && m - E.dernier.mono > SEUIL_TROU_MS ? E.dernier.accMs : ecoule(E, m);
  if (E.etat === 'decompte') el = 0;
  if (E.mode === 'guide') {
    el = Math.min(el, E.cible.reps * E.cycleMs); o.tempo = Object.freeze({ id: E.tempo, phases: Object.freeze(E.phases.map(p => Object.freeze({ id: p.k, d: p.d }))) });
    const done = Math.min(E.cible.reps, Math.floor(el / E.cycleMs)); o.completedCycles = E.etat === 'effort' ? done : E.cycles;
    if (E.etat !== 'decompte') { const p = phaseA(E, el), fin = done >= E.cible.reps; o.cycleIndex = p.cycleIndex; o.phaseId = p.ph.k; o.direction = DIRECTION[p.ph.k] || null;
      o.phaseProgress = fin ? 1 : p.f; o.cycleProgress = fin ? 1 : p.cycleProgress; o.poseProgress = pose(p.ph.k, fin ? 1 : p.f, E.depart); o.phaseDurationMs = Math.round(p.ph.d * 1000); }
    else { o.cycleIndex = 0; o.poseProgress = E.depart; }
  } else { o.phaseId = E.etat === 'decompte' ? 'decompte' : 'maintien'; o.direction = 'maintien'; o.completedCycles = null; }
  o.elapsedMs = Math.round(el);
  return Object.freeze(o); }
function abonner(fn) { if (typeof fn !== 'function') return () => {}; abonnes.add(fn); try { fn(instantane()); } catch (e) { console.error(e); } return () => abonnes.delete(fn); }
function publier() { if (!abonnes.size) return; let o; try { o = instantane(); } catch (e) { console.error(e); noter('instantane_en_erreur', { err: String(e) }); return; } for (const fn of [...abonnes]) { try { fn(o); } catch (e) { console.error(e); noter('rendu_en_erreur', { err: String(e) }); } } }

/* ---------- installation ---------- */
function installer(c, o) { ctx = c; if (minuteur) clearInterval(minuteur); minuteur = null; if (!(o && o.sansMinuteur)) minuteur = setInterval(() => { try { tick(); } catch (e) { console.error(e); } }, TICK_MS);
  if (typeof document !== 'undefined' && !(o && o.sansEcoute)) { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') surMasquage('masquage'); else surRetour(); });
    window.addEventListener('pagehide', () => { surMasquage('pagehide'); finPage(); }); } }
function reglerHorloge(h) { horloge = Object.assign({}, horloge, h); }
const API = { VERSION_RENDU, SCHEMA_SERIE, SEUIL_TROU_MS, CK_MS, DECOMPTES, DECOMPTE_DEFAUT, PROTOCOLES, RESERVES, UNILATERAUX, PAGE,
  installer, exec, tick, etat, instantane, abonner, publier, restaurer, migrer, preparerSerie, surMasquage, surRetour, modePrefere, reglerHorloge, finPage, VIVANT_MS, ailleurs: () => { const A = A_(); return !!(A && etranger(A.effort)); },
  estUnilateral: id => UNILATERAUX.includes(String(id)), journal: () => journal.slice(), nouvelleOp: () => 'op-' + uid(), _cmd: CMD };
if (typeof module !== 'undefined' && module.exports) module.exports = API; else G.QuestSeance = API;
})(typeof window !== 'undefined' ? window : globalThis);
