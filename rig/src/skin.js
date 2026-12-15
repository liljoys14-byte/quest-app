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

export function cutFn(c) { return (x, y) => sstep(((x - c.p[0]) * c.n[0] + (y - c.p[1]) * c.n[1] + c.r) / (2 * c.r)); }
export function resolveCut(view, c, side) {
  const J = view.J, o = side && side !== view.near ? view.farOffset : [0, 0];
  let n = c.n; if (typeof n === "string") { const [a, b] = n.split(">"); n = [J[b][0] - J[a][0], J[b][1] - J[a][1]]; }
  let r = c.r; if (typeof r === "object") { const [a, b] = r.ref.split(">"); r = r.k * Math.hypot(J[b][0] - J[a][0], J[b][1] - J[a][1]); }
  return { p: [c.p[0] + o[0], c.p[1] + o[1]], n: norm(n), r: r * (view.radiusScale || 1) };
}
/* chaîne : bones [b0..bk], cuts [c1..ck] (cut j sépare b_{j-1} et b_j) → poids par os */
export function chainWeights(bones, cuts, x, y, out, scale = 1) {
  let acc = scale;
  for (let k = 0; k < bones.length; k++) {
    const t = k + 1 < bones.length ? cuts[k](x, y) : 1;
    const w = acc * (1 - (k + 1 < bones.length ? t : 0));
    if (w > 1e-4) out[bones[k]] = (out[bones[k]] || 0) + w;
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
export function packWeights(nv, fn, maxInf = 4) {
  const bi = new Uint16Array(nv * maxInf), bw = new Float32Array(nv * maxInf);
  return { bi, bw, maxInf, fill(pos) {
    for (let v = 0; v < nv; v++) {
      const o = fn(pos[2 * v], pos[2 * v + 1]); const e = Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, maxInf);
      const s = e.reduce((a, q) => a + q[1], 0) || 1;
      e.forEach(([b, w], k) => { bi[v * maxInf + k] = +b; bw[v * maxInf + k] = w / s; });
    }
    return this;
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
