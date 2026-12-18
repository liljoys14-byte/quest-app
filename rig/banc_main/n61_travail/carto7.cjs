// N.61 étape 7 : cartographie des poids de la base du pouce. (1) carte u (le long du pouce) × angle autour de l'axe (0° = dos, 90° = côté index / commissure, 180° = paume, 270° = bord radial) :
// poids moyen de la paume ; (2) sommets des triangles en intersection dans les pires états des trajets (pinces cubitales, poing, semi-fermée) placés sur cette carte.
// node carto7.cjs banc '{N61}' sortie.json
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
const r=await p.evaluate((J)=>{__main.opt({gpu:false});Object.assign(__main.CX,{cache:false});Object.assign(__main.N61,J);TH61.V=null;const B=MESH.B,I=MESH.I,nv=MESH.nv,ch=CH.thumb;
 const att=v=>{for(let s=0;s<2;s++)if(B.ch[v*2+s]===4)return [B.w[v*2+s],B.u[v*2+s],B.l[v*2+s],B.h[v*2+s],B.ch[v*2+1-s]];return null};
 // repère : l > 0 = côté index ? on le mesure : signe de l des sommets partagés avec l'index
 let sl=0;for(let v=0;v<nv;v++){const a=att(v);if(a&&a[4]===0)sl+=Math.sign(a[2])}const SG=sl>=0?1:-1;
 const ang=a=>{let t=Math.atan2(a[2]*SG,a[3])*180/Math.PI;return (t+360)%360};// 0 = dos (h>0), 90 = côté index, 180 = paume
 const U=[0,20,40,60,80,100,120,140,160,180,200,240],NA=12,carte={};for(let i=0;i<U.length-1;i++)for(let k=0;k<NA;k++)carte[i+"_"+k]=[0,0,0];
 for(let v=0;v<nv;v++){const a=att(v);if(!a)continue;const i=U.findIndex((x,j)=>j<U.length-1&&a[1]>=x&&a[1]<U[j+1]);if(i<0)continue;const k=Math.floor(ang(a)/30)%NA;const c=carte[i+"_"+k];c[0]++;c[1]+=B.wp[v];c[2]+=a[0]}
 const out={SG,U,carte,cas:{}};const CAS=[["Pince pouce-auriculaire",.8],["Pince pouce-auriculaire",1],["Pince pouce-annulaire",.6],["Pince pouce-annulaire",1],["Poing fermé",.9],["Main semi-fermée",1],["Index fermé seul",1]];
 for(const [c,t] of CAS){if(!__main.CONFIG[c])continue;__main.set("Main ouverte",1,0);__main.set(c,t,0);const P=MAINS[0].M.loc,pc={};const R=autoInter(P,{parCat:pc});const h={},vs=new Set();
  for(const k of Object.keys(pc))if(/thumb|paume/.test(k)){const T=pc[k];for(const t2 of T)for(let q=0;q<3;q++)vs.add(I[t2*3+q])}
  for(const v of vs){const a=att(v);let key;if(!a)key=B.wp[v]>=1?"paume pure":"autre";else{const i=U.findIndex((x,j)=>j<U.length-1&&a[1]>=x&&a[1]<U[j+1]);key=(a[4]>=0?"I":"")+(i<0?"u>"+U[U.length-1]:"u"+U[i])+" a"+Math.floor(ang(a)/30)*30+" wp"+(B.wp[v]<.05?0:B.wp[v]<.3?1:B.wp[v]<.7?2:3)}h[key]=(h[key]||0)+1}
  out.cas[c+" @"+t*100]={prof:R.profondeur_px,ligne:R.longueur_rel,cats:Object.keys(pc).filter(k=>/thumb|paume/.test(k)).map(k=>k+":"+pc[k].length/2).join(" ; "),h:Object.entries(h).sort((a,b)=>b[1]-a[1]).slice(0,25)}}
 return out},JSON.parse(process.argv[3]));fs.writeFileSync(process.argv[4],JSON.stringify(r,null,1));
const c=r.carte;console.log("SG "+r.SG+"   poids moyen de la paume (n) ; lignes = u, colonnes = angle 0 dos, 90 index, 180 paume, 270 radial");console.log("u\\a   "+Array.from({length:12},(_,k)=>String(k*30).padStart(9)).join(""));
for(let i=0;i<r.U.length-1;i++)console.log(String(r.U[i]).padEnd(6)+Array.from({length:12},(_,k)=>{const q=c[i+"_"+k];return q[0]?(q[1]/q[0]).toFixed(2)+"("+q[0]+")":"-"}).map(s=>s.padStart(9)).join(""));
for(const k in r.cas){const q=r.cas[k];console.log("\n== "+k+" prof "+q.prof+" ligne "+(q.ligne*100).toFixed(1)+"%\n  "+q.cats+"\n  "+q.h.map(x=>x[0]+":"+x[1]).join(" | "))}await b.close()})().catch(e=>{console.error(e);process.exit(1)});
