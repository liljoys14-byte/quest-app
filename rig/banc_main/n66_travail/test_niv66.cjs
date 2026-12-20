// N.66 : niveaux résidents : temps de construction, d'activation, mémoire, et exactitude (image identique à une construction neuve). PC : pas des temps mobiles.
const L=require('./lib65.cjs'),fs=require('fs');const {PNG}=require('/tmp/outils/node_modules/pngjs');
(async()=>{const pm=(await import('/tmp/outils/node_modules/pixelmatch/index.js')).default;const {b,p}=await L.ouvre();p.setDefaultTimeout(0);
const R=await p.evaluate(()=>{const X=N63,o=[],img={};const vue=(nom)=>{for(const k in X.PREC)delete X.PREC[k];X.TRAJ.clear();X.BIB.clear();for(const m of MAINS){m.cleD=m.cleM=""}CACHE.gen++;for(let i=0;i<2;i++)X.HL.cle[i]="";X.ST.ex="Curl avec haltère";X.ST.t=.3;X.dessine(X.calcule());img[nom]=document.getElementById("gl63").toDataURL()};
 const lv=[[4.5,"athletique"],[6,"athletique"],[3,"athletique"],[4.5,"mince"],[4.5,"massif"],[6,"massif"]];
 for(const [c,m] of lv){const e=X.construitNiveau(c,m);vue("neuf_"+c+"_"+m);o.push(`construction ${c} px ${m} : ${e.ms.toFixed(0)} ms ; ${(X.octetsNiveau(e)/1048576).toFixed(2)} Mo ; ${e.ARM.nv} sommets bras`)}
 for(const [c,m] of [[4.5,"athletique"],[6,"massif"],[3,"athletique"],[4.5,"mince"],[6,"athletique"],[4.5,"massif"]]){const t=X.activeNiveau(c,m);const t2=performance.now();vue("actif_"+c+"_"+m);const t3=performance.now();vue("x");const t4=performance.now();o.push(`activation ${c} px ${m} : ${t.toFixed(2)} ms ; première image après activation ${(t3-t2).toFixed(1)} ms, image suivante ${(t4-t3).toFixed(1)} ms`)}
 return {o,img}});
console.log(R.o.join('\n'));const dec=u=>PNG.sync.read(Buffer.from(u.split(',')[1],'base64'));
for(const k of Object.keys(R.img).filter(k=>k.startsWith('actif_'))){const a=dec(R.img[k]),n=dec(R.img['neuf_'+k.slice(6)]);const D=new PNG({width:a.width,height:a.height});console.log(k,'pixels différents de la construction neuve :',pm(a.data,n.data,D.data,a.width,a.height,{threshold:0}));fs.writeFileSync('/tmp/n66_'+k+'_diff.png',PNG.sync.write(D))}
await b.close()})();
