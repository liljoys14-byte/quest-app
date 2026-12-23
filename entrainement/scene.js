/* Quest — Entraînement, lot 4, étape 4-B : SCÈNE des nouveaux écrans de séance (23/12/2026, branche isolée).
 *
 * CONTRAT DE SCÈNE, version 3 (détail : CONTRAT_SCENE_V3.md dans le dossier d'audit ; la version 3 ajoute la GÉNÉRATION DE CONTEXTE,
 * voir plus bas). Version 2 : CONTRAT_SCENE_V2.md. La version 2 corrige trois défauts de la
 * version 1 relevés par le contre-audit du 23/12 : identité du contexte incomplète, instantané transmis d'un exercice au suivant,
 * évènements tardifs d'une ancienne instance acceptés (voir « IDENTITÉ, GÉNÉRATIONS » plus bas).
 *
 * La scène est un rectangle. Elle contient le décor officiel du toit urbain, une ligne de sol et UN emplacement de personnage.
 * Dans l'emplacement, un seul FOURNISSEUR rend le personnage. La scène choisit le fournisseur, pas l'écran :
 *   1. une DÉMONSTRATION n'est affichée que si un fournisseur de démonstration répond « exacte » pour CET exercice ;
 *   2. sinon le REPLI : l'âme du joueur, immobile, pieds sur la même ligne de sol ;
 *   3. si même le repli échoue, l'emplacement reste vide et le décor reste affiché. Jamais d'erreur vers l'écran.
 *
 * SÉPARATIONS. La scène ne lit aucun stockage, n'importe ni le moteur sportif ni le moteur du corps, ne mesure pas le temps,
 * ne lance aucune minuterie ni boucle d'animation et n'écrit rien nulle part. Elle REÇOIT deux choses de l'écran : un contexte
 * (exercice, joueur) par regler(), et les instantanés du contrat de rendu de la séance par instantane(). Elle ne renvoie à l'écran
 * que son état (etat()). Le mode guidé ne dépend pas d'elle : sans démonstration, le rythme reste donné par l'interface.
 *
 * FOURNISSEURS. Un fournisseur est un objet { id, version, role, priorite, sait(contexte), monter(hote, contexte, outils) }.
 *   role      : 'demonstration' ou 'repli' ;
 *   sait      : fonction pure et immédiate. Renvoie null (« je ne sais pas ») ou { exactitude, raison }. Seule l'exactitude
 *               'exacte' donne droit à l'affichage d'une démonstration ; un repli renvoie { exactitude: 'repli' } ;
 *   monter    : crée ses éléments dans l'hôte et renvoie { taille(geometrie), instantane(v), demonter() } ;
 *   outils    : { echec(motif), change(), … } (liste complète plus bas, « évènements asynchrones »). echec signale une panne, même après coup (image introuvable…) : la scène passe alors
 *               au fournisseur suivant. change prévient que la taille rendue a changé (image chargée).
 * Deux fournisseurs sont inscrits ici : « fondu » (les poses existantes, selon l'inventaire entrainement/demonstrations.js) et
 * « ame » (repli). Le moteur anatomique (AAE) n'est NI requis NI nommé par ce fichier : le jour venu, il s'inscrira comme un
 * fournisseur de démonstration de priorité plus haute, par QuestScene.fournisseurs.inscrire(), sans modifier la scène ni les écrans.
 *
 * IDENTITÉ, GÉNÉRATIONS (contrat 2).
 *   - L'identité d'un contexte est faite de TOUS ses champs : exercice (id, nom, famille, mode), joueur (sexe, corps, image, apparence),
 *     variante, côté, matériel. Un seul champ change : le fournisseur est démonté puis remonté avec le nouveau contexte.
 *   - Chaque montage ouvre une GÉNÉRATION. Les outils echec() et change() donnés à une instance ne valent que pour sa génération :
 *     venus d'une instance démontée, ils sont ignorés, même si le même fournisseur est de nouveau affiché.
 *   - Le dernier instantané est gardé pour le contexte courant seulement (il sert au fournisseur suivant après une panne). Il est
 *     oublié à tout changement de contexte. Un instantané qui nomme un autre exercice (exerciseId) ou plus ancien que le dernier reçu
 *     (sequence) est rejeté.
 *
 * GÉNÉRATION DE CONTEXTE (contrat 3, contre-audit du lot 4-C). Chaque changement de contexte (exercice, matériel, variante, côté,
 * morphologie, apparence, vidage) ouvre une génération de contexte, donnée par regler() et etat() dans « contexte ». Un instantané
 * est situé de trois façons, de la plus sûre à la moins sûre :
 *   - il porte la génération de contexte pour laquelle il a été produit (2e argument de instantane(), ou champ contextGeneration) :
 *     il est transmis si c'est la génération en cours, rejeté sinon (motif autre_contexte), quel que soit son numéro de séquence ;
 *   - sans génération, avec un numéro de séquence : il est rejeté s'il est inférieur ou égal au plus grand numéro accepté avant le
 *     dernier changement de contexte (motif plus_ancien) ;
 *   - sans génération ni numéro : il n'est accepté que dans le premier contexte de la scène ; ensuite il ne peut plus être situé,
 *     il est rejeté (motif non_date).
 * Une panne de fournisseur ne change pas la génération de contexte : le repli reçoit le dernier instantané de cette génération.
 *
 * ÉVÈNEMENTS ASYNCHRONES (contrat 3, révision 1, arbitrage du 24/12). Tout ce qu'un fournisseur fait APRÈS son montage (image ou
 * ressource chargée, minuteur, image d'animation, réponse d'un calcul) est lié à SA génération de montage :
 *   - outils = { generation, contexte, echec(motif), change(), vivant(), lier(fonction), reglages }. generation et contexte nomment
 *     le montage et la génération de contexte de l'instance. echec() et change() rendent true s'ils ont été pris en compte, false
 *     sinon. vivant() dit si l'instance est encore celle qui est affichée. lier(f) rend une fonction qui n'exécute f que si
 *     l'instance est encore affichée : c'est le passage obligé de tout rappel différé d'un fournisseur.
 *   - Un évènement venu d'une génération passée, ou d'une scène détruite, est REJETÉ et compté (etat().evenements) ; il ne modifie
 *     jamais la scène en cours.
 *   - Chaque montage reçoit son propre calque (élément « hote » passé à monter()). Au démontage le calque est retiré de la scène :
 *     une instance passée qui écrirait encore dans son calque n'écrit plus dans la scène affichée.
 *   - Un fournisseur qui se déclare asynchrone (asynchrone: true, ce que fera le moteur anatomique) n'accepte que des instantanés
 *     DATÉS de leur génération de contexte : sans génération, ils sont rejetés (motif non_date), même dans le premier contexte.
 *
 * Aucune image n'est créée ni modifiée. Le décor emploie les fichiers de accueil/assets/decor, aux mêmes proportions et avec la
 * même mise en place que l'accueil (toit ancré en bas, personnage debout sur la dalle).
 */
(function (G) {
'use strict';
const VERSION = 3, CONTRAT = 3, REVISION = 1;   // révision 1 : évènements asynchrones liés à leur génération (24/12)
const HAUTEUR_MIN = 160;          // emplacement de moins de 160 points de haut : personnage masqué, décor conservé
const SOL_ZONE = 0.88;            // ligne de sol à 88 % de la hauteur de l'emplacement (jeton --scene-sol)
const TETE_ZONE = 0.03;           // marge au-dessus de la tête
const STATURE_MAX = 1.11;         // taille du personnage debout, au plus 1,11 fois la largeur (règle de l'accueil)
const LARGEUR_MAX = 0.96;         // un personnage n'occupe pas plus de 96 % de la largeur de l'emplacement
const LARGEUR_HORIZONTALE = 0.82; // mouvement au sol (posture horizontale) : l'image occupe 82 % de la largeur à tous les formats (contre-audit 4-C : cadrage des petits écrans)
const FONDU_FENETRE = 0;          // POSES FRANCHES (arbitrage de Kenny du 24/12, provisoire) : chaque pose est tenue, puis remplacée d'un coup au milieu de
                                  // l'intervalle ; jamais deux silhouettes à la fois. Réversible : 0,3 rend l'ancien fondu sur 30 % de l'intervalle, et
                                  // creer({ fonduFenetre }) le règle pour une seule scène. Ne concerne que le fournisseur « fondu » (images), pas le futur AAE.
const CERISIER_MIN = 480;         // la branche de cerisier, accrochée en haut, n'est affichée que si la scène fait au moins 480 points de haut
// Image du toit : 922 × 1706. La dalle où l'on se tient va de 1200 à 1640 ; l'accueil pose les pieds vers 1363.
const TOIT = Object.freeze({ largeur: 922, hauteur: 1706, solMin: 1200, solMax: 1640 });
const ROLES = ['demonstration', 'repli'];
const NIVEAUX = Object.freeze(['demonstration', 'repli', 'vide']);

const doc = G.document;
const decorURL = p => new URL('accueil/assets/decor/' + p, doc.baseURI).href;
const el = (nom, classe) => { const e = doc.createElement(nom); if (classe) e.className = classe; return e; };
const fini = n => typeof n === 'number' && Number.isFinite(n);
const borne = (n, a, b) => Math.max(a, Math.min(b, n));
function boite(e, x, y, w, h) { const s = e.style; s.left = x + 'px'; s.top = y + 'px'; if (w != null) s.width = w + 'px'; if (h != null) s.height = h + 'px'; }

// ---------- signal technique dédupliqué (une fois par motif, fournisseur et exercice) ----------
const signales = new Set();
function signaler(motif, detail) { const d = Object.assign({ source: 'scene', motif }, detail || {}), cle = [motif, d.fournisseur || '', d.exercice || ''].join('|');
  if (signales.has(cle)) return false; signales.add(cle);
  try { console.warn('[Quest] anomalie de scène : ' + motif + (d.fournisseur ? ' (' + d.fournisseur + ')' : '')); G.dispatchEvent(new CustomEvent('quest:anomalie-scene', { detail: Object.freeze(d) })); } catch (e) {}
  return true; }

// ---------- registre des fournisseurs ----------
const REGISTRE = [];
function inscrire(f) {
  if (!f || typeof f !== 'object') throw new TypeError('QuestScene : fournisseur attendu');
  if (typeof f.id !== 'string' || !/^[a-z][a-z0-9_]{1,30}$/.test(f.id)) throw new TypeError('QuestScene : identifiant de fournisseur invalide');
  if (!ROLES.includes(f.role)) throw new TypeError('QuestScene : rôle de fournisseur inconnu');
  if (!fini(f.version) || !fini(f.priorite)) throw new TypeError('QuestScene : version et priorité numériques attendues');
  if (typeof f.sait !== 'function' || typeof f.monter !== 'function') throw new TypeError('QuestScene : sait() et monter() attendus');
  if (f.asynchrone !== undefined && typeof f.asynchrone !== 'boolean') throw new TypeError('QuestScene : asynchrone doit être vrai ou faux');
  if (REGISTRE.some(x => x.id === f.id)) throw new TypeError('QuestScene : fournisseur déjà inscrit : ' + f.id);
  REGISTRE.push(Object.freeze({ id: f.id, version: f.version, role: f.role, priorite: f.priorite, asynchrone: f.asynchrone === true, sait: f.sait, monter: f.monter }));
  REGISTRE.sort((a, b) => b.priorite - a.priorite || (a.id < b.id ? -1 : 1));
  return true; }
function retirer(id) { const i = REGISTRE.findIndex(x => x.id === id); if (i < 0) return false; REGISTRE.splice(i, 1); return true; }
function liste() { return REGISTRE.map(f => Object.freeze({ id: f.id, version: f.version, role: f.role, priorite: f.priorite, asynchrone: f.asynchrone })); }

// ---------- contexte : ce que l'écran donne à la scène, recopié et figé (rien d'autre n'est lu) ----------
function lireContexte(c) {
  if (!c || typeof c !== 'object') return null;
  const e = c.exercice, j = c.joueur || {};
  if (!e || typeof e !== 'object' || typeof e.id !== 'string' || !e.id) return null;
  const texte = v => typeof v === 'string' ? v : null;
  return Object.freeze({ contrat: CONTRAT,
    exercice: Object.freeze({ id: e.id, nom: texte(e.nom), famille: texte(e.famille), mode: e.mode === 'temps' ? 'temps' : 'reps' }),
    // corps = morphologie ; apparence = clé opaque de la personnalisation utile au rendu (palette, tenue…), vide aujourd'hui
    joueur: Object.freeze({ sexe: j.sexe === 'f' ? 'f' : 'g', corps: texte(j.corps), image: texte(j.image), apparence: texte(j.apparence) }),
    // champs réservés du contrat de rendu, vides aujourd'hui, que le moteur anatomique remplira
    variantId: texte(c.variantId), side: texte(c.side), equipmentRefs: Object.freeze(Array.isArray(c.equipmentRefs) ? c.equipmentRefs.filter(x => typeof x === 'string') : []) }); }
// Identité du contexte : TOUS les champs recopiés ci-dessus, dans leur ordre fixe (contrat 2). Rien de ce qui peut changer le rendu n'est omis.
const cleContexte = c => JSON.stringify(c);

// ---------- choix du fournisseur (fonction pure : aucun élément créé) ----------
function choisirDans(ctx, exclus) {
  const ecartes = [], essai = f => { try { return { r: f.sait(ctx) }; } catch (e) { signaler('fournisseur_en_erreur', { fournisseur: f.id, exercice: ctx.exercice.id, etape: 'sait' }); return { erreur: true }; } };
  for (const f of REGISTRE) { if (f.role !== 'demonstration') continue;
    if (exclus && exclus.has(f.id)) { ecartes.push({ id: f.id, motif: 'en_panne' }); continue; }
    const t = essai(f); if (t.erreur) { ecartes.push({ id: f.id, motif: 'erreur' }); continue; }
    if (!t.r || typeof t.r !== 'object') { ecartes.push({ id: f.id, motif: 'ne_sait_pas' }); continue; }
    if (t.r.exactitude !== 'exacte') { ecartes.push({ id: f.id, motif: 'non_exacte', exactitude: String(t.r.exactitude) }); continue; }
    return { f, niveau: 'demonstration', exactitude: 'exacte', ecartes }; }
  for (const f of REGISTRE) { if (f.role !== 'repli') continue;
    if (exclus && exclus.has(f.id)) { ecartes.push({ id: f.id, motif: 'en_panne' }); continue; }
    const t = essai(f); if (t.erreur) { ecartes.push({ id: f.id, motif: 'erreur' }); continue; }
    if (!t.r) { ecartes.push({ id: f.id, motif: 'ne_sait_pas' }); continue; }
    return { f, niveau: 'repli', exactitude: 'repli', ecartes }; }
  return { f: null, niveau: 'vide', exactitude: null, ecartes }; }
// Ce que la scène afficherait pour ce contexte, sans rien créer : sert aux contrôles et à l'inventaire.
function choisir(contexte) { const ctx = lireContexte(contexte); if (!ctx) return Object.freeze({ niveau: 'vide', fournisseur: null, exactitude: null, ecartes: Object.freeze([]), motif: 'contexte_invalide' });
  const c = choisirDans(ctx, null); return Object.freeze({ niveau: c.niveau, fournisseur: c.f ? c.f.id : null, exactitude: c.exactitude, ecartes: Object.freeze(c.ecartes.map(Object.freeze)) }); }

// ---------- décor du toit urbain : mise en place calculée (fonction pure) ----------
// largeur et hauteur de la scène, y de la ligne de sol dans la scène. Mêmes règles que l'accueil : tout se cale sur l'image du toit,
// qui prend la largeur de la scène ; le toit est ancré en bas, puis glissé au besoin pour que la ligne de sol tombe sur la dalle.
function calculerDecor(W, H, ySol) {
  if (!fini(W) || !fini(H) || !fini(ySol) || W <= 0 || H <= 0) return null;
  const k = W / 360, s = W / TOIT.largeur, rh = TOIT.hauteur * s;
  let rt = H - rh, solImage = (ySol - rt) / s;
  if (solImage > TOIT.solMax) { solImage = TOIT.solMax; rt = ySol - solImage * s; }
  else if (solImage < TOIT.solMin) { solImage = TOIT.solMin; rt = ySol - solImage * s; }
  const P = (x, y) => [x * s, rt + y * s], d = 150 * s, [sx, sy] = P(650, 800), cw = 490 * k, chh = cw * 347 / 1700, bh = 213.33 * k, gh = 330 * s, gw = gh * 136 / 600, [bx, by] = P(790, 618), tw = 260 * k;
  return { k, s, toitHaut: rt, toitBas: rt + rh, solImage, comble: Math.max(0, H - (rt + rh)), cerisier: H >= CERISIER_MIN,
    boites: {
      ciel: [-0.05 * W, Math.min(0, rt - 146.67 * k) - 0.05 * rh, W * 1.1, rh * 1.1],
      lueur: [sx - d * 1.7, sy - d * 1.7, d * 3.4, d * 3.4],
      soleil: [sx - d / 2, sy - d / 2, d, d * 403 / 400],
      ville: [(W - cw) / 2 - 13.33 * k, P(0, 945)[1] - chh, cw, chh],
      banniere: [2.67 * k, rt + 30 * k, bh * 322 / 800, bh],
      toit: [0, rt, W, rh],
      sac: [bx - gw / 2, by, gw, gh],
      cerisier: [W - tw + 34 * k, -45 * k, tw, tw * 456 / 906] } }; }

// ---------- fournisseur « fondu » : les poses existantes, pour les seuls exercices que l'inventaire dit exacts ----------
const fondu = { id: 'fondu', version: 1, role: 'demonstration', priorite: 10,
  sait(ctx) { const D = G.QuestDemonstrations; if (!D || ctx.exercice.mode === 'temps') return null;
    const l = D.pour(ctx.exercice.id); if (!l || l.exactitude === 'absente') return null;
    const j = D.jeu(l.jeu); if (!j || !j.dossier[ctx.joueur.sexe]) return null;
    return { exactitude: l.exactitude, raison: l.raison }; },
  monter(hote, ctx, outils) { const D = G.QuestDemonstrations, j = D.jeu(D.pour(ctx.exercice.id).jeu), sx = ctx.joueur.sexe, cadre = j.cadre[sx];
    const b = el('div', 'qe-scene-fondu'); b.dataset.jeu = j.dossier[sx]; let reste = j.images.length, y = 0;
    const ims = j.images.map((n, i) => { const im = el('img'); im.alt = ''; im.decoding = 'async'; im.dataset.k = String(j.cles[i]); im.style.opacity = i ? '0' : '1';
      im.onload = () => { if (--reste === 0) b.dataset.pret = '1'; }; im.onerror = () => outils.echec('image_introuvable');
      im.src = new URL('img/demo/' + j.dossier[sx] + '/' + n + '.webp', doc.baseURI).href; b.appendChild(im); return im; });
    hote.appendChild(b);
    // y = 0 en haut, 1 en bas. Entre deux poses voisines, chaque pose est TENUE et le passage se fait sur une fenêtre courte au milieu
    // de l'intervalle (FONDU_FENETRE) : la double silhouette n'existe que pendant ce passage. Les deux opacités valent toujours 1 à elles
    // deux et s'additionnent (scene.css : mix-blend-mode plus-lighter) : le décor ne se voit pas à travers le corps.
    const FEN = outils && outils.reglages && fini(outils.reglages.fonduFenetre) ? outils.reglages.fonduFenetre : FONDU_FENETRE; b.dataset.fenetre = String(FEN);
    const part = t => FEN > 0 ? borne((t - (0.5 - FEN / 2)) / FEN, 0, 1) : (t < 0.5 ? 0 : 1);
    const poser = () => { const k = j.cles; ims.forEach((m, i) => { let o = 0; if (y === k[i]) o = 1; else if (i > 0 && y > k[i - 1] && y < k[i]) o = part((y - k[i - 1]) / (k[i] - k[i - 1])); else if (i < k.length - 1 && y > k[i] && y < k[i + 1]) o = 1 - part((y - k[i]) / (k[i + 1] - k[i])); m.style.opacity = o.toFixed(3); }); };
    return {
      taille(g) { let w, h; if (j.posture === 'horizontale') { w = g.largeur * LARGEUR_HORIZONTALE; h = w * cadre[1] / cadre[0]; }   // au sol : la largeur commande, la hauteur ne limite que si la pose ne tient pas au-dessus du sol else { h = g.stature / j.stature[sx]; w = h * cadre[0] / cadre[1]; }
        const f = Math.min(1, g.largeur * LARGEUR_MAX / w, g.sol / (h * j.sol[sx])); w *= f; h *= f;
        boite(b, (g.largeur - w) / 2, g.sol - h * j.sol[sx], w, h); return { emprise: w }; },
      instantane(v) { const p = v && fini(v.poseProgress) ? borne(v.poseProgress, 0, 1) : 0; if (p !== y) { y = p; poser(); } },
      demonter() { ims.forEach(m => { m.onload = m.onerror = null; }); b.remove(); } }; } };

// ---------- fournisseur « ame » : le repli. L'image de l'âme du joueur, entière, immobile ----------
const ame = { id: 'ame', version: 1, role: 'repli', priorite: 0,
  sait(ctx) { return ctx.joueur.image ? { exactitude: 'repli' } : null; },
  monter(hote, ctx, outils) { const b = el('div', 'qe-scene-ame'), im = el('img'); let rapport = 0.6, geo = null;
    const placer = () => { if (!geo) return; let h = geo.stature, w = h * rapport; const f = Math.min(1, geo.largeur * LARGEUR_MAX / w); w *= f; h *= f; boite(b, (geo.largeur - w) / 2, geo.sol - h, w, h); return { emprise: w }; };
    im.alt = ''; im.decoding = 'async'; im.onload = () => { if (im.naturalWidth && im.naturalHeight) rapport = im.naturalWidth / im.naturalHeight; b.dataset.pret = '1'; placer(); outils.change(); };
    im.onerror = () => outils.echec('image_introuvable'); im.src = new URL(ctx.joueur.image, doc.baseURI).href; b.appendChild(im); hote.appendChild(b);
    return { taille(g) { geo = g; return placer(); }, instantane() {}, demonter() { im.onload = im.onerror = null; b.remove(); } }; } };

// ---------- une scène ----------
// options.fonduFenetre (0 à 1) : fenêtre du fondu entre deux poses pour CETTE scène (0 = poses franches). Par défaut FONDU_FENETRE.
function creer(options) {
  const reglages = Object.freeze({ fonduFenetre: options && fini(options.fonduFenetre) ? borne(options.fonduFenetre, 0, 1) : FONDU_FENETRE });
  const racine = el('div', 'qe-scene'), decor = el('div', 'qe-scene-decor'), zone = el('div', 'qe-scene-zone'), ombre = el('div', 'qe-scene-ombre'), hote = el('div', 'qe-scene-hote'), sol = el('div', 'qe-scene-sol');
  racine.dataset.decor = 'toit_urbain'; racine.dataset.niveau = 'vide'; racine.dataset.personnage = 'masque'; decor.setAttribute('aria-hidden', 'true');
  const couches = {}; for (const n of ['ciel', 'lueur', 'soleil', 'ville', 'banniere', 'toit', 'sac', 'cerisier', 'comble']) {
    const c = n === 'lueur' || n === 'comble' ? el('div', 'qe-scene-' + n) : el('img', 'qe-scene-' + n); if (c.tagName === 'IMG') { c.alt = ''; c.decoding = 'async'; c.src = decorURL(n + '.webp'); } couches[n] = c; decor.appendChild(c); }
  couches.cerisier.style.transform = 'scaleX(-1)';
  zone.appendChild(ombre); zone.appendChild(hote); racine.appendChild(decor); racine.appendChild(sol); racine.appendChild(zone);

  let cadre = { haut: 0, bas: 0, gauche: 0, droite: 0 }, ctx = null, cle = null, actif = null, dernier = null, detruit = false, geo = null, mesure = null, motif = null, ecartes = [];
  let generation = 0, rejetes = 0, contexteGen = 0, premiereGen = 0, seqMax = -Infinity, plancher = -Infinity;   // contrat 3 : génération de CONTEXTE, plus grand numéro de séquence accepté, et sa valeur au dernier changement de contexte
  const rejets = { sans_contexte: 0, autre_exercice: 0, autre_contexte: 0, plus_ancien: 0, non_date: 0 };
  // révision 1 : évènements des fournisseurs (echec, change, rappels liés). Acceptés seulement s'ils viennent de l'instance affichée.
  const evenements = { acceptes: 0, rejetes: 0, ancienne_generation: 0, scene_detruite: 0 };
  const admis = g => { const m = detruit ? 'scene_detruite' : !actif || actif.gen !== g ? 'ancienne_generation' : null; if (m) { evenements.rejetes++; evenements[m]++; return false; } evenements.acceptes++; return true; };
  const nouveauContexte = c => { contexteGen++; plancher = seqMax; dernier = null; if (c && !premiereGen) premiereGen = contexteGen; };   // génération : numéro du montage en cours ; rejetes : instantanés refusés (autre exercice, plus ancien)
  const exclus = new Set();

  function demonter() { if (!actif) return; const a = actif; actif = null; try { a.instance && a.instance.demonter && a.instance.demonter(); } catch (e) { signaler('fournisseur_en_erreur', { fournisseur: a.f.id, exercice: ctx ? ctx.exercice.id : null, etape: 'demonter' }); } while (hote.firstChild) hote.removeChild(hote.firstChild); }   // le calque de l'instance quitte la scène avec elle
  // g : génération de l'instance qui signale. Une instance démontée (génération passée) n'a plus aucun effet.
  function panne(g, f, etape, m) { if (detruit || !actif || actif.gen !== g) return; signaler(m || 'fournisseur_en_erreur', { fournisseur: f.id, exercice: ctx ? ctx.exercice.id : null, etape }); exclus.add(f.id); installer(); }
  function appliquerTaille() { if (!actif || !geo) return; let r = null; try { r = actif.instance.taille && actif.instance.taille(geo); } catch (e) { return panne(actif.gen, actif.f, 'taille'); }
    const emp = r && fini(r.emprise) ? r.emprise : geo.stature * 0.5, l = emp * 0.9, h = 14 * mesure.k; boite(ombre, (geo.largeur - l) / 2, geo.sol - h * 0.62, l, h); }
  function installer() { demonter(); if (!ctx) { racine.dataset.niveau = 'vide'; etiqueter(); return; }
    // chaque tour écarte un fournisseur en panne : il y a au plus autant de tours que de fournisseurs inscrits (contrat 1 : huit tours au plus)
    for (let garde = REGISTRE.length + 1; garde > 0; garde--) { const c = choisirDans(ctx, exclus); ecartes = c.ecartes;
      if (!c.f) { racine.dataset.niveau = 'vide'; delete racine.dataset.fournisseur; motif = 'aucun_fournisseur'; etiqueter(); return; }
      const f = c.f, g = ++generation; let instance = null, monte = false, rate = false;
      // echec(motif) : panne signalée par le fournisseur (tout de suite ou plus tard) ; change() : sa taille a changé (image chargée)
      // Révision 1 : chaque montage a son calque et ses outils, liés à sa génération. Pendant monter(), echec() vaut refus du montage
      // et change() est sans objet ; ensuite, tout évènement d'une génération passée ou d'une scène détruite est rejeté et compté.
      const calque = el('div', 'qe-scene-calque'); calque.dataset.generation = String(g); hote.appendChild(calque);
      const outils = Object.freeze({ generation: g, contexte: contexteGen,
        echec: m => { if (!monte) { rate = true; return false; } if (!admis(g)) return false; panne(g, f, 'rendu', typeof m === 'string' ? m : 'fournisseur_en_erreur'); return true; },
        change: () => { if (!monte) return false; if (!admis(g)) return false; appliquerTaille(); return true; },
        vivant: () => !detruit && (monte ? !!actif && actif.gen === g : true),
        lier: fn => function () { if (typeof fn !== 'function' || (monte ? !admis(g) : detruit)) return undefined; return fn.apply(this, arguments); },
        reglages });
      try { instance = f.monter(calque, ctx, outils); } catch (e) { instance = null; }
      monte = true;
      if (rate || !instance || typeof instance !== 'object') { if (instance && typeof instance.demonter === 'function') { try { instance.demonter(); } catch (e) {} } while (hote.firstChild) hote.removeChild(hote.firstChild); signaler('fournisseur_en_erreur', { fournisseur: f.id, exercice: ctx.exercice.id, etape: 'monter' }); exclus.add(f.id); continue; }
      actif = { f, instance, gen: g, niveau: c.niveau, exactitude: c.exactitude }; racine.dataset.niveau = c.niveau; racine.dataset.fournisseur = f.id; motif = null; etiqueter();
      appliquerTaille(); if (actif && actif.gen === g && dernier) transmettre(dernier); return; }
    racine.dataset.niveau = 'vide'; motif = 'aucun_fournisseur'; etiqueter(); }
  function transmettre(v) { if (!actif) return; const f = actif.f, g = actif.gen; try { actif.instance.instantane && actif.instance.instantane(v); } catch (e) { panne(g, f, 'instantane'); } }
  function etiqueter() { const n = racine.dataset.niveau; if (n === 'vide' || racine.dataset.personnage === 'masque') { racine.removeAttribute('role'); racine.removeAttribute('aria-label'); racine.setAttribute('aria-hidden', 'true'); return; }
    racine.removeAttribute('aria-hidden'); racine.setAttribute('role', 'img'); racine.setAttribute('aria-label', n === 'demonstration' ? 'Ton âme montre le mouvement' + (ctx && ctx.exercice.nom ? ' : ' + ctx.exercice.nom : '') : 'Ton âme'); }

  function disposer() { if (detruit) return null; const W = racine.clientWidth, H = racine.clientHeight; if (!W || !H) return null;
    const zx = borne(cadre.gauche, 0, W), zy = borne(cadre.haut, 0, H), zl = Math.max(0, W - zx - borne(cadre.droite, 0, W)), zh = Math.max(0, H - zy - borne(cadre.bas, 0, H)), ySol = zy + zh * SOL_ZONE;
    const d = calculerDecor(W, H, ySol); if (!d) return null;
    for (const n in d.boites) boite(couches[n], d.boites[n][0], d.boites[n][1], d.boites[n][2], d.boites[n][3]);
    boite(couches.comble, 0, d.toitBas - 1, W, d.comble + 1); couches.comble.style.display = d.comble > 0 ? '' : 'none';
    racine.dataset.cerisier = d.cerisier ? 'oui' : 'non';
    boite(zone, zx, zy, zl, zh); boite(sol, 0, ySol, W, 0);
    const visible = zh >= HAUTEUR_MIN && zl > 0; racine.dataset.personnage = visible ? 'visible' : 'masque';
    mesure = { largeur: W, hauteur: H, zone: { x: zx, y: zy, l: zl, h: zh }, sol: ySol, k: d.k, solImage: d.solImage, comble: d.comble, toitHaut: d.toitHaut };
    geo = Object.freeze({ largeur: zl, hauteur: zh, sol: zh * SOL_ZONE, stature: Math.max(0, Math.min((SOL_ZONE - TETE_ZONE) * zh, STATURE_MAX * zl)), visible });
    appliquerTaille(); etiqueter(); return mesure; }

  const RO = typeof G.ResizeObserver === 'function' ? new G.ResizeObserver(() => { try { disposer(); } catch (e) {} }) : null; if (RO) RO.observe(racine);

  const api = {
    element: racine,
    // contexte : { exercice: { id, nom, famille, mode }, joueur: { sexe: 'g' | 'f', corps, image } }. null vide l'emplacement.
    regler(contexte) { if (detruit) return api.etat(); try { const c = contexte == null ? null : lireContexte(contexte);
        if (contexte != null && !c) { signaler('contexte_invalide', {}); if (ctx) nouveauContexte(null); ctx = null; cle = null; dernier = null; exclus.clear(); installer(); motif = 'contexte_invalide'; return api.etat(); }
        const k = c ? cleContexte(c) : null; if (k === cle && (actif || !c)) return api.etat();
        // nouveau contexte : l'instantané gardé appartenait à l'ancien, il est oublié (contrat 2) ; une génération de contexte s'ouvre (contrat 3)
        if (k !== cle) nouveauContexte(c); ctx = c; cle = k; dernier = null; exclus.clear(); if (!mesure) disposer(); installer(); } catch (e) { signaler('scene_en_erreur', { etape: 'regler' }); }
      return api.etat(); },
    // instantané du contrat de rendu de la séance (poseProgress : 0 en haut, 1 en bas). La scène le transmet, elle ne le modifie pas.
    // g (ou v.contextGeneration) : génération de contexte pour laquelle l'instantané a été produit (voir l'en-tête, contrat 3).
    // Rejetés : sans contexte ; autre exercice (exerciseId) ; autre génération de contexte ; plus ancien (sequence) ; impossible à situer.
    instantane(v, g) { if (detruit) return false; if (!v || typeof v !== 'object') { dernier = null; return false; }
      const gv = g != null ? g : v.contextGeneration, date = gv != null, seq = fini(v.sequence);
      const refus = !ctx ? 'sans_contexte' : typeof v.exerciseId === 'string' && v.exerciseId !== ctx.exercice.id ? 'autre_exercice'
        : date && gv !== contexteGen ? 'autre_contexte'
        : !date && actif && actif.f.asynchrone === true ? 'non_date'           // révision 1 : fournisseur asynchrone, instantané obligatoirement daté
        : !date && seq && v.sequence <= plancher ? 'plus_ancien'
        : !date && !seq && contexteGen !== premiereGen ? 'non_date'
        : dernier && seq && fini(dernier.sequence) && v.sequence < dernier.sequence ? 'plus_ancien' : null;
      if (refus) { rejetes++; rejets[refus]++; return false; }
      if (seq && v.sequence > seqMax) seqMax = v.sequence;
      dernier = v; transmettre(v); return true; },
    // marges de l'emplacement du personnage dans la scène, en points. Par défaut l'emplacement est la scène entière.
    cadrer(c) { c = c || {}; const n = v => fini(v) && v > 0 ? v : 0; cadre = { haut: n(c.haut), bas: n(c.bas), gauche: n(c.gauche), droite: n(c.droite) }; disposer(); return api.etat(); },
    disposer() { try { disposer(); } catch (e) { signaler('scene_en_erreur', { etape: 'disposer' }); } return api.etat(); },
    etat() { return Object.freeze({ contrat: CONTRAT, revision: REVISION, generation, contexte: contexteGen, instantanesRejetes: rejetes, rejets: Object.freeze(Object.assign({}, rejets)), evenements: Object.freeze(Object.assign({}, evenements)), niveau: racine.dataset.niveau, fournisseur: actif ? actif.f.id : null, exactitude: actif ? actif.exactitude : null,
      personnage: racine.dataset.personnage, exercice: ctx ? ctx.exercice.id : null, motif, ecartes: Object.freeze(ecartes.map(e => Object.freeze(Object.assign({}, e)))),
      mesure: mesure ? Object.freeze({ largeur: mesure.largeur, hauteur: mesure.hauteur, zone: Object.freeze(Object.assign({}, mesure.zone)), sol: mesure.sol, solImage: mesure.solImage, comble: mesure.comble }) : null }); },
    detruire() { if (detruit) return; demonter(); detruit = true; dernier = null; if (RO) RO.disconnect(); racine.remove(); }
  };
  return Object.freeze(api);
}

inscrire(fondu); inscrire(ame);
G.QuestScene = Object.freeze({ VERSION, CONTRAT, REVISION, HAUTEUR_MIN, SOL_ZONE, FONDU_FENETRE, LARGEUR_HORIZONTALE, NIVEAUX, TOIT, creer, choisir, calculerDecor,
  fournisseurs: Object.freeze({ inscrire, retirer, liste }) });
})(typeof window !== 'undefined' ? window : globalThis);
