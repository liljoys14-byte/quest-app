const {ouvre}=require('/home/user/quest-app/rig/banc_main/n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre('/home/user/quest-app/rig/dist/main_n60.html');await p.addScriptTag({content:fs.readFileSync('/home/user/quest-app/rig/banc_main/n59_travail/autoint.js','utf8')});
console.log(await p.evaluate(()=>{__main.CX.cache=false;__main.opt({gpu:false});const o=[];const M=__main.CONFIG;
 for(const f of ["index","middle","ring","little"])for(const a of [30,60,90]){const n="MCP "+f+" "+a;M[n]={[f+".mcp"]:a};}
 for(const c of Object.keys(M).filter(k=>/^MCP /.test(k)).concat(["Poing fermé","Poing, poignet en extension, avant-bras tourné","Main ouverte"])){__main.set("Main ouverte",1,0);__main.set(c,1,0);const R=autoInter(MAINS[0].M.loc,{detail:true});o.push(c+" : paires "+R.paires+" ; ligne d'intersection "+(R.longueur_rel*100).toFixed(1)+" % de la main ; principales : "+Object.entries(R.longueurs).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([k,v])=>k+" "+(v*100).toFixed(1)+" %").join(", "))}
 return o.join("\n")}));await b.close()})();
