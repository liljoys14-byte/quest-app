/* AAE — CORRECTIFS DE FLEXION PROFONDE (architecture hybride validée par Kenny, 15/12 10h57).
 * Chaque correctif est piloté par un ou plusieurs angles anatomiques, avec une courbe d'influence continue
 * (smoothstep entre deux angles) : aucun changement brusque de silhouette. Les correctifs s'appliquent APRÈS
 * le skinning (sur les positions déformées), dans l'ordre de la liste.
 * Types :
 *  - "contact" : compression des chairs au pli. Au-delà d'un angle, les surfaces intérieures du segment
 *    parent et du segment enfant se rencontrent sur le plan BISSECTEUR de l'articulation ; les sommets qui le
 *    traversent y sont ramenés avec une marge douce (la chair s'aplatit au contact au lieu de se traverser :
 *    plus d'intersection, plus de double contour, pas de trou). Le volume perdu est mesuré (pas compensé ici).
 *  - "sprite" (à venir avec S03a) : correctif de forme + texture issu d'une ressource dessinée.
 * Hypothèses, unités : angles en degrés (rotation relative enfant/parent), distances en px de P00.
 * Limite : le plan bissecteur suppose deux segments à peu près rectilignes près du pli. */
const sstep = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
// courbe d'influence par morceaux [[angle, valeur], ...], interpolation smoothstep entre points (continue, C1)
export function curve(pts, x) { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + (vb - va) * sstep((x - a) / (b - a)); } return pts[pts.length - 1][1]; }
export const CORRECTIVES = [
  // S03a (épaule à ~90°, dessinée, validation de Kenny en attente) : deltoïde arrondi sur l'épaule, aisselle, dessous du deltoïde.
  // Angle de référence 80° = élévation du rig qui ressemble le plus à S03a (IoU 0,82 ; 0,92 après correspondance).
  // Courbe : rien sous 45°, plein dès 75° (transition courte : le fondu entre deux dessins différents laisse de légers doubles traits), maintenu au-delà tant que S03b (bras au-dessus de la tête) n'existe pas.
  { name: "épaule S03a (deltoïde, aisselle)", type: "sprite", data: "corr_S03a", mesh: "armN", refBone: "humerus_l", maskBones: ["scap_l", "humerus_l"], curve: [[45, 0], [75, 1], [110, 1], [160, 0]] },
  // S08 (genou fléchi à 120°, cuisse à 90°, retouche de S02) : rotule, tendon rotulien, quadriceps étiré, creux poplité, mollet
  // aplati contre la cuisse, plis du short. Pilote = flexion RELATIVE du genou. Forme : relief local seulement (les longueurs
  // d'os et les pivots du rig ne changent pas), repère par sommet.
  { name: "genou S08 (rotule, creux poplité, mollet/cuisse)", type: "sprite", data: "corr_S08", mesh: "bodyN", refBone: "tibia_l", rel: ["tibia_l", "femur_l"], maskBones: ["femur_l", "tibia_l"], layers: ["jambe proche", "cuisse proche"], curve: [[70, 0], [115, 1], [165, 1]] },
  // côté TRONC des mêmes ressources (aisselle, grand dorsal, pectoral) : correspondance identité, masque par sommet
  { name: "tronc S03a (aisselle, pectoral)", layers: ["tronc et tête"], type: "sprite", data: "corr_S03a_tronc", tex: "corr_S03a", mesh: "bodyN", refBone: "humerus_l", curve: [[45, 0], [75, 1], [110, 1], [160, 0]] },
  { name: "tronc S03b (aisselle, grand dorsal)", layers: ["tronc et tête"], type: "sprite", data: "corr_S03b_tronc", tex: "corr_S03b", mesh: "bodyN", refBone: "humerus_l", curve: [[110, 0], [160, 1], [185, 1]] },
  // S03b (bras levé au-dessus de la tête, validé pour la suite le 15/12 après composition) : grand dorsal étiré, aisselle,
  // deltoïde sur l'épaule, trapèze. Angle de référence 180° (IoU 0,84 brute ; 0,91 après correspondance). Relais avec S03a
  // entre 110° et 160° (les deux poids se complètent : la somme ne dépasse jamais 1).
  { name: "épaule S03b (bras levé, grand dorsal)", type: "sprite", data: "corr_S03b", mesh: "armN", refBone: "humerus_l", maskBones: ["scap_l", "humerus_l"], curve: [[110, 0], [160, 1], [185, 1]] },
  { name: "contact genou (mollet / ischios)", type: "contact", par: "femur", chi: "tibia", tail: "talus", on: [60, 105], margin: 5 },
  { name: "contact coude (avant-bras / biceps)", type: "contact", par: "humerus", chi: "ulna", tail: "hand", on: [60, 105], margin: 4 },
];
/* rotation moyenne d'un sommet = moyenne pondérée des angles de ses os (même repère que le skinning pour des os voisins) */
export function vertAngle(rig, m, v) { const W = m.W, mi = W.maxInf; let a = 0; for (let k = 0; k < mi; k++) { const w = W.bw[v * mi + k]; if (w) a += w * rig.phi[W.bi[v * mi + k]]; } return a; }
const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export function buildCorrectives(rig, ch, data = {}) {
  const list = [];
  for (const def of CORRECTIVES) if (def.type === "sprite") {
    const D = data[def.data], m = ch.meshes[def.mesh]; if (!D || !m) continue;
    if (D.uv2.length !== 2 * m.nv) { console.warn(`correctif ${def.name} : maillage différent (${D.uv2.length / 2} ≠ ${m.nv}), ignoré`); continue; }
    // masque = poids des os choisis au repos (continu, suit les zones souples) ; la main et l'avant-bras gardent P00
    const mask = new Float32Array(m.nv), ids = (def.maskBones || []).map((b) => rig.idx[b]), mi = m.W.maxInf;
    if (D.mask) mask.set(D.mask);   // masque par sommet fourni (tronc)
    else for (let v = 0; v < m.nv; v++) { let w = 0; for (let k = 0; k < mi; k++) if (ids.includes(m.W.bi[v * mi + k])) w += m.W.bw[v * mi + k]; mask[v] = w; }
    // jusqu'à DEUX ressources par maillage (canaux 2 et 3 du shader) ; masque commun (mêmes os)
    // liste de ressources par maillage ; au rendu, chaque COUCHE prend au plus 2 ressources actives (def.layers limite aux couches concernées)
    const sp = { uv: Float32Array.from(D.uv2), mask, tex: def.tex || def.data, mix: 0, layers: def.layers || null, name: def.name }; (m.sprites = m.sprites || []).push(sp);
    // pilote : angle absolu d'un os (refBone) ou angle RELATIF enfant/parent (def.rel) pour une articulation portée par un membre mobile
    const rel = def.rel ? def.rel.map((b) => rig.idx[b]) : null;
    list.push({ def, m, D, mask, sp, rel, perVertex: D.repere === "sommet", identity: !!D.identite, delta: Float32Array.from(D.delta), B: rig.idx[def.refBone], phiRef: D.phi_ref, sprite: true });
  }
  for (const def of CORRECTIVES) if (def.type === "contact") for (const m of Object.values(ch.meshes)) {
    const s = m.side, P = rig.idx[`${def.par}_${s}`], C = rig.idx[`${def.chi}_${s}`], T = rig.idx[`${def.tail}_${s}`];
    if (P === undefined || C === undefined) continue;
    // ensemble « enfant » = l'os enfant et ses descendants
    const kids = new Uint8Array(rig.n); kids[C] = 1; let grow = true; while (grow) { grow = false; for (const b of rig.bones) if (b.parent && kids[rig.idx[b.parent]] && !kids[b.i]) { kids[b.i] = 1; grow = true; } }
    // sommets candidats : dans un rayon de 0,9 × le plus court des deux segments autour de l'articulation
    const J0 = rig.bones[C].head, L1 = Math.hypot(J0[0] - rig.bones[P].head[0], J0[1] - rig.bones[P].head[1]), L2 = Math.hypot(rig.bones[T].head[0] - J0[0], rig.bones[T].head[1] - J0[1]);
    const R = 0.9 * Math.min(L1, L2), cand = [];
    for (let v = 0; v < m.nv; v++) { const dx = m.rest[2 * v] - J0[0], dy = m.rest[2 * v + 1] - J0[1]; if (dx * dx + dy * dy < R * R) cand.push(v); }
    let carries = false; for (let i = 0; i < m.W.bi.length && !carries; i++) if (m.W.bw[i] > 0 && (m.W.bi[i] === P || m.W.bi[i] === C)) carries = true;
    if (cand.length && carries) list.push({ def, m, P, C, T, kids, cand: Uint32Array.from(cand), R });
  }
  return { list, on: true, stats: {},
    apply() { this.stats = {}; if (!this.on) { for (const c of list) if (c.sprite) c.sp.mix = 0; return; }
      for (const c of list) if (c.sprite) { const { def, m, mask, delta, B } = c, th = (c.rel ? Math.abs(wrapA(rig.phi[c.rel[0]] - rig.phi[c.rel[1]])) : rig.phi[B]) * 57.2958, f = curve(def.curve, th); c.sp.mix = f;
        this.stats[def.name] = { angle: +th.toFixed(1), influence: +f.toFixed(2) }; if (f <= 0 || c.identity) continue;
        const a = rig.phi[B] - c.phiRef, co = Math.cos(rig.phi[B]), si = Math.sin(rig.phi[B]), O = m.out;   // delta stocké dans le repère de l'os : on le tourne avec lui
        if (c.perVertex) { // delta stocké dans le repère LOCAL de chaque sommet (rotation moyenne de ses os) : suit le membre quelle que soit la pose
          for (let v = 0; v < m.nv; v++) { const k = f * mask[v]; if (k < 1e-3) continue; const a = vertAngle(rig, m, v), c2 = Math.cos(a), s2 = Math.sin(a), dx = delta[2 * v], dy = delta[2 * v + 1]; O[2 * v] += k * (c2 * dx - s2 * dy); O[2 * v + 1] += k * (s2 * dx + c2 * dy); } continue; }
        for (let v = 0; v < m.nv; v++) { const k = f * mask[v]; if (k < 1e-3) continue; const dx = delta[2 * v], dy = delta[2 * v + 1]; O[2 * v] += k * (co * dx - si * dy); O[2 * v + 1] += k * (si * dx + co * dy); } }
      for (const c of list) if (!c.sprite) { const { def, m, P, C, T, kids } = c, th = Math.abs(wrapA(rig.phi[C] - rig.phi[P])) * 57.2958;
        const g = sstep((th - def.on[0]) / (def.on[1] - def.on[0])); if (g <= 0) continue;
        const J = rig.H[C], A = rig.H[P], B = rig.H[T]; let ax = A[0] - J[0], ay = A[1] - J[1], bx = B[0] - J[0], by = B[1] - J[1];
        const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1; ax /= la; ay /= la; bx /= lb; by /= lb;
        let ux = ax + bx, uy = ay + by; const lu = Math.hypot(ux, uy); if (lu < 1e-6) continue; ux /= lu; uy /= lu;   // bissectrice (vers l'intérieur du pli)
        let nx = bx - ax, ny = by - ay; const ln = Math.hypot(nx, ny) || 1; nx /= ln; ny /= ln;                      // normale du plan de contact (vers l'enfant)
        const O = m.out, W = m.W, mi = W.maxInf, mg = def.margin; let moved = 0, depth = 0;
        const sm = (x) => (x >= mg ? x : mg * Math.exp((x - mg) / mg));   // max doux (x, ~0) : aplatit sur le plan
        for (const v of c.cand) { const px = O[2 * v] - J[0], py = O[2 * v + 1] - J[1], al = px * ux + py * uy; if (al <= 0) continue;
          // seuls les sommets portés par le segment parent ou enfant (pas le tronc voisin, pas l'autre membre)
          let s = 0, pw = 0; for (let k = 0; k < mi; k++) { const w = W.bw[v * mi + k], b = W.bi[v * mi + k]; if (!w) continue; if (kids[b]) s += w; else if (b === P) pw += w; }
          if (s + pw < 0.5) continue; s /= s + pw;
          const d = px * nx + py * ny, dd = s * (sm(d) - d) + (1 - s) * (-sm(-d) - d); const f = g * sstep(al / 24) * dd;
          if (Math.abs(f) > 0.05) { O[2 * v] += f * nx; O[2 * v + 1] += f * ny; moved++; depth = Math.max(depth, Math.abs(f)); } }
        this.stats[`${def.name} [${m.side}/${m.tex}]`] = { angle: +th.toFixed(1), influence: +g.toFixed(2), sommets: moved, compression_max_px: +depth.toFixed(1) }; } } };
}
