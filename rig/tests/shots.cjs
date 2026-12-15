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
  for (const [c, ts] of Object.entries({ squat: [0, 0.6, 1.2, 1.8, 2.1, 2.6, 3.2, 4], hinge: [0, 2], calf: [0, 0.75, 1.5, 2.25], run: [0, .18, .36, .54], kick: [0.6, 0.9] })) for (const t of ts) res[`${c}_${t}`] = await shot(`clip_${c}_${t}`, { mode: 'clip', clip: c, t });
  // fond sombre : squat bas et pompe
  for (const bg of ['bleu nuit', 'noir']) { await p.selectOption('#bg', bg); const k = bg.replace(' ', '_');
    res['sombre_squat_' + k] = await shot('sombre_squat_' + k, { mode: 'clip', clip: 'squat', t: 2.1 }); res['sombre_pompe_' + k] = await shot('sombre_pompe_' + k, { mode: 'test', test: 'pompe' }); }
  await p.selectOption('#bg', 'blanc');
  // modes de contraintes sur le test genou 140°
  for (const m of ['anatomique', 'debogage', 'artistique']) { await p.selectOption('#cmode', m); res['cmode_' + m] = await shot('cmode_genou_' + m, { mode: 'test', test: 'genou' }); }
  // ROBUSTESSE : redimensionnements répétés (les anciennes cibles doivent être libérées)
  await p.click('#resz'); await p.waitForTimeout(4000);
  res.resize = await p.evaluate(() => ({ note: window.__lab.S.note, stats: window.__lab.R.stats, gpuMB: window.__lab.R.gpuBytes() / 1048576 }));
  // ROBUSTESSE : perte puis restauration du contexte WebGL
  await p.click('#lose'); await p.waitForTimeout(300); const during = await p.evaluate(() => ({ lost: window.__lab.R.lost, drawn: window.__lab.S.stats.drawn }));
  await p.waitForTimeout(1800); const after = await p.evaluate(() => ({ lost: window.__lab.R.lost, drawn: window.__lab.S.stats.drawn, stats: window.__lab.R.stats }));
  res.contextLoss = { during, after }; await shot('apres_restauration_contexte', { mode: 'test', test: 'neutre' });
  // CHARGE : 1, 2, 4, 8 personnages indépendants (squat déphasé), textures partagées
  res.charge = {};
  for (const n of ['1', '2', '4', '8']) { await p.selectOption('#nchar', n); await p.evaluate(() => { const S = window.__lab.S; S.mode = 'clip'; S.clip = 'squat'; S.play = true; S.fit = null; S.ftimes = []; S.cpu = []; }); await p.waitForTimeout(3500);
    res.charge[n] = await p.evaluate(() => { const S = window.__lab.S, st = (a) => { const b = [...a].sort((x, y) => x - y), N = b.length, pc = (q) => b[Math.min(N - 1, Math.floor(N * q))]; return { n: N, moyenne: +(b.reduce((x, y) => x + y, 0) / N).toFixed(2), mediane: +pc(.5).toFixed(2), p95: +pc(.95).toFixed(2), p99: +pc(.99).toFixed(2), pire: +b[N - 1].toFixed(2) }; };
      return { image_ms: st(S.ftimes), cpu_ms: st(S.cpu), gpu: window.__lab.R.tq ? window.__lab.R.gpuMs : 'non mesurable (extension absente)', gpuMB: +(window.__lab.R.gpuBytes() / 1048576).toFixed(1), personnages: window.__lab.R.chars.length }; });
    if (n === '4') await p.locator('#stage').screenshot({ path: `${out}/charge_4_personnages.png` }); }
  await p.selectOption('#nchar', '1');
  // mesure de cadence en lecture (logiciel SwiftShader : NON représentatif d'un téléphone)
  await p.evaluate(() => { const S = window.__lab.S; S.mode = 'clip'; S.clip = 'squat'; S.play = true; S.fit = null; }); await p.waitForTimeout(3000);
  res.perf = await p.evaluate(() => JSON.stringify(window.__lab.S.stats));
  require('fs').writeFileSync(`${out}/results.json`, JSON.stringify({ res, logs }, null, 1));
  console.log(logs.slice(0, 20).join('\n')); console.log(res.perf); await b.close();
})();
