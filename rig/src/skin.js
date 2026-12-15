/* AAE — maillages déformables, poids et skinning.
 * Maillage : grille adaptée à la silhouette (pas de 6 px par défaut), partagée entre les couches
 * d'une même texture → aucune fissure entre couches (mêmes sommets, mêmes poids).
 * Poids : « zones souples » le long de chaînes (plan de coupe + rayon par articulation), validées
 * au squat v2 ; forme produit : w_k = Π_{j≤k} t_j · (1 − t_{k+1}), somme = 1.
 * Skinning : « dual-complex » 2D (équivalent plan du dual quaternion skinning) : mélange de
 * transformations RIGIDES, donc pas d'amincissement des membres à la flexion (conservation du volume),
 * contrairement au skinning linéaire classique.
 */
const sstep = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
const norm = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };

/* Zone souple. Si la coupe est DYNAMIQUE (c.theta = rotation relative courante de l'os enfant, en radians),
 * le rayon s'élargit du seul côté INTÉRIEUR du pli (ℓ·θ > 0, zone en compression) :
 *   r_eff = min(rmax, max(r, K·|θ|·|ℓ|)), K = 0,95.
 * Justification (RIG_PLAN_ET_TESTS §L) : le jacobien du mélange de rotations vaut 1 − θ·w'(s)·ℓ ; avec un
 * profil smoothstep, max w' = 0,75 / r, donc il reste positif (aucun triangle retourné) tant que
 * r > 0,75·|θ|·|ℓ|. Le côté extérieur garde le rayon d'origine : la forme du genou, du coude, du deltoïde
 * ne change pas. Au-delà de rmax, les correctifs de pose prennent le relais (signalé, pas masqué). */
export const SOFT_K = 0.95;
export const SOFT = { mode: "bande", band: 0.7, fade: [100, 125] };   // stratégie du rayon intérieur (comparées dans tests/flip_cause.mjs)
/* Cache des valeurs de coupe (profil CPU du 15/12 : le recalcul des poids coûtait 2,4 ms/image, dont la
 * moitié à réévaluer des coupes INCHANGÉES). CUR = sommet et maillage en cours de remplissage ; chaque coupe
 * garde sa valeur par sommet, invalidée quand sa génération (c.gen, incrémentée à chaque changement de θ) change. */
export const CUR = { v: -1, m: 0 };
export function cutFn(c) {
  c.gen = c.gen || 0; c.caches = c.caches || [];
  const raw = cutRaw(c);
  return (x, y) => {
    if (CUR.v < 0) return raw(x, y);
    let K = c.caches[CUR.m]; if (!K) K = c.caches[CUR.m] = { val: new Float32Array(CUR.n), gen: new Int32Array(CUR.n).fill(-1) };
    const v = CUR.v; if (K.gen[v] === c.gen) return K.val[v];
    const t = raw(x, y); K.val[v] = t; K.gen[v] = c.gen; return t;
  };
}
/* rayon intérieur effectif pour une rotation θ (le plus grand rayon que la zone peut atteindre : sert aussi à
 * borner les sommets à recalculer) */
export function rinOf(c, theta) {
  const th = Math.abs(theta || 0); if (!th) return c.r;
  const g = SOFT.fade ? 1 - sstep((th * 57.2958 - SOFT.fade[0]) / (SOFT.fade[1] - SOFT.fade[0])) : 1;
  return c.r + g * (Math.min(c.rmax || 4 * c.r, Math.max(c.r, SOFT_K * th * (c.lmax || 80))) - c.r);
}
function cutRaw(c) {
  return (x, y) => {
    const dx = x - c.p[0], dy = y - c.p[1], s = dx * c.n[0] + dy * c.n[1]; let r = c.r;
    if (c.theta && c.dynamic !== false) {
      const l = c.n[0] * dy - c.n[1] * dx, M = SOFT.mode, th = Math.abs(c.theta);
      // au-delà de SOFT.fade[0] (flexion profonde), l'élargissement est ramené progressivement à zéro : les
      // surfaces intérieures doivent alors SE TOUCHER (contact des chairs) ; sinon un trou apparaît dans le pli
      // (constaté au genou 140° et au coude 130-150°, 15/12). Le pli profond est traité par couches (à faire).
      const rin = rinOf(c, c.theta);
      if (M === "lineaire") { if (l * c.theta > 0) r = Math.min(c.rmax || 4 * c.r, Math.max(c.r, SOFT_K * th * Math.abs(l))); }
      else if (M === "symetrique") r = rin;
      else if (M === "bande") { const b = SOFT.band * (c.lmax || 80), t = l * c.theta > 0 ? 1 : sstep(1 - Math.abs(l) / b); r = c.r + (rin - c.r) * t; }
    }
    // ÉVASEMENT (chaînes : colonne) : la zone souple s'élargit avec la distance latérale à l'axe. Loin des pivots (le ventre, à 100-160 px
    // des vertèbres), la rotation de chaque vertèbre est ainsi répartie sur une plus grande hauteur : la surface se comprime au lieu de se replier.
    // Statique (ne dépend pas de la pose), sans effet au repos ni près de l'axe.
    if (c.evase) { const ls = c.n[0] * dy - c.n[1] * dx, l = c.evaseCote && ls * c.evaseCote < 0 ? 0 : Math.abs(ls), e = Math.min(c.evaseMax || 1e9, c.evase * l); if (e > r) r = e; }   // evaseCote : un seul côté de l'axe (+1 ou −1)
    return sstep((s + r) / (2 * r));
  };
}
export function resolveCut(view, c, side) {
  const J = view.J, o = side && side !== view.near ? view.farOffset : [0, 0];
  let n = c.n; if (typeof n === "string") { const [a, b] = n.split(">"); n = [J[b][0] - J[a][0], J[b][1] - J[a][1]]; }
  let r = c.r; if (typeof r === "object") { const [a, b] = r.ref.split(">"); r = r.k * Math.hypot(J[b][0] - J[a][0], J[b][1] - J[a][1]); }
  return { p: [c.p[0] + o[0], c.p[1] + o[1]], n: norm(n), r: r * (view.radiusScale || 1) };
}
/* chaîne : bones [b0..bk], cuts [c1..ck] (cut j sépare b_{j-1} et b_j) → poids par os */
export function chainWeights(bones, cuts, x, y, out, scale = 1, telescopique = false) {
  // TÉLESCOPIQUE (zones souples larges qui se recouvrent, ex. colonne évasée) : poids = différence de deux transitions voisines rendues
  // monotones (partition de l'unité). Identique à la forme en produit quand les zones ne se recouvrent pas.
  if (telescopique) { let T = 1; for (let k = 0; k < bones.length; k++) { const tn = k + 1 < bones.length ? Math.min(T, cuts[k](x, y)) : 0, w = scale * (T - tn);
      if (w > 1e-4) { if (out.add) out.add(bones[k], w); else out[bones[k]] = (out[bones[k]] || 0) + w; } T = tn; if (T < 1e-4) break; } return out; }
  let acc = scale;
  for (let k = 0; k < bones.length; k++) {
    const t = k + 1 < bones.length ? cuts[k](x, y) : 1;
    const w = acc * (1 - (k + 1 < bones.length ? t : 0));
    if (w > 1e-4) { if (out.add) out.add(bones[k], w); else out[bones[k]] = (out[bones[k]] || 0) + w; }
    acc *= t; if (acc < 1e-4) break;
  }
  return out;
}

/* Construit la grille de maillage d'une texture (alpha : Uint8Array w×h, canal alpha seul) */
export function buildGrid(alpha, w, h, step = 6, thr = 4) {
  const A = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : alpha[(y | 0) * w + (x | 0)];
  const nx = Math.ceil(w / step) + 1, ny = Math.ceil(h / step) + 1, vid = new Int32Array(nx * ny).fill(-1);
  const pos = [], cells = [];
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const x0 = i * step, y0 = j * step; let on = false;
    for (let a = 0; a <= 2 && !on; a++) for (let b = 0; b <= 2 && !on; b++) if (A(x0 + a * step / 2 - (a === 2), y0 + b * step / 2 - (b === 2)) > thr) on = true;
    if (!on) continue;
    const ids = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => { const k = b * nx + a; if (vid[k] < 0) { vid[k] = pos.length / 2; pos.push(a * step, b * step); } return vid[k]; });
    cells.push({ ids, cx: x0 + step / 2, cy: y0 + step / 2 });
  }
  return { pos: new Float32Array(pos), cells, nv: pos.length / 2 };
}

/* Assigne 4 influences max par sommet, normalisées */
let MESH_IDS = 0;
/* Accumulateur de poids sans allocation (profil 15/12 : l'objet {} par sommet et son parcours for…in prenaient
 * ~40 % du recalcul). add(os, w) cumule ; idx[0..n) liste les os touchés. */
export class WeightAcc {
  constructor(nb = 1024) { this.w = new Float64Array(nb); this.idx = new Int32Array(nb); this.n = 0; }
  add(b, w) { if (this.w[b] === 0) this.idx[this.n++] = b; this.w[b] += w; }
  reset() { for (let i = 0; i < this.n; i++) this.w[this.idx[i]] = 0; this.n = 0; return this; }
}
export const ACC = new WeightAcc();
export function packWeights(nv, fn, maxInf = 4) {
  const bi = new Uint16Array(nv * maxInf), bw = new Float32Array(nv * maxInf), mid = ++MESH_IDS;
  const tb = new Int32Array(maxInf), tw = new Float64Array(maxInf);
  return { bi, bw, maxInf, fill(pos, list = null) {   // list : sous-ensemble de sommets à recalculer (zones souples actives)
    const N = list ? list.length : nv; CUR.m = mid; CUR.n = nv;
    for (let q = 0; q < N; q++) { const v = list ? list[q] : q;
      CUR.v = v; const o = fn(pos[2 * v], pos[2 * v + 1], ACC.reset());
      // sélection des maxInf plus grands poids sans tri ni allocation (même résultat que le tri décroissant)
      let n = 0; const add = (key, w) => { let k = n < maxInf ? n++ : maxInf;
        if (k === maxInf) { if (w <= tw[maxInf - 1]) return; k = maxInf - 1; }
        while (k > 0 && tw[k - 1] < w) { tw[k] = tw[k - 1]; tb[k] = tb[k - 1]; k--; } tw[k] = w; tb[k] = key; };
      if (o === ACC) { for (let i = 0; i < ACC.n; i++) add(ACC.idx[i], ACC.w[ACC.idx[i]]); } else for (const key in o) add(+key, o[key]);
      let s = 0; for (let k = 0; k < n; k++) s += tw[k]; s = s || 1;
      for (let k = 0; k < maxInf; k++) { bi[v * maxInf + k] = k < n ? tb[k] : 0; bw[v * maxInf + k] = k < n ? tw[k] / s : 0; }   // pas de poids périmés
    }
    CUR.v = -1; return this;
  } };
}

/* Skinning dual-complex : T = [cos, sin, tx, ty] par os (rig.T) → positions déformées */
export function skin(rest, nv, W, T, out) {
  const n = T.length / 4, D = skin._d && skin._d.length === n * 4 ? skin._d : (skin._d = new Float64Array(n * 4));
  for (let i = 0; i < n; i++) {
    const c = T[i * 4], s = T[i * 4 + 1], tx = T[i * 4 + 2], ty = T[i * 4 + 3];
    const ph = Math.atan2(s, c) / 2, C = Math.cos(ph), S = Math.sin(ph);
    D[i * 4] = C; D[i * 4 + 1] = S; D[i * 4 + 2] = 0.5 * (tx * C + ty * S); D[i * 4 + 3] = 0.5 * (-tx * S + ty * C);
  }
  const m = W.maxInf;
  for (let v = 0; v < nv; v++) {
    let C = 0, S = 0, X = 0, Y = 0, C0 = 0, S0 = 0;
    for (let k = 0; k < m; k++) {
      const w = W.bw[v * m + k]; if (w === 0) continue; const b = W.bi[v * m + k] * 4;
      let sg = 1; if (k === 0) { C0 = D[b]; S0 = D[b + 1]; } else if (D[b] * C0 + D[b + 1] * S0 < 0) sg = -1;
      C += sg * w * D[b]; S += sg * w * D[b + 1]; X += sg * w * D[b + 2]; Y += sg * w * D[b + 3];
    }
    const l = Math.hypot(C, S) || 1; C /= l; S /= l; X /= l; Y /= l;
    const tx = 2 * (X * C - Y * S), ty = 2 * (X * S + Y * C), co = C * C - S * S, si = 2 * C * S;
    const px = rest[2 * v], py = rest[2 * v + 1];
    out[2 * v] = co * px - si * py + tx; out[2 * v + 1] = si * px + co * py + ty;
  }
  return out;
}

/* Contrôle qualité du maillage déformé (directive §30, §59) : triangles retournés, étirement, écrasement */
export function meshQuality(m, idx, list = null) {
  let flipped = 0, maxS = 1, minS = 1, n = 0; const R = m.rest, O = m.out;
  const area = (P, a, b, c) => (P[2 * b] - P[2 * a]) * (P[2 * c + 1] - P[2 * a + 1]) - (P[2 * c] - P[2 * a]) * (P[2 * b + 1] - P[2 * a + 1]);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2], r = area(R, a, b, c), o = area(O, a, b, c); if (r === 0) continue; n++;
    const q = o / r; if (q < 0) { flipped++; if (list) list.push(i); } else { if (q > maxS) maxS = q; if (q < minS) minS = q; }
  }
  return { triangles: n, flipped, maxStretch: +maxS.toFixed(3), maxSquash: +minS.toFixed(3) };
}
