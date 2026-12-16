// Génère la matrice anatomique (MD + CSV) depuis src/anatomy.js (source de vérité).
import fs from "fs";
import { BONES, COUNTS, SRC } from "../src/anatomy.js";
import { CONTROLS } from "../src/controls.js";
import { Rig } from "../src/rig.js";
import { VIEW } from "../src/view_garcon_profil.js";
const out = process.argv[2] || "docs";
const rig = new Rig(VIEW); const MAP2D = { pelvis: "pelvis", skull: "skull" };
for (const b of rig.bones) { const m = b.id.match(/^(scap|humerus|ulna|hand|femur|tibia|talus|toes)_(l|r)$/); if (m) MAP2D[{ scap: "scapula", humerus: "humerus", ulna: "ulna", hand: "hand", femur: "femur", tibia: "tibia", talus: "talus", toes: "toes" }[m[1]] + "_" + m[2]] = b.id; else if (b.vert) MAP2D[b.id] = b.id; }
MAP2D.clavicle_l = "scap_l"; MAP2D.clavicle_r = "scap_r"; MAP2D.radius_l = "ulna_l"; MAP2D.radius_r = "ulna_r";
const KIND = { root: "racine / orientation", anat: "articulation anatomique", aux: "contrôleur auxiliaire", def: "os de déformation", sec: "chaîne secondaire", sock: "point d'attache" };
const dof = (b) => Object.entries(b.dof).map(([k, r]) => `${k} ${r.min ?? ""}${r.min !== null && r.max !== null ? "–" : ""}${r.max ?? (r.min === null ? "?" : "")}${r.max !== null || r.min !== null ? "°" : ""} [${r.src}]`).join(" ; ") || "—";
for (const b of rig.bones) if (b.doigt) MAP2D[b.id] = b.id;   // 15 os de la main proche articulée (N.29)
const piv = (b) => { const k = MAP2D[b.id]; if (!k) return "—"; const h = rig.bones[rig.idx[k]].head; return `${h[0].toFixed(0)},${h[1].toFixed(0)}`; };
const st = (b) => MAP2D[b.id] ? "implémenté (prototype profil G) — non validé" : b.status;
// ÉTAT RÉEL par élément (Kenny, 15/12 17h53) : spécifié / implémenté / testé / validé visuellement / défauts connus.
// Règles tenues à la main ici, par os du prototype ; tout élément sans os dans le prototype est « spécifié seulement ».
// « base de travail » = validé par Kenny comme base du prototype, PAS définitivement.
const BT = "base de travail (Kenny, 15/12)";
const ETAT = [
  [/^pelvis$/, "oui", "oui", BT, "pli ventre / cuisse en flexion combinée hanche + lombaires (31 retournés cachés)"],
  [/^l\d$/, "oui", "oui", BT, "aucun pli dessiné des abdominaux ; 69 retournés à 60° ; rythme lombo-pelvien automatique non fait"],
  [/^t\d+$/, "oui", "oui", BT, "aucun relief dessiné du dos ; côtes et respiration non faites"],
  [/^c\d$/, "oui", "oui", BT, "cheveux de la nuque étirés avec la peau ; aucun pli dessiné"],
  [/^skull$/, "oui (flexion / extension)", "oui", BT, "rotation et inclinaison impossibles en profil ; menton un peu écrasé en flexion"],
  [/^femur_l$/, "oui", "oui", BT + " : hanche S10, S11, S13", "contours irréguliers au fessier ; transitions entre dessins ; adducteurs ; 119 retournés cachés en squat profond"],
  [/^tibia_l$/, "oui", "oui", "base fonctionnelle (Kenny, 15/12) : genou S08", "ligne de contact droite ; inversions résiduelles ; transition 75-90°"],
  [/^talus_l$/, "oui", "balayage seulement", "non", "chaussure cuite dans la texture du pied ; pas de dessin de cheville fléchie"],
  [/^toes_l$/, "en un seul bloc", "balayage seulement", "non", "orteils non séparés ; déroulement du pied approximatif"],
  [/^scap_l$/, "oui (un os pour scapula et clavicule)", "oui", BT + " : épaule S03a, S03b", "clavicule, thorax et descente du bras restants"],
  [/^humerus_l$/, "oui", "oui", BT, "étoiles non séparées à l'épaule"],
  [/^ulna_l$/, "oui (un os pour radius et ulna)", "oui", BT + " : coude S12", "pronation et supination impossibles en profil"],
  [/^((index|middle|ring|little)_(prox|mid|dist)|thumb_(mc|prox|dist))_l$/, "oui (N.29 : os, articulation, poids, texture et contrôleur propres ; représentation « tranche côté pouce » seulement)", "oui (tests/hand_check.mjs : flexions, longueurs, inversions, limites)", "non, en attente", "sans solveur de contact (les doigts fermés traversent la paume) ; proportions et épaisseurs non sourcées ; écartement, opposition et pronation hors du plan"],
  [/^hand_l$/, "oui (deux représentations : dos figée, tranche articulée)", "oui (N.29)", "non, en attente", "poignet : déviation (vue de dos) et flexion / extension (vue par la tranche, N.29) ; raccord avec l'avant-bras provisoire (pince géométrique, pas de dessin) ; la main de P00 vue de dos reste figée"],
  [/^(femur|tibia|talus|toes)_r$/, "oui (jambe éloignée S04, maillage et poids propres)", "oui (N.24)", "non, en attente", "aucun correctif dessiné (genou, hanche) ; chaussure cuite ; étoiles séparées en fichier mais non branchées"],
  [/^(scap|humerus|ulna|hand)_r$/, "oui (bras éloigné S05, maillage et poids propres)", "oui (N.24)", "non, en attente", "aucun correctif dessiné (épaule, coude) ; main figée paume visible"],
];
// (mettre à jour ETAT à chaque chantier : la synthèse du rapport cite ces totaux)
const etat = (b) => { const k = MAP2D[b.id]; const e = k && ETAT.find(([re]) => re.test(k)); return e ? e.slice(1) : ["non", "non", "non", "spécifié seulement"]; };
const regions = [...new Set(BONES.map((b) => b.region))];
let md = `# Matrice anatomique du rig (générée — ne pas modifier à la main)\n\nSource : \`rig/src/anatomy.js\` · générateur : \`rig/tools/gen_matrix.mjs\` · ${new Date().toISOString().slice(0, 10)}\n\n`;
md += `**Main proche, état au 16/12/2026 (N.42).** Les 15 os et leurs contrôleurs restent ceux de N.29 dans le moteur (représentation « tranche », REFUSÉE graphiquement par Kenny le 15/12). La nouvelle main (pièce continue S06e, vue de dos) n'existe que dans le banc indépendant \`rig/banc_main/\` : implémentée HORS moteur, testée sur PC, fonctionnement anatomique NON validé (audit du 16/12). Solution D (volume par phalange + faces dessinées) : orientation architecturale validée par Kenny le 16/12 ; MAJEUR expérimental en volume complet dans le banc (N.36), faces latérale et palmaire dessinées (planche S06m, 16/12 11h), corrigé en N.37 (profils d'épaisseur dessinés, ongle de côté, peau qui glisse), jointure pliée dessinée et pilotée par l'angle en N.38 (validé par Kenny le 16/12 comme preuve de faisabilité intermédiaire, pas comme rendu final). Main à plat pour les pompes : dessin S06f retouché (N.40), bras porteur validé par Kenny (N.41), DÉCOUPÉ dans un banc dédié \`dist/banc_main_plat.html\` (N.42 : six pièces, mêmes 15 os, neuf points d'appui, anti-pénétration, pompe testée sur 101 pas avec 0 px de glissement dans le banc), testé sur PC, fonctionnement non validé, rendu anatomique non validé ; autres doigts en demi-cylindre (N.35).\n\n`;
md += `**Défauts connus transversaux, inscrits le 16/12/2026 à la demande de Kenny (N.42) ; à traiter dans leurs modules, pas dans le module de la main.** 1. Pied : les chaussures flottent au-dessus du sol en position de pompe. 2. Pied et orteils : contacts avec le sol non résolus (pieds suspendus). 3. Avant-bras et main ÉLOIGNÉS : incomplets, ancienne représentation de la main, qui passe sous le sol en pompe. 4. Vêtements : superpositions résiduelles du short. 5. Rendu : variations d'intensité du halo violet entre les pièces. 6. Bras : légère différence de texture entre le haut du bras et l'avant-bras de S06f (acceptée par Kenny à ce stade). 7. Bras (constat N.42) : le bras dessiné est décalé de 30 à 40 px du rig, au niveau du coude, par rapport à la ligne coude → poignet de ses os ; en pompe le coude plie dans le plan du profil, l'avant-bras se couche jusqu'à 49,5°. 8. Main à plat (constat N.42) : doigts longs dessinés 13 à 32 % plus longs que les os à l'échelle de S06e.\n\n`;
md += `**Mise à jour N.43 (16/12/2026).** Point 3 (avant-bras et main éloignés) : traité DANS LE BANC seulement (main à plat éloignée S06g, bras résolu séparément, 9 appuis) ; inchangé dans le moteur. Point 8 (doigts trop longs) : diagnostiqué, l'écart vient des dessins S06f et S06g (doigts longs ×1,10 à ×1,24, phalange moyenne ×1,17 à ×1,38), pas des os ni de la perspective ; correction non appliquée, en attente de l'arbitrage de Kenny. Défauts ajoutés : 9. dessin S06g non validé, doigts de la main éloignée imparfaits à la racine quand ils se lèvent seuls ; 10. les deux mains presque superposées se lisent mal à taille réelle ; 11. dans le labo, en position haute, la main proche reste 4 px au-dessus du sol (bras tendu au maximum).\n\n`;
md += `**${COUNTS.total} éléments** : ${COUNTS.anat} articulations anatomiques, ${COUNTS.def} os de déformation, ${COUNTS.aux} contrôleurs auxiliaires, ${COUNTS.sec} os de chaînes secondaires (cheveux, short), ${COUNTS.sock} points d'attache, ${COUNTS.root} racines. Dont ${COUNTS.vertebrae} vertèbres présacrées, ${COUNTS.fingerPhalanges} phalanges de doigts, ${COUNTS.toePhalanges} phalanges d'orteils. **+ ${CONTROLS.length} familles de contrôleurs** (niveau 2, tableau en fin de document).\n\n`;
md += `Côtés : anatomiques réels (_l = gauche, _r = droit), quelle que soit la caméra. Dans la vue « profil gauche », le côté proche est le GAUCHE.\n\nAmplitudes : seulement des valeurs publiées. « ? » = non sourcé (aucune valeur inventée). Sources :\n${Object.entries(SRC).map(([k, v]) => `- **${k}** : ${v}`).join("\n")}\n\nColonnes complètes (23 champs de la directive §7) dans \`RIG_MATRICE_ANATOMIQUE.csv\`. Le tableau ci-dessous en garde l'essentiel.\n\n`;
{ const n = { impl: 0, test: 0, val: 0 }; for (const x of BONES) { const e = etat(x); if (e[0] !== "non") n.impl++; if (/^oui/.test(e[1])) n.test++; if (!/^non/.test(e[2])) n.val++; }
  md += `**État réel au ${new Date().toISOString().slice(0, 10)}** : ${COUNTS.total} éléments spécifiés ; ${n.impl} implémentés (au moins en partie) dans le prototype de profil ; ${n.test} testés ; ${n.val} validés comme base de travail par Kenny ; aucun validé définitivement. Un élément n'est pas opérationnel parce qu'il est spécifié.\n\n`; }
for (const r of regions) {
  md += `## ${r[0].toUpperCase() + r.slice(1)}\n\n| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | Spécifié | Implémenté | Testé | Validé visuellement | Défauts connus |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
  for (const b of BONES.filter((x) => x.region === r)) md += `| \`${b.id}\` | ${b.name} | ${KIND[b.kind]} | ${b.parent ?? "—"} | ${b.fn} | ${dof(b)} | ${piv(b)} | ${b.prio} / ${b.lod} | oui | ${etat(b).join(" | ")} |\n`;
  md += "\n";
}
md += `## Contrôleurs (niveau 2)\n\n| Contrôleur | Catégorie | Rôle | Dans le prototype |\n|---|---|---|---|\n${CONTROLS.map((c) => `| \`${c.id}\` | ${c.cat} | ${c.fn} | ${c.impl} |`).join("\n")}\n`;
fs.writeFileSync(`${out}/RIG_MATRICE_ANATOMIQUE.md`, md);
const cols = ["id", "nom anatomique", "région", "côté", "type", "parent", "enfants", "fonction", "position de repos (profil G)", "pivot (profil G)", "longueur de référence (fraction de H, Winter)", "degrés de liberté", "contraintes", "dépendances", "contrôleurs", "os de déformation associés", "sprites associés (profil G)", "maillages associés", "corrections nécessaires", "vues compatibles", "priorité", "niveau de détail", "état", "critères de validation"];
const q = (s) => `"${String(s ?? "").replace(/"/g, '""')}"`;
const sprite = (b) => { const k = MAP2D[b.id]; if (!k) return ""; return /humerus|ulna|hand|scap/.test(k) ? "arm (bras proche/éloigné)" : "body"; };
let csv = cols.map(q).join(";") + "\n";
for (const b of BONES) csv += [b.id, b.name, b.region, b.side, KIND[b.kind], b.parent, b.children.join(" "), b.fn, piv(b), piv(b), b.len ?? "", dof(b), "limites souples = amplitudes de référence ; dépassement signalé, pas corrigé", b.deps.join(" ; "), b.ctrls.join(" "), b.deform.join(" "), sprite(b), sprite(b) ? "grille 6 px, zones souples" : "", b.corr.join(" ; "), b.views, b.prio, b.lod, st(b), b.valid].map(q).join(";") + "\n";
fs.writeFileSync(`${out}/RIG_MATRICE_ANATOMIQUE.csv`, "﻿" + csv);
console.log("ok", BONES.length, "lignes");
