// équivalence géométrique : écart maximal des sommets entre « tout éteint » et chaque interrupteur, sur toutes les configurations et des étapes intermédiaires
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
const r=await p.evaluate(()=>{__main.taille(64,64,1);const R={};const jeux={rapide:{rapide:true},resolveur:{resolveur:true},local:{local:true},cache:{cache:true},tous:{rapide:true,resolveur:true,local:true,cache:true}};
 const off={rapide:false,resolveur:false,local:false,cache:false};const noms=Object.keys(CONFIG),E=[.25,.5,.8,.92,1];
 const ref={};__main.opt(off);for(const n of noms)for(const e of E){__main.set(n,e);ref[n+e]=Float32Array.from(MAINS[0].M.pos)}
 for(const j in jeux){__main.opt(Object.assign({},off,jeux[j]));let mx=0,ou="";for(const n of noms)for(const e of E){__main.set(n,e);const P=MAINS[0].M.pos,Q=ref[n+e];for(let i=0;i<P.length;i++){const d=Math.abs(P[i]-Q[i]);if(d>mx){mx=d;ou=n+" "+e}}}R[j]={ecart_max_px_natifs:+mx.toFixed(5),ou}}
 // cache : séquence avec retours sur la même pose et poignet seul
 __main.opt(Object.assign({},off,{cache:true}));let mx=0;const seq=[["Poing fermé",1],["Poing fermé",1],["Main ouverte",1],["Poing fermé",.5],["Prise d'une barre",1],["Prise d'une barre, poignet en extension",1],["Prise d'une barre",1],["Poing fermé",.5]];
 for(const [n,e] of seq){__main.set(n,e);const P=MAINS[0].M.pos,Q=ref[n+e];for(let i=0;i<P.length;i++)mx=Math.max(mx,Math.abs(P[i]-Q[i]))}R.cache_sequence={ecart_max_px_natifs:+mx.toFixed(5),compteurs:Object.assign({},__main.CACHE)};return R});
console.log(JSON.stringify(r,null,1));await b.close()})();
