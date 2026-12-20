const L=require('./lib65.cjs');(async()=>{const {b,p}=await L.ouvre();p.setDefaultTimeout(0);
const R=await p.evaluate(()=>{const X=N63,out={};const h=a=>{if(!a)return 'null';let s=0;for(let i=0;i<a.length;i++)s=(s*31+Math.round(a[i]*1000))|0;return a.length+':'+s};
 const vue=(nom)=>{for(const k in X.PREC)delete X.PREC[k];X.TRAJ.clear();X.BIB.clear();for(const m of MAINS){m.cleD=m.cleM=""}CACHE.gen++;for(let i=0;i<2;i++)X.HL.cle[i]="";X.ST.ex="Curl avec haltère";X.ST.t=.3;const r=X.calcule();X.dessine(r);
  const K=window.__coude;out[nom]={armloc:h(X.ARM.loc[0]),hl:h(X.HL.loc[0]),bdpos:h(X.BD.pos[0]),bras0:h(X.ETAT.P.bras0),main0:h(X.ETAT.P.main0),KP:h(K.MESH.P),TC:h(K.TC),S:JSON.stringify(r[0].S).slice(0,60),fE:r[0].fE,armN:h((X.BUFS[0]||{}).bras0&&X.BUFS[0].bras0.N),mainN:h(X.BUFS[0]&&X.BUFS[0].main0&&X.BUFS[0].main0.N),cn:h(X.ETAT.CN&&X.ETAT.CN.cout0)}};
 X.construitNiveau(4.5,"athletique");vue("b");X.construitNiveau(6,"athletique");X.activeNiveau(4.5,"athletique");vue("b_act");return out});
for(const k of Object.keys(R.b))console.log(k.padEnd(8),R.b[k]===R.b_act[k]?'=':'DIFF',R.b[k],'|',R.b_act[k]);await b.close()})();
