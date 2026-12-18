// prototype N.61 étape 3b : COMPRESSION DES TISSUS PALMAIRES DU POUCE selon la flexion de sa MCP (même règle que proto_compression_palmaire pour les doigts, relative aux dimensions locales).
// Côté paume (h<0) de la première phalange du pouce, bande centrée sur U1 + CP.u0·L1, demi-largeur CP.du·L1 : h ×= 1 − c, l ×= 1 + CP.lat·c, c = CP.c × lissé((θ − t0)/(t1 − t0)) × cloche(u), θ = flexion de la MCP du pouce.
window.__pd0=window.__pd0||pointDoigt;window.__tc0=window.__tc0||tableChaine;
window.CP={c:.35,u0:.2,du:.45,t0:10,t1:60,lat:.5};
window.tableChaine=function(ch,sq,tab){const r=__tc0(ch,sq,tab);(r||tab).__thp=ch.pouce&&sq&&sq.an&&sq.an.yaw?Math.abs(sq.an.yaw[1]):0;return r};
window.pointDoigt=function(ch,tab,pl,u,l,h){if(ch.pouce&&h<0&&tab.__thp>0&&CP.c>0){const L1=ch.L[1],x=(u-ch.U[1]-CP.u0*L1)/(CP.du*L1);if(Math.abs(x)<1){const b=(1-x*x)*(1-x*x),s=sm((tab.__thp*180/Math.PI-CP.t0)/(CP.t1-CP.t0)),c=CP.c*s*b;h*=1-c;l*=1+CP.lat*c}}return __pd0(ch,tab,pl,u,l,h)};
