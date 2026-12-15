/* AAE — NIVEAU 5 : données d'animation (poses, clés, courbes, contacts) et bibliothèque de test.
 * Les poses sont exprimées en paramètres de CONTRÔLEURS et en valeurs ANATOMIQUES (jamais en
 * pixels de sprite) : elles restent valides si un sprite est remplacé.
 * STATUT des clips : « prototype — technique sportive non validée » tant qu'une vérification sur
 * sources n'est pas faite (directive §46, §62). Ne pas les présenter comme des démonstrations validées.
 */
import { neutralPose, D2R, cogAssist } from "./rig.js";

const ease = (t) => t * t * (3 - 2 * t);
export function setParam(pose, k, val) {
  const c = pose.ctl;
  if (k.startsWith("root.")) pose.root[k.slice(5)] = val;
  else if (k === "pelvis") c.pelvisAnte = val;
  else if (k === "pelvis.tilt") c.pelvisTilt = val;
  else if (k.startsWith("spine.")) c.spine[k.slice(6)] = val;
  else if (k === "head") c.head = val;
  else if (/^arm_[lr]\./.test(k)) c[k.slice(0, 5)][k.slice(6)] = val;
  else if (/^ik\./.test(k)) { const [, e, f] = k.split("."); c.ik[e][f] = val; }
  else if (k === "gravityArms") c.gravityArms = val;
  else if (/^main_[lr]\./.test(k)) { const q = k.split("."); let o = c[q[0]]; for (let i = 1; i < q.length - 1; i++) o = o[q[i]]; o[q[q.length - 1]] = val; }   // main articulée : main_l.fermeture, main_l.vue, main_l.poignet, main_l.doigts.index, main_l.pouce.flex…
  else pose.v[k] = val;
}
export function poseFrom(params) { const p = neutralPose(); for (const [k, v] of Object.entries(params)) setParam(p, k, v); return p; }
/* interpolation de clés : segments en « ease in-out » (pauses naturelles aux extrêmes) */
export function sampleKeys(keys, t) {
  let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1], u = ease(Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t || 1))));
  const out = {}; const ks = new Set([...Object.keys(a.p), ...Object.keys(b.p)]);
  for (const k of ks) { const x = a.p[k] ?? b.p[k], y = b.p[k] ?? a.p[k]; out[k] = typeof x === "number" ? x + (y - x) * u : (u < .5 ? x : y); }
  return out;
}

/* bras tendu vers l'avant et un peu vers le bas : la main proche est dégagée du corps (démonstrations de la main) */
const MAIN_BRAS = { "main_l.vue": "tranche", "arm_l.elev": 55, "ulna_l.flex": 25 };
const MK = (t, o) => ({ t, p: { ...MAIN_BRAS, "main_l.doigts.index": o.i || 0, "main_l.doigts.middle": o.m || 0, "main_l.doigts.ring": o.r || 0, "main_l.doigts.little": o.l || 0, "main_l.pouce.flex": o.pf || 0, "main_l.pouce.abduction": o.abd ?? 20, "main_l.poignet": o.w || 0 } });
const FEET = { "ik.foot_l.on": true, "ik.foot_r.on": true };
export const CLIPS = {
  main: { name: "Main proche : ouverture, fermeture, pouce, poignet", dur: 12, loop: true, status: "démonstration technique — pas une animation d'exercice", contacts: [],
    keys: [MK(0, {}), MK(0.8, { i: 1 }), MK(1.6, { m: 1 }), MK(2.4, { r: 1 }), MK(3.2, { l: 1 }), MK(4, {}), MK(4.8, { abd: 60 }), MK(5.6, { abd: 5 }), MK(6.4, { pf: 1 }), MK(7.2, {}),
      MK(8.6, { i: 1, m: 1, r: 1, l: 1, pf: 0.8 }), MK(9.4, { i: -0.25, m: -0.25, r: -0.25, l: -0.25 }), MK(10.2, { w: 70 }), MK(11.1, { w: -70 }), MK(12, {})] },
  squat: { name: "Squat au poids du corps", dur: 4.4, loop: true, balance: "contrôlé (alerte seulement)", status: "prototype — technique non validée",
    contacts: ["pied gauche planté (talon + avant-pied)", "pied droit planté"],
    keys: [
      { t: 0, p: { ...FEET, "root.x": 0, "root.y": 0, pelvis: 0, "spine.lumbar": 0, "spine.thoracic": 0, "spine.cervical": 0, head: 0, "arm_l.elev": 0, "arm_r.elev": 0, "ulna_l.flex": 5, "ulna_r.flex": 5 } },
      { t: 1.9, p: { ...FEET, "root.x": 135, "root.y": 270, pelvis: 46, "spine.lumbar": -6, "spine.thoracic": 6, "spine.cervical": -18, head: -6, "arm_l.elev": 88, "arm_r.elev": 88, "ulna_l.flex": 8, "ulna_r.flex": 8 } },
      { t: 2.3, p: { ...FEET, "root.x": 135, "root.y": 270, pelvis: 46, "spine.lumbar": -6, "spine.thoracic": 6, "spine.cervical": -18, head: -6, "arm_l.elev": 88, "arm_r.elev": 88, "ulna_l.flex": 8, "ulna_r.flex": 8 } },
      { t: 3.6, p: { ...FEET, "root.x": 0, "root.y": 0, pelvis: 0, "spine.lumbar": 0, "spine.thoracic": 0, "spine.cervical": 0, head: 0, "arm_l.elev": 0, "arm_r.elev": 0, "ulna_l.flex": 5, "ulna_r.flex": 5 } },
      { t: 4.4, p: { ...FEET, "root.x": 0, "root.y": 0, pelvis: 0, "spine.lumbar": 0, "spine.thoracic": 0, "spine.cervical": 0, head: 0, "arm_l.elev": 0, "arm_r.elev": 0, "ulna_l.flex": 5, "ulna_r.flex": 5 } },
    ] },
  hinge: { name: "Charnière de hanche (hip hinge)", dur: 4, loop: true, status: "prototype — technique non validée", contacts: ["deux pieds plantés"],
    keys: [
      { t: 0, p: { ...FEET, gravityArms: true, "root.x": 0, "root.y": 0, pelvis: 0, "spine.cervical": 0, head: 0 } },
      { t: 1.7, p: { ...FEET, gravityArms: true, "root.x": 120, "root.y": 30, pelvis: 62, "spine.lumbar": -4, "spine.cervical": -12, head: 0 } },
      { t: 2.2, p: { ...FEET, gravityArms: true, "root.x": 120, "root.y": 30, pelvis: 62, "spine.lumbar": -4, "spine.cervical": -12, head: 0 } },
      { t: 3.5, p: { ...FEET, gravityArms: true, "root.x": 0, "root.y": 0, pelvis: 0, "spine.lumbar": 0, "spine.cervical": 0, head: 0 } },
      { t: 4, p: { ...FEET, gravityArms: true, "root.x": 0, "root.y": 0, pelvis: 0, "spine.lumbar": 0, "spine.cervical": 0, head: 0 } },
    ] },
  calf: { name: "Montée sur pointes (déroulé du pied)", dur: 3, loop: true, status: "prototype", contacts: ["avant-pieds plantés"], balance: "statique", cog: "avant-pied",
    fn: (t, rig) => { const e = ease(Math.min(1, Math.max(0, t < 1.5 ? t / 1.2 : (3 - t) / 1.2))), pitch = 38 * e;
      const A = rig.V.J.ANK, B = rig.V.J.BALL, a = Math.atan2(A[1] - B[1], A[0] - B[0]) - pitch * D2R, L = Math.hypot(A[0] - B[0], A[1] - B[1]);
      return { ...FEET, "ik.foot_l.pitch": pitch, "ik.foot_r.pitch": pitch, "root.y": B[1] + L * Math.sin(a) - A[1] + 10 * e, "root.x": B[0] + L * Math.cos(a) - A[0], gravityArms: true }; } },
  run: { name: "Course sur place (FK, cycle provisoire)", dur: 0.72, loop: true, groundAssist: true, balance: "dynamique",
    status: "prototype — ordres de grandeur du cycle de course (Novacheck 1998) à vérifier ; la course réelle se fera de 3/4 et de dos",
    fn: (t) => { const P = {}, ph = (t / 0.72) % 1;
      // phases (jambe) : contact, mi-appui, décollement, début, milieu et fin d'oscillation
      const K = [[0, 30, 20, 0], [.15, 12, 40, 15], [.35, -15, 25, -25], [.55, 0, 95, -10], [.75, 40, 110, 0], [.9, 48, 45, 5], [1, 30, 20, 0]];
      const at = (x) => { let i = 0; while (K[i + 1][0] < x) i++; const a = K[i], b = K[i + 1], u = (x - a[0]) / (b[0] - a[0]), e = u * u * (3 - 2 * u); return [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * e); };
      for (const [s, o] of [["l", 0], ["r", .5]]) { const [h, k, a] = at((ph + o) % 1); P[`femur_${s}.flex`] = h; P[`tibia_${s}.flex`] = k; P[`talus_${s}.flex`] = a; }
      const w = 2 * Math.PI * ph; P["arm_l.elev"] = -32 * Math.cos(w) + 5; P["arm_r.elev"] = 32 * Math.cos(w) + 5; P["ulna_l.flex"] = 95; P["ulna_r.flex"] = 95;
      P.pelvis = 10; P["spine.thoracic"] = 6; P["spine.cervical"] = -12; return P; } },
  kick: { name: "Coup de pied de face (test de combat)", dur: 2.2, loop: true, status: "prototype — technique non validée", contacts: ["pied droit (éloigné) planté"],
    keys: [
      { t: 0, p: { "ik.foot_r.on": true, "root.x": 0, "root.y": 0, pelvis: 0, "femur_l.flex": 0, "tibia_l.flex": 0, "talus_l.flex": 0, "arm_l.elev": 20, "arm_r.elev": 35, "ulna_l.flex": 120, "ulna_r.flex": 120 } },
      { t: 0.6, p: { "ik.foot_r.on": true, "root.x": 25, "root.y": 30, pelvis: -6, "femur_l.flex": 95, "tibia_l.flex": 120, "talus_l.flex": -10, "arm_l.elev": 25, "arm_r.elev": 40, "ulna_l.flex": 125, "ulna_r.flex": 125 } },
      { t: 0.9, p: { "ik.foot_r.on": true, "root.x": 45, "root.y": 25, pelvis: -14, "spine.thoracic": -6, "femur_l.flex": 100, "tibia_l.flex": 5, "talus_l.flex": -35, "toes_l.ext": 45, "arm_l.elev": 15, "arm_r.elev": 45, "ulna_l.flex": 125, "ulna_r.flex": 125 } },
      { t: 1.3, p: { "ik.foot_r.on": true, "root.x": 25, "root.y": 30, pelvis: -6, "femur_l.flex": 95, "tibia_l.flex": 120, "talus_l.flex": -10, "arm_l.elev": 25, "arm_r.elev": 40, "ulna_l.flex": 125, "ulna_r.flex": 125 } },
      { t: 2.2, p: { "ik.foot_r.on": true, "root.x": 0, "root.y": 0, pelvis: 0, "femur_l.flex": 0, "tibia_l.flex": 0, "talus_l.flex": 0, "arm_l.elev": 20, "arm_r.elev": 35, "ulna_l.flex": 120, "ulna_r.flex": 120 } },
    ] },
};
/* Poses de test des articulations à risque (directive §58, §66) */
export const TESTS = {
  main_ouverte: { name: "Main proche : ouverte (tranche)", p: { ...MAIN_BRAS } },
  main_demi: { name: "Main proche : demi-fermée", p: { ...MAIN_BRAS, "main_l.fermeture": 0.5, "main_l.pouce.flex": 0.4 } },
  main_fermee: { name: "Main proche : fermée (sans solveur de contact)", p: { ...MAIN_BRAS, "main_l.fermeture": 1, "main_l.pouce.flex": 1 } },
  main_index: { name: "Main proche : index fléchi seul", p: { ...MAIN_BRAS, "main_l.doigts.index": 1 } },
  main_extension: { name: "Main proche : doigts en extension, pouce écarté", p: { ...MAIN_BRAS, "main_l.fermeture": -0.3, "main_l.pouce.abduction": 60 } },
  main_poignet_flex: { name: "Main proche : poignet fléchi 70°", p: { ...MAIN_BRAS, "main_l.poignet": 70 } },
  main_poignet_ext: { name: "Main proche : poignet en extension 70°", p: { ...MAIN_BRAS, "main_l.poignet": -70 } },
  neutre: { name: "Pose de référence (comparaison avec P00)", p: {} },
  coude: { name: "Coude 150° (bras devant à 90°)", p: { "arm_l.elev": 90, "ulna_l.flex": 150 } },
  epaule60: { name: "Épaule 60° (élévation avant)", p: { "arm_l.elev": 60, "ulna_l.flex": 10 } },
  epaule90: { name: "Épaule 90° (bras à l'horizontale)", p: { "arm_l.elev": 90, "ulna_l.flex": 10 } },
  epaule: { name: "Épaule 170° (bras au-dessus de la tête)", p: { "arm_l.elev": 170, "ulna_l.flex": 10 } },
  epaule_ext: { name: "Épaule en extension 55°", p: { "arm_l.elev": -55, "ulna_l.flex": 20 } },
  genou: { name: "Genou 150° (squat très profond)", p: { "ik.foot_l.on": true, "ik.foot_r.on": true, "root.x": 120, "root.y": 470, pelvis: 30, "spine.thoracic": 10, "arm_l.elev": 80, "arm_r.elev": 80 } },
  hanche: { name: "Hanche 120°, genou fléchi (montée de genou)", p: { "femur_l.flex": 120, "tibia_l.flex": 110, "talus_l.flex": -15, "ik.foot_r.on": true } },
  fente: { name: "Fente (genou avant 90°, genou arrière 95° ; pose FK approximative, pieds non contraints)", p: { "root.y": 300, "femur_l.flex": 88, "tibia_l.flex": 92, "femur_r.flex": -15, "tibia_r.flex": 95, "toes_r.ext": 40, "arm_l.elev": -10, "ulna_l.flex": 30 } },
  bassin_av: { name: "Bassin en antéversion 20°", p: { pelvis: 20, "ik.foot_l.on": true, "ik.foot_r.on": true, "spine.lumbar": -20 } },
  bassin_re: { name: "Bassin en rétroversion 20°", p: { pelvis: -20, "ik.foot_l.on": true, "ik.foot_r.on": true, "spine.lumbar": 20 } },
  colonne_f: { name: "Colonne en flexion (enroulement)", p: { "spine.lumbar": 45, "spine.thoracic": 40, "spine.cervical": 35, head: 15, gravityArms: true } },
  colonne_e: { name: "Colonne en extension", p: { "spine.lumbar": -40, "spine.thoracic": -20, "spine.cervical": -30, head: -10, gravityArms: true } },
  pointe: { name: "Pied en propulsion (talon levé 40°)", fn: (rig) => CLIPS.calf.fn(1.5, rig) },
  pompe: { name: "Pompe, position haute (limite connue : main)", fn: (rig) => pushupTop(rig) },
};
function pushupTop(rig) {
  // corps gainé incliné de ~15° ; pointes de pieds au sol ; mains sous les épaules
  const P = { "root.rot": -74, "talus_l.flex": -45, "talus_r.flex": -45, "toes_l.ext": 55, "toes_r.ext": 55, "spine.cervical": -10, "ik.hand_l.on": true, "ik.hand_r.on": true, "hand_l.dev": 0 };
  const p = poseFrom(P); rig.solve(p); const tip = rig.P("toes_l", rig.V.J.TOE);
  P["root.x"] = 900 - tip[0]; P["root.y"] = rig.V.groundY - 6 - tip[1];
  const q = poseFrom(P); rig.solve(q); const sh = rig.H[rig.idx["humerus_l"]];
  P["ik.hand_l.x"] = sh[0] - 10; P["ik.hand_l.y"] = rig.V.groundY - 70; P["ik.hand_r.x"] = sh[0] - 3; P["ik.hand_r.y"] = rig.V.groundY - 73;
  return P;
}
/* évaluation d'un clip au temps t → pose résolue (avec assistance au contact du sol si demandée) */
export function evalClip(clip, t, rig) {
  const params = clip.fn ? clip.fn(t, rig) : sampleKeys(clip.keys, t);
  const pose = poseFrom(params); pose.balance = clip.balance; if (clip.equipment) pose.equipment = clip.equipment; if (rig.modeOverride) pose.constraintMode = rig.modeOverride; rig.solve(pose);
  // équilibre STATIQUE : le bassin est asservi pour garder le centre de masse au-dessus de l'appui ;
  // mouvements DYNAMIQUES (course, saut, coup de pied) : aucune contrainte forcée
  if (clip.balance === "statique") { const b = rig.supportBase(pose.equipment || []); if (b) cogAssist(rig, pose, null); }
  if (clip.groundAssist) {  // le point le plus bas des pieds touche le sol (pas de pied sous le sol)
    let low = -1e9; for (const s of ["l", "r"]) for (const [n, b] of [["HEEL", "talus"], ["BALL", "talus"], ["TOE", "toes"]]) low = Math.max(low, rig.P(`${b}_${s}`, rig.J(n, s))[1]);
    pose.root.y += rig.V.groundY - low; rig.solve(pose);
  }
  return pose;
}
