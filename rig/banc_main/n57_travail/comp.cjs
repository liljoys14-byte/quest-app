// N.57, étude de la compression de la pulpe : constante (10 px natifs, N.56) contre proportionnelle au demi-diamètre local (ANAT.pulpeK), sur la morphologie du banc et sur des doigts épaissis ou amincis (rayons × g). Usage : node comp.cjs <variante construite par comp_patch.py>
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
const r=await p.evaluate(()=>{const o={rayons:{},essais:[]};
 for(const n of NOMS){const ch=CH[n];let s=0,k=0,m=0;for(let r=0;r<ch.nr;r+=2){const u=ch.ur[r];if(u>ch.U[2]+.3*ch.L[2]){const rr=(ch.rd[r]+ch.rp[r])/2;s+=rr;k++;if(rr>m)m=rr}}o.rayons[n]={moyen_distal:+(s/k).toFixed(1),max_distal:+m.toFixed(1),longueur_distale:+ch.L[2].toFixed(1)}}
 const base={};for(const n of NOMS){const ch=CH[n];base[n]={rd:Float32Array.from(ch.rd),rp:Float32Array.from(ch.rp),hw:Float32Array.from(ch.hw)}}
 const P=["Poing fermé","Main semi-fermée","Index fermé seul","Auriculaire fermé seul","Pince pouce-index","Pince pouce-majeur","Prise d'une barre","Prise d'un haltère"];
 for(const g of [1,0.8,1.25])for(const reg of [{pulpe:10,pulpeK:0},{pulpe:0,pulpeK:0},{pulpeK:.3},{pulpeK:.25,d:1},{pulpeK:.35,d:1},{pulpeK:.45,d:1}]){
  for(const n of NOMS){const ch=CH[n],B=base[n];for(let i=0;i<ch.rd.length;i++){ch.rd[i]=B.rd[i]*g;ch.rp[i]=B.rp[i]*g}for(let i=0;i<ch.hw.length;i++)ch.hw[i]=B.hw[i]*g;ch._rP=undefined}
  ANAT.pulpe=reg.pulpe===undefined?10:reg.pulpe;ANAT.pulpeK=reg.pulpeK||0;ANAT.pulpeDoigt=!!reg.d;
  for(const c of P){__main.set("Main ouverte",1,0);__main.set(c,1,0);const R=__main.rapport();const l={g,regle:reg.pulpeK?("proportionnelle "+reg.pulpeK+(reg.d?" du doigt":" locale")):("constante "+ANAT.pulpe+" px"),pose:c};for(const n of NOMS){const ch=CH[n];let tol=0;for(let r=0;r<ch.nr;r+=2){const u=ch.ur[r];if(u<ch.L[0]*.5)continue;const rr=(ch.rd[r]+ch.rp[r])/2;tol=Math.max(tol,mou(ch,u,rr))}l[n]={angles:R[n].angles_deg.map(x=>Math.round(x)),reste:R[n].reste_px,contre:R[n].contre,ferm:R[n].fermeture_obtenue[2],tol:+tol.toFixed(1)}}o.essais.push(l)}}
 return o});
require('fs').writeFileSync(process.argv[3]||'/tmp/n57/compression.json',JSON.stringify(r,null,1));
console.log(JSON.stringify(r.rayons));
for(const e of r.essais)if(e.pose==="Poing fermé"||e.pose==="Auriculaire fermé seul")console.log(e.g,e.regle,'|',e.pose,'|',['index','middle','ring','little','thumb'].map(n=>n.slice(0,3)+' '+e[n].angles.slice(0,3).join('/')+' tol'+e[n].tol+' r'+e[n].reste+(e[n].contre?e[n].contre[0]:'')).join(' ; '));
await b.close()})();
