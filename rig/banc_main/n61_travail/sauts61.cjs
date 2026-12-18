// N.61 étape 4 : autopsie des sauts articulaires > 5° (préexistants depuis N.60) : rapport du résolveur pas à pas autour du saut.
const {ouvre}=require('../n59_travail/lib.cjs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);const r=await p.evaluate(([c,dg,a,z,N61J])=>{__main.opt({gpu:false});Object.assign(__main.CX,{cache:false});Object.assign(__main.N61,N61J);const o=[];
 for(let i=a;i<=z;i++){const rap={};const pose=poseT(c,i/100);__main.resout(pose,rap);const R=rap[dg];o.push([i,R.angles_deg.map(x=>x.toFixed(1)).join("/"),"av "+(+R.avance_pouce).toFixed(3),"k "+R.fermeture_obtenue.join("/"),"demande "+R.demande_px+" reste "+R.reste_px+" "+R.contre,"opp "+(pose["thumb.opp"]||0).toFixed(1)+" equip "+pose.equip+" barre "+pose.barre].join(" | "))}return o},[process.argv[3],process.argv[4],+process.argv[5],+process.argv[6],JSON.parse(process.env.N61J||"{}")]);
for(const l of r)console.log(l);await b.close()})();
