// N.67 point 5 : bras seuls contre bras + prototype torse / 2 épaules (+ barre opaque), aux tailles réelles de Quest (rendu WebGL logiciel du banc, contrôle d'image).
// Planche par format : une ligne par exercice ; colonnes = bras seuls | bras + torse, pour 3 phases du mouvement. Fond sombre ajouté à la composition.
const L=require('./lib65.cjs'),fs=require('fs'),path=require('path');(async()=>{const {PNG}=require('/tmp/outils/node_modules/pngjs');const OUT=process.argv[2]||'/tmp/echelle67';fs.mkdirSync(OUT,{recursive:true});
const FORMATS=[["360x640",.44,360,640],["360x800",.83,360,800],["412x915",.83,412,915]],EXS=["Curl avec barre (deux mains)","Traction en pronation","Pompe (paumes au sol)"],TS=[0,.25,.5];
const {b,p}=await L.ouvre();p.setDefaultTimeout(0);
for(const [fmt,zoom,w,h] of FORMATS){const imgs=await p.evaluate(([EXS,TS,zoom,w,h])=>{const X=N63,B=X.B66,ST=X.ST,CV=document.getElementById("gl63"),res=[];
  for(const ex of EXS){const ligne=[];for(const t of TS)for(const on of [false,true]){X.TORSE.on=on;X.TORSE.barre=on;X.TORSE.epaules=on;X.libere();X.videCache();B.regle(B.V.TP);X.chargePosesHL(ex,X.B.morpho);ST.ex=ex;ST.t=t;const r=X.calcule();
    const D=Math.PI/180,pr=P=>{const cy=Math.cos(ST.yaw*D),sy=Math.sin(ST.yaw*D),v=[P[0]-ST.cx,P[1]-ST.cy,P[2]+X.B.epaules/2];const x=v[0]*cy+v[2]*sy;let y=v[1],z=-v[0]*sy+v[2]*cy;const cp=Math.cos(ST.pitch*D),sp=Math.sin(ST.pitch*D);return [x,y*cp-z*sp]};
    const W=X.B.epaules,S1=[r[1].S[0],r[1].S[1],-r[1].S[2]-W],c=pr([(r[0].S[0]+S1[0])/2,(r[0].S[1]+S1[1])/2+(ex.startsWith("Pompe")?60:140),(r[0].S[2]+S1[2])/2]);
    CV.width=w;CV.height=h;ST.squelette=false;const z0=ST.zoom;ST.zoom=zoom;ST.ox=c[0];ST.oy=c[1];X.dessine(r);ligne.push(CV.toDataURL());ST.zoom=z0;ST.ox=0;ST.oy=0}res.push(ligne)}
  X.TORSE.on=X.TORSE.barre=false;CV.width=720;CV.height=900;return res},[EXS,TS,zoom,w,h]);
 const dec=u=>PNG.sync.read(Buffer.from(u.split(',')[1],'base64')),G=6,n=imgs[0].length,pl=new PNG({width:n*(w+G)-G,height:EXS.length*(h+G)-G});for(let i=0;i<pl.data.length;i+=4){pl.data[i]=34;pl.data[i+1]=30;pl.data[i+2]=58;pl.data[i+3]=255}
 imgs.forEach((ligne,j)=>ligne.forEach((u,i)=>{const S=dec(u);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const o=(y*w+x)*4,d=((j*(h+G)+y)*pl.width+i*(w+G)+x)*4,a=S.data[o+3]/255;for(let k=0;k<3;k++)pl.data[d+k]=S.data[o+k]*a+pl.data[d+k]*(1-a)}}));
 const f=path.join(OUT,`N67_echelle_${fmt}.png`);fs.writeFileSync(f,PNG.sync.write(pl));console.log(f)}
await b.close()})();
