// N.61 étape 5 : coût processeur des correctifs du chemin carte graphique (correctifsGPU) avec et sans os d'aide, 72 poses alternées, et passe d'aide seule. SwiftShader : PC seulement.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();
await p.goto('file://'+process.argv[2]+(process.argv[3]==="2"?"#detail=2":""));await p.waitForFunction('window.__pret',{timeout:180000});
console.log(JSON.stringify(await p.evaluate(()=>{const m=MAINS[0],N=__main.N61;__main.opt({gpu:true,cache:false});const C=[];for(const c of Object.keys(__main.CONFIG))for(const t of [.5,1])C.push([c,t]);
 const res={sans:[],aide:[]},pr=[];for(let k=0;k<6;k++)for(const aide of (k%2?[true,false]:[false,true])){Object.assign(N,{th:true,thLazy:true,thPas:2,aide,aideP:1,aideA:.35,aideY:[-40,-65]});TH61.V=null;N.aide_ms=0;N.aide_n=0;let t=0;
  for(const [c,u] of C){__main.set(c,u,0);m.cleD=m.cleM="";const a=performance.now();correctifsGPU(m,31);t+=performance.now()-a}res[aide?"aide":"sans"].push(t/C.length);if(aide)pr.push(N.aide_ms/Math.max(1,N.aide_n))}
 const med=x=>{const s=x.slice().sort((a,b)=>a-b);return +s[s.length>>1].toFixed(3)};return {correctifsGPU_ms:{sans:med(res.sans),aide:med(res.aide)},passe_aide_ms:med(pr)}})));await b.close()})();
