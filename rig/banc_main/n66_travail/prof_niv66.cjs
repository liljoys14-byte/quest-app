// N.66 : décomposition de la construction d'un niveau (PC SwiftShader : pas des temps mobiles)
const L=require('./lib65.cjs');(async()=>{const {b,p}=await L.ouvre();p.setDefaultTimeout(0);
const r=await p.evaluate(()=>{const X=N63,K=window.__coude,N=K.N62,o=[];
 for(const [cell,mo] of [[4.5,"athletique"],[6,"athletique"],[3,"athletique"],[4.5,"mince"],[4.5,"massif"]]){X.B.cell=cell;X.B.morpho=mo;const t=[performance.now()];K.appliqueMorpho(mo);K.prepareStations();K.preparePrims();K.resetV0();t.push(performance.now());
  const M=K.extrait(cell);t.push(performance.now());K.prepareMaillage(cell);t.push(performance.now());Object.assign(N,X.C62);N.reprepare();t.push(performance.now());N.apresMorpho&&N.apresMorpho();t.push(performance.now());
  X.prepareCoude();t.push(performance.now());X.prepareMains();t.push(performance.now());const d=k=>(t[k+1]-t[k]).toFixed(0);
  const mo2=(M.P.length*4+M.I.length*4)/1024;o.push(`${cell} px ${mo} : extraction seule ${d(1)} ms (${(M.P.length/3)|0} sommets, ${(M.I.length/3)|0} triangles, ${mo2.toFixed(0)} Ko bruts) ; prepareMaillage ${d(2)} ; reprepare ${d(3)} ; tables de butée ${d(4)} ; prepareCoude complet ${d(5)} ; prepareMains ${d(6)} ms ; tables butée ${(N.instGet().BT.T0? (JSON.stringify(Object.keys(N.instGet().BT.T0)).slice(0,80)):'?')}`)}
 return o.join('\n')});console.log(r);await b.close()})();
