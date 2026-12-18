// microprofil d'un essai du résolveur : squelette / échantillons / pénétration (paume, barre, autres doigts)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.addInitScript('window.__opt='+JSON.stringify({rapide:true,resolveur:true,cache:true,local:true}));await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
console.log(await p.evaluate(()=>{const M=__main,out={};const pose=Object.assign({},M.DEF,M.CONFIG["Prise d'une barre"]);M.resout(pose,null);
 for(const nom of M.NOMS){const ch=M.CH[nom],an=M.angles(nom,pose,0);const N=4000;let t=performance.now(),sq,E;for(let i=0;i<N;i++)sq=M.squelette(ch,an);const a=performance.now()-t;t=performance.now();for(let i=0;i<N;i++)E=M.echantillons(ch,sq);const c=performance.now()-t;
  t=performance.now();for(let i=0;i<N;i++)M.penetration(E,false,null,false,ch);const d=performance.now()-t;t=performance.now();for(let i=0;i<N;i++)M.penetration(E,true,null,false,ch);const e=performance.now()-t;t=performance.now();for(let i=0;i<N;i++)M.penetration(E,false,[E,E,E,E],false,ch);const f=performance.now()-t;
  out[nom]={echantillons:E.length/6,anneaux:ch.nr,us_squelette:+(a/N*1000).toFixed(2),us_echantillons:+(c/N*1000).toFixed(2),us_paume:+(d/N*1000).toFixed(2),us_paume_barre:+(e/N*1000).toFixed(2),us_paume_4doigts:+(f/N*1000).toFixed(2)}}return JSON.stringify(out,null,0)}));await b.close()})();
