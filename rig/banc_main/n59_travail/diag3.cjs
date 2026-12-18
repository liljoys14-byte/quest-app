// sommets du pouce dans les triangles en intersection avec la paume : abscisse le long du pouce, présence dans l'empreinte de la paume (paumeZ), profondeur sous la surface palmaire
const {ouvre}=require('./lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/autoint.js','utf8')});
console.log(await p.evaluate(c=>{const M=__main;M.CX.cache=false;M.set(c,1,0);const P=MAINS[0].M.loc,I=MESH.I,TG=MESH.TG,B=MESH.B,paires=[];autoInter(P,{paires});const ft=M.NOMS.indexOf("thumb"),vs=new Set(),vp=new Set();
 for(let q=0;q<paires.length;q+=2){const a=paires[q],b=paires[q+1];let t=-1,o=-1;if(TG[a]===ft&&TG[b]<0){t=a;o=b}else if(TG[b]===ft&&TG[a]<0){t=b;o=a}if(t<0)continue;for(let k=0;k<3;k++){vs.add(I[t*3+k]);vp.add(I[o*3+k])}}
 const h={};let dans=0,n=0;for(const v of vs){for(let s=0;s<2;s++)if(B.ch[v*2+s]===ft){const k=Math.round(B.u[v*2+s]/40)*40;h[k]=(h[k]||0)+1}const x=P[v*3],y=P[v*3+1];if(paumeZ(x,y))dans++;n++}
 let pd=0,pn=0;for(const v of vp){if(paumeZ(P[v*3],P[v*3+1]))pd++;pn++}
 return c+" : sommets du pouce "+n+" (dans l'empreinte de la paume "+dans+") ; par abscisse u "+JSON.stringify(h)+" ; sommets de paume "+pn+" (dans l'empreinte "+pd+") ; os du pouce U "+JSON.stringify(CH.thumb.U.map(Math.round))+" L0/2 = "+Math.round(CH.thumb.L[0]/2)},process.argv[3]));await b.close()})();
