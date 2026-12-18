const {ouvre}=require('/home/user/quest-app/rig/banc_main/n59_travail/lib.cjs');
(async()=>{const {b,p}=await ouvre('/home/user/quest-app/rig/dist/main_n60.html');
console.log(await p.evaluate(()=>{const P=MESH.repos,B=MESH.B,nv=MESH.nv;const E=[],D=[];let hors=0,n=0;
 for(let v=0;v<nv;v++){if(B.wp[v]<.99)continue;const x=P[v*3],y=P[v*3+1],z=P[v*3+2];n++;if(!paumeZ(x,y)){hors++;continue}const a=PZ[0],b=PZ[1];const lo=Math.min(a,b),hi=Math.max(a,b);const d=z<(lo+hi)/2?lo-z:z-hi;(z<(lo+hi)/2?E:D).push(d)}
 const st=a=>{a.sort((x,y)=>x-y);const q=f=>a[Math.floor(f*(a.length-1))].toFixed(1);return "n "+a.length+" p5 "+q(.05)+" med "+q(.5)+" p95 "+q(.95)+" max "+q(1)};
 return "sommets 100 % paume "+n+", hors du modèle "+hors+"\nface PZ0 (dépassement de la peau hors du modèle, px ; positif = peau au-delà du modèle) : "+st(E)+"\nface PZ1 : "+st(D)+"\nPZ ordre exemple "+PZ.map(x=>x.toFixed(0))}));await b.close()})();
