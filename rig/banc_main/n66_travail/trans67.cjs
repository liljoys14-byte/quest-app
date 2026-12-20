// N.67 : coût du calcul à la 1re image après un CHANGEMENT d'exercice (TP vs TPB = TP + bibliothèque des formes de la main), 1 perso, PC (temps NON mobiles)
// + exactitude : positions dessinées TPB contre TP sur les mêmes séquences (écart max en px monde)
const L=require('./lib65.cjs');(async()=>{const {b,p}=await L.ouvre();p.setDefaultTimeout(0);
const t=await p.evaluate(async()=>{const X=N63,B=X.B66,V=B.V,E=B.EXS(),o=[];B.persos(1);const res={};
 for(const vn of ["TP","TPB"]){X.libere();X.videCache();B.prepare([f=>({ex:E[0],t:0})],{voies:[V[vn]],horsLigne:true});B.regle(V[vn]);
  const run=(ex,t)=>{X.ST.ex=ex;X.ST.t=t;const a=performance.now();X.calcule();return performance.now()-a};
  for(let i=0;i<40;i++)run(E[i%E.length],(i%10)/10);
  const P=[],C=[],S=[],s0={...X.STC};for(const a of E)for(const c of E){if(a===c)continue;const v=[];for(let r=0;r<5;r++){for(let k=0;k<4;k++)run(a,.1+k*.05);v.push(run(c,.37+r*.07));if(r===4)C.push(B.capture())}P.push(v.sort((x,y)=>x-y)[2]);const s=[];for(let k=0;k<4;k++)s.push(run(c,.6+k*.05));S.push(s.sort((x,y)=>x-y)[1])}
  const d=Object.fromEntries(["mainCalc","mainCache","bibHit"].map(k=>[k,X.STC[k]-(s0[k]||0)]));res[vn]={P,S,C,d}}
 const q=(v,x)=>{const s=[...v].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(x*(s.length-1)))]};
 for(const vn of ["TP","TPB"]){const r=res[vn];o.push(`${vn} : 1re image après changement méd. ${q(r.P,.5).toFixed(1)} / max ${q(r.P,1).toFixed(1)} ms ; images suivantes méd. ${q(r.S,.5).toFixed(1)} ms ; ${JSON.stringify(r.d)}`)}
 let m=0;for(let i=0;i<res.TP.C.length;i++)m=Math.max(m,B.ecart(res.TP.C[i],res.TPB.C[i]));o.push(`écart max des positions TPB contre TP (30 transitions) : ${m.toFixed(4)}`);return o.join("\n")});
console.log(t);await b.close()})();
