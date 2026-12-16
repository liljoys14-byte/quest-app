/* Quest — NOUVEL ACCUEIL (intégré en bêta le 15/12/2026, OFFICIEL par défaut depuis le soir même, décision de Kenny)
 * Intégration du prototype validé par Kenny (prototypes/accueil/, MASTER_PROJECT.md §10.26) dans l'app.
 * Rien n'est redessiné : mêmes ressources (accueil/assets/), mêmes positions, mêmes animations.
 *
 * Trois couches indépendantes, pour que l'âme animée (moteur AAE) remplace plus tard l'image fixe sans toucher au reste :
 *   1. DÉCOR      : ciel qui dérive, lueur du soleil, ville, bannière, toit, sac, cerisier en miroir, pétales.
 *   2. PERSONNAGE : objet Personnage ci-dessous (monter / definir / placer / silhouette / demonter).
 *                   Aujourd'hui : l'image fixe de face du joueur (ses curseurs compris). Demain : le rendu du rig, même interface.
 *   3. INTERFACE  : niveau, XP, série, quêtes, bouton S'ENTRAÎNER, gains estimés, barre du bas, panneau des quêtes.
 * Les données et les actions viennent UNIQUEMENT de l'objet fourni par app.js (ACC_API) : ce module ne lit ni n'écrit
 * aucune donnée du joueur lui-même, et ne touche ni au moteur du corps ni aux règles de progression.
 * Expose : Quest.accueilBeta = { monter(conteneur, api), demonter(), rafraichir(), Personnage }
 */
(function () {
'use strict';
const Q = window.Quest = window.Quest || {};
const U = p => new URL('accueil/assets/' + p, document.baseURI).href;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fr = v => String(v).replace('.', ',');
const mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
const CAD_K = 'quest_accueil_cadence', RES_K = 'quest_accueil_mesures';
const S = { reduced: mq.matches, cap: 60 };
try { const c = +localStorage.getItem(CAD_K); if (c === 30 || c === 60) S.cap = c; } catch (e) {}

let api = null, root = null, actif = false, dejaEntre = false;
let W = 360, H = 780, TOP = 30, k = 1, s = 1, L = {};
const E = id => document.getElementById('a2' + id);
function box(el, l, t, w, h) { const st = el.style; st.left = l + 'px'; st.top = t + 'px'; if (w != null) st.width = w + 'px'; if (h != null) st.height = h + 'px'; }

/* ================= 2. PERSONNAGE (remplaçable) ================= */
const Personnage = {
  el: null, cv: null, src: null, bb: null, nat: null, ratio: 0.6, pret: false, _job: 0,
  monter(hote, avant) { const el = document.createElement('div'); el.id = 'a2perso'; const cv = document.createElement('canvas'); el.appendChild(cv); hote.insertBefore(el, avant); this.el = el; this.cv = cv; this.pret = false; this.src = null; },
  // charge l'image du joueur et la rogne à sa silhouette (alpha > 8, comme les corps du prototype)
  definir(src, fini) {
    if (this.pret && src === this.src) return fini && fini();
    const job = ++this._job, im = new Image();
    im.onload = () => {
      if (job !== this._job || !this.cv) return;
      const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const p = x.getImageData(0, 0, w, h).data;
      let x0 = w, y0 = h, x1 = 0, y1 = 0;
      for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) if (p[(y * w + i) * 4 + 3] > 8) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      if (x1 < x0) { x0 = 0; y0 = 0; x1 = w - 1; y1 = h - 1; }
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1; this.cv.width = bw; this.cv.height = bh;
      this.cv.getContext('2d').drawImage(im, x0, y0, bw, bh, 0, 0, bw, bh);
      this.src = src; this.bb = [x0, y0, bw, bh]; this.nat = [w, h]; this.ratio = bw / bh; this.pret = true; fini && fini();
    };
    im.onerror = () => console.error('Accueil bêta : image du personnage introuvable', src);
    im.src = src;
  },
  placer(x, y, w, h) { if (this.el) box(this.el, x, y, w, h); },
  silhouette() { return this.cv; },          // source de l'ombre portée (image rognée)
  portrait(el) {                             // tête dans le médaillon, même cadrage que le prototype
    if (!this.pret) return; const [x0, y0, bw, bh] = this.bb, [w, h] = this.nat, f = (40 / 0.17) / bh;
    el.style.backgroundImage = `url("${this.src}")`; el.style.backgroundSize = `${w * f}px ${h * f}px`;
    el.style.backgroundPosition = `${20 - (x0 + bw / 2) * f}px ${2 - y0 * f}px`;
  },
  afficher(o) { if (this.el) this.el.style.opacity = o; },
  demonter() { this._job++; this.el = null; this.cv = null; this.pret = false; }
};

/* ================= gabarit ================= */
const HTML = () => `<div id="a2stage">
  <div id="a2decor">
    <img id="a2ciel" class="a2-gpu" src="${U('decor/ciel.webp')}" alt="">
    <div id="a2lueur" class="a2-gpu"></div>
    <img id="a2soleil" src="${U('decor/soleil.webp')}" alt="">
    <img id="a2ville" src="${U('decor/ville.webp')}" alt="">
    <img id="a2banniere" src="${U('decor/banniere.webp')}" alt="">
    <img id="a2toit" src="${U('decor/toit.webp')}" alt="">
    <img id="a2sac" src="${U('decor/sac.webp')}" alt="">
    <canvas id="a2ombre"></canvas>
    <div id="a2c1" class="a2-contact"></div><div id="a2c2" class="a2-contact"></div>
    <img id="a2cerisier" src="${U('decor/cerisier.webp')}" alt="">
    <div id="a2petales"></div>
  </div>
  <div id="a2ui">
    <div id="a2top">
      <img id="a2logo" src="${U('ui/logo.webp')}" alt="Quest">
      <button id="a2btro" class="a2-hexb a2-press" aria-label="Classement"><img src="${U('ui/hexagone.webp')}" alt=""><span class="a2-ic" style="--m:url(${U('ui/ic_trophee.webp')})"></span></button>
      <button id="a2broue" class="a2-hexb a2-press" aria-label="Réglages"><img src="${U('ui/hexagone.webp')}" alt=""><span class="a2-ic" style="--m:url(${U('ui/ic_roue.webp')})"></span></button>
      <div id="a2portrait"></div>
      <div id="a2niv" class="a2-cerne"></div>
      <div id="a2xpt" class="a2-cerne"></div>
      <div id="a2xpb"><div id="a2xpf"></div></div>
    </div>
    <div id="a2pills">
      <button id="a2pserie" class="a2-pill a2-press"><div><span class="a2-ic" id="a2fl" style="--m:url(${U('ui/ic_flamme.webp')})"></span><span id="a2pst"></span></div></button>
      <button id="a2pquetes" class="a2-pill a2-press" aria-label="Quêtes du jour"><div><span style="position:relative"><span class="a2-ic" style="--m:url(${U('ui/ic_cadeau.webp')})"></span><span id="a2dot"></span></span><span id="a2pqt"></span></div></button>
    </div>
    <div id="a2bottom">
      <button id="a2go" class="a2-press"><img src="${U('ui/bouton.webp')}" alt=""><div><span class="a2-ic" style="--m:url(${U('ui/ic_haltere.webp')});width:28px;height:28px"></span><span>S'ENTRAÎNER</span><span class="a2-ic" style="--m:url(${U('ui/ic_chevron.webp')});width:18px;height:18px"></span></div></button>
      <button id="a2gains" class="a2-press"><span class="a2-ic" style="--m:url(${U('ui/ic_bras.webp')})"></span><span id="a2gt"></span><s>›</s></button>
    </div>
    <nav id="a2nav">
      <button class="a2-on a2-press" data-t="accueil"><span class="a2-ic" style="--m:url(${U('ui/ic_accueil.webp')})"></span>Accueil</button>
      <button class="a2-press" data-t="train"><span class="a2-ic" style="--m:url(${U('ui/ic_haltere.webp')});width:28px"></span>Entraînement</button>
      <button class="a2-press" data-t="course"><span class="a2-ic" style="--m:url(${U('ui/ic_coureur.webp')})"></span>Course</button>
      <button class="a2-press" data-t="quete"><span class="a2-ic" style="--m:url(${U('ui/ic_parchemin.webp')})"></span>Quêtes</button>
      <button class="a2-press" data-t="ame"><span class="a2-ic" style="--m:url(${U('ui/ic_silhouette.webp')})"></span>Mon âme</button>
    </nav>
  </div>
  <div id="a2scrim"></div>
  <div id="a2panel" role="dialog" aria-label="Quêtes du jour">
    <div id="a2pin">
      <div id="a2phead"><div><h2>Quêtes du jour</h2><p id="a2psub"></p></div>
        <button id="a2pclose" class="a2-press" aria-label="Fermer"><svg viewBox="0 0 14 14"><path d="M2 2l10 10M12 2L2 12" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg></button></div>
      <div id="a2plist"></div>
    </div>
  </div>
  <div id="a2gainxp"></div>
  <div id="a2toast"></div>
</div>`;

/* ================= mise en page (points = pixels CSS), mêmes règles que le prototype validé ================= */
function insets() { const p = document.createElement('div'); p.style.cssText = 'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)'; document.body.appendChild(p); const cs = getComputedStyle(p), r = [parseFloat(cs.paddingTop) || 0, parseFloat(cs.paddingBottom) || 0]; p.remove(); return r; }
function layout() {
  if (!actif) return;
  const [st, sb] = insets(), vw = innerWidth, vh = innerHeight;
  W = Math.min(vw, 480); H = vh - sb; TOP = 8 + st;
  const stage = E('stage'); stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.setProperty('--a2h', H + 'px');
  k = W / 360; s = W / 922; const up = 44 * k, rh = 1706 * s, rt = H - up - rh, P = (x, y) => [x * s, H - up - (1706 - y) * s];
  L.cielX = -.05 * W; L.cielY = Math.min(0, rt - 146.67 * k) - .05 * rh; box(E('ciel'), 0, 0, W * 1.1, rh * 1.1);
  const d = 150 * s, [sx, sy] = P(650, 800); box(E('soleil'), sx - d / 2, sy - d / 2, d, d * 403 / 400); box(E('lueur'), sx - d * 1.7, sy - d * 1.7, d * 3.4, d * 3.4);
  const cw = 490 * k, chh = cw * 347 / 1700; box(E('ville'), (W - cw) / 2 - 13.33 * k, P(0, 945)[1] - chh, cw, chh);
  const bh = 213.33 * k; box(E('banniere'), 2.67 * k, rt + 30 * k, bh * 322 / 800, bh);
  box(E('toit'), 0, rt, W, rh);
  const gh = 330 * s, gw = gh * 136 / 600, [bx, by] = P(790, 618); box(E('sac'), bx - gw / 2, by, gw, gh);
  const tw = 260 * k; box(E('cerisier'), W - tw + 34 * k, -45 * k, tw, tw * 456 / 906); E('cerisier').style.transform = 'scaleX(-1)';
  L.plie = H < 700; L.fy = H - (L.plie ? 134 : 178); L.ch = Math.min(1.11 * W, L.fy - (TOP + 100));
  // interface
  box(E('logo'), 8, TOP + 2, 118);
  box(E('btro'), W - 82 - 24, TOP); box(E('broue'), W - 34 - 24, TOP);
  const cy = TOP + 74; box(E('portrait'), 16, cy - 20); box(E('niv'), 66, cy - 17);
  E('xpt').style.right = '12px'; E('xpt').style.top = (cy - 15) + 'px';
  box(E('xpb'), 66, cy + 4, W - 78);
  const p1 = E('pserie'), p2 = E('pquetes'); box(p1, 12, TOP + 118, 118); box(p2, W - 12 - 142, TOP + 118, 142);
  p1.style.borderWidth = '0 34.9px'; p1.style.borderImage = `url(${U('ui/pastille_1.webp')}) 0 150 fill / 0 34.9px stretch`;
  p2.style.borderWidth = '0 36.9px'; p2.style.borderImage = `url(${U('ui/pastille_2.webp')}) 0 150 fill / 0 36.9px stretch`;
  const bw = 288, bhh = bw * 226 / 791, bcy = H - (L.plie ? 97 : 141); box(E('go'), W / 2 - bw / 2, bcy - bhh / 2, bw, bhh);
  box(E('gains'), 16, H - 102, W - 32); majGains();
  // panneau : seule la partie basse unie s'étire, le bord au pinceau garde ses proportions
  const tp = W * 354 / 1240, pn = E('panel'); pn.style.borderWidth = tp + 'px 0 0 0'; pn.style.borderImage = `url(${U('ui/panneau.webp')}) 354 0 0 0 fill / ${tp}px 0 0 0 stretch`;
  E('pin').style.marginTop = -(tp - (.1087 * W + 31)) + 'px';
  perso(); petInit(); setPanel(pp); statique();
}
/* ---------- personnage + ombre calculée à partir de la silhouette ---------- */
function perso() {
  if (!Personnage.pret) return;
  const r = Personnage.ratio, ch = L.ch, w = ch * r, x0 = W / 2 - w / 2, fy = L.fy;
  Personnage.placer(x0, fy - ch + 2.67 * k, w, ch);
  Personnage.portrait(E('portrait'));
  for (const [id, f] of [['c1', -.2], ['c2', .2]]) box(E(id), W / 2 + w * f - 27 * k, fy - 9 * k, 54 * k, 14 * k);
  const shh = ch * .3, sh = .35, ext = sh * shh + 7, cv = E('ombre'); cv.width = Math.ceil(w + ext + 8); cv.height = Math.ceil(shh); box(cv, x0 - ext, fy - 4.67 * k, cv.width, cv.height);
  const c = cv.getContext('2d'); c.setTransform(1, 0, -sh, 1, ext, 0); c.scale(1, -1); c.drawImage(Personnage.silhouette(), 0, -shh, w, shh);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-in'; const g = c.createLinearGradient(0, 0, 0, shh); g.addColorStop(0, 'rgba(22,10,34,.62)'); g.addColorStop(1, 'rgba(22,10,34,.15)'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over';
}
/* ---------- pétales ---------- */
let PET = [];
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function petInit() {
  const host = E('petales'), R = rng(3); host.textContent = ''; PET = [];
  for (let i = 0; i < 9; i++) { const el = new Image(); el.src = U(`decor/petale_${i % 5 + 1}.webp`); el.className = 'a2-petale a2-gpu'; el.alt = ''; const z = (13 + R() * 11) * k; el.style.width = z + 'px'; host.appendChild(el);
    PET.push({ el, x: R() * W, y: (.2 + R() * .54) * H, vy: (16 + R() * 16) * k, amp: (8 + R() * 14) * k, fr: .5 + R() * .7, ph: R() * 6.28, r: R() * 360, vr: (R() - .5) * 70 }); }
  petDraw(0);
}
function petDraw(t) { const y0 = -.05 * H, y1 = .8 * H; for (const p of PET) { const f = (p.y - y0) / (y1 - y0), o = Math.min(1, f / .06, (1 - f) / .08);
  p.el.style.transform = `translate3d(${p.x + p.amp * Math.sin(p.fr * t + p.ph)}px,${p.y}px,0) rotate(${p.r}deg)`; p.el.style.opacity = Math.max(0, o); } }
function statique() { if (!actif) return; E('ciel').style.transform = `translate3d(${L.cielX}px,${L.cielY}px,0)`; const lu = E('lueur'); lu.style.opacity = .72; lu.style.transform = 'none'; petDraw(0); }
/* ---------- interpolations pilotées par la boucle (donc soumises à la cadence) ---------- */
const TW = new Map(), out = p => 1 - Math.pow(1 - p, 3);
function tween(key, dur, fn, done, fade) { if (S.reduced) dur = fade ? 120 : 0; if (dur <= 0) { TW.delete(key); fn(1); done && done(); return; } TW.set(key, { t: 0, dur, fn, done }); fn(0); }

/* ================= 3. INTERFACE : vraies données du joueur ================= */
let NV = null, QL = { liste: [], fin: 0 };
// Premier jour (validé par Kenny le 15/12, 21 h 32) : flamme grisée tant que la série est à 0 (même icône, couleur posée par le code),
// ligne des gains remplacée par un texte tant qu'aucune séance n'est faite, texte des quêtes qui avancent seules pendant la séance.
const GRIS = '#8d86a0', TXT_GAINS0 = 'Tes gains apparaîtront après ta première séance', TXT_AUTO = 'Progression automatique pendant ta séance';
const pct = x => Math.max(0, Math.min(100, Math.round(x.pct || 0)));
const reclamable = x => !x.auto && pct(x) >= 100 && !x.pris;
function xpShow(xp) { // XP dans le niveau en cours, comme la barre
  const de = NV.de, a = NV.a, v = Math.max(0, Math.min(a - de, xp - de));
  E('xpt').textContent = `${Math.round(v)} / ${a - de} XP`; E('xpf').style.transform = `scaleX(${Math.min(1, v / (a - de))})`;
}
function majHaut() { NV = api.niveau(); E('niv').textContent = 'NIVEAU ' + NV.n; xpShow(NV.xp); const n = api.serie(); E('pst').textContent = `Série ${n} j`; E('fl').style.color = n ? '' : GRIS; E('fl').style.opacity = n ? '' : .8; }
function majGains() {
  const el = E('gains'), g = api.gains(); L.gains = g; L.gains0 = !api.seances();
  if (L.plie || (!g && !L.gains0)) { el.style.display = 'none'; return; } el.style.display = 'flex';
  el.classList.toggle('a2-zero', L.gains0);
  if (L.gains0) { E('gt').innerHTML = `<span class="a2-g0">${TXT_GAINS0}</span>`; return; }
  const [a, b] = g.muscle_g, t = a === b ? `+${a} g` : `+${a} à ${b} g`;
  E('gt').innerHTML = `Muscle <b>${esc(t)}</b><i> (estimé)</i>`;
}
function fin(t) { const mn = Math.max(0, Math.round((t - Date.now()) / 6e4)); return Math.floor(mn / 60) + ' h ' + String(mn % 60).padStart(2, '0'); }
function renderQ() {
  QL = api.quetes(); const L2 = QL.liste, ok = L2.filter(x => pct(x) >= 100).length;
  E('pqt').textContent = `Quêtes ${ok} / ${L2.length}`; E('dot').style.display = L2.some(reclamable) ? 'block' : 'none';
  E('psub').textContent = `${ok} / ${L2.length} réussies · fin dans ${fin(QL.fin)}`;
  E('plist').innerHTML = (L2.length ? L2.map((x, i) => { const w = pct(x), cl = x.pris ? 'a2-pris' : w >= 100 ? 'a2-ok' : '';
    const xp = x.xp ? `<span class="a2-xp">+${x.xp} XP</span>` : '';
    const l3 = x.pris ? `<span class="a2-recu">✓ +${x.xp} XP reçus</span>`
      : reclamable(x) ? `<button class="a2-btn a2-or a2-press" data-claim="${i}">RÉCLAMER +${x.xp} XP</button>`
      : x.auto && w >= 100 ? `<span class="a2-recu">✓ Réussie${x.xp ? ` · +${x.xp} XP` : ''}</span>`
      : x.action ? `<button class="a2-btn a2-press" data-note="${i}">${esc(x.action)}</button>${xp}`
      : `<span class="a2-recu a2-eff${x.id === 'seance' || x.auto ? ' a2-auto' : ''}">${esc(x.id === 'seance' || x.auto ? TXT_AUTO : x.effet || '')}</span>${xp}`;
    return `<div class="a2-q ${cl}"><div class="a2-l1"><span class="a2-nom">${esc(x.nom)}</span><span class="a2-txt">${esc(x.txt)}</span></div><div class="a2-bar"><i style="width:${w}%"></i></div><div class="a2-l3">${l3}</div></div>`; }).join('')
    : '') + (QL.surMesure ? '' : `<div class="a2-vide">Fais ton bilan d'éveil pour recevoir tes quêtes sur mesure.</div><button class="a2-btn a2-press" data-bilan="1">Faire le bilan</button>`);
}
/* ---------- panneau des quêtes ---------- */
let pp = 0, popen = false;
function setPanel(p) { pp = p; const pn = E('panel'), sc = E('scrim'); if (!pn) return;
  if (S.reduced) { pn.style.transform = 'none'; pn.style.opacity = p; } else { pn.style.opacity = 1; pn.style.transform = `translate3d(0,${(1 - p) * 100}%,0)`; }
  sc.style.opacity = p * .6; sc.style.pointerEvents = p > 0 ? 'auto' : 'none'; }
function openPanel() { if (popen) return; popen = true; renderQ(); E('panel').style.display = 'block'; const a = pp; tween('panel', 300, p => setPanel(a + (1 - a) * out(p)), null, true); }
function closePanel() { if (!popen) return; popen = false; const a = pp; tween('panel', 240, p => setPanel(a * (1 - out(p))), () => { if (E('panel')) E('panel').style.display = 'none'; }, true); }
function gainXP(n, el) {
  const a = NV.xp; tween('xp', 650, p => xpShow(a + n * out(p)), () => majHaut());
  if (S.reduced) return; const g = E('gainxp'), r = el.getBoundingClientRect ? el.getBoundingClientRect() : el, o = E('stage').getBoundingClientRect(); g.textContent = `+${n} XP`; const x = r.left - o.left + 10, y = r.top - o.top;
  tween('gx', 900, p => { g.style.transform = `translate3d(${x}px,${y - 46 * out(p)}px,0)`; g.style.opacity = p < .75 ? 1 : (1 - p) * 4; }, () => g.style.opacity = 0);
}
let tt = 0; function toast(m) { const t = E('toast'); if (!t) return; t.textContent = m; t.style.bottom = (popen ? E('panel').offsetHeight - 4 : (L.plie ? 150 : 196)) + 'px'; t.style.opacity = 1; clearTimeout(tt); tt = setTimeout(() => { if (E('toast')) E('toast').style.opacity = 0; }, 1800); }

/* ---------- branchements ---------- */
function brancher() {
  E('plist').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.claim != null) { const x = QL.liste[+b.dataset.claim]; if (!x) return; const xp = api.reclamer(x);
      // lot 1B (clôture, correction 2) : la réussite (animation et message) n'est annoncée qu'une fois la récompense enregistrée
      if (xp) { const r = b.getBoundingClientRect(); Promise.resolve(api.confirmee ? api.confirmee() : true).then(ok => { if (ok && E('stage')) { gainXP(xp, r); toast(`Quête réussie : +${xp} XP`); } }); }
      else { if (!document.getElementById('qko')) toast('Déjà réclamée'); majHaut(); } renderQ(); }
    else if (b.dataset.note != null) { const x = QL.liste[+b.dataset.note]; if (x) api.saisir(x.id); }
    else if (b.dataset.bilan) { closePanel(); api.bilan(); } });
  E('pquetes').addEventListener('click', openPanel); E('pclose').addEventListener('click', closePanel); E('scrim').addEventListener('click', closePanel);
  E('pserie').addEventListener('click', () => { const n = api.serie(); toast(n ? `Série : ${n} jour${n > 1 ? 's' : ''} d'affilée avec une séance` : 'Pas encore de série : une séance aujourd\'hui la lance'); });
  E('btro').addEventListener('click', () => api.classement());
  E('broue').addEventListener('click', reglages);
  E('go').addEventListener('click', () => api.entrainer());
  E('gains').addEventListener('click', bilanJour);
  E('nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.t !== 'accueil') api.onglet(b.dataset.t); });
  // glisser vers le bas pour fermer le panneau
  let y0 = null, dy = 0; const hd = E('phead'), pn = E('panel');
  hd.addEventListener('pointerdown', e => { if (S.reduced || e.target.closest('button')) return; y0 = e.clientY; dy = 0; hd.setPointerCapture(e.pointerId); });
  hd.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); TW.delete('panel'); setPanel(Math.max(0, 1 - dy / pn.offsetHeight)); });
  const end = () => { if (y0 == null) return; y0 = null; if (dy > 80) closePanel(); else { const a = pp; tween('panel', 180, p => setPanel(a + (1 - a) * out(p))); } };
  hd.addEventListener('pointerup', end); hd.addEventListener('pointercancel', end);
}
function onKey(e) { if (e.key === 'Escape') closePanel(); }
function bilanJour() {
  if (L.gains0) return api.entrainer();
  const g = L.gains; if (!g) return;
  api.modal(`<h3>Gains estimés du jour</h3><p class="small">${esc(g.texte)}</p>
   <p class="small">Protéines notées aujourd'hui : <b>${g.prot} g</b>${g.protCible ? ` sur ${g.protCible} g visés` : ''}.</p>
   <div class="row" style="margin-top:12px;gap:8px"><button class="btn ghost grow" id="a2bp">+ Noter des protéines</button><button class="btn ghost grow" id="a2bk">Se peser</button></div>
   <button class="btn p w" data-close style="margin-top:10px">OK</button>`,
  (m, c) => { m.querySelector('#a2bp').onclick = () => { c(); api.saisir('prot'); }; m.querySelector('#a2bk').onclick = () => { c(); api.saisir('pesee'); }; });
}

/* ---------- réglages de l'accueil : bascule de secours + outils de mesure de la bêta ---------- */
let RES = []; try { RES = JSON.parse(localStorage.getItem(RES_K) || '[]'); } catch (e) {}
function reglages() {
  api.modal(`<div class="a2reg"><h3>Réglages</h3>
   <p class="small">L'ancien accueil reste disponible en secours ; tes données ne changent pas.</p>
   <button class="btn ghost w" id="a2anc" style="margin-top:8px">Utiliser l'ancien accueil (secours)</button>
   <button class="btn ghost w" id="a2cpt" style="margin-top:8px">Compte, sauvegarde et confidentialité</button>
   <h3 style="margin-top:18px">Outils de test</h3>
   <p class="small">Cadence des animations (${S.reduced ? 'animations réduites par le téléphone' : 'animations complètes'}) :</p>
   <div class="row2"><button class="btn ghost ${S.cap === 60 ? 'sel' : ''}" data-cap="60">60 i/s</button><button class="btn ghost ${S.cap === 30 ? 'sel' : ''}" data-cap="30">30 i/s</button></div>
   <p class="small" style="margin-top:10px">Mesure de fluidité (chargeur débranché, ne touche pas l'écran : le panneau s'ouvre et se ferme tout seul toutes les 4 s) :</p>
   <div class="row2"><button class="btn ghost" data-t="120">Mesurer 2 min</button><button class="btn ghost" data-t="600">Mesurer 10 min</button></div>
   <textarea readonly id="a2res">${esc(RES.join('\n\n'))}</textarea>
   <div class="row2"><button class="btn ghost" id="a2copy">Copier les résultats</button><button class="btn ghost" id="a2clr">Effacer</button><span class="small" id="a2cm"></span></div>
   <p class="small" style="margin-top:14px;opacity:.7">Version ${esc(api.version())}</p>
   <button class="btn p w" data-close style="margin-top:10px">Fermer</button></div>`,
  (m, c) => {
    m.querySelector('#a2anc').onclick = () => { c(); api.ancienAccueil(); };
    m.querySelector('#a2cpt').onclick = () => { c(); api.onglet('ame'); };
    m.querySelectorAll('[data-cap]').forEach(b => b.onclick = () => { S.cap = +b.dataset.cap; try { localStorage.setItem(CAD_K, S.cap); } catch (e) {} c(); reglages(); });
    m.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { c(); startTest(+b.dataset.t); });
    m.querySelector('#a2clr').onclick = () => { RES = []; try { localStorage.removeItem(RES_K); } catch (e) {} c(); reglages(); };
    m.querySelector('#a2copy').onclick = () => { const ta = m.querySelector('#a2res'); ta.select(); const fin2 = ok => m.querySelector('#a2cm').textContent = ok ? 'Copié.' : 'Copie refusée : sélectionne le texte à la main.';
      try { navigator.clipboard.writeText(ta.value).then(() => fin2(true), () => fin2(document.execCommand('copy'))); } catch (x) { fin2(document.execCommand('copy')); } };
  });
}
/* ---------- mesures (reprises du volet TEST du prototype) ---------- */
let TEST = null, wl = null, errs = 0;
addEventListener('error', () => errs++); addEventListener('unhandledrejection', () => errs++);
const mem = () => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null;
async function bat() { try { if (!navigator.getBattery) return null; const b = await navigator.getBattery(); return { n: Math.round(b.level * 100), c: b.charging }; } catch (e) { return null; } }
async function startTest(sec) { if (!actif) return; closePanel(); const b = await bat(); try { wl = await navigator.wakeLock.request('screen'); } catch (e) { wl = null; }
  TEST = { t0: performance.now(), dur: sec * 1000, iv: [], raf: [], hid: 0, err0: errs, mem0: mem(), bat0: b, step: 0, veille: !!wl, skip: true }; toast(`Mesure de ${sec / 60} min en cours : ne touche pas l'écran`); }
addEventListener('visibilitychange', () => { if (TEST && document.hidden) TEST.hid++; });
function testTick(t, dtr) { if (TEST.skip) TEST.skip = false; else TEST.iv.push(dtr); const el = t - TEST.t0;
  const c = Math.floor(el / 4000); if (c !== TEST.step) { TEST.step = c; c % 2 ? openPanel() : closePanel(); } if (el >= TEST.dur) endTest(); }
async function endTest() {
  const X = TEST; TEST = null; closePanel(); try { wl && wl.release(); } catch (e) {}
  const b1 = await bat(), v = X.iv.slice().sort((a, b) => a - b), n = v.length, q = p => v[Math.min(n - 1, Math.floor(p * n))] || 0, rf = X.raf.slice().sort((a, b) => a - b), hz = rf.length ? 1000 / rf[rf.length >> 1] : 0;
  const cible = 1000 / S.cap, tard = v.filter(x => x > cible * 1.5).length, long = v.filter(x => x > 50).length, sum = v.reduce((a, b) => a + b, 0) || 1;
  const d = new Date(), h = String(d.getHours()).padStart(2, '0') + 'h' + String(d.getMinutes()).padStart(2, '0');
  const r = [`[${h}] APP (accueil officiel) · écran ${W}×${Math.round(H)} pt, fenêtre ${innerWidth}×${innerHeight}, densité ${devicePixelRatio} · corps ${api.corps()}`,
    `réglages : cadence ${S.cap} · animations ${S.reduced ? 'réduites' : 'complètes'} · scénario auto oui · durée ${Math.round(X.dur / 1000)} s`,
    `cadence mesurée : ${(n * 1000 / sum).toFixed(1)} i/s (écran ≈ ${hz.toFixed(0)} Hz) · intervalle médian ${q(.5).toFixed(1)} ms, 95 % ${q(.95).toFixed(1)} ms, 99 % ${q(.99).toFixed(1)} ms, pire ${(v[n - 1] || 0).toFixed(0)} ms`,
    `images en retard (> 1,5 × la cible) : ${tard} sur ${n} (${(100 * tard / Math.max(1, n)).toFixed(2)} %) · blocages > 50 ms : ${long}`,
    `stabilité : erreurs ${errs - X.err0} · passages en arrière-plan ${X.hid} · mémoire JS ${X.mem0 == null ? 'non disponible' : X.mem0 + ' → ' + mem() + ' Mo'}`,
    `batterie : ${X.bat0 && b1 ? `${X.bat0.n} % → ${b1.n} %${b1.c ? ' (EN CHARGE : mesure non valable)' : ''}` : 'non mesurable par la page, à relever à la main'} · écran maintenu allumé : ${X.veille ? 'oui' : 'non'}`,
    `navigateur : ${navigator.userAgent}`].join('\n');
  RES.push(r); try { localStorage.setItem(RES_K, JSON.stringify(RES.slice(-30))); } catch (e) {}
  if (actif) { toast('Mesure terminée : résultats dans Réglages'); reglages(); }
}

/* ================= boucle : une seule, cadence limitée, arrêtée hors de l'accueil ================= */
let raf = 0, last = 0, T0 = 0, rafLast = 0;
function frame(t) {
  if (!actif) return; raf = requestAnimationFrame(frame);
  if (TEST && rafLast) TEST.raf.push(t - rafLast); rafLast = t;
  const min = 1000 / S.cap; if (t - last < min - 2.5) return;
  const dtr = t - last, dt = Math.min(100, dtr) / 1000; last = t; if (!T0) T0 = t; const ts = (t - T0) / 1000;
  if (!S.reduced) {
    E('ciel').style.transform = `translate3d(${L.cielX + .04 * W * Math.sin(ts * 6.2832 / 80)}px,${L.cielY}px,0)`;
    const a = Math.sin(ts * 6.2832 / 5), lu = E('lueur'); lu.style.opacity = .72 + .24 * a; lu.style.transform = `scale(${1 + .06 * a})`;
    const y0 = -.05 * H, y1 = .8 * H; for (const p of PET) { p.y += p.vy * dt; p.x -= 5 * k * dt; p.r += p.vr * dt; if (p.y > y1) { p.y = y0; p.x = (.1 + Math.random() * .95) * W; } } petDraw(ts);
  }
  for (const [key, w] of TW) { w.t += dt * 1000; const p = Math.min(1, w.t / w.dur); w.fn(p); if (p >= 1) { TW.delete(key); w.done && w.done(); } }
  if (TEST) testTick(t, dtr);
}
/* ---------- entrée de l'interface (première ouverture seulement) ---------- */
function entree() { const els = [['top', -26, 0], ['pills', -18, 90], ['bottom', 34, 60], ['nav', 56, 0]];
  Personnage.afficher(0); tween('perso', 520, p => Personnage.afficher(out(p)), null, true);
  for (const [id, d, delay] of els) { const el = E(id); el.style.opacity = 0; setTimeout(() => { if (!actif) return; tween('in' + id, 420, p => { const q = out(p); el.style.transform = S.reduced ? 'none' : `translate3d(0,${d * (1 - q)}px,0)`; el.style.opacity = q; }, () => { el.style.transform = 'none'; }, true); }, S.reduced ? 0 : delay); } }
function onMq() { S.reduced = mq.matches; setPanel(pp); statique(); }

/* ================= API du module ================= */
function monter(conteneur, a) {
  demonter(); api = a; actif = true; S.reduced = mq.matches;
  root = document.createElement('div'); root.id = 'a2'; root.innerHTML = HTML(); conteneur.innerHTML = ''; conteneur.appendChild(root);
  Personnage.monter(E('decor'), E('cerisier'));
  NV = api.niveau(); brancher(); majHaut(); renderQ(); layout();
  addEventListener('resize', layout); addEventListener('keydown', onKey); try { mq.addEventListener('change', onMq); } catch (e) {}
  const premier = !dejaEntre; dejaEntre = true;
  if (premier) entree();
  Personnage.definir(api.image(), () => { if (actif) perso(); });
  last = 0; T0 = 0; rafLast = 0; raf = requestAnimationFrame(frame);
}
function demonter() {
  if (!actif) return; actif = false; cancelAnimationFrame(raf); TW.clear(); TEST = null; popen = false; pp = 0;
  try { wl && wl.release(); } catch (e) {} wl = null;
  removeEventListener('resize', layout); removeEventListener('keydown', onKey); try { mq.removeEventListener('change', onMq); } catch (e) {}
  Personnage.demonter(); if (root) root.remove(); root = null;
}
function rafraichir() { if (!actif) return; majHaut(); majGains(); renderQ(); Personnage.definir(api.image(), () => { if (actif) perso(); }); }
Q.accueilBeta = { monter, demonter, rafraichir, Personnage, get actif() { return actif; }, _etat: () => ({ W, H, L, S, popen, pp, nv: NV, quetes: QL }) };
})();
