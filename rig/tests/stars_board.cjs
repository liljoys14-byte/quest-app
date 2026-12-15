// Séparation des étoiles au genou (prototype, 15/12) : même pose rendue SANS séparation (la ressource apporte ses propres
// étoiles, fondues avec celles de P00) et AVEC (champ d'étoiles de P00 gardé, ressource lue sans étoiles).
// Usage : node tests/stars_board.cjs <url> <dossier> [angles=60,75,90,105,120,140]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const url = process.argv[2] || 'http://localhost:8765/lab.html', out = process.argv[3] || '/tmp/stars'; fs.mkdirSync(out, { recursive: true });
  const A = (process.argv[4] || '60,75,90,105,120,140').split(',').map(Number);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 }); const logs = []; p.on('pageerror', (e) => logs.push('ERR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') logs.push(m.text()); });
  await p.goto(url); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => { window.__lab.S.noShadow = true; });
  for (const a of A) for (const sep of [0, 1]) {
    await p.evaluate(({ a, sep }) => { const L = window.__lab; L.TESTS.__s = { name: 's', p: { "femur_l.flex": 90, "tibia_l.flex": a } }; L.setCorrectives(true); L.setStars(!!sep); Object.assign(L.S, { mode: 'test', test: '__s', play: false, fit: null }); }, { a, sep });
    await p.waitForTimeout(300);
    await p.evaluate(() => { const L = window.__lab, h = L.rig.H[L.rig.idx.tibia_l]; L.S.viewOverride = [h[0] - 200, h[1] - 170, h[0] + 200, h[1] + 170]; L.S.fit = null; });
    await p.waitForTimeout(500); await p.locator('#stage').screenshot({ path: `${out}/genou_${a}_${sep ? 'separe' : 'fondu'}.png` });
  }
  console.log(logs.join('\n') || 'ok'); await b.close();
})();
