# modifications de N.59 (exécuté par n59_patch.py ; s = texte du modèle, rep(a, b) = remplacement unique vérifié)
# 0. INSTRUMENTS : compteur d'essais du résolveur (un essai = un squelette + ses échantillons + une mesure de pénétration) et accès direct au résolveur pour les mesures
rep("function echantillons(ch,sq){const E=[];", "const N59={essais:0,tests:0};function echantillons(ch,sq){N59.essais++;const E=[];")
rep("window.__main={testS25,", "window.__main={N59,resout,angles,squelette,echantillons,penetration,testS25,")
# 1. REFONTE DES CONTACTS, partie résolveur (n59_bloc.js) : essai allégé, réutilisation par doigt, volumes simplifiés, précision adaptative. OPT.cx éteint : résolveur N.56 inchangé.
rep("const ORDRE_R=[", open(R + "n59_travail/n59_bloc.js", encoding="utf-8").read() + "const ORDRE_R=[")
a = s.index("function resout("); b = s.index("\n return eff}", a); corps = s[a:b]
assert corps.count("echantillons(ch,sq)") == 5
corps = corps.replace("echantillons(ch,sq)", "ECH(ch,sq)")
corps = re.sub(r"it<(\d)", lambda m: "it<%s-MOINS" % m.group(1), corps)
x = "for(const nom of ORDRE_R){const ch=CH[nom],abdP="
assert corps.count(x) == 1
corps = corps.replace(x, "const MOINS=OPT.cx?CX.moins:0,cc=OPT.cx&&CX.cache?(CXM.get(pose)||(CXM.set(pose,{}),CXM.get(pose))):null;for(const nom of ORDRE_R){const ck=cc?cleDoigt(nom,pose,cc):null;if(cc){const h=cc[nom];if(h&&h.k===ck&&(!rap||h.rap)){eff[nom]=h.r;ech[nom]=h.r.E;if(rap)rap[nom]=h.rap;CX.reutil++;continue}}CX.calc++;const ch=CH[nom],abdP=")
x = ".map(v=>+(v/RAD).toFixed(2))}}"
assert corps.endswith(x), corps[-80:]
corps = corps[:-1] + ";if(cc)cc[nom]={k:ck,r,rap:rap?rap[nom]:null,v:++CX.v}}"
x = "eff[nom]=r;ech[nom]=r.E;"
assert corps.count(x) == 1
corps = corps.replace(x, "if(OPT.cx&&CX.rapide)r.E=Float64Array.from(r.E);eff[nom]=r;ech[nom]=r.E;")
s = s[:a] + corps + s[b:]
rep("OPT=Object.assign({rapide:false,resolveur:false,cache:false,local:false,maille:1,gpu:false,tri:false,jacobi:false,relg:false}", "OPT=Object.assign({rapide:false,resolveur:false,cache:false,local:false,maille:1,gpu:false,tri:false,jacobi:false,relg:false,cx:false}")
rep("window.__main={N59,", "window.__main={CX,N59,")
# 1b. détection hiérarchique dans la mesure de pénétration (résultat identique : un doigt n'est examiné que si sa sphère englobante est assez proche de l'échantillon)
rep("if(autres)for(const A of autres)for(let j=0;j<A.length;j+=6){", "if(autres)for(const A of autres){if(OPT.cx&&CX.hier&&A.bs){const B=A.bs,dx=x-B[0],dy=y-B[1],dz=z-B[2],q=(lateral?E[i+5]:r)+B[4]+B[3]-m;N59.tests++;if(q<=0||dx*dx+dy*dy+dz*dz>=q*q)continue}for(let j=0;j<A.length;j+=6){")
rep('if(p>m){m=p;ou="doigt"}}}\n return [m,ou]}', 'if(p>m){m=p;ou="doigt"}}}}\n return [m,ou]}')
a = s.index("function resout("); b = s.index("\n return eff}", a); corps = s[a:b]
x = "eff[nom]=r;ech[nom]=r.E;"
assert corps.count(x) == 1
corps = corps.replace(x, "eff[nom]=r;ech[nom]=OPT.cx?bsDe(r.E):r.E;")
x = "for(let j=0;j<6;j++)M.push(E[i+j]);return M})()"
assert corps.count(x) == 1
corps = corps.replace(x, "for(let j=0;j<6;j++)M.push(E[i+j]);return OPT.cx?bsDe(M):M})()")
s = s[:a] + corps + s[b:]
# 1c. résolution séquentielle des doigts (seqDoigt) : remplace, pour les quatre doigts, la fermeture d'ensemble puis articulation par articulation de N.55 / N.56 ; le pouce garde ses règles
a = s.index("function resout("); b = s.index("\n return eff}", a); corps = s[a:b]
x = "  if(r.p[0]>TOL){const base=Math.max(TOL,essai([0,0,0]).p[0]);let fait=false;"
assert corps.count(x) == 1
corps = corps.replace(x, "  if(OPT.cx&&CX.seq&&!ch.pouce&&r.p[0]>TOL){const base=Math.max(TOL,essai([0,0,0]).p[0]);k=seqDoigt(ch,cible,ec,barre,autres,base);r=essai(k);if(r.p[0]>base+.5){CX.repli++;const k0=k.slice();let lo=0,hi=1;for(let it=0;it<8;it++){const q=(lo+hi)/2;if(essai([k0[0]*q,k0[1]*q,k0[2]*q]).p[0]>base)hi=q;else lo=q}k=[k0[0]*lo,k0[1]*lo,k0[2]*lo];r=essai(k)}}\n  else" + x[1:])
s = s[:a] + corps + s[b:]
rep("const N59={essais:0,tests:0}", "const N59={essais:0,tests:0,partiels:0}")
# 1d. résolution séquentielle du pouce (seqPouce) : remplace la recherche d'antépulsion contre les doigts et la paume, et la cession des deux flexions ; les règles de pose de N.56 (pouce devant l'équipement, croisement dans le poing, préparation de prise) fixent toujours l'antépulsion de départ
a = s.index("function resout("); b = s.index("\n return eff}", a); corps = s[a:b]
x = "     {const dg=a=>{"
assert corps.count(x) == 1
corps = corps.replace(x, "     if(!(OPT.cx&&CX.seq)){const dg=a=>{")
x = "  if(OPT.cx&&CX.seq&&!ch.pouce&&r.p[0]>TOL){"
assert corps.count(x) == 1
corps = corps.replace(x, "  if(OPT.cx&&CX.seq&&ch.pouce&&r.p[0]>TOL){const base=Math.max(TOL,essai([0,0,0]).p[0]),o=seqPouce(ch,pose,av,barre,autres,TOL);av=o.av;cible=angles(nom,pose,av);k=o.k;r=essai(k);if(r.p[0]>TOL+.5){CX.repli++;const k0=k.slice();let lo=0,hi=1;for(let it=0;it<8;it++){const q=(lo+hi)/2;if(essai([1,k0[1]*q,k0[2]*q]).p[0]>TOL)hi=q;else lo=q}k=[1,k0[1]*lo,k0[2]*lo];r=essai(k);if(r.p[0]>base+.5){CX.repli2++;lo=0;hi=1;const k1=k.slice();for(let it=0;it<8;it++){const q=(lo+hi)/2;if(essai([q,k1[1]*q,k1[2]*q]).p[0]>base)hi=q;else lo=q}k=[lo,k1[1]*lo,k1[2]*lo];r=essai(k)}}}\n  else" + x[1:])
s = s[:a] + corps + s[b:]
# 1e. MESURES PARTIELLES dans le résolveur N.56 (résultat identique) : quand une recherche ne fait varier qu'une articulation, seuls les échantillons situés au-delà d'elle sont recalculés et mesurés
#     (les autres n'ont pas bougé et étaient déjà acceptés par l'essai complet qui précède la recherche)
a = s.index("function resout("); b = s.index("\n return eff}", a); corps = s[a:b]
x = "const essai=(k)=>{"; assert corps.count(x) == 1; corps = corps.replace(x, "const essai=(k,seg)=>{")
x = "const sq=squelette(ch,an),E=ECH(ch,sq);return {an,sq,E,p:penetration(E,barre,autres,false,ch)}};"; assert corps.count(x) == 1, corps.count(x)
corps = corps.replace(x, "const sq=squelette(ch,an),E=ECH(ch,sq,seg);return {an,sq,E,p:penetration(E,barre,autres,false,ch)}};")
x = "k[st]=1;if(essai(k).p[0]>base){let a=k0,b=1;for(let it=0;it<6-MOINS;it++){k[st]=(a+b)/2;if(essai(k).p[0]>base)b=k[st];else a=k[st]}k[st]=a}"
assert corps.count(x) == 1
corps = corps.replace(x, x.replace("essai(k).p[0]", "essai(k,st).p[0]"))
x = "const ok=d=>essai([1,1,d]).p[0]<=base;if(ok(0)){let lo=0,hi=1;for(let it=0;it<7-MOINS;it++){const q=(lo+hi)/2;if(ok(q))lo=q;else hi=q}"
assert corps.count(x) == 1
corps = corps.replace(x, "const ok=d=>essai([1,1,d]).p[0]<=base,ok2=d=>essai([1,1,d],2).p[0]<=base;if(ok(0)){let lo=0,hi=1;for(let it=0;it<7-MOINS;it++){const q=(lo+hi)/2;if(ok2(q))lo=q;else hi=q}")
x = "if(ch.pouce){const ok=d=>essai([1,d,d]).p[0]<=base;if(ok(0)){let lo=0,hi=1;for(let it=0;it<7-MOINS;it++){const q=(lo+hi)/2;if(ok(q))lo=q;else hi=q}"
assert corps.count(x) == 1
corps = corps.replace(x, "if(ch.pouce){const ok=d=>essai([1,d,d]).p[0]<=base,ok2=d=>essai([1,d,d],1).p[0]<=base;if(ok(0)){let lo=0,hi=1;for(let it=0;it<7-MOINS;it++){const q=(lo+hi)/2;if(ok2(q))lo=q;else hi=q}")
s = s[:a] + corps + s[b:]
# 2. CONTACTS DE LA PEAU (n59_peau.js), option CX.peau : doigt contre doigt et paume contre doigt sur des champs implicites tirés de la peau de repos, enfoncement partagé selon l'épaisseur des tissus mous
rep("const NCT={paume:0},TD={attaches:0,relax:0,appui:0,option:0};", open(R + "n59_travail/n59_peau.js", encoding="utf-8").read() + "const NCT={paume:0},TD={attaches:0,relax:0,appui:0,option:0};")
rep("contactsPeau(tab,sqs,out,act);const c3=performance.now();", "contactsPeau(tab,sqs,out,act);if(OPT.cx&&CX.peau)contactsDoigts(tab,sqs,out,bouge);const c3=performance.now();")
rep("window.__main={CX,N59,", "window.__main={CP,contactsDoigts,CX,N59,")
rep("if(OPT.local&&act){for(let f=0;f<5;f++){if(!act[f])continue;const L=MESH.libres[f];", "if(OPT.local&&act){for(let f=0;f<5;f++){if(!act[f])continue;const L=OPT.cx&&CX.appuiTout?listesAppui()[f]:MESH.libres[f];")
rep("if(OPT.cx&&CX.peau)contactsDoigts(tab,sqs,out,bouge);", "if(OPT.cx&&CX.biss)bissMCP(pl,out,bouge);if(OPT.cx&&CX.peau)contactsDoigts(tab,sqs,out,bouge);")
# 3. volumes de collision anatomiques dans la mesure de pénétration (CX.ell)
rep("if(!lateral){if(E[i+4]>0&&paumeZ(x,y)){const p=Math.min(z+r-PZ[0],PZ[1]-(z-r))-so;", "const EL=OPT.cx&&CX.ell&&E.ex;if(!lateral){if(E[i+4]>0&&paumeZ(x,y)){const p=EL?Math.min(z+rDir(E,i,0,0,1)-PZ[0],PZ[1]-(z-rDir(E,i,0,0,-1)))-so:Math.min(z+r-PZ[0],PZ[1]-(z-r))-so;")
rep("if(barre){const p=r+BARRE.r-(OPT.resolveur?distSeg3(x,y,z,BARRE.a,BARRE.b):distSeg([x,y,z],BARRE.a,BARRE.b));", "if(barre){const db=OPT.resolveur?distSeg3(x,y,z,BARRE.a,BARRE.b):distSeg([x,y,z],BARRE.a,BARRE.b);let rr=r;if(EL){const a=BARRE.a,b=BARRE.b,abx=b[0]-a[0],aby=b[1]-a[1],abz=b[2]-a[2];let t=((x-a[0])*abx+(y-a[1])*aby+(z-a[2])*abz)/(abx*abx+aby*aby+abz*abz);t=t<0?0:t>1?1:t;const nx=a[0]+abx*t-x,ny=a[1]+aby*t-y,nz=a[2]+abz*t-z,nl=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;rr=rDir(E,i,nx/nl,ny/nl,nz/nl)}const p=rr+BARRE.r-db;")
rep("const sr=(lateral?E[i+5]+A[j+5]:r+A[j+3]);if(OPT.resolveur){const dx=x-A[j],dy=y-A[j+1],dz=z-A[j+2],d2=dx*dx+dy*dy+dz*dz,q=sr-m;if(q<=0||d2>=q*q)continue;m=sr-Math.sqrt(d2);ou=\"doigt\";continue}", "let sr=(lateral?E[i+5]+A[j+5]:r+A[j+3]);if(EL&&A.ex&&!lateral){const dx=A[j]-x,dy=A[j+1]-y,dz=A[j+2]-z,d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1;if(d>sr+40-m)continue;sr=rDir(E,i,dx/d,dy/d,dz/d)+rDir(A,j,-dx/d,-dy/d,-dz/d);const p=sr-d;if(p>m){m=p;ou=\"doigt\"}continue}if(OPT.resolveur){const dx=x-A[j],dy=A[j+1]-y,dz=z-A[j+2],d2=dx*dx+dy*dy+dz*dz,q=sr-m;if(q<=0||d2>=q*q)continue;m=sr-Math.sqrt(d2);ou=\"doigt\";continue}")
# copier aussi les données d'orientation quand le résultat d'un doigt est conservé
a = s.index("function resout("); b = s.index("\n return eff}", a); corps = s[a:b]
x = "if(OPT.cx&&CX.rapide)r.E=Float64Array.from(r.E);"
assert corps.count(x) == 1
corps = corps.replace(x, "if(OPT.cx&&CX.rapide){const ex=r.E.ex;r.E=Float64Array.from(r.E);if(ex)r.E.ex=Float64Array.from(ex)}")
s = s[:a] + corps + s[b:]
rep("if(autres)for(const A of autres){if(OPT.cx&&CX.hier&&A.bs){const B=A.bs,dx=x-B[0],dy=y-B[1],dz=z-B[2],q=(lateral?E[i+5]:r)+B[4]+B[3]-m;", "if(autres)for(const A of autres){if(OPT.cx&&CX.hier&&A.bs){const B=A.bs,dx=x-B[0],dy=y-B[1],dz=z-B[2],q=(lateral||EL?Math.max(r,E[i+5],EL?Math.max(E.ex[(i/6)*5+3],E.ex[(i/6)*5+4]):0):r)+B[4]+B[3]-m;")
# 4. compression vue par les autres contacts (CX.decale)
a = s.index("function resout("); b = s.index("\n return eff}", a); corps = s[a:b]
x = "eff[nom]=r;ech[nom]=OPT.cx?bsDe(r.E):r.E;"
assert corps.count(x) == 1
corps = corps.replace(x, "eff[nom]=r;ech[nom]=OPT.cx?bsDe(r.E):r.E;if(OPT.cx&&CX.decale&&!ch.pouce)ech[nom]=decaleEch(ech[nom]);")
s = s[:a] + corps + s[b:]

# 5. CONTACT DE PEAU RÉEL (n59_contact.js), option CX.mc : la peau déformée contre elle-même, enfoncement partagé selon les tissus mous, relaxation tangentielle
rep("const NCT={paume:0},TD={", open(R + "n59_travail/n59_contact.js", encoding="utf-8").read() + "const NCT={paume:0},TD={")
rep("if(OPT.cx&&CX.peau)contactsDoigts(tab,sqs,out,bouge);const c3", "if(OPT.cx&&CX.peau)contactsDoigts(tab,sqs,out,bouge);if(OPT.cx&&CX.mc)contactMaille(out);const c3")
rep("window.__main={CP,", "window.__main={MC,contactMaille,CP,")

# 6. marge du pouce contre les doigts (CX.margeP), instrument de diagnostic
rep("autres=ch.pouce?NOMS.slice(0,4).map(n=>ech[n]):[EM]", "autres=ch.pouce?NOMS.slice(0,4).map(n=>OPT.cx&&CX.margeP?gonfle(ech[n],CX.margeP):ech[n]):[EM]")

# 7. pli de la MCP des deux côtés après la relaxation (CX.biss2)
rep("if(OPT.cx&&CX.mc)contactMaille(out);const c3", "if(OPT.cx&&CX.biss2)bissMCP2(pl,out);if(OPT.cx&&CX.mc)contactMaille(out);const c3")

# 8. COMPRESSION ANATOMIQUE (CX.comp) : la souplesse de la pulpe n'est plus 10 px natifs mais ANAT.pulpeK × plus grand demi-diamètre de la dernière phalange du doigt (étude N.57) ;
#    la tolérance de contact TOL (3 px) devient une fraction de la longueur de la main (CX.tolK × LMAIN, même valeur pour cette main) : les deux suivent l'échelle et la morphologie.
rep("const mou=(ch,u)=>{if(!ch||!ANAT.pulpe)return 0;const a=Math.abs(u);return ANAT.pulpe*(", "const mou=(ch,u)=>{if(!ch||!ANAT.pulpe)return 0;const a=Math.abs(u);return (OPT.cx&&CX.comp?ANAT.pulpeK*rPulpe(ch):ANAT.pulpe)*(")
rep("const TOL=3;", "let TOL=3;const rPulpe=ch=>{if(ch._rP===undefined){let m=0;for(let r=0;r<ch.nr;r++)if(ch.ur[r]>ch.U[2]){const q=(ch.rd[r]+ch.rp[r])/2;if(q>m)m=q}ch._rP=m}return ch._rP};")
rep("function resout(pose,rap){", "function resout(pose,rap){TOL=OPT.cx&&CX.comp&&window.__main?CX.tolK*window.__main.LMAIN:3;")

# 9. BIBLIOTHÈQUE DE MOUVEMENTS : prises cylindriques de trois diamètres, prise sphérique, pinces pouce-annulaire et pouce-auriculaire, flexion de chaque phalange seule.
#    L'équipement est désormais une CAPSULE (deux demi-sphères et un cylindre ; une balle = capsule de longueur nulle), même maillage pour tous.
rep('const EQUIP={1:{r:RBARRE,demi:340,nom:"barre de musculation"},2:{r:54,demi:185,nom:"poignée d\'haltère"}};', 'const EQUIP={1:{r:RBARRE,demi:340,nom:"barre de musculation"},2:{r:54,demi:185,nom:"poignée d\'haltère"},3:{r:30,demi:200,nom:"barre fine"},4:{r:75,demi:200,nom:"poignée épaisse"},5:{r:115,demi:.5,nom:"balle"}};')
rep("function prepareBarre(g){g=g>1.5?2:1;", "function prepareBarre(g){g=Math.max(1,Math.min(5,Math.round(g)||1));")
rep("function ecritBarre(dst){let o=0;const n=20;for(const e of [BARRE.a,BARRE.b])for(let s=0;s<n;s++){const a=2*Math.PI*s/n;dst[o++]=e[0]+AX[0]*BARRE.r*Math.cos(a);dst[o++]=e[1]+AX[1]*BARRE.r*Math.cos(a);dst[o++]=e[2]+BARRE.r*Math.sin(a)}for(const e of [BARRE.a,BARRE.b]){dst[o++]=e[0];dst[o++]=e[1];dst[o++]=e[2]}}",
    "function ecritBarre(dst){let o=0;const n=20,r=BARRE.r,a=BARRE.a,b=BARRE.b;let ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];const ul=Math.hypot(ux,uy,uz);if(ul>1e-6){ux/=ul;uy/=ul;uz/=ul}else{ux=LATM[0];uy=LATM[1];uz=0}\n for(let k=0;k<NBA;k++){const deb=k<NBA/2,ph=deb?-Math.PI/2+Math.PI/2*k/(NBA/2-1):Math.PI/2*(k-NBA/2)/(NBA/2-1),e=deb?a:b,cx=e[0]+ux*r*Math.sin(ph),cy=e[1]+uy*r*Math.sin(ph),cz=e[2]+uz*r*Math.sin(ph),rr=r*Math.cos(ph);for(let s=0;s<n;s++){const t=2*Math.PI*s/n;dst[o++]=cx+AX[0]*rr*Math.cos(t);dst[o++]=cy+AX[1]*rr*Math.cos(t);dst[o++]=cz+rr*Math.sin(t)}}}const NBA=14;")
rep("{const I=[],n=20;for(let s=0;s<n;s++){const b=(s+1)%n;I.push(s,b,n+s,b,n+b,n+s,2*n,b,s,2*n+1,n+s,n+b)}const nn=2*n+2;", "{const I=[],n=20;for(let k=0;k<NBA-1;k++)for(let s=0;s<n;s++){const b=(s+1)%n,p=k*n,q=(k+1)*n;I.push(p+s,p+b,q+s,p+b,q+b,q+s)}const nn=NBA*n;")
rep(''' "Appui de pompe":''', ''' "Pince pouce-annulaire":{"thumb.opp":100,"thumb.abd":-45,"thumb.mcp":10,"thumb.ip":10,"ring.mcp":30,"ring.pip":85,"ring.dip":42,"middle.mcp":10,"middle.pip":45,"middle.dip":22,"index.mcp":4,"index.pip":22,"index.dip":10,"little.mcp":12,"little.pip":60,"little.dip":30},
 "Pince pouce-auriculaire":{"thumb.opp":100,"thumb.abd":-60,"thumb.mcp":10,"thumb.ip":30,"little.mcp":30,"little.pip":85,"little.dip":42,"ring.mcp":14,"ring.pip":55,"ring.dip":28,"middle.mcp":8,"middle.pip":35,"middle.dip":18,"index.mcp":4,"index.pip":20,"index.dip":10},
 "Prise d'une barre fine":Object.assign(tous({mcp:95,pip:115,dip:85}),{"thumb.opp":100,"thumb.mcp":55,"thumb.ip":75,barre:3}),
 "Prise d'une poignée épaisse":Object.assign(tous({mcp:75,pip:90,dip:65}),{"thumb.opp":100,"thumb.mcp":35,"thumb.ip":45,barre:4}),
 "Prise sphérique (balle)":Object.assign(tous({mcp:55,pip:65,dip:45}),{"index.abd":10,"middle.abd":2,"ring.abd":-6,"little.abd":-14,"thumb.opp":100,"thumb.mcp":20,"thumb.ip":30,barre:5}),
 "Index : IPD seule":{"index.dip":75},
 "Index : IPP seule":{"index.pip":105},
 "Index : MCP seule":{"index.mcp":85},
 "Appui de pompe":''')
# 10. pli de la MCP des deux côtés AVANT la relaxation (CX.biss2av) : la relaxation lisse ensuite le résultat
rep("const c1=performance.now();relaxe(out,bouge);", "const c1=performance.now();if(OPT.cx&&CX.biss2av)bissMCP2(pl,out);relaxe(out,bouge);")
# 11. TEST SUR APPAREIL DES CONTACTS N.56 / N.59 (n59_ui.js), bouton dans la zone des tests
rep(" Object.assign(window.__main,{test58,", open(R + "n59_travail/n59_ui.js", encoding="utf-8").read() + " Object.assign(window.__main,{test58,")
rep('<button id="bcopie">', '<br><button id="b59">N.59 : contacts N.56 / N.59 (environ 3 minutes)</button> <button id="bcopie">')
