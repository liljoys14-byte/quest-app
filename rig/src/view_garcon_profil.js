/* NIVEAU 4 — Liaison graphique : âme garçon, PROFIL GAUCHE (regarde vers la gauche de l'écran).
 * Le côté proche de la caméra est le côté GAUCHE anatomique (_l), le côté éloigné est le DROIT (_r).
 * Coordonnées en pixels de l'image maîtresse P00 (1086 × 1448), y vers le bas.
 * Sens des angles à l'écran (+ = horaire). Mouvements dans le plan pour cette vue : uniquement le plan
 * sagittal (flexion/extension, antéversion, flexion dorsale/plantaire, déviation radio-ulnaire bras
 * le long du corps). Abduction, rotations axiales, pronation/supination = HORS DU PLAN → sprites
 * directionnels ou correctifs (voir docs/rig/RIG_SPRITES.md), jamais une rotation plane.
 */
import { MAIN_TRANCHE } from "./main_garcon_profil.js";
export const VIEW = {
  id: "garcon_profil_gauche", moteur: "AAE prototype 0.29 (rapport N.29)", character: "ame_garcon", direction: "profil_gauche", near: "l", far: "r",
  size: [1086, 1448], groundY: 1420, heightPx: 1403,
  // body = silhouette de RÉFÉRENCE (corps + short de P00) : sert au maillage et aux poids, jamais remplacée par une tenue.
  // bodySkin = le corps SANS équipement (S09, même toile, mêmes uv) : c'est lui qui est dessiné ; les tenues se posent dessus.
  textures: { body: "assets/garcon_profil/body.webp", bodySkin: "assets/garcon_profil/body_nu.webp", arm: "assets/garcon_profil/arm.webp", ref: "assets/garcon_profil/ref.webp" },
  // ÉQUIPEMENTS interchangeables (directive du 15/12) : identifiant stable, emplacement, texture propre, région du maillage,
  // points d'attache dans l'ordre de rendu. Un équipement n'a AUCUN effet sur le squelette, les poids, les animations ni les correctifs anatomiques.
  // COLONNE (15/12, §N.21) : la zone souple de chaque vertèbre s'évase vers le ventre (rayon = 0,8 × la distance à l'axe, côté ventral seulement),
  // les poids de la chaîne sont une partition de l'unité (télescopique) et un sommet du corps peut suivre jusqu'à 12 os. Le ventre se comprime
  // au lieu de se replier. Sans effet au repos ni sur le dos.
  colonne: { evasement: 0.8, evasementCote: -1, telescopique: true, influences: 12, nuque: { evasement: 0.8, vertebres: 7 } },
  equipment: [
    { id: "bas_short_noir_base", famille: "moulant", slot: "bas", nom: "Short noir de base (P00)", tex: "equip_short", src: "assets/garcon_profil/equip_short.webp", maillage: "body", zone: [410, 548, 645, 868], parDefaut: true,
      attaches: [{ apres: "tronc et tête", labels: ["torso"] }, { apres: "cuisse proche", labels: ["thigh"] }, { apres: "jambe éloignée", labels: ["thigh"], eloigne: true }],
      meta: { personnage: "ame_garcon", vue: "profil_gauche", morphologie: "P00", type: "moulant-court", version: 1 },
      // Champs PRÉVUS par vêtement (Kenny, 15/12 13h45), lus par le moteur quand ils seront fournis ; null = solution intermédiaire actuelle
      // (maillage et poids du corps). Aucun de ces champs ne peut toucher au squelette, aux contacts, aux animations ni aux correctifs anatomiques.
      // TEXTILE : déformation propre au short, dans son calque (src/textile.js). Paramètres indépendants du corps.
      textile: [
        { type: "suivi", elasticite: 1 },                                                      // short moulant : il épouse tout le relief (en dessous de 1, la cuisse dépasse du tissu tant que la tenue partage la topologie du corps)
        { type: "ceinture", os: "pelvis", sauf: ["femur*"], sauf_gain: 12, de: 578, a: 612, rigidite: 0.45, pilote: ["t12", "pelvis"], souple_des: 8, souple_a: 28 },                    // ceinture tenue par le bassin
        { type: "ourlet", os: "femur*", pilote: ["femur*", "pelvis"], de: 700, a: 850, rigidite: 0.9, remontee: 0.2, remontee_des: 20, remontee_max: 22 },   // ourlet rigide ; le tissu remonte de 0,2 px par degré de flexion au-delà de 20°, plafonné à 22 px
        { type: "ampleur", os: "femur*", de: 720, a: 850, px: 3 },                             // 3 px d'aisance autour de la cuisse (négatif = compressif)
      ],
      chevauchements: { dessus: ["cuisse proche"], dessous: [] },   // l'ordre de dessin vient des attaches ; champ lu plus tard pour les tenues superposées
      maillagePropre: null,        // { grille, zone } : maillage dédié (pantalon, armure, vêtement ample)
      poids: "herites",            // "herites" (du corps, par région) ou table de poids propre
      correctifs: [],              // correctifs dépendants de la pose, même schéma que src/correctives.js, limités aux calques de l'équipement
      occlusion: null,             // masques : parties du corps cachées par le vêtement, ordre par pose
      souplesse: null,             // { rigidite, plis: [...] } : plis et paramètres de souplesse
      compatibilite: { morphologies: ["P00"], sexes: ["garcon"], vues: ["profil_gauche"], variantes: {} },   // règles de compatibilité morphologique, variantes graphiques
      chaines: [] },
    // SECOND SHORT, EXPÉRIMENTAL (Kenny, 15/12 16h34) : preuve de modularité. Famille « ample » : silhouette, grille et poids PROPRES
    // (un seul tissu continu du bassin au-dessus du genou), mêmes squelette et animations que le short de base. Pas une ressource de production.
    { id: "bas_short_rouge_ample_exp", famille: "ample", slot: "bas", nom: "Short ample rouge (expérimental)", tex: "equip_short_ample", src: "assets/garcon_profil/equip_short_ample.webp", maillage: "body", zone: [408, 568, 637, 952], parDefaut: false,
      maillagePropre: { silhouette: "equip_short_ample" }, poids: "propres",
      attaches: [{ apres: "cuisse proche" }, { apres: "jambe éloignée", eloigne: true }],
      meta: { personnage: "ame_garcon", vue: "profil_gauche", morphologie: "P00", type: "ample-long", version: 1, experimental: true },
      textile: [
        { type: "suivi", elasticite: 1 },
        { type: "ceinture", os: "pelvis", sauf: ["femur*"], sauf_gain: 12, de: 572, a: 612, rigidite: 0.45, pilote: ["t12", "pelvis"], souple_des: 8, souple_a: 28 },
        { type: "ourlet", os: "femur*", pilote: ["femur*", "pelvis"], de: 800, a: 950, rigidite: 0.9, remontee: 0.15, remontee_des: 20, remontee_max: 18 },
      ],
      chevauchements: { dessus: ["cuisse proche", "tronc et tête"], dessous: [] }, correctifs: [], occlusion: null },               // chaînes secondaires éventuelles (pans, capes, lacets)
  ],
  // correctifs « sprite » (ressources dessinées, méthode hybride) : données de correspondance + texture
  correctives: { plis_V01: { json: "assets/garcon_profil/plis_V01.json", tex: "assets/garcon_profil/plis_V01.webp" }, stars_body_nu: { tex: "assets/garcon_profil/stars_body_nu.webp" }, corr_S10_ns: { tex: "assets/garcon_profil/corr_S10_ns.webp" }, corr_S10: { json: "assets/garcon_profil/corr_S10.json", tex: "assets/garcon_profil/corr_S10.webp" }, corr_S11_ns: { tex: "assets/garcon_profil/corr_S11_ns.webp" }, corr_S13_ns: { tex: "assets/garcon_profil/corr_S13_ns.webp" }, corr_S13: { json: "assets/garcon_profil/corr_S13.json", tex: "assets/garcon_profil/corr_S13.webp" }, corr_S11: { json: "assets/garcon_profil/corr_S11.json", tex: "assets/garcon_profil/corr_S11.webp" }, stars_arm: { tex: "assets/garcon_profil/stars_arm.webp" }, corr_S12_ns: { tex: "assets/garcon_profil/corr_S12_ns.webp" }, corr_S12: { json: "assets/garcon_profil/corr_S12.json", tex: "assets/garcon_profil/corr_S12.webp" }, stars_body: { tex: "assets/garcon_profil/stars_body.webp" }, corr_S08_ns: { tex: "assets/garcon_profil/corr_S08_ns.webp" }, corr_S03a: { json: "assets/garcon_profil/corr_S03a.json", tex: "assets/garcon_profil/corr_S03a.webp" }, corr_S03b: { json: "assets/garcon_profil/corr_S03b.json", tex: "assets/garcon_profil/corr_S03b.webp" },
    corr_S08: { json: "assets/garcon_profil/corr_S08.json", tex: "assets/garcon_profil/corr_S08.webp" },
    corr_S03a_tronc: { json: "assets/garcon_profil/corr_S03a_tronc.json" }, corr_S03b_tronc: { json: "assets/garcon_profil/corr_S03b_tronc.json" } },
  J: { // articulations au repos (mesurées sur P00 / body_on_p00 ; voir RIG_SPRITES.md §pivots)
    HIP: [525, 660], KNEE: [535, 975], ANK: [558, 1345], BALL: [470, 1405], HEEL: [615, 1418], TOE: [392, 1398],
    LS: [565, 622], TL: [547, 530], T7: [568, 440], CT: [585, 300], AO: [545, 226], HEADC: [520, 140],
    SH: [565, 340], ELB: [563, 532], WRI: [548, 700], HTIP: [515, 822],
  },
  farOffset: [7, -3],   // décalage de profondeur des membres éloignés (px)
  // membres éloignés dessinés (face interne) : ressources propres ; `teinte` = assombrissement de profondeur (réglage de rendu, pas d'anatomie)
  // MAIN PROCHE ARTICULÉE, vue par la tranche (S06a paume, S06b doigts ; src/hand.js, tools/prep_hand.py). cote : "pouce" | "auriculaire" (provisoire).
  main: { cotes: ["l"], cote: "pouce", data: MAIN_TRANCHE, pas: 6, rayons: { mcp: 6, ip: 4 }, coupeBras: 4, abductionRepos: 20, pince: { longueur: 110, facteur: 0.40, centre: 13 },
    src: Object.fromEntries(Object.entries(MAIN_TRANCHE.pieces).map(([k, p]) => [p.tex, `assets/garcon_profil/main/${k}.webp`])) },
  eloignes: { jambe: { id: "S04", tex: "leg_far", src: "assets/garcon_profil/leg_far.webp", teinte: 0.7 }, bras: { id: "S05", tex: "arm_far", src: "assets/garcon_profil/arm_far.webp", teinte: 0.7 } },
  farTint: 0.58,        // assombrissement des membres éloignés (provisoire, en attendant leurs sprites)
  // os de déformation de la vue -> correspondance avec le squelette logique
  // map : [os logique, axe, signe] ; l'angle plan = somme(signe × valeur)
  // Rayons des zones souples : FRACTION d'une longueur anatomique de référence (indépendants de la
  // résolution ; un personnage plus massif ou une autre vue garde les mêmes proportions).
  // Valeurs d'origine en px (1448 px de haut) : hanche 100, genou 55, cheville 22, base des orteils 18,
  // cou 28, épaule 45, coude 38, poignet 20 (validées au squat v2 pour hanche/genou/cheville).
  radiusScale: 1,       // multiplicateur par morphologie (à calibrer par corpulence, phase 9)
  cuts: { // plans de coupe des zones souples : point, normale (vers l'enfant), rayon relatif
    hip: { p: [525, 660], n: "HIP>KNEE", r: { k: 0.317, ref: "HIP>KNEE" } }, knee: { p: [535, 975], n: "KNEE>ANK", r: { k: 0.175, ref: "HIP>KNEE" } },
    ankle: { p: [558, 1328], n: [0, 1], r: { k: 0.099, ref: "TOE>HEEL" } }, ball: { p: [470, 1405], n: [-1, 0], r: { k: 0.081, ref: "TOE>HEEL" } },
    neckHead: { p: [548, 250], n: [0.153, -0.988], r: { k: 0.34, ref: "CT>AO" } },
    shoulder: { p: [565, 335], n: "SH>ELB", r: { k: 0.234, ref: "SH>ELB" } }, elbow: { p: [563, 532], n: "ELB>WRI", r: { k: 0.225, ref: "ELB>WRI" } }, wrist: { p: [548, 700], n: "WRI>HTIP", r: { k: 0.16, ref: "WRI>HTIP" } },
  },
};
