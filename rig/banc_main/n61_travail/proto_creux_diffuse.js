// prototype N.61 : la paume cède au contact des premières phalanges ; déplacement requis par le champ implicite du doigt, puis DIFFUSÉ sur la surface (creux lisse, pas de sommet isolé)
window.proto1=function(m,o){o=Object.assign({g:.03,it:12,dec:.85,doigts:["index","middle","ring","little"],cote:"paume"},o||{});const P=m.M.loc,B=MESH.B,nv=MESH.nv,I=MESH.I;
 if(!window.__vo){const V=Array.from({length:nv},()=>[]);for(let i=0;i<I.length;i+=3){const a=I[i],b=I[i+1],c=I[i+2];V[a].push(b,c);V[b].push(a,c);V[c].push(a,b)}window.__vo=V.map(x=>Uint32Array.from(new Set(x)))}const VO=window.__vo;
 const D=new Float32Array(nv*3),req=new Float32Array(nv),dir=new Float32Array(nv*3);let n=0;
 for(const nom of o.doigts){const ch=CH[nom],sq=m.sq[nom],tab=m.tab[nom],f=NOMS.indexOf(nom);
  for(let v=0;v<nv;v++){if(o.cote==="paume"?B.dom[v]!==-1:B.dom[v]===f||B.dom[v]===-1)continue;const x=P[v*3],y=P[v*3+1],z=P[v*3+2];const e=dDoigt(ch,x,y,z,sq,tab);const r=ch.hw[Math.min(ch.n-1,Math.max(0,Math.round((ch.U[1]*.5-ch.u0)/ch.du)))];const g=o.g*r;if(e>=g)continue;
   if(LO[0]>ch.U[2])continue;const h=1.5,gx=dDoigt(ch,x+h,y,z,sq,tab)-dDoigt(ch,x-h,y,z,sq,tab),gy=dDoigt(ch,x,y+h,z,sq,tab)-dDoigt(ch,x,y-h,z,sq,tab),gz=dDoigt(ch,x,y,z+h,sq,tab)-dDoigt(ch,x,y,z-h,sq,tab),gn=Math.hypot(gx,gy,gz)||1;
   const q=g-e;if(q>req[v]){req[v]=q;dir[v*3]=gx/gn;dir[v*3+1]=gy/gn;dir[v*3+2]=gz/gn;n++}}}
 for(let v=0;v<nv;v++)if(req[v]>0){D[v*3]=dir[v*3]*req[v];D[v*3+1]=dir[v*3+1]*req[v];D[v*3+2]=dir[v*3+2]*req[v]}
 const E=new Float32Array(nv*3);for(let it=0;it<o.it;it++){E.set(D);for(let v=0;v<nv;v++){if(req[v]>0)continue;const L=VO[v];let sx=0,sy=0,sz=0;for(let k=0;k<L.length;k++){const w=L[k];sx+=E[w*3];sy+=E[w*3+1];sz+=E[w*3+2]}const k=o.dec/L.length;D[v*3]=sx*k;D[v*3+1]=sy*k;D[v*3+2]=sz*k}
  for(let v=0;v<nv;v++)if(req[v]>0){const d=D[v*3]*dir[v*3]+D[v*3+1]*dir[v*3+1]+D[v*3+2]*dir[v*3+2];if(d<req[v]){const a=req[v]-d;D[v*3]+=dir[v*3]*a;D[v*3+1]+=dir[v*3+1]*a;D[v*3+2]+=dir[v*3+2]*a}}}
 for(let i=0;i<nv*3;i++)P[i]+=D[i];return n};
