// Continuité des correctifs (Kenny, 15/12 10h57, point 3) : balayage par pas de 1°. On mesure la DIFFÉRENCE
// SECONDE de chaque sommet, |x(θ+1) − 2x(θ) + x(θ−1)| : le mouvement rigide régulier y vaut presque 0, un correctif
// mal raccordé (saut, cassure de pente) y fait un pic. Sortie : pire saut par articulation, avec et sans correctifs.
import fs from "fs"; import zlib from "zlib"; import path from "path"; import { fileURLToPath } from "url";
import { VIEW } from "../src/view_garcon_profil.js";
import { Rig } from "../src/rig.js";
import { buildCharacter } from "../src/character.js";
import { poseFrom } from "../src/anim.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(`${here}/fixtures/alpha_${k}.bin.gz`)));
const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, { alpha: { body: al("body"), arm: al("arm") }, correctives: { corr_S03a: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03a.json`)), corr_S03b: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03b.json`)), corr_S03a_tronc: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03a_tronc.json`)), corr_S03b_tronc: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03b_tronc.json`)), corr_S08: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S08.json`)) } });
const SW = { "épaule 0→180": (v) => ({ "arm_l.elev": v }), "coude 0→150 (bras à 90°)": (v) => ({ "arm_l.elev": 90, "ulna_l.flex": Math.min(v, 150) }), "genou 0→150 (hanche 90°)": (v) => ({ "femur_l.flex": 90, "tibia_l.flex": Math.min(v, 150) }) };
const res = {};
for (const on of [false, true]) { ch.softInner = on; ch.setCorrectives(on);
  for (const [n, f] of Object.entries(SW)) { let prev = null, worst = 0, at = 0; const steps = [];
    let pp = null;
    for (let v = 0; v <= (n.startsWith("épaule") ? 180 : 150); v++) { rig.solve(poseFrom(f(v))); ch.skinAll(); const cur = Object.values(ch.meshes).filter((m) => m.side === "l").map((m) => m.out.slice());
      if (prev && pp) { let mj = 0; cur.forEach((o, i) => { for (let q = 0; q < o.length; q += 2) mj = Math.max(mj, Math.hypot(o[q] - 2 * prev[i][q] + pp[i][q], o[q + 1] - 2 * prev[i][q + 1] + pp[i][q + 1])); }); steps.push(mj); if (mj > worst) { worst = mj; at = v - 1; } } pp = prev; prev = cur; }
    const med = [...steps].sort((a, b) => a - b)[steps.length >> 1];
    res[`${n} ${on ? "après" : "avant"}`] = { pire_acceleration_px: +worst.toFixed(2), a_deg: at, mediane_px: +med.toFixed(2), rapport_pire_mediane: +(worst / med).toFixed(1) }; } }
console.log(JSON.stringify(res, null, 1)); fs.writeFileSync(`${here}/continuity_results.json`, JSON.stringify(res, null, 1));
