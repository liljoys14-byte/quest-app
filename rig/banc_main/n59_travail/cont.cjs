// continuité du résolveur le long de la transition du banc, par pas de 1 % : plus grand saut d'un angle entre deux pas, hors variation demandée. node cont.cjs fichier ['{opt}'] ['{cx}'] [lignes]
const {ouvre}=require('./lib.cjs');
(async()=>{const {b,p}=await ouvre(process.argv[2],process.argv[3]);
const r=await p.evaluate((cx)=>{const M=__main,C=M.CONFIG;if(M.CX)Object.assign(M.CX,cx.CX||cx);if(cx.N60&&M.N60)Object.assign(M.N60,cx.N60);if(cx.N61&&M.N61)Object.assign(M.N61,cx.N61);const out=[];
 for(const nom of Object.keys(C)){let prev=null,pd=null,mx=0,ou="";for(let i=0;i<=100;i++){const pose=poseT(nom,i/100);
   const e=M.resout(pose,null),a=[],d=[];for(const n of M.NOMS){a.push(...e[n].an.pitch,...e[n].an.yaw);const c=M.angles(n,pose,0);d.push(...c.pitch,...c.yaw)}
   if(prev)for(let j=0;j<a.length;j++){const s=Math.abs((a[j]-prev[j])-(d[j]-pd[j]))*180/Math.PI;if(s>mx){mx=s;ou=M.NOMS[Math.floor(j/6)]+" "+(j%6)+" à "+i+" %"}}prev=a;pd=d}
  out.push([nom,+mx.toFixed(1),ou])}return out},JSON.parse(process.argv[4]||'{}'));
r.sort((a,b)=>b[1]-a[1]);for(const l of r.slice(0,+process.argv[5]||8))console.log(l.join(" | "));console.log("sauts > 5° :",r.filter(l=>l[1]>5).length,"; > 2° :",r.filter(l=>l[1]>2).length,"/",r.length);await b.close()})();
