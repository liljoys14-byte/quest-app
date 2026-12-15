// Assemble le laboratoire en UN fichier HTML autonome (modules + textures WebP en base64).
// Usage : node tools/bundle.mjs <sortie.html>   (après tools/webp.py)
import fs from "fs"; import path from "path";
const R = path.dirname(new URL(import.meta.url).pathname) + "/..";
const order = [["anatomy", "src/anatomy.js"], ["hand", "src/hand.js"], ["rig", "src/rig.js"], ["skin", "src/skin.js"], ["correctives", "src/correctives.js"], ["diagnose", "src/diagnose.js"], ["textile", "src/textile.js"], ["main_garcon_profil", "src/main_garcon_profil.js"], ["character", "src/character.js"], ["render", "src/render.js"], ["anim", "src/anim.js"], ["view_garcon_profil", "src/view_garcon_profil.js"], ["lab", "lab.js"]];
let js = "const __m={};\n";
for (const [name, file] of order) {
  let s = fs.readFileSync(`${R}/${file}`, "utf8"); const ex = [];
  s = s.replace(/import\s*\{([^}]+)\}\s*from\s*"\.\/(?:src\/)?([\w_]+)\.js";/g, (_, names, mod) => `const {${names}} = __m["${mod}"];`);
  s = s.replace(/export\s+(const|function|class|let)\s+([A-Za-z_$][\w$]*)/g, (_, k, n) => { ex.push(n); return `${k} ${n}`; });
  s = s.replace(/export\s*\{([^}]+)\};?/g, (_, names) => { ex.push(...names.split(",").map((x) => x.trim()).filter(Boolean)); return ""; });
  js += `__m["${name}"]=(()=>{\n${s}\nreturn {${ex.join(",")}};})();\n`;
}
const tex = {}; for (const k of ["body", "arm", "ref"]) { const f = `${R}/dist/${k}.webp`; tex[k] = "data:image/webp;base64," + fs.readFileSync(f).toString("base64"); }
for (const [k, f] of [["bodySkin", "body_nu"], ["equip_short", "equip_short"], ["equip_short_ample", "equip_short_ample"], ["leg_far", "leg_far"], ["arm_far", "arm_far"]]) tex[k] = "data:image/webp;base64," + fs.readFileSync(`${R}/assets/garcon_profil/${f}.webp`).toString("base64");   // corps sans équipement + short séparé
for (const k of ["palm", "index", "middle", "ring", "little", "thumb"]) tex["main_" + k] = "data:image/webp;base64," + fs.readFileSync(`${R}/assets/garcon_profil/main/${k}.webp`).toString("base64");   // main articulée
// correctifs « sprite » : données + texture intégrées (window.__CORR)
const corr = {}; for (const k of ["corr_S03a", "corr_S03b", "corr_S03a_tronc", "corr_S03b_tronc", "corr_S08", "corr_S08_ns", "stars_body", "corr_S12", "corr_S12_ns", "stars_arm", "corr_S10", "corr_S10_ns", "corr_S11", "corr_S11_ns", "corr_S13", "corr_S13_ns", "plis_V01", "stars_body_nu"]) { const j = `${R}/assets/garcon_profil/${k}.json`, t = `${R}/assets/garcon_profil/${k}.webp`; if (fs.existsSync(j) || fs.existsSync(t)) corr[k] = { json: fs.existsSync(j) ? JSON.parse(fs.readFileSync(j)) : null, tex: fs.existsSync(t) ? "data:image/webp;base64," + fs.readFileSync(t).toString("base64") : null }; }
let html = fs.readFileSync(`${R}/lab.html`, "utf8");
html = html.replace('<script type="module" src="./lab.js"></script>', `<script>window.__TEX=${JSON.stringify(tex)};window.__CORR=${JSON.stringify(corr)};</script>\n<script>\n${js}\n</script>`);
fs.writeFileSync(process.argv[2] || `${R}/dist/lab_standalone.html`, html); console.log("ok", (html.length / 1024).toFixed(0), "Ko");
