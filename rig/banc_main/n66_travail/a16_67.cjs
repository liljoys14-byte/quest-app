const L=require('./lib65.cjs');(async()=>{const {b,p}=await L.ouvre();p.setDefaultTimeout(0);
console.log(await p.evaluate(async()=>{const X=N63,B=X.B66,V=B.V,o=[],E=B.EXS();B.persos(1);
 for(const [vn,cu] of [["TP",false],["TP",true],["TPB",false],["TPB",true]]){window.CUIT=cu;const pr=B.programmeAlea(303,40000),mode={voies:[V[vn]],horsLigne:true};B.prepare([pr],mode);if(vn==="TPB")X.B67.remplitMains(1);
  let mx=0,mxf=-1,nb=0,k=0;for(let f=0;f<900;f++){const q=pr(f);B.image(f,[()=>q],mode);const c=B.capture();
   if(window.CUIT&&f%3===0){B.regle(V.TCi);X.prepareEx(E[(k++)%E.length],0)}
   if(f%5===0){B.image(f,[()=>q],{voies:[Object.assign({},V.TP,{forcerMain:true})]});const c2=B.capture();const e=B.ecart(c,c2);if(e>mx){mx=e;mxf=f}nb++}}
  o.push(`${vn} cuisson=${cu} affiché + cuissons TCi intercalées : ${nb} images contrôlées, écart max vs recalcul complet ${mx.toFixed(4)} (image ${mxf})`);X.libere();X.videCache()}
 return o.join("\n")}));await b.close()})();
