// N.61 étape 3b : repli de l'éminence thénar selon la largeur de la transition paume / pouce (FUSION.thenar, en rayons du pouce), peau reconstruite à chaque valeur.
// node fusion_thenar.cjs banc '[1.2,1.8,2.5]' "Pince pouce-majeur,..."
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [,,F,VJ,CJ]=process.argv;const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
for(const th of JSON.parse(VJ)){const p=await b.newPage();await p.addInitScript('window.__opt={"rapide":true,"resolveur":true,"cx":true};window.__fus61={thenar:'+th+'}');await p.goto('file://'+F);await p.waitForFunction('window.__pret',{timeout:180000});
 await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
 const r=await p.evaluate(C=>{__main.opt({gpu:false});Object.assign(__main.CX,{cache:false});return C.map(c=>{__main.set("Main ouverte",1,0);__main.set(c,1,0);const X=autoInter(MAINS[0].M.loc,{detail:true,parCat:{}});const ang=__main.rapport().thumb.angles_deg.slice(0,3).map(x=>Math.round(x));
  return c+" | ligne "+(X.longueur_rel*100).toFixed(1)+" prof "+X.profondeur_px.toFixed(1)+" | pouce "+ang+" | "+Object.entries(X.profondeurs).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([k,d])=>k+" "+(d*629).toFixed(1)).join(" ; ")})},CJ.split(','));
 console.log("FUSION.thenar = "+th);for(const l of r)console.log("  "+l);await p.close()}await b.close()})().catch(e=>{console.error(e);process.exit(1)});
