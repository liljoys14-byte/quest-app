// campagne N.63 : node mes63.cjs morpho sortie.json ; pour chaque exercice et deux contractions : trajet aller-retour (81 images + raffinement) et mesures géométriques à 9 phases (côté proche)
const L=require('./lib63.cjs');const fs=require('fs');const [,,morpho,out]=process.argv;
(async()=>{const {b,p}=await L.ouvre();const R=await p.evaluate(async(morpho)=>{const X=N63,out=[];const t0=performance.now();X.B.morpho=morpho;for(const k in X.PREC)delete X.PREC[k];for(const k in X.EX)delete X.EX[k]._G;X.prepareCoude();X.prepareMains();const tm=performance.now()-t0;
 for(const ex of Object.keys(X.EX)){if(ex.startsWith("__"))continue;for(const a of [0,1]){X.ST.actG=X.ST.actD=a;for(const k in X.PREC)delete X.PREC[k];delete X.EX[ex]._G;const tr=X.trajet(ex,80,5);
   const geo=[];for(const t of [0,.125,.25,.375,.5,.625,.75,.875,1]){for(const k in X.PREC)delete X.PREC[k];X.ST.t=0;X.calcule();for(let q=1;q<=Math.round(t*40);q++){X.ST.t=q/40;X.calcule()}X.ST.t=t;
     const c=X.calcule();const i=0,ai=__coude.autoInter(X.ARM.loc[i]),ah=autoInter(MAINS[i].M.pos);const m=X.mesureImageSansRendu(i,c);geo.push({t,bras_lignes:ai.longueur_px,bras_prof:ai.profondeur_px,main_lignes:ah.longueur_px/5.12,main_prof:ah.profondeur_px/5.12,...m})}
   out.push({ex,act:a,trajet:tr,geo})}}
 // barre liée, contraction asymétrique (bras proche 1, éloigné 0)
 X.ST.actG=1;X.ST.actD=0;for(const k in X.PREC)delete X.PREC[k];const asy=X.trajet("Curl avec barre (deux mains)",80,4);X.ST.actG=X.ST.actD=0;
 return {morpho,chargement_morpho_ms:tm,runs:out,asym:asy}},morpho);fs.writeFileSync(out,JSON.stringify(R));await b.close()})();
