/* Quest — cœur de l'app (V1, étapes 4.1 et 4.3 de la feuille de route)
 * Séance d'entraînement : choisir ses muscles sur l'âme, composer, lancer, valider série par série,
 * minuteur de repos, résumé, XP, historique, modèles. Tout est local (IndexedDB), et l'app marche hors ligne (sw.js).
 *
 * POINTS DE BRANCHEMENT (pour les autres fils) :
 *  - Quest.hooks.on('seance:terminee', fn)  -> fn(seance) : moteur du corps (MASTER §8.2) et quêtes (§8.3)
 *  - Quest.hooks.on('serie:validee', fn)    -> fn({seance, exo, serie})
 *  - Quest.semaine()                        -> séries comptées par muscle sur 7 jours (principal 1, secondaire 0,5)
 *  - Quest.profil                           -> { corps } ; le créateur (curseurs) s'y branchera (feuille de route 2.6 et 2.7)
 * Les barèmes d'XP sont une première proposition, À CALIBRER (voir XP plus bas).
 */
{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const app=$('#app');
const ORDER=["pectoraux","epaules","biceps","triceps","avantbras","abdos","obliques","dos","trapezes","fessiers","quadriceps","ischios","mollets"];
const SECB={pectoraux:["haut","bas","interieur"],epaules:["anterieur","lateral","posterieur"],biceps:["brachial"],triceps:["longue"],dos:["lats","milieu","lombaires"],trapezes:["superieur","moyen","inferieur"],fessiers:["grand","moyen"],mollets:["gastroc","soleaire"]};
const ZL={pectoraux:"Pectoraux",epaules:"Épaules",biceps:"Biceps",triceps:"Triceps",avantbras:"Avant-bras",abdos:"Abdos",obliques:"Obliques",dos:"Dos",trapezes:"Trapèzes",fessiers:"Fessiers",quadriceps:"Quadriceps",ischios:"Ischio-jambiers",mollets:"Mollets",cardio:"Cardio",mobilite:"Mobilité",cou:"Cou"};
const AUTRES=["cardio","mobilite","cou"];
const EQ=[["aucun","Sans matériel"],["halt","Haltères"],["barre","Barre"],["kettle","Kettlebell"],["machine","Machine, câble"],["elast","Élastique"],["traction","Barre de traction, TRX"]];
// Muscles -> stats (MASTER §4). Le cou va en Endurance (choix provisoire).
const STAT={pectoraux:"Force",epaules:"Force",triceps:"Force",quadriceps:"Vitesse",ischios:"Vitesse",fessiers:"Vitesse",mollets:"Vitesse",dos:"Endurance",trapezes:"Endurance",cardio:"Endurance",cou:"Endurance",abdos:"Esquive",obliques:"Esquive",biceps:"Précision",avantbras:"Précision",mobilite:"Mana"};
const STATS=["Force","Vitesse","Endurance","Esquive","Précision","Mana"];
// XP — proposition à calibrer : régularité + progression
const XP={serie:10,tier:{1:1,2:1.2,3:1.5},record:30,fin:50,jour:10,guide:1.2}; // guide : +20 % pour les séries faites en mode guidé (décidé par Kenny le 2026-12-11)

/* ---------- stockage : IndexedDB, sinon localStorage, sinon mémoire ---------- */
const store=(()=>{let db=null;const mem={};
 const open=()=>new Promise(res=>{try{const r=indexedDB.open('quest',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>{db=r.result;res()};r.onerror=()=>res()}catch(e){res()}});
 const get=k=>new Promise(res=>{if(db){try{const q=db.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>res(q.result);q.onerror=()=>res(mem[k]);return}catch(e){}}
  try{const v=localStorage.getItem('quest_'+k);res(v?JSON.parse(v):mem[k])}catch(e){res(mem[k])}});
 const set=(k,v)=>{mem[k]=v;if(db){try{db.transaction('kv','readwrite').objectStore('kv').put(v,k);return}catch(e){}}try{localStorage.setItem('quest_'+k,JSON.stringify(v))}catch(e){}};
 return{open,get,set}})();

/* ---------- état ---------- */
let EX=[],EXI={},BODIES={};
const S={profil:{corps:'garcon_A_pose'},modeles:[],seances:[],active:null,plan:{nom:'',items:[],modeleId:null}};
const hooks=(()=>{const L={};return{on:(e,f)=>(L[e]=L[e]||[]).push(f),emit:(e,d)=>(L[e]||[]).forEach(f=>{try{f(d)}catch(err){console.error(err)}})}})();
window.Quest={hooks,S,semaine:()=>semaine(),get profil(){return S.profil}};
const save=k=>store.set(k,S[k]);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const APPV='2026-12-11 · intro + accueil';
let tab='accueil',screen='home',ui={view:'front',sel:[],eq:[],q:'',autre:null,detail:null};

/* ---------- l'âme et ses muscles qui brillent ---------- */
const LABS={},MASKS={};
function loadImg(src){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=src})}
async function labels(k){if(LABS[k])return LABS[k];const B=BODIES[k],o={};
 for(const v of['front','back']){const im=await loadImg('img/'+B[v+'_lab']);const[w,h]=B[v+'_wh'];const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);o[v]=x.getImageData(0,0,w,h).data}
 return LABS[k]=o}
function mask(k,v,z,secs){const key=k+v+z+(secs||[]).join();if(key in MASKS)return MASKS[key];const L=LABS[k]&&LABS[k][v];if(!L)return null;
 const[w,h]=BODIES[k][v+'_wh'],zi=ORDER.indexOf(z)+1;let bits=0;(secs||[]).forEach(s=>{const i=(SECB[z]||[]).indexOf(s);if(i>=0)bits|=1<<i});
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),d=x.createImageData(w,h);let n=0;
 for(let p=0;p<L.length;p+=4)if(L[p]===zi&&(!bits||(L[p+1]&bits))){d.data[p]=d.data[p+1]=d.data[p+2]=d.data[p+3]=255;n++}
 x.putImageData(d,0,0);return MASKS[key]=n?c.toDataURL():null}
let fid=0;
/* lights : [{z, secs, op (0..1), pulse}] */
function ameSVG(k,v,lights){const B=BODIES[k];if(!B)return'';const[w,h]=B[v+'_wh'];const id='f'+(++fid);
 let g='';const ls=[...lights].sort((a,b)=>a.op-b.op);
 for(const l of ls){let u=l.secs&&l.secs.length?mask(k,v,l.z,l.secs):null;if(!u)u=mask(k,v,l.z,null);if(!u)continue;const on=l.pulse?' on':'';
  if(l.op>.5)g+=`<image href="${u}" width="${w}" height="${h}" filter="url(#${id}h)" opacity="${(.75*l.op).toFixed(2)}" class="glow${on}"/>`;
  g+=`<image href="${u}" width="${w}" height="${h}" filter="url(#${id}f)" opacity="${(.55*l.op).toFixed(2)}" class="glow${on}"/><image href="${u}" width="${w}" height="${h}" filter="url(#${id}f)" opacity="${(.3*l.op).toFixed(2)}" class="glow lift${on}"/>`}
 const flt=(n,b)=>`<filter id="${id}${n}" x="-30%" y="-30%" width="160%" height="160%"><feFlood flood-color="#8f45ff" result="c"/><feComposite in="c" in2="SourceAlpha" operator="in" result="m"/><feGaussianBlur in="m" stdDeviation="${b}"/></filter>`;
 return`<svg viewBox="-10 -10 ${w+20} ${h+20}" data-k="${k}" data-v="${v}" role="img" aria-label="Ton âme, vue de ${v==='front'?'face':'dos'}"><defs>${flt('f',1.4)}${flt('h',9)}</defs><image href="img/${B[v]}" width="${w}" height="${h}"/>${g}</svg>`}
function zoneAt(svg,ev){const k=svg.dataset.k,v=svg.dataset.v,L=LABS[k]&&LABS[k][v];if(!L)return null;const[w,h]=BODIES[k][v+'_wh'];
 const pt=svg.createSVGPoint();pt.x=ev.clientX;pt.y=ev.clientY;const p=pt.matrixTransform(svg.getScreenCTM().inverse());
 const at=(x,y)=>(x<0||y<0||x>=w||y>=h)?0:L[(y*w+x)*4];const x0=Math.round(p.x),y0=Math.round(p.y);let zi=at(x0,y0);
 for(let r=2;!zi&&r<=16;r+=2)for(let a=0;a<16&&!zi;a++)zi=at(Math.round(x0+r*Math.cos(a*Math.PI/8)),Math.round(y0+r*Math.sin(a*Math.PI/8)));
 return zi?ORDER[zi-1]:null}
const zonesView=(k,v)=>BODIES[k][v+'_zones'];
function lightsFor(e,v,pulse=true){const k=S.profil.corps;const out=[];for(const[z,[r,ss]]of Object.entries(e.zones||{})){if(!ORDER.includes(z)||!zonesView(k,v).includes(z))continue;out.push({z,secs:ss,op:r==='p'?1:.25,pulse:pulse&&r==='p'})}return out}
function bestView(e){const k=S.profil.corps;let f=0,b=0;for(const[z,[r]]of Object.entries(e.zones||{})){const w=r==='p'?2:1;if(zonesView(k,'front').includes(z))f+=w;if(zonesView(k,'back').includes(z))b+=w}return b>f?'back':'front'}

/* ---------- calculs ---------- */
const day=t=>{const d=new Date(t);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const fmtT=s=>{s=Math.max(0,Math.round(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),r=s%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(r).padStart(2,'0')};
const fmtD=t=>new Date(t).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
const nf=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:1});
function zonesOf(e){const z={};for(const[k,[r]]of Object.entries(e.zones||{}))z[k]=r==='p'?1:.5;if(e.autre&&!Object.keys(z).length)z[e.autre]=1;else if(e.autre)z[e.autre]=z[e.autre]||.5;return z}
function perf(e,s){return e.mode==='temps'?{v:+s.sec||0,u:'s'}:(+s.kg>0?{v:(+s.kg)*(1+(+s.reps||0)/30),u:'1RM'}:{v:+s.reps||0,u:'reps'})}
function bestBefore(exId,before){let b=null;for(const se of S.seances){if(se.fin>=before)continue;for(const it of se.items){if(it.ex!==exId)continue;const e=EXI[exId];for(const s of it.sets){if(!s.done)continue;const p=perf(e,s);if(!b||(p.u===b.u&&p.v>b.v)||(p.u==='1RM'&&b.u!=='1RM'))b=p}}}return b}
function lastSets(exId){for(let i=S.seances.length-1;i>=0;i--){const it=S.seances[i].items.find(x=>x.ex===exId);if(it){const d=it.sets.filter(s=>s.done);if(d.length)return d}}return null}
function semaine(now=Date.now()){const from=now-7*864e5,z={};for(const se of S.seances){if(se.fin<from)continue;for(const it of se.items){const e=EXI[it.ex];if(!e)continue;const n=it.sets.filter(s=>s.done).length;for(const[k,w]of Object.entries(zonesOf(e)))z[k]=(z[k]||0)+n*w}}return z}
function statsSemaine(now=Date.now()){const from=now-7*864e5,st={};STATS.forEach(s=>st[s]=0);for(const se of S.seances)if(se.fin>=from)for(const[k,v]of Object.entries(se.xpMuscles||{}))if(STAT[k])st[STAT[k]]+=v;return st}
const xpTotal=()=>S.seances.reduce((a,s)=>a+(s.xp||0),0);
function niveau(x=xpTotal()){const n=Math.floor(Math.sqrt(x/100))+1,a=100*(n-1)**2,b=100*n**2;return{n,p:(x-a)/(b-a)}}
function estimeMin(items){let s=0;for(const it of items){const e=EXI[it.ex];for(const st of it.sets)s+=(e.mode==='temps'?(+st.sec||30):40)+(+it.rest||0)}return Math.max(1,Math.round(s/60))}
function defaults(e){const t=e.mode==='temps',mob=e.autre==='mobilite';const n=mob?2:3;
 const reps=e.tier===3?8:e.tier===1?12:10,sec=mob?45:30,rest=mob?15:t?60:e.tier===3?120:e.tier===1?60:90;
 const last=lastSets(e.id);
 return{ex:e.id,rest,sets:Array.from({length:n},(_,i)=>{const l=last&&last[Math.min(i,last.length-1)];return t?{sec:l?l.sec:sec}:{reps:l?l.reps:reps,kg:e.charge?(l?l.kg:''):''}})}}

/* ---------- petits outils d'interface ---------- */
function toast(m){const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.appendChild(t);setTimeout(()=>t.remove(),2200)}
function modal(html,bind){const m=document.createElement('div');m.className='modal';m.innerHTML=`<div class="box">${html}</div>`;document.body.appendChild(m);
 const close=()=>m.remove();m.addEventListener('click',e=>{if(e.target===m)close()});m.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);bind&&bind(m,close);return close}
function confirmBox(q,yes,ok){modal(`<h3>${esc(q)}</h3><div class="row" style="margin-top:16px"><button class="btn ghost grow" data-close>Annuler</button><button class="btn p grow" id="yes">${esc(yes)}</button></div>`,(m,c)=>m.querySelector('#yes').onclick=()=>{c();ok()})}
let actx=null;function bip(n=3){try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();actx.resume();for(let i=0;i<n;i++){const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=i===n-1?1320:880;o.connect(g);g.connect(actx.destination);const t=actx.currentTime+i*.22;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.4,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.18);o.start(t);o.stop(t+.2)}}catch(e){}try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}}
function unlockAudio(){try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();actx.resume()}catch(e){}}
let wl=null;async function wakeOn(){try{if('wakeLock'in navigator&&!wl){wl=await navigator.wakeLock.request('screen');wl.addEventListener('release',()=>wl=null)}}catch(e){}}
function wakeOff(){try{wl&&wl.release()}catch(e){}wl=null}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&S.active)wakeOn()});
const stars=t=>'★'.repeat(t);
function eqLabel(e){return e.equip||'—'}

/* ---------- rendu général ---------- */
function go(s,t){if(t)tab=t;screen=s;render();window.scrollTo(0,0)}
function render(){document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));clearInterval(render.tick);
 document.body.classList.toggle('acc',tab==='accueil');if(tab==='accueil')return vAccueil();if(tab==='course')return vCourse();if(tab==='quete')return vQuete();if(tab==='ame')return vAme();
 ({home:vHome,build:vBuild,plan:vPlan,run:vRun,resume:vResume,hist:vHist}[screen]||vHome)()}
document.getElementById('tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;tab=b.dataset.t;if(tab==='train'&&S.active)screen='run';else if(tab==='train'&&!['build','plan','hist'].includes(screen))screen='home';render();window.scrollTo(0,0)};
function topbar(){const{n,p}=niveau();return`<div class="top"><div class="brand">QUEST <span>·</span></div><div class="lvl" title="Niveau"><b>${n}</b><div><div>Niveau ${n}</div><div class="bar"><i style="width:${Math.round(p*100)}%"></i></div></div></div></div>`}

/* ---------- accueil Entraînement ---------- */
function vHome(){const z=semaine(),k=S.profil.corps,now=Date.now();
 const wk=S.seances.filter(s=>s.fin>=now-7*864e5),xpW=wk.reduce((a,s)=>a+s.xp,0),setsW=wk.reduce((a,s)=>a+s.nbSeries,0);
 const lights=Object.entries(z).filter(([m])=>ORDER.includes(m)).map(([m,n])=>({z:m,op:Math.min(1,.25+n/10),pulse:false}));
 const bars=ORDER.map(m=>[m,z[m]||0]).sort((a,b)=>b[1]-a[1]);
 app.innerHTML=topbar()+(S.active?`<div class="resume"><div class="grow"><b>Séance en cours</b><div class="small">${esc(S.active.nom)} · commencée à ${new Date(S.active.debut).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}</div></div><button class="btn p sm" id="rep">Reprendre</button></div>`:'')+
 `<div class="hero"><div class="ame" id="heroAme">${ameSVG(k,'front',lights)}</div><div class="kpis">
  <div class="kpi"><b>${wk.length}</b><span>séance${wk.length>1?'s':''} sur 7 jours</span></div>
  <div class="kpi"><b>${nf(setsW)}</b><span>séries validées</span></div>
  <div class="kpi"><b>${nf(xpW)}</b><span>XP gagnée sur 7 jours</span></div></div></div>
 <button class="btn p w" id="new" style="margin-top:14px">Nouvelle séance</button>
 <h2>Mes modèles</h2>${S.modeles.length?S.modeles.map(m=>`<div class="card"><div class="row"><div class="grow"><h3>${esc(m.nom)}</h3><div class="small">${m.items.length} exercice${m.items.length>1?'s':''} · environ ${estimeMin(m.items)} min</div></div><button class="btn p sm" data-go="${m.id}">Lancer</button></div><div class="row" style="margin-top:8px"><button class="btn sm ghost" data-ed="${m.id}">Modifier</button><button class="btn sm ghost danger" data-del="${m.id}">Supprimer</button></div></div>`).join(''):`<div class="empty">Aucun modèle pour l'instant. Compose une séance, puis enregistre-la comme modèle pour la relancer en un geste.</div>`}
 <h2>Cette semaine</h2><div class="card"><div class="small" style="margin-bottom:8px">Séries par muscle sur 7 jours (muscle principal 1, secondaire 0,5). Repère : environ 10 séries par muscle et par semaine.</div><div class="bars">${bars.map(([m,n])=>`<div class="bar2"><span>${ZL[m]}</span><div class="tr"><i style="width:${Math.min(100,n*10)}%"></i></div><span class="v">${nf(n)}</span></div>`).join('')}</div></div>
 <div class="card"><h3>Tes stats de la semaine</h3><div class="small">Forme des 7 derniers jours (XP par stat). La partie « capacité » viendra avec tes performances mesurées.</div>${radar(statsSemaine())}</div>
 <h2>Historique</h2>${histList(S.seances.slice(-3).reverse())}${S.seances.length>3?`<button class="btn ghost w" id="allh">Voir tout l'historique (${S.seances.length})</button>`:''}`;
 $('#new').onclick=()=>{S.plan={nom:'',items:[],modeleId:null};save('plan');ui.sel=[];ui.autre=null;go('build')};
 $('#rep')&&($('#rep').onclick=()=>go('run'));$('#allh')&&($('#allh').onclick=()=>go('hist'));
 app.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const m=S.modeles.find(x=>x.id===b.dataset.go);startRun(m.nom,JSON.parse(JSON.stringify(m.items)),m.id)});
 app.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>{const m=S.modeles.find(x=>x.id===b.dataset.ed);S.plan={nom:m.nom,items:JSON.parse(JSON.stringify(m.items)),modeleId:m.id};save('plan');go('plan')});
 app.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>confirmBox('Supprimer ce modèle ?','Supprimer',()=>{S.modeles=S.modeles.filter(x=>x.id!==b.dataset.del);save('modeles');render()}));
 bindHist();
 labels(k).then(()=>{if(screen==='home'&&tab==='train'){const h=$('#heroAme');if(h)h.innerHTML=ameSVG(k,'front',lights)}})}
function radar(st){const W=300,c=150,R=105,vals=STATS.map(s=>st[s]),mx=Math.max(200,...vals);
 const pt=(i,r)=>{const a=-Math.PI/2+i*Math.PI/3;return[c+r*Math.cos(a),c+r*Math.sin(a)]};
 const ring=f=>STATS.map((_,i)=>pt(i,R*f).join(',')).join(' ');
 const poly=vals.map((v,i)=>pt(i,R*Math.max(.04,v/mx)).join(',')).join(' ');
 return`<svg class="radar" viewBox="0 0 ${W} ${W}" role="img" aria-label="Radar des 6 stats">${[.33,.66,1].map(f=>`<polygon points="${ring(f)}" fill="none" stroke="#33264d"/>`).join('')}
 <polygon points="${poly}" fill="#a855f755" stroke="#c084fc" stroke-width="2"/>${STATS.map((s,i)=>{const[x,y]=pt(i,R+26);return`<text x="${x}" y="${y}" fill="#a597bb" font-size="13" font-weight="700" text-anchor="middle" dominant-baseline="middle">${s}</text><text x="${x}" y="${y+15}" fill="#f1ecf8" font-size="12" text-anchor="middle" dominant-baseline="middle">${Math.round(vals[i])}</text>`}).join('')}</svg>`}
function histList(list){if(!list.length)return`<div class="empty">Ta première séance apparaîtra ici.</div>`;return list.map(s=>{const d=new Date(s.debut);return`<button class="hist" data-h="${s.id}"><div class="d">${d.getDate()}<small>${d.toLocaleDateString('fr-FR',{month:'short'})}</small></div><div class="grow"><b>${esc(s.nom)}</b><div class="small">${fmtT((s.fin-s.debut)/1000)} · ${s.nbSeries} séries${s.volume?' · '+nf(s.volume)+' kg soulevés':''}${s.records&&s.records.length?' · <span class="rec">'+s.records.length+' record'+(s.records.length>1?'s':'')+'</span>':''}</div></div><b style="color:var(--v2)">+${s.xp} XP</b></button>`}).join('')}
function bindHist(){app.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>histDetail(b.dataset.h))}
function vHist(){app.innerHTML=topbar()+`<div class="row"><button class="btn sm ghost" id="back">← Retour</button><h1 class="grow">Historique</h1></div><div style="margin-top:12px">${histList([...S.seances].reverse())}</div>`;$('#back').onclick=()=>go('home');bindHist()}
function histDetail(id){const s=S.seances.find(x=>x.id===id);if(!s)return;
 modal(`<h3>${esc(s.nom)}</h3><div class="small">${fmtD(s.debut)} · ${fmtT((s.fin-s.debut)/1000)} · +${s.xp} XP</div>`+s.items.map(it=>{const e=EXI[it.ex];if(!e)return'';const d=it.sets.filter(x=>x.done);if(!d.length)return'';return`<div class="card" style="margin-top:10px"><b>${esc(e.nom)}</b><div class="small">${d.map(x=>e.mode==='temps'?x.sec+' s':(x.reps+(+x.kg?' × '+nf(x.kg)+' kg':' reps'))).join(' · ')}</div></div>`}).join('')+
 `<div class="row" style="margin-top:14px"><button class="btn ghost danger grow" id="delh">Supprimer</button><button class="btn p grow" id="again">Refaire</button></div>`,(m,c)=>{
  m.querySelector('#delh').onclick=()=>{c();confirmBox('Supprimer cette séance de l\'historique ? Son XP sera retirée.','Supprimer',()=>{S.seances=S.seances.filter(x=>x.id!==id);save('seances');render()})};
  m.querySelector('#again').onclick=()=>{c();const items=s.items.filter(it=>EXI[it.ex]).map(it=>({ex:it.ex,rest:it.rest||90,sets:it.sets.filter(x=>x.done).map(x=>EXI[it.ex].mode==='temps'?{sec:x.sec}:{reps:x.reps,kg:x.kg})})).filter(it=>it.sets.length);S.plan={nom:s.nom,items,modeleId:null};save('plan');go('plan','train')}})}

/* ---------- composer : choisir les muscles puis les exercices ---------- */
function exList(){const q=ui.q.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
 let L=EX.filter(e=>{if(ui.eq.length&&!e.eq.some(t=>ui.eq.includes(t)))return false;
  if(q)return(e.nom+' '+e.muscles+' '+e.id+' '+(e.famille||'')+' '+e.catNom).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').includes(q);
  if(ui.autre)return e.autre===ui.autre;
  return ui.sel.some(z=>e.zones[z])});
 const sc=e=>ui.sel.reduce((a,z)=>a+(e.zones[z]?(e.zones[z][0]==='p'?2:.5):0),0);
 const nm=e=>q&&e.nom.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(q)?1:0;
 return L.sort((a,b)=>nm(b)-nm(a)||sc(b)-sc(a)||b.tier-a.tier||(a.diff==='Débutant'?-1:0)-(b.diff==='Débutant'?-1:0))}
function vBuild(){const k=S.profil.corps,v=ui.view;
 const lights=ui.sel.filter(z=>zonesView(k,v).includes(z)).map(z=>({z,op:1,pulse:true}));
 const cnt=z=>EX.filter(e=>e.zones[z]).length;
 app.innerHTML=`<div class="builder"><div class="row" style="margin-bottom:6px"><button class="btn sm ghost" id="back">← Accueil</button><h1 class="grow" style="font-size:22px">Choisis tes muscles</h1></div>
 <div class="row" style="justify-content:space-between"><div class="small">Touche l'âme pour allumer un muscle. Touche encore pour l'éteindre.</div><div class="views"><button data-v="front" class="${v==='front'?'on':''}">Face</button><button data-v="back" class="${v==='back'?'on':''}">Dos</button></div></div>
 <div class="ame" id="bAme">${ameSVG(k,v,lights)}</div>
 <div class="chips" id="zc">${ORDER.map(z=>`<button class="chip${ui.sel.includes(z)?' on':''}" data-z="${z}">${ZL[z]}<small>${cnt(z)}</small></button>`).join('')}${AUTRES.map(a=>`<button class="chip${ui.autre===a?' on':''}" data-a="${a}">${ZL[a]}<small>${EX.filter(e=>e.autre===a).length}</small></button>`).join('')}</div>
 <div class="lab">Ton matériel (aucun choix = tout)</div><div class="chips">${EQ.map(([k2,l])=>`<button class="chip${ui.eq.includes(k2)?' on':''}" data-e="${k2}">${l}</button>`).join('')}</div>
 <input class="search" id="q" type="search" placeholder="Chercher un exercice (nom, muscle, numéro)" value="${esc(ui.q)}" aria-label="Chercher un exercice">
 <div id="list"></div></div>${planBar()}`;
 drawList();
 $('#back').onclick=()=>go('home');
 app.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{ui.view=b.dataset.v;vBuild()});
 app.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>toggleZone(b.dataset.z));
 app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{ui.autre=ui.autre===b.dataset.a?null:b.dataset.a;if(ui.autre)ui.sel=[];vBuild()});
 app.querySelectorAll('[data-e]').forEach(b=>b.onclick=()=>{const t=b.dataset.e;ui.eq=ui.eq.includes(t)?ui.eq.filter(x=>x!==t):[...ui.eq,t];vBuild()});
 const q=$('#q');q.oninput=()=>{ui.q=q.value;drawList()};
 bindPlanBar();bindAme();
 labels(k).then(()=>{if(screen!=='build')return;$('#bAme').innerHTML=ameSVG(k,ui.view,ui.sel.filter(z=>zonesView(k,ui.view).includes(z)).map(z=>({z,op:1,pulse:true})));bindAme()})}
function bindAme(){const s=$('#bAme svg');if(s)s.onclick=ev=>{const z=zoneAt(s,ev);if(z)toggleZone(z)}}
function toggleZone(z){ui.autre=null;ui.sel=ui.sel.includes(z)?ui.sel.filter(x=>x!==z):[...ui.sel,z];const k=S.profil.corps;
 if(ui.sel.includes(z)&&!zonesView(k,ui.view).includes(z))ui.view=ui.view==='front'?'back':'front';vBuild()}
function drawList(){const L=exList(),box=$('#list');if(!box)return;const inPlan=new Set(S.plan.items.map(i=>i.ex));
 if(!ui.sel.length&&!ui.autre&&!ui.q.trim()){box.innerHTML=`<div class="empty" style="margin-top:10px">Choisis au moins un muscle pour voir les exercices. ${EX.length} exercices au total.</div>`;return}
 box.innerHTML=`<div class="lab">${L.length} exercice${L.length>1?'s':''}</div>`+(L.length?L.slice(0,120).map(e=>{const tags=Object.entries(e.zones).filter(([z])=>ui.sel.includes(z)).map(([z,[r]])=>`<span class="badge ${r}">${ZL[z]}${r==='p'?'':' (aide)'}</span>`).join('');
  return`<div class="ex${inPlan.has(e.id)?' added':''}"><div class="b" data-i="${e.id}"><div class="t">${esc(e.nom)} <span class="stars">${stars(e.tier)}</span></div><div class="m">${tags}${esc(e.diff)} · ${esc(eqLabel(e))}</div></div><button class="add" data-add="${e.id}" aria-label="${inPlan.has(e.id)?'Retirer':'Ajouter'} ${esc(e.nom)}">${inPlan.has(e.id)?'✓':'+'}</button></div>`}).join(''):`<div class="empty">Aucun exercice avec ce filtre. Essaie un autre matériel.</div>`)+(L.length>120?`<div class="small">Les 120 premiers sont affichés. Précise ta recherche.</div>`:'');
 box.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>{const id=b.dataset.add;const i=S.plan.items.findIndex(x=>x.ex===id);if(i>=0)S.plan.items.splice(i,1);else S.plan.items.push(defaults(EXI[id]));save('plan');drawList();refreshPlanBar()});
 box.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>exInfo(EXI[b.dataset.i]))}
function exInfo(e,canAdd=true){const k=S.profil.corps,v=bestView(e),inPlan=S.plan.items.some(x=>x.ex===e.id);
 const z=Object.entries(e.zones).map(([m,[r]])=>`<span class="badge ${r}">${ZL[m]}${r==='p'?'':' (aide)'}</span>`).join('');
 modal(`<div class="row" style="align-items:flex-start"><div style="width:110px;height:180px" class="ame" id="iAme">${ameSVG(k,v,lightsFor(e,v))}</div><div class="grow"><h3>${esc(e.nom)}</h3><div class="stars">${stars(e.tier)}</div><div style="margin-top:6px">${z}</div><div class="small">${esc(e.diff)} · ${esc(eqLabel(e))}</div><div class="small">Famille de mouvement : ${esc(e.famille||'—')}</div></div></div>
 <div class="infos">${e.lignes.map(([a,b])=>`<p><b>${esc(a)} :</b> ${esc(b)}</p>`).join('')||'<p>Consignes à venir.</p>'}</div>
 <div class="note">La démo vidéo du coach pour cet exercice arrive avec la production des images.</div>
 <div class="row" style="margin-top:14px"><button class="btn ghost grow" data-close>Fermer</button>${canAdd?`<button class="btn p grow" id="addi">${inPlan?'Retirer de la séance':'Ajouter à la séance'}</button>`:''}</div>`,(m,c)=>{
  labels(k).then(()=>{const a=m.querySelector('#iAme');if(a)a.innerHTML=ameSVG(k,v,lightsFor(e,v))});
  const b=m.querySelector('#addi');if(b)b.onclick=()=>{const i=S.plan.items.findIndex(x=>x.ex===e.id);if(i>=0)S.plan.items.splice(i,1);else S.plan.items.push(defaults(e));save('plan');c();drawList();refreshPlanBar()}})}
function planBar(){return`<div class="stick" id="pbar"></div>`}
function refreshPlanBar(){const p=$('#pbar');if(!p)return;const n=S.plan.items.length;p.innerHTML=n?`<div><div class="card"><div class="grow"><b>Ma séance : ${n} exercice${n>1?'s':''}</b><div class="small">environ ${estimeMin(S.plan.items)} min</div></div><button class="btn p" id="toPlan">Voir</button></div></div>`:'';const b=$('#toPlan');if(b)b.onclick=()=>go('plan')}
function bindPlanBar(){refreshPlanBar()}

/* ---------- plan de séance ---------- */
function autoNom(items){const c={};for(const it of items){const e=EXI[it.ex];for(const[z,[r]]of Object.entries(e.zones||{}))if(r==='p')c[z]=(c[z]||0)+1;if(e.autre)c[e.autre]=(c[e.autre]||0)+1}
 const top=Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([z])=>ZL[z]);return top.length?top.join(' + '):'Ma séance'}
function vPlan(){const P=S.plan;if(!P.nom&&P.items.length)P.nom=autoNom(P.items);
 app.innerHTML=`<div class="row" style="margin-bottom:10px"><button class="btn sm ghost" id="back">← Exercices</button><h1 class="grow" style="font-size:22px">Ma séance</h1></div>
 <input class="txt" id="nom" value="${esc(P.nom)}" placeholder="Nom de la séance" aria-label="Nom de la séance">
 <div class="small" style="margin-top:6px">${P.items.length} exercice${P.items.length>1?'s':''} · environ ${estimeMin(P.items)} min</div>
 ${P.items.length?P.items.map((it,i)=>{const e=EXI[it.ex],t=e.mode==='temps',s0=it.sets[0]||{};return`<div class="pl"><div class="hd"><div class="grow" data-i="${e.id}" style="cursor:pointer"><b>${i+1}. ${esc(e.nom)}</b><div class="small">${esc(e.muscles)}</div></div>
  <button class="mini" data-up="${i}" aria-label="Monter">↑</button><button class="mini" data-dn="${i}" aria-label="Descendre">↓</button><button class="mini" data-rm="${i}" aria-label="Retirer">✕</button></div>
  <div class="ctrl"><label>Séries</label><div><span class="step"><button data-s="${i}" data-d="-1" aria-label="Moins de séries">−</button><span>${it.sets.length}</span><button data-s="${i}" data-d="1" aria-label="Plus de séries">+</button></span></div>
  <label>${t?'Durée':'Répétitions'}</label><div><span class="step"><button data-r="${i}" data-d="-1" aria-label="Moins">−</button><span>${t?(s0.sec||0)+' s':(s0.reps||0)}</span><button data-r="${i}" data-d="1" aria-label="Plus">+</button></span></div>
  ${!t&&e.charge?`<label>Charge</label><div><span class="step"><button data-k="${i}" data-d="-1" aria-label="Moins de charge">−</button><span>${s0.kg===''||s0.kg==null?'—':nf(s0.kg)+' kg'}</span><button data-k="${i}" data-d="1" aria-label="Plus de charge">+</button></span></div>`:''}
  ${!t?`<label>Rythme</label><div class="chips" style="padding:0;flex-wrap:wrap;gap:6px">${Object.entries(VIT).map(([kk,V])=>`<button class="chip${(it.tempo||tempoDefaut(e))===kk?' on':''}" data-tpi="${i}" data-val="${kk}" style="min-height:36px;padding:0 10px">${V.nom}</button>`).join('')}</div>`:''}
  <label>Repos</label><div class="chips" style="padding:0;flex-wrap:wrap;gap:6px">${[30,60,90,120,180].map(r=>`<button class="chip${+it.rest===r?' on':''}" data-rest="${i}" data-val="${r}" style="min-height:36px;padding:0 10px">${r<60?r+' s':String(r/60).replace('.',',')+' min'}</button>`).join('')}</div></div></div>`}).join(''):`<div class="empty" style="margin-top:12px">Ta séance est vide. Ajoute des exercices.</div>`}
 <button class="btn ghost w" id="more" style="margin-top:6px">+ Ajouter des exercices</button>
 <button class="btn p w" id="go" style="margin-top:10px" ${P.items.length?'':'disabled'}>Lancer la séance</button>
 <button class="btn w" id="savem" style="margin-top:10px" ${P.items.length?'':'disabled'}>${P.modeleId?'Mettre à jour le modèle':'Enregistrer comme modèle'}</button>`;
 const upd=()=>{save('plan');vPlan()};
 $('#back').onclick=$('#more').onclick=()=>go('build');
 $('#nom').oninput=e=>{P.nom=e.target.value;save('plan')};
 app.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>exInfo(EXI[b.dataset.i],false));
 app.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{const i=+b.dataset.up;if(i>0){[P.items[i-1],P.items[i]]=[P.items[i],P.items[i-1]];upd()}});
 app.querySelectorAll('[data-dn]').forEach(b=>b.onclick=()=>{const i=+b.dataset.dn;if(i<P.items.length-1){[P.items[i+1],P.items[i]]=[P.items[i],P.items[i+1]];upd()}});
 app.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{P.items.splice(+b.dataset.rm,1);upd()});
 app.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const it=P.items[+b.dataset.s],d=+b.dataset.d;if(d>0&&it.sets.length<10)it.sets.push({...it.sets[it.sets.length-1]});if(d<0&&it.sets.length>1)it.sets.pop();upd()});
 app.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const it=P.items[+b.dataset.r],e=EXI[it.ex],d=+b.dataset.d;it.sets.forEach(s=>{if(e.mode==='temps')s.sec=Math.max(5,Math.min(600,(+s.sec||0)+d*5));else s.reps=Math.max(1,Math.min(100,(+s.reps||0)+d))});upd()});
 app.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const it=P.items[+b.dataset.k],d=+b.dataset.d;it.sets.forEach(s=>{const v=s.kg===''||s.kg==null?0:+s.kg;s.kg=Math.max(0,Math.round((v+d*2.5)*10)/10)||''});upd()});
 app.querySelectorAll('[data-rest]').forEach(b=>b.onclick=()=>{P.items[+b.dataset.rest].rest=+b.dataset.val;upd()});
 app.querySelectorAll('[data-tpi]').forEach(b=>b.onclick=()=>{P.items[+b.dataset.tpi].tempo=b.dataset.val;upd()});
 $('#go').onclick=()=>{if(!P.items.length)return;startRun(P.nom||autoNom(P.items),JSON.parse(JSON.stringify(P.items)),P.modeleId)};
 $('#savem').onclick=()=>{if(!P.items.length)return;const nom=(P.nom||autoNom(P.items)).trim();
  if(P.modeleId){const m=S.modeles.find(x=>x.id===P.modeleId);if(m){m.nom=nom;m.items=JSON.parse(JSON.stringify(P.items))}}
  else{const m={id:uid(),nom,items:JSON.parse(JSON.stringify(P.items))};S.modeles.push(m);P.modeleId=m.id}
  save('modeles');save('plan');toast('Modèle enregistré : '+nom);vPlan()}}

/* ---------- séance en cours ---------- */
/* ---------- MODE GUIDÉ : l'app donne le rythme de chaque répétition ----------
   Chaque famille : ordre ('E' = on commence par la descente / phase de retenue, 'C' = on commence par l'effort),
   mot de la phase d'effort, mot de la phase de retour. Les durées viennent de VIT (lent / contrôlé / explosif).
   Plus tard, l'animation de l'idole se calera sur les mêmes phases (événement 'rep:phase'). */
const FAM={'Pompe':['E','Pousse','Descends'],'Développé allongé':['E','Pousse','Descends'],'Dips':['E','Pousse','Descends'],
 'Développé au-dessus de la tête':['E','Pousse','Descends'],'Poussée assise (machine)':['C','Pousse','Reviens'],'Poussée debout (câble, élastique)':['C','Pousse','Reviens'],
 'Squat':['E','Monte','Descends'],'Fente':['E','Monte','Descends'],'Charnière de hanche':['E','Remonte','Descends'],'Jambes en machine':['E','Pousse','Plie'],
 'Élévations':['C','Monte','Descends'],'Traction':['C','Tire','Descends'],'Rowing':['C','Tire','Relâche'],'Tirage debout près du corps':['C','Tire','Relâche'],
 'Curl':['C','Monte','Descends'],'Extension triceps':['C','Tends','Reviens'],'Bras tendus':['C','Tire','Reviens'],'Pont':['C','Monte','Descends'],
 'Mollets':['C','Monte','Descends'],'Abdos allongés':['C','Enroule','Reviens'],'Gainage':['C','Contracte','Relâche'],'Rotation':['C','Tourne','Reviens'],
 'Quatre pattes':['C','Tends','Reviens'],'Jambes sur le côté':['C','Monte','Descends'],'Allongé sur le ventre':['C','Monte','Descends'],'Poignets':['C','Monte','Descends'],
 'Suspension':['C','Tire','Relâche'],'Repos (cou)':['C','Contracte','Relâche'],'Mobilité':['C','Va','Reviens'],'Explosifs':['E','Explose','Prépare'],'Cardio et sauts':['C','Saute','Reçois']};
// [retour, pause en bas, effort, pause en haut] en secondes
const VIT={lent:{nom:'Lent',e:3,pb:1,c:3,ph:0},controle:{nom:'Contrôlé',e:2,pb:0,c:1,ph:.5},explosif:{nom:'Explosif',e:1.2,pb:0,c:.6,ph:.2}};
function tempoDefaut(e){const f=e.famille||'';return f==='Explosifs'||f==='Cardio et sauts'?'explosif':f==='Mobilité'||f==='Repos (cou)'?'lent':'controle'}
function phasesOf(e,vit){const[o,wc,we]=FAM[e.famille]||['E','Pousse','Descends'],V=VIT[vit]||VIT.controle;
 const C={w:wc,d:V.c,k:'c'},E={w:we,d:V.e,k:'e'},H=V.ph?{w:'Tiens',d:V.ph,k:'h'}:null,B=V.pb?{w:'Tiens',d:V.pb,k:'b'}:null;
 // 'E' : départ en haut → descente, pause en bas, effort, pause en haut. 'C' : départ en bas → effort, pause en haut, retour, pause en bas.
 return(o==='E'?[E,B,C,H]:[C,H,E,B]).filter(Boolean).map(p=>({...p,d:Math.max(.3,p.d)}))}
function tempoTxt(e,vit){const V=VIT[vit]||VIT.controle,[o,wc,we]=FAM[e.famille]||['E','Pousse','Descends'],f=x=>String(x).replace('.',',')+' s',E=`${we} ${f(V.e)}`,C=`${wc} ${f(V.c)}`;return(o==='E'?[E,C]:[C,E]).join(' · ')}
const voix={ok:typeof speechSynthesis!=='undefined',v:null};
function dire(t){if(!voix.ok||S.profil.voix===false)return;try{if(!voix.v){const vs=speechSynthesis.getVoices();voix.v=vs.find(x=>/^fr/i.test(x.lang))||null}
 speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';if(voix.v)u.voice=voix.v;u.rate=1.25;speechSynthesis.speak(u)}catch(e){}}
function ton(f,dur=.12,vol=.35){try{actx=actx||new(window.AudioContext||window.webkitAudioContext)();actx.resume();const o=actx.createOscillator(),g=actx.createGain(),t=actx.currentTime;o.frequency.value=f;o.connect(g);g.connect(actx.destination);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.start(t);o.stop(t+dur+.02)}catch(e){}}
function vib(ms){try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}}
function guided(i){unlockAudio();const A=S.active,it=curItem(),e=EXI[it.ex],s=it.sets[i];
 const vit=it.tempo||tempoDefaut(e),ph=phasesOf(e,vit),cyc=ph.reduce((a,p)=>a+p.d,0),cible=Math.max(1,+s.reps||10);
 const o=document.createElement('div');o.className='over guide';o.id='guide';
 o.innerHTML=`<div class="lbl">${esc(e.nom)} · série ${i+1} · ${esc(VIT[vit].nom.toLowerCase())}</div>
 <div class="gstage"><div class="gtrack"><div class="gdot" id="gdot"></div></div><div class="gmid"><div class="gword" id="gw">Prêt</div><div class="gcount"><b id="gn">0</b><span>/ ${cible}</span></div></div></div>
 <div class="small gnote">Ici, ton idole fera le mouvement avec toi, au même rythme.</div>
 <button class="btn p" id="gstop" style="min-width:230px">Je m'arrête</button>
 <div class="row"><button class="btn sm ghost" id="gvoix">${S.profil.voix===false?'Voix coupée':'Voix active'}</button><button class="btn sm ghost" id="gcancel">Annuler la série</button></div>`;
 document.body.appendChild(o);
 const dot=o.querySelector('#gdot'),gw=o.querySelector('#gw'),gn=o.querySelector('#gn');
 // départ : en haut si on commence par la descente, en bas sinon
 const start=(FAM[e.famille]||['E'])[0]==='E'?0:1;
 let t0=performance.now()+3000,raf=0,lastKey='',reps=0,fini=false,cd=3;
 dire('3');ton(660);vib(60);gw.textContent='3';dot.style.top=(start*100)+'%';
 const loop=now=>{if(fini)return;
  if(now<t0){const c=Math.ceil((t0-now)/1000);if(c!==cd){cd=c;gw.textContent=String(c);dire(String(c));ton(660);vib(60)}raf=requestAnimationFrame(loop);return}
  const el=(now-t0)/1000,n=Math.floor(el/cyc);
  if(n>=cible){reps=cible;return stop(true)}
  if(n>reps){reps=n;gn.textContent=reps;
   if(reps===cible-1&&cible>2)dire('Dernière !')}
  let r=el-n*cyc,j=0;while(j<ph.length-1&&r>=ph[j].d){r-=ph[j].d;j++}
  const p=ph[j],f=Math.min(1,r/p.d),ease=f<.5?2*f*f:1-((-2*f+2)**2)/2;
  // position du repère : 0 = haut, 1 = bas
  let y;if(p.k==='e')y=start===0?ease:1-ease;else if(p.k==='c')y=start===0?1-ease:ease;else y=p.k==='b'?(start===0?1:0):(start===0?0:1);
  dot.style.top=(y*100)+'%';
  const key=n+':'+j;if(key!==lastKey){lastKey=key;gw.textContent=p.w;o.dataset.k=p.k;hooks.emit('rep:phase',{exo:e.id,rep:n+1,phase:p.k,duree:p.d});
   if(p.k==='c'){ton(990,.1);vib(40)}else if(p.k==='e'){ton(520,.1)}
   // la voix : les mots pendant les 2 premières répétitions, ensuite le compte au début de chaque répétition
   if(j===0){if(n<2)dire(p.w);else dire(String(n))}else if(n<2&&p.k!=='h'&&p.k!=='b')dire(p.w)}
  raf=requestAnimationFrame(loop)};
 raf=requestAnimationFrame(loop);
 const close=()=>{fini=true;cancelAnimationFrame(raf);o.remove();try{speechSynthesis.cancel()}catch(e){}};
 function stop(auto){if(fini)return;close();
  if(!reps){toast('Aucune répétition complète : série non validée');return}
  s.reps=String(reps);s.guide=vit;dire(auto?'Bravo, série terminée':reps+' répétitions');bip(2);validate(i)}
 o.querySelector('#gstop').onclick=()=>stop(false);
 o.querySelector('#gcancel').onclick=close;
 o.querySelector('#gvoix').onclick=ev=>{S.profil.voix=S.profil.voix===false;save('profil');ev.target.textContent=S.profil.voix===false?'Voix coupée':'Voix active';if(S.profil.voix===false)try{speechSynthesis.cancel()}catch(e){}}}
function startRun(nom,items,modeleId){if(S.active){confirmBox('Une séance est déjà en cours. La remplacer ? Ses séries non terminées seront perdues.','Remplacer',()=>{S.active=null;startRun(nom,items,modeleId)});return}
 unlockAudio();S.active={id:uid(),nom,modeleId:modeleId||null,debut:Date.now(),cur:0,items:items.map(it=>({ex:it.ex,rest:it.rest,tempo:it.tempo,sets:it.sets.map(s=>({...s,done:false,guide:undefined}))})),restEnd:null,restTot:0,work:null,infos:false};
 save('active');wakeOn();go('run','train')}
function curItem(){return S.active.items[S.active.cur]}
function vRun(){const A=S.active;if(!A)return go('home');const it=curItem(),e=EXI[it.ex],k=S.profil.corps,v=bestView(e),t=e.mode==='temps';
 const last=lastSets(e.id),best=bestBefore(e.id,Date.now()+1);
 const dots=A.items.map((x,i)=>`<i class="${i===A.cur?'c':x.sets.every(s=>s.done)?'d':''}"></i>`).join('');
 const allDone=it.sets.every(s=>s.done);
 app.innerHTML=`<div class="runhd"><div><div class="small">${esc(A.nom)}</div><div class="clock" id="clk">${fmtT((Date.now()-A.debut)/1000)}</div></div><button class="btn sm ghost" id="fin">Terminer</button></div>
 <div class="dots">${dots}</div>
 <div class="runtop"><div class="ame" id="rAme">${ameSVG(k,v,lightsFor(e,v))}</div><div><div class="small">Exercice ${A.cur+1} sur ${A.items.length}</div><h1 style="font-size:22px">${esc(e.nom)}</h1>
 <div class="small">${esc(e.muscles)}</div>${best?`<div class="small" style="margin-top:4px">Ton record : <span class="rec">${best.u==='1RM'?nf(best.v)+' kg (1RM estimé)':best.u==='s'?best.v+' s':best.v+' reps'}</span></div>`:''}
 <button class="btn sm ghost" id="tinf" style="margin-top:8px">${A.infos?'Masquer':'Voir'} les consignes</button></div></div>
 ${A.infos?`<div class="infos">${e.lignes.map(([a,b])=>`<p><b>${esc(a)} :</b> ${esc(b)}</p>`).join('')}</div>`:''}
 ${!t&&!allDone?(()=>{const vit=it.tempo||tempoDefaut(e),j=it.sets.findIndex(x=>!x.done);return`<div class="gbox"><div class="row" style="gap:6px;flex-wrap:wrap"><span class="small" style="margin-right:4px">Rythme</span>${Object.entries(VIT).map(([kk,V])=>`<button class="chip${vit===kk?' on':''}" data-tp="${kk}" style="min-height:34px;padding:0 12px">${V.nom}</button>`).join('')}<span class="small">${tempoTxt(e,vit)}</span></div>
 <button class="btn p w" id="ggo" style="margin-top:10px">▶ Série ${j+1} guidée · ${esc(it.sets[j].reps||'')} reps</button><div class="small" style="margin-top:6px">L'app te donne le rythme et compte avec toi (+20 % d'XP). Tu peux aussi valider à la main avec ✓.</div></div>`})():''}
 <table class="sets"><thead><tr><th>#</th><th>Dernière fois</th><th>${t?'Secondes':'Reps'}</th>${!t?'<th>kg</th>':''}<th></th></tr></thead><tbody>
 ${it.sets.map((s,i)=>{const l=last&&last[i];const prev=l?(t?l.sec+' s':(l.reps+(+l.kg?' × '+nf(l.kg):''))):'—';
  return`<tr class="${s.done?'done':''}"><td>${i+1}${s.done&&s.guide?'<div class="gtag">guidé</div>':''}</td><td class="prev">${prev}</td>
  <td><input inputmode="numeric" pattern="[0-9]*" data-f="${t?'sec':'reps'}" data-n="${i}" value="${esc(t?s.sec:s.reps)}" aria-label="${t?'Secondes':'Répétitions'} série ${i+1}"></td>
  ${!t?`<td><input inputmode="decimal" data-f="kg" data-n="${i}" value="${esc(s.kg)}" placeholder="${e.charge?'kg':'PDC'}" aria-label="Charge série ${i+1}"></td>`:''}
  <td><button class="ok" data-ok="${i}" aria-label="${s.done?'Annuler la validation':'Valider'} la série ${i+1}">${t&&!s.done?'▶':'✓'}</button></td></tr>`}).join('')}</tbody></table>
 <div class="row" style="margin-top:6px"><button class="btn sm ghost" id="adds">+ Série</button>${it.sets.length>1?`<button class="btn sm ghost" id="rms">− Série</button>`:''}<div class="grow"></div><span class="small">Repos ${it.rest} s</span></div>
 <div class="row" style="margin-top:14px"><button class="btn ghost" id="prev" ${A.cur?'':'disabled'} aria-label="Exercice précédent">←</button><button class="btn ${allDone?'p':''} grow" id="next">${A.cur<A.items.length-1?'Exercice suivant →':'Finir la séance'}</button></div>
 <div class="note">Famille « ${esc(e.famille||'—')} » : l'animation de ton âme pour ce mouvement arrivera avec les images. PDC = poids du corps (laisse vide).</div>`;
 render.tick=setInterval(()=>{const c=$('#clk');if(c)c.textContent=fmtT((Date.now()-A.debut)/1000)},1000);
 labels(k).then(()=>{const a=$('#rAme');if(a&&screen==='run')a.innerHTML=ameSVG(k,v,lightsFor(e,v))});
 app.querySelectorAll('input[data-f]').forEach(inp=>inp.onchange=()=>{const s=it.sets[+inp.dataset.n];s[inp.dataset.f]=inp.value.replace(',','.').replace(/[^0-9.]/g,'');save('active')});
 app.querySelectorAll('[data-ok]').forEach(b=>b.onclick=()=>{unlockAudio();const i=+b.dataset.ok,s=it.sets[i];
  app.querySelectorAll(`input[data-n="${i}"]`).forEach(inp=>s[inp.dataset.f]=inp.value.replace(',','.').replace(/[^0-9.]/g,''));
  if(s.done){s.done=false;s.guide=undefined;save('active');return vRun()}
  if(t){return workTimer(i)}
  if(!(+s.reps>0)){toast('Indique le nombre de répétitions');return}
  validate(i)});
 $('#adds').onclick=()=>{it.sets.push({...it.sets[it.sets.length-1],done:false});save('active');vRun()};
 $('#rms')&&($('#rms').onclick=()=>{const j=it.sets.map(s=>s.done).lastIndexOf(false);if(it.sets.length>1){it.sets.splice(j>=0?j:it.sets.length-1,1);save('active');vRun()}});
 $('#tinf').onclick=()=>{A.infos=!A.infos;save('active');vRun()};
 app.querySelectorAll('[data-tp]').forEach(b=>b.onclick=()=>{it.tempo=b.dataset.tp;save('active');vRun()});
 $('#ggo')&&($('#ggo').onclick=()=>{const j=it.sets.findIndex(x=>!x.done);if(j<0)return;app.querySelectorAll(`input[data-n="${j}"]`).forEach(inp=>it.sets[j][inp.dataset.f]=inp.value.replace(',','.').replace(/[^0-9.]/g,''));guided(j)});
 $('#prev').onclick=()=>{if(A.cur>0){A.cur--;save('active');vRun()}};
 $('#next').onclick=()=>{if(A.cur<A.items.length-1){A.cur++;save('active');vRun();window.scrollTo(0,0)}else askFinish()};
 $('#fin').onclick=askFinish;
 if(A.restEnd&&A.restEnd>Date.now())restOverlay();else if(A.restEnd){A.restEnd=null;save('active')}}
function validate(i){const A=S.active,it=curItem(),s=it.sets[i];s.done=true;s.ts=Date.now();hooks.emit('serie:validee',{seance:A,exo:it.ex,serie:s});
 const moreHere=it.sets.some(x=>!x.done),last=!moreHere&&A.cur===A.items.length-1;
 if(!moreHere&&!last){A.cur++}
 if(last){save('active');vRun();return askFinish(true)}
 A.restEnd=Date.now()+it.rest*1000;A.restTot=it.rest;save('active');vRun()}
function nextLabel(){const A=S.active,it=curItem(),e=EXI[it.ex],j=it.sets.findIndex(s=>!s.done);if(j<0)return'';const s=it.sets[j];
 return`${esc(e.nom)} · série ${j+1} : ${e.mode==='temps'?s.sec+' s':s.reps+' reps'+(+s.kg?' × '+nf(s.kg)+' kg':'')}`}
function restOverlay(){const A=S.active;const o=document.createElement('div');o.className='over';o.id='rest';const C=2*Math.PI*46;
 o.innerHTML=`<div class="lbl">Repos</div><div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="#2b2140" stroke-width="6"/><circle id="arc" cx="50" cy="50" r="46" fill="none" stroke="#a855f7" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg><div class="n" id="rn">0:00</div></div>
 <div class="lbl">Ensuite : ${nextLabel()}</div><div class="row"><button class="btn" id="m15">− 15 s</button><button class="btn" id="p15">+ 15 s</button></div><button class="btn p" id="skip" style="min-width:200px">Passer le repos</button>`;
 document.body.appendChild(o);let rang=false;
 const stop=()=>{clearInterval(tk);o.remove();A.restEnd=null;save('active')};
 const tick=()=>{const left=(A.restEnd-Date.now())/1000;$('#rn').textContent=fmtT(Math.ceil(left));$('#arc').setAttribute('stroke-dashoffset',String(C*(1-Math.max(0,left)/Math.max(1,A.restTot))));
  if(left<=0&&!rang){rang=true;bip(3);setTimeout(stop,600)}};
 const tk=setInterval(tick,250);tick();
 o.querySelector('#m15').onclick=()=>{A.restEnd-=15000;save('active');tick()};
 o.querySelector('#p15').onclick=()=>{A.restEnd+=15000;A.restTot+=15;save('active');tick()};
 o.querySelector('#skip').onclick=stop}
function workTimer(i){const it=curItem(),s=it.sets[i],tot=Math.max(1,+s.sec||30),t0=Date.now();const o=document.createElement('div');o.className='over';const C=2*Math.PI*46;
 o.innerHTML=`<div class="lbl">${esc(EXI[it.ex].nom)} · série ${i+1}</div><div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="#2b2140" stroke-width="6"/><circle id="arc" cx="50" cy="50" r="46" fill="none" stroke="#5be3a1" stroke-width="6" stroke-linecap="round" stroke-dasharray="${C}"/></svg><div class="n" id="rn"></div></div>
 <div class="lbl">Objectif : ${tot} s</div><button class="btn p" id="stop" style="min-width:220px">J'ai fini</button><button class="btn ghost" id="cancel">Annuler</button>`;
 document.body.appendChild(o);let rang=false;
 const tick=()=>{const el=(Date.now()-t0)/1000,left=tot-el;$('#rn').textContent=left>0?fmtT(Math.ceil(left)):'+'+fmtT(-left);$('#arc').setAttribute('stroke-dashoffset',String(C*Math.min(1,el/tot)));if(left<=0&&!rang){rang=true;bip(2)}};
 const tk=setInterval(tick,250);tick();
 o.querySelector('#stop').onclick=()=>{clearInterval(tk);o.remove();s.sec=String(Math.max(1,Math.round((Date.now()-t0)/1000)));validate(i)};
 o.querySelector('#cancel').onclick=()=>{clearInterval(tk);o.remove()}}
function askFinish(auto){const A=S.active,n=A.items.reduce((a,it)=>a+it.sets.filter(s=>s.done).length,0),left=A.items.reduce((a,it)=>a+it.sets.filter(s=>!s.done).length,0);
 if(!n){confirmBox('Aucune série validée. Abandonner la séance ?','Abandonner',()=>{S.active=null;save('active');wakeOff();go('home')});return}
 if(auto&&!left){modal(`<h3>Dernière série validée 💪</h3><p class="small">Tu peux terminer, ou ajouter une série si tu as encore de l'énergie.</p><div class="row" style="margin-top:16px"><button class="btn ghost grow" id="plus1">+ Une série</button><button class="btn p grow" id="yes">Terminer</button></div>`,(m,c)=>{m.querySelector('#yes').onclick=()=>{c();finish()};m.querySelector('#plus1').onclick=()=>{c();const it=curItem();it.sets.push({...it.sets[it.sets.length-1],done:false,ts:undefined});save('active');vRun()}});return}
 if(!left)return confirmBox('Terminer la séance ?','Terminer',finish);
 modal(`<h3>Terminer maintenant ?</h3><p class="small">${left} série${left>1?'s':''} pas encore validée${left>1?'s':''}. Si tu les as faites sans l'app, déclare-les : elles comptent comme des séries libres.</p><div style="display:grid;gap:10px;margin-top:16px"><button class="btn p" id="decl">J'ai tout fait, valider le reste</button><button class="btn" id="yes">Terminer sans elles</button><button class="btn ghost" data-close>Continuer la séance</button></div>`,(m,c)=>{
  m.querySelector('#yes').onclick=()=>{c();finish()};
  m.querySelector('#decl').onclick=()=>{c();const now=Date.now();A.items.forEach(it=>it.sets.forEach(x=>{if(!x.done){x.done=true;x.ts=now;x.declare=true}}));save('active');finish()}})}
function finish(){const A=S.active;const fin=Date.now();let xp=0,nb=0,vol=0,bonusG=0;const xpM={},records=[],det=[];
 for(const it of A.items){const e=EXI[it.ex];const d=it.sets.filter(s=>s.done);if(!d.length)continue;const z=zonesOf(e);
  for(const s of d){let g=Math.round(XP.serie*XP.tier[e.tier||1]);if(s.guide){const b=Math.round(g*(XP.guide-1));bonusG+=b;g+=b}xp+=g;nb++;if(+s.kg>0&&+s.reps>0)vol+=s.kg*s.reps;for(const[m,w]of Object.entries(z))xpM[m]=(xpM[m]||0)+g*w}
  const b=bestBefore(e.id,A.debut);let top=null;for(const s of d){const p=perf(e,s);if(!top||(p.u===top.u&&p.v>top.v)||(p.u==='1RM'&&top.u!=='1RM'))top=p}
  if(b&&top&&top.u===b.u&&top.v>b.v+1e-9){records.push({ex:e.id,v:top.v,u:top.u,avant:b.v});xp+=XP.record}}
 det.push(['Séries validées',xp]);
 if(bonusG)det.push(['Bonus mode guidé (+20 %)',bonusG]);
 if(records.length)det.push(['Records battus',records.length*XP.record]);
 if(nb>=3){xp+=XP.fin;det.push(['Séance terminée',XP.fin])}
 const jours=new Set(S.seances.filter(s=>s.fin>=fin-7*864e5).map(s=>day(s.debut)));jours.add(day(A.debut));const reg=Math.min(7,jours.size)*XP.jour;xp+=reg;det.push([`Régularité (${jours.size} jour${jours.size>1?'s':''} actif${jours.size>1?'s':''} sur 7)`,reg]);
 det[0][1]=nb?Math.round(det[0][1]-records.length*XP.record-bonusG):0;
 const se={id:A.id,nom:A.nom,modeleId:A.modeleId,debut:A.debut,fin,items:A.items.map(it=>({ex:it.ex,rest:it.rest,sets:it.sets})),xp:Math.round(xp),xpDetail:det,xpMuscles:Object.fromEntries(Object.entries(xpM).map(([k,v])=>[k,Math.round(v)])),records,nbSeries:nb,volume:Math.round(vol)};
 S.seances.push(se);S.active=null;save('seances');save('active');wakeOff();hooks.emit('seance:terminee',se);ui.last=se.id;go('resume','train')}
function vResume(){const s=S.seances.find(x=>x.id===ui.last)||S.seances[S.seances.length-1];if(!s)return go('home');const k=S.profil.corps;
 const zm=Object.entries(s.xpMuscles).filter(([m])=>ORDER.includes(m)),mx=Math.max(1,...zm.map(([,v])=>v));
 const L=v=>zm.filter(([m])=>zonesView(k,v).includes(m)).map(([m,x])=>({z:m,op:Math.max(.25,x/mx),pulse:x/mx>.5}));
 const{n}=niveau();
 app.innerHTML=topbar()+`<h1>Séance terminée</h1><div class="sub">${esc(s.nom)} · ${fmtD(s.debut)}</div>
 <div class="grid2" style="margin-top:12px"><div class="ame" style="height:260px" id="sf">${ameSVG(k,'front',L('front'))}</div><div class="ame" style="height:260px" id="sb">${ameSVG(k,'back',L('back'))}</div></div>
 <div class="grid3" style="margin-top:10px"><div class="kpi"><b>${fmtT((s.fin-s.debut)/1000)}</b><span>durée</span></div><div class="kpi"><b>${s.nbSeries}</b><span>séries</span></div><div class="kpi"><b>${nf(s.volume)}</b><span>kg soulevés</span></div></div>
 <div class="card" style="margin-top:12px"><div class="row"><h3 class="grow">XP gagnée</h3><b style="font-size:24px;color:var(--v2)">+${s.xp}</b></div>${s.xpDetail.map(([a,b])=>`<div class="row small" style="justify-content:space-between;margin-top:4px"><span>${esc(a)}</span><span>+${b}</span></div>`).join('')}<div class="small" style="margin-top:8px">Niveau ${n}. Barème provisoire, à calibrer.</div></div>
 ${s.records.length?`<div class="card"><h3>Records battus</h3>${s.records.map(r=>`<div class="small" style="margin-top:4px"><span class="rec">${esc(EXI[r.ex].nom)}</span> : ${r.u==='1RM'?nf(r.v)+' kg de 1RM estimé (avant '+nf(r.avant)+')':r.u==='s'?r.v+' s (avant '+r.avant+')':r.v+' reps (avant '+r.avant+')'}</div>`).join('')}</div>`:''}
 <div class="card"><h3>Muscles travaillés</h3><div class="bars" style="margin-top:8px">${Object.entries(s.xpMuscles).sort((a,b)=>b[1]-a[1]).map(([m,x])=>`<div class="bar2"><span>${ZL[m]||m}</span><div class="tr"><i style="width:${Math.round(x/Math.max(...Object.values(s.xpMuscles))*100)}%"></i></div><span class="v">${x}</span></div>`).join('')}</div></div>
 <div class="note">Ton âme évoluera au bilan de la semaine, avec le moteur du corps (en préparation).</div>
 ${s.modeleId?'':`<button class="btn w" id="savem" style="margin-top:12px">Enregistrer comme modèle</button>`}<button class="btn p w" id="home" style="margin-top:10px">Retour à l'accueil</button>`;
 labels(k).then(()=>{if(screen!=='resume')return;$('#sf').innerHTML=ameSVG(k,'front',L('front'));$('#sb').innerHTML=ameSVG(k,'back',L('back'))});
 $('#home').onclick=()=>go('home');
 $('#savem')&&($('#savem').onclick=()=>{const m={id:uid(),nom:s.nom,items:s.items.map(it=>({ex:it.ex,rest:it.rest,sets:it.sets.filter(x=>x.done).map(x=>EXI[it.ex].mode==='temps'?{sec:x.sec}:{reps:x.reps,kg:x.kg})})).filter(it=>it.sets.length)};S.modeles.push(m);s.modeleId=m.id;save('modeles');save('seances');toast('Modèle enregistré');vResume()})}

/* ---------- autres onglets ---------- */
function vAme(){
 app.innerHTML=topbar()+`<h1>Mon âme</h1><div class="sub">Règle ton corps puis touche « Valider mon âme ». Il évoluera avec tes séances.</div>
 <iframe id="crea" class="crea" src="createur.html" title="Créateur d'âme"></iframe>
 <h2>Données</h2><div class="small">Tes séances restent sur cet appareil (${S.seances.length} séance${S.seances.length>1?'s':''}, ${S.modeles.length} modèle${S.modeles.length>1?'s':''}). Les comptes et la sauvegarde en ligne arrivent avec le serveur.</div>
 <button class="btn ghost w" id="exp" style="margin-top:10px">Copier une sauvegarde de mes données</button>
 <button class="btn ghost w" id="intro" style="margin-top:10px">Revoir l'intro et refaire le bilan d'éveil</button>
 <div class="small" style="margin-top:14px;text-align:center;opacity:.7">Version ${APPV}</div>`;
 $('#intro').onclick=()=>onboarding();
 $('#exp').onclick=async()=>{try{await navigator.clipboard.writeText(JSON.stringify({profil:S.profil,modeles:S.modeles,seances:S.seances}));toast('Sauvegarde copiée')}catch(e){toast('Copie refusée par le navigateur')}}}
function ameInit(){const k=S.profil.corps,sx=k.startsWith('fille_')?'f':'g',nm=k.replace(/^(garcon|fille)_/,'');
 if(S.profil.ame)return S.profil.ame;const L=sx==='g'?['tres_mince','mince','moyen','enrobe','forte','tres_fort','obesite']:['tres_mince','mince','moyenne','enrobee','forte','tres_forte','obesite'],c=L.indexOf(nm);
 return{s:sx,cran:c>=0?c:2,morph:c>=0?null:nm,h:0,v:{}}}
window.addEventListener('message',e=>{if(e.origin!==location.origin)return;const d=e.data||{},f=$('#crea');if(!f||e.source!==f.contentWindow)return;
 if(d.type==='quest-ready')f.contentWindow.postMessage({type:'quest-init',ame:ameInit()},location.origin);
 if(d.type==='quest-ame'&&BODIES[d.corps]){S.profil.corps=d.corps;S.profil.ame=d.ame;save('profil');labels(d.corps);hooks.emit('ame:changee',{corps:d.corps,ame:d.ame});toast('Âme enregistrée : '+BODIES[d.corps].nom)}});
function vCourse(){app.innerHTML=topbar()+`<h1>Course</h1><div class="card" style="margin-top:12px"><h3>Bientôt dans l'app</h3><p class="small" style="margin-top:6px">La course sur carte Google en perspective, avec ton âme qui suit ton trajet GPS, est prototypée dans la maquette. Elle sera branchée ici à l'étape 4.4 (il faut le compte Google Cloud).</p></div>`}
function vQuete(){const z=semaine(),low=ORDER.filter(m=>(z[m]||0)<10).slice(0,3);
 app.innerHTML=topbar()+`<h1>Quête</h1><div class="card" style="margin-top:12px"><h3>Les quêtes arrivent</h3><p class="small" style="margin-top:6px">Le générateur de quêtes du jour, de la semaine et du mois est en conception. Il lira tes séances enregistrées ici.</p></div>
 <div class="card"><h3>En attendant, cette semaine</h3><p class="small" style="margin-top:6px">${low.length?'Muscles encore sous 10 séries : '+low.map(m=>ZL[m]).join(', ')+'.':'Tous tes muscles ont au moins 10 séries cette semaine.'}</p></div>`}

/* ---------- PREMIER LANCEMENT : reflet → naissance de l'âme → fille/garçon → bilan d'éveil (repris de la maquette V1) ---------- */
const QS=[['Qu\'est-ce qui t\'amène ici ?',['Devenir plus fort','Me remettre en forme','Courir plus loin','Me sentir bien dans mon corps']],
 ['Tu te donnes combien de temps ?',['3 mois','6 mois','Un an','Pas de limite']],
 ['Combien d\'heures par semaine ?',['Moins de 2 h','2 à 4 h','Plus de 4 h']],
 ['Tu as déjà essayé ?',['Jamais vraiment','Oui, puis j\'ai lâché','Je m\'entraîne déjà']],
 ['Être en forme, pour toi, c\'est…',['Être fort','Tenir longtemps','Avoir de l\'énergie','Me plaire dans le miroir']],
 ['Avec quel matériel ?',['Rien, juste moi','Quelques haltères','Une salle de sport']]];
const CRAN={garcon:['tres_mince','mince','moyen','enrobe','forte','tres_fort','obesite'],fille:['tres_mince','mince','moyenne','enrobee','forte','tres_forte','obesite']};
function cranIMC(b){return b<17?0:b<18.5?1:b<25?2:b<30?3:b<35?4:b<40?5:6}
function minuit(t=Date.now()){const d=new Date(t);d.setHours(24,0,0,0);return d.getTime()}
// séance proposée pour la quête d'éveil : 3 à 4 exercices adaptés à l'objectif, au matériel et au niveau
function seanceProposee(p){const zones=[['pectoraux','dos','epaules'],['quadriceps','pectoraux','dos','abdos'],['quadriceps','fessiers','mollets','abdos'],['quadriceps','pectoraux','dos','abdos']][p.rep[0]||0];
 const eq=[['aucun'],['aucun','halt'],null][p.rep[5]??0],deb=(p.rep[3]??0)<2,pris=new Set();
 const items=zones.map(z=>{const L=EX.filter(e=>e.zones&&e.zones[z]&&e.zones[z][0]==='p'&&!pris.has(e.id)&&e.mode==='reps'&&(!eq||e.eq.some(t=>eq.includes(t)))&&(!deb||e.diff==='Débutant'))
  .sort((a,b)=>(b.tier||0)-(a.tier||0));const e=L[0];if(!e)return null;pris.add(e.id);const d=defaults(e);d.sets=d.sets.map(s=>({...s,reps:deb?8:10}));return d}).filter(Boolean);
 return{nom:'Quête d\'éveil · '+['Force haut du corps','Corps entier','Jambes et gainage','Corps entier'][p.rep[0]||0],items}}
function onboarding(){const ob=document.createElement('div');ob.id='ob';document.body.appendChild(ob);document.body.classList.add('obon');
 const P={sexe:S.profil.corps.startsWith('fille')?'fille':'garcon',rep:[],age:28,poids:75,taille:175,ville:S.profil.ville||''};
 const fin=()=>{ob.remove();document.body.classList.remove('obon');tab='accueil';screen='home';render();labels(S.profil.corps)};
 function reflet(){ob.innerHTML=`<div class="obs rf" id="rf"><div class="rfbg" style="background-image:url(intro/reflet.jpg)"></div><div class="htw"></div><div class="vign"></div>
  <div class="rfr"></div><div class="rfr" style="animation-delay:1.3s"></div><div class="rfdot"></div>
  <div class="rft"><p class="t1">C'est toi.</p><p class="t2">TOUCHE TON REFLET</p></div></div>`;
  ob.querySelector('#rf').onclick=()=>{unlockAudio();naissance()}}
 function naissance(){ob.innerHTML=`<div class="obs"><video class="vid" id="vd" src="intro/naissance.mp4" poster="intro/reflet.jpg" autoplay muted playsinline></video>
  <div class="bsh" id="bsh"></div><div class="bbox" id="bbox"><p class="kick">TON ÂME</p><h1 class="ttl glow">A PRIS FORME</h1><p class="sub2">Elle vient de toi. Donne-lui ton visage.</p><button class="cut cta" id="fac">FAÇONNER MON ÂME ›</button></div></div>`;
  const v=ob.querySelector('#vd'),show=()=>{ob.querySelector('#bsh').classList.add('in');ob.querySelector('#bbox').classList.add('in')};
  const t=setTimeout(show,9600);v.addEventListener('ended',show);v.addEventListener('error',()=>{clearTimeout(t);show()});v.play&&v.play().catch(()=>{});
  ob.querySelector('#fac').onclick=()=>{clearTimeout(t);cust()}}
 function cust(){ob.innerHTML=`<div class="obs"><div class="cbg" style="background-image:url(intro/naissance.jpg)"></div><div class="htw"></div><div class="haura"></div>
  <div class="ctop"><p class="kick">PERSONNALISATION</p><h1 class="ttl">FAÇONNE TON ÂME</h1></div>
  <div class="csoul"><img class="hsoul" id="sg" src="intro/ame_g_3q.webp" alt="Âme garçon"><img class="hsoul" id="sf" src="intro/ame_f.webp" alt="Âme fille"></div>
  <div class="cpan"><div class="ctabs">${['ÂME','CORPS','CHEVEUX','YEUX','STYLE','TENUE'].map((n,i)=>`<span class="${i?'':'on'}">${n}</span>`).join('')}</div>
  <p class="cq">Ton âme est-elle une fille ou un garçon ?</p><div class="crow"><button class="cut sx" data-sx="garcon">Garçon</button><button class="cut sx" data-sx="fille">Fille</button></div>
  <p class="cnote">Ton corps sera calculé au bilan, puis réglable dans « Mon âme ». Cheveux, yeux, style et tenues : à venir.</p>
  <button class="cut cta hshine" id="evl">ÉVEILLER MON ÂME ›</button></div></div>`;
  const upd=()=>{ob.querySelectorAll('.sx').forEach(b=>b.classList.toggle('on',b.dataset.sx===P.sexe));ob.querySelector('#sg').style.opacity=P.sexe==='garcon'?1:0;ob.querySelector('#sf').style.opacity=P.sexe==='fille'?1:0};
  ob.querySelectorAll('.sx').forEach(b=>b.onclick=()=>{P.sexe=b.dataset.sx;upd()});upd();
  ob.querySelector('#evl').onclick=()=>bilan(0)}
 function sysWin(step,inner){return`<div class="obs"><div class="cbg hbg" style="background-image:url(intro/ciel.jpg);filter:brightness(.55)"></div><div class="htw"></div>
  <img class="hsoul bsoul" src="intro/${P.sexe==='fille'?'ame_f':'ame_g_3q'}.webp" alt=""><div class="bgr"></div>
  <div class="hwin sys"><div class="shd"><span>[!] SYSTÈME</span><span>${step<8?'ÉTAPE '+(step+1)+' / 8':'COMPLET'}</span></div>
  <div class="sbar">${[0,1,2,3,4,5,6,7].map(i=>`<i class="${i<step?'d':i===step?'c':''}"></i>`).join('')}</div>${inner}</div></div>`}
 function bilan(n){if(n<6){const[q,a]=QS[n];ob.innerHTML=sysWin(n,`<p class="sk">BILAN D'ÉVEIL</p><h2 class="sh2">${esc(q)}</h2><div class="sans">${a.map((t,i)=>`<button class="bans" data-i="${i}" style="animation-delay:${.15+i*.08}s"><b>▸</b>${esc(t)}</button>`).join('')}</div>${n?'<button class="sback" id="bk">‹ Question précédente</button>':''}`);
   ob.querySelectorAll('.bans').forEach(b=>b.onclick=()=>{P.rep[n]=+b.dataset.i;bilan(n+1)});const bk=ob.querySelector('#bk');if(bk)bk.onclick=()=>bilan(n-1);return}
  if(n===6){const F=[['Âge','age',' ans',1,10,99],['Poids','poids',' kg',1,30,250],['Taille','taille',' cm',1,120,230]];
   ob.innerHTML=sysWin(6,`<p class="sk">CALIBRAGE DU CORPS</p><h2 class="sh2">Tes mesures réelles</h2><p class="sp">Elles servent à choisir ton corps de départ, tes besoins en protéines et, plus tard, ta force relative et ton classement.</p>
   ${F.map(([l,k,u])=>`<div class="bln"><span>${l}</span><span class="stp"><button class="bst" data-k="${k}" data-d="-1" aria-label="Moins">−</button><input class="bnum" inputmode="numeric" data-k="${k}" value="${P[k]}" aria-label="${l}"><small>${u.trim()}</small><button class="bst" data-k="${k}" data-d="1" aria-label="Plus">+</button></span></div>`).join('')}
   <div class="bln"><span>Ville</span><input class="bcity" id="city" value="${esc(P.ville)}" placeholder="ex. Bruxelles" aria-label="Ville"></div>
   <button class="cut cta blue hshine" id="ana">LANCER L'ANALYSE ›</button><button class="sback" id="bk">‹ Question précédente</button>`);
   const lim=k=>F.find(f=>f[1]===k);
   ob.querySelectorAll('.bst').forEach(b=>{let rep=null;const step=()=>{const[, k,, , mn,mx]=lim(b.dataset.k);P[k]=Math.max(mn,Math.min(mx,P[k]+ +b.dataset.d));ob.querySelector(`.bnum[data-k="${k}"]`).value=P[k]};
    b.onpointerdown=()=>{step();rep=setTimeout(function r(){step();rep=setTimeout(r,70)},400)};['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>clearTimeout(rep)))});
   ob.querySelectorAll('.bnum').forEach(i=>i.onchange=()=>{const[, k,, , mn,mx]=lim(i.dataset.k);const v=parseInt(i.value,10);P[k]=isNaN(v)?P[k]:Math.max(mn,Math.min(mx,v));i.value=P[k]});
   ob.querySelector('#city').oninput=e=>P.ville=e.target.value.trim();
   ob.querySelector('#bk').onclick=()=>bilan(5);ob.querySelector('#ana').onclick=()=>bilan(7);return}
  const imc=P.poids/((P.taille/100)**2),c=cranIMC(imc),corps=P.sexe+'_'+CRAN[P.sexe][c],prot=Math.round(P.poids*1.6/5)*5,R=P.rep;
  const lignes=[['Objectif',QS[0][1][R[0]]],['Échéance',['3 mois','6 mois','1 an','Sans limite'][R[1]]],['Rythme',['2 séances de 40 min','3 séances de 50 min','4 séances de 60 min'][R[2]]],
   ['Niveau',['Débutant','Reprise en douceur','Confirmé'][R[3]]],['Matériel',['Poids du corps','Haltères','Salle de sport'][R[5]]],
   ['Corps de départ',(BODIES[corps]?BODIES[corps].nom:'—')+' · IMC '+imc.toFixed(1).replace('.',',')],['Protéines / jour',prot+' g (1,6 g/kg)'],['Classement',(P.ville||'Ta ville')+' · arrive avec les comptes']];
  const sp=seanceProposee(P);
  ob.innerHTML=sysWin(8,`<p class="sk ok">ANALYSE TERMINÉE</p><h2 class="sh2">Ton plan d'éveil</h2>${lignes.map(([a,b],i)=>`<div class="bln res" style="animation-delay:${.1+i*.15}s"><span>${a}</span><b>${esc(b)}</b></div>`).join('')}
   <div class="bq bln" style="animation-delay:1.4s"><p class="sk ok">[!] PREMIÈRE QUÊTE</p><b>Terminer ta première séance</b><small>${esc(sp.items.map(it=>EXI[it.ex].nom).join(' · '))}<br>+60 XP · se termine à minuit</small></div>
   <button class="cut cta hshine bln" id="acc" style="animation-delay:1.7s">ACCEPTER LA QUÊTE ›</button>`);
  ob.querySelector('#acc').onclick=()=>{const sexePrec=S.profil.corps.split('_')[0];
   Object.assign(S.profil,{onboard:Date.now(),sexe:P.sexe,age:P.age,poids:P.poids,taille:P.taille,ville:P.ville,bilan:{rep:R.slice(),imc:+imc.toFixed(1),prot,seancesSemaine:[2,3,4][R[2]]}});
   if(BODIES[corps]){S.profil.corps=corps;S.profil.ame={s:P.sexe==='fille'?'f':'g',cran:c,morph:null,h:0,v:{}}}
   S.profil.eq=[['aucun'],['aucun','halt'],[]][R[5]];ui.eq=S.profil.eq.slice();
   S.profil.quete={id:'eveil',nom:'Terminer ta première séance',xp:60,fin:minuit(),debut:Date.now(),seance:sp,faite:false};
   save('profil');hooks.emit('bilan:termine',{profil:S.profil});fin()}}
 reflet()}
// quête d'éveil : validée par la première séance terminée avant minuit (XP ajoutée au résumé)
hooks.on('seance:terminee',se=>{const q=S.profil.quete;if(!q||q.faite||Date.now()>q.fin||se.nbSeries<1)return;q.faite=true;se.xp+=q.xp;se.xpDetail.push(['Quête : '+q.nom,q.xp]);save('profil');save('seances')});

/* ---------- ACCUEIL : l'âme au centre + la fenêtre Système (maquettes A et B) ---------- */
function decompte(t){const s=Math.max(0,Math.round((t-Date.now())/1000));return String(Math.floor(s/3600)).padStart(2,'0')+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function lundi(){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime()}
function vAccueil(){const{n,p}=niveau(),k=S.profil.corps,q=S.profil.quete,obj=(S.profil.bilan&&S.profil.bilan.seancesSemaine)||3;
 const ns=S.seances.filter(s=>s.debut>=lundi()).length,jours=new Set(S.seances.map(s=>day(s.debut))),serie=(()=>{let c=0,d=new Date();d.setHours(0,0,0,0);if(!jours.has(day(d.getTime())))d.setDate(d.getDate()-1);while(jours.has(day(d.getTime()))){c++;d.setDate(d.getDate()-1)}return c})();
 const qtab=ui.qtab||'Jour',QJ=[];
 if(q&&Date.now()<=q.fin)QJ.push([q.nom,q.faite?'1 / 1':'0 / 1',q.faite?100:0]);else QJ.push(['1 séance aujourd\'hui',jours.has(day(Date.now()))?'1 / 1':'0 / 1',jours.has(day(Date.now()))?100:0]);
 const Lq={Jour:QJ,Semaine:[['Séances cette semaine',Math.min(ns,obj)+' / '+obj,Math.min(100,ns/obj*100)]],Mois:[]};
 const rows=(Lq[qtab]||[]).map(([a,b,w])=>`<div class="hq"><div class="hql"><span class="${w>=100?'done':''}">${esc(a)}</span><b class="${w>=100?'ok':''}">${b}</b></div><div class="hqb"><i style="width:${Math.round(w)}%"></i></div></div>`).join('')||`<div class="hq"><span class="hqn">Les quêtes du mois arrivent avec le moteur des quêtes.</span></div>`;
 const fin={Jour:q&&Date.now()<=q.fin?q.fin:minuit(),Semaine:lundi()+7*864e5,Mois:new Date(new Date().getFullYear(),new Date().getMonth()+1,1).getTime()}[qtab];
 app.innerHTML=`<div class="home2"><div class="hbg2 hbg" style="background-image:url(intro/ciel.jpg)"></div><div class="htw"></div><div class="haura2"></div><div class="hring2"></div>
 <div class="hsoul2"><img class="hsoul" src="img/${BODIES[k].front}" alt="Ton âme"></div><div class="htopg"></div>
 <div class="hbar"><div class="hav" style="background-image:url(img/${BODIES[k].front})"></div><div class="grow"><b>NIVEAU ${n}</b><div class="xpb"><i style="width:${Math.round(p*100)}%"></i></div><small>${xpTotal()} XP</small></div><span class="pill">🔥 ${serie} j</span></div>
 <div class="hwin hq2"><div class="hqh"><span>[!] QUÊTES</span><span id="hqt">${decompte(fin)}</span></div>
 <div class="hqtabs">${['Jour','Semaine','Mois'].map(t=>`<button data-qt="${t}" class="${t===qtab?'on':''}">${t.toUpperCase()}</button>`).join('')}</div>${rows}
 <div class="hqr">${qtab==='Jour'&&q&&!q.faite&&Date.now()<=q.fin?'+'+q.xp+' XP · quête d\'éveil':'Le moteur des quêtes arrive (priorité 2).'}</div></div>
 <div class="hbot"></div><div class="hcta">${q&&!q.faite&&Date.now()<=q.fin&&q.seance&&q.seance.items.length?`<button class="cut cta hshine" id="qgo"><small>QUÊTE D'ÉVEIL · ${q.seance.items.length} EXERCICES · +${q.xp} XP</small><b>LANCER LA SÉANCE ›</b></button>`:`<button class="cut cta hshine" id="tgo"><small>ENTRAÎNEMENT</small><b>NOUVELLE SÉANCE ›</b></button>`}
 <div class="crow"><button class="cut sec" id="cgo">🏃 COURIR</button><button class="cut sec" id="ago">✦ MON ÂME</button></div></div></div>`;
 app.querySelectorAll('[data-qt]').forEach(b=>b.onclick=()=>{ui.qtab=b.dataset.qt;vAccueil()});
 render.tick=setInterval(()=>{const e=$('#hqt');if(e)e.textContent=decompte(fin)},1000);
 const qg=$('#qgo');if(qg)qg.onclick=()=>{S.plan={nom:q.seance.nom,items:JSON.parse(JSON.stringify(q.seance.items)),modeleId:null};save('plan');go('plan','train')};
 const tg=$('#tgo');if(tg)tg.onclick=()=>{S.plan={nom:'',items:[],modeleId:null};save('plan');ui.sel=[];ui.autre=null;go('build','train')};
 $('#cgo').onclick=()=>go('home','course');$('#ago').onclick=()=>go('home','ame')}

/* ---------- démarrage ---------- */
async function boot(){try{await store.open();
 const[ex,bo]=await Promise.all([fetch('data/exos.json').then(r=>r.json()),fetch('data/bodies.json').then(r=>r.json())]);
 EX=ex;EXI=Object.fromEntries(EX.map(e=>[e.id,e]));BODIES=bo;
 for(const k of['profil','modeles','seances','active','plan']){const v=await store.get(k);if(v!=null)S[k]=v}
 if(!BODIES[S.profil.corps])S.profil.corps='garcon_A_pose';
 S.seances=S.seances.filter(s=>s&&s.items);
 if(S.profil.eq)ui.eq=S.profil.eq.slice();
 if(S.active){screen='run';tab='train';wakeOn()}
 render();labels(S.profil.corps);if(!S.profil.onboard)onboarding()}catch(err){console.error(err);const m=document.getElementById('bootmsg');if(m)m.textContent='Impossible de charger les données. Vérifie ta connexion puis recharge la page.'}}
if('serviceWorker'in navigator){try{const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{const up=()=>{try{r.update()}catch(e){}};up();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')up()})}).catch(()=>{});navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!document.querySelector('.over'))location.reload()})}catch(e){}}
boot();
}
