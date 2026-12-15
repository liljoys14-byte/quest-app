/* AAE — assemblage d'un personnage pour une vue : maillages, poids, couches et ordre de rendu. */
import { buildGrid, packWeights, chainWeights, cutFn, resolveCut, skin, meshQuality, SOFT_K, SOFT, rinOf } from "./skin.js";
import { VERT } from "./rig.js";
import { buildCorrectives } from "./correctives.js";
import { buildTextile, applyTextile } from "./textile.js";
import { DOIGTS } from "./hand.js";

export function alphaOf(img) {
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data, a = new Uint8Array(c.width * c.height);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; return a;
}

export function buildCharacter(view, rig, imgs, step = 6) {
  const I = (id) => rig.idx[id], DYN = [];
  // coupes DYNAMIQUES : chaque coupe connaît l'os parent et l'os enfant, pour lire la rotation relative à chaque image
  const SEG = (a, b) => Math.hypot(view.J[b][0] - view.J[a][0], view.J[b][1] - view.J[a][1]);
  const RMAX = { hip: 0.6 * SEG("HIP", "KNEE"), knee: 0.6 * SEG("HIP", "KNEE"), ankle: 0.35 * SEG("KNEE", "ANK"), ball: 60, neckHead: 90, shoulder: 0.6 * SEG("SH", "ELB"), elbow: 0.6 * SEG("ELB", "WRI"), wrist: 60 };
  const PC = { hip: ["pelvis", "femur"], knee: ["femur", "tibia"], ankle: ["tibia", "talus"], ball: ["talus", "toes"], neckHead: ["c1", "skull"], shoulder: ["scap", "humerus"], elbow: ["humerus", "ulna"], wrist: ["ulna", "hand"] };
  const reg = (c, par, chi) => { c.rmax = c.rmax || 4 * c.r; DYN.push({ c, par: I(par), chi: I(chi) }); return c; };
  const sid = (b, side) => (["pelvis", "c1", "skull"].includes(b) ? b : `${b}_${side}`);
  const C = (name, side) => { const c = resolveCut(view, view.cuts[name], side); c.rmax = RMAX[name]; const ev = view.cuts[name].evase; if (ev) { c.evase = ev.k; c.evaseCote = ev.cote; c.evaseMax = ev.max; } const [a, b] = PC[name]; reg(c, sid(a, side || view.near), sid(b, side || view.near)); return cutFn(c); };
  const [W, H] = view.size;
  // chaîne de la colonne : coupes aux têtes des vertèbres (normale = direction de la colonne)
  const spineBones = ["pelvis", ...VERT, "skull"].map(I), spineCuts = [];
  for (let k = 1; k < spineBones.length - 1; k++) {
    const h = rig.bones[spineBones[k]].head, nx = rig.bones[spineBones[k + 1]].head, d = [nx[0] - h[0], nx[1] - h[1]], l = Math.hypot(...d);
    const NU = view.colonne?.nuque, cerv = NU && k >= spineBones.length - 1 - (NU.vertebres || 7), EV = cerv ? NU.evasement : view.colonne?.evasement ?? 0, c = { p: h, n: [d[0] / l, d[1] / l], r: l * 0.9 * (view.radiusScale || 1), rmax: 3 * l, evase: EV, evaseMax: cerv ? NU.evasementMax : view.colonne?.evasementMax, evaseCote: cerv ? NU.evasementCote : view.colonne?.evasementCote }; reg(c, rig.bones[spineBones[k - 1]].id, rig.bones[spineBones[k]].id); spineCuts.push(cutFn(c));
  }
  spineCuts.push(C("neckHead"));
  const TELE = !!view.colonne?.telescopique;
  const bodyW = (side) => { const hip = C("hip", side), leg = [`femur_${side}`, `tibia_${side}`, `talus_${side}`, `toes_${side}`].map(I), lc = [C("knee", side), C("ankle", side), C("ball", side)];
    const f = (x, y, acc) => { const t = hip(x, y), o = acc || {}; chainWeights(spineBones, spineCuts, x, y, o, 1 - t, TELE); if (t > 1e-4) chainWeights(leg, lc, x, y, o, t); return o; }; f.tronc = true; return f; };
  const armW = (side) => { const b = [`scap_${side}`, `humerus_${side}`, `ulna_${side}`, `hand_${side}`].map(I), c = [C("shoulder", side), C("elbow", side), C("wrist", side)];
    return (x, y, acc) => chainWeights(b, c, x, y, acc || {}); };
  const label = (side) => { const hip = resolveCut(view, view.cuts.hip, side), kn = resolveCut(view, view.cuts.knee, side), an = resolveCut(view, view.cuts.ankle, side);
    const s = (c, x, y) => (x - c.p[0]) * c.n[0] + (y - c.p[1]) * c.n[1];
    return (x, y) => s(an, x, y) >= 0 ? "foot" : s(kn, x, y) >= 0 ? "shin" : s(hip, x, y) >= 0 ? "thigh" : "torso"; };

  let cutsAt0 = 0;
  const mesh = (tex, side, wfn) => {
    const g = buildGrid(imgs.alpha[tex], W, H, step), off = side === view.near ? [0, 0] : view.farOffset;
    const rest = new Float32Array(g.pos.length), uv = new Float32Array(g.pos.length);
    for (let i = 0; i < g.nv; i++) { rest[2 * i] = g.pos[2 * i] + off[0]; rest[2 * i + 1] = g.pos[2 * i + 1] + off[1]; uv[2 * i] = g.pos[2 * i] / W; uv[2 * i + 1] = g.pos[2 * i + 1] / H; }
    const Wt = packWeights(g.nv, wfn, wfn.tronc ? (view.colonne?.influences ?? 4) : 4).fill(rest), lab = label(side); const cutsAt = DYN.length;
    for (const c of g.cells) c.lab = lab(c.cx + off[0], c.cy + off[1]);
    return { tex, side, nv: g.nv, cells: g.cells, rest, uv, W: Wt, out: new Float32Array(g.pos.length), dyn: DYN.slice(cutsAt0, cutsAt) };
  };
  const near = view.near, far = view.far;
  // chaque maillage enregistre SES coupes (créées par sa fonction de poids)
  const mk = (tex, side, fnMaker) => { cutsAt0 = DYN.length; const f = fnMaker(side); return mesh(tex, side, f); };
  const M = { bodyN: mk("body", near, bodyW), bodyF: mk("body", far, bodyW), armN: mk("arm", near, armW), armF: mk("arm", far, armW) };
  const idx = (m, f) => { const a = []; for (const c of m.cells) if (f(c.lab)) { const [p, q, r, s] = c.ids; a.push(p, q, r, p, r, s); } return new Uint32Array(a); };
  const ft = view.farTint;
  // MEMBRES ÉLOIGNÉS DESSINÉS (S04 jambe, S05 bras : face interne) : texture, maillage et poids PROPRES, mêmes os et mêmes
  // coupes que le côté éloigné du squelette. Sans leur ressource, la copie assombrie du membre proche reste (provisoire).
  const EL = view.eloignes || {}, elo = (k, fn) => (EL[k] && imgs.alpha[EL[k].tex] ? mk(EL[k].tex, far, fn) : null);
  const legFd = elo("jambe", bodyW), armFd = elo("bras", armW); if (legFd) M.legF = legFd; if (armFd) M.armFd = armFd;
  // ORDRE DE RENDU par défaut pour le profil gauche (du fond vers l'avant) — règles dynamiques : voir RIG_ARCHITECTURE.md
  const layers = [
    armFd ? { name: "bras éloigné", mesh: armFd, idx: idx(armFd, () => true), tint: EL.bras.teinte ?? 1, eloigne: true, tex: EL.bras.tex } : { name: "bras éloigné", mesh: M.armF, idx: idx(M.armF, () => true), tint: ft, provisional: true },
    legFd ? { name: "jambe éloignée", mesh: legFd, idx: idx(legFd, () => true), tint: EL.jambe.teinte ?? 1, eloigne: true, tex: EL.jambe.tex } : { name: "jambe éloignée", mesh: M.bodyF, idx: idx(M.bodyF, (l) => l !== "torso"), tint: ft, provisional: true },
    { name: "tronc et tête", mesh: M.bodyN, idx: idx(M.bodyN, (l) => l === "torso"), tint: 1 },
    { name: "jambe proche", mesh: M.bodyN, idx: idx(M.bodyN, (l) => l === "shin"), tint: 1 },
    { name: "pied proche", mesh: M.bodyN, idx: idx(M.bodyN, (l) => l === "foot"), tint: 1 },
    { name: "cuisse proche", mesh: M.bodyN, idx: idx(M.bodyN, (l) => l === "thigh"), tint: 1 },
    { name: "bras proche", mesh: M.armN, idx: idx(M.armN, () => true), tint: 1 },
  ];
  // MAIN ARTICULÉE vue par la tranche (src/hand.js) : une pièce = une texture, un maillage, des poids et une couche PROPRES.
  // Le bras de P00 est partagé en deux couches du MÊME maillage (aucune fissure) : « bras proche » et « main proche (dos) » ;
  // la vue par la tranche masque la seconde et affiche les pièces. Pièces non affichées = ni skinnées ni dessinées.
  const handLayers = [], MA = view.main, HG = MA && rig.mains[near];
  if (HG && MA.cotes.includes(near) && Object.values(HG.pieces).every((pc) => imgs.alpha[pc.tex])) {
    const wr = resolveCut(view, view.cuts.wrist, near), sW = (c) => (c.cx - wr.p[0]) * wr.n[0] + (c.cy - wr.p[1]) * wr.n[1], lim = MA.coupeBras ?? -8;
    const bras = layers[layers.length - 1], a0 = [], a1 = []; for (const c of M.armN.cells) { const [p, q, r, s] = c.ids; (sW(c) > lim ? a1 : a0).push(p, q, r, p, r, s); }
    bras.idx = new Uint32Array(a0); const dos = { name: "main proche (dos)", mesh: M.armN, idx: new Uint32Array(a1), tint: 1, mainDos: true }; layers.push(dos);
    // PINCE DE L'AVANT-BRAS (provisoire) : P00 montre l'avant-bras par sa face large (main vue de dos) ; quand la main est vue par la
    // tranche, le poignet se présente par son épaisseur. Faute d'un dessin de l'avant-bras dans cette rotation, le bas de l'avant-bras de
    // P00 est resserré progressivement vers son axe (facteur 1 à `longueur` px du poignet, `facteur` au poignet), après la peau et les correctifs.
    const PI = MA.pince; if (PI) { const vs = [], ks = []; for (let v = 0; v < M.armN.nv; v++) { const s = (M.armN.rest[2 * v] - wr.p[0]) * wr.n[0] + (M.armN.rest[2 * v + 1] - wr.p[1]) * wr.n[1]; if (s <= -PI.longueur) continue; const u = Math.min(1, (s + PI.longueur) / PI.longueur); vs.push(v); ks.push(1 - (1 - PI.facteur) * u * u * (3 - 2 * u)); }
      handLayers.pince = { vs: Uint32Array.from(vs), ks: Float32Array.from(ks), os: I(`ulna_${near}`), p: wr.p, n: wr.n, f: PI.facteur, centre: PI.centre || 0 }; }
    const R = MA.rayons || { mcp: 6, ip: 4 }, pas = MA.pas || 6;
    const chaine = (f) => () => { const cn = HG.chaines[f], ids = [`hand_${near}`, ...cn.ids], b = ids.map(I);
      const cuts = cn.pivots.slice(0, 3).map((p, k) => cutFn(reg({ p, n: cn.dir, r: k === 0 ? R.mcp : R.ip }, ids[k], ids[k + 1]))); return (x, y, acc) => chainWeights(b, cuts, x, y, acc || {}); };
    const paume = () => { const b = [I(`ulna_${near}`), I(`hand_${near}`)], c = [C("wrist", near)]; return (x, y, acc) => chainWeights(b, c, x, y, acc || {}); };
    for (const nom of HG.ordre) { const pc = HG.pieces[nom], [tw, th] = pc.taille, pl = HG.place(pc); cutsAt0 = DYN.length; const wfn = nom === "palm" ? paume() : chaine(nom)();
      const g = buildGrid(imgs.alpha[pc.tex], tw, th, pas), rest = new Float32Array(g.pos.length), uv = new Float32Array(g.pos.length);
      for (let i = 0; i < g.nv; i++) { const q = pl(g.pos[2 * i], g.pos[2 * i + 1]); rest[2 * i] = q[0]; rest[2 * i + 1] = q[1]; uv[2 * i] = g.pos[2 * i] / tw; uv[2 * i + 1] = g.pos[2 * i + 1] / th; }
      const m = { tex: pc.tex, side: near, nv: g.nv, cells: g.cells, rest, uv, W: packWeights(g.nv, wfn, 4).fill(rest), out: Float32Array.from(rest), dyn: DYN.slice(cutsAt0), piece: nom };
      const a = []; for (const c of g.cells) { const [p, q, r, s] = c.ids; a.push(p, q, r, p, r, s); }
      const L = { name: `main proche, ${nom}`, mesh: m, idx: new Uint32Array(a), tint: 1, main: true, piece: nom, tex: pc.tex, hidden: true }; m.calques = [L]; M[`main_${nom}`] = m; handLayers.push(L); }
  }
  // ÉQUIPEMENTS : calques posés sur le corps, MÊME maillage et MÊMES poids que la région qu'ils couvrent (poids hérités),
  // texture propre. Ils ne sont pas dans `layers` (anatomie, diagnostics, tests) mais dans `drawLayers` (ordre de rendu).
  const equipLayers = [], equipMeshes = [], drawLayers = [...layers, ...handLayers];
  const G = [];   // maillages PROPRES de tenues (famille « ample ») : hors de `M` (anatomie), mais skinnés par le même squelette
  for (const e of view.equipment || []) for (const at of e.attaches) {
    if (e.maillagePropre) {   // la tenue a SA silhouette, SA grille et SES poids (évalués à ses propres sommets) : un seul tissu continu du bassin à la cuisse
      if (!imgs.alpha[e.tex]) continue; const gm = mk(e.tex, at.eloigne ? far : near, bodyW), a = [], set = new Set(); G.push(gm);
      for (const c of gm.cells) { if (at.labels && !at.labels.includes(c.lab)) continue; const [p, q, r, s] = c.ids; a.push(p, q, r, p, r, s); set.add(p).add(q).add(r).add(s); }
      const em = { equip: e, base: gm, own: true, tex: e.tex, side: gm.side, nv: gm.nv, uv: gm.uv, rest: gm.rest, out: new Float32Array(gm.out.length), pre: new Float32Array(gm.out.length), set }; equipMeshes.push(em);
      const L = { name: `équipement ${e.id} (${at.apres})`, equip: e.id, slot: e.slot, mesh: em, idx: new Uint32Array(a), tint: at.eloigne ? ft : 1, provisional: !!at.eloigne, tex: e.tex, hidden: !e.parDefaut };
      gm.calques = [L]; equipLayers.push(L); drawLayers.splice(drawLayers.findIndex((l) => l.name === at.apres) + 1, 0, L); continue; }
    const mesh = at.eloigne ? M[e.maillage + "F"] : M[e.maillage + "N"], [zx0, zy0, zx1, zy1] = e.zone, a = [];
    // la tenue a SES positions de sommets (em.out) : même topologie et mêmes uv que le corps, déformation textile propre (src/textile.js)
    let em = equipMeshes.find((x) => x.equip === e && x.base === mesh); if (!em) { em = { equip: e, base: mesh, tex: mesh.tex, side: mesh.side, nv: mesh.nv, uv: mesh.uv, rest: mesh.rest, out: new Float32Array(mesh.out.length), pre: new Float32Array(mesh.out.length), set: new Set() }; equipMeshes.push(em); }
    for (const c of mesh.cells) { if (!at.labels.includes(c.lab)) continue; const [p, q, r, s] = c.ids;
      if (![p, q, r, s].some((v) => mesh.rest[2 * v] >= zx0 && mesh.rest[2 * v] <= zx1 && mesh.rest[2 * v + 1] >= zy0 && mesh.rest[2 * v + 1] <= zy1)) continue; a.push(p, q, r, p, r, s); em.set.add(p).add(q).add(r).add(s); }
    const L = { name: `équipement ${e.id} (${at.apres})`, equip: e.id, slot: e.slot, mesh: em, idx: new Uint32Array(a), tint: at.eloigne ? ft : 1, provisional: !!at.eloigne, tex: e.tex, hidden: !e.parDefaut };
    equipLayers.push(L); drawLayers.splice(drawLayers.findIndex((l) => l.name === at.apres) + 1, 0, L);
  }
  const stats = { vertices: Object.values(M).reduce((a, m) => a + (m.piece ? 0 : m.nv), 0), triangles: layers.reduce((a, l) => a + l.idx.length / 3, 0), main: { sommets: handLayers.reduce((a, l) => a + l.mesh.nv, 0), triangles: handLayers.reduce((a, l) => a + l.idx.length / 3, 0) } };
  // demi-largeur du membre au niveau de chaque coupe (sommets du maillage dans la zone de repos)
  const SK = [...Object.values(M), ...G];   // tout ce que le squelette déforme : le corps, puis les maillages propres des tenues
  for (const m of SK) for (const d of m.dyn) { const c = d.c; let lm = 0;
    for (let v = 0; v < m.nv; v++) { const dx = m.rest[2 * v] - c.p[0], dy = m.rest[2 * v + 1] - c.p[1], s = dx * c.n[0] + dy * c.n[1]; if (Math.abs(s) > c.r) continue; const l = Math.abs(c.n[0] * dy - c.n[1] * dx); if (l < 160 && l > lm) lm = l; }
    c.lmax = lm || c.r;
    // sommets candidats : ceux qu'une zone élargie (jusqu'à rmax) peut atteindre ; seuls eux sont recalculés
    // triés par distance au plan de coupe : à chaque image, seul le préfixe |s| ≤ max(r_in ancien, r_in nouveau) change
    const cand = []; for (let v = 0; v < m.nv; v++) { const dx = m.rest[2 * v] - c.p[0], dy = m.rest[2 * v + 1] - c.p[1], s = Math.abs(dx * c.n[0] + dy * c.n[1]); if (s <= c.rmax + 1) cand.push([s, v]); }
    cand.sort((a, b) => a[0] - b[0]); d.cand = Uint32Array.from(cand, (e) => e[1]); d.candS = Float32Array.from(cand, (e) => e[0]); }
  // nombre de candidats dont |s| ≤ R (recherche dichotomique)
  const upto = (d, R) => { let lo = 0, hi = d.candS.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (d.candS[mid] <= R) lo = mid + 1; else hi = mid; } return lo; };
  const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  const ch = { meshes: M, garmentMeshes: G, layers, handLayers, drawLayers, equipLayers, equipMeshes, textile: true, equipment: view.equipment || [], stats, softInner: true, refills: 0,
    /* met à jour la rotation relative de chaque coupe ; ne recalcule les poids d'un maillage que si un pli
     * intérieur est actif (ou vient de se désactiver) et que l'angle a changé de plus de 0,25° */
    updateWeights() {
      for (const m of SK) { const changed = [];
        for (const d of m.dyn) { const th = ch.softInner ? wrapA(rig.phi[d.chi] - rig.phi[d.par]) : 0;
          // la zone ne change que si r_in dépasse r (sinon rayon d'origine) : seuil exact, pas de recalcul inutile
          const active = SOFT_K * Math.abs(th) * d.c.lmax > d.c.r, newTh = active ? th : 0;
          if (Math.abs(newTh - (d.c.theta || 0)) > 0.0044) { const R = Math.max(rinOf(d.c, d.c.theta), rinOf(d.c, newTh)) + 1; d.c.theta = newTh; d.c.gen = (d.c.gen || 0) + 1; d.sub = d.cand.subarray(0, upto(d, R)); changed.push(d); } }
        if (changed.length) { let set;
          if (changed.length === 1) set = changed[0].sub;
          else { // union des sommets candidats sans Set ni tableaux temporaires (marquage par génération)
            const mk = m._mark || (m._mark = new Uint32Array(m.nv)), buf = m._buf || (m._buf = new Uint32Array(m.nv)); const g = (m._mg = (m._mg || 0) + 1); let n = 0;
            for (const d of changed) for (const v of d.sub) if (mk[v] !== g) { mk[v] = g; buf[n++] = v; }
            set = buf.subarray(0, n); }
          m.W.fill(m.rest, set); ch.refills++; ch.refilledVerts = (ch.refilledVerts || 0) + set.length; } }
    },
    // une tenue à maillage propre non portée n'est ni skinnée ni déformée (elle ne coûte rien)
    skinAll() { ch.updateWeights(); for (const m of SK) { if (m.calques && m.calques.every((l) => l.hidden)) continue; skin(m.rest, m.nv, m.W, rig.T, m.out); } for (const em of equipMeshes) em.pre.set(em.base.out);   // peau avant correctifs anatomiques (pour l'élasticité du tissu)
      ch.corr.apply(); ch.pinceAvantBras(); for (const em of equipMeshes) { if (em.own && em.base.calques.every((l) => l.hidden)) continue; if (ch.textile) applyTextile(rig, em); else em.out.set(em.base.out); } },
    setCorrectives(on) { ch.corr.on = !!on; },
    pinceAvantBras() { const q = handLayers.pince; if (!q || ch.handView !== "tranche") return; const A = rig.apply(q.os, q.p), a = rig.phi[q.os], c = Math.cos(a), s = Math.sin(a), ux = c * q.n[0] - s * q.n[1], uy = s * q.n[0] + c * q.n[1], O = M.armN.out;
      for (let i = 0; i < q.vs.length; i++) { const v = q.vs[i], dx = O[2 * v] - A[0], dy = O[2 * v + 1] - A[1], al = dx * ux + dy * uy, k = q.ks[i], g = (1 - k) / (1 - q.f) * q.centre, lx = dx - al * ux + g * uy, ly = dy - al * uy - g * ux; O[2 * v] = A[0] + al * ux + k * lx; O[2 * v + 1] = A[1] + al * uy + k * ly; } },   // recentrage : l'axe de l'avant-bras de P00 est décalé de `centre` px par rapport à l'axe de la main
    // représentation de la main proche : "dos" (main de P00, figée) ou "tranche" (main articulée) ; sans ressource, reste "dos"
    setHandView(vue) { const tr = vue === "tranche" && handLayers.length > 0; for (const l of handLayers) l.hidden = !tr; for (const l of layers) if (l.mainDos) l.hidden = tr; ch.handView = tr ? "tranche" : "dos"; return ch.handView; },
    // tenue : affiche ou retire un équipement par identifiant ; un seul équipement par emplacement (slot)
    setEquipment(id, on = true) { for (const l of equipLayers) { if (l.equip === id) l.hidden = !on; else if (on && l.slot === (equipLayers.find((x) => x.equip === id) || {}).slot) l.hidden = true; } },
    // qualité du maillage : côté proche par défaut (références historiques) ; quality("eloignes") = membres éloignés dessinés seuls
    quality(quoi) { const q = { triangles: 0, flipped: 0, maxStretch: 1, maxSquash: 1 }; for (const l of (quoi === "main" ? handLayers : layers)) { if (l.provisional || (quoi === "eloignes") !== !!l.eloigne) continue; const r = meshQuality(l.mesh, l.idx); q.triangles += r.triangles; q.flipped += r.flipped; q.maxStretch = Math.max(q.maxStretch, r.maxStretch); q.maxSquash = Math.min(q.maxSquash, r.maxSquash); } return q; } };
  for (const em of equipMeshes) { em.verts = Uint32Array.from(em.set); delete em.set; buildTextile(rig, em); }
  ch.corr = buildCorrectives(rig, ch, imgs.correctives || {});
  return ch;
}
