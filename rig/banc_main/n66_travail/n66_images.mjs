// N.66 point 7 : comparaisons VISUELLES aux tailles réelles des 4 formats Quest (+ gros plan ×4), rendu WebGL logiciel du banc (contrôle d'image, pas une mesure de temps).
// Référence = pose hors ligne (TP, niveau 4,5 athlétique). Variantes : solveur avec historique (N.65, entrée à mi-cycle), bascule TCi en milieu d'intervalle, niveau de coude 6 px, niveau 3 px.
// Différences par pixelmatch (outil hors dépôt, /tmp/outils). Planche : référence | variante | différences (rouge) pour chaque variante.
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire(import.meta.url);const L=require('./lib65.cjs');
const pixelmatch=(await import('/tmp/outils/node_modules/pixelmatch/index.js')).default;const {PNG}=require('/tmp/outils/node_modules/pngjs');
const OUT=process.argv[2]||'/tmp/images_n66';fs.mkdirSync(OUT,{recursive:true});
// échelle physique (px de l'écran par px du modèle) : valeurs N.63 ; 360×780 au prorata de la hauteur (hypothèse reprise de GH3)
const FORMATS=[["360x640",.44,240],["360x780",.81,360],["360x800",.83,360],["412x915",.83,360],["gros_plan_x4",4,720]];
const CAS=[["Traction en pronation",31/60],["Curl avec barre (deux mains)",33/60],["Curl avec haltère",(25+.5)/60],["Pompe (paumes au sol)",(17+.5)/60]];
const VARS=["solveur_historique","TCi","coude_6px","coude_3px"];
const {b,p}=await L.ouvre();p.setDefaultTimeout(0);const lignes=[];
await p.evaluate(()=>{const X=N63;for(const c of [4.5,6,3])if(!X.NIV.has(X.cleNiv(c,"athletique")))X.construitNiveau(c,"athletique");X.activeNiveau(4.5,"athletique")});
for(const [ex,t] of CAS){const img=await p.evaluate(([ex,t,FORMATS,VARS])=>{const X=N63,B=X.B66,ST=X.ST,CV=document.getElementById("gl63"),res={};
  const rend=(nom,prep)=>{prep();const r=X.ETAT.c;res[nom]={};for(const [fmt,zoom,taille] of FORMATS){CV.width=taille;CV.height=taille;ST.squelette=false;const c=r[0],Dg=Math.PI/180,L1=197,L2=168.7,fe=c.fE*Dg,E=c.S.map((s,k)=>s+c.Rm[0][k]*L1),Fd=c.Rm[0].map((h,k)=>h*Math.cos(fe)+c.Rm[1][k]*Math.sin(fe)),Pm=E.map((e,k)=>e+Fd[k]*(L2+(zoom>2?40:-60)));
    const cy=Math.cos(ST.yaw*Dg),sy=Math.sin(ST.yaw*Dg),q=[Pm[0]-ST.cx,Pm[1]-ST.cy,Pm[2]+X.B.epaules/2];const x=q[0]*cy+q[2]*sy;let y=q[1],z=-q[0]*sy+q[2]*cy;const cp=Math.cos(ST.pitch*Dg),sp=Math.sin(ST.pitch*Dg);y=y*cp-z*sp;
    const z0=ST.zoom,ox=ST.ox,oy=ST.oy;ST.zoom=zoom;ST.ox=x;ST.oy=y;X.dessine(r);res[nom][fmt]=CV.toDataURL("image/png");ST.zoom=z0;ST.ox=ox;ST.oy=oy}};
  const horsLigne=(c,v)=>()=>{X.activeNiveau(c,"athletique");X.libere();X.videCache();B.regle(v);X.chargePosesHL(ex,"athletique");ST.ex=ex;ST.t=t;X.calcule()};
  rend("ref",horsLigne(4.5,B.V.TP));
  rend("solveur_historique",()=>{X.activeNiveau(4.5,"athletique");X.libere();X.videCache();B.regle(B.V.T);X.O64.trajPre=false;for(const q in X.PREC)delete X.PREC[q];ST.ex=ex;for(let j=0;j<240;j++){const u=(.5+j/120)%1;ST.t=u;X.calcule();if(j>=120&&Math.abs(u-t)<1e-9)break}ST.t=t;X.calcule()});
  rend("TCi",horsLigne(4.5,B.V.TCi));rend("coude_6px",horsLigne(6,B.V.TP));rend("coude_3px",horsLigne(3,B.V.TP));
  X.activeNiveau(4.5,"athletique");CV.width=720;CV.height=900;return res},[ex,t,FORMATS,VARS]);
 for(const [fmt] of FORMATS){const dec=u=>PNG.sync.read(Buffer.from(u.split(',')[1],'base64'));const P0=dec(img.ref[fmt]);let op=0;for(let k=3;k<P0.data.length;k+=4)if(P0.data[k]>0)op++;
  const W=P0.width,H=P0.height,pl=new PNG({width:(W+4)*(1+2*VARS.length),height:H});pl.data.fill(40);const put=(S,ox)=>{for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=(y*W+x)*4,d=(y*pl.width+ox+x)*4;const a=S.data[o+3]/255;for(let j=0;j<3;j++)pl.data[d+j]=S.data[o+j]*a+40*(1-a);pl.data[d+3]=255}};
  put(P0,0);let ox=W+4;const txt=[];for(const v of VARS){const P1=dec(img[v][fmt]),Dd=new PNG({width:W,height:H});const n=pixelmatch(P0.data,P1.data,Dd.data,W,H,{threshold:.1,includeAA:true});put(P1,ox);ox+=W+4;put(Dd,ox);ox+=W+4;txt.push(`${v} ${n} px (${(100*n/Math.max(1,op)).toFixed(2)} %)`)}
  const nomF=`N66_${ex.replace(/[^A-Za-zÀ-ÿ]+/g,'_')}_${fmt}.png`;fs.writeFileSync(path.join(OUT,nomF),PNG.sync.write(pl));const l=`${ex} t=${t.toFixed(4)} · ${fmt} : pixels différents de la pose hors ligne (sur ${op} px du personnage) : ${txt.join(" ; ")}`;lignes.push(l);console.log(l)}}
fs.writeFileSync(path.join(OUT,'res_images_n66.txt'),'Planches : référence (pose hors ligne, coude 4,5) | '+VARS.map(v=>v+' | différences').join(' | ')+'\n'+lignes.join('\n'));await b.close();
