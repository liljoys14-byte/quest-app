// CONTRÔLE GÉNÉRIQUE DES CORRECTIFS (Kenny, 15/12 12h03, points 1 et 4). Aucun cas propre à une articulation : chaque correctif
// est vérifié avec les critères de SA déclaration (src/correctives.js, champ « validation »).
//  A. par correctif, SEUL, balayage de son pilote par pas de 1° (plusieurs poses de base) :
//     retournés ajoutés, déplacement max, saut par degré, localité (aucun sommet déplacé hors de sa région), influence nulle
//     hors de ses angles d'activation ;
//  B. par animation (60 images), tous correctifs actifs : jamais plus de triangles retournés qu'à correctifs coupés ;
//  C. non-régression de la COURSE : 0 triangle retourné sur toutes les images (régression du 15/12 : 18, causée par un
//     « relief » du genou qui débordait sur toute la cuisse et la jambe).
// Usage : node tests/correctives_check.mjs   → code de sortie 1 si un critère échoue ; résultats dans tests/correctives_check.json
import fs from "fs"; import zlib from "zlib"; import path from "path"; import { fileURLToPath } from "url";
import { VIEW } from "../src/view_garcon_profil.js";
import { Rig, neutralPose } from "../src/rig.js";
import { buildCharacter } from "../src/character.js";
import { setParam, CLIPS, evalClip } from "../src/anim.js";
import { CORRECTIVES, curve } from "../src/correctives.js";
const here = path.dirname(fileURLToPath(import.meta.url));
const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(`${here}/fixtures/alpha_${k}.bin.gz`)));
const corr = {}; for (const [k, c] of Object.entries(VIEW.correctives)) if (c.json) corr[k] = JSON.parse(fs.readFileSync(`${here}/../${c.json}`));
const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, { alpha: { body: al("body"), arm: al("arm") }, correctives: corr });
const area = (P, a, b, c) => (P[2 * b] - P[2 * a]) * (P[2 * c + 1] - P[2 * a + 1]) - (P[2 * c] - P[2 * a]) * (P[2 * b + 1] - P[2 * a + 1]);
const flips = () => { let n = 0; for (const l of ch.layers) { if (l.provisional) continue; const m = l.mesh, I = l.idx; for (let i = 0; i < I.length; i += 3) { const r = area(m.rest, I[i], I[i + 1], I[i + 2]); if (r && area(m.out, I[i], I[i + 1], I[i + 2]) / r < 0) n++; } } return n; };
const only = (id) => { for (const c of ch.corr.list) c.off = c.missing || (id !== "*" && c.def.id !== id); };
const meshes = Object.values(ch.meshes), snap = () => meshes.map((m) => m.out.slice());
const out = { correctifs: {}, animations: {} }; let fail = 0; const bad = (msg) => { console.log("ÉCHEC  " + msg); fail++; };
// A
for (const def of CORRECTIVES) { const mine = ch.corr.list.filter((c) => c.def.id === def.id && !c.missing); if (!mine.length) { console.log(`--     ${def.nom} : non chargé`); continue; }
  const V = def.validation, S = V.balayage, R = { retournes_ajoutes: 0, deplacement_max_px: 0, saut_max_px_par_deg: 0, hors_region: 0, actif_hors_angles: 0, sommets_deplaces_max: 0 };
  // région déclarée : sommets où le correctif a le droit d'agir
  const region = new Map(); for (const c of mine) { const s = region.get(c.m) || new Uint8Array(c.m.nv); if (c.cand) for (const v of c.cand) s[v] = 1; else for (let v = 0; v < c.m.nv; v++) if (c.mask[v] > 0) s[v] = 1; region.set(c.m, s); }
  for (const base of S.bases) { let prev = null;
    for (let a = S.de; a <= S.a; a++) { const p = neutralPose(); for (const [k, v] of Object.entries(base)) setParam(p, k, v); setParam(p, S.param, a);
      only("-"); rig.solve(p); ch.skinAll(); const f0 = flips(), o0 = snap(); only(def.id); ch.skinAll(); const f1 = flips();
      R.retournes_ajoutes = Math.max(R.retournes_ajoutes, f1 - f0); const d = meshes.map((m, i) => { const D = new Float32Array(m.out.length); for (let q = 0; q < D.length; q++) D[q] = m.out[q] - o0[i][q]; return D; });
      let moved = 0; meshes.forEach((m, i) => { const rg = region.get(m); for (let v = 0; v < m.nv; v++) { const h = Math.hypot(d[i][2 * v], d[i][2 * v + 1]); if (h > R.deplacement_max_px) R.deplacement_max_px = h; if (h > 0.5) { moved++; if (!rg || !rg[v]) R.hors_region++; }
        if (prev) { const j = Math.hypot(d[i][2 * v] - prev[i][2 * v], d[i][2 * v + 1] - prev[i][2 * v + 1]); if (j > R.saut_max_px_par_deg) R.saut_max_px_par_deg = j; } } });
      R.sommets_deplaces_max = Math.max(R.sommets_deplaces_max, moved);
      const st = Object.entries(ch.corr.stats).filter(([k]) => k.startsWith(def.nom)).map(([, v]) => v); if (st.length && curve(def.courbe, st[0].angle) <= 0 && moved) R.actif_hors_angles++;
      prev = d; } }
  for (const k of ["deplacement_max_px", "saut_max_px_par_deg"]) R[k] = +R[k].toFixed(2); out.correctifs[def.id] = R;
  const ok = R.retournes_ajoutes <= V.retournes_ajoutes_max && R.deplacement_max_px <= V.deplacement_max_px && R.saut_max_px_par_deg <= V.saut_max_px_par_deg && !R.hors_region && !R.actif_hors_angles;
  console.log(`${ok ? "OK    " : "ÉCHEC "} ${def.nom.padEnd(46)} retournés ajoutés ${R.retournes_ajoutes} (max ${V.retournes_ajoutes_max}) · déplacement ${R.deplacement_max_px} px (max ${V.deplacement_max_px}) · saut ${R.saut_max_px_par_deg} px/° (max ${V.saut_max_px_par_deg}) · hors région ${R.hors_region} · actif hors angles ${R.actif_hors_angles} · sommets ${R.sommets_deplaces_max}`); if (!ok) fail++; }
// B et C
for (const [k, c] of Object.entries(CLIPS)) { let worse = 0, m0 = 0, m1 = 0; for (let i = 0; i < 60; i++) { evalClip(c, (i / 60) * c.dur, rig); only("-"); ch.skinAll(); const f0 = flips(); only("*"); ch.skinAll(); const f1 = flips(); m0 = Math.max(m0, f0); m1 = Math.max(m1, f1); worse = Math.max(worse, f1 - f0); }
  out.animations[k] = { retournes_max_sans: m0, retournes_max_avec: m1, pire_ajout_sur_une_image: worse }; const ok = worse <= 0 && (k !== "run" || m1 === 0);
  console.log(`${ok ? "OK    " : "ÉCHEC "} animation ${k.padEnd(6)} retournés max sans correctifs ${m0} → avec ${m1} ; pire ajout sur une image ${worse}${k === "run" ? " ; course : 0 exigé" : ""}`); if (!ok) fail++; }
only("*"); fs.writeFileSync(`${here}/correctives_check.json`, JSON.stringify(out, null, 1));
console.log(fail ? `${fail} critère(s) en échec` : "Tous les correctifs respectent leurs critères"); process.exit(fail ? 1 : 0);
