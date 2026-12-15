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
const piv = (b) => { const k = MAP2D[b.id]; if (!k) return "—"; const h = rig.bones[rig.idx[k]].head; return `${h[0].toFixed(0)},${h[1].toFixed(0)}`; };
const st = (b) => MAP2D[b.id] ? "implémenté (prototype profil G) — non validé" : b.status;
const regions = [...new Set(BONES.map((b) => b.region))];
let md = `# Matrice anatomique du rig (générée — ne pas modifier à la main)\n\nSource : \`rig/src/anatomy.js\` · générateur : \`rig/tools/gen_matrix.mjs\` · ${new Date().toISOString().slice(0, 10)}\n\n`;
md += `**${COUNTS.total} éléments** : ${COUNTS.anat} articulations anatomiques, ${COUNTS.def} os de déformation, ${COUNTS.aux} contrôleurs auxiliaires, ${COUNTS.sec} os de chaînes secondaires (cheveux, short), ${COUNTS.sock} points d'attache, ${COUNTS.root} racines. Dont ${COUNTS.vertebrae} vertèbres présacrées, ${COUNTS.fingerPhalanges} phalanges de doigts, ${COUNTS.toePhalanges} phalanges d'orteils. **+ ${CONTROLS.length} familles de contrôleurs** (niveau 2, tableau en fin de document).\n\n`;
md += `Côtés : anatomiques réels (_l = gauche, _r = droit), quelle que soit la caméra. Dans la vue « profil gauche », le côté proche est le GAUCHE.\n\nAmplitudes : seulement des valeurs publiées. « ? » = non sourcé (aucune valeur inventée). Sources :\n${Object.entries(SRC).map(([k, v]) => `- **${k}** : ${v}`).join("\n")}\n\nColonnes complètes (23 champs de la directive §7) dans \`RIG_MATRICE_ANATOMIQUE.csv\`. Le tableau ci-dessous en garde l'essentiel.\n\n`;
for (const r of regions) {
  md += `## ${r[0].toUpperCase() + r.slice(1)}\n\n| Identifiant | Nom anatomique | Type | Parent | Fonction | Degrés de liberté (amplitudes) | Pivot profil G (px) | Prio / LOD | État |\n|---|---|---|---|---|---|---|---|---|\n`;
  for (const b of BONES.filter((x) => x.region === r)) md += `| \`${b.id}\` | ${b.name} | ${KIND[b.kind]} | ${b.parent ?? "—"} | ${b.fn} | ${dof(b)} | ${piv(b)} | ${b.prio} / ${b.lod} | ${st(b)} |\n`;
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
