const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));
await p.goto('file://'+process.argv[2]);await p.waitForFunction('window.__pret',{timeout:180000});
console.log(await p.evaluate(()=>{const Z=MESH.RZ,nv=MESH.nv,rg=new Int32Array(nv).fill(-1);for(let i=0;i<Z.n;i++)rg[Z.idx[i]]=i;const o=[];
 const cnt={};for(let i=0;i<Z.n;i++)cnt[Z.masque[i]]=(cnt[Z.masque[i]]||0)+1;o.push("masques "+JSON.stringify(cnt));
 let S=new Set();MESH.libres.forEach((L,f)=>{let n=0;for(const v of L)if(rg[v]>=0){S.add(rg[v]);n++}o.push("libres doigt "+f+" : "+L.length+" dont en zone "+n)});
 let cur=new Set(S);for(let k=1;k<=8;k++){const nx=new Set(cur);for(const i of cur)for(let q=Z.off[i];q<Z.off[i+1];q++){const r=rg[Z.nb[q]];if(r>=0)nx.add(r)}cur=nx;o.push("anneau "+k+" : "+cur.size+" sommets de zone")}
 o.push(String(dPaume).slice(0,700));return o.join("\n")}));await b.close()})();
