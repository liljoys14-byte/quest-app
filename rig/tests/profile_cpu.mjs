// Profil du coût CPU par image (Kenny, 15/12 10h57, point 5) : décompose updateWeights / skin, nombre de
// sommets recalculés, coût par sommet. Usage : node tests/profile_cpu.mjs [--frames N]
import fs from "fs"; import zlib from "zlib"; import path from "path"; import { fileURLToPath } from "url";
import { VIEW } from "../src/view_garcon_profil.js";
import { Rig } from "../src/rig.js";
import { buildCharacter } from "../src/character.js";
import { CLIPS, evalClip } from "../src/anim.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(`${here}/fixtures/alpha_${k}.bin.gz`)));
const AL = { alpha: { body: al("body"), arm: al("arm") }, correctives: { corr_S03a: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03a.json`)), corr_S03b: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03b.json`)), corr_S03a_tronc: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03a_tronc.json`)), corr_S03b_tronc: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S03b_tronc.json`)), corr_S08: JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/corr_S08.json`)) } };
const N = 120, out = {};
for (const mode of ["avant", "apres"]) {
  const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, AL); ch.softInner = mode === "apres";
  const meshes = Object.values(ch.meshes); let tSolve = 0, tW = 0, tS = 0, nf = 0, verts = 0, refills = 0; const per = [];
  for (let rep = 0; rep < 3; rep++) for (const c of Object.values(CLIPS)) for (let i = 0; i < N; i++) {
    const t0 = performance.now(); evalClip(c, (i / N) * c.dur, rig); const t1 = performance.now();
    const v0 = ch.refilledVerts || 0, r0 = ch.refills; ch.updateWeights(); const t2 = performance.now();
    for (const m of meshes) { /* skin seul */ }
    for (const m of meshes) (await import("../src/skin.js")).skin(m.rest, m.nv, m.W, rig.T, m.out);
    const t3 = performance.now();
    if (rep > 0) { tSolve += t1 - t0; tW += t2 - t1; tS += t3 - t2; nf++; verts += (ch.refilledVerts || 0) - v0; refills += ch.refills - r0; per.push(t3 - t0); }
  }
  per.sort((a, b) => a - b);
  out[mode] = { images: nf, solve_ms: +(tSolve / nf).toFixed(3), poids_ms: +(tW / nf).toFixed(3), peau_ms: +(tS / nf).toFixed(3),
    total_median_ms: +per[per.length >> 1].toFixed(3), total_p95_ms: +per[Math.floor(per.length * 0.95)].toFixed(3),
    sommets_recalcules_par_image: Math.round(verts / nf), recalculs_par_image: +(refills / nf).toFixed(2),
    cout_par_sommet_us: verts ? +((tW / verts) * 1000).toFixed(2) : 0, sommets_total: meshes.reduce((a, m) => a + m.nv, 0) };
}
console.log(JSON.stringify(out, null, 1));
