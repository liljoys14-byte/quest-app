// N.66 : PRÉPARATION DES NIVEAUX EN ARRIÈRE-PLAN (Worker). Le Worker charge une copie du module du coude (coude_n66.js + correctifs),
// applique la morphologie, extrait le maillage, calcule les poids, les muscles et les tables de butée, puis renvoie l'INSTANCE (sans les primitives,
// recalculées en 1 ms sur le fil principal). Le fil principal ne fait plus que prepareMains (main posée sur le nouveau coude) et la bande du poignet.
// Expérimental, indépendant du moteur AAE.
(function(){const X=window.N63,K=window.__coude,N=K.N62;N.buteeCache=N.buteeCache||{};let W=null,id=0;const att=new Map();X.STW={envois:0,recus:0,tWorker:[],tFil:[],erreurs:0};
function code(){return "self.window=self;\n"+window.__SRC_COUDE66+"\n;("+function(){const K=self.__coude,N=K.N62;
 onmessage=e=>{const d=e.data;try{Object.assign(N,d.C62);N.buteeCache=d.buteeCache||{};const t0=performance.now();K.appliqueMorpho(d.morpho);K.prepareStations();K.preparePrims();K.resetV0();K.prepareMaillage(d.cell);N.reprepare();if(N.apresMorpho)N.apresMorpho();
  // découpe du bras (même règle que prepareCoude) et sommets mobiles de la région des normales (même règle que prepRegion de n66_ui.js)
  const M=K.MESH,L=K.ANAT.L1+K.ANAT.L2,xC=L+d.uCut,keep=[];for(let t=0;t<M.I.length;t+=3){let ok=true;for(let k=0;k<3;k++)if(M.P[M.I[t+k]*3]>xC+d.recouvre)ok=false;if(ok)keep.push(M.I[t],M.I[t+1],M.I[t+2])}
  const nv=M.nv,P0=M.P,tmp=new Float32Array(nv*3),dyn=new Uint8Array(nv),sv=N.act;for(const f of [0,40,80,120,150])for(const p of [-90,0,90])for(const act of [0,1]){N.act=act;const PE=K.poseEff({f,p});K.deformeLocal(PE,tmp);for(let v=0;v<nv;v++)if(!dyn[v]&&(Math.abs(tmp[v*3]-P0[v*3])>1e-5||Math.abs(tmp[v*3+1]-P0[v*3+1])>1e-5||Math.abs(tmp[v*3+2]-P0[v*3+2])>1e-5))dyn[v]=1}N.act=sv;K.resetV0();
  const IA=Uint32Array.from(keep);
  // N.67 (A5) : préparation de la main sur ce coude DANS le Worker (mêmes fonctions que le fil principal, recopiées par leur texte source)
  let HAND=null,msMains=0;if(d.mains)self.__DM=d.mains;if(d.avecMains&&self.__DM){d.mains=self.__DM;const tm=performance.now();const fab=new Function("env","const {K,N,A,B,SC,W0,AX,MESH,MAINS,OPT,N61,REF61,O64,STC,poseMain,Main}=env;let HAND=null;const ARM=env.ARM;\n"+d.mains.src+"\nreturn prepareMains;");
   const pm=fab({K,N,A:K.ANAT,B:d.B,SC:5.12,W0:d.mains.W0,AX:d.mains.AX,MESH:{nv:d.mains.nv,I:d.mains.I},MAINS:[{M:{pos:d.mains.MP}}],OPT:{},N61:{},REF61:{OPT:{},N61:{}},O64:{},STC:{},poseMain:()=>{},Main:()=>({M:{pos:d.mains.MP}}),ARM:{IA}});HAND=pm();delete HAND.loc;msMains=performance.now()-tm}
  const ki=K.instGet(),ni=N.instGet();delete ki.PRIMS;const bufs=new Set(),f=(x,vu)=>{if(!x||typeof x!=="object"||vu.has(x))return;vu.add(x);if(ArrayBuffer.isView(x)){bufs.add(x.buffer);return}for(const k in x)f(x[k],vu)};f([ki,ni,IA,dyn],new Set());if(HAND)for(const k of ["IH","R","TAP","SH"])bufs.add(HAND[k].buffer);
  postMessage({id:d.id,cell:d.cell,morpho:d.morpho,ki,ni,IA,dyn,xC,HAND,msMains,ms:performance.now()-t0,buteeCache:N.buteeCache},[...bufs])}catch(err){postMessage({id:d.id,erreur:String(err&&err.stack||err)})}}}.toString()+")();";}
let DMenv=false;function ouvre(){if(W)return W;DMenv=false;W=new Worker(URL.createObjectURL(new Blob([code()],{type:"text/javascript"})));W.onmessage=e=>{const d=e.data,r=att.get(d.id);att.delete(d.id);X.STW.recus++;if(d.erreur){X.STW.erreurs++;r.rej(new Error(d.erreur));return}if(d.buteeCache){N.buteeCache=Object.assign(N.buteeCache||{},d.buteeCache)}r.res(d)};return W}
// prépare un niveau sans bloquer : renvoie une promesse ; finit (fil principal) par instSet + prepareMains, mesuré à part
// N.67 : la RÉCEPTION (données du Worker arrivées) est séparée de l'APPLICATION (fil principal), pour l'appliquer au moment choisi (entre deux exercices).
X.recoitNiveauFond=(cell,morpho)=>new Promise((res,rej)=>{const k=++id;att.set(k,{res,rej});X.STW.envois++;ouvre().postMessage({id:k,cell,morpho,C62:X.C62,buteeCache:N.buteeCache||{},uCut:X.B.uCut,recouvre:X.B.recouvre,B:Object.assign({},X.B,{hyp:Object.assign({},X.B.hyp)}),avecMains:!X.O64.mainsFil,mains:(!X.O64.mainsFil&&!DMenv)?(DMenv=true,X.donneesMainsW()):null})}).then(d=>{d.tRecu=performance.now();return d});
// application : t.morpho = primitives de la morphologie, t.mains = préparation des mains sur ce coude, t.reste = bande, région, instantané ; le niveau construit devient courant
X.appliqueNiveauRecu=d=>{const t0=performance.now();K.appliqueMorpho(d.morpho);K.prepareStations();K.preparePrims();const t1=performance.now();const ki=Object.assign(d.ki,{PRIMS:K.PRIMS});const e=X.construitNiveauDepuis(d.cell,d.morpho,ki,d.ni,d);
 const tf=performance.now()-t0;X.STW.tWorker.push(d.ms);X.STW.tFil.push(tf);e.msWorker=d.ms;e.msFil=tf;e.t67={morpho:t1-t0,mains:e.parts.mains,reste:tf-(t1-t0)-e.parts.mains};return e};
X.prepareNiveauFond=(cell,morpho)=>X.recoitNiveauFond(cell,morpho).then(d=>X.appliqueNiveauRecu(d));
X.fermeWorker=()=>{if(W){W.terminate();W=null}};
})();
