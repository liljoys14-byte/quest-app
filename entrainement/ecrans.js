/* Quest — Entraînement, lot 4, étape 4-C : ÉCRANS D'EFFORT ET DE REPOS (23/12/2026, branche isolée, derrière la bascule).
 *
 * Ce fichier COMPOSE deux écrans avec les composants de l'étape 4-A (QuestComposants) et la scène de l'étape 4-B (QuestScene).
 * Il ne contient AUCUNE règle sportive : il ne lit pas le stockage, n'appelle pas le contrôleur de séance, ne compte rien et ne
 * décide rien. L'application (app.js) lui donne un contexte déjà calculé et branche elle-même les commandes sur les boutons, avec
 * le même code que pour les écrans actuels : les boutons portent donc les MÊMES identifiants (eann, epause, ereprendre, estop,
 * gstop, stop, cok, cv, ckg, m15, p15, rpause, skip, nv, nkg, data-ntp), et les textes que le rendu actuel met à jour gardent
 * les leurs (gw, gn, rn, dct, gdot, gnote). Le mot, le compteur, la voix, les sons et les vibrations restent ceux du rendu actuel.
 * Ce fichier n'ajoute qu'une boucle d'affichage : anneau, jauge et position du personnage, lus dans l'instantané du contrôleur.
 *
 * Décisions appliquées (Kenny, 22 et 23/12) : pas de logo pendant l'effort et le repos ; bandeaux sur toute la largeur (rouge pour
 * l'effort, violet pour le repos) ; icônes de 32 points dans des zones de 48 ; toit urbain officiel ; pas de pétales animés ; la
 * série s'annule depuis la pause, avec confirmation ; réglages de la prochaine série accessibles pendant le repos ; la fin du repos
 * ne lance rien ; personnage masqué quand son emplacement fait moins de 160 points de haut, décor conservé ; pour un exercice sans
 * démonstration exacte, l'âme reste immobile et les vraies consignes sont proposées, sans être présentées comme une démonstration.
 *
 * Si un composant ou la scène manque, effort() et repos() rendent null : l'application affiche alors ses écrans actuels.
 */
(function (G) {
'use strict';
const VERSION = 2, doc = G.document;
const K = () => G.QuestComposants, SC = () => G.QuestScene;
const el = (nom, classe, texte) => { const e = doc.createElement(nom); if (classe) e.className = classe; if (texte != null) e.textContent = String(texte); return e; };
const fini = n => typeof n === 'number' && isFinite(n);
const VOILE_BAS = 24;   // la scène passe de 24 points sous le pupitre du bas, dont le fond devient opaque sur cette hauteur : aucun raccord visible

function pret() { const k = K(), s = SC(); return !!(k && s && k.VERSION >= 2 && s.CONTRAT >= 3 && typeof G.ResizeObserver === 'function'); }
const PHRASE_REPLI = 'Suis les consignes et le rythme. Démonstration indisponible.';   // arbitrage de Kenny, 23/12 (20 h 02)
const CLAVIER_MIN = 80;   // le clavier du téléphone est tenu pour ouvert quand il cache plus de 80 points de l'écran

/* ---------- socle commun : scène, bloc du haut, zone libre du personnage, pupitre du bas ---------- */
function socle(id, ecran, etat, ton, titre, ctx, exerciceScene) {
  const k = K(), r = k.racine(), vue = el('div', 'qe-ecran-vue'), haut = el('div', 'qe-ecran-haut'), milieu = el('div', 'qe-ecran-milieu'), bas = el('div', 'qe-ecran-bas');
  r.classList.add('qe-ecran'); r.tabIndex = -1; r.id = id; r.dataset.ecran = ecran; r.dataset.etat = etat; r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true'); r.setAttribute('aria-label', titre);
  const scene = SC().creer(); vue.appendChild(scene.element);
  haut.appendChild(k.bandeau({ ton, titre, niveau: 1 }));
  vue.appendChild(haut); vue.appendChild(milieu); r.appendChild(vue); r.appendChild(bas);
  let fin = false;
  // Zone libre du personnage : sous le bloc du haut et sous tout panneau permanent du milieu (marqué data-occupe), pour qu'aucun panneau ne coupe le personnage.
  const cadrer = () => { if (fin || !r.isConnected) return; try { let h = haut.offsetHeight; const o = milieu.querySelector('[data-occupe]'); if (o && !o.hidden) h = Math.max(h, Math.round(o.getBoundingClientRect().bottom - vue.getBoundingClientRect().top));
    scene.cadrer({ haut: h, bas: VOILE_BAS + 4 }); k.ajuster(r); } catch (e) {} };
  const RO = new G.ResizeObserver(cadrer); RO.observe(r); RO.observe(haut); RO.observe(bas);
  // CLAVIER DU TÉLÉPHONE : il ne réduit pas la page, il la recouvre. L'écran s'arrête au-dessus de lui (commandes toujours atteignables).
  const vv = G.visualViewport || null;
  const clavier = () => { if (fin) return; let c = 0; try { if (vv) c = Math.max(0, Math.round(G.innerHeight - vv.height - vv.offsetTop)); } catch (e) {}
    const ouvert = c >= CLAVIER_MIN; r.style.setProperty('--qe-clavier', (ouvert ? c : 0) + 'px'); if (ouvert) r.dataset.clavier = 'ouvert'; else delete r.dataset.clavier;
    if (ouvert) { const a = doc.activeElement; if (a && r.contains(a) && a.tagName === 'INPUT') { try { a.scrollIntoView({ block: 'nearest' }); } catch (e) {} } } cadrer(); };
  if (vv && typeof vv.addEventListener === 'function') { vv.addEventListener('resize', clavier); vv.addEventListener('scroll', clavier); }
  // FOCUS : l'écran est une fenêtre modale. La tabulation ne sort pas de l'écran, ni d'un dialogue ouvert par-dessus.
  const focusables = z => [...z.querySelectorAll('button, input, [tabindex]:not([tabindex="-1"])')].filter(e => !e.disabled && !e.closest('[hidden]') && !e.closest('[inert]') && e.getClientRects().length);
  let dessus = null;   // dialogue ouvert par-dessus l'écran : { zone, fermer }
  const surTouche = e => { const z = dessus ? dessus.zone : r;
    if (e.key === 'Escape' && dessus) { e.preventDefault(); e.stopPropagation(); dessus.fermer(); return; }
    if (e.key !== 'Tab') return; const l = focusables(z); if (!l.length) { e.preventDefault(); return; }
    const a = doc.activeElement, i = l.indexOf(a); if (e.shiftKey ? i <= 0 : i === l.length - 1 || i < 0) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus({ preventScroll: true }); } };
  r.addEventListener('keydown', surTouche);
  // Ouvre ou ferme un dialogue par-dessus l'écran (question, consignes, réglages) : le reste de l'écran devient inerte, le focus va
  // sur la réponse sans conséquence, « Échap » ferme, et le focus revient au bouton qui avait ouvert.
  const dialogue = (zone, declencheur, premier, surEtat) => { let retour = null;
    const inertes = () => [vue, bas, ...r.querySelectorAll(':scope > .qe-ecran-feuille')].filter(x => x !== zone && !x.contains(zone));
    const regler = v => { v = !!v; if (v === !zone.hidden) return; if (v && dessus) dessus.fermer();
      zone.hidden = !v; inertes().forEach(x => { x.inert = v; if (v) x.setAttribute('aria-hidden', 'true'); else x.removeAttribute('aria-hidden'); });
      if (surEtat) surEtat(v);
      if (v) { retour = doc.activeElement; dessus = { zone, fermer: () => regler(false) }; try { (premier || zone).focus({ preventScroll: true }); } catch (e) {} }
      else { if (dessus && dessus.zone === zone) dessus = null; const b = retour && retour.isConnected && r.contains(retour) && !retour.closest('[hidden]') ? retour : declencheur; try { if (b && b.isConnected) b.focus({ preventScroll: true }); } catch (e) {} retour = null; }
      cadrer(); };
    return regler; };
  // génération de contexte de la scène (contrat de scène 3) : cet écran n'a qu'un contexte ; ses instantanés la portent
  let gen; try { gen = scene.regler({ exercice: exerciceScene, joueur: ctx.joueur }).contexte; } catch (e) {}
  // retour du téléphone (branché par l'application) : ferme le dialogue du dessus s'il y en a un. Rend vrai si quelque chose a été fermé.
  r.fermerDessus = () => { if (!dessus) return false; dessus.fermer(); return true; };
  r.dialogueOuvert = () => !!dessus;
  const prendreFocus = () => { if (fin || !r.isConnected) return; const a = doc.activeElement; if (!a || !r.contains(a)) { try { r.focus({ preventScroll: true }); } catch (e) {} } clavier(); };
  return { k, r, vue, haut, milieu, bas, scene, gen, cadrer, dialogue, prendreFocus, finir() { if (fin) return; fin = true; try { RO.disconnect(); } catch (e) {}
    try { if (vv && typeof vv.removeEventListener === 'function') { vv.removeEventListener('resize', clavier); vv.removeEventListener('scroll', clavier); } } catch (e) {} try { scene.detruire(); } catch (e) {} } };
}
const rangee = (...enfants) => { const d = el('div', 'qe-ecran-rangee'); enfants.forEach(x => x && d.appendChild(x)); return d; };
const caseVide = () => { const d = el('div', 'qe-ecran-case'); d.setAttribute('aria-hidden', 'true'); return d; };
const principal = b => { const d = el('div', 'qe-ecran-principal'); d.appendChild(b); return d; };
const moitie = b => { const d = el('div', 'qe-ecran-moitie'); d.appendChild(b); return d; };
function champ(libelle, id, valeur, mode, indication) { const l = el('label', 'qe-champ'), i = el('input'); l.appendChild(el('span', null, libelle));
  i.id = id; i.type = 'text'; i.inputMode = mode; i.autocomplete = 'off'; i.value = valeur == null ? '' : String(valeur); if (indication) i.placeholder = indication; l.appendChild(i); return l; }
// Texte fourni par l'application (chiffres et phrases fixes, déjà protégé par elle) : même contenu que dans l'écran actuel.
const bloc = (classe, html) => { const d = el('div', classe); d.innerHTML = html; return d; };

// Demande de confirmation dans le pupitre : le bouton « declencheur » remplace les commandes par la question et ses deux réponses.
// Le bouton « oui » porte l'identifiant de la commande réelle : c'est l'application qui le branche.
function confirmation(S0, declencheur, question, oui, non) { const bas = S0.bas;
  const z = el('div', 'qe-ecran-question'), q = el('p', null, question); z.hidden = true; z.setAttribute('role', 'alertdialog'); z.setAttribute('aria-modal', 'true'); z.setAttribute('aria-label', question);
  z.appendChild(q); z.appendChild(rangee(moitie(non), moitie(oui))); bas.appendChild(z);
  const ouvrir = S0.dialogue(z, declencheur, non, v => { if (v) bas.dataset.question = ''; else delete bas.dataset.question; });
  declencheur.addEventListener('click', () => ouvrir(true)); non.addEventListener('click', () => ouvrir(false));
  return z;
}

// Consignes réelles de l'exercice (lignes du catalogue, données par l'application) : un bouton discret, un panneau qui s'ouvre sur la scène.
function consignes(S0, ctx) {
  const l = Array.isArray(ctx.consignes) ? ctx.consignes.filter(x => Array.isArray(x) && x[0] && x[1]) : []; if (!l.length) return null;
  const k = S0.k, b = k.boutonIcone({ icone: 'exercices', nom: 'Voir les consignes', id: 'qconsignes' }), c = el('div', 'qe-ecran-consignes-texte');
  c.appendChild(el('h3', null, 'Consignes'));
  l.forEach(x => { const p = el('p'); p.appendChild(el('b', null, String(x[0]) + ' : ')); p.appendChild(doc.createTextNode(String(x[1]))); c.appendChild(p); });
  const fermer = k.boutonNeutre({ texte: 'Fermer', id: 'qconsignesfermer' }), pied = el('div', 'qe-ecran-fermer'); pied.appendChild(fermer); c.appendChild(pied);
  const p = k.panneau({ contenu: c }); p.classList.add('qe-ecran-feuille'); p.hidden = true; p.id = 'qconsignespanneau'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', 'Consignes de l\'exercice');
  b.classList.add('qe-ecran-consignes-bouton'); S0.milieu.appendChild(b); S0.r.appendChild(p);
  const ouvrir = S0.dialogue(p, b, fermer, v => { b.setAttribute('aria-expanded', String(!!v)); if (v) S0.r.dataset.feuille = ''; else delete S0.r.dataset.feuille; }); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-haspopup', 'dialog');
  b.addEventListener('click', () => ouvrir(p.hidden)); fermer.addEventListener('click', () => ouvrir(false));
  return p;
}

/* ---------- ÉCRAN D'EFFORT : décompte, effort (guidé ou au temps), pause, confirmation ---------- */
function effort(ctx) {
  if (!pret() || !ctx || !ctx.exercice) return null;
  const guide = ctx.mode === 'guide', etat = ctx.etat, cible = ctx.cible || {}, ex = ctx.exercice;
  if (!['decompte', 'effort', 'pause', 'confirmation'].includes(etat)) return null;
  const S0 = socle('seff', 'effort', etat, 'effort', ex.nom, ctx, { id: String(ex.id), nom: ex.nom, famille: ex.famille, mode: ex.mode }), k = S0.k, r = S0.r, haut = S0.haut, bas = S0.bas;
  r.dataset.mode = guide ? 'guide' : 'temps';
  haut.appendChild(k.pastille({ libelle: 'Série', chiffres: ctx.serie.numero + ' / ' + ctx.serie.total }));
  let anneau = null, jauge = null, son = null;
  const tempsTexte = (ecoule, total) => { const reste = total - ecoule; return reste > 0 ? ctx.fmtT(Math.ceil(reste / 1000)) : '+' + ctx.fmtT(Math.floor(-reste / 1000)); };
  const reglerAnneau = ecoule => { const total = Math.max(1, +cible.sec || 30) * 1000, t = tempsTexte(ecoule, total);
    anneau.regler({ valeur: Math.max(0, Math.min(total, ecoule)), max: total, texte: t }); if (t.length > 5) anneau.dataset.long = ''; else delete anneau.dataset.long; };

  if (etat === 'decompte') {
    const p = el('div', 'qe-ecran-plaque'), c = k.compteur({ texte: '' }); c.id = 'dct'; p.appendChild(el('div', 'qe-ecran-etiquette', 'Départ dans')); p.appendChild(c); haut.appendChild(p);
  } else if (etat !== 'confirmation') {
    if (guide) {
      const p = el('div', 'qe-ecran-plaque'), l = el('div', 'qe-ecran-compte'), c = k.compteur({ texte: ctx.cycles || 0 }); c.id = 'gn';
      l.appendChild(c); l.appendChild(el('span', 'qe-ecran-cible', '/ ' + cible.reps)); p.appendChild(l); p.appendChild(el('div', 'qe-ecran-etiquette', 'répétitions')); haut.appendChild(p);
      if (etat === 'effort') { const t = k.trace({ mot: 'Prêt' }); t.classList.add('qe-ecran-mot'); t.querySelector('.qe-trace-mot').id = 'gw'; t.setAttribute('aria-live', 'off'); haut.appendChild(t); }
    } else {
      anneau = k.anneau({ valeur: 0, max: Math.max(1, +cible.sec || 30) * 1000, taille: 148, couleur: 'rouge', texte: '', libelle: 'objectif ' + (+cible.sec >= 100 && typeof ctx.fmtT === 'function' ? ctx.fmtT(+cible.sec) : cible.sec + ' s') });
      anneau.querySelector('.qe-anneau-texte').id = 'rn'; haut.appendChild(anneau);
    }
  }
  // Repère de rythme du mode guidé : même dessin que les jauges (piste biseautée, plein rouge de l'effort), debout. Le rendu actuel
  // déplace le point (gdot) ; la boucle d'affichage règle le plein. En haut du repère : position haute du mouvement ; en bas : position basse.
  let plein = null, noter = null;
  if (guide && etat !== 'confirmation') {
    const rep = el('div', 'qe-ecran-rythme'), piste = el('div', 'qe-ecran-rythme-piste'), fond = el('div', 'qe-ecran-rythme-fond'), point = el('div', 'qe-ecran-rythme-point'); point.id = 'gdot'; rep.setAttribute('aria-hidden', 'true'); rep.dataset.couleur = 'rouge';
    plein = el('div', 'qe-ecran-rythme-plein'); fond.appendChild(plein); piste.appendChild(fond); piste.appendChild(point);
    rep.appendChild(el('span', 'qe-ecran-rythme-borne')); rep.appendChild(piste); const b2 = el('span', 'qe-ecran-rythme-borne'); b2.dataset.borne = 'bas'; rep.appendChild(b2); S0.milieu.appendChild(rep);
    // Note du repli : affichée tant que la scène ne montre pas une démonstration, y compris si un fournisseur échoue APRÈS le chargement.
    if (etat !== 'pause') { const n = el('p', 'qe-ecran-note'); n.id = 'gnote'; n.hidden = true; n.textContent = PHRASE_REPLI; bas.appendChild(n);
      noter = () => { let niveau = null; try { niveau = S0.scene.etat().niveau; } catch (e) {} const repli = niveau !== 'demonstration'; if (n.hidden === repli) { n.hidden = !repli; S0.cadrer(); } };
      G.setTimeout(noter, 0); }
  }
  if (etat !== 'confirmation') consignes(S0, ctx);

  if (guide && ctx.voix && (etat === 'decompte' || etat === 'effort')) {
    const lib = a => a ? 'Couper la voix' : 'Remettre la voix';
    son = k.boutonIcone({ icone: ctx.voix.active() ? 'son' : 'son_coupe', nom: lib(ctx.voix.active()), id: 'qson' });
    son.addEventListener('click', () => { let a = true; try { a = !!ctx.voix.basculer(); } catch (e) {} son.icone(a ? 'son' : 'son_coupe', lib(a)); });
  }

  if (etat === 'decompte') {
    bas.appendChild(rangee(caseVide(), principal(k.boutonNeutre({ texte: 'Annuler', id: 'eann' })), son || caseVide()));
  } else if (etat === 'effort') {
    jauge = k.jauge(guide ? { valeur: ctx.cycles || 0, max: Math.max(1, +cible.reps || 1), couleur: 'rouge', sansTexte: true } : { valeur: 0, max: Math.max(1, +cible.sec || 30) * 1000, couleur: 'rouge', sansTexte: true });
    const z = el('div', 'qe-ecran-jauge'); z.appendChild(jauge); bas.appendChild(z);
    bas.appendChild(rangee(k.boutonIcone({ icone: 'pause', nom: 'Mettre la série en pause', id: 'epause' }), principal(k.bouton({ texte: guide ? 'Je m\'arrête' : 'J\'ai fini', id: guide ? 'gstop' : 'stop' })), son || caseVide()));
  } else if (etat === 'pause') {
    const c = el('div', 'qe-ecran-message qe-ecran-pause'); c.appendChild(el('h3', null, 'En pause')); c.appendChild(bloc('qe-ecran-message-texte', ctx.textes && ctx.textes.pause || 'Série en pause.'));
    const cmds = el('div', 'qe-ecran-commandes'), annuler = k.boutonNeutre({ texte: 'Annuler la série', id: 'qannuler' });
    cmds.appendChild(c); cmds.appendChild(rangee(principal(k.bouton({ texte: 'Reprendre', id: 'ereprendre' }))));
    cmds.appendChild(rangee(moitie(k.boutonNeutre({ texte: 'Terminer la série', id: 'estop' })), moitie(annuler))); bas.appendChild(cmds);
    confirmation(S0, annuler, 'Annuler cette série ? Elle ne sera pas enregistrée.', k.boutonNeutre({ texte: 'Oui, annuler', id: 'eann' }), k.boutonNeutre({ texte: 'Non', id: 'qgarder' }));
  } else {
    const c = el('div', 'qe-ecran-message'), t = !guide, pr = ctx.propose || {}; c.appendChild(el('h3', null, 'Confirme ta série'));
    (ctx.textes && ctx.textes.confirmation || []).forEach(h => c.appendChild(bloc('qe-ecran-message-texte', h)));
    const ch = el('div', 'qe-ecran-champs'); ch.appendChild(champ(t ? 'Secondes' : 'Répétitions', 'cv', t ? pr.sec : pr.reps, 'numeric'));
    if (!t) ch.appendChild(champ('Charge (kg)', 'ckg', pr.kg == null ? '' : pr.kg, 'decimal', ex.charge ? 'kg' : 'PDC'));
    c.appendChild(ch); const p = k.panneau({ contenu: c }); p.classList.add('qe-ecran-panneau'); p.dataset.occupe = '1'; S0.milieu.appendChild(p);
    const cmds = el('div', 'qe-ecran-commandes'), non = k.boutonNeutre({ texte: 'Ne pas valider', id: 'qnon' });
    cmds.appendChild(rangee(principal(k.bouton({ texte: 'Valider la série', id: 'cok' })))); cmds.appendChild(rangee(principal(non))); bas.appendChild(cmds);
    confirmation(S0, non, 'Ne pas valider cette série ? Elle ne sera pas enregistrée.', k.boutonNeutre({ texte: 'Oui, annuler', id: 'eann' }), k.boutonNeutre({ texte: 'Non', id: 'qgarder' }));
  }

  // boucle d'affichage : lit l'instantané, règle l'anneau, la jauge et la position du personnage. Ne modifie jamais l'état sportif.
  let image = 0, vivant = true;
  const surAnomalie = () => { if (noter && vivant && r.isConnected) noter(); };   // la scène vient d'écarter un fournisseur : la note est réexaminée tout de suite
  G.addEventListener('quest:anomalie-scene', surAnomalie);
  const tour = () => { if (!vivant || !r.isConnected) return; let v = null;
    try { v = ctx.instantane(); if (v) {
        if (fini(v.poseProgress) || v.state === 'countdown') S0.scene.instantane(v, S0.gen);
        if (plein && fini(v.poseProgress)) plein.style.transform = 'scaleY(' + Math.max(0, Math.min(1, v.poseProgress)).toFixed(3) + ')';
        if (noter) noter();
        if (anneau && fini(v.elapsedMs)) reglerAnneau(v.elapsedMs);
        if (jauge) { if (guide && fini(v.completedCycles)) jauge.regler({ valeur: Math.min(v.completedCycles, +cible.reps || v.completedCycles), sansTexte: true });
          else if (!guide && fini(v.elapsedMs)) { const total = Math.max(1, +cible.sec || 30) * 1000; jauge.regler({ valeur: Math.min(total, Math.max(0, v.elapsedMs)), sansTexte: true }); } } }
    } catch (e) { vivant = false; try { console.error(e); } catch (x) {} return; }
    if (v && (v.state === 'active' || v.state === 'countdown')) image = G.requestAnimationFrame(tour); };
  r.demarrer = () => { S0.cadrer(); S0.prendreFocus(); image = G.requestAnimationFrame(tour); };
  r.detruire = () => { vivant = false; G.cancelAnimationFrame(image); G.removeEventListener('quest:anomalie-scene', surAnomalie); S0.finir(); };
  r.scene = S0.scene;
  return r;
}

/* ---------- ÉCRAN DE REPOS : repos, repos en pause ---------- */
function repos(ctx) {
  if (!pret() || !ctx) return null;
  const enPause = ctx.etat === 'repos_pause'; if (!enPause && ctx.etat !== 'repos') return null;
  const S0 = socle('rest', 'repos', ctx.etat, 'repos', enPause ? 'Repos en pause' : 'Repos', ctx, { id: 'repos', nom: 'Repos', famille: null, mode: 'temps' }), k = S0.k, r = S0.r, haut = S0.haut, bas = S0.bas;
  if (ctx.serie) haut.appendChild(k.pastille({ libelle: 'Série', chiffres: ctx.serie.faites + ' / ' + ctx.serie.total }));
  const anneau = k.anneau({ valeur: 0, max: 1, taille: 136, couleur: 'vert', texte: ctx.fmtT(0), libelle: enPause ? 'en pause' : 'repos' }); anneau.querySelector('.qe-anneau-texte').id = 'rn';
  const moins = k.boutonNeutre({ texte: '− 15 s', id: 'm15' }), plus = k.boutonNeutre({ texte: '+ 15 s', id: 'p15' }); moins.setAttribute('aria-label', 'Retirer 15 secondes de repos'); plus.setAttribute('aria-label', 'Ajouter 15 secondes de repos');
  const cote = b => { const d = el('div', 'qe-ecran-quart'); d.appendChild(b); return d; }, tour = el('div', 'qe-ecran-rangee qe-ecran-temps');
  tour.appendChild(cote(moins)); tour.appendChild(anneau); tour.appendChild(cote(plus)); haut.appendChild(tour);

  const pr = typeof ctx.prochain === 'function' ? ctx.prochain() : null; let detail = null, feuille = null;
  if (pr) {
    const ouvrirB = el('button', 'qe-ecran-prochaine qe-commande'), c = el('div', 'qe-ecran-prochaine-texte'); ouvrirB.type = 'button'; ouvrirB.id = 'qprochaine'; ouvrirB.setAttribute('aria-haspopup', 'dialog'); ouvrirB.setAttribute('aria-expanded', 'false');
    detail = el('span', 'qe-ecran-prochaine-detail', pr.texte); c.appendChild(el('span', 'qe-ecran-prochaine-titre', 'Prochaine série')); c.appendChild(detail); c.appendChild(el('span', 'qe-ecran-prochaine-aide', 'Toucher pour régler'));
    ouvrirB.appendChild(k.panneau({ contenu: c })); bas.appendChild(ouvrirB);
    // feuille de réglages : mêmes champs et mêmes identifiants que dans l'écran actuel, branchés par l'application
    const f = el('div', 'qe-ecran-message'); f.appendChild(el('h3', null, 'Prochaine série'));
    const ch = el('div', 'qe-ecran-champs'); ch.appendChild(champ(pr.temps ? 'Secondes' : 'Répétitions', 'nv', pr.temps ? pr.sec : pr.reps, 'numeric'));
    if (!pr.temps && !pr.inconnu) ch.appendChild(champ('Charge (kg)', 'nkg', pr.kg, 'decimal', pr.charge ? 'kg' : 'PDC')); f.appendChild(ch);
    if (!pr.temps && Array.isArray(pr.rythmes)) { const z = el('div', 'qe-ecran-puces'); z.setAttribute('role', 'group'); z.setAttribute('aria-label', 'Rythme du mode guidé');
      pr.rythmes.forEach(x => { const b = el('button', 'qe-ecran-puce qe-commande' + (x.choisi ? ' on' : ''), x.nom); b.type = 'button'; b.dataset.ntp = x.cle; z.appendChild(b); }); f.appendChild(z); }
    if (!pr.temps && pr.modeGarde) { const m = el('p', 'qe-ecran-message-texte', 'Mode gardé : ' + pr.modeGarde); m.id = 'rmode'; f.appendChild(m); }
    const fermer = k.boutonNeutre({ texte: 'Fermer', id: 'qfermer' }), pied = el('div', 'qe-ecran-fermer'); pied.appendChild(fermer); f.appendChild(pied);
    feuille = k.panneau({ contenu: f }); feuille.classList.add('qe-ecran-feuille'); feuille.hidden = true; feuille.id = 'qreglages'; feuille.setAttribute('role', 'dialog'); feuille.setAttribute('aria-modal', 'true'); feuille.setAttribute('aria-label', 'Réglages de la prochaine série');
    r.appendChild(feuille);
    const ouvrir = S0.dialogue(feuille, ouvrirB, fermer, v => { ouvrirB.setAttribute('aria-expanded', String(!!v)); if (v) { r.dataset.reglages = ''; r.dataset.feuille = ''; } else { delete r.dataset.reglages; delete r.dataset.feuille; } });
    ouvrirB.addEventListener('click', () => ouvrir(feuille.hidden)); fermer.addEventListener('click', () => ouvrir(false));
  }
  if (enPause) { const cmds = el('div', 'qe-ecran-commandes'); cmds.appendChild(rangee(principal(k.bouton({ texte: 'Reprendre le repos', id: 'rpause' })))); cmds.appendChild(rangee(principal(k.boutonNeutre({ texte: 'Passer le repos', id: 'skip' })))); bas.appendChild(cmds); }
  else bas.appendChild(rangee(k.boutonIcone({ icone: 'pause', nom: 'Mettre le repos en pause', id: 'rpause' }), principal(k.bouton({ texte: 'Passer le repos', id: 'skip' })), caseVide()));

  let minuteur = 0, vivant = true;
  const tic = () => { if (!vivant || !r.isConnected) return; try { const v = ctx.instantane(), reste = Math.max(0, (v && v.restRemainingMs || 0) / 1000), total = Math.max(1, +ctx.total() || 1), t = ctx.fmtT(Math.ceil(reste));
      anneau.regler({ valeur: Math.min(total, reste), max: total, texte: t }); if (t.length > 5) anneau.dataset.long = ''; else delete anneau.dataset.long; } catch (e) { vivant = false; try { console.error(e); } catch (x) {} } };
  r.tic = tic;
  r.apresReglage = () => { try { const p = ctx.prochain(); if (p && detail) detail.textContent = p.texte; } catch (e) {} };
  r.demarrer = () => { S0.cadrer(); S0.prendreFocus(); tic(); minuteur = G.setInterval(tic, 250); };
  r.detruire = () => { vivant = false; G.clearInterval(minuteur); S0.finir(); };
  r.scene = S0.scene;
  return r;
}

G.QuestEcrans = Object.freeze({ VERSION, VOILE_BAS, PHRASE_REPLI, pret, effort, repos });
})(typeof window !== 'undefined' ? window : globalThis);
