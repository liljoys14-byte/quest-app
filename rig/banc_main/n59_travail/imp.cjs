// validation du champ implicite : chaque sommet d'un doigt doit être sur la surface de son propre doigt ; puis comptage croisé dans le poing
const {ouvre}=require('./lib.cjs');
(async()=>{const {b,p}=await ouvre(process.argv[2],'{"rapide":true,"resolveur":true,"cx":true,"local":true}');
console.log(await p.evaluate(([c])=>{__main.set(c,1,0);const m=MAINS[0],P=m.M.loc,M=__main;if(!CP.pret)prepPeau();let out="";
 for(let f=0;f<5;f++){const L=CP.L[f];let n=0,dedans=0,s=0,mx=0,hors=0;const st=[];for(const v of L){const o=v*3;const x=P[o]*1.0,y=P[o+1],z=P[o+2];
   // déplace le sommet d'un pixel vers l'os : il doit être dedans à environ 1 px
   const ok=dansDoigt(f,m.tab[NOMS[f]],m.sq[NOMS[f]],x,y,z);n++;if(ok){dedans++;s+=CPR[0];mx=Math.max(mx,CPR[0])}}
  out+=NOMS[f]+" sommets "+n+" dedans leur propre doigt "+dedans+" prof. moy "+(s/Math.max(1,dedans)).toFixed(2)+" max "+mx.toFixed(1)+"\n"}
 for(const [a,bb] of [[4,0],[0,4],[4,1],[1,4],[3,2],[2,3]]){const L=CP.L[a];let n=0,s=0,mx=0;for(const v of L){const o=v*3;if(dansDoigt(bb,m.tab[NOMS[bb]],m.sq[NOMS[bb]],P[o],P[o+1],P[o+2])){n++;s+=CPR[0];mx=Math.max(mx,CPR[0])}}out+=NOMS[a]+" dans "+NOMS[bb]+" : "+n+" sommets, prof. max "+mx.toFixed(1)+"\n"}
 return out},[process.argv[3]||"Poing fermé"]));await b.close()})();
