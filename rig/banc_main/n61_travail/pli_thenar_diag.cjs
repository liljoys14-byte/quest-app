// N.61 étape 4 : anatomie du repli thénar. Pour chaque paire paume / paume qui se recoupe : poids du pouce des deux triangles, position au repos (dans le plan de la main) et déplacement.
const {ouvre}=require('../n59_travail/lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/../n59_travail/autoint.js','utf8')});
const r=await p.evaluate(C=>{__main.opt({gpu:false});Object.assign(__main.CX,{cache:false});const B=MESH.B,TG=MESH.TG,I=MESH.I,R=MESH.anc,out={};
 const wt=v=>{let w=0;for(let s=0;s<2;s++)if(B.ch[v*2+s]===4)w+=B.w[v*2+s];return w},ut=v=>{for(let s=0;s<2;s++)if(B.ch[v*2+s]===4)return B.u[v*2+s];return null};
 for(const c of C){__main.set("Main ouverte",1,0);__main.set(c,1,0);const P=MAINS[0].M.loc,pr=[];autoInter(P,{paires:pr});const L=[];
  for(let i=0;i<pr.length;i+=2){const t1=pr[i],t2=pr[i+1];if(TG[t1]!==-1||TG[t2]!==-1)continue;const st=t=>{let w=0,x=0,y=0,z=0,dz=0,u=0,nu=0,h=0;for(let k=0;k<3;k++){const v=I[t*3+k];w+=wt(v)/3;x+=R[v*3]/3;y+=R[v*3+1]/3;z+=R[v*3+2]/3;dz+=(P[v*3+2]-R[v*3+2])/3;const q=ut(v);if(q!==null){u+=q;nu++}for(let s=0;s<2;s++)if(B.ch[v*2+s]===4)h+=B.h[v*2+s]/3}return [w,x,y,z,dz,nu?u/nu:null,h]};
   let a=st(t1),bb=st(t2);if(a[0]<bb[0])[a,bb]=[bb,a];L.push([a,bb])}
  const f=x=>x===null?null:Math.round(x*100)/100,g=x=>x===null?null:Math.round(x);
  out[c]={n:L.length,ech:L.filter((_,i)=>i%Math.max(1,Math.floor(L.length/8))===0).map(([a,b])=>({fort:[f(a[0]),g(a[1]),g(a[2]),g(a[3]),"dz",g(a[4]),"u",g(a[5]),"h",g(a[6])],faible:[f(b[0]),g(b[1]),g(b[2]),g(b[3]),"dz",g(b[4]),"u",g(b[5]),"h",g(b[6])]}))}}
 return out},process.argv[3].split(','));console.log(JSON.stringify(r,null,0).replace(/\{"fort"/g,'\n {"fort"'));await b.close()})();
