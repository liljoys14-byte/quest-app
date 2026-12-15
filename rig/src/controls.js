/* AAE — NIVEAU 2 : inventaire des contrôleurs (squelette de contrôle).
 * impl : 'oui' = présent dans le prototype (rig.js / anim.js) ; 'non' = spécifié, à construire.
 */
export const CONTROLS = [
  // globaux
  { id: "ctl_global", cat: "global", fn: "Translation, rotation et échelle globales", impl: "oui (pose.root)" },
  { id: "ctl_motion", cat: "global", fn: "Racine de déplacement : sauts, réceptions, déplacement sur place ou dans la scène", impl: "oui (root.x / root.y)" },
  { id: "ctl_ground", cat: "global", fn: "Hauteur du sol, assistance au contact (aucun pied sous le sol)", impl: "oui (groundAssist)" },
  { id: "ctl_direction", cat: "global", fn: "Choix de la représentation directionnelle (8 directions)", impl: "non (1 vue)" },
  { id: "ctl_cog", cat: "équilibre", fn: "Cible du centre de masse ; transfert de poids", impl: "partiel (calcul + affichage, pas d'asservissement)" },
  // régionaux
  { id: "ctl_pelvis_master", cat: "régional", fn: "Antéversion / rétroversion, inclinaison, rotation du bassin", impl: "oui (antéversion, plan sagittal)" },
  { id: "ctl_spine_spline", cat: "régional", fn: "Courbure lombaire et thoracique répartie sur les vertèbres (pondération White & Panjabi)", impl: "oui (flexion/extension)" },
  { id: "ctl_neck", cat: "régional", fn: "Courbure cervicale répartie sur C7 à C1", impl: "oui" },
  { id: "ctl_head", cat: "régional", fn: "Tête (C0-C1) ; option de stabilisation du regard", impl: "oui (flexion) ; stabilisation : non" },
  { id: "ctl_gaze", cat: "régional", fn: "Cible du regard (la tête vise une cible pendant que le corps bouge)", impl: "non" },
  { id: "ctl_chest", cat: "régional", fn: "Orientation de la cage thoracique", impl: "non" },
  { id: "ctl_breath", cat: "secondaire", fn: "Respiration : fréquence, amplitude, phase, intensité, activation", impl: "non" },
  { id: "ctl_shoulder_l/_r", cat: "régional", fn: "Haussement, protraction ; rythme scapulo-huméral automatique (2:1) avec surcharge", impl: "oui (haussement, protraction, rythme)" },
  { id: "ik_hand_l/_r", cat: "IK", fn: "Cible de main (IK 2 segments), mélange FK↔IK progressif, verrouillage (hand planting)", impl: "oui" },
  { id: "pole_elbow_l/_r", cat: "IK", fn: "Orientation du coude (derrière par défaut)", impl: "oui (sens fixe)" },
  { id: "ik_foot_l/_r", cat: "IK", fn: "Cible de pied (IK 2 segments), pied planté (foot planting), mélange FK↔IK", impl: "oui" },
  { id: "pole_knee_l/_r", cat: "IK", fn: "Orientation du genou (devant par défaut)", impl: "oui (sens fixe)" },
  { id: "ctl_foot_roll_l/_r", cat: "IK", fn: "Déroulé du pied : pivots talon, cheville, base des orteils, pointe", impl: "partiel (base des orteils + orteils à plat)" },
  { id: "ctl_forearm_twist_l/_r", cat: "régional", fn: "Pronation / supination → échange de sprites directionnels", impl: "non (sprites manquants)" },
  { id: "ctl_hand_collective_l/_r", cat: "main", fn: "Enroulement, écartement, poing, main ouverte/à plat/relâchée, pince, prises (force, cylindrique, sphérique, crochet) + corrections par doigt", impl: "non (sprites de main manquants)" },
  { id: "ctl_toes_collective_l/_r", cat: "pied", fn: "Orteils ensemble (pied nu)", impl: "non" },
  { id: "ctl_grip_l/_r", cat: "contact", fn: "Préhension d'un objet (barre, haltère, kettlebell, poignée, corde, élastique) : diamètre, points de contact", impl: "non" },
  { id: "ctl_secondary", cat: "secondaire", fn: "Cheveux, short, accessoires : inertie, gravité, amortissement ; auto / manuel / mélangé / coupé", impl: "non" },
  { id: "ctl_jaw / ctl_eyelids", cat: "visage", fn: "Mâchoire, clignement (si compatible avec les yeux lumineux)", impl: "non" },
  { id: "ctl_gravity_arms", cat: "coordination", fn: "Bras pendants (verticaux) quel que soit le buste", impl: "oui" },
];
