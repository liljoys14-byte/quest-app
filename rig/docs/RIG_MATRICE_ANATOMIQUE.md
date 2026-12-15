# Matrice anatomique du rig (générée — ne pas modifier à la main)

Source : `rig/src/anatomy.js` · générateur : `rig/tools/gen_matrix.mjs` · 2026-12-15

**236 éléments** : 141 articulations anatomiques, 44 os de déformation, 16 contrôleurs auxiliaires, 24 os de chaînes secondaires (cheveux, short), 5 points d'attache, 6 racines. Dont 24 vertèbres présacrées, 28 phalanges de doigts, 28 phalanges d'orteils. **+ 25 familles de contrôleurs** (niveau 2, tableau en fin de document).

Côtés : anatomiques réels (_l = gauche, _r = droit), quelle que soit la caméra. Dans la vue « profil gauche », le côté proche est le GAUCHE.

Amplitudes : seulement des valeurs publiées. « ? » = non sourcé (aucune valeur inventée). Sources :
- **AAOS** : AAOS — Greene & Heckman (1994), The Clinical Measurement of Joint Motion ; valeurs moyennes adultes actives
- **WP** : White & Panjabi (1990), Clinical Biomechanics of the Spine, valeurs représentatives par segment (flexion+extension cumulées)
- **WINTER** : Winter (2009), Biomechanics and Motor Control of Human Movement, 4e éd., tableau 4.1 (d'après Dempster 1955) et fig. 4.1 (Drillis & Contini)
- **INMAN** : Inman, Saunders & Abbott (1944), rythme scapulo-huméral ≈ 2:1 au-delà des ~30 premiers degrés
- **HEMM** : Hemmerich et al. (2006), squat complet talons au sol : flexion de genou moyenne ≈ 157° (passif, à vérifier)
- **NONE** : à sourcer

Colonnes complètes (23 champs de la directive §7) dans `RIG_MATRICE_ANATOMIQUE.csv`. Le tableau ci-dessous en garde l'essentiel.

## Racine

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `root` | Racine | racine / orientation | — | Origine du monde du personnage ; jamais animée | — | — | P0 / 1 | spécifié |
| `global` | Contrôle global (translation, rotation, échelle globale) | racine / orientation | root | Place et oriente le personnage dans la scène ; porte l'échelle globale | — | — | P0 / 1 | spécifié |
| `ground` | Référence du sol | racine / orientation | global | Hauteur et pente du sol ; sert aux contacts (foot planting) | — | — | P0 / 1 | spécifié |
| `motion_root` | Racine de déplacement | racine / orientation | global | Déplacement horizontal/vertical, sauts, réceptions, déplacement sur place ou dans l'environnement | — | — | P0 / 1 | spécifié |
| `body_orient` | Orientation du corps (direction de vue) | racine / orientation | motion_root | Choisit la représentation directionnelle (8 directions) sans toucher aux données de mouvement | — | — | P0 / 1 | spécifié |
| `com` | Centre de masse (calculé) | contrôleur auxiliaire | motion_root | Estimé à partir des masses segmentaires (WINTER) ; affichable avec sa projection au sol | — | — | P0 / 1 | spécifié |
| `cog_ctrl` | Contrôle du centre de gravité | racine / orientation | motion_root | Déplace le bassin pour amener le centre de masse sur une cible (transfert de poids) | — | — | P0 / 1 | spécifié |
| `support` | Référence d'appui (base de sustentation) | contrôleur auxiliaire | ground | Polygone formé par les contacts actifs (talons, avant-pieds, mains...) | — | — | P0 / 1 | spécifié |

## Bassin

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `pelvis` | Bassin (os coxaux + sacrum, bloc) | articulation anatomique | motion_root | Racine anatomique du corps ; antéversion/rétroversion, inclinaison, rotation, translation | antéversion(+)/rétroversion(-) ? [NONE] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 525,660 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `sacrum` | Sacrum | articulation anatomique | pelvis | Base de la colonne ; articulation lombosacrée avec L5 | — | — | P0 / 2 | spécifié |
| `coccyx` | Coccyx | articulation anatomique | sacrum | Logique uniquement (aucune mobilité utile à l'animation) | — | — | P2 / 3 | spécifié (logique seul) |
| `ilium_l` | Région iliaque gauche | articulation anatomique | pelvis | Repère de la crête iliaque ; élévation/abaissement de hanche (hip hike) visible | — | — | P0 / 2 | spécifié |
| `ilium_r` | Région iliaque droit | articulation anatomique | pelvis | Repère de la crête iliaque ; élévation/abaissement de hanche (hip hike) visible | — | — | P0 / 2 | spécifié |

## Colonne lombaire

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `l5` | Vertèbre L5 | articulation anatomique | sacrum | Segment L5-S1 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 17° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 565,622 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `l4` | Vertèbre L4 | articulation anatomique | l5 | Segment L4-L5 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 16° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 561,604 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `l3` | Vertèbre L3 | articulation anatomique | l4 | Segment L3-L4 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 15° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 558,585 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `l2` | Vertèbre L2 | articulation anatomique | l3 | Segment L2-L3 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 14° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 554,567 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `l1` | Vertèbre L1 | articulation anatomique | l2 | Segment L1-L2 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 12° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 551,548 | P0 / 3 | implémenté (prototype profil G) — non validé |

## Colonne thoracique

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `t12` | Vertèbre T12 | articulation anatomique | l1 | Segment T12-L1 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 12° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 547,530 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `t11` | Vertèbre T11 | articulation anatomique | t12 | Segment T11-T12 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 12° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 551,515 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `t10` | Vertèbre T10 | articulation anatomique | t11 | Segment T10-T11 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 9° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 554,500 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `t9` | Vertèbre T9 | articulation anatomique | t10 | Segment T9-T10 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 6° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 558,485 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `t8` | Vertèbre T8 | articulation anatomique | t9 | Segment T8-T9 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 6° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 561,470 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `t7` | Vertèbre T7 | articulation anatomique | t8 | Segment T7-T8 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 6° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 565,455 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `t6` | Vertèbre T6 | articulation anatomique | t7 | Segment T6-T7 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 5° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 568,440 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `t5` | Vertèbre T5 | articulation anatomique | t6 | Segment T5-T6 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 4° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 571,417 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `t4` | Vertèbre T4 | articulation anatomique | t5 | Segment T4-T5 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 4° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 574,393 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `t3` | Vertèbre T3 | articulation anatomique | t4 | Segment T3-T4 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 4° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 577,370 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `t2` | Vertèbre T2 | articulation anatomique | t3 | Segment T2-T3 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 4° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 579,347 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `t1` | Vertèbre T1 | articulation anatomique | t2 | Segment T1-T2 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 4° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 582,323 | P0 / 3 | implémenté (prototype profil G) — non validé |

## Colonne cervicale

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `c7` | Vertèbre C7 | articulation anatomique | t1 | Segment C7-T1 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 9° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 585,300 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `c6` | Vertèbre C6 | articulation anatomique | c7 | Segment C6-C7 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 17° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 579,289 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `c5` | Vertèbre C5 | articulation anatomique | c6 | Segment C5-C6 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 20° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 574,279 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `c4` | Vertèbre C4 | articulation anatomique | c5 | Segment C4-C5 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 20° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 568,268 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `c3` | Vertèbre C3 | articulation anatomique | c4 | Segment C3-C4 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 15° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 562,258 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `c2` | Axis (C2) | articulation anatomique | c3 | Segment C2-C3 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 10° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 556,247 | P0 / 3 | implémenté (prototype profil G) — non validé |
| `c1` | Atlas (C1) | articulation anatomique | c2 | Segment C1-C2 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 20° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 551,237 | P0 / 3 | implémenté (prototype profil G) — non validé |

## Tête

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `skull` | Crâne (articulation atlanto-occipitale C0-C1) | articulation anatomique | c1 | Tête ; flexion/extension fine (« oui »), stabilisation du regard | flexion+extension C0-C1 25° [WP] | 545,226 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `jaw` | Mâchoire (mandibule) | articulation anatomique | skull | Ouverture légère (effort, respiration) ; fermée par défaut | ouverture ? [NONE] | — | P2 / 3 | spécifié |
| `eye_l` | Œil gauche (lueur) | articulation anatomique | skull | Orientation du regard ; lueur blanche à préserver | — | — | P1 / 2 | spécifié |
| `eyelid_up_l` | Paupière supérieure gauche | articulation anatomique | skull | Clignement (si compatible avec le design aux yeux lumineux) | — | — | P2 / 3 | spécifié |
| `eye_r` | Œil droit (lueur) | articulation anatomique | skull | Orientation du regard ; lueur blanche à préserver | — | — | P1 / 2 | spécifié |
| `eyelid_up_r` | Paupière supérieure droit | articulation anatomique | skull | Clignement (si compatible avec le design aux yeux lumineux) | — | — | P2 / 3 | spécifié |

## Thorax

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `ribcage` | Cage thoracique | articulation anatomique | t7 | Volume thoracique ; expansion respiratoire | — | — | P0 / 2 | spécifié |
| `sternum` | Sternum | articulation anatomique | ribcage | Avance et monte à l'inspiration ; point d'appui des clavicules | — | — | P0 / 2 | spécifié |
| `costal_l` | Région costale gauche (côtes 1 à 12, logique) | articulation anatomique | ribcage | Représentation logique des 12 côtes ; anime l'expansion latérale | — | — | P1 / 3 | spécifié |
| `costal_r` | Région costale droit (côtes 1 à 12, logique) | articulation anatomique | ribcage | Représentation logique des 12 côtes ; anime l'expansion latérale | — | — | P1 / 3 | spécifié |
| `def_chest_expand` | Expansion thoracique (respiration) | os de déformation | ribcage | Fréquence, amplitude, phase, intensité configurables ; subtil | — | — | P1 / 2 | spécifié |
| `def_serratus_l` | Dentelé antérieur gauche | os de déformation | scapula_l | Protraction (pompe, développé) | — | — | P2 / 3 | spécifié |
| `def_pec_l` | Grand pectoral gauche | os de déformation | ribcage | Étirement en abduction horizontale, contraction en adduction | — | — | P1 / 2 | spécifié |
| `def_serratus_r` | Dentelé antérieur droit | os de déformation | scapula_r | Protraction (pompe, développé) | — | — | P2 / 3 | spécifié |
| `def_pec_r` | Grand pectoral droit | os de déformation | ribcage | Étirement en abduction horizontale, contraction en adduction | — | — | P1 / 2 | spécifié |

## Abdomen

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `def_abdomen_upper` | Abdomen supérieur | os de déformation | l1 | Respiration abdominale, gainage | — | — | P1 / 2 | spécifié |
| `def_abdomen_lower` | Abdomen inférieur | os de déformation | pelvis | Suit le bassin (antéversion) et la respiration | — | — | P1 / 2 | spécifié |
| `def_waist` | Taille | os de déformation | l3 | Conserve le volume de la taille en flexion/inclinaison | — | — | P1 / 2 | spécifié |
| `def_oblique_l` | Obliques gauche | os de déformation | l2 | Compression/étirement en inclinaison et rotation du tronc | — | — | P1 / 2 | spécifié |
| `def_oblique_r` | Obliques droit | os de déformation | l2 | Compression/étirement en inclinaison et rotation du tronc | — | — | P1 / 2 | spécifié |

## Dos

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `def_erector_l` | Érecteurs du rachis gauche | os de déformation | l3 | Relief lombaire en extension (hip hinge, soulevé de terre) | — | — | P1 / 2 | spécifié |
| `def_erector_r` | Érecteurs du rachis droit | os de déformation | l3 | Relief lombaire en extension (hip hinge, soulevé de terre) | — | — | P1 / 2 | spécifié |
| `def_rhomboid_l` | Rhomboïdes gauche (si visibles) | os de déformation | scapula_l | Rétraction scapulaire | — | — | P2 / 3 | spécifié |
| `def_lat_l` | Grand dorsal gauche | os de déformation | ribcage | Visible en traction et en bras levé | — | — | P1 / 2 | spécifié |
| `def_rhomboid_r` | Rhomboïdes droit (si visibles) | os de déformation | scapula_r | Rétraction scapulaire | — | — | P2 / 3 | spécifié |
| `def_lat_r` | Grand dorsal droit | os de déformation | ribcage | Visible en traction et en bras levé | — | — | P1 / 2 | spécifié |

## Épaule

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `clavicle_l` | Clavicule gauche (sterno-claviculaire) | articulation anatomique | t1 | Élévation/abaissement, protraction/rétraction de l'épaule | élévation/abaissement ? [NONE] ; protraction/rétraction ? [NONE] ; rotation axiale ? [NONE] | 565,340 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `scapula_l` | Omoplate gauche (acromio-claviculaire + scapulo-thoracique) | articulation anatomique | clavicle_l | Glisse sur le thorax ; sonnette latérale/médiale, bascule | sonnette latérale/médiale ? [NONE] ; bascule antérieure/postérieure ? [NONE] | 565,340 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `aux_axilla_l` | Aisselle gauche (auxiliaire) | contrôleur auxiliaire | scapula_l | Comble le creux axillaire en abduction/flexion | — | — | P1 / 2 | spécifié |
| `def_trapezius_l` | Trapèze gauche | os de déformation | t1 | Suit l'élévation de la clavicule | — | — | P1 / 2 | spécifié |
| `clavicle_r` | Clavicule droit (sterno-claviculaire) | articulation anatomique | t1 | Élévation/abaissement, protraction/rétraction de l'épaule | élévation/abaissement ? [NONE] ; protraction/rétraction ? [NONE] ; rotation axiale ? [NONE] | 572,337 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `scapula_r` | Omoplate droit (acromio-claviculaire + scapulo-thoracique) | articulation anatomique | clavicle_r | Glisse sur le thorax ; sonnette latérale/médiale, bascule | sonnette latérale/médiale ? [NONE] ; bascule antérieure/postérieure ? [NONE] | 572,337 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `aux_axilla_r` | Aisselle droit (auxiliaire) | contrôleur auxiliaire | scapula_r | Comble le creux axillaire en abduction/flexion | — | — | P1 / 2 | spécifié |
| `def_trapezius_r` | Trapèze droit | os de déformation | t1 | Suit l'élévation de la clavicule | — | — | P1 / 2 | spécifié |

## Bras

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `humerus_l` | Humérus gauche (gléno-humérale) | articulation anatomique | scapula_l | Bras | flexion 0–180° [AAOS] ; extension 0–60° [AAOS] ; abduction 0–180° [AAOS] ; rotation interne 0–70° [AAOS] ; rotation externe 0–90° [AAOS] | 565,340 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `def_delt_ant_l` | Deltoïde antérieur gauche | os de déformation | humerus_l | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | spécifié |
| `def_delt_lat_l` | Deltoïde latéral gauche | os de déformation | humerus_l | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | spécifié |
| `def_delt_post_l` | Deltoïde postérieur gauche | os de déformation | humerus_l | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | spécifié |
| `def_biceps_l` | Biceps gauche | os de déformation | humerus_l | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | spécifié |
| `def_triceps_l` | Triceps gauche | os de déformation | humerus_l | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | spécifié |
| `humerus_r` | Humérus droit (gléno-humérale) | articulation anatomique | scapula_r | Bras | flexion 0–180° [AAOS] ; extension 0–60° [AAOS] ; abduction 0–180° [AAOS] ; rotation interne 0–70° [AAOS] ; rotation externe 0–90° [AAOS] | 572,337 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `def_delt_ant_r` | Deltoïde antérieur droit | os de déformation | humerus_r | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | spécifié |
| `def_delt_lat_r` | Deltoïde latéral droit | os de déformation | humerus_r | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | spécifié |
| `def_delt_post_r` | Deltoïde postérieur droit | os de déformation | humerus_r | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | spécifié |
| `def_biceps_r` | Biceps droit | os de déformation | humerus_r | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | spécifié |
| `def_triceps_r` | Triceps droit | os de déformation | humerus_r | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | spécifié |

## Avant-bras

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `ulna_l` | Ulna gauche (coude, huméro-ulnaire) | articulation anatomique | humerus_l | Flexion/extension du coude | flexion 0–150° [AAOS] ; extension 0–0° [AAOS] | 563,532 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `radius_l` | Radius gauche (radio-ulnaire) | articulation anatomique | ulna_l | Pronation/supination (rotation hors du plan : sprites directionnels, pas une rotation plane) | pronation 0–80° [AAOS] ; supination 0–80° [AAOS] | 563,532 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `aux_forearm_twist_1_l` | Torsion de l'avant-bras gauche 1/2 | contrôleur auxiliaire | radius_l | Répartit la torsion le long de l'avant-bras | — | — | P1 / 2 | spécifié |
| `aux_forearm_twist_2_l` | Torsion de l'avant-bras gauche 2/2 | contrôleur auxiliaire | radius_l | Répartit la torsion le long de l'avant-bras | — | — | P1 / 2 | spécifié |
| `def_forearm_l` | Muscles de l'avant-bras gauche | os de déformation | ulna_l | Relief des fléchisseurs/extenseurs en préhension | — | — | P2 / 3 | spécifié |
| `ulna_r` | Ulna droit (coude, huméro-ulnaire) | articulation anatomique | humerus_r | Flexion/extension du coude | flexion 0–150° [AAOS] ; extension 0–0° [AAOS] | 570,529 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `radius_r` | Radius droit (radio-ulnaire) | articulation anatomique | ulna_r | Pronation/supination (rotation hors du plan : sprites directionnels, pas une rotation plane) | pronation 0–80° [AAOS] ; supination 0–80° [AAOS] | 570,529 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `aux_forearm_twist_1_r` | Torsion de l'avant-bras droit 1/2 | contrôleur auxiliaire | radius_r | Répartit la torsion le long de l'avant-bras | — | — | P1 / 2 | spécifié |
| `aux_forearm_twist_2_r` | Torsion de l'avant-bras droit 2/2 | contrôleur auxiliaire | radius_r | Répartit la torsion le long de l'avant-bras | — | — | P1 / 2 | spécifié |
| `def_forearm_r` | Muscles de l'avant-bras droit | os de déformation | ulna_r | Relief des fléchisseurs/extenseurs en préhension | — | — | P2 / 3 | spécifié |

## Main

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `hand_l` | Main gauche (radio-carpienne, carpe) | articulation anatomique | radius_l | Poignet | flexion 0–80° [AAOS] ; extension 0–70° [AAOS] ; déviation radiale 0–20° [AAOS] ; déviation ulnaire 0–30° [AAOS] | 548,700 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `palm_l` | Paume gauche (arches de la main) | articulation anatomique | hand_l | Creusement de la paume, adaptation à la préhension | — | — | P1 / 2 | spécifié |
| `thumb_mc_l` | 1er métacarpien gauche (trapézo-métacarpienne) | articulation anatomique | palm_l | Opposition/reposition, abduction/adduction du pouce | abduction 0–70° [AAOS] ; opposition ? [NONE] | — | P1 / 2 | spécifié |
| `thumb_prox_l` | Phalange proximale du pouce gauche (MCP) | articulation anatomique | thumb_mc_l | Flexion du pouce | flexion 0–50° [AAOS] | — | P1 / 2 | spécifié |
| `thumb_dist_l` | Phalange distale du pouce gauche (IP) | articulation anatomique | thumb_prox_l | Flexion du pouce | flexion 0–80° [AAOS] | — | P1 / 2 | spécifié |
| `index_mc_l` | Métacarpien de l'index gauche | articulation anatomique | palm_l | Quasi rigide (logique) | — | — | P1 / 3 | spécifié |
| `index_prox_l` | Index gauche — phalange proximale (MCP) | articulation anatomique | index_mc_l | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | — | P1 / 2 | spécifié |
| `index_mid_l` | Index gauche — phalange intermédiaire (IPP) | articulation anatomique | index_prox_l | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | — | P1 / 2 | spécifié |
| `index_dist_l` | Index gauche — phalange distale (IPD) | articulation anatomique | index_mid_l | Flexion seule | flexion 0–90° [AAOS] | — | P1 / 2 | spécifié |
| `middle_mc_l` | Métacarpien de du majeur gauche | articulation anatomique | palm_l | Quasi rigide (logique) | — | — | P1 / 3 | spécifié |
| `middle_prox_l` | Majeur gauche — phalange proximale (MCP) | articulation anatomique | middle_mc_l | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | — | P1 / 2 | spécifié |
| `middle_mid_l` | Majeur gauche — phalange intermédiaire (IPP) | articulation anatomique | middle_prox_l | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | — | P1 / 2 | spécifié |
| `middle_dist_l` | Majeur gauche — phalange distale (IPD) | articulation anatomique | middle_mid_l | Flexion seule | flexion 0–90° [AAOS] | — | P1 / 2 | spécifié |
| `ring_mc_l` | Métacarpien de l'annulaire gauche | articulation anatomique | palm_l | Légère flexion (creusement de la paume) | — | — | P1 / 3 | spécifié |
| `ring_prox_l` | Annulaire gauche — phalange proximale (MCP) | articulation anatomique | ring_mc_l | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | — | P1 / 2 | spécifié |
| `ring_mid_l` | Annulaire gauche — phalange intermédiaire (IPP) | articulation anatomique | ring_prox_l | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | — | P1 / 2 | spécifié |
| `ring_dist_l` | Annulaire gauche — phalange distale (IPD) | articulation anatomique | ring_mid_l | Flexion seule | flexion 0–90° [AAOS] | — | P1 / 2 | spécifié |
| `little_mc_l` | Métacarpien de l'auriculaire gauche | articulation anatomique | palm_l | Légère flexion (creusement de la paume) | — | — | P1 / 3 | spécifié |
| `little_prox_l` | Auriculaire gauche — phalange proximale (MCP) | articulation anatomique | little_mc_l | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | — | P1 / 2 | spécifié |
| `little_mid_l` | Auriculaire gauche — phalange intermédiaire (IPP) | articulation anatomique | little_prox_l | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | — | P1 / 2 | spécifié |
| `little_dist_l` | Auriculaire gauche — phalange distale (IPD) | articulation anatomique | little_mid_l | Flexion seule | flexion 0–90° [AAOS] | — | P1 / 2 | spécifié |
| `sock_hand_l` | Point d'attache main gauche | point d'attache | palm_l | Accroche barre, haltère, kettlebell, poignée, corde, élastique (grip locking) | — | — | P1 / 1 | spécifié |
| `hand_r` | Main droit (radio-carpienne, carpe) | articulation anatomique | radius_r | Poignet | flexion 0–80° [AAOS] ; extension 0–70° [AAOS] ; déviation radiale 0–20° [AAOS] ; déviation ulnaire 0–30° [AAOS] | 555,697 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `palm_r` | Paume droit (arches de la main) | articulation anatomique | hand_r | Creusement de la paume, adaptation à la préhension | — | — | P1 / 2 | spécifié |
| `thumb_mc_r` | 1er métacarpien droit (trapézo-métacarpienne) | articulation anatomique | palm_r | Opposition/reposition, abduction/adduction du pouce | abduction 0–70° [AAOS] ; opposition ? [NONE] | — | P1 / 2 | spécifié |
| `thumb_prox_r` | Phalange proximale du pouce droit (MCP) | articulation anatomique | thumb_mc_r | Flexion du pouce | flexion 0–50° [AAOS] | — | P1 / 2 | spécifié |
| `thumb_dist_r` | Phalange distale du pouce droit (IP) | articulation anatomique | thumb_prox_r | Flexion du pouce | flexion 0–80° [AAOS] | — | P1 / 2 | spécifié |
| `index_mc_r` | Métacarpien de l'index droit | articulation anatomique | palm_r | Quasi rigide (logique) | — | — | P1 / 3 | spécifié |
| `index_prox_r` | Index droit — phalange proximale (MCP) | articulation anatomique | index_mc_r | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | — | P1 / 2 | spécifié |
| `index_mid_r` | Index droit — phalange intermédiaire (IPP) | articulation anatomique | index_prox_r | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | — | P1 / 2 | spécifié |
| `index_dist_r` | Index droit — phalange distale (IPD) | articulation anatomique | index_mid_r | Flexion seule | flexion 0–90° [AAOS] | — | P1 / 2 | spécifié |
| `middle_mc_r` | Métacarpien de du majeur droit | articulation anatomique | palm_r | Quasi rigide (logique) | — | — | P1 / 3 | spécifié |
| `middle_prox_r` | Majeur droit — phalange proximale (MCP) | articulation anatomique | middle_mc_r | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | — | P1 / 2 | spécifié |
| `middle_mid_r` | Majeur droit — phalange intermédiaire (IPP) | articulation anatomique | middle_prox_r | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | — | P1 / 2 | spécifié |
| `middle_dist_r` | Majeur droit — phalange distale (IPD) | articulation anatomique | middle_mid_r | Flexion seule | flexion 0–90° [AAOS] | — | P1 / 2 | spécifié |
| `ring_mc_r` | Métacarpien de l'annulaire droit | articulation anatomique | palm_r | Légère flexion (creusement de la paume) | — | — | P1 / 3 | spécifié |
| `ring_prox_r` | Annulaire droit — phalange proximale (MCP) | articulation anatomique | ring_mc_r | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | — | P1 / 2 | spécifié |
| `ring_mid_r` | Annulaire droit — phalange intermédiaire (IPP) | articulation anatomique | ring_prox_r | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | — | P1 / 2 | spécifié |
| `ring_dist_r` | Annulaire droit — phalange distale (IPD) | articulation anatomique | ring_mid_r | Flexion seule | flexion 0–90° [AAOS] | — | P1 / 2 | spécifié |
| `little_mc_r` | Métacarpien de l'auriculaire droit | articulation anatomique | palm_r | Légère flexion (creusement de la paume) | — | — | P1 / 3 | spécifié |
| `little_prox_r` | Auriculaire droit — phalange proximale (MCP) | articulation anatomique | little_mc_r | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | — | P1 / 2 | spécifié |
| `little_mid_r` | Auriculaire droit — phalange intermédiaire (IPP) | articulation anatomique | little_prox_r | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | — | P1 / 2 | spécifié |
| `little_dist_r` | Auriculaire droit — phalange distale (IPD) | articulation anatomique | little_mid_r | Flexion seule | flexion 0–90° [AAOS] | — | P1 / 2 | spécifié |
| `sock_hand_r` | Point d'attache main droit | point d'attache | palm_r | Accroche barre, haltère, kettlebell, poignée, corde, élastique (grip locking) | — | — | P1 / 1 | spécifié |

## Cuisse

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `femur_l` | Fémur gauche (coxo-fémorale) | articulation anatomique | pelvis | Hanche | flexion 0–120° [AAOS] ; extension 0–30° [AAOS] ; abduction 0–45° [AAOS] ; adduction 0–30° [AAOS] ; rotation interne 0–45° [AAOS] ; rotation externe 0–45° [AAOS] | 525,660 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `def_glute_max_l` | Grand fessier gauche | os de déformation | pelvis | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | spécifié |
| `def_glute_med_l` | Moyen fessier gauche | os de déformation | pelvis | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | spécifié |
| `def_adductors_l` | Adducteurs gauche | os de déformation | femur_l | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | spécifié |
| `def_quads_l` | Quadriceps gauche | os de déformation | femur_l | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | spécifié |
| `def_hamstrings_l` | Ischio-jambiers gauche | os de déformation | femur_l | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | spécifié |
| `aux_thigh_twist_l` | Torsion de cuisse gauche | contrôleur auxiliaire | femur_l | Répartit la rotation interne/externe | — | — | P1 / 2 | spécifié |
| `femur_r` | Fémur droit (coxo-fémorale) | articulation anatomique | pelvis | Hanche | flexion 0–120° [AAOS] ; extension 0–30° [AAOS] ; abduction 0–45° [AAOS] ; adduction 0–30° [AAOS] ; rotation interne 0–45° [AAOS] ; rotation externe 0–45° [AAOS] | 532,657 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `def_glute_max_r` | Grand fessier droit | os de déformation | pelvis | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | spécifié |
| `def_glute_med_r` | Moyen fessier droit | os de déformation | pelvis | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | spécifié |
| `def_adductors_r` | Adducteurs droit | os de déformation | femur_r | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | spécifié |
| `def_quads_r` | Quadriceps droit | os de déformation | femur_r | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | spécifié |
| `def_hamstrings_r` | Ischio-jambiers droit | os de déformation | femur_r | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | spécifié |
| `aux_thigh_twist_r` | Torsion de cuisse droit | contrôleur auxiliaire | femur_r | Répartit la rotation interne/externe | — | — | P1 / 2 | spécifié |

## Jambe

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `tibia_l` | Tibia gauche (genou) | articulation anatomique | femur_l | Genou | flexion 0–135° [AAOS] ; extension 0–0° [AAOS] ; rotation (genou fléchi) ? [NONE] | 535,975 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `patella_l` | Rotule gauche | contrôleur auxiliaire | femur_l | Glisse dans la trochlée en suivant le genou (contrainte pilotée par l'angle du genou) | — | — | P0 / 1 | spécifié |
| `fibula_l` | Fibula gauche | articulation anatomique | tibia_l | Logique (suit le tibia) | — | — | P0 / 3 | spécifié |
| `aux_shin_twist_l` | Torsion de jambe gauche | contrôleur auxiliaire | tibia_l | Répartit la rotation du pied | — | — | P1 / 2 | spécifié |
| `def_calf_l` | Mollet gauche | os de déformation | tibia_l | Contraction en flexion plantaire (propulsion) | — | — | P1 / 2 | spécifié |
| `def_tibialis_l` | Tibial antérieur gauche | os de déformation | tibia_l | Relief en flexion dorsale | — | — | P2 / 3 | spécifié |
| `tibia_r` | Tibia droit (genou) | articulation anatomique | femur_r | Genou | flexion 0–135° [AAOS] ; extension 0–0° [AAOS] ; rotation (genou fléchi) ? [NONE] | 542,972 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `patella_r` | Rotule droit | contrôleur auxiliaire | femur_r | Glisse dans la trochlée en suivant le genou (contrainte pilotée par l'angle du genou) | — | — | P0 / 1 | spécifié |
| `fibula_r` | Fibula droit | articulation anatomique | tibia_r | Logique (suit le tibia) | — | — | P0 / 3 | spécifié |
| `aux_shin_twist_r` | Torsion de jambe droit | contrôleur auxiliaire | tibia_r | Répartit la rotation du pied | — | — | P1 / 2 | spécifié |
| `def_calf_r` | Mollet droit | os de déformation | tibia_r | Contraction en flexion plantaire (propulsion) | — | — | P1 / 2 | spécifié |
| `def_tibialis_r` | Tibial antérieur droit | os de déformation | tibia_r | Relief en flexion dorsale | — | — | P2 / 3 | spécifié |

## Pied

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `talus_l` | Talus gauche (talo-crurale, cheville) | articulation anatomique | tibia_l | Cheville | flexion dorsale 0–20° [AAOS] ; flexion plantaire 0–50° [AAOS] | 558,1345 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `calcaneus_l` | Calcanéus gauche (sous-talienne) | articulation anatomique | talus_l | Inversion/éversion ; pivot du talon | inversion 0–35° [AAOS] ; éversion 0–15° [AAOS] | — | P0 / 1 | spécifié |
| `midfoot_l` | Tarse et médio-pied gauche (voûte plantaire) | articulation anatomique | calcaneus_l | Voûte ; amortissement de la réception | — | — | P1 / 2 | spécifié |
| `mt1_l` | 1er métatarsien gauche | articulation anatomique | midfoot_l | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | spécifié |
| `mt2_l` | 2e métatarsien gauche | articulation anatomique | midfoot_l | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | spécifié |
| `mt3_l` | 3e métatarsien gauche | articulation anatomique | midfoot_l | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | spécifié |
| `mt4_l` | 4e métatarsien gauche | articulation anatomique | midfoot_l | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | spécifié |
| `mt5_l` | 5e métatarsien gauche | articulation anatomique | midfoot_l | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | spécifié |
| `toes_l` | Orteils gauche (bloc de contrôle, MTP) | contrôleur auxiliaire | midfoot_l | Plie la chaussure à la base des orteils (déroulé, propulsion, pointe) | extension MTP (gros orteil) 0–70° [AAOS] ; flexion MTP (gros orteil) 0–45° [AAOS] | 470,1405 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `hallux_prox_l` | Gros orteil gauche — phalange proximale | articulation anatomique | mt1_l | Propulsion | extension 0–70° [AAOS] ; flexion 0–45° [AAOS] | — | P1 / 3 | spécifié |
| `hallux_dist_l` | Gros orteil gauche — phalange distale (IP) | articulation anatomique | hallux_prox_l | Flexion | flexion ? [NONE] | — | P1 / 3 | spécifié |
| `toe2_prox_l` | 2e orteil gauche — phalange proximale | articulation anatomique | mt2_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe2_mid_l` | 2e orteil gauche — phalange intermédiaire | articulation anatomique | toe2_prox_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe2_dist_l` | 2e orteil gauche — phalange distale | articulation anatomique | toe2_mid_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe3_prox_l` | 3e orteil gauche — phalange proximale | articulation anatomique | mt3_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe3_mid_l` | 3e orteil gauche — phalange intermédiaire | articulation anatomique | toe3_prox_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe3_dist_l` | 3e orteil gauche — phalange distale | articulation anatomique | toe3_mid_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe4_prox_l` | 4e orteil gauche — phalange proximale | articulation anatomique | mt4_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe4_mid_l` | 4e orteil gauche — phalange intermédiaire | articulation anatomique | toe4_prox_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe4_dist_l` | 4e orteil gauche — phalange distale | articulation anatomique | toe4_mid_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe5_prox_l` | 5e orteil gauche — phalange proximale | articulation anatomique | mt5_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe5_mid_l` | 5e orteil gauche — phalange intermédiaire | articulation anatomique | toe5_prox_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe5_dist_l` | 5e orteil gauche — phalange distale | articulation anatomique | toe5_mid_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `talus_r` | Talus droit (talo-crurale, cheville) | articulation anatomique | tibia_r | Cheville | flexion dorsale 0–20° [AAOS] ; flexion plantaire 0–50° [AAOS] | 565,1342 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `calcaneus_r` | Calcanéus droit (sous-talienne) | articulation anatomique | talus_r | Inversion/éversion ; pivot du talon | inversion 0–35° [AAOS] ; éversion 0–15° [AAOS] | — | P0 / 1 | spécifié |
| `midfoot_r` | Tarse et médio-pied droit (voûte plantaire) | articulation anatomique | calcaneus_r | Voûte ; amortissement de la réception | — | — | P1 / 2 | spécifié |
| `mt1_r` | 1er métatarsien droit | articulation anatomique | midfoot_r | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | spécifié |
| `mt2_r` | 2e métatarsien droit | articulation anatomique | midfoot_r | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | spécifié |
| `mt3_r` | 3e métatarsien droit | articulation anatomique | midfoot_r | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | spécifié |
| `mt4_r` | 4e métatarsien droit | articulation anatomique | midfoot_r | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | spécifié |
| `mt5_r` | 5e métatarsien droit | articulation anatomique | midfoot_r | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | spécifié |
| `toes_r` | Orteils droit (bloc de contrôle, MTP) | contrôleur auxiliaire | midfoot_r | Plie la chaussure à la base des orteils (déroulé, propulsion, pointe) | extension MTP (gros orteil) 0–70° [AAOS] ; flexion MTP (gros orteil) 0–45° [AAOS] | 477,1402 | P0 / 1 | implémenté (prototype profil G) — non validé |
| `hallux_prox_r` | Gros orteil droit — phalange proximale | articulation anatomique | mt1_r | Propulsion | extension 0–70° [AAOS] ; flexion 0–45° [AAOS] | — | P1 / 3 | spécifié |
| `hallux_dist_r` | Gros orteil droit — phalange distale (IP) | articulation anatomique | hallux_prox_r | Flexion | flexion ? [NONE] | — | P1 / 3 | spécifié |
| `toe2_prox_r` | 2e orteil droit — phalange proximale | articulation anatomique | mt2_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe2_mid_r` | 2e orteil droit — phalange intermédiaire | articulation anatomique | toe2_prox_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe2_dist_r` | 2e orteil droit — phalange distale | articulation anatomique | toe2_mid_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe3_prox_r` | 3e orteil droit — phalange proximale | articulation anatomique | mt3_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe3_mid_r` | 3e orteil droit — phalange intermédiaire | articulation anatomique | toe3_prox_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe3_dist_r` | 3e orteil droit — phalange distale | articulation anatomique | toe3_mid_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe4_prox_r` | 4e orteil droit — phalange proximale | articulation anatomique | mt4_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe4_mid_r` | 4e orteil droit — phalange intermédiaire | articulation anatomique | toe4_prox_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe4_dist_r` | 4e orteil droit — phalange distale | articulation anatomique | toe4_mid_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe5_prox_r` | 5e orteil droit — phalange proximale | articulation anatomique | mt5_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe5_mid_r` | 5e orteil droit — phalange intermédiaire | articulation anatomique | toe5_prox_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |
| `toe5_dist_r` | 5e orteil droit — phalange distale | articulation anatomique | toe5_mid_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | spécifié (logique ; caché par la chaussure) |

## Cheveux

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `hair_fringe_1` | Frange 1/3 | chaîne secondaire | skull | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `hair_fringe_2` | Frange 2/3 | chaîne secondaire | hair_fringe_1 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `hair_fringe_3` | Frange 3/3 | chaîne secondaire | hair_fringe_2 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `hair_top_a_1` | Mèche du dessus A 1/3 | chaîne secondaire | skull | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `hair_top_a_2` | Mèche du dessus A 2/3 | chaîne secondaire | hair_top_a_1 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `hair_top_a_3` | Mèche du dessus A 3/3 | chaîne secondaire | hair_top_a_2 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `hair_top_b_1` | Mèche du dessus B 1/3 | chaîne secondaire | skull | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `hair_top_b_2` | Mèche du dessus B 2/3 | chaîne secondaire | hair_top_b_1 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `hair_top_b_3` | Mèche du dessus B 3/3 | chaîne secondaire | hair_top_b_2 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `hair_back_a_1` | Mèche arrière A 1/3 | chaîne secondaire | skull | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `hair_back_a_2` | Mèche arrière A 2/3 | chaîne secondaire | hair_back_a_1 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `hair_back_a_3` | Mèche arrière A 3/3 | chaîne secondaire | hair_back_a_2 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `hair_back_b_1` | Mèche arrière B 1/3 | chaîne secondaire | skull | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `hair_back_b_2` | Mèche arrière B 2/3 | chaîne secondaire | hair_back_b_1 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `hair_back_b_3` | Mèche arrière B 3/3 | chaîne secondaire | hair_back_b_2 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `ponytail_1` | Queue de cheval (âme fille) 1/5 | chaîne secondaire | skull | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `ponytail_2` | Queue de cheval (âme fille) 2/5 | chaîne secondaire | ponytail_1 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `ponytail_3` | Queue de cheval (âme fille) 3/5 | chaîne secondaire | ponytail_2 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `ponytail_4` | Queue de cheval (âme fille) 4/5 | chaîne secondaire | ponytail_3 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |
| `ponytail_5` | Queue de cheval (âme fille) 5/5 | chaîne secondaire | ponytail_4 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | spécifié |

## Vêtements

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `short_front` | Short — pan avant | chaîne secondaire | pelvis | Suit la hanche avec un léger retard (plis) | — | — | P1 / 2 | spécifié |
| `short_back` | Short — pan arrière | chaîne secondaire | pelvis | Suit la hanche avec un léger retard (plis) | — | — | P1 / 2 | spécifié |
| `short_leg_l` | Short — jambe gauche | chaîne secondaire | femur_l | Suit la hanche avec un léger retard (plis) | — | — | P1 / 2 | spécifié |
| `short_leg_r` | Short — jambe droite | chaîne secondaire | femur_r | Suit la hanche avec un léger retard (plis) | — | — | P1 / 2 | spécifié |

## Accessoires

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |
|---|---|---|---|---|---|---|---|---|
| `sock_back` | Point d'attache dos | point d'attache | t5 | Accessoires futurs (sac, cape...) | — | — | P2 / 3 | spécifié |
| `sock_head` | Point d'attache tête | point d'attache | skull | Bandeau, casquette, effets d'arène | — | — | P2 / 3 | spécifié |
| `sock_chest` | Point d'attache poitrine | point d'attache | sternum | Effets d'arène (mana, forces/faiblesses) | — | — | P2 / 3 | spécifié |

## Contrôleurs (niveau 2)

| Contrôleur | Catégorie | Rôle | Dans le prototype |
|---|---|---|---|
| `ctl_global` | global | Translation, rotation et échelle globales | oui (pose.root) |
| `ctl_motion` | global | Racine de déplacement : sauts, réceptions, déplacement sur place ou dans la scène | oui (root.x / root.y) |
| `ctl_ground` | global | Hauteur du sol, assistance au contact (aucun pied sous le sol) | oui (groundAssist) |
| `ctl_direction` | global | Choix de la représentation directionnelle (8 directions) | non (1 vue) |
| `ctl_cog` | équilibre | Cible du centre de masse ; transfert de poids | partiel (calcul + affichage, pas d'asservissement) |
| `ctl_pelvis_master` | régional | Antéversion / rétroversion, inclinaison, rotation du bassin | oui (antéversion, plan sagittal) |
| `ctl_spine_spline` | régional | Courbure lombaire et thoracique répartie sur les vertèbres (pondération White & Panjabi) | oui (flexion/extension) |
| `ctl_neck` | régional | Courbure cervicale répartie sur C7 à C1 | oui |
| `ctl_head` | régional | Tête (C0-C1) ; option de stabilisation du regard | oui (flexion) ; stabilisation : non |
| `ctl_gaze` | régional | Cible du regard (la tête vise une cible pendant que le corps bouge) | non |
| `ctl_chest` | régional | Orientation de la cage thoracique | non |
| `ctl_breath` | secondaire | Respiration : fréquence, amplitude, phase, intensité, activation | non |
| `ctl_shoulder_l/_r` | régional | Haussement, protraction ; rythme scapulo-huméral automatique (2:1) avec surcharge | oui (haussement, protraction, rythme) |
| `ik_hand_l/_r` | IK | Cible de main (IK 2 segments), mélange FK↔IK progressif, verrouillage (hand planting) | oui |
| `pole_elbow_l/_r` | IK | Orientation du coude (derrière par défaut) | oui (sens fixe) |
| `ik_foot_l/_r` | IK | Cible de pied (IK 2 segments), pied planté (foot planting), mélange FK↔IK | oui |
| `pole_knee_l/_r` | IK | Orientation du genou (devant par défaut) | oui (sens fixe) |
| `ctl_foot_roll_l/_r` | IK | Déroulé du pied : pivots talon, cheville, base des orteils, pointe | partiel (base des orteils + orteils à plat) |
| `ctl_forearm_twist_l/_r` | régional | Pronation / supination → échange de sprites directionnels | non (sprites manquants) |
| `ctl_hand_collective_l/_r` | main | Enroulement, écartement, poing, main ouverte/à plat/relâchée, pince, prises (force, cylindrique, sphérique, crochet) + corrections par doigt | non (sprites de main manquants) |
| `ctl_toes_collective_l/_r` | pied | Orteils ensemble (pied nu) | non |
| `ctl_grip_l/_r` | contact | Préhension d'un objet (barre, haltère, kettlebell, poignée, corde, élastique) : diamètre, points de contact | non |
| `ctl_secondary` | secondaire | Cheveux, short, accessoires : inertie, gravité, amortissement ; auto / manuel / mélangé / coupé | non |
| `ctl_jaw / ctl_eyelids` | visage | Mâchoire, clignement (si compatible avec les yeux lumineux) | non |
| `ctl_gravity_arms` | coordination | Bras pendants (verticaux) quel que soit le buste | oui |
