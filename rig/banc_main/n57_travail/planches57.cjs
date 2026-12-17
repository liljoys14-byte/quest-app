// N.57 : captures des planches (processeur / carte graphique, niveaux de détail, compression de la pulpe) et des animations comparatives. node planches57.cjs <main_gpu.html> <comp.html> <dossier>
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const [,,fg,fc,out]=process.argv;fs.mkdirSync(out,{recursive:true});
let p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));await p.goto('file://'+fg);await p.waitForFunction('window.__pret',{timeout:180000});
const base={rapide:true,resolveur:true,cache:false,local:true,tri:true,maille:1};
await p.evaluate(()=>{__main.taille(300,300,2);__main.aff({deux:false,normalesGPU:true});__main.vue({x0:-220,y0:330,w:1300,h:1300})});
// 1 processeur / carte graphique
let L=[];for(const mode of ["manga","geometrie"])for(const [c,r] of [["Poing fermé",-45],["Prise d'une barre",180],["Poing, poignet en extension, avant-bras tourné",-45]])for(const g of [false,true]){const u=await p.evaluate(([mode,c,r,g,base])=>{__main.mode(mode);__main.opt(Object.assign({gpu:g},base));__main.set(c,1,r);return __main.url()},[mode,c,r,g,base]);L.push({o:g?"carte graphique":"processeur",c,r,u})}
fs.writeFileSync(out+'/p1.json',JSON.stringify(L));
// 2 niveaux de détail (carte graphique)
L=[];for(const [c,r] of [["Poing fermé",-45],["Main ouverte",0]])for(const ma of [1,1.5,2,3]){const u=await p.evaluate(([c,r,ma,base])=>{__main.mode("manga");__main.opt(Object.assign({},base,{gpu:true,maille:ma}));__main.set(c,1,r);return [__main.url(),MESH.nv]},[c,r,ma,base]);L.push({o:"maille "+ma+" ("+u[1]+" sommets)",c,r,u:u[0]})}
fs.writeFileSync(out+'/p2.json',JSON.stringify(L));
// animations : processeur à gauche, carte graphique à droite
await p.evaluate(base=>{__main.opt(Object.assign({},base,{maille:1,gpu:false}));__main.mode("manga")},base);
for(const [nom,c,r,n] of [["poing","Poing fermé",-45,24],["barre","Prise d'une barre",180,24],["avant_bras","Rotation de l'avant-bras",-45,20],["poing_poignet","Poing, poignet en extension, avant-bras tourné",0,24]]){fs.mkdirSync(out+'/'+nom,{recursive:true});for(let i=0;i<n;i++)for(const g of [0,1]){const u=await p.evaluate(([c,t,r,g])=>{__main.opt({gpu:!!g});__main.set(c,t,r);return __main.url()},[c,i/(n-1),r,g]);fs.writeFileSync(`${out}/${nom}/f${String(i).padStart(3,'0')}_${g}.png`,Buffer.from(u.split(',')[1],'base64'))}}
await p.close();
// 3 compression de la pulpe (banc anatomique N.56 + règle proportionnelle)
p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));await p.goto('file://'+fc);await p.waitForFunction('window.__pret',{timeout:180000});
L=await p.evaluate(()=>{__main.taille(300,300,2);__main.mode("geometrie");__main.vue({x0:-220,y0:330,w:1300,h:1300});const L=[];for(const r of [180,90])for(const [nom,reg] of [["aucune souplesse",{pulpe:0,pulpeK:0}],["constante 10 px (N.56)",{pulpe:10,pulpeK:0}],["0,35 × demi-diamètre du doigt",{pulpe:10,pulpeK:.35,pulpeDoigt:true}]]){Object.assign(ANAT,reg);__main.set("Main ouverte",1,r);__main.set("Poing fermé",1,r);L.push({o:nom,c:"Poing fermé",r,u:__main.url()})}return L});
fs.writeFileSync(out+'/p3.json',JSON.stringify(L));await b.close()})();
