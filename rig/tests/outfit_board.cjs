// Planche des TENUES : pour chaque image (pose fixe ou instant d'une animation), le corps seul puis chaque tenue demandée.
// Usage : node tests/outfit_board.cjs <url> <dossier> '<[[nom, {p: pose} | {clip, u}], ...]>' '<ids de tenues séparés par des virgules>' [demi-largeur de vue]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [url, out, frames, ids, hw = '330'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const logs = []; p.on('pageerror', (e) => logs.push('ERR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') logs.push('console ' + m.text()); });
  await p.goto(url); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => { const L = window.__lab; L.S.noShadow = true; L.setCorrectives(true); L.setTextile(true); });
  const all = ids.split(',');
  for (const [k, f] of JSON.parse(frames)) for (const id of ['corps', ...all]) {
    await p.evaluate(({ k, f, id, all, hw }) => { const L = window.__lab; for (const a of all) L.setEquip(a, false); if (id !== 'corps') L.setEquip(id, true);
      if (f.clip) Object.assign(L.S, { mode: 'clip', clip: f.clip, play: false, t: f.u * L.CLIPS[f.clip].dur, fit: null }); else { L.TESTS['__' + k] = { name: k, p: f.p }; Object.assign(L.S, { mode: 'test', test: '__' + k, play: false, fit: null }); }
      L.__hw = +hw; }, { k, f, id, all, hw });
    await p.waitForTimeout(300); await p.evaluate(() => { const L = window.__lab, h = L.rig.H[L.rig.idx.femur_l], w = L.__hw; L.S.viewOverride = [h[0] - w, h[1] - w * 0.6, h[0] + w, h[1] + w * 1.04]; });
    await p.waitForTimeout(450); await p.locator('#stage').screenshot({ path: `${out}/${id}_${k}.png` }); }
  console.log(logs.join('\n') || 'ok'); await b.close();
})();
