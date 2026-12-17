// écart entre la relaxation de référence (Gauss-Seidel, 4 passes) et la relaxation de Jacobi à 4, 6, 8, 10 passes (processeur seul)
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
console.log(await p.evaluate(()=>{const Z=MESH.RZ;let dg=0;for(let i=0;i<Z.n;i++)dg=Math.max(dg,Z.off[i+1]-Z.off[i]);const o=["degré max "+dg+" ; zone "+Z.n+" ; tous "+Z.tous.length];const m=MAINS[0];
 const P=["Main ouverte","Poing fermé","Prise d'une barre","Opposition du pouce","Index fermé seul","Pince pouce-majeur","Écartement des doigts","Main semi-fermée"];
 for(const it of [4,5,6,7,8,-1]){let mx=0,mo=0,ou="";for(const c of P){__main.opt({local:true,jacobi:false});__main.set(c,1,0);const A=Float32Array.from(m.M.loc);RELAX.itJ=it;__main.opt({jacobi:it<0?2:true});__main.set(c,1,0);const B=m.M.loc;let x=0,s=0;for(let i=0;i<Z.n;i++){const q=Z.idx[i]*3,e=Math.hypot(A[q]-B[q],A[q+1]-B[q+1],A[q+2]-B[q+2]);s+=e;if(e>x)x=e}if(x>mx){mx=x;ou=c}mo=Math.max(mo,s/Z.n)}o.push((it<0?"Gauss-Seidel par couleurs ("+Z.nCoul+" couleurs), 4":"Jacobi "+it)+" passes : écart max "+mx.toFixed(2)+" px ("+ou+"), moyen sur la zone au pire "+mo.toFixed(3)+" px")}
 __main.opt({jacobi:false});return o.join("\n")}));await b.close()})();
