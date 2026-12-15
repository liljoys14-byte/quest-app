/* Laboratoire du rig (scène de test anatomique, directive §58) — prototype âme garçon, profil gauche. */
import { VIEW } from "./src/view_garcon_profil.js";
import { Rig, neutralPose } from "./src/rig.js";
import { alphaOf, buildCharacter } from "./src/character.js";
import { Renderer } from "./src/render.js";
import { CLIPS, TESTS, evalClip, poseFrom, setParam } from "./src/anim.js";
import { COUNTS } from "./src/anatomy.js";
import { diagnoseFlips } from "./src/diagnose.js";
import { SOFT } from "./src/skin.js";

const $ = (s) => document.querySelector(s);
const TEX = window.__TEX || VIEW.textures;
const load = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
const BG = { blanc: [1, 1, 1], "bleu nuit": [0.043, 0.059, 0.141], noir: [0, 0, 0] };
const S = { n: 1, ftimes: [], cpu: [], sim: 0, cmode: "artistique", mode: "clip", clip: "squat", test: "neutre", t: 0, play: true, speed: 1, man: {}, show: { bones: false, mesh: false, com: false, ref: false, far: true }, bg: "blanc", stats: {} };

(async function main() {
  const [body, arm, ref] = await Promise.all([load(TEX.body), load(TEX.arm), load(TEX.ref)]);
  // corps sans équipement + textures des équipements (facultatifs : sans eux, le corps de référence avec son short cuit est dessiné)
  const ETEX = {}; let skin = null; try { if (TEX.bodySkin) skin = await load(TEX.bodySkin); for (const e of VIEW.equipment || []) ETEX[e.tex] = await load((window.__TEX || {})[e.tex] || e.src); } catch (e) { console.warn("équipements absents", e); skin = null; }
  // correctifs « sprite » : facultatifs (le labo fonctionne sans, ex. version autonome)
  const CORR = {}, CTEX = {};
  for (const [k, c] of Object.entries(VIEW.correctives || {})) { try { const src = (window.__CORR || {})[k]; if (src ? src.json : c.json) CORR[k] = src ? src.json : await (await fetch(c.json)).json(); if (src ? src.tex : c.tex) CTEX[k] = await load(src ? src.tex : c.tex); } catch (e) { console.warn("correctif " + k + " absent", e); } }
  const rig = new Rig(VIEW), t0 = performance.now();
  const FTEX = {}; for (const e of Object.values(VIEW.eloignes || {})) { try { FTEX[e.tex] = await load((window.__TEX || {})[e.tex] || e.src); } catch (err) { console.warn("membre éloigné absent : " + e.tex, err); } }
  const EALPHA = {}; for (const [k, im] of Object.entries(FTEX)) EALPHA[k] = alphaOf(im); for (const e of VIEW.equipment || []) if (e.maillagePropre && ETEX[e.tex]) EALPHA[e.tex] = alphaOf(ETEX[e.tex]);   // tenues à maillage propre : leur silhouette
  // main articulée (facultative : sans ses textures, la main de P00 reste)
  const MTEX = {}; try { for (const [k, src] of Object.entries(VIEW.main?.src || {})) MTEX[k] = await load((window.__TEX || {})[k] || src); for (const [k, im] of Object.entries(MTEX)) EALPHA[k] = alphaOf(im); } catch (err) { console.warn("main articulée absente", err); for (const k of Object.keys(MTEX)) delete EALPHA[k]; }
  const ch = buildCharacter(VIEW, rig, { alpha: { body: alphaOf(body), arm: alphaOf(arm), ...EALPHA }, correctives: CORR });
  S.stats.build = performance.now() - t0;
  const cv = $("#gl"), ov = $("#ov"), R = new Renderer(cv); R.texture("body", skin || body); R.texture("arm", arm); if (skin) for (const [k, im] of Object.entries(ETEX)) R.texture(k, im); else ch.equipLayers.forEach((l) => { l.hidden = true; }); for (const [k, im] of Object.entries(CTEX)) R.texture(k, im); for (const [k, im] of Object.entries(FTEX)) R.texture(k, im); for (const [k, im] of Object.entries(MTEX)) R.texture(k, im); R.setCharacter(ch);
  // personnages SUPPLÉMENTAIRES (test de charge) : rig, pose et peau indépendants, textures partagées
  const alphas = { alpha: { body: alphaOf(body), arm: alphaOf(arm), ...EALPHA }, correctives: CORR }, extra = [];
  function setCount(n) {
    while (extra.length > n - 1) R.removeCharacter(extra.pop().h);
    while (extra.length < n - 1) { const r2 = new Rig(VIEW), c2 = buildCharacter(VIEW, r2, alphas); extra.push({ rig: r2, ch: c2, h: R.addCharacter(c2, [(extra.length + 1) * 520, 0]), phase: (extra.length + 1) * 0.37 }); }
  }
  window.__lab = { VIEW, rig, ch, R, S, CLIPS, TESTS, extra, setCount, SOFT, setCorrectives: (on) => { ch.setCorrectives(on); for (const e of extra) e.ch.setCorrectives(on); }, setTextile: (on) => { ch.textile = !!on; for (const e of extra) e.ch.textile = !!on; }, setEquip: (id, on) => { ch.setEquipment(id, on); for (const e of extra) e.ch.setEquipment(id, on); }, setStars: (on) => { ch.corr.separateStars = !!on; for (const e of extra) e.ch.corr.separateStars = !!on; } };
  // ---------- interface ----------
  const clipSel = $("#clip"), testSel = $("#test");
  for (const [k, c] of Object.entries(CLIPS)) clipSel.add(new Option(c.name, k));
  for (const [k, c] of Object.entries(TESTS)) testSel.add(new Option(c.name, k)); clipSel.value = S.clip; testSel.value = S.test;
  const MAN = [["pelvis", "Bassin antéversion", -30, 30], ["spine.lumbar", "Colonne lombaire (flexion)", -45, 60], ["spine.thoracic", "Colonne thoracique", -30, 50], ["spine.cervical", "Cou (flexion)", -50, 50], ["head", "Tête (C0-C1)", -25, 25],
    ["arm_l.elev", "Épaule G : élévation totale", -60, 180], ["ulna_l.flex", "Coude G", 0, 150], ["hand_l.dev", "Poignet G (déviation, vue de dos)", -30, 20],
    ["main_l.poignet", "Poignet G (flexion +, extension −, tranche)", -90, 80], ["main_l.fermeture", "Main G : fermeture (%)", -30, 100, 0.01], ["main_l.doigts.index", "Index (%)", -30, 100, 0.01, 1], ["main_l.doigts.middle", "Majeur (%)", -30, 100, 0.01, 1],
    ["main_l.doigts.ring", "Annulaire (%)", -30, 100, 0.01, 1], ["main_l.doigts.little", "Auriculaire (%)", -30, 100, 0.01, 1], ["main_l.pouce.flex", "Pouce : flexion (%)", 0, 100, 0.01], ["main_l.pouce.abduction", "Pouce : abduction (écart au repos)", -20, 50, 1, 0, 20],
    ["femur_l.flex", "Hanche G", -30, 130], ["tibia_l.flex", "Genou G", 0, 155], ["talus_l.flex", "Cheville G", -50, 30], ["toes_l.ext", "Orteils G (MTP)", -45, 70],
    ["arm_l.elevShoulder", "Haussement d'épaule G", -10, 40], ["arm_l.protract", "Protraction d'épaule G", -20, 30]];
  const man = $("#man");
  // [paramètre, libellé, min, max, échelle (1), facultatif (non appliqué tant qu'il n'est pas touché), décalage]
  for (const [k, n, a, b, sc = 1, opt = 0, off = 0] of MAN) { S.man[k] = opt ? null : off; const u = sc === 1 ? "°" : " %", row = document.createElement("label"); row.innerHTML = `<span>${n}</span><input type=range min=${a} max=${b} value=0 step=1><b>${opt ? "–" : "0" + u}</b>`;
    const inp = row.querySelector("input"), out = row.querySelector("b"); inp.oninput = () => { S.man[k] = +inp.value * sc + off; out.textContent = inp.value + u; S.mode = "man"; if (k.startsWith("main_l.") && !S.vueMain) { S.vueMain = "tranche"; $("#vuemain").value = "tranche"; } sync(); }; man.appendChild(row); }
  $("#vuemain").onchange = (e) => { S.vueMain = e.target.value; }; $("#cadre").onchange = (e) => { S.cadre = e.target.value; };
  // TENUE : le changement ne touche ni S.t ni la pose : l'animation continue
  { const ts = $("#tenue"); if (ts) { ts.add(new Option("corps seul", "")); for (const e of VIEW.equipment || []) if (ch.equipLayers.some((l) => l.equip === e.id)) ts.add(new Option(e.nom, e.id)); ts.value = (VIEW.equipment.find((e) => e.parDefaut && ch.equipLayers.some((l) => l.equip === e.id && !l.hidden)) || { id: "" }).id;
    ts.onchange = () => { for (const e of VIEW.equipment) window.__lab.setEquip(e.id, false); if (ts.value) window.__lab.setEquip(ts.value, true); }; } }
  // MESURE COMPARATIVE DES TENUES (téléphone de référence) : course, corps seul / chaque tenue, 1 puis 4 personnages ; 2 s de mise en route puis 5 s mesurées
  { const bb = $("#bench"), bo = $("#benchout"); if (bb) bb.onclick = async () => { if (S.bench) return; S.bench = true; bb.disabled = true; bo.style.display = "block"; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const st = (arr) => { const a = [...arr].sort((x, y) => x - y), n = a.length, pc = (q) => a[Math.min(n - 1, Math.floor(n * q))]; return n ? { n, med: pc(0.5), p95: pc(0.95), p99: pc(0.99), max: a[n - 1] } : null; }, f = (x) => x.toFixed(1);
      const prev = { mode: S.mode, clip: S.clip, play: S.play, n: S.n, tenue: $("#tenue").value }, tenues = [["corps seul", ""], ...VIEW.equipment.filter((e) => ch.equipLayers.some((l) => l.equip === e.id)).map((e) => [e.nom, e.id])];
      const L = [`Quest, labo du rig, moteur ${VIEW.moteur} : mesure des tenues · écran ${screen.width}×${screen.height} · densité ${devicePixelRatio} · canevas ${cv.width}×${cv.height}`, "tenue | personnages | i/s | entre images médiane / p95 / p99 / pire (ms) | CPU médiane / p95 (ms) | mémoire JS | mémoire GPU"];
      Object.assign(S, { mode: "clip", clip: "run", play: true, fit: null });
      for (const n of [1, 2, 4, 8]) { S.n = n; setCount(n); S.fit = null; for (const [nom, id] of tenues) { for (const e of VIEW.equipment) window.__lab.setEquip(e.id, false); if (id) window.__lab.setEquip(id, true);
        bo.value = L.join("\n") + `\n… ${nom}, ${n} personnage(s)`; await wait(2000); S.ftimes = []; S.cpu = []; await wait(5000); const F = st(S.ftimes), C = st(S.cpu);
        L.push(`${nom} | ${n} | ${F ? (1000 * F.n / S.ftimes.reduce((x, y) => x + y, 0)).toFixed(0) : "-"} | ${F ? `${f(F.med)} / ${f(F.p95)} / ${f(F.p99)} / ${f(F.max)}` : "-"} | ${C ? `${C.med.toFixed(2)} / ${C.p95.toFixed(2)}` : "-"} | ${performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(0) + " Mo" : "n.d."} | ${(R.gpuBytes() / 1048576).toFixed(1)} Mo`); } }
      S.n = prev.n; setCount(prev.n); $("#nchar").value = String(prev.n); for (const e of VIEW.equipment) window.__lab.setEquip(e.id, false); if (prev.tenue) window.__lab.setEquip(prev.tenue, true); Object.assign(S, { mode: prev.mode, clip: prev.clip, play: prev.play, fit: null });
      L.push(`contexte GPU perdu ${R.stats.contextLost} fois`); bo.value = L.join("\n"); bo.focus(); bo.select(); S.bench = false; bb.disabled = false; }; }
  // MESURE LONGUE (stabilité) : course, 4 personnages, tenue en cours, un relevé par minute pendant 10 minutes
  { const bl = $("#benchlong"), bo = $("#benchout"); if (bl) bl.onclick = async () => { if (S.bench) return; S.bench = true; bl.disabled = true; bo.style.display = "block"; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const st = (arr) => { const a = [...arr].sort((x, y) => x - y), n = a.length, pc = (q) => a[Math.min(n - 1, Math.floor(n * q))]; return n ? { n, med: pc(0.5), p95: pc(0.95), p99: pc(0.99), max: a[n - 1] } : null; }, f = (x) => x.toFixed(1);
      const prev = { mode: S.mode, clip: S.clip, play: S.play, n: S.n }; Object.assign(S, { mode: "clip", clip: "run", play: true, fit: null }); S.n = 4; setCount(4); S.fit = null;
      const L = [`Quest, labo du rig, moteur ${VIEW.moteur} : mesure longue, course, 4 personnages, tenue « ${$("#tenue").selectedOptions[0]?.textContent || "corps seul"} » · écran ${screen.width}×${screen.height} · densité ${devicePixelRatio} · canevas ${cv.width}×${cv.height}`, "minute | i/s | entre images médiane / p95 / p99 / pire (ms) | CPU médiane / p95 (ms) | mémoire JS | mémoire GPU | pertes de contexte"];
      for (let m = 1; m <= 10; m++) { bo.value = L.join("\n") + `\n… minute ${m} sur 10 (garde l'écran allumé et l'onglet au premier plan)`; S.ftimes = []; S.cpu = []; await wait(60000); const F = st(S.ftimes), C = st(S.cpu);
        L.push(`${m} | ${F ? (1000 * F.n / S.ftimes.reduce((x, y) => x + y, 0)).toFixed(0) : "-"} | ${F ? `${f(F.med)} / ${f(F.p95)} / ${f(F.p99)} / ${f(F.max)}` : "-"} | ${C ? `${C.med.toFixed(2)} / ${C.p95.toFixed(2)}` : "-"} | ${performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(0) + " Mo" : "n.d."} | ${(R.gpuBytes() / 1048576).toFixed(1)} Mo | ${R.stats.contextLost}`); }
      S.n = prev.n; setCount(prev.n); $("#nchar").value = String(prev.n); Object.assign(S, { mode: prev.mode, clip: prev.clip, play: prev.play, fit: null }); bo.value = L.join("\n"); bo.focus(); bo.select(); S.bench = false; bl.disabled = false; }; }
  clipSel.onchange = () => { S.clip = clipSel.value; S.mode = "clip"; S.t = 0; S.fit = null; sync(); };
  testSel.onchange = () => { S.test = testSel.value; S.mode = "test"; S.fit = null; sync(); };
  $("#play").onclick = () => { S.play = !S.play; sync(); };
  $("#speed").oninput = (e) => { S.speed = +e.target.value; };
  for (const k of Object.keys(S.show)) $(`#s_${k}`).onchange = (e) => { S.show[k] = e.target.checked; if (k === "far") ch.drawLayers.forEach((l) => { if (l.provisional || l.eloigne) l.hidden = !e.target.checked; }); };
  $("#s_outline").onchange = (e) => { R.opts.outline = e.target.checked; };
  $("#nchar").onchange = (e) => { S.n = +e.target.value; setCount(S.n); S.fit = null; S.ftimes = []; S.cpu = []; };
  $("#cmode").onchange = (e) => { S.cmode = e.target.value; rig.modeOverride = S.cmode; S.fit = null; };
  rig.modeOverride = S.cmode;
  // robustesse : perte/restauration du contexte (WEBGL_lose_context), redimensionnements répétés
  $("#lose").onclick = () => { const x = R.gl.getExtension("WEBGL_lose_context"); if (!x) { S.note = "WEBGL_lose_context indisponible"; return; } x.loseContext(); setTimeout(() => x.restoreContext(), 600); };
  $("#resz").onclick = async () => { const b0 = R.gpuBytes(); for (let i = 0; i < 30; i++) { cv.style.width = (60 + (i % 5) * 8) + "%"; await new Promise((r) => requestAnimationFrame(r)); } cv.style.width = ""; await new Promise((r) => requestAnimationFrame(r));
    S.note = `30 redimensionnements : cibles recréées ${R.stats.fboRecreated} fois, mémoire GPU estimée ${(b0 / 1048576).toFixed(1)} → ${(R.gpuBytes() / 1048576).toFixed(1)} Mo (anciennes cibles libérées)`; };
  $("#bg").onchange = (e) => { S.bg = e.target.value; R.opts.bg = BG[S.bg]; document.body.dataset.bg = S.bg; };
  document.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => { S.mode = b.dataset.mode; S.fit = null; sync(); });
  function sync() { document.querySelectorAll("[data-mode]").forEach((b) => b.classList.toggle("on", b.dataset.mode === S.mode)); $("#play").textContent = S.play ? "Pause" : "Lecture"; }
  sync();
  // ---------- caméra ----------
  function bbox() { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const m of Object.values(ch.meshes)) for (let i = 0; i < m.out.length; i += 2) { const x = m.out[i], y = m.out[i + 1]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1, Math.max(y1, VIEW.groundY)]; }
  function fitFor(getPose) { let b = null; for (let i = 0; i < 12; i++) { const p = getPose(i / 12); rig.solve(p); ch.skinAll(); const q = bbox(); b = b ? [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])] : q; } return b; }
  function currentPose(u) {
    if (S.mode === "clip") { const c = CLIPS[S.clip]; return evalClip(c, u === undefined ? S.t : u * c.dur, rig); }
    if (S.mode === "test") { const T = TESTS[S.test]; const p = poseFrom(T.fn ? T.fn(rig) : T.p); return p; }
    if (S.mode === "man") { const p = neutralPose(); for (const [k, v] of Object.entries(S.man)) if (v !== null) setParam(p, k, v); return p; }
    return neutralPose();
  }
  // ---------- boucle ----------
  /* Temps (audit 15/12) : realDt = temps réel entre deux images (mesure de performance, jamais plafonné) ;
   * simDt = pas de simulation (plafonné à 50 ms pour ne pas sauter une phase après une pause). */
  let last = performance.now(), frames = 0, acc = 0, fps = 0;
  function frame(now) {
    const realDt = (now - last) / 1000; last = now; S.ftimes.push(realDt * 1000); if (S.ftimes.length > 600) S.ftimes.shift();
    const dt = Math.min(0.05, realDt); S.simDt = dt; frames++; acc += realDt; if (acc > 0.5) { fps = frames / acc; frames = 0; acc = 0; }
    const dpr = Math.min(2, window.devicePixelRatio || 1), cw = Math.round(cv.clientWidth * dpr), chh = Math.round(cv.clientHeight * dpr);
    if (cv.width !== cw || cv.height !== chh) { cv.width = ov.width = cw; cv.height = ov.height = chh; }
    if (!S.fit) { const mode = S.mode; S.fit = mode === "clip" ? fitFor((u) => currentPose(u)) : fitFor(() => currentPose()); }
    if (S.mode === "clip" && S.play) S.t = (S.t + dt * S.speed) % CLIPS[S.clip].dur;
    const a = performance.now(); const pose = currentPose(); if (S.mode !== "clip") { pose.constraintMode = S.cmode; rig.solve(pose); }
    for (const e of extra) { const cl = CLIPS[S.mode === "clip" ? S.clip : "squat"]; e.rig.modeOverride = S.cmode; evalClip(cl, (S.t + e.phase * cl.dur) % cl.dur, e.rig); }
    { const vue = S.vueMain || pose.ctl.main_l.vue; ch.setHandView(vue); for (const e of extra) e.ch.setHandView("dos"); }
    const b = performance.now(); ch.skinAll(); for (const e of extra) e.ch.skinAll(); const c = performance.now();
    // caméra : boîte englobante du mouvement, au ratio du canevas
    const inst = [[0, 0]];
    const hm = rig.P("hand_l", [VIEW.J.WRI[0] * 0.5 + VIEW.J.HTIP[0] * 0.5, VIEW.J.WRI[1] * 0.5 + VIEW.J.HTIP[1] * 0.5]), cadreMain = S.cadre === "main" && !S.viewOverride ? [hm[0] - 150, hm[1] - 120, hm[0] + 150, hm[1] + 120] : null;
    const f0 = S.viewOverride || cadreMain || S.fit, f = S.n > 1 && !S.viewOverride ? [f0[0], f0[1], f0[2] + (S.n - 1) * 520, f0[3]] : f0, m = S.viewOverride ? 0 : 40, bw = f[2] - f[0] + 2 * m, bh = f[3] - f[1] + 2 * m, ar = cw / chh; let vw = bw, vh = bh; if (bw / bh > ar) vh = bw / ar; else vw = bh * ar;
    const view = [(f[0] + f[2]) / 2 - vw / 2, (f[1] + f[3]) / 2 - vh / 2 - 0, vw, vh];
    // ombre au sol : sous les pieds, s'efface quand ils montent
    const fl = rig.P("talus_l", VIEW.J.BALL), fr = rig.P("talus_r", rig.J("BALL", "r")), lift = Math.max(0, VIEW.groundY - 20 - Math.max(fl[1], fr[1]));
    const okDraw = R.draw(view, [(fl[0] + fr[0]) / 2 + 60, VIEW.groundY + 2, 190, 16, (S.noShadow ? 0 : 0.6) * Math.max(0, 1 - lift / 200)], inst);
    const d = performance.now();
    overlay(view, pose);
    S.stats.solve = b - a; S.stats.skin = c - b; S.stats.draw = d - c; S.stats.fps = fps; S.stats.drawn = okDraw;
    S.cpu.push(d - a); if (S.cpu.length > 600) S.cpu.shift();   // temps CPU de l'image (résolution + peau + ENVOI des commandes GPU)
    if (frames % 10 === 0) status(pose);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  function overlay(view, pose) {
    const g = ov.getContext("2d"), k = ov.width / view[2], X = (p) => [(p[0] - view[0]) * k, (p[1] - view[1]) * k];
    g.clearRect(0, 0, ov.width, ov.height);
    if (S.show.ref) { g.globalAlpha = 0.35; g.drawImage(ref, (0 - view[0]) * k, (0 - view[1]) * k, VIEW.size[0] * k, VIEW.size[1] * k); g.globalAlpha = 1; }
    if (S.show.mesh) { g.fillStyle = "rgba(0,255,180,.55)"; for (const m of [ch.meshes.bodyN, ch.meshes.armN]) for (let i = 0; i < m.out.length; i += 2) { const p = X([m.out[i], m.out[i + 1]]); g.fillRect(p[0] - 0.7, p[1] - 0.7, 1.4, 1.4); } }
    if (S.show.bones) {
      g.lineWidth = Math.max(1.5, 2.5 * k);
      for (const bn of rig.bones) { if (bn.parent === null) continue; const pi = rig.idx[bn.parent], a = X(rig.H[pi]), b = X(rig.H[bn.i]);
        g.strokeStyle = bn.side === VIEW.far ? "rgba(255,170,0,.6)" : bn.vert ? "#5cf" : "#ff3d7f"; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); }
      g.fillStyle = "#fff"; for (const bn of rig.bones) { const p = X(rig.H[bn.i]); g.beginPath(); g.arc(p[0], p[1], bn.vert ? 2 : 4, 0, 7); g.fill(); }
      const ik = pose.ctl.ik; g.strokeStyle = "#0f0"; for (const e of ["foot_l", "foot_r", "hand_l", "hand_r"]) if (ik[e].on) { const p = X([ik[e].x, ik[e].y]); g.strokeRect(p[0] - 7, p[1] - 7, 14, 14); }
    }
    if (S.show.com) {
      const c = X(rig.com), sb = rig.supportBase(), gy = X([0, VIEW.groundY])[1];
      if (sb) { g.strokeStyle = "#0c6"; g.lineWidth = 6; g.beginPath(); g.moveTo(X([sb[0], 0])[0], gy); g.lineTo(X([sb[1], 0])[0], gy); g.stroke(); }
      g.strokeStyle = "#fc0"; g.lineWidth = 2; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(...c); g.lineTo(c[0], gy); g.stroke(); g.setLineDash([]);
      g.fillStyle = "#fc0"; g.beginPath(); g.arc(c[0], c[1], 8, 0, 7); g.fill();
    }
  }
  function status(pose) {
    const v = rig.violations.map((x) => `${x.key} = ${x.val}° (limite ${x.lim.join(" à ")}, ${x.src})`), e = Object.entries(rig.errs || {}).filter(([, x]) => x > 0.5).map(([k, x]) => `contact ${k} non atteint après corrections (${x.toFixed(1)} px)`);
    const sb = rig.supportBase(), inBase = sb ? rig.com[0] >= sb[0] && rig.com[0] <= sb[1] : null;
    const st0 = (arr) => { const a = [...arr].sort((x, y) => x - y), n = a.length; if (!n) return null; const pc = (p) => a[Math.min(n - 1, Math.floor(n * p))]; return { mean: a.reduce((x, y) => x + y, 0) / n, med: pc(0.5), p95: pc(0.95), p99: pc(0.99), max: a[n - 1], n }; };
    const F = st0(S.ftimes), Cc = st0(S.cpu), f2 = (x) => x.toFixed(1), mem = performance.memory ? (performance.memory.usedJSHeapSize / 1048576).toFixed(0) + " Mo" : "n.d. (navigateur)";
    const gpu = R.tq ? (R.gpuMs != null ? R.gpuMs.toFixed(2) + " ms (mesuré)" : "en attente") : "non mesurable ici (extension absente) : seul le temps CPU d'envoi est connu";
    const q = ch.quality(), dg = diagnoseFlips(rig, ch, pose);
    const st = S.stats, info = S.mode === "clip" ? CLIPS[S.clip].status : S.mode === "test" ? TESTS[S.test].name : "Manuel (FK)";
    $("#status").innerHTML = `<div>${info}</div>` +
      `<div>${fps.toFixed(0)} i/s · résolution ${st.solve.toFixed(2)} ms · peau ${st.skin.toFixed(2)} ms · rendu ${st.draw.toFixed(2)} ms · ${ch.stats.vertices} sommets · ${ch.stats.triangles} triangles · ${rig.n} os de déformation actifs / ${COUNTS.total} éléments anatomiques</div>` +
      `<div>${S.n} personnage(s) indépendant(s) · temps réel entre images (${F ? F.n : 0} dernières) : moyenne ${F ? f2(F.mean) : "-"} · médiane ${F ? f2(F.med) : "-"} · p95 ${F ? f2(F.p95) : "-"} · p99 ${F ? f2(F.p99) : "-"} · pire ${F ? f2(F.max) : "-"} ms</div>` +
      `<div>CPU par image (résolution + peau + envoi GPU) : médiane ${Cc ? Cc.med.toFixed(2) : "-"} · p95 ${Cc ? Cc.p95.toFixed(2) : "-"} ms · GPU : ${gpu} · mémoire JS ${mem} · mémoire GPU estimée ${(R.gpuBytes() / 1048576).toFixed(1)} Mo · contexte perdu ${R.stats.contextLost}× / restauré ${R.stats.contextRestored}×${R.lost ? " · <b>CONTEXTE PERDU</b>" : ""}${S.note ? " · " + S.note : ""}</div>` +
      `<div>Maillage : ${q.flipped} triangle(s) retourné(s) sur ${q.triangles}${dg.total ? " — origines : " + Object.entries(dg.causes).map(([c, n]) => `${c} ${n}`).join(", ") + " — articulations : " + Object.entries(dg.joints).map(([j, n]) => `${j} ${n}`).join(", ") : ""} · chevauchement épaule ${(dg.overlap.covered * 100).toFixed(0)} % · étirement max ×${q.maxStretch} · écrasement max ×${q.maxSquash}${rig.clamped && rig.clamped.length ? " · <b>bornes dures appliquées</b> : " + rig.clamped.map((c) => c.key).join(", ") : ""}</div>` +
      `<div>Appui : ${rig.phase || "-"} · centre de masse ${inBase === null ? "— (pas d'appui au sol)" : inBase ? "au-dessus de la base d'appui" : "<b>hors de la base d'appui</b>"} · contacts (après corrections) : ${Object.entries(rig.contacts || {}).map(([k, c]) => `${k} ${c.err.toFixed(1)} px (${c.ik})`).join(", ") || "aucun"}</div>` +
      `<div>Contraintes (mode ${rig.mode}) : stabilité ${rig.report.stabilite.length} · anatomiques corrigées ${rig.report.anatomique.length} · dépassements artistiques ${rig.report.artistique.length} · avertissements ${rig.report.avertissement.length}${rig.report.avertissement.length ? " (" + rig.report.avertissement.map((x) => `${x.key} ${x.val}°`).join(", ") + ")" : ""}</div>` +
      (v.length ? `<div class=warn>Au-delà des amplitudes de référence : ${v.join(" ; ")}</div>` : "") + (e.length ? `<div class=warn>${e.join(" ; ")}</div>` : "");
  }
})().catch((e) => { document.body.insertAdjacentHTML("beforeend", `<pre class=err>${e.stack || e}</pre>`); console.error(e); });
