// Extrait des bancs N.53 et N.54 les maillages AU REPOS et les repères nécessaires aux coupes. Usage : node sections54.cjs <N53.html> <N54.html> <sortie.json>
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const R={};
for(const [nom,f] of [['N53',process.argv[2]],['N54',process.argv[3]]]){const p=await b.newPage();await p.goto('file://'+f);await p.waitForFunction('window.__pret',{timeout:120000});
 R[nom]=await p.evaluate(()=>{const o={pieces:{},doigts:{}};for(const q of __main.PIECES){if(q.equipement)continue;o.pieces[q.nom]={rest:q.groupe&&q.nom!=='palm'?null:Array.from(q.rest),I:Array.from(q.I)}}
  for(const n of __main.NOMS){const c=__main.CH[n];o.doigts[n]={J:c.J,L:c.L,A:c.A,z0:c.z0||0}}o.stations=__main.ST;o.t=__main.STt;o.infos=__main.infos;o.pivots=__main.pivots||null;return o});await p.close()}
fs.writeFileSync(process.argv[4],JSON.stringify(R));await b.close()})();
