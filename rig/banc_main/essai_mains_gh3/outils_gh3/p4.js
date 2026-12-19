// GH3 point 4 : cache quantifié de Recherche_R1_R12 (R3) comparé au format TBQ v1 (float32) et au format TBQ2 (int16 GH2), sur les poses réelles de la bibliothèque du geste.
// Calcul local PC (Node, sans WebGL). Mémoire : charge utile + mesure process.memoryUsage (arrayBuffers et tas JS) après ramasse-miettes forcé.
const SC=5.12,store=new Map(),osB=X.BIB.set.bind(X.BIB);X.BIB.set=(k,e)=>{if(!store.has(k))store.set(k,{dec:Float32Array.from(e.dec),loc:Float32Array.from(e.loc),pos:Float32Array.from(e.pos),nor:Float32Array.from(e.nor)});return osB(k,e)};
window.__n60='avant';setMode('TBQ');for(let z=0;z<30;z++)step('Main ouverte');for(const g of X.GESTE_GH)step(g.cfg);X.BIB.set=osB;
const E=[...store.values()],D=X.BD,PM=D.perm,k0=D.k0,nv=D.nv,TP=X.HAND.TAP,N3=nv*3;console.log('poses distinctes',E.length,'k0',k0);
const inv=new Int32Array(nv);for(let n=0;n<nv;n++)inv[PM[n]]=n;
// --- encodeurs
const enc={
 A_float32_v1:e=>({dec:e.dec.slice(),loc:e.loc.slice(),pos:e.pos.slice(),nor:e.nor.slice()}),
 B_GH2_int16:e=>{const c=[0,0,0];for(let k=0;k<N3;k++)c[k%3]+=e.pos[k];for(let j=0;j<3;j++)c[j]=Math.round(c[j]/nv);let m=0;for(let k=0;k<N3;k++)m=Math.max(m,Math.abs(e.pos[k]-c[k%3]));let s=1;while(s*2*m<32000&&s<1024)s*=2;const p=new Int16Array(N3),n=new Int16Array(N3);for(let k=0;k<N3;k++){p[k]=Math.round((e.pos[k]-c[k%3])*s);n[k]=Math.round(e.nor[k]*32767)}return {s,c,p,n}},
 B2_GH2_int16_normales_hors_bande:e=>{const r=enc.B_GH2_int16(e);r.n=r.n.slice(k0*3);r.hb=1;return r},
 C_R3_uint16_dec:e=>{const a=e.dec,q=new Uint16Array(N3),meta=new Float64Array(6);for(let j=0;j<3;j++){let lo=Infinity,hi=-Infinity;for(let i=j;i<N3;i+=3){lo=Math.min(lo,a[i]);hi=Math.max(hi,a[i])}meta[j]=lo;meta[j+3]=(hi-lo)/65535||1;for(let i=j;i<N3;i+=3)q[i]=Math.round((a[i]-lo)/meta[j+3])}const n=new Int16Array(N3-k0*3);for(let k=0;k<n.length;k++)n[k]=Math.round(e.nor[k0*3+k]*32767);return {q,meta,n}},
 C0_R3_sans_normales:e=>{const r=enc.C_R3_uint16_dec(e);delete r.n;return r}};
const oct=r=>Object.values(r).reduce((s,x)=>s+(x&&x.byteLength||0),0);
// --- décodeurs : remplissent des tampons de travail réutilisés (aucune allocation) : dec, loc, pos (renuméroté), nor (n >= k0 seulement comparé)
const W={dec:new Float32Array(N3),loc:new Float32Array(N3),pos:new Float32Array(N3),nor:new Float32Array(N3)},tmp=new Float32Array(N3),I=X.HAND.IH;
const _o=new Float32Array(3);X.versCoude(W0[0],W0[1],0,0,_o);const LL=_o[0];X.versCoude(W0[0]+AX[0],W0[1]+AX[1],0,0,_o);const SCm=1/(_o[0]-LL);console.log('L',LL,'SC',SCm);
const deco={
 A_float32_v1:(r,w)=>{w.dec.set(r.dec);w.loc.set(r.loc);w.pos.set(r.pos);w.nor.set(r.nor)},
 B_GH2_int16:(r,w)=>{const s=1/r.s;for(let k=0;k<N3;k+=3){w.pos[k]=r.p[k]*s+r.c[0];w.pos[k+1]=r.p[k+1]*s+r.c[1];w.pos[k+2]=r.p[k+2]*s+r.c[2]}const o0=r.hb?k0*3:0;for(let k=o0;k<N3;k++)w.nor[k]=r.n[k-o0]/32767;
  for(let n=0;n<nv;n++){const o=PM[n]*3;w.loc[o]=w.pos[n*3];w.loc[o+1]=w.pos[n*3+1];w.loc[o+2]=w.pos[n*3+2]}for(let v=0;v<nv;v++){const o=v*3,uu=(w.loc[o]-TP[o]-LL)*SCm,l=(w.loc[o+1]-TP[o+1])*SCm;w.dec[o]=W0[0]+uu*AX[0]-l*AX[1];w.dec[o+1]=W0[1]+uu*AX[1]+l*AX[0];w.dec[o+2]=(w.loc[o+2]-TP[o+2])*SCm}},
 C_R3_uint16_dec:(r,w)=>{const m=r.meta;for(let j=0;j<3;j++)for(let i=j;i<N3;i+=3)w.dec[i]=m[j]+r.q[i]*m[j+3];for(let o=0;o<N3;o+=3){X.versCoude(w.dec[o],w.dec[o+1],w.dec[o+2],o,w.loc);w.loc[o]+=TP[o];w.loc[o+1]+=TP[o+1];w.loc[o+2]+=TP[o+2]}
  for(let n=0;n<nv;n++){const o=PM[n]*3;w.pos[n*3]=w.loc[o];w.pos[n*3+1]=w.loc[o+1];w.pos[n*3+2]=w.loc[o+2]}
  if(r.n){for(let k=0;k<r.n.length;k++)w.nor[k0*3+k]=r.n[k]/32767}else{tmp.fill(0);const H=w.loc;for(let t=0;t<I.length;t+=3){const a=I[t]*3,b=I[t+1]*3,c=I[t+2]*3,ux=H[b]-H[a],uy=H[b+1]-H[a+1],uz=H[b+2]-H[a+2],vx=H[c]-H[a],vy=H[c+1]-H[a+1],vz=H[c+2]-H[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;tmp[a]+=nx;tmp[a+1]+=ny;tmp[a+2]+=nz;tmp[b]+=nx;tmp[b+1]+=ny;tmp[b+2]+=nz;tmp[c]+=nx;tmp[c+1]+=ny;tmp[c+2]+=nz}for(let n=k0;n<nv;n++){const o=PM[n]*3,l=Math.hypot(tmp[o],tmp[o+1],tmp[o+2])||1;w.nor[n*3]=tmp[o]/l;w.nor[n*3+1]=tmp[o+1]/l;w.nor[n*3+2]=tmp[o+2]/l}}}};
deco.B2_GH2_int16_normales_hors_bande=deco.B_GH2_int16;deco.C0_R3_sans_normales=deco.C_R3_uint16_dec;
const med=a=>{a=a.slice().sort((x,y)=>x-y);return a[Math.floor(a.length/2)]},mx=a=>Math.max(...a);
const res={};
for(const nom in enc){const R=E.map(enc[nom]);let eDec=0,eLoc=0,ePos=0,ang=0,ang1=0,nz=0;
 for(let p=0;p<E.length;p++){deco[nom](R[p],W);const e=E[p];for(let k=0;k<N3;k++){eDec=Math.max(eDec,Math.abs(W.dec[k]-e.dec[k]));eLoc=Math.max(eLoc,Math.abs(W.loc[k]-e.loc[k]));ePos=Math.max(ePos,Math.abs(W.pos[k]-e.pos[k]))}
  for(let n=k0;n<nv;n++){const o=n*3,a=e.nor,b=W.nor,d=Math.hypot(a[o],a[o+1],a[o+2])*Math.hypot(b[o],b[o+1],b[o+2]);if(!d){nz++;continue}const g=Math.acos(Math.min(1,Math.max(-1,(a[o]*b[o]+a[o+1]*b[o+1]+a[o+2]*b[o+2])/d)))*180/Math.PI;if(g>ang)ang=g;if(g>1)ang1++}}
 // temps de décodage complet d'une pose (dec + loc + pos + normales), 20 répétitions de toutes les poses
 const T=[];for(let r=0;r<20;r++)for(let p=0;p<E.length;p++){const t0=performance.now();deco[nom](R[p],W);T.push(performance.now()-t0)}
 // stabilité : deux décodages identiques ; ré-encodage du décodé = même octets (idempotence)
 deco[nom](R[0],W);const h1=H(W.dec)+H(W.pos)+H(W.nor);deco[nom](R[0],W);const h2=H(W.dec)+H(W.pos)+H(W.nor);const re=enc[nom]({dec:W.dec,loc:W.loc,pos:W.pos,nor:W.nor});const idem=Object.keys(R[0]).every(k=>!R[0][k]||!R[0][k].byteLength||Buffer.compare(Buffer.from(R[0][k].buffer,R[0][k].byteOffset,R[0][k].byteLength),Buffer.from(re[k].buffer,re[k].byteOffset,re[k].byteLength))===0);
 res[nom]={octets_par_pose:oct(R[0]),projection_40_poses_Mio:+(40*oct(R[0])/1048576).toFixed(3),projection_76_poses_Mio:+(76*oct(R[0])/1048576).toFixed(3),
  erreur_dec_px_modele:+(eDec/SC).toFixed(5),erreur_loc_px_modele:+eLoc.toFixed(5),erreur_pos_px_modele:+ePos.toFixed(5),normales_max_deg_hors_bande:+ang.toFixed(4),normales_sup_1deg:ang1,normales_nulles_ignorees:nz,
  decodage_ms_med:+med(T).toFixed(3),decodage_ms_max:+mx(T).toFixed(3),deterministe:h1===h2,reencodage_identique:idem};
 console.log(nom,JSON.stringify(res[nom]))}
// mémoire complète mesurée : 40 puis 76 poses de chaque format construites pour de bon, après gc
const gc=globalThis.gc||(()=>{});function mem(){gc();gc();const m=process.memoryUsage();return {ab:m.arrayBuffers,tas:m.heapUsed}}
for(const nom in enc)for(const n of [40,76]){const m0=mem();let L=[];for(let p=0;p<n;p++)L.push(enc[nom](E[p%E.length]));const m1=mem();res[nom]['memoire_mesuree_'+n+'_poses_Mio']={tableaux:+((m1.ab-m0.ab)/1048576).toFixed(3),tas_js:+((m1.tas-m0.tas)/1048576).toFixed(3)};L=null}
// coût d'une image interpolée (deux poses voisines → pos + normales de la main), 2000 essais
const tI={};{const a=E[10],b=E[11],u=.37,w=1-u;const Ra={},Rb={};for(const nom in enc){Ra[nom]=enc[nom](a);Rb[nom]=enc[nom](b)}const W2={dec:new Float32Array(N3),loc:new Float32Array(N3),pos:new Float32Array(N3),nor:new Float32Array(N3)},P=new Float32Array(N3),Nn=new Float32Array(N3);
 const lerpN=(A,B)=>{for(let v=0;v<N3;v+=3){const x=A[v]*w+B[v]*u,y=A[v+1]*w+B[v+1]*u,z=A[v+2]*w+B[v+2]*u,l=Math.hypot(x,y,z)||1;Nn[v]=x/l;Nn[v+1]=y/l;Nn[v+2]=z/l}};
 const F={A_float32_v1:()=>{const A=Ra.A_float32_v1,B=Rb.A_float32_v1;for(let v=0;v<N3;v++)P[v]=A.pos[v]*w+B.pos[v]*u;lerpN(A.nor,B.nor)},
  B_GH2_int16:()=>{const A=Ra.B_GH2_int16,B=Rb.B_GH2_int16,s0=w/A.s,s1=u/B.s;for(let v=0;v<N3;v+=3){P[v]=A.p[v]*s0+B.p[v]*s1+A.c[0]*w+B.c[0]*u;P[v+1]=A.p[v+1]*s0+B.p[v+1]*s1+A.c[1]*w+B.c[1]*u;P[v+2]=A.p[v+2]*s0+B.p[v+2]*s1+A.c[2]*w+B.c[2]*u}for(let v=0;v<N3;v+=3){const x=A.n[v]*w+B.n[v]*u,y=A.n[v+1]*w+B.n[v+1]*u,z=A.n[v+2]*w+B.n[v+2]*u,l=Math.hypot(x,y,z)||1;Nn[v]=x/l;Nn[v+1]=y/l;Nn[v+2]=z/l}},
  C_R3_uint16_dec:()=>{deco.C_R3_uint16_dec(Ra.C_R3_uint16_dec,W);deco.C_R3_uint16_dec(Rb.C_R3_uint16_dec,W2);for(let v=0;v<N3;v++)P[v]=W.pos[v]*w+W2.pos[v]*u;lerpN(W.nor,W2.nor)}};
 for(const nom in F){const T=[];for(let r=0;r<2000;r++){const t0=performance.now();F[nom]();T.push(performance.now()-t0)}tI[nom]={med:+med(T).toFixed(3),p99:+T.sort((x,y)=>x-y)[Math.floor(.99*T.length)].toFixed(3),max:+mx(T).toFixed(3)}}}
res.image_interpolee_ms=tI;console.log(JSON.stringify(tI));fs.writeFileSync('p4.json',JSON.stringify(res,null,1))
