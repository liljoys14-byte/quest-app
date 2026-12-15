// Fidélité de la pose de référence (directive §57) : rendu 1:1 de la pose neutre vs image maîtresse P00.
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2] || '/tmp/fid.png';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 1460 }, deviceScaleFactor: 1 });
  await p.goto(process.argv[3] || 'http://localhost:8765/lab.html'); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 });
  await p.evaluate(() => { const st = document.querySelector('#stage'); st.style.cssText = 'position:fixed;left:0;top:0;width:1086px;height:1448px;z-index:9';
    const S = window.__lab.S; S.mode = 'test'; S.test = 'neutre'; S.play = false; S.viewOverride = [0, 0, 1086, 1448]; S.fit = null; });
  const variant = process.argv[4] || 'complet';   // 'sans_eloignes' : isole le moteur des placeholders éloignés et de l'ombre
  if (variant === 'sans_eloignes') await p.evaluate(() => { const L = window.__lab; L.S.noShadow = true; L.ch.layers.forEach((l) => { if (l.provisional || l.eloigne) l.hidden = true; }); });
  await p.waitForTimeout(2500); await p.screenshot({ path: out, clip: { x: 0, y: 0, width: 1086, height: 1448 }, timeout: 120000 }); await b.close();
})();
