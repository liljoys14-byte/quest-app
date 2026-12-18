// mesures géométriques N.62 sur une liste de poses ; usage : node mesure62.cjs '<poses json | jeu>' sortie.json ['{correctifs N62}'] [cellule]
const L=require('./lib62.cjs');const fs=require('fs');
const JEUX={
 flexion:Array.from({length:31},(_,i)=>({f:i*5,p:0})),
 rotation:Array.from({length:12},(_,i)=>({f:4.5,p:-85+i*15})),
 grille:[0,45,90,120,150].flatMap(f=>[-85,-40,0,40,80].map(p=>({f,p}))),
};
(async()=>{let a=process.argv[2];const poses=JEUX[a]||(a==='sport'?null:JSON.parse(a)),out=process.argv[3],cor=JSON.parse(process.argv[4]||'{}'),cell=+(process.argv[5]||3);
 const {b,p}=await L.ouvre();const R=await p.evaluate(async([poses,cor,cell])=>{const K=__coude;if(cor.morpho){K.changeMorpho(cor.morpho);delete cor.morpho}Object.assign(K.N62,cor);if(K.N62.reprepare)K.N62.reprepare();if(cell!==3)K.changeDetail(cell);K.resetV0();
  const P=poses||Object.entries(POSES62).map(([nom,v])=>({nom,...v}));const R=[];for(const q of P){const t0=performance.now(),m=K.mesure(q);m.nom=q.nom;m.ms_mesure=performance.now()-t0;delete m.autoint.categories;R.push(m)}return R},[poses,cor,cell]);
 fs.writeFileSync(out,JSON.stringify(R));for(const m of R){const a=m.autoint;console.log((m.nom||'').padEnd(26),'f',String(m.pose.f).padStart(5),'p',String(m.pose.p).padStart(4),'| ligne',a.longueur_px.toFixed(1).padStart(6),'prof',a.profondeur_px.toFixed(1).padStart(5),'| vol union',m.volume_union.toFixed(1).padStart(6),'glob',m.volume_union_total.toFixed(1).padStart(5),'| vol coude',m.volumes[1].toFixed(1).padStart(6),'tot',m.volume_total.toFixed(1).padStart(5),'| pénétr',m.penetration.max.toFixed(1),'(',m.penetration.sommets,') | olé',m.epaisseur.post.toFixed(1),'| olécrane',m.marqueurs['olécrane'].toFixed(1),'épiM',m.marqueurs['épicondyle médial'].toFixed(1),'| étir',(m.etirement.max*100).toFixed(0),(m.etirement.p999*100).toFixed(0),'n>200',m.etirement.sup2,'compr',(m.etirement.comp_min*100).toFixed(0),'|',m.ms_mesure.toFixed(0),'ms')}
 await b.close()})();
