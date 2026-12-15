// Tests unitaires (node) : intégrité anatomique, skinning dual-complex, IK, rythme, limites.
import { validateAnatomy, COUNTS } from "../src/anatomy.js";
import { skin } from "../src/skin.js";
import { Rig, neutralPose, D2R } from "../src/rig.js";
import { VIEW } from "../src/view_garcon_profil.js";
import { TESTS, poseFrom } from "../src/anim.js";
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
// ---------- RÉGRESSIONS de l'audit du moteur (15/12) ----------
// IK : cible plus proche que |L1-L2| → erreur réelle reportée (L1=100, L2=80, d=1 → 19)
{ const r = rig.twoBone([0, 0], [1, 0], 100, 80, 1, "t1");
  ok(Math.abs(r.err - 19) < 0.2 && r.status === "trop_pres", `IK distance minimale : erreur ${r.err.toFixed(3)} (attendu 19 ± 0,2 : IK souple), statut ${r.status}`); }
// IK : cible trop loin → erreur = d - (L1+L2)
{ const r = rig.twoBone([0, 0], [200, 0], 100, 80, 1, "t2"); ok(Math.abs(r.err - 20) < 0.2 && r.status === "trop_loin", `IK hors de portée : erreur ${r.err.toFixed(3)} (attendu 20)`); }
// IK : cible exactement sur la racine → pas de NaN, direction de secours = dernière direction valide
{ rig.twoBone([0, 0], [0, 50], 100, 80, 1, "t3"); const r = rig.twoBone([0, 0], [0, 0], 100, 80, 1, "t3"), fin = [...r.mid, ...r.end].every(Number.isFinite);
  ok(fin && Math.abs(r.err - 20) < 0.2 && r.status === "origine" && r.end[1] > 0, `IK cible à l'origine : résultat fini, erreur ${r.err.toFixed(3)}, direction de secours conservée (fin ${r.end.map((x) => x.toFixed(1))})`); }
// IK : continuité — cible qui traverse toute la zone (de 200 px à 0, en passant par les deux bornes) :
// le genou ne change jamais de côté, et le saut par pas tend vers 0 quand le pas diminue (continuité).
{ const sweep = (step) => { let prev = null, jump = 0, flips = 0, side0 = null; for (let d = 200; d >= 0; d -= step) { const r = rig.twoBone([0, 0], [0, d], 100, 80, 1, "t4");
    const sd = Math.sign(r.mid[0]); if (side0 === null && sd) side0 = sd; if (sd && sd !== side0) flips++; if (prev) jump = Math.max(jump, Math.hypot(r.mid[0] - prev[0], r.mid[1] - prev[1])); prev = r.mid; } return { jump, flips }; };
  const A = sweep(0.5), B = sweep(0.01);
  ok(A.flips === 0 && B.flips === 0 && B.jump < 2 && B.jump < A.jump, `IK continuité : aucun changement de côté ; saut max ${A.jump.toFixed(2)} px (pas 0,5) → ${B.jump.toFixed(2)} px (pas 0,01)`); }
// IK souple : jambe tendue au repos, le pied reste à moins de 1 px de sa cible
{ const p = neutralPose(); p.ctl.ik.foot_l.on = true; p.ctl.ik.foot_r.on = true; rig.solve(p); ok(rig.errs.foot_l < 1 && rig.errs.foot_r < 1, `IK souple, jambe tendue : écart du pied ${rig.errs.foot_l.toFixed(2)} / ${rig.errs.foot_r.toFixed(2)} px, genou ${p.v["tibia_l.flex"].toFixed(1)}°`); }
// IK : la jambe entière avec un bassin qui descend trop bas (cible trop proche) → l'erreur est publiée après corrections
{ const p = neutralPose(); p.root.y = 760; p.ctl.ik.foot_l.on = true; rig.solve(p);
  ok(rig.contacts.foot_l && rig.errs.foot_l > 1 && Number.isFinite(rig.errs.foot_l), `contact pied vérifié après corrections (bassin au niveau du sol, bornes dures atteintes : erreur ${rig.errs.foot_l.toFixed(1)} px, IK ${rig.contacts.foot_l.ik})`); }
// Modes de contraintes
{ const a = neutralPose(); a.constraintMode = "anatomique"; a.v["tibia_l.flex"] = 150; rig.solve(a);
  ok(a.v["tibia_l.flex"] === 135 && rig.report.anatomique.length === 1, `mode anatomique : genou 150° ramené à ${a.v["tibia_l.flex"]}° et signalé`);
  const b = neutralPose(); b.constraintMode = "artistique"; b.v["tibia_l.flex"] = 150; rig.solve(b);
  ok(b.v["tibia_l.flex"] === 150 && rig.report.artistique.length === 1, "mode artistique : dépassement conservé et signalé comme artistique");
  const c = neutralPose(); c.constraintMode = "artistique"; c.v["tibia_l.flex"] = 200; rig.solve(c);
  ok(c.v["tibia_l.flex"] === 165 && rig.report.stabilite.length === 1, `borne dure de stabilité appliquée dans tous les modes (genou 200° → ${c.v["tibia_l.flex"]}°)`);
  const d = neutralPose(); d.constraintMode = "debogage"; d.v["tibia_l.flex"] = 112; rig.solve(d);
  ok(rig.report.avertissement.some((x) => x.key === "tibia_l.flex") && d.v["tibia_l.flex"] === 112, "avertissement biomécanique près de la limite (genou 112° / 135°, seuil 80 % en débogage), sans correction"); }
// Mode anatomique + IK : si la contrainte empêche d'atteindre l'appui, le contact le dit (pas de pied « planté » mensonger)
{ const p = neutralPose(); p.constraintMode = "anatomique"; p.root.y = 520; p.root.x = 40; p.ctl.ik.foot_l.on = true; rig.solve(p);
  const corr = rig.report.anatomique.length > 0; ok(!corr || rig.errs.foot_l > 0.5, `mode anatomique + IK : ${corr ? "limite corrigée, écart du pied publié " + rig.errs.foot_l.toFixed(1) + " px" : "aucune limite atteinte"}`); }
// Cheville EN CHARGE : limite 45° (Konor 2012 / Dill 2014) au lieu de 20° (AAOS passif)
{ const p = neutralPose(); p.v["talus_l.flex"] = 30; rig.solve(p); const free = rig.violations.some((x) => x.key === "talus_l.flex");
  const q = neutralPose(); q.ctl.ik.foot_l.on = true; q.v["talus_l.flex"] = 30; rig.solve(q); const L = rig.limitOf("talus_l.flex", q).L;
  ok(free && L[1] === 45, `cheville : 30° signalé pied libre (AAOS 20°), limite en charge ${L[1]}° quand le pied est planté`); }
// Appuis : mains au sol prises dans la base d'appui ; équipements via extra ; phase aérienne
{ const T = TESTS.pompe, p = poseFrom(T.fn ? T.fn(rig) : T.p); rig.solve(p); const sb = rig.supportBase(), hx = rig.H[rig.idx.hand_l][0];
  ok(sb && sb[0] <= hx + 1 && Math.max(rig.errs.hand_l, rig.errs.hand_r) < 1, `pompe : erreurs des mains ${rig.errs.hand_l.toFixed(2)} / ${rig.errs.hand_r.toFixed(2)} px ; mains incluses dans la base d'appui (${sb.map((x) => x.toFixed(0))})`);
  rig.solve(neutralPose()); const sb2 = rig.supportBase([[900, 1420]]); ok(sb2[1] === 900, "équipement (point d'appui externe) inclus dans la base d'appui");
  const air = neutralPose(); air.root.y = -300; air.balance = "dynamique"; rig.solve(air); ok(rig.phase === "aérien", `phase d'appui : ${rig.phase} quand le corps est en l'air`);
  const st = neutralPose(); rig.solve(st); ok(rig.phase === "statique", "phase d'appui : statique au repos"); }
// bascule du bassin SUR PLACE (antéversion / rétroversion) : le bassin tourne, le thorax et les jambes gardent leur orientation
{ const rig = new Rig(VIEW), i = (b) => rig.idx[b]; rig.solve(neutralPose()); const k0 = rig.H[i("tibia_l")].slice(0, 2), a0 = rig.H[i("talus_l")].slice(0, 2);
  const p = poseFrom({ "pelvis.tilt": 15 }); rig.solve(p); const dk = Math.hypot(rig.H[i("tibia_l")][0] - k0[0], rig.H[i("tibia_l")][1] - k0[1]), da = Math.hypot(rig.H[i("talus_l")][0] - a0[0], rig.H[i("talus_l")][1] - a0[1]);
  ok(Math.abs(rig.phi[i("pelvis")] / D2R + 15) < 1e-6 && Math.abs(rig.phi[i("t12")] / D2R) < 1e-6 && dk < 1e-6 && da < 1e-6, `bascule du bassin sur place : bassin ${(rig.phi[i("pelvis")] / D2R).toFixed(1)}°, thorax ${(rig.phi[i("t12")] / D2R).toFixed(2)}°, genou déplacé de ${dk.toFixed(3)} px`); }
// ÉQUIPEMENT : retirer ou remettre une tenue ne change ni le squelette, ni les couches anatomiques, ni un seul sommet
{ const zlib = await import("zlib"), fs = await import("fs"), { buildCharacter } = await import("../src/character.js");
  const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL(`./fixtures/alpha_${k}.bin.gz`, import.meta.url))));
  const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, { alpha: { body: al("body"), arm: al("arm") }, correctives: {} }); const id = VIEW.equipment[0].id;
  const snap = () => { rig.solve(poseFrom({ "femur_l.flex": 95, "tibia_l.flex": 110, "pelvis.tilt": 8 })); ch.skinAll(); return Float32Array.from(ch.meshes.bodyN.out); };
  const nL = ch.layers.length; ch.setEquipment(id, true); const A = snap(); ch.setEquipment(id, false); const B = snap(); let d = 0; for (let k = 0; k < A.length; k++) d = Math.max(d, Math.abs(A[k] - B[k]));
  ok(d === 0 && ch.layers.length === nL && ch.layers.length === 7 && ch.equipLayers.length === 3 && ch.equipLayers.every((l) => l.idx.length > 0 && l.hidden), `équipement « ${id} » : écart de sommets avec / sans = ${d} ; couches anatomiques ${ch.layers.length}, calques d'équipement ${ch.equipLayers.length}`); }
// DOMAINES (Kenny, 15/12 14h22) : chaque correctif déclare son domaine ; un correctif anatomique ne peint aucun pixel de vêtement.
// Contrôle au pixel : pour chaque ressource dessinée AVEC une tenue (dessineAvec), aucun sommet peint ne lit le dessin dans l'alpha de cette tenue.
{ const zlib = await import("zlib"), fs = await import("fs"), { buildCharacter } = await import("../src/character.js"), { CORRECTIVES } = await import("../src/correctives.js");
  const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL(`./fixtures/alpha_${k}.bin.gz`, import.meta.url)))), data = {};
  for (const [k, v] of Object.entries(VIEW.correctives)) if (v.json) data[k] = JSON.parse(fs.readFileSync(new URL("../" + v.json, import.meta.url)));
  const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, { alpha: { body: al("body"), arm: al("arm") }, correctives: data }), E = { bas_short_noir_base: al("equip_short") }, W = 1086, H = 1448;
  const DOM = ["anatomie", "vetement", "cheveux", "visage", "effet", "accessoire"], sansDom = CORRECTIVES.filter((d) => !DOM.includes(d.domaine)).map((d) => d.id);
  const sansDecl = CORRECTIVES.filter((d) => d.domaine === "anatomie" && d.texture && !Array.isArray(d.texture.dessineAvec)).map((d) => d.id);
  ok(sansDom.length === 0 && sansDecl.length === 0, `domaines : ${CORRECTIVES.length} correctifs, sans domaine [${sansDom}], ressources anatomiques sans déclaration de tenue [${sansDecl}]`);
  let n = 0, bad = 0, raw = 0; const det = [];
  for (const c of ch.corr.list) { if (!c.sp) continue; for (const id of (c.def.texture.dessineAvec || [])) { n++; let b = 0, r = 0; const D = data[c.def.texture.data];
    for (let v = 0; v < c.m.nv; v++) { const x = Math.round(c.sp.uv[2 * v] * W), y = Math.round(c.sp.uv[2 * v + 1] * H); if (x < 0 || y < 0 || x >= W || y >= H || E[id][y * W + x] <= 32) continue; if (c.sp.mask[v] > 0.02) b++; if (D.mask[v] > 0.02) r++; }
    bad += b; raw += r; det.push(`${c.def.id} ${r}→${b}`); } }
  ok(n === 5 && bad === 0 && raw > 0, `aucun pixel de vêtement dans un correctif anatomique : sommets peints sur le short, avant → après effacement : ${det.join(", ")}`);
  const g = ch.corr.list.find((c) => c.def.id === "genou_S08"); let dg = 0; for (let v = 0; v < g.m.nv; v++) dg = Math.max(dg, Math.abs(g.mask[v] - data.corr_S08.mask[v]));
  ok(dg === 0, `l'effacement ne touche que la texture : masque de géométrie du genou inchangé (écart ${dg})`); }
// TENUES ET ANIMATIONS : chaque animation et chaque pose sportive, AVEC puis SANS le short : squelette, trajectoires articulaires,
// sommets et triangles retournés strictement identiques (une tenue ne change jamais l'anatomie ni le mouvement).
{ const zlib = await import("zlib"), fs = await import("fs"), { buildCharacter } = await import("../src/character.js"), { CLIPS, evalClip } = await import("../src/anim.js");
  const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL(`./fixtures/alpha_${k}.bin.gz`, import.meta.url)))), data = {};
  for (const [k, v] of Object.entries(VIEW.correctives)) if (v.json) data[k] = JSON.parse(fs.readFileSync(new URL("../" + v.json, import.meta.url)));
  const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, { alpha: { body: al("body"), arm: al("arm") }, correctives: data }), id = VIEW.equipment[0].id;
  const area = (P, a, b, c) => (P[2 * b] - P[2 * a]) * (P[2 * c + 1] - P[2 * a + 1]) - (P[2 * c] - P[2 * a]) * (P[2 * b + 1] - P[2 * a + 1]);
  const snap = () => { ch.skinAll(); let f = 0; for (const l of ch.layers) for (let i = 0; i < l.idx.length; i += 3) { const r = area(l.mesh.rest, l.idx[i], l.idx[i + 1], l.idx[i + 2]), o = area(l.mesh.out, l.idx[i], l.idx[i + 1], l.idx[i + 2]); if (r && o / r < 0) f++; }
    return { H: rig.H.map((h) => Array.from(h)).flat(), V: Float32Array.from(ch.meshes.bodyN.out), f }; };
  const cas = [...Object.entries(CLIPS).map(([k, c]) => [k, (i) => evalClip(c, (i / 24) * c.dur, rig), 24]),
    ...["fente", "hanche", "genou", "bassin_av", "bassin_re", "colonne_f"].map((k) => [k, () => { const T = TESTS[k]; if (T.fn) T.fn(rig); else rig.solve(poseFrom(T.p)); }, 1]),
    ...[[130, 0], [140, 90], [-25, 0]].map(([h, g]) => [`hanche ${h}`, () => rig.solve(poseFrom({ "femur_l.flex": h, "tibia_l.flex": g })), 1])];
  let dH = 0, dV = 0, dF = 0, n = 0; for (const [, pose, N] of cas) for (let i = 0; i < N; i++) { n++; ch.setEquipment(id, true); pose(i); const A = snap(); ch.setEquipment(id, false); pose(i); const B = snap();
    for (let k = 0; k < A.H.length; k++) dH = Math.max(dH, Math.abs(A.H[k] - B.H[k])); for (let k = 0; k < A.V.length; k++) dV = Math.max(dV, Math.abs(A.V[k] - B.V[k])); dF = Math.max(dF, Math.abs(A.f - B.f)); }
  ok(dH === 0 && dV === 0 && dF === 0 && n > 100, `tenue portée / retirée sur ${cas.length} mouvements (${n} images : ${cas.map((c) => c[0]).join(", ")}) : écart squelette ${dH}, sommets ${dV}, triangles retournés ${dF}`); }
// RELAIS DES CORRECTIFS DE HANCHE : entre 100 et 130°, S10 s'efface pendant que S11 arrive, la somme des influences reste 1 (pas de trou ni de double dessin)
{ const { CORRECTIVES } = await import("../src/correctives.js"); const cu = (id) => CORRECTIVES.find((d) => d.id === id).courbe, ev = (c, x) => { if (x <= c[0][0]) return c[0][1]; for (let i = 1; i < c.length; i++) if (x <= c[i][0]) return c[i - 1][1] + (c[i][1] - c[i - 1][1]) * (x - c[i - 1][0]) / (c[i][0] - c[i - 1][0]); return c[c.length - 1][1]; };
  let worst = 0; for (let a = 80; a <= 150; a++) worst = Math.max(worst, Math.abs(ev(cu("hanche_S10"), a) + ev(cu("hanche_S11"), a) - 1));
  ok(worst < 1e-9, `relais hanche S10 → S11 de 80 à 150° : écart maximal de la somme des influences à 1 = ${worst.toExponential(1)}`); }
// TEXTILE : la tenue se déforme dans SON calque ; ses déformateurs n'écrivent jamais dans le corps ni dans le squelette.
{ const zlib = await import("zlib"), fs = await import("fs"), { buildCharacter } = await import("../src/character.js"), { CLIPS, evalClip } = await import("../src/anim.js"), { TEXTILE_TYPES, FAMILLES } = await import("../src/textile.js");
  const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL(`./fixtures/alpha_${k}.bin.gz`, import.meta.url)))), data = {};
  for (const [k, v] of Object.entries(VIEW.correctives)) if (v.json) data[k] = JSON.parse(fs.readFileSync(new URL("../" + v.json, import.meta.url)));
  const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, { alpha: { body: al("body"), arm: al("arm") }, correctives: data }), em = ch.equipMeshes.find((e) => e.base === ch.meshes.bodyN);
  const body = () => [rig.H.map((h) => Array.from(h)).flat(), ...Object.values(ch.meshes).map((m) => Float32Array.from(m.out))];
  const gap = () => { let d = 0; for (const v of em.verts) d = Math.max(d, Math.hypot(em.out[2 * v] - em.base.out[2 * v], em.out[2 * v + 1] - em.base.out[2 * v + 1])); return d; };
  let dB = 0, n = 0, gOff = 0; const poses = [...Object.values(CLIPS).flatMap((c) => [...Array(12)].map((_, i) => () => evalClip(c, (i / 12) * c.dur, rig))), ...[-25, 45, 90, 130].map((h) => () => rig.solve(poseFrom({ "femur_l.flex": h, "spine.lumbar": 20 })))];
  for (const pose of poses) { n++; ch.textile = true; pose(); ch.skinAll(); const A = body(); ch.textile = false; pose(); ch.skinAll(); const B = body(); gOff = Math.max(gOff, gap());
    for (let i = 0; i < A.length; i++) for (let k = 0; k < A[i].length; k++) dB = Math.max(dB, Math.abs(A[i][k] - B[i][k])); }
  ch.textile = true; ok(dB === 0 && gOff === 0, `textile actif / coupé sur ${n} poses : écart du squelette et des 4 maillages du corps ${dB} ; textile coupé, la tenue suit exactement la peau (écart ${gOff})`);
  rig.solve(poseFrom({})); ch.skinAll(); const g0 = gap(); rig.solve(poseFrom({ "femur_l.flex": 20 })); ch.skinAll(); const r20 = em.stats.remontee_px;
  rig.solve(poseFrom({ "femur_l.flex": 90 })); ch.skinAll(); const g90 = gap(), r90 = em.stats.remontee_px; rig.solve(poseFrom({ "femur_l.flex": 140 })); ch.skinAll(); const r140 = em.stats.remontee_px;
  const amp = VIEW.equipment[0].textile.find((d) => d.type === "ampleur").px, ou = VIEW.equipment[0].textile.find((d) => d.type === "ourlet");
  ok(g0 <= Math.abs(amp) + 0.5 && r20 === 0 && Math.abs(r90 - ou.remontee * (90 - ou.remontee_des)) < 0.2 && r140 === ou.remontee_max && g90 > 8, `paramètres du short : au repos le tissu s'écarte de ${g0.toFixed(1)} px au plus (aisance ${amp}) ; remontée de l'ourlet 0 px à 20°, ${r90} px à 90°, ${r140} px à 140° (plafond ${ou.remontee_max}) ; écart tissu / peau à 90° : ${g90.toFixed(1)} px`);
  ok(VIEW.equipment.every((e) => (e.textile || []).every((d) => TEXTILE_TYPES.includes(d.type))) && ch.equipMeshes.length === 2 && ch.equipLayers.every((l) => ch.equipMeshes.includes(l.mesh)), `chaque tenue a ses propres positions (${ch.equipMeshes.length} maillages de tenue), déformateurs déclarés tous connus : ${VIEW.equipment[0].textile.map((d) => d.type).join(", ")}`);
  // correctif graphique de VÊTEMENT (plis du short) : il vit dans le calque de la tenue et ne change ni le squelette ni un sommet (corps ET tissu : texture seule)
  { const c = ch.corr.list.find((x) => x.def.id === "short_plis_V01"), corps = Object.values(ch.meshes), all = () => [...body(), ...ch.equipMeshes.map((e) => Float32Array.from(e.out))];
    const surCorps = corps.filter((m) => (m.sprites || []).some((q) => q.tex === "plis_V01")).length, vet = ch.corr.list.filter((x) => x.def.domaine === "vetement"), horsTenue = vet.filter((x) => !ch.equipMeshes.includes(x.m) || x.def.geometrie).length;
    const anat = ch.corr.list.filter((x) => x.def.domaine === "anatomie" && ch.equipMeshes.includes(x.m)).length; let d = 0, n = 0, mix90 = 0, mix0 = 1;
    for (const pose of poses) { n++; c.off = false; pose(); ch.skinAll(); const A = all(); c.off = true; pose(); ch.skinAll(); const B = all(); for (let i = 0; i < A.length; i++) for (let k = 0; k < A[i].length; k++) d = Math.max(d, Math.abs(A[i][k] - B[i][k])); }
    c.off = false; rig.solve(poseFrom({ "femur_l.flex": 90 })); ch.skinAll(); mix90 = c.sp.mix; rig.solve(poseFrom({})); ch.skinAll(); mix0 = c.sp.mix;
    ok(!!c && ch.equipMeshes.includes(c.m) && surCorps === 0 && horsTenue === 0 && anat === 0 && d === 0 && mix90 === 1 && mix0 === 0, `plis du short (domaine vêtement) : ressource portée par le maillage de la tenue, ${surCorps} sur le corps, ${horsTenue} correctif de vêtement hors tenue ou avec géométrie, ${anat} correctif anatomique sur une tenue ; actif / coupé sur ${n} poses : écart squelette, corps et tissu ${d} ; influence ${mix0} au repos, ${mix90} à 90°`); }
  // pilote SIGNÉ : le correctif d'extension de la hanche n'agit qu'en extension, les correctifs de flexion restent à 0 en extension
  { const g = (id) => ch.corr.list.find((x) => x.def.id === id), at = (a) => { rig.solve(poseFrom({ "femur_l.flex": a })); ch.skinAll(); return [g("hanche_S13").sp.mix, g("hanche_S10").sp.mix, g("hanche_S11").sp.mix]; };
    const e25 = at(-25), z = at(0), f25 = at(25), f90 = at(90), e10 = at(-10);
    ok(e25[0] === 1 && e25[1] === 0 && e25[2] === 0 && z[0] === 0 && f25[0] === 0 && f90[0] === 0 && f90[1] === 1 && e10[0] > 0 && e10[0] < 1 && g("hanche_S13").def.domaine === "anatomie" && g("hanche_S13").def.texture.dessineAvec.length === 0,
      `hanche en extension (S13, pilote signé) : influence ${e25[0]} à −25°, ${e10[0].toFixed(2)} à −10°, ${z[0]} au repos, ${f25[0]} à +25°, ${f90[0]} à +90° ; S10 et S11 à 0 en extension ; dessinée sans tenue`); }
  // ceinture souple : la bande tenue par le bassin rend la main quand le tronc se penche (plus de décrochement dans le dos)
  { const band = em.ops.find((o) => o.d.type === "ceinture"), dist = () => { let s = 0, k = 0; for (let i = 0; i < band.vs.length; i++) { const v = band.vs[i]; if (band.ws[i] < 0.5) continue; s += Math.hypot(em.out[2 * v] - em.pre[2 * v], em.out[2 * v + 1] - em.pre[2 * v + 1]); k++; } return s / Math.max(1, k); };
    const sd = band.d.souple_des; rig.solve(poseFrom({ "spine.lumbar": 40 })); ch.skinAll(); const souple = dist(); band.d.souple_des = null; ch.skinAll(); const rigide = dist(); band.d.souple_des = sd;
    ok(rigide > 2 && souple < 0.35 * rigide, `ceinture souple, lombaires à 40° : écart moyen de la bande à la peau ${souple.toFixed(1)} px (${rigide.toFixed(1)} px avec la bande rigide)`); }
  ok(Object.keys(FAMILLES).length === 4 && VIEW.equipment.every((e) => FAMILLES[e.famille]), `familles de tenues déclarées : ${Object.keys(FAMILLES).join(", ")} ; chaque tenue en déclare une (${VIEW.equipment.map((e) => e.id + " = " + e.famille).join(", ")})`); }
// SECOND SHORT EXPÉRIMENTAL (famille « ample », maillage et poids propres) : preuve de modularité
{ const zlib = await import("zlib"), fs = await import("fs"), { buildCharacter } = await import("../src/character.js"), { CLIPS, evalClip } = await import("../src/anim.js");
  const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL(`./fixtures/alpha_${k}.bin.gz`, import.meta.url)))), ID = "bas_short_rouge_ample_exp", BASE = "bas_short_noir_base";
  const data = {}; for (const [k, v] of Object.entries(VIEW.correctives)) if (v.json) data[k] = JSON.parse(fs.readFileSync(new URL("../" + v.json, import.meta.url)));
  const mkc = (avec) => { const rig = new Rig(VIEW); return { rig, ch: buildCharacter(VIEW, rig, { alpha: { body: al("body"), arm: al("arm"), ...(avec ? { equip_short_ample: al("equip_short_ample") } : {}) }, correctives: data }) }; };
  const A = mkc(true), B = mkc(false), em = A.ch.equipMeshes.find((e) => e.equip.id === ID && !A.ch.equipLayers.find((l) => l.mesh === e).provisional), L = A.ch.equipLayers.filter((l) => l.equip === ID);
  const snap = (c) => [c.rig.H.map((h) => Array.from(h)).flat(), ...Object.values(c.ch.meshes).map((m) => Float32Array.from(m.out))], diff = (x, y) => { let d = 0; for (let i = 0; i < x.length; i++) for (let k = 0; k < x[i].length; k++) d = Math.max(d, Math.abs(x[i][k] - y[i][k])); return d; };
  ok(!!em && em.own && A.ch.garmentMeshes.length === 2 && Object.keys(A.ch.meshes).length === 4 && A.ch.layers.length === 7 && L.length === 2 && L.every((l) => l.hidden) && em.base.nv !== A.ch.meshes.bodyN.nv && !Object.values(A.ch.meshes).includes(em.base),
    `second short : maillage PROPRE (${em.base.nv} sommets, ${L[0].idx.length / 3} triangles, hors des 4 maillages du corps), 2 calques (proche, éloigné), retiré par défaut ; sans sa silhouette la tenue est simplement absente (${B.ch.garmentMeshes.length} maillage)`);
  // mêmes animations : avec la tenue chargée et portée ou sans elle, squelette et corps identiques sur toutes les images
  let d = 0, n = 0; const frames = Object.values(CLIPS).flatMap((c) => [...Array(16)].map((_, i) => [c, (i / 16) * c.dur]));
  A.ch.setEquipment(ID, true); for (const [c, t] of frames) { n++; evalClip(c, t, A.rig); A.ch.skinAll(); evalClip(c, t, B.rig); B.ch.skinAll(); d = Math.max(d, diff(snap(A), snap(B))); }
  ok(d === 0, `second short porté sur ${n} images des ${Object.keys(CLIPS).length} animations : écart du squelette et du corps avec un personnage qui n'a pas cette tenue = ${d}`);
  // changement de tenue PENDANT une animation, sans la redémarrer : le temps continue, le squelette et le corps ne voient rien
  { let dd = 0, sw = 0, tPrev = -1, mono = true; const c = CLIPS.run, N = 48, seq = [BASE, ID, null, ID, BASE];
    for (let i = 0; i < N; i++) { const t = (i / N) * 2 * c.dur; mono = mono && t > tPrev; tPrev = t; if (i % 9 === 4) { const id = seq[sw++ % seq.length]; A.ch.setEquipment(BASE, false); A.ch.setEquipment(ID, false); if (id) A.ch.setEquipment(id, true); }
      evalClip(c, t % c.dur, A.rig); A.ch.skinAll(); evalClip(c, t % c.dur, B.rig); B.ch.skinAll(); dd = Math.max(dd, diff(snap(A), snap(B))); }
    const vis = A.ch.equipLayers.filter((l) => !l.hidden).map((l) => l.equip), un = new Set(vis).size <= 1;
    ok(dd === 0 && sw >= 5 && mono && un, `${sw} changements de tenue pendant la course (${N} images, 2 cycles) sans redémarrage : écart du squelette et du corps ${dd}, une seule tenue par emplacement`); }
  // traversées : part des sommets du corps couverts par le tissu au repos qui le restent pendant les mouvements (test point dans triangle sur le tissu déformé)
  { A.ch.setEquipment(ID, true); A.rig.solve(poseFrom({})); A.ch.skinAll(); const bm = A.ch.meshes.bodyN, idx = L.find((l) => !l.provisional).idx, O = em.out;
    const inside = (x, y) => { for (let k = 0; k < idx.length; k += 3) { const a = idx[k] * 2, b = idx[k + 1] * 2, c = idx[k + 2] * 2, d1 = (x - O[b]) * (O[a + 1] - O[b + 1]) - (O[a] - O[b]) * (y - O[b + 1]), d2 = (x - O[c]) * (O[b + 1] - O[c + 1]) - (O[b] - O[c]) * (y - O[c + 1]), d3 = (x - O[a]) * (O[c + 1] - O[a + 1]) - (O[c] - O[a]) * (y - O[a + 1]);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true; } return false; };
    // sommets du corps nettement sous le tissu au repos (hors ceinture et ourlet : 595 < y < 900)
    const cov = []; for (let v = 0; v < bm.nv; v++) { const x = bm.out[2 * v], y = bm.out[2 * v + 1]; if (y > 595 && y < 900 && inside(x, y)) cov.push(v); }
    const res = []; let pire = 1;
    for (const [nom, c] of Object.entries(CLIPS)) { let mn = 1; for (let i = 0; i < 12; i++) { evalClip(c, (i / 12) * c.dur, A.rig); A.ch.skinAll(); let k = 0; for (const v of cov) if (inside(bm.out[2 * v], bm.out[2 * v + 1])) k++; mn = Math.min(mn, k / cov.length); } res.push(`${nom} ${(100 * mn).toFixed(1)} %`); pire = Math.min(pire, mn); }
    ok(cov.length > 300 && pire > 0.9, `traversées du second short : ${cov.length} sommets du corps couverts au repos ; part minimale encore couverte pendant chaque animation : ${res.join(", ")}`); } }
// COLONNE : zone souple évasée côté ventre, poids télescopiques, 12 influences (§N.21)
{ const zlib = await import("zlib"), fs = await import("fs"), { buildCharacter } = await import("../src/character.js"), { CLIPS, evalClip } = await import("../src/anim.js");
  const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL(`./fixtures/alpha_${k}.bin.gz`, import.meta.url)))), mk = (view) => { const rig = new Rig(view); return { rig, ch: buildCharacter(view, rig, { alpha: { body: al("body"), arm: al("arm") }, correctives: {} }) }; };
  const A = mk(VIEW), B = mk({ ...VIEW, colonne: undefined }), fl = (c, p) => { c.rig.solve(poseFrom(p)); c.ch.skinAll(); return c.ch.quality().flipped; }, res = [], ref = [];
  for (const a of [10, 20, 30, 40, 50]) { res.push(fl(A, { "spine.lumbar": a }) + fl(A, { "spine.thoracic": a })); ref.push(fl(B, { "spine.lumbar": a }) + fl(B, { "spine.thoracic": a })); }
  const comb = fl(A, { "spine.lumbar": 45, "spine.thoracic": 40 }), combRef = fl(B, { "spine.lumbar": 45, "spine.thoracic": 40 });
  // au repos et sans flexion de la colonne, l'évasement ne change RIEN (les vertèbres ont toutes la même transformation)
  let d = 0; for (const p of [{}, { "femur_l.flex": 90 }, { "arm_l.elev": 120, "tibia_l.flex": 80 }]) { A.rig.solve(poseFrom(p)); A.ch.skinAll(); B.rig.solve(poseFrom(p)); B.ch.skinAll(); for (const k of Object.keys(A.ch.meshes)) { const x = A.ch.meshes[k].out, y = B.ch.meshes[k].out; for (let i = 0; i < x.length; i++) d = Math.max(d, Math.abs(x[i] - y[i])); } }
  // partition de l'unité : la somme des poids de chaque sommet vaut 1
  let ds = 0; const W = A.ch.meshes.bodyN.W; for (let v = 0; v < A.ch.meshes.bodyN.nv; v++) { let sum = 0; for (let j = 0; j < W.maxInf; j++) sum += W.bw[v * W.maxInf + j]; ds = Math.max(ds, Math.abs(sum - 1)); }
  let run = 0; for (let i = 0; i < 16; i++) { evalClip(CLIPS.run, (i / 16) * CLIPS.run.dur, A.rig); A.ch.skinAll(); run = Math.max(run, A.ch.quality().flipped); }
  ok(res.every((x) => x === 0) && comb === 0 && d < 0.02 && ds < 1e-3 && run === 0 && W.maxInf === 12, `colonne évasée : retournés en flexion lombaire + thoracique de 10 à 50° = [${res}] (sans l'évasement : [${ref}]) ; enroulement 45 + 40 : ${comb} (avant ${combRef}) ; écart sans flexion de la colonne ${d.toFixed(3)} px ; somme des poids à 1 près de ${ds.toExponential(1)} ; course ${run}`); }
// NUQUE : coupes des cervicales évasées des deux côtés (§N.22) ; la coupe tête-cou et le visage ne changent pas
{ const zlib = await import("zlib"), fs = await import("fs"), { buildCharacter } = await import("../src/character.js"), { CLIPS, evalClip } = await import("../src/anim.js");
  const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL(`./fixtures/alpha_${k}.bin.gz`, import.meta.url)))), mk = (view) => { const rig = new Rig(view); return { rig, ch: buildCharacter(view, rig, { alpha: { body: al("body"), arm: al("arm") }, correctives: {} }) }; };
  const A = mk(VIEW), B = mk({ ...VIEW, colonne: { ...VIEW.colonne, nuque: undefined } }), fl = (c, p) => { c.rig.solve(poseFrom(p)); c.ch.skinAll(); return c.ch.quality(); };
  const P = [{ head: -15 }, { head: -25 }, { head: 25 }, { "spine.cervical": 45, head: 15 }, { "spine.cervical": -45, head: -10 }, { "spine.cervical": -45 }, { "spine.cervical": 45 }], res = P.map((p) => fl(A, p).flipped), ref = P.map((p) => fl(B, p).flipped), st = fl(A, { head: 25 }).maxStretch, st0 = fl(B, { head: 25 }).maxStretch;
  // le visage garde exactement ses poids (œil, nez) ; les poses sans rotation du cou ne bougent pas
  const mA = A.ch.meshes.bodyN, mB = B.ch.meshes.bodyN, sk = A.rig.idx.skull, wsk = (m, x, y) => { let b = 0, bd = 1e9; for (let v = 0; v < m.nv; v++) { const d = Math.hypot(m.rest[2 * v] - x, m.rest[2 * v + 1] - y); if (d < bd) { bd = d; b = v; } } let w = 0; for (let j = 0; j < m.W.maxInf; j++) if (m.W.bi[b * m.W.maxInf + j] === sk) w += m.W.bw[b * m.W.maxInf + j]; return w; };
  const face = Math.max(...[[478, 190], [452, 212], [468, 235]].map(([x, y]) => Math.abs(wsk(mA, x, y) - wsk(mB, x, y))));
  let d = 0; for (const p of [{ "femur_l.flex": 90, "tibia_l.flex": 100 }, { "spine.lumbar": 40 }, { "arm_l.elev": 120 }]) { fl(A, p); fl(B, p); for (let i = 0; i < mA.out.length; i++) d = Math.max(d, Math.abs(mA.out[i] - mB.out[i])); }
  let run = 0; for (const c of ["run", "squat", "kick"]) for (let i = 0; i < 12; i++) { evalClip(CLIPS[c], (i / 12) * CLIPS[c].dur, A.rig); A.ch.skinAll(); const a = A.ch.quality().flipped; evalClip(CLIPS[c], (i / 12) * CLIPS[c].dur, B.rig); B.ch.skinAll(); run = Math.max(run, a - B.ch.quality().flipped); }
  ok(res.every((x) => x === 0) && st < 2 && face < 0.02 && d < 0.02 && run <= 0, `nuque évasée : retournés tête −15, −25, +25, cervicales ±45 avec et sans tête = [${res}] (sans : [${ref}]) ; étirement tête +25 : ${st.toFixed(2)} (sans : ${st0.toFixed(2)}) ; poids du crâne au visage (œil, nez, bouche) changés de ${face.toFixed(3)} au plus ; écart des poses sans rotation du cou ${d.toFixed(3)} px ; aucun retourné ajouté en course, squat, coup de pied`); }
// MEMBRES ÉLOIGNÉS DESSINÉS S04 / S05 (§N.24) : ressources, maillages et poids propres ; indépendance proche / éloigné
{ const zlib = await import("zlib"), fs = await import("fs"), { buildCharacter } = await import("../src/character.js"), { CLIPS, evalClip } = await import("../src/anim.js");
  const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL(`./fixtures/alpha_${k}.bin.gz`, import.meta.url)))), base = { body: al("body"), arm: al("arm") };
  const mk = (alpha) => { const rig = new Rig(VIEW); return { rig, ch: buildCharacter(VIEW, rig, { alpha, correctives: {} }) }; };
  const A = mk({ ...base, leg_far: al("leg_far"), arm_far: al("arm_far") }), B = mk(base), set = (c, p) => { c.rig.solve(poseFrom(p)); c.ch.skinAll(); };
  const L = A.ch.meshes.legF, R = A.ch.meshes.armFd, names = A.rig.bones.map((b) => b.id), osDe = (m) => { const u = new Set(); for (let i = 0; i < m.W.bw.length; i++) if (m.W.bw[i] > 0.01) u.add(names[m.W.bi[i]]); return [...u]; };
  const oL = osDe(L), oR = osDe(R), lay = (n) => A.ch.layers.find((l) => l.name === n);
  const propres = !!L && !!R && lay("jambe éloignée").mesh === L && lay("bras éloigné").mesh === R && lay("jambe éloignée").tex === "leg_far" && !lay("jambe éloignée").provisional && B.ch.layers.find((l) => l.name === "jambe éloignée").provisional === true;
  const cotes = oL.every((b) => !/_l$/.test(b)) && oR.every((b) => !/_l$/.test(b)) && ["femur_r", "tibia_r", "talus_r", "toes_r"].every((b) => oL.includes(b)) && ["humerus_r", "ulna_r", "hand_r"].every((b) => oR.includes(b));
  // indépendance : bouger le côté proche ne déplace aucun sommet éloigné, et inversement ; le corps proche est identique avec ou sans ces ressources
  const dmax = (x, y) => { let d = 0; for (let i = 0; i < x.length; i++) d = Math.max(d, Math.abs(x[i] - y[i])); return d; };
  set(A, {}); const l0 = Float32Array.from(L.out), r0 = Float32Array.from(R.out), n0 = Float32Array.from(A.ch.meshes.bodyN.out), a0 = Float32Array.from(A.ch.meshes.armN.out);
  set(A, { "femur_l.flex": 80, "tibia_l.flex": 90, "arm_l.elev": 120, "ulna_l.flex": 60 }); const iNear = Math.max(dmax(L.out, l0), dmax(R.out, r0));
  set(A, { "femur_r.flex": 80, "tibia_r.flex": 90, "arm_r.elev": 120, "ulna_r.flex": 60 }); const iFar = Math.max(dmax(A.ch.meshes.bodyN.out, n0), dmax(A.ch.meshes.armN.out, a0)), bouge = Math.min(dmax(L.out, l0), dmax(R.out, r0));
  let ecart = 0, flipsFar = 0, flipsNear = 0; const parClip = [];
  for (const c of Object.keys(CLIPS)) { let f = 0; for (let i = 0; i < 16; i++) { const t = (i / 16) * CLIPS[c].dur; evalClip(CLIPS[c], t, A.rig); A.ch.skinAll(); evalClip(CLIPS[c], t, B.rig); B.ch.skinAll(); ecart = Math.max(ecart, dmax(A.ch.meshes.bodyN.out, B.ch.meshes.bodyN.out), dmax(A.ch.meshes.armN.out, B.ch.meshes.armN.out), dmax(Float32Array.from(A.rig.phi), Float32Array.from(B.rig.phi)));
      f = Math.max(f, A.ch.quality("eloignes").flipped); flipsNear = Math.max(flipsNear, Math.abs(A.ch.quality().flipped - B.ch.quality().flipped)); } parClip.push(`${c} ${f}`); flipsFar = Math.max(flipsFar, f); }
  // chevauchement au repos : part des sommets de la jambe éloignée situés dans la boîte de la jambe proche (elle doit rester presque cachée)
  set(A, {}); const nb = A.ch.meshes.bodyN; let x0 = 1e9, x1 = -1e9; for (let v = 0; v < nb.nv; v++) if (nb.rest[2 * v + 1] > 700) { x0 = Math.min(x0, nb.out[2 * v]); x1 = Math.max(x1, nb.out[2 * v]); } let dedans = 0, tot = 0; for (let v = 0; v < L.nv; v++) if (L.rest[2 * v + 1] > 700) { tot++; if (L.out[2 * v] >= x0 && L.out[2 * v] <= x1) dedans++; }
  ok(propres && cotes && iNear < 1e-6 && iFar < 1e-6 && bouge > 50 && ecart < 0.01 && flipsNear === 0 && A.ch.quality("eloignes").flipped === 0, `membres éloignés S04/S05 : maillages propres (jambe ${L.nv} sommets, bras ${R.nv}), os du côté éloigné seulement ; côté proche bougé : éloignés déplacés de ${iNear.toFixed(4)} px ; côté éloigné bougé : proche déplacé de ${iFar.toFixed(4)} px ; squelette et corps proche avec/sans ces ressources sur 5 animations : écart ${ecart.toFixed(4)} ; retournés des membres éloignés au repos 0, par animation (max) : ${parClip.join(", ")} ; au repos ${(100 * dedans / tot).toFixed(0)} % de la jambe éloignée dans l'emprise de la jambe proche`); }
// ---------- MAIN PROCHE ARTICULÉE (N.29) : le détail est dans tests/hand_check.mjs ; ici, la non-régression du corps ----------
{ const zlib = await import("zlib"), fs = await import("fs"), { buildCharacter } = await import("../src/character.js");
  const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL(`./fixtures/alpha_${k}.bin.gz`, import.meta.url))));
  const base = { body: al("body"), arm: al("arm") }, avec = { ...base }; for (const p of Object.values(VIEW.main.data.pieces)) avec[p.tex] = al(p.tex);
  const mk = (alpha) => { const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, { alpha, correctives: {} }); return { rig, ch }; }, A = mk(base), B = mk(avec);
  const pose = () => { const p = neutralPose(); p.ctl.arm_l.elev = 70; p.v["ulna_l.flex"] = 40; p.ctl.main_l.fermeture = 1; p.ctl.main_l.poignet = 40; return p; };
  for (const X of [A, B]) { X.ch.setHandView("dos"); X.rig.solve(pose()); X.ch.skinAll(); }
  let e = 0; for (const k of ["bodyN", "armN"]) for (let i = 0; i < A.ch.meshes[k].out.length; i++) e = Math.max(e, Math.abs(A.ch.meshes[k].out[i] - B.ch.meshes[k].out[i]));
  const tri = (c) => c.layers.filter((l) => l.mesh === c.meshes.armN).reduce((a, l) => a + l.idx.length, 0);
  B.ch.setHandView("tranche"); B.rig.solve(pose()); B.ch.skinAll(); const q = B.ch.quality("main");
  ok(A.ch.handLayers.length === 0 && B.ch.handLayers.length === 6 && e === 0 && tri(A.ch) === tri(B.ch) && B.rig.bones.filter((b) => b.doigt).length === 15 && Number.isFinite(q.maxStretch),
    `main articulée : sans ses textures la main de P00 reste ; vue de dos, corps et bras identiques (écart ${e} px, mêmes triangles) ; 15 os, 6 pièces ; vue par la tranche calculée (${q.flipped} retournés main fermée + poignet 40°)`); }
process.exit(fail ? 1 : 0);
