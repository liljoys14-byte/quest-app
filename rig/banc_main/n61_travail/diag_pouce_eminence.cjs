// N.61 étape 6 : anatomie du contact pouce / éminence dans les pinces cubitales. Pour les paires « paume / pouce » et « paume / paume » :
// poids (paume, pouce) des triangles de paume, position au repos, déplacement, et position du pouce (zone, u) ; histogrammes.
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
console.log(await p.evaluate(([C,J])=>{__main.opt({gpu:false});Object.assign(__main.CX,{cache:false});Object.assign(__main.N61,J);TH61.V=null;const B=MESH.B,I=MESH.I,R=MESH.anc,TG=MESH.TG,o=[];
 const wt=v=>{let w=0;for(let s=0;s<2;s++)if(B.ch[v*2+s]===4)w+=B.w[v*2+s];return w},ut=v=>{for(let s=0;s<2;s++)if(B.ch[v*2+s]===4)return B.u[v*2+s];return -1},ho=v=>{for(let s=0;s<2;s++)if(B.ch[v*2+s]===4)return [B.l[v*2+s],B.h[v*2+s]];return [0,0]};
 const sq0=squelette(CH.thumb,REPOS);
 for(const c of C){__main.set("Main ouverte",1,0);__main.set(c,1,0);const P=MAINS[0].M.loc,pc={};autoInter(P,{parCat:pc});const sq=MAINS[0].sq.thumb;o.push("== "+c+" pouce P (CMC, MCP, IP, bout) : "+sq.P.map(q=>q.map(Math.round).join(",")).join(" | "));
  for(const k of Object.keys(pc).filter(k=>/^paume/.test(k)&&/thumb|paume paume \/ paume paume/.test(k))){const T=pc[k];const pal=[],th=[];for(let i=0;i<T.length;i+=2){for(const t of [T[i],T[i+1]])(TG[t]===-1?pal:th).push(t)}
   const st=L=>{const vs=new Set();for(const t of L)for(let q=0;q<3;q++)vs.add(I[t*3+q]);let n=0,w=0,wp=0,x=0,y=0,z=0,d=0,u=0;for(const v of vs){n++;w+=wt(v);wp+=B.wp[v];x+=R[v*3];y+=R[v*3+1];z+=R[v*3+2];d+=Math.hypot(P[v*3]-R[v*3],P[v*3+1]-R[v*3+1],P[v*3+2]-R[v*3+2]);u+=ut(v)}return n?`n ${n} wt ${(w/n).toFixed(2)} wp ${(wp/n).toFixed(2)} repos (${(x/n).toFixed(0)},${(y/n).toFixed(0)},${(z/n).toFixed(0)}) dépl ${(d/n).toFixed(0)} u ${(u/n).toFixed(0)}`:"-"};
   o.push("  "+k+" ["+(T.length/2)+" paires]\n     paume : "+st(pal)+"\n     pouce : "+st(th))}}
 o.push("repos pouce P : "+sq0.P.map(q=>q.map(Math.round).join(",")).join(" | ")+" ; PZ[0] "+(PZ?PZ[0]:"?"));return o.join("\n")},[process.argv[3].split(','),JSON.parse(process.argv[4])]));await b.close()})();
