// N.61 étape 8 : précision des pinces et des prises à 100 % : distance bout du pouce / bout du doigt visé, avance du pouce (antépulsion ajoutée),
// angles du pouce (abduction, antépulsion, rotation, flexions) ; mouvement LIBRE hors configuration (balayage de l'opposition et de l'abduction).
// node pinces8.cjs banc '[{"nom":..,"N61":{..}}]'
const {ouvre}=require('../n59_travail/lib.cjs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);console.log(await p.evaluate((V)=>{__main.opt({gpu:false});Object.assign(__main.CX,{cache:false});const N=__main.N61,N0=Object.assign({},N),o=[],D=x=>(x*180/Math.PI).toFixed(0);
 const P=[["Pince pouce-index","index"],["Pince pouce-majeur","middle"],["Pince pouce-annulaire","ring"],["Pince pouce-auriculaire","little"],["Opposition du pouce",null],["Poing fermé",null],["Prise d'une barre",null],["Prise sphérique (balle)",null],["Prise d'une poignée épaisse",null]];
 for(const v of V){Object.assign(N,N0,v.N61);TH61.V=null;o.push("== "+v.nom);for(const [c,f] of P){__main.set("Main ouverte",1,0);__main.set(c,1,0);const S=MAINS[0].sq,t=S.thumb,r=__main.rapport();
   const d=f?Math.hypot(t.P[3][0]-S[f].P[3][0],t.P[3][1]-S[f].P[3][1],t.P[3][2]-S[f].P[3][2]).toFixed(1):"-";o.push("  "+c.padEnd(30)+" bout pouce / bout doigt "+String(d).padStart(6)+" px ; avance "+(+r.thumb.avance_pouce||0).toFixed(2)+" ; pouce yaw "+t.an.yaw.map(D).join("/")+" pitch "+D(t.an.pitch[0])+" roll "+D(t.an.roll[0]))}
  // mouvement libre : grille d'opposition et d'abduction (pose construite à la main, pas une configuration)
  let mx=0,ou="";for(const op of [0,25,50,75,100])for(const ab of [-20,0,20,40]){const pose=Object.assign({},__main.DEF,{"thumb.opp":op,"thumb.abd":ab,"thumb.mcp":40,"thumb.ip":40});const e=__main.resout(pose,null);const a=e.thumb.an.pitch[0];const c=__main.angles("thumb",pose,0).pitch[0];if(a-c>mx){mx=a-c;ou=op+"/"+ab}}
  o.push("  mouvement libre (20 poses opposition × abduction) : antépulsion ajoutée max "+D(mx)+"° ("+ou+")")}
 return o.join("\n")},JSON.parse(process.argv[3])));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
