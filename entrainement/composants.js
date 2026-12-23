/* Quest — Entraînement, lot 4, étape 4-A : COMPOSANTS COMMUNS des nouveaux écrans de séance (22/12/2026, branche isolée).
 * Version 2 (23/12/2026), ajustements demandés après le contre-audit : titre de bandeau jamais coupé au milieu d'un mot, nom complet
 * toujours lisible (au toucher du bandeau quand il est abrégé) et toujours lu par les lecteurs d'écran ; bandeau de fin de 80 points
 * de haut par défaut (référence 328 × 80) ; icônes de commande dessinées à 32 points dans une zone tactile de 48 points.
 *
 * Chaque fonction rend un élément prêt à poser dans un bloc de classe « qe » (styles : entrainement/base.css).
 * Un composant AFFICHE ce qu'il reçoit. Il ne lit aucun stockage, n'importe aucun moteur, ne mesure pas le temps, ne calcule
 * aucune règle sportive, et ne nomme aucune police (jetons de base.css). Aucun écran de l'app ne s'en sert à cette étape.
 * Jauges (Design System V1, DS-04) : une valeur absente s'affiche « – » ; une valeur invalide (non numérique, infinie, négative,
 * maximum absent ou nul) s'affiche « indisponible » et lève un signal technique, jamais un zéro ni un plein fictifs.
 */
(function (G) {
'use strict';
const VERSION = 2;
const SVG = 'http://www.w3.org/2000/svg';
const ICONES = { pause: 'ic_pause', son: 'ic_son', son_coupe: 'ic_son_coupe', exercices: 'ic_exercices', suivant: 'ic_suivant', plus: 'ic_plus', moins: 'ic_moins' };
const TONS = ['effort', 'repos', 'fin'], COULEURS = ['violet', 'rouge', 'or', 'vert'];
const actif = p => new URL('entrainement/assets/' + p, document.baseURI).href;
const el = (nom, classe, texte) => { const e = document.createElement(nom); if (classe) e.className = classe; if (texte != null) e.textContent = String(texte); return e; };
const refus = (composant, raison) => { throw new TypeError('QuestComposants.' + composant + ' : ' + raison); };

// Les blocs dont le texte s'ajuste (bandeau, bouton) se réajustent quand leur taille change et quand une police finit de charger.
const RO = typeof ResizeObserver === 'function' ? new ResizeObserver(l => l.forEach(x => { try { x.target.ajuster && x.target.ajuster(); } catch (e) {} })) : null;
function suivre(e) { if (RO) RO.observe(e); }
function ajusterTout(r) { (r || document).querySelectorAll('.qe-bandeau,.qe-bouton').forEach(e => { try { e.ajuster && e.ajuster(); } catch (x) {} }); }
try { if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', () => ajusterTout()); } catch (e) {}

// Bloc racine : porte les jetons. Tout composant doit être placé dans un tel bloc.
function racine(o) { const r = el('div', 'qe'); if (o && o.animations === false) r.dataset.animations = 'non'; return r; }

// Bandeau de titre. ton : 'effort' (rouge DS-01F1), 'repos' (violet DS-01F2), 'fin' (or DS-01F3). L'image garde ses proportions.
// TITRE : sur une ligne tant qu'il tient à 15 px au moins, sinon sur deux lignes jusqu'à 12 px. S'il ne tient toujours pas, il est
// ABRÉGÉ à la fin d'un mot entier et suivi de « … » (jamais de coupure dans un mot, ni sur un mot de liaison, ni dans une parenthèse
// ouverte). Dans ce cas le bandeau devient une commande : un toucher affiche le NOM COMPLET sous le bandeau, un second le referme.
// Le nom complet est toujours donné aux lecteurs d'écran, abrégé ou non.
const TITRE_MAX = 22, TITRE_MIN_1 = 15, TITRE_MIN_2 = 12, INTERLIGNE = 1.04;
const LIAISONS = new Set(['de', 'du', 'des', 'à', 'au', 'aux', 'la', 'le', 'les', 'en', 'et', 'ou', 'avec', 'sans', 'sur', 'sous', 'pour', 'par', 'dans', 'un', 'une', 'the', 'with', 'of', 'to']);
// Abréviations possibles d'un titre, de la plus longue à la plus courte, toujours à la fin d'un mot entier.
function abreviations(titre) {
  const mots = String(titre).trim().split(/\s+/), r = [];
  for (let k = mots.length - 1; k >= 1; k--) { let m = mots.slice(0, k);
    const texte = m.join(' '), ouv = texte.lastIndexOf('('); if (ouv > texte.lastIndexOf(')')) m = texte.slice(0, ouv).trim().split(/\s+/).filter(Boolean);   // parenthèse restée ouverte : on s'arrête avant elle
    while (m.length && (LIAISONS.has(m[m.length - 1].toLowerCase()) || /^[\/·:;,+&–-]+$/.test(m[m.length - 1]))) m.pop();
    if (!m.length) continue; const t = m.join(' ').replace(/[\s,;:\/·(–-]+$/, '') + '…'; if (r[r.length - 1] !== t) r.push(t); }
  return r; }
function bandeau(o) {
  o = o || {}; if (!TONS.includes(o.ton)) refus('bandeau', 'ton inconnu');
  const b = el('div', 'qe-bandeau'), f = el('div', 'qe-bandeau-fond'), z = el('div', 'qe-bandeau-texte'), t = el(o.niveau === 1 ? 'h1' : 'h2', 'qe-bandeau-titre'), plus = el('button', 'qe-bandeau-plus qe-commande'), bulle = el('div', 'qe-bandeau-complet'), bt = el('div', 'qe-bandeau-complet-texte');
  let complet = o.titre == null ? '' : String(o.titre), ouvert = false, dernier = null;
  b.dataset.ton = o.ton; t.style.margin = '0'; if (typeof o.hauteur === 'number' && o.hauteur > 0) b.style.setProperty('--qe-h', o.hauteur + 'px'); /* hauteur de la zone : 52 points par défaut, 80 pour le bandeau de fin */
  plus.type = 'button'; plus.hidden = true; plus.setAttribute('aria-expanded', 'false'); bulle.hidden = true; bulle.setAttribute('role', 'status');
  bulle.appendChild(el('div', 'qe-panneau-fond')); bulle.appendChild(el('div', 'qe-panneau-cadre')); bulle.appendChild(bt);
  z.appendChild(t); f.appendChild(z); b.appendChild(f); b.appendChild(plus); b.appendChild(bulle);
  const basculer = v => { v = !!v && !plus.hidden; if (v === ouvert) return; ouvert = v; bulle.hidden = !v; plus.setAttribute('aria-expanded', String(v)); if (v) b.dataset.ouvert = ''; else delete b.dataset.ouvert;
    try { b.dispatchEvent(new CustomEvent('qe:nom-complet', { bubbles: true, detail: { titre: complet, ouvert: v } })); } catch (e) {} };
  plus.addEventListener('click', () => basculer(!ouvert)); bulle.addEventListener('click', () => basculer(false));
  b.addEventListener('keydown', e => { if (e.key === 'Escape' && ouvert) { basculer(false); plus.focus(); } });
  b.ajuster = () => {
    const H = z.clientHeight, L = z.clientWidth; if (!H || !L) return null;
    // pose un texte à une taille et dit s'il tient : sur une ligne (largeur), ou sur deux (largeur de chaque mot, hauteur de deux lignes)
    const pose = (texte, fs, lignes) => { t.textContent = texte; t.dataset.lignes = String(lignes); t.style.setProperty('--qe-fs', fs + 'px');
      return t.scrollWidth <= L + 0.5 && (lignes === 1 || t.clientHeight <= fs * INTERLIGNE * 2 + 1.5); };   /* clientHeight : hauteur des lignes ; scrollHeight compterait aussi le débord des jambages */
    const max1 = Math.max(TITRE_MIN_1, Math.min(TITRE_MAX, Math.floor(H * 0.82))), max2 = Math.max(TITRE_MIN_2, Math.min(TITRE_MAX - 4, Math.floor(H * 1.12 / (2 * INTERLIGNE))));
    let fs = max1, lignes = 1, mode = 'entier', affiche = complet;
    while (fs > TITRE_MIN_1 && !pose(complet, fs, 1)) fs--;
    if (!pose(complet, fs, 1)) { lignes = 2; fs = max2; while (fs > TITRE_MIN_2 && !pose(complet, fs, 2)) fs--;
      if (!pose(complet, fs, 2)) { fs = TITRE_MIN_2; mode = 'mots'; affiche = null;
        for (const a of abreviations(complet)) if (pose(a, fs, 2)) { affiche = a; break; }
        if (affiche == null) { mode = 'lettres'; let n = complet.length - 1; while (n > 1 && !pose(complet.slice(0, n).trimEnd() + '…', fs, 2)) n--; affiche = complet.slice(0, n).trimEnd() + '…'; pose(affiche, fs, 2); } } }
    const coupe = mode !== 'entier', reel = Math.max(1, Math.min(2, Math.round(t.clientHeight / (fs * INTERLIGNE))));
    t.setAttribute('aria-label', complet); plus.hidden = !coupe; if (coupe) { b.dataset.coupe = mode; plus.setAttribute('aria-label', 'Lire le nom complet : ' + complet); } else { delete b.dataset.coupe; plus.removeAttribute('aria-label'); if (ouvert) basculer(false); }
    bt.textContent = complet;
    dernier = { taille: fs, lignes: reel, coupe, mode, affiche }; return dernier; };
  suivre(b);
  b.titre = s => { complet = s == null ? '' : String(s); if (ouvert) basculer(false); return b.ajuster(); };
  b.nomComplet = () => complet; b.ouvrirNomComplet = () => basculer(true); b.fermerNomComplet = () => basculer(false); b.mesure = () => dernier;
  t.textContent = complet; t.dataset.lignes = '1'; t.setAttribute('aria-label', complet); bt.textContent = complet;
  return b;
}

// Pastille de série (pastille 1 de l'accueil). libelle en lettres, chiffres à largeur fixe.
function pastille(o) { o = o || {}; const p = el('div', 'qe-pastille'), l = el('span', null, o.libelle == null ? '' : o.libelle), c = el('span', 'qe-chiffres', o.chiffres == null ? '' : o.chiffres);
  p.appendChild(l); p.appendChild(c); p.regler = n => { if (n.libelle != null) l.textContent = String(n.libelle); if (n.chiffres != null) c.textContent = String(n.chiffres); }; return p; }

// Bouton principal rouge (DS-02B). Une seule action principale par écran.
function bouton(o) { o = o || {}; if (!o.texte) refus('bouton', 'texte obligatoire');
  const b = el('button', 'qe-bouton qe-commande'), f = el('span', 'qe-bouton-fond'), t = el('span', 'qe-bouton-texte', o.texte);
  b.type = 'button'; if (o.id) b.id = o.id; if (o.desactive) b.disabled = true; f.appendChild(t); b.appendChild(f);
  b.ajuster = () => {   // libellé : taille de référence (42 % de la hauteur de l'image) ; réduit jusqu'à 62 % s'il est long, puis deux lignes, jamais coupé sans raison
    const h = f.clientHeight; if (!h) return null; const max = h * 0.42, min = Math.max(11, max * 0.62); let fs = max, lignes = 1;
    t.style.whiteSpace = 'nowrap'; t.style.lineHeight = '1'; t.style.fontSize = fs + 'px';
    while (fs > min && t.scrollWidth > t.clientWidth + 0.5) { fs -= 0.5; t.style.fontSize = fs + 'px'; }
    if (t.scrollWidth > t.clientWidth + 0.5) { lignes = 2; fs = Math.max(11, h * 0.27); t.style.whiteSpace = 'normal'; t.style.lineHeight = '.98'; t.style.fontSize = fs + 'px'; }
    return { taille: Math.round(fs * 10) / 10, lignes, coupe: t.scrollWidth > t.clientWidth + 0.5 || t.scrollHeight > h * 0.8 }; };
  suivre(b); return b; }

// Bouton secondaire neutre (DS-02C). icone facultative.
function boutonNeutre(o) { o = o || {}; if (!o.texte) refus('boutonNeutre', 'texte obligatoire');
  const b = el('button', 'qe-bouton-neutre qe-commande'); b.type = 'button'; if (o.id) b.id = o.id; if (o.desactive) b.disabled = true;
  if (o.icone) { if (!ICONES[o.icone]) refus('boutonNeutre', 'icône inconnue'); const i = el('img'); i.src = actif(ICONES[o.icone] + '.webp'); i.alt = ''; b.appendChild(i); }
  b.appendChild(el('span', null, o.texte)); return b; }

// Bouton icône : dessin de 32 points (24 ou 48 sur demande : o.dessin), zone tactile de 48 points au moins, nom lu par les lecteurs d'écran (obligatoire).
function boutonIcone(o) { o = o || {}; if (!ICONES[o.icone]) refus('boutonIcone', 'icône inconnue'); if (!o.nom) refus('boutonIcone', 'nom accessible obligatoire');
  const b = el('button', 'qe-bouton-icone qe-commande'), i = el('img'); b.type = 'button'; if (o.id) b.id = o.id; if (o.desactive) b.disabled = true; b.setAttribute('aria-label', o.nom);
  if (o.dessin === 24 || o.dessin === 32 || o.dessin === 48) b.style.setProperty('--qe-ic', o.dessin + 'px');
  i.src = actif(ICONES[o.icone] + '.webp'); i.alt = ''; b.appendChild(i);
  b.icone = (nom, libelle) => { if (!ICONES[nom]) refus('boutonIcone', 'icône inconnue'); i.src = actif(ICONES[nom] + '.webp'); if (libelle) b.setAttribute('aria-label', libelle); };
  return b; }

// Panneau : cadre violet de M01 et fond en CSS. contenu : élément ou texte.
function panneau(o) { o = o || {}; const p = el('div', 'qe-panneau'), c = el('div', 'qe-panneau-contenu'); p.appendChild(el('div', 'qe-panneau-fond')); p.appendChild(el('div', 'qe-panneau-cadre'));
  if (o.contenu instanceof Node) c.appendChild(o.contenu); else if (o.contenu != null) c.textContent = String(o.contenu); p.appendChild(c); p.contenu = c; return p; }

// Trace du mot de phase (DS-07A12).
function trace(o) { o = o || {}; const t = el('div', 'qe-trace'), m = el('span', 'qe-trace-mot', o.mot == null ? '' : o.mot); t.appendChild(m); t.mot = s => { m.textContent = s == null ? '' : String(s); }; return t; }

// Compteur : chiffres à largeur fixe, le bloc ne bouge pas quand le nombre change.
function compteur(o) { o = o || {}; const c = el('div', 'qe-compteur', o.texte == null ? '' : o.texte); c.regler = s => { c.textContent = s == null ? '' : String(s); }; return c; }

// ----- jauges (DS-04) : lecture commune de la valeur -----
function signaler(composant, defaut) { try { G.dispatchEvent(new CustomEvent('quest:anomalie-composant', { detail: { composant, defaut } })); } catch (e) {} }
function lireValeur(composant, valeur, max) {
  if (valeur === undefined || valeur === null) return { etat: 'absente', ratio: 0 };
  if (typeof valeur !== 'number' || !Number.isFinite(valeur)) { signaler(composant, 'valeur non numérique ou infinie'); return { etat: 'indisponible', ratio: 0 }; }
  if (typeof max !== 'number' || !Number.isFinite(max) || max <= 0) { signaler(composant, 'maximum absent, nul, négatif ou infini'); return { etat: 'indisponible', ratio: 0 }; }
  if (valeur < 0) { signaler(composant, 'valeur négative'); return { etat: 'indisponible', ratio: 0 }; }   // une quantité de 0 à max ne peut pas être négative
  return { etat: 'valide', ratio: Math.min(1, valeur / max) };
}
const nombre = n => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
function texteValeur(L, n) { if (L.etat === 'absente') return '–'; if (L.etat === 'indisponible') return 'indisponible'; if (n.texte != null) return String(n.texte); return nombre(n.valeur) + ' / ' + nombre(n.max) + (n.unite ? ' ' + n.unite : ''); }
function aria(e, L, n, texte) { e.setAttribute('role', 'progressbar'); e.setAttribute('aria-valuemin', '0');
  if (L.etat === 'valide') { e.setAttribute('aria-valuemax', String(n.max)); e.setAttribute('aria-valuenow', String(Math.min(n.valeur, n.max))); } else { e.removeAttribute('aria-valuemax'); e.removeAttribute('aria-valuenow'); }
  e.setAttribute('aria-valuetext', (n.libelle ? n.libelle + ' : ' : '') + (L.etat === 'valide' ? texte : 'valeur indisponible')); }

// Jauge horizontale (DS-04-01). { valeur, max, couleur, taille, libelle, unite, texte, animations }
function jauge(o) {
  const j = el('div', 'qe-jauge'), tete = el('div', 'qe-jauge-tete'), lib = el('span', 'qe-jauge-libelle'), val = el('span', 'qe-jauge-valeur'), piste = el('div', 'qe-jauge-piste'), fond = el('div', 'qe-jauge-fond'), plein = el('div', 'qe-jauge-plein'), mini = el('div', 'qe-jauge-mini');
  tete.appendChild(lib); tete.appendChild(val); fond.appendChild(plein); fond.appendChild(mini); piste.appendChild(fond); j.appendChild(tete); j.appendChild(piste);
  let courant = { max: undefined };
  j.regler = n => { n = Object.assign({}, courant, n || {}); if (!('max' in n) || n.max === undefined) n.max = 100;
    const L = lireValeur('jauge', n.valeur, n.max), texte = texteValeur(L, n), changeMax = courant.max !== undefined && courant.max !== n.max;
    j.dataset.etat = L.etat; j.dataset.couleur = COULEURS.includes(n.couleur) ? n.couleur : 'violet'; if (n.animations === false) j.dataset.animations = 'non'; else delete j.dataset.animations;
    const h = n.taille === 'petite' ? 8 : n.taille === 'grande' ? 16 : typeof n.taille === 'number' && n.taille > 0 ? n.taille : 12; piste.style.setProperty('--qe-h', h + 'px');
    if (changeMax) { plein.style.transition = 'none'; }      // le maximum change : la jauge se replace d'un coup, sans recul animé
    plein.style.setProperty('--ratio', String(L.ratio)); if (L.etat === 'valide' && L.ratio > 0) piste.dataset.positif = ''; else delete piste.dataset.positif;
    if (changeMax) { void plein.offsetWidth; plein.style.transition = ''; }
    lib.textContent = n.libelle == null ? '' : String(n.libelle); val.textContent = texte; tete.style.display = n.libelle == null && n.sansTexte ? 'none' : '';
    aria(j, L, n, texte); courant = n; return { etat: L.etat, ratio: L.ratio, texte }; };
  j.regler(o || {}); return j;
}

// Anneau continu (DS-04-02). Jamais une horloge : il affiche la valeur qu'on lui donne (le temps vient du contrôleur de séance).
function anneau(o) {
  const a = el('div', 'qe-anneau'), s = document.createElementNS(SVG, 'svg'), centre = el('div', 'qe-anneau-centre'), txt = el('div', 'qe-anneau-texte'), lib = el('div', 'qe-anneau-libelle');
  s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('aria-hidden', 'true');
  const cercle = c => { const k = document.createElementNS(SVG, 'circle'); k.setAttribute('cx', '50'); k.setAttribute('cy', '50'); k.setAttribute('class', c); s.appendChild(k); return k; };
  const bord = cercle('qe-anneau-bord'), piste = cercle('qe-anneau-piste'), arc = cercle('qe-anneau-arc');
  centre.appendChild(txt); centre.appendChild(lib); a.appendChild(s); a.appendChild(centre);
  let courant = { max: undefined };
  a.regler = n => { n = Object.assign({}, courant, n || {}); if (!('max' in n) || n.max === undefined) n.max = 100;
    const L = lireValeur('anneau', n.valeur, n.max), texte = texteValeur(L, n), changeMax = courant.max !== undefined && courant.max !== n.max;
    const d = n.taille === 'petite' ? 48 : n.taille === 'grande' ? 200 : typeof n.taille === 'number' && n.taille > 0 ? n.taille : 96, trait = Math.max(6, 400 / d), r = 50 - trait / 2 - 1.4, C = 2 * Math.PI * r;
    a.style.setProperty('--qe-d', d + 'px'); a.style.setProperty('--trait', trait.toFixed(2)); [bord, piste, arc].forEach(k => k.setAttribute('r', r.toFixed(2)));
    a.dataset.etat = L.etat; a.dataset.couleur = COULEURS.includes(n.couleur) ? n.couleur : 'violet'; if (n.animations === false) a.dataset.animations = 'non'; else delete a.dataset.animations;
    if (changeMax) arc.style.transition = 'none';
    arc.setAttribute('stroke-dasharray', C.toFixed(3)); arc.setAttribute('stroke-dashoffset', (C * (1 - L.ratio)).toFixed(3));
    if (changeMax) { void a.offsetWidth; arc.style.transition = ''; }
    txt.textContent = texte === 'indisponible' ? '–' : texte; lib.textContent = L.etat === 'indisponible' ? 'indisponible' : n.libelle == null ? '' : String(n.libelle); lib.style.display = lib.textContent && d >= 72 ? '' : 'none';
    aria(a, L, n, texte); courant = n; return { etat: L.etat, ratio: L.ratio, texte }; };
  a.regler(o || {}); return a;
}

// Emplacement de scène : le rectangle seul et sa ligne de sol. Les fournisseurs (fondu, repli, puis AAE) viennent à l'étape 4-B.
function scene() { const s = el('div', 'qe-scene'), sol = el('div', 'qe-scene-sol'); s.appendChild(sol); s.sol = sol; return s; }

G.QuestComposants = Object.freeze({ VERSION, ICONES: Object.freeze(Object.keys(ICONES)), TONS: Object.freeze(TONS.slice()), COULEURS: Object.freeze(COULEURS.slice()),
  racine, bandeau, pastille, bouton, boutonNeutre, boutonIcone, panneau, trace, compteur, jauge, anneau, scene, ajuster: ajusterTout });
})(typeof window !== 'undefined' ? window : globalThis);
