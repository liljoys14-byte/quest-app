# Construit main_continue_modele.html (N.54) à partir du modèle N.53 et des couches de ce dossier. Utilisé une seule fois pour la première intégration.
import os
d=os.path.dirname(os.path.abspath(__file__)); L=open(os.path.join(d,"..","main_sections_modele.html"),encoding="utf8").read().split("\n")
R=lambda n:open(os.path.join(d,n),encoding="utf8").read().rstrip("\n")
def sub(i,a,b,n=1):
    assert L[i-1].count(a)>=1,(i,a); L[i-1]=L[i-1].replace(a,b) if n==0 else L[i-1].replace(a,b,n)
sub(2,"N.53 : main par sections anatomiques","N.54 : main à peau continue")
sub(16,"Banc N.53 · Main par sections anatomiques","Banc N.54 · Main à peau continue")
L[16]='<p><small>La main est une seule surface fermée, attachée aux 15 os. Comparaison avec le banc N.53 (pièces séparées, mêmes configurations et mêmes vues) : <a href="https://claude.ai/artifact/Ntvsq3q5EpBwqcPW86z8io" target="_blank" rel="noopener" style="color:#b79cff">ouvrir le banc N.53</a>.</small></p>'
sub(58,"noeud:.06","noeud:.035")
sub(68,"const PV=D.pivots,","const ORI=/pivots=origine/.test(location.hash),PV=ORI?D.pivots_origine:D.pivots,DG=ORI?D.doigts_origine:D.doigts,")
sub(77,"D.doigts[nom]","DG[nom]")
sub(249,"normalesGPU:false}","normalesGPU:false,voute:/voute=1/.test(location.hash)}")
L[338]='function pivotsMonde(m){const R={};NOMS.forEach((nom,f)=>{let Lp=m.sq[nom].P;if(VOUTE.actif&&m.psi[f])Lp=Lp.map(q=>{tourne(q[0],q[1],q[2],m.psi[f]);return [DP[0],DP[1],DP[2]]});R[nom]=versMonde(m,Lp)});return R}'
L[407]='function memoire(){let geo=MESH.repos.byteLength+MESH.anc.byteLength+MESH.t.byteLength+MESH.I.byteLength,tex=0;for(const k in MESH.B)geo+=MESH.B[k].byteLength;const parMain=MESH.nv*3*4*5;for(const k in TEX){if(TEX[k].octets)tex+=TEX[k].octets;else for(const c in TEX[k])tex+=TEX[k][c].octets}'
sub(414,"2*PIECES.reduce((s,p)=>s+p.n,0)","2*(MESH.nv+42)"); sub(414,"2*PIECES.reduce((s,p)=>s+p.I.length/3,0)","2*(MESH.I.length/3+80)")
sub(431,"function appliquePose(){const m=MAINS[0];","function appliquePose(){VOUTE.actif=!!AFF.voute;const m=MAINS[0];")
sub(433,'"Sommets par main : "+PIECES.reduce((s,p)=>s+p.n,0)+" · triangles : "+PIECES.reduce((s,p)=>s+p.I.length/3,0)','"Peau : une seule surface fermée · sommets par main : "+MESH.nv+" · triangles : "+MESH.I.length/3')
L[433]='function reconstruit(){geometrieRepos();chargePeau();for(const m of MAINS)m.maj();appliquePose()}'
sub(444,'normalesGPU:"Normales calculées par la carte graphique (essai)"','normalesGPU:"Normales calculées par la carte graphique (essai)",voute:"Métacarpiens mobiles de l\'annulaire et de l\'auriculaire (option à valider)"')
sub(450,"r.oninput=()=>{K[k]=r.value/100;l.querySelector(\"span\").textContent=r.value;reconstruit()}","r.oninput=()=>{l.querySelector(\"span\").textContent=r.value};r.onchange=()=>{K[k]=r.value/100;reconstruit()}")
L[452:455]=[R("bouton.js")]
out=L[:135]+L[143:153]+[R("prep.js")]+L[181:198]+[R("peau.js")]+L[198:297]+[R("rendu.js")]+L[322:350]+[R("controles.js")]+L[396:]
s="\n".join(out)
a="window.__main={CONFIG,VUES,DEF,LIM,NOMS,PIECES,CH,AFF,ANAT,K,ST,STt,"; assert a in s
s=s.replace(a,a+"VOUTE,EXTR,FUSION,pivots:D.pivots_rapport,origine:ORI,maillage:()=>MESH,structure,volumesZones,loc:()=>MAINS[0].M.loc,tabs:()=>MAINS[0].tab,")
open(os.path.join(d,"..","main_continue_modele.html"),"w",encoding="utf8").write(s); print(len(s))
