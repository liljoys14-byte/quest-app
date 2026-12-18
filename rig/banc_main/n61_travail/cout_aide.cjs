// N.61 étape 5 : coût réel de l'os d'aide. Déformation complète de la peau (CPU) sur 72 poses (36 configurations × 50/100 %), alternée avec et sans aide, par tours ;
// temps propre de la passe d'aide (N61.aide_ms / aide_n), nombre de sommets concernés, et coût du résolveur (volume thénar mobile avec aide) ; maille = OPT.maille.
// node cout_aide.cjs banc tours [2 = maillage allégé]
const {ouvre}=require('../n59_travail/lib.cjs');
(async()=>{const {b,p}=await ouvre(process.argv[2]+(process.argv[4]==="2"?"#detail=2":""));const r=await p.evaluate(([T])=>{__main.opt({gpu:false});const M=__main,N=M.N61,base={th:true,thLazy:true,thPas:2},aide=Object.assign({},base,{aide:true,aideP:1,aideA:.35,aideY:[-40,-65]});
 const C=[];for(const c of Object.keys(M.CONFIG))for(const t of [.5,1])C.push([c,t]);const V=[["candidat",base],["aide",aide]],res={candidat:[],aide:[]},resR={candidat:[],aide:[]};let propre=[];
 for(let k=0;k<T;k++){const ord=k%2?V.slice().reverse():V;for(const [nom,o] of ord){Object.assign(N,o);TH61.V=null;M.set(C[0][0],C[0][1],0);N.aide_ms=0;N.aide_n=0;const a=performance.now();for(const [c,t] of C)M.set(c,t,0);res[nom].push((performance.now()-a)/C.length);if(nom==="aide"&&N.aide_n)propre.push(N.aide_ms/N.aide_n);
  Object.assign(M.CX,{cache:false});const poses=C.map(([c,t])=>poseT(c,t));const a2=performance.now();for(const q of poses)M.resout(q,null);resR[nom].push((performance.now()-a2)/poses.length)}}
 const med=x=>{const s=x.slice().sort((a,b)=>a-b);return +s[s.length>>1].toFixed(3)};return {sommets_aide:OA61.thenar?OA61.thenar.V.length:0,nv:MESH.nv,pose_complete_ms:{candidat:med(res.candidat),aide:med(res.aide)},passe_aide_ms:med(propre),resolveur_ms:{candidat:med(resR.candidat),aide:med(resR.aide)}}},[+process.argv[3]||6]);
 console.log(JSON.stringify(r));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
