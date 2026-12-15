// Données d'un correctif GRAPHIQUE DE VÊTEMENT dessiné sur le rendu du rig dans une pose donnée (toile 1086×1448) :
// uv2 = position du sommet de la TENUE dans cette pose (le dessin est lu là où le tissu se trouvait), masque = sommets de la tenue.
// Aucune géométrie. Usage : node tools/build_garment_corrective.mjs '<pose JSON>' <id équipement> <maillage> sortie.json
import fs from "fs"; import zlib from "zlib"; import path from "path"; import { fileURLToPath } from "url";
import { VIEW } from "../src/view_garcon_profil.js"; import { Rig } from "../src/rig.js"; import { buildCharacter } from "../src/character.js"; import { poseFrom } from "../src/anim.js";
const here = path.dirname(fileURLToPath(import.meta.url)), al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(`${here}/../tests/fixtures/alpha_${k}.bin.gz`)));
const [pose, eid, mesh, out] = process.argv.slice(2), C = {}; for (const [k, c] of Object.entries(VIEW.correctives)) if (c.json && fs.existsSync(`${here}/../${c.json}`) && k !== path.basename(out, ".json")) C[k] = JSON.parse(fs.readFileSync(`${here}/../${c.json}`));
const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, { alpha: { body: al("body"), arm: al("arm") }, correctives: C }); rig.solve(poseFrom(JSON.parse(pose))); ch.skinAll();
const em = ch.equipMeshes.find((e) => e.equip.id === eid && e.base === ch.meshes[mesh]), W = 1086, H = 1448, uv2 = new Array(2 * em.nv).fill(0), mask = new Array(em.nv).fill(0);
for (const v of em.verts) { uv2[2 * v] = +(em.out[2 * v] / W).toFixed(5); uv2[2 * v + 1] = +(em.out[2 * v + 1] / H).toFixed(5); mask[v] = 1; }
fs.writeFileSync(out, JSON.stringify({ ressource: path.basename(out, ".json"), equipement: eid, maillage: mesh, pose: JSON.parse(pose), identite: true, uv2, delta: [], mask })); console.log("ok", em.verts.length, "sommets de la tenue");
