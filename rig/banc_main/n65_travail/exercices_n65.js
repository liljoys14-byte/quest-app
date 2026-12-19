// BANC N.63 : exercices et COORDINATION ARTICULAIRE (épaule, ceinture scapulaire, tronc, coude avec butée C7, poignet, main N.61).
// Règles : longueurs des os INCHANGÉES (cinématique inverse à deux os de longueurs L1, L2), pivots non déplacés, main jamais glissée sur un support fixe :
// si la cible est inaccessible, la différence est reportée d'abord sur la CEINTURE SCAPULAIRE (hypothèse du banc : ±20 px P00 ≈ 3 cm le long de l'axe épaule → poignet),
// puis sur le TRONC (position du corps), et l'erreur résiduelle éventuelle est MESURÉE et affichée, jamais cachée.
// Charge mobile (haltère, barre libre) : la main suit le bras ; deux mains sur une même barre restent liées (même hauteur, même écartement).
// Support fixe (barre de traction, sol) : la prise ne bouge pas ; le corps s'adapte.
// HYPOTHÈSES DU BANC : épaule = rotule idéale sans limites ; ceinture scapulaire = translation de l'épaule de ±20 px ; tronc = corps rigide (translation ou rotation autour des pieds) ;
// largeur d'épaules 240 px P00 (≈ 36 cm, la vue de profil ne la donne pas) ; plan du bras fixé par exercice (pas de rotation interne / externe de l'humérus résolue).
"use strict";
(function(){
const X=window.N63,K=window.__coude,N=K.N62,A=K.ANAT,D2R=Math.PI/180,{rot,cross,dot,nrm,add,sub}=X;
const S0=[565,335,0];const PREC={};
const bump=t=>.5-.5*Math.cos(2*Math.PI*t);
const ACT=a=>({biceps:a,brachial:a,brachioradial:a,flechisseurs:a,triceps:0,extenseurs:0});
// repère de prise dans l'espace de la main (après poignet) : centre, direction de la barre ou de la paume
function prise(m,cfg,wf,wd,typ){const pz=m.pose,sv={...pz};const P=[];if(typ==="paume"){const c=[(W0[0]+CH.middle.J[0][0])/2,(W0[1]+CH.middle.J[0][1])/2,-60];P.push(c,[c[0],c[1],c[2]-200],[c[0]+AX[0]*200,c[1]+AX[1]*200,c[2]])}
 else{const a=BARRE.a,b=BARRE.b,c=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],u=nrm(sub(b,a));P.push(c,add(c,u,200))}
 m.pose=Object.assign({},pz,{"wrist.flex":wf,"wrist.dev":wd,"forearm.rot":0});m.monde.regle(m.pose);const src=new Float32Array(P.flat()),dst=new Float32Array(src.length);m.monde.applique(src,dst,P.length);m.pose=sv;m.monde.regle(sv);return dst}
// prise → monde, pour un repère de bras donné
function priseMonde(m,cfg,wf,wd,typ,pose,Rm,S){const d=prise(m,cfg,wf,wd,typ),n=d.length/3,L=new Float32Array(d.length);for(let k=0;k<n;k++)X.pointMain(d[k*3],d[k*3+1],d[k*3+2],pose,L,k*3);const W=X.versMonde(L,n,Rm,S,new Float32Array(L.length));const pts=[];for(let k=0;k<n;k++)pts.push([W[k*3],W[k*3+1],W[k*3+2]]);return pts}
function repere(ik){return [ik.h,ik.a,ik.z]}
// orientation : écart angulaire (°) entre les directions de la prise et les cibles (barre : axe ∥ Z, signe libre ; paume : normale et doigts)
function ecartOr(pts,typ,cib){const c=pts[0];if(typ==="paume"){const nP=nrm(sub(pts[1],c)),dF=nrm(sub(pts[2],c));return Math.max(Math.acos(Math.min(1,dot(nP,cib.n)))*180/Math.PI,Math.acos(Math.min(1,dot(dF,cib.f)))*180/Math.PI)}
 const u=nrm(sub(pts[1],c));return Math.acos(Math.min(1,Math.abs(dot(u,cib.u))))*180/Math.PI}
// résolution d'un côté sur SUPPORT FIXE : prise en G, orientation cible ; épaule voulue Sv, direction de compensation dc ; renvoie l'état complet + mesures
const RG={k:.002};X.RG=RG;
function resoutFixe(i,E,SvF,G,dc,prec){const m=MAINS[i],act=E.act,typ=E.prise,cib=E.cible;let wf=prec?prec.wf:(E.wf0||0),wd=prec?prec.wd:0,p=prec?prec.p:E.p,W=prec?prec.W.slice():add(G,E.w0||[0,-40,0]),psi=prec?prec.psi:0,Sv=SvF(W),S=Sv.slice(),res=null;N.act=act;const PR=E.pPlage||[E.p,E.p];
 const fmax=N.butee?N.angleAtteint(N.amplitude).f:N.amplitude;let comp=0;
 for(let it=0;it<(prec?14:60);it++){ // 1) épaule et coude depuis le poignet estimé (épaule voulue recalculée pour ce poignet ; pivotement du plan du bras ψ autour de l'axe épaule-poignet)
  Sv=SvF(W);S=Sv.slice();const nP=()=>{const n0=poleN(E,S,W),w=nrm(sub(W,S));return nrm(X.rot(n0,w,psi*D2R))};let ik=X.ikPlan(S,W,nP());let fE=ik.f;comp=0;
  if(fE>fmax+1e-6){ // butée : le coude n'atteint pas l'angle voulu → épaule repoussée le long de dc jusqu'à |S−W| = d(fmax)
   const dm=X.dist(fmax),sw=sub(S,W);const bq=dot(sw,dc),cq=dot(sw,sw)-dm*dm,disc=bq*bq-cq,t=-bq+Math.sqrt(Math.max(0,disc));comp=t;S=add(Sv,dc,t);ik=X.ikPlan(S,W,nP());fE=ik.f}
  const fR=X.demandePour(Math.min(fE,fmax),act)??N.amplitude;let pose=K.poseEff({f:fR,p});
  // 2) orientation du poignet (descente par coordonnées, bornes du banc N.61)
  const w=nrm(sub(W,S)),n0=poleN(E,S,W),Rps=ps=>{const n=nrm(X.rot(n0,w,ps*D2R)),k=X.ikPlan(S,W,n);return repere(k)};
  const cout=(a,b,pp,ps)=>ecartOr(priseMonde(m,E.cfg,a,b,typ,{f:pose.f,p:pp},Rps(ps),S),typ,cib)+.02*Math.abs(pp-E.p)+.02*Math.abs(ps)+RG.k*((pp-E.p)**2+ps*ps+a*a+b*b);let best=cout(wf,wd,p,psi);const cl=(v,L)=>Math.max(L[0],Math.min(L[1],v)),PS=E.psiPlage||[-40,40];
  for(const st of (it?[4,2,1,.5,.25]:[16,8,4,2,1,.5]))for(let r=0;r<3;r++)for(const [da,db,dp,dq] of [[st,0,0,0],[-st,0,0,0],[0,st,0,0],[0,-st,0,0],[0,0,st,0],[0,0,-st,0],[0,0,0,st],[0,0,0,-st]]){const a=cl(wf+da,LIM["wrist.flex"]),b=cl(wd+db,LIM["wrist.dev"]),q=cl(p+dp,PR),u=cl(psi+dq,PS);const c=cout(a,b,q,u);if(c<best-1e-4){best=c;wf=a;wd=b;p=q;psi=u}}
  ik=X.ikPlan(S,W,nP());const R=repere(ik);best=ecartOr(priseMonde(m,E.cfg,wf,wd,typ,{f:pose.f,p},R,S),typ,cib);
  pose=K.poseEff({f:fR,p});
  // 3) correction du poignet pour amener la prise sur G
  const pts=priseMonde(m,E.cfg,wf,wd,typ,pose,R,S),err=sub(G,pts[0]);W=add(W,err);res={ik,fR,fE:pose.f,comp:pose.comp,S,Rm:R,wf,wd,p,psi,W:W.slice(),errOr:best,errPos:Math.hypot(...err),depl:comp};if(Math.hypot(...err)<.05)break}
 // compensation : ceinture scapulaire d'abord (≤ 20 px), puis tronc
 const sc=Math.min(res.depl,X.B.hyp.scapula);res.scapula=sc;res.tronc=res.depl-sc;return res}
function poleN(E,S,W){const z=E.n;const ik=X.ikPlan(S,W,z),El=add(S,ik.h,A.L1),mid=add(S,sub(W,S),.5);return dot(sub(El,mid),E.pole)>=0?z:z.map(c=>-c)}
// charge MOBILE : humérus imposé, coude demandé → atteint, la main suit
function resoutMobile(i,E,t,nom){E.nom=nom;const act=E.act,fR=E.fR(t);N.act=act;const pose=K.poseEff({f:fR,p:E.p}),h=E.h(t),z=E.n,a=nrm(cross(z,h));const R=[h,a,z],S=E.S(t);
 let wf=E.wf0||0,wd=0,p=E.p,errOr=0;const m=MAINS[i];
 if(E.cible){const PR=E.pPlage||[p,p],cl=(v,L)=>Math.max(L[0],Math.min(L[1],v)),cout=(a,b,pp)=>ecartOr(priseMonde(m,E.cfg,a,b,E.prise,{f:pose.f,p:pp},R,S),E.prise,E.cible)+.02*Math.abs(pp-E.p);const pr=PREC["m"+E.nom+i];if(pr){wf=pr[0];wd=pr[1];p=pr[2]}let best=cout(wf,wd,p);
  for(const st of (pr?[4,2,1,.5,.25]:[16,8,4,2,1,.5,.25]))for(let r=0;r<3;r++)for(const [da,db,dp] of [[st,0,0],[-st,0,0],[0,st,0],[0,-st,0],[0,0,st],[0,0,-st]]){const a=cl(wf+da,LIM["wrist.flex"]),b=cl(wd+db,LIM["wrist.dev"]),q=cl(p+dp,PR);const c=cout(a,b,q);if(c<best-1e-4){best=c;wf=a;wd=b;p=q}}PREC["m"+E.nom+i]=[wf,wd,p]}
 const pose2=K.poseEff({f:fR,p}),pts=priseMonde(m,E.cfg,wf,wd,E.prise,pose2,R,S);errOr=E.prise==='barre'?ecartOr(pts,'barre',{u:[0,0,1]}):0;return {fR,fE:pose2.f,comp:pose2.comp,S,Rm:R,wf,wd,p,pts,errPos:0,errOr,scapula:0,tronc:0,depl:0}}
// ---------- les cinq exercices (le bras proche est résolu ; le bras éloigné l'est dans le monde MIROIR z → −z − largeur) ----------

const EX={
 "Curl avec haltère":{type:"mobile",cfg:"Prise d'un haltère",prise:"barre",p:-80,fR:t=>5+135*bump(t),h:t=>[0,1,0],n:[0,0,1],S:t=>S0,desc:"Debout, coude au corps, charge mobile : la main suit l'avant-bras."},
 "Curl avec barre (deux mains)":{type:"lie",cible:{u:[0,0,1]},pPlage:[-85,-45],cfg:"Prise d'une barre",prise:"barre",p:-80,fR:t=>5+135*bump(t),h:t=>[0,1,0],n:[0,0,1],S:t=>S0,desc:"Barre libre tenue à deux mains : les deux prises restent à la même hauteur."},
 "Traction en pronation":{type:"fixe",pPlage:[20,80],cfg:"Prise d'une barre",prise:"barre",p:80,fInt:t=>5+135*bump(t),n:[1,0,0],pole:[0,.3,1],large:70,cible:{u:[0,0,1]},desc:"Barre fixe, prise large en pronation : le corps monte, la prise ne glisse pas."},
 "Traction en supination":{type:"fixe",pPlage:[-85,-30],cfg:"Prise d'une barre",prise:"barre",p:-80,fInt:t=>5+140*bump(t),n:[0,0,1],pole:[-1,.4,0],large:0,cible:{u:[0,0,1]},desc:"Barre fixe, prise serrée en supination (menton au-dessus de la barre)."},
 "Pompe (paumes au sol)":{type:"pompe",pPlage:[20,80],cfg:"Appui de pompe",prise:"paume",p:80,wf0:-80,fInt:t=>8+87*bump(t),n:[0,0,1],pole:[1,0,0],cible:{n:[0,1,0],f:[-1,0,0]},desc:"Paumes ancrées au sol, corps rigide pivotant sur les pieds."},
 "Développé couché":{type:"guide",cfg:"Prise d'une barre",prise:"barre",p:80,pPlage:[20,80],fInt:t=>15+85*bump(t),n:[1,0,0],pole:[0,.6,.8],large:80,cible:{u:[0,0,1]},S:[565,600,0],desc:"Couché sur le banc, barre libre à deux mains, coudes ouverts : la barre suit une verticale au-dessus des épaules."},
};
// humérus et plan du développé : coudes ouverts (le plan contient la verticale et l'axe latéral)
function etatCote(nom,i,t,act){const E=Object.assign({},EX[nom],{act});
 if(E.type==="mobile"||E.type==="lie"){if(E.nPlan)E.n=E.nPlan(t);let r=resoutMobile(i,E,t,nom);return r}
 if(E.type==="fixe"){ // corps suspendu : épaule voulue = départ + montée calculée à partir de l'angle voulu ; barre et prise fixes, posées à t = 0
  const dz=E.large,dv=f=>Math.sqrt(Math.max(1,X.dist(f)**2-dz*dz));if(!E._G||E._Gk!==X.B.morpho+i){const W=add(S0,[E.p<0?-15:0,-dv(5),dz]);const ik=X.ikPlan(S0,W,poleN(E,S0,W)),pose=K.poseEff({f:ik.f,p:E.p});E._G=EX[nom]._G=priseMonde(MAINS[i],E.cfg,0,0,E.prise,pose,repere(ik),S0)[0];EX[nom]._Gk=E._Gk=X.B.morpho+i}
  const dI=X.dist(E.fInt(t)),SvF=W=>{const hx=S0[0]-W[0],hz=S0[2]-W[2],v=Math.sqrt(Math.max(1,dI*dI-hx*hx-hz*hz));return [S0[0],W[1]+v,S0[2]]};
  const r=resoutFixe(i,E,SvF,E._G,[0,1,0],PREC[nom+i]);PREC[nom+i]=r;r.fInt=E.fInt(t);return r}
 if(E.type==="guide"){ // charge libre guidée : épaule fixe sur le banc, prise sur une verticale à la distance voulue (coude voulu fInt) ; deux mains liées par symétrie
  const Sb=E.S,dI=X.dist(E.fInt(t)),off=35,Gt=[Sb[0]+20,0,Sb[2]+E.large],hz=Math.hypot(Gt[0]-Sb[0],Gt[2]-Sb[2]);Gt[1]=Sb[1]-Math.sqrt(Math.max(1,(dI+off)**2-hz*hz));
  const r=resoutFixe(i,E,W=>Sb.slice(),Gt,[0,1,0],PREC[nom+i]);PREC[nom+i]=r;r.fInt=E.fInt(t);r.G=Gt;return r}
 if(E.type==="pompe"){ // corps rigide pivotant autour des pieds F ; paumes fixes au sol
  const Yf=900,F=[565+950,Yf,0],Lb=Math.hypot(950,380);if(!E._G){E._G=EX[nom]._G=[565,Yf,0]}const G=E._G,fI=E.fInt(t),dd=X.dist(fI);let ph=0;
  const SvF=W=>{let lo=0,hi=Math.PI/2;for(let k=0;k<50;k++){const q=(lo+hi)/2,S=[F[0]-Lb*Math.cos(q),F[1]-Lb*Math.sin(q),0];Math.hypot(S[0]-W[0],S[1]-W[1],S[2]-W[2])>dd?hi=q:lo=q}ph=(lo+hi)/2;return [F[0]-Lb*Math.cos(ph),F[1]-Lb*Math.sin(ph),0]};
  const r=resoutFixe(i,Object.assign(E,{wf0:-80,w0:[30,-35,0]}),SvF,G,[0,-1,0],PREC[nom+i]);PREC[nom+i]=r;r.fInt=fI;r.phi=ph;return r}}
window.N63.EX=EX;window.N63.PREC=PREC;window.N63.etatCote=etatCote;window.N63.bump=bump;window.N63.ACT=ACT;window.N63.priseMonde=priseMonde;
})();
