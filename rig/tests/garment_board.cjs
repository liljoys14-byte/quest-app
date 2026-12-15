// Planche d'un correctif de VÊTEMENT : pour chaque pose, le rendu avec le correctif coupé puis actif (tenue portée, textile actif).
// Usage : node tests/garment_board.cjs <url> <dossier> <id du correctif> '<{nom: pose}>'
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [url, out, id, poses] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const logs = []; p.on('pageerror', (e) => logs.push('ERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => { const L = window.__lab; L.S.noShadow = true; L.ch.drawLayers.forEach((l) => { if (l.provisional || l.eloigne) l.hidden = true; }); L.setCorrectives(true); L.setTextile(true); });
  for (const [k, v] of Object.entries(JSON.parse(poses))) for (const on of [0, 1]) {
    await p.evaluate(({ k, v, on, id }) => { const L = window.__lab; L.TESTS['__' + k] = { name: k, p: v }; L.ch.corr.list.find((c) => c.def.id === id).off = !on; Object.assign(L.S, { mode: 'test', test: '__' + k, play: false, fit: null }); }, { k, v, on, id });
    await p.waitForTimeout(300); await p.evaluate(() => { const L = window.__lab, h = L.rig.H[L.rig.idx.femur_l], w = 250; L.S.viewOverride = [h[0] - w, h[1] - w * 0.82, h[0] + w, h[1] + w * 0.82]; });
    await p.waitForTimeout(450); await p.locator('#stage').screenshot({ path: `${out}/${on ? 'avec' : 'sans'}_${k}.png` }); }
  console.log(logs.join('\n') || 'ok'); await b.close();
})();
