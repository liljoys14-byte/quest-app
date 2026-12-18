const {ouvre}=require('./lib.cjs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);
console.log(await p.evaluate(()=>{const M=__main,pose=poseT("Poing fermé",.5),e=M.resout(pose,null),ch=M.CH.thumb,autres=["index","middle","ring","little"].map(n=>e[n].E);let out="";
 for(const av of [0.65,1,1.3,1.6]){const c=M.angles("thumb",pose,av),sq=M.squelette(ch,{yaw:[c.yaw[0],0,0],pitch:[c.pitch[0],0,0],roll:[c.roll[0],0,0]});const E=Array.from(echR(ch,sq)),full=M.penetration(E,false,autres,false,ch);
  const parts=[0,1,2].map(s=>{const P=echR(ch,sq,s);return P.length/6+":"+M.penetration(P,false,autres,false,ch).map(v=>typeof v==="number"?v.toFixed(1):v).join("/")});out+=av+" complet "+E.length/6+" "+full[0].toFixed(1)+"/"+full[1]+" | segments "+parts.join(" ")+" | sans hiérarchie "+(M.CX.hier=false,M.penetration(E,false,autres,false,ch)[0].toFixed(1))+"\n";M.CX.hier=true}return out}));await b.close()})();
