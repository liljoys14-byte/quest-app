// Planche du TEXTILE : pour chaque pose, la tenue portée avec le textile coupé (le tissu suit la peau) puis actif (déformation propre).
// Usage : node tests/textile_board.cjs <url> <dossier> '<{nom: pose}>' [membres éloignés 0|1]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [url, out, poses, far = '0'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const logs = []; p.on('pageerror', (e) => logs.push('ERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 }); await p.waitForTimeout(1200);
  await p.evaluate((far) => { const L = window.__lab; L.S.noShadow = true; if (!+far) L.ch.drawLayers.forEach((l) => { if (l.provisional || l.eloigne) l.hidden = true; }); }, far);
  for (const [k, v] of Object.entries(JSON.parse(poses))) for (const on of [0, 1]) {
    await p.evaluate(({ k, v, on }) => { const L = window.__lab; L.TESTS['__' + k] = { name: k, p: v }; L.setCorrectives(true); L.setTextile(!!on); Object.assign(L.S, { mode: 'test', test: '__' + k, play: false, fit: null }); }, { k, v, on });
    await p.waitForTimeout(300); await p.evaluate(() => { const L = window.__lab, h = L.rig.H[L.rig.idx.femur_l], w = 250; L.S.viewOverride = [h[0] - w, h[1] - w * 0.82, h[0] + w, h[1] + w * 0.82]; });
    await p.waitForTimeout(450); await p.locator('#stage').screenshot({ path: `${out}/${on ? 'textile' : 'peau'}_${k}.png` }); }
  await p.evaluate(() => window.__lab.setTextile(true)); console.log(logs.join('\n') || 'ok'); await b.close();
})();
