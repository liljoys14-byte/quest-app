/* Quest, lot 4 : LECTURE UNIQUE DES DURÉES D'UNE SÉANCE (contrat des durées, version 2, révision 1).
 *
 * Fonction pure : elle lit une séance enregistrée et rend ce que l'on sait de ses durées. Elle n'écrit rien, ne lit aucune horloge,
 * ne touche à aucun stockage et ne modifie jamais la séance reçue. Les historiques ne sont donc jamais réécrits ni recalculés.
 * Elle ne lève jamais d'erreur : une séance illisible donne une lecture « incohérente », sans aucune durée.
 *
 * QUATRE NATURES, jamais confondues
 *   mesurée      somme des efforts chronométrés par le moteur sportif (mode guidé, exercices au temps) : « mesureMs »
 *   estimée      durée d'entraînement selon la règle A, déduite de deux instants enregistrés : « entrainementMs »
 *   inconnue     il manque une donnée (début, fin, instant d'une série…) : null, avec le motif
 *   incohérente  les données présentes se contredisent ou sont impossibles : null, avec le motif, et RIEN ne sort
 *
 * RÈGLES
 * 1. Une durée inconnue ou incohérente vaut null. Elle n'est jamais remplacée par zéro. Zéro veut dire « établi, et nul ».
 * 2. Durée d'entraînement (règle A) = du début de la séance à la dernière série validée et datée, hors séries seulement déclarées.
 *    Le temps écoulé entre la dernière série et « Terminer » n'en fait pas partie.
 * 3. Elle n'est rendue que si TOUS les instants de la séance sont cohérents : début, fin, instant de chaque série validée et bornes
 *    de chaque effort sont des nombres plausibles, dans l'ordre début ≤ effort ≤ validation de la série ≤ fin. Au moindre écart,
 *    aucune durée n'est rendue et le motif est donné.
 * 4. Aucun seuil sur la durée d'une séance : un intervalle long au milieu d'une séance n'est ni raccourci ni requalifié. Il est
 *    compté tel quel (réserve ouverte : la règle A ne règle pas les interruptions au milieu d'une séance).
 * 5. Le moteur du corps ne lit que « pourDepenseMs ». Cette valeur est soit un nombre fini, positif ou nul, soit null. Elle n'est
 *    rendue que si l'appelant a fourni l'instant de lecture (reference.maintenant) et qu'aucun instant de la séance ne le dépasse :
 *    un instant situé dans le futur de l'appareil qui lit n'a pas pu y être enregistré avec cette horloge.
 * 6. Une durée d'effort ne peut pas dépasser l'intervalle entre ses propres bornes. Les deux viennent de deux horloges différentes
 *    (durée : horloge monotone ; bornes : heure du téléphone) : un écart de TOLERANCE_HORLOGES_MS est admis entre elles. Cette
 *    tolérance compare deux horloges ; ce n'est pas un plafond sur la durée d'un effort ou d'une séance.
 * 7. Toute valeur sortante est contrôlée une dernière fois (nombre fini, positif ou nul, jamais supérieur à la durée d'ouverture
 *    de la séance), puis la lecture est figée : personne ne peut la modifier après coup.
 * 8. (révision 1) Un effort n'est compté qu'une fois. Deux efforts dont les bornes se chevauchent de plus que la tolérance de la
 *    règle 6 ne peuvent pas avoir été chronométrés par le même téléphone : la séance est incohérente. De même, la somme des efforts
 *    terminés à un instant donné ne peut pas dépasser le temps écoulé depuis le début de la séance.
 * 9. (révision 1) Une durée d'effort n'est une mesure que si quelque chose la justifie : ses propres bornes, ou bien le début de la
 *    séance et l'instant de validation de sa série. Sans cela elle n'est pas comptée, et la somme n'est pas rendue : un total auquel
 *    il manque un effort n'est pas un total. La mesure est alors « inconnue ».
 * 10. (révision 1) La part estimée d'un effort ne peut pas dépasser cet effort (les deux viennent de la même horloge : aucune
 *    tolérance). Sinon la mesure est « incohérente » et rien de la mesure ne sort. Un effort dont la source est « temps_estime » sans
 *    part estimée enregistrée a une part estimée INCONNUE (null), jamais zéro.
 * Les règles 9 et 10 ne concernent que la mesure des efforts : leurs motifs sont donnés à part (« motifsMesure ») et n'empêchent pas
 * de rendre la durée d'entraînement, qui se déduit des seuls instants de la séance.
 *
 * QuestDurees.lire(seance, reference) rend, avec reference = { maintenant : instant de lecture en millisecondes } :
 *   version                 2
 *   revision                1
 *   nature                  'estimee' | 'inconnue' | 'incoherente'   (nature de la durée d'entraînement)
 *   entrainementMs          durée d'entraînement selon la règle A, ou null
 *   pourDepenseMs           la seule valeur que le moteur du corps a le droit de lire (même valeur, ou null ; voir la règle 5)
 *   reference               'fournie' | 'absente' | 'invalide'
 *   horlogeMs               fin moins début, ou null (durée pendant laquelle la séance est restée ouverte)
 *   horsEntrainementMs      de la dernière série à « Terminer », ou null
 *   natureMesure            'mesuree' | 'mesuree_en_partie_estimee' | 'inconnue' | 'incoherente'
 *   mesureMs                somme des efforts chronométrés, ou null (aucun effort mesuré, effort non justifié, mesure ou séance incohérente)
 *   mesureEstimeeMs         part de mesureMs que le moteur sportif a lui-même estimée (écran masqué), ou null si elle n'est pas établie
 *   motifsMesure            raisons qui ne concernent que la mesure des efforts (règles 9 et 10) ; vide si la mesure est établie
 *   interruptionsConnuesMs  toujours null aujourd'hui : aucune interruption ENTRE les séries n'est enregistrée (inconnu, et non zéro)
 *   series                  { validees, datees, declarees, sansInstant, effortMesure, effortNonMesure }
 *   motifs                  toutes les raisons pour lesquelles une valeur manque (vide si tout est établi)
 *   incoherences            celles de ces raisons qui sont des contradictions (les autres sont des données absentes)
 */
(function (racine) {
'use strict';
var VERSION = 2, REVISION = 1;
// Un instant est un nombre de millisecondes depuis 1970. Quest n'existait pas avant 2020 : un instant antérieur (zéro, secondes prises
// pour des millisecondes, valeur tronquée) n'est pas un instant enregistré par l'app. Ce n'est pas un seuil sur les durées.
var INSTANT_MIN = Date.UTC(2020, 0, 1), INSTANT_MAX = 8.64e15;
var TOLERANCE_HORLOGES_MS = 1000;   // règle 6 : écart admis entre l'horloge monotone et l'heure du téléphone, pour un même effort
// Données absentes (la durée est alors « inconnue »). Tout autre motif est une contradiction (la durée est « incohérente »).
var ABSENCES = { debut_absent: 1, fin_absente: 1, serie_sans_instant: 1, aucune_serie_validee: 1, series_declarees_seulement: 1, exercices_absents: 1 };
function nombre(x) { return typeof x === 'number' && isFinite(x); }
function instant(x) { return nombre(x) && x >= INSTANT_MIN && x <= INSTANT_MAX ? x : null; }
function absent(x) { return x === undefined || x === null; }
function dureePositive(x) { return nombre(x) && x >= 0 ? x : null; }
function objet(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
function declaree(s) { return !!(s.declare || s.mode === 'declare' || (objet(s.resultat) && s.resultat.source === 'declare')); }
function vide() { return { version: VERSION, revision: REVISION, nature: 'inconnue', entrainementMs: null, pourDepenseMs: null, reference: 'absente', horlogeMs: null,
  horsEntrainementMs: null, natureMesure: 'inconnue', mesureMs: null, mesureEstimeeMs: null, interruptionsConnuesMs: null,
  series: { validees: 0, datees: 0, declarees: 0, sansInstant: 0, effortMesure: 0, effortNonMesure: 0 }, motifs: [], incoherences: [], motifsMesure: [] }; }
function figer(R) { Object.freeze(R.series); Object.freeze(R.motifs); Object.freeze(R.incoherences); Object.freeze(R.motifsMesure); return Object.freeze(R); }
function illisible() { var R = vide(); R.nature = 'incoherente'; R.natureMesure = 'incoherente'; R.motifs.push('seance_illisible'); R.incoherences.push('seance_illisible'); return figer(R); }

function lecture(se, ref) {
  var R = vide(), motifs = R.motifs;
  var ajouter = function (m) { if (motifs.indexOf(m) < 0) { motifs.push(m); if (!ABSENCES[m]) R.incoherences.push(m); } };
  // motifs propres à la mesure des efforts (règles 9 et 10) : ils n'empêchent pas de rendre la durée d'entraînement
  var noterMesure = function (m) { if (R.motifsMesure.indexOf(m) < 0) R.motifsMesure.push(m); };
  if (!objet(se)) return illisible();

  // ---- entrées : l'instant de lecture donné par l'appelant ----
  var maintenant = null;
  if (!absent(ref)) { maintenant = objet(ref) ? instant(ref.maintenant) : null; R.reference = maintenant === null ? 'invalide' : 'fournie'; }
  var futur = function (t) { if (maintenant !== null && t !== null && t > maintenant) ajouter('instant_dans_le_futur'); };

  // ---- entrées : début et fin ----
  var debut = instant(se.debut), fin = instant(se.fin);
  if (debut === null) ajouter(absent(se.debut) ? 'debut_absent' : 'debut_invalide');
  if (fin === null) ajouter(absent(se.fin) ? 'fin_absente' : 'fin_invalide');
  futur(debut); futur(fin);
  if (debut !== null && fin !== null) { if (fin < debut) ajouter('fin_avant_debut'); else R.horlogeMs = fin - debut; }

  // ---- entrées : séries ----
  var items = Array.isArray(se.items) ? se.items : null; if (!items) ajouter(absent(se.items) ? 'exercices_absents' : 'exercices_illisibles');
  var derniere = null, mesure = 0, estimee = 0, estimeeEtablie = true, partEstimee = false, efforts = [], nonJustifie = false, mesureIncoherente = false;
  (items || []).forEach(function (it) {
    var sets = objet(it) && Array.isArray(it.sets) ? it.sets : null; if (!sets) { ajouter('exercice_illisible'); return; }
    sets.forEach(function (s) {
      if (!objet(s) || !s.done) return;
      R.series.validees++;
      var decl = declaree(s), t = instant(s.ts);
      if (decl) R.series.declarees++;
      // l'instant de chaque série validée est contrôlé, déclarée ou non : une séance dont un instant est faux n'est pas fiable
      if (t === null) { R.series.sansInstant++; ajouter(absent(s.ts) ? 'serie_sans_instant' : 'instant_de_serie_invalide'); }
      else { futur(t); if (debut !== null && t < debut) ajouter('serie_avant_le_debut'); if (fin !== null && t > fin) ajouter('serie_apres_la_fin');
        if (!decl) { R.series.datees++; if (derniere === null || t > derniere) derniere = t; } }
      if (decl) return;
      // effort chronométré (mode guidé, exercices au temps) : une mesure, donnée à part, jamais mélangée à la durée d'entraînement
      var res = objet(s.resultat) ? s.resultat : null, d = res ? res.dureeEffortMs : undefined, e = s.effort, ed = null, ef = null, bornes = false;
      if (!absent(e)) {
        if (!objet(e)) ajouter('instant_d_effort_invalide');
        else { ed = instant(e.debut); ef = instant(e.fin);
          if (ed === null || ef === null) ajouter('instant_d_effort_invalide');
          else { bornes = true; futur(ed); futur(ef);
            if (ef < ed || (debut !== null && ed < debut) || (fin !== null && ef > fin)) ajouter('effort_hors_de_la_seance');
            if (t !== null && (ed > t || ef > t)) ajouter('effort_apres_la_validation'); } }
      }
      if (absent(d)) { R.series.effortNonMesure++; return; }
      var dv = dureePositive(d);
      if (dv === null) { R.series.effortNonMesure++; ajouter('duree_d_effort_invalide'); return; }
      // règle 6 : la durée d'un effort tient entre ses bornes ; sans bornes, entre le début de la séance et la validation de la série
      var place = bornes ? ef - ed : (debut !== null && t !== null ? t - debut : null);
      // règle 9 : sans bornes, sans début ou sans instant de validation, rien ne justifie cette durée ; elle n'est pas comptée
      if (place === null) { R.series.effortNonMesure++; nonJustifie = true; noterMesure('duree_d_effort_non_justifiee'); return; }
      if (place >= 0 && dv > place + TOLERANCE_HORLOGES_MS) { R.series.effortNonMesure++; ajouter('duree_d_effort_superieure_a_ses_bornes'); return; }
      R.series.effortMesure++; mesure += dv;
      efforts.push({ a: bornes ? ed : debut, b: bornes ? ef : t, d: dv, bornes: bornes });
      // règle 10 : part de cet effort que le moteur sportif a lui-même estimée
      var inc = res.incertainMs, iv = absent(inc) ? null : dureePositive(inc);
      if (!absent(inc) && iv === null) { partEstimee = true; estimeeEtablie = false; noterMesure('part_estimee_invalide'); }
      else if (iv !== null && iv > dv) { partEstimee = true; mesureIncoherente = true; noterMesure('part_estimee_superieure_a_l_effort'); }
      else if (iv !== null && iv > 0) { partEstimee = true; estimee += iv; }
      if (res.source === 'temps_estime') { partEstimee = true; if (!(iv !== null && iv > 0)) { estimeeEtablie = false; noterMesure('part_estimee_inconnue'); } }
    });
  });
  if (!R.series.validees) ajouter('aucune_serie_validee');
  else if (derniere === null && !R.series.sansInstant) ajouter('series_declarees_seulement');

  // ---- calculs ----
  // règle 8 : aucun effort compté deux fois
  if (efforts.length > 1) {
    var parDebut = efforts.filter(function (e) { return e.bornes; }).sort(function (x, y) { return x.a - y.a; }), finMax = null;
    parDebut.forEach(function (e) { if (finMax !== null && e.a < finMax - TOLERANCE_HORLOGES_MS) ajouter('efforts_qui_se_chevauchent'); if (finMax === null || e.b > finMax) finMax = e.b; });
    if (debut !== null) { var cumul = 0, rang = 0;
      efforts.slice().sort(function (x, y) { return x.b - y.b || y.d - x.d; }).forEach(function (e) { cumul += e.d; rang++; if (cumul > e.b - debut + TOLERANCE_HORLOGES_MS * rang) ajouter('efforts_superieurs_au_temps_ecoule'); }); }
  }
  if (R.series.effortMesure > 0) {
    if (!nombre(mesure) || mesure < 0 || !nombre(estimee)) ajouter('calcul_incoherent');
    else if (R.horlogeMs !== null && mesure > R.horlogeMs + TOLERANCE_HORLOGES_MS * R.series.effortMesure) ajouter('mesure_superieure_a_la_seance');
  }
  var a = null, h = null;
  if (!motifs.length && derniere !== null) {
    a = derniere - debut; h = fin - derniere;
    if (!(nombre(a) && a >= 0 && nombre(h) && h >= 0)) { a = null; h = null; ajouter('calcul_incoherent'); }
  }

  // ---- sorties ----
  if (R.incoherences.length) { R.nature = 'incoherente'; R.natureMesure = 'incoherente'; R.horlogeMs = null; }
  else {
    if (a !== null) { R.nature = 'estimee'; R.entrainementMs = a; R.horsEntrainementMs = h; if (R.reference === 'fournie') R.pourDepenseMs = a; }
    if (mesureIncoherente) R.natureMesure = 'incoherente';              // règle 10 : rien de la mesure ne sort
    else if (nonJustifie) R.natureMesure = 'inconnue';                  // règle 9 : la somme n'est pas rendue s'il y manque un effort
    else if (R.series.effortMesure > 0) { R.mesureMs = mesure; R.natureMesure = partEstimee ? 'mesuree_en_partie_estimee' : 'mesuree'; R.mesureEstimeeMs = estimeeEtablie ? estimee : null; }
  }
  // règle 7 : dernier contrôle de tout ce qui sort
  var sorties = ['entrainementMs', 'pourDepenseMs', 'horlogeMs', 'horsEntrainementMs', 'mesureMs', 'mesureEstimeeMs'], bon = true;
  sorties.forEach(function (k) { var v = R[k]; if (v !== null && !(nombre(v) && v >= 0)) bon = false; });
  if (R.entrainementMs !== null && (R.horlogeMs === null || R.entrainementMs > R.horlogeMs)) bon = false;
  if (R.pourDepenseMs !== null && R.pourDepenseMs !== R.entrainementMs) bon = false;
  if (R.mesureEstimeeMs !== null && (R.mesureMs === null || R.mesureEstimeeMs > R.mesureMs)) bon = false;
  if (!bon) { sorties.forEach(function (k) { R[k] = null; }); R.nature = 'incoherente'; R.natureMesure = 'incoherente'; ajouter('sortie_incoherente'); }
  return figer(R);
}
// Aucune erreur ne sort : un objet piégé (accès qui lève une erreur) donne une lecture incohérente, sans durée.
function lire(se, ref) { try { return lecture(se, ref); } catch (e) { return illisible(); } }
var api = Object.freeze({ VERSION: VERSION, REVISION: REVISION, INSTANT_MIN: INSTANT_MIN, TOLERANCE_HORLOGES_MS: TOLERANCE_HORLOGES_MS, lire: lire });
if (typeof module !== 'undefined' && module.exports) module.exports = api; else racine.QuestDurees = api;
})(typeof window !== 'undefined' ? window : this);
