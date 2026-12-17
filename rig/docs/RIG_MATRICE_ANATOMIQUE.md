# Matrice anatomique du rig (générée — ne pas modifier à la main)

Source : `rig/src/anatomy.js` · générateur : `rig/tools/gen_matrix.mjs` · 2026-12-17

**Main proche, état au 16/12/2026 (N.42).** Les 15 os et leurs contrôleurs restent ceux de N.29 dans le moteur (représentation « tranche », REFUSÉE graphiquement par Kenny le 15/12). La nouvelle main (pièce continue S06e, vue de dos) n'existe que dans le banc indépendant `rig/banc_main/` : implémentée HORS moteur, testée sur PC, fonctionnement anatomique NON validé (audit du 16/12). Solution D (volume par phalange + faces dessinées) : orientation architecturale validée par Kenny le 16/12 ; MAJEUR expérimental en volume complet dans le banc (N.36), faces latérale et palmaire dessinées (planche S06m, 16/12 11h), corrigé en N.37 (profils d'épaisseur dessinés, ongle de côté, peau qui glisse), jointure pliée dessinée et pilotée par l'angle en N.38 (validé par Kenny le 16/12 comme preuve de faisabilité intermédiaire, pas comme rendu final). Main à plat pour les pompes : dessin S06f retouché (N.40), bras porteur validé par Kenny (N.41), DÉCOUPÉ dans un banc dédié `dist/banc_main_plat.html` (N.42 : six pièces, mêmes 15 os, neuf points d'appui, anti-pénétration, pompe testée sur 101 pas avec 0 px de glissement dans le banc), testé sur PC, fonctionnement non validé, rendu anatomique non validé ; autres doigts en demi-cylindre (N.35).

**Défauts connus transversaux, inscrits le 16/12/2026 à la demande de Kenny (N.42) ; à traiter dans leurs modules, pas dans le module de la main.** 1. Pied : les chaussures flottent au-dessus du sol en position de pompe. 2. Pied et orteils : contacts avec le sol non résolus (pieds suspendus). 3. Avant-bras et main ÉLOIGNÉS : incomplets, ancienne représentation de la main, qui passe sous le sol en pompe. 4. Vêtements : superpositions résiduelles du short. 5. Rendu : variations d'intensité du halo violet entre les pièces. 6. Bras : légère différence de texture entre le haut du bras et l'avant-bras de S06f (acceptée par Kenny à ce stade). 7. Bras (constat N.42) : le bras dessiné est décalé de 30 à 40 px du rig, au niveau du coude, par rapport à la ligne coude → poignet de ses os ; en pompe le coude plie dans le plan du profil, l'avant-bras se couche jusqu'à 49,5°. 8. Main à plat (constat N.42) : doigts longs dessinés 13 à 32 % plus longs que les os à l'échelle de S06e.

**Mise à jour N.48 (16/12/2026, 17h50).** 23. Poing fermé : un seul dessin candidat (main proche, dos de la main), non découpé ; il montre le poignet en extension d'environ 37° par rapport à la main ouverte S06e (raccourcissement de projection, os inchangés). 24. Garde de boxe : pose de TEST anatomique seulement, pas une animation de combat ; la main éloignée y reste l'ancienne main ouverte ; son poing est à produire après validation du premier, sans reproduire les problèmes de superposition des pompes. 25. Transition main ouverte → semi-fermée → poing : à construire au découpage, sans disparition artificielle des doigts.

**Mise à jour N.53 (17/12/2026, 1h30).** Géométrie N.52 refusée par Kenny (16/12, 22h50), architecture D conservée. 39. Main proche reconstruite par sections anatomiques paramétrées dans un banc indépendant (avant-bras, poignet, paume, doigts, pouce à volume propre, mêmes 15 os) : implémentée, testée sur PC (1 215 poses : maillages fermés, 0 dégénéré, 0 retourné, os constants, 0 fragment, 0 trou dans une pièce), NON validée ; point 38 : pouce du poing traité (flexions à 94,5 %), paume bombée traitée. 40. Défauts ouverts : volume du pouce à son articulation du bout (0,49 ; recentrage des pivots proposé, non appliqué), enfoncement index / majeur dans le poing (24 px natifs), plis qui se recoupent, jointures non modelées une à une, faces non dessinées en teinte unie, appui au sol, aucune mesure mobile. Détail : RIG_PLAN_ET_TESTS.md §N.53.

**Mise à jour N.52 (16/12/2026, 22h30).** Orientation architecturale D validée par Kenny (21h57), implémentation non validée ; N.50 définitivement refusé comme architecture de rendu. 37. Main proche volumique complète dans un banc indépendant (paume, poignet, avant-bras, cinq doigts, pouce, mêmes 15 os rigides) : implémentée, testée sur PC (413 poses : maillages fermés, 0 triangle dégénéré, 0 retourné, os constants, 0 fragment), NON validée. 38. Défauts ouverts : pouce du poing fermé à 55 %, paume bombée, jointures non saillantes en vue dorsale, faces non dessinées en teinte unie, correctifs dessinés non implémentés, appui au sol non résolu, 8 ms de processeur pour deux mains, aucune mesure mobile. Détail : RIG_PLAN_ET_TESTS.md §N.52.

**Mise à jour N.51 (16/12/2026, 21h05).** N.50 REFUSÉ par Kenny après essais sur son téléphone. 34. Main proche, limitation STRUCTURELLE : les pièces sont des faces dorsales plates sans surface fermée ; trous dans 91 poses sur 171 du banc N.50 et fragments dans 17 (nouveaux contrôles de trous, fragments, silhouette, surface, désormais obligatoires sur les transitions). 35. Les compteurs de triangles retournés (293, 529) ne sont pas comparables entre eux et ne mesurent pas les défauts visibles. 36. Prototype « volume fermé » sur l'index et sa jonction avec la paume : implémenté et testé sur PC (104 poses, 0 trou, 0 fragment), NON validé, un seul doigt, faces palmaires sans dessin. Stratégie technique (A, B, C ou D) en attente de la décision de Kenny ; aucune production graphique avant. Détail : RIG_PLAN_ET_TESTS.md §N.51.

**Mise à jour N.50 (16/12/2026, 20h05).** Animation N.49 refusée par Kenny. Point 27 (pouce replié rigide) : TRAITÉ dans le banc (pouce articulé sur son métacarpien et ses deux phalanges), non validé. Point 28 (bouts rognés) : traité (0,5 % manquant). 31. En vue dorsale, raccourcissement apparent des doigts entre 30 et 70 % de fermeture et reflets des jointures fondus : non résolu sans dessin à mi-course (S06h proposé, non généré). 32. Pouce articulé dans le plan de l'image avec une profondeur par os, sans calcul de contact pouce / doigts. 33. Triangles retournés du banc du poing : 529 au plus, dans les marges transparentes, 15 pixels visibles au plus.

**Mise à jour N.49 (16/12/2026, 19h40).** 26. Poing fermé de la main proche : découpé et piloté par les 15 os dans un banc indépendant, testé sur PC, non validé ; point 25 (transition ouverte, semi-fermée, poing) implémenté dans le banc seulement. 27. Pouce replié du poing : pièce rigide, phalanges non mobiles. 28. Bouts de l'index et de l'auriculaire rognés dans le poing (auriculaire dessiné 6 px du rig plus bas que son os ne le permet, os non modifié). 29. Rotation de l'avant-bras et poing vu de tranche ou de la paume : non couverts, deuxième dessin à décider. 30. Poing non relié au bras complet ni au moteur ; poing de la main éloignée à faire.

**Mise à jour N.47 (16/12/2026, 17h30) : N.46 validé par Kenny comme référence expérimentale des deux mains à plat ; défauts résiduels inscrits à sa demande, NON considérés comme résolus.** 17. Pouces et auriculaires des mains à plat dessinés 7 à 16 % plus courts que leurs os (S06f : auriculaire ×0,93, pouce ×0,84 ; S06g : auriculaire ×0,87, pouce ×0,91). 18. Extrémités de l'index, du majeur et de l'annulaire trop alignées (main proche surtout). 19. Léger double contour des avant-bras dans l'assemblage de la pompe. 20. Lecture difficile des deux mains superposées en profil. 21. Transfert des correctifs N.45 (raccord du coude, fondu musculaire, liseré) vers le moteur principal : non fait, tâche obligatoire avant validation définitive, méthode générique exigée. 22. Aucune mesure de performances sur téléphone pour les bancs de la main (tous les chiffres sont des chiffres PC).

**Mise à jour N.46 (16/12/2026).** Point 8 (doigts trop longs) : TRAITÉ DANS LES DESSINS et dans le banc (retouche ciblée de S06f et S06g : index, majeur, annulaire proches et index, majeur éloignés ramenés de ×1,11 à ×1,31 à ×1,01 à ×1,02 des os ; os inchangés) ; non validé par Kenny ; auriculaires et pouces restent plus courts que leurs os (×0,84 à ×0,93), à arbitrer. Défauts 12 à 16 (raccord du coude, fondu musculaire, liseré, trait pointillé, écart d'axe) : leur traitement dans le moteur est une TÂCHE OBLIGATOIRE avant validation définitive, par une méthode générique valable pour tous les exercices, morphologies, directions et équipements (Kenny, 16/12 17h07) ; aujourd'hui seulement dans le banc et l'assemblage d'étude.

**Mise à jour N.45 (16/12/2026).** Défaut 13 (marche derrière le coude plié) : ramené à 1,5 px au plus dans l'assemblage. Défaut ajouté : 15. MOTEUR, coude proche plié : petit trait pointillé sombre à la saignée du coude, au bord de la découpe du correctif S12 (visible dans le labo seul). 16. Écart de 4,4° entre l'axe dessiné de l'avant-bras du moteur et celui de S06f / S06g.

**Mise à jour N.44 (16/12/2026).** Point 7 CORRIGÉ : le décalage de 30 à 40 px entre le bras dessiné et ses os était une erreur de mesure de l'assemblage d'étude (correspondance monde → écran fausse), pas un défaut du moteur ; il est retiré. Le reste du point 7 (coude plié dans le plan du profil) demeure. Point 6 précisé : au coude, l'avant-bras de S06f / S06g est 6 px plus étroit que le bras du moteur du côté du pli (raccordé dans le banc), et à mi-longueur il est plus fin que l'avant-bras de P00 (52 px contre 89) et plus lisse. Défauts ajoutés : 12. les deux bras complets n'existent que dans un assemblage (bras du moteur + avant-bras du banc), pas dans le moteur ; 13. marche de 2,5 à 5,4 px à l'arrière du coude plié dans cet assemblage ; 14. pas de trait de pli à la saignée du coude.

**Mise à jour N.43 (16/12/2026).** Point 3 (avant-bras et main éloignés) : traité DANS LE BANC seulement (main à plat éloignée S06g, bras résolu séparément, 9 appuis) ; inchangé dans le moteur. Point 8 (doigts trop longs) : diagnostiqué, l'écart vient des dessins S06f et S06g (doigts longs ×1,10 à ×1,24, phalange moyenne ×1,17 à ×1,38), pas des os ni de la perspective ; correction non appliquée, en attente de l'arbitrage de Kenny. Défauts ajoutés : 9. dessin S06g non validé, doigts de la main éloignée imparfaits à la racine quand ils se lèvent seuls ; 10. les deux mains presque superposées se lisent mal à taille réelle ; 11. dans le labo, en position haute, la main proche reste 4 px au-dessus du sol (bras tendu au maximum).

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

**État réel au 2026-12-17** : 236 éléments spécifiés ; 61 implémentés (au moins en partie) dans le prototype de profil ; 59 testés ; 33 validés comme base de travail par Kenny ; aucun validé définitivement. Un élément n'est pas opérationnel parce qu'il est spécifié.

## Racine

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `root` | Racine | racine / orientation | — | Origine du monde du personnage ; jamais animée | — | — | P0 / 1 | oui | non | non | non | spécifié seulement |
| `global` | Contrôle global (translation, rotation, échelle globale) | racine / orientation | root | Place et oriente le personnage dans la scène ; porte l'échelle globale | — | — | P0 / 1 | oui | non | non | non | spécifié seulement |
| `ground` | Référence du sol | racine / orientation | global | Hauteur et pente du sol ; sert aux contacts (foot planting) | — | — | P0 / 1 | oui | non | non | non | spécifié seulement |
| `motion_root` | Racine de déplacement | racine / orientation | global | Déplacement horizontal/vertical, sauts, réceptions, déplacement sur place ou dans l'environnement | — | — | P0 / 1 | oui | non | non | non | spécifié seulement |
| `body_orient` | Orientation du corps (direction de vue) | racine / orientation | motion_root | Choisit la représentation directionnelle (8 directions) sans toucher aux données de mouvement | — | — | P0 / 1 | oui | non | non | non | spécifié seulement |
| `com` | Centre de masse (calculé) | contrôleur auxiliaire | motion_root | Estimé à partir des masses segmentaires (WINTER) ; affichable avec sa projection au sol | — | — | P0 / 1 | oui | non | non | non | spécifié seulement |
| `cog_ctrl` | Contrôle du centre de gravité | racine / orientation | motion_root | Déplace le bassin pour amener le centre de masse sur une cible (transfert de poids) | — | — | P0 / 1 | oui | non | non | non | spécifié seulement |
| `support` | Référence d'appui (base de sustentation) | contrôleur auxiliaire | ground | Polygone formé par les contacts actifs (talons, avant-pieds, mains...) | — | — | P0 / 1 | oui | non | non | non | spécifié seulement |

## Bassin

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `pelvis` | Bassin (os coxaux + sacrum, bloc) | articulation anatomique | motion_root | Racine anatomique du corps ; antéversion/rétroversion, inclinaison, rotation, translation | antéversion(+)/rétroversion(-) ? [NONE] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 525,660 | P0 / 1 | oui | oui | oui | base de travail (Kenny, 15/12) | pli ventre / cuisse en flexion combinée hanche + lombaires (31 retournés cachés) |
| `sacrum` | Sacrum | articulation anatomique | pelvis | Base de la colonne ; articulation lombosacrée avec L5 | — | — | P0 / 2 | oui | non | non | non | spécifié seulement |
| `coccyx` | Coccyx | articulation anatomique | sacrum | Logique uniquement (aucune mobilité utile à l'animation) | — | — | P2 / 3 | oui | non | non | non | spécifié seulement |
| `ilium_l` | Région iliaque gauche | articulation anatomique | pelvis | Repère de la crête iliaque ; élévation/abaissement de hanche (hip hike) visible | — | — | P0 / 2 | oui | non | non | non | spécifié seulement |
| `ilium_r` | Région iliaque droit | articulation anatomique | pelvis | Repère de la crête iliaque ; élévation/abaissement de hanche (hip hike) visible | — | — | P0 / 2 | oui | non | non | non | spécifié seulement |

## Colonne lombaire

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `l5` | Vertèbre L5 | articulation anatomique | sacrum | Segment L5-S1 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 17° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 565,622 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun pli dessiné des abdominaux ; 69 retournés à 60° ; rythme lombo-pelvien automatique non fait |
| `l4` | Vertèbre L4 | articulation anatomique | l5 | Segment L4-L5 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 16° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 561,604 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun pli dessiné des abdominaux ; 69 retournés à 60° ; rythme lombo-pelvien automatique non fait |
| `l3` | Vertèbre L3 | articulation anatomique | l4 | Segment L3-L4 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 15° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 558,585 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun pli dessiné des abdominaux ; 69 retournés à 60° ; rythme lombo-pelvien automatique non fait |
| `l2` | Vertèbre L2 | articulation anatomique | l3 | Segment L2-L3 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 14° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 554,567 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun pli dessiné des abdominaux ; 69 retournés à 60° ; rythme lombo-pelvien automatique non fait |
| `l1` | Vertèbre L1 | articulation anatomique | l2 | Segment L1-L2 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 12° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 551,548 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun pli dessiné des abdominaux ; 69 retournés à 60° ; rythme lombo-pelvien automatique non fait |

## Colonne thoracique

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `t12` | Vertèbre T12 | articulation anatomique | l1 | Segment T12-L1 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 12° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 547,530 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun relief dessiné du dos ; côtes et respiration non faites |
| `t11` | Vertèbre T11 | articulation anatomique | t12 | Segment T11-T12 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 12° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 551,515 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun relief dessiné du dos ; côtes et respiration non faites |
| `t10` | Vertèbre T10 | articulation anatomique | t11 | Segment T10-T11 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 9° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 554,500 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun relief dessiné du dos ; côtes et respiration non faites |
| `t9` | Vertèbre T9 | articulation anatomique | t10 | Segment T9-T10 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 6° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 558,485 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun relief dessiné du dos ; côtes et respiration non faites |
| `t8` | Vertèbre T8 | articulation anatomique | t9 | Segment T8-T9 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 6° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 561,470 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun relief dessiné du dos ; côtes et respiration non faites |
| `t7` | Vertèbre T7 | articulation anatomique | t8 | Segment T7-T8 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 6° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 565,455 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun relief dessiné du dos ; côtes et respiration non faites |
| `t6` | Vertèbre T6 | articulation anatomique | t7 | Segment T6-T7 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 5° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 568,440 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun relief dessiné du dos ; côtes et respiration non faites |
| `t5` | Vertèbre T5 | articulation anatomique | t6 | Segment T5-T6 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 4° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 571,417 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun relief dessiné du dos ; côtes et respiration non faites |
| `t4` | Vertèbre T4 | articulation anatomique | t5 | Segment T4-T5 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 4° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 574,393 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun relief dessiné du dos ; côtes et respiration non faites |
| `t3` | Vertèbre T3 | articulation anatomique | t4 | Segment T3-T4 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 4° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 577,370 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun relief dessiné du dos ; côtes et respiration non faites |
| `t2` | Vertèbre T2 | articulation anatomique | t3 | Segment T2-T3 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 4° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 579,347 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun relief dessiné du dos ; côtes et respiration non faites |
| `t1` | Vertèbre T1 | articulation anatomique | t2 | Segment T1-T2 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 4° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 582,323 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | aucun relief dessiné du dos ; côtes et respiration non faites |

## Colonne cervicale

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `c7` | Vertèbre C7 | articulation anatomique | t1 | Segment C7-T1 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 9° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 585,300 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | cheveux de la nuque étirés avec la peau ; aucun pli dessiné |
| `c6` | Vertèbre C6 | articulation anatomique | c7 | Segment C6-C7 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 17° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 579,289 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | cheveux de la nuque étirés avec la peau ; aucun pli dessiné |
| `c5` | Vertèbre C5 | articulation anatomique | c6 | Segment C5-C6 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 20° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 574,279 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | cheveux de la nuque étirés avec la peau ; aucun pli dessiné |
| `c4` | Vertèbre C4 | articulation anatomique | c5 | Segment C4-C5 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 20° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 568,268 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | cheveux de la nuque étirés avec la peau ; aucun pli dessiné |
| `c3` | Vertèbre C3 | articulation anatomique | c4 | Segment C3-C4 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 15° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 562,258 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | cheveux de la nuque étirés avec la peau ; aucun pli dessiné |
| `c2` | Axis (C2) | articulation anatomique | c3 | Segment C2-C3 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 10° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 556,247 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | cheveux de la nuque étirés avec la peau ; aucun pli dessiné |
| `c1` | Atlas (C1) | articulation anatomique | c2 | Segment C1-C2 ; reçoit sa part de courbure par la spline de colonne | flexion+extension (cumul) 20° [WP] ; inclinaison latérale ? [NONE] ; rotation axiale ? [NONE] | 551,237 | P0 / 3 | oui | oui | oui | base de travail (Kenny, 15/12) | cheveux de la nuque étirés avec la peau ; aucun pli dessiné |

## Tête

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `skull` | Crâne (articulation atlanto-occipitale C0-C1) | articulation anatomique | c1 | Tête ; flexion/extension fine (« oui »), stabilisation du regard | flexion+extension C0-C1 25° [WP] | 545,226 | P0 / 1 | oui | oui (flexion / extension) | oui | base de travail (Kenny, 15/12) | rotation et inclinaison impossibles en profil ; menton un peu écrasé en flexion |
| `jaw` | Mâchoire (mandibule) | articulation anatomique | skull | Ouverture légère (effort, respiration) ; fermée par défaut | ouverture ? [NONE] | — | P2 / 3 | oui | non | non | non | spécifié seulement |
| `eye_l` | Œil gauche (lueur) | articulation anatomique | skull | Orientation du regard ; lueur blanche à préserver | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `eyelid_up_l` | Paupière supérieure gauche | articulation anatomique | skull | Clignement (si compatible avec le design aux yeux lumineux) | — | — | P2 / 3 | oui | non | non | non | spécifié seulement |
| `eye_r` | Œil droit (lueur) | articulation anatomique | skull | Orientation du regard ; lueur blanche à préserver | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `eyelid_up_r` | Paupière supérieure droit | articulation anatomique | skull | Clignement (si compatible avec le design aux yeux lumineux) | — | — | P2 / 3 | oui | non | non | non | spécifié seulement |

## Thorax

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `ribcage` | Cage thoracique | articulation anatomique | t7 | Volume thoracique ; expansion respiratoire | — | — | P0 / 2 | oui | non | non | non | spécifié seulement |
| `sternum` | Sternum | articulation anatomique | ribcage | Avance et monte à l'inspiration ; point d'appui des clavicules | — | — | P0 / 2 | oui | non | non | non | spécifié seulement |
| `costal_l` | Région costale gauche (côtes 1 à 12, logique) | articulation anatomique | ribcage | Représentation logique des 12 côtes ; anime l'expansion latérale | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `costal_r` | Région costale droit (côtes 1 à 12, logique) | articulation anatomique | ribcage | Représentation logique des 12 côtes ; anime l'expansion latérale | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `def_chest_expand` | Expansion thoracique (respiration) | os de déformation | ribcage | Fréquence, amplitude, phase, intensité configurables ; subtil | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_serratus_l` | Dentelé antérieur gauche | os de déformation | scapula_l | Protraction (pompe, développé) | — | — | P2 / 3 | oui | non | non | non | spécifié seulement |
| `def_pec_l` | Grand pectoral gauche | os de déformation | ribcage | Étirement en abduction horizontale, contraction en adduction | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_serratus_r` | Dentelé antérieur droit | os de déformation | scapula_r | Protraction (pompe, développé) | — | — | P2 / 3 | oui | non | non | non | spécifié seulement |
| `def_pec_r` | Grand pectoral droit | os de déformation | ribcage | Étirement en abduction horizontale, contraction en adduction | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |

## Abdomen

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `def_abdomen_upper` | Abdomen supérieur | os de déformation | l1 | Respiration abdominale, gainage | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_abdomen_lower` | Abdomen inférieur | os de déformation | pelvis | Suit le bassin (antéversion) et la respiration | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_waist` | Taille | os de déformation | l3 | Conserve le volume de la taille en flexion/inclinaison | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_oblique_l` | Obliques gauche | os de déformation | l2 | Compression/étirement en inclinaison et rotation du tronc | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_oblique_r` | Obliques droit | os de déformation | l2 | Compression/étirement en inclinaison et rotation du tronc | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |

## Dos

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `def_erector_l` | Érecteurs du rachis gauche | os de déformation | l3 | Relief lombaire en extension (hip hinge, soulevé de terre) | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_erector_r` | Érecteurs du rachis droit | os de déformation | l3 | Relief lombaire en extension (hip hinge, soulevé de terre) | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_rhomboid_l` | Rhomboïdes gauche (si visibles) | os de déformation | scapula_l | Rétraction scapulaire | — | — | P2 / 3 | oui | non | non | non | spécifié seulement |
| `def_lat_l` | Grand dorsal gauche | os de déformation | ribcage | Visible en traction et en bras levé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_rhomboid_r` | Rhomboïdes droit (si visibles) | os de déformation | scapula_r | Rétraction scapulaire | — | — | P2 / 3 | oui | non | non | non | spécifié seulement |
| `def_lat_r` | Grand dorsal droit | os de déformation | ribcage | Visible en traction et en bras levé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |

## Épaule

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `clavicle_l` | Clavicule gauche (sterno-claviculaire) | articulation anatomique | t1 | Élévation/abaissement, protraction/rétraction de l'épaule | élévation/abaissement ? [NONE] ; protraction/rétraction ? [NONE] ; rotation axiale ? [NONE] | 565,340 | P0 / 1 | oui | oui (un os pour scapula et clavicule) | oui | base de travail (Kenny, 15/12) : épaule S03a, S03b | clavicule, thorax et descente du bras restants |
| `scapula_l` | Omoplate gauche (acromio-claviculaire + scapulo-thoracique) | articulation anatomique | clavicle_l | Glisse sur le thorax ; sonnette latérale/médiale, bascule | sonnette latérale/médiale ? [NONE] ; bascule antérieure/postérieure ? [NONE] | 565,340 | P0 / 1 | oui | oui (un os pour scapula et clavicule) | oui | base de travail (Kenny, 15/12) : épaule S03a, S03b | clavicule, thorax et descente du bras restants |
| `aux_axilla_l` | Aisselle gauche (auxiliaire) | contrôleur auxiliaire | scapula_l | Comble le creux axillaire en abduction/flexion | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_trapezius_l` | Trapèze gauche | os de déformation | t1 | Suit l'élévation de la clavicule | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `clavicle_r` | Clavicule droit (sterno-claviculaire) | articulation anatomique | t1 | Élévation/abaissement, protraction/rétraction de l'épaule | élévation/abaissement ? [NONE] ; protraction/rétraction ? [NONE] ; rotation axiale ? [NONE] | 572,337 | P0 / 1 | oui | oui (bras éloigné S05, maillage et poids propres) | oui (N.24) | non, en attente | aucun correctif dessiné (épaule, coude) ; main figée paume visible |
| `scapula_r` | Omoplate droit (acromio-claviculaire + scapulo-thoracique) | articulation anatomique | clavicle_r | Glisse sur le thorax ; sonnette latérale/médiale, bascule | sonnette latérale/médiale ? [NONE] ; bascule antérieure/postérieure ? [NONE] | 572,337 | P0 / 1 | oui | oui (bras éloigné S05, maillage et poids propres) | oui (N.24) | non, en attente | aucun correctif dessiné (épaule, coude) ; main figée paume visible |
| `aux_axilla_r` | Aisselle droit (auxiliaire) | contrôleur auxiliaire | scapula_r | Comble le creux axillaire en abduction/flexion | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_trapezius_r` | Trapèze droit | os de déformation | t1 | Suit l'élévation de la clavicule | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |

## Bras

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `humerus_l` | Humérus gauche (gléno-humérale) | articulation anatomique | scapula_l | Bras | flexion 0–180° [AAOS] ; extension 0–60° [AAOS] ; abduction 0–180° [AAOS] ; rotation interne 0–70° [AAOS] ; rotation externe 0–90° [AAOS] | 565,340 | P0 / 1 | oui | oui | oui | base de travail (Kenny, 15/12) | étoiles non séparées à l'épaule |
| `def_delt_ant_l` | Deltoïde antérieur gauche | os de déformation | humerus_l | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_delt_lat_l` | Deltoïde latéral gauche | os de déformation | humerus_l | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_delt_post_l` | Deltoïde postérieur gauche | os de déformation | humerus_l | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_biceps_l` | Biceps gauche | os de déformation | humerus_l | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_triceps_l` | Triceps gauche | os de déformation | humerus_l | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `humerus_r` | Humérus droit (gléno-humérale) | articulation anatomique | scapula_r | Bras | flexion 0–180° [AAOS] ; extension 0–60° [AAOS] ; abduction 0–180° [AAOS] ; rotation interne 0–70° [AAOS] ; rotation externe 0–90° [AAOS] | 572,337 | P0 / 1 | oui | oui (bras éloigné S05, maillage et poids propres) | oui (N.24) | non, en attente | aucun correctif dessiné (épaule, coude) ; main figée paume visible |
| `def_delt_ant_r` | Deltoïde antérieur droit | os de déformation | humerus_r | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_delt_lat_r` | Deltoïde latéral droit | os de déformation | humerus_r | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_delt_post_r` | Deltoïde postérieur droit | os de déformation | humerus_r | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_biceps_r` | Biceps droit | os de déformation | humerus_r | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_triceps_r` | Triceps droit | os de déformation | humerus_r | Gonflement/étirement selon l'angle et la phase d'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |

## Avant-bras

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `ulna_l` | Ulna gauche (coude, huméro-ulnaire) | articulation anatomique | humerus_l | Flexion/extension du coude | flexion 0–150° [AAOS] ; extension 0–0° [AAOS] | 563,532 | P0 / 1 | oui | oui (un os pour radius et ulna) | oui | base de travail (Kenny, 15/12) : coude S12 | pronation et supination impossibles en profil |
| `radius_l` | Radius gauche (radio-ulnaire) | articulation anatomique | ulna_l | Pronation/supination (rotation hors du plan : sprites directionnels, pas une rotation plane) | pronation 0–80° [AAOS] ; supination 0–80° [AAOS] | 563,532 | P0 / 1 | oui | oui (un os pour radius et ulna) | oui | base de travail (Kenny, 15/12) : coude S12 | pronation et supination impossibles en profil |
| `aux_forearm_twist_1_l` | Torsion de l'avant-bras gauche 1/2 | contrôleur auxiliaire | radius_l | Répartit la torsion le long de l'avant-bras | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `aux_forearm_twist_2_l` | Torsion de l'avant-bras gauche 2/2 | contrôleur auxiliaire | radius_l | Répartit la torsion le long de l'avant-bras | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_forearm_l` | Muscles de l'avant-bras gauche | os de déformation | ulna_l | Relief des fléchisseurs/extenseurs en préhension | — | — | P2 / 3 | oui | non | non | non | spécifié seulement |
| `ulna_r` | Ulna droit (coude, huméro-ulnaire) | articulation anatomique | humerus_r | Flexion/extension du coude | flexion 0–150° [AAOS] ; extension 0–0° [AAOS] | 570,529 | P0 / 1 | oui | oui (bras éloigné S05, maillage et poids propres) | oui (N.24) | non, en attente | aucun correctif dessiné (épaule, coude) ; main figée paume visible |
| `radius_r` | Radius droit (radio-ulnaire) | articulation anatomique | ulna_r | Pronation/supination (rotation hors du plan : sprites directionnels, pas une rotation plane) | pronation 0–80° [AAOS] ; supination 0–80° [AAOS] | 570,529 | P0 / 1 | oui | oui (bras éloigné S05, maillage et poids propres) | oui (N.24) | non, en attente | aucun correctif dessiné (épaule, coude) ; main figée paume visible |
| `aux_forearm_twist_1_r` | Torsion de l'avant-bras droit 1/2 | contrôleur auxiliaire | radius_r | Répartit la torsion le long de l'avant-bras | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `aux_forearm_twist_2_r` | Torsion de l'avant-bras droit 2/2 | contrôleur auxiliaire | radius_r | Répartit la torsion le long de l'avant-bras | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_forearm_r` | Muscles de l'avant-bras droit | os de déformation | ulna_r | Relief des fléchisseurs/extenseurs en préhension | — | — | P2 / 3 | oui | non | non | non | spécifié seulement |

## Main

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `hand_l` | Main gauche (radio-carpienne, carpe) | articulation anatomique | radius_l | Poignet | flexion 0–80° [AAOS] ; extension 0–70° [AAOS] ; déviation radiale 0–20° [AAOS] ; déviation ulnaire 0–30° [AAOS] | 548,700 | P0 / 1 | oui | oui (deux représentations : dos figée, tranche articulée) | oui (N.29) | non, en attente | poignet : déviation (vue de dos) et flexion / extension (vue par la tranche, N.29) ; raccord avec l'avant-bras provisoire (pince géométrique, pas de dessin) ; la main de P00 vue de dos reste figée |
| `palm_l` | Paume gauche (arches de la main) | articulation anatomique | hand_l | Creusement de la paume, adaptation à la préhension | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `thumb_mc_l` | 1er métacarpien gauche (trapézo-métacarpienne) | articulation anatomique | palm_l | Opposition/reposition, abduction/adduction du pouce | abduction 0–70° [AAOS] ; opposition ? [NONE] | 542,703 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `thumb_prox_l` | Phalange proximale du pouce gauche (MCP) | articulation anatomique | thumb_mc_l | Flexion du pouce | flexion 0–50° [AAOS] | 523,731 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `thumb_dist_l` | Phalange distale du pouce gauche (IP) | articulation anatomique | thumb_prox_l | Flexion du pouce | flexion 0–80° [AAOS] | 509,751 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `index_mc_l` | Métacarpien de l'index gauche | articulation anatomique | palm_l | Quasi rigide (logique) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `index_prox_l` | Index gauche — phalange proximale (MCP) | articulation anatomique | index_mc_l | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | 535,750 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `index_mid_l` | Index gauche — phalange intermédiaire (IPP) | articulation anatomique | index_prox_l | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | 527,780 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `index_dist_l` | Index gauche — phalange distale (IPD) | articulation anatomique | index_mid_l | Flexion seule | flexion 0–90° [AAOS] | 522,798 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `middle_mc_l` | Métacarpien de du majeur gauche | articulation anatomique | palm_l | Quasi rigide (logique) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `middle_prox_l` | Majeur gauche — phalange proximale (MCP) | articulation anatomique | middle_mc_l | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | 535,752 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `middle_mid_l` | Majeur gauche — phalange intermédiaire (IPP) | articulation anatomique | middle_prox_l | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | 525,787 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `middle_dist_l` | Majeur gauche — phalange distale (IPD) | articulation anatomique | middle_mid_l | Flexion seule | flexion 0–90° [AAOS] | 520,806 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `ring_mc_l` | Métacarpien de l'annulaire gauche | articulation anatomique | palm_l | Légère flexion (creusement de la paume) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `ring_prox_l` | Annulaire gauche — phalange proximale (MCP) | articulation anatomique | ring_mc_l | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | 535,749 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `ring_mid_l` | Annulaire gauche — phalange intermédiaire (IPP) | articulation anatomique | ring_prox_l | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | 527,781 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `ring_dist_l` | Annulaire gauche — phalange distale (IPD) | articulation anatomique | ring_mid_l | Flexion seule | flexion 0–90° [AAOS] | 522,799 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `little_mc_l` | Métacarpien de l'auriculaire gauche | articulation anatomique | palm_l | Légère flexion (creusement de la paume) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `little_prox_l` | Auriculaire gauche — phalange proximale (MCP) | articulation anatomique | little_mc_l | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | 537,746 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `little_mid_l` | Auriculaire gauche — phalange intermédiaire (IPP) | articulation anatomique | little_prox_l | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | 531,767 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `little_dist_l` | Auriculaire gauche — phalange distale (IPD) | articulation anatomique | little_mid_l | Flexion seule | flexion 0–90° [AAOS] | 527,779 | P1 / 2 | oui | oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement) | oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites) | non, en attente | sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan |
| `sock_hand_l` | Point d'attache main gauche | point d'attache | palm_l | Accroche barre, haltère, kettlebell, poignée, corde, élastique (grip locking) | — | — | P1 / 1 | oui | non | non | non | spécifié seulement |
| `hand_r` | Main droit (radio-carpienne, carpe) | articulation anatomique | radius_r | Poignet | flexion 0–80° [AAOS] ; extension 0–70° [AAOS] ; déviation radiale 0–20° [AAOS] ; déviation ulnaire 0–30° [AAOS] | 555,697 | P0 / 1 | oui | oui (bras éloigné S05, maillage et poids propres) | oui (N.24) | non, en attente | aucun correctif dessiné (épaule, coude) ; main figée paume visible |
| `palm_r` | Paume droit (arches de la main) | articulation anatomique | hand_r | Creusement de la paume, adaptation à la préhension | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `thumb_mc_r` | 1er métacarpien droit (trapézo-métacarpienne) | articulation anatomique | palm_r | Opposition/reposition, abduction/adduction du pouce | abduction 0–70° [AAOS] ; opposition ? [NONE] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `thumb_prox_r` | Phalange proximale du pouce droit (MCP) | articulation anatomique | thumb_mc_r | Flexion du pouce | flexion 0–50° [AAOS] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `thumb_dist_r` | Phalange distale du pouce droit (IP) | articulation anatomique | thumb_prox_r | Flexion du pouce | flexion 0–80° [AAOS] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `index_mc_r` | Métacarpien de l'index droit | articulation anatomique | palm_r | Quasi rigide (logique) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `index_prox_r` | Index droit — phalange proximale (MCP) | articulation anatomique | index_mc_r | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `index_mid_r` | Index droit — phalange intermédiaire (IPP) | articulation anatomique | index_prox_r | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `index_dist_r` | Index droit — phalange distale (IPD) | articulation anatomique | index_mid_r | Flexion seule | flexion 0–90° [AAOS] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `middle_mc_r` | Métacarpien de du majeur droit | articulation anatomique | palm_r | Quasi rigide (logique) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `middle_prox_r` | Majeur droit — phalange proximale (MCP) | articulation anatomique | middle_mc_r | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `middle_mid_r` | Majeur droit — phalange intermédiaire (IPP) | articulation anatomique | middle_prox_r | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `middle_dist_r` | Majeur droit — phalange distale (IPD) | articulation anatomique | middle_mid_r | Flexion seule | flexion 0–90° [AAOS] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `ring_mc_r` | Métacarpien de l'annulaire droit | articulation anatomique | palm_r | Légère flexion (creusement de la paume) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `ring_prox_r` | Annulaire droit — phalange proximale (MCP) | articulation anatomique | ring_mc_r | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `ring_mid_r` | Annulaire droit — phalange intermédiaire (IPP) | articulation anatomique | ring_prox_r | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `ring_dist_r` | Annulaire droit — phalange distale (IPD) | articulation anatomique | ring_mid_r | Flexion seule | flexion 0–90° [AAOS] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `little_mc_r` | Métacarpien de l'auriculaire droit | articulation anatomique | palm_r | Légère flexion (creusement de la paume) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `little_prox_r` | Auriculaire droit — phalange proximale (MCP) | articulation anatomique | little_mc_r | Flexion/extension, écartement | flexion 0–90° [AAOS] ; écartement ? [NONE] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `little_mid_r` | Auriculaire droit — phalange intermédiaire (IPP) | articulation anatomique | little_prox_r | Flexion seule (pas de rotation) | flexion 0–100° [AAOS] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `little_dist_r` | Auriculaire droit — phalange distale (IPD) | articulation anatomique | little_mid_r | Flexion seule | flexion 0–90° [AAOS] | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `sock_hand_r` | Point d'attache main droit | point d'attache | palm_r | Accroche barre, haltère, kettlebell, poignée, corde, élastique (grip locking) | — | — | P1 / 1 | oui | non | non | non | spécifié seulement |

## Cuisse

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `femur_l` | Fémur gauche (coxo-fémorale) | articulation anatomique | pelvis | Hanche | flexion 0–120° [AAOS] ; extension 0–30° [AAOS] ; abduction 0–45° [AAOS] ; adduction 0–30° [AAOS] ; rotation interne 0–45° [AAOS] ; rotation externe 0–45° [AAOS] | 525,660 | P0 / 1 | oui | oui | oui | base de travail (Kenny, 15/12) : hanche S10, S11, S13 | contours irréguliers au fessier ; transitions entre dessins ; adducteurs ; 119 retournés cachés en squat profond |
| `def_glute_max_l` | Grand fessier gauche | os de déformation | pelvis | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_glute_med_l` | Moyen fessier gauche | os de déformation | pelvis | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_adductors_l` | Adducteurs gauche | os de déformation | femur_l | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_quads_l` | Quadriceps gauche | os de déformation | femur_l | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_hamstrings_l` | Ischio-jambiers gauche | os de déformation | femur_l | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `aux_thigh_twist_l` | Torsion de cuisse gauche | contrôleur auxiliaire | femur_l | Répartit la rotation interne/externe | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `femur_r` | Fémur droit (coxo-fémorale) | articulation anatomique | pelvis | Hanche | flexion 0–120° [AAOS] ; extension 0–30° [AAOS] ; abduction 0–45° [AAOS] ; adduction 0–30° [AAOS] ; rotation interne 0–45° [AAOS] ; rotation externe 0–45° [AAOS] | 532,657 | P0 / 1 | oui | oui (jambe éloignée S04, maillage et poids propres) | oui (N.24) | non, en attente | aucun correctif dessiné (genou, hanche) ; chaussure cuite ; étoiles séparées en fichier mais non branchées |
| `def_glute_max_r` | Grand fessier droit | os de déformation | pelvis | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_glute_med_r` | Moyen fessier droit | os de déformation | pelvis | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_adductors_r` | Adducteurs droit | os de déformation | femur_r | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_quads_r` | Quadriceps droit | os de déformation | femur_r | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_hamstrings_r` | Ischio-jambiers droit | os de déformation | femur_r | Variation de volume selon l'angle et l'effort | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `aux_thigh_twist_r` | Torsion de cuisse droit | contrôleur auxiliaire | femur_r | Répartit la rotation interne/externe | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |

## Jambe

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `tibia_l` | Tibia gauche (genou) | articulation anatomique | femur_l | Genou | flexion 0–135° [AAOS] ; extension 0–0° [AAOS] ; rotation (genou fléchi) ? [NONE] | 535,975 | P0 / 1 | oui | oui | oui | base fonctionnelle (Kenny, 15/12) : genou S08 | ligne de contact droite ; inversions résiduelles ; transition 75-90° |
| `patella_l` | Rotule gauche | contrôleur auxiliaire | femur_l | Glisse dans la trochlée en suivant le genou (contrainte pilotée par l'angle du genou) | — | — | P0 / 1 | oui | non | non | non | spécifié seulement |
| `fibula_l` | Fibula gauche | articulation anatomique | tibia_l | Logique (suit le tibia) | — | — | P0 / 3 | oui | non | non | non | spécifié seulement |
| `aux_shin_twist_l` | Torsion de jambe gauche | contrôleur auxiliaire | tibia_l | Répartit la rotation du pied | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_calf_l` | Mollet gauche | os de déformation | tibia_l | Contraction en flexion plantaire (propulsion) | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_tibialis_l` | Tibial antérieur gauche | os de déformation | tibia_l | Relief en flexion dorsale | — | — | P2 / 3 | oui | non | non | non | spécifié seulement |
| `tibia_r` | Tibia droit (genou) | articulation anatomique | femur_r | Genou | flexion 0–135° [AAOS] ; extension 0–0° [AAOS] ; rotation (genou fléchi) ? [NONE] | 542,972 | P0 / 1 | oui | oui (jambe éloignée S04, maillage et poids propres) | oui (N.24) | non, en attente | aucun correctif dessiné (genou, hanche) ; chaussure cuite ; étoiles séparées en fichier mais non branchées |
| `patella_r` | Rotule droit | contrôleur auxiliaire | femur_r | Glisse dans la trochlée en suivant le genou (contrainte pilotée par l'angle du genou) | — | — | P0 / 1 | oui | non | non | non | spécifié seulement |
| `fibula_r` | Fibula droit | articulation anatomique | tibia_r | Logique (suit le tibia) | — | — | P0 / 3 | oui | non | non | non | spécifié seulement |
| `aux_shin_twist_r` | Torsion de jambe droit | contrôleur auxiliaire | tibia_r | Répartit la rotation du pied | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_calf_r` | Mollet droit | os de déformation | tibia_r | Contraction en flexion plantaire (propulsion) | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `def_tibialis_r` | Tibial antérieur droit | os de déformation | tibia_r | Relief en flexion dorsale | — | — | P2 / 3 | oui | non | non | non | spécifié seulement |

## Pied

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `talus_l` | Talus gauche (talo-crurale, cheville) | articulation anatomique | tibia_l | Cheville | flexion dorsale 0–20° [AAOS] ; flexion plantaire 0–50° [AAOS] | 558,1345 | P0 / 1 | oui | oui | balayage seulement | non | chaussure cuite dans la texture du pied ; pas de dessin de cheville fléchie |
| `calcaneus_l` | Calcanéus gauche (sous-talienne) | articulation anatomique | talus_l | Inversion/éversion ; pivot du talon | inversion 0–35° [AAOS] ; éversion 0–15° [AAOS] | — | P0 / 1 | oui | non | non | non | spécifié seulement |
| `midfoot_l` | Tarse et médio-pied gauche (voûte plantaire) | articulation anatomique | calcaneus_l | Voûte ; amortissement de la réception | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `mt1_l` | 1er métatarsien gauche | articulation anatomique | midfoot_l | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `mt2_l` | 2e métatarsien gauche | articulation anatomique | midfoot_l | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `mt3_l` | 3e métatarsien gauche | articulation anatomique | midfoot_l | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `mt4_l` | 4e métatarsien gauche | articulation anatomique | midfoot_l | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `mt5_l` | 5e métatarsien gauche | articulation anatomique | midfoot_l | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toes_l` | Orteils gauche (bloc de contrôle, MTP) | contrôleur auxiliaire | midfoot_l | Plie la chaussure à la base des orteils (déroulé, propulsion, pointe) | extension MTP (gros orteil) 0–70° [AAOS] ; flexion MTP (gros orteil) 0–45° [AAOS] | 470,1405 | P0 / 1 | oui | en un seul bloc | balayage seulement | non | orteils non séparés ; déroulement du pied approximatif |
| `hallux_prox_l` | Gros orteil gauche — phalange proximale | articulation anatomique | mt1_l | Propulsion | extension 0–70° [AAOS] ; flexion 0–45° [AAOS] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `hallux_dist_l` | Gros orteil gauche — phalange distale (IP) | articulation anatomique | hallux_prox_l | Flexion | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe2_prox_l` | 2e orteil gauche — phalange proximale | articulation anatomique | mt2_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe2_mid_l` | 2e orteil gauche — phalange intermédiaire | articulation anatomique | toe2_prox_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe2_dist_l` | 2e orteil gauche — phalange distale | articulation anatomique | toe2_mid_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe3_prox_l` | 3e orteil gauche — phalange proximale | articulation anatomique | mt3_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe3_mid_l` | 3e orteil gauche — phalange intermédiaire | articulation anatomique | toe3_prox_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe3_dist_l` | 3e orteil gauche — phalange distale | articulation anatomique | toe3_mid_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe4_prox_l` | 4e orteil gauche — phalange proximale | articulation anatomique | mt4_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe4_mid_l` | 4e orteil gauche — phalange intermédiaire | articulation anatomique | toe4_prox_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe4_dist_l` | 4e orteil gauche — phalange distale | articulation anatomique | toe4_mid_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe5_prox_l` | 5e orteil gauche — phalange proximale | articulation anatomique | mt5_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe5_mid_l` | 5e orteil gauche — phalange intermédiaire | articulation anatomique | toe5_prox_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe5_dist_l` | 5e orteil gauche — phalange distale | articulation anatomique | toe5_mid_l | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `talus_r` | Talus droit (talo-crurale, cheville) | articulation anatomique | tibia_r | Cheville | flexion dorsale 0–20° [AAOS] ; flexion plantaire 0–50° [AAOS] | 565,1342 | P0 / 1 | oui | oui (jambe éloignée S04, maillage et poids propres) | oui (N.24) | non, en attente | aucun correctif dessiné (genou, hanche) ; chaussure cuite ; étoiles séparées en fichier mais non branchées |
| `calcaneus_r` | Calcanéus droit (sous-talienne) | articulation anatomique | talus_r | Inversion/éversion ; pivot du talon | inversion 0–35° [AAOS] ; éversion 0–15° [AAOS] | — | P0 / 1 | oui | non | non | non | spécifié seulement |
| `midfoot_r` | Tarse et médio-pied droit (voûte plantaire) | articulation anatomique | calcaneus_r | Voûte ; amortissement de la réception | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `mt1_r` | 1er métatarsien droit | articulation anatomique | midfoot_r | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `mt2_r` | 2e métatarsien droit | articulation anatomique | midfoot_r | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `mt3_r` | 3e métatarsien droit | articulation anatomique | midfoot_r | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `mt4_r` | 4e métatarsien droit | articulation anatomique | midfoot_r | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `mt5_r` | 5e métatarsien droit | articulation anatomique | midfoot_r | Avant-pied ; base des orteils (MTP) | — | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toes_r` | Orteils droit (bloc de contrôle, MTP) | contrôleur auxiliaire | midfoot_r | Plie la chaussure à la base des orteils (déroulé, propulsion, pointe) | extension MTP (gros orteil) 0–70° [AAOS] ; flexion MTP (gros orteil) 0–45° [AAOS] | 477,1402 | P0 / 1 | oui | oui (jambe éloignée S04, maillage et poids propres) | oui (N.24) | non, en attente | aucun correctif dessiné (genou, hanche) ; chaussure cuite ; étoiles séparées en fichier mais non branchées |
| `hallux_prox_r` | Gros orteil droit — phalange proximale | articulation anatomique | mt1_r | Propulsion | extension 0–70° [AAOS] ; flexion 0–45° [AAOS] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `hallux_dist_r` | Gros orteil droit — phalange distale (IP) | articulation anatomique | hallux_prox_r | Flexion | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe2_prox_r` | 2e orteil droit — phalange proximale | articulation anatomique | mt2_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe2_mid_r` | 2e orteil droit — phalange intermédiaire | articulation anatomique | toe2_prox_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe2_dist_r` | 2e orteil droit — phalange distale | articulation anatomique | toe2_mid_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe3_prox_r` | 3e orteil droit — phalange proximale | articulation anatomique | mt3_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe3_mid_r` | 3e orteil droit — phalange intermédiaire | articulation anatomique | toe3_prox_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe3_dist_r` | 3e orteil droit — phalange distale | articulation anatomique | toe3_mid_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe4_prox_r` | 4e orteil droit — phalange proximale | articulation anatomique | mt4_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe4_mid_r` | 4e orteil droit — phalange intermédiaire | articulation anatomique | toe4_prox_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe4_dist_r` | 4e orteil droit — phalange distale | articulation anatomique | toe4_mid_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe5_prox_r` | 5e orteil droit — phalange proximale | articulation anatomique | mt5_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe5_mid_r` | 5e orteil droit — phalange intermédiaire | articulation anatomique | toe5_prox_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |
| `toe5_dist_r` | 5e orteil droit — phalange distale | articulation anatomique | toe5_mid_r | Logique sous la chaussure ; actif pied nu | flexion ? [NONE] | — | P1 / 3 | oui | non | non | non | spécifié seulement |

## Cheveux

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `hair_fringe_1` | Frange 1/3 | chaîne secondaire | skull | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `hair_fringe_2` | Frange 2/3 | chaîne secondaire | hair_fringe_1 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `hair_fringe_3` | Frange 3/3 | chaîne secondaire | hair_fringe_2 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `hair_top_a_1` | Mèche du dessus A 1/3 | chaîne secondaire | skull | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `hair_top_a_2` | Mèche du dessus A 2/3 | chaîne secondaire | hair_top_a_1 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `hair_top_a_3` | Mèche du dessus A 3/3 | chaîne secondaire | hair_top_a_2 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `hair_top_b_1` | Mèche du dessus B 1/3 | chaîne secondaire | skull | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `hair_top_b_2` | Mèche du dessus B 2/3 | chaîne secondaire | hair_top_b_1 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `hair_top_b_3` | Mèche du dessus B 3/3 | chaîne secondaire | hair_top_b_2 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `hair_back_a_1` | Mèche arrière A 1/3 | chaîne secondaire | skull | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `hair_back_a_2` | Mèche arrière A 2/3 | chaîne secondaire | hair_back_a_1 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `hair_back_a_3` | Mèche arrière A 3/3 | chaîne secondaire | hair_back_a_2 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `hair_back_b_1` | Mèche arrière B 1/3 | chaîne secondaire | skull | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `hair_back_b_2` | Mèche arrière B 2/3 | chaîne secondaire | hair_back_b_1 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `hair_back_b_3` | Mèche arrière B 3/3 | chaîne secondaire | hair_back_b_2 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `ponytail_1` | Queue de cheval (âme fille) 1/5 | chaîne secondaire | skull | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `ponytail_2` | Queue de cheval (âme fille) 2/5 | chaîne secondaire | ponytail_1 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `ponytail_3` | Queue de cheval (âme fille) 3/5 | chaîne secondaire | ponytail_2 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `ponytail_4` | Queue de cheval (âme fille) 4/5 | chaîne secondaire | ponytail_3 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `ponytail_5` | Queue de cheval (âme fille) 5/5 | chaîne secondaire | ponytail_4 | Inertie, gravité, amortissement, retour au repos ; auto, manuel, mélangé ou désactivé | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |

## Vêtements

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `short_front` | Short — pan avant | chaîne secondaire | pelvis | Suit la hanche avec un léger retard (plis) | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `short_back` | Short — pan arrière | chaîne secondaire | pelvis | Suit la hanche avec un léger retard (plis) | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `short_leg_l` | Short — jambe gauche | chaîne secondaire | femur_l | Suit la hanche avec un léger retard (plis) | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |
| `short_leg_r` | Short — jambe droite | chaîne secondaire | femur_r | Suit la hanche avec un léger retard (plis) | — | — | P1 / 2 | oui | non | non | non | spécifié seulement |

## Accessoires

| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `sock_back` | Point d'attache dos | point d'attache | t5 | Accessoires futurs (sac, cape...) | — | — | P2 / 3 | oui | non | non | non | spécifié seulement |
| `sock_head` | Point d'attache tête | point d'attache | skull | Bandeau, casquette, effets d'arène | — | — | P2 / 3 | oui | non | non | non | spécifié seulement |
| `sock_chest` | Point d'attache poitrine | point d'attache | sternum | Effets d'arène (mana, forces/faiblesses) | — | — | P2 / 3 | oui | non | non | non | spécifié seulement |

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
