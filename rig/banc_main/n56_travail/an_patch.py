#!/usr/bin/env python3
"""N.56 : fabrique le modèle du BANC ANATOMIQUE N.56 à partir du modèle N.55 (toutes les modifications anatomiques de N.56 sont ici, lisibles une à une)."""
import re, os, json
R = "/home/user/quest-app/rig/banc_main/"
s = open(R + "main_consolidee_modele.html", encoding="utf-8").read()
P = json.loads(os.environ.get("P56", "{}"))        # essais : valeurs de remplacement
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, "%d occurrences : %s" % (s.count(a), a[:90])
    s = s.replace(a, b)
rep("<title>Quest · Banc N.55 : main consolidée</title>", "<title>Quest · Banc N.56 : main, anatomie</title>")
rep("<h1>Quest · Banc N.55 · Main consolidée (expérimental, non validé)</h1>", "<h1>Quest · Banc N.56 · Main, anatomie (expérimental, non validé)</h1>")

# 1. OPPOSITION DU POUCE : pronation plus ample (la pulpe se tourne franchement vers les doigts), réserve d'antépulsion utilisée aussi quand un équipement occupe la paume
rep("const OPP={AV:42*RAD,TR:8*RAD,PRO:18*RAD,SUP:22*RAD};", "const OPP={AV:%s*RAD,TR:%s*RAD,PRO:%s*RAD,SUP:%s*RAD};" % (P.get("AV", 42), P.get("TR", 20), P.get("PRO", 65), P.get("SUP", 22)))
# 2. RÉSOLVEUR, pouce et équipement. Un équipement tenu contre la paume occupe la place où le pouce se refermerait : le pouce doit passer DEVANT lui (côté paume) pour l'entourer.
#    Règle générale, sans réglage par pose ni par équipement : si l'opposition demandée dépasse la moitié, le pouce est « devant » : son antépulsion est portée à la plus petite valeur
#    qui dégage l'équipement, pouce tendu (elle dépend donc du diamètre de l'objet), dans la limite anatomique AVX ; sinon il reste « derrière », à plat le long de l'index.
#    Dans les deux cas il garde son opposition et ce sont ses deux flexions qui cèdent ensemble jusqu'au contact : il se referme sur l'objet ou sur les doigts.
#    Le passage d'un côté à l'autre (opposition à 50 %) traverse forcément l'objet : c'est pourquoi une prise se fait main ouverte en C AVANT l'arrivée de l'objet (voir la transition du banc).
rep("const OPP={AV:%s*RAD,TR:%s*RAD,PRO:%s*RAD,SUP:%s*RAD};" % (P.get("AV", 42), P.get("TR", 20), P.get("PRO", 65), P.get("SUP", 22)), "const OPP={AV:%s*RAD,TR:%s*RAD,PRO:%s*RAD,SUP:%s*RAD,CR:%s*RAD},AVX=%s;function fermeIM(p){if(p.barre>.5)return 0;let c=0;for(const n of [\"index\",\"middle\"])c+=(p[n+\".mcp\"]+p[n+\".pip\"])/380;return sm((c-.3)/.5)*sm((p[\"thumb.opp\"]/100-.4)/.4)}" % (P.get("AV", 42), P.get("TR", 20), P.get("PRO", 65), P.get("SUP", 22), P.get("CR", 45), P.get("AVX", 1.6)))
# 7. POING : quand l'index et le majeur sont fermés et que le pouce est en opposition, le pouce CROISE devant eux (adduction OPP.CR, proportionnelle à leur fermeture : règle de pose, sans essai de contact, donc sans saut) ;
#    son antépulsion est portée à la plus petite valeur qui le fait passer devant les doigts repliés, pouce tendu, puis ses deux flexions cèdent ensemble : il se pose en travers des phalanges moyennes.
rep('yaw:[p["thumb.abd"]*RAD-o*OPP.TR,-f1,-f2]', 'yaw:[p["thumb.abd"]*RAD-o*OPP.TR-fermeIM(p)*OPP.CR,-f1,-f2]')
rep("if(ch.pouce&&!barre){av=avT;if(av>0){cible=angles(nom,pose,av);r=essai([1,1,1])}}",
    """if(ch.pouce){if(barre){const o=pose["thumb.opp"]/100,degage=a=>{const c=angles(nom,pose,a),sq=squelette(ch,{yaw:[c.yaw[0],0,0],pitch:[c.pitch[0],0,0],roll:[c.roll[0],0,0]});return penetration(echantillons(ch,sq),true,null)[0]<=TOL};
    if(o>=.5){av=o;if(!degage(o)){let lo=o,hi=AVX;if(degage(hi)){for(let it=0;it<8;it++){const q=(lo+hi)/2;if(degage(q))hi=q;else lo=q}}av=Math.min(AVX,hi+.3)}}   /* marge : le pouce passe un peu au-delà de l'objet pour pouvoir se replier autour de lui */
    else{av=o;if(!degage(o)){let lo=-o*OPP.AV/OPP.SUP,hi=o;for(let it=0;it<8;it++){const q=(lo+hi)/2;if(degage(q))lo=q;else hi=q}av=lo}}}else{av=avT;
     /* préparation d'une prise : l'équipement n'est pas encore dans la main (pose.equip = son genre), mais le pouce s'ouvre déjà à la mesure de l'objet ; à opposition complète il a exactement l'antépulsion qu'il aura quand l'objet arrivera : aucun saut à l'arrivée */
     if(pose.equip>0.5){const o=pose["thumb.opp"]/100;if(o>.5){prepareBarre(pose.equip);const dgb=a=>{const c=angles(nom,pose,a),sq=squelette(ch,{yaw:[c.yaw[0],0,0],pitch:[c.pitch[0],0,0],roll:[c.roll[0],0,0]});return penetration(echantillons(ch,sq),true,null)[0]<=TOL};let ab=o;if(!dgb(o)){let lo=o,hi=AVX;if(dgb(hi)){for(let it=0;it<8;it++){const q=(lo+hi)/2;if(dgb(q))hi=q;else lo=q}}ab=Math.min(AVX,hi+.3)}av=av+(ab-av)*sm((o-.5)/.5)}}
     {const dg=a=>{const c=angles(nom,pose,a),sq=squelette(ch,{yaw:[c.yaw[0],0,0],pitch:[c.pitch[0],0,0],roll:[c.roll[0],0,0]});return penetration(echantillons(ch,sq),false,autres,false,ch)[0]<=TOL};
     if(!dg(av)){let lo=av,hi=AVX;if(dg(hi)){for(let it=0;it<8;it++){const q=(lo+hi)/2;if(dg(q))hi=q;else lo=q}}av=Math.min(AVX,hi+%s)}
     /* le pouce fléchi qui bute contre la PAUME passe devant elle (antépulsion) au lieu de renoncer à sa flexion ; contre un doigt, ce sont toujours ses flexions qui cèdent */
     const dp=a=>{cible=angles(nom,pose,a);const q=essai([1,1,1]).p;return q[0]<=TOL||q[1]!=="paume"};if(!dp(av)){let lo=av,hi=AVX;if(dp(hi)){for(let it=0;it<8;it++){const q=(lo+hi)/2;if(dp(q))hi=q;else lo=q}av=hi}}}}
   if(av!==0){cible=angles(nom,pose,av);r=essai([1,1,1])}}""" % P.get("CRM", 0))
rep("if(ch.pouce&&!barre){const ok=d=>essai([1,d,d]).p[0]<=base;", "if(ch.pouce){const ok=d=>essai([1,d,d]).p[0]<=base;")
# 3. SOUPLESSE DE LA PULPE (hypothèse ANAT.pulpe, px natifs) : la pulpe des deux dernières phalanges s'écrase quand elle appuie sur la PAUME (seul contact où la peau affichée s'aplatit ; contre un objet ou un autre doigt rien ne change).
#    Le résolveur laisse donc ces zones s'enfoncer de cette valeur AVANT de faire céder l'articulation ; la peau affichée, elle, reste en surface (appui de N.55 : la chair s'aplatit).
#    Le seuil de contrôle TOL (3 px) n'est PAS modifié : les contrôles continuent de mesurer l'enfoncement des volumes rigides et le signalent.
rep("const TOL=3; ", "const TOL=3;const mou=(ch,u)=>{if(!ch||!ANAT.pulpe)return 0;const a=Math.abs(u);return ANAT.pulpe*(ch.pouce?sm((a-ch.U[2])/(.3*ch.L[2])):.5*sm((a-ch.U[1])/(.3*ch.L[1]))+.5*sm((a-ch.U[2])/(.3*ch.L[2])))}; ")
rep("function penetration(E,barre,autres,lateral){let m=0,ou=\"\";for(let i=0;i<E.length;i+=6){const x=E[i],y=E[i+1],z=E[i+2],r=E[i+3];",
    "function penetration(E,barre,autres,lateral,chm){let m=0,ou=\"\";for(let i=0;i<E.length;i+=6){const x=E[i],y=E[i+1],z=E[i+2],r=E[i+3],so=chm?mou(chm,E[i+4]):0;")
rep("if(E[i+4]>0&&paumeZ(x,y)){const p=Math.min(z+r-PZ[0],PZ[1]-(z-r));", "if(E[i+4]>0&&paumeZ(x,y)){const p=Math.min(z+r-PZ[0],PZ[1]-(z-r))-so;")
rep("const sq=squelette(ch,an),E=echantillons(ch,sq);return {an,sq,E,p:penetration(E,barre,autres)}};", "const sq=squelette(ch,an),E=echantillons(ch,sq);return {an,sq,E,p:penetration(E,barre,autres,false,ch)}};")
rep("pli:{saillie:.22,", "pulpe:%s,pli:{saillie:.22," % P.get("pulpe", 10))
# 4. TRANSITION D'UNE PRISE (banc) : la main s'ouvre d'abord en C (opposition et écartement du pouce sur le premier tiers), l'objet arrive, puis les doigts et le pouce se referment sur lui.
rep('for(const k in DEF)m.pose[k]=k==="barre"?(cibleP.barre&&etape>0.02?cibleP.barre:0):(cibleP[k]||0)*etape;',
    'const pr=cibleP.barre>0.5,e1=pr?sm(etape/APPROCHE):etape,e2=pr?Math.max(0,(etape-APPROCHE)/(1-APPROCHE)):etape;for(const k in DEF)m.pose[k]=k==="barre"?(cibleP.barre&&etape>=APPROCHE?cibleP.barre:0):(cibleP[k]||0)*(k==="thumb.opp"||k==="thumb.abd"?e1:e2);m.pose.equip=pr&&etape<APPROCHE?cibleP.barre:0;')
rep("let cibleP=Object.assign({},DEF),etape=1,animId=0;", "let cibleP=Object.assign({},DEF),etape=1,animId=0;const APPROCHE=.34;")
# 5. PINCES : le pouce se tourne maintenant vers les doigts (pronation), les deux poses sont donc recherchées de nouveau avec le résolveur du banc comme contrainte (pince.cjs)
s = re.sub(r'"Pince pouce-index":\{[^}]*\}', '"Pince pouce-index":' + '{"thumb.opp":94,"thumb.abd":-7,"thumb.mcp":1,"thumb.ip":6,"index.mcp":13,"index.pip":56,"index.dip":31,"middle.mcp":7,"middle.pip":25,"middle.dip":12,"ring.mcp":10,"ring.pip":34,"ring.dip":17,"little.mcp":12,"little.pip":40,"little.dip":20}', s, count=1)
s = re.sub(r'"Pince pouce-majeur":\{[^}]*\}', '"Pince pouce-majeur":' + '{"thumb.opp":100,"thumb.abd":-18,"thumb.mcp":4,"thumb.ip":13,"middle.mcp":10,"middle.pip":71,"middle.dip":39,"index.mcp":2,"index.pip":20,"index.dip":10,"ring.mcp":8,"ring.pip":43,"ring.dip":21,"little.mcp":9,"little.pip":51,"little.dip":26}', s, count=1)
# 6. La base du pouce comme obstacle : tout le métacarpien (jusqu'à l'articulation MCP du pouce), et plus seulement sa partie noyée dans la paume ; sa position ne dépend que de la pose demandée
rep("for(let i=0;i<E.length;i+=6)if(E[i+4]<0)for(let j=0;j<6;j++)M.push(E[i+j]);return M})();", "for(let i=0;i<E.length;i+=6)if(Math.abs(E[i+4])<ch.U[1])for(let j=0;j<6;j++)M.push(E[i+j]);return M})();")
open(R + "main_n56_modele.html", "w", encoding="utf-8").write(s)
print("modèle N.56 écrit")
