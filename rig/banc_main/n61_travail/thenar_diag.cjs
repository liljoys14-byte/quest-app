// N.61 étape 3b : repli de la peau de la paume sur elle-même (paume / paume) dans les pinces et l'opposition : où, quels poids, quelles positions de repos.
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
const r=await p.evaluate(C=>{__main.opt({gpu:false});Object.assign(__main.CX,{cache:false});const out={};const B=MESH.B,TG=MESH.TG,I=MESH.I,R=MESH.repos;
 for(const c of C){__main.set("Main ouverte",1,0);__main.set(c,1,0);const P=MAINS[0].M.loc;const pr=[];const X=autoInter(P,{paires:pr,detail:true,parCat:{}});
  const vs=new Set();let n=0;for(let i=0;i<pr.length;i+=2){const t1=pr[i],t2=pr[i+1];if(TG[t1]!==-1||TG[t2]!==-1)continue;n++;for(const t of [t1,t2])for(let k=0;k<3;k++)vs.add(I[t*3+k])}
  const L=[...vs];const st={n_paires:n,n_sommets:L.length,poids_pouce:[0,0,0,0,0],wp:[0,0,0,0,0],repos:{x:[1e9,-1e9],y:[1e9,-1e9],z:[1e9,-1e9]},dep:0};
  for(const v of L){let wt=0;for(let s=0;s<2;s++)if(B.ch[v*2+s]===4)wt+=B.w[v*2+s];st.poids_pouce[Math.min(4,Math.floor(wt*5))]++;st.wp[Math.min(4,Math.floor(B.wp[v]*5))]++;
   for(const [k,j] of [["x",0],["y",1],["z",2]]){const q=R[v*3+j];if(q<st.repos[k][0])st.repos[k][0]=Math.round(q);if(q>st.repos[k][1])st.repos[k][1]=Math.round(q)}}
  out[c]={ligne:+(X.longueur_rel*100).toFixed(1),prof:+X.profondeur_px.toFixed(1),cats:Object.entries(X.profondeurs).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,d])=>k+" "+(d*629).toFixed(1)+" px / "+(X.longueurs[k]*100).toFixed(1)+" %"),paume_paume:st}}
 return out},process.argv[3].split(','));console.log(JSON.stringify(r,null,1));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
