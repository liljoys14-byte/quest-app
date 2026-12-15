# Rig anatomique 2D — plan, tests, problèmes connus, suite (Partie 75 F et G)

Version 0.1 du 15/12/2026.

## G. Première réalisation : ce qui existe réellement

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

## Problèmes connus (KNOWN_ISSUES)
1. Le corps sans bras est un redessin et non une retouche du maître : cheveux et pectoraux différents de P00. Remplacé par S02.
2. Membres éloignés provisoires (copies assombries du côté proche), en attendant S04 et S05.
3. Main figée en position relâchée. La pompe a donc une main fausse : il faut S06 (main à plat).
4. Épaule au-delà de 60° : en attente de S03a et S03b.
5. Cheveux rigides : les chaînes secondaires sont spécifiées, pas encore animées.
6. Course : les courbes sont des ordres de grandeur, non sourcés. Squat, charnière et coup de pied : technique sportive non validée (§62).
7. Squat : cheville à 28° pour une référence AAOS à 20° (mesure active sans charge). C'est signalé ; il faut une source en charge.
8. La base d'appui ne compte pas encore les mains (pompe).
9. Aucune mesure sur téléphone.

## F. Plan de développement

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

## Décisions attendues de Kenny (une à la fois)
1. **Lancer la production des 5 sprites du prototype (S02 à S05)** par retouche de P00 dans ChatGPT, d'après le cahier des charges de RIG_SPRITES.md.
2. Valider l'architecture (moteur maison) et la liste des vues (5 jeux propres + 3 miroirs).
3. 22 corps : déformation par curseurs ou jeux de sprites propres (T-92).

## Reprise (protocole §69)
Lire ce fichier, puis RIG_AUDIT_ET_ARCHITECTURE.md. Lancer `node rig/tests/unit.mjs`, puis ouvrir `rig/lab.html` (avec un serveur local) et comparer avec la planche de captures.
