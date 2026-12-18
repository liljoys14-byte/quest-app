// prototype N.61 : COMPRESSION DES TISSUS PALMAIRES DE LA PREMIÈRE PHALANGE selon l'angle de la MCP (correctif dépendant de l'angle, relatif aux dimensions locales)
// côté paume (h<0), sur une bande de la première phalange centrée sur CMP.u0·L0 et de demi-largeur CMP.du·L0 : h ×= 1 − c, avec c = CMP.c[doigt] × lissé((θ − θ0)/(θ1 − θ0)) × cloche(u) ;
// la matière chassée élargit la section côté paume (l ×= 1 + CMP.lat·c) : conservation approchée de l'aire de la section.
window.__pd0=window.__pd0||pointDoigt;window.__tc0=window.__tc0||tableChaine;
window.CMP={c:{index:.35,middle:.35,ring:.35,little:.35},u0:.3,du:.35,t0:30,t1:90,lat:.5};
window.tableChaine=function(ch,sq,tab){const r=__tc0(ch,sq,tab);r.__th=sq&&sq.an&&sq.an.pitch?sq.an.pitch[0]:0;return r};
window.pointDoigt=function(ch,tab,pl,u,l,h){if(!ch.pouce&&h<0&&tab.__th>0){const C=CMP.c[ch.nom]||0;if(C>0){const L0=ch.L[0],x=(u-CMP.u0*L0)/(CMP.du*L0);if(Math.abs(x)<1){const b=(1-x*x)*(1-x*x),s=sm((tab.__th*180/Math.PI-CMP.t0)/(CMP.t1-CMP.t0)),c=C*s*b;h*=1-c;l*=1+CMP.lat*c}}}return __pd0(ch,tab,pl,u,l,h)};
