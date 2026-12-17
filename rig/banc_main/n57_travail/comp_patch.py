#!/usr/bin/env python3
"""N.57, étude : variante du banc anatomique N.56 où la souplesse de la pulpe contre la paume n'est plus une constante (ANAT.pulpe = 10 px natifs) mais une fraction ANAT.pulpeK du demi-diamètre local du doigt (rayon de l'échantillon du squelette, ou, avec ANAT.pulpeDoigt, plus grand demi-diamètre de la dernière phalange du doigt ; les deux suivent l'échelle et la morphologie). ANAT.pulpeK = 0 : comportement de N.56. Usage : comp_patch.py <main_n56.html construit> <sortie>"""
import sys
s = open(sys.argv[1], encoding="utf-8").read()
def rep(a, b):
    global s
    assert s.count(a) == 1, a[:80]
    s = s.replace(a, b)
rep("const mou=(ch,u)=>{if(!ch||!ANAT.pulpe)return 0;const a=Math.abs(u);return ANAT.pulpe*(", "const mou=(ch,u,r)=>{if(!ch||!(ANAT.pulpe||ANAT.pulpeK))return 0;const a=Math.abs(u);return (ANAT.pulpeK>0?ANAT.pulpeK*(ANAT.pulpeDoigt?rPulpe(ch):r):ANAT.pulpe)*(")
rep("const TOL=3;", "const TOL=3;const rPulpe=ch=>{if(ch._rP===undefined){let m=0;for(let r=0;r<ch.nr;r++)if(ch.ur[r]>ch.U[2]){const q=(ch.rd[r]+ch.rp[r])/2;if(q>m)m=q}ch._rP=m}return ch._rP};")
rep("so=chm?mou(chm,E[i+4]):0", "so=chm?mou(chm,E[i+4],r):0")
open(sys.argv[2], "w", encoding="utf-8").write(s)
