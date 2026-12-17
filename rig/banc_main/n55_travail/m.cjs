// métriques rapides : node m.cjs [fichier] ; EVAL optionnel exécuté avant
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1300,height:1000}});p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file:///home/user/quest-app/rig/'+(process.env.FICHIER||'dist/main_consolidee.html')+(process.env.HASH||''));await p.waitForFunction('window.__pret',{timeout:120000});
if(process.env.EVAL)await p.evaluate(process.env.EVAL);
const cfgs=(process.env.CFG||"Poing fermé|Main semi-fermée|Opposition du pouce|Annulaire fermé seul|Prise d'une barre").split('|');
for(const c of cfgs){const r=await p.evaluate(c=>{__main.set(c,1,0);const g=__main.controle(0),s=__main.intersectionsSurfaces(0);return {g,s}},c);
 if(process.env.BRUT){console.log(JSON.stringify(r).slice(0,+process.env.BRUT));continue}
 const g=r.g,s=r.s,sum=o=>Object.values(o||{}).reduce((a,b)=>a+b,0),pm=g.pieces.main;let vmin=[9,''],vmax=[0,''];const ens={};for(const f in g.volumes_locaux){for(const k in g.volumes_locaux[f]){const v=g.volumes_locaux[f][k].rel;if(k==='ensemble'){ens[f]=v;continue}if(k==='MCP'||k==='base (CMC)')continue;if(v<vmin[0])vmin=[v,f+' '+k];if(v>vmax[0])vmax=[v,f+' '+k]}}
 let enf=[0,''];for(const k in g.intersections)if(g.intersections[k]>enf[0])enf=[g.intersections[k],k];
 console.log(c.padEnd(22),'vol',pm.volume_rel,'zone',vmin.join(' '),'/',vmax.join(' '),'| ens',Object.values(ens).join(' '),'| étir',pm.etirement_arete_max,'rac p99',g.racines.etirement_p99,'max',g.racines.etirement_max,'| ret',pm.triangles_retournes_doigt,pm.triangles_retournes_paume,'| X dans',sum(s.dans_un_doigt),'entre',sum(s.entre_doigts),'paume',sum(s.doigt_contre_paume),'pp',s.dans_la_paume_ou_l_avant_bras,'tri',s.triangles_en_cause,'| enf',enf.join(' '),'| n60',g.normales.doigts.aretes_a_plus_de_60_deg,g.normales.raccords.aretes_a_plus_de_60_deg)}
await b.close()})();
