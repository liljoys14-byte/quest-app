/* Quest — Entraînement, lot 4, étape 4-B : INVENTAIRE DES DÉMONSTRATIONS EXISTANTES (23/12/2026, branche isolée).
 *
 * Fichier ÉCRIT PAR UN OUTIL (generer_inventaire.py) à partir de la lecture individuelle des 46 démonstrations : ne pas le modifier à la main.
 * Pour chaque exercice qui affiche aujourd'hui un fondu, il dit si les images montrent réellement CET exercice :
 *   exacte        : mêmes appuis, même posture, même trajectoire, rien d'essentiel ne manque ;
 *   approximative : même mouvement, mais un élément qui définit l'exercice n'est pas montré (charge, phase, départ) ou ne se lit pas ;
 *   incorrecte    : appuis, posture, côté ou mouvement différents : l'image induirait en erreur ;
 *   absente       : aucune image pour cet exercice (tous les autres exercices du catalogue).
 * Règle de la scène : seule une démonstration EXACTE est affichée. Dans tous les autres cas, l'âme du joueur est affichée (repli).
 * Statut : lecture de Claude, PROPOSÉE, à valider par Kenny après contre-audit. Aucune image n'est créée ni modifiée ici.
 * Ce fichier ne lit aucun stockage et n'importe aucun moteur. Les cotes (cadre, sol, stature) sont mesurées sur les images.
 */
(function (G) {
'use strict';
const VERSION = 1;
const AUDIT = Object.freeze({ date: '2026-12-23', lecteur: 'Claude', statut: 'proposé' });
const EXACTITUDES = Object.freeze(['exacte', 'approximative', 'incorrecte', 'absente']);
const geler = o => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.values(o).forEach(geler); Object.freeze(o); } return o; };
const JEUX = geler({
 "pompe": {
  "famille": "Pompe",
  "images": [
   "haut",
   "milieu",
   "bas"
  ],
  "cles": [
   0,
   0.5,
   1
  ],
  "posture": "horizontale",
  "montre": "pompe au sol, mains au sol, de profil",
  "dossier": {
   "g": "pompe_g",
   "f": "pompe_f"
  },
  "cadre": {
   "g": [
    900,
    450
   ],
   "f": [
    900,
    503
   ]
  },
  "sol": {
   "g": 0.9822,
   "f": 0.9841
  },
  "stature": {
   "g": 0.9733,
   "f": 0.97
  }
 },
 "squat": {
  "famille": "Squat",
  "images": [
   "haut",
   "milieu",
   "bas"
  ],
  "cles": [
   0,
   0.5,
   1
  ],
  "posture": "debout",
  "montre": "squat au poids du corps, bras tendus devant, de profil",
  "dossier": {
   "g": "squat_g",
   "f": "squat_f"
  },
  "cadre": {
   "g": [
    590,
    900
   ],
   "f": [
    586,
    900
   ]
  },
  "sol": {
   "g": 0.9889,
   "f": 0.9889
  },
  "stature": {
   "g": 0.9778,
   "f": 0.9789
  }
 },
 "fente": {
  "famille": "Fente",
  "images": [
   "haut",
   "q1",
   "q2",
   "bas"
  ],
  "cles": [
   0,
   0.3,
   0.8,
   1
  ],
  "posture": "debout",
  "montre": "fente sur place, jambes décalées, mains aux hanches, de profil",
  "dossier": {
   "g": "fente_g",
   "f": "fente_f"
  },
  "cadre": {
   "g": [
    587,
    900
   ],
   "f": [
    595,
    900
   ]
  },
  "sol": {
   "g": 0.9889,
   "f": 0.9878
  },
  "stature": {
   "g": 0.9778,
   "f": 0.9811
  }
 },
 "charniere": {
  "famille": "Charnière de hanche",
  "images": [
   "haut",
   "q1",
   "q2",
   "bas"
  ],
  "cles": [
   0,
   0.3,
   0.65,
   1
  ],
  "posture": "debout",
  "montre": "charnière de hanche sans charge, bras tombants, de profil",
  "dossier": {
   "g": "charniere_g",
   "f": "charniere_f"
  },
  "cadre": {
   "g": [
    495,
    900
   ],
   "f": [
    471,
    900
   ]
  },
  "sol": {
   "g": 0.9878,
   "f": 0.9878
  },
  "stature": {
   "g": 0.9756,
   "f": 0.9767
  }
 }
});
// identifiant de l'exercice : [jeu d'images, exactitude, raison]
const LECTURES = geler({
"1.1": [
"pompe",
"exacte",
"Mains au sol sous les épaules, corps droit, coudes vers l'arrière, poitrine près du sol en bas : conforme à la fiche"
],
"1.2": [
"pompe",
"incorrecte",
"Mains surélevées dans l'exercice, au sol dans l'image : appuis et inclinaison du corps différents"
],
"1.3": [
"pompe",
"incorrecte",
"Pieds surélevés dans l'exercice, au sol dans l'image : appuis et inclinaison du corps différents"
],
"1.5": [
"pompe",
"approximative",
"Même position et même trajectoire ; le décollage des mains, qui définit l'exercice, n'est pas montré"
],
"3.1": [
"pompe",
"incorrecte",
"Corps en V inversé, hanches hautes : posture différente de la planche montrée"
],
"5.2": [
"pompe",
"approximative",
"Même trajectoire ; les mains rapprochées en losange ne se lisent pas de profil"
],
"5.3": [
"pompe",
"incorrecte",
"Corps en V inversé, hanches hautes : posture différente de la planche montrée"
],
"19.1": [
"pompe",
"incorrecte",
"Mains dans des sangles, corps incliné : appuis différents"
],
"19.2": [
"pompe",
"incorrecte",
"Écarté bras en croix dans des sangles : autre mouvement"
],
"20.1": [
"pompe",
"approximative",
"Même pompe ; la poussée finale des omoplates, qui définit l'exercice, n'est pas montrée"
],
"20.2": [
"pompe",
"incorrecte",
"Bras tendus, seules les omoplates bougent : l'image montre une flexion des coudes"
],
"23.7": [
"pompe",
"incorrecte",
"Appui asymétrique, un bras tendu sur le côté : posture différente"
],
"8.2": [
"squat",
"incorrecte",
"Sur une jambe, l'autre tendue devant : l'image montre deux appuis"
],
"8.6": [
"squat",
"approximative",
"Même trajectoire des jambes et du buste ; charge non montrée et bras tendus devant au lieu de tenir la barre ou les haltères"
],
"8.7": [
"squat",
"approximative",
"Même trajectoire ; charge contre la poitrine non montrée, bras tendus devant"
],
"8.8": [
"squat",
"approximative",
"Même trajectoire ; barre devant le cou et coudes hauts non montrés"
],
"8.11": [
"squat",
"incorrecte",
"Dos contre le coussin incliné d'une machine : appuis et orientation du corps différents"
],
"8.12": [
"squat",
"approximative",
"Même squat ; la bande au-dessus des genoux et la poussée des genoux vers l'extérieur ne sont pas montrées"
],
"10.2": [
"squat",
"incorrecte",
"Pieds très écartés, pointes en dehors : l'image montre des pieds à largeur d'épaules et des genoux vers l'avant (lecture révisée, « approchée » le 22/12)"
],
"16.6": [
"squat",
"incorrecte",
"Même exercice que 10.2 : écart large des pieds contredit par l'image (lecture révisée, « approchée » le 22/12)"
],
"18.9": [
"squat",
"approximative",
"Même trajectoire ; charge contre la poitrine non montrée, bras tendus devant"
],
"18.10": [
"squat",
"approximative",
"Même trajectoire ; kettlebells aux épaules non montrés, bras tendus devant"
],
"19.11": [
"squat",
"approximative",
"Même squat, bras vers l'avant ; sangles non montrées"
],
"23.3": [
"squat",
"incorrecte",
"Sur une jambe, l'autre tenue derrière : l'image montre deux appuis"
],
"23.5": [
"squat",
"incorrecte",
"Sur une jambe, genou arrière vers le sol : l'image montre deux appuis"
],
"8.1": [
"fente",
"incorrecte",
"Pied arrière posé sur un banc : appui différent"
],
"8.5": [
"fente",
"approximative",
"Descente et remontée conformes (genou arrière vers le sol, buste droit) ; le départ pieds joints et le pas en avant de la fiche ne sont pas montrés : l'image part déjà jambes décalées. Cas limite, à arbitrer (lecture révisée, « exacte » le 22/12)"
],
"14.2": [
"fente",
"incorrecte",
"Montée sur une marche : autre mouvement"
],
"16.1": [
"fente",
"incorrecte",
"Pas sur le côté : l'image montre un pas vers l'avant"
],
"16.2": [
"fente",
"incorrecte",
"Déplacement latéral, une jambe tendue : autre mouvement"
],
"16.8": [
"fente",
"incorrecte",
"Pas sur le côté avec charge : l'image montre un pas vers l'avant"
],
"18.13": [
"fente",
"incorrecte",
"Montée sur une marche avec charges : autre mouvement"
],
"19.12": [
"fente",
"incorrecte",
"Pied arrière suspendu dans une sangle : appui différent"
],
"23.2": [
"fente",
"incorrecte",
"Montée sur une marche, charge au-dessus de la tête : autre mouvement"
],
"23.4": [
"fente",
"incorrecte",
"Montée latérale sur une marche : autre mouvement"
],
"2.9": [
"charniere",
"approximative",
"Même bascule du buste, dos plat ; barre non montrée, genoux moins fléchis que dans un soulevé de terre, départ du sol non montré"
],
"2.15": [
"charniere",
"incorrecte",
"Sur un banc incliné, pieds calés, mains derrière la tête : appuis différents"
],
"9.1": [
"charniere",
"approximative",
"Même mouvement, jambes presque tendues ; la charge tenue devant les cuisses n'est pas montrée. La plus proche des démonstrations de cette famille"
],
"9.2": [
"charniere",
"incorrecte",
"À genoux, pieds bloqués : posture différente"
],
"13.1": [
"charniere",
"approximative",
"Même bascule du buste ; barre sur le haut du dos non montrée, bras tombants au lieu de tenir la barre"
],
"13.2": [
"charniere",
"incorrecte",
"Sur un banc incliné, pieds calés, mains derrière la tête : appuis différents"
],
"16.7": [
"charniere",
"incorrecte",
"Pieds très écartés, pointes en dehors : écart contredit par l'image (lecture révisée, « approchée » le 22/12)"
],
"18.1": [
"charniere",
"approximative",
"Même bascule du buste ; kettlebell non montré, genoux un peu moins fléchis"
],
"18.11": [
"charniere",
"approximative",
"Même mouvement, jambes presque tendues ; kettlebells non montrés"
],
"18.12": [
"charniere",
"incorrecte",
"Pieds très écartés : écart contredit par l'image (lecture révisée, « approchée » le 22/12)"
],
"23.1": [
"charniere",
"incorrecte",
"Sur une jambe, l'autre en balancier : l'image montre deux appuis"
]
});
const ABSENTE = Object.freeze({ id: null, exactitude: 'absente', jeu: null, raison: 'aucune image pour cet exercice' });
function pour(id) { const l = typeof id === 'string' && Object.prototype.hasOwnProperty.call(LECTURES, id) ? LECTURES[id] : null;
  return l ? Object.freeze({ id, exactitude: l[1], jeu: l[0], raison: l[2] }) : Object.freeze(Object.assign({}, ABSENTE, { id: typeof id === 'string' ? id : null })); }
function jeu(nom) { return typeof nom === 'string' && Object.prototype.hasOwnProperty.call(JEUX, nom) ? JEUX[nom] : null; }
function affichable(id) { return pour(id).exactitude === 'exacte'; }
function inventaire() { return Object.keys(LECTURES).map(pour); }
G.QuestDemonstrations = Object.freeze({ VERSION, AUDIT, EXACTITUDES, pour, jeu, affichable, inventaire });
})(typeof window !== 'undefined' ? window : globalThis);
