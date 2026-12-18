// balayage des réglages du contact de peau réel : node mc.cjs fichier "Config" '[{cx1},{cx2},...]'
const {ouvre}=require('./lib.cjs');const fs=require('fs');
(async()=>{const {b,p}=await ouvre(process.argv[2]);await p.addScriptTag({content:fs.readFileSync(__dirname+'/autoint.js','utf8')});
for(const cx of JSON.parse(process.argv[4])){const r=await p.evaluate(([c,cx])=>{const M=__main,d={cache:false,mc:false,mcT:.04,mcH:.016,mcIt:3,mcOpp:.2,mcSoi:0,mcLisse:2};Object.assign(M.CX,d,cx);M.set(c,1,0);const R=autoInter(MAINS[0].M.loc,{detail:true});return {paires:R.paires,mc:JSON.stringify({ms:M.MC.ms,cand:M.MC.candidats,pen:M.MC.penetres,it:M.MC.iter,pmax:M.MC.pmax,pmoy:M.MC.pmoy}),top:R.categories.slice(0,4).map(([k,v])=>v+" "+k).join(" | ")}},[process.argv[3],cx]);
 console.log(JSON.stringify(cx),r.paires,r.mc,"\n    ",r.top)}await b.close()})();
