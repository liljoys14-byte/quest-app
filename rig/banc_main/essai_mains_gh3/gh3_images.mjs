// GH3 point 3 : vues de JEU (bras + mains, rendu WebGL logiciel SwiftShader du banc) aux 4 formats Quest et en gros plan ×4, mêmes images que le contrôle numérique.
// Chaque variante rejoue le geste depuis l'image 0 jusqu'à l'image demandée (l'état d'une bibliothèque dépend de l'histoire). Différences par pixelmatch (outil hors dépôt, /tmp/outils).
// Le banc combiné ne dessine ni l'objet ni le liseré manga : ces deux contrôles sont faits par le rendu hors ligne (rendu.js). Rendu de contrôle, pas une mesure de temps.
import {createRequire} from 'module';import fs from 'fs';import path from 'path';
const require=createRequire(import.meta.url);const L=require('./lib65.cjs');
const pixelmatch=(await import('/tmp/outils/node_modules/pixelmatch/index.js')).default;const {PNG}=require('/tmp/outils/node_modules/pngjs');
const OUT=process.argv[2]||'/tmp/images_gh3',FR=(process.argv[3]||'66,158,274,624').split(',').map(Number),VARS=(process.argv[4]||'T,TBQ,TBQ2,TBQ+N60').split(',');fs.mkdirSync(OUT,{recursive:true});
const FORMATS=[["360x640",.44,240],["360x780",.81,360],["360x800",.83,360],["412x915",.83,360],["gros_plan_x4",4,720]];
const {b,p}=await L.ouvre();p.setDefaultTimeout(0);const lignes=[];
for(const f of FR){const img={};for(const v of VARS){img[v]=await p.evaluate(([f,v,FORMATS])=>{const X=N63,O=X.O64,VAR=X.VAR_GH;const D={T:[VAR.T],TBQ:[VAR.TBQ],TBc:[VAR.TBc],TBQ2:[Object.assign({},VAR.Q_CINPK,{q2Budget:true,q2Differe:true,q2Anticipe:true})],"TBQ+N60":[VAR.TBQ,"avant"],"TBQ2+N60":[Object.assign({},VAR.Q_CINPK,{q2Budget:true,q2Differe:true,q2Anticipe:true}),"avant"],"T+N60":[VAR.T,"avant"],"TBQ2S+N60":[Object.assign({},VAR.Q_CINPK,{q2Budget:true,q2Differe:true,q2Anticipe:true,q2Sur:true}),"avant"]}[v];
   const reg=o=>{for(const k in O)O[k]=false;Object.assign(O,o)};reg(D[0]);window.__n60=D[1];X.BIB.clear();X.Q2.file.length=0;X.Q2.dans.clear();X.Q2.vus.clear();X.Q2.cases.clear();X.TRAJ.clear();for(const m of MAINS){m.cleD=m.cleM="";delete m.c60}N60.c=0;CACHE.gen++;
   X.ST.ex="Curl avec haltère";X.ST.t=.12;for(let i=0;i<2;i++)X.HL.cle[i]="";X.ST.cfgForce="Main ouverte";for(let z=0;z<30;z++)X.calcule();
   for(let k=0;k<=f;k++){X.ST.cfgForce=X.GESTE_GH[k].cfg;X.calcule();if(k<f&&O.q2Differe&&X.Q2.file.length)X.q2Remplit(1)}
   const CV=document.getElementById("gl63"),res={};X.ST.cfgForce=X.GESTE_GH[f].cfg;const r=X.calcule();
   for(const [fmt,zoom,taille] of FORMATS){CV.width=taille;CV.height=taille;X.ST.squelette=false;const c=r[0],Dg=Math.PI/180,L1=197,L2=168.7,fe=c.fE*Dg,E=c.S.map((s,k)=>s+c.Rm[0][k]*L1),Fd=c.Rm[0].map((h,k)=>h*Math.cos(fe)+c.Rm[1][k]*Math.sin(fe)),Pm=E.map((e,k)=>e+Fd[k]*(L2+(zoom>2?40:-60)));
    const ST=X.ST,cy=Math.cos(ST.yaw*Dg),sy=Math.sin(ST.yaw*Dg),q=[Pm[0]-ST.cx,Pm[1]-ST.cy,Pm[2]+X.B.epaules/2];const x=q[0]*cy+q[2]*sy;let y=q[1],z=-q[0]*sy+q[2]*cy;const cp=Math.cos(ST.pitch*Dg),sp=Math.sin(ST.pitch*Dg);y=y*cp-z*sp;
    const z0=ST.zoom,ox=ST.ox,oy=ST.oy;ST.zoom=zoom;ST.ox=x;ST.oy=y;X.dessine(r);res[fmt]=CV.toDataURL("image/png");ST.zoom=z0;ST.ox=ox;ST.oy=oy}
   CV.width=720;CV.height=900;X.ST.cfgForce=null;window.__n60=undefined;return res},[f,v,FORMATS])}
 const g=await p.evaluate(f=>N63.GESTE_GH[f],f);
 for(const [fmt] of FORMATS){const P0=PNG.sync.read(Buffer.from(img[VARS[0]][fmt].split(',')[1],'base64'));let op=0;for(let k=3;k<P0.data.length;k+=4)if(P0.data[k]>0)op++;
  const W=P0.width,H=P0.height,pl=new PNG({width:(W+4)*VARS.length+ (W+4)*(VARS.length-1),height:H});pl.data.fill(40);const put=(S,ox)=>{for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=(y*W+x)*4,d=(y*pl.width+ox+x)*4;const a=S.data[o+3]/255;for(let j=0;j<3;j++)pl.data[d+j]=S.data[o+j]*a+40*(1-a);pl.data[d+3]=255}};
  put(P0,0);let ox=W+4;const txt=[];for(const v of VARS.slice(1)){const P1=PNG.sync.read(Buffer.from(img[v][fmt].split(',')[1],'base64')),Dd=new PNG({width:W,height:H});const n=pixelmatch(P0.data,P1.data,Dd.data,W,H,{threshold:.1,includeAA:true});put(P1,ox);ox+=W+4;put(Dd,ox);ox+=W+4;txt.push(`${v} ${n} px (${(100*n/Math.max(1,op)).toFixed(2)} %)`)}
  fs.writeFileSync(path.join(OUT,`GH3_jeu_f${f}_${fmt}.png`),PNG.sync.write(pl));const l=`image ${f} (${g.prise}, ${g.phase}, « ${g.cfg} ») · ${fmt} : pixels différents de ${VARS[0]} sur ${op} pixels du personnage : ${txt.join(" ; ")}`;lignes.push(l);console.log(l)}}
fs.writeFileSync(path.join(OUT,'res_vues_de_jeu.txt'),lignes.join('\n'));await b.close();
