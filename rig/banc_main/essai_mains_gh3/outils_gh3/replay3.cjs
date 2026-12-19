/* GH3 : relecture du calcul seul (sans WebGL) du banc dist/essai_mains_gh3.html, sur le modèle de tests/replay.cjs de la contre-expertise 04. */
const fs=require('node:fs'),crypto=require('node:crypto')
const html=fs.readFileSync(process.env.PAGE||require('node:path').resolve(__dirname,'../../../dist/essai_mains_gh3.html'),'utf8')
const sc=Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g),m=>m[1])
const before=`globalThis.addEventListener=()=>{};const window=globalThis,location={hash:""},fake=new Proxy({getExtension:()=>null,getParameter:()=>0},{get:(v,k)=>v[k]||(()=>({}))}),document={getElementById:()=>({getContext:()=>fake})};`
let script=[before,sc[0].split('(async()=>{for(const k in D.tex)')[0],'statique();MAINS=[Main([0,0]),Main([520,0])];',...sc.slice(2,8),sc[10].replace('X.essaiGH=essai','X.AUD={regle,depart,ecartMax,retournes,memBib};X.essaiGH=essai'),sc[11]].join('\n')
script=script.replace('window.N63={ARMV','window.N63={mainLocale,formeBande,penSommets,ARMV')
const init=`
window.__main={LMAIN:HY(CH.middle.J[0][0]-W0[0],CH.middle.J[0][1]-W0[1])+CH.middle.L[0]+CH.middle.L[1]+CH.middle.L[2]};
const X=window.N63,{regle,depart,ecartMax,retournes,memBib}=X.AUD,VAR=X.VAR_GH;
VAR.Q_CINPKB=Object.assign({},VAR.Q_CINPK,{q2Budget:true});VAR.TBQ2=Object.assign({},VAR.Q_CINPKB,{q2Differe:true,q2Anticipe:true});VAR.TBQ2S=Object.assign({},VAR.TBQ2,{q2Sur:true});VAR.TBQ2sansN=Object.assign({},VAR.TBQ2,{q2Noeud:false});VAR["TBQ2sansN+S"]=Object.assign({},VAR.TBQ2,{q2Noeud:false,q2Sur:true});
X.prepareCoude();X.prepareMains();X.ST.ex="Curl avec haltère";X.ST.t=.12;
function setMode(mode,extra){depart(mode,X.ST.ex,.12);if(extra)Object.assign(X.O64,extra);X.TRAJ.clear();OPT.cache=true;window.__sansSortie61=true;X.Q2.file.length=0;X.Q2.dans.clear();X.Q2.vus.clear();X.Q2.cases.clear()}
function step(cfg,ordre){for(const i of (ordre||[0,1]))X.mainLocale(i,{cfg,wf:0,wd:0})}
const H=a=>crypto.createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex').slice(0,12);
`
const user=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):''
new Function('fs','crypto','ARGS','require',script+init+'{'+user+'\n}')(fs,crypto,process.argv.slice(3),require)
