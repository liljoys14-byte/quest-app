/* Quest — Entraînement, lot 2 : SOCLE TECHNIQUE (autorisé par Kenny le 21/12/2026, branche isolée seulement).
 *
 * Ce fichier ne dessine RIEN (le menu M01 est dans entrainement/m01.js, ajouté le 21/12 après validation du lot artistique). Il prépare le menu M01 (S'entraîner, Comprendre son corps, Grimoire ; Mes séances, Progression,
 * Historique ; bandeau de reprise) sans l'afficher :
 *  1. BASCULE « nouvel Entraînement », ÉTEINTE PAR DÉFAUT. L'allumer prend d'abord un point de restauration confirmé
 *     (« avant le nouvel Entraînement ») ; l'éteindre est un simple changement d'affichage, aucune donnée touchée.
 *  2. REGISTRE DES ÉCRANS. Tant qu'aucun écran n'est enregistré (c'est le cas dans ce commit), la bascule allumée ne change
 *     rien : l'écran Entraînement actuel reste affiché. Aucun écran fictif, aucun bouton sans fonction réelle.
 *  3. FAÇADE EN LECTURE SEULE : ce que M01 affichera (reprise, Mes séances, Progression, Historique), calculé par les MÊMES
 *     fonctions que l'écran actuel (fournies par app.js). Elle ne lit pas le stockage, n'écrit rien, ne calcule aucune règle
 *     d'XP ni de physiologie.
 *  4. COMMANDES : les mêmes gestes que l'écran actuel (fournis par app.js, un seul code pour les deux).
 *
 * Hors périmètre, non touchés : seance.js (moteur sportif), donnees.js (protections des données), moteur.js, compte.js,
 * l'accueil, l'AAE (aucune dépendance), les barèmes, la direction artistique.
 */
(function (G) {
'use strict';
const CLE = 'quest_entrainement';            // préférence d'affichage, comme quest_accueil : 'nouveau' ou 'ancien' ; absente = éteinte
const MOTIF_POINT = 'avant le nouvel Entraînement';
const ECRANS_PREVUS = ['menu', 'seances', 'progression', 'historique', 'corps', 'grimoire']; // M01, ses trois destinations distinctes (Q20, 21/12) et ses deux voies en consultation
let api = null;                               // fourni par app.js après charger()
const ecrans = new Map();                     // nom -> { afficher(racine, facade) } : vide dans ce commit

function lireCle() { try { return G.localStorage.getItem(CLE); } catch (e) { return null; } }
function ecrireCle(v) { try { G.localStorage.setItem(CLE, v); return G.localStorage.getItem(CLE) === v; } catch (e) { return false; } }

/* ---------- 1. bascule ---------- */
function actif() { return lireCle() === 'nouveau'; }
// Allumer : point de restauration CONFIRMÉ d'abord (relu dans IndexedDB par pointObligatoire), sinon rien ne change.
async function activer() {
  if (!api) return { ok: false, raison: 'non_installe' };
  if (actif()) return { ok: true, deja: true };
  let pt; try { pt = await api.point(MOTIF_POINT); } catch (e) { pt = { ok: false }; }
  if (!pt || !pt.ok) return { ok: false, raison: 'point_refuse' };
  if (!ecrireCle('nouveau')) return { ok: false, raison: 'choix_non_enregistre' };
  return { ok: true, point: pt.id || null };
}
// Éteindre : simple changement d'affichage, aucun point, aucune donnée du joueur touchée.
function desactiver() { if (lireCle() === null) return { ok: true, deja: true }; return ecrireCle('ancien') ? { ok: true } : { ok: false, raison: 'choix_non_enregistre' }; }

/* ---------- 2. registre des écrans ---------- */
function enregistrer(nom, ecran) {
  if (!ECRANS_PREVUS.includes(nom)) throw new Error('Écran inconnu du lot 2 : ' + nom);
  if (!ecran || typeof ecran.afficher !== 'function') throw new Error('Écran sans fonction afficher : ' + nom);
  ecrans.set(nom, ecran);
}
// L'écran à montrer à la place de l'écran actuel : seulement si la bascule est allumée ET si l'écran existe vraiment.
function ecran(nom) { return actif() && ecrans.has(nom) ? ecrans.get(nom) : null; }

/* ---------- 3. façade en lecture seule ---------- */
const S_ = () => api.etat();
const SEPT_J = 7 * 864e5;
function seriesDe(A) { let faites = 0, total = 0; for (const it of (A.items || [])) for (const s of (it.sets || [])) { if (!s) continue; total++; if (s.done) faites++; } return { faites, total }; }
// Bandeau de reprise : visible seulement quand une séance est active (Q20). null sinon.
function reprise() {
  const A = S_().active; if (!A) return null;
  const n = seriesDe(A), inst = api.instantane ? api.instantane() : null;
  return { id: A.id, nom: A.nom || '', debut: A.debut || null, exercices: (A.items || []).length, seriesFaites: n.faites, seriesTotal: n.total,
    etat: inst ? inst.state : null, ailleurs: !!(inst && inst.ailleurs) };
}
// Mes séances : brouillon et modèles enregistrés (rien d'autre).
function mesSeances() {
  const S = S_(), p = S.plan;
  return {
    brouillon: !S.active && !api.brouillonVide(p) ? { nom: p.nom || api.autoNom(p.items), exercices: p.items.length } : null,
    modeles: (S.modeles || []).map(m => ({ id: m.id, nom: m.nom, exercices: m.items.length, minutes: api.estimeMin(m.items), indisponibles: api.nbInconnus(m.items) }))
  };
}
// Progression : les chiffres de l'écran actuel, sur 7 jours glissants (aucune nouvelle formule ; Q24 reste ouverte).
function progression(now) {
  const t = Number.isFinite(now) ? now : Date.now(), S = S_(), wk = (S.seances || []).filter(s => s.fin >= t - SEPT_J);
  return { seances7j: wk.length, series7j: wk.reduce((a, s) => a + api.nbS(s), 0), xp7j: wk.reduce((a, s) => a + (+s.xp || 0), 0),
    seriesParMuscle: api.semaine(t), stats: api.statsSemaine(t) };
}
// Historique : les séances terminées, de la plus récente à la plus ancienne.
function historique(n) {
  const L = [...(S_().seances || [])].reverse(), k = Number.isInteger(n) && n >= 0 ? n : L.length;
  return L.slice(0, k).map(s => ({ id: s.id, nom: s.nom, debut: s.debut || null, fin: s.fin || null, series: api.nbS(s),
    volume: s.volume || 0, records: (s.records || []).length, xp: Number.isFinite(s.xp) ? s.xp : null }));
}

// Âme du joueur pour l'en-tête de M01 : SA morphologie réelle (image fournie par app.js), et son sexe pour choisir
// la version masculine ou féminine des illustrations (décision de Kenny, 21/12 16 h 20).
function ame() { const k = (S_().profil || {}).corps || ''; return { src: api.image ? api.image() : null, sexe: k.startsWith('fille_') ? 'fille' : 'garcon', corps: k }; }

/* ---------- 4. commandes (le code de l'écran actuel, fourni par app.js) ---------- */
const commande = nom => (...a) => { if (!api || !api.commandes || typeof api.commandes[nom] !== 'function') return false; api.commandes[nom](...a); return true; };

function installer(a) { api = a; }
G.QuestEntrainement = Object.freeze({
  CLE, MOTIF_POINT, ECRANS_PREVUS,
  installer, actif, activer, desactiver, enregistrer, ecran,
  reprise, mesSeances, progression, historique, ame,
  reprendre: commande('reprendre'), nouvelleSeance: commande('nouvelle'), reprendreBrouillon: commande('brouillon'),
  lancerModele: commande('lancer'), modifierModele: commande('modifier'), supprimerModele: commande('supprimer'),
  ouvrirHistorique: commande('historique'), ouvrirSeance: commande('detail'), ouvrir: commande('ouvrir')
});
})(typeof window !== 'undefined' ? window : globalThis);
