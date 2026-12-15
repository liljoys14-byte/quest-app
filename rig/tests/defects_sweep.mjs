// Classement des défauts du maillage (inversions visibles / chevauchements voulus / intersections / trous)
// sur les poses demandées par Kenny (15/12 10h57). Usage : node tests/defects_sweep.mjs [etiquette]
import fs from "fs"; import zlib from "zlib"; import path from "path"; import { fileURLToPath } from "url";
import { VIEW } from "../src/view_garcon_profil.js";
import { Rig } from "../src/rig.js";
import { buildCharacter } from "../src/character.js";
import { poseFrom, CLIPS, evalClip, TESTS } from "../src/anim.js";
import { classifyDefects } from "../src/defects.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(`${here}/fixtures/alpha_${k}.bin.gz`)));
export const POSES = {
  "épaule 90": { "arm_l.elev": 90 }, "épaule 120": { "arm_l.elev": 120 }, "épaule 170": { "arm_l.elev": 170 },
  "coude 90": { "arm_l.elev": 90, "ulna_l.flex": 90 }, "coude 130": { "arm_l.elev": 90, "ulna_l.flex": 130 }, "coude 150": { "arm_l.elev": 90, "ulna_l.flex": 150 },
  "genou 60": { "femur_l.flex": 90, "tibia_l.flex": 60 }, "genou 150": { "femur_l.flex": 90, "tibia_l.flex": 150 }, "genou 90": { "femur_l.flex": 90, "tibia_l.flex": 90 }, "genou 120": { "femur_l.flex": 90, "tibia_l.flex": 120 }, "genou 140": { "femur_l.flex": 90, "tibia_l.flex": 140 },
  "combiné bras": { "arm_l.elev": 120, "ulna_l.flex": 130, "hand_l.dev": -20 }, "combiné jambe": { "femur_l.flex": 120, "tibia_l.flex": 140, "talus_l.flex": 30 },
};
const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, { alpha: { body: al("body"), arm: al("arm") }, correctives: Object.fromEntries(Object.entries(VIEW.correctives).filter(([, c]) => c.json).map(([k, c]) => [k, JSON.parse(fs.readFileSync(`${here}/../${c.json}`))])) }), out = {};
const run = (setup) => { const o = {}; for (const mode of ["avant", "apres"]) { ch.softInner = mode === "apres"; if (ch.setCorrectives) ch.setCorrectives(mode === "apres"); setup(); ch.skinAll(); const J = ["tibia_l", "ulna_l", "humerus_l", "femur_l"].map((b) => [...rig.H[rig.idx[b]], 60]); o[mode] = classifyDefects(ch, { joints: J }); } return o; };
for (const [n, p] of Object.entries(POSES)) out[n] = run(() => rig.solve(poseFrom(p)));
out["squat profond"] = run(() => evalClip(CLIPS.squat, 2.1, rig));
out["fente"] = run(() => rig.solve(poseFrom(TESTS.fente.p)));
for (const t of [0.25, 0.5, 0.75]) out[`course ${t}`] = run(() => evalClip(CLIPS.run, t * CLIPS.run.dur, rig));
out["coup de pied"] = run(() => evalClip(CLIPS.kick, 0.5 * CLIPS.kick.dur, rig));
out["pompe basse"] = run(() => { const T = TESTS.pompe; rig.solve(poseFrom(T.fn ? T.fn(rig) : T.p)); });
const tag = process.argv[2] || "courant"; fs.writeFileSync(`${here}/defects_${tag}.json`, JSON.stringify(out, null, 1));
const f = (r) => `inv.vis ${String(r.inversion_problematique).padStart(3)} (${String(r.pixels_inversion_visibles).padStart(5)} px) | voulu ${String(r.chevauchement_voulu).padStart(3)} | inters ${String(r.intersection_indesirable_px).padStart(5)} px | trous pli ${r.trous_pli} (${r.trous_pli_px} px) | espaces fermés ${r.trous}`;
for (const [n, o] of Object.entries(out)) console.log(n.padEnd(15), "AVANT", f(o.avant), "\n" + "".padEnd(15), "APRÈS", f(o.apres));
