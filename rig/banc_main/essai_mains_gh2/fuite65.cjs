// fuite d'état entre exercices : même image rendue à neuf puis après d'autres exercices, en remettant à zéro chaque mémoire tour à tour. node fuite65.cjs
const L=require('./lib65.cjs');
(async()=>{const {b,p}=await L.ouvre();const r=await p.evaluate(()=>{const X=N63,ST=X.ST,gl=document.getElementById("gl63").getContext("webgl"),out=[];
 const vue=(ex,t)=>{ST.ex=ex;ST.t=0;X.calcule();for(let q=1;q<=Math.round(t*40);q++){ST.t=q/40;X.calcule()}ST.t=t;ST.yaw=35;ST.zoom=1.6;ST.ox=-60;ST.oy=-30;ST.cx=565;ST.cy=560;ST.squelette=false;const r=X.calcule();X.dessine(r);const px=new Uint8Array(720*900*4);gl.readPixels(0,0,720,900,gl.RGBA,gl.UNSIGNED_BYTE,px);return {px,r}};
 const diff=(a,b)=>{let n=0;for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>8)n++;return n};
 const autres=()=>{for(const e of ["Curl avec haltère","Curl avec barre (deux mains)","Traction en supination","Pompe (paumes au sol)","Développé couché"]){ST.ex=e;for(let k=0;k<=10;k++){ST.t=k/10;X.calcule()}}};
 for(const cible of ["Traction en pronation","Pompe (paumes au sol)","Développé couché"]){
  for(const k in X.PREC)delete X.PREC[k];for(const k in X.EX)delete X.EX[k]._G;const A=vue(cible,.5);
  autres();const B=vue(cible,.5);
  autres();for(const k in X.PREC)delete X.PREC[k];const C=vue(cible,.5);
  autres();for(const k in X.EX)delete X.EX[k]._G;const D=vue(cible,.5);
  autres();for(const k in X.PREC)delete X.PREC[k];for(const k in X.EX)delete X.EX[k]._G;const E=vue(cible,.5);
  const ep=(x,y)=>Math.max(...[0,1].map(i=>Math.hypot(...x.r[i].S.map((v,k)=>v-y.r[i].S[k]))));
  out.push(`${cible} : après d'autres exercices ${diff(A.px,B.px)} px > 8 (épaule déplacée de ${ep(A,B).toFixed(2)} px) ; en effaçant les départs du solveur ${diff(A.px,C.px)} ; en effaçant la prise mémorisée ${diff(A.px,D.px)} ; les deux ${diff(A.px,E.px)}`)}return out});console.log(r.join("\n"));await b.close()})();
