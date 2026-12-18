// N.61 étape 6 : registre géométrique le long des TRANSITIONS (pas de 10 %), pour chaque configuration : profondeur maximale et ligne maximale rencontrées sur le trajet,
// et l'étape où elles surviennent (le registre à 50 / 100 % ne voit pas les états intermédiaires). node trajet_geo.cjs banc '[{"nom":..,"N61":{..}},..]' sortie.json
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
const r=await p.evaluate((V)=>{__main.opt({gpu:false});Object.assign(__main.CX,{cache:false});const N0=Object.assign({},__main.N61),o={};
 for(const v of V){Object.assign(__main.N61,N0,v.N61||{});TH61.V=null;const res={};for(const c of Object.keys(__main.CONFIG)){let pm=0,pt=0,lm=0,lt=0;for(let i=1;i<=10;i++){const t=i/10;__main.set("Main ouverte",1,0);__main.set(c,t,0);const R=autoInter(MAINS[0].M.loc,{});if(R.profondeur_px>pm){pm=R.profondeur_px;pt=t}if(R.longueur_rel>lm){lm=R.longueur_rel;lt=t}}res[c]={prof:+pm.toFixed(1),a:pt,ligne:+(lm*100).toFixed(1),b:lt}}o[v.nom]=res}return o},JSON.parse(process.argv[3]));
fs.writeFileSync(process.argv[4],JSON.stringify(r,null,1));const n=Object.keys(r);console.log("configuration".padEnd(46)+n.map(x=>x.padStart(18)).join(""));
for(const c of Object.keys(r[n[0]])){console.log(c.slice(0,45).padEnd(46)+n.map(x=>(r[x][c].prof+" px @"+Math.round(r[x][c].a*100)+"%").padStart(18)).join(""))}await b.close()})().catch(e=>{console.error(e);process.exit(1)});
