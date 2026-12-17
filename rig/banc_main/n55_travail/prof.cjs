// profil détaillé : node prof.cjs fichier [hash]
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:1300,height:1000}});p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file://'+process.argv[2]+(process.argv[3]||''));await p.waitForFunction("window.__pret",{timeout:120000});if(process.env.PRE)await p.evaluate(process.env.PRE);
const r=await p.evaluate(()=>{__main.mode('manga');__main.taille(440,440,2);__main.vue({x0:-220,y0:330,w:1900,h:1300});__main.perf(20);const a=__main.perf(120);const M=__main.maillage();const B=M.B;let np=0,nd=0,n2=0;for(let v=0;v<M.nv;v++){if(B.wp[v]>=1)np++;else{nd++;if(B.ch[v*2+1]>=0)n2++}}return {a,nv:M.nv,paume_seule:np,doigts:nd,deux_doigts:n2}});
console.log(JSON.stringify(r,null,0));await b.close()})();
