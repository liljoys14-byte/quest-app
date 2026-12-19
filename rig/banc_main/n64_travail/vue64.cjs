// capture rapide : node vue64.cjs '<options>' ex t sortie.png
const L=require('./lib64.cjs');const [,,OJ,ex,t,out]=process.argv;
(async()=>{const {b,p}=await L.ouvre();await p.evaluate(([OJ,ex,t])=>{const X=N63,ST=X.ST,O=X.O64;for(const k in O)O[k]=false;Object.assign(O,JSON.parse(OJ));for(const k in X.PREC)delete X.PREC[k];ST.ex=ex;ST.t=0;X.calcule();for(let q=1;q<=Math.round(t*40);q++){ST.t=q/40;X.calcule()}ST.t=t;ST.yaw=35;ST.zoom=1.6;ST.ox=-60;ST.oy=-30;ST.cx=565;ST.cy=560;ST.squelette=false;X.dessine(X.calcule())},[OJ,ex,+t]);
 await p.locator('#sc63').screenshot({path:out});await b.close()})();
