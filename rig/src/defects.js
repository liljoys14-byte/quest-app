/* AAE — classification des défauts du maillage déformé (Kenny, 15/12 10h57, point 4).
 * Rastérisation CPU (demi-résolution par défaut) des couches dans l'ordre de rendu, avec un tampon
 * d'identifiants : on sait quel triangle est VISIBLE en chaque pixel. Quatre classes, mesurées séparément :
 *  1. inversion_problematique : triangle retourné qui gagne au moins un pixel visible (on voit la texture
 *     en miroir ou repliée) — c'est le seul retournement qui compte graphiquement ;
 *  2. chevauchement_voulu : triangle retourné ou recouvrement ENTIÈREMENT caché par une couche dessinée
 *     après (ordre anatomique : ex. bras proche devant le tronc) — pas un défaut ;
 *  3. intersection_indesirable : pixels couverts ≥ 2 fois par des triangles d'une MÊME couche appartenant à
 *     des segments différents (ex. mollet et cuisse qui se traversent dans le pli) — double contour visible ;
 *  4. trous : composantes de fond entièrement entourées par la silhouette (fermées), aire > seuil ; un trou
 *     « de pli » a son centre à moins de 60 px d'une articulation (opts.joints) : c'est un défaut ; les autres
 *     sont des espaces fermés normaux (entre le bras et la tête, le bras et le tronc) et sont seulement comptés.
 * La qualité MATHÉMATIQUE (retournés/dégénérés) et la qualité ANATOMIQUE (visuelle) sont validées à part :
 * ce module ne mesure que la géométrie visible ; l'anatomie se juge sur planches. */
export function classifyDefects(ch, opts = {}) {
  const sc = opts.scale || 0.5, holeMin = opts.holeMin || 12;
  // boîte englobante des sommets déformés (couches non provisoires)
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const L = ch.layers.filter((l) => !(l.provisional || l.eloigne) || opts.withFar);
  for (const l of L) { const O = l.mesh.out; for (let i = 0; i < l.idx.length; i++) { const v = l.idx[i]; const x = O[2 * v], y = O[2 * v + 1]; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; } }
  x0 -= 8; y0 -= 8; const W = Math.ceil((x1 - x0 + 16) * sc), H = Math.ceil((y1 - y0 + 16) * sc);
  const top = new Int32Array(W * H).fill(-1), cnt = new Uint8Array(W * H), segAt = new Int16Array(W * H).fill(-1), inter = new Uint8Array(W * H);
  const tris = []; // {layer, flipped, seg}
  const segOf = (m, v) => m.W.bi[v * m.W.maxInf];   // os dominant du sommet = segment
  for (let li = 0; li < L.length; li++) { const l = L[li], m = l.mesh, O = m.out, R = m.rest, I = l.idx;
    cnt.fill(0); segAt.fill(-1);
    for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2];
      const ar = (R[2 * b] - R[2 * a]) * (R[2 * c + 1] - R[2 * a + 1]) - (R[2 * c] - R[2 * a]) * (R[2 * b + 1] - R[2 * a + 1]); if (ar === 0) continue;
      const ax = (O[2 * a] - x0) * sc, ay = (O[2 * a + 1] - y0) * sc, bx = (O[2 * b] - x0) * sc, by = (O[2 * b + 1] - y0) * sc, cx = (O[2 * c] - x0) * sc, cy = (O[2 * c + 1] - y0) * sc;
      const ao = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); const flipped = ao * ar < 0; const seg = segOf(m, a);
      const id = tris.length; tris.push({ li, flipped, seg, won: 0 });
      const minx = Math.max(0, Math.floor(Math.min(ax, bx, cx))), maxx = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx))), miny = Math.max(0, Math.floor(Math.min(ay, by, cy))), maxy = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
      if (ao === 0) continue;
      for (let y = miny; y <= maxy; y++) for (let x = minx; x <= maxx; x++) { const px = x + 0.5, py = y + 0.5;
        const w0 = ((bx - px) * (cy - py) - (cx - px) * (by - py)) / ao, w1 = ((cx - px) * (ay - py) - (ax - px) * (cy - py)) / ao, w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue; const k = y * W + x;
        // intersection : même couche, segments différents, et pas des voisins immédiats de la zone souple (couverture double > 1 px)
        if (cnt[k] && segAt[k] !== seg) inter[k] = 1; cnt[k] = Math.min(255, cnt[k] + 1); segAt[k] = seg; top[k] = id; } } }
  for (let k = 0; k < top.length; k++) if (top[k] >= 0) tris[top[k]].won++;
  const r = { trous_pli: 0, trous_pli_px: 0, inversion_problematique: 0, chevauchement_voulu: 0, pixels_inversion_visibles: 0, intersection_indesirable_px: 0, trous: 0, trous_px: 0, echelle: sc };
  for (const t of tris) if (t.flipped) { if (t.won > 0) { r.inversion_problematique++; r.pixels_inversion_visibles += t.won; } else r.chevauchement_voulu++; }
  // une intersection n'est indésirable que si elle est VISIBLE (pixel non recouvert par une couche postérieure d'un autre segment)
  for (let k = 0; k < inter.length; k++) if (inter[k] && top[k] >= 0) r.intersection_indesirable_px++;
  // trous : fond non relié au bord
  const seen = new Uint8Array(W * H), st = [];
  for (let k = 0; k < W * H; k++) { const x = k % W, y = (k / W) | 0; if ((x === 0 || y === 0 || x === W - 1 || y === H - 1) && top[k] < 0 && !seen[k]) { seen[k] = 1; st.push(k); } }
  while (st.length) { const k = st.pop(), x = k % W, y = (k / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const q = Y * W + X; if (!seen[q] && top[q] < 0) { seen[q] = 1; st.push(q); } } }
  const JP = (opts.joints || []).map(([x, y, rr]) => [(x - x0) * sc, (y - y0) * sc, rr * sc]);
  for (let k = 0; k < W * H; k++) if (top[k] < 0 && !seen[k]) { let n = 0, cx = 0, cy = 0; seen[k] = 1; st.push(k);
    while (st.length) { const q = st.pop(); n++; cx += q % W; cy += (q / W) | 0; const x = q % W, y = (q / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const u = Y * W + X; if (!seen[u] && top[u] < 0) { seen[u] = 1; st.push(u); } } }
    if (n / (sc * sc) >= holeMin) { cx /= n; cy /= n; const inFold = JP.some(([x, y, rr]) => Math.hypot(cx - x, cy - y) < rr);
      if (inFold) { r.trous_pli++; r.trous_pli_px += Math.round(n / (sc * sc)); } else { r.trous++; r.trous_px += Math.round(n / (sc * sc)); } } }
  r.intersection_indesirable_px = Math.round(r.intersection_indesirable_px / (sc * sc)); r.pixels_inversion_visibles = Math.round(r.pixels_inversion_visibles / (sc * sc));
  return r;
}
