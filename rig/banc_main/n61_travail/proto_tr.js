// N.61 étape 6 (PROTOTYPE) : transfert de poids de la peau palmaire vers la paume, activé par le contact (essai : lambda fixe d'abord).
// x' = R + wt·(1 − λ_v)·(T − R), λ_v = TR.l · (1 − lisse(TR.w0, TR.w1, wt)) ; seulement peau paume + pouce sans autre doigt.
(function(){window.TR=Object.assign({on:false,l:1,w0:.25,w1:.6,dbg:null},window.TR||{});let L=null;
function prep(){const B=MESH.B,nv=MESH.nv,V=[],W=[];for(let v=0;v<nv;v++){let wt=0,au=0;for(let s=0;s<2;s++){const f=B.ch[v*2+s];if(f===4)wt+=B.w[v*2+s];else if(f>=0)au+=B.w[v*2+s]}if(au>1e-4||wt<=1e-4||B.wp[v]<=1e-4)continue;const g=Math.min(1,Math.max(0,(wt-TR.w0)/(TR.w1-TR.w0))),k=1-g*g*(3-2*g);if(k<1e-4)continue;V.push(v);W.push(wt,k)}L={nv,V,W,key:TR.w0+"|"+TR.w1}}
const a0=window.aide61;window.aide61=function(out,sqs){if(TR.on){if(!L||L.nv!==MESH.nv||L.key!==TR.w0+"|"+TR.w1)prep();const R=MESH.anc;let mx=0;for(let i=0;i<L.V.length;i++){const v=L.V[i],o=v*3,wt=L.W[i*2],lam=TR.l*L.W[i*2+1];for(let c=0;c<3;c++){const x=out[o+c],dlt=x-R[o+c];const nx=R[o+c]+dlt*(1-lam);mx=Math.max(mx,Math.abs(nx-x));out[o+c]=nx}}TR.dbg={n:L.V.length,max:+mx.toFixed(1)}}if(N61.aide)a0(out,sqs)};
// deforme n'appelle aide61 que si N61.aide : on force l'appel via un drapeau
})();
