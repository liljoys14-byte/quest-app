// Captures reproductibles (régression visuelle, directive §61) + mesures. Usage : node tests/shots.cjs <url> <dossier>
const { chromium } = require('playwright');
(async () => {
  const url = process.argv[2] || 'http://localhost:8765/lab.html', out = process.argv[3] || '/tmp/shots';
  require('fs').mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
  const logs = []; p.on('console', (m) => logs.push(m.type() + ' ' + m.text())); p.on('pageerror', (e) => logs.push('ERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  const set = async (o) => { await p.evaluate((o) => { const S = window.__lab.S; Object.assign(S, o); S.fit = null; S.play = false; }, o); await p.waitForTimeout(700); };
  const shot = async (name, o) => { await set(o); await p.locator('#stage').screenshot({ path: `${out}/${name}.png` }); const st = await p.evaluate(() => document.querySelector('#status').innerText); return st; };
  const res = {};
  for (const bg of ['blanc', 'bleu nuit']) {
    await p.selectOption('#bg', bg);
    res[`neutre_${bg}`] = await shot(`neutre_${bg.replace(' ', '_')}`, { mode: 'test', test: 'neutre' });
  }
  await p.selectOption('#bg', 'blanc');
  for (const t of Object.keys(await p.evaluate(() => window.__lab.TESTS))) res['test_' + t] = await shot('test_' + t, { mode: 'test', test: t });
  for (const [c, ts] of Object.entries({ squat: [0, 1, 2.1, 3], hinge: [0, 2], run: [0, .18, .36, .54], kick: [0.6, 0.9] })) for (const t of ts) res[`${c}_${t}`] = await shot(`clip_${c}_${t}`, { mode: 'clip', clip: c, t });
  // mesure de cadence en lecture (logiciel SwiftShader : NON représentatif d'un téléphone)
  await p.evaluate(() => { const S = window.__lab.S; S.mode = 'clip'; S.clip = 'squat'; S.play = true; S.fit = null; }); await p.waitForTimeout(3000);
  res.perf = await p.evaluate(() => JSON.stringify(window.__lab.S.stats));
  require('fs').writeFileSync(`${out}/results.json`, JSON.stringify({ res, logs }, null, 1));
  console.log(logs.slice(0, 20).join('\n')); console.log(res.perf); await b.close();
})();
