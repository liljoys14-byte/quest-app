// Diagnostic de la régression de la course (Kenny, 15/12 12h03) : par image du clip, triangles retournés
// avec tous les correctifs, puis en coupant un correctif à la fois ; localisation des triangles retournés.
import fs from "fs"; import zlib from "zlib"; import path from "path"; import { fileURLToPath } from "url";
import { VIEW } from "../src/view_garcon_profil.js";
import { Rig } from "../src/rig.js";
import { buildCharacter } from "../src/character.js";
import { CLIPS, evalClip } from "../src/anim.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(`${here}/fixtures/alpha_${k}.bin.gz`)));
const cj = (n) => JSON.parse(fs.readFileSync(`${here}/../assets/garcon_profil/${n}.json`));
const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, { alpha: { body: al("body"), arm: al("arm") }, correctives: Object.fromEntries(["corr_S03a", "corr_S03b", "corr_S03a_tronc", "corr_S03b_tronc", "corr_S08"].map((n) => [n, cj(n)])) });
const area = (P, a, b, c) => (P[2 * b] - P[2 * a]) * (P[2 * c + 1] - P[2 * a + 1]) - (P[2 * c] - P[2 * a]) * (P[2 * b + 1] - P[2 * a + 1]);
const flips = () => { const L = []; for (const l of ch.layers) { if (l.provisional) continue; const m = l.mesh, I = l.idx; for (let i = 0; i < I.length; i += 3) { const r = area(m.rest, I[i], I[i + 1], I[i + 2]), o = area(m.out, I[i], I[i + 1], I[i + 2]); if (r && o / r < 0) L.push({ layer: l.name, x: (m.rest[2 * I[i]] + m.rest[2 * I[i + 1]] + m.rest[2 * I[i + 2]]) / 3, y: (m.rest[2 * I[i + 1] + 1] + m.rest[2 * I[i] + 1] + m.rest[2 * I[i + 2] + 1]) / 3 }); } } return L; };
const clip = process.argv[2] || "run", c = CLIPS[clip], N = 60;
const names = ch.corr.list.map((x) => x.def.nom).filter((v, i, a) => a.indexOf(v) === i);
const cfgs = { tous: [], aucun: names, ...Object.fromEntries(names.map((n) => ["sans " + n.split(" (")[0], [n]])) };
const tab = {};
for (const [cn, off] of Object.entries(cfgs)) { for (const x of ch.corr.list) x.off = off.includes(x.def.nom); tab[cn] = [];
  for (let i = 0; i < N; i++) { evalClip(c, (i / N) * c.dur, rig); ch.skinAll(); const F = flips(); tab[cn].push(F.length);
    if (cn === "tous" && F.length) { const g = {}; for (const f of F) { const k = `${f.layer} x${Math.round(f.x / 40) * 40} y${Math.round(f.y / 40) * 40}`; g[k] = (g[k] || 0) + 1; } console.log(`image ${i}`, JSON.stringify(ch.corr.stats["genou S08 (rotule, creux poplité, mollet/cuisse)"]), JSON.stringify(g)); } } }
for (const [cn, t] of Object.entries(tab)) console.log(cn.padEnd(22), "max", Math.max(...t), "|", t.join(" "));
