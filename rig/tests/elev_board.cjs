// Planche de TOUTE la plage d'élévation du bras (Kenny, 15/12 11h27) : avant (rayon fixe, sans correctif) / après.
// Usage : node tests/elev_board.cjs <url> <dossier> [angles séparés par des virgules]
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const url = process.argv[2], out = process.argv[3]; fs.mkdirSync(out, { recursive: true });
  const A = (process.argv[4] || '0,30,45,60,75,90,110,135,160,180').split(',').map(Number);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 }); const logs = []; p.on('pageerror', (e) => logs.push('ERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => { window.__lab.S.noShadow = true; });
  const info = {};
  for (const m of (process.argv[5] || 'avant,apres').split(',')) for (const a of A) {
    await p.evaluate(({ a, m }) => { const L = window.__lab; L.TESTS.__el = { name: 'élévation ' + a, p: { 'arm_l.elev': a } }; L.ch.softInner = m !== 'avant'; L.setCorrectives(m !== 'avant'); Object.assign(L.S, { mode: 'test', test: '__el', play: false, fit: null, viewOverride: [250, -40, 850, 640] }); }, { a, m });
    await p.waitForTimeout(650); await p.locator('#stage').screenshot({ path: `${out}/el_${String(a).padStart(3, '0')}_${m}.png` });
    info[`${a}_${m}`] = await p.evaluate(() => { const L = window.__lab, r = L.rig; return { scapH: r.H[r.idx.scap_l], humH: r.H[r.idx.humerus_l], phi: +(r.phi[r.idx.humerus_l] * 57.2958).toFixed(1), corr: L.ch.corr.stats }; });
  }
  fs.writeFileSync(`${out}/info.json`, JSON.stringify({ info, logs }, null, 1)); console.log(logs.join('\n') || 'ok'); await b.close();
})();
