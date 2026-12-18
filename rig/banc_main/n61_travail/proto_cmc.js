// N.61 étape 6 (PROTOTYPE) : COUPLAGE BIOMÉCANIQUE de la trapézo-métacarpienne. Le métacarpien du pouce ne peut pas traverser la paume vers les doigts cubitaux
// en restant dans son plan : au-delà d'une adduction de CMC.y0, chaque degré d'adduction supplémentaire s'accompagne de CMC.k degré d'antépulsion (il passe devant la paume).
// Rien n'est limité : l'adduction demandée est conservée ; c'est la trajectoire du métacarpien qui change. Règle articulaire, pas propre à une configuration.
(function(){window.CMC=Object.assign({on:false,y0:-40,k:.5},window.CMC||{});const a0=window.angles;
window.angles=function(nom,p,av){const r=a0(nom,p,av);if(!CMC.on||nom!=="thumb")return r;const y=r.yaw[0]*180/Math.PI,ex=CMC.y0-y;if(ex>0){const e=ex*ex/(ex+10);r.pitch[0]+=CMC.k*e*Math.PI/180}return r}})();
