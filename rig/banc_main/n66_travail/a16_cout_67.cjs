const L=require('./lib65.cjs');(async()=>{const {b,p}=await L.ouvre();p.setDefaultTimeout(0);
console.log(await p.evaluate(async()=>{const X=N63,B=X.B66,V=B.V,o=[];B.persos(2);
 for(const inval of [false,true])for(const bib of [false,true]){X.O64.sansInvalidation67=!inval;const base=[B.programmeAlea(303,40000),B.programmeAlea(404,40000)],mode={voies:[V.TCi,V.TP],horsLigne:true};B.prepare(base,mode);if(bib){X.B67.remplitMains(2);mode.voies[1]=V.TPB}
  const P=X.B67.politiqueLRU(base,mode,[0],44,1e9,bib?{c:V.TCiB,p:V.TPB}:null);X.liberePeau(()=>false);X.B67.cuitInitial(base,[0],P.S);const s0={...X.STC};let tc=0;
  for(let f=0;f<1200;f++){const M=B.image(f,P.progs,mode);P.apres(f,M);tc+=M.c[0]+M.c[1]}
  const d=k=>(X.STC[k]||0)-(s0[k]||0);o.push(`${inval?"AVEC":"SANS"} invalidation, ${bib?"N.67c":"N.67b"} : main calculée ${d("mainCalc")}, bibliothèque ${d("bibHit")}, inchangée ${d("mainCache")} ; calcul A+B moyen ${(tc/1200).toFixed(2)} ms (PC)`);X.libere();X.videCache()}
 X.O64.sansInvalidation67=false;return o.join("\n")}));await b.close()})();
