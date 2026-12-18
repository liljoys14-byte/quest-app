# N.60, modifications (exécuté par n60_patch.py ; chaque rep vérifie un remplacement unique)

# 0. interrupteur OPT.n60 (allumé par défaut) et réglages N60
rep("relg:false,cx:false},window.__opt||{});", "relg:false,cx:false,n60:true},window.__opt||{});")
rep("const CX={", "const N60={pouceAv:true,av:0,avRepli:0},CX={")
rep("window.__main={MC,", "window.__main={N60,MC,")

# 1. POUCE QUI BUTE CONTRE UN DOIGT SANS POUVOIR CÉDER PAR SES FLEXIONS (contrainte articulaire) : la règle N.56 garde l'opposition complète et laisse céder les deux flexions ;
#    si, flexions repliées au maximum utile, l'enfoncement reste au-delà de la tolérance (la base du pouce est déjà dans les doigts), le pouce passe DEVANT eux par l'antépulsion
#    de sa colonne (trapézo-métacarpienne), la plus petite qui suffit (dichotomie, plafond AVX) ; ses flexions sont ensuite reprises au plus près du contact. Aucune pose n'est nommée.
rep("  // doigts voisins : s'ils se gênent plus qu'au repos,", """  if(OPT.n60&&N60.pouceAv&&ch.pouce&&!barre&&r.p[0]>TOL+.5){const k0=k.slice(),ok=a=>{cible=angles(nom,pose,a);return essai([1,0,0]).p[0]<=TOL};
   if(ok(AVX)){let lo=av,hi=AVX;for(let it=0;it<8-MOINS;it++){const q=(lo+hi)/2;if(ok(q))hi=q;else lo=q}av=hi;cible=angles(nom,pose,av);let a=0,b=Math.max(k0[1],.001);if(essai([1,b,b]).p[0]<=TOL)a=b;else for(let it=0;it<7-MOINS;it++){const q=(a+b)/2;if(essai([1,q,q]).p[0]<=TOL)a=q;else b=q}k=[1,a,a];r=essai(k);N60.av++}else{N60.avRepli++;cible=angles(nom,pose,av);r=essai(k)}}
  // doigts voisins : s'ils se gênent plus qu'au repos,""")

# 2. PREMIÈRE COMMISSURE (toile entre le pouce et l'index) : la peau portée par le pouce qui déborde latéralement de sa section (au-delà de sa demi-largeur nominale hw)
#    est la toile ; quand le pouce s'oppose, elle se replie au lieu de rester tendue et de traverser la paume. Son débord est réduit de N60.toile × (opposition du pouce).
#    Règle relative aux dimensions de la section (pas de valeur en pixels), progressive, sans pose nommée.
rep("function pointDoigt(ch,tab,pl,u,l,h){repere(ch,tab,u);", "function hwU(ch,u){let T=ch.hw60;if(!T){T=ch.hw60=new Float32Array(200);for(let i=0;i<200;i++){const uu=-100+i*4;let r=0;while(r+1<ch.nr&&ch.ur[r+1]<=uu)r++;T[i]=ch.hw[ch.ri[r]]}}const i=Math.max(0,Math.min(199,Math.round((u+100)/4)));return T[i]}\nfunction pointDoigt(ch,tab,pl,u,l,h){repere(ch,tab,u);if(ch.pouce&&N60.c>0){const hw=hwU(ch,u),a=Math.abs(l);if(a>hw)l=(l<0?-1:1)*(hw+(a-hw)*(1-N60.c))}")
rep("  if(GP)correctifsGPU(m,bouge);else deforme(m.tab,m.pl,m.psi,M.loc,m.act,m.sq,bouge);", "  N60.c=OPT.n60&&N60.toile>0?N60.toile*sm(Math.max(0,m.pose[\"thumb.opp\"]||0)/100):0;if(N60.c>0)bouge|=16;\n  if(GP)correctifsGPU(m,bouge);else deforme(m.tab,m.pl,m.psi,M.loc,m.act,m.sq,bouge);")
rep("const N60={pouceAv:true,", "const N60={toile:.7,c:0,pouceAv:true,")
rep("window.__main={N60,", "window.__main={OPP,N60,")

# 2b. (réglage mesuré de la règle 2 sur le registre visible des 36 configurations, avec partM 0,4) toile 0 : 3 531 pixels en défaut visibles ; 0,35 : 3 310 ; 0,7 : 3 365.
#    À 0,7 la paume se recoupe elle-même près de la base du pouce dans les pinces vers l'annulaire et l'auriculaire (pince pouce-annulaire : 0 → 143 pixels « paume / paume ») ;
#    0,35 est retenu (pince pouce-annulaire 349, pouce-auriculaire 369, contre 368 et 498 en N.59). Le défaut résiduel de la paume reste signalé.

# 3. OPPOSITION DU POUCE DANS LE POING (réglage des règles N.56, mesuré) : le pouce croisait trop loin (OPP.CR 45°, bout près de l'ANNULAIRE) et restait presque tendu
#    (fermeture 0,66 de ses flexions). Croisement 15° et antépulsion par unité d'avance 35° (au lieu de 22°) : le pouce passe plus en avant, se pose sur la phalange moyenne
#    du MAJEUR, ses flexions sont entières (IP 74°). Réglages des règles générales (ni pose nommée, ni pixel), appliqués seulement avec OPT.n60.
rep("function fermeIM(p){", "const OPP56=Object.assign({},OPP),OPP60={CR:15*RAD,SUP:35*RAD};function oppN60(){Object.assign(OPP,OPT.n60?Object.assign({},OPP56,OPP60):OPP56)}\nfunction fermeIM(p){")
rep("function resout(pose,rap){", "function resout(pose,rap){oppN60();")
rep("window.__main={OPP,N60,", "window.__main={OPP,OPP56,OPP60,N60,")
# 3b. l'antépulsion supplémentaire de N.60 ne vaut qu'en proportion de l'opposition demandée (sinon le pouce non opposé bougeait quand l'index seul se ferme : régression mesurée)
rep("pitch:[o*OPP.AV+(av||0)*OPP.SUP,0,0]", "pitch:[o*OPP.AV+(av||0)*(OPP56.SUP+(OPP.SUP-OPP56.SUP)*o),0,0]")

# 4. PARTAGE DE LA CESSION ENTRE IPP ET IPD CONTRE LA PAUME (biomécanique) : la règle N.56 ferme la base et le milieu du doigt en entier et fait céder le BOUT seul ;
#    dans le poing, l'IPD de l'index tombait à 43° pour une IPP de 105° (bout presque tendu, poing peu compact). Fléchisseurs et ligament rétinaculaire couplent les deux
#    articulations : quand le bout bute, l'IPP cède aussi, d'une part N60.part de ce que cède l'IPD (k = [1, 1 − part·x, 1 − x], plus petit x sans enfoncement, dichotomie).
#    x croît continûment avec la fermeture demandée : pas de saut (un essai de contrainte « IPD ≥ 0,6 × IPP » a donné un saut de 14,3° et a été rejeté).
rep("if(!ch.pouce&&demandeOu===\"paume\"&&cible.pitch[2]>.05){", "if(OPT.n60&&N60.part>0&&!ch.pouce&&demandeOu===\"paume\"&&cible.pitch[2]>.05){const pm=N60.partM||0,ok3=x=>essai([1-pm*x,1-N60.part*x,1-x],1).p[0]<=base;if(essai([1-pm,1-N60.part,0]).p[0]<=base){let a=0,b=1;for(let it=0;it<7-MOINS;it++){const q=(a+b)/2;if(ok3(q))b=q;else a=q}k=[1-pm*b,1-N60.part*b,1-b];fait=true;N60.part_n++}}\n   if(!fait&&!ch.pouce&&demandeOu===\"paume\"&&cible.pitch[2]>.05){")
rep("const N60={toile:.7,", "const N60={part:1,partM:.4,part_n:0,toile:.35,")

# 4b. (même règle) la MCP prend part à la cession dans la proportion N60.partM = 0,4 : k = [1 − 0,4·x, 1 − part·x, 1 − x]. Mesuré : avec la MCP gardée entière, l'index
#    atteignait 85° et son pli palmaire rentrait dans la paume (poing, poignet en extension, avant-bras tourné : 443 → 673 pixels en défaut visibles) ; avec 0,4 : 578, poing 384 → 340,
#    paires 1 061 → 1 090 (N.59 : 1 283), MCP de l'index 83°, de l'auriculaire 68 → 85° (plus naturel), continuité inchangée (8 sauts > 5°). Essais rejetés au même endroit :
#    marge du pouce CX.margeP 0,15 à 0,5 (aucun effet sur le poing), compression du pli ANAT.pli.compression 0 à 0,9 (249 → 223 paires sur la MCP seule, rien de visible).

# 5. ORDRE NATUREL DU POING : le pouce s'enroule APRÈS l'index et le majeur. Ses flexions demandées sont tempérées tant que ces deux doigts ne sont pas fermés
#    (facteur 1 − fermeIM·(1 − sm((c − 0,7)/0,3)), c = fermeture demandée de l'index et du majeur) ; sans cela, le bout de l'index balayait la trajectoire du pouce et
#    l'IP du pouce passait de 3° à 45° en 4 % de la transition (saut mesuré 13,1° par pas). Hors du poing (pinces, prises, pouce seul) le facteur vaut 1.
rep("const o=p[\"thumb.opp\"]/100,c=CH.thumb,f1=p[\"thumb.mcp\"]*RAD*c.kf[1],f2=p[\"thumb.ip\"]*RAD*c.kf[2];", "const o=p[\"thumb.opp\"]/100,c=CH.thumb,g60=OPT.n60&&N60.ordre?ordreN60(p):1,f1=p[\"thumb.mcp\"]*RAD*c.kf[1]*g60,f2=p[\"thumb.ip\"]*RAD*c.kf[2]*g60;")
rep("function fermeIM(p){", "function ordreN60(p){if(p.barre>.5)return 1;let c=0;for(const n of [\"index\",\"middle\"])c+=(p[n+\".mcp\"]+p[n+\".pip\"])/380;return 1-fermeIM(p)*(1-sm((c-.7)/.3))}\nfunction fermeIM(p){")
rep("const N60={part:1,", "const N60={ordre:true,part:1,")

# 6. MÉLANGE SPHÉRIQUE AUX RACINES DES DOIGTS (N60.sph) : un sommet porté à la fois par la paume et par un doigt était la MOYENNE des deux positions (mélange linéaire) ;
#    à forte flexion de la MCP, cette moyenne tombe DANS l'articulation : le pli palmaire s'écrase et se recoupe (cause principale mesurée en N.59 : index MCP seule 249 paires).
#    Ici, la position est interpolée en ROTATION autour du centre de l'articulation (direction interpolée sur la sphère, distance au centre interpolée) : la peau garde son
#    éloignement de l'articulation et s'enroule au lieu de s'écraser (principe du « spherical blend skinning », Kavan et Žára 2005). Règle générale, valable pour toute articulation.
rep("else if(wp<1){x*=wp;y*=wp;z*=wp;for(let s=0;s<2;s++){const f=B.ch[v*2+s];if(f<0)continue;const nom=NOMS[f],w=B.w[v*2+s];pointDoigt(CH[nom],tab[nom],pl[nom],B.u[v*2+s],B.l[v*2+s],B.h[v*2+s]);x+=DP[0]*w;y+=DP[1]*w;z+=DP[2]*w}}",
    "else if(wp<1){let sph=-1;if(OPT.n60&&N60.sph&&sqs&&wp>0){const a=B.ch[v*2],b=B.ch[v*2+1];sph=(a>=0)!==(b>=0)?(a>=0?a:b):-1}if(sph>=0){const s=B.ch[v*2]===sph?0:1,nom=NOMS[sph],w=B.w[v*2+s];pointDoigt(CH[nom],tab[nom],pl[nom],B.u[v*2+s],B.l[v*2+s],B.h[v*2+s]);const C=sqs[nom].P[0],ax=x-C[0],ay=y-C[1],az=z-C[2],bx=DP[0]-C[0],by=DP[1]-C[1],bz=DP[2]-C[2],la=Math.hypot(ax,ay,az),lb=Math.hypot(bx,by,bz);\n   if(la>1e-6&&lb>1e-6){const ux=ax/la,uy=ay/la,uz=az/la,vx=bx/lb,vy=by/lb,vz=bz/lb,d=Math.max(-1,Math.min(1,ux*vx+uy*vy+uz*vz)),ph=Math.acos(d),t=w/(w+wp);let ka,kb;if(ph<1e-4){ka=1-t;kb=t}else{const sp=Math.sin(ph);ka=Math.sin((1-t)*ph)/sp;kb=Math.sin(t*ph)/sp}const m=la*(1-t)+lb*t;let dx=ux*ka+vx*kb,dy=uy*ka+vy*kb,dz=uz*ka+vz*kb;const dl=Math.hypot(dx,dy,dz)||1;x=C[0]+dx/dl*m;y=C[1]+dy/dl*m;z=C[2]+dz/dl*m}else{x=x*wp+DP[0]*w;y=y*wp+DP[1]*w;z=z*wp+DP[2]*w}}\n   else{x*=wp;y*=wp;z*=wp;for(let s=0;s<2;s++){const f=B.ch[v*2+s];if(f<0)continue;const nom=NOMS[f],w=B.w[v*2+s];pointDoigt(CH[nom],tab[nom],pl[nom],B.u[v*2+s],B.l[v*2+s],B.h[v*2+s]);x+=DP[0]*w;y+=DP[1]*w;z+=DP[2]*w}}}")
rep("const N60={ordre:true,", "const N60={sph:false,ordre:true,")

# 7. TEST SUR APPAREIL N.59 / N.60 (n60_ui.js) : passages alternés, médianes, mesures « synchronisées » et « jeu » séparées
rep(" Object.assign(window.__main,{test58,", open(R + "n60_travail/n60_ui.js", encoding="utf-8").read() + " Object.assign(window.__main,{test58,")
rep('<br><button id="b59">', '<br><button id="b60">N.60 : N.59 / N.60 sur cet appareil (environ 4 minutes)</button> <button id="b59">')

# 8. TOILE DU POUCE PORTÉE DANS LE CHEMIN CARTE GRAPHIQUE (cohérence CPU / GPU). Jusqu'ici la règle 2 n'existait que sur le processeur : le rendu GPU (S25, planches) montrait
#    la toile tendue de N.59. La demi-largeur nominale hw du pouce est rangée par échantillon dans la composante libre A2.w de la table envoyée à la carte graphique, et le
#    processeur interpole la MÊME table (échantillons ch.u0 + i·ch.du, interpolation linéaire, mêmes bornes) : les deux chemins appliquent exactement la même formule.
rep("function hwU(ch,u){let T=ch.hw60;if(!T){T=ch.hw60=new Float32Array(200);for(let i=0;i<200;i++){const uu=-100+i*4;let r=0;while(r+1<ch.nr&&ch.ur[r+1]<=uu)r++;T[i]=ch.hw[ch.ri[r]]}}const i=Math.max(0,Math.min(199,Math.round((u+100)/4)));return T[i]}",
    "function hwU(ch,u){let q=(u-ch.u0)/ch.du;if(q<0)q=0;else if(q>ch.n-1)q=ch.n-1;const i=Math.min(ch.n-2,Math.floor(q)),a=q-i;return ch.hw[i]*(1-a)+ch.hw[i+1]*a}")
rep("uniform vec4 poi;uniform vec4 mon;", "uniform float toileC;uniform vec4 poi;uniform vec4 mon;")
rep(" pos+=cross(lat,dor)*ex;\n", " pos+=cross(lat,dor)*ex;\n if(fi==4&&toileC>0.){float hw=mix(A2.w,B2.w,a),al=abs(l);if(al>hw)l=sign(l)*(hw+(al-hw)*(1.-toileC));}\n")
rep("T4[q+10]=tab[o+8];", "T4[q+10]=tab[o+8];T4[q+11]=f===4?CH[nom].hw[i]:0;")
rep("gl.uniform4fv(U(P,\"poi\"),G.poi);", "gl.uniform4fv(U(P,\"poi\"),G.poi);gl.uniform1f(U(P,\"toileC\"),m.c60||0);")
rep("if(N60.c>0)bouge|=16;\n", "m.c60=N60.c;if(N60.c>0)bouge|=16;\n")
