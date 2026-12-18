// N.61 : coût du résolveur par variante, mesure répétée et alternée (ordre des variantes tourné à chaque tour), 72 poses × 5 répétitions par tour, médiane et écart des tours.
// node cout61.cjs banc '[{"nom":"N60"},{"nom":"th","N61":{"th":true}}]' tours
const {ouvre}=require('../n59_travail/lib.cjs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);const r=await p.evaluate(([V,T])=>{__main.opt({gpu:false});const N61d=Object.assign({},__main.N61),CX0=Object.assign({},__main.CX);const poses=[];for(const c of Object.keys(__main.CONFIG))for(const t of [.5,1])poses.push(poseT(c,t));
 const reg=v=>{Object.assign(__main.N61,N61d,v.N61||{});Object.assign(__main.CX,CX0,{cache:false},v.CX||{});for(const n of NOMS){CH[n].ech59=null;CH[n]._rP=undefined}for(const q of poses)__main.resout(q,null)};
 const res={};for(const v of V)res[v.nom]=[];
 for(let t=0;t<T;t++){const ord=V.map((_,i)=>V[(i+t)%V.length]);for(const v of ord){reg(v);const e0=__main.N59.essais,a=performance.now();for(let k=0;k<5;k++)for(const q of poses)__main.resout(q,null);res[v.nom].push([(performance.now()-a)/(5*poses.length),(__main.N59.essais-e0)/(5*poses.length)])}}
 const o={};for(const k in res){const ms=res[k].map(x=>x[0]).sort((a,b)=>a-b);o[k]={mediane_ms:+ms[ms.length>>1].toFixed(3),min:+ms[0].toFixed(3),max:+ms[ms.length-1].toFixed(3),essais:+res[k][0][1].toFixed(1)}}return o},[JSON.parse(process.argv[3]),+(process.argv[4]||5)]);
 console.log(JSON.stringify(r,null,1));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
