/* AAE — CORRECTIFS DE FLEXION PROFONDE (architecture hybride validée par Kenny, 15/12 10h57).
 * Chaque correctif est piloté par un ou plusieurs angles anatomiques, avec une courbe d'influence continue
 * (smoothstep entre deux angles) : aucun changement brusque de silhouette. Les correctifs s'appliquent APRÈS
 * le skinning (sur les positions déformées), dans l'ordre de la liste.
 * Types :
 *  - "contact" : compression des chairs au pli. Au-delà d'un angle, les surfaces intérieures du segment
 *    parent et du segment enfant se rencontrent sur le plan BISSECTEUR de l'articulation ; les sommets qui le
 *    traversent y sont ramenés avec une marge douce (la chair s'aplatit au contact au lieu de se traverser :
 *    plus d'intersection, plus de double contour, pas de trou). Le volume perdu est mesuré (pas compensé ici).
 *  - "delta" + texture : correctif de forme et de texture issu d'une ressource dessinée (S03a, S03b, S08).
 * Hypothèses, unités : angles en degrés (rotation relative enfant/parent), distances en px de P00.
 * Limite : le plan bissecteur suppose deux segments à peu près rectilignes près du pli. */
const sstep = (v) => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v); };
// courbe d'influence par morceaux [[angle, valeur], ...], interpolation smoothstep entre points (continue, C1)
export function curve(pts, x) { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return va + (vb - va) * sstep((x - a) / (b - a)); } return pts[pts.length - 1][1]; }
/* SCHÉMA COMMUN (Kenny, 15/12 12h03, point 4). Chaque correctif est une DÉCLARATION ; le code d'application ne
 * contient aucune logique propre à une articulation. Champs :
 *  id, nom        : identifiant stable et libellé (statistiques, labo, tests)
 *  region         : { maillage, cote, couches, masque } — où le correctif agit. masque = { type: "os", os: [...] } (poids des os
 *                   au repos), { type: "donnees" } (masque par sommet livré avec la ressource : région autour de l'articulation,
 *                   zone retouchée…) ou { type: "rayon", k } (contact : k × le plus court des deux segments)
 *  pilote         : { type: "absolu", os } (angle de l'os) ou { type: "relatif", os: [enfant, parent] } (flexion de l'articulation)
 *  courbe         : [[angle°, influence], ...] continue (smoothstep par morceaux) ; les angles d'activation sont ses extrémités
 *  geometrie      : { type: "delta", data, repereOs, courbe } (déplacement par sommet issu d'une ressource ; courbe propre facultative,
 *                   sinon celle du correctif) | { type: "contact", parent,
 *                   enfant, bout, marge } (compression sur le plan bissecteur) | null
 *  texture        : { data, tex, etoiles: { base, tex } } | null — uv2 dans la ressource ; « etoiles » = variante sans étoiles de la
 *                   ressource + champ d'étoiles de la texture de base, qui reste attaché à la peau
 *  occlusion      : { couches, decoupe } couches qui reçoivent la texture ; decoupe = la silhouette dessinée réduit la couverture du
 *                   maillage dans la région ; (l'ordre de superposition par pose est SPÉCIFIÉ, pas encore implémenté)
 *  depend         : [id, ...] le correctif est ignoré si l'un de ces correctifs n'a pas pu être chargé
 *  validation     : balayage de contrôle (paramètre, bornes, poses de base) et critères vérifiés par tests/correctives_check.mjs
 *                   (retournés ajoutés, saut par degré, déplacement max, localité, influence nulle hors des angles d'activation)
 * Les noms d'os avec « * » sont déclinés par côté (_l, _r). */
const V0 = { retournes_ajoutes_max: 0, saut_max_px_par_deg: 2.5, deplacement_max_px: 14 };
const SW = { hanche: { param: "femur_l.flex", de: -30, a: 140, bases: [{}, { "tibia_l.flex": 90 }, { "pelvis.tilt": 10 }, { "spine.lumbar": 20 }] }, epaule: { param: "arm_l.elev", de: 0, a: 180, bases: [{}] }, genou: { param: "tibia_l.flex", de: 0, a: 150, bases: [{}, { "femur_l.flex": 90 }, { "femur_l.flex": 45, "talus_l.flex": 20 }] }, coude: { param: "ulna_l.flex", de: 0, a: 150, bases: [{}, { "arm_l.elev": 90 }] } };
export const CORRECTIVES = [
  { id: "epaule_S03a", domaine: "anatomie", nom: "épaule S03a (deltoïde, aisselle)", region: { maillage: "armN", masque: { type: "donnees" } }, pilote: { type: "absolu", os: "humerus_l" },
    courbe: [[45, 0], [75, 1], [110, 1], [160, 0]], geometrie: { type: "delta", data: "corr_S03a", repereOs: "humerus_l" }, texture: { data: "corr_S03a", tex: "corr_S03a", dessineAvec: ["bas_short_noir_base"] }, occlusion: null, depend: [],
    validation: { balayage: SW.epaule, ...V0, retournes_ajoutes_max: 6, deplacement_max_px: 20 } },   // refait en LOCAL le 15/12 (région 90-150 px) : 41 → 6 retournés ajoutés ; plafond de non-aggravation
  // genou : ressource S08, correctif LOCAL (région de 80 à 150 px autour de l'articulation, modèle rigide local, voir tools/fit_local_corrective.py)
  { id: "genou_S08", domaine: "anatomie", nom: "genou S08 (rotule, creux poplité, mollet/cuisse)", region: { maillage: "bodyN", masque: { type: "donnees" } }, pilote: { type: "relatif", os: ["tibia_l", "femur_l"] },
    courbe: [[70, 0], [115, 1], [165, 1]], geometrie: { type: "delta", data: "corr_S08", repereOs: "tibia_l" }, texture: { data: "corr_S08", tex: "corr_S08", etoiles: { base: "stars_body_nu", tex: "corr_S08_ns" }, dessineAvec: ["bas_short_noir_base"] },
    occlusion: { couches: ["jambe proche", "cuisse proche"] }, depend: [], validation: { balayage: SW.genou, ...V0 } },
  { id: "tronc_S03a", domaine: "anatomie", nom: "tronc S03a (aisselle, pectoral)", region: { maillage: "bodyN", masque: { type: "donnees" } }, pilote: { type: "absolu", os: "humerus_l" },
    courbe: [[45, 0], [75, 1], [110, 1], [160, 0]], geometrie: null, texture: { data: "corr_S03a_tronc", tex: "corr_S03a", dessineAvec: ["bas_short_noir_base"] }, occlusion: { couches: ["tronc et tête"] }, depend: ["epaule_S03a"], validation: { balayage: SW.epaule, ...V0 } },
  { id: "tronc_S03b", domaine: "anatomie", nom: "tronc S03b (aisselle, grand dorsal)", region: { maillage: "bodyN", masque: { type: "donnees" } }, pilote: { type: "absolu", os: "humerus_l" },
    courbe: [[110, 0], [160, 1], [185, 1]], geometrie: null, texture: { data: "corr_S03b_tronc", tex: "corr_S03b", dessineAvec: ["bas_short_noir_base"] }, occlusion: { couches: ["tronc et tête"] }, depend: ["epaule_S03b"], validation: { balayage: SW.epaule, ...V0 } },
  { id: "epaule_S03b", domaine: "anatomie", nom: "épaule S03b (bras levé, grand dorsal)", region: { maillage: "armN", masque: { type: "donnees" } }, pilote: { type: "absolu", os: "humerus_l" },
    courbe: [[110, 0], [160, 1], [185, 1]], geometrie: { type: "delta", data: "corr_S03b", repereOs: "humerus_l" }, texture: { data: "corr_S03b", tex: "corr_S03b", dessineAvec: ["bas_short_noir_base"] }, occlusion: null, depend: [],
    validation: { balayage: SW.epaule, ...V0, retournes_ajoutes_max: 6, deplacement_max_px: 20 } },   // refait en LOCAL le 15/12 : 58 → 6
  // hanche : ressource S10 (retouche du rendu du rig, corps SANS short, hanche à 90°), correctif LOCAL du CORPS (région de 100 à 160 px autour de la hanche).
  // Il ne s'applique jamais aux calques d'équipement : le short garde sa propre texture. La géométrie s'efface avant l'angle où le pli retourne déjà des triangles.
  { id: "hanche_S10", domaine: "anatomie", nom: "hanche S10 (fessier, pli de hanche, haut du quadriceps)", region: { maillage: "bodyN", masque: { type: "donnees" } }, pilote: { type: "relatif", os: ["femur_l", "pelvis"] },
    courbe: [[35, 0], [80, 1], [100, 1], [130, 0]], geometrie: { type: "delta", data: "corr_S10", repereOs: "femur_l", courbe: [[35, 0], [80, 1], [92, 1], [104, 0]] }, texture: { data: "corr_S10", tex: "corr_S10", etoiles: { base: "stars_body_nu", tex: "corr_S10_ns" }, dessineAvec: [] },
    occlusion: { couches: ["tronc et tête", "cuisse proche"], decoupe: true }, depend: [], validation: { balayage: SW.hanche, ...V0, retournes_ajoutes_max: 6 } },   // 0 ajouté en flexion seule, avec genou fléchi et avec bascule du bassin ; 1 à 5 ajoutés quand les lombaires sont déjà fléchies de 20° (le pli lombaire en retourne déjà 17 à 33) : plafond de non-aggravation
  // Hanche en EXTENSION (S13, dessinée à −25° sur le corps sans tenue) : fessier contracté qui se fond dans l'arrière de la cuisse, avant de la hanche tendu.
  { id: "hanche_S13", domaine: "anatomie", nom: "hanche S13 (extension : fessier contracté, avant de la hanche tendu)", region: { maillage: "bodyN", masque: { type: "donnees" } }, pilote: { type: "relatif", os: ["femur_l", "pelvis"], signe: 1 },
    courbe: [[-60, 1], [-22, 1], [-5, 0]], geometrie: { type: "delta", data: "corr_S13", repereOs: "femur_l" }, texture: { data: "corr_S13", tex: "corr_S13", etoiles: { base: "stars_body_nu", tex: "corr_S13_ns" }, dessineAvec: [] },
    occlusion: { couches: ["tronc et tête", "cuisse proche"], decoupe: true }, depend: [], validation: { balayage: SW.hanche, ...V0 } },
  { id: "hanche_S11", domaine: "anatomie", nom: "hanche S11 (flexion profonde : cuisse contre le ventre, fessier étiré)", region: { maillage: "bodyN", masque: { type: "donnees" } }, pilote: { type: "relatif", os: ["femur_l", "pelvis"] },
    courbe: [[100, 0], [130, 1], [160, 1]], geometrie: { type: "delta", data: "corr_S11", repereOs: "femur_l", courbe: [[104, 0], [128, 1], [160, 1]] }, texture: { data: "corr_S11", tex: "corr_S11", etoiles: { base: "stars_body_nu", tex: "corr_S11_ns" }, dessineAvec: [] },
    occlusion: { couches: ["tronc et tête", "cuisse proche"], decoupe: true }, depend: [], validation: { balayage: SW.hanche, ...V0, retournes_ajoutes_max: 10 } },   // 0 ajouté en flexion seule, avec genou fléchi et avec bascule du bassin ; 1 à 5 ajoutés quand les lombaires sont déjà fléchies de 20° (le pli lombaire en retourne déjà 17 à 33) : plafond de non-aggravation
  // coude : ressource S12 (retouche du rendu du rig, bras seul, épaule au repos, coude à 105°), correctif LOCAL (région de 80 à 112 px autour de l'articulation).
  // La géométrie (relief de l'olécrane) s'efface entre 108 et 120° : au-delà, le pli et le contact avant-bras/bras retournent déjà des triangles et le relief en ajoutait.
  { id: "coude_S12", domaine: "anatomie", nom: "coude S12 (biceps, olécrane, pli du coude)", region: { maillage: "armN", masque: { type: "donnees" } }, pilote: { type: "relatif", os: ["ulna_l", "humerus_l"] },
    courbe: [[55, 0], [100, 1], [160, 1]], geometrie: { type: "delta", data: "corr_S12", repereOs: "ulna_l", courbe: [[55, 0], [95, 1], [104, 1], [115, 0]] }, texture: { data: "corr_S12", tex: "corr_S12", etoiles: { base: "stars_arm", tex: "corr_S12_ns" }, dessineAvec: [] },
    occlusion: { couches: ["bras proche"], decoupe: true }, depend: [], validation: { balayage: SW.coude, ...V0 } },
  // VÊTEMENT : plis du short dessinés à 90° (ressource V01, retouche du rendu du rig avec le short). Domaine « vetement » : la ressource est lue
  // dans le calque de la tenue (region.equipement), texture seule, aucune géométrie ; elle ne peut toucher ni le corps ni le squelette.
  { id: "short_plis_V01", domaine: "vetement", nom: "short : plis à 90° (compression à la hanche, tension au fessier)", region: { equipement: "bas_short_noir_base", maillage: "bodyN", masque: { type: "donnees" } }, pilote: { type: "relatif", os: ["femur_l", "pelvis"] },
    courbe: [[20, 0], [80, 1], [160, 1]], geometrie: null, texture: { data: "plis_V01", tex: "plis_V01" }, occlusion: null, depend: [], validation: { balayage: SW.hanche, ...V0 } },
  { id: "contact_genou", domaine: "anatomie", nom: "contact genou (mollet / ischios)", region: { cote: "*", masque: { type: "rayon", k: 0.9 } }, pilote: { type: "relatif", os: ["tibia*", "femur*"] },
    courbe: [[60, 0], [105, 1]], geometrie: { type: "contact", parent: "femur*", enfant: "tibia*", bout: "talus*", marge: 5 }, texture: null, occlusion: null, depend: [], validation: { balayage: SW.genou, ...V0, deplacement_max_px: 70, saut_max_px_par_deg: 4.5 } },   // compression voulue jusqu'à ~66 px à 150°
  { id: "contact_hanche", domaine: "anatomie", nom: "contact hanche (cuisse / ventre)", region: { cote: "*", masque: { type: "rayon", k: 0.9 } }, pilote: { type: "relatif", os: ["femur*", "pelvis"] },
    courbe: [[85, 0], [125, 1]], geometrie: { type: "contact", parent: "pelvis", vers: "t10", porteurs: ["l5", "l4", "l3", "l2", "l1", "t12", "t11", "t10"], enfant: "femur*", bout: "tibia*", marge: 6, seul: "parent" }, texture: null, occlusion: null, depend: [], validation: { balayage: SW.hanche, ...V0, deplacement_max_px: 90, saut_max_px_par_deg: 4.5, retournes_ajoutes_max: 1 } },
  { id: "contact_coude", domaine: "anatomie", nom: "contact coude (avant-bras / biceps)", region: { cote: "*", masque: { type: "rayon", k: 0.9 } }, pilote: { type: "relatif", os: ["ulna*", "humerus*"] },
    courbe: [[60, 0], [105, 1]], geometrie: { type: "contact", parent: "humerus*", enfant: "ulna*", bout: "hand*", marge: 4 }, texture: null, occlusion: null, depend: [], validation: { balayage: SW.coude, ...V0, deplacement_max_px: 40, saut_max_px_par_deg: 4.5 } },
];
/* rotation moyenne d'un sommet = moyenne pondérée des angles de ses os (même repère que le skinning pour des os voisins) */
export function vertAngle(rig, m, v) { const W = m.W, mi = W.maxInf; let a = 0; for (let k = 0; k < mi; k++) { const w = W.bw[v * mi + k]; if (w) a += w * rig.phi[W.bi[v * mi + k]]; } return a; }
const wrapA = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
export function buildCorrectives(rig, ch, data = {}) {
  const list = [], loaded = new Set(), on = (n, s) => rig.idx[n.replace("*", "_" + s)];
  // pilote relatif : valeur absolue par défaut ; `signe` (+1 ou −1) garde le sens (flexion positive, extension négative) pour les correctifs d'un seul côté
  const driver = (c) => (c.rel ? (c.def.pilote.signe ? c.def.pilote.signe * wrapA(rig.phi[c.rel[0]] - rig.phi[c.rel[1]]) : Math.abs(wrapA(rig.phi[c.rel[0]] - rig.phi[c.rel[1]]))) : rig.phi[c.B]) * 57.2958;
  // 1) correctifs à ressource (géométrie « delta » et/ou texture)
  for (const def of CORRECTIVES) { if (def.geometrie?.type === "contact") continue;
    const key = def.texture?.data || def.geometrie?.data, D = data[key];
    // domaine « vetement » : la ressource vit dans le calque de la tenue (ses propres positions), jamais dans un maillage du corps
    const m = def.region.equipement ? (ch.equipMeshes || []).find((e) => e.equip.id === def.region.equipement && e.base === ch.meshes[def.region.maillage]) : ch.meshes[def.region.maillage]; if (!D || !m) continue;
    if ((def.domaine === "vetement") !== !!def.region.equipement) { console.warn(`correctif ${def.nom} : domaine et région incohérents, ignoré`); continue; }
    if (D.uv2.length !== 2 * m.nv) { console.warn(`correctif ${def.nom} : maillage différent (${D.uv2.length / 2} ≠ ${m.nv}), ignoré`); continue; }
    const mask = new Float32Array(m.nv), mk = def.region.masque, mi = m.W ? m.W.maxInf : 0;
    if (mk.type === "donnees") { if (!D.mask) { console.warn(`correctif ${def.nom} : masque absent, ignoré`); continue; } mask.set(D.mask); }
    else { const ids = mk.os.map((b) => rig.idx[b]); for (let v = 0; v < m.nv; v++) { let w = 0; for (let k = 0; k < mi; k++) if (ids.includes(m.W.bi[v * mi + k])) w += m.W.bw[v * mi + k]; mask[v] = w; } }
    // DOMAINES : un correctif anatomique ne porte aucun graphisme de vêtement. Une ressource dessinée AVEC une tenue (dessins d'avant la
    // séparation corps / tenues) ne peint donc rien là où le pixel lu dans le dessin (uv2) tombe dans la zone de cette tenue : le corps nu et
    // le calque de la tenue prennent le relais. Seul le masque de la TEXTURE est touché, la géométrie du correctif reste telle que validée.
    let tmask = mask; const avec = def.texture?.dessineAvec || [];
    if (avec.length) { tmask = Float32Array.from(mask); for (const id of avec) { const e = (ch.equipment || []).find((x) => x.id === id); if (!e) continue; const [x0, y0, x1, y1] = e.zone, F = 16, tw = e.toile?.[0] || 1086, th = e.toile?.[1] || 1448;
      for (let v = 0; v < m.nv; v++) { if (!tmask[v]) continue; const x = D.uv2[2 * v] * tw, y = D.uv2[2 * v + 1] * th, d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1)), t = Math.min(1, d / F); tmask[v] *= t * t * (3 - 2 * t); } } }
    // au rendu, chaque COUCHE prend au plus 2 ressources actives (occlusion.couches limite aux couches concernées)
    const sp = def.texture ? { uv: Float32Array.from(D.uv2), mask: tmask, tex: def.texture.tex, mix: 0, layers: def.occlusion?.couches || null, name: def.nom, stars: null, cut: !!def.occlusion?.decoupe } : null; if (sp) (m.sprites = m.sprites || []).push(sp);
    const P = def.pilote, rel = P.type === "relatif" ? P.os.map((b) => rig.idx[b]) : null, B = rig.idx[def.geometrie?.repereOs || (rel ? P.os[0] : P.os)];
    list.push({ def, m, mask, sp, rel, B, perVertex: D.repere === "sommet", delta: def.geometrie && !D.identite ? Float32Array.from(D.delta) : null, sprite: true }); loaded.add(def.id);
  }
  // 2) contacts (déclinés par maillage et par côté)
  for (const def of CORRECTIVES) { if (def.geometrie?.type !== "contact") continue; const G = def.geometrie;
    for (const m of Object.values(ch.meshes)) { const s = m.side, P = on(G.parent, s), C = on(G.enfant, s), T = on(G.bout, s); if (P === undefined || C === undefined) continue;
      const A = G.vers ? on(G.vers, s) : P, por = new Uint8Array(rig.n); por[P] = 1; for (const b of G.porteurs || []) { const i = on(b, s); if (i !== undefined) por[i] = 1; }   // vers = os qui donne la direction du segment parent (défaut : le parent) ; porteurs = os comptés du côté parent
      const kids = new Uint8Array(rig.n); kids[C] = 1; let grow = true; while (grow) { grow = false; for (const b of rig.bones) if (b.parent && kids[rig.idx[b.parent]] && !kids[b.i]) { kids[b.i] = 1; grow = true; } }
      const J0 = rig.bones[C].head, L1 = Math.hypot(J0[0] - rig.bones[A].head[0], J0[1] - rig.bones[A].head[1]), L2 = Math.hypot(rig.bones[T].head[0] - J0[0], rig.bones[T].head[1] - J0[1]);
      const R = def.region.masque.k * Math.min(L1, L2), cand = [];
      for (let v = 0; v < m.nv; v++) { const dx = m.rest[2 * v] - J0[0], dy = m.rest[2 * v + 1] - J0[1]; if (dx * dx + dy * dy < R * R) cand.push(v); }
      let carries = false; for (let i = 0; i < m.W.bi.length && !carries; i++) if (m.W.bw[i] > 0 && (m.W.bi[i] === P || m.W.bi[i] === C)) carries = true;
      if (cand.length && carries) { list.push({ def, m, P, C, T, A, por, kids, rel: [C, P], cand: Uint32Array.from(cand), R }); loaded.add(def.id); } } }
  // 3) dépendances : un correctif dont une dépendance manque est retiré (ex. le tronc sans l'épaule montrerait un moignon)
  for (const c of list) if ((c.def.depend || []).some((d) => !loaded.has(d))) { c.off = true; c.missing = true; console.warn(`correctif ${c.def.nom} : dépendance absente, ignoré`); }
  return { list, on: true, separateStars: true, stats: {},
    apply() { this.stats = {}; if (!this.on) { for (const c of list) if (c.sp) c.sp.mix = 0; return; }
      for (const c of list) { const { def, m } = c; if (c.off) { if (c.sp) c.sp.mix = 0; continue; }
        const th = driver(c), f = curve(def.courbe, th);
        if (c.sprite) { if (c.sp) { c.sp.mix = f; const E = def.texture.etoiles, sep = E && this.separateStars; c.sp.tex = sep ? E.tex : def.texture.tex; c.sp.stars = sep ? E.base : null; }
          this.stats[def.nom] = { angle: +th.toFixed(1), influence: +f.toFixed(2) }; if (f <= 0 || !c.delta) continue;
          const fg = def.geometrie.courbe ? curve(def.geometrie.courbe, th) : f; if (fg <= 0) continue;   // la forme peut avoir sa propre courbe (ex. s'effacer quand le contact prend le relais)
          const { mask, delta } = c, O = m.out, co = Math.cos(rig.phi[c.B]), si = Math.sin(rig.phi[c.B]);
          for (let v = 0; v < m.nv; v++) { const k = fg * mask[v]; if (k < 1e-3) continue; let c2 = co, s2 = si;
            if (c.perVertex) { const a = vertAngle(rig, m, v); c2 = Math.cos(a); s2 = Math.sin(a); }   // delta dans le repère local du sommet (rotation moyenne de ses os) ou dans celui de l'os de référence
            const dx = delta[2 * v], dy = delta[2 * v + 1]; O[2 * v] += k * (c2 * dx - s2 * dy); O[2 * v + 1] += k * (s2 * dx + c2 * dy); }
          continue; }
        if (f <= 0) continue; const { P, C, T, kids, por } = c, g = f;
        const J = rig.H[C], A = rig.H[c.A], B = rig.H[T]; let ax = A[0] - J[0], ay = A[1] - J[1], bx = B[0] - J[0], by = B[1] - J[1];
        const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1; ax /= la; ay /= la; bx /= lb; by /= lb;
        let ux = ax + bx, uy = ay + by; const lu = Math.hypot(ux, uy); if (lu < 1e-6) continue; ux /= lu; uy /= lu;   // bissectrice (vers l'intérieur du pli)
        let nx = bx - ax, ny = by - ay; const ln = Math.hypot(nx, ny) || 1; nx /= ln; ny /= ln;                      // normale du plan de contact (vers l'enfant)
        const O = m.out, W = m.W, mi = W.maxInf, mg = def.geometrie.marge; let moved = 0, depth = 0;
        const sm = (x) => (x >= mg ? x : mg * Math.exp((x - mg) / mg));   // max doux (x, ~0) : aplatit sur le plan
        for (const v of c.cand) { const px = O[2 * v] - J[0], py = O[2 * v + 1] - J[1], al = px * ux + py * uy; if (al <= 0) continue;
          // seuls les sommets portés par le segment parent ou enfant (pas le tronc voisin, pas l'autre membre)
          let s = 0, pw = 0; for (let k = 0; k < mi; k++) { const w = W.bw[v * mi + k], b = W.bi[v * mi + k]; if (!w) continue; if (kids[b]) s += w; else if (por[b]) pw += w; }
          if (s + pw < 0.5) continue; s /= s + pw;
          const d = px * nx + py * ny, so = def.geometrie.seul, dd = (so === "parent" ? 0 : s * (sm(d) - d)) + (so === "enfant" ? 0 : (1 - s) * (-sm(-d) - d)); const fz = g * sstep(al / 24) * dd;   // seul : ne déplacer qu'un côté (ex. le ventre cède, la cuisse garde sa forme)
          if (Math.abs(fz) > 0.05) { O[2 * v] += fz * nx; O[2 * v + 1] += fz * ny; moved++; depth = Math.max(depth, Math.abs(fz)); } }
        this.stats[`${def.nom} [${m.side}/${m.tex}]`] = { angle: +th.toFixed(1), influence: +g.toFixed(2), sommets: moved, compression_max_px: +depth.toFixed(1) }; } } };
}
