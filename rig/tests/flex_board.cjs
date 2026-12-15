// Planches de flexion (Kenny, 15/12 10h57, point 6) : chaque pose rendue « avant » (rayon fixe) et « après »
// (zone asymétrique + correctifs actifs), recadrée sur l'articulation. Usage :
//   node tests/flex_board.cjs <url> <dossier> [etiquette]   → <dossier>/<pose>_<avant|apres>.png + poses.json
const { chromium } = require('playwright'); const fs = require('fs');
const POSES = {
  epaule_60: { p: { "arm_l.elev": 60 }, j: "SH" }, epaule_80: { p: { "arm_l.elev": 80 }, j: "SH" },
  epaule_90: { p: { "arm_l.elev": 90 }, j: "SH" }, epaule_120: { p: { "arm_l.elev": 120 }, j: "SH" }, epaule_170: { p: { "arm_l.elev": 170 }, j: "SH" },
  coude_90: { p: { "arm_l.elev": 90, "ulna_l.flex": 90 }, j: "ELB" }, coude_130: { p: { "arm_l.elev": 90, "ulna_l.flex": 130 }, j: "ELB" }, coude_150: { p: { "arm_l.elev": 90, "ulna_l.flex": 150 }, j: "ELB" },
  genou_60: { p: { "femur_l.flex": 90, "tibia_l.flex": 60 }, j: "KNEE" }, genou_75: { p: { "femur_l.flex": 90, "tibia_l.flex": 75 }, j: "KNEE" }, genou_105: { p: { "femur_l.flex": 90, "tibia_l.flex": 105 }, j: "KNEE" }, genou_150: { p: { "femur_l.flex": 90, "tibia_l.flex": 150 }, j: "KNEE" },
  genou_90: { p: { "femur_l.flex": 90, "tibia_l.flex": 90 }, j: "KNEE" }, genou_120: { p: { "femur_l.flex": 90, "tibia_l.flex": 120 }, j: "KNEE" }, genou_140: { p: { "femur_l.flex": 90, "tibia_l.flex": 140 }, j: "KNEE" },
  combine_bras: { p: { "arm_l.elev": 120, "ulna_l.flex": 130, "hand_l.dev": -20 }, j: "ELB" },
  combine_jambe: { p: { "femur_l.flex": 120, "tibia_l.flex": 140, "talus_l.flex": 30 }, j: "KNEE" },
};
(async () => {
  const url = process.argv[2] || 'http://localhost:8765/lab.html', out = process.argv[3] || '/tmp/flex'; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
  const logs = []; p.on('pageerror', (e) => logs.push('ERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => { window.__lab.S.noShadow = true; });
  const meta = {};
  const grab = async (name, cfg, mode, extra) => {
    await p.evaluate(({ name, cfg, mode, extra }) => { const L = window.__lab; L.TESTS['__' + name] = { name, p: cfg.p }; L.ch.softInner = mode !== 'avant'; if (L.setCorrectives) L.setCorrectives(mode !== 'avant'); Object.assign(L.S, { mode: 'test', test: '__' + name, play: false, fit: null }, extra || {}); }, { name, cfg, mode, extra });
    await p.waitForTimeout(400);
    // recadrage sur l'articulation (tête de l'os enfant), boîte de 520×440 px du monde
    await p.evaluate((j) => { const L = window.__lab, B = { SH: 'humerus_l', ELB: 'ulna_l', KNEE: 'tibia_l' }[j]; if (!B) { L.S.viewOverride = null; return; }
      const h = L.rig.H[L.rig.idx[B]]; L.S.viewOverride = [h[0] - 260, h[1] - 220, h[0] + 260, h[1] + 220]; L.S.fit = null; }, cfg.j);
    await p.waitForTimeout(600);
    await p.locator('#stage').screenshot({ path: `${out}/${name}_${mode}.png` });
    await p.evaluate(() => { window.__lab.S.viewOverride = null; window.__lab.S.fit = null; });
    return p.evaluate(() => document.querySelector('#status').innerText);
  };
  const only = process.argv[4] ? new RegExp(process.argv[4]) : null;
  for (const [n, c] of Object.entries(POSES)) { if (only && !only.test(n)) continue; for (const m of ['avant', 'apres']) meta[`${n}_${m}`] = await grab(n, c, m); }
  if (only && !only.test('squat')) { fs.writeFileSync(`${out}/poses.json`, JSON.stringify({ meta, logs }, null, 1)); console.log(logs.join('\n') || 'ok'); await b.close(); return; }
  // squat profond et pompe basse (clips/tests existants)
  for (const m of ['avant', 'apres']) {
    await p.evaluate((m) => { const L = window.__lab; L.ch.softInner = m !== 'avant'; if (L.setCorrectives) L.setCorrectives(m !== 'avant'); Object.assign(L.S, { mode: 'clip', clip: 'squat', t: 2.1, play: false, fit: null }); }, m);
    await p.waitForTimeout(600); await p.locator('#stage').screenshot({ path: `${out}/squat_profond_${m}.png` });
    await p.evaluate((m) => { const L = window.__lab; Object.assign(L.S, { mode: 'test', test: 'pompe', play: false, fit: null }); }, m);
    await p.waitForTimeout(600); await p.locator('#stage').screenshot({ path: `${out}/pompe_basse_${m}.png` });
  }
  fs.writeFileSync(`${out}/poses.json`, JSON.stringify({ meta, logs }, null, 1)); console.log(logs.join('\n') || 'ok'); await b.close();
})();
