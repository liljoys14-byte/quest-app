// N.64 : contrôle d'équivalence d'une option (ou d'un ensemble) contre la référence N.63 (toutes options éteintes) :
// positions monde (calcul processeur identique au programme de sommets), normales, et pixels du rendu. node equiv64.cjs '<options json>' sortie.json
const L=require('./lib64.cjs');const fs=require('fs');const [,,OJ,out]=process.argv;
(async()=>{const {b,p}=await L.ouvre();const R=[];
 for(const ex of ["Curl avec haltère","Traction en supination","Pompe (paumes au sol)","Développé couché"])for(const t of [0,.3,.5]){
  const r=await p.evaluate(async([ex,t,OJ])=>{const X=N63,ST=X.ST,O=X.O64;const reset=()=>{for(const k in X.PREC)delete X.PREC[k]};
   const run=(opts)=>{for(const k in O)O[k]=false;Object.assign(O,opts);reset();ST.ex=ex;ST.t=0;X.calcule();for(let q=1;q<=Math.round(t*40);q++){ST.t=q/40;X.calcule()}ST.t=t;ST.yaw=35;ST.zoom=.7;ST.ox=0;ST.oy=0;ST.cx=565;ST.cy=560;
    const r=X.calcule();X.dessine(r);const gl=document.getElementById("gl63").getContext("webgl");const W=720,H=900,px=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,px);X.mondeComplet();
    const P={};for(const k of ["bras0","bras1","main0","main1"])P[k]=Float32Array.from(X.ETAT.P[k]);return {px,P}};
   const A=run({}),B=run(JSON.parse(OJ));let dmax={},npx=0,npx8=0;for(const k in A.P){let m=0;for(let v=0;v<A.P[k].length;v++)m=Math.max(m,Math.abs(A.P[k][v]-B.P[k][v]));dmax[k]=m}
   for(let i=0;i<A.px.length;i+=4){const d=Math.max(Math.abs(A.px[i]-B.px[i]),Math.abs(A.px[i+1]-B.px[i+1]),Math.abs(A.px[i+2]-B.px[i+2]),Math.abs(A.px[i+3]-B.px[i+3]));if(d>2)npx++;if(d>8)npx8++}
   for(const k in O)O[k]=false;return {ex,t,ecart_positions_px:dmax,pixels_diff_sup2:npx,pixels_diff_sup8:npx8}},[ex,t,OJ]);R.push(r);console.log(JSON.stringify(r))}
 fs.writeFileSync(out,JSON.stringify(R,null,1));await b.close()})();
