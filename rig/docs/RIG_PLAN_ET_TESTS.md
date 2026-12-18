# Rig anatomique 2D — plan, tests, problèmes connus, suite (Partie 75 F et G)

Version 0.24 du 15/12/2026 (la synthèse ci-dessous fait autorité).

## SYNTHÈSE ACTUELLE — fait autorité (mise à jour : 17/12/2026, 21h45, après N.58)
Cette synthèse décrit l'état réel du prototype. En cas d'écart avec une section plus bas, c'est elle qui compte. Les sections G à M et N.1 à N.18 sont conservées comme HISTORIQUE (elles racontent comment on est arrivé ici, avec des chiffres d'époque).

**Version.** Moteur AAE, prototype 0.29 (main proche articulée, N.29 ; le 0.24 était l'état des membres éloignés), âme garçon, profil gauche. Code : dépôt `quest-app`, branche `claude/project-thread-p6maqu`, dossier `rig/`, commit `0781505` (membres éloignés) puis commits de documentation et de mesure. Laboratoire : `rig/lab.html`, version autonome vérifiée par `tools/check_standalone.cjs`, artifact privé.

**Éléments réellement actifs.** 236 éléments SPÉCIFIÉS dans la matrice ; **61 implémentés au moins en partie** (57 os de déformation : bassin, 24 vertèbres, crâne, par côté scapula, humérus, avant-bras, main, fémur, tibia, talus, orteils, et depuis N.29 les **15 os de la main PROCHE** : 14 phalanges + métacarpien mobile du pouce, dans la seule représentation « tranche côté pouce ») ; **59 testés** ; **33 validés par Kenny comme bases de travail** ; **aucun validé définitivement**. Non implémentés : la main éloignée, les 14 phalanges de chaque pied, mâchoire, regard, paupières, côtes, chaînes secondaires (cheveux, tissu), points d'attache, solveur de contact et préhension, représentations « dos articulé », « tranche côté auriculaire » dessinée et « paume » de la main.

**TÂCHE OBLIGATOIRE avant toute validation définitive (Kenny, 16/12, 17h07) : transfert vers le moteur AAE.** Le raccord du coude, le fondu musculaire bras / avant-bras et le liseré continu n'existent aujourd'hui que dans le banc et dans l'ASSEMBLAGE D'ÉTUDE (`comp45.py`). Ils doivent être portés dans le moteur par une méthode GÉNÉRIQUE, réutilisable pour tous les exercices, toutes les morphologies, toutes les directions et tous les équipements. Aucun raccord manuel propre à une animation n'est accepté. État : SPÉCIFIÉ comme exigence, NON conçu, NON implémenté. Le petit trait pointillé à la saignée du coude plié est un défaut du MOTEUR (bord de la découpe du correctif S12), à traiter au même moment (matrice, défaut 15).

**Main, N.60 livré sur PC (18/12) : poing plus compact et pouce enroulé sur le majeur, toile du pouce, mêmes calculs sur processeur et carte graphique ; défauts visibles −20 % (4 121 → 3 310 pixels) mais 5 configurations dégradées, signalées ; gains du résolveur N.59 préservés et confirmés sur S25 (0,317 → 0,199 ms par main), coût de N.60 égal à N.59 à état égal du téléphone ; rien n'est validé.** Détail : §N.60.

**Main, N.59 en cours (18/12, 7h15) : contacts deux fois moins chers à résultat identique (PC, mesure S25 attendue) ; nouvel instrument des auto-intersections réelles et visibles ; dix corrections de la peau rejetées mesures à l'appui ; cause principale : le pli de la MCP et la peau de la première commissure ; choix de la voie anatomique demandé à Kenny ; rien n'est validé.** Détail : §N.59.

**Main, état après N.58 (17/12, 21h45) : relaxation par la carte graphique démontrée sur le S25 (stable 20 minutes, environ 1 ms de carte graphique), mais gain total non démontré pour deux mains ; rien n'est validé.** Kenny (17/12, 15h44) choisit l'option A à titre expérimental. Banc indépendant et réversible `dist/main_relaxation.html` (un interrupteur ; éteint, c'est N.57 ; la relaxation du processeur reste la référence et le repli). Passes de Jacobi dans une texture partagée par toutes les mains : 7 passages de rendu par image de 1 à 32 mains, cache quand les doigts ne bougent pas. Écart avec la référence : 0,34 à 0,37 px en moyenne au pire, jusqu'à 7 px (1,1 % de la main) dans les commissures, plus que les 5 px annoncés ; la référence dépend elle-même de l'ordre des sommets. Mesuré sur le S25 (21h26) : processeur seul 7,8 à 12,1 → 4,6 à 5,4 ms, mais pendant le rendu 10,5 à 11,6 ms et total 17,6 à 18,6 ms contre 14,1 à 19,6 ms pour l'hybride N.57 ; budget de 4,5 ms non tenu ; le facteur limitant est désormais le résolveur de contacts (environ 1,7 ms par main, 53,9 ms pour 32 mains). Les six défauts anatomiques de N.56 restent ouverts. Décision de Kenny attendue. Détail : §N.58, point 12.

**Main, état après N.57 (17/12, 15h20) : déformation par la carte graphique démontrée sur le S25 (fidèle, stable, environ 1 ms), mais gain total faible ; rien n'est validé.** Kenny (17/12, 13h39) choisit « Prototype carte graphique d'abord ». Banc indépendant et réversible `dist/main_gpu.html` (géométrie N.55), moteur intouché, aucune génération : la carte graphique calcule attaches, plis, poignet, avant-bras et normales ; le processeur garde le squelette, les contacts et les deux correctifs locaux. Mesuré sur le S25 (15h06) : total pour deux mains 28,4 ms (référence) → 18,3 ms (processeur optimisé) → 16,7 à 17,8 ms (hybride) ; le processeur garde 10,6 à 11,5 ms, dont 5,8 à 6,6 ms de relaxation et 2,8 ms de contacts ; poignet seul 0,38 ms ; stable 10 minutes (11,6 ms, dérive 0 %) ; écart de forme ≤ 0,38 px natif. Le budget proposé (4,5 ms de processeur) n'est PAS tenu. La relaxation ne peut pas passer sur la carte graphique sans changer la forme (jusqu'à 5 px dans les plis) : décision de Kenny attendue. Études non adoptées : compression de la pulpe proportionnelle au diamètre du doigt, niveaux de détail par situation. Les six défauts anatomiques de N.56 sont reportés, aucun n'est résolu. Détail : §N.57, point 14.

**Main, état après N.56 (17/12, 13h00) : deux axes distincts, anatomie et viabilité mobile ; rien n'est validé.** Kenny (17/12, 11h52) constate que les performances de N.55 sur le Galaxy S25 interdisent de généraliser au personnage complet. Fait, sans génération et sans toucher au moteur : (a) banc anatomique `dist/main_n56.html` : pronation du pouce, pouce qui se referme autour de la barre et de l'haltère, pouce croisé devant les doigts dans le poing, pouce qui passe devant la paume, préparation de la prise à la taille de l'objet, pinces reprises, hypothèse de souplesse de la pulpe (10 px, à valider) ; 1 485 images contrôlées, surface fermée, 0 fragment, plus grand saut 13,4° (N.55 : 32,1°) ; les plis qui se recoupent ne sont PAS supprimés (1 211 triangles dans le poing contre 1 009). (b) banc d'optimisation `dist/main_optimisation.html`, mesuré sur le S25 : référence 23,6 ms de calcul pour deux mains ; 13,3 ms sans aucune perte visuelle ; 8,7 à 9,4 ms en maille 3 ; pose statique 0 ms ; stable sur 165 secondes. Budget proposé pour le personnage entier : 4,5 ms de processeur ; deux mains seules le dépassent d'un facteur 2 à 3. Recommandation NON validée : squelette et contacts sur le processeur, déformation principale par la carte graphique, correctifs locaux, niveaux de détail ; prototype réel à mesurer avant toute décision (N.57 proposé). La cadence affichée par le S25 n'est pas un indicateur fiable (chutes à 24 images par seconde même en pose statique). Détail : §N.56.

**Main, état après N.55 (17/12, 10h35) : peau continue retenue EXPÉRIMENTALEMENT, géométrie N.54 non validée définitivement, consolidation anatomique.** Kenny (17/12, 9h37, après l'audit indépendant de ChatGPT) retient la peau continue comme direction technique expérimentale et demande une consolidation. Fait, sans génération, sans toucher au moteur ni à N.54 : banc `dist/main_consolidee.html` (même surface continue, mêmes 15 os) ; poids d'attache lissés (cause trouvée des stries de la base du pouce) ; déformation en quatre temps (attaches, relaxation des zones de raccord, appui de la peau des doigts sur la paume, option des métacarpiens) ; pli palmaire à la racine des doigts ; articulations pliées plus pleines ; six configurations ajoutées (main détendue, deux pinces, haltère, haltère avant-bras tourné, appui de pompe) ; test de performances reproductible intégré au banc pour le S25. 1 485 images contrôlées sur PC, aucun seuil modifié. IMPLÉMENTÉ et TESTÉ sur PC, NON validé. Progrès mesurés dans le poing : étirement maximal d'une arête 23,6 → 10,4 ; volume aux articulations pliées 0,76 → 0,83 ; triangles qui se croisent 1 254 → 1 031. Défauts ouverts : plis qui se recoupent encore, poing peu compact (bouts des doigts qui cèdent), pouce non enroulé autour de la barre et de l'haltère, saut du pouce dans la prise d'haltère, appui au sol non résolu, coût processeur 23,6 ms pour deux mains (N.54 : 19,9 ; N.53 : 7,6), aucune mesure mobile. L'option des métacarpiens mobiles reste désactivée par défaut : elle arrondit le poing côté auriculaire sans changer les angles obtenus ni réduire les croisements (décision de Kenny). Détail : §N.55.

**Main, état après N.54 (17/12, 4h15) : géométrie N.53 NON validée, peau continue et pivots recentrés.** Kenny a validé la poursuite de l'architecture D et autorisé sous conditions le recentrage des trois pivots du pouce (17/12, 3h03), sans valider la géométrie N.53 (doigts lus comme des éléments mécaniques rapportés sur la paume). Fait, sans génération, sans reprise des illustrations et sans toucher au moteur : banc `dist/main_continue.html` ; pivots des cinq doigts recentrés dans la largeur dessinée (racines fixes, longueurs d'os conservées, pivots d'origine gardés dans le banc) ; UNE SEULE surface de peau fermée pour l'avant-bras, la paume, les doigts et le pouce, déformée par les mêmes 15 os ; mobilité des métacarpiens de l'annulaire et de l'auriculaire en OPTION désactivée par défaut (deux articulations passives de plus : décision de Kenny) ; onze nouvelles mesures ; 1 215 poses de référence + 30 contrôlées sur PC, aucun seuil modifié. IMPLÉMENTÉ et TESTÉ sur PC, NON validé. Progrès mesurés : volume du pouce à son articulation du bout 0,70 (N.53 : 0,49), enfoncement maximal 3,95 px (N.53 : 24,2 px), relief des jointures mesuré et croissant. Défauts ouverts : peau tendue et irrégulière entre le pouce et l'index, fond des commissures très étiré quand un seul doigt se ferme, plis qui se recoupent encore dans le poing, perte locale de volume aux articulations pliées (0,76), coût processeur environ trois fois celui de N.53, aucune mesure mobile. Détail : §N.54.

**Main, état après N.53 (17/12, 1h30) : géométrie N.52 REFUSÉE, main reconstruite par sections anatomiques.** Kenny a refusé la géométrie N.52 (16/12, 22h50, essais sur téléphone) en conservant l'architecture D. Diagnostic : le gonflement de silhouette est insuffisant (section en lentille à arête vive, dessin étiré sur les flancs, encre déclenchée par la pente). Fait, sans génération et sans toucher au moteur : banc `dist/main_sections.html`, avant-bras, poignet et paume construits par 167 sections anatomiques paramétrées (hypothèses documentées, réglables, non définitives), doigts et pouce à sections dorsale et palmaire, pouce à volume propre et trajectoire d'opposition en trois dimensions (poing complet : flexions du pouce à 94,5 %, contre 55 %), quatre modes de diagnostic (squelette, géométrie seule, grille de texture, manga), 1 215 poses contrôlées sur PC, 15 os et proportions inchangés. IMPLÉMENTÉ et TESTÉ sur PC, NON validé. Défauts ouverts : pouce qui perd la moitié de son volume à l'articulation du bout (pivot dessiné au bord du pouce : recentrage PROPOSÉ, non appliqué), index et majeur qui s'enfoncent dans le poing, plis qui se recoupent, jointures non modelées une à une, aucune mesure mobile. Détail : §N.53.

**Main, état après N.52 (16/12, 22h30) : architecture D VALIDÉE comme orientation, main volumique complète expérimentale.** Kenny a validé l'orientation D (21h57) sans valider son implémentation, et confirmé le refus définitif de N.50 comme architecture de rendu. Fait, sans aucune génération et sans toucher au moteur : banc `dist/main_volume.html` : paume, poignet et avant-bras en volume fermé, cinq doigts et pouce (métacarpien mobile) en tubes fermés portés par les 15 os rigides, contacts génériques (paume, doigts, barre), couches séparées (structure, déformation, contacts, textures, étoiles, correctifs, encre, liseré, équipement), six vues depuis la même géométrie. Contrôles fiabilisés (plus aucune valeur inscrite à la main) sur 413 poses et 831 images : maillages fermés à chaque pose, 0 triangle dégénéré, 0 retourné, os constants, 0 fragment, contact résiduel 3 px natifs au plus. IMPLÉMENTÉ et TESTÉ sur PC, NON validé ; défauts listés (pouce du poing, paume bombée, jointures, faces sans dessin) ; aucune mesure sur téléphone. EN ATTENTE de Kenny. Détail : §N.52.

**Main, état après N.51 (16/12, 21h05) : N.50 REFUSÉ, diagnostic architectural.** Kenny a refusé N.50 (20h51) après essais sur son téléphone (trous, fragments, fissures) et demandé d'arrêter les corrections locales. Fait, sans aucune génération et sans toucher au moteur : nouveaux contrôles (trous, fragments détachés, rupture de silhouette, variation de surface) appliqués à 171 poses du banc N.50 : 91 poses ont des trous (jusqu'à 532 px sur une image de 400 × 486), 17 des fragments ; ses observations sont REPRODUITES. Cause : limitation STRUCTURELLE (la main est un assemblage de faces dorsales plates pliées, sans surface fermée). Les mesures 293 et 529 ne sont pas comparables. Comparaison A / B / C / D faite ; RECOMMANDATION : D (volumes fermés déduits des dessins, pilotés par les 15 os, dessins conservés comme habillage et correctifs). Prototype minimal sur l'index et sa jonction avec la paume (`dist/proto_doigt_volume.html`) : 104 poses, 0 trou, 0 fragment, os constant ; IMPLÉMENTÉ et TESTÉ sur PC, NON validé, limites listées. EN ATTENTE de la décision de Kenny sur la stratégie ; aucune production graphique avant. Détail : §N.51.

**Poing fermé, état après N.50 (16/12, 20h05).** ANIMATION N.49 REFUSÉE par Kenny (19h47) : dessin du poing satisfaisant, transition non. N.50 (banc indépendant, moteur intouché, aucune génération, IMPLÉMENTÉ et TESTÉ sur PC, NON validé) : cause de chacun des sept défauts identifiée ; pouce ENTIÈREMENT articulé (un seul maillage sur son métacarpien et ses deux phalanges, plus aucune pièce qui apparaît ou disparaît) ; passage entre les deux dessins étalé sur toute la flexion, silhouette nette ; liseré peint retiré du découpage ; bouts des doigts complétés (0,5 % du dessin manque, contre 2,7 %) ; triangles retournés localisés : dans les marges transparentes des pièces, 15 pixels visibles au plus sur 93 000. RESTE : en vue dorsale les doigts raccourcissent encore à l'image entre 30 et 70 % et les reflets des jointures se fondent, parce qu'aucun des deux dessins ne montre la main à mi-course. PROPOSITION soumise à Kenny : UN dessin de main semi-fermée (S06h, environ 55 %), correctif piloté par les angles, non généré. Détail : §N.50.

**Poing fermé, état après N.49 (16/12, 19h40).** Dessin S06c v2 VALIDÉ par Kenny (17h57) pour le découpage. Le poing est maintenant DÉCOUPÉ (six régions), IMPLÉMENTÉ dans un banc indépendant (`dist/banc_poing.html`, moteur intouché) et TESTÉ sur PC ; NON validé. Le dessin est attaché à la surface des mêmes maillages que la main ouverte, pilotés par les mêmes 15 os : la fermeture est une flexion des articulations, pas un fondu entre deux images. Le poignet est indépendant de l'orientation du dessin (37°) : poing à poignet aligné, en extension, fléchi, incliné. Aucune génération. Limites : le pouce replié est une pièce rigide (ses phalanges ne sont pas mobiles dans le poing) ; bouts de l'index et de l'auriculaire rognés ; au-delà de 50° d'extension le dessous des doigts n'est pas dessiné ; la rotation de l'avant-bras n'est pas couverte par une seule vue. Ressource supplémentaire : NON indispensable pour le poignet aligné (lisible) ; un dessin du poing vu de la paume ou de tranche deviendra nécessaire pour la rotation de l'avant-bras et le coup porté, à décider par Kenny avant toute génération. Poing de la main éloignée : après validation de celui-ci. Détail : §N.49.

**Poing fermé, état après N.48 (16/12, 17h50).** Direction artistique du poing S06c validée par Kenny (17h43), retouche « dos et pouce » demandée avant découpage. Résultat : le dos raccourci est un effet de PROJECTION (poing basculé d'environ 37°, vérifié par deux mesures indépendantes), non rallongé ; base du pouce affinée d'environ 2 px du rig ; contour parasite du montage corrigé (il venait de l'assemblage). Dessin `S06c_poing_ferme_candidat_v2.png`, DESSINÉ seulement, en attente de validation artistique. La garde de boxe est une pose de TEST anatomique, pas une animation de combat ; la main éloignée y reste ouverte : son poing est à prévoir après validation du premier, sans reproduire les problèmes de superposition des pompes. Transition main ouverte → semi-fermée → poing à construire au découpage, sans disparition des doigts. Détail : §N.48.

**Poing fermé, état après N.47 (16/12, 17h40).** N.46 validé par Kenny (17h28) comme référence expérimentale des deux mains à plat. Poing fermé : UN dessin candidat S06c (dos de la main côté pouce, même cadre que S06e), DESSINÉ seulement, présenté à Kenny avec un montage d'étude en garde de boxe. Ni découpé, ni implémenté, ni testé ; aucune autre orientation produite. Ensuite, s'il valide : découpage dans le banc sur les 15 os (fermeture progressive doigt par doigt, base des doigts, MCP, contacts avec la paume), puis préhension. Détail : §N.47.

**Doigts, état après N.46 (16/12, 17h25).** N.45 validé par Kenny comme référence intermédiaire (17h07). Les doigts trop longs des deux dessins sont raccourcis par retouche ciblée (ChatGPT, projet Quest) : main proche index, majeur, annulaire ; main éloignée index, majeur. Rapport dessin / os de ces cinq doigts : ×1,11 à ×1,31 avant, ×1,01 à ×1,02 après. Os inchangés. DESSINÉ et redécoupé, IMPLÉMENTÉ dans le banc, TESTÉ sur PC (mêmes résultats de pompe qu'en N.45), VALIDÉ par Kenny le 16/12 à 17h28 comme référence expérimentale (défauts résiduels 17 à 22 de la matrice, non résolus). Détail : §N.46.

**Coudes, état après N.45 (16/12, 17h00).** N.44 « presque entièrement » validé par Kenny (16h52), qui a demandé une dernière correction du coude. Fait dans le banc et l'assemblage : marche derrière le coude plié ramenée de 2,5 à 5,4 px à 1,5 px au plus, modelé du bras prolongé dans l'avant-bras, liseré continu. VALIDÉ par Kenny comme référence intermédiaire le 16/12 à 17h07 (pas une validation définitive : voir la tâche obligatoire ci-dessus). Détail : §N.45.

**Bras en pompe, état après N.44 (16/12, 16h50).** Kenny n'a pas validé la pompe de N.43 : les bras se lisaient comme des ressources collées. Diagnostic (§N.44) : la cause principale était dans MON ASSEMBLAGE D'ÉTUDE, pas dans le moteur (correspondance monde → écran fausse : échelle du banc 5,7 % trop grande, sol 27 px d'écran trop bas, avant-bras posé sur la silhouette). Le constat « bras dessiné décalé de 30 à 45 px de ses os » de N.41 à N.43 était une ERREUR DE MESURE : il est retiré. Causes réelles restantes, corrigées DANS LE BANC : axe de l'avant-bras dessiné différent de l'os (12,2°), avant-bras qui dépassait le coude de 32 %, avant-bras 6 px plus étroit que le bras du moteur du côté du pli. Les deux bras complets n'existent toujours que dans un assemblage (épaule et bras du moteur, avant-bras et main du banc) ; rien dans le moteur ; non validé par Kenny.

**Main à plat, état après N.43 (16/12, 16h15).** Dans le BANC seulement : main proche S06f et main éloignée S06g (nouveau dessin, non validé) animées ensemble, deux bras résolus séparément, 9 appuis par main, 0 px de glissement et 0 triangle retourné sur la pompe complète (PC). Non validé par Kenny. Dans le MOTEUR : rien de changé, la main éloignée est toujours l'ancienne main vue de dos. Détail : §N.43.

**Ressources disponibles.**
| Ressource | Rôle | Statut |
|---|---|---|
| P00 | pose maîtresse, immuable | référence |
| S02 corps sans bras, bras proche, S09 corps sous le short (`body_nu`) | textures de base | bases de travail |
| S03a, S03b (épaule 90° et 170°), S08 (genou), S12 (coude), S10 / S11 / S13 (hanche 90°, 130°, extension) | correctifs anatomiques locaux | bases de travail |
| contacts genou, hanche, coude | correctifs de contact (calcul) | bases de travail |
| S04 jambe éloignée, S05 bras éloigné (face interne) | membres éloignés, maillages propres | en attente d'avis |
| short noir de base ; plis V01 ; short rouge ample (expérimental) | équipements et correctif de vêtement | prototype validé, pas la qualité commerciale |
| calques d'étoiles (corps, genou, coude, hanche ; fichiers séparés pour S04 / S05) | étoiles séparées | partiel |

**Tests exécutés sur cet état (tous relancés le 15/12 après N.24).**
Après N.29 (15/12, 22h15) : `unit.mjs` 46 sur 46 ; `hand_check.mjs` 17 sur 17 (côté pouce) et 17 sur 17 (côté auriculaire, composition provisoire) ; `correctives_check` conforme ; `flip_sweep` sans régression ; `spine_check` conforme ; `check_standalone` conforme (main présente). Aucune mesure sur téléphone de cette version.
| Test | Résultat |
|---|---|
| `tests/unit.mjs` | 45 sur 45 |
| `tests/correctives_check.mjs` | tous les critères respectés ; course 0 retourné (exigé) ; squat 156 → 119 ; coup de pied 95 → 42 |
| `tests/flip_sweep.mjs` | aucune régression ; colonne lombaire 0 retourné de −40 à 50° (69 à 60°) ; cou 0 de −50 à 50° |
| `tests/spine_check.mjs` | 8 points de la colonne vérifiés (N.23) |
| `tools/check_standalone.cjs` | labo autonome complet (tenues, correctifs, membres éloignés) |
| Samsung S25 | **AUCUNE mesure sur la version actuelle.** Le 60 i/s relevé plus tôt concernait une version antérieure. Les chiffres de coût cités dans ce rapport sont des chiffres PC |

**Trois qualités à ne pas confondre.**
- MATHÉMATIQUE (triangles retournés, étirement, continuité, partition des poids) : mesurée par les tests ci-dessus. Bonne dans les amplitudes normales, défauts listés ci-dessous au-delà.
- ANATOMIQUE (le mouvement est-il juste ?) : répartition vertébrale conforme aux valeurs publiées ; technique des exercices NON validée ; amplitudes en charge NON sourcées ; clavicule, rythme scapulo-huméral complet et rythme lombo-pelvien automatique non faits.
- GRAPHIQUE (le dessin est-il beau et fidèle ?) : jugée par Kenny et par l'audit visuel de ChatGPT, jamais par un test. Un test qui passe ne dit rien de la beauté.

**Validations obtenues (toutes « base de travail du prototype », aucune définitive).** Architecture (approuvée pour la suite, audit du 15/12 19h10, aucune refonte) ; S02 ; épaule locale S03a / S03b ; genou S08 ; coude S12 ; S09 et séparation corps / short ; hanche S10, S11, S13 ; système textile, plis, second short (prototype) ; colonne (N.21) ; cervicales (N.22). En attente : membres éloignés S04 / S05 (N.24).

**Défauts connus (rien n'est masqué).**
1. Hanche 90° + genou 90° + lombaires 30° : 31 retournés au bas du ventre (chaque mouvement seul : 0).
2. Flexion profonde de la hanche : 119 retournés cachés en squat profond ; 148 à 235 de 120 à 140°.
3. Étirements locaux jusqu'à 9,4 fois (ventre écrasé sous la cuisse à 140°, caché) ; 5,1 à 120°.
4. Membres éloignés : aucun correctif dessiné (genou, hanche, coude, épaule) ; 43 retournés cachés en squat ; bras 8 % plus étroit que le bras proche.
5. Rythme lombo-pelvien automatique : non fait (la bascule du bassin compensée par les lombaires existe, pas le partage automatique d'une flexion du tronc).
6. Clavicule : un seul os pour scapula et clavicule ; mobilité propre non faite.
7. Coordination scapulo-humérale : rapport 2:1 simple ; au-delà de 110° d'élévation, 32 à 157 retournés à la racine du bras.
8. Mâchoire et nuque : menton en partie dans la zone souple (s'écrase tête fléchie) ; cheveux de la nuque étirés avec la peau ; mâchoire non articulée.
9. Coude au-delà de 120° : 7 à 26 retournés ; colonne à 60° : 69.
10. Hanche : contours irréguliers au fessier, transitions entre dessins, adducteurs, transition 100 à 115°.
11. Genou : ligne de contact trop droite, transition 75 à 90°.
12. Main proche (N.29) : QUALITÉ GRAPHIQUE ET ANATOMIQUE REFUSÉE par Kenny (15/12 22h26, causes en N.30) ; articulée seulement vue par la tranche côté pouce (paume vers l'avant ou vers le haut) ; la POMPE montre la main proche par le côté de l'auriculaire, qui n'a pas de dessin (composition provisoire) ; pas de solveur de contact (les doigts fermés traversent la paume et le pouce) ; raccord avec l'avant-bras par une pince géométrique (poignet de P00 large de 68 px pour une main épaisse de 25) ; proportions, épaisseurs et positions des MCP non sourcées ; écartement, opposition, pronation hors du plan. Main éloignée et main vue de dos : figées. Pieds : blocs figés ; chaussure cuite dans la texture.
13. Ordre des couches fixe : un membre éloigné ne peut pas passer devant le tronc (spécification N.25).
14. Aucun pli dessiné (abdominaux, dos, nuque) ; étoiles étirées avec la peau.
15. Textile : plis rigides, bandes déformées, pas de gravité ni de mouvement secondaire, ceinture, traversées possibles, compatibilité morphologique non démontrée.
16. Animations : courbes de course non sourcées ; technique du squat, de la charnière et du coup de pied non validée.

**Dépendances.** Pompe validable ← main à plat ← mains articulées. Boxe et préhension ← mains + ordre de profondeur par pose (N.25). Course et marche crédibles ← pieds, orteils, déroulement. Validation globale du garçon de profil ← mains, pieds, contacts, puis mesure S25 (N.26). 22 morphologies, 8 directions, vêtements : seulement après cette validation globale.

**Feuille de route de la personnalisation (gardée, non développée maintenant).** Relief anatomique séparé de la couleur de peau ; champ d'étoiles entièrement séparé ; cheveux et visage sur des calques indépendants ; chaussures interchangeables ; chaînes secondaires ; compatibilité morphologique.

**État de la main au 16/12 0h20 (N.34).** Direction de N.33 validée conditionnellement par Kenny (15/12 23h59) ; corrections locales faites et BANC DE TEST INDÉPENDANT construit (`rig/banc_main/`, `dist/banc_main.html`), hors moteur. Résultat honnête : repos, écartement, pouce écarté et inclinaisons du poignet tiennent ; toute flexion hors du plan (doigts repliés, poing, prise, appui à plat, flexion du poignet) n'est PAS présentable par la seule déformation de la vue de dos et demande des dessins dédiés. Rien n'est intégré au moteur ; en attente de la décision de Kenny. Détail : §N.34.

**État de la main au 16/12 6h30 (N.35).** Audit de Kenny (16/12 6h17) : fonctionnement anatomique de N.34 NON validé (repos et écartements modérés encourageants), banc indépendant approuvé. N.34 sauvegardé. Prototype 2,5D ajouté au banc (volume par phalange, profondeur, tampon de profondeur) : il supprime la coupe nette, distingue flexion et extension du poignet et gère l'occlusion, mais ne remplace pas les faces non dessinées. Méthode recommandée (solution D de §N.35) EN ATTENTE de validation ; ensuite seulement, première ressource : main à plat.

**État de la main au 16/12 7h25 (N.36).** Kenny (7h08) : orientation architecturale de la solution D VALIDÉE, rendu anatomique pas encore ; majeur d'abord. N.35 sauvegardé. Le majeur du banc est maintenant un volume fermé (dos, côtés, paume, bout) avec correctifs de jointure pilotés par les angles, contact avec la paume et nouveaux indicateurs. BLOCAGE : les faces latérale et palmaire DESSINÉES n'ont pas pu être produites (le Chrome de Kenny ne répondait pas) ; elles sont PROVISOIRES, calculées à partir du dos. Rien dans le moteur. Détail : §N.36.

**Prochaine priorité.** Main : la qualité graphique et anatomique de la main de N.29 a été REFUSÉE par Kenny le 15/12 à 22h26 (le squelette, les contrôleurs et les tests sont conservés ; version sauvegardée). Diagnostic, méthode révisée, nouvelle référence candidate S06d (main complète en trois-quarts, comparée à P00) et stratégie de réintégration : N.30. Kenny (22h39) : main meilleure, POUCE refusé ; pouce refait seul (N.31). **Kenny, 23h14 : main trois-quarts essai 2 VALIDÉE comme référence artistique maîtresse du prototype.** Découpage N.32 et tailles REFUSÉS par Kenny à 23h30 (assemblage avec P00 inacceptable). N.33 : diagnostic, pièce CONTINUE avant-bras + poignet + main redessinée d'après P00 (S06e), surfaces cachées dessinées, nouveau découpage, montage sur le personnage : **en attente de sa validation artistique**. Aucun os modifié, rien d'intégré. Tant qu'elle n'est pas donnée : aucune pièce de main, aucune modification massive du moteur, pieds SUSPENDUS, pas de S06c. Ensuite : découpe et réintégration de la main validée, dessins de poing, de main à plat et de prise, contacts, ordre de profondeur par pose (N.25), main éloignée, pieds avec la même méthode, validation globale et mesure sur le S25.

---
> **HISTORIQUE.** Les sections G à M ci-dessous, et N.1 à N.18, datent d'états antérieurs du moteur. Leurs chiffres (nombre de tests, retournés, IoU, coûts) sont ceux de leur date. N.19 à N.26 décrivent les chantiers les plus récents.

## [HISTORIQUE] G. Première réalisation : ce qui existe réellement

**Prototype P0 : âme garçon, profil gauche**, dans le navigateur (WebGL2), à partir des sprites existants. Laboratoire : `rig/lab.html` (dépôt), version autonome `prototypes/rig/lab_standalone.html` (dossier du projet) et artifact privé.

Fonctionne :
- **Squelette** logique complet (236 éléments) et 42 os de déformation actifs pour la vue (bassin, 24 vertèbres, crâne, et pour chaque côté omoplate, humérus, avant-bras, main, fémur, tibia, talus, orteils).
- **Contrôleurs** : bassin, spline de colonne (lombaire, thoracique, cervicale, répartition White & Panjabi), tête, épaules (haussement, protraction, rythme scapulo-huméral 2:1), IK des pieds et des mains avec mélange FK↔IK, déroulé du pied (base des orteils, orteils à plat), bras pendants, assistance au sol.
- **Peau** : maillage de 14 398 sommets et 22 012 triangles, zones souples, skinning dual-complex, 7 couches dans l'ordre de rendu, sans fissure entre les couches.
- **Contour violet global** régénéré sur la silhouette assemblée ; ombre au sol ; fonds blanc, bleu nuit et noir.
- **Équilibre** : centre de masse (Winter/Dempster) et base d'appui, affichables.
- **Bibliothèque** : 5 clips (squat, charnière de hanche, montée sur pointes, course sur place, coup de pied de face) et 12 poses de test.
- **Débogage** : os, maillage, centre de masse, calque P00 superposé, alertes d'amplitude et de portée IK, mesures en direct (images/s, ms par étape).

### Tests réellement exécutés (15/12)
| Test | Outil | Résultat |
|---|---|---|
| Intégrité du squelette (identifiants, parents, cycles) | `tests/unit.mjs` (Node) | OK, 236 éléments |
| Skinning rigide exact | idem | OK (erreur < 0,001 px) |
| Zone souple : conservation de la distance à l'articulation | idem | OK : 100,000 px (le skinning linéaire donnerait 70,71) |
| IK pied planté, bassin abaissé de 250 px | idem | OK : 0,00 px d'erreur à la base des orteils et au talon |
| Passage IK → FK sans saut | idem | OK (écart < 0,000001 px) |
| Rythme scapulo-huméral | idem | OK : 150° = 110 GH + 40 omoplate |
| Dépassement d'amplitude signalé, non corrigé | idem | OK |
| Centre de masse au repos | idem | OK : dans la base d'appui, à 57,3 % de la taille (ordre de grandeur attendu chez l'adulte : environ 55 %) |
| Captures de régression : 12 poses + 16 images de clips | `tests/shots.cjs` (Playwright) | Faites, planche `prototypes/rig/captures/planche_rig.png` |
| Fidélité de la pose neutre contre P00 (rendu 1:1) | `tests/fidelity.cjs` | IoU des silhouettes **0,891**. L'écart vient du corps sans bras redessiné (voir RIG_SPRITES.md), pas du rig |

### Mesures de performance (PERFORMANCE_REPORT)
Sur le serveur de Claude, Chromium sans carte graphique (rendu logiciel SwiftShader) : chargement et maillage 150 ms ; résolution du squelette 0,1 à 0,6 ms ; skinning 0,3 à 0,8 ms ; envoi du rendu 0,1 à 0,2 ms ; **20 images/s, limitées par le rendu logiciel**. **Ce chiffre ne dit rien d'un téléphone.** L'objectif de 60 images/s n'est **pas** déclaré atteint. Il faut mesurer sur le Samsung de Kenny : le laboratoire affiche les images/s en bas de l'écran.

### Prototypes à risque (directive §66)
| Difficulté | Résultat | Statut |
|---|---|---|
| Flexion du coude (150°) | Pli propre, volume conservé | Techniquement OK, à valider visuellement par Kenny |
| Flexion profonde du genou (140°) | Continu, rotule visible (défaut du squat v1 corrigé) | Techniquement OK, à valider |
| Élévation de l'épaule | Tient jusqu'à environ 60°. À 90°, pli sombre devant le deltoïde ; à 170°, l'aisselle n'existe pas | **Sprites correctifs S03a et S03b nécessaires** |
| Rotation du bassin (±20°) | OK dans le plan, avec pieds plantés | OK |
| Préhension | Non testable : il n'y a pas de sprites de main | Bloqué par S06 |
| Déroulé du pied | Talon levé à 38°, la basket plie à la base des orteils | OK. Le centre de masse sort de la base d'appui : il manque l'asservissement du bassin (`ctl_cog`) |
| Continuité de la peau étoilée | Étoiles attachées à la peau, sans clignotement | OK, léger étirement dans les plis |
| Suppression des contours internes | Contour global régénéré | OK |
| Stabilité des contacts | 0,00 px de glissement | OK |
| Rotations hors du plan | Impossibles par rotation. Les membres éloignés sont des copies assombries provisoires | Stratégie directionnelle et S04/S05 |

## [HISTORIQUE] Problèmes connus (KNOWN_ISSUES)
1. Le corps sans bras est un redessin et non une retouche du maître : cheveux et pectoraux différents de P00. Remplacé par S02.
2. Membres éloignés : dessinés depuis le 15/12 (S04, S05, §N.24), en attente de validation ; sans correctifs de flexion ni chaussure séparée.
3. Main figée en position relâchée. La pompe a donc une main fausse : il faut S06 (main à plat).
4. Épaule au-delà de 60° : en attente de S03a et S03b.
5. Cheveux rigides : les chaînes secondaires sont spécifiées, pas encore animées.
6. Course : les courbes sont des ordres de grandeur, non sourcés. Squat, charnière et coup de pied : technique sportive non validée (§62).
7. Squat : cheville à 28° pour une référence AAOS à 20° (mesure active sans charge). C'est signalé ; il faut une source en charge.
8. La base d'appui ne compte pas encore les mains (pompe).
9. Aucune mesure sur téléphone.

## [HISTORIQUE] F. Plan de développement

Priorités de la directive (§64) : P0 fondations, P1 qualité professionnelle, P2 extensions. Les doigts et les orteils sont déjà dans le modèle logique (P0) ; leurs contrôleurs viennent en P1.

| Phase | Contenu | État | Critères d'acceptation | Validation |
|---|---|---|---|---|
| 0 Audit | Projet, ressources, dépendances, risques, inventaire anatomique | **Fait (15/12)** | Documents à jour | Lecture par Kenny |
| 1 Architecture | Choix technique, 5 niveaux, nommage, stratégie directionnelle, critères | **Proposé (15/12)** | Validée par Kenny | Décision de Kenny |
| 2 Prototype graphique | Assemblage, pivots, pose neutre, chevauchements, 1re déformation, continuité | **En cours** : moteur fait avec les sprites existants ; suite = S02 à S05 | IoU neutre ≥ 0,97 contre P00 ; aucune cassure visible sur les 12 poses de test ; épaule propre jusqu'à 170° | Captures + avis de Kenny |
| 3 Squelette principal | Bassin, colonne, cou, tête, épaules, bras, jambes, poignets, chevilles | Noyau fait ; inclinaison et rotation (hors du plan) à faire par vue | Chaque articulation testée seule (§58) | Scène de test |
| 4 Cinématique | FK, IK, contraintes, contacts, appuis, équilibre, transitions | IK, contacts et centre de masse faits ; asservissement de l'équilibre et transitions à faire | Glissement < 0,5 px ; aucun saut FK↔IK | Tests automatiques |
| 5 Anatomie fine | Mains (doigts sur calques), pieds, orteils, préhension | À faire, après S06 et S07 | Chaque phalange plie sans trou ; prises barre et haltère | Scène main |
| 6 Déformations avancées | Correctifs dépendants des poses, muscles, étoiles en couche séparée, réglage du contour | À faire | Volumes conservés aux flexions extrêmes | Captures de régression |
| 7 Exercices de validation | Pompe, squat, fente, charnière, marche, course, préhension | Brouillons (squat, charnière, course) | Comparaison avec sources sportives citées | Validation technique, graphique et sportive séparées |
| 8 Outils | Éditeur de poses et timeline dans le laboratoire, symétrie, export | À faire après validation du rig | Kenny crée une pose sans code | Démo |
| 9 Autres représentations | Face, dos, 3/4 avant, 3/4 arrière, miroirs ; âme fille ; reciblage | À faire | Même clip lisible dans chaque vue sans redémarrage | Captures |
| 10 Optimisation | Profilage sur téléphone, niveaux de détail | Mesures à faire sur le Samsung | 60 i/s mesurés sur le Samsung | Mesure réelle |
| 11 Industrialisation | Régression automatique, bibliothèque d'exercices | Captures de base faites | Toute régression détectée | Comparaison automatique d'images |

Dépendances clés : phase 2 → S02 à S05 générés et validés ; phase 5 → S06 et S07 ; phase 9 → prototype de profil validé (pas de production massive avant).

Risques : dérive des sprites générés (contrôle par recalage automatique) ; performance du contour plein écran sur téléphone (repli : contour pré-calculé à demi-résolution) ; multiplicateur 22 corps (décision T-92 encore ouverte : déformation par curseurs ou jeux propres).

## [HISTORIQUE] G. Audits ChatGPT du 15/12 : état point par point

Légende : **Spécifié** = écrit dans la spec ; **Implémenté** = dans le code ; **Validé** = test automatique qui passe ET, pour le visuel, avis de Kenny. Les 236 éléments de la matrice sont spécifiés ; 46 sont implémentés comme os de déformation de la vue profil ; **aucun n'est encore validé visuellement par Kenny**.

| Point d'audit | État | Preuve |
|---|---|---|
| IK : distance minimale \|L1−L2\| | **Corrigé, testé** | L1 100, L2 80, cible à 1 px → erreur 19,01 (IK souple, ±0,2), statut `trop_pres` |
| IK : cible sur la racine | **Corrigé, testé** | direction de secours = dernière direction valide de la chaîne ; jamais de NaN |
| IK : continuité | **Corrigé, testé** | IK souple (cosinus adouci, ε = 0,0005) ; aucun changement de côté ; saut max 16,6 px au pas 0,5 → 0,76 px au pas 0,01 (continu). Prix : jambe « tendue » à 1,7° de flexion, pied à 0,22 px |
| Compteur FPS | **Corrigé** | realDt (mesure, jamais plafonné) séparé de simDt (plafonné à 50 ms) ; moyenne, médiane, p95, p99, pire ; CPU d'envoi séparé ; GPU mesuré seulement si EXT_disjoint_timer_query_webgl2 existe, sinon affiché « non mesurable » |
| Contraintes : 4 catégories, 3 modes | **Implémenté, testé** | stabilité (HARD, tous modes) ; anatomique (corrigé en mode `anatomique`) ; artistique (conservé et signalé) ; avertissement (≥ 90 %, 80 % en débogage). Mode par défaut : artistique (ne change pas les animations existantes) |
| WebGL : libération et perte de contexte | **Corrigé, testé** | `target()` libère les anciennes cibles ; `dispose()` ; perte puis restauration testées (rendu suspendu puis repris) ; 30 redimensionnements : mémoire GPU estimée stable à 20,8 Mo |
| Contacts après toutes les corrections | **Corrigé, testé** | erreurs publiées APRÈS IK, bornes et contraintes ; en mode anatomique, genou 140° : pieds à 88 px de leur cible (le contact non atteint est dit, pas caché) |
| Appuis mains + équipements ; statique / dynamique / aérien | **Implémenté, testé** | mains dans la base d'appui (pompe), points d'équipement via `pose.equipment` ; phase calculée à chaque image |
| Plusieurs personnages | **Implémenté, testé** | rigs, poses et peaux indépendants, textures partagées. CPU/image (SwiftShader, PC) : 1 → 1,4 ms ; 2 → 2,3 ; 4 → 3,5 ; 8 → 7,1 ms (médianes). Le temps GPU réel du Samsung reste **à mesurer** |
| Rayons des zones souples normalisés | **Implémenté** | rayons relatifs aux segments (×`radiusScale` par morphologie et par vue) |
| Fidélité neutre | **Partiel** | 0,891 → 0,926 (IoU) avec le corps hybride ; objectif 0,97 → dépend de S02 |
| Qualité du maillage | **Mesuré, à traiter** | triangles retournés dans les plis (genou 140° : 398 ; épaule 170° : 150 ; squat bas : 269 sur 13 998) ; étirement max ×5,5 à l'épaule 170° → S03b nécessaire |
| Morphologies, Samsung, main à plat | **À faire** | voir ci-dessous |

### Cheville en charge (référence étudiée AVANT de toucher aux limites)
L'alerte du squat (cheville 28,9° contre 20°) venait d'une limite **passive hors charge** (AAOS). En charge, les valeurs normales sont plus grandes :
- test de fente en charge : 38,8 ± 5,2° à l'inclinomètre, 43,2 ± 5,8° au goniomètre ; norme citée 30 à 50° (Konor et al. 2012, IJSPT 7(3):279-287) ;
- déplacement de dorsiflexion pendant le squat : 32,0 ± 6,4° chez les sujets à mobilité normale, 24,1 ± 4,3° chez les sujets limités (Dill et al. 2014, J Athl Train 49(6):723-732).

Décision technique : limite **contextuelle** « pied en charge » = 45° (moyenne + 1 écart type), la limite passive de 20° reste pour un pied libre. L'animation du squat n'a pas été modifiée : 28-29° est une valeur normale en charge, l'alerte disparaît.

### S02 : méthode à valider (avant S03a à S05)
1. ChatGPT retouche **P00 lui-même** (P00 jointe), bras proche retiré.
2. Recalage affine (ECC) de la retouche sur P00, calculé **hors** de la zone retouchée.
3. Masque = polygone du bras proche dilaté ; seuls ces pixels viennent de la retouche, tout le reste est **P00 d'origine** (pixels conservés, contrôlés).
4. Harmonisation des couleurs sur un anneau autour du masque, fondu de la jonction.
5. Contrôles : IoU hors masque, ΔE de l'anneau, SSIM, contours internes, étoiles, part de pixels P00 conservés ; puis rendu neutre du rig contre P00 (objectif ≥ 0,97).

### Main à plat (S06a), avancée
La pompe ne peut pas être validée avec la main relâchée actuelle (planche du 15/12 : la main pend). La main à plat, paume au sol, doigts sur calques séparés, passe **juste après S02 et S03a**, avant S03b, S04 et S05.

## [HISTORIQUE] H. Triangles retournés : détection, origine, régression (demande de Kenny, 15/12 10h22)

Rien n'est masqué : `src/diagnose.js` détecte chaque triangle retourné et lui attribue une origine (géométrie, rigide, flexion excessive, pivot, poids, skinning), puis range chaque défaut côté **moteur** ou côté **ressource graphique**. Le labo l'affiche en direct. `tests/flip_sweep.mjs` balaie chaque articulation, mesure le nombre de triangles retournés par angle et échoue si un compte dépasse la référence (`tests/flip_baseline.json`) de plus de 10 % + 5 triangles. Résultats bruts : `tests/flip_results.json`.

| Articulation | Premier angle avec triangles retournés | Maximum |
|---|---|---|
| genou (tibia_l.flex) | 80 | 85 à 150° |
| hanche (femur_l.flex) | 80 | 226 à 140° |
| cheville (talus_l.flex) | -50 | 58 à 45° |
| orteils (toes_l.ext) | 30 | 69 à 70° |
| coude (ulna_l.flex) | 80 | 39 à 150° |
| épaule (arm_l.elev) | -60 | 153 à 180° |
| poignet (hand_l.dev) | aucun | 0 à -30° |
| colonne lombaire (spine.lumbar) | 40 | 157 à 60° |
| cou (spine.cervical) | 30 | 28 à 50° |

Origines, cumul de tous les balayages et poses : pli intérieur de zone souple (skinning) 3 721, pivot 1 058, flexion excessive 944, géométrie 0, triangle rigide 0. **Lecture** : ce sont des défauts du **moteur** (les chairs se recouvrent dans le pli intérieur, comme une vraie articulation, mais le maillage 2D se retourne au lieu de se comprimer). Les 1 058 « pivot » (pli loin du pivot de l'os) sont à examiner en priorité : surtout hanche et colonne. Traitements prévus, dans l'ordre : correctifs de pose (S03a/S03b pour l'épaule), ordre de rendu dynamique dans le pli, puis compression de la zone souple au lieu du retournement. Chevauchement à l'épaule (ressource) : au moins 85,7 % de la racine du bras reste couverte dans toutes les poses testées.

Défauts **ressource** identifiés séparément : membres éloignés provisoires (copies décalées : dépassent derrière la jambe et le pied) → S04/S05 ; main relâchée à la pompe → S06a.
Défaut **outil de préparation** (moteur) : l'érosion qui retire le contour cuit efface les pointes fines des cheveux (fidélité de la tête 0,866) → à corriger (protéger les structures fines) ou cheveux sur calque séparé (S08).

## [HISTORIQUE] I. S02 : résultat (15/12)
Généré dans ChatGPT par retouche de P00 (image P00 jointe au pixel près, récupérée au pixel près), puis `tools/composite_hidden.py` : recalage affine (échelle 0,994, décalage 2,7 px), masque du bras proche, P00 conservé hors masque.
- IoU de la silhouette hors masque, retouche contre P00 : **0,974** (ancien corps redessiné : 0,894) ; ΔE de l'anneau 7,7 → 7,0 (avant : 13,1 → 11,8) ; 94,8 % des pixels de P00 conservés à l'identique ; 3 147 pixels de halo résiduel du bras nettoyés (comptés).
- Bug corrigé dans l'outil : l'harmonisation des couleurs grisait le fond sous le bras retiré ; elle ne touche plus que la peau.
- Rig, pose neutre contre P00 : IoU 0,926 → **0,931** ; sans placeholders éloignés ni ombre : **0,942** (tronc + bras 0,952 ; bassin à pieds 0,966 ; tête 0,866 à cause des cheveux). L'objectif 0,97 n'est pas atteint : les écarts restants viennent des cheveux (outil) et des membres éloignés (S04/S05), pas de S02.

## [HISTORIQUE] J. État : spécifié / implémenté / testé / validé
| Élément | Spécifié | Implémenté | Testé (automatique) | Validé par Kenny |
|---|---|---|---|---|
| Architecture 5 niveaux, moteur AAE | oui | oui | oui | **oui** (15/12) |
| 236 éléments anatomiques | oui | 46 en os de déformation | intégrité oui | spécification oui ; visuel non |
| IK 2 segments (limites, origine, continuité) | oui | oui | oui (6 tests) | non |
| Contraintes 3 modes, 4 catégories | oui | oui | oui (5 tests) | non |
| Cheville en charge 45° | oui | oui | oui | non |
| Contacts après corrections, appuis, phases | oui | oui | oui (5 tests) | non |
| WebGL : libération, perte de contexte | oui | oui | oui (navigateur logiciel) | non ; Samsung non mesuré |
| Plusieurs personnages | oui | oui | oui (1/2/4/8) | non |
| Diagnostic des triangles retournés | oui | oui | oui (balayage + référence) | non |
| Processus hybride S02 | oui | oui | oui (métriques) | **oui** (15/12, méthode de référence) |
| Contour cuit conservé + anticrénelage | oui | oui | oui (IoU 0,979) | non |
| S03a, S03b, S04, S05, S06a | oui | non | non | non |
| Mesure sur le Samsung | oui | outils prêts | non | non |

## [HISTORIQUE] K. Priorité 1 (15/12, 10h37) : préservation graphique — avant / après
**Cause** des 4 défauts relevés : la préparation retirait le contour cuit par une érosion uniforme de 7 px (perte des mèches), le contour régénéré était calculé au pixel entier (crénelage), le polygone du bras coupait le trait arrière du bras, et le halo et le trait du bras retiré débordaient du masque de S02 (trace au dos, trait détaché au short).
**Correction** :
- on ne retire plus que le halo extérieur ; le trait noir et le liseré violet de P00 restent dans la texture (épaisseur manga d'origine, mèches et futurs doigts conservés) ;
- le bord est anticrénelé sur 2 px (couverture estimée d'après la clarté) ; le halo est régénéré avec une distance sous-pixel ;
- tout pixel de P00 qui est du corps alors que S02 est du fond est rattaché au bras ;
- dans la composition, bande de 14 px reprise de la retouche là où elle est du fond (5 477 pixels, comptés dans le rapport) ;
- fragments détachés du corps : retirés et comptés (10 px).
**Mesures** (pose neutre contre P00, sans placeholders éloignés) : IoU 0,942 → **0,979** ; ΔE moyen 19,6 → 6,3 ; SSIM 0,84 → 0,96 ; contours internes F 0,948 → 0,966 ; étoiles retrouvées 76 %. Avec les membres éloignés provisoires : 0,944 (ils dépassent derrière la jambe : ressource S04/S05). Planche : `captures/P1_contour_avant_apres.png`.
**Reste** : léger crénelage visible au zoom sur quelques bords ; le halo rendu est un peu moins rose que celui de P00.
Conséquence mesurée : la silhouette gardant son trait est plus large de quelques px, donc les plis ont plus de triangles retournés (référence du balayage régénérée, voir §L).

## [HISTORIQUE] L. Priorité 2 : cause réelle des triangles retournés (mesurée, rien n'est encore modifié dans le moteur)
On fait varier un seul facteur à la fois et on mesure l'angle où apparaît le premier triangle retourné (`tests/flip_cause.mjs`) :
```
== genou : rayon 55 px, demi-largeur ℓmax 72 px → pli prédit à 59° (rotation relative de l'os)
  base (pas 6 px)                : 70°
  TOPOLOGIE pas 4 px             : 70°   | pas 9 px : 70°
  RAYON ×1.5                      : 95°
  RAYON ×2                      : 120°
  PIVOT décalé de -10 px en x          : 60°
  PIVOT décalé de +10 px en x          : 80°

== hanche : rayon 100 px, demi-largeur ℓmax 103 px → pli prédit à 74° (rotation relative de l'os)
  base (pas 6 px)                : 75°
  TOPOLOGIE pas 4 px             : 75°   | pas 9 px : 75°
  RAYON ×1.5                      : 85°
  RAYON ×2                      : 35°
  PIVOT décalé de -10 px en x          : 80°
  PIVOT décalé de +10 px en x          : 65°

== coude : rayon 38 px, demi-largeur ℓmax 53 px → pli prédit à 55° (rotation relative de l'os)
  base (pas 6 px)                : 75°
  TOPOLOGIE pas 4 px             : 80°   | pas 9 px : 70°
  RAYON ×1.5                      : 105°
  RAYON ×2                      : 135°
  PIVOT décalé de -10 px en x          : 95°
  PIVOT décalé de +10 px en x          : 65°

== epaule : rayon 45 px, demi-largeur ℓmax 91 px → pli prédit à 38° (rotation relative de l'os)
  base (pas 6 px)                : 50°
  TOPOLOGIE pas 4 px             : 50°   | pas 9 px : 50°
  RAYON ×1.5                      : 70°
  RAYON ×2                      : 90°
  PIVOT décalé de -10 px en x          : 55°
  PIVOT décalé de +10 px en x          : 45°

== TRANSFORMATIONS COMBINÉES
  genou seul : 70° | genou avec hanche à 60° : 70° | avec hanche à 100° : 0°
  épaule seule : 50° | épaule avec coude à 90° : 0°
```
**Conclusion** :
- **Topologie** : sans effet (pas de 4, 6 ou 9 px : même angle).
- **Pivots** : effet secondaire (±10 px → ±5 à 20°).
- **Transformations combinées** : n'ajoutent pas de cause propre (les « 0° » signifient que la hanche à 100° ou le coude à 90° plient déjà seuls).
- **Cause principale** = rapport entre le **rayon de la zone souple** et la **demi-largeur du membre**. En mélangeant des rotations autour du pivot, un point situé à la distance latérale ℓ se replie quand ℓ·θ·w′ ≥ 1, soit θ ≈ r / (0,75·ℓ). La théorie prédit 59° au genou, 74° à la hanche, 55° au coude et 38° à l'épaule (relatif). Les mesures donnent 70°, 75°, 75° et 50° (50° d'élévation = environ 37° gléno-huméral).
- Agrandir le rayon repousse le pli (genou ×2 : 120°), mais adoucit toute l'articulation et peut empirer la hanche (×2 : 35°, la zone déborde sur le tronc).
**Correction proposée** : zone souple à **rayon variable du côté intérieur du pli** (compression), r_eff = max(r, k·θ·|ℓ|). Le côté extérieur garde le rayon actuel, donc la forme du genou, du coude et du deltoïde ne change pas. Cette correction garantit mathématiquement un jacobien positif, donc aucun triangle retourné par le skinning. Au-delà (flexions extrêmes), les correctifs de pose (S03a/S03b, puis genou et hanche) prennent le relais.

## [HISTORIQUE] M. Zone souple asymétrique (15/12, 11h) : formule, garanties, limites, résultats

**Formule** (`src/skin.js`, `cutFn`). Pour une coupe (pivot P, normale n vers l'enfant, rayon de repos r en px de la toile P00) et un sommet au repos p : s = (p−P)·n (px), ℓ = n×(p−P) (px, latéral), θ = rotation relative courante enfant/parent (radians, même sens que les os). Côté intérieur du pli : ℓ·θ > 0.
- r_in = r + g(θ)·( min(rmax, max(r, K·|θ|·ℓmax)) − r ), K = 0,95 ;
- côté intérieur : rayon r_in ; côté extérieur : r_in sur une bande de largeur 0,7·ℓmax, qui revient à r au-delà (transition lisse en ℓ, donc pas de déchirure sur l'axe de l'os) ;
- g(θ) = 1 jusqu'à 100°, puis descend en douceur jusqu'à 0 à 125° (voir les limites ci-dessous).

**Adaptation** : ℓmax est mesuré sur le maillage de chaque coupe (largeur anatomique locale, donc corpulence et morphologie). r suit `radiusScale` (corpulence et vue). Toutes les longueurs sont en px de la même toile, et θ est sans unité, donc la formule ne change pas avec l'échelle. Le sens de flexion ou d'extension est donné par le signe de θ ; quand θ → 0, r_in → r, donc il n'y a aucun saut au changement de sens. rmax vaut 0,6 × la longueur du segment voisin, pour ne pas empiéter sur l'articulation suivante. Seuls les sommets qu'une zone élargie peut atteindre sont recalculés.

**Garantie mathématique, avec ses hypothèses** :
- elle vaut pour une articulation isolée, un profil smoothstep, des rotations rigides mélangées (skinning dual-complex), un rayon indépendant de ℓ et |θ| ≤ r_in/(0,75·ℓ) ;
- elle porte sur le jacobien 1 − θ·w′(s)·ℓ, qui reste > 0 ;
- **ce n'est pas une garantie** dans la bande de transition (r dépend alors de ℓ, ce qui ajoute un terme), quand r_in est plafonné par rmax, quand g < 1, ni pour des articulations combinées.

**Résultats** : ce qui suit est **expérimental**, avec les sprites actuels (`tests/deform_sweep.mjs`, résultats bruts dans `tests/deform_results.json`).
```
genou      retournés : avant dès 70° (cumul 570) → après dès 120° (cumul 378) ; dégénérés 61 → 32 ; volume [0.9959, 1] → [0.9852, 1] ; étirement max 3.56 → 3.56
hanche     retournés : avant dès 80° (cumul 1098) → après dès 110° (cumul 693) ; dégénérés 168 → 92 ; volume [0.9935, 1.0014] → [0.9844, 1.0014] ; étirement max 3.22 → 3.22
cheville   retournés : avant dès -50° (cumul 166) → après dès —° (cumul 0) ; dégénérés 21 → 0 ; volume [0.9945, 1.0066] → [0.988, 1.0032] ; étirement max 3.61 → 3.38
orteils    retournés : avant dès 30° (cumul 258) → après dès 60° (cumul 4) ; dégénérés 27 → 3 ; volume [0.9896, 1.0059] → [0.9906, 1.0053] ; étirement max 2.8 → 2.72
coude      retournés : avant dès 80° (cumul 175) → après dès 120° (cumul 125) ; dégénérés 27 → 14 ; volume [1, 1.007] → [0.9992, 1.007] ; étirement max 4.17 → 4.17
épaule     retournés : avant dès -60° (cumul 1432) → après dès 110° (cumul 979) ; dégénérés 111 → 49 ; volume [0.9971, 1.0079] → [0.9971, 1.0079] ; étirement max 6.64 → 6.64
poignet    retournés : avant dès —° (cumul 0) → après dès —° (cumul 0) ; dégénérés 0 → 0 ; volume [0.9985, 1.0022] → [0.9985, 1.0021] ; étirement max 2.05 → 2.05
lombaire   retournés : avant dès 40° (cumul 343) → après dès 40° (cumul 343) ; dégénérés 69 → 69 ; volume [0.9689, 1.0213] → [0.9689, 1.0213] ; étirement max 2.27 → 2.27
cou        retournés : avant dès 30° (cumul 90) → après dès 30° (cumul 90) ; dégénérés 12 → 12 ; volume [0.9944, 1.0062] → [0.9944, 1.0062] ; étirement max 3.41 → 3.41
COMBINÉ hanche 100 + genou 120 : 200r/31d v0.9919 ×2.92 → 65r/8d v0.9797 ×2.92
COMBINÉ hanche 120 + genou 140 + cheville 30 : 348r/36d v0.9864 ×3.33 → 284r/31d v0.9815 ×3.33
COMBINÉ épaule 120 + coude 120 : 138r/14d v1.0112 ×4.36 → 129r/9d v1.0108 ×4.36
COMBINÉ épaule 90 + coude 150 + poignet -30 : 117r/13d v1.0134 ×4.17 → 39r/6d v1.0122 ×4.17
COMBINÉ lombaire 40 + hanche 90 : 237r/28d v0.9791 ×2.31 → 147r/20d v0.9753 ×2.31
FK→IK : saut max d'un sommet par pas 11.78 → 11.69 px ; retournés max 114 → 0
ANIM squat : retournés max 343 → 151 ; dégénérés 48 → 27 ; volume 0.9934,1.0001 → 0.9673,1.0001 ; étirement 3.37 → 3.37
ANIM hinge : retournés max 74 → 0 ; dégénérés 27 → 0 ; volume 0.9991,1.0017 → 0.9934,1.0017 ; étirement 2.52 → 2.52
ANIM calf : retournés max 40 → 0 ; dégénérés 5 → 0 ; volume 0.9949,0.9998 → 0.995,0.9998 ; étirement 2.06 → 1.53
ANIM run : retournés max 77 → 0 ; dégénérés 14 → 0 ; volume 0.9982,1.008 → 0.9813,1.0028 ; étirement 2.81 → 2.81
ANIM kick : retournés max 255 → 95 ; dégénérés 44 → 18 ; volume 0.9952,1.0066 → 0.9753,1.0062 ; étirement 3.47 → 3.47
PERF (Node, PC) : 0.809 → 4.255 ms/image (poids + peau) ; recalculs de poids 672
```

**Limites constatées (pas masquées)** :
1. Sans atténuation (g = 1 partout), il n'y a plus aucun retournement au genou ni au coude, et 0 au squat. Mais **un trou s'ouvre dans le pli** en flexion profonde (genou 140°, coude 130-150°), visible sur `captures/P2_variantes_rayon.png`. En flexion profonde, les chairs doivent se toucher ; dans un maillage d'un seul tenant, ce contact prend la forme d'un recouvrement (triangles retournés).
2. D'où l'atténuation au-delà de 100° : aucun trou, mais des retournements subsistent en flexion profonde (squat 343 → 151, coup de pied 255 → 95). **Correction prévue** : traiter le pli profond par couches (segment enfant dessiné sur le segment parent, découpe le long du pli). Le recouvrement devient alors un contact voulu et mesuré, et plus un retournement.
3. Colonne lombaire et cou : aucun changement (dès 40° et 30°). Le pli vient de l'enchaînement de petites rotations par vertèbre, ce que la formule par coupe ne couvre pas. C'est la compression réelle du ventre et de la nuque : il faudra des correctifs de pose.
4. Volume apparent : jusqu'à −3 % dans le pli (compression), sans renflement de compensation.
5. Coût CPU (Node, PC) : 0,8 → 4,3 ms par image pour les poids et la peau. Ça reste dans le budget sur PC, mais c'est trop lourd pour 8 personnages sur téléphone. Optimisation à faire : valeurs s et ℓ précalculées, ou calcul sur le GPU.
6. Contours (`captures/P2_articulations_avant_apres.png`) : aucune double ligne ni couture lumineuse créée par la correction. Défauts déjà présents avant : trait sombre sous l'aisselle à 120° (→ S03a/S03b), et halo visible dans l'espace entre l'avant-bras et le torse (c'est un vrai vide, il est donc normal qu'il ait un halo).

## N. Flexions profondes : architecture hybride (Kenny, 15/12 10h57) — spécifié / implémenté / testé

Kenny a validé la zone asymétrique comme **amélioration intermédiaire** ; les plis profonds restent trop « tube élastique ». Architecture approuvée : zone asymétrique + correctifs de pose + superposition anatomique + masques d'occlusion + corrections de volume + contact/compression. Code : `src/correctives.js` (correctifs), `src/defects.js` (classement des défauts), `tools/fit_sprite_corrective.py` + `tools/raster_mesh.py` (correctifs issus d'une ressource dessinée).

### N.1 Performance (point 5) — mesuré AVANT toute optimisation (`tests/profile_cpu.mjs`, Node, PC)
| poste (ms/image, moyenne sur les 5 animations) | rayon fixe | zone asym. (avant optim.) | zone asym. (après optim.) |
|---|---|---|---|
| résolution du rig | 0,20 | 0,23 | 0,17 |
| **recalcul des poids** | 0,00 | **2,41** | **0,44** |
| skinning | 0,74 | 0,77 | 0,71 |
| total médian / p95 | 0,86 / 1,33 | 2,51 / 8,39 | 1,08 / 2,56 |

Goulots réels (profil V8) : objet `{}` créé par sommet + parcours `for…in` + tri (≈ 40 %), coupes INCHANGÉES réévaluées (≈ 25 %), union de sommets par `Set`/`flatMap` (allocations, ramasse-miettes). Corrections, sans refonte : accumulateur typé sans allocation (`WeightAcc`), cache par coupe et par sommet invalidé par génération, candidats triés par distance au plan (seul le préfixe |s| ≤ max(r_in ancien, nouveau) change), union par marquage. **Résultats strictement identiques** (0 différence sur tout le balayage). Non fait (pas nécessaire à ce stade) : niveaux de détail, transfert GPU des poids. Le skinning (0,7 ms) devient le premier poste ; transfert GPU à étudier seulement si le Samsung le demande.

### N.2 Qualité du maillage (point 4) — `tests/defects_sweep.mjs`
Rastérisation des couches dans l'ordre de rendu (tampon d'identifiants) → quatre classes séparées :
- **inversion problématique** = triangle retourné VISIBLE (seul cas qui compte à l'écran) ;
- **chevauchement voulu** = retourné ou recouvrement entièrement caché par une couche postérieure (pas un défaut) ;
- **intersection indésirable** = pixels couverts par deux segments différents d'une même couche (double contour) ;
- **trou de pli** = fond fermé à < 60 px d'une articulation (les espaces fermés normaux bras/tête sont seulement comptés).
Qualité mathématique (retournés, dégénérés) et qualité anatomique (planches) sont validées SÉPARÉMENT ; on ne vise pas zéro retourné si l'image devient moins naturelle (ex. les triangles aplatis au contact comptent comme « dégénérés » : c'est la compression voulue).

### N.3 Correctifs (points 1 à 3)
Courbes d'influence continues (smoothstep par morceaux) sur les angles anatomiques ; appliqués après le skinning.
| correctif | type | pilote | état |
|---|---|---|---|
| contact genou (mollet/ischios) | contact : chair ramenée sur le plan bissecteur, marge douce 5 px | flexion 60→105° | implémenté, testé |
| contact coude (avant-bras/biceps) | idem, marge 4 px | flexion 60→105° | implémenté, testé |
| épaule S03a (deltoïde, aisselle) | **sprite** : forme (delta par sommet) + texture (uv2 dans S03a), même maillage → pas de fantôme | élévation 45→75°, plein jusqu'à 110°, puis relais S03b | implémenté, testé ; S03a validé (11h27) |
| épaule S03b (bras levé, grand dorsal, aisselle, trapèze) | sprite, 2e canal du même maillage | élévation 110→160°, maintenu au-delà | implémenté, testé ; à valider |
| rotule, creux poplité, quadriceps, biceps/triceps (gonflement), fessiers/pli de hanche, plis du short, colonne/cervicales | sprite ou procédural selon le cas | à définir | spécifié seulement |

Ordre de composition : il n'est PAS universel (« enfant sur parent » refusé comme règle). Il est défini par articulation, vue et pose dans la table des couches ; au pli, le contact remplace la superposition (les deux chairs s'aplatissent l'une contre l'autre). Occlusion par couche : prévue avec les sprites du côté éloigné. Volume : mesuré (min −4 % au squat), non compensé à ce stade.

Correctif sprite, méthode : (1) chercher l'angle du rig qui ressemble le plus à la ressource (S03a : 80°, IoU 0,82) ; (2) flux optique dense DIS rig → ressource (IoU 0,92 après correspondance, déplacement moyen 13 px, max 46 px) ; (3) par sommet : delta (repère de l'humérus) et uv2 ; masque = poids omoplate + humérus (la main reste celle de P00). Le shader garde la couverture du maillage et ne reprend que la couleur (sinon peau translucide).

### N.4 Résultats (avant = rayon fixe sans correctifs ; après = zone asym. + correctifs)
Voir `tests/defects_apres_correctifs.json`, `tests/deform_results.txt`, `tests/continuity_results.json` et la planche `captures/N_flexions_avant_apres.png`.
- Coude 130° : intersections visibles 2 988 → 52 px ; coude 150° : 9 812 → 3 624 px (reste : main contre l'épaule).
- Genou 120° : inversions visibles 28 → 5 ; genou 140° : 39 → 15 (reste à traiter par la rotule/creux poplité).
- Squat profond : inversions visibles 15 → 0 ; pompe basse : 4 → 0, intersections 1 064 → 0.
- Animations (retournés max) : course 77 → 0, coup de pied 255 → 47, squat 343 → 151 (cachés).
- Continuité (pas de 1°, différence seconde par sommet) : pic ≤ 0,96 px, aucun saut.
- Bug trouvé et corrigé pendant les tests : le contact du coude agissait aussi sur le tronc voisin (course 0 → 79 retournés) ; restreint aux sommets portés par les deux segments.

### N.6 S03b et correspondance par repères (Kenny, 15/12 11h27) — implémenté, testé, à valider
- **S03a validé par Kenny pour la poursuite du prototype** (11h27). **S03b** (bras levé à ~170-180°) généré et composé sur P00 : IoU hors masque 0,985, 90,8 % de P00 conservé, ΔE anneau 3,5. Masque : `tools/masque_S03b_bras_leve.png`.
- Deux correctifs sprite sur le même maillage (2 canaux dans le shader) : S03a 45→75°, plein jusqu'à 110°, relais vers S03b entre 110° et 160°. La somme des deux influences ne dépasse jamais 1. Angle de référence de S03b : 180° du rig (IoU 0,84 brute, 0,91 après correspondance).
- **Correspondance par repères anatomiques** (priorité 2, sans sprite intermédiaire) : après le flux de silhouette, un 2e étage aligne les TRAITS d'encre internes et les REFLETS (carte de structure indépendante de la teinte), résidu borné à 12 px, 3 passes. Corrélation des repères rig ↔ ressource : S03a 0,36 → 0,61 ; S03b 0,23 → 0,47. Méthode générique (aucun repère saisi à la main) : réutilisable pour d'autres morphologies et directions. Limite : deux dessins n'ont pas exactement les mêmes traits ; le double trait diminue mais ne disparaît pas.
- **Omoplate** : à 180° le rig monte la tête de l'humérus de 46 px (rythme scapulo-huméral 2:1 après 30°). Sur S03b, l'épaule dessinée est à ≈ 27 px du pivot du rig (20 px vers l'arrière, 17 px plus bas) ; sur S03a l'écart n'est que de 6 px. Le correctif absorbe l'écart, mais cela indique que le rig sur-élève l'épaule d'environ un tiers au-dessus de la tête : réglage du rythme à décider (non modifié).
- Continuité sur 0→180° : pic de différence seconde 0,6 px (aucun saut). CPU inchangé (1,2 ms médian, Node).
- Mesure réelle Samsung transmise par Kenny (1 personnage, 600 images) : 60 i/s, médiane 16,7 ms, p99 16,8 ms, pire 33,4 ms, CPU médian 4,6 ms, p95 10,7 ms, 38 Mo JS.

### N.7 Épaule coordonnée et genou (Kenny, 15/12 11h41) — implémenté, testé, NON validé
- **S03b validé par Kenny** comme ressource (11h41).
- **Épaule, décomposition** (`tools/shoulder_analysis.py`, `tests/shoulder_analysis.json`) : ajustement rigide du fût de l'humérus sur la correspondance. Écart de pivot impliqué : S03a (−3 ; +18) px, S03b (−11 ; −1) px, avec une erreur d'ajustement de 16 px. Un essai de « mise en place » tardive de l'omoplate a FAIT BAISSER la ressemblance de silhouette à 80° (0,82 → 0,78) : annulé. Conclusion : la mesure ne justifie aucun déplacement du pivot ni changement du rythme scapulo-huméral ; l'ancien chiffre de 27 px était un déplacement local de la peau (forme du deltoïde), pas une erreur de pivot. Clavicule et compensation du thorax : non modélisées séparément (à faire avec une vue de face).
- **Zone sombre sous l'aisselle** : cause = le maillage du bras s'arrête au deltoïde, le tronc gardait le moignon d'épaule de S02. Correction : correctif côté TRONC (`tools/fit_torso_corrective.py`, correspondance identité, masque = zone retouchée moins la silhouette du bras dessiné, sinon un 2e bras apparaît). **Bras devant le visage à 160°** : cohérent (bras incliné de 20° vers l'avant, épaule derrière le visage en profil) ; non modifié. La main n'est pas touchée par le correctif (masque = omoplate + humérus).
- (REMPLACÉ pour le genou par N.8 : correctif local.) **Système de correctifs généralisé** : plusieurs ressources par maillage, au plus 2 actives par couche ; pilote par angle absolu ou RELATIF (enfant/parent) ; delta dans le repère local de chaque sommet ; option « relief local » : on retire la similitude par segment (le dessin n'a pas les proportions du rig : cuisse ×0,91, jambe ×0,72 sur S08), lissage laplacien, borne douce 12 px → longueurs d'os et pivots inchangés.
- **Genou, ressource S08** (retouche de S02 : cuisse à 90°, genou à 120°) : IoU hors masque 0,982 ; repères 0,67 → 0,86. Correctif piloté par la flexion relative du genou, 70→115°.
- Résultats genou (avant → après) : inversions visibles 90° 7 → 0 ; 120° 28 → 3 ; 140° 39 → 11 ; combiné 37 → 10 ; squat profond 15 → 0. Continuité : pic 1,04 px. CPU 1,26 ms médian (Node).
- **Défauts constatés** : à 120-140° la rotule et les volumes sont là mais la texture est étirée et perd des étoiles ; ligne de contact mollet/cuisse irrégulière ; à 90° le mélange des deux dessins est brouillon ; plis du short peu lisibles ; course : retournés 0 → 18 et étirement max 2,8 → 5,3 avec ce correctif (régression à traiter) ; S08 pas encore validé par Kenny.

### N.8 Genou : régression de la course, correctif local, étoiles séparées, schéma commun (Kenny, 15/12 12h03) — implémenté, testé, NON validé
- **Dessin du genou (S08) validé par Kenny comme ressource** (12h03) ; son intégration au moteur ne l'est pas encore.
- **Régression de la course (0 → 18 retournés), cause exacte** (`tests/run_cause.mjs`) : le correctif S08 seul (ni le contact, ni l'épaule). Son « relief local » valait en réalité 9 à 11 px en moyenne sur TOUTE la cuisse et toute la jambe (jusqu'à 350 px du genou), saturé à sa borne de 12 px. Raison : la jambe dessinée est 34 % plus courte que celle du rig à largeur égale (valeurs singulières de la correspondance 0,98 × 0,66) ; la similitude retirée par segment ne peut pas représenter un raccourcissement dans un seul sens, le reste passait pour du relief. Pendant la phase d'oscillation (genou à 95-110°, influence 0,6 à 1), ce déplacement retournait la peau déjà comprimée du creux poplité. Il débordait donc bien sur les régions voisines ; il ne s'activait pas à un mauvais moment (les mêmes retournés apparaissent en pose fixe dès 100°).
- **Diagnostic des défauts visuels** : étirement de la texture et étoiles perdues = CORRESPONDANCE (anisotropie médiane 3,65 près du genou : la texture du dessin était étirée pour couvrir la jambe du rig) ; brouillon à 90° = fondu de deux dessins dont les étoiles ne coïncident pas (texture) ; retournés = géométrie du correctif (ci-dessus) ; proportion de la jambe = DESSIN (défaut réel de S08, contourné sans régénérer) ; les inversions visibles qui restent à 120-150° viennent du pli de la zone souple et du contact, pas du correctif dessiné (S08 coupé : 5 / 15 / 19 ; S08 actif : 6 / 15 / 17) ; poids : non en cause.
- **Correctif LOCAL** (`tools/fit_local_corrective.py`) : région de 80 px (plein) à 150 px (nul) autour de l'articulation, masque par sommet ; la ressource est posée par un modèle rigide local (une échelle, une rotation par segment, ancré sur l'articulation ; 5 paramètres optimisés sur la silhouette de la région : décalage (27,9 ; 13,1) px, échelle 0,875, rotations −1,7° / +6,0°, IoU de région 0,87) ; relief = flux rig → ressource posée, composante le long de l'os retirée au-delà de 50 px, lissé, borné à 12 px ; uv2 = modèle rigide → la texture n'est plus étirée par la correspondance. Hors de la région, P00 est gardé tel quel. Les os, pivots et longueurs ne changent pas.
- **Étoiles séparées, prototype local au genou** (`tools/split_stars.py`, `stars_body.webp`, `corr_S08_ns.webp`) : étoiles = structures claires compactes (points ≤ 30 px, croix à 4 branches) ; reflets allongés gardés dans le graphisme. Le dessin du genou est lu SANS ses étoiles ; le champ d'étoiles de P00 (calque RGBA, mêmes uv que la peau) est reposé par-dessus à hauteur de ce que le fondu lui retire. Résultat : position relative et luminosité constantes pendant la transition, pas de double étoile ni de disparition (planche `N8_etoiles_separees.png`). Bascule dans le labo : `__lab.setStars(false)`. Limites : 9 grandes étoiles et 417 points extraits sur le corps, quelques reflets ronds peuvent être pris pour des étoiles (un reflet de rotule sur S08) ; les étoiles suivent encore l'étirement du maillage (pour une finesse constante : les dessiner en points ancrés à la peau, non fait) ; appliqué au seul correctif du genou.
- **Schéma commun des correctifs** (`src/correctives.js`) : chaque correctif est une déclaration { id, nom, region (maillage, couches, masque), pilote (absolu / relatif), courbe, geometrie (delta / contact), texture (+ étoiles), occlusion, depend, validation (balayage + seuils) } ; aucune logique propre à une articulation dans le code d'application. La réécriture donne exactement les mêmes positions qu'avant (écart max 0 sur 7 poses). Dépendances : implémentées (le tronc S03a/b est retiré si l'épaule correspondante manque). Occlusion : couches réceptrices implémentées ; l'ordre de superposition par pose reste SPÉCIFIÉ, non implémenté.
- **Contrôle générique** (`tests/correctives_check.mjs`, sortie 1 en cas d'échec) : par correctif seul, balayage au degré près sur plusieurs poses de base → retournés ajoutés, déplacement max, saut par degré, sommets déplacés hors région, activité hors des angles d'activation ; par animation : jamais plus de retournés qu'à correctifs coupés ; **course : 0 retourné exigé**. Résultat : genou S08 0 ajouté, 11,5 px, 0,52 px/°, 0 hors région ; contacts 0 ajouté ; course 0 → 0 ; coup de pied 95 → 42 ; squat 151 → 151. **Constat nouveau** : les correctifs d'épaule (ancienne méthode, delta sur tout le bras) AJOUTENT 41 (S03a) et 58 (S03b) triangles retournés (3 à 4 visibles) ; plafonds de non-aggravation posés à 45 et 60, à réduire en refaisant l'épaule avec la méthode locale.
- **Essai écarté** : atténuer le delta selon la compression locale des triangles (pour protéger les plis) AJOUTAIT 32 retournés au genou et montait le coup de pied de 42 à 53 ; retiré, détecté par le contrôle générique.
- **Mesures (ancien S08 → nouveau)** : course retournés 18 → 0, étirement max 5,27 → 3,0 ; coup de pied 51 → 42, étirement 6,18 → 3,47 ; inversions visibles genou 90° 0 → 0, 120° 3 → 8 (32 px), 140° 11 → 17, combiné jambe 10 → 17 (elles viennent du pli et du contact, voir diagnostic : l'ancien delta en masquait une partie par hasard) ; fente 0, course (3 phases) 0, coup de pied 0 ; continuité genou : pic 0,98 px ; CPU (Node, PC) 1,19 ms médian en squat, 1,45 ms en course, 1,62 ms/image en moyenne sur les 5 animations ; 24/24 tests unitaires ; aucune régression de `flip_sweep`.
- **Défauts restants du genou** : ligne de contact mollet/cuisse droite et dure (le dessin montre un contact courbe) ; 8 à 18 inversions visibles dans le pli à 120-150° ; à 75-90° le genou reste un mélange (rig « en tube » + dessin à 40 %) ; tendon rotulien et plis du short : présents dans le dessin, lisibles seulement près de 105-120° ; bande de fondu P00 ↔ dessin entre 80 et 150 px du genou (deux dessins différents, légers doubles traits possibles) ; la pose « fente » de test est une pose FK approximative (pieds non contraints).

### N.9 Coude en méthode locale (Kenny, 15/12 12h37) — implémenté, testé, NON validé
Statut du genou (Kenny 12h37) : intégration validée « comme base fonctionnelle du prototype », pas définitivement ; problèmes connus conservés (ligne de contact trop droite, inversions résiduelles, transition 75-90°, plis du short). La méthode locale est la méthode de référence des prochaines articulations.
- **Diagnostic avant correctif** (rig seul) : 0 triangle retourné de 60 à 110°, puis 19 à 120°, 32 à 130°, 35 à 140°, 39 à 150° (pli intérieur + contact avant-bras/bras, tous cachés sauf 7 à 8 visibles à 130-150°). Aspect : coude en tube plié, sans olécrane, sans tendon du triceps, sans pli net ; volume correct.
- **Trois dessins, un seul retenu (transparence)** :
  1. essai 1 (retouche de S03a, bras en « biceps », lancé AVANT le message de 12h37) : bras dessiné ~30 % plus long, biceps +25 %, avant-bras plus fin → taches noires et blanches. Écarté.
  2. essai 2 (retouche du rendu du rig, épaule 90° / coude 105°) : correspondance quasi identité sur la silhouette globale, mais à 90° d'élévation le bras du rig est épaissi par les correctifs d'épaule et passe devant le torse ; le dessin a réinterprété cette masse (bras plus fin de 20 à 40 px, bord inférieur pris pour l'aisselle). Résultat : bandes noires, bord dentelé, arc clair. Écarté. Cause = la POSE DE RÉFÉRENCE, pas l'ajustement.
  3. essai 3, RETENU : base de retouche = le bras proche rendu SEUL par le rig (`tests/pose_native.cjs … "bras proche"`), épaule au repos, coude à 105°, fond blanc (`assets/garcon_profil/R12c_bras_coude105.png`). Le dessin ne change que le disque de 115 px autour du coude ; recalage par simple translation (−2, −1 px) ; 97,3 % des pixels du rendu conservés.
- **Règle retenue pour les prochaines articulations** : faire retoucher le rendu du rig, membre ISOLÉ, articulations voisines au repos, une seule articulation fléchie.
- **Intégration** (`coude_S12`, `tools/build_corrective_texture.py` puis `tools/fit_local_corrective.py`, SILH=1, PROF=45, DELTA_MAX=28, DELTA_SMOOTH=4, région pleine jusqu'à 80 px, nulle à 112 px) : modèle local décalé de (−2,3 ; −3,6) px, échelle 0,997, rotations 1,0° et −0,6° ; relief moyen 2,9 px, max 12,5 px. Texture : courbe 55→100° puis plateau jusqu'à 160°. Géométrie (olécrane) : 55→95°, plateau jusqu'à 104°, effacée à 115° (au-delà elle ajoutait 1 à 11 retournés dans le pli déjà replié). Nouveau : **découpe** (`occlusion.decoupe`) : là où le dessin est transparent, le maillage n'est pas dessiné (le coude dessiné est plus anguleux que le tube du rig). Étoiles : dessin lu sans étoiles, calque `stars_arm` de P00 reposé (comme au genou).
- **Mesures** : `correctives_check` tout OK (coude : 0 retourné ajouté, 12,5 px, 1,71 px/°, 0 hors région, 0 actif hors angles) ; course 0 → 0 ; kick 42 ; squat 151 ; 24/24 unitaires ; `flip_sweep` sans régression ; inversions visibles coude 90° : 7 → 4, 130° : 8 → 8, 150° : 7 → 7, combiné bras 2 → 2 ; CPU 1,22 ms médian (squat), 1,38 (course), inchangé.
- **Écarts mesurés et documentés (pas des régressions bloquantes, à traiter)** : pendant la course l'étirement maximal d'un triangle passe de 3,0 à 3,67 et le volume minimal de 0,983 à 0,981 (le coude est fléchi vers 90°, le relief agit) ; continuité du coude : pire accélération 0,10 → 0,63 px à 110° (effacement de la géométrie entre 104 et 115°). Traitement prévu : élargir l'effacement une fois le pli intérieur corrigé.
- **Défauts visibles restants** : à 75° double contour gris sous le coude (fondu à 45 % entre deux dessins) ; fin liseré clair le long du bord supérieur de l'avant-bras à 90-105° (découpe : l'avant-bras dessiné est 2 à 4 px plus bas que le maillage) ; à 120-150° le liseré violet du contour est affaibli sur le côté extérieur et le pli intérieur reste celui du rig (19 à 39 retournés cachés, inchangés) ; le relief du biceps ne « gonfle » pas avec la flexion (pas de correctif de volume) ; contact avant-bras/bras inchangé. Planche : `prototypes/rig/captures/N9_coude_local_sans_avec.png`.

### N.10 Audit de compatibilité « personnalisation modulaire » (directive de Kenny, 15/12 12h34) — audit seulement, rien d'implémenté
Principe demandé : l'apparence (peau, étoiles, cheveux, visage, tenues, accessoires) se remplace sans toucher à l'anatomie, aux animations ni aux correctifs.
- **Déjà compatible** : hiérarchie, amplitudes, FK/IK, contacts, animations et statistiques ne lisent aucune texture (`anatomy.js`, `rig.js`, `anim.js`) ; la GÉOMÉTRIE des correctifs (delta, masque, pilote, courbe) est indépendante de l'image ; le schéma déclaratif référence les textures par identifiant (`texture.tex`, `etoiles.base`) ; les étoiles sont déjà un calque séparé au genou et au coude.
- **Blocages structurels identifiés** :
  1. Les textures de correctifs sont des dessins en couleurs complètes (peau + ombres, et étoiles cuites pour l'épaule S03a/S03b) : changer la couleur de peau exigerait de redessiner chaque correctif. Remède : stocker le relief en niveaux (ombre/lumière) et appliquer la couleur de peau par teinte ou palette dans le shader (`uTint` existe, à étendre).
  2. Le short est cuit dans la texture `body` et dans le maillage `bodyN` : pas de tenue remplaçable tant que S09 (« corps sous le short » + short seul) n'existe pas. Le futur correctif de hanche ne doit pas être ajusté sur une image contenant le short.
  3. Le correctif du genou (région jusqu'à 150 px) a été ajusté sur un dessin où le bas du short peut entrer dans la région : distance au bord du short NON mesurée, à vérifier avant de valider définitivement le genou.
  4. Cheveux et visage sont cuits dans `body` (couche « tronc et tête ») : pas de calque propre, pas de chaîne secondaire.
  5. Le calque d'étoiles suit l'étirement du maillage et n'a qu'une seule planche (P00) : un champ d'étoiles remplaçable demande une planche par identifiant, mêmes uv.
  6. La découpe du coude utilise l'alpha du dessin de peau : une tenue à manches devra fournir son propre masque, pas réutiliser celui-ci.
- **Ce qui n'est pas bloquant** : rien dans le moteur n'impose une apparence ; les points 1 à 6 sont des ressources à re-préparer et un shader à étendre, pas une refonte.
- **Feuille de route (après les articulations, sans interrompre le rig)** : (a) identifiants stables + métadonnées par ressource (fichier manifeste par vue) ; (b) épaule : séparer les étoiles comme au genou ; (c) S09 corps sous le short, puis short en maillage propre avec poids hérités du bassin et des cuisses ; (d) peau en teinte paramétrable sur un prototype local ; (e) tête : calques cheveux / visage ; (f) ordre de rendu et masques par vêtement ; (g) chaînes secondaires ; (h) contrôle automatique « un changement cosmétique ne modifie aucune position de sommet » à ajouter aux tests. Tout est SPÉCIFIÉ seulement.

### N.11 Épaule refaite en méthode locale (Kenny, 15/12 12h37, point 4) — implémenté, testé, NON validé
Aucun nouveau dessin : les ressources S03a et S03b validées sont réutilisées telles quelles ; seuls l'ajustement et le masque changent (`fit_local_corrective.py`, omoplate / humérus, région pleine jusqu'à 90 px de l'épaule, nulle à 150 px, SILH=1, PROF=45, DELTA_MAX=28, DELTA_SMOOTH=6 ; S03a ajusté à 90°, S03b à 180°). Au-delà de 150 px le bras garde la texture et la forme de P00. Correction générique de l'outil : quand l'os parent et l'os enfant ont la même origine (omoplate et humérus), l'axe du membre est pris vers le centre du segment enfant.
- **Modèle local** : S03a décalé de (0,2 ; 1,6) px, échelle 1,006 ; S03b décalé de (−1,1 ; 0,7) px, échelle 0,996. Pivot, rythme scapulo-huméral, longueurs et animations inchangés.
- **Triangles retournés ajoutés par le correctif seul** : S03a 41 → 6, S03b 58 → 6 (plafonds abaissés de 45/60 à 6/6). Déplacement max 46,6 → 17,0 px (S03a) et 51,2 → 11,8 px (S03b) ; saut 2,37 → 0,86 px/° et 1,61 → 0,37 px/°.
- **Balayage complet de l'épaule (retournés totaux, ancien → nouveau)** : 70° : 20 → 0 ; 90° : 39 → 0 ; 100° : 41 → 0 ; 160° : 191 → 150 ; 180° : 208 → 157. Cumul du balayage 1432 → 1006.
- **Régression ponctuelle documentée** : à 130° et 140°, 111 → 128 et 107 → 136 retournés (sans correctif : 123 et 132). L'ancien correctif en retirait par hasard en déplaçant tout le bras ; le nouveau n'en ajoute que 4 à 5. Tous sont dans l'aisselle, cachés par le tronc. La référence `flip_baseline.json` a été réécrite en conséquence. Traitement : correction du pli de l'aisselle (zone souple), pas le correctif de texture.
- **Inversions visibles** : épaule 90° : 3 → 0 ; 120° : 3 → 1 ; 170° : 4 → 0 ; combiné bras : 2 → 1.
- **Autres tests** : 24/24 unitaires ; `correctives_check` tout OK ; course 0 ; animations inchangées ; continuité de l'épaule : pire accélération 0,56 px à 124° ; CPU 0,99 ms médian (squat), 1,26 (course).
- **Défauts visibles restants** : vers 140° toujours un mélange de deux dessins (zone la moins nette, inchangée) ; à 160° un bord déchiqueté à gauche de l'aisselle ; à 160-180° le bras garde la largeur de P00, donc un peu plus épais que dans le dessin S03b ; étoiles de l'épaule encore cuites dans les dessins (séparation non faite). Clavicule, thorax, coordination scapulo-humérale et descente du bras : NON traités. Planche : `prototypes/rig/captures/N11_epaule_local_ancien_nouveau.png`. Anciennes données conservées hors dépôt : historique git (commit 700f422).

### N.12 Hanche : diagnostic, corps séparé du short, bascule du bassin (Kenny, 15/12 13h28) — implémenté, testé, NON validé
Statuts (Kenny 13h28) : coude S12 et épaule locale validés « comme bases de travail du prototype », pas définitivement. Coude, à traiter : aspect tubulaire 120-150°, transitions intermédiaires, contours parfois trop anguleux, compression du biceps contre l'avant-bras, continuité du tendon du triceps, régressions résiduelles. Épaule : correctif indépendant du coude, du poignet et de la main (vérifié : région de 150 px autour de l'épaule) ; restent occlusion, flexion extrême, coordination scapulo-humérale, continuité graphique.
- **Diagnostic de la hanche, AVANT toute génération** (planche `N12_hanche_diagnostic.png`) :
  1. Triangles retournés en flexion : 0 jusqu'à 100°, 7 à 110°, puis 178 à 120°, 238 à 130°, 270 à 140°. Extension jusqu'à −30° : 0.
  2. Surface locale (170 px autour de la hanche) : −7 % côté tronc et −4 % côté cuisse à 90° ; −8 % à 110° ; +13 % côté tronc en extension 25° avec lombaires −20° (fessier étiré).
  3. Combinés : lombaires 30° + hanche 90° : 82 retournés côté tronc, surface 0,84 ; squat profond : 103 (tronc) + 48 (cuisse).
  4. **Constat principal** : de la taille (y 572) au bas du short (y 841), TOUTE la région de la hanche (pivot en y 660) est couverte par le short cuit dans la texture. Fessiers, pli inguinal, fléchisseurs et haut du quadriceps n'existent pas dans les ressources : aucun correctif anatomique n'était possible sans d'abord séparer le corps du short. Ce qu'on voit aujourd'hui en flexion est le short qui se déforme en boîte élastique (bord inférieur rigide à 90°, grand pan noir à 130°).
  5. Le correctif du genou touche le bas du short avec un poids ≤ 0,2 (ourlet à 134 px du genou, région nulle à 150 px) : dépendance faible, à supprimer en excluant les calques d'équipement (fait : les équipements ne reçoivent aucun correctif de texture).
  6. L'antéversion existante (`pelvis`) incline tout le corps en bloc (buste et jambes suivent, les pieds sont rattrapés par l'IK) : il n'existait pas de bascule du bassin sur place ni de coordination avec les lombaires.
- **Corps séparé du short** (exigence fondamentale de personnalisation) :
  - Ressource S09 « corps sous le short » (retouche de S02, projet « Quest » de ChatGPT), surface étoilée lisse et neutre, volumes de la hanche, du fessier et du haut de la cuisse seulement (règle de sobriété du 10/12). Recalage par translation (−1, 0) px, IoU hors masque 0,960.
  - `tools/split_equipment.py` : `body_nu` = corps sans équipement (le corps n'est remplacé QUE sous le short, tout pixel visible de P00 est conservé) ; `equip_short` = le short seul (bords haut et bas lissés). Contrôle : short posé sur le corps nu = texture d'origine à 0,026/255 près en moyenne (816 pixels de bord au-delà de 16/255).
  - Moteur : `VIEW.equipment` (identifiant stable `bas_short_noir_base`, emplacement, texture, zone, points d'attache dans l'ordre de rendu, métadonnées). Les calques d'équipement utilisent le MÊME maillage et les MÊMES poids que le corps (poids hérités), sont dessinés par `drawLayers`, et ne font PAS partie de `layers` (anatomie, diagnostics, tests). `ch.setEquipment(id, on)` ; labo : `__lab.setEquip`. La silhouette de référence (`body`, avec short) reste la base du maillage : aucun poids ni animation n'a changé.
  - Vérifié : rendu complet avant/après la séparation sur 5 poses (repos, squat, hanche 90°, extension, coup de pied) : écart moyen 0,11 à 0,16/255, 600 à 1150 pixels de bord différents sur 1,57 million ; test unitaire : retirer le short ne déplace aucun sommet (écart 0).
- **Bascule du bassin sur place** (`pelvis.tilt`, antéversion + / rétroversion −) : le bassin tourne, les lombaires compensent (le thorax garde son orientation), les hanches compensent (genoux et chevilles immobiles, y compris avec l'IK des pieds). Test unitaire : bassin −15,0°, thorax 0,00°, genou déplacé de 0,000 px. C'est une coordination lombo-pelvienne minimale ; le rythme lombo-pelvien en flexion du tronc (répartition automatique hanche / lombaires) reste à faire.
- **Tests** : 26/26 unitaires ; `correctives_check` tout OK ; course 0 ; squat 151, coup de pied 42 (inchangés) ; `flip_sweep` sans régression ; CPU 0,94 ms médian (squat), 1,29 (course).
- **Limites honnêtes** : sans le short, un fin trait sombre reste à la taille, à l'ourlet et sur les côtés (ancienne silhouette du short dans le maillage) ; le corps nu se plie encore « en tube » à la hanche (planche `N12_hanche_corps_et_short.png`) : le correctif anatomique de la hanche N'EST PAS fait ; le short n'a pas encore de maillage ni de correctifs propres (plis, ourlet qui reste rigide) ; pantalons, armures et vêtements amples demanderont un maillage propre (spécifié seulement) ; membre éloigné : short posé sur la cuisse éloignée provisoire.
- **Suite prévue** : dessin anatomique de la hanche fléchie à 90° sur le corps SANS short (cuisse isolée + bassin, rendu du rig), correctif local `hanche_S10` sur le corps ; puis correctif graphique du short (ourlet, plis) séparé, dans son propre calque.
- **Appareil de référence** (Kenny, 15/12) : Samsung Galaxy S25, SM-S931B/DS, Snapdragon 8 Elite for Galaxy, 12 Go, 1080 × 2340, 120 Hz, 4 000 mAh. Ce n'est PAS la configuration minimale. Le protocole Samsung (1 personnage 10 min, puis 2, 4, 8) se fera à 30 et 60 images/s avec fluidité, chauffe, consommation et stabilité WebGL ; budgets fixés après les mesures réelles ; prévoir un profil pour téléphones moins puissants. NON fait.

### N.13 Hanche fléchie : correctif anatomique local S10, corps complet sans tenue (Kenny, 15/12 13h45) — implémenté, testé, VALIDÉ comme base de travail du prototype (Kenny, 15/12 14h22)
**Traces de l'ancien short supprimées (implémenté, contrôlé à l'œil).** `tools/split_equipment.py` remplace maintenant le corps sous l'équipement ET sur 22 px autour, sur toute la largeur ; l'ombre et le trait que le short posait sur la peau (taille, ourlet) sont déplacés dans le calque du short (voile sombre). Recomposition short + corps nu contre l'image d'origine : 0,128/255 d'écart moyen, 2 333 px au-dessus de 16/255 (l'écart est le prix de la suppression des traces ; avant : 0,026).
**Défaut trouvé pendant le contrôle sans short, corrigé.** Bras levé, une bande noire (la ceinture du short) réapparaissait sur le corps nu. Cause mesurée : les masques de `tronc_S03a` et `tronc_S03b` descendent jusqu'à y = 642 (489 sommets dans la zone du short) et leurs textures ont été dessinées AVEC le short. Correction générique : champ `texture.dessineAvec: [id d'équipement]` ; le masque du correctif s'efface dans la zone de cet équipement (fondu 16 px). Test unitaire dédié (27e test). C'est le blocage « textures de correctifs en couleurs complètes » de l'audit §N.10, traité ici pour le short seulement.
**Erreur de rendu trouvée, corrigée.** Quand deux ressources se recouvrent sur une couche et que la première vaut 1, le poids de la seconde était divisé par ~0 (`k3/(1-k)`), d'où des pixels verts et blancs au bord du dos (bras levé + hanche fléchie). Le poids est maintenant borné à 1 dans `render.js`.
**Dessin S10.** Base = rendu du rig, corps sans short, hanche à 90°, cuisse et bassin seuls (`R10_hanche90_sans_short.png`). Retouche dans le projet Quest de ChatGPT (registre, entrée 9), un seul essai. Composé par translation (0 ; −1) px : IoU hors masque 0,924, IoU dans le disque de 160 px 0,899. Sobriété respectée (surface lisse, volumes seulement). Fichiers : `sources/.../garcon_profil/rig_S10_hanche/`.
**Intégration (méthode locale, pivots et longueurs inchangés).** `hanche_S10` : région 100 à 160 px autour de la hanche, pilote relatif fémur/bassin, texture 35→80° puis tenue, géométrie 35→80°, effacée 92→104° (avant l'angle où le pli retourne déjà des triangles), découpe par la silhouette dessinée, étoiles séparées (`stars_body_nu`, identique à `stars_body` hors bassin). Modèle local : décalage (0,7 ; 2,4) px, échelle 1,01, IoU région 0,927. Premier réglage (DELTA_MAX 28, lissage 10) : étirement max 2,3 → 4,84 à 80°, et un trou de 12 px au pli. Réglage retenu (DELTA_MAX 20, lissage 18) : étirement max 2,81, déplacement max 11,0 px, saut 1,36 px/°, plus de trou.
**Mesures (réglage retenu).** 27/27 unitaires. `correctives_check` : tous les critères respectés ; hanche S10 : 5 retournés ajoutés au pire (uniquement avec lombaires à 20°, pose dont la base en a déjà 17 à 33 ; 0 en flexion seule, avec genou à 90° et avec bascule de 10°). Balayage de la hanche : 0 retourné jusqu'à 100°, puis 7, 178, 238, 270 de 110 à 140° (INCHANGÉ : le correctif ne traite pas la flexion profonde). Animations : squat 151 → 151, charnière 0, course 0, coup de pied 42 (aucun ajout). `flip_sweep` : aucune régression. Défauts visibles : identiques à avant, sauf intersection genou 120° 1 568 → 1 544 px. Continuité : inchangée (genou 0,98 px, comme avant). CPU médian 0,95 ms, p95 1,38 ms (PC).
**Contrôle visuel avec et sans short** : `captures/N13_hanche_1_flexions.png` (45, 90, 120, 140°, extension 25°) et `N13_hanche_2_combinaisons.png` (antéversion, rétroversion, squat profond, fente, coup de pied), 4 lignes : sans short avant/après, avec short avant/après (`tests/hip_board.cjs`).
**Limites honnêtes.**
- Sans short : le pli de hanche, le fessier et le haut du quadriceps sont dessinés de 45 à 100° ; à 120 et 140° la texture reste mais la géométrie est celle du pli brut (178 à 270 retournés cachés, aspect encore « tube » côté ventre). Il faudra un second dessin en flexion profonde (hanche à 130°) comme pour l'épaule.
- Extension : aucun correctif (rien de dessiné pour le fessier contracté ni le pli sous-fessier en extension).
- Adducteurs : invisibles de profil, non traités.
- Avec short : presque aucune différence avant/après, car le short couvre la région et partage encore le maillage du corps ; il se plie comme la peau (ourlet qui s'évase, pas de plis propres). C'est l'étape suivante (correctif graphique du short dans son calque).
- Rythme lombo-pelvien : `pelvis.tilt` existe et est testé isolé et combiné (planche 2), mais aucune animation ne l'utilise encore.
- Genou S08 : son masque commence à y = 840, l'ourlet du short était à 841 ; aucune trace visible sur les planches, non mesuré.
- Mesures sur Samsung S25 : non faites.
**Par vêtement (spécifié seulement).** `VIEW.equipment[]` porte les champs prévus : `maillagePropre`, `poids` (« hérités » aujourd'hui), `correctifs`, `occlusion`, `souplesse`, `compatibilite`, `chaines`. Seuls l'id, le slot, la texture, la zone et les attaches sont utilisés par le moteur.

### N.14 Hanche en flexion profonde S11, domaines des correctifs, fragments (Kenny, 15/12 14h22) — implémenté, testé, NON validé
**Dessin S11.** Base = rendu du rig, corps sans short, hanche à 130°, tronc et cuisse seuls (`R11_hanche130_sans_short.png`). Retouche dans le projet Quest de ChatGPT (registre, entrée 10, même conversation que S10), un seul essai. Recalage : translation nulle ; IoU hors disque 0,991, dans le disque 0,933. Sobriété respectée. Fichiers : `rig_S11_hanche130/`.
**Intégration locale (pivots et longueurs inchangés).** `hanche_S11` : même région et même méthode que S10. Relais des textures : S10 monte de 35 à 80°, tient jusqu'à 100°, s'efface à 130° ; S11 monte de 100 à 130°, tient ensuite. La somme des deux influences vaut 1 de 80 à 150° (test unitaire). Géométrie S11 de 104 à 128°.
- Réglage : DELTA_MAX 20 ajoutait 11 à 14 retournés (53 avec lombaires à 20°) ; DELTA_MAX 12 : 2 ; **retenu DELTA_MAX 8, lissage 30** : 0 ajouté en flexion seule, avec genou à 90° et avec bascule de 10° ; 1 à 7 avec lombaires à 20° (plafond du contrôle : 10). Rendu identique à l'œil entre les trois réglages (la texture et la découpe font la forme).
**Compression cuisse / ventre (`contact_hanche`).** Extension générique du correctif de contact : `vers` (os qui donne la direction du segment parent), `porteurs` (os comptés du côté parent), `seul` (ne déplacer qu'un côté). Ici le ventre cède sous la cuisse, la cuisse garde sa forme.
- Essai des deux côtés déplacés : ÉCARTÉ (cassure anguleuse du contour de la cuisse, visible).
- Retenu (ventre seul) : retournés du balayage 120° 178 → 148, 130° 238 → 201, 140° 270 → 235 ; squat 151 → 114 ; combiné hanche 120 + genou 140 + cheville 30 : 348 → 203. Rendu inchangé à l'œil (les triangles déplacés sont sous la cuisse).
- Prix : l'étirement maximal mesuré passe à 5,1 (120°), 7,4 (130°), 9,4 (140°) contre 2,8 à 3,2 : ce sont les triangles du ventre écrasés sous la cuisse, cachés. À surveiller si une tenue ou une vue les rend visibles.
**Ce qui n'est PAS obtenu.** Il reste 148 à 235 triangles retournés cachés de 120 à 140° (pli intérieur de la zone souple). Les réduire davantage demande d'agrandir le rayon intérieur de la zone souple de la hanche, ce qui déformerait toutes les poses et invaliderait l'ajustement de S10 : non fait, à décider.
**Défauts visibles (classeur).** Squat profond : intersections indésirables 244 → 36 px, mais 1 inversion visible ajoutée (4 px). Une pose de genou : intersections 448 → 112 px, 1 trou ajouté (116 px contre 72). Continuité inchangée. CPU médian 0,95 → 1,19 ms, p95 1,70 ms (PC).
**Domaines (règle de Kenny : un correctif anatomique ne contient aucun graphisme de vêtement).** Chaque correctif déclare `domaine` (anatomie, vetement, cheveux, visage, effet, accessoire) ; les 11 actuels sont « anatomie ». Chaque ressource anatomique déclare `texture.dessineAvec` (tenues présentes dans le dessin source, liste vide si dessiné sans tenue). L'effacement se fait d'après le pixel lu dans le dessin (uv2), sur le masque de la TEXTURE seulement : la géométrie validée n'est pas touchée (testé sur le genou, écart 0).
Audit au pixel (alpha réel du short, `tests/fixtures/alpha_equip_short.bin.gz`), sommets peints lisant un pixel du short, avant → après :
| Correctif | Dessiné avec le short | Avant | Après | Verdict |
|---|---|---|---|---|
| epaule_S03a, epaule_S03b | oui (toile P00) | 0 | 0 | conforme, rien à refaire |
| tronc_S03a | oui | 212 | 0 | corrigé par effacement, pas reconstruit |
| tronc_S03b | oui | 213 | 0 | corrigé par effacement, pas reconstruit |
| genou_S08 | oui (toile S02) | 0 | 0 | conforme ; l'ourlet était à 841, le masque lit plus bas |
| coude_S12 | non (bras rendu seul) | sans objet | sans objet | conforme par construction |
| hanche_S10, hanche_S11 | non (corps sans short) | sans objet | sans objet | conforme par construction |
Limite : l'audit porte sur le short, seule tenue existante. Les cheveux et le visage sont encore cuits dans la texture du corps (§N.10).
**Fragments et contours (point 5 de Kenny).** Comparaison à 90°, membres éloignés affichés ou non, correctifs actifs ou non :
- Trait gris-violet détaché sous la cuisse : présent SANS membres éloignés et SANS correctifs. Cause : restes semi-transparents de l'ancien short autour du corps nu (le short était plus large que la cuisse). Retirés par `tools/clean_fragments.py` (531 pixels). Corrigé.
- Forme sombre à bord dentelé et traits violets derrière le fessier : présents seulement avec les membres éloignés. Ils viennent de la jambe et du bras éloignés PROVISOIRES, pas des correctifs. Non traités (ces membres seront redessinés).
- Liseré violet « interne » entre le fessier et la jambe éloignée : c'est le contour cuit du corps proche, normal tant que la jambe éloignée provisoire passe derrière.
- Pixels parasites au recouvrement de deux correctifs : corrigés en §N.13.
**Tests ajoutés (31 unitaires au total).** Domaines déclarés ; aucun pixel de vêtement dans un correctif anatomique ; effacement limité à la texture ; 14 mouvements (5 animations sur 24 images, fente, montée de genou, squat très profond, bassin, colonne, hanche 130, 140 et extension) avec puis sans short : écart du squelette 0, des sommets 0, des triangles retournés 0 ; relais S10 → S11.
**Contrôle visuel** : `captures/N14_hanche_profonde_avec_sans_short.png` (100, 115, 130, 140°, squat profond, montée de genou avec lombaires ; 4 lignes).
**Reste pour la hanche (non terminée).** Extension (aucun dessin), adducteurs (vues où ils se voient), mouvements combinés à valider, transition 100-115° encore un peu confuse (les deux dessins se mélangent), rythme lombo-pelvien dans les animations, short qui se plie encore comme la peau (étape suivante).

### N.15 Short indépendant : textile dans son propre calque (Kenny, 15/12 14h22, point 4) — implémenté, testé, VALIDÉ comme base de travail (Kenny, 15/12 16h34)
**Architecture.** Chaque tenue a maintenant SES positions de sommets (`ch.equipMeshes[].out`, une par maillage du corps couvert : proche et éloigné). Elle part de la peau déformée, puis applique ses déformateurs, déclarés dans `VIEW.equipment[].textile` (liste ordonnée, types génériques dans `src/textile.js`, aucun code propre à un vêtement). Le rendu envoie ces positions dans des tampons séparés. Rien n'est écrit dans les maillages du corps ni dans le squelette.
| Demande de Kenny | Paramètre | État | Valeur du short actuel |
|---|---|---|---|
| Élasticité | `suivi.elasticite` (part du relief des correctifs anatomiques épousée par le tissu) | implémenté | 1 (moulant) |
| Ceinture | `ceinture` : bande tenue rigidement par un os, `rigidite`, `sauf` (os exclus : pli de l'aine) | implémenté | bassin, rigidité 0,45 |
| Ourlets | `ourlet` : bande rigide sur le membre + `remontee` (px par degré de flexion, seuil, plafond) | implémenté | 0,2 px/° au-delà de 20°, plafond 22 px |
| Compression | `ampleur.px` (positif = ample, négatif = compressif) | implémenté | +3 px |
| Chevauchements | ordre de dessin par `attaches` ; champ `chevauchements` déclaré | ordre implémenté, champ seulement spécifié | cuisse par-dessus le bassin |
| Plis | dessins de plis par pose, domaine « vetement », même schéma que les correctifs anatomiques | SPÉCIFIÉ seulement (demande un dessin du short fléchi) | aucun |
Pantalon, short ample, armure : même mécanisme (une entrée dans `VIEW.equipment`, sa texture, ses déformateurs), sans toucher aux animations. Ce qui manque pour un vêtement ample ou long : un maillage propre (`maillagePropre`, spécifié), sinon le tissu ne peut pas s'écarter beaucoup du corps.
**Deux défauts trouvés au contrôle visuel, traités.**
- Élasticité à 0,4 : de fines fentes laissaient voir la cuisse à travers le short. Cause : tant que la tenue partage la topologie du corps, la cuisse (dessinée après le tissu du bassin) dépasse dès que le tissu ne suit plus exactement la peau. Valeur ramenée à 1 pour ce short ; le paramètre reste disponible pour une tenue à maillage propre.
- Ceinture rigide : un petit fragment dépassait devant, au pli de l'aine, à 90°. Les sommets entraînés par la cuisse sont exclus de la bande (`sauf`), rigidité ramenée de 0,8 à 0,45.
**Mesures.** 34/34 unitaires, dont 3 nouveaux : textile actif ou coupé sur 64 poses (5 animations, extension, 45, 90, 130° avec lombaires) : écart du squelette et des 4 maillages du corps 0 ; textile coupé, la tenue suit exactement la peau ; loi de l'ourlet vérifiée (0 px à 20°, 14 px à 90°, 22 px à 140°) ; au repos le tissu s'écarte de 3,0 px au plus. `correctives_check`, `flip_sweep` : inchangés. Coût : non mesurable ici (calcul complet de la peau 1,2 à 1,8 ms médian sur PC avec ou sans textile, bruit de ±0,3 ms) ; à mesurer sur le Samsung S25.
**Contrôle visuel** : `captures/N15_short_textile_1.png` (repos, 45, 90, 130°, extension) et `N15_short_textile_2.png` (lombaires 40°, squat profond, fente, coup de pied), avant / après (`tests/textile_board.cjs` ; bascule `__lab.setTextile`).
**Limites honnêtes.**
- L'effet reste discret : l'ourlet remonte sur la cuisse en flexion et la ceinture reste plus droite quand le tronc se penche, mais le short garde la forme de la peau ailleurs. Il n'y a encore AUCUN pli dessiné : à 90° et au-delà, le tissu est lisse et « en tube ».
- Lombaires à 40° : un léger décrochement de la ceinture dans le dos (la bande reste avec le bassin pendant que le dos avance).
- Extension : pas de remontée ni de tension dessinée à l'arrière.
- Jambe éloignée : même textile, mais sur le membre provisoire.
- Non fait : plis dessinés, maillage propre, chaînes secondaires, second short (prévu après validation de celui-ci).

### N.16 Plis du short à 90° (correctif graphique de VÊTEMENT), ceinture souple, familles de tenues (Kenny, 15/12 16h34) — implémenté, testé, VALIDÉ comme démonstration de prototype (Kenny, 15/12 17h14)
**Demande.** Plis dessinés uniquement dans le calque du vêtement, transition repos → flexion profonde, pas de tube rigide ; corriger le décrochement de la ceinture tronc penché à 40° ; aucun sommet du corps, pivot, longueur, trajectoire ni animation modifié ; prévoir quatre familles de tenues (compatibilité seulement).

**Correctif `short_plis_V01` (domaine « vetement »).**
- Dessin : rendu du rig hanche à 90° avec le short (`R13_short_hanche90.png`), short repeint par ChatGPT dans le projet Quest (registre, entrée 11), un seul essai. Recalage : translation 0 px, IoU des silhouettes 0,961. Contrôle de la charte : noir mat, aucun logo ni motif, encrage manga.
- Ressource : `plis_V01.webp` = le short dessiné seul (transparent ailleurs), `plis_V01.json` = pour chaque sommet de la TENUE, l'endroit où le tissu se trouvait dans la pose du dessin (`tools/build_garment_corrective.mjs`). Aucune géométrie : texture seule.
- Alignement de matière : l'ourlet dessiné était jusqu'à 23 px plus court que celui du short du rig, ce qui donnait deux ourlets superposés pendant la transition. Le dessin est étiré ligne par ligne pour poser son ourlet sur celui du rig (script `construire_plis_V01.py` archivé avec les sources).
- Moteur : `region.equipement` désigne la tenue ; la ressource est portée par le maillage PROPRE à la tenue (`ch.equipMeshes`), jamais par un maillage du corps. Un correctif de domaine « vetement » sans tenue, ou un correctif d'un autre domaine posé sur une tenue, est refusé au chargement.
- Courbe : 0 à 20°, 1 de 80 à 160° (pilote : cuisse par rapport au bassin).

**Ceinture souple.** Nouveau paramètre du déformateur `ceinture` : `pilote`, `souple_des`, `souple_a` (ici t12 par rapport au bassin, de 8 à 28°). La bande tenue par le bassin rend la main au tissu quand le tronc se penche. Lombaires à 40° : écart moyen bande / peau 16,7 px → 0,0 px.

**Familles de tenues (compatibilité, `FAMILLES` dans `textile.js`).** moulant (implémentée : suit le corps, plis dessinés), ample (maillage et poids propres), rigide (armures : pièces indéformables attachées à un os), flottant (chaînes secondaires). Chaque tenue déclare sa `famille`. Seule « moulant » existe ; les trois autres sont DÉCLARÉES, pas développées. Le short moulant n'est pas la réponse définitive aux traversées : la réponse est le maillage propre de la famille « ample », à faire avec le second short.

**Tests.** 37 unitaires (3 nouveaux) : plis actifs / coupés sur 64 poses → écart squelette, corps ET tissu 0, influence 0 au repos et 1 à 90°, ressource absente des maillages du corps ; ceinture souple ; familles. `correctives_check` : tous les critères respectés (course 0, coup de pied 95 → 42, inchangés). Planche `captures/N16_short_plis_avant_apres.png` (`tests/garment_board.cjs`) : repos, 30, 45, 60, 90, 130°, lombaires 40°, squat, fente, coup de pied.

**Défauts connus (non masqués).**
- Un seul dessin (90°) : à 130° les plis du dessin de 90° sont réutilisés et déformés avec le tissu ; pas de dessin propre à la flexion profonde ni à l'extension.
- De 20 à 80° c'est un fondu entre le short lisse et le short plissé : les plis apparaissent en transparence, ils ne « naissent » pas.
- Le short dessiné est un peu plus mat et plus gris que le short de base : léger changement de teinte pendant la transition.
- Jambe éloignée : le même dessin sert au membre provisoire.
- Non relancés après ce changement (aucune donnée du corps n'est touchée, prouvé par le test d'écart 0) : `flip_sweep`, classeur de défauts, continuité, CPU. Non mesuré sur le Samsung S25.

### N.17 Second short expérimental (famille « ample », maillage et poids propres), changement de tenue en pleine animation (Kenny, 15/12 16h34) — implémenté, testé, VALIDÉ comme démonstration de prototype (Kenny, 15/12 17h14), pas comme qualité commerciale
**Demande.** Un second short plus ample, plus long, d'une autre couleur, à la silhouette distincte, avec son maillage si nécessaire ; mêmes animations, squelette et animations intouchés ; vérifier traversées, plis, contacts, occlusions, performances ; planche corps seul / short original / second short ; changement de tenue pendant une animation sans la redémarrer ; mesures sur le Samsung S25.

**Ressource (expérimentale, pas de production).** `equip_short_ample.webp` : short de sport ample rouge foncé, ourlet juste au-dessus du genou, dessiné par ChatGPT dans le projet Quest (registre, entrée 12) sur le rendu du rig au repos (`R14_repos_short.png`), un seul essai. Recalage : 1 px, IoU hors short 0,981. Charte : uni, aucun logo ni motif. Identifiant `bas_short_rouge_ample_exp`.

**Moteur.** `maillagePropre` est maintenant lu (`character.js`) : la tenue a SA silhouette, SA grille (2 233 sommets, 4 216 triangles) et SES poids, calculés à ses propres sommets par les mêmes champs de poids que le corps. C'est un seul tissu continu du bassin au genou, dessiné après la cuisse (et une seconde fois, assombri, derrière le tronc pour la jambe éloignée). Ces maillages sont dans `ch.garmentMeshes`, jamais dans `ch.meshes` (anatomie : toujours 4 maillages, 7 couches). Une tenue à maillage propre non portée n'est ni skinnée ni déformée. Mêmes déformateurs textiles que le short de base (ceinture souple, ourlet). Labo : sélecteur « Tenue » (corps seul, short de base, second short), utilisable pendant la lecture.

**Tests (41 unitaires, 4 nouveaux).**
- Second short porté sur 80 images des 5 animations : écart du squelette et du corps avec un personnage qui n'a pas cette tenue = 0.
- 5 changements de tenue pendant la course (48 images, 2 cycles), sans redémarrage : écart 0, une seule tenue par emplacement. Dans le navigateur (squat en lecture, 4 changements par le sélecteur) : le temps de l'animation continue (0,45 → 0,95 → 1,45 → 1,95 → 2,40 s), aucune erreur.
- Traversées (sommets du corps couverts au repos qui le restent, correctifs actifs) : squat 96,6 %, charnière 97,0 %, mollets 100 %, course 97,6 %, coup de pied 97,3 %. Les 2 à 3 % restants sont au bord du pli de l'aine ; rien de visible sur la planche.
- `correctives_check` : tous les critères respectés.
- Coût CPU sur PC (Node, médiane, course) : 1,37 ms sans, 1,80 ms second short porté, soit environ +0,3 à 0,4 ms ; mesure bruitée (±0,2 ms). GPU non mesuré.
- Planche `captures/N17_tenues_corps_short_second_short.png` (`tests/outfit_board.cjs`) : repos, squat, fente, course (2 instants), coup de pied × corps seul, short de base, second short.

**Défauts connus (non masqués).**
- Les plis du second short sont ceux du dessin au repos : en flexion ils se courbent avec le tissu (bandes sombres très marquées), aucun pli propre à la pose.
- Le tissu plie à la hanche comme la peau (mêmes champs de poids) : il ne « tombe » pas, pas de gravité ni de mouvement secondaire (c'est la famille « flottant », non développée).
- Encoche à la ceinture, devant, en squat et en coup de pied (pli de l'aine).
- L'ourlet dessiné a une ouverture (la jambe en sort) : au repos c'est juste, en mouvement l'ouverture suit la cuisse sans s'adapter.
- Le correctif de plis `short_plis_V01` n'appartient qu'au short de base ; le second short n'en a pas.
- Jambe éloignée : même dessin, assombri, sur le membre provisoire.
- Une seule morphologie (P00), une seule vue.

**Erreur trouvée et corrigée (labo en ligne).** `tools/bundle.mjs` n'intégrait pas `textile.js` : la version autonome publiée depuis §N.15 (versions 1797348487 et 1797349700) ne démarrait pas (« __m.textile is undefined »), alors que les planches, faites sur le serveur local, étaient justes. Corrigé, et la version autonome est désormais contrôlée dans un navigateur avant publication (liste des tenues lue, aucune erreur).

**Protocole Samsung Galaxy S25 (à faire par Kenny, 5 minutes).** Ouvrir le labo dans Chrome sur le téléphone, écran à 120 Hz, batterie au-dessus de 50 %, pas en charge. Animation « Course ». Pour chacune des trois tenues (corps seul, short de base, second short), avec 1 puis 4 personnages : laisser tourner 60 secondes et noter les images par seconde et le temps CPU affichés. Changer de tenue 5 fois pendant la course et noter tout à-coup. À la fin, noter si le téléphone a chauffé. Résultats attendus dans ce paragraphe ; rien n'est mesuré à ce jour.

### N.18 Textile mis en attente, feuille de route de la personnalisation, contrôle du labo, mesure des tenues (Kenny, 15/12 17h14)
**Validé par Kenny (prototype seulement).** Indépendance du corps et des vêtements, maillages textiles distincts, correctifs de plis indépendants, changement de vêtement pendant une animation, conservation du squelette et des trajectoires, architecture extensible des équipements.

**Développement textile EN ATTENTE.** Ne plus perfectionner le short rouge, aucune production de vêtement. Défauts restants, à reprendre dans la feuille de route de la personnalisation (rien n'est corrigé) :
1. Plis trop rigides : un seul dessin par tenue (90° pour le short noir, repos pour le rouge), fondu entre deux états, aucun pli propre à la pose.
2. Déformation excessive des bandes du tissu : les plis dessinés se courbent et s'étirent avec le maillage en flexion.
3. Pas de gravité ni de mouvements secondaires : le tissu plie comme la peau (famille « flottant » et chaînes secondaires non développées).
4. Ceinture : encoche devant en squat et en coup de pied sur le short rouge ; ceinture souple réglée sur une seule pose (lombaires 40°).
5. Traversées : 2 à 3 % des sommets du corps sortent du tissu rouge au pli de l'aine ; le short noir évite le problème en épousant le corps (élasticité 1), ce qui n'est pas une solution définitive ; aucun masque d'occlusion.
6. Compatibilité morphologique non démontrée : une seule morphologie (P00), un seul sexe, une seule vue ; aucune règle d'adaptation aux 22 corps.
Suite prévue quand le chantier rouvrira : plis par pose (plusieurs dessins ou plis procéduraux), poids propres découplés de la peau pour les tenues amples, masques d'occlusion, chaînes secondaires, règles de compatibilité, manifeste des ressources. Tout cela est SPÉCIFIÉ seulement.

**Règle de modularité (permanente).** Les corrections anatomiques restent indépendantes des vêtements, coiffures, couleurs, étoiles et accessoires. Les tests de non-régression de la personnalisation (tenue portée ou retirée, textile, plis, second short, changement en pleine animation, domaines) restent dans `tests/unit.mjs` et doivent passer après chaque modification anatomique. Un équipement s'ajoute par des données (`VIEW.equipment`), sans toucher au noyau anatomique.

**Contrôle du labo avant publication (obligatoire).** `node tools/bundle.mjs && node tools/check_standalone.cjs` : le fichier autonome est servi seul, ouvert dans un navigateur ; échec si le labo ne démarre pas, s'il y a une erreur, une requête externe, une tenue déclarée non chargée ou absente du menu, un correctif ou une texture manquants.

**Mesure des tenues (préparée, NON faite sur le S25).** Bouton « Lancer la mesure » du labo : course, corps seul / short noir / short rouge, 1 puis 4 personnages, 2 s de mise en route puis 5 s mesurées par cas (45 s en tout). Résultat en texte à copier : images par seconde, temps entre images (médiane, p95, p99, pire), temps CPU (médiane, p95), mémoire JS (si le navigateur la donne), mémoire GPU estimée, pertes de contexte. Vérifié sur PC en rendu logiciel (chiffres non représentatifs). Limites : pas de temps GPU, pas de température ni de consommation.

### N.19 Hanche en extension : correctif anatomique local S13 (Kenny, 15/12 17h14) — implémenté, testé, NON validé
**Diagnostic avant dessin.** De 0 à −40° : 0 triangle retourné, étirement max 1,56. Le défaut n'est pas dans le maillage mais dans la forme : le fessier reste une bosse posée sur le bassin, avec une marche dessous, et l'arrière de la cuisse démarre brutalement. C'est donc un défaut de dessin de pose, traité par un correctif local.

**Dessin S13.** Base = rendu du rig, corps sans short, hanche à −25°, tronc et cuisse seuls (`R15_hanche_extension25_sans_short.png`). Retouche dans le projet Quest de ChatGPT, même conversation que S10 et S11 (registre, entrée 13), un seul essai. Recalage : translation nulle ; IoU hors disque 0,945, dans le disque de 160 px 0,946. Composé dans un disque de 160 px autour de la hanche (fondu jusqu'à 185 px). Sobriété respectée. Fichiers : `rig_S13_hanche_extension/`.

**Intégration (méthode locale, pivots et longueurs inchangés).** `hanche_S13`, domaine « anatomie », dessinée sans tenue : région 100 à 160 px, DELTA_MAX 20, lissage 18 (déplacement max 6,45 px). Influence 0 à −5°, 1 à partir de −22°. Nouveau dans le schéma : `pilote.signe` garde le sens de l'angle (flexion positive, extension négative) ; sans lui le pilote relatif reste une valeur absolue, donc rien ne change pour les autres correctifs. Réglage essayé et ÉCARTÉ : DELTA_MAX 24, lissage 5 (3 à 5 retournés ajoutés, étirement 4,4).

**Mesures.** 42/42 unitaires (1 nouveau : influence 1 à −25°, 0,21 à −10°, 0 au repos et en flexion ; S10 et S11 à 0 en extension). `correctives_check` : tous les critères respectés ; S13 : 0 retourné ajouté, saut 0,57 px/°, rien hors région ; course 0 (exigé), squat 114, coup de pied 42, inchangés. `flip_sweep` : aucune régression. Étirement max à −20° : 1,28 → 1,62. Tests de la personnalisation (tenues, textile, plis, second short, changement en pleine animation) : tous passent.

**Planches.** `captures/N19_hanche_extension_gros_plan.png` (avant / après à −25°, taille réelle) et `captures/N19_hanche_extension_avec_sans_short.png` (extension 10, 20, 30, avec genou fléchi, avec antéversion, avec lombaires en extension ; avec et sans short).

**Défauts connus (non masqués).**
- Petite encoche blanche à l'arrière, sous le fessier, et contour noir plus fin sur le fessier : le dessin dépasse un peu du maillage à cet endroit.
- Un seul dessin (−25°) : à −10° c'est un fondu à 21 %.
- Avec le short, l'effet est presque invisible (le short couvre la zone) ; le short n'a ni remontée ni tension dessinée à l'arrière en extension (chantier textile en attente).
- Seule la jambe proche est traitée ; en course et en fente c'est surtout la jambe éloignée (membre provisoire) qui part en extension.
- Extension combinée avec la bascule du bassin et les lombaires : rendue sur la planche, pas de correctif propre. Rythme lombo-pelvien des animations non revu.
- Non mesuré sur le Samsung S25.

### N.20 Colonne lombaire et thoracique : DIAGNOSTIC seul (Kenny, 15/12 17h14) — mesuré, rien de corrigé
**Mesures (corps sans tenue, correctifs actifs).**
- Flexion lombaire : 0 triangle retourné jusqu'à 30°, puis 33 à 40°, 118 à 50°, 192 à 60° (tous dans le pli du ventre). Écrasement du ventre : 0,39 à 20°, 0,09 à 30°, 0,004 à 40°.
- Flexion thoracique : 0 retourné jusqu'à 40°, 10 à 50°, 38 à 60°.
- Extension lombaire et thoracique jusqu'à −30° : 0 retourné ; étirement du ventre 1,94 (lombaires −30°) et 1,72 (thoraciques −30°).
- Combinés : lombaires 45 + thoraciques 40 : 83 retournés ; lombaires 40 + thoraciques 30 + hanche 90 : 152 (93 à la colonne, 59 à la hanche).
- Planche `captures/N20_colonne_diagnostic.png` : lombaires 20 et 40, thoraciques 40, enroulement complet, extension 25, extension lombaires 30 + thoraciques 20.

**Ce que l'on voit.** Les courbes du dos sont régulières. Défauts : une encoche au pli du ventre à partir de 40° de flexion lombaire ; abdominaux écrasés sans pli dessiné dans l'enroulement complet ; angle vif dans le creux des reins à l'extension maximale combinée ; ventre étiré sans relief en extension.

**Cause (moteur, pas dessin).** Les pivots des vertèbres sont près du dos, le ventre est à 100 à 160 px devant : 40° de flexion demandent au ventre de raccourcir d'environ 100 px sur 130 px de hauteur, il se replie donc sur lui-même. Deux essais rapides sans effet, annulés : élargir la demi-largeur prise en compte autour des coupes (aucun changement) ; rendre les coupes de la colonne dynamiques comme celles des membres (33 → 30 retournés à 40°, 192 → 170 à 60°, pas assez pour le justifier). Constat au passage : les coupes de la colonne ne sont pas dans la liste des coupes dynamiques (pli intérieur assoupli), contrairement à celles des membres ; ce n'est pas la cause principale.

**Méthode proposée (non commencée).** (1) Correctif générique de compression le long d'une chaîne : le ventre cède vers l'avant au lieu de se replier, même principe que la compression cuisse / ventre de la hanche, sans logique propre à la colonne ; critère : 0 retourné jusqu'à 50° de flexion lombaire, course et squat inchangés. (2) Ensuite seulement, un dessin du tronc enroulé (plis des abdominaux) et un dessin du tronc en extension, en correctifs locaux. (3) Rythme lombo-pelvien des animations.

### N.21 Colonne : le ventre se comprime au lieu de se replier (zone souple évasée, poids télescopiques, 12 influences) — implémenté, testé, NON validé
**Cause exacte (trouvée après les deux essais sans effet de N.20).** La zone souple d'une vertèbre fait ±23 px le long de la colonne, à toute distance de l'axe. Au niveau du ventre (100 à 160 px des pivots), 40° répartis sur 130 px de lombaires dépassent ce que la surface peut absorber : elle se replie. Élargir la zone seule AGGRAVAIT (37 retournés dès 30°), pour deux raisons découvertes en lisant les poids d'un sommet du ventre : la formule de chaîne en produit suppose des zones qui ne se recouvrent pas, et chaque sommet ne gardait que ses 4 plus fortes influences (les autres étaient coupées, d'où des sauts de poids).

**Correction (moteur, générique, données dans `VIEW.colonne`).**
- `evasement` 0,8, `evasementCote` −1 : le rayon de la zone souple d'une coupe vaut au moins 0,8 × la distance latérale à l'axe, côté ventre seulement (`skin.js`, option `evase` d'une coupe, statique : aucun recalcul par image).
- `telescopique` : poids de la chaîne = différence de transitions voisines rendues monotones, partition de l'unité exacte ; identique à l'ancienne formule quand les zones ne se recouvrent pas.
- `influences` 12 pour les maillages pesés par la chaîne du tronc (corps et tenues à maillage propre) ; bras inchangés (4).
- Pivots, longueurs, animations, correctifs dessinés : inchangés. Sans flexion de la colonne, l'écart de position avec l'ancien moteur est de 0,009 px (arrondi).

**Mesures (avant → après).** Flexion lombaire 40° : 33 → 0 ; 50° : 118 → 0 ; 60° : 192 → 69. Flexion thoracique 50° : 10 → 0 ; 60° : 38 → 0. Enroulement 45 + 40 : 83 → 0. Lombaires 40 + thoraciques 30 + hanche 90 : 152 → 79. Animations : course 0 → 0 (exigé), charnière 0, mollets 0, coup de pied 42 → 42 ; **squat 114 → 119 (5 de plus, cachés dans le pli de la hanche)**. `flip_sweep` : aucune régression ; anomalies « rigides » 83 → 34, « pivot » 496 → 104 ; chevauchement de l'épaule 0,892 → 0,881. 43/43 unitaires (1 nouveau), `correctives_check` conforme, tests de la personnalisation verts. CPU sur PC : environ +0,3 ms par image (1,24 → 1,55 ms au minimum mesuré, mesure bruitée), dû aux 12 influences.

**Réglages essayés et écartés.** Évasement 0,5 (67 retournés à 50°) ; 1,2 (retournés en flexion thoracique) ; plafonds de 80 et 100 px (25 et 2 retournés à 50°) ; 8 influences (insuffisant en thoracique) ; 10 influences (1 retourné).

**Planche.** `captures/N21_colonne_avant_apres.png` : l'encoche du ventre à 40° disparaît, l'enroulement est plus régulier ; l'extension ne change pas.

**Défauts connus (non masqués).**
- Aucun pli dessiné des abdominaux : le ventre se comprime en restant lisse.
- Extension : angle vif dans le creux des reins à l'extension maximale combinée, ventre étiré sans relief (inchangé).
- 69 retournés restent à 60° de flexion lombaire, 79 dans la pose combinée avec la hanche à 90°.
- Squat : 5 retournés cachés de plus.
- Rythme lombo-pelvien des animations non revu. Non mesuré sur le Samsung S25.

### N.5 Limites honnêtes
- Épaule 120-170° : traitée par S03b (N.6) ; vers 135° on est à mi-chemin entre deux dessins (zone la moins nette).
- Transition 45→75° : fondu entre deux dessins différents → légers doubles traits de muscles pendant ~30° (correction propre : une ressource intermédiaire, ou une transition plus courte).
- Petites encoches sombres sous l'aisselle à 90-120° (correspondance imparfaite au bord du maillage).
- Le genou garde un aspect lisse et tubulaire à 120-140° : il manque la rotule et le creux poplité (correctifs dessinés à prévoir).
- Mesures sur PC (Node, SwiftShader) : non représentatives du Samsung.

### N.22 Cervicales et nuque : la nuque se comprime au lieu de se replier (coupes cervicales évasées) — implémenté, testé, NON validé
**Diagnostic.** La flexion du cou était déjà propre (0 retourné jusqu'à 45°), mais l'extension de la tête repliait la nuque : tête −15° : 14 retournés, −25° : 39, cervicales −45° + tête −10° : 24 ; et la tête fléchie à +25° étirait la peau de 4,35. Lecture des poids des sommets fautifs : l'occiput (à 85 px du pivot de la tête) est entièrement au crâne, la peau juste dessous entièrement à C2, avec une transition de 11 px seulement. Les coupes des cervicales, inclinées comme le cou, montent derrière le crâne ; c'est donc elles, et non la coupe tête-cou, qui fixent la transition à la nuque. Même cause que la colonne (N.21) : zone souple trop étroite loin de l'axe.

**Correction (moteur, données dans `VIEW.colonne.nuque`).** `nuque: { evasement: 0.8, vertebres: 7 }` : les 7 coupes cervicales sont évasées des DEUX côtés (nuque et gorge), 0,8 × la distance latérale. La coupe tête-cou n'est PAS évasée : essayée (option `evase` d'une coupe nommée, laissée disponible dans `character.js`), elle assouplissait le nez (poids du crâne 0,99 → 0,74) pour ne corriger que la tête à +40°, au-delà de la borne de 25°. Pivots, longueurs, animations, correctifs : inchangés.

**Mesures (avant → après).** Tête −15° : 14 → 0 ; −25° : 39 → 0 ; cervicales −45° + tête −10° : 24 → 0 ; cervicales ±45° : 0 → 0 ; étirement tête +25° : 4,35 → 1,48 ; cervicales 45° + tête 15° : étirement 4,0 → 1,9. Poids du crâne à l'œil, au nez et à la bouche : inchangés (0,000). Poses sans rotation du cou : écart 0,000 px. Course, squat, coup de pied : aucun retourné ajouté. Hors bornes (non corrigé) : tête +40° : 16, cervicales −60° + tête −20° : 2.

**Réglages essayés et écartés.** Évasement d'un seul côté (28 retournés en flexion forte) ; 0,5 (47 à −40°) ; plafond de 40 px (31 à −40°) ; 3 vertèbres seulement (équivalent dans les bornes, mais moins régulier) ; coupe tête-cou évasée (visage assoupli, voir ci-dessus).

**Tests.** 44 unitaires (nouveau : « nuque évasée ») ; `correctives_check` : tous les critères respectés ; `flip_sweep` : aucune régression (cou −50 à 50° : 0).

**Planche.** `captures/N22_nuque_avant_apres.png` : en extension, l'angle vif sous la mâchoire et le pli de la nuque disparaissent ; en flexion, le cou reste continu.

**Défauts connus (non masqués).**
- Les cheveux de la nuque font partie de la texture du corps : ils s'étirent avec la peau en extension (mèches courbées). Ce sera réglé par la coiffure séparée (feuille de route de la personnalisation), pas ici.
- La mâchoire et le menton étaient déjà en partie dans la zone souple tête-cou (poids du crâne 0,3 à 0,6) : le menton s'écrase un peu tête fléchie. Inchangé par cette correction.
- Aucun dessin : pas de pli de peau à la nuque en extension, pas de relief du sterno-cléido-mastoïdien qui se tend, pas de double menton en flexion.
- Rotation de la tête (« non ») et inclinaison latérale : impossibles en profil 2D sans autres dessins de tête ; non traitées.
- Regard, paupières, mâchoire : spécifiés seulement.

### N.23 Validation de Kenny (15/12 17h53) et vérifications de la colonne et des cervicales — testé
**Statut.** Extension de la hanche (N.19), colonne (N.21) et cervicales (N.22) : validées par Kenny « comme bases de travail du prototype », pas définitivement.

**Hanche : problèmes connus conservés (aucune ressource régénérée).** Contours irréguliers autour du fessier en extension (petite encoche sous le fessier, trait plus fin que le reste du corps) ; transitions musculaires fessier / ischio-jambiers et haut du quadriceps encore approximatives entre les dessins (repos, 90°, 130°, −25°) ; transition 100 à 115° ; adducteurs non traités ; 119 retournés cachés dans le pli en squat profond.

**Trois niveaux d'amplitude (à ne pas confondre).**
| Niveau | Définition utilisée | Valeurs testées (lombaire / thoracique / cervicale / tête) |
|---|---|---|
| Normale | À l'intérieur des amplitudes publiées (flexion + extension cumulées : lombaire 74°, thoracique 76°, cervicale 111°, tête sur C1 25°) | flexion 30 / 25 / 40 / 15 ; extension 25 / 15 / 40 / 10 |
| En charge | Celles des animations d'exercice du prototype (dos proche du neutre) : squat −6 / 6 / −18 / −6, charnière −4 / 0 / −12 / 0 | **Non sourcé** : aucune valeur publiée de tolérance en charge n'est encore dans la matrice ; à sourcer avant de valider la technique (§62) |
| Extrême | Poses de test du moteur, au-delà de l'usage | flexion 50 / 50 / 50 / 25 ; extension 40 / 30 / 50 / 25 |

**Résultats (`node tests/spine_check.mjs`, nouveau).**
| Point demandé | Résultat | État |
|---|---|---|
| Répartition des rotations entre vertèbres | Chaque vertèbre reçoit exactement sa part publiée (écart 0,000°) ; une région ne fait pas tourner les autres (0,000°) | testé |
| Coordination bassin / thorax | Bascule du bassin de 15° sur place : T12 et tête 0,00°, les lombaires compensent 15,0° | testé ; le rythme lombo-pelvien AUTOMATIQUE (part hanche / part lombaires dans une flexion du tronc) reste spécifié seulement |
| Compression des abdominaux | Normale : 0 retourné, écrasement 0,24 ; en charge : 0, 0,68 ; extrême : 0 au ventre, écrasement 0,02 | testé ; aucun pli dessiné |
| Étirement des muscles du dos | Normale : 1,86 ; en charge : 1,34 ; extrême : 2,27 (flexion), 3,50 (extension, face avant) | testé ; aucun relief dessiné |
| Continuité de la nuque | Tête −25° : 0 retourné ; extrême : 5 retournés sous le menton (flexion 50 + tête 25) | testé |
| Indépendance de la tête | Tête seule : 5 093 sommets sous T1 déplacés de 0,000 px ; cervicales seules : thorax 0,000 px ; lombaires seules : angle tête / C1 inchangé | testé |
| Conservation des étoiles | Les étoiles sont dessinées sur le même maillage avec les mêmes coordonnées de texture que la peau : elles suivent par construction, sans glisser. Elles s'étirent et s'écrasent donc comme la peau (jusqu'à 1,86 en amplitude normale) | contrôle visuel sur la planche ; pas de mesure dédiée |
| Combinés avec bras et jambes | Bras 90 + thoraciques 25 : 0 ; bras et coude 90 + lombaires 30 + cervicales 30 : 0 ; hanche en extension + lombaires en extension : 0 ; **hanche 90 + genou 90 + lombaires 30 : 31 retournés** ; hanche 60 + bras 60 + colonne 20/20/20 : 4 | testé, défaut ci-dessous |

**Défaut trouvé par ces vérifications (non corrigé).** Hanche fléchie ET lombaires fléchies : le bas du ventre (autour de 440,640 au repos) se replie contre la cuisse, 31 retournés à 90° + 30°, alors que chaque mouvement seul en donne 0. Ils sont derrière la cuisse, donc cachés avec la jambe proche, mais ils existent. Cause probable : le contact ventre / cuisse (`contact_hanche`) ne connaît que l'angle de la hanche, pas celui des lombaires. Garde de non-régression posée à 35.

**Planche.** `captures/N23_colonne_niveaux_amplitude.png` (les poses 3 et 6 sont sans appui au sol : elles servent à lire le tronc, pas l'équilibre).

### N.24 Membres éloignés S04 (jambe) et S05 (bras) : ressources, maillages et poids propres — implémenté, testé, NON validé
**Avant.** Les membres éloignés étaient des copies assombries du bras et de la jambe proches (face externe, mêmes étoiles), marquées « provisoires ».

**Ressources (ChatGPT, projet Quest, registre entrée 14).** Deux dessins, un essai chacun : la jambe et le bras vus par leur FACE INTERNE (adducteurs, vaste médial, face interne du genou et du mollet, intérieur de la chaussure ; biceps, pli du coude, fléchisseurs, paume). Base envoyée : le membre proche isolé, rendu par le rig sans short (`R16`, `R17`). Préparation par `tools/prep_far_limb.py` : le DESSIN est recalé sur la silhouette du membre proche (échelle et position ; IoU jambe 0,932, bras 0,873), donc les pivots et les longueurs du squelette ne changent pas ; halo extérieur retiré, traits parasites supprimés. Étoiles séparées en fichiers (`*_stars.png`, `*_ns.png`, archivés), pas encore branchées au rendu.

**Moteur (`VIEW.eloignes`, `character.js`).** Chaque membre éloigné a sa texture (`leg_far`, `arm_far`), son maillage construit sur sa propre silhouette (jambe 3 468 sommets, bras 1 457), ses poids calculés sur les os et les coupes du côté éloigné (fémur, tibia, talus, orteils droits ; scapula, humérus, ulna, main droits), et sa couche de rendu : bras éloigné, puis jambe éloignée, puis tronc et côté proche. La jambe porte un bout arrondi de 40 px au-dessus de la hanche, attaché au bassin, qui reste sous le tronc. `teinte` 0,7 = assombrissement de profondeur (réglage de rendu). Sans les ressources, les copies provisoires reviennent seules. Le short garde son calque du côté éloigné, indépendant. `ch.quality("eloignes")` mesure ces maillages à part : les références historiques du côté proche ne bougent pas.

**Tests (45 unitaires, nouveau : « membres éloignés S04/S05 »).** Os du côté éloigné seulement dans les poids ; côté proche bougé : sommets éloignés déplacés de 0,0000 px ; côté éloigné bougé : corps proche 0,0000 px ; squelette et corps proche identiques avec ou sans ces ressources sur les 5 animations (écart 0,0001 px, dû à l'historique des zones souples) ; retournés des membres éloignés : repos 0, course 0, charnière 0, mollets 0, coup de pied 0, **squat 43** ; au repos, 98 % de la jambe éloignée reste dans l'emprise de la jambe proche. `correctives_check`, `flip_sweep`, `spine_check` : aucune régression.

**Planche.** `captures/N24_membres_eloignes_avant_apres.png` (repos, course ×2, fente, coup de pied de la jambe éloignée, bras devant).

**Défauts connus (non masqués).**
- Aucun correctif dessiné sur les membres éloignés : genou, hanche, coude et épaule éloignés se plient avec le moteur seul (43 retournés à la hanche en squat profond, cachés derrière le corps).
- Le bras dessiné est 8 % plus étroit que le bras proche après recalage (IoU 0,873) : la main, paume visible, n'a pas exactement la forme de la main proche.
- Un seul dessin par membre, un seul essai ; la face interne du genou est moins détaillée que le genou proche.
- Chaussure toujours cuite dans la texture (proche et éloignée) : la séparation chaussure / pied est à faire avec les pieds et les orteils.
- Étoiles : fichiers séparés prêts, rendu encore sur la texture complète (pas de bascule ni de constellation personnalisable sur ces membres).
- Ordre de superposition fixe : un bras éloigné qui passerait DEVANT le tronc (garde de boxe croisée) reste derrière ; l'ordre par pose est spécifié seulement.
- Main et pied éloignés : mêmes blocs figés que du côté proche.

**Matrice d'état.** `RIG_MATRICE_ANATOMIQUE.md` porte maintenant, pour chacun des 236 éléments : spécifié, implémenté, testé, validé visuellement, défauts connus. Aujourd'hui : 46 implémentés au moins en partie, 43 testés, 33 validés comme base de travail, aucun validé définitivement.

### N.25 Ordre de profondeur dépendant de la pose — SPÉCIFIÉ seulement (audit du 15/12 19h10)
**Problème.** L'ordre des couches est fixe : bras éloigné, jambe éloignée, tronc et tête, jambe, pied, cuisse, bras proche. Un bras éloigné qui croise devant le tronc (garde de boxe, croisement des bras), ou une jambe éloignée qui passe devant la jambe proche (coup de pied croisé), reste derrière.

**Système proposé (générique, déclaratif, comme les correctifs).**
- Chaque couche reçoit une PROFONDEUR de base (nombre) au lieu d'un rang fixe ; l'ordre de rendu est le tri de ces profondeurs, refait seulement quand une règle change d'état.
- Règles dans la vue : `{ couche, devant | derriere: autreCouche, pilote: { type, os, signe }, seuil, hysteresis, priorite }`. Mêmes pilotes que les correctifs (angle relatif, position d'une extrémité par rapport à un os, drapeau de pose). Hystérésis pour ne jamais clignoter au seuil.
- Découpe par SEGMENT : un membre est divisé en couches par segment (bras, avant-bras, main ; cuisse, jambe, pied), pour qu'un avant-bras passe devant le tronc pendant que le haut du bras reste derrière. Les segments d'un même maillage gardent leurs sommets communs : aucune fissure.
- Les équipements suivent la couche à laquelle ils sont attachés (`apres`), donc un gant ou une manche change de profondeur avec son segment, sans règle propre.
- Une animation peut imposer un ordre par clé (`ordre: {...}`), prioritaire sur les règles, pour les cas artistiques.
- Transition : bascule franche à l'image où les contours se croisent le moins (pas de fondu, qui montrerait deux membres transparents).

**Limites dites d'avance.** Deux segments qui se traversent réellement (bras enroulé autour du tronc) n'ont pas de solution par tri : il faudrait découper la couche. Le halo extérieur est commun, donc inchangé.

**Tests prévus.** Garde de boxe (deux poings devant le visage), direct du bras éloigné, croisement des bras sur la poitrine, coup de pied de la jambe éloignée devant la jambe proche, squat bras devant, combinés ; critères : aucun clignotement sur un balayage aller-retour autour de chaque seuil, squelette et maillages identiques quel que soit l'ordre (écart 0), tests d'indépendance des vêtements conservés, coût du tri nul quand rien ne change.

**Critères ajoutés (audit du 15/12 19h25 ; spécification approuvée, RIEN n'est implémenté).**
- Règles contradictoires DÉTECTÉES au chargement (A devant B et B devant A actives ensemble) : erreur explicite, départage par `priorite`, jamais d'ordre implicite.
- Ordre DÉTERMINISTE : à pose égale, même ordre, quel que soit le chemin suivi ; les égalités de profondeur sont départagées par l'identifiant de la couche.
- Aucune fissure aux frontières des segments, quel que soit l'ordre (sommets partagés, chevauchement dessiné sous la couche voisine).
- Stabilité dans les transitions et en lecture inversée : une animation jouée à l'envers donne les mêmes ordres aux mêmes instants, hors bande d'hystérésis documentée.
- Compatibilité avec les objets tenus et les équipements (une barre a sa profondeur : derrière les doigts, devant la paume).
- Indépendance du squelette : l'ordre ne modifie ni les os, ni les poids, ni les positions (écart 0 exigé).

**Règle sur les seuils (valable pour tous les tests).** Les anciennes références de régression sont conservées. Tout changement de seuil est justifié et daté ici, avec l'ancien résultat à côté du nouveau. Un seuil révisé n'est pas une correction : le défaut reste dans la liste des défauts connus. Seuils posés ou relâchés le 15/12 : garde « combinés colonne + membres » à 35 retournés (défaut 1 de la synthèse, 31 mesurés, non corrigé) ; écart « avec ou sans membres éloignés » toléré à 0,01 px au lieu de 0 strict (0,0001 mesuré, dû à l'hystérésis des zones souples, pas à une dépendance).

**Place dans le plan.** Après la validation de la spécification des mains (la garde de boxe et la préhension en ont besoin), avant la validation globale.

### N.26 Protocole de mesure sur le Samsung S25 pour la version actuelle — PRÉPARÉ, non exécuté
Aucun chiffre mobile n'existe pour le moteur 0.24. Le 60 i/s relevé plus tôt concernait une version antérieure (sans textile, sans tenues à maillage propre, sans colonne à 12 influences, sans membres éloignés dessinés).

**Sur le téléphone, dans le labo (Chrome, écran allumé, batterie au-dessus de 50 %, pas en charge, mode économie désactivé).**
1. Bouton « Lancer la mesure » : course, 3 tenues (corps seul, short noir, short rouge), **1, 2, 4 et 8 personnages**, environ 1 min 30. Le texte obtenu donne i/s, temps entre images (médiane, p95, p99, pire), temps CPU, mémoire JS, mémoire GPU, pertes de contexte, et la version du moteur.
2. Bouton « Lancer la mesure longue » : course, 4 personnages, tenue en cours, **10 minutes**, un relevé par minute. On y lit la dérive (chauffe : i/s qui baissent ; fuite : mémoire qui monte ; stabilité WebGL : pertes de contexte).
3. Noter à la main : téléphone chaud ou non à la fin, pourcentage de batterie avant et après la mesure longue.
4. Effets graphiques : la mesure se fait avec le rendu complet par défaut (halo, ombre, étoiles, correctifs, textile). Refaire le point 1 une fois avec « correctifs » décoché pour isoler leur coût.

**Lecture.** Cible à 60 i/s : p95 entre images sous 16,7 ms ; à 30 i/s : sous 33,3 ms. Le S25 n'est pas la configuration minimale : un bon résultat ne vaut pas pour un téléphone d'entrée de gamme. Les chiffres PC de ce rapport ne sont pas des chiffres mobiles.

### N.27 S06a, main proche vue par la tranche : première ressource des mains — dessin fait, contrôlé, NON intégré, en attente d'avis
**Avant la génération : références mesurées sur P00 (px du rig).** Longueur de la main 126 (poignet 548,700 → bout du majeur 515,822 ; cohérent avec le rapport main / avant-bras de Winter, 0,108 / 0,146 × 169 px = 125). Poignet → articulations MCP : 54. Largeur de la paume vue de dos : 60. Doigts, de la MCP au bout : majeur 72 (36 + 20 + 16), index et annulaire 64 (32 + 18 + 14), auriculaire 48 (24 + 13 + 11) ; pouce : métacarpien 34, phalanges 24 + 20. Épaisseur du doigt 15 à la base, 11 au bout. **Estimations, non mesurables sur P00 (vue de dos)** : épaisseur de la paume par la tranche 30, du poignet 26. **Non sourcé** : partage entre phalange moyenne et distale (mesuré sur une main P00 relâchée, donc approximatif).
Pivots dans le repère de la main (poignet à l'origine, axe vers le bout des doigts) : MCP à 54, IPP à 90, IPD à 110, bout à 126 ; pouce : CMC à (10, 12 côté paume), puis 34, 24, 20 le long d'un axe incliné de 28° côté paume. Raccord avec l'avant-bras : la ressource déborde de 30 px du rig au-delà du poignet, bout sans liseré. Fichiers : `assets/garcon_profil/S06a_reference.json`, gabarit `R18`, identité `R19` (P00 et agrandissement de sa main).

**Génération (ChatGPT, projet Quest, registre entrée 15).** Deux essais. Essai 1 écarté : main 20 % plus grande que le gabarit, poignet hors du cadre, pouce trop gros. Essai 2 (correction demandée dans la même conversation) : retenu pour contrôle.

**Contrôle de l'essai 2 (image 744 px ; échelle ressource → rig : 0,2104 px du rig par px, soit 1 px du rig = 4,75 px de l'image).**
| Mesure (px du rig) | S06a | Référence P00 | Écart |
|---|---|---|---|
| Longueur de la main | 126 (par construction de l'échelle) | 126 | — |
| Poignet → MCP | 46 | 54 | −15 % |
| Doigt (MCP → bout) | 80 | 72 | +11 % |
| Phalanges proximale / moyenne / distale | 40 / 18 / 22 | 36 / 20 / 16 | distale +35 % |
| Épaisseur du doigt, base → bout | 15 → 10 | 15 → 11 | conforme |
| Épaisseur du poignet | 25 | 26 (estimé) | conforme |
| Épaisseur de la paume (avec la base du pouce) | 36 | 30 (estimé) | +20 % |
| Couleur moyenne de la peau (R, V, B) | 27, 24, 59 | 28, 26, 57 (main de P00) | conforme |

**Compatibilité avec P00.** Identité, teinte, étoiles, encrage et liseré : conformes à l'œil et à la mesure de couleur. Vue : stricte, par la tranche côté pouce, paume vers le bas, pouce séparé de l'index par du blanc, poignet et début d'avant-bras présents. Proportions : le doigt est trop long et la paume trop courte par rapport à P00.

**Difficultés.**
1. ChatGPT ne suit pas le gabarit gris au pixel (IoU 0,31 à l'essai 1) : il sert d'indication, pas de calque. Les proportions doivent donc être CORRIGÉES À LA PRÉPARATION : chaque segment dessiné (paume, phalanges) est remis à la longueur du rig par une mise à l'échelle le long de son axe (au plus 17 % ici), sans toucher au squelette. C'est possible parce que paume et doigts sont des couches séparées.
2. Les plis dessinés des articulations ne tombent pas sur les pivots (jusqu'à 6 px du rig à l'IPD) : même correction par segment.
3. Les trois autres doigts sont presque entièrement cachés par l'index : S06a ne donne que l'index, le pouce et la paume. Les doigts isolés (S06b) restent nécessaires.
4. Le dessus de la main porte des tendons dessinés fixes : ils ne bougeront pas avec les doigts (correctif éventuel plus tard).
5. Le liseré violet entoure aussi le creux entre le pouce et l'index, ce qui est correct ici, mais il devra être retiré aux raccords internes des couches (base des doigts, poignet).
6. Récupération de l'image : 744 px de côté (limite de la capture), soit 4,75 px par px du rig : suffisant.

**Décision attendue.** Garder l'essai 2 comme référence maîtresse en corrigeant les longueurs par segment à la préparation, ou demander un essai 3. S06b n'est pas lancé.

**Planche.** `captures/N27_S06a_main_tranche_controle.png`.


### N.28 S06a corrigé (image entière) et S06b, planche des cinq doigts — dessinés et contrôlés, NON intégrés, en attente d'avis
Demande de Kenny du 15/12 à 21h34 : essai 2 de S06a validé comme ressource graphique de départ, à corriger segment par segment (pas d'essai 3) ; puis planche mesurée des cinq doigts ; présenter original, corrigé, gabarit, doigts, pivots, première reconstruction, écarts, dimensions estimées.

**Erreur de capture reconnue.** Les fichiers 744×744 de S06a (N.27) étaient un RECADRAGE (82 %) de l'image affichée : l'avant-bras au-delà de 34 px du rig après le poignet manquait. Les mesures de N.27 restent justes (mêmes unités). L'essai 2 a été recapturé en entier (911×911, soit 73 % de la résolution native 1254) : `S06a_brut_essai2_entier.png`. Les captures de S06b sont à 88 % du natif (1345×896 pour 1536×1024). **À refaire en résolution native avant toute intégration.**

**S06a corrigé** (`tools/correct_segments.py`, repères `111:111,213:187,300:282,490:453,710:710`, courbe monotone lisse) : poignet → MCP 46 → 54, proximale 40 → 36, moyenne 18 → 20, distale 22 → 16, total 126 inchangé ; échelles par segment 1,168 / 0,900 / 1,092 / 0,745 (locales 0,689 à 1,251). Original et corrigé conservés séparément (`S06a_brut_essai2_entier.png`, `S06a_corrige_entier.png`). Contrôle visuel : pas de cassure aux plis ; l'ongle et les étoiles de la phalange distale sont comprimés (visible de près). Épaisseurs mesurées après correction (px du rig) : distale 10,1, moyenne 11,6, proximale 14,7, poignet 24,8, paume au MCP 24,2. Pouce : distale environ 19, direction environ 35° sous l'axe des doigts ; la correction le long de x l'a raccourci d'environ 10 % en largeur (effet de bord de la méthode, non corrigé).

**S06b** (un seul essai, même conversation ChatGPT que S06a, registre entrée 16 ; joints : S06a corrigé et gabarit `R20_gabarit_doigts.png`). Cinq doigts séparés, identité et couleur conformes. ChatGPT a ajouté à chaque doigt un bulbe à la base (articulation MCP) et a fermé la base par un contour et un liseré : ils sont retirés (liseré) ou cachés sous la paume (contour de base) à la préparation.

Mesures sur le dessin, en px du rig (7,005 px de capture par px du rig), plis lus à ± 0,7 px ; le pivot MCP est posé sur le bulbe dessiné :

| Doigt | Dessiné (prox. / moy. / dist.) | Référence | Échelle appliquée par segment | Épaisseurs après correction (prox. / moy. / dist.) |
|---|---|---|---|---|
| index | 28,0 / 20,3 / 19,7 | 31 / 18 / 14 (ESTIMÉ) | 1,108 / 0,888 / 0,711 | 11,7 / 10,3 / 9,4 |
| majeur | 46,5 / 21,8 / 21,1 | 36 / 20 / 16 (fixé par Kenny) | 0,774 / 0,916 / 0,757 | 13,3 / 11,0 / 10,1 |
| annulaire | 34,0 / 19,0 / 20,3 | 33 / 18 / 15 (ESTIMÉ) | 0,971 / 0,948 / 0,740 | 12,6 / 10,7 / 9,8 |
| auriculaire | 22,8 / 15,4 / 16,6 | 22 / 13 / 10 (ESTIMÉ) | 0,963 / 0,843 / 0,604 | 9,4 / 8,3 / 7,6 |
| pouce | ? / ? / 23,4 | 34 / 24 / 20 (ESTIMÉ) | aucune | 22,3 / 16,0 / 13,1 |

Le pouce n'est PAS corrigé : son pli MCP n'est pas dessiné et sa référence est une estimation ; ses pivots MCP et CMC sont posés aux longueurs estimées. Constat : ChatGPT dessine systématiquement la phalange distale trop longue (31 à 66 %), comme sur S06a.

Fichiers (`sources/.../rig_S06b_doigts/`) : `S06b_brut.png`, cinq `S06b_<doigt>_original.png` et cinq `S06b_<doigt>_corrige.png` (fond transparent, liseré retiré), `S06b_mesures.json` (pivots MCP, IPP, IPD, bout, axe, épaisseurs ; aussi dans `rig/assets/garcon_profil/`), `build_s06b.py`.

**Première reconstruction de la main ouverte** (image fixe, hors rig) : auriculaire, annulaire, majeur, index, puis paume et pouce de S06a par-dessus (la paume recouvre la base des doigts, 6 px du rig au-delà du MCP, bord fondu), liseré violet recalculé autour de l'ensemble seulement (aucun liseré interne). Résultats : silhouette contre S06a corrigé IoU 0,974 ; bout du majeur à 0,0 px ; base des doigts dépassant de la paume : 0 px ; le majeur et l'annulaire dépassent derrière l'index comme attendu.

**Écarts résiduels.**
1. Les doigts de S06b sont plus FINS que le doigt de S06a : 12,0 contre 14,7 à la phalange proximale, 13,3 contre 17,3 près du MCP (19 à 23 %) ; presque égaux au bout (10,1 contre 10,3). Il en résulte une marche visible au raccord paume / doigts. Non corrigé.
2. Phalanges distales comprimées jusqu'à 0,60 (auriculaire) : ongles et étoiles raccourcis.
3. Proximale du majeur comprimée à 0,77.
4. Pouce de S06b non posé dans la reconstruction : MCP non dessiné, métacarpien dessiné dans l'axe (il devra être articulé par le rig) ; sa distale (23,4) diffère de celle de S06a (environ 19).
5. Captures sous la résolution native.

**Estimé ou non sourcé** (aucune de ces valeurs n'est une référence anatomique définitive) : longueurs de l'index, de l'annulaire, de l'auriculaire (rapports au majeur 0,87 / 0,91 / 0,62 mesurés sur P00 vue de dos, main relâchée) et du pouce ; répartition 50 / 28 / 22 % des phalanges ; TOUTES les épaisseurs en tranche ; reculs des MCP vers le poignet (index 2, annulaire 3, auriculaire 7 px du rig, ordre de grandeur anatomique sans source) ; alignement des quatre doigts sur un même axe ; proportions publiées des phalanges toujours non récupérées (Buryanov et Kotiuk 2010).

**Statuts.** S06a : dessiné, corrigé, VALIDÉ comme ressource de départ, non intégré. S06b : dessiné, contrôlé, EN ATTENTE de validation, non intégré. Phalanges : 0 implémentée, 0 testée dans le moteur. Les ressources ne contiennent ni gant, ni accessoire ; couleur de peau et étoiles restent cuites dans le dessin (séparation prévue à la feuille de route). Planche : `captures/N28_S06b_doigts_controle.png`.


### N.29 Main proche : épaisseurs et raccords corrigés, pouce articulé, intégration au moteur — implémenté et testé, en attente d'avis
Demande de Kenny du 15/12 à 21h57 : S06b validé comme base graphique de travail ; corriger épaisseurs et raccords, compléter le pouce, sourcer, intégrer la main proche (méthode commune, contrôleurs), tester, planche et démonstration animée ; pas de S06c ni de pieds avant.

**1. Corrections graphiques** (`tools/prep_hand.py`, paramètres dans `assets/garcon_profil/main/main_reference.json` ; les originaux ne sont pas touchés, les pièces corrigées sont dans `assets/garcon_profil/main/`).
- Épaisseur PROGRESSIVE des quatre doigts autour de leur axe : facteur 1,00 au bout, 1,02 à 11 % de la longueur, 1,08 à 36 %, 1,22 à 64 %, 1,30 à partir de 84 % (rapports mesurés entre le doigt de S06a et les doigts de S06b aux mêmes stations). Longueurs, pivots et extrémités inchangés. Épaisseurs obtenues (proximale / moyenne / distale, px du rig) : index 14,8 / 11,0 / 9,8 ; majeur 16,8 / 12,0 / 10,5 ; annulaire 16,0 / 11,5 / 10,0 ; auriculaire 12,0 / 9,0 / 7,8 (le doigt de S06a : 14,7 / 11,8 / 10,3). La marche au raccord paume / doigts n'est plus visible sur la reconstruction.
- Paume : doigt de S06a retiré (bord fondu 6 px du rig au-delà du MCP), pouce et éminence thénar retirés le long d'une ligne et remplacés par le pouce articulé de S06b ; amorce d'avant-bras fondue sur 20 px.
- Pouce (S06b, non corrigé en longueur) : pivots CMC, MCP, IP ; base fondue dans le poignet. Le pli MCP n'étant pas dessiné, MCP et CMC sont posés aux longueurs ESTIMÉES (34 / 24, distale dessinée 23,4). Défaut : petite encoche floue à la base du pouce, côté poignet.

**2. Références anatomiques : NON obtenues.** L'étude de référence est identifiée (Buryanov et Kotiuk, 2010, Int. J. Morphol. 28(3) : radiographies de 66 adultes), mais sa table chiffrée n'a pas pu être lue (site de la revue fermé aux robots, copies sans la table). Aucune source chiffrée trouvée non plus pour l'épaisseur des doigts ni pour la position relative des MCP. Toutes les dimensions restent donc au statut indiqué dans `main_reference.json` : majeur fixé par Kenny ; index, annulaire, auriculaire, pouce, épaisseurs et reculs des MCP ESTIMÉS. Indice non vérifié, à ne pas prendre pour une source : de mémoire, cette table donnerait un auriculaire d'environ 55 px du rig (référence actuelle 45, dessin de S06b 54,8) et un annulaire d'environ 69 (référence 66). À trancher quand la table sera sous les yeux ; tout est paramétré, la correction se relance en une commande.

**3. Constat d'orientation (important).** Le personnage regarde vers la gauche et montre son côté gauche. Pour sa main gauche (proche), la tranche CÔTÉ POUCE n'est visible que paume vers l'avant ou vers le haut (supination : curl, prise par-dessous). En POMPE, paume au sol, la main proche se présente par le côté de l'AURICULAIRE, pouce caché derrière ; c'est la main ÉLOIGNÉE qui montre le côté du pouce. S06a et S06b servent donc tels quels à la main proche en supination et à la future main éloignée ; la pompe de la main proche demande la représentation « tranche côté auriculaire » (mêmes os, mêmes doigts, ordre des couches inversé, bord de paume sans pouce), qui n'a pas de dessin. Une composition provisoire existe (`view.main.cote = "auriculaire"`, testée numériquement, non montrée). La spécification de RIG_SPRITES §E bis est corrigée sur ce point.

**4. Intégration** (`src/hand.js`, `src/rig.js`, `src/character.js`, données générées `src/main_garcon_profil.js`).
- 15 os ajoutés à la main proche (identifiants de la matrice : `index|middle|ring|little_prox|mid|dist_l`, `thumb_mc|prox|dist_l`), 57 os de déformation au total. Les métacarpiens 2 à 5 restent dans le squelette logique.
- UNE méthode pour les cinq doigts : chaîne [main, os 1, os 2, os 3], trois coupes de zone souple (rayon 6 px au MCP, 4 px aux IP, élargissement dynamique du pli comme pour le genou), un maillage, une texture, des poids et une couche par doigt. 6 pièces (paume + 5), 4 474 sommets, 8 088 triangles, pas de 1,5 px.
- Représentations : `main_l.vue = "dos"` (main de P00, figée) ou `"tranche"`. Le bras de P00 est partagé en deux couches du même maillage (aucune fissure). Pièces non affichées : ni skinnées ni dessinées. Sans les textures de la main, rien ne change.
- Poignet : `hand_l.flex` (flexion palmaire +, extension −) dans le plan de la tranche, en plus de `hand_l.dev` (vue de dos).
- Contrôleurs (`pose.ctl.main_l`) : `fermeture` (collective), `doigts.index|middle|ring|little` (un doigt), `pouce.flex`, `pouce.abduction`, `pouce.opposition` (logique seulement), `poignet`, `coord` (degrés à la fermeture complète : MCP 90, IPP 100, IPD 67, pouce 50 / 80 ; configurable), `auto: false` (automatismes coupés : chaque articulation se règle seule par `os.flex`).
- Limites : flexions AAOS de la matrice (MCP 90, IPP 100, IPD 90, pouce 50 / 80, abduction 70, poignet 80 / 70) ; extensions (MCP 45, IPD 10, IP du pouce 20) citées de mémoire, À VÉRIFIER. Signalées, jamais corrigées en silence. Le couplage IPD = 2/3 IPP est une valeur de modèle, pas une mesure.
- Plan de la vue : flexion et extension des doigts et du poignet, abduction palmaire du pouce, flexion du pouce. HORS du plan, NON résolus : écartement des doigts, opposition et abduction radiale du pouce, pronation et supination (autre représentation nécessaire).
- Raccord avec l'avant-bras : P00 montre l'avant-bras par sa face large (68 px au poignet, axe décalé de 13 px) alors que la main vue par la tranche fait 25 px. Faute de dessin, le bas de l'avant-bras de P00 est resserré progressivement vers l'axe de la main (`view.main.pince` : sur 110 px, facteur 0,40 au poignet), en vue par la tranche seulement. PROVISOIRE : texture et étoiles comprimées, forme en cône.
- Accessoires : gants, protections et bracelets pourront être des équipements portés par ces mêmes os ; rien dans la main ne dépend d'eux. Peau et étoiles sont encore cuites dans les dessins.

**5. Tests** (`node tests/hand_check.mjs`, 17 critères ; `unit.mjs` 46).
| Contrôle | Résultat |
|---|---|
| Main ouverte | écart au dessin 0,0000 px, 0 triangle retourné |
| Flexion de chaque doigt seul (90 / 100 / 67°) | autres pièces 0,0000 px ; 0 retourné ; étirement max 2,9 à 3,4, compression min 0,15 |
| Fermeture progressive 0 → 100 % | 0 retourné à chaque palier ; saut max d'un sommet 3,89 px par pas de 2 % |
| Extension (MCP −27°) | 0 retourné, étirement max 1,73 |
| Pouce : abduction 0 à 70°, flexion 50 / 80° | 0 retourné ; doigts et paume immobiles |
| Poignet −90 à +80° | 0 retourné dans la main |
| Longueurs des phalanges | conservées, écart max 2 × 10⁻¹³ px sur 9 poses |
| Contrôle manuel d'une articulation, coordination modifiée, limite dépassée | conformes (signalée sans correction) |
| Vue de dos | corps et bras identiques à avant (0 px), main articulée non calculée |
| Non-régression | correctifs, balayage des retournés, colonne : inchangés |
Qualité MATHÉMATIQUE : bonne (aucune inversion). Qualité ANATOMIQUE et GRAPHIQUE : insuffisantes main fermée, voir ci-dessous.

**6. Défauts visibles (planche `captures/N29_main_articulee.png`, 16 poses).**
1. Aucun solveur de contact : un doigt fléchi à fond décrit une boucle qui traverse la paume et le pouce ; le poing n'est pas un poing. C'est le chantier « contacts et préhension ».
2. Ordre des couches fixe : les doigts repliés passent derrière la paume.
3. Compression locale jusqu'à 0,15 et étirement jusqu'à 3,4 dans les plis des doigts à 90 / 100° (plis non dessinés).
4. Avant-bras en cône près du poignet (pince provisoire) ; léger pli au poignet fléchi à 70°.
5. Pouce : forme massive à la base, encoche au poignet, MCP estimé.
6. La main vue par la tranche paraît petite à côté de la main de P00 vue de dos (87 px de large aux MCP) : les deux représentations ne sont pas encore raccordées par une transition.
7. Résolution : pièces à 4 px par px du rig, issues de captures à 73 % et 88 % du natif.

**Laboratoire** : animation « Main proche : ouverture, fermeture, pouce, poignet » (12 s : chaque doigt, pouce, fermeture, extension, poignet), 7 poses dans « Poses à risque », curseurs manuels (fermeture, quatre doigts, pouce, poignet), sélecteurs « Main proche (représentation) » et « Cadrage : main proche ». Version autonome contrôlée avant publication.

## Décisions attendues de Kenny (une à la fois)
1. Valider la priorité 1 (planche avant/après) et la correction proposée pour les plis (§L).
2. 22 corps : déformation par curseurs ou jeux de sprites propres (T-92).

## Reprise (protocole §69)
Lire ce fichier, puis RIG_AUDIT_ET_ARCHITECTURE.md. Lancer `node rig/tests/unit.mjs`, puis ouvrir `rig/lab.html` (avec un serveur local) et comparer avec la planche de captures.

### N.30 Main : qualité graphique REFUSÉE par Kenny, diagnostic, méthode révisée, nouvelle référence candidate — rien d'intégré, en attente de validation artistique
Décision de Kenny du 15/12 à 22h26 (avec l'audit visuel de ChatGPT) : la qualité graphique et anatomique de la main de N.29 n'est PAS validée (doigts cylindriques, aspect de tentacules, pouce trop gros et mal intégré, poing peu convaincant, superpositions incohérentes, cassures au poignet, liseré épais et diffus, doigts illisibles par la tranche, perte de la qualité de P00). Le squelette de la main (14 phalanges, métacarpien du pouce, contrôleurs, limites, tests, architecture) est CONSERVÉ. Version sauvegardée avant toute modification : commit `c364aac` (étiquette `sauvegarde-main-tranche-N29`), dossier `prototypes/rig/sauvegardes/main_tranche_N29_c364aac/` (labo autonome, code, pièces). Dans cette section : aucun code modifié, aucune pièce produite.

**1. Diagnostic : pourquoi le rendu est mauvais.** Les causes sont dans la méthode graphique, pas dans le squelette.
| Défaut constaté | Cause |
|---|---|
| Doigts illisibles | La vue par la tranche empile les quatre doigts l'un derrière l'autre : on ne peut en lire qu'un. C'était mon choix de spécification (pratique pour la flexion dans le plan), il sacrifiait la lisibilité |
| Doigts cylindriques, « tentacules » | S06b a été dessiné doigt par doigt, isolé, sur un gabarit de formes grises : ChatGPT a rempli des bâtons. Chaque pièce a ensuite été déformée par segment (facteurs 0,60 à 1,30) et épaissie jusqu'à 1,30 : le dessin d'origine (jointures, galbe) a été lissé |
| Articulations peu naturelles, poing peu convaincant | La flexion n'est QUE de la déformation élastique d'une texture droite (compression jusqu'à 0,15, étirement jusqu'à 3,4). Aucun pli, aucune jointure saillante, aucune chair comprimée n'est dessinée ; aucun correctif local, alors que le genou, le coude et la hanche en ont |
| Superpositions incohérentes | Ordre des couches fixe et pas de solveur de contact : les doigts fermés passent à travers la paume et le pouce |
| Pouce trop gros, mal intégré | Pouce de S06b dessiné droit et isolé, base non dessinée (MCP estimé), posé sur la paume avec un fondu ; aucune éminence thénar continue |
| Cassure au poignet | P00 montre l'avant-bras par sa face large (68 px au poignet), la main par la tranche fait 25 px : deux vues différentes raccordées par une pince géométrique |
| Liseré épais et diffus | Le halo est recalculé par le moteur avec la même largeur que pour le corps, sur une main trois fois plus fine que celle de P00 : proportionnellement énorme. Sur P00 le liseré de la main est une ligne claire fine, pas un halo |
| Perte de qualité générale | Captures à 73 % et 88 % du natif, puis réduction à 4 px par px du rig, puis déformations successives ; et une main de 25 px d'épaisseur à l'écran contre près de 90 px de large pour la main de P00 |
Leçon de méthode : le même enchaînement (pièces isolées sur gabarit, puis tout résoudre par déformation) donnerait le même résultat sur les pieds. Les pieds restent suspendus.

**2. Méthode graphique révisée.**
1. La référence artistique est la main de P00. On dessine d'abord UNE MAIN COMPLÈTE, lisible (cinq doigts distincts, jointures, tendons, paume), et Kenny la valide AVANT tout découpage. Plus de doigts dessinés isolément.
2. Les pièces (paume, doigts, pouce) sont DÉCOUPÉES dans la main validée ; seules les parties cachées aux racines des doigts sont complétées, par retouche de cette même image. Aucune déformation de proportion à la préparation au-delà de quelques pour cent : si les proportions sont fausses, on redessine.
3. Plusieurs REPRÉSENTATIONS dessinées de la même main, sur le même squelette logique : dos / trois-quarts (repos, garde, course), paume, tranche (seulement là où elle est réellement vue), main à plat (pompes), poing, préhension. La tranche n'est plus la représentation universelle.
4. Les grandes configurations (poing, main à plat, prise) ont leur DESSIN, utilisé comme correctif ou comme représentation pilotée par les angles des phalanges ; le squelette fait les mouvements et les transitions, le dessin fait la forme. Correctifs dessinés prévus : jointures fléchies, compression des chairs, base du pouce, poing, flexions du poignet.
5. Liseré : celui du dessin est retiré à la préparation ; le moteur trace une ligne fine proportionnée à la pièce (réglage par ressource), sans halo diffus.
6. Résolution : capture en natif (1254 px), pièces préparées à 6 px au moins par px du rig.
7. Cinq qualités jugées séparément : mobilité mathématique (tests), cohérence anatomique (références, proportions), qualité artistique (Kenny et audit visuel, jamais un test), contacts physiques (solveur, à faire), performances (mesure sur téléphone, à faire).

**3. Nouvelle référence candidate S06d** (registre ChatGPT, entrée 17 ; sources `rig_S06d_main_trois_quarts/` ; un seul essai ; DESSINÉE, ni découpée ni intégrée ; planche `captures/N30_main_comparaison.png`). Main gauche complète, dos vu en trois-quarts côté pouce, doigts vers le bas légèrement écartés, poignet et début d'avant-bras.
| Comparaison avec la main de P00 | P00 | S06d | Verdict |
|---|---|---|---|
| Vue | dos, bras le long du corps | dos en trois-quarts | même famille de vue : raccord direct avec l'avant-bras de P00 |
| Couleur médiane de la peau (RVB) | 27, 25, 60 | 26, 24, 60 | identique |
| Paume / majeur (poignet → MCP ÷ longueur du majeur) | 0,75 | environ 0,70 | proche (repères posés à l'œil, ± 5 %) |
| Index ÷ majeur, annulaire ÷ majeur, auriculaire ÷ majeur | 0,89 ; 0,89 ; 0,67 | environ 0,89 ; 0,91 ; 0,75 | proche ; auriculaire un peu long |
| Largeur aux quatre jointures ÷ longueur de la main | environ 0,52 | environ 0,52 | proche |
| Doigts | serrés, légèrement fléchis | distincts, écartés, trois segments, ongles | plus lisible que P00 |
| Tendons et jointures | discrets, modelé doux | très marqués | ÉCART : main plus osseuse, plus « âgée » que celle de P00 |
| Étoiles | petits points, rares éclats | éclats à quatre branches plus gros et plus nombreux | ÉCART léger |
| Liseré | ligne claire fine, lilas pâle | ligne nette de 4 px sur 911 (0,6 % de la longueur de la main), magenta saturé | fin comme demandé, mais plus saturé ; sera retiré et retracé par le moteur |
Réserves : mesures de proportions faites à l'œil sur des repères ; capture à 73 % du natif (à refaire en natif si la main est validée) ; un seul essai ; les faces cachées des doigts (côtés qui se touchent) et la paume ne sont pas dessinées.

**4. Stratégie de réintégration (rien n'est fait, tout attend la validation artistique).**
- Le squelette ne change pas : mêmes 15 os, mêmes identifiants, contrôleurs, limites, données d'animation, tests (`hand_check.mjs` reste la base de non-régression). `main_l.vue` s'étend de {dos, tranche} à {dos, paume, tranche, plat, …} ; la version « tranche » de N.29 reste dans le code comme représentation technique de secours, non affichée par défaut.
- Étape A (après validation de la main) : recapture en natif, recalage sur le poignet et la main de P00 (échelle, pivots posés sur les jointures DESSINÉES), découpe en six pièces avec recouvrement aux racines, complément des zones cachées par retouche.
- Étape B : la représentation « dos » devient articulée. Dans cette vue les doigts fléchissent vers la paume, c'est-à-dire hors du plan : la flexion s'y lit par raccourcissement et recouvrement, pas par rotation. Petites amplitudes (main détendue, garde ouverte) : os + correctifs dessinés. Grandes amplitudes (poing, prise) : représentation ou correctif DESSINÉ, piloté par la fermeture. C'est la limite honnête du 2D : aucun maillage ne transforme une main ouverte vue de dos en poing crédible.
- Étape C : dessins complémentaires demandés un par un, chacun validé avant le suivant : poing, main à plat (pompe, côté réellement vu), prise sur barre ; puis paume et tranche si un exercice les montre.
- Étape D : contacts (doigts contre paume, pouce contre index), ordre de profondeur par pose (N.25), transitions entre représentations (doigts fantômes, doubles contours, sauts), raccord du poignet sans pince.
- Étape E : main éloignée, puis reprise des pieds avec la même méthode (pied complet validé avant découpage).

### N.31 Main trois-quarts S06d : pouce refait (demande de Kenny, 15/12 22h39) — dessiné, rien d'intégré, en attente de validation artistique
Avis de Kenny à 22h39 : S06d « meilleur globalement », dos de la main conservé, mais POUCE REFUSÉ (collé sur le côté, base mal construite, angle faux, jonction avec la paume et l'index non crédible). Demande : corriger uniquement le pouce.
- Essai 2 (registre ChatGPT, entrée 18 ; retouche de l'image précédente dans la même conversation ; un seul essai) : métacarpien du pouce partant du poignet, éminence thénar continue jusqu'au poignet, première commissure en arc net entre l'index et le pouce, pouce écarté d'environ 35° de l'index.
- Contrôle que le reste n'a pas bougé (`comparaison_N31.py`) : silhouette hors zone du pouce IoU 0,992 sans aucun décalage ; écart moyen de couleur 2,7 sur 255 hors pouce (8,5 dans la zone du pouce) ; 1,65 % des pixels hors pouce modifiés de plus de 30 sur 255 (contours et éclats). Peau médiane 28, 25, 64 (P00 : 27, 25, 60). Les quatre doigts, les jointures et le dos de la main sont donc conservés à l'image près d'une régénération.
- Réserves : le relief du MCP du pouce reste discret ; le pouce est plutôt court ; le liseré paraît un peu plus épais que sur l'essai 1 (il sera de toute façon retiré et retracé par le moteur) ; capture à 73 % du natif. Planches `captures/N31_pouce_avant_apres.png` et `N31_pouce_gros_plan.png`.

### N.32 Main trois-quarts S06d VALIDÉE comme référence artistique maîtresse (Kenny, 15/12 23h14) : découpage anatomique PRÉPARÉ — rien d'intégré, en attente de la validation du découpage
Décision de Kenny : l'essai 2 (pouce corrigé) est la référence artistique maîtresse de la main du prototype ; pas d'essai 3 ; pas de doigts isolés ; découpage à présenter AVANT toute intégration. Les pieds restent suspendus. Aucun fichier du moteur (`src/`) n'a été modifié.

**1. Référence en pleine résolution.** Image récupérée à sa résolution d'origine, 1254 × 1254 (deux captures au pixel près, recouvrement de 568 lignes identique à 0 sur 255). Fichier maître, non modifié : `assets/garcon_profil/S06d_main_maitresse.png` et `sources/…/rig_S06d_main_trois_quarts/S06d_MAITRESSE_essai2_natif_1254.png` (empreinte SHA-256 à côté). Planche `captures/N32_S06d_reference_maitresse_1254.png`.

**2. Découpage** (`tools/prep_hand34.py`, repères dans `assets/garcon_profil/main34_reference.json`, résultat `main34_decoupage.json` ; pièces dans `sources/…/rig_S06d_main_trois_quarts/decoupage_N32/`). Le dessin n'est NI redimensionné NI déformé : les pièces sont des découpes de l'image maîtresse en pixels natifs.
- SIX pièces : paume (dos de la main, jointures, poignet, amorce d'avant-bras), pouce (deux phalanges + éminence thénar portée par le métacarpien mobile), index, majeur, annulaire, auriculaire. Les 14 phalanges et le métacarpien du pouce ne sont pas des morceaux séparés : ce sont 15 ZONES de poids à l'intérieur des pièces (planche 2, vignette 4), comme pour le genou ou le coude, ce qui évite toute coupure visible dans un doigt.
- Surfaces de chevauchement : chaque doigt est prolongé de 190 px natifs (23 px du rig) sous la paume, jusqu'au-dessus de sa jointure, et de 26 px sur les côtés ; le pouce est prolongé de 70 px sous la paume le long du premier métacarpien. La paume passe AU-DESSUS, avec un bord fondu de 34 px le long de la ligne des commissures et de 50 px le long du pouce. Aucun contour ni liseré n'existe sur ces bords : ils traversent la peau.
- Masques d'occlusion (un par pièce, `occlusion_*.png`) : partie de la pièce cachée par une autre au repos (pouce 29 794 px, index 20 891, majeur 25 707, annulaire 24 633, auriculaire 19 275).
- Liseré : le liseré magenta du dessin et le fond sont retirés (couleur du bord reprise à l'intérieur, pas de frange). Le moteur retracera un liseré extérieur fin sur la silhouette ASSEMBLÉE (essai à 0,45 px du rig sur la planche), donc jamais entre deux pièces.
- Ordre des couches au repos, du dessous vers le dessus : pouce, auriculaire, annulaire, majeur, index, paume. L'ordre par pose (pouce devant la paume en opposition, doigts devant en fermeture) relève de N.25.

**3. Pivots et longueurs** (posés à l'œil sur les jointures et les plis DESSINÉS, ± 8 px natifs, soit ± 1 px du rig ; le poignet et la base du pouce ne sont pas dessinés : ESTIMÉS). Échelle si la main garde sa longueur de 126 px du rig : 8,41 px natifs par px du rig.
| Segment | Dessin (px du rig à 8,41) | Squelette actuel (estimations d'après P00) |
|---|---|---|
| Poignet → jointure du majeur | 56,1 | 54 |
| Majeur : proximale / moyenne / distale | 30,8 / 20,6 / 18,5 (70) | 36 / 20 / 16 (72) |
| Index | 27,7 / 16,3 / 17,3 (61) | 32 / 18 / 14 (64) |
| Annulaire | 28,1 / 18,2 / 17,2 (63) | 32 / 18 / 14 (64) |
| Auriculaire | 22,3 / 13,5 / 15,0 (51) | 24 / 13 / 11 (48) |
| Pouce : métacarpien / proximale / distale | 35,3 / 17,9 / 17,4 | 34 / 24 / 20 |
Les totaux concordent à 3 px près ; les proximales dessinées sont plus courtes et les distales plus longues que les estimations. Proposition : dans cette représentation, les pivots suivent les jointures DESSINÉES (on ne déforme pas le dessin) ; les identifiants, contrôleurs, limites et données d'animation du squelette logique ne changent pas. Les valeurs « squelette actuel » étaient des estimations, pas des mesures.

**4. Zones souples** (rayon = 0,55 × la largeur du doigt à l'articulation ; à la racine la largeur n'est pas mesurable, elle est estimée) : jointures des doigts 59 à 71 px natifs (7 à 8,5 px du rig), IPP 49 à 59, IPD 40 à 52, pouce 75 / 58 / 46. À régler à l'intégration avec les tests de retournement.

**5. Reconstruction au repos.** Les six pièces recomposées redonnent la main maîtresse : écart de couleur moyen 0,0004 sur 255, maximum 2,4 ; 9 pixels sur 455 016 au-delà de 2 sur 255 ; écart d'opacité au-delà de 10 % sur 133 pixels, tous sur le contour extérieur aux frontières de pièces (à corriger avant intégration). Aucune fissure, aucun double contour, aucun liseré interne (planche 2, vignettes 5 et 6).

**6. Écarts graphiques et points ouverts (rien n'est masqué).**
1. RACCORD AVEC L'AVANT-BRAS, le point principal. L'avant-bras de P00 fait 63 à 65 px de large au poignet ; la nouvelle main, à la longueur du squelette (126), fait 35 px au poignet et 70 aux jointures (P00 : 83 avec le pouce). La nouvelle main est plus fine et plus réaliste que celle de P00, dont le poignet est presque aussi large que la paume. Montage d'étude sur P00 à trois tailles : `captures/N32_main_raccord_P00.png` (8,41 : longueur 126, poignet 35 ; 7,40 : longueur 143, poignet 39 ; 6,60 : longueur 160, poignet 44). Aucune taille ne supprime la marche : il faudra un raccord DESSINÉ du poignet (bas de l'avant-bras de P00 repris pour s'affiner vers la nouvelle main), pas une pince géométrique.
2. Netteté : la main est dessinée à 8,4 px par px du rig, le corps de P00 à 1 : la main paraît plus nette et plus détaillée que le reste du corps (visible sur le montage).
3. Zones cachées : entre les doigts et sous la paume, il n'existe que ce qui est dessiné. Écarter un doigt ou le fléchir découvrira des bords non dessinés (faces latérales des doigts, peau des commissures) : à compléter par retouche de CETTE image, au cas par cas.
4. Cette vue montre le dos de la main : la flexion des doigts s'y fait vers l'arrière du dessin. Le poing, la main à plat, la paume et la prise demandent leurs propres dessins, cohérents avec cette référence (N.30, étapes B et C). La vue trois-quarts ne sera pas déformée pour les simuler.
5. Pivots posés à l'œil ; poignet et base du pouce estimés ; aucune source anatomique chiffrée obtenue à ce jour.
Planches : `captures/N32_main_decoupage_1.png` (référence, pièces, pivots et zones souples) et `N32_main_decoupage_2.png` (phalanges et chevauchements, reconstruction, écart).

### N.33 Découpage N.32 et tailles B, C, D REFUSÉS (Kenny, 15/12 23h30) : diagnostic, pièce continue avant-bras + poignet + main, surfaces cachées dessinées, nouveau découpage — rien d'intégré, en attente de validation artistique
Décision de Kenny : le dessin isolé de la main est encourageant, son assemblage avec P00 n'est pas acceptable. Aucune taille intégrée ; les longueurs des os ne sont pas modifiées ; les 15 os, contrôleurs et tests sont conservés (étiquette `sauvegarde-main34-decoupage-N32`, dossier `prototypes/rig/sauvegardes/main34_decoupage_N32_8f7766d/`). Aucun fichier de `src/` n'a été touché.

**1. Diagnostic des défauts du montage N.32.**
| Défaut | Cause mesurée |
|---|---|
| Rupture de largeur au poignet | S06d était une main FINE et réaliste (poignet = 28 % de la longueur de la main) posée sous un avant-bras de P00 stylisé, large et athlétique (41 %). Agrandir la main ne corrige pas un rapport de proportions |
| MA MESURE ÉTAIT FAUSSE | J'ai annoncé « 63 à 65 px au poignet » pour P00 : c'était la largeur de la couche `arm.png`, qui contient un halo NOIR de 6 à 8 px de chaque côté. Entre les deux lignes claires du contour, le poignet de P00 fait 52 à 53 px (même niveau, même vue de dos). L'écart réel avec S06d à 126 px était 52 contre 35, pas 64 contre 35 |
| Cassures de silhouette | Deux dessins indépendants raccordés par un fondu de 12 px : marche de chaque côté, et halo sombre de P00 qui s'arrête net |
| Luminosité | Peau médiane identique (P00 23, 22, 60 ; S06d 26, 24, 60), mais l'avant-bras de P00 a de grands reflets (9e décile de luminance 139) que S06d n'avait pas (82) : la main paraissait plus mate |
| Résolution et netteté | S06d à 8,4 px de dessin par px du rig contre 1 pour P00 : traits fins et détails absents du reste du corps |
| Continuité des tendons et des muscles | Aucune : les lignes de l'avant-bras de P00 s'arrêtaient au fondu, les tendons de S06d commençaient ailleurs |
| Raccords paume / doigts, base du pouce | Corrects au repos (reconstruction exacte), mais il n'existait RIEN sous les pièces : le découpage ne contenait que les pixels visibles |
| Contours et liserés parasites | Liseré magenta saturé de S06d ; 133 pixels de contour mal fermés aux frontières de pièces |
| Jointures mécaniques | Jointures et tendons très sculptés dans S06d (remarque déjà faite en N.30), étoiles plus grosses que celles de P00 |

**2. Nouvelle ressource S06e : pièce CONTINUE avant-bras + poignet + main** (registre ChatGPT, entrée 19 ; sources `rig_S06e_avant_bras_main_continu/` ; `assets/garcon_profil/S06e_bras_main_continu.png`, 1024 × 1536 natif). Méthode : l'avant-bras et la main de P00 agrandis 5 fois (`R21_avant_bras_main_P00_x5.png`) servent de référence de taille, de largeur, de couleur et de niveau de détail ; S06d sert de référence d'anatomie ; ChatGPT repeint l'ensemble en un seul dessin. Le cadre de l'image est celui de P00 : 5,12 px natifs par px du rig, AUCUNE mise à l'échelle, aucun os modifié.
- Essai 1 : avant-bras conforme, mais doigts 1,7 fois plus longs que le dos de la main (main de 146 px). Écarté.
- Essai 2 (présenté) : retouche des doigts et du pouce seuls, ramenés à la longueur de P00 ; l'avant-bras n'a pas bougé (écart 1,0 sur 255 au-dessus de la main).

**3. Contrôle sur la région main + raccord SEULEMENT** (`mesures_locales.json` ; les moyennes sur le personnage entier ne sont pas utilisées).
| Mesure | P00 | S06e essai 2 |
|---|---|---|
| Largeur au poignet / 20 px au-dessus | 52,0 / 53,1 | 59,6 / 52,5 |
| Largeur à 20 / 40 / 54 / 70 / 90 px sous le poignet | 68,8 / 81,6 / 79,9 / 78,9 / 66,4 | 80,7 / 89,3 / 94,5 / 94,5 / 73,0 |
| Longueur de la main (poignet du squelette → bout du majeur) | 126 | 121 |
| Recouvrement des silhouettes : avant-bras / poignet / main | référence | 0,90 / 0,87 / 0,76 |
| Peau médiane (RVB) | 23, 22, 60 | 21, 19, 62 |
| Luminance moyenne / 9e décile | 48,4 / 106,7 | 45,6 / 85,3 |
| Netteté à la résolution de P00 (gradient moyen) | 123,5 | 82,7 |
Lecture : le poignet et l'avant-bras sont ceux de P00 ; la main est 10 à 18 % plus LARGE que celle de P00 (doigts écartés, pouce ouvert, alors que P00 a les doigts serrés) et 5 px plus courte ; elle est un peu plus mate et plus douce que P00 (reflets moins forts). La largeur de P00 à 60 px au-dessus du poignet n'est pas fiable (la bande violette du short est prise dans la mesure) et n'est pas citée.

**4. Surfaces cachées DESSINÉES** (`S06e_dessous_sans_doigts.png`, retouche de l'essai 2) : le dos de la main sans les doigts ni le pouce, peau peinte sous les racines, bord festonné sous les quatre jointures, base du pouce refermée. Ce dessin n'est utilisé QUE sous les autres pièces (il diffère de 3 à 6 sur 255 du dessin visible, donc il ne le remplace pas).

**5. Nouveau découpage** (`tools/prep_hand_continu.py`, repères `main_continue_reference.json`, résultat `main_continue_decoupage.json` ; pièces dans `sources/…/decoupage_N33/`). Une pièce continue par doigt, déformée par ses phalanges (15 zones de poids) ; rien n'est redimensionné.
- Pièce « dos de la main + poignet + avant-bras » : UN seul dessin continu du coude vers les jointures ; le poignet n'est pas une coupure mais une zone souple dans la pièce (comme le coude). Sous les doigts et le pouce, elle porte le dessous dessiné.
- Quatre doigts et le pouce, posés AU-DESSUS : partie libre + racine prolongée jusqu'à 20 px natifs au-dessus de la jointure, bord supérieur fondu sur 45 px ; le pouce est fondu sur 40 px vers le dos de la main et 60 px vers le poignet.
- Quand un doigt se replie ou s'écarte, ce qui apparaît est le dessous dessiné (bord arrondi sous la jointure), plus un vide.
- Ordre au repos, du dessous vers le dessus : dos de la main, pouce, auriculaire, annulaire, majeur, index.
- Longueurs dessinées (px du rig) : index 30,7 / 16,3 / 17,0 (64,0) ; majeur 34,4 / 17,6 / 18,6 (70,6) ; annulaire 32,3 / 15,9 / 16,7 (64,9) ; auriculaire 26,4 / 13,0 / 14,5 (53,9) ; pouce 30,4 / 28,8 / 22,7. Squelette actuel : 64 / 72 / 64 / 48 et 34 / 24 / 20 : les totaux des doigts concordent à 1,5 px près sauf l'auriculaire (+ 6). Pivots posés à l'œil (± 1,2 px du rig) ; poignet et base du pouce estimés.
- Zones souples : jointures 9 à 11 px du rig, IPP 8 à 10, IPD 7 à 8,5, pouce 12 / 9 / 8, poignet 25.

**6. Reconstruction au repos** (région main et poignet) : écart de couleur moyen 0,0003 sur 255, maximum 1,6 ; aucun pixel au-delà de 8 ; 92 pixels de contour avec plus de 10 % d'écart d'opacité (contre 133 en N.32). Aucune fissure, aucun double contour, aucun liseré interne.

**7. Défauts résiduels (rien n'est masqué).**
1. La main est plus large et plus ouverte que celle de P00 (voir tableau) : c'est un choix de dessin (cinq doigts lisibles), à valider ou à resserrer.
2. Reflets de l'avant-bras et de la main moins forts que sur P00 ; étoiles de la main rares.
3. Au montage, le halo sombre de P00 disparaît sous le coude là où commence la nouvelle pièce (le haut du bras le garde) : à traiter à l'intégration (liseré et halo retracés par le moteur sur tout le bras).
4. Pièce « dos de la main » : petite encoche à la base du pouce, sous le pouce (cachée au repos, visible si le pouce s'écarte beaucoup) ; à redessiner.
5. Faces latérales des doigts entre deux doigts voisins : seulement ce qui est dessiné (les doigts sont séparés par du blanc, donc complets en vue de dos).
6. Le dessous dessiné n'est pas au pixel près sur le dessin visible (3 à 6 sur 255) : sans effet au repos, à surveiller en mouvement.
7. Vue de dos : poing, main à plat, paume et prise demanderont leurs propres dessins, cohérents avec celui-ci. Aucun test en mouvement n'a été fait.
8. Le montage sur le personnage est une image fixe (planche 2), pas un rendu du moteur.
Planches : `captures/N33_1_raccord.png`, `N33_2_personnage.png`, `N33_3_decoupage.png`, `N33_4_surfaces_cachees.png`.

### N.34 Corrections locales et validation dynamique de la main (Kenny, 15/12 23h59) : banc de test indépendant — rien d'intégré au moteur, src/ inchangé

Demande : direction de N.33 validée conditionnellement, pas son intégration. Corriger localement (base du pouce, doigts rapprochés, reflets, coude, contours internes), puis banc de test indépendant avec huit poses. P00 immuable, autres parties du rig non touchées, aucun os modifié.

**A. Corrections effectuées**
1. **Surface cachée sous la base du pouce** (`tools/prep_hand_continu.py`, repère `courbe_base_pouce` dans `main_continue_reference.json`) : la base cachée du pouce suit une courbe continue avec son trait d'encre ; rien n'est peint sous le creux pouce / index ; franges et miettes (< 400 px) retirées. Reconstruction au repos : écart moyen 0,0002 / 255, max 1,59, 0 pixel au-delà de 8, 64 px d'alpha sur le contour.
2. **Reflets des articulations adoucis** : option `ADOUCIR=0.45` du même script (compression locale des hautes lumières autour des IPP, IPD et IP du pouce, étoiles protégées). Réglage par code sur le dessin validé, pas une nouvelle génération : le dessin d'origine est conservé tel quel (`S06e_bras_main_continu.png`), la version adoucie est `main_adoucie.png` dans la sortie.
3. **Doigts rapprochés** par les articulations, sans toucher au dessin ni aux pivots (curseur « Doigts rapprochés » du banc ; à 1,0 : index −5°, annulaire +1,5°, auriculaire +3°, pouce −9°). Largeurs mesurées sur l'alpha du banc, en px du rig, à 20 / 40 / 54 / 70 / 90 px sous le poignet : P00 68,8 / 81,6 / 79,9 / 78,9 / 66,4 ; dessin d'origine 79,9 / 88,4 / 93,8 / 93,8 / 72,2 ; doigts rapprochés **75,7 / 82,1 / 85,8 / 81,3 / 65,8**. L'excès passe de 10 à 18 % à **−1 à +10 %** (le reste est à la base du pouce). Conclusion : la largeur venait surtout de l'écartement des doigts ; la paume n'a pas besoin d'être réduite. Longueur 121,5 (P00 126), inchangée.
4. **Peau entre pouce et index** : dans le banc, la paume suit le métacarpien du pouce avec un poids qui décroît sur 165 px natifs depuis son axe (sans cela le pouce écarté se détachait de la main : défaut trouvé au premier essai du banc, corrigé).
5. **Contours internes** : aucune pièce ne porte de liseré violet (retiré à la préparation) ; le liseré est retracé sur l'alpha de la main ASSEMBLÉE à chaque image, donc il ne peut pas apparaître entre deux pièces. Les traits d'encre noirs dessinés aux racines restent dans les pièces (voir défauts).
6. **Raccord et halo au coude** (montage fixe, `montage34.py` dans les sources) : sur les 75 px du haut, les bords de la pièce rejoignent ceux de l'avant-bras de P00 (écart avant correction : 10 px côté ventre, 4 px côté dos), fondu allongé (40 px), halo sombre continu comme sur les pièces de P00, ligne claire du bord retracée, liseré retracé sur la silhouette entière.

**B. Banc de test** (`banc_main/banc_modele.html` + `banc_main/construire_banc.py <dossier du découpage> dist/banc_main.html` ; un seul fichier de 0,15 Mo, WebGL, sans le moteur). Un curseur par articulation (MCP, IPP, IPD et écartement des quatre doigts ; écartement, opposition, MCP, IP du pouce ; flexion et inclinaison du poignet), 14 boutons de poses avec curseur d'étape, affichages : os et articulations, zones souples, pièces en couleur, liseré, fond sombre ; mesures en direct. Principe de la vue de dos : une flexion part vers l'arrière du dessin et se lit par raccourcissement (cosinus de l'angle cumulé) ; ce qui dépasse 90° passe derrière la paume.

**C. Tests réellement exécutés** (Chromium sans tête, rendu logiciel, sur PC ; 53 captures ; AUCUN test sur téléphone, AUCUN test du moteur relancé puisque src/ n'a pas changé). Par pose et par étape (25, 50, 75, 100 %) : triangles retournés hors parties repliées, compression minimale, étirement maximal, trous fermés dans l'alpha, contrôle visuel des planches.

| Pose (à 100 %) | Retournés | Compression min | Étirement max | Lecture visuelle |
|---|---|---|---|---|
| 1. Repos (doigts rapprochés) | 0 | 0,53 | 1,19 | bon |
| 2. Ouverte, doigts écartés | 0 | 0,36 | 2,43 | correct ; cran visible entre pouce et index au-delà de 75 % |
| 3. Poing | 43 | 0,00 | 2,56 | NON présentable : doigts coupés net puis moignon sombre |
| 4. Prise d'une barre | 44 | 0,00 | 1,70 | NON présentable, même cause |
| 5. Appui à plat (poignet −78°) | 0 | 0,12 | 1,00 | NON présentable : la main s'écrase en une lame |
| 6. Opposition du pouce | 33 | 0,01 | 1,39 | le pouce disparaît derrière la paume (exact vu de dos, mais illisible) |
| 7a à 7d. Un doigt fléchi seul | 2 / 0 / 0 / 1 | 0,00 à 0,07 | 1,19 | correct jusqu'à 25 % ; à 50 % doigt coupé net ; à 100 % creux sombre à la jointure |
| 8a, 8b. Poignet fléchi / étendu 50° | 0 | 0,34 | 1,00 | simple raccourcissement ; flexion et extension IDENTIQUES à l'image |
| 8c. Poignet incliné côté pouce (22°) | 0 | 0,03 | 1,70 | bon à l'œil, peau très comprimée au pli |
| 8d. Poignet incliné côté auriculaire (30°) | 0 | 0,06 | 2,35 | bon à l'œil, étirement fort côté pouce |

Trous : aucun trou de plus de 20 px d'écran dans la main, sauf un jour de 148 px entre deux doigts à mi-flexion du majeur (boucle fermée entre doigts, pas une fissure) ; 1 px permanent à la commissure index / majeur ; 12 à 20 px près de la base du pouce en poing et en opposition à 50 %. Aucune fissure entre la paume et les racines des doigts au repos, à l'écartement et aux inclinaisons.

**D. Défauts restants (non masqués)**
1. **Limite de fond de la vue de dos** : fermeture, poing, prise, doigt replié, appui à plat et flexion / extension du poignet ne peuvent pas être obtenus en déformant ce seul dessin. Il faut des dessins dédiés (têtes de jointures arrondies doigts repliés, poing, main à plat, prise), pilotés par les mêmes phalanges. Le banc le montre, il ne le résout pas.
2. Flexion et extension du poignet donnent la même image (le signe est perdu).
3. Doigt replié : coupe droite à 90°, pas d'épaisseur, pas de dessus de phalange.
4. Écartement du pouce au-delà de 75 % : cran à la commissure (le moignon caché de la base apparaît) ; étirement 2,4.
5. Traits d'encre des racines : dessinés dans les pièces, ils restent visibles comme sur le dessin au repos ; en flexion profonde un trait de coupe sombre apparaît à la jointure (poing à 100 %).
6. Inclinaisons du poignet : compression jusqu'à 0,03 dans le pli, étirement 2,35 à l'opposé ; pas de pli dessiné.
7. Coude (montage fixe) : petite encoche entre l'avant-bras et la hanche (avant-bras 3 à 4 px plus étroit côté dos), ligne claire retracée un peu crénelée à la résolution du rig, légère marque au raccord. Ce n'est pas un rendu du moteur.
8. Petit méplat au bas de la courbe de la base du pouce (y = 1003) ; netteté et reflets toujours un peu en dessous de P00 (N.33).
9. Les amplitudes des poses sont des valeurs de TEST, pas des limites anatomiques sourcées.

Planches : `captures/N34_1_repos.png`, `N34_2_ouverte_poing_prise.png`, `N34_3_appui_opposition.png`, `N34_4_doigts_independants.png`, `N34_5_poignet.png`, `N34_6_coude_personnage.png`. Mesures brutes : sources `rig_S06e_avant_bras_main_continu/banc_N34_mesures.json` ; découpage : `decoupage_N34/`.

### N.35 Audit correctif du banc N.34 (Kenny, 16/12 6h17) : diagnostic architectural, solutions comparées, prototype 2,5D limité à un doigt — rien d'intégré au moteur, src/ inchangé

Décision de Kenny : fonctionnement anatomique de la main NON validé ; banc indépendant approuvé ; N.34 à garder comme version expérimentale de référence (étiquette locale `sauvegarde-banc-main-N34` sur e857434, copie `prototypes/rig/sauvegardes/banc_main_N34_e857434/`). Conservés sans changement : référence artistique, 14 phalanges, métacarpien mobile du pouce, 15 os, contrôleurs, tests, moteur.

**1. Diagnostic architectural.** Le banc N.34 traitait la main comme une feuille plate : une flexion hors du plan multipliait simplement la longueur par le cosinus de l'angle. Conséquences directes, toutes observées :
- une phalange vue en bout a une longueur nulle alors qu'un doigt a une ÉPAISSEUR : d'où les doigts « amputés », le poing sans volume, la main à plat en lame ;
- le cosinus ne connaît pas le signe : flexion et extension du poignet donnaient la même image ;
- l'ordre de dessin était fixe par pièce (« derrière la paume » dès 90°) : pas de vraie profondeur, donc doigts à travers la barre et pouce qui disparaît d'un bloc ;
- seule la face dorsale est dessinée : dès qu'une phalange dépasse 90°, on devrait voir sa face palmaire ou son bout, qui n'existent dans aucun dessin ;
- la peau comprimée à quelques % de sa taille détruit l'anatomie (ce n'est pas un problème de maillage : 0 triangle retourné n'y change rien).
Les « retournés » de N.34 (82 prise, 49 poing, 33 opposition) étaient des repliements de la feuille sur elle-même, symptôme du même défaut.

**2. Solutions comparées**

| | Principe | Avantages | Inconvénients | Coût mobile (ESTIMÉ, rien mesuré sur téléphone) | 8 directions, 22 morphologies |
|---|---|---|---|---|---|
| A | Déformation 2D du seul dessin de dos (N.34) | aucun dessin de plus | refusée : amputations, pas de profondeur | référence | un dessin par direction |
| B | Un dessin complet par configuration, fondu entre dessins | qualité du dessin fixe | doigts fantômes et doubles contours pendant les fondus ; un doigt ne bouge plus seul ; contacts impossibles avec des objets de tailles variées | mémoire : 7 dessins × 2 mains × directions | 7 × 8 × 22 dessins par main : production massive |
| C | 2,5D par phalange : chaque phalange est un volume simple (demi-cylindre) avec une profondeur ; projection ; tampon de profondeur (prototype ci-dessous) | supprime la coupe nette, signe de l'angle, occlusion exacte au pixel, contacts calculables, aucun dessin de plus | faces palmaires et bouts absents ; texture étirée sur les jointures pliées | +15 % de calcul sur la main (0,80 contre 0,70 ms sur PC pour la main seule au maillage du banc, très dense) ; un tampon de profondeur pour la main | une orientation de plus = un paramètre, mais seulement tant que la face dessinée reste visible |
| **D** | **C + faces dessinées par phalange** (dos, paume, tranches) tirées de 3 références cohérentes (dos = S06e, paume, tranche), et correctifs dessinés LOCAUX pilotés par les angles (têtes de jointures doigt plié, pli de la paume, main à plat) | les articulations restent le moteur ; le dessin améliore le rendu sans le remplacer ; pas de fondu d'images entières, donc pas de doigt fantôme | 2 références de plus par main, puis des correctifs locaux un par un ; raccords entre faces à soigner | comme C + quelques textures ; négligeable devant le corps | les mêmes identifiants, longueurs et contrôleurs ; morphologies = largeur et épaisseur en paramètres ; directions intermédiaires à vérifier une par une |
| E | Main 3D complète texturée | toutes les orientations | c'est de la 3D : arrêtée par Kenny le 13/12, rendu manga à reconstruire, hors du moteur AAE | le plus lourd | — |

**Recommandation : D**, construite sur C. Ce n'est pas un moteur 3D : pas de caméra, pas de lumière, pas de maillage volumique ; seulement une profondeur et une épaisseur par phalange pour décider ce qui se voit et où. Non recommandées : A et B seules, E.

**3. Prototype limité (solution C seule) : `banc_main/banc_modele.html`, bouton « Volume et profondeur (2,5D) »**, désactivable pour comparer avec N.34.
- Volume : le dessin du dos de chaque doigt est posé sur un demi-cylindre dont la largeur est MESURÉE sur l'alpha de la pièce (épaisseur = 0,85 × largeur, valeur de test non sourcée). Quand la phalange bascule d'un angle θ, sa surface avance de h·sin θ et sa profondeur vaut h·cos θ : une phalange vue en bout garde un bout arrondi.
- Profondeur par phalange : intégrale de −sin θ le long du doigt ; poignet : même calcul pour toute la main (épaisseur de test 42 px natifs), donc flexion (la main s'éloigne) et extension (elle passe DEVANT l'avant-bras) diffèrent.
- Occlusion dynamique : tampon de profondeur ; chaque fragment porte la profondeur de sa phalange (cœur opaque écrit en profondeur, frange fondue ensuite). L'ordre ne dépend plus d'une liste de pièces. La barre (28 mm, placée par la géométrie au contact de la paume et des premières phalanges) est un cylindre avec sa propre profondeur.
- Faces arrière (θ > 90°) non dessinées : écartées, pas inventées. Ombrage simple selon l'angle. Encre retracée sur les bords créés par le pli. Au repos, l'image est celle du dessin (écart moyen 0,05 / 255 ; 1 005 pixels changent de plus de 30 / 255, sur les contours : l'encre retracée épaissit un peu le trait).
- Correctif annexe : l'influence du pouce sur la paume est limitée côté index (une déchirure apparaissait à la commissure).

**4. Tests réellement exécutés** (Chromium sans tête, PC ; 134 captures, les deux modes ; rien sur téléphone). Critères séparés demandés par Kenny :

| Critère | Comment il est vérifié aujourd'hui | Résultat N.35 (prototype C) |
|---|---|---|
| Validité du maillage | triangles retournés à l'écran | NON CONCLUANT en 2,5D : un volume qui tourne retourne légitimement des triangles à l'écran (majeur seul : 55 ; poing : 610). Critère à refaire sur l'orientation réelle des faces ; je ne présente donc pas ces chiffres comme bons |
| Volume apparent | longueur apparente de chaque doigt (1 = repos), affichée dans le banc | majeur plié à 100 % : 0.16 (N.34 : 0.1, sans épaisseur) ; poing : 0.11 / 0.11 / 0.12 / 0.14 |
| Continuité anatomique | à l'œil sur les planches | doigt plié : bout arrondi au lieu de la coupe ; jointure pliée encore sombre et étirée |
| Lisibilité des cinq doigts | à l'œil | bonne au repos et doigt seul ; poing : rangée de jointures lisible, doigts non distincts dessous |
| Profondeur et occlusions | tampon de profondeur, vue « pièces en couleur » | doigts devant la barre puis derrière, main devant l'avant-bras en extension |
| Contacts | géométrie de la barre seulement | PAS de solveur : la pose de prise est réglée à la main |
| Qualité artistique | jugement de Kenny | à mon avis INSUFFISANTE seule : c'est une preuve de méthode, pas un rendu final |
| Fluidité des transitions | étapes 20 à 100 % | continue (aucun fondu d'image), saut visible quand le bout du doigt passe 90° |
| Performances | chronomètre du banc, PC | déformation de la main : 0,80 ms (N.34 : 0,70) ; AUCUNE mesure mobile |

**5. Défauts restants (non masqués)**
1. Au-delà de 90°, la face palmaire et le bout du doigt manquent : le bout visible est anguleux vers 40 % de flexion (planche 1). C'est la raison de la solution D.
2. Jointures pliées : texture du dos étirée et assombrie, pas de vraie tête d'os dessinée.
3. Main à plat : toujours fausse (planche 2). Elle demande son dessin, comme prévu.
4. Opposition du pouce : profondeur calculée, mais pouce toujours caché derrière la paume en vue de dos ; petits éclats clairs près de sa base en poing.
5. Pronation et supination : NON traitées (changement de représentation dos / tranche / paume, spécifié seulement).
6. Épaisseurs (0,85 ; 42 px) et amplitudes : valeurs de test, non sourcées.
7. Le critère « maillage » est à redéfinir pour le 2,5D.

**6. Suite proposée, dans l'ordre, après validation de la méthode par Kenny** : (a) main à plat pour les pompes, une seule ressource, dans le projet Quest de ChatGPT, présentée avant tout découpage ; (b) références paume et tranche cohérentes avec S06e ; (c) têtes de jointures ; pas de production en série.

Planches : `captures/N35_1_un_doigt.png`, `N35_2_autres_poses.png`. Mesures brutes : sources `rig_S06e_avant_bras_main_continu/banc_N35_mesures.json`.

### N.36 Majeur expérimental en volume complet (Kenny, 16/12 7h08) : solution D sur un seul doigt — banc seulement, src/ inchangé

Décision de Kenny : orientation architecturale de la solution D validée, rendu anatomique NON validé ; « Améliorer d'abord le doigt » ; majeur d'abord ; ressources graphiques autorisées pour un seul doigt ; pas de main à plat ni de poing. N.35 sauvegardé (étiquette locale `sauvegarde-banc-main-N35` sur 961e3be, copie `prototypes/rig/sauvegardes/banc_main_N35_961e3be/`). 15 os, contrôleurs, volume par phalange, profondeur, tampon de profondeur : conservés et réutilisés tels quels.

**BLOCAGE signalé à Kenny (vers 7h10).** La planche des faces du majeur (dos de contrôle, côté, paume) devait être dessinée dans le projet Quest de ChatGPT ; l'extension Chrome de Kenny ne répondait pas (deux essais). Le prompt est prêt (donné à Kenny dans le fil, noté au registre ChatGPT). Les faces latérale et palmaire ci-dessous sont donc PROVISOIRES : calculées à partir du dessin du dos (couleur de la peau hors ongle, floutée ; plis palmaires tracés par code). Elles ne sont PAS des ressources artistiques et ne doivent pas être jugées comme telles. Le code accepte déjà des bandes dessinées (`D.faces.middle.lateral` / `palmar`) sans autre changement.

**1. Méthode (générique : `banc_main/tube.js`, liste `TUBES`, aucune constante propre au majeur)**
- Le doigt est un tube FERMÉ autour de la même ligne d'os que les autres doigts (mêmes pivots, mêmes contrôleurs) : anneaux tous les 4 px natifs (2 px vers le bout), 24 points par anneau. Largeur et centre mesurés sur l'alpha de la pièce dessinée, de chaque côté (le doigt n'est pas symétrique autour de sa ligne d'os : c'était la cause d'une bande noire au premier essai) ; épaisseur = 0,85 × largeur (valeur de test, NON sourcée) ; bout fermé en calotte.
- Surfaces : dos = dessin validé, inchangé ; côtés et paume = bandes redressées (longueur du doigt × tour du doigt), mélangées selon l'orientation de la surface. Trait d'encre tracé sur le contour du volume, y compris devant la paume.
- Jointures (correctifs LOCAUX pilotés par l'angle de chaque articulation, mêmes formules pour MCP, IPP, IPD) : côté tendu, la tête de l'os ressort (épaisseur +16 % × sin(angle / 2)) et les rides du dessin s'effacent (mélange vers le dessin lissé) ; côté comprimé, le doigt se creuse (−30 %) et un pli sombre apparaît. La rotation se fait autour de l'axe de l'os : le dos s'étire, la paume se comprime, la longueur des phalanges ne change pas.
- Racine : au repos le fondu dessiné sur la paume est gardé ; jointure pliée, la tête de l'os reste à la paume et le doigt ne la recouvre plus.
- Contact : la face palmaire de la paume est un plan sous l'axe (jusqu'à la commissure) ; si le doigt replié y entre, IPP et IPD sont retenues par dichotomie (désactivable : bouton « Contact avec la paume »).
- Orientations de contrôle : bouton « Majeur isolé », curseurs « Tourner autour du doigt » et « Basculer vers soi ». Animation : bouton « fermer et ouvrir le majeur ».

**2. Indicateurs adaptés au volume** (calculés dans l'espace 3D LOCAL du doigt, avant toute orientation ; affichés dans le banc ; les anciens compteurs restent pour les pièces à plat)

| Indicateur | 0 % | 20 % | 40 % | 60 % | 80 % | 100 % |
|---|---|---|---|---|---|---|
| Longueur des phalanges, écart max (%) | 0 | 0 | 0 | 0 | 0 | 0 |
| Faces inversées dans l'espace local (sur 5328) | 0 | 0 | 0 | 0 | 0 | 0 |
| Dos : étirement max le long du doigt | 1 | 1.19 | 1.4 | 1.6 | 1.82 | 2.04 |
| Paume : compression min | 1 | 0.82 | 0.65 | 0.5 | 0.36 | 0.25 |
| Angle max entre deux anneaux (°) | 0 | 1.2 | 2.4 | 3.6 | 4.8 | 6 |
| Auto-intersections (sommets) | 0 | 0 | 0 | 0 | 0 | 0 |
| Volume du tube / repos | 1 | 1.001 | 1.001 | 1.002 | 1.002 | 1.003 |
| Longueur apparente à l'écran / repos | 1 | 0.84 | 0.53 | 0.37 | 0.24 | 0.13 |
| Aire apparente à l'écran / repos | 1.00 | 0.88 | 0.63 | 0.51 | 0.56 | 0.55 |

- Stabilité de la profondeur (51 étapes de 2 %) : variation maximale de profondeur d'un sommet entre deux étapes 18.2 px natifs (mouvement réel du bout du doigt, pas un saut). L'ordre d'affichage entre le doigt et la paume n'a pas été mesuré image par image, seulement regardé sur l'animation.
- Transitions (51 images) : écart moyen entre deux images consécutives, médiane 0.94 / 255, maximum 2.11 / 255 ; variation maximale d'aire apparente par étape 2.8 %. Aucun fondu d'image : pas de doigt fantôme possible.
- Contact : dans les amplitudes du banc (MCP 90, IPP 100, IPD 80) le bout du majeur N'ATTEINT PAS la paume (pénétration 0, contact jamais déclenché). Vérifié avec une fermeture exagérée hors amplitudes (MCP 70, IPP 135, IPD 95) : pénétration 7,9 px sans contact, 0 avec (plis retenus à 92 %). Il reste alors 6 sommets du bout dans la première phalange (auto-intersection non résolue).
- Performances (PC, CPU seul, main entière) : 1,18 ms avec le majeur en tube, 0,88 ms en N.35, 0,74 ms en N.34. Les indicateurs ne sont pas comptés. AUCUNE mesure sur téléphone.
- Repos : le tube redonne le dessin du dos (bout très légèrement plus pointu que le dessin).

**3. Ce que montrent les planches, sans embellir**
- 20 et 40 % : le doigt part vers l'arrière avec un bout arrondi et son contour ; plus de coupe droite (N.34) ni de bout anguleux et sombre (N.35).
- 60 à 100 % : en vue de dos, il ne reste à voir que la jointure et un petit volume arrondi ; c'est géométriquement juste, mais le rendu de la jointure pliée reste pauvre (pas de tête d'os dessinée).
- Vue de côté et trois-quarts (doigt isolé) : le doigt s'enroule de façon continue, sans cassure ni retournement. Les côtés et la paume sont plats et sombres : ce sont les faces provisoires.

**4. Défauts restants**
1. Faces latérale et palmaire NON dessinées (blocage Chrome) : c'est le premier manque ; sans elles, le rendu anatomique ne peut pas être jugé.
2. Jointures : le correctif est géométrique et un lissage calculé ; il manque le dessin des têtes d'os et des plis palmaires.
3. Racine du doigt quand la jointure MCP se plie : raccord avec la paume encore visible (léger liseré en escalier à la base).
4. Le bout du majeur n'atteint pas la paume dans les amplitudes actuelles : phalange moyenne courte dans S06e (90 px natifs contre 102 attendus d'après P00) ; à trancher avec la main à plat, pas maintenant.
5. Auto-intersection bout / première phalange en fermeture exagérée ; paume modélisée par un simple plan.
6. Épaisseur 0,85 et amplitudes : valeurs de test non sourcées.
7. Pronation et supination de l'avant-bras : toujours non traitées.
8. Autres doigts : encore en N.35 (demi-cylindre) ; généralisation non faite, volontairement.

Planches : `captures/N36_1_comparaison.png`, `N36_2_orientations.png`, `N36_3_surfaces_contact.png`, animation `N36_majeur_animation.gif`. Mesures brutes : sources `rig_S06e_avant_bras_main_continu/banc_N36_mesures.json`, `banc_N36_transitions.json`.

#### N.36, suite du 16/12 à 11h : faces latérale et palmaire DESSINÉES (planche S06m) — banc seulement, src/ inchangé
**Fait.** Planche S06m produite dans ChatGPT (projet Quest, conversation « Génération main manga », S06e joint ; registre entrée 20). Le premier prompt (doigt vertical) a été refusé par le filtre de contenu de ChatGPT ; le second, reformulé (doigt horizontal, attaché à un morceau de main, trois vues empilées : dos, côté, paume), a donné l'image retenue, récupérée en natif 1536 × 1024 (`assets/garcon_profil/S06m_faces_majeur.png`, un seul essai accepté). `tools/prep_faces_doigt.py` redresse les vues côté et paume en bandes (128 × 512 : longueur du doigt × tour), calées sur IPP, IPD et bout (repères `faces_majeur_reference.json`), sans étirement (4,06 px de la planche par px natif de S06e) ; `construire_banc.py` accepte un troisième argument (dossier des faces). Le banc indique maintenant « dessinée » pour les deux faces (`ind().faces_graphiques`).

**Contrôles réellement exécutés (PC, Chromium sans tête, 16/12 11h05).** Géométrie inchangée, donc indicateurs identiques à ceux du tableau ci-dessus (longueurs 0 % d'écart, 0 face inversée, 0 auto-intersection, volume 1,000 à 1,003, saut de profondeur max 18,2 px par pas de 2 %) ; déformation de la main 1,12 ms (N.35 0,80 ; N.34 0,72). Épaisseur DESSINÉE du doigt (vue de côté / largeur du dos) : 0,89 sur la phalange proximale, 0,86 sur la moyenne, 0,74 sur la distale ; la valeur de test 0,85 du tube est donc correcte sauf vers le bout, où le doigt dessiné s'affine davantage (non corrigé). Largeur de la vue palmaire / dos : 0,98 à 1,04. Aucune mesure sur téléphone.

**Écarts de la planche par rapport à la référence (dits à Kenny).** Peau plus claire que S06e (médiane du dos 27, 24, 66 contre 18, 16, 55) : les bandes sont ramenées par code sur la couleur du dos de S06e (même courbe pour les trois vues). Rides dorsales des jointures plus marquées, en forme de lentille, que sur S06e (la vue de dos de la planche n'est PAS utilisée, le dos reste celui de S06e). Jointure MCP hors de la planche : en amont de la commissure, la planche montre le dos de la main et une grosse étoile ; cette zone des bandes est remplacée par la peau de la phalange proximale. Empreinte digitale dessinée sur la pulpe (demandée dans le prompt reformulé), à juger.

**Défauts restants.** Ongle absent de la vue de côté (il n'existe que sur la texture du dos) ; bout du doigt encore trop épais dans le tube ; racine MCP et ouverture du tube visibles en mode isolé ; bandes de 128 × 512 un peu molles en gros plan ; à 60 à 80 %, dans la main, la tête de la jointure reste un bourrelet clair peu dessiné ; orientation gauche / droite de la vue palmaire non vérifiable sur un doigt presque symétrique. Planches : `captures/N36_4_faces_dessinees_orientations.png`, `N36_5_planche_S06m_bandes.png`, `N36_majeur_animation_faces_dessinees.gif`. Les planches N36_1 à N36_3 montrent l'état précédent (faces provisoires).

### N.37 Audit de N.36 (Kenny, 16/12 11h54) : majeur corrigé — banc seulement, src/ inchangé
**Demande.** Solution D poursuivie à titre expérimental ; qualité anatomique et artistique du majeur NON validée. Corriger : bout trop épais et cylindrique, ongle absent de côté, jointures, aspect élastique, compression des chairs, textures sombres et molles, définition des phalanges, continuité entre les faces. Cette itération doit dire si la méthode est assez mûre pour être généralisée. N.36 sauvegardé (étiquette locale `sauvegarde-banc-main-N36` sur 08da50b ; `prototypes/rig/sauvegardes/banc_main_N36_08da50b/`). Aucune nouvelle image générée : la planche S06m suffit. Os, pivots, contrôleurs, tampon de profondeur, occlusion et tests inchangés.

**Corrections faites (implémentées, testées sur PC, NON validées).**
1. *Volume de chaque phalange.* L'épaisseur n'est plus 0,85 × la largeur : elle suit le profil de la vue de côté dessinée (demi-épaisseurs dorsale et palmaire séparées, tous les 2 px, `<doigt>_profil.json` produit par `tools/prep_faces_doigt.py`), ramené à la largeur de S06e. Les renflements des jointures et des pulpes viennent donc du dessin.
2. *Bout du doigt.* Largeur et épaisseur du dernier centimètre d'après la planche, fermeture en dôme (14 px natifs), normales couchées vers l'axe (le bout vu de face n'est plus un disque noir).
3. *Ongle de côté et continuité entre les faces.* Le poids de chaque face dessinée dépend de l'orientation de la surface ET de la vue sous laquelle la phalange est regardée (attribut `va`) : vue de côté, c'est le dessin de côté entier qui s'affiche, avec l'ongle de profil ; vue de dos, le dessin du dos ; entre les deux, fondu progressif.
4. *Compression des chairs.* Pli palmaire plus creux (38 %), pulpes qui gonflent de part et d'autre du pli (20 %), jointure pliée un peu plus large (7 %), tête de l'os éclaircie sous la peau tendue.
5. *Aspect élastique.* La peau du dos glisse : l'allongement du côté tendu est réparti entre les milieux des phalanges au lieu d'étirer la seule jointure. Étirement de la TEXTURE du dos à 100 % : 1,46 (la géométrie s'allonge toujours de 2,14 sur la jointure, c'est l'arc extérieur).
6. *Textures.* Bandes en 256 × 1024 (128 × 512 en N.36), accentuées, couleur ramenée à 60 % seulement vers S06e, assombrissement global du tube retiré (0,84 à 1 devient 0,95 à 1), lissage des rides réduit de moitié.

**Contrôles réellement exécutés (PC, Chromium sans tête, 16/12 vers 12h05, 0 / 20 / 40 / 60 / 80 / 100 %).**
| Indicateur | Résultat |
|---|---|
| Écart de longueur des phalanges | 0 % |
| Faces inversées (espace local) | 0 sur 5 328 |
| Auto-intersections dans les amplitudes | 0 |
| Étirement géométrique du dos | 1 / 1,21 / 1,44 / 1,66 / 1,90 / 2,14 |
| Étirement de la texture du dos (nouveau) | 1 / 1,09 / 1,19 / 1,28 / 1,37 / 1,46 |
| Compression de la paume | 1 / 0,85 / 0,71 / 0,58 / 0,47 / 0,38 (N.36 : jusqu'à 0,25) |
| Volume rapporté au repos | 1,000 à 1,033 (les pulpes gonflent) |
| Saut de profondeur max par pas de 2 % | 18,2 px natifs |
| Fermeture exagérée (70 / 135 / 95) | pénétration 7,9 px sans contact, 0 avec (k = 0,919) ; 5 sommets en auto-intersection (21 sans) |
| Déformation de la main entière | 1,34 ms (N.36 1,12 ; N.35 0,77 ; N.34 0,73) |
Aucune mesure sur téléphone. Les anciens compteurs du banc sont conservés.

**Jugement honnête.** Nettement mieux en vues de côté, trois-quarts et paume (ongle de profil, pulpes, plis, phalanges lisibles, bout aminci). EN VUE DE DOS DANS LA MAIN, entre 40 et 80 %, le gain est faible : le doigt plié reste une languette lisse. À la taille réelle du personnage (1 px du rig = 1 px), N.36 et N.37 ne se distinguent presque pas et le doigt se lit correctement.

**Défaut structurel et alternative.** Quand la phalange s'incline vers l'observateur ou s'en éloigne, on n'a aucun dessin fait pour cet angle : le moteur comprime le dessin du dos, fait pour être vu de face. Aucun réglage du tube ne crée le dessin manquant (jointure vue du dessus, phalange en raccourci). Poursuivre les retouches du tube ne corrigera pas ce point. Alternative proposée : garder le volume, la profondeur et l'occlusion tels quels (mûrs), et ajouter UN correctif dessiné par famille de pose (jointure pliée vue de dos), plaqué sur le tube et piloté par l'angle, comme les correctifs d'épaule, de coude et de genou ; ou accepter le rendu actuel pour les vues où la main est petite et réserver les dessins dédiés (main à plat, poing, prise) aux poses tenues en gros plan.

**Autres défauts restants.** Bout du doigt un peu sombre au repos dans la main (fermeture du tube) ; racine MCP en fondu visible en mode isolé ; empreinte digitale de la planche à juger ; orientation gauche / droite de la vue palmaire non vérifiable. Planches : `captures/N37_1_comparaison.png`, `N37_2_quatre_vues.png`, `N37_3_details.png`, `N37_4_taille_reelle.png`, `N37_majeur_animation.gif`.

### N.38 Jointure pliée dessinée (Kenny, 16/12 12h15) : correctif anatomique local piloté par l'angle — banc seulement, src/ inchangé
**Demande.** Option « Dessiner la jointure pliée ». Corriger le défaut structurel du majeur plié (vue de dos, raccourci) sans perdre N.37 ; correctif local adapté à l'angle, transitions progressives, continuité, anti-pénétration conservée, méthode paramétrable pour l'index, l'annulaire et l'auriculaire (pas le pouce). N.37 sauvegardé (étiquette locale `sauvegarde-banc-main-N37` sur bafe42c ; `prototypes/rig/sauvegardes/banc_main_N37_bafe42c/`).

**Méthode (implémentée, testée sur PC, NON validée).**
1. Le banc rend le majeur isolé, IPP à 90°, caméra face à la jointure (rendu R22), ET la carte de surface du même rendu : pour chaque pixel, sa position sur le doigt (distance le long du doigt, angle autour ; `aff({carte:true})`, `fboURL()`).
2. ChatGPT (projet Quest, registre entrée 21) redessine ce rendu en gardant la silhouette : dessin S06n (`assets/garcon_profil/S06n_jointure_pliee.png`). Essai 1 (doigt vertical) refusé par le filtre ; essai 2 (doigt horizontal, attaché à un morceau de main) accepté. Silhouette respectée à 1 ou 2 px.
3. `tools/prep_correctif_jointure.py` reporte le dessin sur la surface du doigt grâce à la carte : pièce de 128 × 256 en coordonnées de surface (le long du doigt × tour, face dorsale, ±1,1 rayon de zone autour de l'articulation), bords fondus, couleur ramenée à 60 % vers S06e.
4. Le tube plaque cette pièce sur l'IPP et, à l'échelle de sa zone, sur l'IPD ; son poids suit l'angle de chaque articulation (nul sous 10°, plein vers 75°), donc aucune bascule. Elle est attachée à la peau : elle se voit sous tous les angles de vue. Bouton « Jointure pliée dessinée (N.38) ». La MCP n'est pas traitée (elle appartient à la pièce de la paume).
Paramètres par doigt : position des articulations, rayons des zones, largeur ; la même pièce se réutilise sur un autre doigt long par simple mise à l'échelle (NON fait : généralisation interdite avant validation). Pouce exclu.

**Contrôles réellement exécutés (PC, Chromium sans tête, 16/12 vers 12h25).** Géométrie identique à N.37 : écart de longueur 0 %, 0 face inversée sur 5 328, 0 auto-intersection dans les amplitudes, étirement de la texture du dos 1 à 1,46, volume 1,000 à 1,033, saut de profondeur max 18,2 px par pas de 2 %. Contact : fermeture exagérée 7,9 px de pénétration sans contact, 0 avec (k = 0,919). Animation lente (101 pas de 1 %) : écart moyen entre deux images consécutives, médiane 0,04 et max 0,10 / 255 dans la main, médiane 0,25 et max 0,35 en trois-quarts isolé : aucun saut. Déformation de la main 1,43 ms avec ou sans correctif (une texture de plus côté carte graphique, non mesurée). Aucune mesure sur téléphone.

**Jugement honnête.** Caméra face à la jointure et en trois-quarts : la jointure pliée est maintenant dessinée (dôme osseux, plis de tension), elle apparaît progressivement. EN VUE DE DOS DANS LA MAIN : gain réel mais modeste (plis visibles au bout du moignon de 40 à 80 %), parce que dans cette vue l'IPP est presque de profil et que le défaut restant n'est plus dans le doigt : c'est la jonction avec la main. La tête du métacarpien (MCP) fait partie du dessin fixe de la paume : elle ne saille pas quand le doigt plie, la racine du doigt se termine par un bord sombre irrégulier, et à 100 % le doigt disparaît derrière la paume en laissant une encoche plate. À taille réelle (1 px du rig = 1 px), N.37 et N.38 ne se distinguent pas.

**Ressource suivante identifiée (non produite).** Pièce : dos de la main autour de la jointure MCP du majeur, doigt plié (tête du métacarpien saillante, peau tendue, creux de part et d'autre, départ de la phalange proximale en raccourci). Orientation : vue de dos, celle de S06e, même cadrage. Zones à dessiner : de 60 px natifs en amont de la MCP à 40 px en aval, sur la largeur du doigt plus les deux commissures voisines. Usage : correctif de la pièce de la paume piloté par la flexion de la MCP (même méthode : rendu du banc + carte, retouche, report). Elle servira aussi au poing.

**Défauts restants.** Motif du dôme un peu « lentille » sur l'IPD (pièce de l'IPP réutilisée) ; empreinte digitale de la planche S06m à juger ; bout du doigt un peu sombre au repos ; racine en fondu visible en mode isolé. Planches : `captures/N38_1_dans_la_main.png`, `N38_2_quatre_vues.png`, `N38_3_jointure.png`, `N38_4_taille_reelle.png`, `N38_majeur_animation_lente.gif`.

### N.39 N.38 validé comme preuve de faisabilité (Kenny, 16/12 12h39) : main à plat candidate, performances décomposées, niveaux de détail spécifiés — banc seulement, src/ inchangé
**Décision de Kenny.** N.38 VALIDÉ « comme preuve de faisabilité intermédiaire de la méthode anatomique 2,5D ». Priorité : main à plat pour les pompes. Pas de génération pour la base du majeur : à traiter avec le poing. N.38 sauvegardé (étiquette locale `sauvegarde-banc-main-N38` sur 8770511 ; `prototypes/rig/sauvegardes/banc_main_N38_8770511/`). Ordre ensuite : 1 poing fermé et base des doigts, 2 préhension des équipements, 3 généralisation aux autres doigts, 4 validation de la main complète, 5 intégration progressive au moteur, 6 tests mobiles, 7 pieds et orteils.

**Défauts résiduels du majeur (documentés, non corrigés).** Jointures encore un peu mécaniques (motif de dôme de la pièce S06n, réutilisé tel quel sur l'IPD) ; plis cutanés trop marqués (bandes S06m et pièce S06n) ; base du doigt peu dynamique (la tête du métacarpien appartient au dessin fixe de la paume, racine en bord sombre, encoche plate à 100 %) : à traiter avec le poing fermé pour mutualiser le correctif (ressource S06p spécifiée en N.38) ; gain graphique limité dans la main complète vue de dos ; aucune amélioration perceptible à taille réelle depuis N.36 ; performances mobiles non mesurées.

**Main à plat S06f (DESSINÉE, présentée, NON validée, NON découpée, rien d'intégré).** ChatGPT, projet Quest, registre entrée 22, S06e joint. Avant-bras vertical + main à plat en UN dessin continu ; vue de côté du personnage tourné vers la gauche, élévation d'environ 15° pour garder lisibles le dos de la main et les cinq doigts ; auriculaire au premier plan, pouce du côté éloigné. Essai 1 écarté (jointures en anneaux, ombre au sol), essai 2 = retouche locale (silhouette conservée, IoU 0,975) : `assets/garcon_profil/S06f_main_a_plat_candidate.png` (1024 × 1536 natif). Planche `captures/N39_main_a_plat_candidate.png`.
Contrôles faits : couleur de peau médiane 21, 19, 67 contre 23, 20, 65 pour S06e ; avant-bras de 374 px en haut à 220 px au poignet (S06e : 405 à 268, mais vu de dos et non de côté, donc non comparable directement) ; longueur du poignet au bout du majeur environ 720 px. Proportions jugées à l'œil seulement : les longueurs d'os ne pourront être contrôlées qu'au découpage (repères MCP, IPP, IPD de chaque doigt).
Réserves dites à Kenny : à petite taille la silhouette (membre vertical + extrémité à plat) peut se lire comme un pied ; le pouce est presque caché ; l'auriculaire paraît presque aussi long que ses voisins ; l'élévation de 15° est un écart assumé au profil strict de P00.
Prévu si validée (NON fait) : mêmes identifiants, mêmes longueurs d'os et mêmes contrôleurs ; le dessin est une représentation de pose pilotée par les 15 os (doigts déplaçables un à un par leurs zones souples) ; contacts paume / doigts / sol calculés sur le squelette (plan du sol), jamais sur le dessin.

**Performances : les mesures sont-elles comparables ?** Oui pour ce qu'elles mesurent, non comme coût total. 0,70 (N.34), 0,80 (N.35) et 1,43 ms (N.38) sont toutes le temps moyen de la même fonction `deforme()` du banc, sur le même PC, en JavaScript ; d'une session à l'autre la même configuration varie d'environ ±0,05 ms. Elles couvrent la résolution du squelette, la déformation des surfaces et les contacts. Elles NE couvrent PAS l'occlusion, les correctifs graphiques ni le rendu, qui sont faits par la carte graphique. Décomposition mesurée le 16/12 vers 12h45 (PC, majeur à 60 %, moyenne de 300 à 400 passes) :
| Poste | N.34 | N.35 | N.38 |
|---|---|---|---|
| Résolution du squelette de la main (6 chaînes) | 0,22 | 0,22 | 0,22 |
| Déformation des surfaces à plat ou en demi-cylindre | ≈ 0,47 | ≈ 0,55 | ≈ 0,57 |
| Surface du majeur en volume complet (anneaux, glissement de la peau, coordonnées) | 0 | 0 | 0,50 |
| Contacts (test du majeur contre la paume ; 11 passes de plus quand il se déclenche) | 0 | 0 | 0,05 |
| Total `deforme()` (5 séries) | 0,67 à 0,71 | 0,77 à 0,78 | 1,31 à 1,41 |
| Occlusion (tampon de profondeur), correctifs graphiques (textures), rendu | carte graphique : NON mesurés | idem | idem |
Le rendu du banc de test passe par un moteur de rendu logiciel (165 à 190 ms par image en volume) : chiffre NON représentatif d'un téléphone, à ne pas utiliser. Les indicateurs du banc (78 ms) ne tournent pas en jeu. Projection prudente : quatre doigts longs en volume complet coûteraient environ 2 ms de plus sur ce PC, avant toute optimisation. Aucune mesure sur téléphone.

**Niveaux de détail (SPÉCIFIÉS, non construits).** Principe : le squelette, les angles, les longueurs et les contacts sont calculés de la même façon à tous les niveaux ; seul l'habillage change. Les contacts se résolvent sur les os avant le choix du niveau, donc leur résultat ne dépend jamais du niveau.
| Niveau | Quand | Ce qui est affiché |
|---|---|---|
| A, complet | main grande à l'écran (gros plan, démonstration, plus d'environ 3 px d'écran par px du rig) | volume complet, faces dessinées, correctif de jointure, glissement de la peau |
| B, courant | taille normale du personnage | volume avec moitié moins d'anneaux et 12 points par tour, faces dessinées, SANS correctif de jointure ni glissement (imperceptibles à cette taille d'après N.37 et N.38) |
| C, lointain | personnage petit ou main peu visible | dessin de pose (main à plat, poing, prise) déformé par les os, profondeur par phalange, sans tube |
Le seuil entre niveaux sera fixé par des comparaisons d'images à taille réelle, pas à l'œil.
**Optimisations simples identifiées (non faites).** Ne recalculer une main que si ses angles ont changé ; ne recalculer les coordonnées de texture du dos que si une articulation a bougé ; supprimer les recherches répétées dans la boucle des anneaux (`findIndex`, appels doubles à `axe()`) ; réutiliser les tableaux au lieu d'en créer à chaque image dans `courbe()` ; résoudre le contact seulement quand la somme des flexions dépasse le seuil où il peut se produire.

### N.40 Audit de N.39 (Kenny, 16/12 12h49) : retouche ciblée de la main à plat — dessin seulement, banc et src/ inchangés

**Décision de Kenny.** Direction artistique de l'essai 2 validée, découpage PAS validé : la main « ressemble trop à un pied » à la taille réelle. Choix « Retoucher pouce et doigts ». Les trois niveaux de détail de N.39 sont conservés tels quels (mêmes données anatomiques, mêmes contacts, mêmes mouvements ; différences surtout graphiques ; infrastructure non construite).

**Fait (16/12, 12h51 à 12h55).** UNE retouche dans ChatGPT (projet Quest, registre entrée 23), essai 2 joint, « Change ONLY the hand » : pouce visible du côté éloigné (écarté d'environ 40°, deux phalanges, ongle, séparé de l'index par du blanc), auriculaire raccourci et affiné, doigts légèrement écartés, jonction paume / poignet moins « talon », jointures sans anneaux, ni sol ni ombre. Fichier : `assets/garcon_profil/S06f_main_a_plat_corrigee.png` (1024 × 1536 natif, essai 3). L'essai 2 reste `S06f_main_a_plat_candidate.png`.

**Contrôles (PC, sur les images).** Avant-bras identique à l'essai 2 (bords à 0 ou 1 px près aux lignes 200, 600, 900 et 1000) ; silhouettes essai 2 / essai 3 : IoU 0,926 (la différence est la main) ; peau médiane 20, 17, 61 contre 20, 17, 64. Cinq doigts comptables, pouce distinct. Planche `captures/N40_main_a_plat_corrigee.png` : essai 2, corrigé, gros plans, taille réelle (1 et 2 px par px du rig, échelle de S06e supposée, 5,12), montage d'étude sur le personnage du labo en position haute de pompe.

**Le montage d'étude est un COLLAGE, pas le rig** : avant-bras du rig effacé, dessin collé sous le coude à l'échelle du rig, bas de la main posé sur la ligne du sol. Il montre la lecture d'ensemble et la proportion, rien d'autre.

**Défauts résiduels (dits à Kenny).** À 1 px par px du rig le pouce reste petit et la lecture « main » tient surtout aux doigts écartés ; le talon de la paume est atténué, pas supprimé ; l'index paraît presque aussi long que le majeur ; le relief des tendons du dos de la main est un peu plus lisse que dans l'essai 2 ; dans le montage le coude n'est pas raccordé, le bras éloigné est celui du rig (ancienne main) et la main paraît un peu grande (échelle à confirmer au découpage) ; longueurs d'os non vérifiées ; aucune mesure mobile.

**Préparation des contacts (SPÉCIFIÉ, non implémenté).** Points d'appui prévus au découpage : talon de la paume (deux points, thénar et hypothénar), têtes des métacarpiens 2 à 5, pulpes des cinq doigts. La main est ancrée au sol par ces points (aucun glissement), le poignet absorbe la variation d'angle de l'avant-bras pendant la pompe (extension variable), les doigts gardent leurs trois phalanges pilotées par les 15 os existants. S06f reste une représentation pilotée par le squelette, jamais une image fixe qui le remplace.

**En attente** de la validation artistique de Kenny avant découpage. Ensuite : découpage dans le banc, puis poing fermé, puis préhension. Pieds suspendus.

### N.41 Raccord du bras porteur dans le montage de pompe (Kenny, 16/12 13h06) : montage d'étude seulement, banc et src/ inchangés, aucune génération

**Décision de Kenny.** La main S06f corrigée est « bonne dans l'ensemble ». Le défaut restant est le raccord de l'avant-bras dans le montage (effet de collage, double avant-bras). Correction ciblée de ce point seul, sans nouvelle itération des doigts.

**Diagnostic du montage N.40.** Trois causes, toutes dans le collage et non dans le dessin : 1. l'avant-bras du rig était incliné (coude plié vers l'arrière) alors que S06f est vertical, donc les deux axes se croisaient au coude ; 2. l'effacement de l'ancien avant-bras laissait son bord droit et son halo (la « double lecture ») ; 3. la pièce collée n'avait pas le halo violet du rendu du labo et commençait par une coupe nette.

**Correction (par code, 16/12 vers 13h10, AUCUNE image générée, S06f inchangé).** 1. Pose du labo modifiée pour le test seulement (cible de la main proche placée sous l'épaule à 40 px du sol au lieu de 70) : le bras du rig est tendu et vertical, position haute réelle. 2. S06f est placé à l'échelle du rig (5,12 px natifs par px du rig), bas de la main sur le sol, centré sur l'avant-bras du rig sous le coude (largeurs mesurées : rig 109 à 115 px d'écran, S06f 93 à 113, sans mise à l'échelle). 3. Fondu vertical de 85 px d'écran sous le coude entre le bras du rig et S06f ; tout ce qui reste de l'ancien avant-bras et de l'ancienne main en dessous est retiré. 4. Halo violet reconstruit autour de la pièce. Le raccord poignet / avant-bras n'a pas de couture : c'est le dessin S06f d'un seul tenant.

**Planche** `captures/N41_bras_porteur_pompe.png` : montage précédent, montage corrigé, gros plans poignet et coude, personnage complet, version réduite. Scripts : sources `rig_S06f_main_a_plat/` (lab2.cjs, m41.py, pl41.py).

**Défauts résiduels (dits à Kenny).** C'est toujours un montage : le vrai raccord du coude sera celui du rig après découpage. L'avant-bras de S06f est plus lisse (moins de stries musculaires et d'étoiles) que le haut du bras du rig, la transition de style se voit en gros plan ; le coude n'a pas de relief propre (olécrane) ; l'avant-bras et la main ÉLOIGNÉS ne sont pas dessinés sous le coude ; le halo reconstruit est une approximation ; échelle et longueurs d'os à confirmer au découpage ; position haute seulement (aucune descente, donc l'extension variable du poignet n'est pas montrée) ; aucune mesure mobile.

**En attente** de la validation de la lecture du bras porteur par Kenny avant découpage.

### N.42 Découpage de la main à plat S06f et tests de pompe (Kenny, 16/12 13h13) : banc seulement, src/ inchangé, aucune génération

**Décision de Kenny.** Lecture du bras porteur N.41 validée, découpage de S06f autorisé dans le banc. Pas de nouvelle main ni de retouche de l'avant-bras ; la différence de texture entre le bras et l'avant-bras est acceptée à ce stade. Squelette non reconstruit.

**État : IMPLÉMENTÉ dans un banc dédié, TESTÉ sur PC, NON validé par Kenny, RIEN dans le moteur.** N.41 étiqueté (`sauvegarde-banc-main-N41`, local). Le banc de la main vue de dos (N.38) n'est pas modifié.

**Fichiers.** `tools/prep_main_plat.py` + `assets/garcon_profil/main_plat_reference.json` (découpage) ; `banc_main/banc_plat_modele.html` + `banc_main/construire_banc_plat.py` → `dist/banc_main_plat.html` (un fichier, 0,2 Mo) ; `assets/garcon_profil/pompe_cinematique_labo.json`. Construction : `python3 tools/prep_main_plat.py assets/garcon_profil/S06f_main_a_plat_corrigee.png <découpage>` puis `python3 banc_main/construire_banc_plat.py <découpage> dist/banc_main_plat.html assets/garcon_profil/pompe_cinematique_labo.json`. Banc publié à part : https://claude.ai/artifact/8Z1g5At9E8DmQgrJeVTVLk. API de test : `window.__plat` (`set(pose, descente)`, `mes()`, `aff()`, `vue()`, `chronoDetail()`, `fboURL()`).

**1. Découpage.** Six pièces : paume + poignet + avant-bras, pouce, index, majeur, annulaire, auriculaire. Les limites entre doigts suivent les traits d'encre (partage des eaux à partir des axes des doigts). Racines fondues sur 80 px natifs autour des jointures. Les parties d'un doigt cachées par un doigt plus proche ne sont PAS dessinées : elles sont prolongées par code (index 76 px, majeur 505, annulaire 3 112, pouce 8). Reconstruction au repos : écart moyen 0,010 / 255, 154 pixels sur 505 785 au-delà de 8 / 255.

**2. Pivots et zones souples.** Les 15 os existants (14 phalanges + métacarpien du pouce), mêmes identifiants et mêmes contrôleurs que le banc de la main vue de dos. Pivots posés à l'œil sur les plis dessinés (± 8 px) ; poignet, CMC du pouce et MCP estimés. Zones souples : rayon = 0,55 × largeur du doigt à l'articulation ; poignet 110 px natifs de part et d'autre de la ligne du poignet, centre de pliage à 80 % vers le bord palmaire (réglage du banc, trouvé par essais : 141 triangles retournés en position basse avec un centre au milieu, 7 avec ce réglage).
**Constat sur les longueurs (os NON modifiés).** À l'échelle de S06e (5,12 px natifs par px du rig), les doigts longs sont DESSINÉS plus longs que les os : index × 1,13 / 1,17 / 0,97, majeur × 1,19 / 1,32 / 1,14, annulaire × 1,25 / 1,29 / 1,19 ; le pouce (× 0,80 / 0,68 / 1,01) et la base de l'auriculaire (× 0,67) sont plus courts (raccourci de la perspective en partie). Du poignet au bout du majeur : 136,7 px du rig dessinés contre 122,9 pour les os, soit 11 % de trop. C'est un écart du DESSIN, à arbitrer par Kenny (accepter, ou réduire la main par une retouche) ; aucun os n'a été adapté.

**3. Modèle de mouvement (vue de côté, caméra relevée de 15°).** La main reste posée, l'avant-bras tourne autour du poignet. Lever (extension) ou appuyer (flexion) un doigt tourne dans le plan du dessin ; l'écartement tourne dans le plan du sol : raccourci à l'écran, décalage de sin 15°, profondeur modifiée. Profondeur par pièce (pouce le plus loin, auriculaire le plus près) et tampon de profondeur (cœur opaque puis frange), comme le banc N.35. **Non porté dans cette vue** : le volume complet en tube du majeur (N.36 à N.38) et le correctif de jointure dessiné, faits pour la vue de dos.

**4. Mobilité individuelle (planche N42_2).** Index, majeur, annulaire, auriculaire levés seuls de 28°, pouce écarté seul, doigts écartés, resserrés, en griffe : 0 triangle retourné sauf la griffe (47). Défauts visibles : un doigt levé croise les doigts plus éloignés ; voile flou à la racine d'un doigt levé (la paume n'a pas de dessin sous les racines) ; parties cachées prolongées par code.

**5. Contacts.** Neuf points d'appui : talon de la paume (thénar, hypothénar), têtes des métacarpiens 2 et 5, pulpes des cinq doigts ; plus deux points de contrôle sous chaque doigt long. Le sol sous chaque point est sa hauteur au repos, corrigée de sa profondeur. Anti-pénétration : une flexion qui ferait passer un doigt sous le sol est retenue par dichotomie (appui forcé de 20° : retenu à 0 %, pénétration 0). Un doigt levé est signalé « levé », un doigt écarté « déplacé ».

**6. Pompe.** Cinématique lue sur le SOLVEUR DU LABO, moteur inchangé (pose de test « pompe », pointes de pieds fixes, main proche fixée au sol, 13 instants) : coude 176° → 91° → 51° ; l'avant-bras penche de 2° → 40° → 49,5° vers l'arrière, donc extension du poignet 88° → 50° → 40,5°. **Dans le banc, sur 101 pas de la descente : glissement des 9 appuis 0 px, pénétration 0, décollement 0 ; 7 triangles retournés au plus (position basse) ; compression locale forte derrière le talon de la paume.** Amplitude du poignet seule : propre de −8° à +45° ; plis à partir de +60° ; inutilisable au-delà de −15° (extension supérieure à 100°, hors amplitude humaine).
**Personnage complet (planche N42_3, animation) : MONTAGE D'ÉTUDE, pas le moteur.** Le labo rend le personnage deux fois (avec et sans le bras proche), le banc rend l'avant-bras et la main à l'inclinaison voulue, un script les assemble avec un fondu sous le coude. Le bras ÉLOIGNÉ est celui du labo, non masqué : son avant-bras et sa main (ancienne représentation) passent sous le sol. La main proche est fixe par construction du montage : la tenue des appuis dans le MOTEUR reste à démontrer à l'intégration.
**Constats sur le mouvement.** 1. Dans le moteur le coude plie dans le plan du profil, donc l'avant-bras se couche jusqu'à 49,5° (une pompe réelle garde l'avant-bras plus vertical, coudes écartés hors du plan) : à arbitrer avec l'animation des pompes, pas ici. 2. Le bras dessiné par le labo est décalé de 30 à 40 px du rig, au niveau du coude, par rapport à la ligne coude → poignet de ses os : le montage suit le dessin (inclinaison jusqu'à 59,7°), à examiner dans le module du bras. 3. En position basse, encoche derrière le talon de la paume et bosse sur le dessus du poignet : le dessin est fait pour 90° d'extension.

**7. Performances (PC seulement, `deforme()` du banc, 31 806 triangles).** 2,92 ms au premier jet, **0,70 ms** après une optimisation simple (inclinaison lue une fois par image, poids de l'avant-bras calculés une fois) ; chaînes et contacts 0,17 ms ; 2,7 ms quand le solveur de contact retient les quatre doigts à la fois (12 itérations chacun, optimisable). Rendu et occlusion non mesurés (carte graphique). Aucune mesure mobile. Les trois niveaux de détail de N.39 restent spécifiés, non construits.

**8. Défauts secondaires inscrits (à traiter dans leurs modules, pas maintenant).** Chaussures qui flottent au-dessus du sol ; contacts des pieds et des orteils ; avant-bras et main éloignés incomplets (ancienne main, sous le sol) ; superpositions résiduelles du short ; variations d'intensité du halo violet ; différence de texture entre le bras et l'avant-bras. Voir la matrice.

**Planches** `captures/N42_1_decoupage_pivots_reconstruction.png`, `N42_2_mobilite_contacts.png`, `N42_3_pompe_trois_positions.png`, `N42_banc_pompe.gif`, `N42_personnage_pompe.gif`, archive `N42_main_a_plat_2026-12-16.zip`. Sources et scripts : `rig_S06f_main_a_plat/N42/`.

**En attente** de la validation fonctionnelle de Kenny. Ensuite : poing fermé, puis préhension des équipements.

### N.43 Deuxième main et coordination des deux bras (Kenny, 16/12 13h51) : banc seulement, src/ inchangé, UNE génération (S06g)
**Demande.** Kenny ne valide pas encore la pompe complète : la main éloignée restait verticale et traversait le sol. Il demande une main éloignée anatomiquement orientée (pas un simple miroir), deux chaînes de bras indépendantes, l'occlusion entre les deux mains, l'analyse de l'écart de longueur des doigts, la reprise des défauts de la main, et de distinguer banc, montages et moteur. N.42 est conservé comme référence (étiquette locale `sauvegarde-banc-main-N42`, `prototypes/rig/sauvegardes/banc_main_plat_N42/`, artifact N.42 inchangé).

**Statut : implémenté HORS moteur, testé sur PC, NON validé. `rig/src/` inchangé. Rien n'est intégré au moteur : dans le moteur, la main éloignée est toujours l'ancienne main vue de dos.**

**Main éloignée S06g.** Le réemploi des pièces de S06f (doigts déplacés et réordonnés par code) a été essayé puis écarté : ruptures à la racine des doigts et paume du mauvais côté. Un dessin dédié a été demandé à ChatGPT (projet Quest, registre entrée 24) à partir de S06f : main DROITE vue du côté du pouce, pouce au premier plan, auriculaire presque caché. Un seul essai, récupéré en natif 1024 × 1536 ; avant-bras identique à S06f à 1 px près aux lignes 200, 600, 900 et 1000. `assets/garcon_profil/S06g_main_a_plat_eloignee.png`, repères `main_plat_eloignee_reference.json` (posés à l'œil ; l'auriculaire, presque caché, est estimé). Le dessin n'a PAS été validé artistiquement par Kenny.

**Banc à deux mains.** `banc_main/banc_deux_mains_modele.html` + `construire_banc_deux_mains.py` → `dist/banc_deux_mains.html`. Chaque main est une instance séparée : ses 15 os, sa pose, ses 9 points d'appui, son solveur de contact, ses maillages. Chaque bras est résolu séparément : seule l'ÉPAULE vient du solveur du laboratoire (relevé `assets/garcon_profil/pompe_cinematique_deux_bras.json`, 13 instants, moteur inchangé) ; coude, avant-bras et poignet sont calculés dans le banc (bras à deux os, coude vers les pieds comme dans le moteur). Écart avec les coudes du labo : 2 px natifs au plus. La main éloignée est décalée de (−4,9 ; −38,7) px natifs, soit le décalage des épaules du personnage dans le moteur (−0,95 ; −7,56 px du rig) : les mains ne sont pas écartées pour être vues, la main éloignée est donc presque entièrement cachée. Un curseur de DIAGNOSTIC multiplie ce décalage pour la voir entière ; il ne change pas le rendu normal. Occlusion : un seul tampon de profondeur pour les deux mains ; l'ordre des pièces de la main éloignée est inversé (auriculaire au fond, pouce devant) ; écarter un doigt vers le pouce l'éloigne de l'observateur pour la main proche et l'en rapproche pour la main éloignée. La main éloignée est assombrie à 78 % pour la lecture (choix à valider, bouton pour le retirer).

**Défauts de la main repris (les deux mains).** 1. Voiles flous aux racines : la paume se prolonge sous chaque racine et finit par un bord net et arrondi. 2. Surfaces cachées : la partie d'un doigt cachée par un voisin reprend en miroir le dessin de son côté visible (sans les reflets) ; la paume est prolongée sous les racines recouvertes. Ces surfaces restent calculées, NON dessinées. 3. Encoche du poignet et triangles retournés : l'articulation (ancrage du bras) reste à 0,8 de la ligne du poignet, la peau se plie autour d'un centre à 0,9, la zone souple fait 220 px côté avant-bras et 130 px côté main (le talon de la paume ne bouge plus). Résultat : 0 triangle retourné sur toute la pompe (7 dans N.42), encoche réduite, pas supprimée. 4. Filets parasites : la cellule d'un doigt est limitée à 1,25 fois sa demi-largeur médiane. Reconstruction de S06f : 579 pixels au-delà de 8 / 255 (154 dans N.42, à cause des bords nets ajoutés) ; S06g : 1695.

**Mesures dans le banc, descente puis remontée, 201 pas (PC, px natifs).**
| | Main proche | Main éloignée |
|---|---|---|
| Glissement des 9 appuis | 0.00 | 0.04 |
| Pénétration / décollement | 0.00 / 0.00 | 0.00 / 0.02 |
| Appuis posés au minimum | 9 sur 9 | 9 sur 9 |
| Triangles retournés | 0 sur 22214 | 0 sur 22422 |
| Extension du poignet (haute, intermédiaire, basse) | 87.8°, 50.1°, 40.5° | 87.8°, 50.2°, 41.2° |
| Coude | 176°, 91°, 51° | 176°, 91°, 51° |

Profondeurs des deux mains disjointes sur toute la pompe : oui. Aller et retour : même état au même instant. Indépendance : chaque pose appliquée à une seule main laisse l'autre à 9 appuis et 0 px ; poignet proche forcé de 12° : proche 38.1°, éloignée 50.2°. Mobilité (doigt levé seul, écartés, resserrés, pouce) : 0 triangle retourné sur les deux mains ; griffe : 44 (proche) et 7 (éloignée). `deforme()` des DEUX mains : 2.02 ms à mi-course, 3.92 ms en griffe, 6.07 ms avec le solveur actif sur huit doigts (N.42 : 0,70 ms pour une main ; le coût par main a monté avec la zone souple plus large). Rendu et occlusion non mesurés. Aucune mesure sur téléphone.

**Diagnostic des longueurs des doigts (rien n'est appliqué, aucun os modifié).** 1. Anatomie : les os viennent de S06e, calée sur P00. 2. Perspective : un doigt posé et pointé vers l'avant n'est pas raccourci ; seul l'écartement en profondeur raccourcit. Elle explique le pouce (×0,68 à ×0,83) et la base de l'auriculaire, jamais un rapport supérieur à 1. 3. Dessin contre squelette : la paume dessinée correspond aux os (×0.98) ; les doigts longs de S06f sont dessinés ×1.10 (index), ×1.21 (majeur), ×1.24 (annulaire) ; sur S06g ×1.31 et ×1.22 (annulaire et auriculaire non fiables, presque cachés). La phalange moyenne est la plus allongée (×1,17 à ×1,38), au-delà de l'incertitude du repérage (± 13 %). 4. Pivots : les MCP sont estimées ; les avancer raccourcirait la paume qui correspond déjà ; l'erreur de pivot n'explique qu'une petite part. 5. Marges : 45 px natifs en amont de chaque jointure, 40 après le bout, hors mesure. PROPOSITION soumise à Kenny : A garder les os et faire raccourcir les doigts des deux dessins par retouche ciblée (recommandé) ; B garder les dessins (le bout du majeur avance d'environ 15 px du rig, 3 px à l'écran, au changement de dessin) ; C comprimer par code (ongles et plis écrasés).

**Montage d'étude du personnage complet (statique, pas le moteur).** `comp43.py` : rendu du labo (13 instants, trois calques) + les deux avant-bras et mains du banc sous les coudes ; l'ancienne main éloignée du labo est remplacée, aucun membre n'est supprimé. Les avant-bras du banc y sont inclinés d'après la silhouette dessinée du labo (jusqu'à 59°), pas d'après les os (49,5°), à cause du décalage connu entre le bras dessiné et ses os.

**Défauts résiduels.** Main éloignée : dessin non validé ; doigt levé seul encore imparfait à la racine (index et majeur) ; auriculaire et annulaire repérés avec peu de précision ; surfaces cachées calculées, non dessinées. Les deux mains : encoche derrière le talon réduite mais visible en position basse ; griffe avec triangles retournés ; doigts longs trop longs (ci-dessus) ; tube du majeur et correctif de jointure non portés dans cette vue. Lecture : les deux mains presque superposées peuvent se lire comme une main à doigts nombreux à taille réelle ; l'assombrissement aide, sans le régler. Moteur : coude plié dans le plan du profil (avant-bras couché à 49,5°), bras dessiné décalé de ses os, main à 4 px du rig au-dessus du sol en position haute dans le labo (bras tendu au maximum), pieds non traités.

**Fichiers.** Planches `captures/N43_1_main_eloignee_decoupage_appuis.png`, `N43_2_pompe_deux_mains.png`, `N43_3_diagnostic_longueurs_doigts.png`, animations `N43_banc_pompe_deux_mains.gif`, `N43_personnage_pompe_deux_mains.gif`, archive `N43_deux_mains_2026-12-16.zip`. Scripts et découpages : `sources/…/rig_S06f_main_a_plat/N43/`. Commandes : `python3 tools/prep_main_plat.py assets/garcon_profil/S06f_main_a_plat_corrigee.png <proche>` ; `python3 tools/prep_main_plat.py assets/garcon_profil/S06g_main_a_plat_eloignee.png <éloignée> assets/garcon_profil/main_plat_eloignee_reference.json` ; `python3 banc_main/construire_banc_deux_mains.py <proche> <éloignée> dist/banc_deux_mains.html assets/garcon_profil/pompe_cinematique_deux_bras.json`. Le banc N.42 (`construire_banc_plat.py`) n'est plus reconstructible à l'identique avec le découpage actuel : utiliser sa sauvegarde.

### N.44 Continuité des deux bras en pompe (Kenny, 16/12 16h17) : banc et assemblage d'étude, src/ inchangé, aucune génération

**Demande.** Pompe de N.43 non validée : « les bras semblent encore mal assemblés, comme si plusieurs ressources graphiques avaient été collées ensemble ». Diagnostic des deux chaînes complètes, en séparant montage, banc et moteur ; correction des raccords du coude et de l'avant-bras sans halo masquant, sans fondu excessif, sans membre supprimé ; mains, os, contrôleurs et contacts conservés.

**État : IMPLÉMENTÉ dans le banc et dans l'assemblage d'étude, TESTÉ sur PC, NON validé par Kenny, RIEN dans le moteur.** N.43 conservé (étiquette locale `sauvegarde-banc-deux-mains-N43`, artifact N.43 intact).

**1. Diagnostic.** Mesures sur le rendu du labo SANS halo (`R.opts.bakedGlowA = 0` à l'exécution, moteur inchangé), 13 instants, px du rig.

| Cause | Où | Mesure | Traitement |
|---|---|---|---|
| A. Correspondance monde → écran fausse | MON MONTAGE (N.41 à N.43) | le labo ajoute 40 px de marge autour de `S.fit` : échelle réelle 1,4295 px d'écran par px du rig, j'utilisais 1,5110 sans marge. Pièces du banc 5,7 % trop grandes, sol 27 px d'écran trop bas, os tracés 35 px du rig à côté du bras | corrigé (`comp44.py`) |
| B. Faux constat « bras dessiné décalé de ses os » | MON MONTAGE | conséquence de A. Avec la bonne correspondance les os du moteur passent dans le bras dessiné (épaule, coude, poignet). Le constat de N.41 à N.43 et l'inclinaison « 59° d'après la silhouette » sont retirés | retiré des documents et de la matrice |
| C. Axe dessiné différent de l'os | BANC | dans le moteur, au coude, le centre du bras dessiné est à 22,8 px (proche) et 24,1 px (éloigné) de l'os, côté pieds, et rejoint l'os au poignet. Le banc supposait l'os vertical dans S06f et S06g : décalage latéral de 35 px au coude | ancre du coude à 23 px du centre : l'os fait 12,2° avec l'axe dessiné ; longueur de l'os inchangée |
| D. Avant-bras qui dépasse le coude | RESSOURCE + BANC | S06f et S06g dessinent l'avant-bras sur 1,32 fois la longueur de l'os : 54 px sortaient derrière le coude plié | coiffe ronde centrée sur le pivot, au-delà de la ligne du coude |
| E. Largeurs au coude | RESSOURCES | à 5 à 15 % de l'os, bras tendu : moteur de −62,5 à +23,0 (86 px), S06f de −61,0 à +17,0 (78 px). Coude plié : le moteur rentre le bord arrière de 6 à 13 px | élargissement local du côté du pli (gain 0,38 jusqu'à 10 % de l'os, nul à 50 %) et bord arrière suivi selon l'angle du coude (table relevée) |
| F. Fondu trop long et halo reconstruit | MON MONTAGE | fondu sur 30 % de l'avant-bras, halo recalculé autour des pièces, blanc qui transparaissait au milieu du fondu | coupe de 6 % de l'os le long de la bissectrice du coude, fondu croisé vrai, aucun halo ajouté |
| G. Main du labo non masquée | MON MONTAGE | la « main éloignée restante » de N.43 était la main PROCHE vue de dos, réaffichée à chaque image par `setHandView` | neutralisé à l'exécution dans le script de capture |
| H. Largeur de l'avant-bras plus bas | RESSOURCES, non corrigé | à mi-avant-bras : moteur (P00, face large) 89 px, S06f 52 px. L'avant-bras de S06f est plus fin et plus lisse que celui du moteur | sans effet sur le raccord (seul l'avant-bras du banc est dessiné) ; à trancher à l'intégration |
| I. Texture | RESSOURCES, non corrigé | bras du moteur très modelé, avant-bras de S06f plus lisse ; pas de relief d'olécrane propre au banc (celui du moteur, correctif S12, est conservé au-dessus de la coupe) | accepté par Kenny à N.41 « à ce stade » |

Ordre de profondeur, double contour : pas de défaut trouvé dans le moteur ; le double contour de N.43 venait de A et F.

**2. Corrections dans le banc** (`banc_main/banc_deux_mains_modele.html`, `construire_banc_deux_mains.py`, `assets/garcon_profil/pompe_cinematique_deux_bras.json` → `convention_coude`). `axe_os_deg` = −12,18° pour les deux mains ; `coiffe_coude` (rayon 318 px natifs) ; `raccord_coude` (bouton d'affichage `aff({raccord})`) ; mesure `inclinaison_os` en plus de `inclinaison_avant_bras` (dessin). L'avant-bras dessiné étant maintenant 12,2° plus couché que l'os, le poignet travaille plus (dessin : 75,6° → 37,9° → 28,3°) : pli du poignet réglé à `centre_pli` 0,7 et `zone_poignet_main_px` 140 (0,9 et 130 donnaient 16 et 24 triangles retournés en position basse).

**3. Résultats du banc (PC, 201 pas, aller et retour).** Main proche : 9 appuis sur 9, glissement 0,31 px natif (0,06 px du rig), pénétration 0, décollement 0,09 px natif, 0 triangle retourné. Main éloignée : 9 sur 9, glissement 0,81 px natif (0,16 px du rig), pénétration 0, décollement 0,40 px natif, 0 retourné. Coudes 176° → 91° → 51°, os de l'avant-bras 2,2° → 39,9° → 49,5° (proche) et 48,8° (éloigné), profondeurs disjointes, `deforme()` des deux mains 2,0 à 2,8 ms. Le glissement n'est plus exactement nul (0,00 et 0,04 en N.43) : conséquence du nouveau réglage du pli, invisible à l'écran.

**4. Assemblage d'étude** (`comp44.py`, statique, pas le moteur). Par bras : épaule, bras et coude = rendu du moteur ; avant-bras et main = banc, posés sur les OS (poignet du banc sur la cible du poignet du moteur, la même aux 13 instants ; aucune inclinaison réglée à la main). Coupe : poids « avant-bras » = au-delà de 3 à 9 % de l'os après le coude ET côté avant-bras de la bissectrice du coude (bande de 8 px). La main éloignée passe derrière le corps ; aucun membre retiré. Halo : absent des vues « sans halo » ; la vue « avec halo » recalcule le halo du moteur sur la silhouette ENTIÈRE (même largeur et couleur que `render.js`), pas autour des pièces. Écart des bords à la coupe après correction (6 % de l'os, 13 instants) : bras tendu 0,7 px (arrière) et 2,1 px (pli) ; coude plié 2,5 à 5,4 px (arrière), 0 côté pli (coupe sur la bissectrice).

**5. Défauts résiduels.** Toujours un assemblage d'images : le bras complet n'existe ni dans le banc seul (qui ne dessine que l'avant-bras et la main) ni dans le moteur. Marche de 2,5 à 5,4 px du rig à l'arrière du coude plié. Texture de l'avant-bras plus lisse que le bras (I) et avant-bras plus fin que celui du moteur (H). Pas de trait de pli dessiné à la saignée du coude. En position haute le bras du moteur est tendu au maximum et son poignet reste 4 px au-dessus de sa cible : la main du banc, ancrée, est donc 4 px plus bas que ce poignet à cet instant (pose de test à ajuster, pas le rig). Dessin S06g toujours non validé. Doigts trop longs (N.43) : non traités, à la demande de Kenny. Coude plié dans le plan du profil par le moteur (avant-bras couché à 49,5°) : inchangé. Aucune mesure sur téléphone.

**6. Intégration au moteur (SPÉCIFIÉ seulement).** Pour que les bras soient continus sans assemblage, il faudra dans le moteur : la pièce S06f / S06g comme vue « main à plat » du maillage du bras, avec la même ancre du coude (23 px) et le même raccord ; ou un avant-bras redessiné dans le style du bras de P00. À décider après validation du banc.

**Fichiers.** Planches `prototypes/rig/captures/N44_1_bras_avant_apres.png`, `N44_2_chaines_masques_coudes.png`, animation `N44_personnage_pompe_bras_continus.gif`, archive `N44_bras_continus_2026-12-16.zip`. Sources et scripts : `sources/…/rig_S06f_main_a_plat/N44/` (`carte.py` = correspondance exacte, `diag2.py`, `labseq3.cjs`, `labseq4.cjs`, `pieces44.cjs`, `comp44.py`, `pl44.py`, `mesrac.py`, `tb.cjs`, découpages N44). Commande du banc inchangée (§N.43), avec les découpages N44.

### N.45 Dernière correction du raccord des coudes (Kenny, 16/12 16h52) : banc et assemblage d'étude, src/ inchangé, aucune génération

**Demande.** N.44 presque entièrement validé (« l'effet de collage a pratiquement disparu »). Dernière correction ciblée : décrochement derrière le coude plié (position intermédiaire surtout), transition musculaire bras / avant-bras, largeur et silhouette, alignement des textures, superposition des deux bras, contacts et os conservés, parties satisfaisantes intouchées. Vérifier que le défaut est bien dans N.44.

**État : IMPLÉMENTÉ dans le banc et l'assemblage d'étude, TESTÉ sur PC, NON validé par Kenny, RIEN dans le moteur.** N.44 conservé (étiquette locale `sauvegarde-banc-deux-mains-N44`, artifact N.44 intact, images dans `/tmp` recopiées dans la planche).

**Vérification.** Le décrochement est bien dans N.44 (rangées 2 à 4 de la planche N.44), pas seulement dans la rangée historique N.43 : à 6 % de l'os après le coude, le bord arrière de l'avant-bras du banc dépassait celui du bras du moteur de 2,5 à 5,4 px du rig quand le coude plie (4,0 px en position intermédiaire). Cause : le raccord de N.44 n'obtenait qu'environ la moitié de l'effet visé (table relevée appliquée une seule fois).

**Corrections.** 1. Table du bord arrière et gain du côté du pli recalculés par mesure et correction successives (trois passes, `iter.py`) : gain 0,38 → 0,57 ; rapports 0,66 à 0,85 selon l'angle du coude (`convention_coude.raccord`). Écart final aux 13 instants : 0,0 à 1,5 px (1,0 px en position intermédiaire) ; bras tendu 0,0 px (arrière) et 0,1 px (pli). 2. Transition musculaire : la SILHOUETTE change toujours sur 6 % de l'os, mais la TEXTURE du bras du moteur se prolonge dans l'avant-bras du banc jusqu'à 26 % de l'os, à l'intérieur des deux silhouettes seulement (bord du moteur exclu sur 9 px d'écran : ni trait ni liseré recopiés, pas de double contour). 3. Liseré violet du bras prolongé sur le bord de l'avant-bras, éteint entre 10 et 44 % de l'os (couleur fixe 170, 105, 215 à 75 %) : c'est une retouche de RENDU dans l'assemblage, pas dans le banc. 4. Coupe le long du pli resserrée (bande de 5 px au lieu de 8). Mains, os, pivots, contacts, épaule, bras et ordre de profondeur : inchangés.

**Alignement des textures.** L'axe dessiné de l'avant-bras du moteur fait 7,8° avec son os (centre à 23 px au coude, sur l'os au poignet), celui de S06f / S06g 12,2° : 4,4° d'écart, soit environ 3 px du rig à 26 % de l'os, fin du fondu de texture. Non corrigé : il faudrait déplacer le pivot du poignet du banc, réglé pour les contacts.

**Contrôles (PC).** Banc, 201 pas : 9 appuis sur 9 par main, 0 triangle retourné, glissement 0,31 et 0,81 px natif, pénétration 0 (identique à N.44). Superposition : main et avant-bras éloignés toujours derrière le corps et le bras proche.

**Défauts résiduels.** Petit trait pointillé sombre à la saignée du coude proche, aux positions pliées : il est DANS LE RENDU DU MOTEUR (bord de la découpe du correctif du coude S12), visible aussi dans le labo seul ; inscrit dans la matrice, non traité. Écart d'axe de 4,4° ci-dessus. Le liseré prolongé est un effet de l'assemblage. Toujours un assemblage d'images ; S06g non validé ; doigts trop longs ; aucune mesure sur téléphone.

**Fichiers.** `prototypes/rig/captures/N45_coudes_avant_apres.png`, `N45_personnage_pompe.gif` (sans halo en haut, avec halo en bas), archive `N45_coudes_2026-12-16.zip`. Scripts : `sources/…/rig_S06f_main_a_plat/N45/` (`comp45.py`, `iter.py`, `mesrac.py`, `pl45.py`).

### N.46 Raccourcissement ciblé des doigts des deux mains à plat (Kenny, 16/12 17h07) : dessins et banc, src/ inchangé, DEUX retouches retenues (S06f et S06g)

**Demande.** N.45 validé comme référence intermédiaire. Sauvegarder N.45 ; ne plus générer de bras ni retoucher le coude ; inscrire le transfert générique du raccord vers le moteur comme tâche obligatoire (voir la synthèse) ; retoucher les deux mains dans ChatGPT (projet Quest) pour corriger doigt par doigt les écarts de longueur mesurés en N.43, en préservant paume, implantation du pouce, poignets, avant-bras, volumes, ongles, étoiles, contours, points de contact et identité ; os inchangés ; tests de non-régression.

**État : DESSINÉ (deux retouches), ASSEMBLÉ (personnage complet = assemblage d'étude), IMPLÉMENTÉ dans le banc, TESTÉ sur PC, NON validé par Kenny, RIEN dans le moteur.** N.45 conservé (étiquette locale `sauvegarde-banc-deux-mains-N45`, artifact N.45 intact, `prototypes/rig/sauvegardes/banc_deux_mains_N45/`).

**Méthode (réutilisable).** 1. `gabarit.py` : raccourcissement par code, phalange par phalange, des seuls doigts dont le total dessin / os dépasse 1,03 (racine du doigt fixe, directions et largeurs conservées) : gabarits `R23` (S06f) et `R24` (S06g). Ces gabarits ont des ongles écrasés et des plis comprimés : ils ne servent que de guide. 2. Retouche dans ChatGPT : redessiner proprement les doigts raccourcis en gardant exactement la silhouette du gabarit. 3. `fusion.py` : le dessin validé est conservé partout sauf dans la zone des doigts raccourcis (6,3 % de l'image pour S06f, 6,1 % pour S06g), prise dans la retouche ; hors de cette zone, 0 pixel du dessin changé (seul le fond presque blanc, loin du dessin, est remis au blanc pur). 4. `maj.py` : pivots et pulpes des doigts raccourcis déplacés dans les références, à la longueur des OS. 5. `prep_main_plat.py` puis reconstruction du banc.

**Générations.** S06f : un essai, retenu (silhouette commune avec le gabarit 0,974, avant-bras 0,993 avec l'ancien). S06g : premier essai (dessin + gabarit joints) REFUSÉ, deux variantes où toute la main avait été remontée et les doigts changés (0,90 et 0,89) ; deuxième essai avec le gabarit seul, retenu (0,984, avant-bras 0,991). Registre ChatGPT : entrées 25 à 27.

**Mesures (px du rig, de la racine du doigt au bout d'encre réel ; `longueurs.py`).**
| Main | Doigt | Os | Dessin avant | Dessin après | Rapport avant | Rapport après |
|---|---|---|---|---|---|---|
| proche S06f | index | 64,0 | 71,2 | 64,9 | ×1,11 | ×1,01 |
| proche S06f | majeur | 70,6 | 86,0 | 71,9 | ×1,22 | ×1,02 |
| proche S06f | annulaire | 64,9 | 81,0 | 65,5 | ×1,25 | ×1,01 |
| proche S06f | auriculaire | 53,9 | 50,2 | 49,9 | ×0,93 | ×0,93 (non retouché) |
| proche S06f | pouce | 81,9 | 68,8 | 68,7 | ×0,84 | ×0,84 (non retouché) |
| éloignée S06g | index | 64,0 | 84,1 | 64,6 | ×1,31 | ×1,01 |
| éloignée S06g | majeur | 70,6 | 86,7 | 71,6 | ×1,23 | ×1,01 |
| éloignée S06g | annulaire | 64,9 | 63,2 | 63,2 | ×0,97 | ×0,97 (non retouché) |
| éloignée S06g | auriculaire | 53,9 | 47,0 | 47,0 | ×0,87 | ×0,87 (non retouché) |
| éloignée S06g | pouce | 81,9 | 75,0 | 74,2 | ×0,92 | ×0,91 (non retouché ; 0,8 px = variation du découpage) |
Limite de la mesure : les articulations intermédiaires sont les pivots posés d'après le plan de raccourcissement ; seule la position du bout est mesurée sur l'encre. La position des plis dessinés par rapport aux pivots est jugée à l'œil sur la planche (os en orange).

**Non-régression (PC, banc N.46 comparé au banc N.45).** Pompe sur 201 pas : main proche 9 appuis sur 9, 0 triangle retourné, glissement 0,31 px natif, pénétration 0 ; main éloignée 9 sur 9, 0 retourné, glissement 0,81, pénétration 0 ; coudes 176° → 91° → 51° ; profondeurs disjointes : IDENTIQUE à N.45. Mobilité individuelle (10 poses par main) : 0 triangle retourné pour chaque doigt levé seul, l'autre main inchangée ; doigts en griffe 33 retournés (44 en N.45) pour la main proche et 5 (7) pour la main éloignée, défaut ancien non traité. Continuité des bras : écart des bords à la coupe du coude inchangé (0,0 à 1,5 px). `deforme()` des deux mains 2,4 ms. Reconstruction au repos : 830 pixels (S06f) et 240 pixels (S06g) au-delà de 8 / 255.

**Défauts résiduels.** Auriculaires et pouces dessinés plus courts que leurs os (×0,84 à ×0,93), non retouchés car la demande portait sur les écarts mesurés en trop : à arbitrer. Main proche : l'index, le majeur et l'annulaire finissent presque au même niveau (éventail des bouts moins marqué qu'avant). Les ongles et les plis des doigts retouchés sont redessinés par ChatGPT : proches de l'original, pas identiques. S06g toujours non validé artistiquement. Doigts en griffe : triangles retournés. Tout ce qui concerne le personnage complet reste un assemblage d'images ; aucune mesure sur téléphone ; moteur inchangé.

**Fichiers.** Dessins `assets/garcon_profil/S06f_main_a_plat_doigts_courts.png` et `S06g_main_a_plat_eloignee_doigts_courts.png` (les dessins précédents sont conservés) ; références `main_plat_reference.json` et `main_plat_eloignee_reference.json` (champ `N46`) ; gabarits `R23_…`, `R24_…`. Planche `prototypes/rig/captures/N46_doigts_avant_apres.png`, `N46_personnage_pompe.gif`, archive `N46_doigts_2026-12-16.zip`. Scripts, retouches brutes et prompts : `sources/…/rig_S06f_main_a_plat/N46/`.

### N.47 Poing fermé : dessin candidat S06c et montage en garde de boxe (Kenny, 16/12 17h28) : dessin seulement, banc et src/ inchangés, UNE génération

**Demande.** N.46 validé ; sauvegarder N.46 ; pas de nouvelle génération des mains à plat ; six défauts résiduels à inscrire dans la matrice (fait : défauts 17 à 22). Poing fermé anatomiquement convaincant (quatre doigts repliés, pouce à l'extérieur, jointures métacarpiennes visibles, volume conservé, chairs comprimées, pas d'intersection, continuité poignet / avant-bras, proportions de P00, manga étoilé, liseré fin, ni mécanique ni gant), sur les mêmes 15 os et contrôleurs, le dessin piloté par les articulations. PRÉSENTER D'ABORD LE DESSIN, avec comparaison à la main maîtresse, montage en garde de boxe et taille réelle ; ne pas générer toutes les orientations.

**État : DESSINÉ (un essai), ASSEMBLÉ dans un montage d'étude, NON découpé, NON implémenté, NON testé, NON validé.** N.46 conservé (étiquette locale `sauvegarde-banc-deux-mains-N46`, artifact N.46 intact, `prototypes/rig/sauvegardes/banc_deux_mains_N46/`).

**Dessin.** Retouche de S06e dans ChatGPT (projet Quest, registre entrée 28) : même vue (dos de la main gauche, côté pouce), main fermée. ChatGPT a rendu l'ensemble 18 % plus petit dans le cadre ; recalé par code (échelle ×1,22, décalage 2 et 4 px) : silhouette de l'avant-bras commune à 0,994 avec S06e. Le candidat `S06c_poing_ferme_candidat.png` garde l'avant-bras de S06e au-dessus du poignet et prend le poing recalé en dessous (fondu sur 90 px natifs).

**Mesures (px du rig).** Rangée des jointures index → auriculaire : 53,7 contre 56,1 main ouverte (−4 %). Largeur du poing aux jointures 91,8 contre 90,8. Jointures 9 à 13 px plus près du poignet que les MCP de S06e : dos de la main dessiné 12 à 23 % plus court (poing basculé vers l'arrière), À ARBITRER. Hauteur poignet → bas 74,8, soit 62 % de la main ouverte ; surface visible 70 %. Les jointures sont repérées par leurs reflets, à environ 2 px près : ce ne sont pas des pivots posés.

**Montage en garde.** Pose de test du labo (`arm_l.elev` 48, `ulna_l.flex` 118, bras éloigné 64 et 104), rendu du moteur inchangé ; le dessin est posé par la transformation de l'os de l'avant-bras (`rig.P('ulna_l', …)` des coins du cadre de S06e) ; fondu avec l'avant-bras du moteur entre 13 et 25 % de l'os. Scripts `guard.cjs`, `comp47.py`.

**Défauts et limites.** Une seule orientation (dos de la main) ; en garde, la main éloignée reste l'ancienne main ouverte du moteur ; dos de la main raccourci (ci-dessus) ; pouce assez épais à sa base ; l'image est rééchantillonnée ×1,22 (un peu moins nette que S06e) ; la fermeture progressive doigt par doigt, la base des doigts, les MCP et les contacts avec la paume ne sont que PRÉVUS (découpage après validation) ; aucune mesure de performances.

**Fichiers.** `assets/garcon_profil/S06c_poing_ferme_candidat.png` ; planche `prototypes/rig/captures/N47_poing_ferme_candidat.png` ; sources, brut natif et prompt : `sources/…/rig_S06c_poing_ferme/`.

### N.48 Audit du poing S06c (Kenny, 16/12 17h43) : proportions vérifiées, base du pouce, contour du montage — dessin seulement, banc et src/ inchangés, UNE génération (non retenue)

**Demande.** Direction artistique du poing validée ; « Retoucher dos et pouce » avant découpage : vérifier le raccourcissement de 12 à 23 % du dos de la main (perspective ou erreur ; ne pas rallonger si la projection le justifie ; os inchangés), affiner légèrement la base du pouce, trouver l'origine du contour parasite côté intérieur de l'avant-bras dans la garde, conserver ce qui est satisfaisant, une seule retouche ciblée ; documenter que la garde est une pose de test et que la main éloignée reste ouverte.

**État : DESSINÉ, ASSEMBLÉ en montage d'étude, NON découpé, NON implémenté, NON testé, NON validé.** N.47 conservé (`S06c_poing_ferme_candidat.png`, planche N47).

**1. Dos de la main : projection.** Le dos est plus court (rapports poignet → jointure de 0,77 à 0,88) alors que la largeur de la rangée des jointures est conservée (−4 %) : l'écart ne joue que le long de la main. Bascule déduite du dos : 28 à 40°. Bascule déduite, indépendamment, des premières phalanges visibles sous les jointures (38 px du rig pour des os de 30 à 34 px et environ 17 px d'épaisseur) : 35 à 45°. Avec une bascule de 37° (cosinus 0,80), les MCP de S06e projetés tombent à 0 à 3 px des jointures dessinées le long de la main et à 0,5 à 2,7 px en travers. Conclusion : poing dessiné avec le poignet en extension d'environ 37° par rapport à S06e ; raccourcissement de projection, NON rallongé. Les os gardent leurs longueurs ; au découpage, c'est leur inclinaison en profondeur (2,5D) qui portera l'écart. Reste à arbitrer : un poing de frappe a le poignet droit ; cette vue convient à la garde, pas forcément au coup porté.

**2. Retouche ChatGPT (registre entrée 29) : NON RETENUE.** Gabarit `R25` (dos étiré jusqu'aux MCP de S06e, par code) soumis seul. Le résultat est à la bonne échelle mais redonne les mêmes proportions (jointures environ 70 px natifs plus haut que le gabarit), décale l'avant-bras de 25 px et ne change pas la base du pouce de façon mesurable. Il confirme plutôt la lecture « projection ». Aucune autre génération (limite fixée par Kenny).

**3. Base du pouce.** Déformation locale légère par code du dessin N.47 : bord de l'éminence thénar rentré de 8 à 11 px natifs (environ 2 px du rig) entre y 800 et 960 ; 0,55 % de l'image modifiée ; implantation, ongle, position à l'extérieur des doigts inchangés. Changement volontairement faible, peu perceptible à taille réelle.

**4. Contour parasite du montage : cause dans MON ASSEMBLAGE.** Le dessin est réduit 5,5 fois pour être posé ; `comp47.py` le faisait sans filtrage (contour en pointillé par repliement) et limitait le remplacement de l'avant-bras du moteur par une bande droite. Corrigé dans `comp48.py` : pose en alpha prémultiplié sur une toile quatre fois plus fine puis moyenne ; masque le long de la bissectrice du coude (acquis de N.44) ; correspondance monde → écran exacte (marge de 40 px du labo) déjà appliquée en N.47. Différence restante, réelle : l'avant-bras de S06e est jusqu'à 6 px du rig plus étroit que celui du moteur côté intérieur à 40 % de l'os.

**Limites.** Une seule orientation ; main éloignée ouverte ; garde = pose de test ; aucun découpage, donc ni fermeture progressive, ni base des doigts, ni contacts avec la paume ; aucune mesure de performances.

**Fichiers.** `assets/garcon_profil/S06c_poing_ferme_candidat_v2.png`, gabarit `R25_gabarit_poing_dos_aligne_S06c.png` ; planche `prototypes/rig/captures/N48_poing_ferme_corrige.png` ; sources `sources/…/rig_S06c_poing_ferme/` (`comp48.py`, `pl48.py`, retouche non retenue, prompts).

### N.49 Poing fermé découpé et piloté par les 15 os (Kenny, 16/12 17h57) : banc indépendant, src/ inchangé, AUCUNE génération

**Demande.** « Valider et découper » : sauvegarder N.48 ; découper et intégrer le poing dans le banc, piloté par les articulations ; poignet indépendant des 37° de la ressource ; fermeture testée à 0, 20, 40, 60, 80, 100 % ; pas de simple fondu entre deux images ; ni préhension ni pieds ; documenter avant de générer toute ressource supplémentaire.

**Sauvegarde.** Étiquette locale `sauvegarde-poing-N48` ; banc N.49 copié dans `prototypes/rig/sauvegardes/banc_poing_N49/`.

**Fichiers.** `tools/prep_poing.py` + `assets/garcon_profil/poing_reference.json` (poignet, axe, jointures, graines, ancre du pouce, bande du correctif) ; `banc_main/banc_poing_modele.html` + `banc_main/construire_banc_poing.py` → `dist/banc_poing.html`. Commandes : `python3 tools/prep_poing.py assets/garcon_profil/S06c_poing_ferme_candidat_v2.png <découpage du poing>` puis `python3 banc_main/construire_banc_poing.py <découpage N34 de la main ouverte> <découpage du poing> dist/banc_poing.html`. Le banc N.38 (`banc_modele.html`) n'est pas modifié.

**Méthode (implémentée).**
1. DÉCOUPAGE : partage des eaux sur les traits d'encre, six régions (dos, index, majeur, annulaire, auriculaire, pouce), recouvrement de 5 px.
2. CALAGE : la pose du squelette qui correspond au dessin est cherchée doigt par doigt (poignet −37°, MCP, IPP, écartement). Résultat : index MCP 50° / IPP 70°, majeur 60° / 90°, annulaire 66° / 100°, auriculaire 50° / 70° ; écart résiduel le long de la main −2,8 / −0,3 / −0,5 / −32,8 px natifs (l'auriculaire dessiné descend 6 px du rig plus bas que ne le permet son os : os NON modifié).
3. TEXTURE ATTACHÉE À LA SURFACE : dans cette pose, chaque sommet des maillages de la main ouverte reçoit sa position dans le dessin du poing. Le dessin suit ensuite les os dans toute autre pose. Chaque doigt passe du dessin ouvert au dessin fermé selon SA flexion (poids nul avant 45 % de sa flexion de référence, complet à 90 %), sur la même géométrie : aucun doigt ne disparaît ni n'apparaît.
4. POIGNET : rotation complète en profondeur (un doigt replié revient dans l'image quand le poignet part en extension, se cache quand il s'aligne). L'intégrale le long de la main est tabulée une fois par pose (55 ms → 2,7 ms).
5. POUCE REPLIÉ : pièce dédiée attachée à la paume, opaque, qui sort de sous la main par croissance depuis son attache quand l'opposition et la fermeture de l'index et du majeur progressent (premier essai en fondu d'opacité REJETÉ : pouce fantôme sombre). Le pouce ouvert, opposé, passe derrière la paume.
6. BASE DES DOIGTS : la bande du dessin située sous les jointures est attachée à la paume et dessinée SOUS les doigts ; elle ne se voit que dans les interstices entre deux doigts fermés ; sa hauteur suit le sinus de l'extension du poignet (nulle poignet aligné).
7. CONTACT DOIGTS / PAUME : pénétration calculée dans le plan de flexion, retenue des deux dernières articulations par dichotomie.

**Mesures (PC, rendu logiciel ; aucune mesure sur téléphone).**
- Reconstruction du dessin dans sa pose : recouvrement des silhouettes 95,7 % ; 2,7 % du dessin manque (bouts de l'index et de l'auriculaire), 1,7 % en trop ; 6,6 % des pixels communs diffèrent de plus de 24 / 255 (ombrage du volume).
- Fermeture sur 201 pas : pénétration dans la paume 0 ; 293 triangles retournés au plus sur 19 338 (à 48 %, dans les parties repliées) ; étirement maximal ×2,15.
- Dans la pose du dessin les doigts ne touchent pas la paume (marge). Serrage forcé (MCP 90°, IPP 100°, IPD 80°) : pénétration demandée 13,2 / 3,9 / 3,8 / 17,2 px natifs, ramenée à 0 (retenue 0,93 / 0,98 / 0,98 / 0,90).
- Calcul d'une pose : 2,0 ms main ouverte, 2,7 ms poing.
- Vérifié à l'œil : 0 à 100 %, chaque doigt fermé seul, poing index tendu, quatre doigts fermés pouce ouvert, poignet aligné, extension 60°, flexion 30°, deux inclinaisons, taille réelle.

**Défauts résiduels (non masqués).** Pouce replié rigide (phalanges non mobiles dans le poing, sortie par croissance) ; bouts de l'index et de l'auriculaire rognés ; limites de régions irrégulières entre majeur et annulaire ; extension de 60° : dessous des doigts non dessiné, bord inférieur irrégulier ; poignet aligné : dos allongé, moins net ; petit fragment d'ongle près du pouce ouvert quand les quatre doigts sont fermés ; opposition seule : pouce presque caché (connu depuis N.34) ; rotation de l'avant-bras non couverte ; poing non relié au bras complet ni au personnage ; main éloignée non faite.

**Ressource supplémentaire (documentée, NON générée).** Poignet aligné : la ressource actuelle suffit pour un essai. Pour la rotation de l'avant-bras et le coup porté (poing vu de tranche ou de la paume), un deuxième dessin du poing serait nécessaire : décision de Kenny.

**Livré.** Banc en ligne (artifact « Quest · Banc de test du poing fermé (N.49) ») ; `captures/N49_poing_banc.png`, `N49_poing_fermeture.gif`, archive `N49_poing_2026-12-16.zip` ; sources `rig_S06c_poing_ferme/N49/`.

### N.50 Fermeture anatomique du poing (Kenny, 16/12 19h47 : animation N.49 refusée) : banc indépendant, src/ inchangé, AUCUNE génération

**Demande.** Diagnostic de chaque défaut avant toute modification ; localisation des triangles retournés ; pouce entièrement articulé, sans apparition ni disparition ; doigts qui se replient réellement ; évaluer un dessin de main semi-fermée ; continuité artistique ; périmètre de la mesure de performance ; livrable en dix points ; main entière dans le cadre.

**Sauvegarde.** Étiquette locale `sauvegarde-banc-poing-N49` (commit 1bd4cf5) ; banc N.50 dans `prototypes/rig/sauvegardes/banc_poing_N50/` ; artifact N.49 conservé.

**Diagnostic des défauts de N.49 (cause, puis traitement).**
1. Pouce qui disparaît puis réapparaît. Cause : deux objets sans lien (le pouce ouvert passait derrière la paume ; une pièce rigide du poing grossissait depuis son attache). Traité : un seul pouce.
2. Doigts qui se rétractent. Cause : en vue dorsale une phalange qui bascule raccourcit à l'image (cosinus) ; aucun dessin ne montre les bouts des doigts vus de face ni les faces latérales ; toutes les articulations avançaient au même rythme. Traité en partie : IPP et IPD en avance sur la MCP ; la vue latérale montre l'enroulement, longueurs d'os constantes (324 / 360 / 330 / 276 px natifs à 0, 25, 50, 75, 100 %). NON résolu en vue dorsale.
3. Jointures mécaniques, caoutchouteuses. Cause : flexion répartie sur des zones souples larges (41 à 57 px natifs), peau étirée jusqu'à ×2,15, pas de pli dessiné pour l'étape. Traité en partie (mélange étalé). NON résolu sans dessin à mi-course.
4. Volumes instables. Cause : silhouettes des deux dessins fondues en transparence ; pièce du pouce qui changeait de taille. Traité : silhouette unique et nette (seuil sur l'opacité mélangée).
5. Textures et reflets brutaux. Cause : le dessin du poing arrivait entre 45 et 90 % de la flexion de la MCP. Traité : de 12 à 100 %. Reste : les reflets des jointures ne sont pas au même endroit dans les deux dessins.
6. Bouts rognés. Cause : le liseré violet peint dans le dessin était compté dans la silhouette (calage faussé, 33 px natifs pour l'auriculaire) ; maillage des doigts plus court que le dessin. Traité : liseré retiré dans `prep_poing.py`, calage −0,9 / 0,1 / −0,5 / −2,7 px natifs, correctif étendu sous les doigts.
7. Superpositions incohérentes. Cause : pouce replié posé à plat au-dessus de toute la main (profondeur fixe) ; correctif de la base des doigts contenant un morceau de pouce. Traité : profondeur par os du pouce, règle d'occlusion explicite, correctif sans pouce.

**Triangles retournés.** 529 au plus sur 20 592 (à 48 %) : index 336, auriculaire 172, majeur 9, pouce 7, annulaire 5, paume 0. Passe de diagnostic (`aff({retournes:true})`) : ils sont peints en rouge à leur profondeur réelle ; surface rouge visible : 15 pixels au plus sur 93 742 (0,02 %). Ils se trouvent dans les marges TRANSPARENTES des pièces autour des phalanges qui basculent (le maillage couvre un rectangle, le dessin n'en occupe qu'une partie) : ce ne sont pas des inversions de la peau visible. Les triangles des faces qui passent de l'autre côté (au-delà de 90°) sont écartés du compte et non dessinés (occultation naturelle).

**Pouce articulé (implémenté).** Chaîne A = les trois os du pouce de la main ouverte (pivots du squelette, inchangés). Chaîne B = les mêmes os relevés dans le dessin du poing (`poing_reference.json` : `pouce_articulations`, `pouce_rayons_px`, `pouce_profondeurs_px`). La chaîne courante passe de A à B par rotation de chaque os autour de son articulation (opposition), plus la flexion propre de la MCP et de l'IP et l'écartement. UN maillage suit les trois os (poids continus par distance à la bissectrice de chaque articulation) ; les deux dessins y sont attachés. Limites : articulation dans le plan de l'image avec une profondeur par os, pas une rotation 3D complète ; dans le dessin du poing le métacarpien apparaît 1,27 fois plus long que son os (os NON modifié : c'est la longueur apparente qui est interpolée) ; pas de calcul de contact pouce / doigts, une règle d'occlusion place le pouce replié devant l'index et le majeur fermés quand le poignet est en extension.

**Mesures (PC, rendu logiciel).** Reconstruction du dessin : 98,8 % de recouvrement, 0,5 % manquant, 0,7 % en trop (N.49 : 95,7 / 2,7 / 1,7, mesuré alors liseré compris). Pénétration dans la paume : 0 sur 201 pas ; serrage forcé : 4 à 17 px natifs demandés, ramenés à 0. Calcul d'une pose : 2,2 ms main ouverte, 2,8 ms poing. PÉRIMÈTRE : le calcul seul (contacts, déformation des maillages, poids, pouce), sans l'envoi au processeur graphique ni le tracé. Image complète en rendu logiciel, diagnostics compris : 4,1 ms. Pistes non appliquées : déformation dans le nuanceur, maillage de 14 px au lieu de 10, pièces immobiles non recalculées, diagnostics coupés en jeu. Aucune mesure sur téléphone.

**Défauts résiduels.** Raccourcissement apparent des doigts entre 30 et 70 % en vue dorsale ; reflets des jointures fondus ; encoche sombre à la base du pouce vers 70 % ; opposition seule : base du pouce replié qui dépasse de la paume ; extension de 60° : bord inférieur irrégulier ; rotation de l'avant-bras non couverte ; poing non relié au bras ni au personnage ; vues latérale et trois-quarts = schémas du squelette, pas des rendus.

**Ressource intermédiaire : évaluation.** Les surfaces visibles à mi-course (bouts des doigts vus de face, ongles en raccourci, plis des IPP, reflets déplacés) n'existent ni dans S06e ni dans S06c : aucune déformation ne peut les produire. UN dessin suffit (pas une série) : S06h « main semi-fermée », même cadre, même avant-bras, même caméra, doigts à environ MCP 30°, IPP 55°, IPD 35°, pouce à mi-opposition. Il serait attaché aux mêmes maillages (troisième texture), avec un poids en cloche centré sur 55 % de la flexion de chaque doigt : correctif piloté par les angles, qui ne remplace ni les 15 os ni les contrôleurs. NON généré : décision de Kenny. Prompt proposé (images jointes : S06e et S06c v2) :

```
Same character, same left hand, same camera, same framing and same forearm as the two attached images (open hand seen from the back, and closed fist seen from the back). Draw the hand exactly HALFWAY between these two poses: the four fingers half curled toward the palm (knuckles bent about 30 degrees, middle joints about 55 degrees, fingertips about 35 degrees), fingertips pointing down and slightly toward the viewer, nails seen in foreshortening, the thumb halfway toward the index finger, relaxed. Keep the wrist tilted exactly as in the fist image. Keep the same night-blue starry skin, the same manga inking, the same white star highlights on the knuckles, the same proportions and finger lengths as the open hand, plain white background, the forearm identical and at the same position. One hand only, natural anatomy, soft skin.
```

**Livré.** Artifact « Quest · Banc de test du poing fermé (N.50) » ; `captures/N50_1_diagnostic_avant_apres.png`, `N50_2_os_contacts_mesures.png`, `N50_poing_lent.gif`, `N50_poing_vitesse_normale.gif`, archive `N50_poing_2026-12-16.zip` ; sources `rig_S06c_poing_ferme/N50/`.

### N.51 Diagnostic architectural de la main (Kenny, 16/12 20h51 : N.50 refusé) : contrôles, causes, comparaison A / B / C / D, prototype minimal — moteur inchangé, AUCUNE génération

**Demande.** Kenny refuse N.50 : sur son téléphone, fragments sous les doigts en extension, trous entre les doigts et à la base du pouce poignet aligné, silhouette déchirée en flexion, fissures en inclinaison, trou à la racine de l'annulaire fermé seul, volumes instables. Il demande un diagnostic de l'architecture, un audit des mesures, une comparaison de quatre architectures, un prototype minimal de la meilleure sur UN doigt, et le dossier complet pour un audit indépendant. La main semi-fermée S06h n'est PAS générée.

**1. Nouveaux contrôles (ce que mes mesures ne voyaient pas).** `controles.py` lit le masque alpha de chaque pose : TROUS (zones vides entièrement entourées par la main), FRAGMENTS (morceaux séparés de la main, 4 px au moins), rugosité et entailles de la silhouette, surface relative à la première pose de la série. `audit.cjs` produit 171 poses du banc N.50 (cadre 400 × 486 px, soit 2,25 px natifs par px).

| Série du banc N.50 | Poses | Avec trous | Plus grand trou | Avec fragments |
|---|---|---|---|---|
| Fermeture du poing (extension 37°) | 21 | 13 | 166 px | 6 |
| Poing, poignet de −60 à +30° | 19 | 15 | 516 px | 4 |
| Poing, inclinaisons | 10 | 10 | 105 px | 1 (221 px) |
| Index / majeur / annulaire / auriculaire fermé seul | 44 | 18 | 244 px (annulaire) | 0 |
| Les mêmes, poignet aligné | 44 | 1 à 4 par doigt | 180 px | 0 |
| Pouce seul | 11 | 5 | 112 px | 0 |
| Poing avec index tendu | 11 | 9 | 532 px | 0 |
| Fermeture, poignet aligné | 11 | 9 | 494 px | 0 |
| TOTAL | 171 | 91 | 532 px | 17 |

Les défauts vus par Kenny sont donc reproduits sur PC. Rugosité et entailles sont peu utiles telles quelles (les espaces normaux entre doigts ouverts les gonflent) : à affiner. La surface varie de 0,80 à 1,18 selon les séries.

**2. Audit des mesures 293 et 529.** NON comparables : N.49 balayait les angles linéairement, N.50 avec la chorégraphie « naturelle » (phalanges en avance). À balayage identique : 293 (N.49) contre 283 (N.50). Au pire pas de N.50, les triangles retournés couvrent 0 px VISIBLE, 335 px texturés mais OCCULTÉS par une autre pièce, le reste dans les marges TRANSPARENTES. Conclusion : ce compteur ne mesurait pas ce que Kenny voit ; « 0 pénétration » et « peu de pixels retournés » ne disent rien des trous. Les quatre contrôles ci-dessus deviennent obligatoires, sur les transitions.

**3. Diagnostic par rubrique.**
- Géométrie des phalanges : chaque doigt est une feuille plate (sa face dorsale dessinée) pliée dans l'espace. Aucune épaisseur : pliée à 90°, la feuille se voit par la tranche, donc le doigt « se rétracte » au lieu de montrer son dessus puis son bout.
- Continuité des surfaces : les pièces (paume, quatre doigts, pouce) sont des feuilles indépendantes qui ne se recouvrent que sur 10 à 20 px dessinés. Dès qu'une articulation tourne hors du plan, le recouvrement s'ouvre : fissure.
- Surfaces cachées : ni face palmaire, ni flancs, ni bouts, ni palmure n'existent. Tout ce qui devrait apparaître quand la main tourne est du vide.
- Poids de déformation : corrects pour une feuille ; ils ne peuvent pas créer de matière.
- Projections : le dessin du poing n'est juste que pour SA projection (poignet en extension de 37°). Attaché aux feuilles, il est étiré ou comprimé ailleurs.
- Profondeur : elle est donnée par pièce ou par os, pas par une surface ; l'ordre d'affichage est donc réglé par des règles (« pouce devant l'index si… »), une par cas.
- Occlusions : même cause ; chaque nouvelle pose demande une nouvelle règle.
- Masques alpha : le seuil net de N.50 supprime les fantômes, mais il découpe aussi les marges, ce qui élargit les fissures.
- Correctifs de pose : la bande dessinée sous les doigts est une image plate, coupée quand le poignet est aligné ou fléchi (d'où les trous entre les jointures), et mise à l'échelle en extension (d'où les fragments sous les doigts).
- Reconstruction des contours : le liseré et l'encre sont peints dans les dessins ; ils ne suivent pas la silhouette réelle après déformation.
- Contacts doigts / paume : ils sont justes (0 pénétration), mais portent sur des os, pas sur des surfaces.

**Cause exacte des trous et des fragments.** Trous entre les doigts et à la base du pouce : aucune surface ne relie les racines des doigts côté paume ; le seul bouche-trou (bande dessinée) est désactivé hors de l'extension. Trou à la racine d'un doigt fermé seul : la feuille du doigt part vers l'arrière et rien ne ferme la jointure (correctif fait pour le seul majeur en N.38). Fragments sous les doigts en extension : la bande dessinée, étirée, dépasse des doigts. Depuis N.29, chaque trou a été rebouché par une pièce valable pour une pose : c'est la méthode de représentation qui est insuffisante, pas un réglage.

**4. Comparaison des architectures** (A : système actuel + correctifs ; B : 2,5D amélioré, surfaces complètes et volumes par phalange ; C : géométrie 3D simplifiée de la main, rendu manga ; D : volumes + correctifs dessinés pilotés par la pose).

| Critère | A | B | C | D |
|---|---|---|---|---|
| Qualité anatomique | faible (trous structurels) | bonne | très bonne | bonne à très bonne |
| Qualité visuelle (identité Quest) | très bonne à plat, mauvaise en mouvement | bonne sur les faces dessinées, pauvre sur les faces calculées | risque fort de « rendu 3D » à la place du dessin | bonne : le dessin reste la peau, les correctifs restent dessinés |
| Liberté articulaire | faible hors des poses dessinées | bonne | totale | bonne |
| Stabilité des animations | mauvaise (mesurée) | bonne (prototype : 0 trou) | bonne | bonne |
| Préhension des équipements | très difficile (pas de face palmaire) | possible | la meilleure | possible, avec un dessin de paume |
| Gants | un jeu de pièces par pose | une texture par gant | un matériau par gant | une texture par gant + correctifs |
| Autres morphologies | tout redessiner et redécouper | volumes recalculés depuis le dessin | un modèle par morphologie | volumes recalculés depuis le dessin |
| Orientations | une ressource par orientation | dos, tranche et trois-quarts depuis un jeu ; paume à dessiner | toutes | comme B, les dessins corrigent les vues clés |
| Nombre de ressources | croît avec chaque pose | faible | faible en dessins, mais modèle et matériaux à créer | faible à moyen |
| Coût de développement | faible par correctif, sans fin | moyen | élevé (modélisation, rendu manga, compétences absentes du projet) | moyen à élevé |
| Performances mobiles | bonnes (non mesurées sur téléphone) | à mesurer (2,7 ms de calcul sur PC pour un doigt et la paume) | à mesurer, probablement correctes | comme B |
| Maintenabilité | mauvaise (règles par cas) | bonne | bonne mais autre métier | bonne |

**Recommandation : D, construit par étapes en commençant par B.** A est écarté par les mesures. C donnerait la meilleure anatomie, mais c'est un vrai modèle 3D de la main : il sort de la décision « 3D définitivement arrêtée » du 13/12, demande des compétences et des ressources que le projet n'a pas et met l'identité dessinée en risque ; ce n'est pas la solution la plus simple qui suffit. B règle la cause (surfaces fermées, profondeur réelle, occlusion sans règle) avec les ressources existantes ; D lui ajoute ce que B ne sait pas faire seul : les dessins comme correctifs pilotés par les angles (dessin du poing sur les faces dorsales, plus tard un dessin de paume). À dire clairement : B et D donnent à la main une géométrie en volume calculée (tubes et surface gonflée déduits des dessins, tampon de profondeur). Ce n'est ni un personnage 3D ni une caméra libre, le rendu reste le dessin 2D, mais c'est un pas de plus que le 2,5D actuel : c'est à Kenny de dire si cela reste dans le cadre de sa décision du 13/12.

**5. Prototype minimal (IMPLÉMENTÉ, TESTÉ sur PC, NON validé).** `banc_main/proto_doigt_volume_modele.html` + `construire_proto_doigt.py` → `dist/proto_doigt_volume.html` (0,55 Mo, autonome). Ressources existantes seulement (découpage N34 de S06e). Index = tube FERMÉ balayé le long de ses trois os (rayon = demi-largeur mesurée sur le dessin, zones souples aux articulations, prolongé dans la paume) ; paume et avant-bras = silhouette gonflée en volume, dont les deux faces se rejoignent sur le bord ; poignet = rotation dans l'espace ; face dorsale = dessin, autres faces = teinte de peau ; encre et liseré recalculés sur la silhouette réelle et sur les sauts de profondeur. Mêmes os, mêmes pivots, mêmes contrôleurs (MCP, IPP, IPD, écartement, flexion et inclinaison du poignet). API `window.__proto`.

| Contrôle (mêmes cadre et outils) | Banc N.50, index seul | Prototype |
|---|---|---|
| Poses mesurées | 22 | 104 (flexion à quatre orientations du poignet, flexion et inclinaison du poignet, écartement, vues trois-quarts et profil) |
| Poses avec trous | 7 (138 px au plus) | 0 |
| Poses avec fragments | 0 | 0 |
| Longueur de l'os de l'index dans l'espace | constante | 327 px natifs à toutes les poses |
| Calcul / image complète (PC, rendu logiciel) | 2,8 / 4,1 ms (main entière) | 2,7 / 7,8 ms (un doigt et la paume, 47 000 sommets, non optimisé) |

**Limites du prototype (non masquées).** Un seul doigt : la comparaison ne porte pas sur un poing complet. Faces palmaires et latérales en teinte unie, sans dessin. Avant-bras trop mince vu de profil (épaisseur déduite de la silhouette, plafonnée). Bord de la paume irrégulier en vue oblique. L'index fermé disparaît derrière la paume en vue dorsale stricte : la saillie de la jointure n'est pas modelée. Encre calculée plus pauvre que l'encre dessinée. Erreurs rencontrées et corrigées pendant la construction : couture ouverte au bord de la paume (trous de 10 à 605 px avant de ramener les sommets du bord sur la silhouette), lignes parasites dues au codage de la profondeur. Aucune mesure sur téléphone.

**Suite proposée (rien n'est lancé).** Si Kenny valide la stratégie : étendre le volume aux trois autres doigts puis au pouce avec les ressources existantes, attacher le dessin du poing aux faces dorsales comme correctif, refaire les 171 poses avec les quatre contrôles sur les transitions, mesurer sur son téléphone ; un dessin de la paume ne sera proposé qu'ensuite, documenté avant toute génération. Dossier d'audit pour ChatGPT : `/mnt/project-files/prototypes/rig/captures/N51_audit_main_2026-12-16.zip`. Planche : `captures/N51_diagnostic_prototype.png`.

### N.52 Main volumique complète, architecture D (Kenny, 16/12 21h57 : orientation D validée, implémentation non validée) — banc indépendant, moteur inchangé, AUCUNE génération

**Demande.** Fiabiliser les contrôles, construire une main proche volumique complète, séparer strictement les couches, présenter douze configurations, leurs transitions, des combinaisons et six vues depuis la même géométrie, mesurer les performances avec deux mains, livrer banc, animations, résultats bruts, scripts, code, comparaison N.50 / N.51 / N.52. N.50 reste définitivement refusé comme architecture de rendu ; ses dessins, ses contrôleurs et ses tests réutilisables sont conservés.

**Fichiers.** `banc_main/main_volume_modele.html` (tout le banc, six couches commentées) + `banc_main/construire_main_volume.py <découpage N34 de S06e> <sortie>` → `dist/main_volume.html` (1,0 Mo, autonome). API `window.__main` : `set(configuration ou pose, transition 0..1, vue)`, `controle()`, `visibilite()`, `perf()`, `aff()`, `vue()`, `taille(l, h, suréchantillonnage)`, `url()`, `alphaURL()`, `idURL()`, `rapport()`, `CONFIG`, `VUES`. Scripts d'audit : sources `rig_S06c_poing_ferme/N52/` (`audit52.cjs`, `controles52.py`, `marque52.py`, `planches52.py`, résultats bruts dans `resultats_bruts/`).

**1. Contrôles fiabilisés.** La valeur `ret:0` écrite à la main dans `auditp.cjs` (N.51) est supprimée du script et des résultats de N.51 ; une mesure absente s'écrit désormais « non mesuré ». Tout ce qui suit est calculé par le banc sur la géométrie de la pose, ou relu dans l'image :
- fermeture topologique de chaque maillage, à chaque pose : arêtes de bord, arêtes partagées par plus de deux triangles, arêtes mal orientées, caractéristique d'Euler (2 pour un volume fermé) ;
- triangles dégénérés (aire inférieure à 0,02 px²) ; triangles retournés, par deux tests (face d'un doigt tournée vers l'intérieur de son anneau ; normale inversée par le poignet ou la rotation de l'avant-bras) ;
- rupture de surface : étirement de chaque arête par rapport au repos ; racine de chaque doigt restée ou non dans le volume de la paume ;
- longueurs anatomiques : distance entre pivots des 15 os dans la pose finale ; longueur de la ligne centrale de la peau ;
- intersections volume contre volume : doigt / doigt, doigt / paume, doigt / barre, en px natifs, avec la valeur au repos donnée à part ;
- contacts : pénétration demandée par la pose, pénétration restante après résolution ;
- occultations : pixels de chaque pièce rendue seule et pixels visibles dans la main complète ; une pièce « entièrement occultée » a une autre partie du volume devant elle (normal), une pièce « absente du rendu » ne produit aucun pixel même seule (anormal) ;
- image : fragments détachés, vides entourés par la main, classés par la carte des pièces en « espace entre deux volumes » ou « trou dans une seule pièce » ; volume et surface de chaque pièce par rapport au repos.

**2. Géométrie (implémentée).** Paume, poignet et avant-bras : silhouette du dessin S06e gonflée en UN volume fermé (11 991 sommets, 23 978 triangles, maille de 8 px natifs), dos plus plat, éminences thénar et hypothénar côté paume, avant-bras presque rond, coupe du haut du cadre refermée par une paroi, bord posé sur la silhouette. Quatre doigts et pouce : tubes fermés à section elliptique (rayon mesuré sur chaque dessin), 16 côtés, un anneau tous les 4 px, bouts arrondis, racine prolongée dans la paume. Les 15 os existants sont conservés tels quels (14 phalanges + métacarpien mobile du pouce), RIGIDES : la peau s'arrondit dans chaque zone articulaire (courbe entre les deux os), avec saillie côté dos, compression côté pli, et une limite au centre de courbure qui empêche la peau de se retourner. Pouce : le métacarpien passe devant la paume (42° au plus) et la traverse (26°), les deux phalanges fléchissent dans son plan et le ramènent vers la paume. Poignet : flexion et inclinaison réparties sur une zone souple asymétrique (130 px côté avant-bras, arrêtée avant la base du pouce côté main, pour que tous les os de la main restent rigides). Avant-bras : rotation répartie du haut du cadre au poignet. Aucun os ajouté, aucune proportion maîtresse modifiée ; seule la profondeur (absente du dessin) est déduite.

**3. Couches séparées (implémentées dans le code, désactivables dans le banc).** 1 structure anatomique (os, pivots, contrôleurs, limites) ; 2 déformations (peau fermée) ; 3 contacts ; 4a textures manga (dessin existant, étoiles retirées) ; 4b étoiles et éclats (extraits des dessins, 21 972 px) ; 4c correctifs artistiques : emplacement prévu, VIDE (spécifié, non implémenté) ; 4d encre calculée sur la silhouette réelle et les sauts de profondeur ; 4e liseré violet ; 4f équipement (barre, matériau neutre provisoire) ; 5 contrôles ; 6 interface. La géométrie ne fixe que la forme, la profondeur et les occultations : aucun éclairage sur les faces dessinées ; les faces sans dessin reçoivent une teinte de peau unie très légèrement ombrée. Un mode « géométrie seule » permet de juger la forme sans le dessin.

**4. Contacts et occultations.** Occultations : tampon de profondeur sur des volumes fermés, aucune règle par pose. Contacts : calculés sur les volumes (rayons des doigts, épaisseur de la paume, barre), résolveur unique : fermeture d'ensemble jusqu'au premier contact, puis chaque articulation continue seule de la base vers le bout ; pouce résolu après les doigts, contre la paume, la barre et les doigts. Tolérance : 3 px natifs (0,6 px du rig) d'enfoncement de la pulpe.

**5. Résultats mesurés (PC, rendu logiciel ; 413 poses, 831 images, 0 erreur).** 22 configurations (les douze demandées, chaque doigt seul, quatre combinaisons) en 11 étapes de transition, six vues ; 14 séries dans le cadre de N.50.

| Contrôle | Résultat sur 413 poses |
|---|---|
| Maillages fermés (bord, non variété, orientation, Euler) | oui à toutes les poses, six pièces |
| Triangles dégénérés | 0 |
| Triangles retournés (doigt ; poignet et rotation) | 0 ; 0 |
| Écart de longueur des 15 os | 0 % |
| Ligne centrale de la peau | jusqu'à −9,7 % (elle coupe l'angle des articulations ; les os ne changent pas) |
| Étirement maximal d'une arête | ×3,1 (pouce), ×2,2 (doigts) au dos des articulations |
| Volume d'une pièce par rapport au repos | 0,86 à 1,03 |
| Contact demandé / restant | 74,9 px / 3 px natifs au plus |
| Intersection doigt / doigt | 5,8 px au repos (annulaire et auriculaire, qui se recouvrent déjà dans le dessin), 8,6 px au plus |
| Racines de doigt hors de la paume | 0 |
| Fragments détachés (831 images) | 0 |
| Vides entourés par la main (831 images) | 104 images, 255 px au plus ; bordés par deux volumes (espaces entre doigts) sauf 1 image (4 px) |
| Pièces absentes du rendu | aucune |
| Pièces entièrement occultées | doigts fermés en vue dorsale, pouce en vue latérale côté auriculaire, etc. : liste par vue dans `synthese.json` |

**Comparaison sur les 14 séries comparables (171 poses, même cadre).** N.50 : 91 poses avec trous (532 px au plus), 17 avec fragments. N.52 : 13 poses avec vides entre doigts (226 px au plus), 0 trou dans une pièce, 0 fragment. N.51 ne couvrait que l'index (104 poses, 0 trou, 0 fragment). Écart de protocole à connaître : dans les séries « poignet à −37° » de N.52, le poignet est à 0° à la première étape.

**6. Performances, deux mains actives (41 142 sommets, 82 228 triangles ; PC, rendu LOGICIEL).** Processeur 8,0 ms par image : contacts 3,1, déformation 1,3, poignet et rotation 1,4, normales 2,0, envoi 0,2. Rendu, attente de fin d'exécution comprise : 25 ms (440 × 440, sans suréchantillonnage), 32 ms (×2), 65 ms (720 × 720, ×2) : ce chiffre mesure le rendu logiciel du PC de test, pas une carte graphique. Mémoire : géométrie 2,7 Mo pour deux mains, textures 8,5 Mo, cible de rendu 1,2 à 12,4 Mo, mémoire JavaScript 47 Mo. Le temps de carte graphique seul n'est pas mesurable dans ce navigateur. Compatibilité mobile : NON établie ; le banc a un bouton « Mesurer les performances sur cet appareil » pour le faire sur le téléphone. 8 ms de processeur pour les seules mains est trop pour un personnage complet à 60 images par seconde : à optimiser (contacts et normales d'abord).

**7. Défauts connus (non masqués).** Pouce du poing : fermé à 55 % seulement, il bute contre l'index et ne passe pas devant les doigts. Vue dorsale stricte : les doigts fermés sont cachés par la paume, sans saillie des jointures. Paume bombée au lieu de creuse. Faces palmaires, flancs et bouts en teinte unie, sans dessin ; encre calculée plus pauvre que l'encre dessinée. Étoiles : séparées par un seuil de clarté, qui prend aussi les reflets les plus vifs. Main à plat : la pose est présentée, l'appui au sol n'est pas résolu dans ce banc. Barre : les doigts l'entourent, la paume ne s'y moule pas. Annulaire et auriculaire se recouvrent légèrement. Correctifs artistiques : aucun. Aucune mesure sur téléphone. Main éloignée, préhension d'autres objets, autres morphologies : non traitées.

**Statut.** SPÉCIFIÉ : couche des correctifs dessinés, appui au sol, optimisations. IMPLÉMENTÉ et TESTÉ sur PC : tout le reste de cette section. VALIDÉ : rien (seule l'orientation D l'est). Livrables : planches `captures/N52_1` à `N52_4`, quatre animations `N52_*.gif`, dossier `captures/N52_main_volumique_2026-12-16.zip`, sauvegarde `sauvegardes/main_volume_N52/`.

### N.53 Correction structurelle de la géométrie de la main : construction par sections anatomiques (Kenny, 16/12 22h50 : géométrie N.52 refusée, architecture D conservée) — banc indépendant, moteur inchangé, AUCUNE génération
Décision de Kenny du 16/12 à 22h50, après essais sur son téléphone : la géométrie N.52 n'est PAS validée (main et avant-bras aplatis de profil, longues bandes blanches ou sombres sur les flancs, raccords de texture irréguliers en trois-quarts, perte de lisibilité en rotation, doigts repliés mal représentés, liseré irrégulier, pouce, paume et jointures incorrects). L'architecture D et les acquis topologiques sont conservés. N.52 est sauvegardé (étiquette `sauvegarde-main-volume-N52`, dossier `prototypes/rig/sauvegardes/main_volume_N52/`, banc et artifact N.52 inchangés). Livré le 17/12 vers 1h30. `src/` inchangé.

**1. Diagnostic structurel : le gonflement de silhouette est INSUFFISANT.** Un volume fermé n'est pas une anatomie. Rubrique par rubrique, causes lues dans le code N.52 et vérifiées par la mesure (§5) :
- Géométrie : la paume, le poignet et l'avant-bras de N.52 sont la silhouette dorsale gonflée en LENTILLE, dont l'épaisseur tombe à zéro sur le contour. La section est donc une amande à arête vive : rapport épaisseur / largeur mesuré de 0,56 à 0,75 sur l'avant-bras (un avant-bras est presque rond : 0,84 à 0,87 dans les hypothèses de N.53), 0,28 à 0,42 dans la paume avec un bord qui ne fait que 37 à 51 % de l'épaisseur du centre. C'est l'aplatissement vu de profil. La base du pouce appartenait à la paume statique (pas de volume propre), et la paume dépassait la ligne des articulations MCP, ce qui cachait les jointures.
- Coordonnées de texture : une seule projection dorsale pour toute la face dorsale. Sur les flancs, la surface est presque parallèle à l'axe de projection : 14,9 % de la surface dessinée de la paume était étirée plus de 3 fois et 4,4 % plus de 10 fois. Quelques pixels du dessin (le trait de contour sombre, le reflet de bord clair) étaient étalés sur toute la hauteur du flanc : ce sont les LONGUES BANDES blanches ou sombres.
- Textures : aucune faute des illustrations ; elles ne décrivent qu'une vue. Le reste doit recevoir autre chose qu'un dessin étiré.
- Normales : lissées, correctes ; mais l'arête vive de la lentille fait basculer l'éclairage d'un pixel à l'autre sur le contour.
- Masques alpha et bascule dessin / teinte : passage brutal (0 ou 1) entre face dessinée et teinte unie, posé sur un bord de paume en escalier (maille de 8 px) : ce sont les COUTURES irrégulières en trois-quarts.
- Profondeur et encre : l'encre « pli » se déclenchait sur la simple pente de profondeur (différence première) : une face inclinée devenait une bande sombre.
- Liseré : 8 prises binaires autour d'un contour en escalier : largeur irrégulière.

**2. Reconstruction par sections anatomiques (banc `dist/main_sections.html`, modèle `banc_main/main_sections_modele.html`, construction `banc_main/construire_main_sections.py`).** Le dessin S06e ne fournit plus que des LARGEURS ; toutes les épaisseurs viennent d'un bloc de paramètres anatomiques `ANAT`, documenté dans le code, réglable par quatre curseurs du banc (avant-bras, paume, creux, jointures). Ce sont des HYPOTHÈSES anatomiques usuelles, PAS des mesures du personnage et PAS une référence définitive : elles restent à valider par Kenny.
- 167 stations perpendiculaires à la ligne médiane (avant-bras puis main jusqu'à la ligne des têtes métacarpiennes), une section fermée par station : rapport épaisseur / largeur (0,88 en haut de l'avant-bras, 0,68 au poignet, 0,34 aux têtes métacarpiennes), part dorsale, forme de superellipse, voûte transversale (plus marquée côté auriculaire), éminences thénar et hypothénar, creux palmaire, coussinets sous les MCP, rayons des métacarpiens et saillies des jointures sur le dos, styloïde ulnaire, extrémité arrondie.
- Doigts et pouce : anneaux de 16 sommets, rayon dorsal et rayon palmaire par anneau, racine rehaussée vers sa tête métacarpienne, nœuds des articulations, bout aminci (ongle) ; le pouce a son volume propre depuis son métacarpien (ventre thénar), il est retiré de la paume.
- Plis : courbe de Bézier dans chaque zone articulaire, saillie dorsale, compression palmaire, la peau ne franchit ni le centre de courbure ni le plan bissecteur du pli ; conservation locale du volume par un bourrelet plafonné à 12 %.
- Proportions maîtresses et 15 os : INCHANGÉS (longueurs, pivots, contrôleurs, limites). Aucune modification des os n'a été faite ; une modification est PROPOSÉE au point 8, non appliquée.

**3. Fermeture naturelle et pouce.**
- Trajectoire du pouce en trois dimensions : antépulsion 42°, traversée 8°, pronation 18°, plus une avance supplémentaire (jusqu'à 22°) qui suit la fermeture de l'index et du majeur. Elle dépend de la pose et non d'un essai de contact : elle varie sans saut.
- Constat : le pouce DESSINÉ est déjà fléchi de 18° et 17° au repos. Les 80° demandés à son articulation du bout donnaient 97° réels. Les contrôleurs de flexion du pouce couvrent maintenant ce qui reste jusqu'à la limite anatomique comptée depuis le pouce droit.
- Résultat mesuré dans le poing complet : opposition 100 %, flexions du pouce 94,5 % (N.52 : pouce bloqué à 55 %), le pouce passe DEVANT les doigts repliés, contact restant 2,05 px (tolérance de 3 px de N.52, inchangée).
- Doigts : au contact de la paume, la base et le milieu se ferment entièrement (MCP 85°, IPP 105°) et c'est le bout qui cède (la pulpe se pose à plat) ; autour d'un objet le doigt s'enroule. Doigts voisins : écartement ajouté jusqu'à 8° s'ils se gênent plus qu'au repos.

**4. Rendu de diagnostic : quatre modes indépendants.** Squelette seul ; géométrie seule (gris neutre mat, une lumière, mode par défaut) ; géométrie avec grille de texture (damier de 40 px du dessin, zones sans dessin en orange) ; rendu manga actuel. Six orientations, rotation libre, rotation complète animée, cadres « Main » et « Bras entier ». Dans le rendu manga, le dessin n'est montré que là où la vue ne l'agrandit pas de plus de 1,5 à 2,6 fois par rapport à la vue où il a été dessiné ; au-delà la surface reçoit la teinte de peau ombrée (jamais un dessin étiré). Encre par différence SECONDE de profondeur (une face inclinée ne déclenche rien). Liseré : couronne de largeur constante (16 prises sur un rayon).

**5. Tests (PC, rendu logiciel ; AUCUNE mesure sur téléphone).** 1 215 poses, 0 erreur de page. Aucun seuil de N.52 modifié. Scripts et résultats bruts : `sources/…/rig_S06c_poing_ferme/N53/`.
- Contrôles de N.52 conservés : maillages fermés partout (0 arête de bord, 0 arête non variété), 0 triangle dégénéré, 0 triangle retourné (doigts et poignet), longueurs des os constantes (écart 0 à 0,001 %), 0 fragment, 0 trou dans une pièce, contact restant 3,08 px au plus pour une tolérance de 3 px (dépassement de 0,08 px dit tel quel, seuil non modifié), intersection main ouverte au repos 0 px (N.52 : 5,81 px).
- Épaisseurs et sections (mêmes plans de coupe, planche 4) : rapport épaisseur / largeur N.52 puis N.53 : haut de l'avant-bras 0,56 puis 0,86 ; milieu 0,75 puis 0,84 ; poignet 0,62 puis 0,65 ; milieu de la paume 0,30 puis 0,38 ; têtes métacarpiennes 0,28 puis 0,37 ; épaisseur du bord / centre 0,37 à 0,50 puis 0,51 à 0,75. Les valeurs de N.53 égalent ses hypothèses par construction : ce contrôle prouve que le maillage réalise les paramètres, PAS que les paramètres sont justes.
- Conservation locale des volumes (par zone) : IPP des doigts fermés 0,87 à 0,89 ; articulation du bout du pouce 0,49 (pouce fermé seul) et 0,52 (poing) : DÉFAUT, cause au point 8 ; ailleurs 0,92 à 1,03.
- Continuité doigts / paume : aucune racine hors de la paume ; marche dorsale à la racine des doigts jusqu'à 30,6 px natifs (6 px du rig) : DÉFAUT visible en géométrie seule (les jointures ne sont pas modelées une à une).
- Auto-intersections réelles (triangle contre triangle) : 0 au repos dans chaque pièce ; dans le pli d'un doigt fermé 68 à 80 triangles, 306 dans le poing : DÉFAUT (la chair du pli se recoupe au lieu de se comprimer). Entre pièces au repos : 153 entre la base du pouce et la paume (recouvrement voulu : le métacarpien du pouce est logé dans la paume).
- Intersections entre doigts : enfoncement latéral index / majeur 24,2 px natifs dans le poing et 11,3 px à la prise de barre, malgré 8° d'écartement ajouté ; 402 triangles en intersection entre doigts dans le poing : DÉFAUT NON RÉSOLU.
- Déformation du dessin : étirement médian 1,16 à 1,19, 95e centile 3,2 (paume), plus aucune surface étirée plus de 10 fois (N.52 : 4,4 % de la paume) ; à l'affichage l'agrandissement est en plus plafonné.
- Continuité du contour et liseré : irrégularité du contour 3,9 % en moyenne et 18,8 % au pire (N.52 : 4,4 % et 27,9 %) ; liseré présent sur 99,84 à 100 % du contour ; variation locale de sa largeur 12,3 % (N.52 : 10,9 %) : PAS d'amélioration mesurée sur ce point.
- Stabilité en rotation (72 vues par tour, 5 configurations) : 0 fragment, 0 trou dans une pièce ; variation de surface entre deux vues 3,4 à 10,2 % (N.52 : 4,5 à 10,7 %).
- Fermeture et ouverture progressives : aller et retour identiques (0°) ; plus grande variation d'un angle entre deux pas de 2 % : 11,5° (bout de l'auriculaire quand sa pulpe se pose sur la paume) ; les sauts de 44° (prise de barre) et de 24° (pouce) trouvés pendant l'audit ont été corrigés à la cause.
- Occultation normale contre disparition anormale : 0 pièce absente de son propre rendu ; les pièces entièrement cachées le sont par une autre pièce (listées dans les résultats).
- Vide de 4 px de N.52, reproduit : pose « Auriculaire fermé seul » à 100 %, vue côté pouce, pixels x 188 à 190, y 199 à 200, entièrement bordé par l'auriculaire. C'est l'œil de la boucle que forme le doigt replié sur lui-même, vu de côté, pas une déchirure (le maillage n'a aucune arête de bord).

**6. Performances (deux mains actives, même machine, même protocole, rendu logiciel).** N.52 : 41 142 sommets, processeur 11,2 ms (contacts 4,3 ; déformation 2,0 ; poignet 2,0 ; normales 2,7). N.53 : 16 716 sommets, processeur 7,0 ms (contacts 4,0 ; déformation 0,5 ; poignet 1,1 ; normales 1,2). Pistes MESURÉES sans les retenir : normales calculées par la carte graphique 6,4 ms (mais facettes visibles) ; niveau de détail 2 (6 108 sommets) 2,9 ms. Piste NON implémentée : contacts simplifiés (c'est désormais le premier poste : 4 ms) et résolution des contacts une image sur deux. Rendu logiciel 44 à 116 ms selon la taille : sans signification pour un téléphone. Mémoire de géométrie par main : 0,40 Mo (N.52 : 0,99 Mo). Mobile NON mesuré : bouton de mesure dans le banc. Rien n'a été sacrifié à l'optimisation : le niveau 1 reste le réglage par défaut.

**7. Statut.** SPÉCIFIÉ : hypothèses anatomiques `ANAT`, trajectoire du pouce, règle d'application du dessin. IMPLÉMENTÉ : banc N.53 complet (sections, doigts, pouce, contacts, quatre modes, contrôles, niveaux de détail). TESTÉ : sur PC seulement (1 215 poses). VALIDÉ : rien ; la structure anatomique attend Kenny, sur son téléphone, en mode géométrie seule.

**8. Défauts connus et proposition (rien n'est masqué).**
- Le pouce perd la moitié de son volume à son articulation du bout quand il se plie. Cause mesurée : le pivot dessiné passe à 7 px du bord dorsal du pouce, 65 px de chair se trouvent du côté intérieur du pli. PROPOSITION, NON appliquée (elle touche un pivot) : recentrer la ligne des pivots du pouce d'environ 15 px natifs (3 px du rig) vers la pulpe, longueurs d'os inchangées. Conséquence : le pouce se plierait sans s'écraser ; le calage des dessins du pouce serait à refaire.
- Index et majeur s'enfoncent l'un dans l'autre dans le poing (24 px natifs) ; la chair des plis se recoupe.
- La base du pouce se lit encore comme un volume posé sur la paume : pas de peau continue entre le thénar et la première commissure.
- Les jointures ne sont pas modelées une à une sur le dos de la main ; marche à la racine des doigts.
- Les doigts repliés ont un profil en « cacahuète » (nœuds trop marqués par rapport au milieu des phalanges).
- Bouts de l'index et de l'auriculaire dépliés dans le poing (la pulpe posée à plat).
- Faces non dessinées en teinte unie ; reflets peints fixes, encore visibles sur la tranche en vue de côté.
- Main à plat : appui au sol non résolu ; la paume ne se moule pas sur la barre.
- Aucune mesure mobile.

**Livrables.** Banc `dist/main_sections.html` (artifact séparé, N.52 conservé) ; planches `captures/N53_1_quatre_modes_six_vues.png`, `N53_2_comparaison_N52_N53.png`, `N53_3_configurations_geometrie.png`, `N53_4_sections_N52_N53.png` ; animations `N53_poing_lent_geometrie.gif`, `N53_poing_vitesse_normale_geometrie.gif`, `N53_poing_lent_manga.gif`, `N53_rotation_complete_geometrie.gif` ; archive `captures/N53_main_sections_2026-12-17.zip` (banc, code source, scripts, résultats bruts). Toujours en vigueur : aucune génération, aucun correctif artistique, moteur intouché, pas d'autres morphologies, transfert obligatoire des raccords coudes / avant-bras de N.45 vers le moteur.

### N.54 Continuité anatomique et correction des articulations : pivots recentrés, peau continue, paume déformable en option (Kenny, 17/12 3h03 : architecture D poursuivie, géométrie N.53 non validée) — banc indépendant, moteur inchangé, AUCUNE génération
Décision de Kenny du 17/12 à 3h03, après un audit indépendant des planches et de l'animation N.53 : poursuite de l'architecture D validée ; recentrage des trois pivots du pouce autorisé sous conditions (longueurs d'os conservées, position anatomiquement justifiée) ; géométrie N.53 NON validée : « les doigts ressemblent encore à des éléments mécaniques rapportés sur la paume », « Ne confonds pas fermeture topologique des pièces et continuité anatomique de l'ensemble. » N.53 est sauvegardé (étiquette `sauvegarde-main-sections-N53`, dossier `prototypes/rig/sauvegardes/main_sections_N53/`, banc et artifact N.53 inchangés). Livré le 17/12 vers 4h15. `src/` inchangé, aucune illustration reprise.

**1. Pivots (planche `N54_5_pivots_avant_apres.png`, données `resultats_bruts/pivots_avant_apres.json`).**
- Mesure du centrage, sur le dessin maître de la main ouverte : pour chaque articulation, écart entre l'os et le milieu de la largeur dessinée, en part de la demi-largeur (0 = au centre, 1 = sur le bord). Avant : pouce −0,05 / −0,37 / −0,79 / −0,75 (de la racine au bout) ; index −0,23 / −0,27 / −0,20 / −0,23 ; majeur 0,07 / 0,49 / 0,79 / 1,09 ; annulaire 0,09 / 0,49 / 0,59 / 0,89 ; auriculaire 0,05 / 0,14 / 0,13 / 0,30. Le défaut ne concernait donc pas que le pouce : l'axe du majeur sortait du doigt à son bout, celui de l'annulaire en était à 89 %.
- Justification anatomique : l'axe de flexion d'une articulation interphalangienne traverse la tête de la phalange, donc le milieu de la section ; un pivot posé au bord fait tourner toute la chair d'un seul côté (65 px de chair côté pli pour 7 px côté dorsal au bout du pouce en N.53 : volume 0,49).
- Règle appliquée : le premier pivot de chaque doigt (racine) ne bouge pas ; les pivots suivants sont ramenés au milieu de la largeur dessinée en conservant la longueur de chaque os (écart au plus 0,01 px). Le pouce, vu de trois quarts dans le dessin, garde son axe à 25 % de la demi-largeur du côté dorsal (ongle), parce que sa largeur dessinée mêle largeur et épaisseur.
- Déplacements (px natifs du dessin, cadre 1024 × 1536) : pouce 0 / 5,0 / 21,4 / 12,8 ; index 0 / 12,0 / 7,3 / 8,4 ; majeur 0 / 21,1 / 30,4 / 32,9 ; annulaire 0 / 21,4 / 22,2 / 32,5 ; auriculaire 0 / 5,1 / 3,7 / 10,1. Rotation correspondante des os : pouce −1,9° / −6,5° / +4,6° ; index −4,4° / +3,3° / −0,8° ; majeur +6,9° / +5,9° / +1,5° ; annulaire +7,4° / +0,5° / +6,9° ; auriculaire +2,2° / −1,3° / +5,1°.
- Sections traversées : largeurs dessinées de 53 à 114 px aux pivots (tableau de la planche). Axes de rotation : même nature (flexion autour de l'axe perpendiculaire à l'os dans le plan de la section), ils passent désormais par le centre.
- Conséquences sur les dessins : aucun dessin modifié ni redécoupé ; seule l'attache du dessin à l'os change. Les pivots du découpage N34 ne sont pas modifiés dans les ressources : les deux jeux sont dans le banc, l'adresse terminée par `#pivots=origine` recharge les anciens. Les 15 os et leurs longueurs sont inchangés. Le moteur principal n'utilise pas ces pivots recentrés.
- Statut : implémenté et testé sur PC dans le banc ; NON validé ; ces pivots ne deviennent la référence que si Kenny les valide.

**2. Peau continue.** La cause de l'aspect « pièces rapportées » de N.53 est structurelle : chaque doigt était un tube fermé enfoncé dans la paume, deux surfaces se croisaient à la racine (coupes de la planche `N54_4`). N.54 remplace les pièces par UNE surface fermée :
- un champ de distance décrit la paume (sections de N.53 conservées), chaque doigt (section en superellipse le long des os) et leur réunion lissée, plus large à la base du pouce (éminence thénar) et au fond des commissures (palmure) ;
- la surface est extraite une fois au chargement (grille adaptative, 24 026 sommets et 48 048 triangles par main, environ 1,4 s sur PC), dans une pose où les doigts sont légèrement écartés pour qu'ils ne se soudent que jusqu'à la commissure, puis ramenée à la pose du dessin ;
- chaque sommet est attaché à la paume et à deux doigts au plus, avec une part de paume qui décroît régulièrement le long de la racine ; partage entre deux doigts seulement au fond de la commissure ;
- pendant la flexion : saillie dorsale et compression palmaire aux articulations, limite au centre de courbure, et règle générale d'appui (un point de doigt qui entrerait dans la paume est ramené sur sa surface) ;
- corrections associées : bourrelet circulaire des articulations supprimé (relief de nœud réduit de 0,06 à 0,035 et étalé), marche d'épaisseur à la racine supprimée, plus de démarcation entre phalanges autre que le pli calculé.
- Les quatre modes de diagnostic, les réglages et l'interface de programmation de N.53 sont conservés. Le dessin est posé par six groupes de triangles qui partagent les mêmes sommets.

**3. Paume déformable : étude, et option présentée AVANT toute adoption.** Anatomie : les métacarpiens de l'index et du majeur sont presque fixes ; ceux de l'annulaire et de l'auriculaire fléchissent d'environ 10° et 20° à 30° à leur base, ce qui creuse la paume et arrondit la ligne des jointures dans le poing. Le banc contient cette mobilité comme OPTION désactivée par défaut (case « métacarpiens mobiles », ou adresse terminée par `#voute=1`) : rotation des deux métacarpiens autour d'un axe transversal placé à 18 % de la distance poignet / jointure du majeur, 10° et 22° au plus, pilotée par la flexion de la jointure du même doigt, sans contrôleur supplémentaire. Incidence sur l'architecture si Kenny l'accepte : DEUX articulations passives de plus (17 au lieu de 15), aucun contrôleur ajouté, aucune longueur changée. Mesures avec l'option dans le poing : métacarpiens à 10° et 20,7°, 1 695 sommets de paume déplacés, 69 px au plus, tête de l'auriculaire descendue de 56 px natifs. Limite : les contacts sont résolus sans tenir compte de cette voûte. Sans l'option, la paume ne se déforme pas (0 px), seules les racines suivent les doigts. Le changement de volume à la base du pouce vient de la peau continue (zone de fusion thénar), pas d'un os supplémentaire.

**4. Poing.** Écrasement du pouce : volume à l'articulation du bout 0,69 à 0,70 au pire (N.53 : 0,49). Index dans le majeur : enfoncement maximal mesuré 3,95 px toutes poses confondues (N.53 : 24,2 px). Jointures : relief mesuré, croissant régulièrement pendant la fermeture (index : jointure de la main 8,4 → 43,7 px, articulation du milieu 10,2 → 45,3 px) ; poing : 46 à 53 px pour l'index, le majeur et l'annulaire, 35 px pour l'auriculaire. Doigts en vue dorsale et plis : voir la planche `N54_1` et les défauts (§8).

**5. Avant-bras et poignet.** Sections de N.53 conservées ; coupes transversales N.53 / N.54 (largeur × épaisseur, px natifs) : haut de l'avant-bras 393,8 × 339,9 / 391,8 × 339,8 ; milieu 254,9 × 214,4 / 253,8 × 214,5 ; près du poignet 247,0 × 175,0 / 245,2 × 175,0 ; poignet 268,2 × 173,8 / 266,3 × 174,2 ; base de la paume 332,8 × 172,1 / 333,6 × 173,1 ; milieu de la paume 406,4 × 153,6 / 406,9 × 155,1 ; têtes des métacarpiens 413,9 × 149,3 / 421,7 × 156,1. Le fuseau de l'avant-bras (large en haut, resserré avant le poignet) est donc inchangé.

**6. Contrôles (aucun seuil modifié ; seuil d'appui toujours 3 px).** Les 1 215 poses de référence et leurs contrôles sont conservés ; 30 images s'ajoutent pour l'option. Mesures ajoutées : volume de chaque phalange et de chaque zone d'articulation, volume de chaque doigt et du pouce, continuité géométrique aux raccords (arêtes de bord, arêtes non variétés, caractéristique d'Euler), surface qui se traverse (paires de triangles classées : dans un doigt, entre doigts, doigt contre paume, dans la paume), déformation des racines (étirement des arêtes), continuité des normales par zone, stabilité fermeture / réouverture, relief des jointures, déformation de la paume. Contact normal contre pénétration : un contact est compté normal jusqu'à 3 px, pénétration au-delà. Résultats (PC, rendu logiciel, 1 245 images, 0 erreur de page) :
- Surface : fermée dans toutes les poses (0 arête de bord, 0 arête non variété, Euler 2), 0 fragment, triangles dégénérés 2 au plus, os constants (0,001 % au plus). 2 images (« Auriculaire fermé seul ») montrent un vide de 12 px entouré par le doigt replié, classé « dans une pièce » parce que la peau est d'un seul tenant : c'est un espace entre le doigt et la paume, pas un trou de surface.
- Triangles retournés par rapport à la ligne centrale : 111 au repos, 585 au plus (prise d'une barre), 529 (doigts) + 339 (paume et racines) dans le poing.
- Volumes : main entière 0,987 à 1,018 ; doigts entiers : index 0,94 à 1,05, majeur 0,95 à 1,04, annulaire 0,95 à 1,03, auriculaire 0,925 à 1,02, pouce 0,88 à 1,22 ; phalanges 0,94 à 1,09 ; zone la plus comprimée : articulation du milieu à 105°, environ 0,76 pour chaque doigt ; pouce 0,69 à 0,70.
- Racines : étirement d'arête médian 1,18 au plus, 99e centile 7,9 au plus, maximum 47,8 (commissure, annulaire fermé seul), minimum 0,047 ; étirement maximal toutes zones 55.
- Normales : arêtes à plus de 60° au repos : 1 (paume), 27 (doigts), 27 (raccords, sur 8 180) ; maximum en pose 22 / 386 / 327.
- Enfoncements : maximum 3,95 px (annulaire / auriculaire) ; 41 poses sur 424 au-delà de 3 px.
- Surface qui se traverse : au repos 33 triangles en cause ; poing 1 254 triangles en cause (277 paires dans un doigt, 354 entre doigts dont 183 entre le pouce et l'index, 661 doigt contre paume, 77 dans la paume) ; main semi-fermée 13 / 131 / 87.
- Stabilité : écart aller / retour 0 px ; déplacement maximal d'un sommet par pas de 2 % : 21,1 px (poing), 21,8 px (barre), 9,5 px (semi-fermée), 6,3 px (opposition) ; saut d'angle maximal du résolveur 11,97° (bout de l'annulaire entre 96 et 98 % ; N.53 : 11,5°).
- Rotation complète : variation de silhouette 10 % au plus, 0 fragment, 0 trou ; contour : irrégularité moyenne 3,72 %, liseré présent sur 99,9 à 100 % du contour.

**7. Performances (PC, mesurées seules, deux mains ; mobile NON mesuré).** N.53 : 6,62 ms de processeur (16 716 sommets). N.54 : 19,54 ms (48 136 sommets : contacts 4,4, déformation 8,6, poignet 3,1, normales 3,25). N.54 au niveau de détail 2 : 11,25 ms (24 416 sommets). La peau continue coûte donc environ trois fois N.53 ; aucune optimisation n'a été faite, pour ne pas sacrifier la qualité anatomique avant validation.

**8. Défauts connus (non masqués).**
- Peau tendue et irrégulière entre le pouce et l'index, et sur le dos du premier espace, en opposition et dans le poing (triangles très étirés, 183 paires qui se traversent).
- Fond des commissures très étiré quand un seul doigt se ferme (étirement jusqu'à 47,8).
- Plis qui se recoupent encore dans le poing (1 254 triangles en cause) : les contacts sont limités par échantillons, la surface elle-même n'est pas empêchée de se traverser.
- Perte locale de volume aux articulations pliées (0,76 ; pouce 0,70).
- Relief des jointures du pouce non mesuré.
- Option « métacarpiens mobiles » : contacts résolus sans la voûte.
- Faces non dessinées toujours en teinte unie (illustrations non reprises, comme demandé) ; appui au sol de la main à plat non résolu.
- Coût processeur triplé ; aucune mesure mobile.

**Statut.** Pivots recentrés, peau continue, option de paume, contrôles : IMPLÉMENTÉS dans le banc, TESTÉS sur PC, NON validés. Rien n'est intégré au moteur ; aucune duplication vers d'autres morphologies ; transfert générique des raccords de N.45 vers le moteur toujours dû.

**Livrables.** Banc `dist/main_continue.html` (artifact séparé, N.52 et N.53 conservés), construit par `banc_main/construire_main_continue.py` à partir de `banc_main/main_continue_modele.html` ; planches `captures/N54_1_comparaison_N53_N54.png`, `N54_2_six_orientations_modes.png`, `N54_3_gros_plans_articulations.png`, `N54_4_coupes_N53_N54.png`, `N54_5_pivots_avant_apres.png`, `N54_6_fermeture_de_chaque_doigt.png`, `N54_7_option_metacarpiens_mobiles.png` ; animations `N54_poing_lent_geometrie.gif`, `N54_poing_vitesse_normale_geometrie.gif`, `N54_poing_lent_manga.gif`, `N54_rotation_complete_geometrie.gif` ; archive `captures/N54_main_continue_2026-12-17.zip` ; scripts et résultats bruts `sources/…/rig_S06c_poing_ferme/N54/` ; sauvegarde `sauvegardes/main_continue_N54/`.

### N.55 Consolidation anatomique de la main : poids lissés, relaxation, pli palmaire, prises sportives, test de performances (Kenny, 17/12 9h37 : peau continue retenue expérimentalement, géométrie N.54 non validée définitivement) — banc indépendant, moteur inchangé, AUCUNE génération

Statut : IMPLÉMENTÉ et TESTÉ sur PC (rendu logiciel). NON validé par Kenny. Aucune mesure mobile. « Une amélioration mesurable ne constitue pas automatiquement une validation anatomique. »

**1. Acquis préservés.** N.54 est sauvegardé tel quel (étiquette `sauvegarde-main-continue-N54`, dossier `sauvegardes/main_continue_N54/`, banc et artifact N.54 non modifiés). N.55 est une copie : `rig/banc_main/main_consolidee_modele.html` + `construire_main_consolidee.py` → `rig/dist/main_consolidee.html` (0,38 Mo). Même surface continue (24 026 sommets, 48 048 triangles par main), mêmes 15 os, mêmes pivots, mêmes longueurs, même raccord main / poignet, même avant-bras. Aucune segmentation réintroduite. `rig/src/` inchangé. Les 22 configurations de référence gardent leur ordre : les 1 215 poses de contrôle restent comparables à N.53 et N.54.

**2. Corrections et leurs causes.**
- *Base du pouce et commissure pouce / index.* Cause trouvée des stries de N.54 : la part de paume de chaque sommet était calculée à partir de sections mesurées anneau par anneau, donc bruitée ; deux sommets voisins suivaient des os différents. Correction : les poids sont moyennés de proche en proche au chargement (10 passes). C'est le changement le plus visible : la base du pouce se lit comme une masse charnue, la commissure est arrondie.
- *Étirements excessifs.* Après les attaches, les zones de raccord (sommets à poids mixtes et trois anneaux autour, 4 798 sommets) sont relaxées : on moyenne le DÉPLACEMENT par rapport au repos (4 passes), ce qui répartit l'étirement sans effacer le relief dessiné.
- *Racine des doigts côté paume.* Pli palmaire : la peau comprise entre le pli de flexion (en amont du pivot) et la racine suit la première phalange, comme sur une main réelle où le pli se trouve dans la paume et non à la base du doigt.
- *Étranglements aux articulations pliées.* Saillie dorsale augmentée (0,14 → 0,22), compression côté pli réduite (0,28 → 0,10), élargissement latéral ajouté (0,14). Ce sont des HYPOTHÈSES du bloc `ANAT`, pas des mesures anatomiques.
- *Pénétrations.* La peau de la partie libre des doigts actifs s'appuie sur la paume au lieu de la traverser (appui par sommet, limité à la profondeur au repos). Dans le résolveur de contacts : rayon réel du pouce au-delà de sa première articulation, base du pouce comptée comme obstacle pour les doigts (aucun effet mesuré sur le poing).
- *Courbure de la paume et têtes métacarpiennes.* Pas de changement de forme au repos ; l'étude porte sur l'option du point 3.

**Essais retirés, sans bénéfice.** Pli de racine par plan bissecteur sur les sommets de paume (normales et croisements pires). Contrainte finale du pli après mélange (le compteur de croisements baissait mais une entaille sombre apparaissait : retiré, le contrôle visuel prime). Appui sommet par sommet entre doigts voisins et entre le pouce et les doigts (+5 à +15 ms pour deux mains, sans réduire les croisements).

**3. Mobilité passive des métacarpiens : étude avec et sans (option NON imposée, désactivée par défaut).** Poing fermé, mêmes commandes. Angles obtenus identiques dans les deux cas (MCP 85°, IPP 105°, IPD 32 à 47° ; auriculaire MCP 68,4°). Avec l'option : métacarpiens de l'annulaire 10° et de l'auriculaire 20,7°, tête de l'auriculaire descendue de 55,9 px natifs, largeur aux têtes 287,9 → 302,6 px, 1 826 sommets de paume déplacés (61,6 px au plus). Triangles qui se croisent : 1 031 sans, 1 053 avec. Étirement maximal aux racines : 10,4 sans, 32,5 avec. Enfoncement maximal : 3,95 px dans les deux cas. Lecture visuelle (planche `N55_5`) : le poing est plus arrondi côté auriculaire, ce qui est anatomiquement juste, mais la fermeture n'est ni plus complète ni plus propre. Conclusion honnête : amélioration de silhouette réelle mais modérée, pas « significative » sur la fermeture ; les contacts sont encore résolus sans tenir compte de la voûte. Décision laissée à Kenny ; deux articulations passives de plus si elle est acceptée, aucun os ajouté à ce jour.

**4. Configurations testées (six orientations : dorsale, palmaire, côté pouce, côté auriculaire, deux trois-quarts).** Main détendue, doigts écartés, fermeture indépendante des cinq doigts, poing fermé, pince pouce / index, pince pouce / majeur, prise d'un haltère (poignée de rayon 54 px natifs), prise d'une barre (rayon 42), appui de pompe, transitions (30 images par configuration). L'appui de pompe est une pose (poignet en extension de 80°, doigts écartés) : il n'y a PAS de sol dans le banc, donc aucun écrasement de la paume ni des pulpes.

**5. Contrôles (1 485 images, 0 erreur de page, aucun seuil modifié ; scripts `audit55.cjs`, `controles55.py`).**
- Surface fermée dans toutes les images, 0 triangle dégénéré sauf 1 dans deux séries, os constants (écart 0,001 % au plus), 0 fragment détaché. 2 images de « Auriculaire fermé seul » montrent un vide de 10 px entouré par le doigt replié.
- Enfoncement maximal : 3,95 px (annulaire / auriculaire, poing), inchangé depuis N.54 ; 46 poses mesurées sur 512 dépassent le seuil d'appui de 3 px, de 0,95 px au plus. Pinces : 2,78 px (pouce / index) et 2,98 px (pouce / majeur).
- Volumes : main entière 0,986 à 1,019 ; doigt entier 0,855 à 1,03 ; pouce 0,89 à 1,18 ; minimum par zone 0,83 (articulations du milieu, poing ; N.54 : 0,76), pouce 0,74 à son articulation du bout (pouce fermé seul ; N.54 : 0,70), 0,75 sur la première phalange du pouce dans la prise de barre.
- Étirement maximal d'une arête aux racines, N.54 → N.55 : poing 23,6 → 10,4 ; annulaire fermé seul 55,3 → 19,0 ; semi-fermée 12,4 → 5,5 ; opposition 15,1 → 6,7 ; barre 14,7 → 7,0.
- Triangles qui se croisent en fin de course (dans un doigt / entre doigts / doigt contre paume / dans la paume) : poing 177 / 322 / 510 / 198 (N.54 : 277 / 354 / 661 / 77) ; barre 248 / 335 / 90 / 0 ; haltère 237 / 333 / 60 / 0 ; pince pouce / index 0 / 42 / 18 / 51 ; pince pouce / majeur 9 / 60 / 86 / 48 ; main détendue, doigts écartés, appui de pompe 0 / 0 / 0 / 0. Main ouverte au repos : 28 entre le majeur, l'annulaire et l'auriculaire, là où les doigts dessinés se touchent.
- Normales à plus de 60° entre triangles voisins : paume 14 au plus (1 au repos), doigts 326 (0 au repos), raccords 335 (39 au repos).
- Relief des jointures de l'index pendant la fermeture : MCP 8,2 → 40,3 px, IPP 10,2 → 47,7 px (croissants).
- Stabilité fermeture / réouverture : écart 0 px. Déplacement maximal d'un sommet par pas de 2 % : main détendue 4,0 ; appui de pompe 4,3 ; opposition 6,3 ; pince pouce / index 8,2 ; semi-fermée 9,5 ; poing 21,1 ; barre 21,8 ; pince pouce / majeur 29,7 ; haltère 43,0 (le pouce saute de 32° entre 90 et 92 % de la fermeture).

**6. Performances (PC, rendu logiciel, mesurées seules, deux mains ; mobile NON mesuré).**
- *Origine du surcoût de N.54.* Le nombre de sommets, et lui seul : N.53 traite 16 716 sommets, N.54 48 136, pour un coût par sommet identique (environ 0,4 µs). La maille de 12 px natifs est plus fine que ce qu'exige la taille de la main à l'écran. Ce n'est ni la méthode de déformation, ni les textures.
- *Processeur, même machine, même séance.* N.53 : 7,64 ms (contacts 4,47 ; déformation 0,53 ; poignet 1,15 ; normales 1,32). N.54 : 19,90 ms (contacts 4,69 ; déformation 8,05 ; poignet 2,94 ; normales 3,96). N.55 : 23,63 ms (contacts 5,45 ; déformation 11,00 dont attaches 6,06, relaxation 1,83, appui 2,64 ; poignet 3,08 ; normales 3,82). Au niveau de détail 2 (24 416 sommets) : N.54 10,43 ms, N.55 11,38 ms ; N.53 au niveau 2 (6 108 sommets) : 3,23 ms. N.55 coûte donc 19 % de plus que N.54 : les corrections ne sont pas gratuites, et rien n'a été optimisé pour ne pas sacrifier la qualité avant validation.
- *Rendu et textures (rendu logiciel, sans valeur pour un téléphone).* Toile 720 × 720, suréchantillonnage 2 : géométrie seule 113,5 ms ; dessin sans encre 138,2 ms ; manga complet 148,9 ms ; soit textures 24,7 ms, encre et liseré 10,8 ms. Textures 8,1 Mo, cible de rendu 11,9 Mo, construction de la peau au chargement 1,25 s.
- *Test reproductible pour le Galaxy S25.* Bouton « Test de performances reproductible (protocole N.55, environ 30 secondes) » dans le banc : toile 720 × 720, suréchantillonnage 2, deux mains, 30 images d'échauffement, 3 séries de 120 images (médiane par poste : contacts, déformation détaillée, poignet, normales, envoi), rendu seul sur pose figée dans trois modes (ce qui isole textures, encre et liseré), cadence réelle sur 3 secondes, temps de construction, mémoire, identification de l'appareil. Le résultat s'affiche en texte et se copie d'un bouton. Protocole : téléphone débranché ou branché mais toujours dans le même état, mode économie d'énergie coupé, autres onglets fermés, trois lancements, ne pas toucher l'écran.

**7. Anomalies restantes (rapport).**
1. Plis qui se recoupent encore dans le poing (1 031 triangles) : peau de la base du pouce sur elle-même, bout de l'index dans la base du pouce déplacée, peau du pouce contre l'index, première phalange contre la peau palmaire du même doigt. Ces croisements sont en grande partie cachés mais ils existent.
2. Poing peu compact : les bouts des doigts cèdent (IPD 32 à 47° au lieu de 75° demandés, auriculaire MCP 68°) ; en vue palmaire les doigts ne s'enroulent pas assez.
3. Le pouce ne s'enroule PAS autour de la barre ni de l'haltère : il reste le long de l'index. Une vraie prise demande un pouce opposé qui ferme l'anneau.
4. Saut du pouce de 32° dans la prise d'haltère (43 px par pas de 2 %) : changement de branche du résolveur, à reprendre.
5. Perte locale de volume aux articulations pliées (0,83 ; pouce 0,74 à 0,75).
6. Petit pli vif près de la racine de l'index en opposition (planche `N55_3`).
7. Appui de pompe sans sol : aucun écrasement des chairs, pose seulement. Sur la planche `N55_2`, deux vues de cette ligne sont coupées par le cadre.
8. Option des métacarpiens : contacts résolus sans la voûte ; étirement aux racines 32,5.
9. Enfoncement de 3,95 px (annulaire / auriculaire) au-delà du seuil de 3 px, inchangé.
10. Relief du pouce non mesuré ; faces non dessinées en teinte unie ; coût processeur trois fois celui de N.53 ; aucune mesure mobile.

**8. Livrables.** Banc `dist/main_consolidee.html` (artifact séparé https://claude.ai/artifact/47s2mqn5oFQX3hLciEq8TH, N.52 à N.54 conservés). Planches `captures/N55_1_comparaison_N54_N55.png`, `N55_2_configurations_six_orientations.png`, `N55_3_gros_plans_articulations_commissure.png`, `N55_4_fermeture_de_chaque_doigt.png`, `N55_5_metacarpiens_mobiles_avec_sans.png`. Animations `N55_poing_lent_geometrie.gif`, `N55_poing_vitesse_normale_geometrie.gif`, `N55_pince_pouce_index.gif`, `N55_pince_pouce_majeur.gif`, `N55_prise_barre.gif`, `N55_prise_haltere.gif`, `N55_appui_de_pompe.gif`, `N55_rotation_complete_geometrie.gif`. Archive `captures/N55_main_consolidee_2026-12-17.zip`. Sources et résultats bruts : `sources/…/rig_S06c_poing_ferme/N55/`. Sauvegarde : `sauvegardes/main_consolidee_N55/`.

**9. Restrictions respectées.** Aucune génération d'image, aucune reprise des illustrations, moteur AAE intouché, aucune autre morphologie, 15 os conservés. Le transfert générique des raccords de bras et de coude de N.45 vers le moteur reste dû.

**10. Première mesure sur le Galaxy S25 (Kenny, 17/12 11h33, UN seul lancement, dans l'application Claude pour Android, pas dans Chrome).** Adreno 830, 8 cœurs, niveau de détail 1, 48 136 sommets. Total par image 26,65 ms (séries 26,81 / 26,37 / 26,65). Processeur 21,59 ms : contacts 4,58 ; déformation 11,01 (attaches 6,18, relaxation 1,89, appui 2,62) ; poignet et rotation 2,56 ; normales 3,28 ; envoi 0,09. Rendu 5,03 ms ; rendu seul : géométrie 5,31, dessin sans encre 5,41, manga complet 5,40 (textures, encre et liseré : coût non mesurable). Cadence réelle 56,2 images par seconde (intervalle médian 16,7 ms, 95e centile 33,3 ms, maximum 38,2 ms). Construction de la peau 918 ms. Lecture : le rendu et les textures ne coûtent presque rien sur ce téléphone ; tout le coût est le calcul de la déformation sur le processeur, qui dépasse à lui seul les 16,7 ms d'une image à 60 par seconde, pour deux mains seules et sans le reste du personnage. ÉCART NON EXPLIQUÉ : 26,65 ms par image correspondent à environ 37 images par seconde, alors que la cadence mesurée est de 56 ; les deux mesures concordent sur PC ; à vérifier avant d'en tirer une conclusion. Statut : mesuré une fois sur mobile, NON validé. Vérification du 17/12 11h38 : sur PC, la boucle des séries et la boucle à l'écran font le même travail de processeur ; l'écart est donc propre au téléphone. Le test du banc passe en révision 2 : il mesure aussi le travail par image PENDANT la mesure à l'écran (sans attendre la carte graphique), pour comparer les deux sur le S25. Instrument de mesure seulement, géométrie inchangée.

**11. Deuxième mesure sur le Galaxy S25 (Kenny, 17/12 11h43, test révision 2, navigateur Samsung Internet 31, un lancement).** Total par image 26,91 ms (séries 26,91 / 27,14 / 26,84). Processeur 21,95 ms : contacts 5,19 ; déformation 11,08 (attaches 6,18, relaxation 1,94, appui 2,58) ; poignet et rotation 2,08 ; normales 3,58 ; envoi 0,09. Rendu 4,89 ms ; rendu seul 5,6 à 5,7 ms dans les trois modes (textures, encre et liseré non mesurables). Cadence réelle 34,3 images par seconde (intervalle médian 33,3 ms, 95e centile 41,7 ms) ; pendant cette mesure, travail par image 24,14 ms dont processeur 24,07 ms (104 images). Cette fois les chiffres concordent : 24 ms de calcul dépassent une image à 60 par seconde, l'écran n'en affiche donc qu'une sur deux. Les 56 images par seconde du point 10 ne sont PAS confirmées (autre navigateur, et l'ancienne boucle d'écran n'animait pas le poignet) : ne pas les retenir. Conclusion provisoire, deux lancements seulement : sur le S25, deux mains N.55 seules tournent à environ 30 images par seconde, limitées par le processeur (déformation 46 %, contacts 22 %, normales 15 %), pas par la carte graphique. Statut : mesuré sur mobile, NON validé ; aucune optimisation faite.

### N.56 Consolidation anatomique et viabilité mobile : pouce, poing, prises, banc d'optimisation mesuré sur Galaxy S25, budget et recommandation d'architecture (Kenny, 17/12 11h52 : deux axes distincts, anatomie et viabilité technique) — deux bancs indépendants, moteur inchangé, AUCUNE génération

Statut : IMPLÉMENTÉ et TESTÉ sur PC ; performances MESURÉES sur le Galaxy S25 de Kenny pour le banc d'optimisation (test comparatif révisions 1 et 2, test de stabilité) ; banc anatomique N.56 NON mesuré sur mobile. RIEN n'est validé : ni la géométrie, ni les hypothèses, ni l'architecture. « Aucune validation automatique. »

**1. Acquis préservés.** N.54 et N.55 sont sauvegardés tels quels (étiquettes `sauvegarde-main-continue-N54`, `sauvegarde-main-consolidee-N55`, `sauvegarde-main-consolidee-N55-rev2` ; dossiers `sauvegardes/main_continue_N54/`, `sauvegardes/main_consolidee_N55/` ; bancs et artifacts non modifiés). Peau continue, 15 os, pivots, longueurs, indépendance des cinq doigts, pouce et commissure de N.55 : conservés. Métacarpiens mobiles : toujours une OPTION DÉSACTIVÉE. `rig/src/` inchangé. Les 28 configurations gardent leur ordre et leurs valeurs, SAUF les deux pinces, recherchées de nouveau (point 3).

**2. Deux bancs séparés, fabriqués à partir du modèle N.55 sans le modifier.** (a) Banc ANATOMIQUE : `banc_main/n56_travail/an_patch.py` → `banc_main/main_n56_modele.html` + `construire_main_n56.py` → `dist/main_n56.html` (script `ba.sh`). (b) Banc d'OPTIMISATION, sur la géométrie N.55 pour que les mesures restent comparables : `opt_patch.py` + `opt_ui.py` → `banc_main/main_optimisation_modele.html` + `construire_main_optimisation.py` → `dist/main_optimisation.html` (script `bo.sh`). « Branche expérimentale indépendante » a été lue comme : un banc séparé, dans la branche de travail du rig. Les optimisations ne sont PAS reportées dans le banc anatomique.

**3. Corrections anatomiques (banc anatomique).** Toutes sont des règles générales du résolveur, aucune n'est propre à une pose ou à une animation.
- Opposition du pouce : pronation 18 → 65°, traversée 8 → 20° (hypothèses réglables `OPP`). La pulpe se tourne franchement vers les doigts.
- Pouce et équipement : si l'opposition demandée dépasse la moitié, le pouce passe DEVANT l'objet (antépulsion portée à la plus petite valeur qui dégage l'objet pouce tendu, plus une marge, plafond `AVX`), puis ses deux flexions cèdent ensemble : il se referme sur la barre ou sur l'haltère, côté opposé aux doigts. Sinon il reste le long de l'index.
- Préparation d'une prise : avant l'arrivée de l'objet, le pouce s'ouvre déjà à sa mesure (`pose.equip`) ; à opposition complète il a exactement l'antépulsion qu'il aura à l'arrivée. Dans le banc, une prise se fait en deux temps (`APPROCHE` = 34 % : main en C, puis l'objet, puis fermeture).
- Poing : quand l'index et le majeur se ferment et que le pouce est en opposition, le pouce CROISE devant eux (adduction `OPP.CR` = 45°, proportionnelle à leur fermeture : règle de pose, sans essai de contact) et se pose en travers de leurs phalanges.
- Pouce contre la paume : le pouce fléchi qui bute contre la paume passe devant elle (antépulsion) au lieu de renoncer à sa flexion ; contre un doigt, ce sont toujours ses flexions qui cèdent.
- Souplesse de la pulpe : `ANAT.pulpe` = 10 px natifs. Le résolveur laisse la pulpe des deux dernières phalanges s'enfoncer de cette valeur dans la PAUME avant de faire céder l'articulation (la peau affichée s'aplatit en surface, appui de N.55). C'est une HYPOTHÈSE qui permet au poing de se fermer davantage ; le seuil de contrôle (3 px) n'est PAS modifié, et les contrôles signalent donc maintenant un enfoncement RIGIDE de 12,7 à 13 px dans le poing (point 5).
- Base du pouce comme obstacle pour les doigts : tout le métacarpien.
- Pinces pouce-index et pouce-majeur recherchées de nouveau avec le résolveur comme contrainte (`pince.cjs`).

**4. Résultats des contrôles (PC, 1 485 images, 0 erreur de page ; mêmes contrôles et mêmes seuils que N.55 ; `controles56.py`, résultats bruts dans les sources).**

| Mesure | N.55 | N.56 |
|---|---|---|
| Surface fermée, fragments | fermée, 0 | fermée, 0 |
| Poing : flexion du bout de l'index | 43° | 71° (majeur 61°, annulaire 50°) |
| Poing : pouce | le long de l'index | en travers de l'index et du majeur |
| Poing : volume minimal d'une zone | 0,76 | 0,83 |
| Poing : étirement maximal | 10,4 | 12,3 |
| Poing : triangles qui se traversent (dans un doigt / entre doigts / doigt contre paume) | 177 / 322 / 510 | 190 / 344 / 677 |
| Poing : triangles dégénérés | 0 | 2 |
| Barre : pouce | non enroulé | passe sous la barre, se referme sur elle |
| Barre : volume minimal d'une zone | 0,75 | 0,87 |
| Haltère : pouce | non enroulé | enroulé, volume minimal 0,90 (N.55 : 0,76) |
| Plus grand saut d'un angle par pas de 2 % | 32,1° (pouce, haltère) | 13,4° (bout de l'annulaire, fin du poing) |
| Pinces : reste de contact | 2,78 et 2,98 px | 2,68 et 2,23 px ; 2,91 et 2,99 px au pire pendant la transition |
| Enfoncement rigide maximal | 3,95 px | 12,98 px (hypothèse de la pulpe, voulu et signalé) |
| Coût de calcul, deux mains, PC | 19,5 à 20,2 ms | 18,6 à 19,8 ms (identique au bruit près) |

**5. Anomalies résiduelles (banc anatomique).**
1. Les plis qui se recoupent ne sont PAS supprimés : dans le poing, le nombre de triangles qui se traversent AUGMENTE de 1 009 à 1 211 (le pouce croisé appuie sur les doigts). Demande B non satisfaite sur ce point. Ils sont situés dans des plis cachés pour l'essentiel, mais ce comptage ne remplace pas le contrôle visuel (leçon de N.55).
2. Enfoncement rigide de 13 px des bouts des doigts dans la paume : conséquence directe de l'hypothèse de souplesse de la pulpe, à accepter ou à refuser par Kenny.
3. Le poing reste « ouvert » vu de la paume : les bouts de l'annulaire (50°) et de l'auriculaire n'atteignent pas la flexion complète ; le pouce reste presque droit en travers des doigts (flexions 66 %).
4. Dans le poing, le pouce attend que les doigts soient rentrés puis se replie vite (12,5° par pas de 2 % entre 84 et 92 % de la fermeture) ; le bout de l'annulaire saute de 13,4° sur le dernier pas.
5. Étirement du poing 12,3 (N.55 : 10,4) ; 2 triangles dégénérés dans le poing ; 2 images de « Auriculaire fermé seul » avec un trou de 10 px dans une pièce (déjà présent dans N.55).
6. La paume ne se moule pas sur la barre ; l'appui de pompe n'a toujours pas de sol.
7. Faces non dessinées en teinte unie ; relief du pouce non mesuré ; contacts résolus sans la voûte (inchangé).

**6. Optimisations : ce qui a été mesuré (banc d'optimisation).** Interrupteurs indépendants, chacun mesuré seul puis ensemble ; écart géométrique mesuré sommet par sommet (`equiv.cjs`) ; impact visuel mesuré sur le rendu manga de 8 poses, à 5 tailles de main de 60 à 600 px (`impact.cjs`).

| Piste de Kenny | Ce qui a été fait | Gain mesuré sur S25 (calcul, deux mains) | Impact visuel mesuré |
|---|---|---|---|
| 6. Calculs inutiles | `Math.hypot` remplacé par une racine directe, sinus du poignet calculés une fois | 23,6 → 16,5 ms | nul (écart géométrique 0) |
| 4. Résolveur de contacts | distance au segment sans allocation, tests au carré | contacts 5,9 → 2,3 ms (avec le précédent) | nul |
| 5. Caches | pose identique : rien n'est recalculé ; doigts identiques : ni contacts ni déformation | pose statique 23,6 → 0 ms ; poignet seul en mouvement : 10,9 ms | nul |
| 8. Correctifs localisés | sommets des doigts au repos non recalculés | un seul doigt en mouvement : 11,9 ms ; les quatre ensemble : 15,1 à 15,4 ms | 0,14 px natif |
| 2. Normales par la carte graphique | dérivées dans le programme de fragments | 15,1 → 13,3 ms, rendu inchangé (5,1 ms) | écart moyen 0,2 sur 255 |
| 1. Densités de maillage | pas de grille 12 / 15 / 17 / 24 / 34 | maille 1,5 : 11,3 ms ; maille 2 : 11,1 ms ; maille 3 : 8,7 à 9,4 ms | silhouette modifiée de 0,5 % / 0,65 % / 2 % ; maille 4 : 5,5 à 6,4 %, bouts des doigts pointus (dégradée) |
| 7. Niveaux de détail | `mailleConseillee(px)` choisit la maille selon la longueur de la main à l'écran | voir densités | seuils PROVISOIRES (420 / 280 / 170 px), à juger à l'œil par Kenny |
| 3. Déformation par la carte graphique | NON implémentée ; seul un essai SYNTHÉTIQUE a été mesuré (programme de sommets lisant une texture flottante, même nombre de sommets) | 0,93 ms par passage ; un passage complet de plus de la scène : 1,6 ms | non mesurable sans portage réel |

Le squelette, les 15 os et le résolveur de contacts ne dépendent PAS de la maille (coût des contacts constant, environ 2,3 ms sur S25 à toutes les mailles) : fidélité du squelette et finesse du maillage sont indépendantes. Aucune optimisation ne retire une capacité anatomique.

**7. Mesures sur le Galaxy S25 (Kenny, Samsung Internet 31, Adreno 830, 8 cœurs).**
- Test comparatif révision 1 (17/12, 12h19, application Claude) : résultats partiels seulement (référence 20,2 ms ; calcul allégé 11,3 ms ; pose statique 0 ms). Défauts du test : premier intervalle de cadence faux, ralentissement du téléphone d'un facteur 2 en cours de test. Corrigé en révision 2 (ordre croisé, référence remesurée trois fois).
- Test comparatif révision 2 (17/12, 12h38) : le téléphone n'a PAS ralenti (référence 23,58 / 23,28 / 23,40 ms). Calcul, deux mains : référence 23,6 ms (contacts 5,9 ; déformation 11,6 ; poignet 2,3 ; normales 3,6) ; calcul allégé 16,5 ; les quatre interrupteurs 15,1 à 15,4 ; avec normales par la carte graphique 13,3 ; maille 1,5 : 11,3 ; maille 2 : 11,1 ; maille 3 : 9,4 puis 8,7 ; une seule main en maille 2 : 9,6 ; maille 3 à taille de jeu (toile 360 sans suréchantillonnage) : 5,7 ms et rendu 1,5 ms. Rendu attendu (toile 720, suréchantillonnage 2) : 4,5 à 5,2 ms. Mémoire : textures 8,1 Mo, cible de rendu 11,9 Mo, géométrie 4,8 Mo, mémoire du programme 35,9 Mo.
- Test de stabilité (maille 2, calcul allégé, deux mains, 165 secondes) : travail par image médian 11,9 à 12,0 ms du début à la fin, dérive 0,8 % ; 60 images par seconde pendant 75 secondes, puis des intervalles de 41,7 ms apparaissent (51 à 58 images par seconde) alors que le travail médian ne change pas ; mémoire du programme entre 11 et 33 Mo, sans croissance.
- CE QUE CES MESURES NE DISENT PAS. (a) La cadence affichée ne mesure pas notre capacité : plusieurs lignes tombent à exactement 24 images par seconde (intervalle 41,7 ms), y compris la pose STATIQUE où le calcul vaut 0 ms. L'hypothèse retenue, NON vérifiée, est que l'écran ou le navigateur abaisse lui-même sa fréquence. (b) Les durées de calcul dépendent de la charge : la ligne « une seule main » (9,6 ms) n'est pas la moitié de deux mains (11,1 ms) et la ligne « taille de jeu » (5,7 ms) est plus rapide que la même maille en grand (9,4 ms), alors que sur PC ces rapports sont ceux attendus (3,2 contre 7,7 ms ; 5,4 contre 5,0 ms). Hypothèse NON vérifiée : le téléphone ralentit son processeur quand celui-ci attend la carte graphique ou a de la marge. Les durées mesurées sont donc plutôt pessimistes, et le « travail par image » sous synchronisation d'écran s'étale pour remplir l'image. Le test est passé en RÉVISION 3 (colonne « calcul seul sans rendu ») pour le vérifier ; pas encore relancé par Kenny.
- Ne pas confondre : durée du calcul (processeur), rendu attendu (jusqu'à la fin du travail de la carte graphique), cadence (ce que l'écran affiche). Les trois sont donnés séparément dans le test.

**8. Niveaux de détail et taille réelle dans Quest.** Hypothèse de taille, à confirmer avec les maquettes : personnage en pied sur un écran de 360 × 780 points, main d'environ 75 points de long (225 pixels réels à la densité 3) ; en arène, moitié moins. Les écarts mesurés sont proportionnels à la taille (mêmes pourcentages de 60 à 600 px). Proposition : maille 2 pour la main en gros plan (banc, démonstration d'une prise), maille 3 pour un personnage en pied, maille 4 seulement en dessous d'une cinquantaine de points si Kenny en accepte l'aspect. Non validé.

**9. Budget de performances proposé pour le personnage complet (PROPOSITION, à 60 images par seconde sur le S25, soit 16,7 ms par image).**

| Poste | Budget par image |
|---|---|
| Réserve (système, navigateur, chauffe, baisse de fréquence du téléphone) | 4,2 ms (25 %) |
| Décor et effets | 2,5 ms |
| Interface | 1,5 ms |
| Logique de jeu et de séance | 1,0 ms |
| Personnages, processeur (squelette, contacts, correctifs locaux, envoi) | 4,5 ms |
| Personnages, carte graphique (déformation, encre, liseré, textures) | 3,0 ms |

Constat : deux mains SEULES coûtent aujourd'hui 13,3 ms de processeur dans le meilleur réglage sans perte, 9 ms en maille 3, pour un budget de 4,5 ms destiné au personnage ENTIER (voire à deux personnages en arène). Le coût est d'environ 0,3 microseconde par sommet et par image : 4,5 ms permettent environ 15 000 sommets déformés par le processeur, moins qu'une seule main actuelle. La déformation sommet par sommet en JavaScript n'est donc PAS généralisable au corps, quelle que soit la maille.

**10. Recommandation d'architecture (ARGUMENTÉE, NON validée, aucune décision prise).**
1. Le SQUELETTE reste la seule source de vérité (os rigides, pivots, limites, résolveur de contacts sur des échantillons du squelette). Il ne dépend ni de la maille ni du rendu. Coût mesuré indépendant du maillage. Doigts et orteils : mêmes chaînes.
2. La PEAU reste une surface continue par région, mais sa déformation principale (attaches aux os, poignet, rotation de l'avant-bras : 10,7 ms sur 15 aujourd'hui) passe dans le programme de sommets de la carte graphique, où le processeur n'envoie que les matrices des os. Estimation à partir de l'essai synthétique : de l'ordre de 1 ms pour deux mains. À MESURER par un portage réel avant toute décision.
3. Les CORRECTIFS anatomiques (relaxation des raccords, appui de la peau, plis) deviennent locaux : calculés par le processeur seulement pour les zones actives (masques par doigt, déjà mesurés), ou précalculés par articulation et dosés par l'angle. Les normales sont calculées par la carte graphique (mesuré : 1,9 ms de moins, écart visuel négligeable).
4. Les CONTACTS sont mis en cache quand la pose ne change pas (mesuré : 0 ms) et simplifiés selon la taille à l'écran (en arène, mains pilotées par des poses déjà résolues).
5. Le NIVEAU DE DÉTAIL ne change que la maille, choisi selon la taille à l'écran.
6. Les 22 MORPHOLOGIES changent les sections et les longueurs (hypothèses paramétrées de N.53), pas la structure : la surface est reconstruite au chargement, pas à chaque image. Les ORIENTATIONS viennent de la même géométrie (déjà le cas : six vues).
7. VÊTEMENTS, cheveux, yeux, accessoires : couches attachées aux mêmes os avec les mêmes poids ; les ÉQUIPEMENTS sont des obstacles du résolveur (barre et haltère le montrent).
8. Le rendu reste 2D manga : la géométrie est interne et n'impose aucun aspect 3D.
Risques : précision des textures flottantes selon les téléphones, correctifs locaux plus difficiles à porter que les attaches, coût réel inconnu tant que le portage n'est pas fait. Étape proposée (N.57) : prototype RÉEL de la déformation par la carte graphique dans le banc d'optimisation, comparé sommet par sommet à la référence et mesuré sur le S25. Aucune intégration au moteur.

**11. Livrables.** Bancs : `dist/main_n56.html` (anatomie), `dist/main_optimisation.html` (optimisation, test comparatif révision 3, test de stabilité). Planches : `N56_1_comparaison_N54_N55_N56.png`, `N56_2a_` et `N56_2b_configurations_six_orientations.png`, `N56_3_transitions_intermediaires.png`. Animations : `N56_poing_lent_geometrie.gif`, `N56_poing_vitesse_normale_geometrie.gif`, `N56_prise_barre.gif`, `N56_prise_haltere.gif`, `N56_pince_pouce_index.gif`, `N56_pince_pouce_majeur.gif`, `N56_fermeture_de_chaque_doigt.gif`. Sources et résultats bruts : `sources/…/rig_S06c_poing_ferme/N56/`. Sauvegarde : `sauvegardes/main_N56/`.

**12. Restrictions respectées.** Aucune génération d'image, aucune reprise des illustrations, moteur AAE intouché, aucune intégration, aucune autre morphologie, 15 os conservés, métacarpiens mobiles en option désactivée, aucun seuil modifié. Le transfert générique des raccords de bras et de coude de N.45 vers le moteur reste dû.

### N.57 Viabilité de la déformation par la carte graphique et architecture anatomique (Kenny, 17/12 13h39 : « Prototype carte graphique d'abord ») — prototype réel, indépendant et réversible, moteur inchangé, AUCUNE génération

Statut : prototype IMPLÉMENTÉ, TESTÉ sur PC (fidélité géométrique et visuelle) et MESURÉ sur le Galaxy S25 de Kenny (17/12, 15h06 : comparaison et stabilité sur 10 minutes, point 14). Les points 1 à 13 ont été rédigés à 14h30, avant ces mesures ; quand ils diffèrent du point 14, c'est le point 14 qui compte. RIEN n'est validé. La géométrie de la main reste non validée.

**1. Acquis sécurisés.** Sauvegardes de N.54, N.55 et N.56 conservées dans `sauvegardes/` (bancs, sources, étiquettes locales). Les 15 os, leur hiérarchie, leurs amplitudes, la peau continue, les textures et le moteur AAE (`rig/src/`) ne sont pas modifiés. Le prototype est un banc de plus (`dist/main_gpu.html`), fabriqué par `banc_main/n57_travail/gpu_patch.py` à partir du modèle du banc d'optimisation ; l'interrupteur « déformation par la carte graphique » se coupe d'un clic et le banc redevient le banc d'optimisation de N.56. ATTENTION : ce banc porte la géométrie et le résolveur de N.55 (comme le banc d'optimisation), pas les règles anatomiques de N.56 ; celles-ci vivent dans le résolveur, qui reste sur le processeur, et ne changent donc pas la part confiée à la carte graphique, mais cela n'a pas été vérifié par un portage.

**2. Ce qui est réellement calculé par la carte graphique (et non synthétique).** Architecture hybride :
- Carte graphique (programme de sommets) : attaches aux os (deux doigts au plus et la paume par sommet, donc influences multiples), plis des articulations, flexion, inclinaison et torsion du poignet, rotation de l'avant-bras, normales (par dérivées à l'écran). Les repères des os arrivent dans une petite texture flottante par main (6 lignes), renvoyée seulement quand la pose change.
- Processeur : squelette, résolveur de contacts (indépendant de la maille), tables de repères, et les deux correctifs locaux (relaxation des raccords, appui de la peau sur la paume). Leur résultat est transmis comme un décalage par sommet, uniquement pour les doigts qui bougent.
- Aucune lecture de la carte graphique vers le processeur en fonctionnement normal. La lecture des positions (codage 24 bits, précision 0,0005 px) ne sert qu'au contrôle de fidélité.
- Repli : si le téléphone n'offre pas les textures flottantes, les dérivées, les textures lisibles par les sommets ou 8 attributs, ou si l'option des métacarpiens mobiles est active, le banc revient seul au calcul par le processeur.

**3. Étude séparée de chaque traitement (PC, deux mains, 48 136 sommets, calcul pendant le rendu).**

| Traitement | Où | Coût mesuré sur PC | Remarque |
|---|---|---|---|
| Attaches (skinning), influences multiples | carte graphique | sort du processeur (référence : comprise dans 9,3 ms de déformation) | écart avec le processeur ≤ 0,078 px natif |
| Poignet et avant-bras | carte graphique | 2,7 ms → 0,11 ms de processeur | poignet seul en mouvement : 0,23 ms au total |
| Normales | carte graphique | 3,2 ms → 0 | déjà mesuré sur S25 en N.56 (gain 1,8 à 2 ms) |
| Résolveur de contacts | processeur | 1,85 ms | plancher indépendant de la maille |
| Relaxation des raccords (avec ses attaches) | processeur | 3,4 ms | voir point 4 |
| Appui de la peau sur la paume | processeur | 2,2 ms → 1,0 ms avec le tri préalable par tranches | résultat identique (écart 0) |
| Transmission processeur → carte graphique | | 0,18 ms | une texture de repères et un tampon de décalages par main |
| Synchronisation | | non mesurable sur PC | aucune lecture bloquante par image |
| Conservation des volumes | | inchangée | même formule (renflement des plis) portée telle quelle ; les volumes mesurés en N.56 valent pour les deux chemins puisque la géométrie coïncide à 0,08 px |
| Mémoire | | 1,9 Mo partagés + 0,33 Mo par main | textures 8,1 Mo et cible de rendu 11,9 Mo inchangées |

Totaux PC : référence 19,9 ms ; processeur optimisé 14,5 ; avec normales par la carte graphique 11,4 ; hybride sans tri 9,2 ; hybride complet 6,8 ; maille 2 : 5,1 ; maille 3 : 4,2 ; pose statique 0. Le PC d'essai n'a PAS de carte graphique (SwiftShader exécute tout sur le processeur) : la part « carte graphique » n'y est pas mesurable et ces chiffres ne décrivent que la charge restante du processeur. « Ne pas présenter l'estimation synthétique de 1 ms comme une performance confirmée » : elle ne l'est pas.

**4. Relaxation : essai de transfert, résultat négatif pour l'instant.** La relaxation de référence (Gauss-Seidel, 4 passes) dépend de l'ordre de parcours des sommets ; une carte graphique ne peut calculer que des schémas parallèles. Mesuré (`jac.cjs`, 8 poses, zone de 5 634 sommets) : Jacobi 6 passes : écart maximal 5,3 px natifs, moyen 0,34 px ; 4 passes : 5,2 et 0,81 ; 8 passes : 8,8 et 0,71 ; Gauss-Seidel par couleurs (7 couleurs, 4 passes, soit 28 passages de rendu par main) : 5,2 et 0,30. Aucun schéma parallèle ne reproduit la forme de référence à mieux que 5 px localement. Décision prise dans le prototype : la relaxation RESTE sur le processeur, pour ne pas modifier l'anatomie par le passage à la carte graphique. La transférer est possible, mais c'est un changement de la forme de référence, donc une décision de Kenny, à ne prendre qu'au vu des mesures S25. Les variantes sont dans le dépôt (`OPT.jacobi`, désactivé).

**5. Fidélité.** Géométrie (`ec.cjs`, 28 configurations × 3 étapes, avec et sans tri) : écart maximal 0,078 px natif, aucun sommet au-delà de 0,5 px. Image (`vis.cjs`, 48 images, rendu manga et géométrie seule) : écart moyen ≤ 0,19 sur 255 ; les seuls pixels nettement différents sont sur la poignée de l'haltère (ombrage de l'équipement, pas la peau). Le squelette, les poses et les amplitudes sont identiques par construction (même résolveur). Planche `N57_1_comparaison_processeur_carte_graphique.png`.

**6. Compression et collisions (étude, rien n'est adopté).** Cinq situations distinguées et la façon dont chacune est mesurée :
- Contact : distance entre deux volumes inférieure au jeu (2 px natifs), sans recouvrement.
- Compression naturelle : la pulpe s'écrase contre la paume ; le squelette s'enfonce d'une quantité bornée et la peau affichée est repoussée hors de la paume (elle ne la traverse pas).
- Pénétration géométrique : recouvrement au-delà de cette borne et du seuil d'appui de 3 px (inchangé depuis N.52) : c'est un défaut.
- Auto-intersection : triangles de la peau qui se traversent dans un pli (1 211 dans le poing de N.56) : défaut, non résolu.
- Occlusion normale : une partie en cache une autre par la profondeur, sans recouvrement : pas un défaut.
Aucune texture ni effet de rendu ne masque une collision : les mesures portent sur la géométrie.
Règle étudiée à la place des 10 px fixes (`comp_patch.py`, `comp.cjs`, sur le banc anatomique N.56) : souplesse = 0,35 × le plus grand demi-diamètre de la dernière phalange du doigt. Sur la morphologie actuelle elle donne 8,9 à 11,4 px selon le doigt (soit environ 2,5 à 3 mm à l'échelle estimée de 3,6 px par millimètre ; ordre de grandeur cohérent avec ce que je connais de l'écrasement de la pulpe, source NON vérifiée) et le même poing que N.56. Avec des doigts 25 % plus épais ou 20 % plus fins, la flexion du bout du majeur reste à 62 à 64° et celle de l'annulaire à 50 à 52° ; avec la constante de 10 px elle varie de 56 à 66° et de 44 à 52°. La règle proportionnelle suit donc la morphologie, la constante non. Limites : les doigts épaissis sont une simple mise à l'échelle des rayons, pas une vraie morphologie ; l'épaisseur des tissus de la paume n'est pas modélisée ; la souplesse n'agit que sur la dernière flexion du majeur et de l'annulaire (47 → 61° et 36 → 50°) et ne rend pas le poing compact à elle seule. Planche `N57_3_compression_de_la_pulpe.png`.

**7. Niveaux de détail.** Le squelette et le résolveur ne dépendent pas de la maille : aucun os supprimé, aucune pose modifiée, quel que soit le niveau. Saut visuel mesuré entre niveaux voisins (`lod.cjs`, rendu manga, part des pixels de la main nettement différents) : maille 1 → 1,5 : 1,9 % ; 1 → 2 : 2,7 % (silhouette 0,65 %) ; 2 → 3 : 7,2 % (silhouette 1,9 %) ; 3 → 4 : 15 % (silhouette 4,8 %, maille 4 écartée). Ces parts ne dépendent presque pas de la taille à l'écran. Conséquence : un changement de niveau pendant qu'on regarde serait visible à partir de la maille 3 ; proposition : niveau fixé par situation, changé seulement lors d'un changement de plan.

| Situation | Niveau proposé (non validé) |
|---|---|
| Gros plan de personnalisation | maille 1 ou 1,5 |
| Personnage entier, animation sportive | maille 2 |
| Arène, plusieurs personnages | maille 3 |
| Téléphone sans les capacités requises | calcul par le processeur, maille 3, correctifs limités aux doigts qui bougent |

Limite du banc : changer de maille la reconstruit (216 à 897 ms, bloquant) ; dans un moteur les mailles seraient préparées à l'avance. Planche `N57_2_niveaux_de_detail.png`.

**8. Montée en charge (PC, substitut : des mains supplémentaires, PAS un corps).** Hybride : 2 mains 6,8 ms ; 4 mains 13,8 ; 8 mains 28,2 (processeur seul : 51,6) ; maille 3 : 8 mains 17,0 ; 16 mains 35,6. Le coût restant croît en proportion du nombre de mains parce qu'il est fait du résolveur et des correctifs. Une main est la région la plus dense en articulations et en contacts du corps : ces chiffres ne se transposent ni à un coude ni à un personnage. « Ne pas extrapoler linéairement » : aucun budget du corps entier n'est déduit de ces lignes ; il faudra un prototype d'une autre région (coude ou épaule, peu de contacts) pour en parler.

**9. Budget prévisionnel (provisoire, PC seulement).** Le budget proposé en N.56 (4,5 ms de processeur pour tous les personnages à 60 images par seconde) n'est pas tenu par deux mains en gros plan sur PC (6,8 ms), il l'est de justesse en maille 3 (4,2 ms) et largement quand seuls le poignet et l'avant-bras bougent (0,23 ms) ou en pose statique (0). Postes à réduire si le S25 confirme : relaxation (3,4 ms), résolveur (1,85 ms).

**10. Limites techniques et risques.** Part de la carte graphique inconnue tant que le S25 n'a pas répondu ; le navigateur ne donne ni la température ni la durée du travail de la carte graphique ; précision des textures flottantes variable selon les téléphones (repli prévu, non essayé sur un vrai appareil dépourvu) ; les normales par dérivées donnent un ombrage à facettes sur l'équipement ; la relaxation et l'appui restent le premier coût ; le prototype porte la géométrie N.55 ; le banc en ligne correspond au commit 1f2fec3 (les variantes de relaxation et l'étude de compression ne sont que dans le dépôt, pour ne pas recharger la page pendant les mesures de Kenny).

**11. Registre des corrections anatomiques reportées (aucune n'est résolue par N.57).** Poing insuffisamment compact ; pouce trop allongé dans certaines prises ; plis qui se recoupent ; compression des tissus insuffisamment naturelle ; contacts des doigts avec la paume ; prises de barre et d'haltère de différents diamètres. À traiter après validation de la faisabilité par la carte graphique.

**12. Recommandation (non validée).** Garder l'architecture hybride telle quelle si le S25 confirme le gain ; ne pas transférer la relaxation sans décision sur la forme de référence ; adopter la règle de compression proportionnelle lors de la reprise anatomique ; fixer le niveau de détail par situation ; prototyper ensuite une deuxième région articulaire avant tout budget du corps entier. Aucune intégration au moteur.

**13. Livrables.** Banc `dist/main_gpu.html` (tests « comparaison processeur / carte graphique » et « stabilité sur 10 minutes » : une et deux mains, niveaux de détail, calcul et rendu séparés, centiles 95 et 99, mémoire, chargement, relevés à 1, 5 et 10 minutes, fidélité, limites des instruments). Planches `N57_1_`, `N57_2_`, `N57_3_`. Animations processeur à gauche, carte graphique à droite : `N57_poing_`, `N57_prise_barre_`, `N57_rotation_avant_bras_`, `N57_poing_poignet_avant_bras_processeur_carte_graphique.gif`. Sources et résultats bruts : `sources/…/rig_S06c_poing_ferme/N57/`. Sauvegarde : `sauvegardes/main_N57/`. Le transfert générique des raccords de bras et de coude de N.45 vers le moteur reste dû.

**14. Mesures sur le Galaxy S25 (Kenny, 17/12 15h06, Samsung Internet 31, Adreno 830 ; copie dans `resultats_bruts/mesures_S25_N57.txt`).** Le téléphone n'a pas ralenti pendant le test (référence 28,4 → 27,5 → 28,0 ms au total).

| Réglage (deux mains, 48 136 sommets) | Calcul pendant le rendu | Rendu attendu | Total |
|---|---|---|---|
| A référence N.55 | 23,3 ms | 5,1 | 28,4 |
| E processeur optimisé | 15,3 | 4,4 | 19,8 |
| F + normales par la carte graphique | 13,3 | 5,0 | 18,3 |
| H hybride complet (trois passages) | 11,5 / 11,1 / 10,6 | 6,2 / 6,1 / 6,1 | 17,8 / 17,3 / 16,7 |
| I hybride, maille 2 | 9,0 | 5,5 | 14,5 |
| J hybride, maille 3 | 8,2 | 5,2 | 13,4 |
| L hybride, maille 3, taille de jeu | 5,0 | 2,0 | 7,0 |
| M poignet et avant-bras seuls | 0,38 | 6,4 | 6,9 |
| N pose statique | 0 | 2,9 | 3,0 |

Lecture :
- La déformation par la carte graphique FONCTIONNE sur le S25 et lui coûte peu : le rendu passe de 5,0 à 6,1 ou 6,2 ms, soit environ 1,1 ms pour 48 136 sommets (attaches, plis, poignet, avant-bras). C'est l'ordre de grandeur de l'essai synthétique de N.56 (0,93 ms), cette fois mesuré sur le vrai calcul. Réserve : « rendu attendu » force la fin du travail par une lecture d'un pixel ; la durée propre de la carte graphique n'est pas accessible au navigateur.
- Le gain total est faible : 18,3 ms (F) → 16,7 à 17,8 ms (H). Le processeur garde 10,6 à 11,5 ms, contre 6,8 ms sur PC. Presque tout est dans les correctifs : relaxation avec ses attaches 5,8 à 6,6 ms, appui 1,4 ms, contacts 2,7 à 2,9 ms. Le prototype tel qu'il est NE TIENT PAS le budget proposé (4,5 ms de processeur pour tous les personnages) : deux mains en gros plan le dépassent d'un facteur 2,4.
- Quand les doigts ne bougent pas, le gain est total : poignet et avant-bras en mouvement 0,38 ms de processeur (N.56 : 7 ms pour le poignet seul).
- Le processeur est plus lent quand il travaille en même temps que le rendu : calcul seul 7,6 à 8,3 ms, pendant le rendu 10,6 à 11,5 ms (une main : 3,2 contre 8,5 ms). Hypothèse non vérifiée : le pilote graphique et la gestion de fréquence du téléphone. Les durées dépendent donc de la charge ; on ne peut pas les additionner d'une scène à l'autre.
- Montée en charge (mains supplémentaires, substitut) : 4 mains 20,4 ms ; 8 mains 36,9 ms (processeur seul : 62,5) ; maille 3 : 8 mains 21,8 ; 16 mains 45,6. Les contacts seuls prennent 12,7 ms pour 8 mains : le résolveur devient le premier poste dès que la maille est légère.
- Fidélité sur le S25 : écart maximal 0,378 px natif (main ouverte), moyen 0,0004 px, aucun sommet au-delà de 0,5 px. C'est cinq fois l'écart maximal du PC (0,078 px) sur quelques sommets isolés ; cause probable, non vérifiée : précision des nombres flottants de l'Adreno. À surveiller, sous le seuil.
- Stabilité sur 10 minutes (maille 1, deux mains) : travail médian par image 11,5 / 11,6 / 11,6 ms après 1, 5 et 10 minutes, dérive 0,0 % ; 60 / 56,4 / 60 images par seconde ; pire fenêtre 49 images par seconde vers 315 s ; des intervalles de 41,7 ms apparaissent au 99e centile dès la 2e minute et au 95e dès la 6e. Mémoire du programme entre 23 et 41 Mo, sans tendance. Le tableau s'arrête à la minute 9 (le dixième relevé manque dans le texte, défaut du test).
- Cadence affichée toujours non fiable : 24 images par seconde en pose statique (0 ms de travail), 60 sur H3 et 24 sur H2 pour le même réglage.
- Chargement sur le S25 : banc 2,2 s ; maille 1 : 1,2 s.

Conclusion honnête : la faisabilité technique de la déformation par la carte graphique est démontrée sur le S25 (fidèle, stable, environ 1 ms), mais elle ne suffit pas : le coût restant est la relaxation, que le prototype a laissée sur le processeur pour ne pas changer la forme (point 4), puis le résolveur de contacts. Trois suites possibles, décision de Kenny : (a) transférer la relaxation sur la carte graphique en acceptant une forme légèrement différente (écart moyen 0,3 px, jusqu'à 5 px natifs dans les plis), à juger sur planches avant adoption ; (b) garder la forme et chercher le gain sur le processeur (gain incertain) ; (c) reprendre d'abord l'anatomie (registre du point 11), les plis et la relaxation devant de toute façon être retravaillés.

---

### N.58 Relaxation par la carte graphique et validation de la fidélité géométrique (Kenny, 17/12 15h44 : option A « à titre expérimental uniquement ») — banc indépendant et réversible, moteur inchangé, AUCUNE génération, RIEN validé

**1. Préservation.** N.57 est archivé intégralement (commit `5cd1953`, étiquette `sauvegarde-main-N57`, `sauvegardes/main_N57/`, archive `N57_main_gpu_2026-12-17.zip`). Le banc N.58 `dist/main_relaxation.html` est fabriqué à partir du modèle N.57 par `n58_travail/rel_patch.py` ; un seul interrupteur (`OPT.relg`) : éteint, le banc est exactement N.57. La relaxation du processeur (Gauss-Seidel, 4 passes, poids 0,8) reste la référence et la solution de repli : elle est reprise automatiquement si le téléphone ne sait pas écrire dans une texture de nombres, ou si les métacarpiens mobiles sont activés. Les 15 os, la hiérarchie, les capacités articulaires, le résolveur et les contacts ne sont pas touchés. `rig/src/` est inchangé.

**2. Ce qui est implémenté.** La relaxation est une suite de passes de Jacobi calculées par la carte graphique dans une texture de nombres (32 bits, repli 16 bits) : un texel par sommet de la zone relaxée (5 634 sommets par main, 6 316 avec les voisins), dix voisins au plus par sommet. Une seule texture sert à TOUTES les mains (une bande de 50 lignes par main) : le nombre de passages de rendu par image est 1 + nombre de passes, quel que soit le nombre de mains. Rien n'est relu par le processeur (aucune lecture bloquante hors des contrôles). Cache : si aucun doigt ne bouge, aucune passe n'est rejouée. Reste sur le processeur : le squelette, le résolveur de contacts, l'appui du pouce sur la paume, et une petite relaxation locale exacte (390 sommets du pouce et leurs anneaux voisins) sans laquelle l'appui partait d'une mauvaise position (écarts de 1 à 16 px corrigés).

**3. Variantes comparées (PC, 56 poses, écart avec la référence en px natifs du dessin ; la main mesure 629 px du poignet au bout du majeur).**

| Variante | Écart maximal | Écart moyen (zone) | Rugosité | Triangles qui se croisent | Étirement maximal | Volume |
|---|---|---|---|---|---|---|
| Référence processeur (Gauss-Seidel 4 passes) | 0 | 0 | 0,276 | 2 356 | 15,6 | 0,9864 |
| Aucune relaxation | 44,9 px | | | | | |
| Gauss-Seidel par couleurs (28 passages par main) | 5,17 | 0,303 | | | | |
| Jacobi 4 passes, poids 1 | 5,55 | 0,489 | | | | |
| Jacobi 5 passes, poids 1 | 7,72 | 0,343 | | | | |
| **Jacobi 6 passes, poids 0,8 (retenue pour l'essai)** | **6,57 (1,04 % de la main)** | **0,336** | 0,273 | 2 362 | 12,0 | 0,9864 |
| Jacobi 8 passes, poids 0,6 | 6,16 | 0,335 | | | | |
| Jacobi 8 passes, poids 0,8 | 11,0 | 0,705 | | | | |
| Jacobi 12 passes, poids 1 | 18,4 | | | | | |

Pour 6 passes poids 0,8 : 95 % des sommets de la zone sont à moins de 0,60 px, 99 % à moins de 1,26 px. Plus de passes donne une surface plus lisse, moins d'étirement et un volume légèrement moindre, mais s'éloigne de la référence. Aucune variante parallèle ne reproduit la référence : celle-ci dépend de l'ordre de numérotation des sommets, et deux ordres différents de Gauss-Seidel s'écartent l'un de l'autre d'autant (5,2 px). La référence n'est donc pas une vérité anatomique ; l'écart mesure une différence, pas une erreur.
- Complète ou localisée aux doigts actifs : identiques quand tous les doigts bougent ; la version complète déplace de 0,14 px des sommets qui n'ont pas à bouger au repos. Localisée retenue.
- Hybride (N.57, relaxation par le processeur) : forme de référence exacte, mais 3,2 ms de processeur sur PC et 5,8 à 6,6 ms sur le S25.
- Adaptative selon l'amplitude (2 à 6 passes) : n'économise des passes que sous 25 % d'amplitude et n'améliore pas la fidélité ; elle exige un nombre de passes fractionnaire (mélange de deux passes), sinon la forme saute de 2,4 à 3,9 px à chaque changement (0,39 px par dixième de passe avec le mélange). Implémentée, NON recommandée.
- Selon le niveau de détail (6 passes, maximal / moyen) : maille 1 : 6,57 / 0,336 ; maille 1,5 : 6,63 / 0,439 ; maille 2 : 10,6 / 0,487 ; maille 3 : 5,97 / 0,705.

**4. Contrôle géométrique approfondi (positions réellement calculées par la carte graphique, 28 configurations, 6 passes poids 0,8).** Les 0,3 px moyens et 5 px maximaux annoncés en N.57 ne sont PAS confirmés tels quels : le moyen est confirmé (0,34 px au pire, poing), le maximum réel est 6,6 px sur les poses du protocole et 6,96 px dans la prise de barre à 75 %, soit 1,1 % de la longueur de la main (indépendant de la résolution d'affichage).
- Portage : la carte graphique reproduit le même calcul fait par le processeur à 0,001 px près (0,034 px avec le poignet en mouvement). L'écart vient donc du schéma (Jacobi au lieu de Gauss-Seidel), pas du portage.
- Hors de la zone relaxée : 0,047 px au plus.
- Par région : commissure index-majeur 6,57 px au plus (0,16 en moyenne) ; annulaire-auriculaire 6,49 (0,14) ; pouce-index 5,17 (0,23) ; majeur-annulaire 4,02 (0,14).
- Par articulation : seules les racines des doigts (articulations métacarpo-phalangiennes) et les commissures sont dans la zone relaxée ; les deux articulations distales des doigts ne sont presque pas concernées.
- Par niveau de flexion : l'écart croît avec la flexion (poing à 25 % : 0,66 px ; 50 % : 2,0 ; 100 % : 3,3).
- Par configuration : poing 3,3 px ; majeur fermé seul 6,57 ; auriculaire fermé seul 6,49 ; pince pouce-majeur 5,17 ; prise de barre à 75 % : 6,96 ; haltère 4,27 ; opposition 2,06. Les plus grands écarts sont dans les poses où UN doigt est fermé à côté d'un doigt tendu.
- Cumul sur 28 configurations : 79 sommets au-delà de 3 px, 2 852 au-delà de 1 px (sur 157 752 sommets de zone contrôlés).
- Volumes : identiques (0,9864 au minimum dans les deux cas). Plis : 2 362 triangles qui se croisent contre 2 356 ; les plis qui se recoupent ne sont ni corrigés ni aggravés. Collisions et contacts : inchangés (résolveur sur le processeur). Raccords (poignet, bord de la zone) : continus, 0,047 px.
- Carte thermique : planches `N58_2a_` et `N58_2b_` (échelle 0 à 4 px) et bouton « carte thermique » du banc.

**5. Stabilité (PC).** Mouvements lents, rapides, répétitifs (120 cycles) et changements brusques de direction : écart ≤ 0,0011 px avec le même calcul refait de zéro à chaque image, aucune valeur invalide ; retour à la pose de départ après 300 poses : 0 px (aucune déformation cumulative, la relaxation repart toujours des attaches). Tremblement en mouvement lent : accélération moyenne des sommets 0,0060 px contre 0,0058 pour la référence, maximale 1,39 contre 1,03. Jusqu'à 60 passes : aucune divergence. Défaut d'instrument : la vérification du cache par le script `stab.cjs` était faussée et n'a pas été relancée ; le cache est vérifié par le test du banc (poignet seul en mouvement : 2 relaxations jouées, 89 évitées).

**6. Performances.** PC (SwiftShader, la part de la carte graphique n'y est PAS mesurable) : processeur pour deux mains 6,6 ms (hybride N.57) → 4,7 ms ; relaxation locale 0,7 à 0,9 ms ; appui 1,0 ; contacts 1,7 à 2,1 ; envoi des passes 0,1 ms ; poignet seul 0,22 ms ; quatre mains 10,2 ms. Montée en charge sur PC (processeur seul) : 8 mains 18,9 ms contre 28,8 ms pour l'hybride N.57 (relaxation 2,7 contre 12,3 ms) ; en maille 3 : 8 mains 14,3 ms, 16 mains 30,4 ms, 32 mains 61,9 ms, dont 40,4 ms de contacts : la relaxation ne sature plus, le résolveur de contacts devient le facteur limitant et croît en proportion du nombre de mains. Le nombre de passages de rendu reste 7 de 1 à 32 mains. Mémoire ajoutée : 0,39 Mo pour deux mains. **Mesures sur le Galaxy S25 : reçues le 17/12 à 21h26, analysées au point 12.** Le test « comparaison des relaxations » relève le calcul seul, le calcul pendant le rendu, le rendu attendu, le total, la cadence réelle, les centiles 95 et 99, le nombre de passages de rendu, le coût des passes (envoi, total avec synchronisation forcée, synchronisation seule), la mémoire, et la saturation (4 et 8 mains ; 8, 16 et 32 mains en maille 3). Le test de stabilité dure 20 minutes et relève 1, 5, 10 et 20 minutes ; le relevé manquant de la dixième minute de N.57 est corrigé (la dernière fenêtre est maintenant enregistrée). Limites des instruments : le navigateur ne donne ni la température ni la durée propre de la carte graphique ; les durées forcées par lecture d'un pixel sont des majorants.

**7. Anticipation du corps entier (analyse, pas de mesure : aucune extrapolation linéaire).**
- Regroupement : démontré dans le banc pour plusieurs mains (une texture, une bande par main, 1 + passes passages par image pour toutes). Le même principe vaut pour d'autres régions articulaires (une bande par région) à condition que chaque région ait sa liste de voisins ; non prototypé pour une région autre que la main.
- Cache des déformations stables : démontré (aucune passe rejouée quand les doigts ne bougent pas ; poignet seul 0,22 ms de processeur).
- Relaxation adaptative : mesurée, peu utile (point 3).
- Ce qui ne se regroupe pas : le résolveur de contacts et l'appui restent sur le processeur et croissent avec le nombre de mains (12,7 ms pour 8 mains sur le S25 en N.57). C'est le prochain goulot, quelle que soit la suite.
- Le budget de 4,5 ms de processeur pour le personnage entier reste provisoire et NON vérifié : il ne peut l'être qu'avec les mesures du S25 puis un prototype d'une deuxième région (coude ou épaule) partageant la même texture.

**8. Chantier anatomique (séparé de cette expérimentation).** Les six défauts reportés de N.56 restent ouverts, aucun n'est traité ici : poing insuffisamment compact ; pouce trop allongé dans certaines prises ; plis qui se recoupent ; compression des tissus insuffisamment naturelle ; contacts des doigts avec la paume ; prises de barre et d'haltère de différents diamètres. Préparation : puisque la référence du processeur est elle-même arbitraire (ordre des sommets) et imparfaite, la future correction anatomique devra juger les deux formes sur des critères anatomiques (planches, volumes, plis), pas sur leur écart mutuel ; les mesures de rugosité, de croisements, d'étirement et de volume de `variantes.cjs` sont prêtes pour cela. Le banc porte toujours la géométrie et le résolveur N.55, pas les règles anatomiques N.56.

**9. Anomalies et limites.**
1. Écart réel jusqu'à 7 px (1,1 % de la main) dans les commissures, supérieur aux 5 px annoncés en N.57.
2. En maille 2, l'écart maximal monte à 10,6 px.
3. Une relaxation locale reste sur le processeur (pouce, 0,7 à 0,9 ms sur PC), ainsi que l'appui et les contacts.
4. La forme de référence dépend de l'ordre des sommets.
5. Le repli 16 bits n'a été essayé sur aucun appareil réel.
6. Le cache exige l'option « cache » du banc ; le script de contrôle du cache n'a pas été relancé.
7. Sur le S25, le gain total pour deux mains n'est PAS démontré (point 12) ; le contrôle du portage y donne 0,64 px contre 0,03 px sur PC.
8. Les animations comparatives montrent la géométrie seule ; en rendu manga les différences sont peu visibles (gros plans `N58_3_`), jugement visuel de Kenny nécessaire.
9. Les six défauts anatomiques de N.56 (point 8).

**10. Recommandation (non validée, révisée après le S25, point 12).** Garder la relaxation par la carte graphique comme option expérimentale éteinte par défaut (Jacobi 6 passes poids 0,8, localisée, texture partagée, cache), la relaxation du processeur restant la référence ; ne pas poursuivre l'optimisation du résolveur de contacts avant la reprise anatomique, puisque cette reprise le réécrira.

**11. Livrables.** Banc `dist/main_relaxation.html` ; planches `N58_1_reference_et_carte_graphique_six_orientations.png`, `N58_2a_` et `N58_2b_carte_thermique_des_ecarts.png`, `N58_3_gros_plans_plis_et_articulations.png` ; animations `N58_poing_`, `N58_majeur_seul_`, `N58_pince_pouce_majeur_`, `N58_prise_barre_reference_et_carte_graphique.gif` ; mesures brutes (`variantes.json`, `variantes2.json`, `geo.json`, `geo.txt`, `stabilite.json`, `cartes.json`, `test58_pc`) ; scripts `n58_travail/` ; archive `N58_main_relaxation_2026-12-17.zip`.

**12. Mesures sur le Galaxy S25 (Kenny, 17/12 21h26, Samsung Internet 31, Adreno 830 ; copie mot pour mot dans `resultats_bruts/mesures_S25_N58.txt`).** Texture de nombres 32 bits acceptée par le téléphone ; 7 passages de rendu par image de 1 à 32 mains.

| Réglage (deux mains, maille 1) | Calcul seul | Calcul pendant le rendu | Rendu attendu | Total |
|---|---|---|---|---|
| A référence N.55 (trois passages) | 28,1 / 22,8 / 22,8 ms | 27,4 / 23,4 / 23,2 | 4,6 / 4,5 / 5,1 | 32,0 / 27,9 / 28,4 |
| F processeur optimisé + normales | 16,8 | 16,7 | 4,5 | 21,3 |
| H hybride N.57 (trois passages) | 12,1 / 7,8 / 7,8 | 13,5 / 12,2 / 8,2 | 6,1 / 6,3 / 5,9 | 19,6 / 18,5 / 14,1 |
| R6 relaxation carte graphique 6 passes (trois passages) | 5,4 / 4,6 / 4,6 | 11,6 / 11,4 / 10,5 | 7,0 / 7,2 / 7,0 | 18,6 / 18,6 / 17,6 |
| R4 (4 passes) | 5,0 | 5,8 | 5,8 | 11,7 |
| R8 (8 passes) | 6,3 | 8,9 | 6,7 | 15,6 |
| R12 (12 passes) | 8,7 | 14,7 | 7,3 | 22,0 |
| I maille 2 | 4,1 | 10,0 | 6,4 | 16,5 |
| J maille 3 | 3,7 | 6,7 | 5,3 | 12,1 |
| L maille 3, taille de jeu | 3,5 | 3,7 | 2,2 | 5,9 |
| M poignet seul | 0,07 | 0,38 | 6,1 | 6,6 |
| N statique | 0 | 0 | 3,0 | 3,1 |

Lecture :
- La relaxation par la carte graphique FONCTIONNE sur le S25 et lui coûte peu : le rendu attendu passe de 6,1 ms (hybride) à 7,0 ms, soit environ 0,9 ms pour 6 passes et deux mains. Passes seules avec synchronisation forcée : 1,9 ms pour 1 passe, 3,0 ms pour 6, 4,4 ms pour 12, dont 0,9 à 1,1 ms pour la synchronisation elle-même (qui n'existe pas en jeu) ; soit environ 0,2 ms par passe. L'envoi des commandes coûte 0,15 ms.
- Mesuré SEUL (sans rendu), le processeur gagne nettement : 7,8 à 12,1 ms (hybride) → 4,6 à 5,4 ms.
- Mais PENDANT le rendu, le gain disparaît presque : le processeur reprend 10,5 à 11,6 ms (hybride : 8,2 à 13,5), et le total est 17,6 à 18,6 ms contre 14,1 à 19,6 ms. Les mêmes calculs (contacts 2,2 → 4,4 à 5,0 ms ; appui 1,2 → 2,4 à 2,8 ms ; relaxation locale du pouce 2,1 à 3,8 ms contre 0,8 sur PC) durent environ deux fois plus longtemps quand les passes de relaxation tournent. Hypothèse NON vérifiée : le pilote graphique et la gestion de fréquence du téléphone ralentissent le fil principal quand la carte graphique reçoit davantage de passages. **Conclusion honnête : pour deux mains en gros plan, le gain total de la relaxation par la carte graphique n'est pas démontré sur le S25.**
- Les lignes R4 (11,7 ms) et R8 (15,6 ms) sont meilleures que R6 sans raison liée au nombre de passes : c'est la dispersion de l'appareil (une seule mesure chacune), pas un résultat. La cadence affichée reste inexploitable (24 images par seconde en pose statique).
- Le budget provisoire de 4,5 ms de processeur n'est PAS tenu : 4,6 à 5,4 ms seul et 10,5 à 11,6 ms pendant le rendu pour deux mains en maille 1 ; 3,7 ms en taille de jeu.
- Cache confirmé : poignet seul 0,38 ms de processeur (2 relaxations jouées, 121 évitées) ; statique 0 ms.
- Saturation : 4 mains 27,9 ms ; 8 mains 46,7 ms (hybride 48,6 : la relaxation du processeur passe de 18,0 à 5,6 ms, mais les contacts montent à 17,8 ms et l'appui à 8,3 ms) ; maille 3 : 8 mains 29,6 ms, 16 mains 53,7 ms, 32 mains 96,2 ms dont 53,9 ms de contacts. Le rendu attendu croît lentement (7,9 → 10,8 → 16,2 ms). Le point de saturation n'est plus la relaxation ni la carte graphique : c'est le résolveur de contacts, proportionnel au nombre de mains (environ 1,7 ms par main). À 60 images par seconde, la limite est entre 2 et 4 mains en maille 1.
- Fidélité sur le S25 : écart maximal avec la référence 6,61 px (auriculaire fermé seul), moyen 0,37 px au pire, 18 sommets au-delà de 3 px : conforme au PC. Contrôle du portage : 0,64 px contre 0,03 px sur PC ; cause probable, non vérifiée : précision des nombres de l'Adreno, amplifiée par les passes (N.57 : 0,38 px). Sous le pixel, à surveiller.
- Stabilité sur 20 minutes (le relevé de la dixième minute est maintenant présent) : travail médian par image 11,2 / 9,2 / 11,5 / 11,5 ms après 1, 5, 10 et 20 minutes ; il va de 10,9 à 11,8 ms entre la première et la dernière minute (dérive annoncée de 15 % entre deux fenêtres isolées). Aucune dérive de la forme n'est mesurable par ce test. Cadence : 57 à 60 images par seconde pendant 9 minutes, puis 45 à 58 de la 12e à la 19e minute et 41,7 à la 20e ; les intervalles de 41,7 ms gagnent le 95e centile à partir de la 13e minute : le téléphone réduit sa cadence alors que le travail par image ne change pas (échauffement probable, non mesurable). Minutes 10 et 11 : un intervalle de 33,7 secondes et seulement deux fenêtres chacune : la page a été suspendue une trentaine de secondes vers 576 s (cause inconnue : écran, notification ou navigateur) ; ces deux relevés sont à écarter. Mémoire entre 17 et 43 Mo, sans tendance.

Conséquence : la faisabilité est démontrée (fidèle à moins d'un pixel du même calcul, stable 20 minutes, environ 1 ms de carte graphique, passages constants), mais le bénéfice réel pour deux mains est nul ou faible, et le coût restant est entièrement dans les contacts, l'appui et la relaxation locale du pouce, c'est-à-dire dans la partie que le chantier anatomique reporté (compression des tissus, contacts des doigts avec la paume, plis) devra réécrire. Décision de Kenny demandée le 17/12 à 21h45.

### N.59 Reconstruction anatomique et refonte intelligente des contacts (Kenny, 17/12 21h32 : option A « reprendre l'anatomie ») — ÉTAT INTERMÉDIAIRE du 18/12 ~7h15, banc indépendant, moteur inchangé, AUCUNE génération, RIEN validé

**1. Préservation.** N.58 archivé (commit `3e15d00`, étiquette `sauvegarde-main-N58`, archive `N58_main_relaxation_2026-12-17.zip`). Banc N.59 `dist/main_n59.html` fabriqué par `banc_main/n59_travail/n59_patch.py` (rejoue les règles anatomiques N.56 sur le modèle N.58, puis `n59_modifs.py`). Relaxation par la carte graphique : option éteinte. 15 os, capacités articulaires et peau continue inchangés. Toutes les nouveautés sont des interrupteurs (`OPT.cx` et réglages `CX`) ; éteints, le banc calcule exactement N.56/N.58. Artifact : https://claude.ai/artifact/KzxtgNLxHAWzmBkHn4LV4n (commit `d2a112e`).

**2. Refonte des contacts (résolveur), mesurée sur PC.** Instruments : `eq.cjs` (écart d'angles avec N.56 sur 280 poses), `cont.cjs` (sauts le long de la transition), `resid.cjs` (pénétrations restantes), `me.cjs` (coût dans la scène).

| Méthode | Écart avec N.56 | Coût du résolveur par main | Verdict |
|---|---|---|---|
| N.56 (référence) | 0 | 0,25 ms, 28,7 essais | référence |
| Détection hiérarchique (sphères englobantes) + mesures partielles par articulation | **0° (identique)** | **0,115 ms, 15,3 essais** | **retenue (option `cx`)** |
| Volumes simplifiés (un anneau sur quatre) | jusqu'à 16,6° (poing) | 0,12 ms | rejetée |
| Moins d'itérations de dichotomie | 13,6° | aucun gain | rejetée |
| Résolution séquentielle « première rencontre » | sauts du pouce de 30 à 70° | 8 à 10 essais | rejetée |
| Réutilisation par doigt (cache) | 0° | aucune réutilisation en animation continue | gardée, sans effet mesurable |
| Compression anatomique (`CX.comp` : pulpe = 0,35 × plus grand demi-diamètre de la dernière phalange, tolérance en fraction de la main) | 2,3° au pire (poing) | identique | gardée en option : même main, règle indépendante de l'échelle |
| Volumes orientés (ellipses) / volumes tirés de la vraie peau (`CX.ell`, `CX.rpeau`) | poing moins fermé | identique | aucun gain visible, rejetées |

Scène deux mains (PC) : contacts 1,49 → 0,73 ms ; calcul 5,67 → 4,61 ms. Test sur appareil (bouton « N.59 : contacts N.56 / N.59 ») sur PC logiciel : contacts 1,85 → 0,84 ms (deux mains), 10,4 → 3,9 ms (huit mains). **Mesure S25 attendue.** N.56 lui-même saute jusqu'à 8° le long de certaines transitions (annulaire à 98 % du poing) : défaut résiduel.

**3. Nouvel instrument : auto-intersections réelles.** `autoint.js` teste chaque paire de triangles de la peau (grille spatiale, triangles voisins exclus) et classe par zone et par face ; `aivis.cjs` les colore et compte les pixels VISIBLES sous les six orientations (rendu 330 px). Registre complet : `n59_travail/resultats_vis_N59_tout.txt` (36 configurations). Repères : main ouverte 28 paires (commissure majeur-annulaire, déjà au repos) ; index MCP seule 249 ; index IPP seule 34 ; index IPD seule 28 ; poing 1 283 paires dont 371 pixels visibles sur environ 25 000 par vue ; pinces annulaire et auriculaire 560 à 650 paires et 400 à 500 pixels visibles (pouce en travers de la paume). **Cause principale identifiée : le pli palmaire de la MCP s'écrase à la flexion (sans relaxation : 658 paires pour l'index seul) ; ensuite la collerette de peau de la première commissure, portée par le pouce (jusqu'à 70 px de rayon contre 36 pour ses volumes de contact).** La plupart des paires du poing sont cachées à l'intérieur ; les zones visibles sont le pouce posé sur l'index et le majeur, la base du pouce en travers de la paume, quelques bouts de doigts.

**4. Corrections de la peau essayées et REJETÉES (mesures à l'appui, toutes en options éteintes).**

| Essai | Résultat (paires, poing sauf mention) |
|---|---|
| Contacts par champs implicites des sections (`CX.peau`) | 1 283 → 1 271 sans la paume, 1 478 avec |
| Appui étendu à toute la peau du doigt (`CX.appuiTout`) | 2 237 à 6 037 |
| Plan bissecteur de la MCP appliqué à la paume (`CX.biss`) | 1 527 à 4 396 |
| Pli de la MCP des deux côtés, après ou avant la relaxation (`CX.biss2`, `CX.biss2av`) | index MCP seule 249 → 260 à 300 |
| Contact peau contre peau (`CX.mc`, 3 itérations, relaxation tangentielle) | 1 337 à 4 156, et 40 à 180 ms |
| Peau aplatie vue par le pouce (`CX.decale`) | aucun effet |
| Démêlage hors ligne après coup (`demele.js`) | diverge (1 283 → 4 484) |
| Simulation quasi statique hors ligne par petits pas (`simule.js`) | index seul 355 → 1 387 |

Conclusion : déplacer des sommets un à un, même avec lissage, crée d'autres plis ; la cause est le modèle de la peau aux articulations, pas le résolveur. Trois voies posées à Kenny (carte du 18/12 ~7h) : défauts visibles d'abord (recommandée), simulation hors ligne et correctifs par pose, refaire le modèle du pli.

**5. Bibliothèque de mouvements.** Ajouts : équipement en capsule (barre fine r 30, poignée épaisse r 75, balle r 115 ; mêmes règles de contact), prise d'une barre fine, d'une poignée épaisse, prise sphérique, pinces pouce-annulaire et pouce-auriculaire, flexion de la MCP, de l'IPP et de l'IPD seules. Restent : mouvements combinés et répétés à automatiser, contrôles des poses intermédiaires sur les nouvelles configurations.

**6. Restant avant livraison.** Mesure S25 ; décision de Kenny sur la voie anatomique ; planches haute résolution, gros plans, gifs, comparaison N.56 / N.59 ; rapport comparatif complet ; registre résolus / résiduels ; archive.

**7. Mesure S25 des contacts (Kenny, 18/12 10h14 ; copie `n59_travail/mesures_S25_N59.txt`).** Résolveur seul : 1,452 → **0,467 ms par main** (3,1 fois moins), 42,1 → 19,6 essais, mêmes angles. Dans la scène deux mains, contacts 2,72 / 3,22 / 3,76 ms (trois passages N.56) → 1,72 / 1,76 / 1,63 ms (N.59) ; processeur optimisé 2,31 → 0,92 ms ; huit mains 13,98 → 5,53 ms (total 49,4 → 43,4 ms). Calcul seul deux mains 8,4 à 10,0 → 6,5 à 6,9 ms. **Mais le total deux mains ne baisse pas** (18,99 / 16,62 / 18,77 → 18,81 / 18,63 / 18,54 ms) : pendant le rendu, la déformation (relaxation du processeur, 7,8 à 8,0 ms) prend la place gagnée ; le budget provisoire de 4,5 ms n'est toujours pas tenu. La ligne CK (compression anatomique) est incohérente avec les autres (relaxation 4,6 ms, 26,8 images par seconde) : mesure unique, non interprétée. Conclusion : gain des contacts démontré sur le S25, gain global faible ; le facteur limitant est maintenant la déformation de la peau, ce qui rejoint la question anatomique de la carte.

### N.60 Consolidation anatomique et préservation des optimisations (Kenny, 18/12 10h14 : « Défauts visibles d'abord ») — banc indépendant, moteur inchangé, AUCUNE génération, RIEN validé

**1. Préservation.** N.59 archivé (étiquette locale `sauvegarde-main-N59`, copie `/mnt/project-files/sauvegardes/main_N59/`, archive `N59_banc_et_mesures_2026-12-18.zip`). Banc N.60 `dist/main_n60.html`, fabriqué par `banc_main/n60_travail/n60_patch.py` (lit le modèle N.59 puis applique `n60_modifs.py`, règles 0 à 8 commentées une à une) et construit par `b60.sh`. Toutes les corrections dépendent de l'interrupteur `OPT.n60` (allumé par défaut) : éteint, le banc calcule exactement N.59. Résolveur optimisé N.59 conservé (détection hiérarchique, mesures partielles) ; 15 os (écart de longueur 0,001 % au plus sur 72 contrôles) ; peau continue ; variantes processeur et carte graphique conservées comme références ; relaxation par la carte graphique toujours éteinte. Artifact : https://claude.ai/artifact/5GL53JMbE28vSjhWQ1Nn16.

**2. Corrections anatomiques (règles générales, aucune pose nommée, aucune valeur en pixels).**

| Règle | Défaut traité | Effet mesuré |
|---|---|---|
| Antépulsion du pouce qui bute (`N60.pouceAv`) | le pouce entrait dans les doigts sans pouvoir céder par ses flexions | le pouce passe devant les doigts, flexions reprises au contact |
| Opposition réglée (`OPP60` : croisement 15°, antépulsion 35° pondérée par l'opposition) | dans le poing, pouce trop loin (près de l'annulaire) et presque tendu | pouce posé sur la phalange moyenne du majeur, IP 74° |
| Cession partagée contre la paume (`N60.part` = 1, `N60.partM` = 0,4) | le bout du doigt cédait seul : IPD de l'index 43° pour une IPP de 105° | index 83 / 98 / 70°, auriculaire MCP 68 → 85° ; poing plus compact |
| Ordre naturel du poing (`N60.ordre`) | le pouce se fermait avant l'index et le majeur : saut de 13,1° | saut ramené à 6° |
| Toile de la première commissure (`N60.toile` = 0,35 × opposition) | la peau entre pouce et index restait tendue et traversait la paume | pinces et prises nettement meilleures (tableau 3) |
| Toile portée dans le shader (règle 8) | la règle 2 n'existait que sur le processeur | écart processeur / carte graphique 10,4 → 0,001 px (`cg.cjs`) |

Essais REJETÉS (mesures à l'appui) : mélange sphérique aux racines des doigts (`N60.sph`) ; contrainte IPD ≥ 0,6 × IPP (saut de 14,3°) ; anciens réglages d'opposition avec les nouvelles règles (poing apparemment propre, mais pouce non enroulé, à 93 px de l'index) ; marge du pouce `CX.margeP` 0,15 à 0,5 (aucun effet sur le poing) ; compression du pli `ANAT.pli.compression` 0 à 0,9 (index MCP seule 249 → 223 paires, rien de visible) ; toile 0,7 (la paume se recoupe près de la base du pouce dans les pinces vers l'annulaire : 0 → 143 pixels).

**3. Non-régression automatique, mêmes configurations, mêmes étapes, mêmes vues** (`n59_travail/aivis.cjs`, `reg.cjs`, `cont.cjs` ; résultats `n60_travail/vis_N59ref.txt`, `vis_N60_final.txt`, `regression_N59_N60.txt`).
- Auto-intersections réelles (36 configurations, à 100 %) : 12 287 → **10 882 paires** ; pixels en défaut VISIBLES sous six orientations : 4 121 → **3 310 (−20 %)** ; 19 configurations meilleures, 12 inchangées, **5 dégradées**.
- Meilleures, entre autres : prise d'une barre 200 → 119 ; barre, poignet en extension 314 → 130 ; barre fine 288 → 114 ; haltère 189 → 95 ; index tendu 189 → 99 ; pince pouce-auriculaire 498 → 369 ; pince pouce-index 31 → 24 ; poing 371 → 347 ; pouce fermé seul et opposition 17 → 13.
- **Dégradations signalées** : poing, poignet en extension, avant-bras tourné 443 → 615 (la MCP de l'index atteint presque les 85° demandés au lieu de 81° : son pli palmaire rentre dans la paume et devient visible quand le poignet est tourné) ; main semi-fermée 83 → 115 (contact du bout du pouce sur l'index) ; auriculaire fermé seul 30 → 43 (126 → 183 paires) ; annulaire fermé seul 58 → 70 ; majeur fermé seul 40 → 43.
- Contrôles sur 72 mesures (36 configurations à 50 % et 100 %) : paires 15 918 → 14 465 ; triangles retournés 20 596 → 20 837 (+1,2 %, **jusqu'à +39 dans les prises à 50 %**) ; étirement maximal des prises à mi-fermeture 9,4 → 12,0 (barre, barre fine, balle : **dégradation** due à la toile qui commence à se replier) ; volume local minimal 0,73 → 0,66 au pire (index tendu, MCP de l'auriculaire) ; raccourcissement de la peau palmaire de l'index fermé −8,2 → −8,9 % ; écarts d'angles avec N.59 jusqu'à 30° (pouce dans le poing, voulu) ; continuité : 8 sauts > 5° le long des transitions (13 en N.59), le pire 10,7° (pouce, poignée épaisse à 33 %).
- Résolveur seul (somme des 72 contrôles, PC) : 31,8 → 24,2 ms ; essais 1 285 → 1 181. Les gains N.59 sont préservés.

**4. CK (compression expérimentale, éteinte) : pourquoi 26,8 images par seconde avec 10,31 ms.** Les 10,31 ms sont la mesure SYNCHRONISÉE (boucle serrée terminée par la lecture d'un pixel) ; les images par seconde viennent de la boucle de JEU (requestAnimationFrame). Dans cette boucle, le travail médian par image du passage CK était de 21,2 ms, au-delà des 16,7 ms d'une image à 60 Hz : chaque image ratait son créneau et le navigateur est passé à des intervalles de 41,7 ms. Le même passage montre une relaxation de 4,6 ms contre 7,8 à 8 ms sur les passages identiques : l'appareil était dans un autre état de fréquence. CK ne modifie que le résolveur : la ligne reflète l'état du téléphone, pas CK. Même phénomène pour deux autres lignes du 18/12 (41,6 et 52,2 images par seconde). D'où le nouveau test sur appareil : trois passages ALTERNÉS de chaque réglage, médiane et étendue, mesures synchronisées et de jeu séparées. Les 60 images par seconde de deux mains isolées ne valident pas le personnage complet.

**5. Test sur appareil N.59 / N.60** (bouton « N.60 : N.59 / N.60 sur cet appareil », environ 4 minutes). Essai PC logiciel (`n60_travail/test60_PC_swiftshader.txt`, sans valeur de performance) : le test fonctionne ; résolveur seul 0,291 → 0,19 ms et 19,6 → 17,6 essais par main. **Mesure S25 reçue (Kenny, 18/12 11h06 ; copie `n60_travail/mesures_S25_N60.txt` ; banc mesuré avec toile 0,7 et MCP entière, réglages finaux sans effet sur le coût).** Résolveur seul : N.59 0,317 → **N.60 0,199 ms par main**, 19,6 → 17,6 essais : les gains N.59 sont préservés et même accrus. Le téléphone a alterné entre DEUX ÉTATS nets pendant le test, quel que soit le réglage : état rapide (rendu 2,8 ms, relaxation 3,9 à 4,2 ms, calcul 5,9 à 6,5 ms : N.59 passage 2, N.60 passages 2 et 3) et état lent (rendu 6,9 à 7,1 ms, relaxation 5,4 à 8,0 ms, calcul 8,9 à 12,1 ms : N.59 passages 1 et 3, N.60 passage 1, CK). À état égal, N.60 coûte autant que N.59 (état rapide : 5,91 et 6,45 ms contre 6,27 ; état lent : 12,09 contre 8,86 et 11,46). Les médianes « total synchronisé » (N.59 16,02 contre N.60 9,28) ne comparent donc PAS les réglages : elles reflètent l'état tiré au sort. Les images par seconde non plus : N.59 passage 2 tombe à 24 images par seconde avec le calcul le plus court, et en jeu le travail par image passe de 11 à 23 ms d'un passage à l'autre sans changement de réglage. Huit mains : calcul synchronisé identique (13,36 contre 13,34 ms) ; la chute de H60 à 24 images par seconde est du même ordre. CK : 18,6 et 19,0 ms en état lent, 50 et 60 images par seconde : rien qui le distingue. Conclusion : aucune dégradation de performance mesurable due à N.60 ; la variabilité vient de la gestion de fréquence du téléphone (hypothèse cohérente avec les mesures, non vérifiable depuis la page). Les 60 images par seconde de deux mains isolées ne valident pas le personnage complet ; le poste le plus lourd reste la relaxation sur le processeur.

**6. Livrables.** Planches (`prototypes/rig/captures/`) : `N60_1_comparaison_N56_N59_N60.png` ; `N60_2a_` et `N60_2b_configurations_six_orientations.png` ; `N60_3_gros_plans_defauts_N59_N60.png` ; gifs `N60_4_poing.gif`, `N60_5_prises.gif`, `N60_6_doigts_independants.gif`, `N60_7_poignet_et_doigts.gif`. Scripts : `n60_travail/` (gif60.cjs, gros60.cjs, cg.cjs) et `n59_travail/` (aivis.cjs, viscat.cjs, reg.cjs, cont.cjs).

**7. Anomalies résiduelles (aucune masquée).** (a) Le pli palmaire de la MCP reste la cause principale des auto-intersections (index MCP seule 249 paires) ; les dix corrections de N.59 et les deux de N.60 ont échoué : il faut un autre modèle du pli. (b) Contact pouce / index : ligne d'intersection visible là où le pouce se pose sur l'index (poing tourné, semi-fermée). (c) Paume qui se recoupe près de la base du pouce dans les pinces vers l'annulaire et l'auriculaire (toile). (d) Étirement et triangles retournés en hausse dans les prises à mi-fermeture. (e) Sauts de 6 à 10,7° du pouce dans les prises (poignée épaisse, haltère) et le poing. (f) Commissures et plis du dos : pas de correction nouvelle en N.60. (g) Le total par image sur S25 reste dominé par la relaxation sur le processeur (environ 8 ms pour deux mains, mesure N.59).
