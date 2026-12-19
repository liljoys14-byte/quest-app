// mesures de la couture du poignet sur les exercices : node mescout64.cjs '<options O64>' [pas]
const L=require('./lib64.cjs');const [,,OJ,pas]=process.argv;
(async()=>{const {b,p}=await L.ouvre();const r=await p.evaluate(([OJ,pas])=>{const X=N63,O=X.O64;for(const k in O)O[k]=false;Object.assign(O,JSON.parse(OJ||"{}"));X.couture(true);const C=X.HAND.cout,nA=C.A.length,out=[];
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 for(const ex of Object.keys(X.EX)){let mA=0,mL=0,pl=0,mD=0,sautMax=0,prev=null;const DA=[],AA=[];const ST=X.ST;for(const k in X.PREC)delete X.PREC[k];ST.ex=ex;
  for(let q=0;q<=pas;q++){ST.t=q/pas;X.calcule();for(let i=0;i<2;i++){const P=X.ETAT.P["cout"+i],N=X.ETAT.CN["cout"+i],I=C.I;
    for(let t=0;t<I.length;t+=3){const v=[I[t],I[t+1],I[t+2]],pt=v.map(k=>[P[k*3],P[k*3+1],P[k*3+2]]),nn=v.map(k=>[N[k*3],N[k*3+1],N[k*3+2]]);
     const u=[0,1,2].map(c=>pt[1][c]-pt[0][c]),w=[0,1,2].map(c=>pt[2][c]-pt[0][c]),f=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],lf=Math.hypot(...f)||1;const nm=[0,1,2].map(c=>nn[0][c]+nn[1][c]+nn[2][c]);
     let sg=dot(f,nm)/lf/(Math.hypot(...nm)||1);if(i===1)sg=-sg;if(sg<0)pl++;const dd=Math.acos(Math.max(-1,Math.min(1,Math.abs(sg))))*180/Math.PI;mD=Math.max(mD,dd);DA.push([dd,lf/2]);
     for(let a=0;a<3;a++)for(let c=a+1;c<3;c++)if((v[a]<nA)!==(v[c]<nA)){const ea=Math.acos(Math.max(-1,Math.min(1,dot(nn[a],nn[c]))))*180/Math.PI;mA=Math.max(mA,ea);AA.push(ea);mL=Math.max(mL,Math.hypot(pt[a][0]-pt[c][0],pt[a][1]-pt[c][1],pt[a][2]-pt[c][2]))}}}}
  const pa=(L,q)=>{L=L.slice().sort((a,b)=>a-b);return L[Math.floor(q*(L.length-1))]};DA.sort((a,b)=>a[0]-b[0]);const At=DA.reduce((s,x)=>s+x[1],0);let cum=0,p95=0;for(const [d,ar] of DA){cum+=ar;if(cum>=.95*At){p95=d;break}}const fr=DA.filter(x=>x[0]>20).reduce((s,x)=>s+x[1],0)/At;
  out.push(`${ex} : normales de part et d'autre méd. ${pa(AA,.5).toFixed(1)}° / P95 ${pa(AA,.95).toFixed(1)}° ; face/sommets P95 pondéré par l'aire ${p95.toFixed(1)}°, aire > 20° ${(100*fr).toFixed(1)} % ; écart max des normales de part et d'autre de la couture ${mA.toFixed(1)}° ; face / normales des sommets max ${mD.toFixed(1)}° ; triangles retournés ${pl} ; largeur max de la bande ${mL.toFixed(1)} px`)}
 return out},[OJ,+(pas||20)]);console.log(r.join("\n"));await b.close()})();
