// Balayage AVANT / APRÈS de la zone souple asymétrique (Kenny, 15/12 10h45).
// Mesures par pose : triangles retournés, triangles dégénérés (aire < 5 % de l'aire de repos), volume
// apparent (aire déformée / aire de repos, couches proches), étirement maximal, temps CPU (poids + peau).
// Cas : chaque articulation seule, plusieurs articulations simultanées, transition FK↔IK, animations complètes.
// « avant » = rayon fixe (softInner désactivé), « après » = rayon intérieur adaptatif (SOFT.mode).
// Usage : node tests/deform_sweep.mjs   → tests/deform_results.json + tableau
import fs from "fs"; import zlib from "zlib"; import path from "path"; import { fileURLToPath } from "url";
import { VIEW } from "../src/view_garcon_profil.js";
import { Rig, neutralPose } from "../src/rig.js";
import { buildCharacter } from "../src/character.js";
import { setParam, CLIPS, evalClip } from "../src/anim.js";
import { SOFT } from "../src/skin.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(`${here}/fixtures/alpha_${k}.bin.gz`)));
const AL = { alpha: { body: al("body"), arm: al("arm") }, correctives: { corr_S03a: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03a.json`)), corr_S03b: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03b.json`)), corr_S03a_tronc: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03a_tronc.json`)), corr_S03b_tronc: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03b_tronc.json`)), corr_S08: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S08.json`)) } };
const area = (P, a, b, c) => (P[2 * b] - P[2 * a]) * (P[2 * c + 1] - P[2 * a + 1]) - (P[2 * c] - P[2 * a]) * (P[2 * b + 1] - P[2 * a + 1]);
function measure(ch) {
  let flipped = 0, degen = 0, n = 0, A0 = 0, A1 = 0, maxS = 1;
  for (const l of ch.layers) { if (l.provisional) continue; const m = l.mesh, I = l.idx;
    for (let i = 0; i < I.length; i += 3) { const r = area(m.rest, I[i], I[i + 1], I[i + 2]), o = area(m.out, I[i], I[i + 1], I[i + 2]); if (r === 0) continue; n++; const q = o / r;
      if (q < 0) flipped++; else if (q < 0.05) degen++; A0 += Math.abs(r); A1 += o; if (q > maxS) maxS = q; } }
  return { flipped, degen, volume: +(A1 / A0).toFixed(4), stretch: +maxS.toFixed(2) };
}
const SW = { "genou": ["tibia_l.flex", 0, 150], "hanche": ["femur_l.flex", -30, 140], "cheville": ["talus_l.flex", -50, 45], "orteils": ["toes_l.ext", -40, 70], "coude": ["ulna_l.flex", 0, 150], "épaule": ["arm_l.elev", -60, 180], "poignet": ["hand_l.dev", -30, 20], "lombaire": ["spine.lumbar", -40, 60], "cou": ["spine.cervical", -50, 50] };
const COMBO = { "hanche 100 + genou 120": { "femur_l.flex": 100, "tibia_l.flex": 120 }, "hanche 120 + genou 140 + cheville 30": { "femur_l.flex": 120, "tibia_l.flex": 140, "talus_l.flex": 30 },
  "épaule 120 + coude 120": { "arm_l.elev": 120, "ulna_l.flex": 120 }, "épaule 90 + coude 150 + poignet -30": { "arm_l.elev": 90, "ulna_l.flex": 150, "hand_l.dev": -30 }, "lombaire 40 + hanche 90": { "spine.lumbar": 40, "femur_l.flex": 90 } };
const res = {};
for (const mode of ["avant", "apres"]) {
  const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, AL); ch.softInner = mode === "apres"; ch.setCorrectives(mode === "apres"); const R = (res[mode] = { sweeps: {}, combos: {}, clips: {}, fkik: null, perf: null });
  for (const [j, [k, a, b]] of Object.entries(SW)) { R.sweeps[j] = []; for (let v = a; v <= b; v += 10) { const p = neutralPose(); setParam(p, k, v); rig.solve(p); ch.skinAll(); R.sweeps[j].push({ angle: v, ...measure(ch) }); } }
  for (const [n, o] of Object.entries(COMBO)) { const p = neutralPose(); for (const [k, v] of Object.entries(o)) setParam(p, k, v); rig.solve(p); ch.skinAll(); R.combos[n] = measure(ch); }
  // transition FK → IK (pied planté, bassin abaissé de 0 à 250 px, poids IK 0 → 1) : pas de saut de sommet
  { let maxJump = 0, prev = null, worst = { flipped: 0 }; for (let i = 0; i <= 40; i++) { const u = i / 40, p = neutralPose(); p.root.y = 250 * u; p.root.x = 60 * u; p.ctl.ik.foot_l.on = true; p.ctl.ik.foot_l.w = u; rig.solve(p); ch.skinAll();
      const o = ch.meshes.bodyN.out; if (prev) { let mj = 0; for (let q = 0; q < o.length; q += 2) mj = Math.max(mj, Math.hypot(o[q] - prev[q], o[q + 1] - prev[q + 1])); maxJump = Math.max(maxJump, mj); } prev = o.slice(); const m = measure(ch); if (m.flipped > worst.flipped) worst = m; }
    R.fkik = { maxVertexJumpPx: +maxJump.toFixed(2), worst }; }
  // animations complètes + temps CPU
  let tw = 0, nf = 0;
  for (const [k, c] of Object.entries(CLIPS)) { let flipped = 0, degen = 0, vmin = 9, vmax = 0, smax = 1; for (let i = 0; i < 60; i++) { const p = evalClip(c, (i / 60) * c.dur, rig); const t0 = performance.now(); ch.skinAll(); tw += performance.now() - t0; nf++; const m = measure(ch);
      flipped = Math.max(flipped, m.flipped); degen = Math.max(degen, m.degen); vmin = Math.min(vmin, m.volume); vmax = Math.max(vmax, m.volume); smax = Math.max(smax, m.stretch); }
    R.clips[k] = { maxFlipped: flipped, maxDegen: degen, volume: [vmin, vmax], maxStretch: smax }; }
  R.perf = { msParImage_poidsEtPeau: +(tw / nf).toFixed(3), recalculsDePoids: ch.refills };
}
fs.writeFileSync(`${here}/deform_results.json`, JSON.stringify(res, null, 1));
const fmt = (r) => `${r.flipped}r/${r.degen}d v${r.volume} ×${r.stretch}`;
for (const j of Object.keys(SW)) { const A = res.avant.sweeps[j], B = res.apres.sweeps[j]; const sA = A.reduce((s, r) => s + r.flipped, 0), sB = B.reduce((s, r) => s + r.flipped, 0);
  const fA = A.find((r) => r.flipped)?.angle ?? "—", fB = B.find((r) => r.flipped)?.angle ?? "—";
  console.log(`${j.padEnd(10)} retournés : avant dès ${fA}° (cumul ${sA}) → après dès ${fB}° (cumul ${sB}) ; dégénérés ${A.reduce((s, r) => s + r.degen, 0)} → ${B.reduce((s, r) => s + r.degen, 0)} ; volume [${Math.min(...A.map((r) => r.volume))}, ${Math.max(...A.map((r) => r.volume))}] → [${Math.min(...B.map((r) => r.volume))}, ${Math.max(...B.map((r) => r.volume))}] ; étirement max ${Math.max(...A.map((r) => r.stretch))} → ${Math.max(...B.map((r) => r.stretch))}`); }
for (const n of Object.keys(COMBO)) console.log(`COMBINÉ ${n} : ${fmt(res.avant.combos[n])} → ${fmt(res.apres.combos[n])}`);
console.log(`FK→IK : saut max d'un sommet par pas ${res.avant.fkik.maxVertexJumpPx} → ${res.apres.fkik.maxVertexJumpPx} px ; retournés max ${res.avant.fkik.worst.flipped} → ${res.apres.fkik.worst.flipped}`);
for (const k of Object.keys(CLIPS)) console.log(`ANIM ${k} : retournés max ${res.avant.clips[k].maxFlipped} → ${res.apres.clips[k].maxFlipped} ; dégénérés ${res.avant.clips[k].maxDegen} → ${res.apres.clips[k].maxDegen} ; volume ${res.avant.clips[k].volume} → ${res.apres.clips[k].volume} ; étirement ${res.avant.clips[k].maxStretch} → ${res.apres.clips[k].maxStretch}`);
console.log(`PERF (Node, PC) : ${res.avant.perf.msParImage_poidsEtPeau} → ${res.apres.perf.msParImage_poidsEtPeau} ms/image (poids + peau) ; recalculs de poids ${res.apres.perf.recalculsDePoids}`);
