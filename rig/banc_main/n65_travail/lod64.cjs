// N.64 niveaux de détail : main (maille N.61 1 / 1,5 / 2 / 3) × coude (3 / 4,5 / 6 px), rendus à la taille PHYSIQUE réelle (s px physiques par px modèle),
// recadrés sur la main proche ; écart de pixels contre la référence (maille 1, coude 3 px) à la même taille. node lod64.cjs dossier
const L=require('./lib65.cjs');const fs=require('fs');const [,,dir]=process.argv;fs.mkdirSync(dir,{recursive:true});
const ECH=[["360x800_dpr3",0.83],["360x640_dpr2",0.44],["412x915_dpr2.6",0.83],["gros_plan_x3",2.5]];
(async()=>{const {b,p}=await L.ouvre();const R=[];
 for(const [ex,t,nom] of [["Curl avec haltère",.5,"curl"],["Pompe (paumes au sol)",.5,"pompe"],["Traction en supination",.5,"traction"]])
 for(const ma of [1,1.5,2,3])for(const cell of [3,4.5,6]){
  const info=await p.evaluate(([ex,t,ma,cell])=>{const X=N63,ST=X.ST;const t0=performance.now();if(OPT.maille!==ma)window.__main.opt({maille:ma});if(X.B.cell!==cell||X.__ma!==ma){X.B.cell=cell;X.prepareCoude();X.prepareMains();X.chargeTout();X.__ma=ma}const tc=performance.now()-t0;
   for(const k in X.O64)X.O64[k]=false;for(const k in X.PREC)delete X.PREC[k];ST.ex=ex;ST.t=0;X.calcule();for(let q=1;q<=Math.round(t*40);q++){ST.t=q/40;X.calcule()}ST.t=t;ST.yaw=35;ST.pitch=0;ST.squelette=false;const r=X.calcule();X.mondeComplet();
   const P=X.ETAT.P.main0;let cx=0,cy=0,cz=0,n=0;for(let v=0;v<P.length;v+=3){cx+=P[v];cy+=P[v+1];cz+=P[v+2];n++}cx/=n;cy/=n;cz/=n;const W=X.B.epaules,c=Math.cos(ST.yaw*Math.PI/180),s=Math.sin(ST.yaw*Math.PI/180);return {nv:MESH.nv,armv:X.ARM.nv,tc,ox:cx*c+(cz+W/2)*s,oy:cy}},[ex,t,ma,cell]);
  for(const [en,sc] of ECH){await p.evaluate(([o,sc])=>{const X=N63,ST=X.ST;ST.ox=o.ox;ST.oy=o.oy;ST.cx=0;ST.cy=0;ST.zoom=sc;X.dessine(X.ETAT.c)},[info,sc]);
   const f=`${dir}/${nom}_${en}_maille${ma}_coude${cell}.png`;const w=Math.round(Math.min(720,260*sc)),h=Math.round(Math.min(900,260*sc));const bx=await p.locator('#gl63').boundingBox();await p.screenshot({path:f,clip:{x:bx.x+360-w/2,y:bx.y+450-h/2,width:w,height:h}});R.push({ex:nom,echelle:en,s:sc,maille:ma,coude:cell,f,sommets_main:info.nv,sommets_bras:info.armv,reconstruction_ms:+info.tc.toFixed(0)})}}
 fs.writeFileSync(dir+'/lod.json',JSON.stringify(R,null,1));await b.close()})();
