const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();
await p.goto('file:///home/user/quest-app/rig/dist/main_consolidee.html');await p.waitForFunction('window.__pret',{timeout:120000});
const r=await p.evaluate(()=>{__main.set("Poing fermé",1,0);const g=__main.controle(0),s=__main.intersectionsSurfaces(0);const sk=(o,d)=>{if(o===null||typeof o!=='object')return o;if(d<=0)return Array.isArray(o)?'['+o.length+']':'{'+Object.keys(o).slice(0,8).join(',')+'}';const r={};for(const k of Object.keys(o).slice(0,30))r[k]=sk(o[k],d-1);return r};return {g:sk(g,1),vl:g.volumes_locaux.index,vd:g.volumes_locaux.thumb,r:g.racines,n:g.normales,j:g.relief_des_jointures||null,s}});
console.log(JSON.stringify(r,null,0))})().then(()=>process.exit(0));
