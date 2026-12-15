# Rig anatomique 2D — audit et architecture (Partie 75 A et C)

Version 0.1 du 15/12/2026. Directive maître « Anatomical Rigging & Animation System V2.0 » de Kenny (13/12). Ce document remplace, là où ils divergent, le brouillon `docs/Quest_Squelette_Specification.md` du matin (56 os, 3 vues).

Les noms de documents de la directive (§67) sont regroupés en 4 fichiers pour éviter les doublons :

| Fichier | Contient (noms de la directive) |
|---|---|
| `RIG_AUDIT_ET_ARCHITECTURE.md` (ce fichier) | PROJECT_STATE (audit), TECHNICAL_ARCHITECTURE, ANIMATION_PIPELINE, BONE_NAMING_CONVENTION, SKELETON_HIERARCHY (principes), GRAPHICAL_IDENTITY, DECISION_LOG |
| `RIG_MATRICE_ANATOMIQUE.md` + `.csv` | ANATOMICAL_MATRIX, SKELETON_HIERARCHY (détail), ANATOMICAL_CONSTRAINTS. **Générés depuis le code**, jamais édités à la main |
| `RIG_SPRITES.md` | ASSET_INVENTORY, MISSING_SPRITES, SPRITE_GENERATION_PROMPTS, cahier des charges graphique |
| `RIG_PLAN_ET_TESTS.md` | RIGGING_MASTER_PLAN, TEST_RESULTS, REGRESSION_TESTS, PERFORMANCE_REPORT, KNOWN_ISSUES, POSE_LIBRARY, EXERCISE_LIBRARY, NEXT_STEPS |

Le code est dans le dépôt `quest-app`, dossier `rig/` (branche `claude/project-thread-p6maqu`), avec une copie dans `prototypes/rig/` du dossier du projet.

---

## A. Audit du projet

### Architecture et technologie actuelles
- **App** : PWA en JavaScript pur, sans framework ni étape de compilation (`index.html`, `app.js` 93 Ko, `moteur.js`, `compte.js`), hors ligne par `sw.js`, hébergée sur GitHub Pages, comptes et classement sur Supabase (Francfort). Cible : le Samsung de Kenny, puis les téléphones en général.
- **Animations dans l'app aujourd'hui** : démos en fondu enchaîné de 3 ou 4 images WebP par exercice (pompe, squat, fente, charnière ; garçon et fille), plus un sprite de course. Aucun squelette dans l'app.
- **Prototype squelette précédent** (13/12) : Python hors ligne (numpy/scipy), rendu en GIF. Acquis validés par Kenny : partir de l'image validée, retirer les bras par ChatGPT, zones souples aux grosses articulations (hanche ±100 px, genou ±55, cheville ±22), pivot au sol, ombre recalculée. Défauts : bras d'un bloc, pas de doigts, rotule qui disparaît, jambe éloignée absente, pied rigide, rien d'utilisable dans l'app.

### Ressources graphiques disponibles (détail dans RIG_SPRITES.md)
- Âme garçon de profil : image maîtresse **P00** (1086 × 1448, regarde à gauche), **corps sans bras** redessiné par ChatGPT et recalé sur P00 (IoU 0,87), 24 pièces P01–P27 générées une à une (jugées « horribles » à l'assemblage, teintes et échelles incohérentes).
- 22 corps validés de face et de dos, 22 profils, feuilles 5 vues garçon et fille, images de démos.

### Fonctionnalités existantes, contraintes, limites, risques
| Sujet | Constat |
|---|---|
| Performance | Aucune mesure sur téléphone à ce jour. Le laboratoire affiche maintenant images/s et temps par étape. |
| Outils | Claude produit tout par code ; aucun éditeur d'animation graphique utilisable à la main par Claude. Images générées par ChatGPT via le Chrome de Kenny. |
| Limite structurelle | Un rig 2D ne peut pas inventer une face qu'aucune image ne montre (rotations hors du plan). |
| Risque n° 1 | Les zones cachées redessinées à part ne collent pas exactement au maître (mesuré : IoU 0,87, cheveux et pectoraux différents). |
| Risque n° 2 | Multiplicateur de production : 8 directions × 2 âmes × 11 corpulences. |
| Risque n° 3 | Moteur maison : c'est à nous de le maintenir. |

---

## C. Architecture recommandée

### Solution retenue : moteur maison « AAE » (JavaScript + WebGL2, sans dépendance)
Un moteur d'animation anatomique piloté par des **données** (squelette, contraintes, poses, clips) : tout se crée et se vérifie par code, ce qui correspond à la façon dont Claude produit. Il tient dans la PWA actuelle sans outil de compilation : environ 50 Ko de code pour tout le prototype.

### Alternatives étudiées
| Option | Points forts | Points bloquants pour Quest | Verdict |
|---|---|---|---|
| **Spine** (Esoteric) + runtime web | Référence du rig 2D : maillages, poids, IK, peaux | Licence : « chaque utilisateur des runtimes doit avoir sa propre licence Spine Editor » ([licence](https://raw.githubusercontent.com/EsotericSoftware/spine-runtimes/master/LICENSE)). Éditeur graphique à piloter à la main. Pas de couche anatomique (colonne à 24 vertèbres, rythme scapulo-huméral, centre de masse) | Écarté. Option plus tard : exporter nos données au format Spine si un animateur humain rejoint le projet |
| **Rive** | Machines à états, rendu web | Éditeur en ligne ; offre gratuite = exports avec écran de démarrage Rive, offre Cadet 17 $/siège/mois pour l'enlever ([tarifs](https://rive.app/docs/account-admin/pricing)). Même dépendance à un éditeur graphique | Écarté |
| **Live2D Cubism** | Excellent pour les visages | Pensé pour bustes et visages, pas pour le sport en corps entier ; contrat de publication payant au moment de la sortie, sauf « petites entreprises » non définies ([licence](https://www.live2d.com/en/sdk/license/)) | Écarté |
| **DragonBones** | Gratuit | Éditeur plus mis à jour à notre connaissance (non vérifié aujourd'hui) | Écarté |
| **PixiJS v8** (MIT) | Rendu 2D rapide, maillages | Moteur de rendu seulement : il n'apporte pas le rig | Possible plus tard à la place de notre `render.js`, si besoin |
| **3D** | — | Arrêtée définitivement par Kenny le 13/12 | Exclu |

### Justification
1. **Contrôle anatomique total** : la couche 1 (squelette logique) n'existe dans aucun outil du marché.
2. **Production par code** : tout peut être versionné, testé et régénéré.
3. **Aucune licence, aucune dépendance**, compatible avec l'app actuelle.
4. **Mesures possibles dès maintenant** : skinning 0,4 ms par image sur le processeur du serveur.

### Dépendances
WebGL2 (présent sur les Android récents), Canvas 2D, ES2020. Outils hors ligne : Python 3 + numpy/scipy/Pillow (préparation des textures), Node (tests, bundle), Playwright (captures).

### Limites
- Rotations hors du plan impossibles par simple rotation : il faut changer de sprite (stratégie directionnelle plus bas).
- Pas d'éditeur visuel pour l'instant (directive §48 : pas d'éditeur complet avant la validation du rig).
- Rendu de la silhouette en passe plein écran : coût à mesurer sur le Samsung.

### Coût technique relatif
Moyen au départ, puisqu'il faut écrire le moteur (c'est fait pour le noyau du prototype). Ensuite, faible par exercice : un exercice est un fichier de données.

### Capacité d'évolution
Format de données sérialisable et versionné ; identifiants anatomiques stables ; changer un sprite ne casse pas les animations (elles sont écrites en angles anatomiques, jamais en pixels).

---

## Architecture à 5 niveaux (directive §5)

| Niveau | Contenu | Fichier | État |
|---|---|---|---|
| 1. Squelette anatomique logique | 236 éléments : racines, bassin, 24 vertèbres, cage thoracique, ceintures, bras, 28 phalanges de doigts, jambes, rotules, pieds, 28 phalanges d'orteils, déformation musculaire, chaînes secondaires, points d'attache. Amplitudes sourcées | `src/anatomy.js` | Spécifié, vérifié par test (identifiants uniques, parents valides, aucun cycle) |
| 2. Squelette de contrôle | Racine, bassin, spline de colonne, cou et tête, épaules (rythme 2:1), IK mains et pieds, déroulé du pied, bras pendants, centre de masse. 25 familles de contrôleurs | `src/controls.js`, `src/rig.js` | Partiellement implémenté |
| 3. Squelette de déformation | Pour une vue : os 2D (bassin, 24 vertèbres, crâne, et pour chaque côté omoplate, humérus, avant-bras, main, fémur, tibia, talus, orteils : 42 os actifs), zones souples, skinning dual-complex | `src/rig.js`, `src/skin.js`, `src/view_*.js` | Implémenté pour le profil gauche |
| 4. Représentation graphique | Textures, maillages (grille de 6 px), couches et ordre de rendu, contour global, ombre | `src/character.js`, `src/render.js`, `assets/` | Implémenté (profil gauche, sprites provisoires) |
| 5. Données d'animation | Poses en angles anatomiques et contrôleurs, clés, courbes, contacts, clips paramétriques | `src/anim.js` | 5 clips et 12 poses de test, technique sportive non validée |

### Pipeline d'évaluation (ordre retenu, directive §53)
1. Lecture du clip (clés interpolées ou fonction procédurale).
2. Mélange des couches d'animation (une seule couche dans le prototype).
3. Contrôleurs → valeurs anatomiques (spline de colonne pondérée White & Panjabi, rythme scapulo-huméral 2:1).
4. FK du tronc (bassin, 24 vertèbres, crâne, omoplates).
5. Coordinations automatiques (bras pendants).
6. IK des membres (jambes, bras) : réécrit les valeurs **anatomiques**, donc FK et IK restent synchronisés, sans saut au changement de mode ; mélange progressif FK↔IK par poids.
7. FK des membres.
8. Contrôle des limites : tout dépassement d'amplitude est **signalé, jamais corrigé en silence** (§25 : l'expression artistique reste possible).
9. Centre de masse (masses de Winter/Dempster) et base d'appui.
10. Assistance au sol (option par clip).
11. Skinning dual-complex (processeur).
12. Couches graphiques dans l'ordre de rendu → silhouette assemblée (WebGL2).
13. Distance euclidienne à la silhouette (2 passes) → contour global (liseré, trait noir, halo violet), ombre au sol.
14. Composition finale.

Prévu ensuite : mouvements secondaires (cheveux, short) entre 9 et 11, corrections dépendantes des poses entre 10 et 11.

### Choix techniques clés
- **Zones souples + skinning dual-complex** : c'est l'équivalent plan du *dual quaternion skinning*. Il mélange des transformations rigides : un point d'une zone de pli tourne autour de l'articulation sans se rapprocher d'elle. Test : rayon conservé à 100,000 px, contre 70,71 px en skinning linéaire. C'est la généralisation de ce qui a marché au squat v2.
- **Maillage partagé entre couches** : les couches (tronc, cuisse, jambe, pied) partagent les mêmes sommets et les mêmes poids, donc aucune fissure possible entre elles. Elles ne servent qu'à l'ordre de rendu.
- **Contour violet global** (§35) : le contour cuit dans les sprites est retiré à la préparation (inondation du fond, puis érosion de 7 px). Il est régénéré sur la silhouette assemblée : plus de contour interne, plus de double ligne.
- **Étoiles** (§34) : approche 1 retenue pour l'instant, texture attachée à la peau. Les étoiles suivent la surface sans clignoter. Compromis : léger étirement dans les zones souples. L'approche 2 (champ d'étoiles séparé, masqué par la silhouette) sera testée en phase 6 pour les corps recolorés.

### Convention de nommage (§7, §54)
- Minuscules, anglais anatomique court, côté anatomique réel en suffixe `_l` / `_r` (`femur_l`, `index_mid_r`).
- Préfixes : `ctl_` contrôleur, `ik_` cible IK, `pole_` orientation, `def_` déformation musculaire, `aux_` auxiliaire, `sock_` point d'attache.
- Un os porte les degrés de liberté de son articulation **proximale** (`tibia_l` = genou gauche).
- Les identifiants sont **stables** : une animation les référence ; toute rupture passe par une migration documentée.

### Stratégie directionnelle : liste définitive des vues (§36-37)
Ce sont les 8 directions de la directive. Un même squelette logique et les mêmes données de mouvement servent partout ; seule la couche 4 change.

| Direction | Jeu de sprites | Remarque |
|---|---|---|
| Profil gauche | **propre** | Prototype actuel |
| Profil droit | miroir du profil gauche, **après contrôle visuel** | Ne pas retourner sans vérifier (§39). Si les cheveux ou la lumière posent problème : jeu propre |
| Face | propre | |
| Dos | propre | |
| 3/4 avant gauche | propre | Boxe (garde, jab, crochet) |
| 3/4 avant droit | miroir contrôlé | |
| 3/4 arrière gauche | propre | Course en jeu (déjà prévue de dos et de 3/4) |
| 3/4 arrière droit | miroir contrôlé | |

Donc **5 jeux propres par âme** (les 5 vues de la feuille de référence), plus 3 miroirs contrôlés.

**Ce qu'une caméra fixe de profil fait sans nouvelle vue** : tout ce qui reste dans le plan sagittal, y compris au sol (pompe, gainage, abdos, pont, burpee, chute en avant ou en arrière, coup de pied de face, squat, fente, course de profil).

**Ce qui demande un changement de direction en cours de mouvement** (échange de sprites, jamais une rotation plane) : demi-tours, vrilles, coup de pied retourné ou sauté avec rotation, esquives rotatives, chutes latérales.

**Ce qui demande des dessins clés en plus, dans chaque vue** : états de main (pronation, supination, main à plat, poing, prises), bras au-dessus de la tête (aisselle), torsions fortes du buste.

### Personnalisation (rappel de Kenny)
Calques séparés et recolorables, qui suivent le même squelette : yeux, sourcils, cheveux (mèches = chaînes secondaires), peau (teinte + étoiles), haut, bas, chaussures, accessoires (points d'attache `sock_`). La personnalisation ne touche jamais le squelette.

### Lisibilité sur fond sombre
Le contour global est réglable (épaisseur et couleur du halo). Le laboratoire permet de tester sur fond blanc, bleu nuit (#0b0f24, la couleur même de la peau) et noir.

---

## Journal des décisions (DECISION_LOG)

| Date | Décision | Raison | Statut |
|---|---|---|---|
| 13/12 | Démos = l'âme, coach abandonné ; un seul squelette pour démos, séance guidée, accueil, arène | Kenny | Validé |
| 13/12 | 3D définitivement arrêtée | Kenny | Validé |
| 15/12 | Moteur maison JS + WebGL2, sans dépendance | Voir C | **À valider par Kenny** |
| 15/12 | Zones souples + skinning dual-complex | Conservation du volume, continuité prouvée | Proposé, prototype fonctionnel |
| 15/12 | Contour violet régénéré globalement | Supprime les contours internes | Proposé, prototype fonctionnel |
| 15/12 | Zones cachées obtenues par **retouche du maître** (même toile, masque) et non par redessin complet | Redessin = dérive mesurée (IoU 0,87, cheveux et pecs différents) | **À valider par Kenny** |
| 15/12 | 5 jeux de vues propres + 3 miroirs contrôlés | Liste définitive demandée par Kenny | **À valider par Kenny** |
| 15/12 | Dépassement d'amplitude signalé, pas corrigé | Directive §25 | Appliqué |
