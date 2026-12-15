/* AAE — DIAGNOSTIC DES DÉFAUTS DE MAILLAGE (exigence de Kenny, 15/12).
 * Rien n'est masqué : chaque triangle retourné est détecté, puis attribué à une ORIGINE probable,
 * et chaque défaut est rangé côté MOTEUR (poids, pivots, skinning, géométrie, flexion) ou côté
 * RESSOURCE GRAPHIQUE (sprite trop court, zone cachée absente). Règles de classement :
 *  géométrie         : triangle de repos dégénéré (aire < 5 % d'une demi-cellule) ;
 *  rigide            : les 3 sommets suivent le même os à > 98 % → impossible en théorie : anomalie moteur ;
 *  flexion excessive : l'articulation concernée dépasse son amplitude de référence ;
 *  pivot             : le triangle plie loin du pivot de l'os enfant (> 1,6 × rayon de la zone souple) ;
 *  poids             : influence mélangée hors de toute zone souple connue (diffusion des poids) ;
 *  skinning          : pli INTÉRIEUR d'une zone souple dans l'amplitude normale (les chairs se
 *                      recouvrent : limite connue d'un skinning 2D, à traiter par correctifs/ordre de rendu).
 * Chevauchement (ressource) : part des sommets de la racine du bras posé qui reste couverte par le tronc
 * posé ; si elle chute, le sprite du bras (ou la zone cachée sous lui) est trop court. */
import { meshQuality } from "./skin.js";

const area = (P, a, b, c) => (P[2 * b] - P[2 * a]) * (P[2 * c + 1] - P[2 * a + 1]) - (P[2 * c] - P[2 * a]) * (P[2 * b + 1] - P[2 * a + 1]);
const JOINT_OF = { femur: "hanche", tibia: "genou", talus: "cheville", toes: "orteils", humerus: "épaule", ulna: "coude", hand: "poignet", scap: "omoplate", skull: "tête" };
const AXIS = { femur: "flex", tibia: "flex", talus: "flex", toes: "ext", humerus: "flex", ulna: "flex", hand: "dev" };

export function diagnoseFlips(rig, ch, pose, step = 6) {
  const out = { total: 0, triangles: 0, causes: {}, joints: {}, engine: 0, resource: 0, list: [] };
  const add = (cause, joint, side) => { out.causes[cause] = (out.causes[cause] || 0) + 1; if (joint) out.joints[joint] = (out.joints[joint] || 0) + 1; out[side]++; };
  for (const l of ch.layers) {
    if (l.provisional || l.eloigne) continue; const m = l.mesh, ids = [], q = meshQuality(m, l.idx, ids); out.triangles += q.triangles; out.total += ids.length;
    for (const i of ids) {
      const a = l.idx[i], b = l.idx[i + 1], c = l.idx[i + 2];
      if (Math.abs(area(m.rest, a, b, c)) < 0.05 * step * step / 2) { add("géométrie", null, "engine"); continue; }
      const w = {}; for (const v of [a, b, c]) for (let k = 0; k < m.W.maxInf; k++) { const bw = m.W.bw[v * m.W.maxInf + k]; if (bw > 0.02) { const bi = m.W.bi[v * m.W.maxInf + k]; w[bi] = (w[bi] || 0) + bw; } }
      const bones = Object.keys(w).map(Number);
      if (bones.length === 1) { add("rigide (anomalie moteur)", null, "engine"); continue; }
      // os enfant le plus profond parmi les influences, et son parent
      let child = null; for (const bi of bones) { const bn = rig.bones[bi]; if (bn.parent !== null && bones.includes(rig.idx[bn.parent])) child = bn; }
      if (!child) { add("poids", null, "engine"); continue; }
      const base = child.id.replace(/_(l|r)$/, ""), joint = (JOINT_OF[base] || (child.vert ? "colonne" : base)) + (child.side ? "_" + child.side : "");
      const key = AXIS[base] ? `${child.id}.${AXIS[base]}` : null, lm = key ? rig.limitOf(key, pose) : null, val = key ? pose.v[key] || 0 : 0;
      if (lm && (val > lm.L[1] + 0.5 || val < lm.L[0] - 0.5)) { add("flexion excessive", joint, "engine"); continue; }
      const H = rig.H[child.i], cx = (m.out[2 * a] + m.out[2 * b] + m.out[2 * c]) / 3, cy = (m.out[2 * a + 1] + m.out[2 * b + 1] + m.out[2 * c + 1]) / 3;
      const r = child.vert ? 40 : ({ femur: 100, tibia: 55, talus: 22, toes: 18, humerus: 45, ulna: 38, hand: 20, scap: 45, skull: 28 }[base] || 40);
      if (Math.hypot(cx - H[0], cy - H[1]) > 1.6 * r) { add("pivot", joint, "engine"); continue; }
      add("skinning (pli intérieur de zone souple)", joint, "engine");
    }
  }
  out.overlap = shoulderCoverage(rig, ch); if (out.overlap.covered < 0.6) { out.causes["ressource : bras trop court à l'épaule"] = 1; out.resource++; }
  return out;
}

/* point dans un triangle (barycentrique) */
function inTri(px, py, P, a, b, c) {
  const d = area(P, a, b, c); if (d === 0) return false;
  const s = ((P[2 * b] - px) * (P[2 * c + 1] - py) - (P[2 * c] - px) * (P[2 * b + 1] - py)) / d, t = ((P[2 * c] - px) * (P[2 * a + 1] - py) - (P[2 * a] - px) * (P[2 * c + 1] - py)) / d;
  return s >= 0 && t >= 0 && s + t <= 1;
}
/* Chevauchement épaule : sommets du bras proche influencés par l'omoplate (racine du bras),
 * part couverte par le tronc posé. Mesure du côté ressource (le sprite du bras doit déborder). */
export function shoulderCoverage(rig, ch) {
  const arm = ch.meshes.armN, body = ch.meshes.bodyN, sc = rig.idx[`scap_${rig.V.near}`], torso = ch.layers.find((l) => l.name === "tronc et tête");
  const pts = []; for (let v = 0; v < arm.nv; v++) for (let k = 0; k < arm.W.maxInf; k++) if (arm.W.bi[v * arm.W.maxInf + k] === sc && arm.W.bw[v * arm.W.maxInf + k] > 0.5) { pts.push([arm.out[2 * v], arm.out[2 * v + 1]]); break; }
  if (!pts.length || !torso) return { points: 0, covered: 1 };
  // grille d'accélération sur les triangles du tronc
  const G = 24, cells = new Map(), I = torso.idx, P = body.out;
  for (let i = 0; i < I.length; i += 3) { const xs = [P[2 * I[i]], P[2 * I[i + 1]], P[2 * I[i + 2]]], ys = [P[2 * I[i] + 1], P[2 * I[i + 1] + 1], P[2 * I[i + 2] + 1]];
    for (let gx = Math.floor(Math.min(...xs) / G); gx <= Math.floor(Math.max(...xs) / G); gx++) for (let gy = Math.floor(Math.min(...ys) / G); gy <= Math.floor(Math.max(...ys) / G); gy++) { const k = gx * 100000 + gy; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); } }
  let inn = 0; for (const [x, y] of pts) { const lst = cells.get(Math.floor(x / G) * 100000 + Math.floor(y / G)) || []; if (lst.some((i) => inTri(x, y, P, I[i], I[i + 1], I[i + 2]))) inn++; }
  return { points: pts.length, covered: +(inn / pts.length).toFixed(3) };
}
