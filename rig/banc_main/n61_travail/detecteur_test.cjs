// N.61 : FIABILITÉ DU DÉTECTEUR D'AUTO-INTERSECTIONS (autoint.js) sur des géométries simples dont l'intersection est connue analytiquement.
// Deux sphères de rayon R dont les centres sont à distance d : cercle d'intersection de rayon sqrt(R² − d²/4), longueur 2π·r. Une sphère seule, deux sphères disjointes, deux sphères tangentes.
// node detecteur_test.cjs
const fs=require('fs');global.window=global;global.NOMS=["index","middle","ring","little","thumb"];
function sphere(c,R,n){/* pôles uniques (aucun sommet en double) */const P=[c[0],c[1],c[2]+R],I=[];for(let i=1;i<n;i++){const th=Math.PI*i/n;for(let j=0;j<2*n;j++){const ph=Math.PI*j/n;P.push(c[0]+R*Math.sin(th)*Math.cos(ph),c[1]+R*Math.sin(th)*Math.sin(ph),c[2]+R*Math.cos(th))}}P.push(c[0],c[1],c[2]-R);const S=P.length/3-1;
 const id=(i,j)=>1+(i-1)*2*n+(j%(2*n));for(let j=0;j<2*n;j++){I.push(0,id(1,j),id(1,j+1));I.push(S,id(n-1,j+1),id(n-1,j))}for(let i=1;i<n-1;i++)for(let j=0;j<2*n;j++){const a=id(i,j),b=id(i+1,j),c2=id(i+1,j+1),d=id(i,j+1);I.push(a,b,d,b,c2,d)}return {P,I}}
function fusion(L){const P=[],I=[];for(const m of L){const o=P.length/3;P.push(...m.P);I.push(...m.I.map(x=>x+o))}return {P:Float32Array.from(P),I:Uint32Array.from(I)}}
eval(fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8'));
const R=100,res=[];
for(const n of [16,32,64])for(const d of [0,50,100,150,199,200,250]){const M=d===0?fusion([sphere([0,0,0],R,n)]):fusion([sphere([0,0,0],R,n),sphere([d,0,0],R,n)]);
 global.MESH={I:M.I,TG:new Int8Array(M.I.length/3).fill(-1),repos:M.P};global.structure=()=>({tz:new Int8Array(M.I.length/3).fill(-1)});global.__main={LMAIN:R};
 const r=autoInter(M.P,{cellule:R/8});const vrai=d>0&&d<2*R?2*Math.PI*Math.sqrt(R*R-d*d/4):0;res.push(`maillage ${n} × ${2*n} | écart des centres ${d} | paires ${r.paires} | longueur mesurée ${r.longueur_px.toFixed(1)} | attendue ${vrai.toFixed(1)} | erreur ${vrai?((r.longueur_px/vrai-1)*100).toFixed(1)+" %":"—"}`)}
console.log(res.join("\n"));
