// prototype N.61 : axe de flexion de la MCP déplacé vers le dos (fraction k de l'épaisseur du doigt à la MCP) ; rotation autour de C + δ·dos : translation t = δ (dos_repos − dos_phalange)
window.__sq0=window.__sq0||squelette;window.PIV={k:0};
window.squelette=function(ch,an){const s=__sq0(ch,an);if(!PIV.k||ch.pouce)return s;sectionDoigt(ch,0);const d=PIV.k*(SD[2]+SD[3]),a=s.pre.dor,b=s.F[0].dor,t=[d*(a[0]-b[0]),d*(a[1]-b[1]),d*(a[2]-b[2])];for(let k=0;k<s.P.length;k++){s.P[k]=[s.P[k][0]+t[0],s.P[k][1]+t[1],s.P[k][2]+t[2]]}return s};
