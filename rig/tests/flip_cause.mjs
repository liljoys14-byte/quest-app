// CAUSE RÉELLE des triangles retournés (Kenny, 15/12) : on fait varier UN facteur à la fois et on mesure
// l'angle d'apparition du premier triangle retourné, pour genou, hanche, épaule, coude.
// Facteurs : topologie (pas de la grille), distribution des poids (profil de la zone : lisse / linéaire),
// rayons des zones souples, pivots (décalage de l'articulation), transformations combinées.
// Prédiction théorique (rotation mélangée autour du pivot) : pour un point à la distance latérale ℓ de
// l'articulation, le jacobien vaut 1 − ℓ·dφ/ds ; il s'annule (pli) quand ℓ·θ·max w'(s) ≥ 1, soit
// θ_pli = 1 / (ℓmax · max w') = r / (0,75 · ℓmax) pour un profil lisse (smoothstep), r / (0,5 · ℓmax) en linéaire.
import fs from "fs"; import zlib from "zlib"; import path from "path"; import { fileURLToPath } from "url";
import { VIEW as V0 } from "../src/view_garcon_profil.js";
import { Rig, neutralPose } from "../src/rig.js";
import { buildCharacter } from "../src/character.js";
import { setParam } from "../src/anim.js";
import { meshQuality, resolveCut } from "../src/skin.js";
import * as SK from "../src/skin.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const alpha = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(`${here}/fixtures/alpha_${k}.bin.gz`)));
const AL = { alpha: { body: alpha("body"), arm: alpha("arm") } };
const clone = (o) => JSON.parse(JSON.stringify(o));
const JOINTS = { genou: ["tibia_l.flex", "knee", "bodyN", 0, 150], hanche: ["femur_l.flex", "hip", "bodyN", 0, 140], coude: ["ulna_l.flex", "elbow", "armN", 0, 150], epaule: ["arm_l.elev", "shoulder", "armN", 0, 180] };
function onset(view, joint, step = 6, extra = null) {
  const [key, , , a, b] = JOINTS[joint]; const rig = new Rig(view), ch = buildCharacter(view, rig, AL, step);
  for (let v = a; v <= b; v += 5) { const p = neutralPose(); if (extra) for (const [k, x] of Object.entries(extra)) setParam(p, k, x); setParam(p, key, v); rig.solve(p); ch.skinAll();
    let f = 0; for (const l of ch.layers) if (!l.provisional) f += meshQuality(l.mesh, l.idx).flipped; if (f > 0) return v; }
  return ">" + b;
}
/* demi-largeur ℓmax du membre au niveau de la coupe : distance max, le long de la ligne de coupe, entre
 * le pivot et un pixel opaque de la texture situé dans la zone souple (|s| < r) */
function lmax(view, joint) {
  const [, cut, mesh] = JOINTS[joint], c = resolveCut(view, view.cuts[cut], "l"), A = AL.alpha[mesh === "armN" ? "arm" : "body"], [W, H] = view.size;
  let m = 0; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { if (A[y * W + x] < 128) continue; const dx = x - c.p[0], dy = y - c.p[1], s = dx * c.n[0] + dy * c.n[1]; if (Math.abs(s) > c.r) continue; const l = Math.abs(-dx * c.n[1] + dy * c.n[0]); if (l < 140) m = Math.max(m, l); }
  return { r: c.r, l: m };
}
const rows = []; const pr = (...a) => { console.log(...a); rows.push(a.join(" ")); };
for (const j of Object.keys(JOINTS)) {
  const { r, l } = lmax(V0, j), pred = (1 / (0.75 * l / r)) * 180 / Math.PI;
  pr(`\n== ${j} : rayon ${r.toFixed(0)} px, demi-largeur ℓmax ${l.toFixed(0)} px → pli prédit à ${pred.toFixed(0)}° (rotation relative de l'os)`);
  pr(`  base (pas 6 px)                : ${onset(V0, j)}°`);
  pr(`  TOPOLOGIE pas 4 px             : ${onset(V0, j, 4)}°   | pas 9 px : ${onset(V0, j, 9)}°`);
  for (const k of [1.5, 2]) { const v = clone(V0); v.radiusScale = k; pr(`  RAYON ×${k}                      : ${onset(v, j)}°`); }
  { const v = clone(V0), J = JOINTS[j][1], key = { knee: "KNEE", hip: "HIP", elbow: "ELB", shoulder: "SH" }[J];
    for (const d of [-10, 10]) { const w = clone(V0); w.J[key] = [V0.J[key][0] + d, V0.J[key][1]]; w.cuts[J].p = [V0.cuts[J].p[0] + d, V0.cuts[J].p[1]]; pr(`  PIVOT décalé de ${d > 0 ? "+" : ""}${d} px en x          : ${onset(w, j)}°`); } }
}
pr(`\n== TRANSFORMATIONS COMBINÉES`);
pr(`  genou seul : ${onset(V0, "genou")}° | genou avec hanche à 60° : ${onset(V0, "genou", 6, { "femur_l.flex": 60 })}° | avec hanche à 100° : ${onset(V0, "genou", 6, { "femur_l.flex": 100 })}°`);
pr(`  épaule seule : ${onset(V0, "epaule")}° | épaule avec coude à 90° : ${onset(V0, "epaule", 6, { "ulna_l.flex": 90 })}°`);
fs.writeFileSync(`${here}/flip_cause_results.txt`, rows.join("\n"));
