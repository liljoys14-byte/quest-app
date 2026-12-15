// Rendu 1:1 (1086×1448) du rig dans une pose donnée, sans membres éloignés ni ombre : sert de BASE DE RETOUCHE pour une
// ressource dessinée (le dessin garde alors les proportions et la pose exactes du rig). Usage :
//   node tests/pose_native.cjs <url> <sortie.png> '<pose JSON>' [ids de correctifs à couper, séparés par des virgules] [couches seules, ex. "bras proche"] ; FAR=1 garde les membres éloignés
const { chromium } = require('playwright');
(async () => {
  const [url, out, pose, off = '', only = ''] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1100, height: 1460 }, deviceScaleFactor: 1 });
  await p.goto(url); await p.waitForFunction(() => window.__lab, null, { timeout: 60000 });
  await p.evaluate(({ pose, off, only, far }) => { const st = document.querySelector('#stage'); st.style.cssText = 'position:fixed;left:0;top:0;width:1086px;height:1448px;z-index:9';
    const L = window.__lab, S = L.S; L.TESTS.__n = { name: 'n', p: JSON.parse(pose) }; L.setCorrectives(true); for (const c of L.ch.corr.list) if (off.split(',').includes(c.def.id)) c.off = true;
    S.noShadow = true; L.ch.drawLayers.forEach((l) => { if ((!far && (l.provisional || l.eloigne)) || (only && !only.split(',').includes(l.name))) l.hidden = true; }); Object.assign(S, { mode: 'test', test: '__n', play: false, viewOverride: [0, 0, 1086, 1448], fit: null }); }, { pose, off, only, far: !!process.env.FAR });
  await p.waitForTimeout(2500); await p.screenshot({ path: out, clip: { x: 0, y: 0, width: 1086, height: 1448 }, timeout: 120000 }); await b.close();
})();
