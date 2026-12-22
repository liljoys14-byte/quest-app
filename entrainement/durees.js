/* Quest, lot 4 : LECTURE UNIQUE DES DURÉES D'UNE SÉANCE (contrat des durées, version 1).
 *
 * Fonction pure : elle lit une séance enregistrée et rend ce que l'on sait de ses durées. Elle n'écrit rien, ne lit aucune horloge,
 * ne touche à aucun stockage et ne modifie jamais la séance reçue. Les historiques ne sont donc jamais réécrits ni recalculés.
 *
 * RÈGLES
 * 1. Une durée INCONNUE vaut null. Elle n'est jamais remplacée par zéro. Zéro veut dire « mesuré, et nul ».
 * 2. Durée d'entraînement (règle A) = du début de la séance à la dernière série validée et datée, hors séries seulement déclarées.
 *    Le temps écoulé entre la dernière série et « Terminer » n'en fait pas partie.
 * 3. Elle n'est rendue que si TOUS les instants de la séance sont cohérents : début, fin et instant de chaque série validée sont des
 *    nombres plausibles, dans l'ordre début ≤ série ≤ fin. Au moindre écart, la durée est inconnue et le motif est donné.
 * 4. Aucun seuil : un intervalle long au milieu d'une séance n'est ni raccourci ni requalifié. Il est seulement compté tel quel
 *    (réserve ouverte : la règle A ne règle pas les interruptions au milieu d'une séance).
 * 5. Le moteur du corps ne lit que « pourDepenseMs ». Cette valeur est soit un nombre fini, positif ou nul, soit null.
 *
 * QuestDurees.lire(seance) rend :
 *   version                 1
 *   nature                  'bornee' (deux instants enregistrés) | 'inconnue'
 *   entrainementMs          durée d'entraînement selon la règle A, ou null
 *   pourDepenseMs           la seule valeur que le moteur du corps a le droit de lire (même valeur, ou null)
 *   horlogeMs               fin moins début, ou null (durée pendant laquelle la séance est restée ouverte)
 *   horsEntrainementMs      de la dernière série à « Terminer », ou null
 *   mesureMs                somme des efforts chronométrés (mode guidé, exercices au temps), ou null si aucun effort n'a été mesuré
 *   interruptionsConnuesMs  toujours null aujourd'hui : aucune interruption de séance n'est enregistrée (inconnu, et non zéro)
 *   series                  { validees, datees, declarees, sansInstant, effortMesure, effortNonMesure }
 *   motifs                  liste des raisons pour lesquelles une valeur est inconnue (vide si tout est cohérent)
 */
(function (racine) {
'use strict';
var VERSION = 1;
// Un instant est un nombre de millisecondes depuis 1970. Quest n'existait pas avant 2020 : un instant antérieur (zéro, secondes prises
// pour des millisecondes, valeur tronquée) n'est pas un instant enregistré par l'app. Ce n'est pas un seuil sur les durées.
var INSTANT_MIN = Date.UTC(2020, 0, 1);
function instant(x) { return typeof x === 'number' && isFinite(x) && x >= INSTANT_MIN && x <= 8.64e15 ? x : null; }
function absent(x) { return x === undefined || x === null; }
function dureePositive(x) { return typeof x === 'number' && isFinite(x) && x >= 0 ? x : null; }
function declaree(s) { return !!(s.declare || s.mode === 'declare' || (s.resultat && typeof s.resultat === 'object' && s.resultat.source === 'declare')); }

function lire(se) {
  var motifs = [], ajouter = function (m) { if (motifs.indexOf(m) < 0) motifs.push(m); };
  var R = { version: VERSION, nature: 'inconnue', entrainementMs: null, pourDepenseMs: null, horlogeMs: null, horsEntrainementMs: null,
    mesureMs: null, interruptionsConnuesMs: null,
    series: { validees: 0, datees: 0, declarees: 0, sansInstant: 0, effortMesure: 0, effortNonMesure: 0 }, motifs: motifs };
  if (!se || typeof se !== 'object' || Array.isArray(se)) { ajouter('seance_illisible'); return R; }

  var debut = instant(se.debut), fin = instant(se.fin);
  if (debut === null) ajouter(absent(se.debut) ? 'debut_absent' : 'debut_invalide');
  if (fin === null) ajouter(absent(se.fin) ? 'fin_absente' : 'fin_invalide');
  if (debut !== null && fin !== null) { if (fin < debut) ajouter('fin_avant_debut'); else R.horlogeMs = fin - debut; }

  var items = Array.isArray(se.items) ? se.items : null; if (!items) ajouter('exercices_illisibles');
  var derniere = null, mesure = 0;
  (items || []).forEach(function (it) {
    var sets = it && typeof it === 'object' && Array.isArray(it.sets) ? it.sets : null; if (!sets) { ajouter('exercice_illisible'); return; }
    sets.forEach(function (s) {
      if (!s || typeof s !== 'object' || !s.done) return;
      R.series.validees++;
      var decl = declaree(s), t = instant(s.ts);
      if (decl) R.series.declarees++;
      // l'instant de chaque série validée est contrôlé, déclarée ou non : une séance dont un instant est faux n'est pas fiable
      if (t === null) { R.series.sansInstant++; ajouter(absent(s.ts) ? 'serie_sans_instant' : 'instant_de_serie_invalide'); }
      else { if (debut !== null && t < debut) ajouter('serie_avant_le_debut'); if (fin !== null && t > fin) ajouter('serie_apres_la_fin');
        if (!decl) { R.series.datees++; if (derniere === null || t > derniere) derniere = t; } }
      if (decl) return;
      // effort chronométré (mode guidé, exercices au temps) : une mesure, donnée à part, jamais mélangée à la durée d'entraînement
      var d = s.resultat && typeof s.resultat === 'object' ? s.resultat.dureeEffortMs : undefined, e = s.effort;
      if (absent(d)) R.series.effortNonMesure++;
      else if (dureePositive(d) === null) { R.series.effortNonMesure++; ajouter('duree_d_effort_invalide'); }
      else { R.series.effortMesure++; mesure += d; }
      if (e && typeof e === 'object') { var ed = instant(e.debut), ef = instant(e.fin);
        if (ed === null || ef === null) ajouter('instant_d_effort_invalide');
        else if (ef < ed || (debut !== null && ed < debut) || (fin !== null && ef > fin)) ajouter('effort_hors_de_la_seance'); }
    });
  });
  if (R.series.effortMesure > 0) R.mesureMs = mesure;
  if (!R.series.validees) ajouter('aucune_serie_validee');
  else if (derniere === null && !R.series.sansInstant) ajouter('series_declarees_seulement');

  // Règle 3 : la durée n'est rendue que si rien n'est incohérent.
  if (!motifs.length && derniere !== null) {
    var a = derniere - debut, h = fin - derniere;
    if (isFinite(a) && a >= 0 && isFinite(h) && h >= 0) { R.nature = 'bornee'; R.entrainementMs = a; R.pourDepenseMs = a; R.horsEntrainementMs = h; }
    else ajouter('calcul_incoherent');
  }
  return R;
}
var api = { VERSION: VERSION, INSTANT_MIN: INSTANT_MIN, lire: lire };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else racine.QuestDurees = api;
})(typeof window !== 'undefined' ? window : this);
