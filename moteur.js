/* Quest — moteur du corps, quêtes intelligentes et stats (MASTER_PROJECT.md §8)
 * Module autonome à charger APRÈS app.js : <script src="moteur.js"></script>
 * Il se branche sur Quest.hooks ('bilan:termine', 'seance:terminee', 'serie:validee', 'ame:changee')
 * et expose :
 *   Quest.moteur.etat()            -> { gras, maigre, poids, bf, fmi, ffmi, cran, corps, muscles{zone:kg}, curseurs{zone:0..1}, estime:true }
 *   Quest.moteur.pesee(kg)          -> enregistre une pesée (balance = ancre de vérité)
 *   Quest.moteur.mensurations({taille, cou, hanches})  (cm)
 *   Quest.moteur.repas({prot, kcal})  -> ajoute au jour courant (kcal facultatif : mode léger = protéines seules)
 *   Quest.moteur.gainsDuJour()      -> { muscle_g:[min,max], gras_g:[min,max], seriesEfficaces, prot, bilanKcal|null, texte }
 *   Quest.moteur.bilanSemaine()     -> force le bilan (normalement automatique le lundi)
 *   Quest.moteur.apercuSeance(se)   -> gainsDuJour() tel qu'il sera une fois cette séance comptée, sans rien enregistrer (lot 1B, audit B02)
 *   Quest.moteur.seanceComptee(id)  -> true si la contribution de cette séance au journal du corps est ENREGISTRÉE (lot 1B, A1) ;
 *                                      pour une course : seanceComptee('course:' + id). Quest.moteur.actif() -> le moteur est initialisé.
 *   Quest.moteur.contribution(id)   -> null ou { etat : 'comptee' | 'en_attente' | 'ecartee', attente, jour, kcal, horsCalcul } (lot 4) ;
 *                                      kcal null = dépense inconnue (jamais zéro) ; horsCalcul = inscrite sous un jour déjà traité ;
 *   Quest.moteur.enAttente()        -> contributions en attente [{ cle, attente, depuis, ancienne, source, seriesInscrites, debutArrive }] ; Quest.moteur.reconcilier()
 *                                      les représente (appelé par app.js au démarrage) et rend { vues, reconciliees, restantes, sansSource, tardives }.
 *   Quest.moteur.tardives()         -> dépenses comptées après coup [{ cle, jour, kcal, le, source }] (au journal, hors calcul du corps) ;
 *   Quest.moteur.suspension()       -> null, ou { depuis, date, ecart, jours, premier, plafond, seances, pesees } quand la date du téléphone est à
 *                                      confirmer (deux journées ou plus à appliquer d'un coup) : le corps est en pause, rien n'est appliqué ;
 *   Quest.moteur.confirmerDate()    -> 'confirmee' | 'inutile' | 'changee' | 'echec' ; etat().enPause vaut true pendant la suspension ;
 *   Quest.moteur.cloreVerifie(id, attendu), reconcilierVerifie(), confirmerDateVerifie(attendu) -> promesses : le résultat ENREGISTRÉ, une fois stable ;
 *   contribution(id) dit aussi : seriesInscrites (les séries sont-elles au journal ?) et attendait (motif d'une attente close).
 *   Chaque contribution d'une séance ou d'une course est liée à son identifiant (M.contrib) et n'est comptée qu'une fois.
 *   Deux onglets qui écrivent le journal au même instant (lot 1B, audit B05) : voir « écritures simultanées » plus bas.
 *   Quest.quetes.generer()          -> { Jour:[q], Semaine:[q], Mois:[q] } ; q = {id, nom, prog, cible, unite, pct, xp, effet, fin}
 *   Quest.quetes.reclamer(q)        -> XP gagnée (une seule fois par quête et par période), émet 'quete:reussie'
 * PRÉREQUIS dans app.js : window.Quest.exos = EXI (zones et mode de chaque exercice).
 *   Quest.stats.calculer()          -> { Force, Vitesse, Endurance, Esquive, Précision, Mana, PV } (sur 100, provisoire)
 *   Quest.arene.combat(a, b)        -> combat déterministe (pour plus tard), { gagnant, tours, journal }
 * Événements émis : 'corps:maj' (après chaque séance), 'corps:bilan' ({avant, apres, changement}).
 * Toutes les constantes CAL sont des choix de conception à calibrer. Tout ce qui sort est une ESTIMATION.
 */
(function () {
'use strict';
const Q = window.Quest; if (!Q || !Q.hooks) { console.error('moteur.js : charger après app.js'); return; }
const H = Q.hooks, J = 864e5;

/* ---------- constantes (sources : MASTER §8.6) ---------- */
const KCAL_GRAS = 39.5e3 / 4.184, KCAL_MAIGRE = 7.6e3 / 4.184, FORBES_C = 10.4;
const NAP_HORS_SPORT = 1.35;               // CAL
const BAS = ['quadriceps', 'ischios', 'fessiers', 'mollets'];
const CRANS = {
  garcon: [[3, 'tres_mince'], [4.5, 'mince'], [6, 'moyen'], [9, 'enrobe'], [12, 'forte'], [15, 'tres_fort'], [99, 'obesite']],
  fille: [[5, 'tres_mince'], [7, 'mince'], [9, 'moyenne'], [13, 'enrobee'], [17, 'forte'], [21, 'tres_forte'], [99, 'obesite']]
};                                          // FMI, Kelly et al. 2009 ; « normal » coupé en deux
const MORPHO = { garcon: { fmiMax: 6, ffmi: 21, sec: 3.5, puissant: 22.5, massif: 24 }, fille: { fmiMax: 9, ffmi: 17, sec: 5.5, puissant: 19.5 } }; // CAL
const REF_MUSCLE_KG = 1.0;                  // CAL : 1 kg gagné sur une zone = curseur à fond

/* ---------- utilitaires ---------- */
const jour = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const debutJour = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const lundi = t => { const d = new Date(debutJour(t)); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const r1 = x => Math.round(x * 10) / 10;
const KEY = 'quest_moteur';
let M = null;
let trace = null;   // lot 1B (A1) : le texte exact que cet onglet a lu ou écrit en dernier sous KEY
const sauver = () => { try { const t = JSON.stringify(M); localStorage.setItem(KEY, t); trace = t; return true; } catch (e) { return false; } };
const charger = () => { try { trace = localStorage.getItem(KEY); M = JSON.parse(trace || 'null'); } catch (e) { M = null; } };
/* ---------- lot 1B (arbitrage A1) : une contribution au journal du corps = un identifiant de séance ----------
 * M.contrib range, sous l'identifiant de chaque séance (ou « course:<identifiant> »), ce que cette séance a apporté au journal :
 * { j: jour, s: séries efficaces par zone, k: kcal, le: date }. Cette marque est écrite DANS LE MÊME enregistrement que le journal :
 * les deux sont donc enregistrés ensemble, ou pas du tout. Une séance déjà marquée n'est jamais ajoutée une seconde fois, quel que soit
 * le nombre de fois où « seance:terminee » est émis (reprise après coupure, second onglet, nouvel essai).
 * Si l'enregistrement a été modifié par quelqu'un d'autre depuis la dernière lecture ou écriture de cet onglet (autre onglet,
 * restauration), la contribution part de cet état ENREGISTRÉ, pas de la copie en mémoire. Sinon rien ne change par rapport à avant.
 * Aucune formule n'est modifiée : les séries efficaces et la dépense sont calculées exactement comme avant. */
const objet = t => { try { const m = JSON.parse(t || 'null'); return m && typeof m === 'object' && !Array.isArray(m) ? m : null; } catch (e) { return null; } };
const enregistre = () => { try { return objet(localStorage.getItem(KEY)); } catch (e) { return null; } };
const CONTRIB_JOURS = 120;   // durée de garde des marques (le registre de fin de séance de l'app est purgé à 60 jours)
// Lot 4 (complément des durées) : une séance ou une course dont la date de début n'est pas un instant enregistrable (absente, non
// numérique, hors du calendrier, antérieure à 2020) n'est inscrite sous AUCUN jour du journal : ni « NaN-NaN-NaN », ni 1970, ni un jour
// inventé. Elle est seulement marquée comme traitée (j : null, rien d'ajouté), pour ne pas être représentée à chaque ouverture.
// Elle reste dans l'historique de l'app, que le moteur du corps ne touche jamais.
const INSTANT_MIN = Date.UTC(2020, 0, 1);
const dateInscriptible = t => typeof t === 'number' && Number.isFinite(t) && t >= INSTANT_MIN && t <= 8.64e15;
const jourValide = j => typeof j === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(j);
// Signal technique, donné UNE fois par page et par motif (console et évènement « quest:anomalie-technique »). Il n'affiche rien.
const signales = new Set();
function signalTechnique(motif, detail) { if (signales.has(motif)) return; signales.add(motif);
  try { console.warn('[Quest] anomalie technique : ' + motif); window.dispatchEvent(new CustomEvent('quest:anomalie-technique', { detail: Object.freeze(Object.assign({ source: 'moteur', motif }, detail || {})) })); } catch (e) {} }
/* ---------- lot 4 (contre-audit du 23 décembre, 15 h 21) : CONTRIBUTION EN ATTENTE ----------
 * Une contribution que seule une anomalie d'horloge ou l'absence du module des durées empêche d'établir n'est pas « comptée pour de bon ».
 * Sa marque porte « attente » : 'horloge' (un instant de la séance est dans le futur de l'appareil, ou l'heure de l'appareil est invalide),
 * 'module_absent' (entrainement/durees.js n'est pas chargé) ou 'date_future' (le début lui-même est dans le futur de l'appareil).
 *   - 'date_future' : RIEN n'est inscrit au journal (ni séries, ni dépense) : aucun jour qui n'est pas encore arrivé ne reçoit de contribution.
 *   - 'horloge' et 'module_absent' : les séries efficaces sont inscrites tout de suite, sous le jour du début (elles ne dépendent pas des
 *     durées) ; la dépense seule attend. La marque garde ce qui est déjà inscrit (j, s) : cela ne sera jamais inscrit une seconde fois.
 * reconcilier() représente chaque contribution en attente, à partir de la séance ou de la course de l'historique (lue, jamais modifiée) :
 * au démarrage de l'app, après chaque fin de séance et quand la page redevient visible. Dès que l'empêchement a disparu, ce qui manquait
 * est inscrit UNE fois et la marque devient définitive. Tant qu'il dure, rien ne change et rien n'est écrit.
 * Une durée inconnue ou incohérente pour une autre raison (données absentes ou contradictoires) reste définitive, comme avant : l'attendre
 * n'y changerait rien. L'historique, l'XP, les quêtes et les suites de jours ne dépendent pas de ces marques : ils ne sont ni lus ni
 * modifiés ici.
 *
 * Contre-audit du lot 4-C (23 décembre, 20 h 02) :
 *  - BASE DE CALCUL. La marque en attente note « base » : le poids du modèle au moment où la contribution a été présentée la première
 *    fois. La dépense réconciliée plus tard est calculée avec cette base : c'est exactement la valeur qu'aurait donnée la contribution
 *    immédiate, même si le poids du modèle a changé entre-temps (jour traité, bilan de la semaine).
 *  - JOUR DÉJÀ TRAITÉ. Une dépense inscrite sous un jour que le moteur a déjà traité (réconciliation le lendemain ou plus tard) est
 *    notée au journal de ce jour, et sa marque porte « tardive » : elle n'a pas pesé sur le bilan de ce jour. L'ÉTAT DU CORPS N'EST
 *    PAS RECALCULÉ : aucun jour passé n'est rejoué, aucun bilan de semaine n'est refait. Les séries, elles, comptent comme toujours
 *    dans les sept jours glissants des jours suivants.
 *  - ÉCRITURES CONCURRENTES. La résolution d'une attente est notée comme une action rejouable (« resout ») : effacée par l'écriture
 *    d'un autre onglet, elle est refaite par verifierOps() sur l'état enregistré, sans jamais inscrire deux fois les séries ni la dépense.
 *  - CONSERVATION. Une marque en attente n'est plus oubliée après 120 jours : elle est gardée tant qu'elle n'est pas résolue
 *    (les marques définitives sont toujours oubliées après 120 jours, comme avant). Au-delà de 120 jours elle est dite « ancienne ».
 *    Si la séance ou la course n'est plus dans l'historique, elle reste en attente, signalée « sans source » : rien n'est inventé. */
const ATTENTES = ['horloge', 'module_absent', 'date_future', 'date_a_confirmer'], TOLERANCE_FUTUR_MS = 1000;   // 'date_a_confirmer' : séance terminée pendant une suspension (voir plus bas)
const enAttente = m => !!(m && typeof m === 'object' && ATTENTES.includes(m.attente));
const dateFuture = t => t > Date.now() + TOLERANCE_FUTUR_MS;
const registre = () => { if (!M.contrib || typeof M.contrib !== 'object' || Array.isArray(M.contrib)) M.contrib = {}; return M.contrib; };
const purger = () => { for (const [k, v] of Object.entries(M.contrib)) if (!v || (!enAttente(v) && !(Date.now() - v.le < CONTRIB_JOURS * J))) delete M.contrib[k]; };   // une attente n'est jamais oubliée en silence
const baseDe = m0 => m0 && typeof m0.base === 'number' && Number.isFinite(m0.base) && m0.base > 0 ? m0.base : M.gras + M.maigre;   // poids du modèle noté à la première présentation, sinon poids actuel
/* JOURNÉES DÉJÀ COMPTÉES (arbitrage du 24/12). Une journée n'est appliquée au corps qu'UNE fois, quoi que fasse l'horloge du
 * téléphone (heure reculée puis remise, changement de fuseau, allers et retours). « dernierJour » suit toujours la date du téléphone
 * et peut donc reculer ; ce qui fait foi est le registre M.appliques (une entrée par journée appliquée, 400 au plus) et M.plancher
 * (toutes les journées d'avant sont tenues pour appliquées : celles d'avant ce registre, puis celles qui en sortent). Aucune formule
 * n'est touchée, aucune journée passée n'est recalculée. */
const APPLIQUES_MAX = 400;
const applique = d => jourValide(d) && (!!(M.appliques && M.appliques[d]) || (jourValide(M.plancher) ? d < M.plancher : jourValide(M.dernierJour) && d < M.dernierJour));
function noterApplique(d) { if (!M.appliques || typeof M.appliques !== 'object' || Array.isArray(M.appliques)) M.appliques = {};
  M.appliques[d] = 1; const k = Object.keys(M.appliques); if (k.length <= APPLIQUES_MAX) return;
  k.sort(); for (const x of k.slice(0, k.length - APPLIQUES_MAX)) delete M.appliques[x];
  const premier = k[k.length - APPLIQUES_MAX]; if (!jourValide(M.plancher) || premier > M.plancher) M.plancher = premier; }
// Semaine d'un instant et semaine du dernier bilan, en dates (lundi) : la comparaison ne dépend plus du fuseau dans lequel le bilan a été fait.
const semaineDe = t => jour(lundi(t)), semaineBilan = () => jour(lundi(M.dernierBilan + 3.5 * J));
const jourTraite = j => applique(j) || (jourValide(j) && jourValide(M.dernierJour) && j < M.dernierJour);   // jour déjà appliqué, ou déjà dépassé (comme avant) : ce qui s'y inscrit maintenant ne pèse plus sur son bilan
/* ---------- PROTECTION CONTRE LE SAUT DE LA DATE VERS LE FUTUR (arbitrages du 24/12, 16 h 11 ; contrat révision 2) ----------
 * Appliquer une journée trop tôt est irréversible (on ne réécrit pas l'historique) ; attendre ne coûte rien. Quand DEUX journées ou
 * plus seraient appliquées d'un coup (app non ouverte depuis plus d'un jour, ou date du téléphone avancée), l'avance est SUSPENDUE
 * jusqu'à ce que le joueur confirme la date (confirmerDate) ou que la date redevienne plausible. Aucune requête réseau.
 *  - Pendant la suspension, avancer() ne fait RIEN et n'écrit rien : ni journée, ni bilan, ni « dernierJour », ni registre, ni plancher.
 *    La suspension n'est pas un état enregistré : elle se déduit des données à chaque lecture (aAppliquer).
 *  - Une séance ou une course terminée pendant la suspension est mise en attente « date_a_confirmer » : rien au journal du corps.
 *    L'historique, les séries, l'XP et les quêtes ne passent pas par ici.
 *  - confirmerDate() : 1. les estimations qui attendaient pour une autre raison (heure, module des durées, date future arrivée) et dont
 *    l'empêchement a disparu sont inscrites au journal, sans qu'aucune journée soit appliquée (« inscrire », l'avance reste interdite) ;
 *    2. l'avance est permise pour cette date (« autorise ») : journées dans l'ordre, bilans à leurs semaines, même boucle, mêmes
 *    formules, même garde-fou de 60 jours (les journées plus anciennes ne sont pas appliquées par cette avance). Chaque contribution « date_a_confirmer »
 *    est inscrite PENDANT cette avance, juste avant que sa propre journée soit appliquée, avec le poids du modèle de ce jour-là : c'est
 *    exactement ce qu'aurait donné la fin de séance sans suspension (même jour, mêmes séries, même dépense, non tardive).
 *  - « enAvance » : l'avance ne se relance pas elle-même si un abonné à « corps:bilan » rappelle le moteur pendant la boucle.
 *  - Une pesée saisie pendant la suspension ne prend pas sa référence sur le corps en pause : « attend » = dernier jour connu. Elle
 *    reçoit le poids du modèle de son jour pendant l'avance confirmée (valeur d'une pesée faite sans suspension). Si la suspension
 *    finit sans confirmation, elle est marquée « sans_confirmation » et ne sert jamais au recalage. Elle reste dans la liste.
 * Aucune formule n'est touchée ; aucune donnée existante n'est réécrite. */
const SEUIL_JOURS = 1;
let autorise = null, inscrire = false, enAvance = false, duJour = false;   // duJour : l'avance confirmée inscrit elle-même une contribution, à son jour
function aAppliquer() { const r = { n: 0, premier: null }; if (!M || !jourValide(M.dernierJour)) return r;
  const auj = jour(Date.now()); let t = Math.max(debutJour(Date.now()) - J * 60, new Date(M.dernierJour + 'T12:00:00').getTime());   // même parcours qu'avancer()
  while (jour(t) < auj) { const d = jour(t); if (!applique(d)) { r.n++; if (!r.premier) r.premier = d; } t += J; }
  return r; }
const suspendu = () => !!M && autorise !== jour(Date.now()) && aAppliquer().n > SEUIL_JOURS;
// À la confirmation, un jour plus ancien que la fenêtre des 60 jours n'est pas appliqué par cette avance : ce qui s'y inscrit est noté au journal, « hors calcul ».
// Contrat révision 3 (réserve du contre-audit de 4e1d7fc) : « hors plafond » veut dire JAMAIS APPLIQUÉ, pas « interdit ». Ces journées ne sont
// ni au registre ni sous le plancher. Si la date du téléphone revient plus tard à l'une d'elles et que le joueur la vit, elle est appliquée
// UNE fois, le lendemain, comme toute journée vécue, avec ce que son journal contient alors (une marque « hors calcul » n'est pas révisée).
// Les tenir pour appliquées gèlerait le corps jusqu'à quatre mois après une confirmation faite par erreur ; aucune journée déjà appliquée
// n'est recalculée et aucun bilan passé n'est réécrit.
const horsFenetre = j => (inscrire || duJour) && jourValide(j) && j < jour(debutJour(Date.now()) - J * 60);
// Faut-il laisser cette contribution en attente à cause de la date à confirmer ?
//  - une attente « date_a_confirmer » n'est inscrite que par l'avance confirmée elle-même, à son jour (duJour) : ni par l'étape 1 de la
//    confirmation, ni par un abonné qui rappellerait la réconciliation pendant l'avance (elle prendrait le poids d'un autre jour) ;
//  - pendant la suspension, rien de nouveau n'est inscrit, sauf la dépense d'une attente dont les séries sont déjà au journal.
const retenue = m0 => !duJour && ((!!m0 && m0.attente === 'date_a_confirmer' && (inscrire || enAvance || suspendu())) || (!enAvance && !inscrire && !(m0 && jourValide(m0.j)) && suspendu()));
// Contribution d'une séance ou d'une course terminée pendant la suspension : rien n'est inscrit. Sans identifiant, rien à quoi la rattacher.
function attendreConfirmation(cle, m0) { if (cle == null) return 'ecartee';
  if (m0) return 'attente';                                              // déjà en attente : rien à écrire
  const avant = JSON.stringify(M), now = Date.now(); M.contrib[cle] = { j: null, s: {}, k: null, attente: 'date_a_confirmer', depuis: now, le: now };   // pas de « base » : le poids du modèle sera celui du jour de la séance, à la confirmation
  if (sauverOp('contrib', { cle, j: null, s: {}, k: null, attente: 'date_a_confirmer', depuis: now })) return 'attente';
  M = JSON.parse(avant); return 'echec'; }
/* Écritures simultanées (arbitrage du 24/12, 16 h 11). Avant de clore une estimation, un onglet publie son INTENTION ; une
 * réconciliation qui voit l'intention d'un autre onglet sur cette estimation la laisse en attente. L'intention expire seule. */
const INTENT_K = 'quest_moteur_intention', INTENT_VIE = 3000, POSE = 300;
const intention = () => { try { const i = JSON.parse(localStorage.getItem(INTENT_K) || 'null'); return i && typeof i === 'object' && typeof i.o === 'string' && Math.abs(Date.now() - (+i.t || 0)) < INTENT_VIE ? i : null; } catch (e) { return null; } };
const intentionEtrangere = cle => { const i = intention(); return !!i && i.o !== ONGLET && i.cle === cle; };
// Date de début qui n'est pas un instant enregistrable : rien n'est inscrit, la marque « écartée » évite de la représenter (complément des durées).
function ecarter(cle) { signalTechnique('date_invalide');
  if (cle == null) return 'ecartee';
  const avant = JSON.stringify(M); M.contrib[cle] = { j: null, s: {}, k: null, ecartee: 'date_invalide', le: Date.now() };
  if (sauverOp('contrib', { cle, j: null, s: {}, k: null })) return 'ecartee';
  M = JSON.parse(avant); return 'echec'; }
// Début dans le futur de l'appareil : rien n'est inscrit sous ce jour. Sans identifiant, il n'y a rien à quoi rattacher l'attente.
function attendreDate(cle, m0) { signalTechnique('date_future');
  if (cle == null) return 'ecartee';
  if (m0 && m0.attente === 'date_a_confirmer' && !jourValide(m0.j) && !suspendu()) {   // la suspension a pris fin sans confirmation (date revenue) : la séance est « datée dans le futur de l'appareil »
    const av = JSON.stringify(M), dep = Number.isFinite(+m0.depuis) ? +m0.depuis : Date.now(), b = baseDe(m0); M.contrib[cle] = { j: null, s: {}, k: null, attente: 'date_future', depuis: dep, base: b, le: m0.le };
    if (sauverOp('contrib', { cle, j: null, s: {}, k: null, attente: 'date_future', depuis: dep, base: b, resout: true })) return 'attente';
    M = JSON.parse(av); return 'echec'; }
  if (m0) return 'attente';                                              // déjà en attente : rien à écrire
  const avant = JSON.stringify(M), now = Date.now(), base = M.gras + M.maigre; M.contrib[cle] = { j: null, s: {}, k: null, attente: 'date_future', depuis: now, base, le: now };
  if (sauverOp('contrib', { cle, j: null, s: {}, k: null, attente: 'date_future', depuis: now, base })) return 'attente';
  M = JSON.parse(avant); return 'echec'; }
function contribuer(cle, t, ajouter) { // rend 'ajoutee' | 'deja' | 'echec' | 'ecartee' | 'attente'
  rafraichir();
  avancer();
  const m0 = cle != null ? registre()[cle] : null;
  if (m0 && !enAttente(m0)) return 'deja';
  if (!dateInscriptible(t) || !jourValide(jour(t))) return ecarter(cle);
  if (m0 && intentionEtrangere(cle)) return 'attente';                     // un autre onglet est en train de clore cette estimation
  if (dateFuture(t)) return attendreDate(cle, m0);
  if (retenue(m0)) return attendreConfirmation(cle, m0);                 // date à confirmer : rien n'est inscrit
  const avant = JSON.stringify(M), tard = jourTraite(jour(t)) || horsFenetre(jour(t)), d = journalDu(jour(t)), marque = ajouter(d, baseDe(m0));
  if (tard) marque.tardive = true;
  if (cle != null) { registre()[cle] = { j: jour(t), ...marque, le: Date.now() }; purger(); }
  if (sauverOp('contrib', cle == null ? null : Object.assign({ cle, j: jour(t), s: marque.s, k: marque.k }, tard ? { tardive: true } : {}, m0 ? { resout: true } : {}))) return 'ajoutee';
  M = JSON.parse(avant); return 'echec';   // rien n'a été enregistré : la mémoire ne garde pas une contribution que le téléphone n'a pas prise
}
// Contribution d'une séance. Les séries efficaces et la dépense sont calculées exactement comme avant (aucune formule modifiée) ;
// seul change ce qui est fait quand la dépense ne peut pas être établie pour une raison qui peut disparaître.
function contribuerSeance(se) { // rend 'ajoutee' | 'deja' | 'echec' | 'ecartee' | 'attente'
  const cle = se.id == null ? null : String(se.id), t = se.debut;
  rafraichir();
  avancer();
  const m0 = cle != null ? registre()[cle] : null;
  if (m0 && !enAttente(m0)) return 'deja';
  if (!dateInscriptible(t) || !jourValide(jour(t))) return ecarter(cle);
  if (m0 && intentionEtrangere(cle)) return 'attente';                     // un autre onglet est en train de clore cette estimation
  if (dateFuture(t)) return attendreDate(cle, m0);
  if (retenue(m0)) return attendreConfirmation(cle, m0);                 // date à confirmer : rien n'est inscrit (une attente dont les séries sont déjà au journal garde son traitement)
  const avant = JSON.stringify(M), now = Date.now(), base = baseDe(m0), dep = depenseSeance(se, base);
  const dejaInscrites = !!(m0 && jourValide(m0.j));                       // séries inscrites lors d'un passage précédent : jamais deux fois
  if (dejaInscrites && dep.k == null && dep.attente) return 'attente';    // l'empêchement dure : rien ne change, rien n'est écrit
  const j = dejaInscrites ? m0.j : jour(t), s = dejaInscrites ? (m0.s || {}) : seriesEfficaces(se), d = journalDu(j);
  if (!dejaInscrites) for (const [zk, v] of Object.entries(s)) d.series[zk] = (d.series[zk] || 0) + v;
  let marque, rendu = 'ajoutee';
  if (dep.k != null) { d.sport += dep.k; marque = Object.assign({ j, s, k: dep.k, le: now }, jourTraite(j) || horsFenetre(j) ? { tardive: true } : {}); }
  else if (dep.attente && cle != null) { marque = { j, s, k: null, attente: dep.attente, depuis: m0 ? m0.depuis : now, base, le: m0 ? m0.le : now }; rendu = 'attente'; if (dep.attente === 'horloge') signalTechnique('horloge_incoherente'); }
  else marque = { j, s, k: null, le: now };                               // durée inconnue ou incohérente pour de bon : aucune dépense, et la marque garde k = null
  if (cle != null) { registre()[cle] = marque; purger(); }
  // l'action est toujours rejouable ; « resout » : elle complète une marque en attente (les séries déjà inscrites ne le seront pas deux fois)
  const op = cle == null ? null : Object.assign({ cle, j, s, k: marque.k }, marque.attente ? { attente: marque.attente, depuis: marque.depuis, base: marque.base } : {}, marque.tardive ? { tardive: true } : {}, m0 ? { resout: true } : {});
  if (sauverOp('contrib', op)) return rendu;
  M = JSON.parse(avant); return 'echec';
}
function contribuerCourse(c) {
  return contribuer(c.id == null ? null : 'course:' + c.id, c.debut || Date.now(), (d, kg) => {
    const km = (+c.dist || 0) / 1000, k = km * kg * 1.0, n = Math.round((+c.duree || 0) / 600);   // kg : poids du modèle, ou base notée si la course attendait
    d.sport += k;                                                        // ~1 kcal/kg/km (approximation)
    d.series.cardio = (d.series.cardio || 0) + n;                        // 10 min = 1 « série » de cardio, pour la forme Endurance (CAL)
    return { s: { cardio: n }, k };
  });
}
// Représente les contributions en attente. Rend { vues, reconciliees, restantes, sansSource, tardives }. Ne modifie ni les séances ni les courses.
function reconcilier() { const bilan = { vues: 0, reconciliees: 0, restantes: 0, sansSource: 0, tardives: 0 }; if (!M) return bilan; rafraichir();
  if (!M || !M.contrib || typeof M.contrib !== 'object' || Array.isArray(M.contrib)) return bilan;
  const S = Q.S || {}, seances = Array.isArray(S.seances) ? S.seances : [], courses = Array.isArray(S.courses) ? S.courses : [];
  for (const [cle, m] of Object.entries(M.contrib)) { if (!enAttente(m)) continue; bilan.vues++; let r = 'attente';
    try { if (cle.indexOf('course:') === 0) { const c = courses.find(x => x && x.id != null && 'course:' + x.id === cle); if (c) r = contribuerCourse(c); else bilan.sansSource++; }
      else { const se = seances.find(x => x && x.id != null && String(x.id) === cle); if (se) r = contribuerSeance(se); else bilan.sansSource++; } } catch (e) { console.error(e); }
    if (Date.now() - (+m.depuis || 0) > CONTRIB_JOURS * J && r !== 'ajoutee') signalTechnique('attente_ancienne');
    if (r === 'ajoutee' && M.contrib && M.contrib[cle] && M.contrib[cle].tardive) bilan.tardives++;   // comptée, mais sous un jour déjà traité : le corps n'est pas recalculé (à dire au joueur)
    if (r === 'ajoutee' || r === 'deja' || r === 'ecartee') bilan.reconciliees++; else bilan.restantes++; }
  if (bilan.reconciliees) { try { H.emit('corps:maj', etat()); } catch (e) { console.error(e); } }
  return bilan; }

// Clôture explicite d'une estimation en attente (arbitrage du 24/12) : le joueur renonce à l'estimation de la dépense. La marque devient
// définitive avec une dépense INCONNUE (k = null, jamais zéro) et le signe « close ». Rien d'autre ne change : les séries déjà inscrites
// restent, aucun jour n'est recalculé, la séance, l'historique et l'XP ne sont pas touchés. Rend 'close' | 'absente' | 'echec'.
// Source d'une marque (la séance ou la course encore dans l'historique) et instant de son début, s'il est enregistrable et n'est plus dans le futur de l'appareil.
const sourceDe = cle => { const S = Q.S || {}, c = cle.indexOf('course:') === 0, l = c ? S.courses : S.seances; return (Array.isArray(l) ? l : []).find(x => x && x.id != null && (c ? 'course:' + x.id : String(x.id)) === cle) || null; };
const debutArrive = src => !!src && dateInscriptible(src.debut) && jourValide(jour(src.debut)) && !dateFuture(src.debut);
/* Contre-audit du 24/12 : attente « date_future ». Rien n'avait été inscrit (ni séries ni dépense). À la clôture :
 *  - si la séance (ou la course) est encore dans l'historique et que son début n'est plus dans le futur de l'appareil, ses séries sont
 *    inscrites sous son jour, une seule fois, comme elles l'auraient été à la fin de la séance ; seule la dépense reste inconnue ;
 *  - sinon rien n'est inscrit : la marque close garde j = null, ce qui se lit « séries absentes du journal du corps » (contribution().seriesInscrites).
 * Dans tous les cas la séance, ses séries, l'historique et l'XP ne sont pas touchés ; aucun jour n'est recalculé. */
// attendu (facultatif) : la situation que la confirmation a présentée au joueur { attente, seriesInscrites, debutArrive }. Si la situation
// enregistrée n'est plus celle-là, rien n'est écrit et la fonction rend 'changee'. Une attente « date_a_confirmer » ne se clôt pas
// PENDANT la pause ('suspendue') : confirmer ou corriger la date la résout. Rend 'close' | 'absente' | 'echec' | 'changee' | 'suspendue'.
// Réserve du contre-audit de 4e1d7fc (24/12, 22 h 13) : la pause terminée, une attente « date_a_confirmer » peut rester (sa séance
// n'est plus dans l'historique : ni la confirmation ni la réconciliation ne peuvent l'inscrire). Elle se clôt alors comme une attente
// « date_future » : rien n'avait été inscrit ; sans source, rien n'est inscrit et rien n'est inventé (j = null, aucune série, dépense
// inconnue) ; si la séance existe encore et que son début est arrivé, ses séries sont inscrites une fois sous son jour.
function clore(id, attendu) { if (!M || id == null) return 'absente'; rafraichir(); const cle = String(id);
  const m = M && M.contrib && typeof M.contrib === 'object' && !Array.isArray(M.contrib) ? M.contrib[cle] : null; if (!enAttente(m)) return 'absente';
  if (m.attente === 'date_a_confirmer' && suspendu()) return 'suspendue';
  const rienInscrit = !jourValide(m.j) && (m.attente === 'date_future' || m.attente === 'date_a_confirmer');   // ni séries ni dépense au journal
  if (attendu && typeof attendu === 'object' && (attendu.attente !== m.attente || !!attendu.seriesInscrites !== jourValide(m.j) || (rienInscrit && !!attendu.debutArrive !== debutArrive(sourceDe(cle))))) return 'changee';
  const avant = JSON.stringify(M); let j = jourValide(m.j) ? m.j : null, s = m.s && typeof m.s === 'object' ? m.s : {};
  if (rienInscrit) { const src = sourceDe(cle);
    if (debutArrive(src)) { j = jour(src.debut); s = cle.indexOf('course:') === 0 ? { cardio: Math.round((+src.duree || 0) / 600) } : seriesEfficaces(src);
      const d = journalDu(j); for (const [zk, v] of Object.entries(s)) d.series[zk] = (d.series[zk] || 0) + v; } }
  M.contrib[cle] = { j, s, k: null, close: 'sans_estimation', attendait: m.attente, le: Date.now() };
  if (sauverOp('contrib', { cle, j, s, k: null, close: 'sans_estimation', attendait: m.attente, resout: true })) { try { H.emit('corps:maj', etat()); } catch (e) { console.error(e); } return 'close'; }
  M = JSON.parse(avant); return 'echec'; }

/* ---------- lot 1B (audit B05) : écritures simultanées du journal par deux onglets ----------
 * Lire puis écrire localStorage n'est pas une transaction : si deux onglets le font au même instant, la seconde écriture efface la
 * première. Trois protections, sans toucher à aucune formule :
 *  1. rafraichir() : avant toute modification, l'onglet repart de ce qui est ENREGISTRÉ si un autre a écrit depuis (et plus de sa
 *     copie en mémoire). Il ne reste que l'instant même de l'écriture.
 *  2. Chaque action du joueur (repas, pesée, mensurations, contribution d'une séance ou d'une course) est écrite avec un numéro
 *     d'écriture, gardé dans M.ecr (les 40 derniers), et notée dans la liste de cet onglet (sessionStorage, elle survit au rechargement).
 *  3. verifierOps() : un peu plus tard (1,5 s, et à chaque démarrage), l'onglet relit le stockage. Si le numéro n'y est plus, son
 *     écriture a été effacée par une autre : l'action est REFAITE une fois sur l'état enregistré (mêmes valeurs, rien n'est recalculé),
 *     puis vérifiée à son tour. Une contribution de séance déjà marquée n'est jamais ajoutée deux fois.
 * Une action n'est pas refaite si le journal a été remplacé en bloc depuis (restauration, nouveau bilan) : EPOQUE_K change à chaque
 * remplacement, et chaque action note la valeur qu'il avait quand elle a été faite (aucune comparaison d'horloge). */
const OPS_K = 'quest_journal_ops', EPOQUE_K = 'quest_moteur_remplace', ECR_MAX = 40, OPS_DELAI = 1500, OPS_VIE = 864e5;
const ONGLET = Math.random().toString(36).slice(2, 8); let nEcr = 0, opsMinuteur = null;
function rafraichir() { let brut = null; try { brut = localStorage.getItem(KEY); } catch (e) {}
  if (brut != null && brut !== trace) { const frais = objet(brut); if (frais) { M = frais; trace = brut; return true; } } return false; }
const opsLire = () => { try { const l = JSON.parse(sessionStorage.getItem(OPS_K) || '[]'); return Array.isArray(l) ? l.filter(o => o && typeof o === 'object' && o.w && o.type) : []; } catch (e) { return []; } };
const opsEcrire = l => { try { if (l.length) sessionStorage.setItem(OPS_K, JSON.stringify(l)); else sessionStorage.removeItem(OPS_K); } catch (e) {} };
const epoque = () => { try { return localStorage.getItem(EPOQUE_K) || ''; } catch (e) { return ''; } };
// Le journal vient d'être remplacé en bloc : les actions notées avant ne doivent plus être refaites (dans aucun onglet).
const remplace = () => { try { localStorage.setItem(EPOQUE_K, Date.now().toString(36) + '.' + Math.random().toString(36).slice(2, 8)); } catch (e) {} opsEcrire([]); };
// Écrit le journal avec un numéro d'écriture. a = ce qu'il faut pour refaire l'action (null : action non rejouable, rien n'est noté).
function sauverOp(type, a, ancienne) { if (!M) return false;
  const w = ONGLET + '.' + Date.now().toString(36) + '.' + (++nEcr), avant = M.ecr;
  M.ecr = (Array.isArray(M.ecr) ? M.ecr : []).concat([w]).slice(-ECR_MAX);
  if (!sauver()) { if (avant === undefined) delete M.ecr; else M.ecr = avant; return false; }
  if (a) { const l = opsLire().filter(o => o.w !== (ancienne ? ancienne.w : null)); l.push({ w, type, a, ep: ancienne ? ancienne.ep : epoque(), le: ancienne ? ancienne.le : Date.now(), n: ancienne ? (ancienne.n || 0) + 1 : 0, vu: Date.now() }); opsEcrire(l.slice(-60)); opsPrevoir(); }
  return true; }
function opsPrevoir() { if (opsMinuteur) return; opsMinuteur = setTimeout(() => { opsMinuteur = null; try { verifierOps(); } catch (e) { console.error(e); } }, OPS_DELAI + 100); }
// Refait une action sur l'état enregistré, avec les valeurs notées la première fois. Rend false si l'écriture est refusée.
function refaire(op) { const a = op.a || {};
  if (op.type === 'repas') { const d = journalDu(a.j); d.prot += +a.prot || 0; if (a.kcal != null) d.kcal = (d.kcal || 0) + (+a.kcal || 0); }
  else if (op.type === 'pesee') { if (!M.pesees.some(p => p.t === a.t && p.kg === a.kg)) { M.pesees.push(a); M.pesees.sort((x, y) => x.t - y.t); if (M.pesees.length > 400) M.pesees.shift(); } }
  else if (op.type === 'mensurations') { if (!M.mensurations.some(m => m.t === a.t)) { M.mensurations.push(a); M.mensurations.sort((x, y) => x.t - y.t); } }
  else if (op.type === 'contrib') { if (!M.contrib || typeof M.contrib !== 'object' || Array.isArray(M.contrib)) M.contrib = {};
    // marque refaite telle qu'elle avait été écrite : définitive (avec « tardive » s'il y a lieu) ou en attente (avec sa base)
    const marque = () => Object.assign({ j: jourValide(a.j) ? a.j : null, s: a.s, k: a.k, le: Date.now() }, ATTENTES.includes(a.attente) ? { attente: a.attente, depuis: a.depuis } : {}, typeof a.base === 'number' ? { base: a.base } : {}, a.tardive ? { tardive: true } : {}, a.close ? { close: a.close, attendait: a.attendait } : {});
    const m = M.contrib[a.cle];
    if (!m) { if (jourValide(a.j)) { const d = journalDu(a.j); for (const [z, v] of Object.entries(a.s || {})) d.series[z] = (d.series[z] || 0) + v; d.sport += +a.k || 0; }   // lot 4 : sans jour valide, la marque seule est refaite
      M.contrib[a.cle] = marque(); }                                                                                              // lot 4 : une contribution en attente est refaite en attente
    else if (a.resout && enAttente(m)) {                                                                                           // contre-audit 4-C : la résolution d'une attente a été effacée, elle est refaite sur la marque enregistrée
      if (jourValide(a.j)) { const d = journalDu(a.j); if (!jourValide(m.j)) for (const [z, v] of Object.entries(a.s || {})) d.series[z] = (d.series[z] || 0) + v;   // séries déjà inscrites sous la marque en attente : jamais deux fois
        d.sport += +a.k || 0; }
      M.contrib[a.cle] = Object.assign(marque(), ATTENTES.includes(a.attente) ? { le: m.le } : {}); } }
  return sauverOp(op.type, a, op); }
const opsRetirer = w => opsEcrire(opsLire().filter(o => o.w !== w));
function verifierOps() { const l = opsLire(); if (!l.length) return 0; if (!enregistre()) return 0;   // journal absent ou illisible : rien n'est refait à l'aveugle
  const ep = epoque(), now = Date.now(); let refaites = 0;
  for (const op of l) {
    if ((op.ep || '') !== ep || Math.abs(now - op.le) > OPS_VIE || !['repas', 'pesee', 'mensurations', 'contrib'].includes(op.type)) { opsRetirer(op.w); continue; }   // journal remplacé en bloc depuis, action trop ancienne ou inconnue
    const e = enregistre(), ecr = e && Array.isArray(e.ecr) ? e.ecr : [];
    if (ecr.includes(op.w)) { if (Math.abs(now - (op.vu || 0)) >= OPS_DELAI) opsRetirer(op.w); continue; }   // encore là après le délai : confirmée
    rafraichir(); if (!M) break; const avant = JSON.stringify(M);
    if (refaire(op)) refaites++; else M = JSON.parse(avant);                                // écriture refusée : nouvel essai à la prochaine vérification
  }
  if (opsLire().length) opsPrevoir();
  if (refaites) { try { H.emit('corps:maj', etat()); } catch (e) { console.error(e); } }
  return refaites; }
try { window.addEventListener('storage', e => { if (e.storageArea === localStorage && e.key === KEY && opsLire().length) opsPrevoir(); }); } catch (e) {}

/* ---------- écritures simultanées : annoncer ce qui est ENREGISTRÉ (arbitrage du 24/12, 16 h 11) ----------
 * clore(), reconcilier() et confirmerDate() rendent ce que CET onglet vient d'écrire. Un autre onglet peut avoir écrit au même instant.
 * Les variantes ci-dessous attendent que l'enregistrement soit stable (deux lectures identiques à POSE ms d'écart), puis rendent ce
 * qui est réellement enregistré : c'est ce résultat que l'app annonce au joueur. Aucun réseau, aucun verrou du navigateur requis.
 * LIMITE (contre-audit de 4e1d7fc, 24/12, 22 h 13) : c'est une RELECTURE VÉRIFIÉE, pas une transaction. Le stockage local n'offre ni
 * écriture conditionnelle ni verrou : l'annonce est exacte pour l'état lu au moment de la vérification, mais rien ne garantit qu'un
 * autre onglet n'écrira pas juste après, ni qu'une écriture effacée au même instant ne sera refaite qu'au contrôle suivant (1,5 s). */
const attendre = ms => new Promise(r => setTimeout(r, ms));
async function stable(lire) { let prec = lire(); for (let n = 0; n < 6; n++) { await attendre(POSE); const v = lire(); if (v === prec) return v; prec = v; } return prec; }
const marqueTexte = cle => { const e = enregistre(), m = e && e.contrib && typeof e.contrib === 'object' && !Array.isArray(e.contrib) ? e.contrib[cle] : null; return m ? JSON.stringify(m) : ''; };
const contribsTexte = () => { const e = enregistre(); return JSON.stringify((e && e.contrib) || null); };
// Clôture vérifiée. Rend { resultat : 'close' | 'comptee' | 'absente' | 'changee' | 'suspendue' | 'occupee' | 'echec', contribution }.
async function cloreVerifie(id, attendu) { const cle = String(id), dire = r => ({ resultat: r, contribution: Q.moteur.contribution(cle) });
  if (!M || id == null) return dire('absente');
  try { localStorage.setItem(INTENT_K, JSON.stringify({ o: ONGLET, cle, t: Date.now() })); } catch (e) {}
  try { await attendre(POSE);                                           // le temps que les autres onglets voient l'intention
    if (intentionEtrangere(cle)) return dire('occupee');                // un autre onglet clôt la même estimation
    for (let essai = 0; essai < 3; essai++) { const r = clore(cle, attendu);
      if (r === 'echec' || r === 'changee' || r === 'suspendue') return dire(r);
      await stable(() => marqueTexte(cle)); const c = Q.moteur.contribution(cle);
      if (!c) return dire('absente'); if (c.etat === 'close') return dire('close'); if (c.etat !== 'en_attente') return dire('comptee');
      // encore en attente : cette clôture a été effacée par une autre écriture qui n'a pas résolu l'estimation ; elle est refaite
    }
    return dire('echec');
  } finally { try { const i = intention(); if (i && i.o === ONGLET) localStorage.removeItem(INTENT_K); } catch (e) {} } }
// Nouvel essai vérifié. Rend, pour les estimations qui attendaient, ce qui est enregistré : { vues, comptees, tardives, closes, restantes }.
async function reconcilierVerifie() { const b = { vues: 0, comptees: 0, tardives: 0, closes: 0, restantes: 0 }; if (!M) return b;
  const avant = Q.moteur.enAttente().map(a => a.cle); b.vues = avant.length; if (!avant.length) return b;
  try { reconcilier(); } catch (e) { console.error(e); }
  await stable(contribsTexte);
  for (const cle of avant) { const c = Q.moteur.contribution(cle); if (!c || c.etat === 'en_attente') b.restantes++; else if (c.etat === 'close') b.closes++; else { b.comptees++; if (c.horsCalcul && c.kcal != null) b.tardives++; } }
  return b; }
// Confirmation de date vérifiée. Si une écriture d'un autre onglet (partie d'un état encore suspendu) a effacé l'avance, elle est refaite.
async function confirmerDateVerifie(attendu) { const avant = suspension(); let r = 'inactif';
  for (let essai = 0; essai < 3; essai++) { r = confirmerDate(attendu);
    if (r !== 'confirmee') break;
    await stable(() => { const e = enregistre(); return e ? String(e.dernierJour) + '|' + Object.keys(e.appliques || {}).length : ''; });
    if (!suspension()) return { resultat: 'confirmee', jours: avant ? avant.jours : 0, seances: avant ? avant.seances : 0 };
    r = 'echec'; }
  return { resultat: r, jours: 0, seances: 0 }; }

/* ---------- formules ---------- */
function navy(sexe, t, taille, cou, hanches) {
  const i = 2.54, l = Math.log10;
  if (sexe === 'garcon') return 86.010 * l((taille - cou) / i) - 70.041 * l(t / i) + 36.76;
  return 163.205 * l((taille + hanches - cou) / i) - 97.684 * l(t / i) - 78.387;
}
const deurenberg = (sexe, imc, age) => 1.2 * imc + 0.23 * age - 10.8 * (sexe === 'garcon' ? 1 : 0) - 5.4; // repli sans mensurations, moins fiable
const mifflin = (sexe, kg, cm, age) => 10 * kg + 6.25 * cm - 5 * age + (sexe === 'garcon' ? 5 : -161);
const potentielMensuel = ans => ans < 1 ? 0.01 : ans < 2 ? 0.005 : 0.0025;                 // CAL
const effetVolume = s => Math.min(1, (1 - Math.exp(-s / 8)) / (1 - Math.exp(-20 / 8)));     // CAL, Pelland 2024
const effetProt = gkg => gkg >= 1.6 ? 1 : gkg <= 0.8 ? 0.5 : 0.5 + 0.5 * (gkg - 0.8) / 0.8; // Morton 2018
const effetEnergie = b => b < 0 ? Math.max(0.3, 1 + b / 1000) : Math.min(1.15, 1 + b / 2000); // CAL, Iraki 2019

/* ---------- initialisation ---------- */
function init(p) {
  const sexe = p.sexe === 'fille' ? 'fille' : 'garcon', t = +p.taille || 175, kg = +p.poids || 70, age = +p.age || 25;
  const ms = p.mensurations || {};
  let bf, source;
  if (ms.taille && ms.cou && (sexe === 'garcon' || ms.hanches)) { bf = navy(sexe, t, ms.taille, ms.cou, ms.hanches); source = 'mensurations'; }
  else { bf = deurenberg(sexe, kg / (t / 100) ** 2, age); source = 'IMC (moins fiable)'; }
  bf = clamp(bf, sexe === 'garcon' ? 4 : 10, 60);
  const dejaMuscu = p.bilan && p.bilan.rep && p.bilan.rep[3] === 2; // « Je m'entraîne déjà »
  M = {
    v: 1, sexe, taille: t, age, gras: kg * bf / 100, maigre: kg * (1 - bf / 100), gras0: kg * bf / 100, maigre0: kg * (1 - bf / 100),
    sourceBf: source, ansMuscu: dejaMuscu ? 1 : 0, semMuscu: dejaMuscu ? 26 : 0, corrMaintenance: 0,
    muscles: {}, journal: {}, pesees: [], mensurations: ms.taille ? [{ t: Date.now(), ...ms }] : [],
    dernierJour: jour(Date.now()), dernierBilan: lundi(Date.now()), cran: null, candidat: null, vu: 0, historique: []
  };
  M.cran = cranDe(); remplace(); sauver();
}

/* ---------- énergie ---------- */
function depenseBase(kg) { return mifflin(M.sexe, kg, M.taille, M.age) * NAP_HORS_SPORT + M.corrMaintenance; }
// Lot 4 (contrat des durées) : la durée ne vient plus de « fin moins début » mais de QuestDurees.lire (entrainement/durees.js) :
// du début à la dernière série validée et datée. LA FORMULE EST INCHANGÉE, seule la durée qui l'alimente change.
// Rend null quand la durée est inconnue ou incohérente : dans ce cas rien n'est ajouté à la dépense du jour (inconnu n'est pas zéro).
// Complément : l'instant de lecture est donné à QuestDurees (un instant de la séance situé dans le futur n'alimente jamais la dépense) ;
// si le module des durées n'est pas chargé, un signal technique est donné une fois et rien n'est ajouté ; la valeur reçue est recontrôlée.
// Contre-audit du 23/12 : depenseSeance rend aussi « attente » quand la dépense manque pour une raison qui peut disparaître (module des
// durées absent ; heure de l'appareil invalide ; instant de la séance dans le futur de l'appareil). Sinon attente vaut null.
function depenseSeance(se, kg) { const D = window.QuestDurees; if (!D || typeof D.lire !== 'function') { signalTechnique('durees_absentes'); return { k: null, attente: 'module_absent' }; }
  let L = null, ms = null; try { L = D.lire(se, { maintenant: Date.now() }); ms = L.pourDepenseMs; } catch (e) { L = null; ms = null; }
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms < 0) { const horloge = !!L && (L.reference !== 'fournie' || (Array.isArray(L.motifs) && L.motifs.includes('instant_dans_le_futur'))); return { k: null, attente: horloge ? 'horloge' : null }; }
  const min = ms / 60000, k = (3.5 - 1) * 3.5 * kg / 200 * min; return { k: Number.isFinite(k) && k >= 0 ? k : null, attente: null }; } // MET musculation ~3,5 (Compendium 2024), net
function kcalSeance(se, kg) { return depenseSeance(se, kg).k; }

/* ---------- séries efficaces d'une séance (fractionnées : principal 1, secondaire 0,5) ---------- */
function seriesEfficaces(se) {
  const z = {};
  for (const it of se.items || []) {
    const e = (Q.exos && Q.exos[it.ex]) || null; if (!e) continue;
    const n = it.sets.filter(s => s.done && (e.mode === 'temps' ? (+s.sec || 0) >= 20 : ((+s.reps || 0) >= 5 && (+s.reps || 0) <= 30))).length; // CAL : 6-30 reps ≈ proche de l'échec, non vérifiable
    for (const [k, [r]] of Object.entries(e.zones || {})) z[k] = (z[k] || 0) + n * (r === 'p' ? 1 : 0.5);
  }
  return z;
}

/* ---------- avance jour par jour jusqu'à aujourd'hui ---------- */
function journalDu(d) { return M.journal[d] || (M.journal[d] = { prot: 0, kcal: null, sport: 0, series: {} }); }
function seriesSemaine(jusqua) {
  const z = {}; for (let i = 0; i < 7; i++) { const j = M.journal[jour(jusqua - i * J)]; if (!j) continue; for (const [k, v] of Object.entries(j.series)) z[k] = (z[k] || 0) + v; } return z;
}
function seriesDepuis(t0) {
  const z = {}; for (let t = t0; t <= Date.now(); t += J) { const j = M.journal[jour(t)]; if (!j) continue; for (const [k, v] of Object.entries(j.series)) z[k] = (z[k] || 0) + v; } return z;
}
function pasJour(d, t) {
  const j = M.journal[d] || { prot: 0, kcal: null, sport: 0, series: {} };
  const kg = M.gras + M.maigre, dep = depenseBase(kg) + j.sport;
  // mode léger : sans kcal saisies, on suppose la maintenance ; la tendance de la balance corrige au bilan
  const apport = j.kcal != null ? j.kcal : dep;
  const bilan = apport - dep;
  const sem = seriesSemaine(t), zones = Object.keys(sem);
  const vol = zones.length ? zones.reduce((a, k) => a + effetVolume(sem[k]), 0) / Math.max(6, zones.length) : 0; // moyenne sur au moins 6 grands groupes
  const gkg = j.prot / kg;
  const pot = M.maigre * potentielMensuel(M.ansMuscu) / 30;
  const dM = vol ? pot * vol * effetProt(gkg) * effetEnergie(bilan) : 0;
  let reste = bilan - dM * KCAL_MAIGRE;
  if (reste < 0) {
    let part = FORBES_C / (FORBES_C + M.gras);
    part *= (1 - 0.9 * Math.min(1, vol / 0.6) * effetProt(gkg)); // Helms 2014 (protection), CAL
    const masse = -reste / (part * KCAL_MAIGRE + (1 - part) * KCAL_GRAS);
    M.maigre -= masse * part; M.gras -= masse * (1 - part);
  } else M.gras += reste / KCAL_GRAS;
  M.maigre += dM;
  const tot = zones.reduce((a, k) => a + effetVolume(sem[k]), 0) || 1;
  for (const k of zones) M.muscles[k] = (M.muscles[k] || 0) + dM * effetVolume(sem[k]) / tot;
  return { dM, bilan: j.kcal != null ? bilan : null };
}
function avancer() {
  if (!M || enAvance) return;   // enAvance : pas d'avance imbriquée (un abonné à « corps:bilan » qui rappelle le moteur pendant la boucle)
  rafraichir();   // audit B05 : jamais de calcul ni de réécriture depuis une copie en mémoire dépassée
  const auj = jour(Date.now());
  if (suspendu()) return;       // date à confirmer : rien n'est appliqué, rien n'est écrit (ni journée, ni bilan, ni dernierJour, ni plancher)
  const confirmee = autorise === auj, ref = M.dernierJour, pesees = () => Array.isArray(M.pesees) ? M.pesees : [];
  // Pesées saisies pendant une suspension. Avance confirmée : chacune reçoit le poids du modèle de son jour (donnerModele), comme une pesée
  // faite sans suspension. Avance ordinaire : la suspension a pris fin sans confirmation, leur date n'a jamais été confirmée.
  const donnerModele = pour => { for (const p of pesees()) if (p && p.attend === ref && !p.modele && Number.isFinite(p.t) && pour(jour(p.t))) { p.modele = M.gras + M.maigre; delete p.attend; } };
  // Contributions « date_a_confirmer » : inscrites pendant l'avance confirmée, juste avant la journée de leur séance (poids du modèle de ce jour-là).
  const inscrireEnAttente = pour => { const c = M.contrib; if (!c || typeof c !== 'object' || Array.isArray(c)) return;
    for (const [cle, m] of Object.entries(c)) { if (!m || m.attente !== 'date_a_confirmer') continue; const src = sourceDe(cle);
      if (!src || !dateInscriptible(src.debut) || !jourValide(jour(src.debut)) || !pour(jour(src.debut))) continue;   // sans source dans l'historique : elle reste en attente, rien n'est inventé
      duJour = true; try { if (cle.indexOf('course:') === 0) contribuerCourse(src); else contribuerSeance(src); } catch (e) { console.error(e); } finally { duJour = false; } } };
  if (!confirmee) for (const p of pesees()) if (p && jourValide(p.attend)) p.attend = 'sans_confirmation';
  enAvance = true;
  try {
    let t = debutJour(Date.now()) - J * 60; // garde-fou : 60 jours max
    if (!jourValide(M.plancher) && jourValide(M.dernierJour) && auj !== M.dernierJour) M.plancher = M.dernierJour;   // noté au premier changement de date : tout ce qui précède a été appliqué (tant que la date ne change pas, rien n'est écrit de plus qu'avant)
    const start = new Date(M.dernierJour + 'T12:00:00').getTime();
    t = Math.max(t, start);
    if (confirmee) { const d0 = jour(t); donnerModele(j => j < d0); inscrireEnAttente(j => j < d0); }   // jour d'avant la fenêtre des 60 jours : ces journées ne seront jamais appliquées, le modèle de ce jour-là est le modèle actuel
    while (jour(t) < auj) { const d = jour(t); if (confirmee) { donnerModele(j => j === d); inscrireEnAttente(j => j === d); }
      if (!applique(d)) { pasJour(d, t); noterApplique(d); }   // une journée déjà comptée n'est jamais appliquée de nouveau
      t += J; if (semaineDe(t) > semaineBilan()) bilan(t); }                                              // un seul bilan par semaine, même après un changement de fuseau
    if (confirmee) { donnerModele(j => j >= auj); inscrireEnAttente(j => j >= auj && j <= auj); }   // séances du jour même : inscrites, leur journée sera appliquée demain
    M.dernierJour = auj; sauver();
  } finally { enAvance = false; }
}
/* Confirmation de la date par le joueur. attendu (facultatif) : { depuis, date } tels que la carte les a présentés ; s'ils ont changé,
 * rien n'est fait ('changee'). Rend 'confirmee' | 'inutile' (pas de suspension) | 'changee' | 'echec' | 'inactif'. */
function confirmerDate(attendu) { if (!M) return 'inactif'; rafraichir(); if (!M) return 'inactif';
  const auj = jour(Date.now()); if (!suspendu()) return 'inutile';
  if (attendu && typeof attendu === 'object' && (attendu.depuis !== M.dernierJour || attendu.date !== auj)) return 'changee';
  // 1. estimations en attente pour une autre raison, résolues si leur empêchement a disparu. L'avance reste interdite pendant cette étape.
  inscrire = true; try { reconcilier(); } catch (e) { console.error(e); } finally { inscrire = false; }
  rafraichir(); if (!M || jour(Date.now()) !== auj) return 'changee';
  // 2. avance permise pour cette date : journées dans l'ordre, bilans à leurs semaines (boucle et formules inchangées) ; les contributions « date_a_confirmer » y sont inscrites à leur jour
  autorise = auj; try { avancer(); } finally { autorise = null; }
  const e = enregistre(); if (!e || e.dernierJour !== auj || suspendu()) return 'echec';
  try { H.emit('corps:maj', etat()); } catch (x) { console.error(x); }
  return 'confirmee'; }
// La suspension telle que les données enregistrées la donnent, pour la carte de Mon âme. null : pas de suspension.
function suspension() { if (!M) return null; rafraichir(); if (!M || !suspendu()) return null;
  const auj = jour(Date.now()), a = aAppliquer(), midi = j => new Date(j + 'T12:00:00').getTime(), ecart = Math.round((midi(auj) - midi(M.dernierJour)) / J);
  const c = M.contrib && typeof M.contrib === 'object' && !Array.isArray(M.contrib) ? Object.values(M.contrib) : [];
  return { depuis: M.dernierJour, date: auj, ecart, jours: a.n, premier: a.premier, plafond: ecart > 60,
    seances: c.filter(m => m && m.attente === 'date_a_confirmer').length, pesees: (Array.isArray(M.pesees) ? M.pesees : []).filter(p => p && p.attend === M.dernierJour).length }; }

/* ---------- cran, morphotype, règle du mince (Kenny, 11/12) ---------- */
function cranDe() {
  const h = M.taille / 100, fmi = M.gras / h / h, ffmi = M.maigre / h / h, m = MORPHO[M.sexe];
  const tot = Object.values(M.muscles).reduce((a, b) => a + b, 0) || 1, bas = BAS.reduce((a, k) => a + (M.muscles[k] || 0), 0) / tot;
  const gain = (M.maigre - M.maigre0) / M.maigre0;
  if (M.semMuscu >= 26 && fmi <= m.fmiMax && ffmi >= m.ffmi && (gain >= 0.03 || ffmi >= m.ffmi + 1.5)) {
    if (M.sexe === 'garcon') return ffmi >= m.massif ? 'massif' : ffmi >= m.puissant ? 'puissant' : fmi < m.sec ? 'sec' : 'A_pose';
    return ffmi >= m.puissant ? 'puissante' : bas > 0.55 ? 'bas_du_corps' : fmi < m.sec ? 'seche' : 'A_pose';
  }
  return CRANS[M.sexe].find(([lim]) => fmi < lim)[1];
}
function regleMince(ancien, nouveau) {
  const minces = ['tres_mince', 'mince'], bandes = CRANS[M.sexe].map(b => b[1]);
  if (minces.includes(ancien) && !minces.includes(nouveau) && bandes.includes(nouveau) && (M.maigre - M.maigre0) >= (M.gras - M.gras0)) return ancien;
  return nouveau;
}

/* ---------- bilan hebdomadaire : recalage balance + changement de corps ---------- */
function bilan(t) {
  M.dernierBilan = lundi(t);
  const sem = seriesSemaine(t - J);
  if (Object.values(sem).reduce((a, b) => a + b, 0) >= 10) { M.semMuscu++; if (M.semMuscu % 52 === 0) M.ansMuscu++; }
  // recalage : moyenne des pesées des 7 derniers jours contre le modèle
  const p7 = M.pesees.filter(p => p.t > t - 7 * J && p.t <= t && p.modele);
  if (p7.length >= 2) {
    const ecart = p7.reduce((a, p) => a + p.kg - p.modele, 0) / p7.length; // chaque pesée comparée au modèle du même jour
    const part = FORBES_C / (FORBES_C + M.gras), k = 0.5;           // CAL : on ne suit que la moitié de l'écart (eau, sel)
    M.gras += k * ecart * (1 - part); M.maigre += k * ecart * part;
    if (M.resPrec != null) {                                          // tendance : l'écart qui revient semaine après semaine
      const tendance = ecart - M.resPrec;
      M.corrMaintenance -= clamp(tendance * KCAL_GRAS / 7, -150, 150) * 0.3; // CAL : correction lissée
    }
    M.resPrec = (1 - k) * ecart;
  }
  const avant = M.cran; let c = regleMince(M.cran, cranDe());
  if (c !== M.cran) { if (c === M.candidat) M.vu++; else { M.candidat = c; M.vu = 1; } if (M.vu >= 2) { M.cran = c; M.candidat = null; M.vu = 0; } }
  else { M.candidat = null; M.vu = 0; }
  M.historique.push({ t: M.dernierBilan, poids: r1(M.gras + M.maigre), gras: r1(M.gras), maigre: r1(M.maigre), cran: M.cran });
  if (M.historique.length > 260) M.historique.shift();
  const corps = M.sexe + '_' + M.cran;
  H.emit('corps:bilan', { avant, apres: M.cran, corps, changement: avant !== M.cran });
}

/* ---------- API moteur ---------- */
function etat() {
  avancer(); const h = M.taille / 100, kg = M.gras + M.maigre;
  const curseurs = Object.fromEntries(Object.entries(M.muscles).map(([k, v]) => [k, r1(clamp(v / REF_MUSCLE_KG, 0, 1))]));
  return { poids: r1(kg), gras: r1(M.gras), maigre: r1(M.maigre), bf: r1(100 * M.gras / kg), fmi: r1(M.gras / h / h), ffmi: r1(M.maigre / h / h),
    cran: M.cran, corps: M.sexe + '_' + M.cran, muscles: Object.fromEntries(Object.entries(M.muscles).map(([k, v]) => [k, Math.round(v * 1000)])),
    curseurs, sourceBf: M.sourceBf, estime: true, historique: M.historique.slice(-12), ...(suspendu() ? { enPause: true } : {}) };   // enPause : dernier état confirmé, date du téléphone à confirmer
}
function gainsDuJour() { avancer(); return gainsCalcul(); }
// lot 1B (audit B02) : le calcul seul, sans avancer() ni enregistrement (apercuSeance s'en sert sur un état provisoire). Formule inchangée.
function gainsCalcul() {
  const auj = jour(Date.now()), j = journalDu(auj), kg = M.gras + M.maigre;
  const sauve = JSON.stringify(M); const r = pasJour(auj, Date.now()); M = JSON.parse(sauve); // simulation sans enregistrer
  const g = r.dM * 1000, ser = Object.values(j.series).reduce((a, b) => a + b, 0);
  const gras = r.bilan != null && r.bilan < 0 ? -r.bilan / KCAL_GRAS * 1000 : 0;
  const f = x => [Math.round(x * 0.6), Math.round(x * 1.3)]; // fourchette CAL : l'incertitude est grande
  return { muscle_g: f(g), gras_g: f(gras), seriesEfficaces: r1(ser), prot: Math.round(j.prot), protCible: Math.round(cibleProt()), bilanKcal: r.bilan != null ? Math.round(r.bilan) : null,
    texte: `Contribution estimée du jour : ${f(g).join(' à ')} g de muscle` + (gras ? `, ${f(gras).join(' à ')} g de gras en moins` : '') + '. Le vrai bilan est celui de la semaine.' };
}
function cibleProt() { const kg = M.gras + M.maigre, h = M.taille / 100, ref = Math.min(kg, 25 * h * h); return 1.6 * ref; } // si surpoids : poids d'IMC 25 (CAL)

/* ---------- branchements ---------- */
H.on('bilan:termine', ({ profil }) => { init(profil); H.emit('corps:maj', etat()); });
H.on('seance:terminee', se => {
  if (!M) { const p = Q.profil; if (p && p.poids) init(p); else return; }
  contribuerSeance(se);       // lot 4 : durée inconnue = aucune dépense ajoutée ; empêchement passager = contribution en attente
  try { reconcilier(); } catch (e) { console.error(e); }
  se.corps = gainsDuJour(); // pour l'écran Résumé
  H.emit('corps:maj', etat());
});
H.on('course:terminee', c => {
  if (!M) return;
  contribuerCourse(c);
  H.emit('corps:maj', etat());
});
H.on('serie:validee', () => { /* rien de lourd ici : le calcul se fait à la fin de la séance */ });
H.on('ame:changee', ({ corps }) => { if (M && corps) { /* le joueur peut corriger son corps à la main : on garde son choix jusqu'au prochain changement de cran */ } });

Q.moteur = {
  etat, gainsDuJour, bilanSemaine: () => { avancer(); if (suspendu()) return etat(); bilan(Date.now()); sauver(); return etat(); },   // aucun bilan pendant une suspension
  pesee(kg) { if (!M) return; avancer(); const p = suspendu() ? { t: Date.now(), kg: +kg, attend: M.dernierJour } : { t: Date.now(), kg: +kg, modele: M.gras + M.maigre };   // suspension : pas de référence prise sur le corps en pause
    M.pesees.push(p); if (M.pesees.length > 400) M.pesees.shift(); sauverOp('pesee', p); },
  mensurations(ms) { if (!M) return; rafraichir(); const m = { t: Date.now(), ...ms }; M.mensurations.push(m); sauverOp('mensurations', m); },
  repas({ prot = 0, kcal = null } = {}) { if (!M) return; rafraichir(); const j = jour(Date.now()), d = journalDu(j); d.prot += +prot || 0; if (kcal != null) d.kcal = (d.kcal || 0) + (+kcal || 0);
    if ((+prot || 0) || kcal != null) sauverOp('repas', { j, prot: +prot || 0, kcal: kcal == null ? null : +kcal || 0 }); else sauver(); },   // repas({prot:0}) : simple réécriture (bouton « Réessayer » du journal)
  // audit B05 : vérifie maintenant les actions de cet onglet ; rend le nombre d'actions refaites. remplace() : le journal vient d'être remplacé en bloc.
  verifier: () => verifierOps(), remplace,
  // audit B02 : le texte « contribution du jour » tel qu'il sera une fois cette séance comptée, SANS rien enregistrer. app.js le range
  // dans la séance avant de l'écrire ; la contribution elle-même n'est donnée qu'après la confirmation de cette écriture.
  // Mêmes fonctions que la vraie contribution (seriesEfficaces, kcalSeance) ; la mémoire est remise exactement comme avant.
  apercuSeance(se) { if (!M || !se) return null; rafraichir(); avancer(); const garde = JSON.stringify(M);
    try { const cle = se.id == null ? null : String(se.id);
      if (!(cle != null && M.contrib && typeof M.contrib === 'object' && M.contrib[cle])) { if (dateInscriptible(se.debut) && jourValide(jour(se.debut)) && !dateFuture(se.debut) && !suspendu()) { const d = journalDu(jour(se.debut)), z = seriesEfficaces(se), k = kcalSeance(se, M.gras + M.maigre);
        for (const [zk, v] of Object.entries(z)) d.series[zk] = (d.series[zk] || 0) + v; if (k != null) d.sport += k; } }
      return gainsCalcul(); } finally { M = JSON.parse(garde); } },   // gainsCalcul et non gainsDuJour : celui-ci enregistrerait l'état provisoire
  // lot 1B (A1) : la contribution de cette séance est-elle ENREGISTRÉE ? (lu dans le stockage, pas dans la mémoire de l'onglet)
  seanceComptee(id) { const m = enregistre(); return !!(m && m.contrib && typeof m.contrib === 'object' && id != null && m.contrib[String(id)]); },
  // lot 4 (contribution en attente) : état ENREGISTRÉ de la contribution d'une séance ou d'une course ('course:' + id).
  // null (inconnue du journal) ou { etat : 'comptee' | 'en_attente' | 'ecartee', attente, jour, kcal }. seanceComptee reste vrai pour une
  // contribution en attente : le journal l'a bien prise en charge, l'app n'a pas à la représenter elle-même.
  contribution(id) { const m = enregistre(), c = m && m.contrib && typeof m.contrib === 'object' && id != null ? m.contrib[String(id)] : null; if (!c || typeof c !== 'object') return null;
    // horsCalcul : dépense inscrite sous un jour déjà traité (elle n'a pas pesé sur le bilan de ce jour). kcal null = inconnue, jamais zéro.
    // 'close' : estimation close par le joueur, sans dépense (arbitrage du 24/12) ; kcal reste null.
    // seriesInscrites : les séries de la séance sont au journal du corps (faux pour une attente « date_future », et pour sa clôture si la date était encore dans le futur). attendait : motif d'une estimation close.
    return { etat: enAttente(c) ? 'en_attente' : c.ecartee ? 'ecartee' : c.close ? 'close' : 'comptee', attente: enAttente(c) ? c.attente : null, jour: jourValide(c.j) ? c.j : null, kcal: typeof c.k === 'number' && Number.isFinite(c.k) ? c.k : null, horsCalcul: !!c.tardive, seriesInscrites: jourValide(c.j), attendait: c.close && ATTENTES.includes(c.attendait) ? c.attendait : null }; },
  // ancienne : en attente depuis plus de 120 jours (conservée, jamais supprimée en silence) ; source : la séance ou la course est encore dans l'historique
  // seriesInscrites : ses séries sont déjà au journal du corps ; debutArrive : sa source existe et son début n'est plus dans le futur de l'appareil
  enAttente() { const m = enregistre(), c = m && m.contrib && typeof m.contrib === 'object' && !Array.isArray(m.contrib) ? m.contrib : {}, S = Q.S || {}, se = Array.isArray(S.seances) ? S.seances : [], co = Array.isArray(S.courses) ? S.courses : [];
    const source = cle => cle.indexOf('course:') === 0 ? co.some(x => x && x.id != null && 'course:' + x.id === cle) : se.some(x => x && x.id != null && String(x.id) === cle);
    return Object.entries(c).filter(([, v]) => enAttente(v)).map(([cle, v]) => ({ cle, attente: v.attente, depuis: v.depuis, jour: jourValide(v.j) ? v.j : null, ancienne: Date.now() - (+v.depuis || 0) > CONTRIB_JOURS * J, source: source(cle), seriesInscrites: jourValide(v.j), debutArrive: debutArrive(sourceDe(cle)) })); },
  // estimations « tardives » : dépense comptée alors que le jour de la séance était déjà traité. Elle est au journal, sous ce jour ;
  // l'état du corps, déjà calculé pour ce jour-là, n'est pas recalculé. Lecture seule (sert à l'expliquer au joueur dans Mon âme).
  tardives() { const m = enregistre(), c = m && m.contrib && typeof m.contrib === 'object' && !Array.isArray(m.contrib) ? m.contrib : {};
    return Object.entries(c).filter(([, v]) => v && v.tardive === true && Number.isFinite(v.k) && jourValide(v.j)).map(([cle, v]) => ({ cle, jour: v.j, kcal: v.k, le: Number.isFinite(+v.le) ? +v.le : null, source: !!sourceDe(cle) })); },
  reconcilier: () => reconcilier(),
  clore: (id, attendu) => clore(id, attendu),   // clôture explicite d'une estimation en attente, sans dépense ; attendu : situation présentée au joueur
  // protection contre le saut de date : suspension() -> null ou { depuis, date, ecart, jours, premier, plafond, seances, pesees } ; confirmerDate(attendu)
  suspension: () => suspension(), confirmerDate: attendu => confirmerDate(attendu),
  // écritures simultanées : les mêmes actions, dont le résultat n'est rendu qu'après relecture de l'état ENREGISTRÉ, une fois stable (promesses)
  cloreVerifie, reconcilierVerifie, confirmerDateVerifie,
  actif: () => !!M,
  cibleProt: () => M ? Math.round(cibleProt()) : null, _brut: () => M, _reset: () => { M = null; localStorage.removeItem(KEY); remplace(); }
};

/* ---------- quêtes intelligentes ---------- */
const NOMS = { pectoraux: 'pectoraux', epaules: 'épaules', biceps: 'biceps', triceps: 'triceps', avantbras: 'avant-bras', abdos: 'abdos', obliques: 'obliques', dos: 'dos', trapezes: 'trapèzes', fessiers: 'fessiers', quadriceps: 'quadriceps', ischios: 'ischio-jambiers', mollets: 'mollets', cardio: 'cardio', mobilite: 'mobilité', cou: 'cou' };
const nomZ = z => NOMS[z] || z;
const liste = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1];
const GRANDS = ['pectoraux', 'dos', 'epaules', 'quadriceps', 'ischios', 'fessiers', 'abdos', 'biceps', 'triceps', 'mollets'];
function dernierTravail(zone) { let best = 0; for (const se of Q.S.seances) for (const it of se.items) { const e = Q.exos && Q.exos[it.ex]; if (e && e.zones && e.zones[zone] && e.zones[zone][0] === 'p' && it.sets.some(s => s.done)) best = Math.max(best, se.fin); } return best; }
function generer() {
  const P = Q.profil || {}, now = Date.now(); if (!M && P.poids) init(P); if (!M) return { Jour: [], Semaine: [], Mois: [] };
  avancer();
  const obj = (P.bilan && P.bilan.rep && P.bilan.rep[0]) || 0; // 0 fort, 1 forme, 2 courir, 3 bien dans son corps
  const parSem = (P.bilan && P.bilan.seancesSemaine) || 3, mineur = (P.age || M.age) < 18;
  const kg = M.gras + M.maigre, h = M.taille / 100, imc = kg / h / h;
  const sem = Q.semaine(), cibleSeries = M.ansMuscu < 1 ? 10 : 14;      // ~10 séries/muscle/semaine pour débuter
  const minuit = debutJour(now) + J, finSem = lundi(now) + 7 * J, dm = new Date(now), finMois = new Date(dm.getFullYear(), dm.getMonth() + 1, 1).getTime();
  const auj = journalDu(jour(now)), pc = Math.round(cibleProt());
  const q = (id, nom, prog, cible, unite, xp, effet, fin) => ({ id, nom, prog: r1(prog), cible, unite, pct: Math.min(100, Math.round(100 * prog / cible)), xp, effet, fin });
  // Jour 1 : entraînement selon le volume manquant et la récupération (48 h)
  const seanceFaite = Q.S.seances.some(s => jour(s.debut) === jour(now));
  const nsem = Q.S.seances.filter(s => s.debut >= lundi(now)).length;
  // la quête d'entraînement est FIGÉE à sa première génération du jour (sinon elle change après la séance)
  if (!M.queteJour || M.queteJour.jour !== jour(now)) {
    const manque = GRANDS.map(z => [z, cibleSeries - (sem[z] || 0)]).filter(([z, m]) => m > 0 && now - dernierTravail(z) > 48 * 36e5).sort((a, b) => b[1] - a[1]).slice(0, 3);
    M.queteJour = nsem >= parSem && !seanceFaite ? { jour: jour(now), type: 'repos' }
      : manque.length ? { jour: jour(now), type: 'zones', zones: manque.map(([z]) => z), n: Math.min(16, manque.reduce((a, [, m]) => a + Math.ceil(m / 2), 0)) }
      : { jour: jour(now), type: 'libre' };
    sauver();
  }
  const QJ = M.queteJour, Jour = [];
  if (QJ.type === 'repos') Jour.push(q('repos', 'Récupération : 15 min de mobilité', (auj.series.mobilite || 0) > 0 ? 1 : 0, 1, 'séance', 20, 'Tes muscles se construisent pendant le repos.', minuit));
  else if (QJ.type === 'zones') { const fait = QJ.zones.reduce((a, z) => a + (auj.series[z] || 0), 0);
    Jour.push(q('seance', 'Séance ' + liste(QJ.zones.map(nomZ)) + ' : ' + QJ.n + ' séries', fait, QJ.n, 'séries', 60, 'Comble le volume qui manque à ces muscles cette semaine.', minuit)); }
  else Jour.push(q('seance', '1 séance aujourd\'hui', seanceFaite ? 1 : 0, 1, 'séance', 40, 'Garde ta régularité.', minuit));
  Jour.push(q('prot', `${pc} g de protéines`, auj.prot, pc, 'g', 30, 'Plein effet sur la construction musculaire vers 1,6 g/kg.', minuit));
  const dernierePesee = M.pesees.length ? M.pesees[M.pesees.length - 1].t : 0;
  if (!mineur && now - dernierePesee > 2 * J) Jour.push(q('pesee', 'Pesée du matin', jour(dernierePesee) === jour(now) ? 1 : 0, 1, 'pesée', 15, 'La balance recale ton âme sur ton vrai corps.', minuit));
  else Jour.push(q('repas', 'Note tes repas de la journée', auj.prot > 0 ? 1 : 0, 1, 'jour', 15, 'Plus tu notes, plus l\'estimation est juste.', minuit));
  // Semaine
  const joursProt = [...Array(7)].map((_, i) => M.journal[jour(lundi(now) + i * J)]).filter(j => j && j.prot >= pc).length;
  const Semaine = [q('seances', `${parSem} séances`, nsem, parSem, 'séances', 150, 'Le rythme que tu t\'es fixé au bilan d\'éveil.', finSem)];
  if (!M.queteSem || M.queteSem.lundi !== lundi(now)) { M.queteSem = { lundi: lundi(now), zones: GRANDS.map(z => [z, sem[z] || 0]).sort((a, b) => a[1] - b[1]).slice(0, 2).map(([z]) => z) }; sauver(); }
  const semCourante = seriesDepuis(lundi(now));
  M.queteSem.zones.forEach(z => Semaine.push(q('vol_' + z, `${cibleSeries} séries de ${nomZ(z)}`, semCourante[z] || 0, cibleSeries, 'séries', 80, 'Environ 10 séries par semaine et par muscle pour progresser.', finSem)));
  Semaine.push(q('prot7', '4 jours à ta cible de protéines', joursProt, 4, 'jours', 80, 'Les gains de muscle en dépendent.', finSem));
  const minCourse = Math.round((Q.S.courses || []).filter(c => c.debut >= lundi(now)).reduce((a, c) => a + (+c.duree || 0), 0) / 60);
  if (obj === 2 || minCourse > 0) Semaine.push(q('cardio', '150 min d\'activité modérée', minCourse, 150, 'min', 100, 'Recommandation de l\'OMS (150 à 300 min par semaine).', finSem));
  // Mois : bilan du corps + objectif réaliste
  const ms = M.mensurations.filter(m => m.t >= new Date(dm.getFullYear(), dm.getMonth(), 1).getTime()).length;
  const Mois = [q('bilan', 'Bilan du corps : pesée + mensurations', ms ? 1 : 0, 1, 'bilan', 200, 'Le seul vrai contrôle de ce que l\'app estime.', finMois)];
  if (!mineur) {
    const perte = (obj === 1 || obj === 3) && imc >= 25;
    if (perte) Mois.push(q('gras', `−${String(r1(kg * 0.02)).replace('.', ',')} kg de gras (estimé)`, 0, r1(kg * 0.02), 'kg', 300, 'Rythme sûr : 0,5 % du poids par semaine (Helms 2014).', finMois));
    else if (imc >= 18.5 || obj === 0) Mois.push(q('muscle', `+${Math.round(M.maigre * potentielMensuel(M.ansMuscu) * 1000 * 0.7)} g de muscle (estimé)`, 0, Math.round(M.maigre * potentielMensuel(M.ansMuscu) * 1000 * 0.7), 'g', 300, 'Objectif réaliste selon ton niveau.', finMois));
  }
  return { Jour, Semaine, Mois };
}
// XP des quêtes : une seule fois par quête et par période (clé = id + fin)
function reclamer(qq) { if (!qq || qq.pct < 100) return 0; let R = {}; try { R = JSON.parse(localStorage.getItem('quest_quetes_ok') || '{}'); } catch (e) {}
  const k = qq.id + '@' + qq.fin; if (R[k]) return 0; R[k] = Date.now(); for (const [c, t] of Object.entries(R)) if (Date.now() - t > 40 * J) delete R[c];
  try { localStorage.setItem('quest_quetes_ok', JSON.stringify(R)); } catch (e) {} H.emit('quete:reussie', qq); return qq.xp; }
Q.quetes = { generer, reclamer };

/* ---------- stats (provisoire, MASTER §8.4) : 70 % capacité + 30 % forme ---------- */
const STAT_ZONES = { Force: ['pectoraux', 'epaules', 'triceps'], Vitesse: ['quadriceps', 'ischios', 'fessiers', 'mollets'], Endurance: ['dos', 'trapezes', 'cardio'], Esquive: ['abdos', 'obliques'], 'Précision': ['biceps', 'avantbras'], Mana: ['mobilite'] };
function calculer() {
  if (!M) return null; avancer();
  const sem = Q.semaine(), out = {};
  for (const [st, zs] of Object.entries(STAT_ZONES)) {
    const forme = zs.reduce((a, z) => a + effetVolume(sem[z] || 0), 0) / zs.length;            // 0..1
    const capa = zs.reduce((a, z) => a + clamp((M.muscles[z] || 0) / REF_MUSCLE_KG, 0, 1), 0) / zs.length; // provisoire : sera remplacé par les normes de force (T-39)
    out[st] = Math.round(100 * (0.7 * capa + 0.3 * forme));
  }
  out.PV = Math.round(100 + 10 * M.maigre / (M.taille / 100) ** 2);
  return out;
}
Q.stats = { calculer };

/* ---------- arène : combat automatique déterministe (pour plus tard) ---------- */
const TRIANGLE = { Ogre: 'Cauchemar', Cauchemar: 'Banshee', Banshee: 'Ogre' }; // Quest_Lore_Factions_V2
function combat(a, b, maxTours = 60) {
  const f = (x, y) => TRIANGLE[x.faction] === y.faction ? 1.15 : TRIANGLE[y.faction] === x.faction ? 0.87 : 1; // CAL
  const c = [a, b].map(x => ({ ...x, pv: x.PV, t: 0, esq: 0, pre: 0, mana: 0 })), journal = [];
  for (let tour = 1; tour <= maxTours; tour++) {
    c.forEach(x => x.t += 50 + x.Vitesse);                       // Vitesse : fréquence des attaques
    const ordre = c.map((x, i) => i).filter(i => c[i].t >= 100).sort((i, k) => c[k].t - c[i].t || c[k].Vitesse - c[i].Vitesse || i - k);
    for (const i of ordre) {
      const A = c[i], D = c[1 - i]; A.t -= 100; if (A.pv <= 0 || D.pv <= 0) continue;
      D.esq += D.Esquive / (D.Esquive + A['Précision'] + 1) * 0.5;  // jauge d'esquive déterministe
      if (D.esq >= 1) { D.esq -= 1; journal.push([tour, A.nom, 'esquive']); continue; }
      let deg = (10 + A.Force) * (100 / (100 + D.Endurance)) * f(A, D);
      A.pre += A['Précision'] / 200; if (A.pre >= 1) { A.pre -= 1; deg *= 1.5; }
      A.mana += A.Mana / 100; if (A.mana >= 3) { A.mana -= 3; deg *= 2; journal.push([tour, A.nom, 'technique']); }
      D.pv -= deg; journal.push([tour, A.nom, Math.round(deg)]);
      if (D.pv <= 0) return { gagnant: A.nom, tours: tour, journal };
    }
  }
  const [x, y] = c; const rx = x.pv / x.PV, ry = y.pv / y.PV;
  return { gagnant: rx === ry ? (x.Endurance >= y.Endurance ? x.nom : y.nom) : rx > ry ? x.nom : y.nom, tours: maxTours, journal };
}
Q.arene = { combat, TRIANGLE };

charger();
try { if (opsLire().length) verifierOps(); } catch (e) { console.error(e); }   // audit B05 : une action de cet onglet effacée par un autre est refaite ici
// lot 4 : quand la page redevient visible (l'heure du téléphone a pu être corrigée entre-temps), les contributions en attente sont représentées
try { document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !M) return; try { if (Object.values(M.contrib || {}).some(enAttente)) reconcilier(); } catch (e) { console.error(e); } }); } catch (e) {}
})();
