// N.61 : registre géométrique de toutes les configurations (à 50 % et 100 % de la transition) : ligne d'intersection (% de la main), profondeur maximale (px),
// part de la ligne classée CONTACT selon plusieurs seuils de profondeur (fractions du demi-diamètre local moyen d'un doigt, 40 px) ; mesures brutes conservées.
// node registre_geo.cjs banc '{"CX":{},"ANAT":{}}' sortie.json
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
const r=await p.evaluate(va=>{__main.opt({gpu:false});Object.assign(__main.CX,va.CX||{},{cache:false});Object.assign(ANAT,va.ANAT||{});if(va.N60)Object.assign(__main.N60,va.N60);if(va.N61)Object.assign(__main.N61,va.N61);if(va.OPT)__main.opt(va.OPT);for(const n of NOMS){CH[n].ech59=null;CH[n]._rP=undefined}
 const I=MESH.I,vol=P=>{let v=0;for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3;v+=P[a]*(P[b+1]*P[c+2]-P[b+2]*P[c+1])-P[a+1]*(P[b]*P[c+2]-P[b+2]*P[c])+P[a+2]*(P[b]*P[c+1]-P[b+1]*P[c])}return v/6},V0=vol(MESH.anc);const out={};for(const c of Object.keys(__main.CONFIG))for(const t of [.5,1]){__main.set("Main ouverte",1,0);__main.set(c,t,0);const P=MAINS[0].M.loc;const pr=[];const R=autoInter(P,{detail:true,parCat:{}});
  const A=__main.rapport();const ang={};for(const n of NOMS)ang[n]=A[n].angles_deg.slice(0,3).map(x=>Math.round(x*10)/10);
  out[c+" | "+(t*100)+" %"]={ligne:R.longueur_rel,prof:R.profondeur_px,volume_rel:+(vol(P)/V0).toFixed(5),cats:Object.fromEntries(Object.entries(R.longueurs).map(([k,v])=>[k,[v,R.profondeurs[k]*629]])),ang}}
 return out},JSON.parse(process.argv[3]||'{}'));fs.writeFileSync(process.argv[4],JSON.stringify(r));console.log(Object.keys(r).length+" lignes");await b.close()})().catch(e=>{console.error(e);process.exit(1)});
