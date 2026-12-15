/* Anatomical Animation Engine (AAE) — NIVEAU 1 : squelette anatomique logique.
 * Indépendant des sprites, des vues et du moteur de rendu. Source de vérité unique :
 * la matrice anatomique (docs/rig/RIG_MATRICE_ANATOMIQUE.md) est GÉNÉRÉE depuis ce fichier
 * (tools/gen_matrix.mjs). Ne pas éditer la matrice à la main.
 *
 * Conventions (voir docs/rig/RIG_ARCHITECTURE.md §Nommage) :
 *  - identifiants stables, en minuscules, côté anatomique réel en suffixe : _l (gauche), _r (droit) ;
 *  - un os anatomique porte les degrés de liberté de son articulation PROXIMALE
 *    (ex. femur_l porte la hanche gauche, tibia_l porte le genou gauche) ;
 *  - angles en degrés, mouvements nommés en vocabulaire anatomique (flexion, abduction...) ;
 *  - kind : 'root' (racine/orientation), 'anat' (articulation anatomique), 'aux' (os auxiliaire,
 *    torsion, rotule pilotée...), 'def' (os de déformation musculaire), 'sec' (secondaire : cheveux,
 *    vêtements), 'sock' (point d'attache d'accessoire).
 *  - Les contrôleurs (niveau 2) sont dans controls.js ; les liaisons graphiques (niveau 4) dans views/.
 *
 * Amplitudes : uniquement des valeurs publiées, avec leur source (clé SRC). Quand aucune source
 * fiable n'est disponible ici, la valeur est null et le statut « à sourcer » : on n'invente rien.
 */

export const SRC = {
  AAOS: "AAOS — Greene & Heckman (1994), The Clinical Measurement of Joint Motion ; valeurs moyennes adultes actives",
  WP: "White & Panjabi (1990), Clinical Biomechanics of the Spine, valeurs représentatives par segment (flexion+extension cumulées)",
  WINTER: "Winter (2009), Biomechanics and Motor Control of Human Movement, 4e éd., tableau 4.1 (d'après Dempster 1955) et fig. 4.1 (Drillis & Contini)",
  INMAN: "Inman, Saunders & Abbott (1944), rythme scapulo-huméral ≈ 2:1 au-delà des ~30 premiers degrés",
  HEMM: "Hemmerich et al. (2006), squat complet talons au sol : flexion de genou moyenne ≈ 157° (passif, à vérifier)",
  NONE: "à sourcer",
};

/* Longueurs de référence (fraction de la taille H) — WINTER fig. 4.1 */
export const SEG_LEN = { upperarm: .186, forearm: .146, hand: .108, thigh: .245, leg: .246, foot: .152, ankleH: .039, shoulderW: .259, hipW: .191 };
/* Masses segmentaires (fraction de la masse totale) — WINTER tableau 4.1 (Dempster) ;
 * com = position du centre de masse le long du segment, depuis l'extrémité proximale. */
export const SEG_MASS = {
  hand: { m: .006, com: .506 }, forearm: { m: .016, com: .430 }, upperarm: { m: .028, com: .436 },
  foot: { m: .0145, com: .50 }, leg: { m: .0465, com: .433 }, thigh: { m: .100, com: .433 },
  headneck: { m: .081, com: 1.0 /* depuis C7-T1 jusqu'à l'oreille */ }, trunk: { m: .497, com: .50 /* grand trochanter → articulation glénohumérale */ },
};

const R = (min, max, src = "AAOS") => ({ min, max, src });
const SIDES = ["l", "r"];
const B = [];   // liste des éléments
const add = (o) => { B.push(Object.assign({ side: "c", kind: "anat", dof: {}, prio: "P0", lod: 1, views: "toutes", deform: [], ctrls: [], corr: [], deps: [], valid: "", status: "spécifié" }, o)); return o.id; };
const sfx = (id, s) => `${id}_${s}`;
const sideFr = { l: "gauche", r: "droit", c: "centre" };

/* ---------------- 8. Racine, orientation, équilibre ---------------- */
add({ id: "root", name: "Racine", region: "racine", kind: "root", parent: null, fn: "Origine du monde du personnage ; jamais animée", valid: "Reste à l'origine" });
add({ id: "global", name: "Contrôle global (translation, rotation, échelle globale)", region: "racine", kind: "root", parent: "root", fn: "Place et oriente le personnage dans la scène ; porte l'échelle globale", ctrls: ["ctl_global"], valid: "Échelle uniforme sans déformation" });
add({ id: "ground", name: "Référence du sol", region: "racine", kind: "root", parent: "global", fn: "Hauteur et pente du sol ; sert aux contacts (foot planting)", ctrls: ["ctl_ground"], valid: "Aucun pied ne passe sous le sol au repos" });
add({ id: "motion_root", name: "Racine de déplacement", region: "racine", kind: "root", parent: "global", fn: "Déplacement horizontal/vertical, sauts, réceptions, déplacement sur place ou dans l'environnement", ctrls: ["ctl_motion"], valid: "Trajectoire continue, sans saut d'image" });
add({ id: "body_orient", name: "Orientation du corps (direction de vue)", region: "racine", kind: "root", parent: "motion_root", fn: "Choisit la représentation directionnelle (8 directions) sans toucher aux données de mouvement", ctrls: ["ctl_direction"], valid: "Changer de direction ne redémarre pas l'exercice" });
add({ id: "com", name: "Centre de masse (calculé)", region: "racine", kind: "aux", parent: "motion_root", fn: "Estimé à partir des masses segmentaires (WINTER) ; affichable avec sa projection au sol", deps: ["tous les segments"], valid: "Projection dans la base de sustentation en équilibre statique" });
add({ id: "cog_ctrl", name: "Contrôle du centre de gravité", region: "racine", kind: "root", parent: "motion_root", fn: "Déplace le bassin pour amener le centre de masse sur une cible (transfert de poids)", ctrls: ["ctl_cog"], valid: "Transfert de poids sans glissement des appuis" });
add({ id: "support", name: "Référence d'appui (base de sustentation)", region: "racine", kind: "aux", parent: "ground", fn: "Polygone formé par les contacts actifs (talons, avant-pieds, mains...)", valid: "Mise à jour à chaque changement de contact" });

/* ---------------- 9. Bassin et hanches ---------------- */
add({ id: "pelvis", name: "Bassin (os coxaux + sacrum, bloc)", region: "bassin", parent: "motion_root", fn: "Racine anatomique du corps ; antéversion/rétroversion, inclinaison, rotation, translation", dof: { "antéversion(+)/rétroversion(-)": R(null, null, "NONE"), "inclinaison latérale": R(null, null, "NONE"), "rotation axiale": R(null, null, "NONE") }, ctrls: ["ctl_pelvis_master", "ctl_cog"], deform: ["def_glute_max_l", "def_glute_max_r", "def_abdomen_lower"], valid: "La taille, l'abdomen, les fessiers et le bas du dos suivent sans cassure" });
add({ id: "sacrum", name: "Sacrum", region: "bassin", parent: "pelvis", fn: "Base de la colonne ; articulation lombosacrée avec L5", lod: 2 });
add({ id: "coccyx", name: "Coccyx", region: "bassin", parent: "sacrum", fn: "Logique uniquement (aucune mobilité utile à l'animation)", prio: "P2", lod: 3, status: "spécifié (logique seul)" });
for (const s of SIDES) add({ id: sfx("ilium", s), name: `Région iliaque ${sideFr[s]}`, region: "bassin", side: s, parent: "pelvis", fn: "Repère de la crête iliaque ; élévation/abaissement de hanche (hip hike) visible", lod: 2 });

/* ---------------- 10. Colonne vertébrale (24 vertèbres présacrées) ---------------- */
/* Flexion+extension sagittale cumulée par segment (WP). Valeur portée par la vertèbre SUPÉRIEURE du segment. */
const WP_FE = { L5: 17, L4: 16, L3: 15, L2: 14, L1: 12, T12: 12, T11: 12, T10: 9, T9: 6, T8: 6, T7: 6, T6: 5, T5: 4, T4: 4, T3: 4, T2: 4, T1: 4, C7: 9, C6: 17, C5: 20, C4: 20, C3: 15, C2: 10, C1: 20 };
/* clés : mouvement entre la vertèbre et celle du dessous (L5 = L5-S1, ..., C7 = C7-T1, C1 = C1-C2 noté sur C1 par convention : voir axis) */
const vert = ["L5", "L4", "L3", "L2", "L1", "T12", "T11", "T10", "T9", "T8", "T7", "T6", "T5", "T4", "T3", "T2", "T1", "C7", "C6", "C5", "C4", "C3", "C2", "C1"];
let par = "sacrum";
for (const v of vert) {
  const reg = v[0] === "L" ? "colonne lombaire" : v[0] === "T" ? "colonne thoracique" : "colonne cervicale";
  const nm = v === "C1" ? "Atlas (C1)" : v === "C2" ? "Axis (C2)" : `Vertèbre ${v}`;
  const below = v === "L5" ? "S1" : vert[vert.indexOf(v) - 1];
  add({ id: v.toLowerCase(), name: nm, region: reg, parent: par, fn: `Segment ${v}-${below} ; reçoit sa part de courbure par la spline de colonne`,
    dof: { "flexion+extension (cumul)": { min: null, max: WP_FE[v], src: "WP", note: "amplitude totale du segment ; répartition flexion/extension à sourcer" }, "inclinaison latérale": R(null, null, "NONE"), "rotation axiale": R(null, null, "NONE") },
    ctrls: [v[0] === "C" ? "ctl_neck" : "ctl_spine_spline"], lod: 3, valid: "Courbure continue, sans cassure angulaire ni allongement du torse",
    deps: ["spline de colonne (distribution automatique pondérée par WP)"], status: "spécifié (logique ; actif via spline)" });
  par = v.toLowerCase();
}
add({ id: "skull", name: "Crâne (articulation atlanto-occipitale C0-C1)", region: "tête", parent: "c1", fn: "Tête ; flexion/extension fine (« oui »), stabilisation du regard", dof: { "flexion+extension C0-C1": { min: null, max: 25, src: "WP" } }, ctrls: ["ctl_head", "ctl_gaze"], valid: "La tête peut viser une cible pendant que le corps bouge" });
add({ id: "jaw", name: "Mâchoire (mandibule)", region: "tête", parent: "skull", fn: "Ouverture légère (effort, respiration) ; fermée par défaut", prio: "P2", lod: 3, dof: { ouverture: R(null, null, "NONE") } });
for (const s of SIDES) {
  add({ id: sfx("eye", s), name: `Œil ${sideFr[s]} (lueur)`, region: "tête", side: s, parent: "skull", fn: "Orientation du regard ; lueur blanche à préserver", ctrls: ["ctl_gaze"], prio: "P1", lod: 2 });
  add({ id: sfx("eyelid_up", s), name: `Paupière supérieure ${sideFr[s]}`, region: "tête", side: s, parent: "skull", fn: "Clignement (si compatible avec le design aux yeux lumineux)", prio: "P2", lod: 3 });
}

/* ---------------- 11. Cage thoracique et respiration ---------------- */
add({ id: "ribcage", name: "Cage thoracique", region: "thorax", parent: "t7", fn: "Volume thoracique ; expansion respiratoire", ctrls: ["ctl_breath", "ctl_chest"], deform: ["def_chest_expand", "def_pec_l", "def_pec_r", "def_lat_l", "def_lat_r"], lod: 2 });
add({ id: "sternum", name: "Sternum", region: "thorax", parent: "ribcage", fn: "Avance et monte à l'inspiration ; point d'appui des clavicules", lod: 2 });
for (const s of SIDES) {
  add({ id: sfx("costal", s), name: `Région costale ${sideFr[s]} (côtes 1 à 12, logique)`, region: "thorax", side: s, parent: "ribcage", fn: "Représentation logique des 12 côtes ; anime l'expansion latérale", lod: 3, prio: "P1" });
}
add({ id: "def_chest_expand", name: "Expansion thoracique (respiration)", region: "thorax", kind: "def", parent: "ribcage", fn: "Fréquence, amplitude, phase, intensité configurables ; subtil", ctrls: ["ctl_breath"], prio: "P1", lod: 2 });
add({ id: "def_abdomen_upper", name: "Abdomen supérieur", region: "abdomen", kind: "def", parent: "l1", fn: "Respiration abdominale, gainage", ctrls: ["ctl_breath"], prio: "P1", lod: 2 });
add({ id: "def_abdomen_lower", name: "Abdomen inférieur", region: "abdomen", kind: "def", parent: "pelvis", fn: "Suit le bassin (antéversion) et la respiration", prio: "P1", lod: 2 });
add({ id: "def_waist", name: "Taille", region: "abdomen", kind: "def", parent: "l3", fn: "Conserve le volume de la taille en flexion/inclinaison", prio: "P1", lod: 2 });
for (const s of SIDES) {
  add({ id: sfx("def_oblique", s), name: `Obliques ${sideFr[s]}`, region: "abdomen", kind: "def", side: s, parent: "l2", fn: "Compression/étirement en inclinaison et rotation du tronc", prio: "P1", lod: 2 });
  add({ id: sfx("def_erector", s), name: `Érecteurs du rachis ${sideFr[s]}`, region: "dos", kind: "def", side: s, parent: "l3", fn: "Relief lombaire en extension (hip hinge, soulevé de terre)", prio: "P1", lod: 2 });
}

/* ---------------- 12 à 15. Membres supérieurs ---------------- */
const FINGERS = [["index", "Index"], ["middle", "Majeur"], ["ring", "Annulaire"], ["little", "Auriculaire"]];
for (const s of SIDES) {
  const S = sideFr[s], g = (id) => sfx(id, s);
  // 12. Ceinture scapulaire
  add({ id: g("clavicle"), name: `Clavicule ${S} (sterno-claviculaire)`, region: "épaule", side: s, parent: "t1", fn: "Élévation/abaissement, protraction/rétraction de l'épaule", dof: { "élévation/abaissement": R(null, null, "NONE"), "protraction/rétraction": R(null, null, "NONE"), "rotation axiale": R(null, null, "NONE") }, ctrls: [g("ctl_shoulder")], deform: [g("def_trapezius")], valid: "L'épaule ne se comporte jamais comme une charnière isolée" });
  add({ id: g("scapula"), name: `Omoplate ${S} (acromio-claviculaire + scapulo-thoracique)`, region: "épaule", side: s, parent: g("clavicle"), fn: "Glisse sur le thorax ; sonnette latérale/médiale, bascule", dof: { "sonnette latérale/médiale": R(null, null, "NONE"), "bascule antérieure/postérieure": R(null, null, "NONE") }, ctrls: [g("ctl_shoulder")], deform: [g("def_rhomboid"), g("def_serratus")], deps: ["humerus (rythme scapulo-huméral, INMAN)"], valid: "Coordination automatique avec l'humérus, surcharge manuelle possible" });
  add({ id: g("humerus"), name: `Humérus ${S} (gléno-humérale)`, region: "bras", side: s, parent: g("scapula"), fn: "Bras", len: SEG_LEN.upperarm,
    dof: { flexion: R(0, 180), extension: R(0, 60), abduction: R(0, 180), "rotation interne": R(0, 70), "rotation externe": R(0, 90) },
    ctrls: [g("ik_hand"), g("pole_elbow")], deform: [g("def_delt_ant"), g("def_delt_lat"), g("def_delt_post"), g("def_biceps"), g("def_triceps"), g("aux_axilla")],
    corr: ["épaule au-dessus de la tête (sprite correctif bras levé)", "aisselle"], valid: "Flexion 0→180° sans trou à l'aisselle ni deltoïde écrasé" });
  for (const [m, n] of [["def_delt_ant", "Deltoïde antérieur"], ["def_delt_lat", "Deltoïde latéral"], ["def_delt_post", "Deltoïde postérieur"], ["def_biceps", "Biceps"], ["def_triceps", "Triceps"]])
    add({ id: g(m), name: `${n} ${S}`, region: "bras", kind: "def", side: s, parent: g("humerus"), fn: "Gonflement/étirement selon l'angle et la phase d'effort", prio: "P1", lod: 2 });
  add({ id: g("aux_axilla"), name: `Aisselle ${S} (auxiliaire)`, region: "épaule", kind: "aux", side: s, parent: g("scapula"), fn: "Comble le creux axillaire en abduction/flexion", prio: "P1", lod: 2 });
  add({ id: g("def_trapezius"), name: `Trapèze ${S}`, region: "épaule", kind: "def", side: s, parent: "t1", fn: "Suit l'élévation de la clavicule", prio: "P1", lod: 2 });
  add({ id: g("def_rhomboid"), name: `Rhomboïdes ${S} (si visibles)`, region: "dos", kind: "def", side: s, parent: g("scapula"), fn: "Rétraction scapulaire", prio: "P2", lod: 3 });
  add({ id: g("def_serratus"), name: `Dentelé antérieur ${S}`, region: "thorax", kind: "def", side: s, parent: g("scapula"), fn: "Protraction (pompe, développé)", prio: "P2", lod: 3 });
  add({ id: g("def_pec"), name: `Grand pectoral ${S}`, region: "thorax", kind: "def", side: s, parent: "ribcage", fn: "Étirement en abduction horizontale, contraction en adduction", prio: "P1", lod: 2 });
  add({ id: g("def_lat"), name: `Grand dorsal ${S}`, region: "dos", kind: "def", side: s, parent: "ribcage", fn: "Visible en traction et en bras levé", prio: "P1", lod: 2 });
  // 13. Bras, coude, avant-bras
  add({ id: g("ulna"), name: `Ulna ${S} (coude, huméro-ulnaire)`, region: "avant-bras", side: s, parent: g("humerus"), fn: "Flexion/extension du coude", len: SEG_LEN.forearm,
    dof: { flexion: R(0, 150), extension: R(0, 0) }, ctrls: [g("ik_hand"), g("pole_elbow")], deform: [g("def_forearm")], corr: ["coude fortement plié (pli interne, conservation du volume)"], valid: "Flexion 0→150° : pas d'amincissement, pli interne propre" });
  add({ id: g("radius"), name: `Radius ${S} (radio-ulnaire)`, region: "avant-bras", side: s, parent: g("ulna"), fn: "Pronation/supination (rotation hors du plan : sprites directionnels, pas une rotation plane)",
    dof: { pronation: R(0, 80), supination: R(0, 80) }, ctrls: [g("ctl_forearm_twist")], deform: [g("aux_forearm_twist_1"), g("aux_forearm_twist_2")], corr: ["échange de sprite selon pronation/supination"], valid: "Aucune rotation plane présentée comme une pronation" });
  for (const k of [1, 2]) add({ id: g(`aux_forearm_twist_${k}`), name: `Torsion de l'avant-bras ${S} ${k}/2`, region: "avant-bras", kind: "aux", side: s, parent: g("radius"), fn: "Répartit la torsion le long de l'avant-bras", prio: "P1", lod: 2 });
  add({ id: g("def_forearm"), name: `Muscles de l'avant-bras ${S}`, region: "avant-bras", kind: "def", side: s, parent: g("ulna"), fn: "Relief des fléchisseurs/extenseurs en préhension", prio: "P2", lod: 3 });
  // 14. Poignet et paume
  add({ id: g("hand"), name: `Main ${S} (radio-carpienne, carpe)`, region: "main", side: s, parent: g("radius"), fn: "Poignet", len: SEG_LEN.hand,
    dof: { flexion: R(0, 80), extension: R(0, 70), "déviation radiale": R(0, 20), "déviation ulnaire": R(0, 30) }, ctrls: [g("ik_hand"), g("ctl_hand")], corr: ["poignet en appui (extension ~90° en pompe : sprite main à plat)"], valid: "Main plantée fixe en pompe" });
  add({ id: g("palm"), name: `Paume ${S} (arches de la main)`, region: "main", side: s, parent: g("hand"), fn: "Creusement de la paume, adaptation à la préhension", ctrls: [g("ctl_hand_collective")], prio: "P1", lod: 2 });
  // 15. Pouce
  add({ id: g("thumb_mc"), name: `1er métacarpien ${S} (trapézo-métacarpienne)`, region: "main", side: s, parent: g("palm"), fn: "Opposition/reposition, abduction/adduction du pouce",
    dof: { abduction: R(0, 70), opposition: R(null, null, "NONE") }, ctrls: [g("ctl_hand_collective")], prio: "P1", lod: 2 });
  add({ id: g("thumb_prox"), name: `Phalange proximale du pouce ${S} (MCP)`, region: "main", side: s, parent: g("thumb_mc"), fn: "Flexion du pouce", dof: { flexion: R(0, 50) }, prio: "P1", lod: 2 });
  add({ id: g("thumb_dist"), name: `Phalange distale du pouce ${S} (IP)`, region: "main", side: s, parent: g("thumb_prox"), fn: "Flexion du pouce", dof: { flexion: R(0, 80) }, prio: "P1", lod: 2 });
  for (const [f, F] of FINGERS) {
    const mob = f === "ring" || f === "little";
    add({ id: g(`${f}_mc`), name: `Métacarpien de l'${F.toLowerCase()} ${S}`.replace("l'majeur", "du majeur").replace("l'annulaire", "l'annulaire"), region: "main", side: s, parent: g("palm"), fn: mob ? "Légère flexion (creusement de la paume)" : "Quasi rigide (logique)", lod: 3, prio: "P1" });
    add({ id: g(`${f}_prox`), name: `${F} ${S} — phalange proximale (MCP)`, region: "main", side: s, parent: g(`${f}_mc`), fn: "Flexion/extension, écartement", dof: { flexion: R(0, 90), "écartement": R(null, null, "NONE") }, ctrls: [g("ctl_hand_collective")], prio: "P1", lod: 2 });
    add({ id: g(`${f}_mid`), name: `${F} ${S} — phalange intermédiaire (IPP)`, region: "main", side: s, parent: g(`${f}_prox`), fn: "Flexion seule (pas de rotation)", dof: { flexion: R(0, 100) }, ctrls: [g("ctl_hand_collective")], prio: "P1", lod: 2 });
    add({ id: g(`${f}_dist`), name: `${F} ${S} — phalange distale (IPD)`, region: "main", side: s, parent: g(`${f}_mid`), fn: "Flexion seule", dof: { flexion: R(0, 90) }, ctrls: [g("ctl_hand_collective")], prio: "P1", lod: 2 });
  }
  add({ id: g("sock_hand"), name: `Point d'attache main ${S}`, region: "main", kind: "sock", side: s, parent: g("palm"), fn: "Accroche barre, haltère, kettlebell, poignée, corde, élastique (grip locking)", prio: "P1", lod: 1 });
}

/* ---------------- 16 à 18. Membres inférieurs ---------------- */
const TOES = [[2, "2e orteil"], [3, "3e orteil"], [4, "4e orteil"], [5, "5e orteil"]];
for (const s of SIDES) {
  const S = sideFr[s], g = (id) => sfx(id, s);
  add({ id: g("femur"), name: `Fémur ${S} (coxo-fémorale)`, region: "cuisse", side: s, parent: "pelvis", fn: "Hanche", len: SEG_LEN.thigh,
    dof: { flexion: R(0, 120), extension: R(0, 30), abduction: R(0, 45), adduction: R(0, 30), "rotation interne": R(0, 45), "rotation externe": R(0, 45) },
    ctrls: [g("ik_foot"), g("pole_knee")], deform: [g("def_glute_max"), g("def_glute_med"), g("def_adductors"), g("def_quads"), g("def_hamstrings"), g("aux_thigh_twist")],
    corr: ["pli de l'aine en flexion profonde", "fessier en flexion (squat)"], valid: "Squat profond : fessier et short continus, aucune déchirure" });
  for (const [m, n] of [["def_glute_max", "Grand fessier"], ["def_glute_med", "Moyen fessier"], ["def_adductors", "Adducteurs"], ["def_quads", "Quadriceps"], ["def_hamstrings", "Ischio-jambiers"]])
    add({ id: g(m), name: `${n} ${S}`, region: "cuisse", kind: "def", side: s, parent: m.includes("glute") ? "pelvis" : g("femur"), fn: "Variation de volume selon l'angle et l'effort", prio: "P1", lod: 2 });
  add({ id: g("aux_thigh_twist"), name: `Torsion de cuisse ${S}`, region: "cuisse", kind: "aux", side: s, parent: g("femur"), fn: "Répartit la rotation interne/externe", prio: "P1", lod: 2 });
  add({ id: g("tibia"), name: `Tibia ${S} (genou)`, region: "jambe", side: s, parent: g("femur"), fn: "Genou", len: SEG_LEN.leg,
    dof: { flexion: R(0, 135), extension: R(0, 0), "rotation (genou fléchi)": R(null, null, "NONE") }, ctrls: [g("ik_foot"), g("pole_knee")], deform: [g("def_calf"), g("def_tibialis"), g("aux_shin_twist")],
    corr: ["genou en squat profond (pli poplité, conservation du mollet)"], deps: ["exercice squat profond : jusqu'à ~157° (HEMM, à vérifier)"], valid: "Flexion 0→150° : rotule visible, mollet non écrasé" });
  add({ id: g("patella"), name: `Rotule ${S}`, region: "jambe", kind: "aux", side: s, parent: g("femur"), fn: "Glisse dans la trochlée en suivant le genou (contrainte pilotée par l'angle du genou)", deps: [g("tibia")], valid: "Reste visible et en place à 60°+ de flexion (défaut du squat v1)" });
  add({ id: g("fibula"), name: `Fibula ${S}`, region: "jambe", side: s, parent: g("tibia"), fn: "Logique (suit le tibia)", lod: 3 });
  add({ id: g("aux_shin_twist"), name: `Torsion de jambe ${S}`, region: "jambe", kind: "aux", side: s, parent: g("tibia"), fn: "Répartit la rotation du pied", prio: "P1", lod: 2 });
  add({ id: g("def_calf"), name: `Mollet ${S}`, region: "jambe", kind: "def", side: s, parent: g("tibia"), fn: "Contraction en flexion plantaire (propulsion)", prio: "P1", lod: 2 });
  add({ id: g("def_tibialis"), name: `Tibial antérieur ${S}`, region: "jambe", kind: "def", side: s, parent: g("tibia"), fn: "Relief en flexion dorsale", prio: "P2", lod: 3 });
  add({ id: g("talus"), name: `Talus ${S} (talo-crurale, cheville)`, region: "pied", side: s, parent: g("tibia"), fn: "Cheville", dof: { "flexion dorsale": R(0, 20), "flexion plantaire": R(0, 50) }, ctrls: [g("ik_foot"), g("ctl_foot_roll")], valid: "Talon planté en squat, déroulé en marche" });
  add({ id: g("calcaneus"), name: `Calcanéus ${S} (sous-talienne)`, region: "pied", side: s, parent: g("talus"), fn: "Inversion/éversion ; pivot du talon", dof: { inversion: R(0, 35), "éversion": R(0, 15) }, ctrls: [g("ctl_foot_roll")] });
  add({ id: g("midfoot"), name: `Tarse et médio-pied ${S} (voûte plantaire)`, region: "pied", side: s, parent: g("calcaneus"), fn: "Voûte ; amortissement de la réception", lod: 2, prio: "P1" });
  for (let k = 1; k <= 5; k++) add({ id: g(`mt${k}`), name: `${k}${k === 1 ? "er" : "e"} métatarsien ${S}`, region: "pied", side: s, parent: g("midfoot"), fn: "Avant-pied ; base des orteils (MTP)", lod: 3, prio: "P1" });
  add({ id: g("toes"), name: `Orteils ${S} (bloc de contrôle, MTP)`, region: "pied", kind: "aux", side: s, parent: g("midfoot"), fn: "Plie la chaussure à la base des orteils (déroulé, propulsion, pointe)", dof: { "extension MTP (gros orteil)": R(0, 70), "flexion MTP (gros orteil)": R(0, 45) }, ctrls: [g("ctl_foot_roll")], valid: "La chaussure plie à la base des orteils, pas au milieu" });
  add({ id: g("hallux_prox"), name: `Gros orteil ${S} — phalange proximale`, region: "pied", side: s, parent: g("mt1"), fn: "Propulsion", dof: { extension: R(0, 70), flexion: R(0, 45) }, prio: "P1", lod: 3 });
  add({ id: g("hallux_dist"), name: `Gros orteil ${S} — phalange distale (IP)`, region: "pied", side: s, parent: g("hallux_prox"), fn: "Flexion", dof: { flexion: R(null, null, "NONE") }, prio: "P1", lod: 3 });
  for (const [k, n] of TOES) for (const [p, pn] of [["prox", "proximale"], ["mid", "intermédiaire"], ["dist", "distale"]])
    add({ id: g(`toe${k}_${p}`), name: `${n} ${S} — phalange ${pn}`, region: "pied", side: s, parent: p === "prox" ? g(`mt${k}`) : g(`toe${k}_${p === "mid" ? "prox" : "mid"}`), fn: "Logique sous la chaussure ; actif pied nu", dof: { flexion: R(null, null, "NONE") }, prio: "P1", lod: 3, status: "spécifié (logique ; caché par la chaussure)" });
}

/* ---------------- 19. Cou, nuque, tête : contrôleurs dans controls.js ; os : colonne cervicale + skull ---------------- */
/* ---------------- 20. Cheveux, vêtements, accessoires (chaînes secondaires) ---------------- */
for (const [id, n, k, p] of [["hair_fringe", "Frange", 3, "skull"], ["hair_top_a", "Mèche du dessus A", 3, "skull"], ["hair_top_b", "Mèche du dessus B", 3, "skull"], ["hair_back_a", "Mèche arrière A", 3, "skull"], ["hair_back_b", "Mèche arrière B", 3, "skull"], ["ponytail", "Queue de cheval (âme fille)", 5, "skull"]]) {
  let pp = p; for (let i = 1; i <= k; i++) { const bid = `${id}_${i}`; add({ id: bid, name: `${n} ${i}/${k}`, region: "cheveux", kind: "sec", parent: pp, fn: "Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé", ctrls: ["ctl_secondary"], prio: "P1", lod: 2 }); pp = bid; }
}
for (const [id, n, p] of [["short_front", "Short — pan avant", "pelvis"], ["short_back", "Short — pan arrière", "pelvis"], ["short_leg_l", "Short — jambe gauche", "femur_l"], ["short_leg_r", "Short — jambe droite", "femur_r"]])
  add({ id, name: n, region: "vêtements", kind: "sec", parent: p, fn: "Suit la hanche avec un léger retard (plis)", ctrls: ["ctl_secondary"], prio: "P1", lod: 2 });
add({ id: "sock_back", name: "Point d'attache dos", region: "accessoires", kind: "sock", parent: "t5", fn: "Accessoires futurs (sac, cape...)", prio: "P2", lod: 3 });
add({ id: "sock_head", name: "Point d'attache tête", region: "accessoires", kind: "sock", parent: "skull", fn: "Bandeau, casquette, effets d'arène", prio: "P2", lod: 3 });
add({ id: "sock_chest", name: "Point d'attache poitrine", region: "accessoires", kind: "sock", parent: "sternum", fn: "Effets d'arène (mana, forces/faiblesses)", prio: "P2", lod: 3 });

/* ---------------- dérivés ---------------- */
export const BONES = B;
export const BY_ID = Object.fromEntries(B.map((b) => [b.id, b]));
for (const b of B) b.children = B.filter((c) => c.parent === b.id).map((c) => c.id);
export const COUNTS = (() => {
  const c = { total: B.length }; for (const b of B) c[b.kind] = (c[b.kind] || 0) + 1;
  c.vertebrae = vert.length; c.fingerPhalanges = B.filter((b) => /_(prox|mid|dist)_[lr]$/.test(b.id) && /(thumb|index|middle|ring|little)/.test(b.id)).length;
  c.toePhalanges = B.filter((b) => /(hallux|toe\d)_(prox|mid|dist)_[lr]$/.test(b.id)).length; return c;
})();
/* Vérification d'intégrité : parents existants, identifiants uniques, pas de cycle */
export function validateAnatomy() {
  const errs = [], seen = new Set();
  for (const b of B) { if (seen.has(b.id)) errs.push(`doublon ${b.id}`); seen.add(b.id); if (b.parent && !BY_ID[b.parent]) errs.push(`parent manquant ${b.id} -> ${b.parent}`); }
  for (const b of B) { let p = b, n = 0; while (p && p.parent) { p = BY_ID[p.parent]; if (++n > 200) { errs.push(`cycle ${b.id}`); break; } } }
  return errs;
}
