// interface du banc N.62 (coude) : curseurs, positions sportives, animations, mesures, test S25
"use strict";
window.POSES62={
 "Tendu (neutre)":{f:0,p:0},"Repos du moteur":{f:4.5,p:0},
 "Pompes haut":{f:8,p:75},"Pompes bas":{f:95,p:75},
 "Tractions bas":{f:5,p:80},"Tractions haut":{f:125,p:80},"Traction supination haut":{f:130,p:-80},
 "Curl bas":{f:5,p:-80},"Curl milieu":{f:80,p:-80},"Curl haut":{f:140,p:-80},"Curl marteau haut":{f:140,p:0},
 "Développé bas":{f:100,p:80},"Développé haut":{f:10,p:80},
 "Tirage départ":{f:5,p:0},"Tirage fin":{f:110,p:0},
 "Flexion profonde":{f:150,p:0},"Pronation seule":{f:4.5,p:80},"Supination seule":{f:4.5,p:-85},
};
window.ANIM62={
 "Curl (lent)":{d:3.0,cle:[[0,{f:5,p:-80}],[.5,{f:140,p:-80}],[1,{f:5,p:-80}]]},
 "Curl (rapide)":{d:.8,cle:[[0,{f:5,p:-80}],[.5,{f:140,p:-80}],[1,{f:5,p:-80}]]},
 "Pompes":{d:2.0,cle:[[0,{f:8,p:75}],[.5,{f:95,p:75}],[1,{f:8,p:75}]]},
 "Tractions":{d:2.4,cle:[[0,{f:5,p:80}],[.5,{f:125,p:80}],[1,{f:5,p:80}]]},
 "Pronosupination seule":{d:2.4,cle:[[0,{f:4.5,p:-85}],[.5,{f:4.5,p:80}],[1,{f:4.5,p:-85}]]},
 "Combiné flexion + rotation":{d:3.2,cle:[[0,{f:0,p:-85}],[.25,{f:150,p:-85}],[.5,{f:150,p:80}],[.75,{f:0,p:80}],[1,{f:0,p:-85}]]},
 "Répété (5 curls)":{d:5.0,cle:[0,.1,.2,.3,.4,.5,.6,.7,.8,.9,1].map((t,i)=>[t,i%2?{f:140,p:-80}:{f:5,p:-80}])},
};
window.interpAnim=function(A,t){const C=A.cle;let k=0;while(k<C.length-2&&t>C[k+1][0])k++;const a=C[k],b=C[k+1];let u=(t-a[0])/(b[0]-a[0]);u=Math.max(0,Math.min(1,u));u=u*u*(3-2*u);return {f:a[1].f+(b[1].f-a[1].f)*u,p:a[1].p+(b[1].p-a[1].p)*u}};
window.interfaceBanc=function(){const K=window.__coude,E=K.ETAT,$=id=>document.getElementById(id);
 const courbe=()=>{const c=$("courbe");if(!c)return;const g=c.getContext("2d"),W=c.width,H=c.height,N=K.N62;g.clearRect(0,0,W,H);g.font="11px system-ui";g.fillStyle="#b9b0ff";
  const X=f=>30+f/150*(W-40),Y=f=>H-18-f/150*(H-30);g.strokeStyle="#3d3570";g.beginPath();g.moveTo(X(0),Y(0));g.lineTo(X(150),Y(150));g.stroke();
  if(N.butee){const C=N.courbeButee();g.strokeStyle="#ffd27a";g.lineWidth=2;g.beginPath();for(let f=0;f<=150;f+=1){const r=N.angleAtteint(f).f;f?g.lineTo(X(f),Y(r)):g.moveTo(X(f),Y(r))}g.stroke();
   g.strokeStyle="#ff6b6b";g.lineWidth=1;g.beginPath();C.T.forEach((v,i)=>{const yy=H-18-Math.min(1,v/N.buteeOmega2)*(H-30);i?g.lineTo(X(2*i),yy):g.moveTo(X(0),yy)});g.stroke();
   g.fillText("angle atteint (jaune) / demandé ; recouvrement au repos (rouge, 0 à Ω2) ; contact "+C.f0.toFixed(0)+"°, résistance "+C.f1.toFixed(0)+"°, tassement f* "+(isFinite(C.fs)?C.fs.toFixed(0)+"°":"> 180°"),8,12)}
  else g.fillText("Butée éteinte : angle atteint = angle demandé (cocher C7)",8,12);
  const pe=K.poseEff(E);g.fillStyle="#fff";g.beginPath();g.arc(X(E.f),Y(pe.f),4,0,7);g.fill()};
 const maj=()=>{const pe=K.poseEff(E);$("vf").textContent=E.f.toFixed(1)+"°";$("vfe").textContent=K.N62.butee?"· atteint "+pe.f.toFixed(1)+"° · compression "+(pe.comp*100).toFixed(0)+" % de la capacité":"";courbe();$("vp").textContent=(E.p>0?"+":"")+E.p.toFixed(0)+"°";$("vy").textContent=E.yaw+"°";$("f").value=E.f;$("p").value=E.p;$("y").value=E.yaw;const r=K.rendu();$("cout").textContent="déformation "+r.ms.toFixed(2)+" ms (C4 "+r.T.avant.toFixed(2)+", os "+r.T.base.toFixed(2)+", contact "+K.N62.stats.contact_ms.toFixed(2)+", ventres "+K.N62.stats.ventres_ms.toFixed(2)+") · monde + normales "+r.msN.toFixed(2)+" ms · couleurs "+r.msC.toFixed(2)+" · envoi GPU "+r.msR.toFixed(2)+" ms · "+K.MESH.nv+" sommets, "+(K.MESH.I.length/3)+" triangles"};
 window.majBanc=maj;
 $("f").oninput=e=>{E.f=+e.target.value;maj()};$("p").oninput=e=>{E.p=+e.target.value;maj()};$("y").oninput=e=>{E.yaw=+e.target.value;maj()};
 $("mode").onchange=e=>{E.mode=e.target.value;maj()};$("diag").onchange=e=>{E.diag=e.target.checked;maj()};$("sq").onchange=e=>{E.squelette=e.target.checked;maj()};$("ref").onchange=e=>{E.ref=e.target.checked;maj()};
 $("lod").onchange=e=>{K.changeDetail(+e.target.value);maj()};
 $("morpho").onchange=e=>{$("cout").textContent="Reconstruction de la peau…";setTimeout(()=>{K.changeMorpho(e.target.value);maj()},20)};
 const pz=$("poses");for(const k in POSES62){const b=document.createElement("button");b.textContent=k;b.onclick=()=>{stop();Object.assign(E,POSES62[k]);maj()};pz.appendChild(b)}
 let raf=0;const stop=()=>{if(raf)cancelAnimationFrame(raf);raf=0};
 const az=$("anims");for(const k in ANIM62){const b=document.createElement("button");b.textContent=k;b.onclick=()=>{stop();const A=ANIM62[k],t0=performance.now();const pas=()=>{const t=((performance.now()-t0)/1000/A.d)%1;Object.assign(E,interpAnim(A,t));maj();raf=requestAnimationFrame(pas)};pas()};az.appendChild(b)}
 const bs=document.createElement("button");bs.textContent="Arrêt";bs.onclick=stop;az.appendChild(bs);
 // correctifs (cases générées depuis N62.liste)
 const cz=$("corr");for(const c of (K.N62.liste||[])){const l=document.createElement("label");const i=document.createElement("input");i.type="checkbox";i.checked=!!K.N62[c.cle];i.onchange=()=>{K.N62[c.cle]=i.checked;if(K.N62.reprepare)K.N62.reprepare();maj()};l.appendChild(i);l.appendChild(document.createTextNode(" "+c.nom));cz.appendChild(l)}
 // activation musculaire : indépendante des angles (même pose détendue ou contractée)
 const az2=$("act");if(az2&&K.N62.act)for(const [k,nom] of [["biceps","Biceps"],["brachial","Brachial"],["triceps","Triceps"],["brachioradial","Brachio-radial"],["flechisseurs","Fléchisseurs"],["extenseurs","Extenseurs"]]){const l=document.createElement("label");l.style.display="block";l.textContent=nom+" ";const i=document.createElement("input");i.type="range";i.min=0;i.max=1;i.step=.05;i.value=K.N62.act[k];i.style.width="60%";i.oninput=()=>{K.N62.act[k]=+i.value;if(!K.N62.muscles){K.N62.muscles=true;K.N62.reprepare()}maj()};l.appendChild(i);az2.appendChild(l)}
 $("mes").onclick=()=>{const m=K.mesure({f:E.f,p:E.p});const a=m.autoint;$("res").textContent=`Pose flexion ${E.f.toFixed(1)}°, rotation ${E.p}°\nAuto-intersections : ${a.paires} paires, ligne ${a.longueur_px.toFixed(1)} px (${(a.longueur_rel*100).toFixed(1)} % de la longueur du bras), profondeur ${a.profondeur_px.toFixed(1)} px\n`+a.categories.slice(0,6).map(([k,n])=>`  ${k} : ${n} paires, ligne ${a.longueurs[k].toFixed(1)} px, prof. ${a.profondeurs[k].toFixed(1)} px`).join("\n")+`\nVolumes (écart au repos) : bras ${m.volumes[0].toFixed(1)} %, coude ${m.volumes[1].toFixed(1)} %, avant-bras ${m.volumes[2].toFixed(1)} %, total ${m.volume_total.toFixed(1)} %\nÉpaisseur du coude (bissectrice) : pli ${m.epaisseur.ant.toFixed(1)} px, olécrane ${m.epaisseur.post.toFixed(1)} px (repos ${m.epaisseur_repos.ant.toFixed(1)} / ${m.epaisseur_repos.post.toFixed(1)})\nÉcart des marqueurs à leur os : `+Object.entries(m.marqueurs).map(([k,v])=>`${k} ${v.toFixed(1)} px`).join(", ")+`\nArêtes : compression min ${(m.aretes.min*100).toFixed(0)} %, étirement max ${(m.aretes.max*100).toFixed(0)} %`};
 // TEST S25 (v2) : pour chaque niveau de détail, échauffement de 40 images, puis 5 répétitions de 120 images pour 1, 2, 4 et 8 coudes (ordre alterné), médiane, 95e et 99e centiles ;
 // puis rendu animé réel pendant 10 s (cadence, pire intervalle, images > 20 ms). Les correctifs cochés sont ceux mesurés.
 $("s25").onclick=async()=>{stop();const out=[],cell0=E.cell,q=(T,f)=>{T=T.slice().sort((a,b)=>a-b);return T[Math.min(T.length-1,Math.floor(f*T.length))]},pause=()=>new Promise(r=>setTimeout(r,0));
  const corr=Object.entries(K.N62).filter(([k,v])=>v===true).map(([k])=>k).join(", ")||"aucun";out.push("Correctifs : "+corr+" · morphologie "+K.ANAT.morpho);
  for(const cell of [3,4.5,6]){K.changeDetail(cell);const M=K.MESH,loc=new Float32Array(M.nv*3),w=new Float32Array(M.nv*3),N=new Float32Array(M.nv*3);const ET={avant:[],base:[],apres:[],monde:[]};let note=false;const un=(b,r)=>{const pose=K.poseEff({f:75+70*Math.sin(r*.21+b),p:75*Math.sin(r*.13+b)});K.deformeLocal(pose,loc);const t=performance.now();K.versMonde(loc,w,0,K.ANAT.coude);K.normales(w,M.I,N);if(note){ET.avant.push(K.TEMPS.avant);ET.base.push(K.TEMPS.base);ET.apres.push(K.TEMPS.apres);ET.monde.push(performance.now()-t)}};
   for(let r=0;r<40;r++)un(0,r);await pause();note=true;for(let r=0;r<120;r++)un(0,r);note=false;await pause();const R={1:[],2:[],4:[],8:[]};
   for(let rep=0;rep<5;rep++){const ordre=rep%2?[8,4,2,1]:[1,2,4,8];for(const n of ordre){for(let r=0;r<120;r++){const t0=performance.now();for(let b=0;b<n;b++)un(b,r+rep*120);R[n].push(performance.now()-t0);if(r%30===29)await pause()}}}
   out.push(`Détail ${cell} px (${M.nv} sommets) : `+[1,2,4,8].map(n=>`${n} coude(s) méd. ${q(R[n],.5).toFixed(2)} / 95 % ${q(R[n],.95).toFixed(2)} / 99 % ${q(R[n],.99).toFixed(2)} ms`).join(" ; ")+` · étapes (1 coude, méd.) : C4 ${q(ET.avant,.5).toFixed(2)}, os ${q(ET.base,.5).toFixed(2)}, contact + ventres ${q(ET.apres,.5).toFixed(2)}, monde + normales ${q(ET.monde,.5).toFixed(2)} ms`);
   $("res").textContent="TEST S25 en cours…\n"+out.join("\n")}
  K.changeDetail(cell0);const A=ANIM62["Combiné flexion + rotation"],t0=performance.now();let n=0,pire=0,lents=0,prev=t0;
  await new Promise(res=>{const pas=()=>{const now=performance.now(),d=now-prev;if(n>0){pire=Math.max(pire,d);if(d>20)lents++}prev=now;Object.assign(E,interpAnim(A,((now-t0)/1000/A.d)%1));K.rendu();n++;if(now-t0<10000)requestAnimationFrame(pas);else res()};requestAnimationFrame(pas)});
  out.push(`Rendu animé 10 s (détail ${cell0} px) : ${(n/10).toFixed(1)} images/s, pire intervalle ${pire.toFixed(1)} ms, ${lents} intervalles > 20 ms`);out.push(navigator.userAgent);
  $("res").textContent="TEST S25 v3 (à lancer sur le téléphone ; un résultat sur PC n'est pas un résultat mobile)\n"+out.join("\n");maj()};
 maj()};
