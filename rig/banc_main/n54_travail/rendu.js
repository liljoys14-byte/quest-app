function geometrieRepos(){prepareSections();
 // profondeur des pivots : voûte transversale pour les doigts ; base du pouce du côté palmaire du carpe
 for(let f=0;f<4;f++){const c=CH[NOMS[f]];c.z0=voute(1,LF[f],ST[NST-1][4]);const t=STt[NST-1];c.zTete=paumeZ(c.J[0][0]-t[0]*3,c.J[0][1]-t[1]*3)?PZ[1]:undefined}{const c=CH.thumb,k=Math.max(0,Math.min(NST-1,Math.round(stationDe(c.J[0][0],c.J[0][1]))));c.z0=-.35*SEC[k].hP}
 prepareBarre();prepareVoute();
 // chaque doigt : sections, repères au repos (pose du dessin) et en pose d'extraction (doigts écartés)
 for(const nom of NOMS){const ch=CH[nom];prepareDoigt(ch);ch.sqRepos=squelette(ch,REPOS);ch.tabRepos=tableChaine(ch,ch.sqRepos,new Float32Array(ch.n*TC));ch.plRepos=plisDe(ch,ch.sqRepos);
  ch.sqR=squelette(ch,{yaw:ch.pouce?EXTR.thumb.map(v=>v*RAD):[EXTR[nom]*RAD,0,0],pitch:[0,0,0],roll:[0,0,0]});ch.RT=tableChaine(ch,ch.sqR,new Float32Array(ch.n*TC));ch.plR=plisDe(ch,ch.sqR)}
 // partie de chaque doigt qui, au repos, est noyée dans la paume (racine) : elle n'est pas testée contre la paume
 for(const nom of NOMS){const ch=CH[nom],sq=ch.sqRepos;let ul=0;for(let r=0;r<ch.nr;r++){const c=centre(ch,sq,ch.ur[r]);if(paumeZ(c.pos[0],c.pos[1]))ul=ch.ur[r]}// doigts : la première phalange s'articule contre le coussinet de la paume ; sur une longueur égale à l'épaisseur palmaire sous le pivot plus son propre rayon, sa chair recouvre celle de la paume par conception (pli de flexion MCP)
  if(ch.pouce)ch.uLibre=Math.max(ch.U[1],Math.min(ul+ch.du*4,ch.U[2]));else{let rp=0;for(let r=0;r<ch.nr;r++)if(ch.ur[r]<ch.L[0]*.5)rp=ch.rp[r];ch.uLibre=Math.min(Math.max(ul+ch.du*4,SEC[NST-1].hP+ch.z0+rp),ch.U[1])}}
 prepareChamp();degage();construitPeau();
 const E={};for(const nom of NOMS)E[nom]=echantillons(CH[nom],CH[nom].sqRepos);for(const nom in VOISIN)LATREPOS[nom]=penetration(E[nom],false,[E[VOISIN[nom][0]]],true)[0]}
// PIECES : la peau est UN maillage ; elle est seulement DESSINÉE en six groupes de triangles (un par dessin d'origine : paume, pouce, quatre doigts) qui partagent les mêmes sommets
let BT=null;
function chargePeau(){for(const p of PIECES){if(p.equipement){let o=0;const n=20;for(const e of [BARRE.a,BARRE.b])for(let s=0;s<n;s++){const a=2*Math.PI*s/n;p.rest[o++]=e[0]+AX[0]*BARRE.r*Math.cos(a);p.rest[o++]=e[1]+AX[1]*BARRE.r*Math.cos(a);p.rest[o++]=e[2]+BARRE.r*Math.sin(a)}for(const e of [BARRE.a,BARRE.b]){p.rest[o++]=e[0];p.rest[o++]=e[1];p.rest[o++]=e[2]}oriente(p);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.bi);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,p.I,gl.STATIC_DRAW);habille(p);continue}
  p.I=MESH.G[p.nom];p.n=MESH.nv;p.rest=MESH.repos;p.t=MESH.t;p.E=null;gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.bi);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,p.I,gl.STATIC_DRAW)}
 gl.bindBuffer(gl.ARRAY_BUFFER,BT);gl.bufferData(gl.ARRAY_BUFFER,MESH.t,gl.STATIC_DRAW)}
function statique(){BT=gl.createBuffer();geometrieRepos();ORDRE.forEach((nom,i)=>PIECES.push({nom,id:i+1,groupe:true,ch:CH[nom]||null,boite:nom==="palm"?BOP:CH[nom].boite,bt:BT,bi:gl.createBuffer()}));
 {const I=[],n=20;for(let s=0;s<n;s++){const b=(s+1)%n;I.push(s,b,n+s,b,n+b,n+s,2*n,b,s,2*n+1,n+s,n+b)}const nn=2*n+2;PIECES.push({nom:"barre",id:7,I:new Uint16Array(I),n:nn,rest:new Float32Array(nn*3),t:new Float32Array(nn*3),boite:BOP,bt:gl.createBuffer(),bi:gl.createBuffer(),equipement:true})}
 chargePeau()}
// une MAIN = une instance : sa pose, ses tampons de sommets. Les deux mains partagent la structure, les textures, les attaches et les indices.
const T={contacts:0,deform:0,monde:0,normales:0,envoi:0,rendu:0,n:0};
function Main(dec){const m={pose:Object.assign({},DEF),dec:dec||[0,0],monde:Monde(),P:{},rapport:{},sq:{},tab:{},pl:{},psi:[0,0,0,0,0],act:[0,0,0,0,1],M:null};
 const alloue=()=>{const n=MESH.nv,o=m.M;m.M={n,loc:new Float32Array(n*3),pos:new Float32Array(n*3),nor:new Float32Array(n*3),bp:o?o.bp:gl.createBuffer(),bn:o?o.bn:gl.createBuffer()};for(const p of PIECES)if(!p.equipement)m.P[p.nom]=m.M};alloue();
 const pb=PIECES.find(p=>p.equipement),B=m.P.barre={loc:new Float32Array(pb.n*3),pos:new Float32Array(pb.n*3),nor:new Float32Array(pb.n*3),bp:gl.createBuffer(),bn:gl.createBuffer()};
 for(const nom of NOMS)m.tab[nom]=new Float32Array(CH[nom].n*TC);
 m.maj=function(){if(m.M.n!==MESH.nv)alloue();const M=m.M;let t0=performance.now();const eff=resout(m.pose,m.rapport);let t1=performance.now();T.contacts+=t1-t0;
  for(const nom of NOMS){m.sq[nom]=eff[nom].sq;tableChaine(CH[nom],m.sq[nom],m.tab[nom]);m.pl[nom]=plisDe(CH[nom],m.sq[nom])}
  for(const f of [2,3])m.psi[f]=VOUTE.actif?VOUTE.max[f]*RAD*sm(Math.max(0,eff[NOMS[f]].an.pitch[0])/(80*RAD)):0;
  for(let f=0;f<4;f++){const an=eff[NOMS[f]].an;m.act[f]=an.pitch[0]+an.pitch[1]>60*RAD?1:0}deforme(m.tab,m.pl,m.psi,M.loc,m.act);B.loc.set(pb.rest);let t2=performance.now();T.deform+=t2-t1;
  m.monde.regle(m.pose);m.monde.applique(M.loc,M.pos,M.n);m.monde.applique(B.loc,B.pos,pb.n);let t3=performance.now();T.monde+=t3-t2;
  const ng=AFF.normalesGPU&&DERIV;if(!ng){normales(M.pos,MESH.I,M.nor);normales(B.pos,pb.I,B.nor)}let t4=performance.now();T.normales+=t4-t3;
  for(const q of [M,B]){gl.bindBuffer(gl.ARRAY_BUFFER,q.bp);gl.bufferData(gl.ARRAY_BUFFER,q.pos,gl.DYNAMIC_DRAW);if(!ng){gl.bindBuffer(gl.ARRAY_BUFFER,q.bn);gl.bufferData(gl.ARRAY_BUFFER,q.nor,gl.DYNAMIC_DRAW)}}T.envoi+=performance.now()-t4};
 return m}
