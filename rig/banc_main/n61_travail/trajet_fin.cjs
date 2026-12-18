// N.61 étape 7 : trajets FINS (pas de 2 %), ALLER (ouverte → configuration) et RETOUR (configuration → ouverte) sans remise à zéro entre deux pas,
// pour une liste de configurations ; profondeur et ligne maximales et leur position. Variante de poids : variable POIDS61 (au chargement).
// intervalle restreint : variables T0, T1 (fractions du trajet)
// node trajet_fin.cjs banc '[{"nom":..,"N61":{..}}]' 'config1;config2' sortie.json [pas]
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
const r=await p.evaluate(([V,C,pas,t0,t1])=>{__main.opt({gpu:false});Object.assign(__main.CX,{cache:false});const N0=Object.assign({},__main.N61),o={};const n=Math.round((t1-t0)/pas),tt=i=>t0+(t1-t0)*i/n;
 for(const v of V){Object.assign(__main.N61,N0,v.N61||{});TH61.V=null;const res={};for(const c of C){const A=[],Rt=[];__main.set("Main ouverte",1,0);
   __main.set(c,t0,0);for(let i=0;i<=n;i++){__main.set(c,tt(i),0);const R=autoInter(MAINS[0].M.loc,{});A.push([+R.profondeur_px.toFixed(1),+(R.longueur_rel*100).toFixed(1)])}
   for(let i=n;i>=0;i--){__main.set(c,tt(i),0);const R=autoInter(MAINS[0].M.loc,{});Rt.push([+R.profondeur_px.toFixed(1),+(R.longueur_rel*100).toFixed(1)])}Rt.reverse();
   const mx=L=>{let m=0,k=0;L.forEach((q,i)=>{if(q[0]>m){m=q[0];k=i}});return [m,tt(k)]},hy=Math.max(...A.map((q,i)=>Math.abs(q[0]-Rt[i][0])));
   res[c]={aller:A,retour:Rt,max_aller:mx(A),max_retour:mx(Rt),ligne_max:Math.max(...A.map(q=>q[1])),hysteresis_px:+hy.toFixed(1)}}o[v.nom]=res}return o},[JSON.parse(process.argv[3]),process.argv[4].split(';'),+(process.argv[6]||.02),+(process.env.T0||0),+(process.env.T1||1)]);
fs.writeFileSync(process.argv[5],JSON.stringify(r));for(const v in r){console.log("== "+v+(process.env.POIDS61?" poids "+process.env.POIDS61:""));for(const c in r[v]){const q=r[v][c];console.log("  "+c.padEnd(40)+" aller max "+q.max_aller[0]+" px @"+Math.round(q.max_aller[1]*100)+"%  retour max "+q.max_retour[0]+" @"+Math.round(q.max_retour[1]*100)+"%  ligne max "+q.ligne_max+"%  écart aller/retour "+q.hysteresis_px+" px")}}await b.close()})().catch(e=>{console.error(e);process.exit(1)});
