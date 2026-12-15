/* AAE — MAIN ARTICULÉE (représentation « tranche ») : géométrie, os, limites et contrôleurs.
 * UNE méthode pour les cinq doigts : chaque doigt est une chaîne [main, os 1, os 2, os 3] avec trois articulations
 * (doigts longs : MCP, IPP, IPD ; pouce : CMC, MCP, IP), ses coupes de zone souple, son maillage, sa texture et ses poids.
 * 14 phalanges + le métacarpien mobile du pouce = 15 os articulés par main. Les métacarpiens 2 à 5 restent dans le
 * squelette LOGIQUE (anatomy.js) ; ils sont fusionnés graphiquement dans la paume pour le profil.
 * Repère H de la main (px du rig) : origine au poignet, +X vers le bout des doigts, +Y vers la paume.
 * `cote` : "pouce" = tranche vue du côté du pouce ; "auriculaire" = vue du côté de l'auriculaire (même squelette, mêmes
 * données d'animation, ordre des couches inversé, paume retournée) — PROVISOIRE : aucun dessin propre à ce côté.
 * Dans le plan de la vue : flexion et extension des doigts et du poignet, abduction palmaire du pouce (CMC), flexion du
 * pouce quand il est en opposition. HORS du plan (autre représentation nécessaire, NON résolu ici) : écartement des
 * doigts, opposition (rotation) et abduction radiale du pouce, pronation et supination. */
export const DOIGTS = ["index", "middle", "ring", "little"];
const SEG = ["prox", "mid", "dist"];
/* Amplitudes : flexions AAOS (anatomy.js). Extensions : valeurs usuelles AAOS citées de mémoire, À VÉRIFIER. */
export const LIMITES_MAIN = { "hand.flex": { range: [-70, 80], src: "AAOS (passif) : flexion 80, extension 70" }, "thumb_mc.abd": { range: [0, 70], src: "AAOS (passif) : abduction 70" },
  "thumb_prox.flex": { range: [0, 50], src: "AAOS (passif)" }, "thumb_dist.flex": { range: [-20, 80], src: "AAOS (passif) ; extension 20 à vérifier" } };
for (const f of DOIGTS) { LIMITES_MAIN[`${f}_prox.flex`] = { range: [-45, 90], src: "AAOS (passif) ; hyperextension 45 à vérifier" }; LIMITES_MAIN[`${f}_mid.flex`] = { range: [0, 100], src: "AAOS (passif)" }; LIMITES_MAIN[`${f}_dist.flex`] = { range: [-10, 90], src: "AAOS (passif) ; extension 10 à vérifier" }; }
/* Coordination par défaut de la fermeture (degrés à fermeture = 1). IPD = 2/3 IPP : couplage de MODÈLE usuel, pas une mesure. */
export const COORD = { mcp: 90, ipp: 100, ipd: 67, pouce_mcp: 50, pouce_ip: 80 };
export const mainNeutre = () => ({ vue: "dos", auto: true, fermeture: 0, doigts: { index: null, middle: null, ring: null, little: null }, coord: { ...COORD }, poignet: 0,
  pouce: { auto: true, flex: 0, abduction: null, opposition: 0 } });

export function handGeometry(view, side) {
  const MA = view.main, D = MA.data, J = view.J, o = side === view.near ? [0, 0] : view.farOffset;
  const W = [J.WRI[0] + o[0], J.WRI[1] + o[1]], dx = J.HTIP[0] - J.WRI[0], dy = J.HTIP[1] - J.WRI[1], l = Math.hypot(dx, dy), d = [dx / l, dy / l];
  const sigma = MA.cote === "auriculaire" ? -1 : 1, n = [-d[1] * sigma, d[0] * sigma];   // normale vers la paume
  const toRig = (X, Y) => [W[0] + X * d[0] + Y * n[0], W[1] + X * d[1] + Y * n[1]], dirRig = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c * d[0] + s * n[0], c * d[1] + s * n[1]]; };
  const KP = D.px_texture_par_px_rig, bones = [], chaines = {};
  for (const f of [...DOIGTS, "thumb"]) {
    const pc = D.pieces[f], pouce = f === "thumb", ids = pouce ? ["thumb_mc", "thumb_prox", "thumb_dist"] : SEG.map((q) => `${f}_${q}`), a = (pc.rot || 0) * Math.PI / 180;
    const piv = pc.pivots_H.map(([X, Y]) => toRig(X, Y)), dir = dirRig(a);
    ids.forEach((id, k) => bones.push({ id: `${id}_${side}`, parent: k ? `${ids[k - 1]}_${side}` : `hand_${side}`, head: piv[k], doigt: f, rang: k,
      axe: pouce && k === 0 ? "abd" : "flex", sgn: pouce && k > 0 ? -sigma : sigma, repos: pouce && k === 0 ? (MA.abductionRepos ?? 20) : 0 }));
    chaines[f] = { ids: ids.map((id) => `${id}_${side}`), pivots: piv, dir, longueurs: [0, 1, 2].map((k) => Math.hypot(piv[k + 1][0] - piv[k][0], piv[k + 1][1] - piv[k][1])), epaisseurs: pc.epaisseurs_px_rig };
  }
  // texture -> repère du rig, pour chaque pièce
  const place = (pc) => { if (pc.pivot_tex) { const a = pc.rot * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), [px, py] = pc.pivot_tex, [X0, Y0] = pc.pivot;
      return (x, y) => { const t = (px - x) / KP, w = (y - py) / KP; return toRig(X0 + t * c - w * s, Y0 + t * s + w * c); }; }
    return (x, y) => toRig(pc.o[0] - x / KP, pc.o[1] + y / KP); };
  return { side, sigma, d, n, W, toRig, bones, chaines, place, pieces: D.pieces,
    ordre: sigma > 0 ? ["little", "ring", "middle", "index", "palm", "thumb"] : ["thumb", "index", "middle", "ring", "little", "palm"] };
}
/* NIVEAU 2 — contrôleurs de la main → valeurs logiques. `auto: false` désactive les automatismes : les valeurs
 * `os.flex` écrites à la main dans pose.v sont alors gardées telles quelles (contrôle individuel de chaque articulation). */
export function applyHandControllers(v, m, s) {
  if (!m) return; if (m.poignet != null) v[`hand_${s}.flex`] = m.poignet;
  const K = m.coord || COORD;
  if (m.auto !== false) for (const f of DOIGTS) { const c = m.doigts?.[f] ?? m.fermeture ?? 0;
    v[`${f}_prox_${s}.flex`] = c * K.mcp; v[`${f}_mid_${s}.flex`] = Math.max(0, c) * K.ipp; v[`${f}_dist_${s}.flex`] = Math.max(0, c) * K.ipd; }
  const p = m.pouce || {};
  if (p.auto !== false) { if (p.abduction != null) v[`thumb_mc_${s}.abd`] = p.abduction; else delete v[`thumb_mc_${s}.abd`];
    v[`thumb_prox_${s}.flex`] = (p.flex || 0) * (K.pouce_mcp ?? 50); v[`thumb_dist_${s}.flex`] = (p.flex || 0) * (K.pouce_ip ?? 80); }
  v[`thumb_mc_${s}.opp`] = p.opposition || 0;   // LOGIQUE seulement : l'opposition sort du plan (autre représentation), elle n'est pas rendue
}
