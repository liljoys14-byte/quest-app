const L=require('./lib65.cjs');(async()=>{const {b,p}=await L.ouvre();p.setDefaultTimeout(0);
const t=await p.evaluate(async()=>{const X=N63,B=X.B66,V=B.V,o=[];B.persos(1);B.regle(V.TP);X.chargePosesHL("Traction en pronation",X.B.morpho);X.ST.ex="Traction en pronation";
const g=B.G();const one=()=>{const a=performance.now();const r=X.calcule();const b=performance.now();X.dessine(r);const c=performance.now();g.finish();const d=performance.now();return [b-a,c-b,d-c].map(x=>x.toFixed(1)).join("/")};
for(let i=0;i<5;i++){X.ST.t=i/7;one()}
for(const cell of [6,3,4.5,6]){const d=await X.recoitNiveauFond(cell,"athletique");const a=performance.now();X.appliqueNiveauRecu(d);X.activeNiveau(cell,"athletique");const ta=performance.now()-a;const s=[];for(let i=0;i<4;i++){X.ST.t=(i+1)/9;s.push(one())}o.push(`niveau ${cell}: application ${ta.toFixed(1)} ms ; images calc/dessin/finish : ${s.join(" | ")}`)}
return o.join("\n")});console.log(t);await b.close()})();
