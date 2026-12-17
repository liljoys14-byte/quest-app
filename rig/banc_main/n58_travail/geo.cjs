// N.58 : contrôle géométrique approfondi de la relaxation par la carte graphique. Positions RÉELLEMENT calculées par la carte graphique (lecture de contrôle) contre la référence du processeur.
// Écarts en px natifs du dessin, donc indépendants de la résolution d'affichage (la main mesure LMAIN px du poignet au bout du majeur). node geo.cjs fichier sortie.json '[[passes,poids],...]'
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});const VAR=JSON.parse(process.argv[4]||'[[5,1]]');
const r=await p.evaluate((VAR)=>{const m=MAINS[0],Z=MESH.RZ,nv=MESH.nv,B=MESH.B,base={rapide:true,resolveur:true,cache:false,local:true,tri:true,maille:1,jacobi:false},L=__main.LMAIN;
 const NR={1:"racine de l'index",2:"racine du majeur",4:"racine de l'annulaire",8:"racine de l'auriculaire",16:"base du pouce",17:"commissure pouce-index",3:"commissure index-majeur",6:"commissure majeur-annulaire",12:"commissure annulaire-auriculaire",7:"paume entre index, majeur, annulaire",14:"paume entre majeur, annulaire, auriculaire",19:"paume entre pouce, index, majeur"};
 const FR=["index","majeur","annulaire","auriculaire","pouce"],AR=[["MCP","IPP","IPD"],["MCP","IPP","IPD"],["MCP","IPP","IPD"],["MCP","IPP","IPD"],["carpo-métacarpienne","MCP","IP"]];
 const reg=new Array(Z.n),art=new Array(Z.n);for(let i=0;i<Z.n;i++){const v=Z.idx[i];reg[i]=NR[Z.masque[i]]||("masque "+Z.masque[i]);let f=B.dom[v],s=0;if(f<0){f=B.ch[v*2]>=0?B.ch[v*2]:B.ch[v*2+1]}if(f<0){art[i]="paume (aucun doigt)";continue}if(B.ch[v*2]!==f)s=1;const ch=CH[NOMS[f]],u=B.u[v*2+s],U=ch.U;const k=u<(U[0]+U[1])/2?0:u<(U[1]+U[2])/2?1:2;art[i]=FR[f]+" · "+AR[f][k]}
 const pos=(gpu,c,t)=>{__main.opt(Object.assign({},base,{gpu,relg:gpu}));__main.set("Main ouverte",1,0);__main.set(c,t,0);m.cleD=m.cleM="";m.maj();return gpu?positionsGPU(m):Float32Array.from(m.M.pos)};
 const cfgs=Object.keys(CONFIG),FLEX=["Poing fermé","Index fermé seul","Majeur fermé seul","Annulaire fermé seul","Auriculaire fermé seul","Pouce fermé seul","Opposition du pouce","Pince pouce-index","Prise d'une barre","Prise d'un haltère"],NIV=[0,.25,.5,.75,1];
 const refs={};for(const c of cfgs)refs[c+1]=pos(false,c,1);for(const c of FLEX)for(const t of NIV)if(!refs[c+t])refs[c+t]=pos(false,c,t);
 const inZ=new Uint8Array(nv);for(let i=0;i<Z.n;i++)inZ[Z.idx[i]]=1;
 const R={longueur_main_px:+L.toFixed(1),sommets:nv,sommets_relaxes:Z.n,effectifs_par_region:{},effectifs_par_articulation:{},variantes:[]};for(let i=0;i<Z.n;i++){R.effectifs_par_region[reg[i]]=(R.effectifs_par_region[reg[i]]||0)+1;R.effectifs_par_articulation[art[i]]=(R.effectifs_par_articulation[art[i]]||0)+1}
 const st=()=>({max:0,s:0,n:0,n1:0,n3:0}),aj=(o,e)=>{o.s+=e;o.n++;if(e>o.max)o.max=e;if(e>1)o.n1++;if(e>3)o.n3++},fin=o=>({max_px:+o.max.toFixed(2),max_pc_main:+(100*o.max/L).toFixed(2),moyen_px:+(o.s/Math.max(1,o.n)).toFixed(3),sommets_au_dela_de_1_px:o.n1,sommets_au_dela_de_3_px:o.n3,sommets:o.n});
 for(const [it,w] of VAR){REL.it=it;REL.w=w;const V={passes:it,poids:w,par_configuration:{},par_region:{},par_articulation:{},par_flexion:{},hors_zone_max_px:0};const pr={},pa={};
  const mesure=(c,t,cumul)=>{const A=refs[c+t],G=pos(true,c,t),o=st();let hz=0;for(let v=0;v<nv;v++){if(inZ[v])continue;const e=Math.hypot(A[v*3]-G[v*3],A[v*3+1]-G[v*3+1],A[v*3+2]-G[v*3+2]);if(e>hz)hz=e}
   for(let i=0;i<Z.n;i++){const q=Z.idx[i]*3,e=Math.hypot(A[q]-G[q],A[q+1]-G[q+1],A[q+2]-G[q+2]);aj(o,e);if(cumul){aj(pr[reg[i]]||(pr[reg[i]]=st()),e);aj(pa[art[i]]||(pa[art[i]]=st()),e)}}if(hz>V.hors_zone_max_px)V.hors_zone_max_px=+hz.toFixed(3);return fin(o)};
  for(const c of cfgs)V.par_configuration[c]=mesure(c,1,true);for(const k in pr)V.par_region[k]=fin(pr[k]);for(const k in pa)V.par_articulation[k]=fin(pa[k]);
  for(const c of FLEX){V.par_flexion[c]={};for(const t of NIV)V.par_flexion[c][Math.round(t*100)+" %"]=mesure(c,t,false)}
  V.type_de_texture=REL.type;V.passages_de_rendu=REL.passes;R.variantes.push(V)}
 return R},VAR);
fs.writeFileSync(process.argv[3],JSON.stringify(r,null,1));
for(const V of r.variantes){console.log("\n=== "+V.passes+" passes, poids "+V.poids+" ("+V.passages_de_rendu+" passages de rendu, "+V.type_de_texture+") ; hors zone : "+V.hors_zone_max_px+" px");const t=(titre,O)=>{console.log("-- "+titre);for(const k in O)console.log("  "+k.padEnd(52)+" max "+String(O[k].max_px).padStart(6)+" px ("+O[k].max_pc_main+" %)  moyen "+O[k].moyen_px+"  >1 px : "+O[k].sommets_au_dela_de_1_px+"  >3 px : "+O[k].sommets_au_dela_de_3_px+" / "+O[k].sommets)};
 t("par région",V.par_region);t("par articulation",V.par_articulation);t("par configuration",V.par_configuration);console.log("-- par niveau de flexion (max / moyen)");for(const c in V.par_flexion)console.log("  "+c.padEnd(26)+Object.entries(V.par_flexion[c]).map(([k,o])=>k+" : "+o.max_px+" / "+o.moyen_px).join("   "))}
await b.close()})();
