// NON-RÉGRESSION N.59 / N.60 (mêmes configurations, mêmes étapes, même vue) : pour chaque configuration à 50 % et 100 % de la transition, avec OPT.n60 éteint puis allumé :
// angles obtenus (écart max), auto-intersections réelles, volume local minimal, étirement p99 et max, triangles retournés, écart de longueur de peau, longueur des os, coût et essais du résolveur.
// node reg.cjs fichier [sortie.txt]
const {ouvre}=require('./lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/autoint.js','utf8')});
const L=await p.evaluate(()=>{const M=__main,out=[];M.CX.cache=false;
 const mes=(c,t)=>{M.set(c,t,0);const R=M.controle(0),rap={};const pose=poseT(c,t);M.N59.essais=0;const a=performance.now();for(let i=0;i<5;i++)M.resout(pose,i?undefined:rap);const ms=(performance.now()-a)/5,es=M.N59.essais/5;
  let vmin=9,vn="";for(const d in R.volumes_locaux)for(const z in R.volumes_locaux[d]){const q=R.volumes_locaux[d][z].rel;if(q<vmin){vmin=q;vn=d+" "+z}}
  let os=0;for(const k in R.os)os=Math.max(os,Math.abs(R.os[k].ecart_pc));let peau=0;for(const k in R.peau)peau=Math.min(peau,R.peau[k].ecart_pc);
  const P=R.pieces.main;return {ang:Object.fromEntries(M.NOMS.map(n=>[n,rap[n].angles_deg])),paires:autoInter(MAINS[0].M.loc,{}).paires,vmin:+vmin.toFixed(3),vn,etir99:R.racines.etirement_p99,etirmax:R.racines.etirement_max,ret:P.triangles_retournes_doigt+P.triangles_retournes_paume,deg:P.triangles_degeneres,os:+os.toFixed(3),peau:+peau.toFixed(2),ms:+ms.toFixed(3),essais:+es.toFixed(1)}};
 for(const c of Object.keys(M.CONFIG))for(const t of [.5,1]){M.opt({n60:false});const A=mes(c,t);M.opt({n60:true});const B=mes(c,t);let da=0,dn="";for(const n of M.NOMS)for(let i=0;i<4;i++){const d=Math.abs(A.ang[n][i]-B.ang[n][i]);if(d>da){da=d;dn=n+i}}
  out.push([c,t,A,B,+da.toFixed(1),dn])}
 return out});
const l=["configuration | étape | écart d'angle max N.59→N.60 (doigt, articulation) | paires | volume local min | étirement p99 / max | triangles retournés | dégénérés | os (écart %) | peau (écart % min) | résolveur ms / essais"];
for(const [c,t,A,B,da,dn] of L){const f=(k)=>A[k]+" → "+B[k];l.push(c+" | "+Math.round(t*100)+" % | "+da+"° ("+dn+") | "+f("paires")+" | "+A.vmin+" ("+A.vn+") → "+B.vmin+" ("+B.vn+") | "+A.etir99+" / "+A.etirmax+" → "+B.etir99+" / "+B.etirmax+" | "+f("ret")+" | "+f("deg")+" | "+f("os")+" | "+f("peau")+" | "+A.ms+" / "+A.essais+" → "+B.ms+" / "+B.essais)}
const S=(k,X)=>L.reduce((s,r)=>s+r[X][k],0);l.push("TOTAUX N.59 → N.60 : paires "+S("paires",2)+" → "+S("paires",3)+" ; triangles retournés "+S("ret",2)+" → "+S("ret",3)+" ; résolveur ms (somme) "+S("ms",2).toFixed(2)+" → "+S("ms",3).toFixed(2)+" ; essais (somme) "+S("essais",2).toFixed(0)+" → "+S("essais",3).toFixed(0));
const txt=l.join("\n");if(process.argv[3])fs.writeFileSync(process.argv[3],txt);console.log(txt);await b.close()})();
