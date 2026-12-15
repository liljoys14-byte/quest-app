// Balayage des TRIANGLES RETOURNÉS selon les angles articulaires (exigence de Kenny, 15/12).
// Pour chaque articulation : nombre de triangles retournés à chaque angle, ORIGINE probable
// (géométrie, rigide, flexion excessive, pivot, poids, skinning) et côté moteur / ressource,
// chevauchement à l'épaule. Régression : comparaison avec tests/flip_baseline.json (échec si un
// compte dépasse la référence de plus de 10 % + 5 triangles).
// Usage : node tests/flip_sweep.mjs [--write-baseline]   (alpha des sprites : tests/fixtures/*.bin.gz)
import fs from "fs"; import zlib from "zlib"; import path from "path"; import { fileURLToPath } from "url";
import { VIEW } from "../src/view_garcon_profil.js";
import { Rig, neutralPose } from "../src/rig.js";
import { buildCharacter } from "../src/character.js";
import { setParam, CLIPS, evalClip, TESTS, poseFrom } from "../src/anim.js";
import { diagnoseFlips } from "../src/diagnose.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const alpha = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(`${here}/fixtures/alpha_${k}.bin.gz`)));
const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, { alpha: { body: alpha("body"), arm: alpha("arm") }, correctives: { corr_S03a: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03a.json`)), corr_S03b: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03b.json`)), corr_S03a_tronc: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03a_tronc.json`)), corr_S03b_tronc: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03b_tronc.json`)), corr_S08: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S08.json`)) } });
const SWEEPS = {
  "genou (tibia_l.flex)": ["tibia_l.flex", 0, 150, 10], "hanche (femur_l.flex)": ["femur_l.flex", -30, 140, 10], "cheville (talus_l.flex)": ["talus_l.flex", -50, 45, 5],
  "orteils (toes_l.ext)": ["toes_l.ext", -40, 70, 10], "coude (ulna_l.flex)": ["ulna_l.flex", 0, 150, 10], "épaule (arm_l.elev)": ["arm_l.elev", -60, 180, 10],
  "poignet (hand_l.dev)": ["hand_l.dev", -30, 20, 5], "colonne lombaire (spine.lumbar)": ["spine.lumbar", -40, 60, 10], "cou (spine.cervical)": ["spine.cervical", -50, 50, 10],
};
const res = { sweeps: {}, poses: {} };
for (const [name, [key, a, b, st]] of Object.entries(SWEEPS)) {
  res.sweeps[name] = [];
  for (let v = a; v <= b + 1e-9; v += st) { const p = neutralPose(); setParam(p, key, v); rig.solve(p); ch.skinAll(); const d = diagnoseFlips(rig, ch, p);
    res.sweeps[name].push({ angle: v, flipped: d.total, causes: d.causes, epaule_couverte: d.overlap.covered }); }
}
for (const [k, c] of Object.entries(CLIPS)) for (const t of [0, 0.25, 0.5, 0.75].map((u) => u * c.dur)) { const p = evalClip(c, t, rig); ch.skinAll(); const d = diagnoseFlips(rig, ch, p); res.poses[`${k}@${t.toFixed(2)}`] = { flipped: d.total, causes: d.causes, epaule_couverte: d.overlap.covered }; }
for (const [k, T] of Object.entries(TESTS)) { const p = poseFrom(T.fn ? T.fn(rig) : T.p); rig.solve(p); ch.skinAll(); const d = diagnoseFlips(rig, ch, p); res.poses[`test:${k}`] = { flipped: d.total, causes: d.causes, epaule_couverte: d.overlap.covered }; }
// tableau lisible
for (const [n, rows] of Object.entries(res.sweeps)) console.log(n.padEnd(34), rows.map((r) => `${r.angle}:${r.flipped}`).join(" "));
const totals = {}; for (const r of [...Object.values(res.sweeps).flat(), ...Object.values(res.poses)]) for (const [c, n] of Object.entries(r.causes)) totals[c] = (totals[c] || 0) + n;
console.log("Origines (cumul de tous les balayages et poses) :", JSON.stringify(totals));
const minCov = Math.min(...Object.values(res.sweeps).flat().map((r) => r.epaule_couverte), ...Object.values(res.poses).map((r) => r.epaule_couverte));
console.log("Chevauchement épaule (part de la racine du bras couverte par le tronc), minimum :", minCov);
res.totals = totals; res.minShoulderCover = minCov;
fs.writeFileSync(`${here}/flip_results.json`, JSON.stringify(res, null, 1));
const BL = `${here}/flip_baseline.json`;
if (process.argv.includes("--write-baseline")) { fs.writeFileSync(BL, JSON.stringify(res, null, 1)); console.log("référence écrite"); process.exit(0); }
if (!fs.existsSync(BL)) { console.log("pas de référence : lancer avec --write-baseline"); process.exit(0); }
const base = JSON.parse(fs.readFileSync(BL)); let fail = 0;
const cmp = (label, now, ref) => { if (now > ref * 1.1 + 5) { console.log(`RÉGRESSION ${label} : ${now} triangles retournés (référence ${ref})`); fail++; } };
for (const [n, rows] of Object.entries(res.sweeps)) rows.forEach((r, i) => base.sweeps[n]?.[i] && cmp(`${n} à ${r.angle}°`, r.flipped, base.sweeps[n][i].flipped));
for (const [k, r] of Object.entries(res.poses)) base.poses[k] && cmp(k, r.flipped, base.poses[k].flipped);
if (res.minShoulderCover < base.minShoulderCover - 0.05) { console.log(`RÉGRESSION chevauchement épaule : ${res.minShoulderCover} (référence ${base.minShoulderCover})`); fail++; }
console.log(fail ? `${fail} régression(s)` : "Aucune régression des triangles retournés ni du chevauchement");
process.exit(fail ? 1 : 0);
