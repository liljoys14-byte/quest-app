#!/usr/bin/env python3
"""N.56 : interface et tests du banc d'optimisation (appliqué après opt_patch.py)."""
R = "/home/user/quest-app/rig/banc_main/"
s = open(R + "main_optimisation_modele.html", encoding="utf-8").read()
def rep(a, b):
    global s
    assert s.count(a) == 1, "%d occurrences : %s" % (s.count(a), a[:80])
    s = s.replace(a, b)
rep('<h2>Couches du rendu manga (indépendantes)</h2><div class="ck" id="couches"></div>',
    '<h2>Optimisations à l\'essai (interrupteurs indépendants)</h2><div class="ck" id="opts"></div><p><small id="optinfo"></small></p><h2>Couches du rendu manga (indépendantes)</h2><div class="ck" id="couches"></div>')
rep('<button id="bcopie">Copier le résultat</button></p>',
    '<button id="bopt">Test comparatif des optimisations (environ 1 minute 30)</button> <button id="bstab">Test de stabilité (3 minutes)</button> <button id="bcopie">Copier le résultat</button></p>')
JS = r'''
 /* ===== N.56 : TESTS DU BANC D'OPTIMISATION. Même scène que le protocole N.55 révision 2 (toile 720 × 720, suréchantillonnage 2, poing d'un côté, prise de barre de l'autre, poignet en mouvement).
    Trois durées sont mesurées SÉPARÉMENT et ne doivent pas être confondues :
      calcul        : temps du processeur pour une image (contacts, déformation, poignet, normales, envoi), mesuré dans une boucle sans affichage ;
      rendu attendu : temps entre l'envoi du dessin et la fin du travail de la carte graphique (lecture d'un pixel), donc processeur du pilote + carte graphique ;
      cadence       : ce que l'écran affiche réellement (intervalles entre images, médiane, 95e et 99e centiles), bornée par la fréquence de l'écran. ===== */
 const centile=(a,q)=>{const s2=a.slice().sort((x,y)=>x-y);return s2[Math.min(s2.length-1,Math.floor(s2.length*q))]};
 const SCENES={anime(m,j,w){const c=CONFIG[j?"Prise d'une barre":"Poing fermé"];for(const k in DEF)m.pose[k]=(c[k]||0)*w;m.pose.barre=j?1:0;m.pose["wrist.flex"]=-30*w},
  statique(m,j,w){const c=CONFIG[j?"Prise d'une barre":"Poing fermé"];for(const k in DEF)m.pose[k]=c[k]||0;m.pose.barre=j?1:0},
  poignet(m,j,w){const c=CONFIG[j?"Prise d'une barre":"Poing fermé"];for(const k in DEF)m.pose[k]=c[k]||0;m.pose.barre=j?1:0;m.pose["wrist.flex"]=-30*w;m.pose["forearm.rot"]=40*w},
  undoigt(m,j,w){for(const k in DEF)m.pose[k]=0;m.pose["index.mcp"]=85*w;m.pose["index.pip"]=100*w;m.pose["index.dip"]=60*w}};
 async function mesure(c,dit){const sv=Object.assign({},OPT),ng0=AFF.normalesGPU;AFF.normalesGPU=!!c.ngpu;__main.opt(Object.assign({rapide:false,resolveur:false,cache:false,local:false,maille:1},c.opt||{}));
  __main.taille(c.toile||720,c.toile||720,c.ss||2);VUE={x0:-220,y0:330,w:1900,h:1300};ROT=0;MODE="manga";AFF.deux=(c.mains||2)===2;const ms=AFF.deux?MAINS:MAINS.slice(0,1),sc=SCENES[c.scene||"anime"],N=c.n||90;
  const pas=(w)=>{ms.forEach((m,j)=>{sc(m,j,w);m.maj()})};await attend(20);for(let i=0;i<15;i++){pas(.5-.5*Math.cos(i/14*2*Math.PI));rendu()}
  // 1 calcul et rendu attendu, boucle sans synchronisation d'écran
  /* 0 calcul SEUL, sans aucun rendu : le processeur ne s'arrête jamais pour attendre la carte graphique, il tourne donc à sa pleine fréquence (révision 3) */
  const tc0=performance.now();for(let i=0;i<N;i++)pas(.5-.5*Math.cos(i/(N-1)*2*Math.PI));const cseul=(performance.now()-tc0)/N;
  for(const k in T)T[k]=0;for(const k in TD)TD[k]=0;rendu.fin=true;const t0=performance.now();for(let i=0;i<N;i++){pas(.5-.5*Math.cos(i/(N-1)*2*Math.PI));rendu()}const tot=(performance.now()-t0)/N;rendu.fin=false;
  const r={nom:c.nom,total_ms:+tot.toFixed(2),calcul_seul_ms:+cseul.toFixed(2),calcul_ms:+((T.contacts+T.deform+T.monde+T.normales+T.envoi)/N).toFixed(2),contacts_ms:+(T.contacts/N).toFixed(2),deformation_ms:+(T.deform/N).toFixed(2),poignet_ms:+(T.monde/N).toFixed(2),normales_ms:+(T.normales/N).toFixed(2),envoi_ms:+(T.envoi/N).toFixed(2),rendu_attendu_ms:+(T.rendu/N).toFixed(2),sommets:(AFF.deux?2:1)*(MESH.nv+42),mains:AFF.deux?2:1,toile:c.toile||720,ss:c.ss||2};
  // 2 cadence réelle à l'écran : horloge du programme (performance.now), les trois premiers intervalles sont écartés (ils contiennent la fin de la boucle précédente)
  await attend(60);const dts=[],trv=[];await new Promise(fin=>{let t1=0,der=0,n=0;const f=()=>{const t=performance.now();if(!t1)t1=t;else if(++n>3)dts.push(t-der);der=t;pas(.5-.5*Math.cos((t-t1)/1500*Math.PI));rendu();if(n>3)trv.push(performance.now()-t);if(t-t1<(c.duree||1800))requestAnimationFrame(f);else fin()};requestAnimationFrame(f)});
  if(dts.length>4){r.images_par_seconde=+(1000*dts.length/dts.reduce((a,b)=>a+b,0)).toFixed(1);r.intervalle_median_ms=+med(dts).toFixed(1);r.intervalle_p95_ms=+centile(dts,.95).toFixed(1);r.intervalle_p99_ms=+centile(dts,.99).toFixed(1);r.travail_median_ms=+med(trv).toFixed(2);r.travail_p95_ms=+centile(trv,.95).toFixed(2);r.travail_p99_ms=+centile(trv,.99).toFixed(2)}
  r.memoire=memoire();AFF.normalesGPU=ng0;return r}
 const TOUS={rapide:true,resolveur:true,local:true,cache:true};
 const REF={nom:"A  référence N.55 (tout éteint)",opt:{}},ALL={nom:"E  les quatre ensemble",opt:TOUS};
 // ordre croisé : la référence A et le réglage E sont remesurés au milieu et à la fin, pour voir si l'appareil a ralenti pendant le test (chauffe, économie d'énergie)
 const LISTE=[REF,{nom:"B  calcul allégé seul",opt:{rapide:true}},ALL,{nom:"F  E + normales par la carte graphique",opt:TOUS,ngpu:true},
  {nom:"G  E, maille 1,5",opt:Object.assign({maille:1.5},TOUS)},{nom:"H  E, maille 2",opt:Object.assign({maille:2},TOUS)},{nom:"I  E, maille 3",opt:Object.assign({maille:3},TOUS)},
  {nom:"A2 référence, deuxième passage",opt:{}},{nom:"E2 les quatre, deuxième passage",opt:TOUS},
  {nom:"K  E, maille 2, une seule main",opt:Object.assign({maille:2},TOUS),mains:1},{nom:"L  E, maille 3, taille de jeu (toile 360, sans suréchantillonnage)",opt:Object.assign({maille:3},TOUS),toile:360,ss:1},
  {nom:"M  E, maille 1, un seul doigt en mouvement",opt:TOUS,scene:"undoigt"},{nom:"N  E, maille 1, doigts fixes, poignet et avant-bras en mouvement",opt:TOUS,scene:"poignet"},{nom:"O  E, maille 1, pose statique",opt:TOUS,scene:"statique"},
  {nom:"I2 E, maille 3, deuxième passage",opt:Object.assign({maille:3},TOUS)},{nom:"A3 référence, troisième passage",opt:{}},{nom:"E3 les quatre, troisième passage",opt:TOUS}];
 // charge de la carte graphique : la même scène dessinée 1, 4 puis 8 fois par image ; l'écart donne le coût d'un passage supplémentaire. Essai SYNTHÉTIQUE d'une déformation par la carte graphique :
 // un programme de sommets qui lit quatre fois une texture de repères d'os et recompose la position (charge comparable à l'attache d'un sommet à deux doigts), sans reproduire la vraie déformation.
 function chargeGPU(){const R={};__main.opt(Object.assign({maille:1},TOUS));__main.taille(720,720,2);VUE={x0:-220,y0:330,w:1900,h:1300};MODE="manga";AFF.deux=true;MAINS.forEach((m,j)=>{SCENES.statique(m,j,1);m.maj()});
  const tps=(k,f)=>{for(let i=0;i<6;i++)f(k);const t0=performance.now();for(let i=0;i<30;i++)f(k);return (performance.now()-t0)/30};
  const passes=k=>{gl.bindFramebuffer(gl.FRAMEBUFFER,FB.f);gl.viewport(0,0,FB.w,FB.h);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.clearColor(0,0,0,0);gl.clearDepth(1);for(let q=0;q<k;q++){gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);passe(2)}const b=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b)};
  const a1=tps(1,passes),a4=tps(4,passes),a8=tps(8,passes);R.passage_normal_ms=+((a8-a1)/7).toFixed(2);R.un_quatre_huit_passages_ms=[+a1.toFixed(2),+a4.toFixed(2),+a8.toFixed(2)];
  R.textures_lues_par_les_sommets=gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS);R.textures_flottantes=!!gl.getExtension("OES_texture_float");
  if(R.textures_lues_par_les_sommets>0&&R.textures_flottantes){try{const P3=prog(`attribute vec3 a;attribute vec3 t;uniform sampler2D os;uniform vec4 vue;uniform vec2 dec;varying float sh;
    vec3 rep(float u,float f,out vec3 la,out vec3 dz){vec4 p0=texture2D(os,vec2(u,f)),p1=texture2D(os,vec2(u+.5,f));la=normalize(p1.xyz+vec3(1.,0.,0.));dz=normalize(cross(la,vec3(0.,1.,0.)));return p0.xyz;}
    void main(){vec3 l1,d1,l2,d2;float u=fract(a.x*.001),f=fract(a.y*.001);vec3 c1=rep(u*.5,f,l1,d1),c2=rep(u*.5,fract(f+.37),l2,d2);vec3 q=a+.0*(c1+l1*t.x+d1*t.y)+.0*(c2+l2*t.x+d2*t.y);sh=.5+.5*dot(normalize(l1+d2),vec3(.3,.4,.8));
     vec2 p=(q.xy+dec-vue.xy)/vue.zw;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,-q.z/3000.,1.);}`,`precision mediump float;varying float sh;void main(){gl_FragColor=vec4(vec3(sh),1.);}`);
    const tx=gl.createTexture(),d=new Float32Array(64*64*4);for(let i=0;i<d.length;i++)d[i]=Math.sin(i*.37);gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,64,64,0,gl.RGBA,gl.FLOAT,d);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const synth=k=>{gl.bindFramebuffer(gl.FRAMEBUFFER,FB.f);gl.viewport(0,0,FB.w,FB.h);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.useProgram(P3);gl.uniform1i(U(P3,"os"),5);gl.uniform4f(U(P3,"vue"),VUE.x0,VUE.y0,VUE.w,VUE.h);
     for(let q=0;q<k;q++){gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);for(const m of MAINS){gl.uniform2f(U(P3,"dec"),m.dec[0],m.dec[1]);for(const p of PIECES){if(p.equipement)continue;const g=m.P[p.nom];at(P3,"a",g.bp,3);at(P3,"t",p.bt,3);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.bi);gl.drawElements(gl.TRIANGLES,p.I.length,gl.UNSIGNED_SHORT,0)}}}const b=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b)};
    const s1=tps(1,synth),s8=tps(8,synth);R.passage_synthetique_ms=+((s8-s1)/7).toFixed(2);R.synthetique_un_huit_passages_ms=[+s1.toFixed(2),+s8.toFixed(2)];for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);gl.activeTexture(gl.TEXTURE0)}catch(e){R.synthetique_erreur=e.message}}
  rendu();return R}
 async function testOpt(dit){dit=dit||(()=>{});const sv={w:cv.width,h:cv.height,ss:SS,vue:Object.assign({},VUE),mode:MODE,aff:Object.assign({},AFF),rot:ROT,opt:Object.assign({},OPT)};const L=[];
  for(let i=0;i<LISTE.length;i++){dit("Mesure "+(i+1)+" sur "+LISTE.length+" : "+LISTE[i].nom);L.push(await mesure(LISTE[i]))}dit("Charge de la carte graphique…");await attend(30);const G=chargeGPU();
  const dbg=gl.getExtension("WEBGL_debug_renderer_info"),ap={navigateur:navigator.userAgent,carte_graphique:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):"non communiquée",ecran:[screen.width,screen.height],densite:window.devicePixelRatio,coeurs:navigator.hardwareConcurrency||null,tas_js_Mo:performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(1):null};
  __main.opt(sv.opt);__main.taille(sv.w,sv.h,sv.ss);VUE=sv.vue;MODE=sv.mode;ROT=sv.rot;Object.assign(AFF,sv.aff);appliquePose();return {mesures:L,carte_graphique:G,appareil:ap}}
 function texteOpt(R){const l=["QUEST · banc d'optimisation N.56 · test comparatif (révision 3)","Scène du protocole N.55 révision 2 ; calcul = processeur seul ; rendu attendu = jusqu'à la fin du travail de la carte graphique ; cadence = ce que l'écran affiche.","nom | sommets | calcul seul sans rendu ms | calcul ms (contacts / déformation / poignet / normales) | rendu attendu ms | total ms | images par seconde | intervalle médian / 95e / 99e ms | travail par image médian / 95e / 99e ms"];
  for(const r of R.mesures)l.push(r.nom+" | "+r.sommets+" | "+r.calcul_seul_ms+" | "+r.calcul_ms+" ("+r.contacts_ms+" / "+r.deformation_ms+" / "+r.poignet_ms+" / "+r.normales_ms+") | "+r.rendu_attendu_ms+" | "+r.total_ms+" | "+r.images_par_seconde+" | "+r.intervalle_median_ms+" / "+r.intervalle_p95_ms+" / "+r.intervalle_p99_ms+" | "+r.travail_median_ms+" / "+r.travail_p95_ms+" / "+r.travail_p99_ms);
  {const q=n=>R.mesures.find(r=>r.nom.indexOf(n)===0),a=q("A  "),a2=q("A2"),a3=q("A3"),e=q("E  "),e2=q("E2"),e3=q("E3");if(a&&a2&&a3&&e&&e2&&e3)l.push("Ralentissement de l'appareil pendant le test : référence "+a.calcul_ms+" → "+a2.calcul_ms+" → "+a3.calcul_ms+" ms ; les quatre ensemble "+e.calcul_ms+" → "+e2.calcul_ms+" → "+e3.calcul_ms+" ms (si ces valeurs montent, comparer chaque ligne à la référence la plus proche dans le temps)")}
  const G=R.carte_graphique;l.push("Carte graphique : un passage de plus de la scène complète (deux mains, maille 1) coûte "+G.passage_normal_ms+" ms (1, 4, 8 passages : "+G.un_quatre_huit_passages_ms.join(" / ")+" ms)");
  l.push("Essai synthétique de déformation par la carte graphique : "+(G.passage_synthetique_ms!==undefined?G.passage_synthetique_ms+" ms par passage (1 et 8 passages : "+G.synthetique_un_huit_passages_ms.join(" / ")+" ms)":"impossible ici ("+(G.synthetique_erreur||"textures non lisibles par les sommets")+")")+" ; textures lisibles par les sommets : "+G.textures_lues_par_les_sommets+" ; textures flottantes : "+(G.textures_flottantes?"oui":"non"));
  const m=R.mesures[0].memoire;l.push("Mémoire (maille 1) : textures "+(m.textures_octets/1048576).toFixed(1)+" Mo, cible de rendu "+(m.cible_de_rendu_octets/1048576).toFixed(1)+" Mo, géométrie "+((m.geometrie_partagee_octets+2*m.geometrie_par_main_octets)/1048576).toFixed(1)+" Mo"+(R.appareil.tas_js_Mo?", mémoire du programme "+R.appareil.tas_js_Mo+" Mo":""));
  l.push("Appareil : "+R.appareil.carte_graphique+" ; écran "+R.appareil.ecran.join(" × ")+" ; densité "+R.appareil.densite+" ; cœurs "+R.appareil.coeurs);l.push(R.appareil.navigateur);return l.join("\n")}
 // stabilité : trois minutes d'animation continue, relevé toutes les 15 secondes
 async function testStab(dit,duree,c){dit=dit||(()=>{});duree=duree||180000;c=c||{opt:Object.assign({maille:2},TOUS)};const sv={w:cv.width,h:cv.height,ss:SS,vue:Object.assign({},VUE),mode:MODE,aff:Object.assign({},AFF),rot:ROT,opt:Object.assign({},OPT)};
  __main.opt(Object.assign({rapide:false,resolveur:false,cache:false,local:false,maille:1},c.opt));__main.taille(720,720,2);VUE={x0:-220,y0:330,w:1900,h:1300};ROT=0;MODE="manga";AFF.deux=true;const F=[];let dts=[],trv=[],deb=0;
  await new Promise(fin=>{let t1=0,der=0;const f=t=>{if(!t1)t1=der=deb=t;else{dts.push(t-der);der=t}const q0=performance.now();MAINS.forEach((m,j)=>{SCENES.anime(m,j,.5-.5*Math.cos((t-t1)/1500*Math.PI));m.maj()});rendu();trv.push(performance.now()-q0);
    if(t-deb>=15000){F.push({a_s:Math.round((t-t1)/1000),images_par_seconde:+(1000*dts.length/dts.reduce((a,b)=>a+b,0)).toFixed(1),intervalle_median_ms:+med(dts).toFixed(1),p95:+centile(dts,.95).toFixed(1),p99:+centile(dts,.99).toFixed(1),travail_median_ms:+med(trv).toFixed(2),travail_p99_ms:+centile(trv,.99).toFixed(2),tas_js_Mo:performance.memory?+(performance.memory.usedJSHeapSize/1048576).toFixed(1):null});dit("Stabilité : "+Math.round((t-t1)/1000)+" s sur "+Math.round(duree/1000)+" s");dts=[];trv=[];deb=t}
    if(t-t1<duree)requestAnimationFrame(f);else fin()};requestAnimationFrame(f)});
  const o=Object.assign({},OPT);__main.opt(sv.opt);__main.taille(sv.w,sv.h,sv.ss);VUE=sv.vue;MODE=sv.mode;ROT=sv.rot;Object.assign(AFF,sv.aff);appliquePose();return {reglage:o,sommets:2*(MESH.nv+42),fenetres:F}}
 function texteStab(R){const l=["QUEST · banc d'optimisation N.56 · test de stabilité (révision 1)","Réglage : maille "+R.reglage.maille+", calcul allégé "+(R.reglage.rapide?"oui":"non")+", deux mains, animation continue, relevé toutes les 15 secondes","à (s) | images par seconde | intervalle médian / 95e / 99e ms | travail par image médian / 99e ms | mémoire du programme"];
  for(const f of R.fenetres)l.push(f.a_s+" | "+f.images_par_seconde+" | "+f.intervalle_median_ms+" / "+f.p95+" / "+f.p99+" | "+f.travail_median_ms+" / "+f.travail_p99_ms+" | "+(f.tas_js_Mo===null?"non communiquée":f.tas_js_Mo+" Mo"));
  if(R.fenetres.length>1){const a=R.fenetres[0],b=R.fenetres[R.fenetres.length-1];l.push("Dérive du travail par image entre le premier et le dernier relevé : "+(100*(b.travail_median_ms/a.travail_median_ms-1)).toFixed(1)+" %")}l.push(navigator.userAgent);return l.join("\n")}
 // maille conseillée d'après la longueur de la main à l'écran (pixels réels de l'appareil) ; seuils tirés de la comparaison d'images du rapport N.56
 const LMAIN=HY(CH.middle.J[0][0]-W0[0],CH.middle.J[0][1]-W0[1])+CH.middle.L[0]+CH.middle.L[1]+CH.middle.L[2];
 function mailleConseillee(px){return px>=420?1:px>=280?1.5:px>=170?2:3}
 function longueurEcran(){return LMAIN*cv.width/VUE.w*(cv.getBoundingClientRect().width?cv.getBoundingClientRect().width*window.devicePixelRatio/cv.width:1)}
 {const bo=document.getElementById("opts"),info=document.getElementById("optinfo"),NO={rapide:"Calcul allégé (mêmes résultats)",resolveur:"Résolveur de contacts allégé (mêmes résultats)",cache:"Mémoire des poses inchangées",local:"Correctifs limités aux doigts en mouvement"};
  const dire=()=>{info.textContent="Sommets par main : "+MESH.nv+" · longueur de la main à l'écran : "+Math.round(longueurEcran())+" px réels · maille conseillée à cette taille : "+mailleConseillee(longueurEcran())};
  for(const k in NO){const l=document.createElement("label"),c=document.createElement("input");c.type="checkbox";c.checked=OPT[k];c.id="o_"+k;c.onchange=()=>{__main.opt({[k]:c.checked});dire()};l.appendChild(c);l.appendChild(document.createTextNode(" "+NO[k]));bo.appendChild(l)}
  const l=document.createElement("label");l.appendChild(document.createTextNode("Maille : "));const se=document.createElement("select");for(const m of [1,1.5,2,3,4]){const o=document.createElement("option");o.value=m;o.textContent=m===1?"1 (référence)":m===4?"4 (dégradée)":String(m).replace(".",",");se.appendChild(o)}se.value=OPT.maille;se.onchange=()=>{__main.opt({maille:+se.value});dire()};l.appendChild(se);bo.appendChild(l);
  const ba=document.createElement("button");ba.textContent="Prendre la maille conseillée pour cette taille";ba.onclick=()=>{se.value=mailleConseillee(longueurEcran());se.onchange()};bo.appendChild(ba);
  const bt=document.createElement("button");bt.textContent="Tout activer";bt.onclick=()=>{__main.opt(TOUS);for(const k in NO)document.getElementById("o_"+k).checked=true;dire()};bo.appendChild(bt);dire();
  const zt=document.getElementById("rs25"),b1=document.getElementById("bopt"),b2=document.getElementById("bstab");
  b1.onclick=async()=>{b1.disabled=true;try{const R=await testOpt(t=>{zt.value="Test en cours, ne touchez pas l'écran…\n"+t});zt.value=texteOpt(R)}catch(e){zt.value="Le test a échoué : "+e.message}b1.disabled=false;se.value=OPT.maille;dire()};
  b2.onclick=async()=>{b2.disabled=true;try{const R=await testStab(t=>{zt.value="Test en cours, ne touchez pas l'écran…\n"+t});zt.value=texteStab(R)}catch(e){zt.value="Le test a échoué : "+e.message}b2.disabled=false;se.value=OPT.maille;dire()}}
 Object.assign(window.__main,{testOpt,texteOpt,testStab,texteStab,mesure,chargeGPU,LISTE,mailleConseillee,longueurEcran,LMAIN});
'''
rep(" window.__pret=true})()", JS + " window.__pret=true})()")
rep('"QUEST · banc N.55 · test de performances reproductible (révision 2)"', '"QUEST · banc d\'optimisation N.56 · protocole N.55 révision 2 · maille "+OPT.maille+(OPT.rapide?" · calcul allégé":"")+(OPT.resolveur?" · résolveur allégé":"")+(OPT.cache?" · mémoire des poses":"")+(OPT.local?" · correctifs localisés":"")')
open(R + "main_optimisation_modele.html", "w", encoding="utf-8").write(s)
print("interface écrite")
