// Planche d'une articulation : chaque angle rendu SANS et AVEC un correctif donné (les autres correctifs restent actifs).
// Usage : node tests/joint_board.cjs <url> <dossier> <id du correctif> <os de cadrage> <paramètre> <angles> [pose de base JSON] [demi-largeur] [couches seules]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [url, out, id, bone, param, angles, base = '{}', half = '170', only = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 }); const logs = []; p.on('pageerror', (e) => logs.push('ERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 }); await p.waitForTimeout(1200);
  await p.evaluate((only) => { const L = window.__lab; L.S.noShadow = true; if (only) L.ch.drawLayers.forEach((l) => { if (!only.split(',').includes(l.name)) l.hidden = true; }); }, only);
  for (const a of angles.split(',').map(Number)) for (const on of [0, 1]) {
    await p.evaluate(({ a, on, id, param, base }) => { const L = window.__lab; L.TESTS.__s = { name: 's', p: { ...JSON.parse(base), [param]: a } }; L.setCorrectives(true); for (const c of L.ch.corr.list) if (c.def.id === id) c.off = !on; Object.assign(L.S, { mode: 'test', test: '__s', play: false, fit: null }); }, { a, on, id, param, base });
    await p.waitForTimeout(300);
    await p.evaluate(({ bone, half }) => { const L = window.__lab, h = L.rig.H[L.rig.idx[bone]], w = +half; L.S.viewOverride = [h[0] - w, h[1] - w * 0.82, h[0] + w, h[1] + w * 0.82]; L.S.fit = null; }, { bone, half });
    await p.waitForTimeout(500); await p.locator('#stage').screenshot({ path: `${out}/${a}_${on ? 'avec' : 'sans'}.png` });
  }
  await p.evaluate((id) => { for (const c of window.__lab.ch.corr.list) if (c.def.id === id) c.off = false; }, id);
  console.log(logs.join('\n') || 'ok'); await b.close();
})();
