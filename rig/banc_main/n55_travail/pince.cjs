// recherche d'une pose de pince pouce / doigt : node pince.cjs index|middle
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file:///home/user/quest-app/rig/dist/main_consolidee.html');await p.waitForFunction('window.__pret',{timeout:120000});
const r=await p.evaluate((doigt)=>{__main.taille(64,64,1);const C=__main.CH,cible=C[doigt].hw[C[doigt].n-8]*0+34;
 const mk=(x)=>{const o={"thumb.opp":x[0],"thumb.abd":x[1],"thumb.mcp":x[2],"thumb.ip":x[3]};o[doigt+".mcp"]=x[4];o[doigt+".pip"]=x[5];o[doigt+".dip"]=x[5]*.55;
   // les autres doigts restent détendus, légèrement fléchis
   for(const n of ["index","middle","ring","little"])if(n!==doigt){const k=n==="index"?.35:n==="middle"?.55:n==="ring"?.75:.9;o[n+".mcp"]=x[4]*k*(doigt==="middle"&&n==="index"?.5:1);o[n+".pip"]=x[5]*k*.8;o[n+".dip"]=x[5]*k*.4}return o};
 const lim=[[40,100],[-20,30],[0,60],[0,60],[20,80],[20,90]];
 const cout=(x)=>{for(let i=0;i<6;i++)if(x[i]<lim[i][0]||x[i]>lim[i][1])return 1e9;__main.set(mk(x),1,0);const a=__main.sq(doigt),t=__main.sq("thumb"),A=a.P[3],T=t.P[3],d=Math.hypot(A[0]-T[0],A[1]-T[1],A[2]-T[2]),R=__main.rapport(),re=Math.max(R.thumb.reste_px,R[doigt].reste_px);
   // les deux bouts aussi proches que possible SANS dépasser le seuil d'appui du banc (3 px) : c'est le banc qui mesure l'enfoncement, rien n'est supposé
   return d*d*.05+400*Math.max(0,re-2.5)**2+.02*((x[4]-45)**2+(x[5]-50)**2)+.01*(x[2]-20)**2+.01*(x[3]-25)**2};
 let best=null,bc=1e9,seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 for(let i=0;i<700;i++){const x=lim.map(l=>l[0]+rnd()*(l[1]-l[0])),c=cout(x);if(c<bc){bc=c;best=x}}
 let pas=8;for(let it=0;it<60;it++){let am=false;for(let k=0;k<6;k++)for(const s of [-1,1]){const x=best.slice();x[k]+=s*pas;const c=cout(x);if(c<bc){bc=c;best=x;am=true}}if(!am)pas*=.5;if(pas<.4)break}
 __main.set(mk(best),1,0);const a=__main.sq(doigt),t=__main.sq("thumb");return {x:best.map(v=>+v.toFixed(1)),cout:+bc.toFixed(2),pose:mk(best.map(v=>Math.round(v))),d:Math.hypot(a.P[3][0]-t.P[3][0],a.P[3][1]-t.P[3][1],a.P[3][2]-t.P[3][2]),inter:(()=>{__main.set(mk(best.map(v=>Math.round(v))),1,0);const g=__main.controle(0).intersections;return Object.fromEntries(Object.entries(g).filter(e=>e[1]>0))})()}},process.argv[2]);
console.log(JSON.stringify(r));await b.close()})();
