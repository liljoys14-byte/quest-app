// ESSAI GH : images de référence (calcul exact T) et de la variante TBQ, aux échelles des 4 formats et en gros plan,
// différences par pixelmatch (outil de développement installé HORS du dépôt : /tmp/outils, pixelmatch 8.0.0 + pngjs 7.0.0).
// Usage : node images_gh.mjs dossier_sortie   (PC, SwiftShader : rendu de contrôle, pas une mesure de temps)
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire(import.meta.url);const L=require('./lib65.cjs');
const pixelmatch=(await import('/tmp/outils/node_modules/pixelmatch/index.js')).default;const {PNG}=require('/tmp/outils/node_modules/pngjs');
const OUT=process.argv[2]||'/tmp/images_gh';fs.mkdirSync(OUT,{recursive:true});
// échelle physique (px de l'écran par px du modèle), personnage ≈ 50 % de la hauteur : valeurs N.63 pour 360×800, 412×915, 360×640 ; 360×780 au prorata de la hauteur (hypothèse)
const FORMATS=[["360x780",.81,360],["360x800",.83,360],["412x915",.83,360],["360x640",.44,240],["gros_plan_x4",4,720]];
const {b,p}=await L.ouvre();p.setDefaultTimeout(0);
const frames=await p.evaluate(()=>{const G=N63.GESTE_GH,out=[];const pick=(ph,pr)=>{const L=G.map((g,i)=>[g,i]).filter(([g])=>g.phase===ph&&g.prise===pr);return L[Math.floor(L.length*.55)][1]};
 for(const pr of ["Prise d'une barre","Prise d'une barre fine","Prise d'une poignée épaisse"])for(const ph of ["approche puis contact","serrage","relâchement"])out.push(pick(ph,pr));return out});
const lignes=[];
for(const f of frames){for(const [fmt,zoom,taille] of FORMATS){const img={};
  for(const v of ["T","TBQ"]){img[v]=await p.evaluate(([f,v,zoom,taille])=>{const X=N63,O=X.O64,g=X.GESTE_GH[f];const reg=o=>{for(const k in O)O[k]=false;Object.assign(O,o)};
    reg(v==="T"?Object.assign({},X.VAR_GH.T,{forcerMain:true,bibCopie:true}):X.VAR_GH.TBQ);X.ST.ex="Curl avec haltère";X.ST.t=.12;X.ST.cfgForce=g.cfg;for(let i=0;i<2;i++)X.HL.cle[i]="";
    const CV=document.getElementById("gl63");CV.width=taille;CV.height=taille;X.ST.squelette=false;const r=X.calcule();
    // centre : la paume (poignet + 60 px le long de l'avant-bras), bras proche
    const c=r[0],D=Math.PI/180,L1=197,L2=168.7,fe=c.fE*D,E=c.S.map((s,k)=>s+c.Rm[0][k]*L1),Fd=c.Rm[0].map((h,k)=>h*Math.cos(fe)+c.Rm[1][k]*Math.sin(fe)),Pm=E.map((e,k)=>e+Fd[k]*(L2+(zoom>2?40:-60)));
    const ST=X.ST,cy=Math.cos(ST.yaw*D),sy=Math.sin(ST.yaw*D),q=[Pm[0]-ST.cx,Pm[1]-ST.cy,Pm[2]+X.B.epaules/2];const x=q[0]*cy+q[2]*sy;let y=q[1],z=-q[0]*sy+q[2]*cy;const cp=Math.cos(ST.pitch*D),sp=Math.sin(ST.pitch*D);y=y*cp-z*sp;
    const z0=ST.zoom,ox=ST.ox,oy=ST.oy;ST.zoom=zoom;ST.ox=x;ST.oy=y;X.dessine(r);const url=CV.toDataURL("image/png");ST.zoom=z0;ST.ox=ox;ST.oy=oy;CV.width=720;CV.height=900;X.ST.cfgForce=null;return url},[f,v,zoom,taille]);}
  const A=PNG.sync.read(Buffer.from(img.T.split(',')[1],'base64')),B=PNG.sync.read(Buffer.from(img.TBQ.split(',')[1],'base64')),Dd=new PNG({width:A.width,height:A.height});
  const n=pixelmatch(A.data,B.data,Dd.data,A.width,A.height,{threshold:.1,includeAA:true});
  const nom=`GH_f${f}_${fmt}`;fs.writeFileSync(path.join(OUT,nom+'_T.png'),PNG.sync.write(A));fs.writeFileSync(path.join(OUT,nom+'_TBQ.png'),PNG.sync.write(B));fs.writeFileSync(path.join(OUT,nom+'_diff.png'),PNG.sync.write(Dd));
  let op=0;for(let k=3;k<A.data.length;k+=4)if(A.data[k]>0)op++;
  const g=await p.evaluate(f=>N63.GESTE_GH[f],f);lignes.push(`image ${f} (${g.prise}, ${g.phase}, ${g.cfg}) · ${fmt} : ${n} pixels différents sur ${op} pixels du personnage (${(100*n/Math.max(1,op)).toFixed(2)} %)`);console.log(lignes[lignes.length-1])}}
fs.writeFileSync(path.join(OUT,'res_images_gh.txt'),lignes.join('\n'));await b.close();
