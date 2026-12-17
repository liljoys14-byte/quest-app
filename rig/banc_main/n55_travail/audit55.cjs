// Audit N.55 de la main consolidée (protocole de N.53 et N.54 inchangé : mêmes 1 215 images de référence puis les 30 de l'option, mêmes séries, mêmes numéros ; séries N.55 ajoutées à la fin) : chaque valeur écrite ici est MESURÉE par le banc (géométrie) ou relue dans l'image. Aucune valeur n'est inscrite à la main, aucun seuil de N.52 n'est modifié.
// Usage : node audit54.cjs <chemin absolu du banc> <dossier de sortie> [partiel]
//   partiel : seulement les séries qui existent aussi pour N.52 (rotation complète, contour et liseré, performances) : sert à mesurer N.52 avec les mêmes outils.
const {chromium}=require('playwright');const fs=require('fs');const file=process.argv[2],out=process.argv[3],partiel=process.argv[4]==='partiel';fs.mkdirSync(out,{recursive:true});
(async()=>{
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1300,height:1000}});const err=[];p.on('pageerror',e=>{err.push(e.message);console.log('PE '+e.message)});
await p.goto('file://'+file);await p.waitForFunction('window.__pret',{timeout:120000});await p.evaluate(()=>{if(__main.mode)__main.mode('manga')});
const tousNoms=await p.evaluate(()=>Object.keys(__main.CONFIG)),noms=tousNoms.slice(0,22),nouveaux=tousNoms.slice(22);const L=[];let n=0;
const sauve=(u,f)=>fs.writeFileSync(out+'/'+f,Buffer.from(u.split(',')[1],'base64'));
async function pose(serie,val,cfg,t,vues,geo,vis,plus){
  for(const v of vues){const id=String(n++).padStart(4,'0');
    const r=await p.evaluate(([cfg,t,v,geo,vis,plus])=>{__main.set(cfg,t,v);return {i:__main.idURL(),a:__main.alphaURL(),c:__main.url(),g:geo?__main.controle(0):null,vis:vis?__main.visibilite():null,pose:__main.pose(),
      surf:plus&&__main.intersectionsSurfaces?__main.intersectionsSurfaces(0):null,uv:plus&&__main.etirementTexture?__main.etirementTexture(0):null}},[cfg,t,v,geo&&v===vues[0],vis,plus&&v===vues[0]]);
    sauve(r.a,'a'+id+'.png');sauve(r.i,'i'+id+'.png');sauve(r.c,'c'+id+'.png');L.push({id,serie,val,vue:v,pose:r.pose,geometrie:r.g,visibilite:r.vis,surfaces:r.surf,texture:r.uv})}}
const C=await p.evaluate(()=>__main.CONFIG),F=C['Poing fermé'],mix=(a,b)=>Object.assign({},a,b);
if(!partiel){
// 1. cadre général : les configurations demandées, leurs transitions et les vues (protocole de N.52, inchangé)
await p.evaluate(()=>{__main.taille(440,440,1);__main.vue({x0:-220,y0:330,w:1300,h:1300});__main.aff({lisere:false,sombre:true,os:false,deux:false})});
for(const c of noms)for(let i=0;i<=10;i++){const t=i/10,vues=(i===5||i===10)?[0,180,90,-90,45,-45]:[0,180];await pose('T · '+c,t,c,t,vues,true,i===10||i===5,i===5||i===10)}
// 2. cadre de N.50 et N.51 (400 × 486, vue dorsale) : séries comparables (protocole de N.52, inchangé)
await p.evaluate(()=>{__main.taille(400,486,1);__main.vue({x0:-60,y0:500,w:900,h:1094})});
for(let i=0;i<=20;i++)await pose('C · fermeture',i/20,mix(F,{"wrist.flex":-37/(i/20||1)}),i/20,[0],true,false);
for(let i=0;i<=18;i++){const f=-60+5*i;await pose('C · poignet_flexion',f,mix(F,{"wrist.flex":f}),1,[0],true,false)}
for(let i=0;i<=9;i++){const d=-20+5*i;await pose('C · poignet_inclinaison',d,mix(F,{"wrist.flex":-20,"wrist.dev":d}),1,[0],true,false)}
const seul={index:'Index fermé seul',middle:'Majeur fermé seul',ring:'Annulaire fermé seul',little:'Auriculaire fermé seul'};
for(const k in seul)for(let i=0;i<=10;i++)await pose('C · seul_'+k,i/10,mix(C[seul[k]],{"wrist.flex":-37/(i/10||1)}),i/10,[0],true,false);
for(const k in seul)for(let i=0;i<=10;i++)await pose('C · seul_aligne_'+k,i/10,C[seul[k]],i/10,[0],true,false);
for(let i=0;i<=10;i++)await pose('C · pouce_seul',i/10,mix(C['Pouce fermé seul'],{"wrist.flex":-37/(i/10||1)}),i/10,[0],true,false);
for(let i=0;i<=10;i++)await pose('C · index_tendu',i/10,mix(C['Index tendu'],{"wrist.flex":-37/(i/10||1)}),i/10,[0],true,false);
for(let i=0;i<=10;i++)await pose('C · fermeture_alignee',i/10,F,i/10,[0],true,false);
// 3. fermeture puis ouverture progressives, par pas de 2 % : angles réellement obtenus par le résolveur de contacts (continuité, aller contre retour)
const prog={};for(const c of tousNoms){prog[c]=await p.evaluate(c=>{const R=[];for(let s=0;s<=100;s++){const i=s<=50?s:100-s;__main.set(c,i/50,0);const r=__main.rapport(),o={t:i/50,sens:s<=50?'fermeture':'ouverture'};for(const k in r)o[k]=r[k].angles_deg.concat([r[k].ecart_ajoute_deg,r[k].avance_pouce]);R.push(o)}return R},c)}
fs.writeFileSync(out+'/progressif.json',JSON.stringify(prog));
}
// 4. rotation complète de la vue, par pas de 5° : stabilité de la silhouette et des pièces
await p.evaluate(()=>{__main.taille(440,440,1);__main.vue({x0:-220,y0:330,w:1300,h:1300});__main.aff({lisere:false,sombre:true,os:false,deux:false})});
for(const c of ['Main ouverte','Main semi-fermée','Poing fermé',"Prise d'une barre",'Écartement des doigts'])for(let r=0;r<360;r+=5)await pose('R · '+c,r,c,1,[r],false,false);
// 5. contour et liseré : six vues, liseré affiché, toile de 720
await p.evaluate(()=>{__main.taille(720,720,2);__main.aff({lisere:true})});
for(const c of ['Main ouverte','Main semi-fermée','Poing fermé','Rotation de l\'avant-bras'])await pose('L · '+c,1,c,1,[0,-45,-90,180,90,45],false,false);
// 5b. (N.54) stabilité de la fermeture et de la réouverture : positions de tous les sommets à la même étape, à l'aller et au retour, par pas de 2 %
if(!partiel){const stab={};for(const c of ['Poing fermé','Main semi-fermée',"Prise d'une barre",'Opposition du pouce','Pince pouce-index','Pince pouce-majeur',"Prise d'un haltère",'Appui de pompe','Main détendue']){stab[c]=await p.evaluate(c=>{const A=[];let mx=0,dep=0;for(let s=0;s<=100;s++){const i=s<=50?s:100-s;__main.set(c,i/50,0);const P=__main.loc();if(s<=50)A.push(Float32Array.from(P));else{const Q=A[i];for(let k=0;k<P.length;k++){const d=Math.abs(P[k]-Q[k]);if(d>mx)mx=d}}if(s>0&&s<=50){const Q=A[s-1];for(let k=0;k<P.length;k+=3){const d=Math.hypot(P[k]-Q[k],P[k+1]-Q[k+1],P[k+2]-Q[k+2]);if(d>dep)dep=d}}}return {ecart_max_aller_retour_px:mx,deplacement_max_d_un_sommet_par_pas_de_2pc_px:+dep.toFixed(2)}},c)}
fs.writeFileSync(out+'/stabilite.json',JSON.stringify(stab,null,1));
// 5c. (N.54) option « métacarpiens mobiles » activée : fermeture du poing, mêmes mesures
await p.evaluate(()=>{__main.taille(440,440,1);__main.aff({lisere:false,voute:true})});const n0=n;
for(let i=0;i<=10;i++)await pose('V · Poing fermé, métacarpiens mobiles',i/10,'Poing fermé',i/10,(i===5||i===10)?[0,180,90,-90,45,-45]:[0,180],true,false,i===5||i===10);
await p.evaluate(()=>{__main.aff({voute:false})})
// 5d. (N.55) nouvelles configurations : transitions par pas de 10 %, six orientations à mi-course et en fin de course
await p.evaluate(()=>{__main.taille(440,440,1);__main.vue({x0:-220,y0:330,w:1300,h:1300});__main.aff({lisere:false,sombre:true,os:false,deux:false,voute:false})});
for(const c of nouveaux)for(let i=0;i<=10;i++)await pose('N · '+c,i/10,c,i/10,(i===5||i===10)?[0,180,90,-90,45,-45]:[0,180],true,i===10||i===5,i===5||i===10);
// 5e. (N.55) option « métacarpiens mobiles » sur les prises : mêmes mesures, pour la comparaison avec et sans
await p.evaluate(()=>{__main.aff({voute:true})});
for(const c of ["Prise d'une barre","Prise d'un haltère"])for(let i=0;i<=10;i++)await pose('V · '+c+', métacarpiens mobiles',i/10,c,i/10,(i===5||i===10)?[0,180,90,-90,45,-45]:[0,180],true,false,i===5||i===10);
await p.evaluate(()=>{__main.aff({voute:false})})}
fs.writeFileSync(out+'/liste.json',JSON.stringify(L));
// 6. performances : deux mains actives, mesurées par le banc lui-même (protocole de N.52, inchangé)
const perf=await p.evaluate(()=>{const o={};__main.aff({lisere:true});for(const [w,ss] of [[440,1],[440,2],[720,2]]){__main.taille(w,w,ss);__main.vue({x0:-220,y0:330,w:1900,h:1300});__main.perf(20);o[w+'_x'+ss]=__main.perf(120)}
 if(__main.AFF&&'normalesGPU' in __main.AFF){__main.taille(440,440,2);__main.aff({normalesGPU:true});__main.perf(20);o['440_x2_normales_carte_graphique']=__main.perf(120);__main.aff({normalesGPU:false})}return o});
fs.writeFileSync(out+'/performances.json',JSON.stringify(perf,null,1));fs.writeFileSync(out+'/erreurs.json',JSON.stringify(err));
console.log(n,'images ;',err.length,'erreurs de page');console.log(JSON.stringify(perf['440_x2']));
await b.close();})();
