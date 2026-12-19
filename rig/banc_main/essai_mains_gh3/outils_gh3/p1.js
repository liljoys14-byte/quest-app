// GH3 point 1 : dépendance à l'ordre des mains (N60.c lu par pointDoigt avant sa mise à jour), trois variantes, témoins indépendants par main.
const G=X.GESTE_GH,SC=5.12,VARS=[undefined,'avant','main'],NOMV=v=>v||'original',REG=X.D2.regions(),N=MESH.nv;
const thumbV=[],webV=[];for(let v=0;v<N;v++){if(REG.f[v]===4)thumbV.push(v);if(REG.f[v]===5&&REG.s[v]===1)webV.push(v)}
const mode=ARGS[0]||'T';
function pens(dec,cfg){const g=X.barreDe(cfg);if(!(g>.5))return null;prepareBarre(g);const P=X.penSommets(dec,N);let a=0,t=0,w=0;for(let v=0;v<N;v++)if(P[v]>a)a=P[v];for(const v of thumbV)if(P[v]>t)t=P[v];for(const v of webV)if(P[v]>w)w=P[v];return [a/SC,t/SC,w/SC]}
// une « séquence » = liste de ticks ; tick = liste de {c:contexte,i:main,cfg}
function remise(){for(const c of [1,0]){X.changePersoMembres(c);for(const m of MAINS){m.cleD=m.cleM="";delete m.c60}}N60.c=0;CACHE.gen++}
function joue(n60,seq,{garde,pen}={}){window.__n60=n60;remise();setMode(mode);for(const c of [1,0]){X.changePersoMembres(c);setMode(mode);step("Main ouverte",[0,1])}
 const rec={};for(const [t,tick] of seq.entries())for(const a of tick){X.changePersoMembres(a.c);X.mainLocale(a.i,{cfg:a.cfg,wf:0,wd:0});const k=a.c+':'+a.i,d=X.HL.dec[a.i];(rec[k]||(rec[k]=[])).push({t,cfg:a.cfg,h:H(d),d:garde?Float32Array.from(d):null,p:pen?pens(d,a.cfg):null})}
 X.changePersoMembres(0);return rec}
// seule la main (c,i) est calculée : témoin indépendant
const seul=(seq,c,i)=>seq.map(tk=>tk.filter(a=>a.c===c&&a.i===i));
function compare(R,W){let mx=0,n=0,first=-1;for(let k=0;k<R.length;k++){if(R[k].h===W[k].h)continue;const e=ecartMax(R[k].d,W[k].d)/SC;if(e>0){n++;if(first<0)first=R[k].t;if(e>mx)mx=e}}return {images_differentes:n,max_px_modele:+mx.toFixed(5),premiere:first}}
const SEQ={},F=(o,k)=>G[(k+o)%G.length].cfg;
SEQ.froid_01=G.map(g=>[{c:0,i:0,cfg:g.cfg},{c:0,i:1,cfg:g.cfg}]);
SEQ.froid_10=G.map(g=>[{c:0,i:1,cfg:g.cfg},{c:0,i:0,cfg:g.cfg}]);
SEQ.chaud_01=[...SEQ.froid_01,...SEQ.froid_01];
// A-B-A : prise barre (0-223) puis poignée épaisse (448-671) puis barre ; la main 1 joue l'inverse (B-A-B) : gestes dissymétriques
const A=G.slice(0,224),B=G.slice(448,672);SEQ.ABA_dissym=[...A,...B,...A].map((g,k)=>[{c:0,i:0,cfg:g.cfg},{c:0,i:1,cfg:[...B,...A,...B][k].cfg}]);
// deux personnages (contextes séparés), gestes décalés de 150 images, ordre des mains inversé pour le second
SEQ.deux_persos=G.map((g,k)=>[{c:0,i:0,cfg:g.cfg},{c:0,i:1,cfg:g.cfg},{c:1,i:1,cfg:F(150,k)},{c:1,i:0,cfg:F(150,k)}]);
const out={mode,noeud:process.version,scenarios:{}};
for(const s of (ARGS[1]?ARGS[1].split(','):Object.keys(SEQ))){const seq=SEQ[s];out.scenarios[s]={};
 for(const v of VARS){const R=joue(v,seq,{garde:true,pen:true}),res={};
  for(const k in R){const [c,i]=k.split(':').map(Number),W=joue(v,seul(seq,c,i),{garde:true})[k];res[k]={contre_temoin_independant:compare(R[k],W)};
   const P=R[k].filter(x=>x.p);res[k].pen_max_modele={global:Math.max(...P.map(x=>x.p[0])).toFixed(5),pouce:Math.max(...P.map(x=>x.p[1])).toFixed(5),commissure:Math.max(...P.map(x=>x.p[2])).toFixed(5)};
   const r66=R[k].find(x=>x.t===66);if(r66)res[k].h66=r66.h}
  // écart entre les deux mains à chaque tick (même consigne seulement)
  if(R['0:0']&&R['0:1']){let n=0,mx=0;for(let t=0;t<R['0:0'].length;t++){const a=R['0:0'][t],b=R['0:1'][t];if(a.cfg!==b.cfg)continue;if(a.h!==b.h){const e=ecartMax(a.d,b.d)/SC;if(e>0){n++;mx=Math.max(mx,e)}}}res.ecart_entre_mains={images:n,max_px_modele:+mx.toFixed(5)};
   const a=R['0:0'][66],b=R['0:1'][66];if(a.cfg===b.cfg)res.ecart_entre_mains.indice66=+(ecartMax(a.d,b.d)/SC).toFixed(5)}
  out.scenarios[s][NOMV(v)]=res;if(!out.hist)out.hist={};out.hist[s+':'+NOMV(v)]=R;
  console.log(s,NOMV(v),JSON.stringify(res))}}
// écart de chaque variante au T historique (original, même scénario), par main
out.contre_historique={};for(const s in out.scenarios)for(const v of ['avant','main']){const H0=out.hist[s+':original'],H1=out.hist[s+':'+v];for(const k in H1){const c=compare(H1[k],H0[k]);out.contre_historique[s+':'+v+':'+k]=c}}
delete out.hist;console.log(JSON.stringify(out.contre_historique));fs.writeFileSync((ARGS[2]||'p1')+'_'+mode+'.json',JSON.stringify(out,null,1))
