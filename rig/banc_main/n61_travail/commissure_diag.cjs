// N.61 étape 4 : composition des poids des sommets dans les paires qui se recoupent entre deux doigts voisins (commissures).
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
const r=await p.evaluate(([c,fa,fb])=>{__main.opt({gpu:false});Object.assign(__main.CX,{cache:false});Object.assign(__main.N61,{th:true,thLazy:true,thPas:3});__main.set("Main ouverte",1,0);__main.set(c,1,0);
 const B=MESH.B,TG=MESH.TG,I=MESH.I,P=MAINS[0].M.loc,pr=[];autoInter(P,{paires:pr});const a=NOMS.indexOf(fa),bb=NOMS.indexOf(fb),h={};let n=0;
 for(let i=0;i<pr.length;i+=2){const t1=pr[i],t2=pr[i+1],s=new Set([TG[t1],TG[t2]]);if(!(s.has(a)||s.has(bb)))continue;n++;for(const t of [t1,t2])for(let k=0;k<3;k++){const v=I[t*3+k];const w=[0,0,0];for(let q=0;q<2;q++){if(B.ch[v*2+q]===a)w[0]+=B.w[v*2+q];else if(B.ch[v*2+q]===bb)w[1]+=B.w[v*2+q]}w[2]=B.wp[v];const key=w.map(x=>Math.round(x*4)/4).join("/");h[key]=(h[key]||0)+1}}
 return {n,poids:Object.entries(h).sort((x,y)=>y[1]-x[1]).slice(0,10)}},[process.argv[3],process.argv[4],process.argv[5]]);console.log(JSON.stringify(r));await b.close()})();
