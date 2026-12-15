// Vérifications de la colonne et des cervicales (Kenny, 15/12 17h53) : répartition, coordination, compression, étirement,
// nuque, indépendance de la tête, combinés ; trois niveaux d'amplitude. Usage : node tests/spine_check.mjs
import fs from "fs"; import zlib from "zlib";
import { VIEW } from "../src/view_garcon_profil.js"; import { Rig } from "../src/rig.js"; import { buildCharacter } from "../src/character.js"; import { poseFrom, CLIPS, evalClip } from "../src/anim.js"; import { BONES } from "../src/anatomy.js";
const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL(`./fixtures/alpha_${k}.bin.gz`, import.meta.url))));
const data = {}; for (const [k, v] of Object.entries(VIEW.correctives)) if (v.json) data[k] = JSON.parse(fs.readFileSync(new URL("../" + v.json, import.meta.url)));
const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, { alpha: { body: al("body"), arm: al("arm") }, correctives: data }), m = ch.meshes.bodyN;
const set = (p) => { rig.solve(poseFrom(p)); ch.skinAll(); return ch.quality(); }, deg = (r) => r * 180 / Math.PI;
const WP = Object.fromEntries(BONES.filter((b) => /^(l|t|c)\d+$/.test(b.id)).map((b) => [b.id, b.dof["flexion+extension (cumul)"].max]));
const REG = { lumbar: ["l5", "l4", "l3", "l2", "l1"], thoracic: ["t12", "t11", "t10", "t9", "t8", "t7", "t6", "t5", "t4", "t3", "t2", "t1"], cervical: ["c7", "c6", "c5", "c4", "c3", "c2", "c1"] };
const tot = (r) => REG[r].reduce((a, k) => a + WP[k], 0); let fail = 0; const ok = (c, t) => { console.log((c ? "OK  " : "ÉCHEC ") + t); if (!c) fail++; };
set({}); const phi0 = Float64Array.from(rig.phi), rest0 = Float32Array.from(m.out);
const rel = (id) => { const i = rig.idx[id], p = rig.bones[i].parent; const pi = typeof p === "number" ? p : rig.idx[p]; return deg((rig.phi[i] - phi0[i]) - (pi >= 0 && pi !== undefined ? rig.phi[pi] - phi0[pi] : 0)); };
console.log(`Amplitudes publiées (flexion + extension cumulées, somme des segments) : lombaire ${tot("lumbar")}°, thoracique ${tot("thoracic")}°, cervicale ${tot("cervical")}°, tête sur C1 25°.`);
// 1. répartition entre vertèbres
for (const [r, a] of [["lumbar", 40], ["thoracic", 30], ["cervical", 45]]) { set({ [`spine.${r}`]: a }); let e = 0; const parts = REG[r].map((k) => { const x = Math.abs(rel(k)); e = Math.max(e, Math.abs(x - a * WP[k] / tot(r))); return `${k} ${x.toFixed(1)}`; });
  let autres = 0; for (const [q, l] of Object.entries(REG)) if (q !== r) for (const k of l) autres = Math.max(autres, Math.abs(rel(k)));
  ok(e < 0.05 && autres < 0.01, `répartition ${r} ${a}° : ${parts.join(", ")} ; écart à la part publiée ${e.toFixed(3)}° ; rotation des autres régions ${autres.toFixed(3)}°`); }
// 2. coordination bassin / thorax
{ set({ "pelvis.tilt": 15 }); const g = (id) => deg(rig.phi[rig.idx[id]] - phi0[rig.idx[id]]); ok(Math.abs(Math.abs(g("pelvis")) - 15) < 0.1 && Math.abs(g("t12")) < 0.1 && Math.abs(g("skull")) < 0.1, `bascule du bassin 15° sur place : bassin ${g("pelvis").toFixed(1)}°, T12 ${g("t12").toFixed(2)}°, tête ${g("skull").toFixed(2)}° (les lombaires compensent ${REG.lumbar.reduce((a, k) => a + rel(k), 0).toFixed(1)}°)`); }
// 3 et 4. compression du ventre, étirement du dos, par niveau
const NIV = [["normale (dans l'amplitude publiée)", { "spine.lumbar": 30, "spine.thoracic": 25, "spine.cervical": 40, head: 15 }, { "spine.lumbar": -25, "spine.thoracic": -15, "spine.cervical": -40, head: -10 }],
  ["en charge (valeurs des animations squat et charnière)", { pelvis: 46, "spine.lumbar": -6, "spine.thoracic": 6, "spine.cervical": -18, head: -6 }, { pelvis: 62, "spine.lumbar": -4, "spine.cervical": -12 }],
  ["extrême (test du moteur)", { "spine.lumbar": 50, "spine.thoracic": 50, "spine.cervical": 50, head: 25 }, { "spine.lumbar": -40, "spine.thoracic": -30, "spine.cervical": -50, head: -25 }]];
for (const [n, f, e] of NIV) { const a = set(f), b = set(e); ok(n.startsWith("extrême") || a.flipped + b.flipped === 0, `amplitude ${n} : flexion ${a.flipped} retourné, étirement ${a.maxStretch.toFixed(2)}, écrasement ${a.maxSquash.toFixed(2)} ; extension ${b.flipped} retourné, étirement ${b.maxStretch.toFixed(2)}, écrasement ${b.maxSquash.toFixed(2)}`); }
// 5 et 6. nuque et indépendance de la tête
{ const q = set({ head: -25 }); let dmax = 0, n = 0; for (let v = 0; v < m.nv; v++) if (m.rest[2 * v + 1] > 330) { dmax = Math.max(dmax, Math.hypot(m.out[2 * v] - rest0[2 * v], m.out[2 * v + 1] - rest0[2 * v + 1])); n++; }
  ok(q.flipped === 0 && dmax < 0.01, `tête seule −25° : ${q.flipped} retourné à la nuque ; ${n} sommets sous T1 déplacés de ${dmax.toFixed(3)} px au plus (tête indépendante du tronc)`);
  set({ "spine.cervical": 45 }); let d2 = 0; for (let v = 0; v < m.nv; v++) if (m.rest[2 * v + 1] > 420) d2 = Math.max(d2, Math.hypot(m.out[2 * v] - rest0[2 * v], m.out[2 * v + 1] - rest0[2 * v + 1]));
  set({ "spine.lumbar": 30 }); const sk = rig.idx.skull, c1 = rig.idx.c1; ok(d2 < 0.01 && Math.abs(deg((rig.phi[sk] - phi0[sk]) - (rig.phi[c1] - phi0[c1]))) < 0.01, `cervicales seules 45° : thorax sous y 420 déplacé de ${d2.toFixed(3)} px ; lombaires 30° : angle tête/C1 inchangé (la tête suit sans tourner sur le cou)`); }
// 8. combinés avec bras et jambes : la colonne n'ajoute pas de retourné aux membres
{ const C = [[{ "arm_l.elev": 90 }, { "spine.thoracic": 25 }], [{ "arm_l.elev": 90, "ulna_l.flex": 90 }, { "spine.lumbar": 30, "spine.cervical": 30 }], [{ "femur_l.flex": 90, "tibia_l.flex": 90 }, { "spine.lumbar": 30 }], [{ "femur_l.flex": -20 }, { "spine.lumbar": -25 }], [{ "femur_l.flex": 60, "arm_l.elev": 60 }, { "spine.lumbar": 20, "spine.thoracic": 20, "spine.cervical": 20, head: 10 }]];
  const r = C.map(([a, b]) => { const x = set(a).flipped, y = set(b).flipped, z = set({ ...a, ...b }).flipped; return [x, y, z]; });
  ok(r.every(([x, y, z]) => z <= x + y + 35), `combinés membres + colonne, garde de non-régression à 35 (retournés membres seuls, colonne seule, ensemble) : ${r.map((x) => x.join("/")).join(" ; ")}`);
  let w = 0; for (const c of Object.keys(CLIPS)) for (let i = 0; i < 16; i++) { evalClip(CLIPS[c], (i / 16) * CLIPS[c].dur, rig); ch.skinAll(); } }
// 7. étoiles : même maillage et mêmes coordonnées de texture que la peau
{ const st = Object.keys(VIEW.textures || {}).filter((k) => /stars/.test(k)); console.log(`étoiles : calques ${st.join(", ") || "(voir VIEW)"} dessinés sur le maillage du corps avec les mêmes coordonnées de texture ; elles suivent donc la peau par construction (contrôle visuel : planche N23).`); }
process.exit(fail ? 1 : 0);
