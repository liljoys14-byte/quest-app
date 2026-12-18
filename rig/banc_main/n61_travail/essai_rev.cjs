// N.61 étape 3b : contacts simultanés. Pour quelques configurations, compare variantes de N61 : pénétration de chaque doigt dans le pouce avant/après,
// profondeur max de la peau, ligne, angles, coût du résolveur (ms par résolution, essais).
// node essai_rev.cjs banc '[{"nom":"N60"},{"nom":"rev1","N61":{"rev":true,"it":1}}]' "Poing,Pince pouce-majeur"
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);for(const f of (process.env.PROTO||'').split(',').filter(Boolean))await p.addScriptTag({content:fs.readFileSync(__dirname+'/'+f,'utf8')});await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
const V=JSON.parse(process.argv[3]),C=process.argv[4].split(',');
const r=await p.evaluate(([V,C])=>{__main.opt({gpu:false});const out=[];const N61d=Object.assign({},__main.N61),ANAT0=Object.assign({},ANAT),CX0=Object.assign({},__main.CX);
 for(const v of V){Object.assign(__main.N61,N61d,v.N61||{});Object.assign(__main.CX,CX0,{cache:false},v.CX||{});if(v.N60)Object.assign(__main.N60,v.N60);Object.assign(ANAT,ANAT0,v.ANAT||{});if(window.CP)Object.assign(CP,{c:0},v.CP||{});if(window.CPE)Object.assign(CPE,{on:false},v.CPE||{});if(window.TR)Object.assign(TR,{on:false},v.TR||{});if(window.PP)Object.assign(PP,{on:false},v.PP||{});if(window.TP)Object.assign(TP,{on:false},v.TP||{});if(window.PT)Object.assign(PT,{on:false},v.PT||{});if(window.CMC)Object.assign(CMC,{on:false},v.CMC||{});for(const n of NOMS){CH[n].ech59=null;CH[n]._rP=undefined}if(window.TH61)TH61.V=null;
  for(const c of C){__main.set("Main ouverte",1,0);__main.set(c,1,0);const P=MAINS[0].M.loc;const R=autoInter(P,{detail:true,parCat:{}});const A=__main.rapport();
   const pose=poseT(c,1);const N59=__main.N59;const e0=N59.essais;let t=performance.now();for(let i=0;i<20;i++)__main.resout(pose,null);const ms=(performance.now()-t)/20,es=(N59.essais-e0)/20;
   const ang={};for(const n of NOMS)ang[n]=A[n].angles_deg.slice(0,3).map(x=>Math.round(x*10)/10);
   const top=Object.entries(R.profondeurs).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,d])=>k+" "+(d*629).toFixed(1));
   out.push({cpe:window.CPE?CPE.dbg:null,v:v.nom,c,ligne:+(R.longueur_rel*100).toFixed(1),prof:+R.profondeur_px.toFixed(1),ms:+ms.toFixed(3),essais:+es.toFixed(1),pouce:__main.N61.dernier,ang,top})}}
 return out},[V,C]);for(const x of r)console.log(JSON.stringify(x));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
