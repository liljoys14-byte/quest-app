// GH3 point 2 : contrôle du changement d'état de l'objet avant la lecture des poses voisines (O64.interpAvant), seul, sur TBQ (essai 1). N60.c reste à l'original.
window.__n60=undefined;const G0=X.GESTE_GH,GE={original:G0,prises_inversees:[...G0.slice(448),...G0.slice(224,448),...G0.slice(0,224)],a_rebours:G0.slice().reverse()};
const out={noeud:process.version,gestes:{}};let EV=[];
function passe(G,avant,np){setMode('TBQ',{interpAvant:avant});EV=[];for(let i=0;i<30;i++)step('Main ouverte');const R=[];
 for(let p=1;p<=np;p++){const st={...X.STC},sig=[],ev0=EV.length;const t0=performance.now();for(const g of G){const av=new Set(X.BIB.keys());step(g.cfg);for(const k of av)if(!X.BIB.has(k))EV.push(k);const b=[];for(const i of [0,1])for(const x of [X.HL.dec[i],X.HL.loc[i],X.BD.pos[i],X.BD.nor[i]])b.push(Buffer.from(x.buffer,x.byteOffset,x.byteLength));sig.push(crypto.createHash('sha256').update(Buffer.concat(b)).digest('hex').slice(0,16))}
  R.push({p,counts:Object.fromEntries(Object.keys(X.STC).map(k=>[k,X.STC[k]-st[k]])),sig,evictions:EV.slice(ev0),bib:X.BIB.size})}return R}
for(const g in GE){const a=passe(GE[g],false,2),b=passe(GE[g],true,2),r=[];
 for(let p=0;p<2;p++){let diff=0;for(let k=0;k<a[p].sig.length;k++)if(a[p].sig[k]!==b[p].sig[k])diff++;
  r.push({passe:p+1,original:a[p].counts,controle_avant:b[p].counts,images_empreintes_differentes:diff,evictions_original:a[p].evictions.length,evictions_avant:b[p].evictions.length,evictions_identiques:JSON.stringify(a[p].evictions)===JSON.stringify(b[p].evictions)})}
 out.gestes[g]=r;console.log(g,JSON.stringify(r))}
// temps de calcul local (PC, Node, sans WebGL) : 5 répétitions alternées, passe 1 et 2 du geste original
const TT={false:[],true:[]};for(let rep=0;rep<9;rep++)for(const av of (rep%2?[true,false]:[false,true])){setMode('TBQ',{interpAvant:av});for(let i=0;i<30;i++)step('Main ouverte');const L=[];for(let p=0;p<2;p++){const t0=performance.now();for(const g of G0)step(g.cfg);L.push(performance.now()-t0)}TT[av].push(L)}
const med=a=>{a=a.slice().sort((x,y)=>x-y);return a[Math.floor(a.length/2)]};out.temps_pc_ms={original:{passe1:med(TT.false.map(x=>x[0])),passe2:med(TT.false.map(x=>x[1])),toutes:TT.false},controle_avant:{passe1:med(TT.true.map(x=>x[0])),passe2:med(TT.true.map(x=>x[1])),toutes:TT.true}};
console.log(JSON.stringify(out.temps_pc_ms));fs.writeFileSync('p2.json',JSON.stringify(out,null,1))
