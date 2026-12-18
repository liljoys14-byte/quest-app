// N.61 étape 6 (PROTOTYPE) : volume du pouce face à la PAUME seulement (pas face aux doigts) : rayon des échantillons du pouce agrandi de PP.k (fraction), au-delà de PP.u0 (fraction de L0).
(function(){window.PP=Object.assign({on:false,k:.4,u0:.3},window.PP||{});const p0=window.penetration;
window.penetration=function(E,barre,autres,lateral,chm){const r=p0(E,barre,autres,lateral,chm);if(!PP.on||!chm||!chm.pouce||lateral)return r;let m=r[0],ou=r[1];const u0=PP.u0*chm.L[0];
 for(let i=0;i<E.length;i+=6){if(E[i+4]<=u0)continue;const x=E[i],y=E[i+1],z=E[i+2],rr=E[i+3]*(1+PP.k);if(pz61(x,y,chm,z,rr)){const p=Math.min(z+rr-PZ[0],PZ[1]-(z-rr));if(p>m){m=p;ou="paume"}}}return [m,ou]}})();
