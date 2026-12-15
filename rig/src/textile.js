/* AAE — TEXTILE : déformation propre à chaque tenue, dans SON calque (Kenny, 15/12 14h22).
 * Une tenue a ses propres positions de sommets (`em.out`). Elle part de la peau déformée, puis applique ses déformateurs,
 * déclarés dans VIEW.equipment[].textile (liste ordonnée, types génériques, aucun code propre à un vêtement) :
 *   { type: "suivi", elasticite }                      part du relief anatomique (correctifs de pose) que le tissu épouse : 1 = moulant, 0 = le tissu ignore le relief
 *   { type: "ceinture", os, de, a, rigidite, pilote, souple_des, souple_a }          bande (y de repos de `de` à `a`, fondu) tenue rigidement par un os : la ceinture garde sa forme
 *   { type: "ourlet", os, pilote, de, a, rigidite, remontee, remontee_max }
 *                                                      bande de l'ourlet rigide sur son os ; le tissu de la jambe REMONTE le long du membre quand
 *                                                      l'articulation pilote fléchit (px par degré, plafonné) : il glisse au lieu de s'étirer comme la peau
 *   { type: "ampleur", os, de, a, px }                 écart du tissu par rapport à l'axe du membre : px > 0 = ample, px < 0 = compressif
 * Ces déformateurs n'écrivent JAMAIS dans les maillages du corps ni dans le squelette (tests/unit.mjs le vérifie).
 * Spécifié, pas encore implémenté : { type: "plis" } (dessins de plis par pose, domaine « vetement », même schéma que les correctifs anatomiques),
 * maillage propre (vêtements amples), chaînes secondaires (pans, capes). */
const sstep = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
// Familles de tenues (compatibilité prévue, Kenny 15/12 16h34). Seule « moulant » est implémentée ; les autres sont DÉCLARÉES pour que les données
// d'une tenue disent dès maintenant ce dont elle a besoin (maillage et poids propres, correctifs, masques, occlusion, chaînes secondaires).
export const FAMILLES = {
  moulant: { maillagePropre: false, poidsPropres: false, chaines: false, implemente: true },   // suit le corps, plis dessinés (short de base)
  ample: { maillagePropre: true, poidsPropres: true, chaines: false, implemente: false },      // silhouette distincte du corps, volume propre
  rigide: { maillagePropre: true, poidsPropres: true, chaines: false, implemente: false },     // armures : pièces indéformables attachées à un os, chevauchements
  flottant: { maillagePropre: true, poidsPropres: true, chaines: true, implemente: false },    // capes, pans : mouvements secondaires (chaînes)
};
export const TEXTILE_TYPES = ["suivi", "ceinture", "ourlet", "ampleur"];
/* em = { base (maillage du corps), out, pre, verts (sommets de la tenue), equip } ; prépare les données par déformateur */
export function buildTextile(rig, em) {
  const s = em.base.side, on = (n) => rig.idx[n.replace("*", "_" + s)], R = em.base.rest, W = em.base.W, mi = W.maxInf, ops = [];
  for (const d of em.equip.textile || []) {
    if (!TEXTILE_TYPES.includes(d.type)) { console.warn(`textile : type inconnu « ${d.type} », ignoré`); continue; }
    const o = { d, B: d.os ? on(d.os) : -1, rel: d.pilote ? d.pilote.map(on) : null }; if (d.os && o.B === undefined) continue;
    if (d.type !== "suivi") { const vs = [], ws = [];
      for (const v of em.verts) { const y = R[2 * v + 1]; let w;
        if (d.type === "ceinture") w = 1 - sstep((y - d.de) / (d.a - d.de)); else w = sstep((y - d.de) / (d.a - d.de));
        // ourlet et ampleur : seulement les sommets portés par l'os du membre (ou ses enfants), pas le tissu du bassin
        if (d.type !== "ceinture") { let k = 0; for (let j = 0; j < mi; j++) if (W.bi[v * mi + j] === o.B) k += W.bw[v * mi + j]; w *= k; }
        // ceinture : pas les sommets entraînés par un membre (pli de l'aine), sinon la bande rigide déchire le pli
        else if (d.sauf) { let k = 0; const ex = d.sauf.map(on); for (let j = 0; j < mi; j++) if (ex.includes(W.bi[v * mi + j])) k += W.bw[v * mi + j]; w *= (1 - Math.min(1, (d.sauf_gain ?? 3) * k)); }
        if (w > 1e-3) { vs.push(v); ws.push(w); } }
      o.vs = Uint32Array.from(vs); o.ws = Float32Array.from(ws); }
    ops.push(o); }
  em.ops = ops; return em;
}
export function applyTextile(rig, em) {
  const O = em.out, P = em.pre, S = em.base.out, R = em.base.rest, T = rig.T; em.stats = {};
  let e = 1; for (const o of em.ops) if (o.d.type === "suivi") e = o.d.elasticite;
  if (e === 1) O.set(S); else for (const v of em.verts) { O[2 * v] = P[2 * v] + e * (S[2 * v] - P[2 * v]); O[2 * v + 1] = P[2 * v + 1] + e * (S[2 * v + 1] - P[2 * v + 1]); }
  for (const o of em.ops) { const d = o.d; if (d.type === "suivi") continue; const k = o.B * 4, c = T[k], s = T[k + 1], tx = T[k + 2], ty = T[k + 3];
    if (d.type === "ceinture" || d.type === "ourlet") { let g = d.rigidite ?? 1;
      // ceinture SOUPLE : la bande rend la main au tissu quand le tronc se penche (sinon elle se décroche du dos)
      if (d.type === "ceinture" && d.souple_des != null && o.rel) g *= 1 - sstep((Math.abs(wrapA(rig.phi[o.rel[0]] - rig.phi[o.rel[1]])) * 57.2958 - d.souple_des) / Math.max(1, (d.souple_a ?? d.souple_des + 20) - d.souple_des));
      for (let i = 0; i < o.vs.length; i++) { const v = o.vs[i], w = g * (d.type === "ourlet" ? sstep((o.ws[i] - 0.55) / 0.45) : o.ws[i]); if (w <= 0) continue; const x = R[2 * v], y = R[2 * v + 1];
        O[2 * v] += w * (c * x - s * y + tx - O[2 * v]); O[2 * v + 1] += w * (s * x + c * y + ty - O[2 * v + 1]); } }
    if (d.type === "ourlet" && d.remontee) { const th = o.rel ? wrapA(rig.phi[o.rel[0]] - rig.phi[o.rel[1]]) * 57.2958 : 0, a = Math.min(d.remontee_max ?? 1e9, d.remontee * Math.max(0, Math.abs(th) - (d.remontee_des ?? 0)));
      em.stats.remontee_px = +a.toFixed(1); if (a > 0.01) { const ax = -s, ay = c;   // axe du membre au repos = vers le bas (0, 1) ; tourné par l'os
        for (let i = 0; i < o.vs.length; i++) { const v = o.vs[i], w = a * o.ws[i]; O[2 * v] -= w * ax; O[2 * v + 1] -= w * ay; } } }
    if (d.type === "ampleur" && d.px) { const H = rig.H[o.B], ax = -s, ay = c;
      for (let i = 0; i < o.vs.length; i++) { const v = o.vs[i], px = O[2 * v] - H[0], py = O[2 * v + 1] - H[1], side = px * ay - py * ax, l = Math.abs(side) || 1, m = d.px * o.ws[i] * Math.min(1, l / 12);
        O[2 * v] += m * (side / l) * ay; O[2 * v + 1] -= m * (side / l) * ax; } } }
}
