// Planche « équipement » : chaque pose rendue AVEC puis SANS un équipement (le corps sous la tenue apparaît).
// Usage : node tests/equip_board.cjs <url> <dossier> <id équipement> '<{nom: pose}>' [os de cadrage] [demi-largeur]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [url, out, id, poses, bone = 'femur_l', half = '260'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); const logs = []; p.on('pageerror', (e) => logs.push('ERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => { window.__lab.S.noShadow = true; });
  for (const [k, v] of Object.entries(JSON.parse(poses))) for (const on of [1, 0]) {
    await p.evaluate(({ k, v, on, id, bone, half }) => { const L = window.__lab; L.TESTS['__' + k] = { name: k, p: v }; L.setEquip(id, !!on); Object.assign(L.S, { mode: 'test', test: '__' + k, play: false, fit: null }); }, { k, v, on, id, bone, half });
    await p.waitForTimeout(300);
    await p.evaluate(({ bone, half }) => { const L = window.__lab, h = L.rig.H[L.rig.idx[bone]], w = +half; L.S.viewOverride = [h[0] - w, h[1] - w * 0.82, h[0] + w, h[1] + w * 0.82]; }, { bone, half });
    await p.waitForTimeout(500); await p.locator('#stage').screenshot({ path: `${out}/${k}_${on ? 'avec' : 'sans'}.png` });
  }
  await p.evaluate((id) => window.__lab.setEquip(id, true), id); console.log(logs.join('\n') || 'ok'); await b.close();
})();
