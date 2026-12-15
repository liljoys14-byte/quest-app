// Exporte le maillage déformé (positions, uv, triangles par couche, poids dominant) pour une pose donnée,
// afin de le rastériser hors navigateur (outils de correctifs : tools/fit_sprite_corrective.py).
// Usage : node tests/dump_mesh.mjs '{"arm_l.elev":90}' sortie.json [sans_correctifs]
import fs from "fs"; import zlib from "zlib"; import path from "path"; import { fileURLToPath } from "url";
import { VIEW } from "../src/view_garcon_profil.js";
import { Rig } from "../src/rig.js";
import { buildCharacter } from "../src/character.js";
import { poseFrom } from "../src/anim.js";
import { vertAngle } from "../src/correctives.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(`${here}/fixtures/alpha_${k}.bin.gz`)));
const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, { alpha: { body: al("body"), arm: al("arm") }, correctives: Object.fromEntries(Object.entries(VIEW.correctives).filter(([, c]) => c.json).map(([k, c]) => [k, JSON.parse(fs.readFileSync(`${here}/../${c.json}`))])) });
if (process.argv[4]) ch.setCorrectives(false);
rig.solve(poseFrom(JSON.parse(process.argv[2] || "{}"))); ch.skinAll();
const ms = Object.entries(ch.meshes), id = new Map(ms.map(([k, m], i) => [m, k]));
const out = { meshes: Object.fromEntries(ms.map(([k, m]) => [k, { tex: m.tex, side: m.side, out: Array.from(m.out, (x) => +x.toFixed(2)), rest: Array.from(m.rest), uv: Array.from(m.uv), ang: Array.from({ length: m.nv }, (_, v) => +vertAngle(rig, m, v).toFixed(4)), dom: Array.from({ length: m.nv }, (_, v) => rig.bones[m.W.bi[v * m.W.maxInf]].id) }])),
  layers: ch.layers.map((l) => ({ name: l.name, mesh: id.get(l.mesh), idx: Array.from(l.idx), tint: l.tint, provisional: !!l.provisional })),
  bones: Object.fromEntries(rig.bones.map((b, i) => [b.id, { H: rig.H[i], phi: rig.phi[i], head0: b.head }])) };
fs.writeFileSync(process.argv[3], JSON.stringify(out)); console.log("ok", Object.keys(out.meshes).map((k) => k + ":" + out.meshes[k].out.length / 2).join(" "));
