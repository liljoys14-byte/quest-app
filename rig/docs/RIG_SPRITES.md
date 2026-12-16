# Rig anatomique 2D — sprites : audit, manquants, cahier des charges, prompts (Partie 75 D et E)

Version 0.1 du 15/12/2026. **Aucune génération avant la validation de Kenny** (directive §28 et §66).
Les originaux ne sont jamais modifiés. Les copies de travail sont produites par `rig/tools/prep_garcon_profil.py`.

## D. Audit des ressources graphiques (âme garçon, profil)

Identité à préserver (§26) : peau de ciel nocturne étoilé, bleu marine presque noir (~#0b0f24), fines étoiles blanches, yeux blancs lumineux, manga 2D, cel-shading marqué, musculature lisible, encrage propre, fin contour lumineux violet, short noir mat, baskets gris foncé sans logo.

| Sprite (fichier source) | Résolution | Vue | État | Verdict |
|---|---|---|---|---|
| P00 `Squelette_P00_maitresse_essai1.png` | 1086 × 1448, RVB sans alpha | profil gauche | Validé (base des tests de pompe et de squat) | **Exploitable** : pose de référence maître, immuable. Le bras proche y est découpé (polygone de 33 points, bord fondu de 3 px) |
| Corps sans bras `body_on_p00.png` (ChatGPT, recalé) | 1086 × 1448 | profil gauche | Utilisé au squat v2 | **À corriger** : c'est un redessin complet, qui ne colle pas au maître (IoU des silhouettes 0,87 ; cheveux moins hauts, pectoraux et fessiers différents). Rendu neutre du rig contre P00 : IoU 0,89. À remplacer par S02 |
| P01–P27 (24 pièces séparées) | 1024–1536 px, échelles variables | profil | Jugées « horribles » à l'assemblage (13/12) | **Inutilisables tels quels** : échelle, teinte et lumière différentes à chaque pièce. Seules les formes servent de repère |
| Pompe haute + corps sans bras (`Squelette2_*`) | 1822 × 863 | profil, au sol | Validé pour la pompe v5 | Exploitable pour une vue « au sol » seulement si le profil debout ne suffit pas (voir plan : la pompe doit sortir du profil debout) |
| Feuilles 5 vues, 22 corps face, dos et profil | 205 × 887 (profil) | 5 vues | Validées | Références d'identité et de proportions ; trop petites pour le rig |

Contour cuit : chaque image a un halo clair (3 à 4 px), un trait noir (2 px) et un liseré violet intérieur (2 px). Le rig le retire et le régénère globalement : **les futurs sprites peuvent garder leur contour**, la préparation le retire automatiquement.

### Pivots mesurés sur P00 (px, profil gauche)
Hanche 525,660 · genou 535,975 · cheville 558,1345 · base des orteils 470,1405 · talon 615,1418 · pointe 392,1398 · L5-S1 565,622 · T12-L1 547,530 · T6-T7 568,440 · C7-T1 585,300 · C0-C1 545,226 · épaule 565,340 · coude 563,532 · poignet 548,700 · bout des doigts 515,822. Sol : y = 1420. Taille du personnage : 1403 px.

## Ce que le prototype a montré sur les sprites
1. **La qualité finale dépend d'abord de la cohérence des sprites avec le maître**, pas du rig. Le rig garde le pied planté à 0,00 px, mais le corps sans bras redessiné change les cheveux et les pectoraux.
2. **Méthode imposée pour tous les sprites cachés** : retoucher **P00 lui-même**, sur la même toile, à la même échelle, en ne changeant que la zone masquée. On ne redessine jamais tout le personnage.
3. Jusqu'à environ 60° d'élévation, l'épaule tient avec la zone souple. Au-delà, il faut un **sprite correctif** de l'épaule et de l'aisselle (S03a, S03b).
4. Les membres éloignés sont pour l'instant des copies assombries des membres proches : faces internes fausses, mais acceptables comme placeholders.

## Ressources du prototype : statuts ACTUELS (15/12/2026, 21h30) — fait autorité sur le tableau historique plus bas
« Base de travail » = validé par Kenny comme base du prototype, pas définitivement. Aucune ressource n'est validée définitivement.

| Code réellement utilisé | Ressource | Statut |
|---|---|---|
| P00 | pose maîtresse | référence immuable |
| S02 | corps sans bras proche | base de travail |
| S03a, S03b | épaule à 90° et à 170° (correctifs locaux) | bases de travail |
| S08 | genou fléchi (correctif local) | base fonctionnelle du prototype |
| S09 | corps sous le short | base de travail |
| S10, S11, S13 | hanche à 90°, à 130°, en extension (correctifs locaux) | bases de travail |
| S12 | coude fléchi (correctif local) | base de travail |
| V01, V02 | plis du short ; short rouge ample expérimental | prototype validé, pas la qualité commerciale ; textile en attente |
| S04, S05 | jambe et bras éloignés, face interne | faits le 15/12, en attente d'avis |
| S06a | main proche vue par la tranche | DESSINÉ (essai 2), corrigé par segment, VALIDÉ par Kenny le 15/12 21h34 comme ressource graphique de départ ; paume INTÉGRÉE au moteur et TESTÉE (N.29) ; **rendu REFUSÉ par Kenny le 15/12 22h26** (N.30) : conservée comme archive et représentation technique, plus une référence artistique |
| S06b | cinq doigts isolés | DESSINÉ (un essai), VALIDÉ par Kenny le 15/12 21h57 comme base graphique de travail ; corrigé en longueur et en épaisseur ; INTÉGRÉ au moteur et TESTÉ (N.29) ; **rendu REFUSÉ par Kenny le 15/12 22h26** (doigts cylindriques, N.30) ; méthode des doigts isolés abandonnée |
| S06d | main gauche COMPLÈTE, dos en trois-quarts, cinq doigts distincts (nouvelle référence candidate, d'après la main de P00) | DESSINÉE (essai 1, 15/12 22h30), comparée à P00 (N.30) ; Kenny 22h39 : meilleure globalement, POUCE REFUSÉ ; essai 2 = pouce refait seul, reste inchangé (N.31) ; **essai 2 VALIDÉ par Kenny le 15/12 23h14 comme RÉFÉRENCE ARTISTIQUE MAÎTRESSE de la main** ; récupérée en natif 1254 px ; DÉCOUPÉE en six pièces (N.32, préparation) ; NON intégrée ; découpage en attente de validation |
| S06e | pièce CONTINUE avant-bras + poignet + main (d'après l'avant-bras de P00 et la main S06d), et son « dessous » sans doigts (surfaces cachées) | DESSINÉE (essai 2 retenu pour présentation, 15/12 23h40), contrôlée sur la région main + raccord, DÉCOUPÉE en préparation (N.33) ; NON intégrée ; **en attente de la validation artistique de Kenny**. Le découpage N.32 de S06d seule a été REFUSÉ (15/12 23h30) |
| S06m | planche des FACES DU MAJEUR seul, doigt droit horizontal : dos (contrôle, non utilisé), côté, paume ; même main que S06e | PRODUITE le 16/12 à 11h04 dans ChatGPT (projet Quest, registre entrée 20), essai 2 (essai 1 refusé par le filtre de ChatGPT) ; `assets/garcon_profil/S06m_faces_majeur.png` 1536 × 1024 natif ; bandes côté et paume passées au BANC par `tools/prep_faces_doigt.py` (§N.36, suite) ; NON validée par Kenny, rien dans le moteur ; N.37 (16/12 12h10) : la même planche fournit aussi le PROFIL d'épaisseur des phalanges et du bout (`<doigt>_profil.json`), bandes en 256 × 1024 ; aucune nouvelle image |
| S06n | JOINTURE PLIÉE du majeur (IPP à 90°), caméra face à la jointure, retouche du rendu R22b du banc | PRODUITE le 16/12 à 12h21 dans ChatGPT (projet Quest, registre entrée 21), essai 2 (essai 1 refusé par le filtre) ; `assets/garcon_profil/S06n_jointure_pliee.png` + carte `S06n_carte_surface.png` ; reportée sur la surface du doigt par `tools/prep_correctif_jointure.py`, utilisée au BANC pour l'IPP et l'IPD (§N.38) ; NON validée par Kenny |
| S06p (à produire, si Kenny le décide) | dos de la main autour de la jointure MCP du majeur, doigt plié : tête du métacarpien saillante, commissures, départ de la phalange en raccourci ; vue de dos de S06e | SPÉCIFIÉE (§N.38), non produite |
| S06f | MAIN À PLAT pour les pompes : avant-bras vertical + poignet en extension + main à plat, un dessin continu, vue de côté avec élévation d'environ 15°, auriculaire au premier plan | DESSINÉE le 16/12 à 12h50 dans ChatGPT (projet Quest, registre entrée 22), essai 2 présenté ; `assets/garcon_profil/S06f_main_a_plat_candidate.png` 1024 × 1536 natif ; essai 2 : direction validée par Kenny le 16/12 à 12h49, découpage refusé (lecture « pied ») ; **essai 3 = retouche ciblée** (pouce visible, auriculaire raccourci, doigts écartés, talon atténué), `S06f_main_a_plat_corrigee.png`, registre entrée 23 ; lecture du bras porteur validée par Kenny le 16/12 à 13h13 (N.41) ; **DÉCOUPÉE dans un banc dédié le 16/12 (N.42)** : six pièces, 15 os, neuf points d'appui, `tools/prep_main_plat.py`, `dist/banc_main_plat.html` ; parties cachées des doigts prolongées par code (non dessinées) ; doigts longs dessinés 13 à 32 % plus longs que les os (os non modifiés) ; fonctionnement NON validé, NON intégrée au moteur (§N.39 à §N.42) |
| S06g | MAIN À PLAT ÉLOIGNÉE pour les pompes : main droite vue du côté du pouce (pouce au premier plan, auriculaire presque caché), même cadre et même avant-bras que S06f | DESSINÉE le 16/12 vers 14h dans ChatGPT (projet Quest, registre entrée 24), un essai ; `assets/garcon_profil/S06g_main_a_plat_eloignee.png` ; découpée sur les 15 os dans le BANC à deux mains (N.43) ; dessin NON validé par Kenny ; rien dans le moteur |
| S06f doigts courts | MAIN À PLAT proche, index, majeur et annulaire raccourcis à la longueur des os (gabarit R23 + retouche + fusion avec S06f) | DESSINÉE le 16/12 vers 17h15 dans ChatGPT (projet Quest, registre entrée 25), un essai ; `assets/garcon_profil/S06f_main_a_plat_doigts_courts.png` ; hors de la zone des trois doigts, identique à S06f essai 3 ; découpée dans le banc N.46 ; NON validée (§N.46) |
| S06g doigts courts | MAIN À PLAT éloignée, index et majeur raccourcis à la longueur des os (gabarit R24 + retouche + fusion avec S06g) | DESSINÉE le 16/12 vers 17h20 dans ChatGPT (projet Quest, registre entrées 26 et 27), deuxième essai retenu ; `assets/garcon_profil/S06g_main_a_plat_eloignee_doigts_courts.png` ; découpée dans le banc N.46 ; NON validée (§N.46) |
| S06c candidat | POING FERMÉ de la main proche, dos de la main côté pouce, même cadre et même avant-bras que S06e (remplace l'ancien projet « S06c poing de contrôle vu de tranche ») | DESSINÉ le 16/12 vers 17h35 dans ChatGPT (projet Quest, registre entrée 28), un essai, recalé ×1,22 ; `assets/garcon_profil/S06c_poing_ferme_candidat.png` ; direction artistique validée le 16/12 à 17h43 ; version N.48 `S06c_poing_ferme_candidat_v2.png` (base du pouce affinée par code, dos non rallongé : projection) présentée (planche N48), NON validée, NON découpée (§N.47, §N.48) ; poing de la main ÉLOIGNÉE à prévoir après validation |
| S06c v2 découpé (N.49) | Poing fermé VALIDÉ pour le découpage (Kenny, 16/12 17h57) : six régions (`tools/prep_poing.py`, `poing_reference.json`), attachées aux maillages de la main ouverte S06e et pilotées par les 15 os dans `dist/banc_poing.html` | DÉCOUPÉ, IMPLÉMENTÉ dans le banc, TESTÉ PC, NON validé ; pouce replié rigide ; une seule vue |
| S06c v2, N.50 | Même dessin, redécoupé sans son liseré peint ; pouce sur un maillage articulé (métacarpien et deux phalanges) commun à la main ouverte et au poing | IMPLÉMENTÉ dans le banc, TESTÉ PC, NON validé |
| S06h (proposé) | Main semi-fermée, entre S06e et S06c, même cadre : correctif des bouts des doigts, des plis et des reflets à mi-course, piloté par les angles | PROPOSÉ, NON généré (décision de Kenny) |
| S06h à S06k (à venir) | références cohérentes de la main PROCHE, mêmes identifiants anatomiques, mêmes longueurs d'os et mêmes contrôleurs que S06e : main à plat (pompes), paume, tranche, main semi-fermée, poing, préhension cylindrique | SPÉCIFIÉES seulement (N.35, 16/12). Rôle : fournir les faces et les correctifs locaux des phalanges, pas remplacer les articulations ; aucun fondu d'images entières. Première à produire après validation de la méthode par Kenny : la MAIN À PLAT, seule. |
| S06c, S07a, S14a à S14d | poing de contrôle, main éloignée, pied nu, orteils, chaussure | spécifiés, NON produits ; S06c et pieds SUSPENDUS par Kenny (15/12 22h26) jusqu'à la validation de la nouvelle main ; la liste sera revue selon la méthode de N.30 (main ou pied complet validé avant découpage) |

Attention : dans le tableau historique ci-dessous, S08, S09 et S10 désignaient d'autres ressources (tête, short, basket). Les codes du tableau ci-dessus sont ceux du dépôt et du registre ChatGPT.

## [HISTORIQUE] Sprites manquants (MISSING_SPRITES)

Priorités : **E** = nécessaire au prototype (cahier des charges ci-dessous), **P1** = phase 5 (mains, pieds, personnalisation), **P2** = plus tard.

| Code | Fichier à produire | Région / côté / vue | Fonction | Prio | Dépend de |
|---|---|---|---|---|---|
| S02 | `garcon_profilG_corps_sans_bras_proche.png` — **généré le 15/12, en validation** (`sources/…/garcon_profil/rig_S02/`) | tronc + jambe proche + tête, côté gauche | Zones cachées sous le bras proche (côtes, dos, flanc, short) | **E** | P00 |
| S03a | `garcon_profilG_epaule_90.png` | bras gauche fléchi à 90° devant | Correctif deltoïde et aisselle (épaule à 90°) | **E** | P00 |
| S03b | `garcon_profilG_epaule_170.png` | bras gauche levé à 170° | Correctif épaule au-dessus de la tête (aisselle, grand dorsal) | **E** | P00 |
| S04 | `garcon_profilG_jambe_eloignee.png` | cuisse + jambe + basket droites, face interne | Jambe éloignée (course, fente, coup de pied) | **fait 15/12, non validé (N.24)** | P00 |
| S05 | `garcon_profilG_bras_eloigne.png` | bras droit complet, face interne | Bras éloigné (course, boxe, squat) | **fait 15/12, non validé (N.24)** | P00 |
| S06 | mains proches : à plat (paume au sol), poing, prise de barre, main ouverte doigts écartés, chacune avec **doigts sur calques séparés** | main gauche, profil | Pompe, boxe, préhension, doigts articulés | P1 | S03 validés |
| S07 | mains éloignées : mêmes états | main droite | idem | P1 | S06 |
| S08 | tête sans cheveux + cheveux en 4 à 6 mèches séparées + yeux sur calque à part | tête | Personnalisation, mèches animées | P1 | — |
| S09 | short seul + corps sous le short (surface étoilée unie, lisse, sobre) | bassin | Tenues personnalisables | P1 | S02 |
| S10 | basket : à plat, sur la pointe (pliée à la base des orteils) | pied gauche et droit | Déroulé plus fidèle que la déformation seule | P2 | — |
| S11+ | jeux complets des 4 autres vues propres (face, dos, 3/4 avant, 3/4 arrière) | toutes | Directions | P2 (phase 9) | Prototype validé |

## E. Cahier des charges graphique du prototype (S02 à S05 uniquement)

Règles communes à S02 à S05 :
- **Retouche de P00** : joindre P00 et demander une édition de cette image. Même cadrage 1086 × 1448, même échelle, même position au pixel près, fond blanc pur, même lumière, même cel-shading, mêmes étoiles fines, mêmes yeux blancs.
- Le contour violet peut rester : il est retiré automatiquement.
- **Chevauchement** : chaque membre isolé déborde de 40 px au-delà de son articulation proximale (épaule, hanche), avec un bout arrondi et sans contour, pour rester couvert dans les flexions mesurées (épaule jusqu'à 170°, hanche 120°).
- Contrôle à la réception : recalage automatique sur P00 (objectif IoU ≥ 0,97 hors zone retouchée), teinte moyenne de la peau à ±4 % de P00, aucune étoile coupée ou dupliquée à la jonction.

| Code | Position de référence | Pivot | Zone cachée à reconstruire | Contrainte particulière |
|---|---|---|---|---|
| S02 | Exactement P00, bras proche retiré | — | Flanc, côtes, grand dorsal, dos, côté du short et haut de la cuisse | Rien d'autre ne change : tête, cheveux, jambe et basket identiques au pixel |
| S03a | Bras proche tendu devant à l'horizontale | épaule 565,340 | Aisselle, dessous du deltoïde | Seule la zone épaule + bras est récupérée ; le reste sert au recalage |
| S03b | Bras proche levé à 170°, coude tendu | épaule 565,340 | Aisselle, grand dorsal étiré, dessous du bras | Idem |
| S04 | Jambe droite seule, même position que la jambe proche dans P00, vue du côté intérieur | hanche 532,657 | Face interne de la cuisse, du genou, du mollet, intérieur de la basket | Même longueur et même volume que la jambe proche |
| S05 | Bras droit seul, même position que le bras proche dans P00, vue du côté intérieur | épaule 572,337 | Face interne du bras, de l'avant-bras et de la paume | Main relâchée identique en forme |

## E bis. Mains et pieds : spécification à valider par Kenny AVANT toute production (15/12, après N.24)

**État de départ (honnête).** La main et le pied sont chacun UN bloc figé dans le prototype (os `hand`, `talus`, `toes`). Les 14 phalanges de la main (plus le métacarpien mobile du pouce, soit 15 os articulés) et les 14 phalanges du pied sont spécifiées dans la matrice, aucune n'est implémentée. La chaussure est cuite dans la texture de la jambe.

### 0. Vocabulaire (à ne pas mélanger)
- **Os anatomique** : un os réel (une main en compte 27 : 8 carpiens, 5 métacarpiens, 14 phalanges ; un pied 26 : 7 tarsiens, 5 métatarsiens, 14 phalanges).
- **Articulation** : la liaison entre deux os, avec ses degrés de liberté et ses amplitudes publiées (MCP, IPP, IPD, CMC du pouce, MTP…).
- **Élément logique** : une entrée de la matrice (236 aujourd'hui) ; tous les os utiles y sont, y compris ceux qu'une vue ne peut pas montrer.
- **Os de déformation** : un os du squelette qui déplace réellement des sommets dans une vue donnée (42 aujourd'hui en profil).
- **Contrôleur** : une commande qui pilote plusieurs articulations (`ctl_grip`, `ctl_fist`, spline de colonne…). Ce n'est pas un os.

**Comptage corrigé.** Une main a 14 phalanges (2 au pouce, 3 par doigt). Les **15 nouveaux os articulés par main** sont ces 14 phalanges plus le métacarpien mobile du pouce. Un pied a 14 phalanges (2 au gros orteil, 3 par orteil) : **14 nouveaux os articulés par pied**. Total pour deux mains et deux pieds : **58**.

**Rien n'est retiré du squelette logique.** Les métacarpiens 2 à 5, le carpe, les métatarsiens, le calcanéus et le médio-pied restent des éléments de la matrice, avec leurs identifiants. En profil, ils sont seulement DESSINÉS d'un bloc (paume, pied) parce que leurs mouvements sortent du plan. Cette fusion est une simplification de RENDU de cette vue, pas une limite du moteur : une autre vue pourra leur donner un os de déformation sans changer ni les identifiants ni les animations.

**CORRECTION du 15/12 22h (N.29).** Pour la main PROCHE (gauche, personnage tourné vers la gauche), la tranche côté pouce se voit paume vers l'avant ou vers le haut (supination). En pompe, paume au sol, la main proche montre le côté de l'AURICULAIRE et c'est la main éloignée qui montre le côté du pouce. S06a et S06b servent donc à la main proche en supination et à la main éloignée (S07a) ; la main proche à plat demande un dessin de la paume vue du côté de l'auriculaire (à ajouter à la liste, après validation de Kenny). Le squelette, les doigts et les données d'animation sont les mêmes.

**RÉVISION du 15/12 22h26 (Kenny, N.30).** La vue par la tranche n'est plus la représentation graphique universelle de la main. La référence artistique est la main de P00 ; une main COMPLÈTE est validée avant tout découpage ; les représentations prévues sont dos / trois-quarts, paume, tranche, poing, main à plat, préhension, sur le même squelette logique. Les paragraphes ci-dessous qui décrivent la méthode par la tranche et les doigts isolés (S06a, S06b) sont conservés comme historique.

**Orientations de la main (architecture).** Une main a plusieurs REPRÉSENTATIONS graphiques : dos, tranche côté pouce, tranche côté auriculaire, paume, intermédiaires. Toutes partagent les mêmes identifiants anatomiques, les mêmes angles et les mêmes données d'animation ; seule la représentation affichée change (`hand_l.vue`), choisie d'après la pronation de l'avant-bras et la direction de la vue. Le prototype n'en produit que deux (dos, déjà dans P00 ; tranche côté pouce, S06a). La pronation, la supination, l'opposition du pouce et l'écartement des doigts ne sont PAS résolus par une rotation 2D : ils passent par un changement de représentation ou par un petit décalage, et le resteront. Les transitions entre représentations devront être testées (doigts fantômes, doubles contours, saut de silhouette).

### 1. Le principe proposé : la main vue par la tranche
De profil, le bras le long du corps montre le DOS de la main (P00). Mais dans presque toutes les poses utiles (pompe, poing, barre, haltère), l'avant-bras est tourné et on voit la main par sa TRANCHE, côté pouce. Dans cette vue, la flexion de chaque phalange se fait dans le plan de l'image : une seule série de dessins de doigts suffit donc pour toutes les poses, qui deviennent des ANGLES et non des dessins.

| Pose demandée | Comment elle est obtenue | Dessin propre ? |
|---|---|---|
| Main ouverte | Vue de tranche, doigts tendus, pouce écarté | non (angles) |
| Main à plat pour les pompes | Vue de tranche, poignet en extension 70 à 90° (amplitude publiée 70°, le reste vient de l'avant-bras), doigts tendus, appui sur la paume et les doigts | non (angles + contact au sol) |
| Poing fermé (combat) | MCP 90°, IPP 100°, IPD 70 à 90°, pouce replié sur l'index et le majeur | non, mais un dessin de CONTRÔLE du poing pour comparer |
| Préhension d'une barre | Les doigts se referment jusqu'au contact d'un cercle (diamètre de la barre), pouce en opposition | non (solveur de contact) |
| Préhension d'un haltère | Idem avec le diamètre de la poignée | non |
| Main relâchée le long du corps | Vue de dos actuelle de P00, conservée | déjà là |

Le passage entre la vue de dos (repos) et la vue de tranche est un changement d'ÉTAT de l'avant-bras (pronation / supination, impossible par rotation en 2D) : paramètre `hand_l.vue`, fondu court pendant le mouvement du bras.

### 2. Os et couches (rien n'est simplifié)
- Main : paume (métacarpiens 2 à 5 fusionnés dans la paume, non séparables de profil : dit dans la matrice), pouce = métacarpien + 2 phalanges, index, majeur, annulaire, auriculaire = 3 phalanges chacun. **15 os articulés par main (14 phalanges + métacarpien du pouce)**, chacun avec son amplitude publiée (MCP 0 à 90°, IPP 0 à 100°, IPD 0 à 90°, pouce 50° et 80°).
- Chaque doigt est une COUCHE avec sa texture, son maillage et ses poids (même moteur que les membres : coupes souples aux articulations). Ordre de la tranche, côté proche : pouce, index, majeur, annulaire, auriculaire, paume.
- Contrôleurs : `ctl_grip` (fermeture 0 à 1 avec diamètre de l'objet), `ctl_fist`, `ctl_spread`, plus chaque phalange réglable seule.
- Pied : pied nu (talus, calcanéus et médio-pied fusionnés de profil : dit dans la matrice), gros orteil = 2 phalanges, orteils 2 à 5 = 3 phalanges chacun. **14 os articulés par pied (les 14 phalanges).** Chaque orteil est une couche. Côté proche (face externe) : petit orteil devant, gros orteil au fond.
- Déroulement du pied : attaque du talon, pied à plat, décollement du talon (extension des MTP, publiée 0 à 70°), poussée des orteils. Points de contact : talon, tête des métatarsiens, bout des orteils.
- **Chaussure séparée de l'anatomie** : elle devient un équipement (`pieds_chaussure_grise_base`, famille rigide à semelle souple) avec son maillage, pliée à la ligne des métatarsiens. Portée par défaut : le rendu actuel ne change pas. Retirée : pied nu complet.

### 3. Dessins nécessaires (8, dans le projet Quest de ChatGPT, un par un, aucun lot)
| Code | Dessin | Sert à |
|---|---|---|
| S06a | Main proche vue de tranche, ouverte, doigts tendus et serrés, pouce écarté | assemblage, proportions, paume |
| S06b | Planche des 5 doigts de cette main, isolés, tendus, de profil | une couche par doigt |
| S06c | Poing fermé vu de tranche | CONTRÔLE seulement (comparer le poing articulé) |
| S07a | Main éloignée vue de tranche, côté paume | couches de la main éloignée |
| S14a | Pied nu proche, face externe, à plat | pied sans chaussure |
| S14b | Planche des 5 orteils isolés, de profil | une couche par orteil |
| S14c | Pied nu éloigné, face interne (voûte, gros orteil devant) | pied éloigné |
| S14d | Chaussure grise seule, vide, face externe puis face interne | équipement chaussure |

### 4. Tests prévus
Chaque phalange balayée dans son amplitude (0 retourné exigé dans l'amplitude publiée) ; poses main ouverte, à plat, poing, préhension sur une série de diamètres (20, 25, 28, 32, 38 et 50 mm, plus une poignée plate), pas seulement 28 et 32 mm ; doigts pilotés un par un puis ensemble ; aucun doigt ne traverse l'objet ni la paume ; pompe : paume et doigts au sol, écart 0 px ; déroulement du pied sur la course et la marche, talon et orteils jamais sous le sol ; chaussure portée ou retirée : squelette et corps identiques (écart 0) ; tests d'indépendance anatomie / vêtements conservés ; mesure du coût (58 os de plus pour les deux mains et les deux pieds) sur PC puis sur le S25.

### 5. Limites dites d'avance
- Écartement des doigts et opposition complète du pouce sortent du plan : rendus par de petits décalages, pas par une vraie rotation.
- Les doigts du fond sont presque cachés par l'index dans la vue de tranche : ils sont articulés, mais peu visibles.
- Orteils dans la chaussure : articulés, invisibles ; ils ne servent qu'à plier la chaussure.
- Les amplitudes des orteils 2 à 5 ne sont pas sourcées dans la matrice : à sourcer avant de les borner.

### 7. Compléments après l'audit du 15/12 19h10
- **Les dessins complètent le squelette, ils ne le remplacent pas.** Main ouverte, poing, main à plat, préhension : chaque pose est obtenue par les 15 articulations. Un dessin de pose (S06c pour le poing, d'autres si besoin) n'entre que comme CORRECTIF local piloté par les angles des phalanges (même schéma que le genou ou le coude : relief des jointures, plis de la paume), jamais comme image de remplacement de la main.
- **Préhension et contacts avec des équipements interchangeables.** Un objet tenu déclare ses PRISES dans ses données : `prises: [{ id, centre, axe, diametre, mains: 1 | 2 }]` (barre droite 28 mm, haltère 32 mm, poignée, sol plat). `ctl_grip` lit la prise, pas l'objet : changer de barre ou d'haltère ne change ni le squelette ni l'animation. La main s'attache à la prise par l'IK existante, les doigts se ferment jusqu'au contact du diamètre déclaré. Les gants (équipement de main) suivent les couches des doigts et peuvent déclarer une surépaisseur.
- **Pied et chaussure entièrement séparés.** Le pied nu est complet (peau, orteils, plante) et ne dépend d'aucune chaussure. La chaussure est un équipement à maillage propre qui déclare : épaisseur de semelle (décalage du contact au sol), ligne de pliure, rigidité de la tige. Les points de contact au sol sont ceux de l'équipement porté, sinon ceux du pied nu. Changer de chaussure ou l'enlever ne modifie ni le squelette ni les animations (test d'écart 0, comme pour les shorts).
- **Ordre de profondeur.** Les doigts et les segments de bras utiliseront le système par pose spécifié en N.25 du rapport (doigts devant ou derrière la barre, pouce devant les doigts dans le poing).

### 8. Compléments du 15/12 19h25 (validation de la méthode par Kenny)
- **S06a est la référence maîtresse des proportions** de toutes les ressources de la main. S06b ne sera produit qu'après son contrôle, avec une planche de référence mesurée (longueurs et pivots attendus de chaque doigt), pour éviter les écarts d'échelle, de luminosité et de proportions rencontrés avec P01 à P27.
- **S06c** reste un contrôle du poing articulé, éventuellement un correctif local, jamais un substitut au squelette.
- **Amplitudes.** Les bornes des phalanges sont celles de la matrice (AAOS : MCP 0 à 90°, IPP 0 à 100°, IPD 0 à 90°, pouce MCP 50°, IP 80°, abduction 70°). Les valeurs de TEST (poing, diamètres de prise) sont des poses d'essai, pas des limites anatomiques. Non sourcé aujourd'hui : écartement des doigts, opposition du pouce, flexion des orteils 2 à 5 (à sourcer avant leur validation anatomique), répartition des longueurs entre phalange moyenne et distale (référence repérée : Buryanov et Kotiuk, 2010, International Journal of Morphology 28(3), table non récupérée).
- **Pied et chaussure : trois choses distinctes.** (1) Le squelette de référence : ses proportions ne changent jamais avec une chaussure. (2) Les données d'animation : les mêmes courbes servent pieds nus ou chaussé. (3) Les adaptations dynamiques : l'IK et les points d'appui lisent l'épaisseur de semelle de l'équipement porté et remontent le pied d'autant ; une semelle plus épaisse ajuste donc les contacts sans nouvelle animation.
- **Préhension** : prises déclarées par l'objet (poignées, barres, haltères, futurs équipements de combat) ; vérification du contact sur plusieurs diamètres.

### 6. Prompts prêts (envoyés seulement après validation)
S06a — main proche, vue de tranche
```
Using the attached character sheet as the style and character reference, draw a single isolated LEFT HAND of this character on a plain pure white background, 1024 x 1024. Strict side view of the hand seen from the THUMB side (radial edge view): the hand is open and flat, horizontal, fingers pointing to the left, the four fingers straight and held together so that the index finger is in front and hides most of the others, the thumb lifted away above the index and clearly separated from it, the wrist cut straight at the right edge with a smooth rounded end. Anatomically correct joints: knuckles, three phalanges per finger, two for the thumb, visible but subtle creases at each joint. Very dark navy starry night skin (#0b0f24) with fine white stars, cel-shading with crisp shadows, clean black ink lines, thin glowing violet outline around the outer silhouette. Bare hand, plain skin, manga 2D style.
```
S06b — les cinq doigts isolés
```
Using the previous hand as the exact reference, draw a sheet with its five fingers ISOLATED on a plain pure white background, 1536 x 1024. Five separate horizontal fingers, each in strict side view, fully straight, pointing to the left, stacked from top to bottom with a wide white gap between them: thumb (two phalanges, with the rounded base of the thumb), index, middle, ring, little finger (three phalanges each, each with a smooth rounded end at the knuckle side). Same lengths and thickness as on the previous hand, same joint creases, same fingernail hints. Very dark navy starry night skin (#0b0f24) with fine white stars, cel-shading, clean black ink lines, thin glowing violet outline around each finger. Manga 2D style.
```
S14a — pied nu proche
```
Using the attached character sheet as the style and character reference, draw a single isolated bare LEFT FOOT of this character on a plain pure white background, 1024 x 1024. Strict side view from the OUTER side (lateral view): foot flat on an invisible ground, toes pointing to the left, the little toe in front and the other toes partly visible behind it, outer ankle bone, heel, Achilles tendon, the lower leg cut straight 120 pixels above the ankle with a smooth rounded end. Anatomically correct athletic foot with subtle tendons. Very dark navy starry night skin (#0b0f24) with fine white stars, cel-shading with crisp shadows, clean black ink lines, thin glowing violet outline around the outer silhouette. Bare foot, plain skin, manga 2D style.
```
Les prompts de S06c, S07a, S14b, S14c et S14d seront écrits sur le même modèle, à partir du résultat de S06a et de S14a.

## Prompts (SPRITE_GENERATION_PROMPTS) — pour GPT Image (ChatGPT), image P00 jointe

À n'utiliser **qu'après validation** de ce cahier des charges par Kenny. Une image par conversation de retouche, P00 jointe à chaque fois.

S02 — corps sans le bras proche
```
Edit the attached image. Keep the exact same canvas size, framing, scale and position of the character, pixel for pixel. Remove only the near arm (the arm closest to the viewer, from the shoulder cap to the fingertips). Repaint the body area that the arm was hiding so it continues naturally: the side of the ribcage, the latissimus, the back, the oblique and the side of the black shorts, with the same muscle definition as the rest of the torso. The skin is the same very dark navy starry night sky (#0b0f24) with fine white stars and subtle sparkles, same cel-shading, same clean ink lines, same thin glowing violet outline on the outer silhouette. The head, hair, face, glowing white eyes, legs and grey sneakers stay identical. The shoulder area ends in a smooth rounded deltoid-free shoulder line. Plain pure white background. Same manga 2D style.
```

S03a — épaule fléchie à 90° (correctif)
```
Edit the attached image. Keep the exact same canvas size, framing, scale, and the same position of the head, torso, legs and sneakers, pixel for pixel. Change only the near arm: it is raised straight forward at shoulder height, horizontal, elbow straight, hand relaxed with fingers together, palm facing inward. Draw the armpit and the underside of the deltoid clearly, with the deltoid rounded over the top of the shoulder and the chest muscle stretching naturally into the arm. Same very dark navy starry night skin (#0b0f24) with fine white stars, same cel-shading, same clean ink lines, same thin glowing violet outline on the outer silhouette. Plain pure white background. Same manga 2D style.
```

S03b — bras levé à 170° (correctif)
```
Edit the attached image. Keep the exact same canvas size, framing, scale, and the same position of the head, torso, legs and sneakers, pixel for pixel. Change only the near arm: it is raised straight up above the head, slightly forward of vertical, elbow straight, hand relaxed with fingers together. Draw the armpit, the stretched latissimus along the side of the ribcage and the underside of the upper arm, with the deltoid rounded around the top of the shoulder. Same very dark navy starry night skin (#0b0f24) with fine white stars, same cel-shading, same clean ink lines, same thin glowing violet outline on the outer silhouette. Plain pure white background. Same manga 2D style.
```

S04 — jambe éloignée (face interne)
```
Edit the attached image into a single isolated body part on the same canvas. Keep the exact same canvas size and scale. Show only the far leg of this character (the right leg, on the side away from the viewer), in exactly the same place and pose as the visible near leg: from 40 pixels above the hip joint down to the sneaker, standing straight. Show its inner side: inner thigh, inner knee, inner calf and the inner side of the grey sneaker. Same length, same thickness and same muscle volume as the near leg. The top end is smoothly rounded with no outline. The short leg opening of the black shorts covers the top of the thigh like on the near leg. Same very dark navy starry night skin (#0b0f24) with fine white stars, same cel-shading, same clean ink lines. Everything else is plain pure white background. Same manga 2D style.
```

S05 — bras éloigné (face interne)
```
Edit the attached image into a single isolated body part on the same canvas. Keep the exact same canvas size and scale. Show only the far arm of this character (the right arm, on the side away from the viewer), in exactly the same place and pose as the visible near arm: from 40 pixels above the shoulder joint down to the fingertips, hanging relaxed. Show its inner side: inner upper arm, inner elbow, inner forearm and the palm side of the relaxed hand. Same length, same thickness and same muscle volume as the near arm. The top end is smoothly rounded with no outline. Same very dark navy starry night skin (#0b0f24) with fine white stars, same cel-shading, same clean ink lines. Everything else is plain pure white background. Same manga 2D style.
```
