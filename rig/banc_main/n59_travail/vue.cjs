// bande de vues d'une configuration sous les six orientations : node vue.cjs fichier sortie.png "Poing fermé" [fraction] [mode] ['{opt}'] ['{cx ou réglages N59}'] [taille]
const {chromium}=require('playwright');const fs=require('fs');const {execSync}=require('child_process');
(async()=>{const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const [,,f,out,c,t,mode,opt,cx,ta]=process.argv;
const p=await b.newPage();p.on('pageerror',e=>console.log('PE',String(e)));await p.addInitScript('window.__opt='+(opt||'{"rapide":true,"resolveur":true,"local":true}'));await p.goto('file://'+f);await p.waitForFunction('window.__pret',{timeout:180000});
const U=await p.evaluate(([c,t,mode,cx,ta])=>{if(__main.CX)Object.assign(__main.CX,cx.CX||{});if(cx.ANAT)Object.assign(__main.ANAT,cx.ANAT);if(cx.A59&&__main.A59)Object.assign(__main.A59,cx.A59);__main.taille(ta,ta,2);__main.aff({deux:false});__main.vue({x0:80,y0:560,w:820,h:820});__main.mode(mode);__main.set("Main ouverte",1,0);__main.set(c,t,0);const U=[];for(const k in VUES){__main.rot(VUES[k]);U.push(__main.url())}return U},[c,+(t||1),mode||"geometrie",JSON.parse(cx||'{}'),+(ta||330)]);
const d='/tmp/n59/_v';fs.mkdirSync(d,{recursive:true});U.forEach((u,i)=>fs.writeFileSync(`${d}/${i}.png`,Buffer.from(u.split(',')[1],'base64')));
execSync(`python3 -c "
from PIL import Image
ims=[Image.open('${d}/%d.png'%i) for i in range(${U.length})]
w,h=ims[0].size
o=Image.new('RGB',(w*3,h*2))
for i,im in enumerate(ims): o.paste(im,((i%3)*w,(i//3)*h))
o.save('${out}')"`);await b.close()})();
