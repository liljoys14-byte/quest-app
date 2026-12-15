// Planche d'un correctif du CORPS avec et sans équipement : pour chaque pose, 4 rendus
// (correctif coupé / actif) × (équipement porté / retiré). Usage :
//   node tests/hip_board.cjs <url> <dossier> <id correctif> <id équipement> '<{nom: pose}>' [os de cadrage] [demi-largeur]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [url, out, cid, eid, poses, bone = 'femur_l', half = '250'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const logs = []; p.on('pageerror', (e) => logs.push('ERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => { window.__lab.S.noShadow = true; });
  for (const [k, v] of Object.entries(JSON.parse(poses))) for (const eq of [1, 0]) for (const on of [0, 1]) {
    await p.evaluate(({ k, v, on, eq, cid, eid }) => { const L = window.__lab; L.TESTS['__' + k] = { name: k, p: v }; L.setCorrectives(true); for (const c of L.ch.corr.list) if (cid.split(',').includes(c.def.id)) c.off = !on; L.setEquip(eid, !!eq); Object.assign(L.S, { mode: 'test', test: '__' + k, play: false, fit: null }); }, { k, v, on, eq, cid, eid });
    await p.waitForTimeout(300);
    await p.evaluate(({ bone, half }) => { const L = window.__lab, h = L.rig.H[L.rig.idx[bone]], w = +half; L.S.viewOverride = [h[0] - w, h[1] - w * 0.82, h[0] + w, h[1] + w * 0.82]; }, { bone, half });
    await p.waitForTimeout(450); await p.locator('#stage').screenshot({ path: `${out}/${k}_${eq ? 'short' : 'nu'}_${on ? 'avec' : 'sans'}.png` });
  }
  await p.evaluate(({ cid, eid }) => { const L = window.__lab; for (const c of L.ch.corr.list) if (cid.split(',').includes(c.def.id)) c.off = false; L.setEquip(eid, true); }, { cid, eid }); console.log(logs.join('\n') || 'ok'); await b.close();
})();
