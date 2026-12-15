/* AAE — NIVEAUX 2 et 3 pour une vue : contrôleurs, solveurs FK/IK, os de déformation 2D.
 * Pipeline d'évaluation (docs/rig/RIG_ARCHITECTURE.md §Pipeline) :
 *  1 pose (données d'animation, déjà mélangées) → 2 contrôleurs (spline de colonne, rythme
 *  scapulo-huméral, pied) → 3 FK du tronc → 4 IK des membres (réécrit les valeurs LOGIQUES : FK/IK
 *  synchronisés, aucun saut au changement de mode) → 5 FK des membres → 6 contrôle des limites
 *  (signalées, pas de correction silencieuse) → 7 centre de masse et appuis → transformations de peau.
 */
import { BY_ID, SEG_MASS } from "./anatomy.js";
import { handGeometry, applyHandControllers, LIMITES_MAIN, mainNeutre } from "./hand.js";

const VERT = ["l5", "l4", "l3", "l2", "l1", "t12", "t11", "t10", "t9", "t8", "t7", "t6", "t5", "t4", "t3", "t2", "t1", "c7", "c6", "c5", "c4", "c3", "c2", "c1"];
const REGION = { lumbar: VERT.slice(0, 5), thoracic: VERT.slice(5, 17), cervical: VERT.slice(17) };
const WPW = Object.fromEntries(VERT.map((v) => [v, BY_ID[v].dof["flexion+extension (cumul)"].max]));
export const D2R = Math.PI / 180;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], len = (a) => Math.hypot(a[0], a[1]);
const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const rot = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * v[0] - s * v[1], s * v[0] + c * v[1]]; };
const ang = (v) => Math.atan2(v[1], v[0]);
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

/* Limites articulaires signées (axe plan de la vue) dérivées de anatomy.js. null = non sourcé : pas de contrôle. */
function lim(id, axis) {
  const d = BY_ID[id.replace(/_(l|r)$/, "_l")]?.dof || {}; const g = (k) => d[k]?.max ?? null;
  switch (axis) {
    case "flex": if (id.startsWith("humerus")) return [-g("extension"), g("flexion")];
      if (id.startsWith("femur")) return [-g("extension"), g("flexion")];
      if (id.startsWith("ulna") || id.startsWith("tibia")) return [0, g("flexion")];
      if (id.startsWith("talus")) return [-g("flexion plantaire"), g("flexion dorsale")];
      return null;
    case "ext": if (id.startsWith("toes")) return [-g("flexion MTP (gros orteil)"), g("extension MTP (gros orteil)")]; return null;
    case "dev": if (id.startsWith("hand")) return [-g("déviation ulnaire"), g("déviation radiale")]; return null;
  }
  return null;
}

/* BORNES DURES : sécurité du solveur et non-inversion anatomique (pas des valeurs physiologiques).
 * Seules ces bornes corrigent la pose ; les amplitudes publiées (souples) ne font qu'avertir. */
export const HARD = { femur: [-45, 145], tibia: [-5, 165], talus: [-65, 45], toes: [-50, 90], humerus: [-80, 185], ulna: [-5, 160], hand: [-40, 30], handFlex: [-100, 95] /* poignet dans le plan de la tranche : la pompe demande environ 90° d'extension */, vert: 2.5 /* × amplitude WP du segment */ };
function hardClamp(key, val) {
  const [id, ax] = key.split("."); const bn = id.replace(/_(l|r)$/, "");
  let L = HARD[bn]; if (/^(l|t|c)\d+$/.test(id)) L = [-HARD.vert * WPW[id], HARD.vert * WPW[id]];
  if (bn === "hand" && ax === "flex") L = HARD.handFlex;
  if (!L || !(ax === "flex" || ax === "ext" || ax === "dev")) return val;
  return Math.min(L[1], Math.max(L[0], val));
}
/* LIMITES CONTEXTUELLES (configurables). Les amplitudes AAOS sont PASSIVES, hors charge. En charge
 * (pied planté), la dorsiflexion de cheville est nettement plus grande : test de fente en charge
 * 38,8 ± 5,2° (inclinomètre ; Konor et al. 2012, IJSPT 7(3)), norme citée 30–50° ; déplacement de
 * dorsiflexion au squat 32 ± 6° chez les sujets à mobilité normale (Dill et al. 2014, J Athl Train 49(6)).
 * Limite en charge retenue : moyenne + 1 écart type ≈ 44°, arrondie à 45°. Voir RIG_PLAN_ET_TESTS.md. */
export const LIMITS_LOADED = { "talus.flex": { max: 45, src: "Konor 2012 (fente en charge 38,8 ± 5,2°) ; Dill 2014 (squat 32 ± 6°)" } };
/* MODES DE CONTRAINTES (audit 15/12) — 4 catégories :
 *  stabilite     : bornes dures HARD (anti-inversion, stabilité du solveur) — appliquées dans TOUS les modes ;
 *  anatomique    : au-delà de l'amplitude de référence — CORRIGÉ en mode "anatomique", signalé sinon ;
 *  artistique    : dépassement volontaire conservé (mode "artistique" ou "debogage") — signalé ;
 *  avertissement : proche de la limite (≥ 90 % de l'amplitude, ≥ 80 % en débogage) — jamais corrigé. */
export const CONSTRAINT_MODES = ["anatomique", "artistique", "debogage"];
export function neutralPose() {
  return {
    root: { x: 0, y: 0, rot: 0 },
    v: {},                                   // valeurs LOGIQUES 'os.axe' en degrés
    ctl: {                                   // NIVEAU 2 — contrôleurs
      pelvisAnte: 0,                         // antéversion (+) / rétroversion (-) du bassin, tout le corps suit (inclinaison du buste)
      pelvisTilt: 0,                         // bascule du bassin SUR PLACE : antéversion (+) / rétroversion (-), compensée par les lombaires (le thorax reste) et par les hanches (les jambes restent)
      spine: { lumbar: 0, thoracic: 0, cervical: 0 }, head: 0,   // flexion (+) totale par région (spline)
      arm_l: { elev: 0, rhythm: true, elevShoulder: 0, protract: 0 }, arm_r: { elev: 0, rhythm: true, elevShoulder: 0, protract: 0 },
      ik: {
        foot_l: { on: false, w: 1, x: 470, y: 1405, pitch: 0, toeFlat: true }, foot_r: { on: false, w: 1, x: 477, y: 1402, pitch: 0, toeFlat: true },
        hand_l: { on: false, w: 1, x: 548, y: 700 }, hand_r: { on: false, w: 1, x: 555, y: 697 },
      },
      main_l: mainNeutre(), main_r: mainNeutre(),   // mains articulées (src/hand.js) : vue, fermeture, doigts, pouce, poignet
      gravityArms: false,                    // les bras pendent verticalement (coordination automatique)
    },
  };
}

export class Rig {
  constructor(view) {
    this.V = view; const J = view.J; this.bones = []; this.idx = {};
    const mk = (id, parent, head, f = {}) => { const b = Object.assign({ id, parent, head: head.slice(), i: this.bones.length }, f); this.bones.push(b); this.idx[id] = b.i; return b; };
    mk("pelvis", null, J.HIP);
    // colonne : têtes réparties le long de la courbe LS → TL → T7 → CT → AO
    const pts = []; const seg = (a, b, n) => { for (let k = 0; k < n; k++) pts.push(lerp(a, b, k / n)); };
    seg(J.LS, J.TL, 5); seg(J.TL, J.T7, 6); seg(J.T7, J.CT, 6); seg(J.CT, J.AO, 7);
    let p = "pelvis"; VERT.forEach((v, k) => { mk(v, p, pts[k], { vert: true }); p = v; });
    mk("skull", "c1", J.AO);
    for (const s of ["l", "r"]) {
      const o = s === view.near ? [0, 0] : view.farOffset, P = (q) => add(q, o);
      mk(`femur_${s}`, "pelvis", P(J.HIP), { side: s }); mk(`tibia_${s}`, `femur_${s}`, P(J.KNEE), { side: s });
      mk(`talus_${s}`, `tibia_${s}`, P(J.ANK), { side: s }); mk(`toes_${s}`, `talus_${s}`, P(J.BALL), { side: s });
      mk(`scap_${s}`, "t3", P(J.SH), { side: s }); mk(`humerus_${s}`, `scap_${s}`, P(J.SH), { side: s });
      mk(`ulna_${s}`, `humerus_${s}`, P(J.ELB), { side: s }); mk(`hand_${s}`, `ulna_${s}`, P(J.WRI), { side: s });
    }
    // MAIN ARTICULÉE (src/hand.js) : 15 os par main déclarée dans view.main (14 phalanges + métacarpien mobile du pouce)
    this.mains = {}; for (const s of view.main?.cotes || []) { const g = this.mains[s] = handGeometry(view, s); this.bones[this.idx[`hand_${s}`]].flexSgn = g.sigma;
      for (const b of g.bones) mk(b.id, b.parent, b.head, { side: s, doigt: b }); }
    this.n = this.bones.length;
    this.phi = new Float64Array(this.n); this.H = this.bones.map((b) => b.head.slice()); this.T = new Float64Array(this.n * 4);
  }
  J(name, side) { const q = this.V.J[name]; return side && side !== this.V.near ? add(q, this.V.farOffset) : q; }

  /* 2. contrôleurs → valeurs logiques */
  applyControllers(pose) {
    const v = pose.v, c = pose.ctl;
    const tilt = c.pelvisTilt || 0; v["pelvis.ante"] = c.pelvisAnte + tilt; v["pelvis.tilt"] = tilt;
    for (const [r, list] of Object.entries(REGION)) {          // spline de colonne : répartition pondérée (WP)
      const tot = list.reduce((a, k) => a + WPW[k], 0);
      for (const k of list) v[`${k}.flex`] = ((c.spine[r] || 0) - (r === "lumbar" ? tilt : 0)) * WPW[k] / tot;   // coordination lombo-pelvienne : l'antéversion creuse les lombaires
    }
    v["skull.flex"] = c.head;
    for (const s of ["l", "r"]) {                                // rythme scapulo-huméral (INMAN, ~2:1 après 30°)
      const a = c[`arm_${s}`]; const e = a.elev;
      const scap = a.rhythm ? Math.max(0, e - 30) / 3 : 0;
      v[`scapula_${s}.upward`] = scap; v[`humerus_${s}.flex`] = e - scap;
      v[`clavicle_${s}.elev`] = a.elevShoulder; v[`clavicle_${s}.protr`] = a.protract;
    }
    for (const s of Object.keys(this.mains)) applyHandControllers(v, c[`main_${s}`], s);
  }
  local(b, v) {   // angle plan local (radians) d'un os de déformation, depuis les valeurs logiques
    const id = b.id, g = (k) => v[k] || 0;
    if (id === "pelvis") return 0; // l'antéversion est portée par la racine du bassin (voir fk)
    if (b.vert) return -g(`${id}.flex`) * D2R;
    if (id === "skull") return -g("skull.flex") * D2R;
    if (b.doigt) { const q = b.doigt; return q.sgn * ((v[`${id}.${q.axe}`] ?? q.repos) - q.repos) * D2R; }   // même loi pour les 15 os de la main
    const [bn, s] = id.split("_");
    switch (bn) {
      case "femur": return (g(`${id}.flex`) + g("pelvis.tilt")) * D2R;   // la bascule du bassin sur place fléchit d'autant la hanche
      case "tibia": return -g(`${id}.flex`) * D2R;
      case "talus": return g(`${id}.flex`) * D2R;
      case "toes": return g(`${id}.ext`) * D2R;
      case "scap": return 0;
      case "humerus": return (g(`humerus_${s}.flex`) + g(`scapula_${s}.upward`)) * D2R; // angle visible = GH + omoplate
      case "ulna": return g(`${id}.flex`) * D2R;
      case "hand": return (g(`${id}.dev`) + (b.flexSgn || 0) * g(`${id}.flex`)) * D2R;   // déviation (vue de dos) + flexion palmaire (vue par la tranche)
    }
    return 0;
  }
  trans(b, v) {   // translation locale (repère de repos du parent), en px
    if (!b.id.startsWith("scap_")) return [0, 0];
    const s = b.id.slice(-1), up = v[`scapula_${s}.upward`] || 0, el = v[`clavicle_${s}.elev`] || 0, pr = v[`clavicle_${s}.protr`] || 0;
    // omoplate ≈ rayon 60 px, clavicule ≈ 120 px (0,086 H) : approximation géométrique documentée
    return [-120 * Math.sin(pr * D2R) - 10 * Math.sin(up * D2R), -60 * Math.sin(up * D2R) - 120 * Math.sin(el * D2R)];
  }
  /* FK d'un os (parent déjà évalué) */
  fkBone(b, v, pose) {
    const i = b.i;
    if (b.parent === null) {
      this.phi[i] = (-(v["pelvis.ante"] || 0) + pose.root.rot) * D2R;
      this.H[i] = [b.head[0] + pose.root.x, b.head[1] + pose.root.y];
    } else {
      const pi = this.idx[b.parent];
      this.phi[i] = this.phi[pi] + this.local(b, v);
      this.H[i] = this.apply(pi, add(b.head, this.trans(b, v)));
    }
    const c = Math.cos(this.phi[i]), s = Math.sin(this.phi[i]);
    // transformation de peau : p' = H' + R(phi)(p - H)  ->  p' = R p + t
    this.T[i * 4] = c; this.T[i * 4 + 1] = s; this.T[i * 4 + 2] = this.H[i][0] - (c * b.head[0] - s * b.head[1]); this.T[i * 4 + 3] = this.H[i][1] - (s * b.head[0] + c * b.head[1]);
  }
  apply(i, p) { const T = this.T, k = i * 4; return [T[k] * p[0] - T[k + 1] * p[1] + T[k + 2], T[k + 1] * p[0] + T[k] * p[1] + T[k + 3]]; }
  fkFrom(id, v, pose) { const stack = [this.idx[id]]; while (stack.length) { const i = stack.shift(); this.fkBone(this.bones[i], v, pose); for (const b of this.bones) if (b.parent === this.bones[i].id) stack.push(b.i); } }

  /* IK analytique à deux segments ; front = +1 : l'articulation médiane passe devant (genou), -1 : derrière (coude).
   * Cas limites traités (audit 15/12) :
   *  - cible trop loin (d > L1+L2) : bras tendu vers la cible, erreur = d - (L1+L2), statut "trop_loin" ;
   *  - cible trop proche (d < |L1-L2|) : chaîne repliée au minimum, erreur = |L1-L2| - d, statut "trop_pres" ;
   *  - cible sur la racine (d ≈ 0) : direction de secours = dernière direction valide de cette chaîne
   *    (sinon direction de repos), statut "origine" : jamais de NaN ni de saut de côté ;
   *  - l'erreur est la distance RÉELLE entre l'extrémité obtenue et la cible. */
  twoBone(rootPos, target, L1, L2, front, key = null) {
    const d = sub(target, rootPos), dl = len(d), EPS = 1e-6;
    this.lastDir = this.lastDir || {};
    let dir;
    if (dl > EPS) dir = [d[0] / dl, d[1] / dl];
    else dir = (key && this.lastDir[key]) || [0, 1];   // repli : dernière direction connue, sinon vers le bas (repos)
    if (key && dl > EPS) this.lastDir[key] = dir;
    const lo = Math.abs(L1 - L2), hi = L1 + L2;
    const reach = Math.min(Math.max(dl, lo + 1e-6), hi - 1e-6);
    // IK « souple » : près de l'extension complète ou du repli complet, acos a une pente infinie (le genou
    // ou le coude « saute »). On adoucit le cosinus près de ±1 : u' = sqrt(u² + ε²). Prix : la chaîne n'est
    // jamais parfaitement droite (≈ 2·acos(1-ε)), et l'écart résiduel est publié dans err.
    const c0 = Math.min(1, Math.max(-1, (L1 * L1 + reach * reach - L2 * L2) / (2 * L1 * reach))), eps = this.ikSoft ?? 0.0005;
    const cs = Math.sign(c0 || 1) * (1 - Math.sqrt((1 - Math.abs(c0)) ** 2 + eps * eps));   // ≈ c0 loin des bornes (écart ε²/2u)
    const a = Math.acos(Math.min(1, Math.max(-1, cs))), b = Math.atan2(dir[1], dir[0]);
    const cands = [b + a, b - a].map((t) => add(rootPos, [L1 * Math.cos(t), L1 * Math.sin(t)]));
    // côté du pli : défini par rapport à l'avant (-x) ; si la cible est alignée avec l'avant, on garde le côté précédent
    const fwd = [-1, 0], cross = (u, q) => Math.sign(u[0] * q[1] - u[1] * q[0]);
    let want = cross(dir, fwd) * front; if (want === 0) want = (key && this.lastSide?.[key]) || front;
    this.lastSide = this.lastSide || {}; if (key) this.lastSide[key] = want;
    const mid = cross(dir, sub(cands[0], rootPos)) === want ? cands[0] : cands[1];
    const rp = add(rootPos, [dir[0] * reach, dir[1] * reach]), m2 = sub(rp, mid), l2 = len(m2) || 1;
    const end = add(mid, [m2[0] / l2 * L2, m2[1] / l2 * L2]);
    const err = len(sub(end, target));
    const status = dl <= EPS ? "origine" : dl > hi ? "trop_loin" : dl < lo ? "trop_pres" : "ok";
    return { mid, end, err, status };
  }
  ikLeg(s, pose, v) {
    const f = pose.ctl.ik[`foot_${s}`]; if (!f.on) return null;
    const hip = this.H[this.idx[`femur_${s}`]], K = this.J("KNEE", s), A = this.J("ANK", s), Bp = this.J("BALL", s), Hp = this.J("HIP", s);
    const phiF = -f.pitch * D2R, ball = [f.x, f.y];
    const ank = add(ball, rot(sub(A, Bp), phiF));
    const u1 = sub(K, Hp), u2 = sub(A, K); const r = this.twoBone(hip, ank, len(u1), len(u2), +1, `leg_${s}`); this.ikStatus[`foot_${s}`] = r.status;
    const pP = this.phi[this.idx["pelvis"]];
    const pF = ang(sub(r.mid, hip)) - ang(u1), pT = ang(sub(r.end, r.mid)) - ang(u2);
    const w = f.w ?? 1, mix = (key, val) => { v[key] = (1 - w) * (v[key] || 0) + w * val; };   // passage progressif FK↔IK
    mix(`femur_${s}.flex`, wrap(pF - pP) / D2R - (v["pelvis.tilt"] || 0)); mix(`tibia_${s}.flex`, -wrap(pT - pF) / D2R);
    mix(`talus_${s}.flex`, wrap(phiF - pT) / D2R); if (f.toeFlat) mix(`toes_${s}.ext`, Math.max(0, f.pitch));
    return r.err;
  }
  ikArm(s, pose, v) {
    const h = pose.ctl.ik[`hand_${s}`]; if (!h.on) return null;
    const sh = this.H[this.idx[`humerus_${s}`]], E = this.J("ELB", s), W = this.J("WRI", s), S = this.J("SH", s);
    const u1 = sub(E, S), u2 = sub(W, E); const r = this.twoBone(sh, [h.x, h.y], len(u1), len(u2), -1, `arm_${s}`); this.ikStatus[`hand_${s}`] = r.status;
    const pS = this.phi[this.idx[`scap_${s}`]], up = v[`scapula_${s}.upward`] || 0;
    const pH = ang(sub(r.mid, sh)) - ang(u1), pU = ang(sub(r.end, r.mid)) - ang(u2);
    const w = h.w ?? 1, mix = (key, val) => { v[key] = (1 - w) * (v[key] || 0) + w * val; };
    mix(`humerus_${s}.flex`, wrap(pH - pS) / D2R - up); mix(`ulna_${s}.flex`, wrap(pU - pH) / D2R);
    return r.err;
  }
  /* pose complète */
  solve(pose) {
    const v = pose.v; this.applyControllers(pose);
    this.mode = pose.constraintMode || this.defaultMode || "artistique";
    this.report = { stabilite: [], anatomique: [], artistique: [], avertissement: [] }; this.violations = []; this.clamped = [];
    this.constrain(v, pose, (id) => /^(l|t|c)\d+$/.test(id) || id === "skull");
    // 3. FK du tronc (bassin, colonne, tête, omoplates)
    this.fkBone(this.bones[0], v, pose);
    for (const k of [...VERT, "skull", "scap_l", "scap_r"]) this.fkBone(this.bones[this.idx[k]], v, pose);
    // coordination : bras pendants (gravité) si demandé
    if (pose.ctl.gravityArms) for (const s of ["l", "r"]) { const tilt = -this.phi[this.idx["t3"]] / D2R; v[`humerus_${s}.flex`] = tilt - (v[`scapula_${s}.upward`] || 0) + (pose.ctl[`arm_${s}`].elev || 0); }
    // 4. IK des membres (réécrit les valeurs logiques)
    this.errs = {}; this.ikStatus = {};
    for (const s of ["l", "r"]) { this.fkBone(this.bones[this.idx[`femur_${s}`]], v, pose); const e = this.ikLeg(s, pose, v); if (e !== null) this.errs[`foot_${s}`] = e; }
    for (const s of ["l", "r"]) { this.fkBone(this.bones[this.idx[`humerus_${s}`]], v, pose); const e = this.ikArm(s, pose, v); if (e !== null) this.errs[`hand_${s}`] = e; }
    // 4b. contraintes (stabilité + anatomie selon le mode) sur les membres, après l'IK
    this.constrain(v, pose, (id) => !/^(l|t|c)\d+$/.test(id) && id !== "skull");
    // 5. FK des membres
    for (const s of ["l", "r"]) for (const k of ["femur", "tibia", "talus", "toes", "humerus", "ulna", "hand"]) this.fkBone(this.bones[this.idx[`${k}_${s}`]], v, pose);
    for (const b of this.bones) if (b.doigt) this.fkBone(b, v, pose);
    // 6. contacts vérifiés APRÈS toutes les corrections (IK, bornes, contraintes)
    this.contacts = {}; const ik = pose.ctl.ik;
    for (const s of ["l", "r"]) {
      const f = ik[`foot_${s}`]; if (f.on) { const q = this.P(`talus_${s}`, this.J("BALL", s)); this.contacts[`foot_${s}`] = { target: [f.x, f.y], actual: q, err: Math.hypot(q[0] - f.x, q[1] - f.y), ik: this.ikStatus[`foot_${s}`] }; }
      const h = ik[`hand_${s}`]; if (h.on) { const q = this.H[this.idx[`hand_${s}`]]; this.contacts[`hand_${s}`] = { target: [h.x, h.y], actual: q, err: Math.hypot(q[0] - h.x, q[1] - h.y), ik: this.ikStatus[`hand_${s}`] }; }
    }
    for (const [k, c] of Object.entries(this.contacts)) this.errs[k] = c.err;   // l'erreur publiée est celle d'après corrections
    // 7. centre de masse
    this.com = this.centerOfMass();
    // 8. phase d'appui : aérien (aucun appui), dynamique (déclaré par l'animation), statique sinon
    this.phase = !this.supportBase(pose.equipment || []) ? "aérien" : pose.balance === "dynamique" ? "dynamique" : "statique";
    return this;
  }
  /* limite anatomique d'une valeur logique, selon le contexte (pied en charge) et les surcharges de la vue */
  limitOf(key, pose) {
    const [id, ax] = key.split("."); let L = lim(id, ax), src = "AAOS (passif)";
    if (/^(l|t|c)\d+$/.test(id)) { L = [-WPW[id], WPW[id]]; src = "White & Panjabi"; }
    if (id === "skull") L = [-25, 25];
    const bn = id.replace(/_(l|r)$/, ""), side = id.match(/_(l|r)$/)?.[1];
    const ld = LIMITS_LOADED[`${bn}.${ax}`];
    if (ld && side && pose.ctl.ik[`foot_${side}`]?.on) { L = [L ? L[0] : null, ld.max]; src = "en charge : " + ld.src; }
    const o = (this.V.limits || {})[`${bn}.${ax}`] || (this.mains[side] ? LIMITES_MAIN[`${bn}.${ax}`] : null); if (o) { L = o.range; src = o.src || "surcharge de la vue"; }
    return L && L[0] !== null && L[1] !== null ? { L, src } : null;
  }
  constrain(v, pose, filter) {
    const mode = this.mode, warnAt = mode === "debogage" ? 0.8 : 0.9;
    for (const [key, val0] of Object.entries(v)) {
      const id = key.split(".")[0]; if (!filter(id)) continue; let val = val0;
      const h = hardClamp(key, val); if (h !== val) { this.report.stabilite.push({ key, from: +val.toFixed(1), to: h }); this.clamped.push({ key, from: +val.toFixed(1), to: h }); val = h; }
      const lm = this.limitOf(key, pose);
      if (lm) { const [lo, hi] = lm.L;
        if (val < lo - 0.5 || val > hi + 0.5) {
          const rec = { key, val: +val.toFixed(1), lim: lm.L, src: lm.src }; this.violations.push(rec);
          if (mode === "anatomique") { const c = Math.min(hi, Math.max(lo, val)); this.report.anatomique.push({ ...rec, to: c }); val = c; }
          else this.report.artistique.push(rec);
        } else if (hi > 0 && val > hi * warnAt || lo < 0 && val < lo * warnAt) this.report.avertissement.push({ key, val: +val.toFixed(1), lim: lm.L, src: lm.src });
      }
      v[key] = val;
    }
  }
  P(id, p) { return this.apply(this.idx[id], p); }
  centerOfMass() {
    const J = this.V.J; let m = 0, x = 0, y = 0;
    const acc = (mass, p) => { m += mass; x += mass * p[0]; y += mass * p[1]; };
    acc(SEG_MASS.headneck.m, this.P("skull", J.HEADC));
    acc(SEG_MASS.trunk.m, this.P("t12", lerp(J.HIP, J.SH, .5)));
    for (const s of ["l", "r"]) {
      const j = (n) => this.J(n, s);
      acc(SEG_MASS.upperarm.m, this.P(`humerus_${s}`, lerp(j("SH"), j("ELB"), SEG_MASS.upperarm.com)));
      acc(SEG_MASS.forearm.m, this.P(`ulna_${s}`, lerp(j("ELB"), j("WRI"), SEG_MASS.forearm.com)));
      acc(SEG_MASS.hand.m, this.P(`hand_${s}`, lerp(j("WRI"), j("HTIP"), SEG_MASS.hand.com)));
      acc(SEG_MASS.thigh.m, this.P(`femur_${s}`, lerp(j("HIP"), j("KNEE"), SEG_MASS.thigh.com)));
      acc(SEG_MASS.leg.m, this.P(`tibia_${s}`, lerp(j("KNEE"), j("ANK"), SEG_MASS.leg.com)));
      acc(SEG_MASS.foot.m, this.P(`talus_${s}`, lerp(j("ANK"), lerp(j("HEEL"), j("BALL"), .5), .5)));
    }
    return [x / m, y / m];
  }
  supportBase(extra = []) {   // appuis au sol : talons, bases des orteils, pointes, MAINS (+ équipements via extra)
    const pts = [], gy = this.V.groundY;
    for (const s of ["l", "r"]) for (const [n, b] of [["HEEL", "talus"], ["BALL", "talus"], ["TOE", "toes"], ["WRI", "hand"], ["HTIP", "hand"]]) { const q = this.P(`${b}_${s}`, this.J(n, s)); if (q[1] > gy - (n === "WRI" ? 80 : 25)) pts.push(q); }
    for (const q of extra) pts.push(q);
    return pts.length ? [Math.min(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[0]))] : null;
  }
}
/* Asservissement du bassin : déplace la racine pour amener la projection du centre de masse sur une cible
 * (par défaut le milieu de la base d'appui). À n'utiliser que pour l'équilibre STATIQUE ou quasi statique. */
export function cogAssist(rig, pose, targetX = null, iters = 4) {
  for (let i = 0; i < iters; i++) {
    rig.solve(pose); const sb = rig.supportBase(pose.equipment || []); if (!sb) return;
    const tx = targetX ?? (sb[0] + sb[1]) / 2, dx = tx - rig.com[0]; if (Math.abs(dx) < 0.5) return; pose.root.x += dx * 1.1;
  }
  rig.solve(pose);
}
export { VERT, REGION, WPW };
