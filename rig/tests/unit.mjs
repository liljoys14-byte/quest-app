// Tests unitaires (node) : intégrité anatomique, skinning dual-complex, IK, rythme, limites.
import { validateAnatomy, COUNTS } from "../src/anatomy.js";
import { skin } from "../src/skin.js";
import { Rig, neutralPose, D2R } from "../src/rig.js";
import { VIEW } from "../src/view_garcon_profil.js";
let fail = 0; const ok = (c, m) => { console.log((c ? "OK  " : "ÉCHEC ") + m); if (!c) fail++; };
ok(validateAnatomy().length === 0, `anatomie cohérente (${COUNTS.total} éléments, ${COUNTS.vertebrae} vertèbres, ${COUNTS.fingerPhalanges}+${COUNTS.toePhalanges} phalanges)`);
// DQ : un seul os, rotation 30° autour de (100,50)
const a = 30 * D2R, c = Math.cos(a), s = Math.sin(a), T = new Float64Array([c, s, 100 - (c * 100 - s * 50), 50 - (s * 100 + c * 50)]);
const W = { maxInf: 1, bi: new Uint16Array([0]), bw: new Float32Array([1]) }, out = new Float32Array(2);
skin(new Float32Array([200, 50]), 1, W, T, out);
ok(Math.abs(out[0] - (100 + 100 * c)) < 1e-3 && Math.abs(out[1] - (50 + 100 * s)) < 1e-3, `skinning rigide exact (${out[0].toFixed(3)}, ${out[1].toFixed(3)})`);
// DQ : mélange 50/50 entre identité et rotation 90° autour de J → rotation 45° autour de J, rayon conservé
const J = [10, 20], b = Math.PI / 2, T2 = new Float64Array([1, 0, 0, 0, Math.cos(b), Math.sin(b), J[0] - (Math.cos(b) * J[0] - Math.sin(b) * J[1]), J[1] - (Math.sin(b) * J[0] + Math.cos(b) * J[1])]);
const W2 = { maxInf: 2, bi: new Uint16Array([0, 1]), bw: new Float32Array([.5, .5]) };
skin(new Float32Array([J[0] + 100, J[1]]), 1, W2, T2, out);
const r = Math.hypot(out[0] - J[0], out[1] - J[1]);
ok(Math.abs(r - 100) < 1e-3, `zone souple : distance à l'articulation conservée (r = ${r.toFixed(4)}, le skinning linéaire donnerait 70,71)`);
// IK jambe : pied planté, bassin abaissé de 250 px → le pied reste à moins de 0,5 px de la cible
const rig = new Rig(VIEW), p = neutralPose(); p.root.y = 250; p.root.x = 60; p.ctl.ik.foot_l.on = true; rig.solve(p);
const ball = rig.P("toes_l", VIEW.J.BALL), heel = rig.P("talus_l", VIEW.J.HEEL);
ok(Math.hypot(ball[0] - 470, ball[1] - 1405) < 0.5 && Math.abs(heel[1] - 1418) < 0.5, `IK : pied planté (base orteils ${ball.map((q) => q.toFixed(2))}, talon y ${heel[1].toFixed(2)}) ; genou ${p.v["tibia_l.flex"].toFixed(1)}°, hanche ${p.v["femur_l.flex"].toFixed(1)}°`);
// FK/IK : repasser en FK avec les valeurs écrites par l'IK ne bouge rien (aucun saut)
const ank1 = rig.P("talus_l", VIEW.J.ANK); p.ctl.ik.foot_l.on = false; rig.solve(p); const ank2 = rig.P("talus_l", VIEW.J.ANK);
ok(Math.hypot(ank1[0] - ank2[0], ank1[1] - ank2[1]) < 1e-6, "IK → FK sans saut visuel");
// rythme scapulo-huméral : 150° d'élévation = 110 GH + 40 omoplate
const q = neutralPose(); q.ctl.arm_l.elev = 150; rig.solve(q);
ok(Math.abs(q.v["humerus_l.flex"] - 110) < 1e-9 && Math.abs(q.v["scapula_l.upward"] - 40) < 1e-9, `rythme scapulo-huméral 2:1 (GH ${q.v["humerus_l.flex"]}°, omoplate ${q.v["scapula_l.upward"]}°)`);
// limites : genou à 150° signalé (AAOS 135), pas corrigé
const z = neutralPose(); z.v["tibia_l.flex"] = 150; rig.solve(z);
ok(rig.violations.some((x) => x.key === "tibia_l.flex") && z.v["tibia_l.flex"] === 150, "limite souple signalée sans correction silencieuse");
// centre de masse au repos : au-dessus de la base d'appui
rig.solve(neutralPose()); const sb = rig.supportBase();
ok(sb && rig.com[0] >= sb[0] && rig.com[0] <= sb[1], `centre de masse au repos dans la base d'appui (x=${rig.com[0].toFixed(0)} ∈ [${sb.map((v) => v.toFixed(0))}], hauteur ${(1420 - rig.com[1]).toFixed(0)} px = ${((1420 - rig.com[1]) / VIEW.heightPx * 100).toFixed(1)} % H)`);
process.exit(fail ? 1 : 0);
