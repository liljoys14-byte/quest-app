// N.61 : origine des auto-intersections de la main ouverte (au repos), par catégorie : longueur de ligne, profondeur maximale (px et fraction du demi-diamètre local)
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]||'/home/user/quest-app/rig/dist/main_n60.html');await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
console.log(await p.evaluate(()=>{__main.CX.cache=false;__main.opt({gpu:false});__main.set("Main ouverte",1,0);const m=MAINS[0];const o=[];
 for(const [nom,P] of [["repos du maillage (MESH.repos)",MESH.repos],["main ouverte (pose calculée)",m.M.loc],["extraction (avant lissage des attaches)",MESH.extraction]]){const R=autoInter(P,{detail:true});o.push(nom+" : paires "+R.paires+", ligne "+(R.longueur_rel*100).toFixed(2)+" %, profondeur max "+R.profondeur_px.toFixed(2)+" px");
  for(const [k,v] of Object.entries(R.longueurs).sort((a,b)=>b[1]-a[1]).slice(0,8))o.push("   "+k+" : ligne "+(v*100).toFixed(2)+" %, profondeur "+(R.profondeurs[k]*629).toFixed(2)+" px")}
 return o.join("\n")}));await b.close()})();
