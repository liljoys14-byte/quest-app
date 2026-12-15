/* Laboratoire du rig (scène de test anatomique, directive §58) — prototype âme garçon, profil gauche. */
import { VIEW } from "./src/view_garcon_profil.js";
import { Rig, neutralPose } from "./src/rig.js";
import { alphaOf, buildCharacter } from "./src/character.js";
import { Renderer } from "./src/render.js";
import { CLIPS, TESTS, evalClip, poseFrom, setParam } from "./src/anim.js";
import { COUNTS } from "./src/anatomy.js";

const $ = (s) => document.querySelector(s);
const TEX = window.__TEX || VIEW.textures;
const load = (src) => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
const BG = { blanc: [1, 1, 1], "bleu nuit": [0.043, 0.059, 0.141], noir: [0, 0, 0] };
const S = { mode: "clip", clip: "squat", test: "neutre", t: 0, play: true, speed: 1, man: {}, show: { bones: false, mesh: false, com: false, ref: false, far: true }, bg: "blanc", stats: {} };

(async function main() {
  const [body, arm, ref] = await Promise.all([load(TEX.body), load(TEX.arm), load(TEX.ref)]);
  const rig = new Rig(VIEW), t0 = performance.now();
  const ch = buildCharacter(VIEW, rig, { alpha: { body: alphaOf(body), arm: alphaOf(arm) } });
  S.stats.build = performance.now() - t0;
  const cv = $("#gl"), ov = $("#ov"), R = new Renderer(cv); R.texture("body", body); R.texture("arm", arm); R.setCharacter(ch);
  window.__lab = { rig, ch, R, S, CLIPS, TESTS };
  // ---------- interface ----------
  const clipSel = $("#clip"), testSel = $("#test");
  for (const [k, c] of Object.entries(CLIPS)) clipSel.add(new Option(c.name, k));
  for (const [k, c] of Object.entries(TESTS)) testSel.add(new Option(c.name, k));
  const MAN = [["pelvis", "Bassin antéversion", -30, 30], ["spine.lumbar", "Colonne lombaire (flexion)", -45, 60], ["spine.thoracic", "Colonne thoracique", -30, 50], ["spine.cervical", "Cou (flexion)", -50, 50], ["head", "Tête (C0-C1)", -25, 25],
    ["arm_l.elev", "Épaule G : élévation totale", -60, 180], ["ulna_l.flex", "Coude G", 0, 150], ["hand_l.dev", "Poignet G (déviation)", -30, 20],
    ["femur_l.flex", "Hanche G", -30, 130], ["tibia_l.flex", "Genou G", 0, 155], ["talus_l.flex", "Cheville G", -50, 30], ["toes_l.ext", "Orteils G (MTP)", -45, 70],
    ["arm_l.elevShoulder", "Haussement d'épaule G", -10, 40], ["arm_l.protract", "Protraction d'épaule G", -20, 30]];
  const man = $("#man");
  for (const [k, n, a, b] of MAN) { S.man[k] = 0; const row = document.createElement("label"); row.innerHTML = `<span>${n}</span><input type=range min=${a} max=${b} value=0 step=1><b>0°</b>`;
    const inp = row.querySelector("input"), out = row.querySelector("b"); inp.oninput = () => { S.man[k] = +inp.value; out.textContent = inp.value + "°"; S.mode = "man"; sync(); }; man.appendChild(row); }
  clipSel.onchange = () => { S.clip = clipSel.value; S.mode = "clip"; S.t = 0; S.fit = null; sync(); };
  testSel.onchange = () => { S.test = testSel.value; S.mode = "test"; S.fit = null; sync(); };
  $("#play").onclick = () => { S.play = !S.play; sync(); };
  $("#speed").oninput = (e) => { S.speed = +e.target.value; };
  for (const k of Object.keys(S.show)) $(`#s_${k}`).onchange = (e) => { S.show[k] = e.target.checked; if (k === "far") ch.layers.forEach((l) => { if (l.provisional) l.hidden = !e.target.checked; }); };
  $("#s_outline").onchange = (e) => { R.opts.outline = e.target.checked; };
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
    if (S.mode === "man") { const p = neutralPose(); for (const [k, v] of Object.entries(S.man)) setParam(p, k, v); return p; }
    return neutralPose();
  }
  // ---------- boucle ----------
  let last = performance.now(), frames = 0, acc = 0, fps = 0;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; frames++; acc += dt; if (acc > 0.5) { fps = frames / acc; frames = 0; acc = 0; }
    const dpr = Math.min(2, window.devicePixelRatio || 1), cw = Math.round(cv.clientWidth * dpr), chh = Math.round(cv.clientHeight * dpr);
    if (cv.width !== cw || cv.height !== chh) { cv.width = ov.width = cw; cv.height = ov.height = chh; }
    if (!S.fit) { const mode = S.mode; S.fit = mode === "clip" ? fitFor((u) => currentPose(u)) : fitFor(() => currentPose()); }
    if (S.mode === "clip" && S.play) S.t = (S.t + dt * S.speed) % CLIPS[S.clip].dur;
    const a = performance.now(); const pose = currentPose(); if (S.mode !== "clip") rig.solve(pose); const b = performance.now(); ch.skinAll(); const c = performance.now();
    // caméra : boîte englobante du mouvement, au ratio du canevas
    const f = S.viewOverride || S.fit, m = S.viewOverride ? 0 : 40, bw = f[2] - f[0] + 2 * m, bh = f[3] - f[1] + 2 * m, ar = cw / chh; let vw = bw, vh = bh; if (bw / bh > ar) vh = bw / ar; else vw = bh * ar;
    const view = [(f[0] + f[2]) / 2 - vw / 2, (f[1] + f[3]) / 2 - vh / 2 - 0, vw, vh];
    // ombre au sol : sous les pieds, s'efface quand ils montent
    const fl = rig.P("talus_l", VIEW.J.BALL), fr = rig.P("talus_r", rig.J("BALL", "r")), lift = Math.max(0, VIEW.groundY - 20 - Math.max(fl[1], fr[1]));
    R.draw(view, [(fl[0] + fr[0]) / 2 + 60, VIEW.groundY + 2, 190, 16, 0.6 * Math.max(0, 1 - lift / 200)]);
    const d = performance.now();
    overlay(view, pose);
    S.stats.solve = b - a; S.stats.skin = c - b; S.stats.draw = d - c; S.stats.fps = fps;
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
    const v = rig.violations.map((x) => `${x.key} = ${x.val}° (limite ${x.lim.join(" à ")})`), e = Object.entries(rig.errs || {}).filter(([, x]) => x > 0.5).map(([k, x]) => `${k} hors de portée (${x.toFixed(1)} px)`);
    const sb = rig.supportBase(), inBase = sb ? rig.com[0] >= sb[0] && rig.com[0] <= sb[1] : null;
    const st = S.stats, info = S.mode === "clip" ? CLIPS[S.clip].status : S.mode === "test" ? TESTS[S.test].name : "Manuel (FK)";
    $("#status").innerHTML = `<div>${info}</div>` +
      `<div>${fps.toFixed(0)} i/s · résolution ${st.solve.toFixed(2)} ms · peau ${st.skin.toFixed(2)} ms · rendu ${st.draw.toFixed(2)} ms · ${ch.stats.vertices} sommets · ${ch.stats.triangles} triangles · ${rig.n} os de déformation actifs / ${COUNTS.total} éléments anatomiques</div>` +
      `<div>Centre de masse ${inBase === null ? "— (pas d'appui au sol)" : inBase ? "au-dessus de la base d'appui" : "<b>hors de la base d'appui</b>"}</div>` +
      (v.length ? `<div class=warn>Au-delà des amplitudes de référence (AAOS, actives) : ${v.join(" ; ")}</div>` : "") + (e.length ? `<div class=warn>${e.join(" ; ")}</div>` : "");
  }
})().catch((e) => { document.body.insertAdjacentHTML("beforeend", `<pre class=err>${e.stack || e}</pre>`); console.error(e); });
