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
 const maj=()=>{$("vf").textContent=E.f.toFixed(1)+"°";$("vp").textContent=(E.p>0?"+":"")+E.p.toFixed(0)+"°";$("vy").textContent=E.yaw+"°";$("f").value=E.f;$("p").value=E.p;$("y").value=E.yaw;const r=K.rendu();$("cout").textContent="déformation "+r.ms.toFixed(2)+" ms · monde + normales "+r.msN.toFixed(2)+" ms · "+K.MESH.nv+" sommets, "+(K.MESH.I.length/3)+" triangles"};
 window.majBanc=maj;
 $("f").oninput=e=>{E.f=+e.target.value;maj()};$("p").oninput=e=>{E.p=+e.target.value;maj()};$("y").oninput=e=>{E.yaw=+e.target.value;maj()};
 $("mode").onchange=e=>{E.mode=e.target.value;maj()};$("diag").onchange=e=>{E.diag=e.target.checked;maj()};$("sq").onchange=e=>{E.squelette=e.target.checked;maj()};$("ref").onchange=e=>{E.ref=e.target.checked;maj()};
 $("lod").onchange=e=>{K.changeDetail(+e.target.value);maj()};
 const pz=$("poses");for(const k in POSES62){const b=document.createElement("button");b.textContent=k;b.onclick=()=>{stop();Object.assign(E,POSES62[k]);maj()};pz.appendChild(b)}
 let raf=0;const stop=()=>{if(raf)cancelAnimationFrame(raf);raf=0};
 const az=$("anims");for(const k in ANIM62){const b=document.createElement("button");b.textContent=k;b.onclick=()=>{stop();const A=ANIM62[k],t0=performance.now();const pas=()=>{const t=((performance.now()-t0)/1000/A.d)%1;Object.assign(E,interpAnim(A,t));maj();raf=requestAnimationFrame(pas)};pas()};az.appendChild(b)}
 const bs=document.createElement("button");bs.textContent="Arrêt";bs.onclick=stop;az.appendChild(bs);
 // correctifs (cases générées depuis N62.liste)
 const cz=$("corr");for(const c of (K.N62.liste||[])){const l=document.createElement("label");const i=document.createElement("input");i.type="checkbox";i.checked=!!K.N62[c.cle];i.onchange=()=>{K.N62[c.cle]=i.checked;if(K.N62.reprepare)K.N62.reprepare();maj()};l.appendChild(i);l.appendChild(document.createTextNode(" "+c.nom));cz.appendChild(l)}
 $("mes").onclick=()=>{const m=K.mesure({f:E.f,p:E.p});const a=m.autoint;$("res").textContent=`Pose flexion ${E.f.toFixed(1)}°, rotation ${E.p}°\nAuto-intersections : ${a.paires} paires, ligne ${a.longueur_px.toFixed(1)} px (${(a.longueur_rel*100).toFixed(1)} % de la longueur du bras), profondeur ${a.profondeur_px.toFixed(1)} px\n`+a.categories.slice(0,6).map(([k,n])=>`  ${k} : ${n} paires, ligne ${a.longueurs[k].toFixed(1)} px, prof. ${a.profondeurs[k].toFixed(1)} px`).join("\n")+`\nVolumes (écart au repos) : bras ${m.volumes[0].toFixed(1)} %, coude ${m.volumes[1].toFixed(1)} %, avant-bras ${m.volumes[2].toFixed(1)} %, total ${m.volume_total.toFixed(1)} %\nÉpaisseur du coude (bissectrice) : pli ${m.epaisseur.ant.toFixed(1)} px, olécrane ${m.epaisseur.post.toFixed(1)} px (repos ${m.epaisseur_repos.ant.toFixed(1)} / ${m.epaisseur_repos.post.toFixed(1)})\nÉcart des marqueurs à leur os : `+Object.entries(m.marqueurs).map(([k,v])=>`${k} ${v.toFixed(1)} px`).join(", ")+`\nArêtes : compression min ${(m.aretes.min*100).toFixed(0)} %, étirement max ${(m.aretes.max*100).toFixed(0)} %`};
 $("s25").onclick=async()=>{stop();const out=[];const M=K.MESH,loc=new Float32Array(M.nv*3),w=new Float32Array(M.nv*3),N=new Float32Array(M.nv*3);for(const n of [1,2,4,8]){const T=[];for(let r=0;r<60;r++){const t0=performance.now();for(let b=0;b<n;b++){const pose={f:70+60*Math.sin(r*.21+b),p:60*Math.sin(r*.13+b)};K.deformeLocal(pose,loc);K.versMonde(loc,w,0,K.ANAT.coude);K.normales(w,M.I,N)}T.push(performance.now()-t0);if(r%10===9)await new Promise(r=>setTimeout(r,0))}T.sort((a,b)=>a-b);out.push(`${n} coude(s) : médiane ${T[30].toFixed(2)} ms, 95 % ${T[57].toFixed(2)} ms par image (CPU, déformation + normales, sans le rendu)`)}
  // cadence de rendu réelle avec animation combinée
  const A=ANIM62["Combiné flexion + rotation"],t0=performance.now();let n=0,pire=0,prev=t0;await new Promise(res=>{const pas=()=>{const now=performance.now();pire=Math.max(pire,now-prev);prev=now;Object.assign(E,interpAnim(A,((now-t0)/1000/A.d)%1));K.rendu();n++;if(now-t0<3000)requestAnimationFrame(pas);else res()};requestAnimationFrame(pas)});
  out.push(`Rendu animé 3 s : ${(n/3).toFixed(1)} images/s, pire intervalle ${pire.toFixed(1)} ms (${K.MESH.nv} sommets)`);out.push(navigator.userAgent);$("res").textContent="TEST S25 (à lancer sur le téléphone ; un résultat sur PC n'est pas un résultat mobile)\n"+out.join("\n");maj()};
 maj()};
