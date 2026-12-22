/* Quest — Entraînement, lot 2 : MENU M01 (21/12/2026, branche isolée ; intégration autorisée par Kenny le 21/12 à 20 h 44).
 *
 * Écran « menu » du registre du socle (entrainement/socle.js) : montré SEULEMENT si la bascule « nouvel Entraînement »
 * est allumée ; sinon, ou en cas d'erreur, l'écran Entraînement actuel s'affiche (rien ne change pour le joueur).
 * Composition : M01 du guide V1.5 (base de composition) + Q20 (rangée Mes séances / Progression / Historique, bandeau
 * de reprise seulement pendant une séance active). Ressources validées, jamais redessinées : lot artistique M01 de
 * ChatGPT (illustrations garçon / fille, cadres, icône Historique), Design System V1, décor officiel de l'accueil, âme
 * réelle du joueur. Aucun texte dans les images ; tous les textes sont écrits ici.
 * Chaque bouton ouvre un écran qui existe déjà (commandes du socle, mêmes gestes que l'écran actuel).
 * Ne lit ni n'écrit aucune donnée : tout passe par la façade en lecture seule du socle. Aucune dépendance à l'AAE.
 * Révision du 22/12 (contre-expertise de ChatGPT, M01-01 / M01-02 et finitions) : proportions naturelles de l'âme,
 * illustrations rognées aux rails du cadre, rangée plus lisible, petites hauteurs (défilement au-dessus de la barre du bas).
 */
(function (G) {
'use strict';
const QE = G.QuestEntrainement; if (!QE) return;
const A = p => new URL('entrainement/assets/' + p, document.baseURI).href;
const D = p => new URL('accueil/assets/' + p, document.baseURI).href;
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const box = (el, l, t, w, h) => { if (!el) return; const s = el.style; s.left = l + 'px'; s.top = t + 'px'; if (w != null) s.width = w + 'px'; if (h != null) s.height = h + 'px'; };
// M01-02 (audit du 21/12) : l'âme garde les proportions NATURELLES de son image (22 morphologies, ou image personnelle) ;
// tant que l'image n'est pas chargée, elle reste invisible (aucune proportion supposée n'est affichée).
const HAUT_MIN_ENTETE = 178;          // en-tête minimal (logo + titre) : en dessous, la page défile au lieu de tout serrer
const L = {};                          // dernière mise en page (lue par les tests)
let racine = null;

function cartes(sexe) {
  return [
    { id: 'm1c1', c: 'r', img: `c01_entrainement_${sexe}.webp`, titre: 'S\'entraîner', sous: 'Créer une séance', faire: () => QE.nouvelleSeance() },
    { id: 'm1c2', c: 'v', img: `c02_corps_${sexe}.webp`, titre: 'Comprendre<br>son corps', sous: 'Muscles et exercices', faire: () => QE.ouvrir('corps') },
    { id: 'm1c3', c: 'v', img: 'c03_grimoire.webp', titre: 'Grimoire des<br>techniques', sous: 'Tous les exercices', faire: () => QE.ouvrir('grimoire') }
  ];
}
const RANGEE = [
  { id: 'm1seances', ic: 'ic_calendrier.webp', t: 'Mes séances', faire: () => QE.ouvrir('seances') },
  { id: 'm1prog', ic: 'ic_barres.webp', t: 'Progression', faire: () => QE.ouvrir('progression') },
  { id: 'm1hist', ic: 'ic_historique.webp', t: 'Historique', faire: () => QE.ouvrirHistorique() }
];

function gabarit(ame, rep) {
  const C = cartes(ame.sexe);
  return `<div id="m01" role="main" aria-label="Entraînement">
  <div id="m1h">
    <div id="m1decor" aria-hidden="true">
      <img id="m1ciel" src="${D('decor/ciel.webp')}" alt=""><div id="m1lueur"></div>
      <img id="m1soleil" src="${D('decor/soleil.webp')}" alt=""><img id="m1ville" src="${D('decor/ville.webp')}" alt="">
      <img id="m1banniere" src="${D('decor/banniere.webp')}" alt=""><img id="m1toit" src="${D('decor/toit.webp')}" alt="">
      <img id="m1sac" src="${D('decor/sac.webp')}" alt=""><img id="m1cerisier" src="${D('decor/cerisier.webp')}" alt="">
    </div>
    ${ame.src ? `<img id="m1ame" src="${esc(ame.src)}" alt="Ton âme">` : ''}
    <img id="m1logo" src="${D('ui/logo.webp')}" alt="Quest">
    <div id="m1titre"><h1>ENTRAÎNEMENT</h1><p>Choisis ta voie de progression.</p></div>
  </div>
  <div id="m1pan"><div id="m1in">
    <div id="m1poignee" aria-hidden="true"></div>
    ${rep ? `<button id="m1rep" class="m1press" aria-label="Reprendre ta séance en cours : ${esc(rep.nom)}"><img src="${A('bandeau_reprise.webp')}" alt="">
      <span class="m1t"><b>SÉANCE EN COURS</b><small>${esc(rep.nom || 'Ta séance')} · ${rep.seriesFaites} / ${rep.seriesTotal} séries</small></span>
      <span class="m1chev" style="--m:url(${D('ui/ic_chevron.webp')})"></span></button>` : ''}
    ${C.map(c => `<button id="${c.id}" class="m1carte m1press ${c.c}"><span class="m1fond"></span><span class="m1ill"><img src="${A(c.img)}" alt=""></span>
      <span class="m1cadre"></span><span class="m1t"><b>${c.titre}</b><small>${c.sous}</small></span>
      <span class="m1chev" style="--m:url(${D('ui/ic_chevron.webp')})"></span></button>`).join('')}
    <div id="m1rang">${RANGEE.map(r => `<button id="${r.id}" class="m1bt m1press"><img src="${A(r.ic)}" alt=""><span>${r.t}</span></button>`).join('')}</div>
  </div></div>
</div>`;
}

/* ---------- mise en page (points CSS ; DOSSIER_M01.md §6) ---------- */
function mettreEnPage() {
  const m = document.getElementById('m01'); if (!m) return;
  const nav = document.getElementById('tabs'), navH = nav ? nav.offsetHeight : 56;
  const rep = !!document.getElementById('m1rep');
  const W = Math.min(innerWidth, 480), k = W / 360, s = W / 922;
  const marge = 12, cw = W - 2 * marge, carteH = 80, ecart = 8, rangH = 44;
  const panInt = 20 + (rep ? 52 + 8 : 0) + 3 * carteH + 2 * ecart + 10 + rangH + 16; // poignée, bandeau, cartes, rangée, bas
  // petites hauteurs réelles (barre du navigateur visible) : l'en-tête ne descend pas sous HAUT_MIN_ENTETE ; la page défile alors,
  // et une marge égale à la barre du bas garde la rangée visible au-dessus d'elle
  const H = Math.max(innerHeight - navH, panInt + HAUT_MIN_ENTETE);
  const hH = H - panInt;                                                          // en-tête : tout le reste
  m.style.width = W + 'px'; m.style.height = H + 'px'; document.body.style.setProperty('--m1nav', navH + 'px');
  Object.assign(L, { W, H, navH, hH, rep, defile: H > innerHeight - navH, carteW: cw, illW: Math.round(cw * .48) });
  const h = document.getElementById('m1h'); h.style.height = (hH + 40) + 'px';
  // décor officiel de l'accueil, mêmes formules ; le sol du toit est calé sous l'en-tête
  const up = 44 * k, rh = 1706 * s, Hs = hH + 0.42 * rh, rt = Hs - up - rh, P = (x, y) => [x * s, Hs - up - (1706 - y) * s];
  box(document.getElementById('m1ciel'), -.05 * W, Math.min(0, rt - 146.67 * k) - .05 * rh, W * 1.1, rh * 1.1);
  const d = 150 * s, [sx, sy] = P(650, 800); box(document.getElementById('m1soleil'), sx - d / 2, sy - d / 2, d, d * 403 / 400); box(document.getElementById('m1lueur'), sx - d * 1.7, sy - d * 1.7, d * 3.4, d * 3.4);
  const vw = 490 * k, vh = vw * 347 / 1700; box(document.getElementById('m1ville'), (W - vw) / 2 - 13.33 * k, P(0, 945)[1] - vh, vw, vh);
  const bh = 213.33 * k; box(document.getElementById('m1banniere'), 2.67 * k, rt + 30 * k, bh * 322 / 800, bh);
  box(document.getElementById('m1toit'), 0, rt, W, rh);
  const gh = 330 * s, gw = gh * 136 / 600, [bx, by] = P(790, 618); box(document.getElementById('m1sac'), bx - gw / 2, by, gw, gh);
  const tw = 260 * k, ce = document.getElementById('m1cerisier'); box(ce, W - tw + 34 * k, -45 * k, tw, tw * 456 / 906); ce.style.transform = 'scaleX(-1)';
  // âme du joueur, de face, en buste (jamais déformée)
  const ame = document.getElementById('m1ame');
  // le titre en bas de l'en-tête ; l'âme en buste au-dessus : la taille (≈ 52 % de l'image) arrive au titre, sans jamais dépasser 92 % de la largeur
  const tTop = Math.max(60, hH - 70), aTop = Math.max(10, hH * .07), t = document.getElementById('m1titre'); t.style.top = tTop + 'px';
  t.classList.toggle('court', hH < 200);
  if (ame) { const nw = ame.naturalWidth, nh = ame.naturalHeight;
    if (!nw || !nh) { ame.style.visibility = 'hidden'; if (!ame.dataset.attente) { ame.dataset.attente = '1'; ame.addEventListener('load', () => { ame.style.visibility = ''; mettreEnPage(); }, { once: true }); } L.ame = null; }
    else { const r = nw / nh, ah = Math.min((tTop - aTop) / .52, .92 * W / r), aw = ah * r; ame.style.visibility = ''; box(ame, (W - aw) / 2, aTop, aw, ah);
      L.ame = { w: Math.round(aw), h: Math.round(ah), nw, nh }; } }
  box(document.getElementById('m1logo'), 8, 8);
  // panneau (même ressource que l'accueil : seul le bas uni s'étire, le bord au pinceau garde ses proportions)
  const tp = W * 354 / 1240, pn = document.getElementById('m1pan'), haut = 26;
  pn.style.top = (hH - haut) + 'px'; pn.style.height = (H - hH + haut) + 'px';
  pn.style.borderWidth = tp + 'px 0 0 0'; pn.style.borderImage = `url(${D('ui/panneau.webp')}) 354 0 0 0 fill / ${tp}px 0 0 0 stretch`;
  const pin = document.getElementById('m1in'); pin.style.marginTop = -(tp - haut) + 'px';
  // bandeau de reprise : DS-01F1 entier, largeur de carte au plus, hauteur 52 au plus (proportions 1051:139)
  const rb = document.getElementById('m1rep');
  if (rb) { const r = 1051 / 139, iw = Math.min(cw, 52 * r), ih = iw / r; rb.style.width = cw + 'px'; rb.style.height = '52px'; rb.style.marginBottom = '8px';
    const im = rb.querySelector('img'); im.style.width = iw + 'px'; im.style.height = ih + 'px'; im.style.left = (cw - iw) / 2 + 'px';
    const tx = rb.querySelector('.m1t'); tx.style.left = ((cw - iw) / 2 + iw * .2) + 'px'; tx.style.right = '40px';
    rb.querySelector('.m1chev').style.right = ((cw - iw) / 2 + iw * .06) + 'px'; L.bandeau = { w: Math.round(iw), h: Math.round(ih) }; }
  // cartes : 80 de haut sur tous les formats, illustration sur 48 % de la largeur
  document.querySelectorAll('#m01 .m1carte').forEach((c, i) => {
    c.style.width = cw + 'px'; c.style.marginBottom = (i < 2 ? ecart : 10) + 'px';
    c.querySelector('.m1ill').style.width = L.illW + 'px';
    const tx = c.querySelector('.m1t'); tx.style.left = (L.illW + 2) + 'px'; tx.style.right = '36px';
    c.querySelector('.m1chev').style.right = '14px'; });
  // rangée : trois boutons DS-02C, embouts et encoche entiers, seuls les plats raccourcissent.
  // Lisibilité (finition de l'audit du 21/12, composition de la maquette M01) : rangée sur toute la largeur utile (marges 8, écarts 6),
  // icône posée sur l'embout gauche (22 pt, 24 dès 380 de large), libellé aussi grand que la place le permet (11 à 13 pt), jamais coupé.
  const rw = W - 16, gap = 6, bw = (rw - 2 * gap) / 3, bh2 = 38, ic = W >= 380 ? 24 : 22, dispo = bw - 3 - ic - 3 - 8;
  const fs = taillePolice(RANGEE.map(r => r.t), dispo);
  document.querySelectorAll('#m01 .m1bt').forEach(b => { b.style.width = bw + 'px'; b.style.setProperty('--bh', bh2 + 'px');
    b.style.setProperty('--e', (120 * bh2 / 253).toFixed(2) + 'px'); b.style.setProperty('--n', (105 * bh2 / 253).toFixed(2) + 'px');
    b.style.setProperty('--ic', ic + 'px'); b.style.setProperty('--fs', fs + 'px'); });
  const rg = document.getElementById('m1rang'); rg.style.width = rw + 'px'; rg.style.gap = gap + 'px';
  L.bouton = { w: Math.round(bw), h: bh2, icone: ic, police: fs, place: Math.round(dispo) };
}

// plus grande taille (13 à 11 pt) où le plus long libellé tient dans la place donnée (police réelle, mesurée)
function taillePolice(textes, place) {
  const c = taillePolice.c || (taillePolice.c = document.createElement('canvas').getContext('2d'));
  for (const f of [13, 12.5, 12, 11.5, 11]) { c.font = `800 ${f}px Montserrat, system-ui, sans-serif`;
    if (Math.max(...textes.map(t => c.measureText(t).width)) <= place) return f; }
  return 11;
}

function afficher(app) {
  const ame = QE.ame(), rep = QE.reprise();
  document.body.classList.add('m01');
  app.innerHTML = gabarit(ame, rep);
  racine = app;
  mettreEnPage();
  if (rep) document.getElementById('m1rep').onclick = () => QE.reprendre();
  for (const c of cartes(ame.sexe)) document.getElementById(c.id).onclick = c.faire;
  for (const r of RANGEE) document.getElementById(r.id).onclick = r.faire;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (document.getElementById('m01')) mettreEnPage(); }); // mesure avec la vraie police
}
G.addEventListener('resize', () => { if (document.getElementById('m01')) mettreEnPage(); });

QE.enregistrer('menu', { afficher });
G.QuestM01 = Object.freeze({ mise: () => JSON.parse(JSON.stringify(L)) });
})(typeof window !== 'undefined' ? window : globalThis);
