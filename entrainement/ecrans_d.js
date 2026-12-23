/* Quest — Entraînement, lot 4, étape 4-D : SÉANCE EN COURS (exercice courant et liste des exercices) et BILAN DE SÉANCE
 * (23/12/2026, branche isolée, derrière la bascule).
 *
 * Comme les écrans de l'étape 4-C, ce fichier COMPOSE des écrans avec les composants de l'étape 4-A (QuestComposants) et, pour le
 * bilan, la scène de l'étape 4-B (QuestScene). Il ne contient AUCUNE règle sportive : il ne lit pas le stockage, n'appelle ni le
 * contrôleur de séance ni le moteur du corps, ne calcule ni durée, ni XP, ni record. L'application (app.js) lui donne des textes et
 * des nombres déjà établis, et branche elle-même les commandes avec le même code que pour les écrans actuels : les commandes portent
 * donc les MÊMES identifiants et attributs (fin, clk, tinf, ggo, mlibre, adds, rms, prev, next, pass, data-f, data-n, data-ok, data-tp,
 * data-dec pour la séance en cours ; home, savem pour le bilan).
 *
 * Séance en cours : aucune maquette validée n'existe pour cet écran. La composition proposée reprend le Design System : bandeau violet
 * (identité), une seule action rouge (lancer la série), commandes neutres, zones tactiles de 48 points, liste des exercices à la demande.
 * Bilan : composition de M10B (bandeau doré, UN personnage, trois résultats, expérience, « Continuer »), accès aux détails comme
 * dans M10A. Le personnage est l'âme du joueur sur le toit officiel : aucune illustration nouvelle. Il n'est pas réduit quand les
 * détails s'ouvrent (ils s'ouvrent par-dessus). Ni silhouette rouge, ni pourcentage musculaire, ni grammes de muscle, ni récompense
 * inventée : seuls les résultats enregistrés de la séance sont montrés ; une valeur inconnue est dite inconnue, jamais zéro.
 *
 * Si un composant ou la scène manque, liste() et bilan() rendent null : l'application affiche alors ses écrans actuels.
 */
(function (G) {
'use strict';
const VERSION = 1, doc = G.document;
const K = () => G.QuestComposants, SC = () => G.QuestScene;
const el = (nom, classe, texte) => { const e = doc.createElement(nom); if (classe) e.className = classe; if (texte != null) e.textContent = String(texte); return e; };
const fini = n => typeof n === 'number' && isFinite(n);
const PART_VISIBLE = 0.42;   // bilan : si la place manque, le personnage garde sa taille et le pupitre recouvre ses jambes ; au moins 42 % du corps (tête, buste) reste visible
const STATURE_LARGEUR = 1.11; // taille du personnage debout : au plus 1,11 fois la largeur (règle de l'accueil, reprise par la scène)
const STATURE_ZONE = 0.85;   // taille du personnage debout dans son emplacement (sol à 88 %, marge de tête 3 % : scène 4-B)

function pret() { const k = K(), s = SC(); return !!(k && s && k.VERSION >= 2 && s.CONTRAT >= 3 && typeof G.ResizeObserver === 'function'); }

/* ---------- fenêtre modale par-dessus un écran : reste inerte, focus, tabulation gardée, « Échap » ---------- */
function modale(racine, feuille, declencheur, premier, inertes) {
  let retour = null;
  const focusables = () => [...feuille.querySelectorAll('button, input, [tabindex]:not([tabindex="-1"])')].filter(e => !e.disabled && !e.closest('[hidden]') && e.getClientRects().length);
  const regler = v => { v = !!v; if (v === !feuille.hidden) return; feuille.hidden = !v;
    inertes().forEach(x => { x.inert = v; if (v) x.setAttribute('aria-hidden', 'true'); else x.removeAttribute('aria-hidden'); });
    if (declencheur) declencheur.setAttribute('aria-expanded', String(v)); if (v) racine.dataset.feuille = ''; else delete racine.dataset.feuille;
    try { racine.dispatchEvent(new G.CustomEvent('quest:feuille', { bubbles: true, detail: { ouverte: v } })); } catch (e) {}   // l'application garde le retour du téléphone pendant que la fenêtre est ouverte
    if (v) { retour = doc.activeElement; try { (premier || feuille).focus({ preventScroll: true }); } catch (e) {} }
    else { const b = retour && retour.isConnected && racine.contains(retour) ? retour : declencheur; try { if (b && b.isConnected) b.focus({ preventScroll: true }); } catch (e) {} retour = null; } };
  feuille.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); regler(false); return; }
    if (e.key !== 'Tab') return; const l = focusables(); if (!l.length) { e.preventDefault(); return; } const i = l.indexOf(doc.activeElement);
    if (e.shiftKey ? i <= 0 : i === l.length - 1 || i < 0) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus({ preventScroll: true }); } });
  feuille.hidden = true; feuille.setAttribute('aria-modal', 'true'); if (declencheur) { declencheur.setAttribute('aria-haspopup', 'dialog'); declencheur.setAttribute('aria-expanded', 'false'); }
  return regler;
}
const rangee = (...enfants) => { const d = el('div', 'qe-d-rangee'); enfants.forEach(x => x && d.appendChild(x)); return d; };
const puce = (texte, choisi, attribut, valeur) => { const b = el('button', 'qe-ecran-puce qe-commande' + (choisi ? ' on' : ''), texte); b.type = 'button'; b.dataset[attribut] = String(valeur); b.setAttribute('aria-pressed', String(!!choisi)); return b; };
const titreSection = t => el('h3', 'qe-d-section', t);

/* ---------- SÉANCE EN COURS ---------- */
function liste(ctx) {
  if (!pret() || !ctx || !Array.isArray(ctx.exercices) || !ctx.exercice) return null;
  const k = K(), r = k.racine(), ex = ctx.exercice, n = ctx.exercices.length, cur = ctx.courant | 0;
  r.classList.add('qe-d-liste'); r.id = 'qliste'; r.dataset.ecran = 'seance';

  // en-tête : nom de la séance, durée, où l'on en est, « Terminer »
  const tete = el('header', 'qe-d-tete'); tete.appendChild(k.bandeau({ ton: 'repos', titre: ctx.nom || 'Séance', niveau: 1 }));
  const horloge = k.compteur({ texte: ctx.duree || '' }); horloge.id = 'clk'; horloge.setAttribute('aria-label', 'Durée de la séance');
  const fin = k.boutonNeutre({ texte: 'Terminer', id: 'fin' }), exos = k.boutonNeutre({ texte: 'Exercices', id: 'qexos' });
  const zc = el('div', 'qe-d-horloge'), ligne = el('div', 'qe-d-ligne'), t1 = el('div', 'qe-d-tiers'), t3 = el('div', 'qe-d-tiers');
  zc.appendChild(horloge); t1.appendChild(exos); t3.appendChild(fin); ligne.appendChild(t1); ligne.appendChild(zc); ligne.appendChild(t3); tete.appendChild(ligne);
  // avancement : un segment par exercice (décoratif, le texte est dans la pastille)
  const av = el('div', 'qe-d-avancement'); av.setAttribute('aria-hidden', 'true'); ctx.exercices.forEach((x, i) => { const s = el('i'); s.dataset.etat = i === cur ? 'courant' : x.fait ? 'fait' : 'a_faire'; av.appendChild(s); });
  tete.appendChild(av); r.appendChild(tete);

  // exercice courant
  const c = el('div', 'qe-d-exercice'), sur = k.pastille({ libelle: 'Exercice', chiffres: (cur + 1) + ' / ' + n }); sur.id = 'qsur';
  c.appendChild(sur); const h = el('h2', 'qe-d-nom', ex.nom); c.appendChild(h);
  if (ex.indisponible) {
    const p = el('div', 'qe-d-texte'); p.id = 'indispo'; p.appendChild(el('p', null, ex.indisponible)); c.appendChild(p);
  } else {
    if (ex.muscles) c.appendChild(el('p', 'qe-d-muscles', ex.muscles));
    // démonstration : l'application ne la fournit que si elle est exacte pour cet exercice (règle du 23/12) ; ressource validée, non modifiée
    if (ctx.demo && ctx.demo.nodeType === 1) { const z = el('div', 'qe-d-demo'); z.appendChild(ctx.demo); z.appendChild(el('p', 'qe-d-aide', 'Ton âme te montre le mouvement. Fais-le avec elle en série guidée.')); c.appendChild(z); }
    if (ex.record) { const p = el('p', 'qe-d-record'); p.appendChild(doc.createTextNode('Ton record : ')); p.appendChild(el('b', null, ex.record)); c.appendChild(p); }
    const inf = k.boutonNeutre({ texte: ex.consignesOuvertes ? 'Masquer les consignes' : 'Voir les consignes', id: 'tinf' }); inf.setAttribute('aria-expanded', String(!!ex.consignesOuvertes)); c.appendChild(rangee(inf));
    if (ex.consignesOuvertes && Array.isArray(ex.consignes)) { const z = el('div', 'qe-d-texte qe-d-consignes'); z.id = 'qinfos';
      ex.consignes.filter(x => Array.isArray(x) && x[0] && x[1]).forEach(x => { const p = el('p'); p.appendChild(el('b', null, String(x[0]) + ' : ')); p.appendChild(doc.createTextNode(String(x[1]))); z.appendChild(p); }); c.appendChild(z); }
    // série guidée : rythme et lancement (la seule action rouge de l'écran)
    const g = ctx.guide;
    if (g) { const z = el('div', 'qe-d-guide'), pu = el('div', 'qe-ecran-puces'); pu.setAttribute('role', 'group'); pu.setAttribute('aria-label', 'Rythme du mode guidé');
      (g.rythmes || []).forEach(x => pu.appendChild(puce(x.nom, x.choisi, 'tp', x.cle))); z.appendChild(el('div', 'qe-d-etiquette', 'Rythme')); z.appendChild(pu);
      if (g.rythmeTexte) z.appendChild(el('p', 'qe-d-aide', g.rythmeTexte));
      if (g.libre) { const m = el('p', 'qe-d-aide'); m.id = 'mlibre'; m.appendChild(doc.createTextNode('Mode gardé : ')); m.appendChild(el('b', null, 'libre')); m.appendChild(doc.createTextNode('. Fais ta série, puis valide-la dans le tableau.')); z.appendChild(m);
        z.appendChild(rangee(k.boutonNeutre({ texte: 'Repasser en guidé · série ' + g.serie, id: 'ggo' }))); }
      else { z.appendChild(rangee(k.bouton({ texte: 'Série ' + g.serie + ' guidée · ' + g.reps + ' reps', id: 'ggo' }))); if (g.aide) z.appendChild(el('p', 'qe-d-aide', g.aide)); }
      c.appendChild(z); }
    // séries : objectif ou résultat, dernière fois, validation ou correction
    const t = el('div', 'qe-d-series'); t.setAttribute('role', 'list'); t.setAttribute('aria-label', 'Séries de l\'exercice');
    (ctx.series || []).forEach(s => { const l = el('div', 'qe-d-serie'); l.setAttribute('role', 'listitem'); if (s.faite) l.dataset.etat = 'faite'; else if (s.passee) l.dataset.etat = 'passee';
      const num = el('div', 'qe-d-num'); num.appendChild(el('b', null, s.n)); if (s.mention) num.appendChild(el('span', null, s.mention)); l.appendChild(num);
      const champs = el('div', 'qe-d-champs');
      const champ = (f, libelle, nom, valeur, mode, indication) => { const lab = el('label', 'qe-champ'), i = el('input'); lab.appendChild(el('span', null, libelle)); i.type = 'text'; i.inputMode = mode; i.autocomplete = 'off'; i.dataset.f = f; i.dataset.n = String(s.i); i.value = valeur == null ? '' : String(valeur);
        i.setAttribute('aria-label', nom + ' série ' + s.n); if (mode === 'numeric') i.pattern = '[0-9]*'; if (indication) i.placeholder = indication; if (s.faite) i.readOnly = true; lab.appendChild(i); return lab; };
      champs.appendChild(ex.temps ? champ('sec', 'Secondes', 'Secondes', s.valeur, 'numeric') : champ('reps', 'Reps', 'Répétitions', s.valeur, 'numeric'));
      if (!ex.temps) champs.appendChild(champ('kg', 'kg', 'Charge', s.kg, 'decimal', s.indication));
      l.appendChild(champs);
      const b = k.boutonNeutre({ texte: s.faite ? 'Corriger' : ex.temps ? 'Lancer' : 'Valider' }); b.dataset.ok = String(s.i); b.setAttribute('aria-label', (s.faite ? 'Corriger' : ex.temps ? 'Lancer' : 'Valider') + ' la série ' + s.n); const zb = el('div', 'qe-d-action'); zb.appendChild(b); l.appendChild(zb);
      const pied = [s.avant ? 'Dernière fois : ' + s.avant : null, s.objectif ? 'Objectif : ' + s.objectif : null].filter(Boolean).join(' · '); if (pied) l.appendChild(el('p', 'qe-d-rappel', pied));
      t.appendChild(l); });
    c.appendChild(t);
    const plus = k.boutonNeutre({ texte: '+ Série', id: 'adds' }), moins = ctx.retirer ? k.boutonNeutre({ texte: '− Série', id: 'rms' }) : null; plus.setAttribute('aria-label', 'Ajouter une série'); if (moins) moins.setAttribute('aria-label', 'Retirer la dernière série prévue');
    const rg = rangee(plus, moins); rg.classList.add('qe-d-deux'); c.appendChild(rg);
    if (ctx.repos != null) c.appendChild(el('p', 'qe-d-aide', 'Repos entre les séries : ' + ctx.repos + ' s'));
    if (Array.isArray(ctx.decomptes)) { const pu = el('div', 'qe-ecran-puces'); pu.setAttribute('role', 'group'); pu.setAttribute('aria-label', 'Décompte avant la série'); ctx.decomptes.forEach(x => pu.appendChild(puce(x.texte, x.choisi, 'dec', x.valeur)));
      c.appendChild(el('div', 'qe-d-etiquette', 'Décompte avant la série')); c.appendChild(pu); }
  }
  const p = k.panneau({ contenu: c }); p.classList.add('qe-d-panneau'); r.appendChild(p);

  // d'un exercice à l'autre, fin de séance
  const prev = k.boutonNeutre({ texte: 'Précédent', id: 'prev', desactive: !ctx.precedent }); prev.setAttribute('aria-label', 'Exercice précédent');
  const next = ctx.suivantPrincipal ? k.bouton({ texte: ctx.suivant, id: 'next' }) : k.boutonNeutre({ texte: ctx.suivant, id: 'next' });
  const nav = rangee(prev, next); nav.classList.add('qe-d-nav'); if (ctx.suivantPrincipal) nav.dataset.principal = ''; r.appendChild(nav);
  if (ctx.passer) r.appendChild(rangee(k.boutonNeutre({ texte: 'Passer l\'exercice', id: 'pass' })));
  if (ctx.note) r.appendChild(el('p', 'qe-d-note', ctx.note));

  // LISTE DES EXERCICES de la séance, à la demande : état de chacun, toucher pour y aller
  const f = el('div', 'qe-d-liste-exos'); f.appendChild(el('h3', null, 'Exercices de la séance'));
  const ul = el('div', 'qe-d-exos'); ul.setAttribute('role', 'list');
  ctx.exercices.forEach((x, i) => { const b = el('button', 'qe-d-exo qe-commande'); b.type = 'button'; b.dataset.aller = String(i); b.setAttribute('role', 'listitem'); b.dataset.etat = i === cur ? 'courant' : x.fait ? 'fait' : 'a_faire'; if (i === cur) b.setAttribute('aria-current', 'true');
    b.appendChild(el('span', 'qe-d-exo-n', i + 1)); b.appendChild(el('span', 'qe-d-exo-nom', x.nom)); b.appendChild(el('span', 'qe-d-exo-etat', x.faites + ' / ' + x.total + (i === cur ? ' · en cours' : x.fait ? ' · fait' : ''))); ul.appendChild(b); });
  f.appendChild(ul); const fermer = k.boutonNeutre({ texte: 'Fermer', id: 'qexosfermer' }), pied = el('div', 'qe-ecran-fermer'); pied.appendChild(fermer); f.appendChild(pied);
  const feuille = k.panneau({ contenu: f }); feuille.classList.add('qe-d-feuille'); feuille.id = 'qexospanneau'; feuille.setAttribute('role', 'dialog'); feuille.setAttribute('aria-label', 'Exercices de la séance'); feuille.tabIndex = -1;
  const voile = el('div', 'qe-d-voile'); voile.hidden = true; r.appendChild(voile); r.appendChild(feuille);
  const ouvrir = modale(r, feuille, exos, fermer, () => [...r.children].filter(x => x !== feuille && x !== voile));
  const basculer = v => { ouvrir(v); voile.hidden = feuille.hidden; };
  exos.addEventListener('click', () => basculer(feuille.hidden)); fermer.addEventListener('click', () => basculer(false)); voile.addEventListener('click', () => basculer(false));
  feuille.addEventListener('keydown', e => { if (e.key === 'Escape') voile.hidden = true; });
  r.fermerDessus = () => { if (feuille.hidden) return false; basculer(false); return true; };
  r.demarrer = () => { try { k.ajuster(r); } catch (e) {} };
  r.detruire = () => {};
  return r;
}

/* ---------- BILAN DE SÉANCE ---------- */
function bilan(ctx) {
  if (!pret() || !ctx) return null;
  const k = K(), r = k.racine(), haut = el('div', 'qe-d-bilan-haut'), bas = el('div', 'qe-d-bilan-bas');
  r.classList.add('qe-ecran', 'qe-d-bilan'); r.id = 'qbilan'; r.tabIndex = -1; r.dataset.ecran = 'bilan'; r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true'); r.setAttribute('aria-label', 'Séance terminée');
  const scene = SC().creer(); scene.element.classList.add('qe-d-bilan-scene'); r.appendChild(scene.element);
  haut.appendChild(k.bandeau({ ton: 'fin', titre: 'Séance terminée', niveau: 1, hauteur: 80 }));
  if (ctx.nom || ctx.date) haut.appendChild(el('p', 'qe-d-bilan-sous', [ctx.nom, ctx.date].filter(Boolean).join(' · ')));
  r.appendChild(haut);

  // trois résultats de la séance ; une durée inconnue est dite inconnue
  const stat = (valeur, libelle, id) => { const d = el('div', 'qe-d-stat'), v = el('b', null, valeur == null ? '–' : valeur); if (id) v.id = id; d.appendChild(v); d.appendChild(el('span', null, libelle)); return d; };
  const stats = el('div', 'qe-d-stats'); stats.appendChild(stat(ctx.duree, ctx.duree == null ? 'durée inconnue' : 'durée', 'qduree')); stats.appendChild(stat(fini(ctx.exercices) ? ctx.exercices : null, ctx.exercices === 1 ? 'exercice' : 'exercices', 'qnbex')); stats.appendChild(stat(fini(ctx.series) ? ctx.series : null, ctx.series === 1 ? 'série' : 'séries', 'qnbseries'));
  const ps = el('div'); ps.appendChild(stats); if (ctx.records) { const g = el('p', 'qe-d-records', ctx.records); g.id = 'qrecords'; ps.appendChild(g); }
  const p1 = k.panneau({ contenu: ps }); p1.classList.add('qe-d-bilan-panneau'); bas.appendChild(p1);

  // expérience réellement gagnée, et niveau
  const xp = el('div', 'qe-d-xp'), gain = el('div', 'qe-d-xp-gain', ctx.xp == null ? 'XP inconnue' : '+ ' + ctx.xpTexte + ' XP'); gain.id = 'qxp'; xp.appendChild(el('div', 'qe-d-etiquette', 'Expérience')); xp.appendChild(gain);
  const N = ctx.niveau;
  if (N && fini(N.n) && fini(N.xp) && fini(N.de) && fini(N.a) && N.a > N.de) { const lg = el('div', 'qe-d-niveau'), j = k.jauge({ valeur: Math.max(0, N.xp - N.de), max: N.a - N.de, couleur: 'violet', sansTexte: true, libelle: null });
    j.setAttribute('aria-valuetext', 'Niveau ' + N.n + ' : ' + N.texte); const borne = v => { const d = el('div', 'qe-d-niveau-borne'); d.setAttribute('aria-hidden', 'true'); d.appendChild(el('span', null, 'Niv.')); d.appendChild(el('b', null, v)); return d; }, zj = el('div', 'qe-d-niveau-jauge'); lg.appendChild(borne(N.n)); zj.appendChild(j); lg.appendChild(zj); lg.appendChild(borne(N.n + 1));
    xp.appendChild(lg); const tx = el('p', 'qe-d-xp-total', N.texte); tx.id = 'qxptotal'; xp.appendChild(tx); }
  const p2 = k.panneau({ contenu: xp }); p2.classList.add('qe-d-bilan-panneau'); bas.appendChild(p2);

  const det = k.boutonNeutre({ texte: 'Détails', id: 'qdetails' }), cont = k.bouton({ texte: 'Continuer', id: 'home' });
  const cmds = el('div', 'qe-d-bilan-commandes'); cmds.appendChild(rangee(det)); cmds.appendChild(rangee(cont)); bas.appendChild(cmds); r.appendChild(bas);

  // DÉTAILS : par-dessus l'écran (le personnage n'est pas réduit). Uniquement ce qui est enregistré dans la séance.
  const D = ctx.details || {}, f = el('div', 'qe-d-details'); f.appendChild(el('h3', null, 'Détails'));
  if (Array.isArray(D.xp) && D.xp.length) { f.appendChild(titreSection('Détail de l\'expérience')); const z = el('div', 'qe-d-lignes'); D.xp.forEach(x => { const l = el('div', 'qe-d-ligne-detail'); l.appendChild(el('span', null, x[0])); l.appendChild(el('b', null, x[1])); z.appendChild(l); }); f.appendChild(z); }
  if (D.bareme) f.appendChild(el('p', 'qe-d-aide', D.bareme));
  if (Array.isArray(D.exercices) && D.exercices.length) { f.appendChild(titreSection('Séries validées')); const z = el('div', 'qe-d-lignes'); D.exercices.forEach(x => { const l = el('div', 'qe-d-resultat'); l.appendChild(el('b', null, x.nom)); l.appendChild(el('span', null, x.series)); z.appendChild(l); }); f.appendChild(z); }
  if (D.volume) { const l = el('div', 'qe-d-ligne-detail'); l.appendChild(el('span', null, 'Charge totale soulevée')); l.appendChild(el('b', null, D.volume)); f.appendChild(l); }
  if (Array.isArray(D.records) && D.records.length) { f.appendChild(titreSection('Records battus')); const z = el('div', 'qe-d-lignes'); D.records.forEach(x => z.appendChild(el('p', 'qe-d-record-ligne', x))); f.appendChild(z); }
  if (D.attente) { const a = el('p', 'qe-d-attente', D.attente); a.id = 'depAttente'; f.appendChild(a); }
  const pied = el('div', 'qe-ecran-fermer'), fermer = k.boutonNeutre({ texte: 'Fermer', id: 'qdetailsfermer' });
  if (ctx.modele) { const m = k.boutonNeutre({ texte: 'Enregistrer comme modèle', id: 'savem' }); pied.appendChild(m); }
  pied.appendChild(fermer); f.appendChild(pied);
  const feuille = k.panneau({ contenu: f }); feuille.classList.add('qe-ecran-feuille', 'qe-d-feuille-bilan'); feuille.id = 'qdetailspanneau'; feuille.setAttribute('role', 'dialog'); feuille.setAttribute('aria-label', 'Détails de la séance'); r.appendChild(feuille);
  const ouvrir = modale(r, feuille, det, fermer, () => [haut, bas]);
  det.addEventListener('click', () => ouvrir(feuille.hidden)); fermer.addEventListener('click', () => ouvrir(false));

  // focus gardé dans l'écran
  const focusables = z => [...z.querySelectorAll('button, input, [tabindex]:not([tabindex="-1"])')].filter(e => !e.disabled && !e.closest('[hidden]') && !e.closest('[inert]') && e.getClientRects().length);
  r.addEventListener('keydown', e => { if (e.key !== 'Tab' || !feuille.hidden) return; const l = focusables(r); if (!l.length) { e.preventDefault(); return; } const i = l.indexOf(doc.activeElement);
    if (e.shiftKey ? i <= 0 : i === l.length - 1 || i < 0) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus({ preventScroll: true }); } });

  // Emplacement du personnage : sous le bandeau. S'il n'y a pas la place de le montrer en entier au-dessus du pupitre, il garde sa
  // taille et le pupitre recouvre ses jambes (composition de M10B) : au moins PART_VISIBLE du corps reste visible.
  let fin = false;
  const cadrer = () => { if (fin || !r.isConnected) return; try { const H = r.clientHeight, W = r.clientWidth, h0 = haut.offsetHeight, libre = Math.max(0, H - h0 - bas.offsetHeight + 18);
      const max = STATURE_LARGEUR * W, entier = libre * STATURE_ZONE; let zh = libre;
      if (entier < max) { const stature = Math.min(max, libre / PART_VISIBLE); zh = Math.min(H - h0, stature / STATURE_ZONE); }
      r.dataset.personnage = zh > libre + 1 ? 'recouvert' : 'entier';
      scene.cadrer({ haut: h0, bas: Math.max(0, H - h0 - zh) }); k.ajuster(r); } catch (e) {} };
  const RO = new G.ResizeObserver(cadrer); RO.observe(r); RO.observe(haut); RO.observe(bas);
  try { scene.regler({ exercice: { id: 'bilan', nom: 'Bilan de séance', famille: null, mode: 'temps' }, joueur: ctx.joueur }); } catch (e) {}
  r.scene = scene; r.fermerDessus = () => { if (feuille.hidden) return false; ouvrir(false); return true; };
  r.demarrer = () => { cadrer(); const a = doc.activeElement; if (!a || !r.contains(a)) { try { r.focus({ preventScroll: true }); } catch (e) {} } };
  r.detruire = () => { if (fin) return; fin = true; try { RO.disconnect(); } catch (e) {} try { scene.detruire(); } catch (e) {} };
  return r;
}

G.QuestEcransD = Object.freeze({ VERSION, PART_VISIBLE, pret, liste, bilan });
})(typeof window !== 'undefined' ? window : globalThis);
