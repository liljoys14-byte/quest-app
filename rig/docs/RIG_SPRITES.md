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

## Sprites manquants (MISSING_SPRITES)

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
