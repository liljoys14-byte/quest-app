/* AAE — assemblage d'un personnage pour une vue : maillages, poids, couches et ordre de rendu. */
import { buildGrid, packWeights, chainWeights, cutFn, resolveCut, skin, meshQuality } from "./skin.js";
import { VERT } from "./rig.js";

export function alphaOf(img) {
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data, a = new Uint8Array(c.width * c.height);
  for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3]; return a;
}

export function buildCharacter(view, rig, imgs, step = 6) {
  const I = (id) => rig.idx[id], C = (name, side) => cutFn(resolveCut(view, view.cuts[name], side));
  const [W, H] = view.size;
  // chaîne de la colonne : coupes aux têtes des vertèbres (normale = direction de la colonne)
  const spineBones = ["pelvis", ...VERT, "skull"].map(I), spineCuts = [];
  for (let k = 1; k < spineBones.length - 1; k++) {
    const h = rig.bones[spineBones[k]].head, nx = rig.bones[spineBones[k + 1]].head, d = [nx[0] - h[0], nx[1] - h[1]], l = Math.hypot(...d);
    spineCuts.push(cutFn({ p: h, n: [d[0] / l, d[1] / l], r: l * 0.9 * (view.radiusScale || 1) }));
  }
  spineCuts.push(C("neckHead"));
  const bodyW = (side) => { const hip = C("hip", side), leg = [`femur_${side}`, `tibia_${side}`, `talus_${side}`, `toes_${side}`].map(I), lc = [C("knee", side), C("ankle", side), C("ball", side)];
    return (x, y) => { const t = hip(x, y), o = {}; chainWeights(spineBones, spineCuts, x, y, o, 1 - t); if (t > 1e-4) chainWeights(leg, lc, x, y, o, t); return o; }; };
  const armW = (side) => { const b = [`scap_${side}`, `humerus_${side}`, `ulna_${side}`, `hand_${side}`].map(I), c = [C("shoulder", side), C("elbow", side), C("wrist", side)];
    return (x, y) => chainWeights(b, c, x, y, {}); };
  const label = (side) => { const hip = resolveCut(view, view.cuts.hip, side), kn = resolveCut(view, view.cuts.knee, side), an = resolveCut(view, view.cuts.ankle, side);
    const s = (c, x, y) => (x - c.p[0]) * c.n[0] + (y - c.p[1]) * c.n[1];
    return (x, y) => s(an, x, y) >= 0 ? "foot" : s(kn, x, y) >= 0 ? "shin" : s(hip, x, y) >= 0 ? "thigh" : "torso"; };

  const mesh = (tex, side, wfn) => {
    const g = buildGrid(imgs.alpha[tex], W, H, step), off = side === view.near ? [0, 0] : view.farOffset;
    const rest = new Float32Array(g.pos.length), uv = new Float32Array(g.pos.length);
    for (let i = 0; i < g.nv; i++) { rest[2 * i] = g.pos[2 * i] + off[0]; rest[2 * i + 1] = g.pos[2 * i + 1] + off[1]; uv[2 * i] = g.pos[2 * i] / W; uv[2 * i + 1] = g.pos[2 * i + 1] / H; }
    const Wt = packWeights(g.nv, wfn).fill(rest), lab = label(side);
    for (const c of g.cells) c.lab = lab(c.cx + off[0], c.cy + off[1]);
    return { tex, side, nv: g.nv, cells: g.cells, rest, uv, W: Wt, out: new Float32Array(g.pos.length) };
  };
  const near = view.near, far = view.far;
  const M = { bodyN: mesh("body", near, bodyW(near)), bodyF: mesh("body", far, bodyW(far)), armN: mesh("arm", near, armW(near)), armF: mesh("arm", far, armW(far)) };
  const idx = (m, f) => { const a = []; for (const c of m.cells) if (f(c.lab)) { const [p, q, r, s] = c.ids; a.push(p, q, r, p, r, s); } return new Uint32Array(a); };
  const ft = view.farTint;
  // ORDRE DE RENDU par défaut pour le profil gauche (du fond vers l'avant) — règles dynamiques : voir RIG_ARCHITECTURE.md
  const layers = [
    { name: "bras éloigné", mesh: M.armF, idx: idx(M.armF, () => true), tint: ft, provisional: true },
    { name: "jambe éloignée", mesh: M.bodyF, idx: idx(M.bodyF, (l) => l !== "torso"), tint: ft, provisional: true },
    { name: "tronc et tête", mesh: M.bodyN, idx: idx(M.bodyN, (l) => l === "torso"), tint: 1 },
    { name: "jambe proche", mesh: M.bodyN, idx: idx(M.bodyN, (l) => l === "shin"), tint: 1 },
    { name: "pied proche", mesh: M.bodyN, idx: idx(M.bodyN, (l) => l === "foot"), tint: 1 },
    { name: "cuisse proche", mesh: M.bodyN, idx: idx(M.bodyN, (l) => l === "thigh"), tint: 1 },
    { name: "bras proche", mesh: M.armN, idx: idx(M.armN, () => true), tint: 1 },
  ];
  const stats = { vertices: Object.values(M).reduce((a, m) => a + m.nv, 0), triangles: layers.reduce((a, l) => a + l.idx.length / 3, 0) };
  return { meshes: M, layers, stats, skinAll() { for (const m of Object.values(M)) skin(m.rest, m.nv, m.W, rig.T, m.out); },
    quality() { const q = { triangles: 0, flipped: 0, maxStretch: 1, maxSquash: 1 }; for (const l of layers) { if (l.provisional) continue; const r = meshQuality(l.mesh, l.idx); q.triangles += r.triangles; q.flipped += r.flipped; q.maxStretch = Math.max(q.maxStretch, r.maxStretch); q.maxSquash = Math.min(q.maxSquash, r.maxSquash); } return q; } };
}
