// N.66 : GÉNÉRATION HORS LIGNE des poses articulaires de la grille (6 exercices × 60 phases × 3 morphologies) avec le solveur du banc.
// Protocole déterministe : pour chaque morphologie et chaque exercice, départs du solveur remis à zéro (PREC vidé), grille parcourue de k = 0 à NG − 1.
// Sortie : poses_n66.json (incorporé au banc par construire_membres_n66.py). Ce n'est pas une mesure de temps.
const L=require('./lib65.cjs'),fs=require('fs');(async()=>{const {b,p}=await L.ouvre();p.setDefaultTimeout(0);
const R=await p.evaluate(()=>{const X=N63,out={NG:X.NG(),morphos:["mince","athletique","massif"],ex:{},ms:{}};const O=X.O64,sv=Object.assign({},O);O.trajPre=true;O.interp=false;O.cuisson=false;
 for(const mo of out.morphos){X.construitNiveau(4.5,mo);for(const ex of Object.keys(X.EX).filter(e=>!e.startsWith("__"))){for(const k in X.PREC)delete X.PREC[k];X.TRAJ.clear();X.ST.ex=ex;const t0=performance.now();const L=[];
  for(let k=0;k<out.NG;k++){X.poseGrille(k);const r=X.TRAJ.get(X.cleGrille(k));L.push([Object.assign({},r[0]),Object.assign({},r[1])].map(s=>{delete s.bake;return s}))}
  (out.ex[ex]=out.ex[ex]||{})[mo]=L;out.ms[ex+"|"+mo]=performance.now()-t0}}
 Object.assign(O,sv);X.TRAJ.clear();X.construitNiveau(4.5,"athletique");return out});
const nonFini=[];JSON.stringify(R,(k,v)=>{if(typeof v==='number'&&!isFinite(v))nonFini.push(k);return v});
let nb=0;const compte=x=>{if(typeof x==='number')nb++;else if(x&&typeof x==='object')for(const k in x)compte(x[k])};compte(R.ex);
fs.writeFileSync('poses_n66.json',JSON.stringify({NG:R.NG,morphos:R.morphos,ex:R.ex}));
console.log('poses',Object.keys(R.ex).length,'exercices ×',R.NG,'× 3 morphologies ; nombres',nb,'; JSON',fs.statSync('poses_n66.json').size,'octets ; équivalent float32',nb*4,'octets ; valeurs non finies',nonFini.length,[...new Set(nonFini)].join(','));
console.log('temps du solveur PC (ms) par exercice et morphologie :',Object.entries(R.ms).map(([k,v])=>k+' '+v.toFixed(0)).join(' ; '));await b.close()})();
