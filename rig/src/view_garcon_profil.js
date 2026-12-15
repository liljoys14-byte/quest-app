/* NIVEAU 4 — Liaison graphique : âme garçon, PROFIL GAUCHE (regarde vers la gauche de l'écran).
 * Le côté proche de la caméra est le côté GAUCHE anatomique (_l), le côté éloigné est le DROIT (_r).
 * Coordonnées en pixels de l'image maîtresse P00 (1086 × 1448), y vers le bas.
 * Sens des angles à l'écran (+ = horaire). Mouvements dans le plan pour cette vue : uniquement le plan
 * sagittal (flexion/extension, antéversion, flexion dorsale/plantaire, déviation radio-ulnaire bras
 * le long du corps). Abduction, rotations axiales, pronation/supination = HORS DU PLAN → sprites
 * directionnels ou correctifs (voir docs/rig/RIG_SPRITES.md), jamais une rotation plane.
 */
export const VIEW = {
  id: "garcon_profil_gauche", character: "ame_garcon", direction: "profil_gauche", near: "l", far: "r",
  size: [1086, 1448], groundY: 1420, heightPx: 1403,
  textures: { body: "assets/garcon_profil/body.webp", arm: "assets/garcon_profil/arm.webp", ref: "assets/garcon_profil/ref.webp" },
  J: { // articulations au repos (mesurées sur P00 / body_on_p00 ; voir RIG_SPRITES.md §pivots)
    HIP: [525, 660], KNEE: [535, 975], ANK: [558, 1345], BALL: [470, 1405], HEEL: [615, 1418], TOE: [392, 1398],
    LS: [565, 622], TL: [547, 530], T7: [568, 440], CT: [585, 300], AO: [545, 226], HEADC: [520, 140],
    SH: [565, 340], ELB: [563, 532], WRI: [548, 700], HTIP: [515, 822],
  },
  farOffset: [7, -3],   // décalage de profondeur des membres éloignés (px)
  farTint: 0.58,        // assombrissement des membres éloignés (provisoire, en attendant leurs sprites)
  // os de déformation de la vue -> correspondance avec le squelette logique
  // map : [os logique, axe, signe] ; l'angle plan = somme(signe × valeur)
  cuts: { // plans de coupe des zones souples : point, normale (vers l'enfant), rayon (px)
    hip: { p: [525, 660], n: "HIP>KNEE", r: 100 }, knee: { p: [535, 975], n: "KNEE>ANK", r: 55 },
    ankle: { p: [558, 1328], n: [0, 1], r: 22 }, ball: { p: [470, 1405], n: [-1, 0], r: 18 },
    neckHead: { p: [548, 250], n: [0.153, -0.988], r: 28 },
    shoulder: { p: [565, 335], n: "SH>ELB", r: 45 }, elbow: { p: [563, 532], n: "ELB>WRI", r: 38 }, wrist: { p: [548, 700], n: "WRI>HTIP", r: 20 },
  },
};
