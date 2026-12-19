// même page : enchaîne des réglages et compare chaque rendu au premier (fuites d'état entre options). node meme64.cjs ex t '<liste de réglages json>'
const L=require('./lib64.cjs');const [,,ex,t,LJ]=process.argv;
(async()=>{const {b,p}=await L.ouvre();const r=await p.evaluate(([ex,t,LJ])=>{const X=N63,ST=X.ST,O=X.O64,res=[];let ref=null;
 for(const opts of JSON.parse(LJ)){for(const k in O)O[k]=false;Object.assign(O,opts);for(const k in X.PREC)delete X.PREC[k];ST.ex=ex;ST.t=0;X.calcule();for(let q=1;q<=Math.round(t*40);q++){ST.t=q/40;X.calcule()}ST.t=t;ST.yaw=35;ST.zoom=1.6;ST.ox=-60;ST.oy=-30;ST.cx=565;ST.cy=560;ST.squelette=false;X.dessine(X.calcule());
  const gl=document.getElementById("gl63").getContext("webgl"),px=new Uint8Array(720*900*4);gl.readPixels(0,0,720,900,gl.RGBA,gl.UNSIGNED_BYTE,px);if(!ref)ref=px;let n2=0,n8=0;for(let i=0;i<px.length;i+=4){const d=Math.max(Math.abs(px[i]-ref[i]),Math.abs(px[i+1]-ref[i+1]),Math.abs(px[i+2]-ref[i+2]));if(d>2)n2++;if(d>8)n8++}res.push([JSON.stringify(opts),n2,n8])}return res},[ex,+t,LJ]);
 for(const x of r)console.log(x.join(' | '));await b.close()})();
