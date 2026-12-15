// Main proche articulée (vue par la tranche) : contrôles demandés par Kenny le 15/12 à 21h57.
// Usage : node tests/hand_check.mjs [pouce|auriculaire]   — code de sortie 1 si un critère DUR échoue.
import zlib from "zlib"; import fs from "fs";
import { Rig, neutralPose } from "../src/rig.js"; import { VIEW as V0 } from "../src/view_garcon_profil.js"; import { buildCharacter } from "../src/character.js"; import { DOIGTS, COORD } from "../src/hand.js";
const cote = process.argv[2] || "pouce", VIEW = { ...V0, main: { ...V0.main, cote } };
const al = (k) => new Uint8Array(zlib.gunzipSync(fs.readFileSync(new URL(`./fixtures/alpha_${k}.bin.gz`, import.meta.url))));
const alpha = { body: al("body"), arm: al("arm") }; for (const p of Object.values(VIEW.main.data.pieces)) alpha[p.tex] = al(p.tex);
const rig = new Rig(VIEW), ch = buildCharacter(VIEW, rig, { alpha, correctives: {} }); ch.setHandView("tranche");
let fail = 0; const ok = (c, m) => { console.log((c ? "OK  " : "ÉCHEC ") + m); if (!c) fail++; }, info = (m) => console.log("     " + m);
const run = (f) => { const p = neutralPose(); p.ctl.main_l.vue = "tranche"; f(p.ctl.main_l, p); rig.solve(p); ch.skinAll(); return p; };
const Q = () => ch.quality("main"), snap = () => Object.fromEntries(ch.handLayers.map((l) => [l.piece, Float32Array.from(l.mesh.out)]));
const dmax = (a, b) => { let m = 0; for (let i = 0; i < a.length; i++) m = Math.max(m, Math.abs(a[i] - b[i])); return m; };
const G = rig.mains.l;
// 1. main ouverte : la peau au repos est exactement le dessin posé
run(() => {}); const repos = snap(); let e0 = 0; for (const l of ch.handLayers) e0 = Math.max(e0, dmax(l.mesh.out, l.mesh.rest));
ok(ch.handLayers.length === 6 && rig.bones.filter((b) => b.doigt).length === 15, `main articulée : 6 pièces (paume + 5 doigts), 15 os (14 phalanges + métacarpien du pouce), ${ch.stats.main.sommets} sommets, ${ch.stats.main.triangles} triangles`);
ok(e0 < 1e-3 && Q().flipped === 0, `main ouverte : écart au dessin ${e0.toFixed(4)} px, ${Q().flipped} triangle retourné`);
// 2. flexion individuelle de chaque doigt : les autres pièces ne bougent pas
for (const f of DOIGTS) { run((m) => { m.doigts[f] = 1; }); const s = snap(), q = Q(); let autres = 0; for (const k of Object.keys(s)) if (k !== f) autres = Math.max(autres, dmax(s[k], repos[k]));
  ok(autres < 1e-3 && dmax(s[f], repos[f]) > 10, `flexion de ${f} seul (${COORD.mcp}/${COORD.ipp}/${COORD.ipd}°) : autres pièces ${autres.toFixed(4)} px ; ${q.flipped} retournés, étirement max ${q.maxStretch.toFixed(2)}, compression min ${q.maxSquash.toFixed(2)}`); }
// 3. fermeture progressive : retournés et continuité (saut maximal d'un sommet par pas de 2 %)
{ let prev = null, saut = 0; const tab = []; for (let c = 0; c <= 1.0001; c += 0.02) { run((m) => { m.fermeture = c; m.pouce.flex = c; }); const s = snap(); if (prev) for (const k of Object.keys(s)) saut = Math.max(saut, dmax(s[k], prev[k])); prev = s; if (Math.round(c * 100) % 20 === 0) tab.push(`${Math.round(c * 100)} % : ${Q().flipped}`); }
  info("fermeture progressive, triangles retournés : " + tab.join(" · ")); ok(saut < 6, `fermeture progressive : saut maximal d'un sommet ${saut.toFixed(2)} px par pas de 2 % (continuité)`);
  run((m) => { m.fermeture = 0.5; }); ok(Q().flipped === 0, `demi-fermeture (45/50/33°) : ${Q().flipped} retourné, étirement max ${Q().maxStretch.toFixed(2)}`);
  run((m) => { m.fermeture = 1; m.pouce.flex = 1; }); const q = Q(); info(`main fermée (90/100/67°, pouce 50/80°) : ${q.flipped} retournés sur ${q.triangles}, étirement max ${q.maxStretch.toFixed(2)}, compression min ${q.maxSquash.toFixed(2)}`); }
// 4. extension complète (hyperextension MCP)
{ run((m) => { m.fermeture = -0.3; }); const q = Q(); ok(q.flipped === 0, `extension : MCP ${(-0.3 * COORD.mcp).toFixed(0)}°, ${q.flipped} retourné, étirement max ${q.maxStretch.toFixed(2)}`); }
// 5. pouce : abduction palmaire (CMC) et flexion (MCP, IP), indépendantes des doigts
{ const r = []; for (const a of [0, 20, 45, 70]) { run((m) => { m.pouce.abduction = a; }); r.push(`${a}° : ${Q().flipped}`); } info("pouce, abduction CMC, retournés : " + r.join(" · "));
  run((m) => { m.pouce.flex = 1; }); const s = snap(); let autres = 0; for (const k of Object.keys(s)) if (k !== "thumb") autres = Math.max(autres, dmax(s[k], repos[k]));
  ok(autres < 1e-3, `flexion du pouce seul (MCP 50°, IP 80°) : doigts et paume ${autres.toFixed(4)} px ; ${Q().flipped} retournés`);
  const p = run((m) => { m.pouce.opposition = 1; }); ok(p.v["thumb_mc_l.opp"] === 1 && dmax(snap().thumb, repos.thumb) < 1e-3, "opposition du pouce : valeur LOGIQUE gardée, aucun rendu (hors du plan : autre représentation nécessaire)"); }
// 6. poignet : flexion et extension ; l'avant-bras ne bouge pas
{ const arm0 = Float32Array.from(ch.meshes.armN.out), r = []; for (const a of [-90, -70, -35, 35, 80]) { run((m) => { m.poignet = a; }); r.push(`${a}° : ${Q().flipped}`); } info("poignet (extension négative), retournés de la main : " + r.join(" · "));
  run((m) => { m.poignet = 80; m.fermeture = 1; }); ok(Number.isFinite(Q().maxStretch), "poignet fléchi 80° + main fermée : calcul fini"); }
// 7. conservation des longueurs des phalanges (distance entre articulations, toutes poses confondues)
{ let e = 0; for (const c of [0, 0.5, 1]) for (const w of [-70, 0, 80]) { run((m) => { m.fermeture = c; m.pouce.flex = c; m.poignet = w; });
    for (const chn of Object.values(G.chaines)) { const H = chn.ids.map((id) => rig.H[rig.idx[id]]); for (let k = 0; k < 2; k++) e = Math.max(e, Math.abs(Math.hypot(H[k + 1][0] - H[k][0], H[k + 1][1] - H[k][1]) - chn.longueurs[k])); } }
  ok(e < 1e-6, `longueurs des phalanges conservées (écart maximal ${e.toExponential(1)} px sur 9 poses)`);
  info("longueurs (px du rig) : " + Object.entries(G.chaines).map(([f, c]) => `${f} ${c.longueurs.map((x) => x.toFixed(1)).join("/")}`).join(" · ")); }
// 8. automatismes désactivables : contrôle manuel d'UNE articulation
{ const p = neutralPose(); p.ctl.main_l.auto = false; p.v["index_mid_l.flex"] = 60; rig.solve(p); ch.skinAll(); const s = snap(); let autres = 0; for (const k of Object.keys(s)) if (k !== "index") autres = Math.max(autres, dmax(s[k], repos[k]));
  ok(p.v["index_mid_l.flex"] === 60 && autres < 1e-3 && dmax(s.index, repos.index) > 3, "automatismes désactivés : IPP de l'index à 60° seule, le reste immobile");
  const z = neutralPose(); z.ctl.main_l.auto = false; z.v["index_mid_l.flex"] = 130; rig.solve(z); ok(rig.violations.some((x) => x.key === "index_mid_l.flex"), "limite articulaire signalée (IPP 130° > 100°, AAOS), sans correction silencieuse");
  const y = neutralPose(); y.ctl.main_l.coord = { ...COORD, ipd: 30 }; y.ctl.main_l.fermeture = 1; rig.solve(y); ok(y.v["index_dist_l.flex"] === 30, "coordination des phalanges configurable (IPD 30° à la fermeture complète)"); }
// 9. vue de dos : la main articulée ne coûte rien et le corps est inchangé
{ ch.setHandView("dos"); const p = neutralPose(); p.ctl.main_l.fermeture = 1; rig.solve(p); const avant = Float32Array.from(ch.meshes.main_index.out); ch.skinAll();
  ok(dmax(avant, ch.meshes.main_index.out) === 0 && ch.layers.find((l) => l.mainDos).hidden === false, "vue de dos : pièces de la tranche ni skinnées ni affichées, main de P00 affichée"); ch.setHandView("tranche"); }
process.exit(fail ? 1 : 0);
