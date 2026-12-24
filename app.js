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

/* ---------- stockage : IndexedDB, sinon localStorage (secours), sinon mémoire. Voir donnees.js ---------- */
const D=window.QuestDonnees; // lot 1B : stockage, format, lecture tolérante, secours et sauvegarde sont dans donnees.js
const store=D.stockage;

/* ---------- état ---------- */
let EX=[],EXI={},BODIES={};
const S={profil:{corps:'garcon_A_pose'},modeles:[],seances:[],courses:[],courseActive:null,active:null,plan:{nom:'',items:[],modeleId:null}};
// Chaque abonné garde le nom du fichier qui l'a inscrit (moteur.js, compte.js…) : la reprise d'une fin de séance interrompue peut ainsi
// rejouer un effet manquant sans rejouer celui du journal du corps (emit(e,d,{sauf:'moteur.js'})). moteur.js n'est pas modifié.
const hooks=(()=>{const L={},src=()=>{try{return((document.currentScript||{}).src||'').split('?')[0].split('/').pop()}catch(e){return''}};
 return{on:(e,f)=>(L[e]=L[e]||[]).push({f,src:src()}),emit:(e,d,o)=>(L[e]||[]).forEach(x=>{if(o&&o.sauf&&x.src===o.sauf)return;try{x.f(d)}catch(err){console.error(err)}})}})();
window.Quest={hooks,S,semaine:()=>semaine(),get profil(){return S.profil}};
// Enregistre une clé de l'état. La promesse rend true seulement si IndexedDB OU le stockage de secours a confirmé l'écriture.
// Si aucun des deux n'a confirmé, donnees.js appelle echecEcriture() (plus bas) : rien n'est annoncé comme enregistré.
const save=k=>store.lotR({[k]:S[k]}).then(r=>r.persiste);
/* C1 (lot 1B) : un exercice inconnu (catalogue d'une autre version) ne doit jamais bloquer l'app ni faire disparaître des données.
   exo(id) rend alors une fiche neutre marquée « inconnu » ; les données gardent leur place et leur identifiant. */
const exo=(id,it)=>EXI[id]||{id,inconnu:true,nom:'Exercice temporairement indisponible',mode:it&&Array.isArray(it.sets)&&it.sets.some(x=>x&&x.sec!=null&&x.reps==null)?'temps':'reps',tier:1,zones:{},autre:null,eq:[],charge:false,famille:'',equip:'',diff:'',lignes:[],
 muscles:'Absent du catalogue de cette version (référence '+id+'). Tes données sont gardées.'};
const nbInconnus=items=>(items||[]).filter(it=>!EXI[it.ex]).length;
const nbS=s=>Number.isFinite(s.nbSeries)?s.nbSeries:(s.items||[]).reduce((a,it)=>a+(it.sets||[]).filter(x=>x&&x.done).length,0); // séries réellement présentes, jamais inventées
const xpS=s=>Number.isFinite(s.xp)?'+'+s.xp+' XP':'XP inconnue';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const APPV='2026-12-21 · lot 1C + corrections de l\'audit (temps constaté avant chaque commande, arrière-plan estimé, mode repris, − Série protégé, série tenue par une seule fenêtre, rechargement sans écriture, heure ambiguë gardée à part) sur 1C-0 ; lot 2 : menu M01 derrière la bascule, éteinte par défaut, corrigé après l\'audit (styles isolés, proportions de l\'âme, retour Android, navigations rapides ; branche isolée, non déployée)';
Quest.version=APPV;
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
/* âme déformée par les curseurs du créateur : recalée dans le cadre de l'image d'origine, pour que les zones lumineuses restent en place */
const ameSrc=(k,v)=>{const a=S.profil.ameImg;return a&&a.k===k&&a[v]?a[v]:'img/'+BODIES[k][v]};
const bbCache={};function bbAlpha(src){return bbCache[src]||(bbCache[src]=new Promise((ok,ko)=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const p=x.getImageData(0,0,c.width,c.height).data;let x0=c.width,y0=c.height,x1=0,y1=0;
 for(let y=0;y<c.height;y++)for(let i=0;i<c.width;i++)if(p[(y*c.width+i)*4+3]>128){if(i<x0)x0=i;if(i>x1)x1=i;if(y<y0)y0=y;if(y>y1)y1=y}ok([x0,y0,x1,y1])};im.onerror=ko;im.src=src}))}
async function composeAme(k,vues){if(!vues||!BODIES[k])return;const out={k};
 for(const v of['front','back']){const V=vues[v];if(!V)return;const[w,h]=BODIES[k][v+'_wh'],bb=await bbAlpha('img/'+BODIES[k][v]),cb=V.bb,sc=(bb[3]-bb[1])/Math.max(1,cb[3]-cb[1]);
  const im=await new Promise((ok,ko)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=ko;i.src=V.url});
  const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';
  const cx=(cb[0]+cb[2])/2,bx=(bb[0]+bb[2])/2;x.drawImage(im,bx-cx*sc,bb[1]-cb[1]*sc,im.naturalWidth*sc,im.naturalHeight*sc);out[v]=c.toDataURL('image/webp',.9)}
 if(S.profil.corps!==k)return;S.profil.ameImg=out;save('profil');labels(k)}
function ameSVG(k,v,lights){const B=BODIES[k];if(!B)return'';const[w,h]=B[v+'_wh'];const id='f'+(++fid);
 let g='';const ls=[...lights].sort((a,b)=>a.op-b.op);
 for(const l of ls){let u=l.secs&&l.secs.length?mask(k,v,l.z,l.secs):null;if(!u)u=mask(k,v,l.z,null);if(!u)continue;const on=l.pulse?' on':'';
  if(l.op>.5)g+=`<image href="${u}" width="${w}" height="${h}" filter="url(#${id}h)" opacity="${(.75*l.op).toFixed(2)}" class="glow${on}"/>`;
  g+=`<image href="${u}" width="${w}" height="${h}" filter="url(#${id}f)" opacity="${(.55*l.op).toFixed(2)}" class="glow${on}"/><image href="${u}" width="${w}" height="${h}" filter="url(#${id}f)" opacity="${(.3*l.op).toFixed(2)}" class="glow lift${on}"/>`}
 const flt=(n,b)=>`<filter id="${id}${n}" x="-30%" y="-30%" width="160%" height="160%"><feFlood flood-color="#8f45ff" result="c"/><feComposite in="c" in2="SourceAlpha" operator="in" result="m"/><feGaussianBlur in="m" stdDeviation="${b}"/></filter>`;
 return`<svg viewBox="-10 -10 ${w+20} ${h+20}" data-k="${k}" data-v="${v}" role="img" aria-label="Ton âme, vue de ${v==='front'?'face':'dos'}"><defs>${flt('f',1.4)}${flt('h',9)}</defs><image href="${ameSrc(k,v)}" width="${w}" height="${h}"/>${g}</svg>`}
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
// Lot 4 (contrat des durées) : la durée d'une séance enregistrée est lue par QuestDurees (entrainement/durees.js), du début à la dernière
// série validée. Une durée inconnue est dite « inconnue » : elle n'est jamais affichée comme zéro, ni calculée à partir d'heures incohérentes.
const dureeSe=s=>{try{return window.QuestDurees?window.QuestDurees.lire(s,{maintenant:Date.now()}):null}catch(e){return null}};
const dureeTxt=s=>{const d=dureeSe(s);return d&&d.entrainementMs!=null?fmtT(d.entrainementMs/1000):'durée inconnue'};
const dureeNote=s=>{const d=dureeSe(s);if(!d)return'';const ouv=d.horlogeMs!=null?' Séance restée ouverte '+fmtT(d.horlogeMs/1000)+'.':'';
 if(d.entrainementMs!=null)return'Durée comptée du début à la dernière série validée.'+ouv;
 return(d.motifs.length===1&&d.motifs[0]==='series_declarees_seulement'?'Durée d\'entraînement inconnue : les séries ont été déclarées après coup.':'Durée d\'entraînement inconnue : les heures enregistrées ne permettent pas de la calculer.')+ouv};
const fmtD=t=>new Date(t).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'});
const nf=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:1});
function zonesOf(e){const z={};for(const[k,[r]]of Object.entries(e.zones||{}))z[k]=r==='p'?1:.5;if(e.autre&&!Object.keys(z).length)z[e.autre]=1;else if(e.autre)z[e.autre]=z[e.autre]||.5;return z}
function perf(e,s){return e.mode==='temps'?{v:+s.sec||0,u:'s'}:(+s.kg>0?{v:(+s.kg)*(1+(+s.reps||0)/30),u:'1RM'}:{v:+s.reps||0,u:'reps'})}
function bestBefore(exId,before){let b=null;for(const se of S.seances){if(se.fin>=before)continue;for(const it of se.items){if(it.ex!==exId)continue;const e=exo(exId,it);for(const s of it.sets){if(!s.done)continue;const p=perf(e,s);if(!b||(p.u===b.u&&p.v>b.v)||(p.u==='1RM'&&b.u!=='1RM'))b=p}}}return b}
function lastSets(exId){for(let i=S.seances.length-1;i>=0;i--){const it=S.seances[i].items.find(x=>x.ex===exId);if(it){const d=it.sets.filter(s=>s.done);if(d.length)return d}}return null}
function semaine(now=Date.now()){const from=now-7*864e5,z={};for(const se of S.seances){if(se.fin<from)continue;for(const it of se.items){const e=EXI[it.ex];if(!e)continue;const n=it.sets.filter(s=>s.done).length;for(const[k,w]of Object.entries(zonesOf(e)))z[k]=(z[k]||0)+n*w}}return z}
function statsSemaine(now=Date.now()){const from=now-7*864e5,st={};STATS.forEach(s=>st[s]=0);for(const se of S.seances)if(se.fin>=from)for(const[k,v]of Object.entries(se.xpMuscles||{}))if(STAT[k])st[STAT[k]]+=v;return st}
const xpTotal=()=>S.seances.reduce((a,s)=>a+(+s.xp||0),0)+(S.courses||[]).reduce((a,c)=>a+(+c.xp||0),0)+(+S.profil.xpQ||0);
function niveau(x=xpTotal()){const n=Math.floor(Math.sqrt(x/100))+1,a=100*(n-1)**2,b=100*n**2;return{n,p:(x-a)/(b-a)}}
function estimeMin(items){let s=0;for(const it of items){const e=exo(it.ex,it);for(const st of it.sets)s+=(e.mode==='temps'?(+st.sec||30):40)+(+it.rest||0)}return Math.max(1,Math.round(s/60))}
function defaults(e){const t=e.mode==='temps',mob=e.autre==='mobilite';const n=mob?2:3;
 const reps=e.tier===3?8:e.tier===1?12:10,sec=mob?45:30,rest=mob?15:t?60:e.tier===3?120:e.tier===1?60:90;
 const last=lastSets(e.id);
 return{ex:e.id,rest,sets:Array.from({length:n},(_,i)=>{const l=last&&last[Math.min(i,last.length-1)],k=l&&l.cibleAuDepart; // lot 1C : l'objectif connu d'abord, sinon le dernier résultat (ancienne séance)
  return t?{sec:k&&k.sec!=null?String(k.sec):l?l.sec:sec}:{reps:k&&k.reps!=null?String(k.reps):l?l.reps:reps,kg:e.charge?(k&&k.kg!=null?String(k.kg):l?l.kg:''):''}})}}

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
const menuL2=()=>{const QE=window.QuestEntrainement;return!!(QE&&QE.ecran('menu'))};
// lot 2 : retour Android quand le menu M01 est allumé. Une seule entrée d'historique (marquée par ce chargement de page) tant qu'on est
// sur un écran ouvert depuis le menu ; « retour » ferme d'abord une fiche ouverte, puis ramène au menu. Bascule éteinte : rien n'est ajouté.
// Navigations rapides (réserve 2 du 22/12) : history.back() n'agit qu'un instant plus tard. Tant que son popstate n'est pas arrivé
// (m01Histo.attente), aucun autre pushState ni back() n'est émis : l'état voulu est réconcilié à l'arrivée. Jamais deux back() pour une entrée.
const M01_SOUS=['seances','progression','corps','grimoire','build','plan','hist','resume'],M01_JETON=Math.random().toString(36).slice(2);
const m01Sous=()=>tab==='train'&&M01_SOUS.includes(screen)&&menuL2();
function m01Histo(sansRetrait){if(m01Histo.attente)return;let st=null;try{st=history.state}catch(e){}const notre=!!(st&&st.questM01===M01_JETON),sous=m01Sous();
 try{if(sous&&!notre)history.pushState({questM01:M01_JETON},'');
  else if(!sous&&notre&&!sansRetrait){m01Histo.attente=true;clearTimeout(m01Histo.garde);
   m01Histo.garde=setTimeout(()=>{m01Histo.attente=false;m01Histo(true)},1500); // popstate jamais arrivé : on ne redemande pas de retrait
   history.back()}}catch(e){m01Histo.attente=false}}
addEventListener('popstate',()=>{if(m01Histo.attente){m01Histo.attente=false;clearTimeout(m01Histo.garde);m01Histo();return} // notre retrait : on réconcilie (un écran a pu s'ouvrir entre-temps)
 if(g4.attente||g4Ecran())return; // lot 4 : retrait de la garde des nouveaux écrans, ou retour pendant qu'une de leurs fenêtres est ouverte (détails du bilan) : ce n'est pas un retour vers le menu
 if(!m01Sous())return;
 const md=[...document.querySelectorAll('.modal')].pop();
 if(md){try{history.pushState({questM01:M01_JETON},'')}catch(e){}const b=md.querySelector('[data-close]');if(b)b.click();else md.click();return}
 go('home','train')});
const ECR_L2={home:'menu',seances:'seances',progression:'progression',corps:'corps',grimoire:'grimoire'}; // écran de l'app -> écran du lot 2
function render(){document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));clearInterval(render.tick);arreterOverlays();
 document.body.classList.remove('m01');m01Histo(); // lot 2 (M01-01) : le style du menu M01 est retiré AVANT tout autre écran, onglets compris ; retour Android (m01Histo)
 accueilBetaStop();
 document.body.classList.toggle('acc',tab==='accueil');if(tab!=='course'&&CR.run&&!CR.run.demo){}else if(tab!=='course'&&CR.run&&CR.run.demo){gpsStop();CR.run=null;wakeOff()}if(tab==='accueil')return accueilBeta()?vAccueilBeta():vAccueil();if(tab==='course')return vCourse();if(tab==='quete')return vQuete();if(tab==='ame')return vAme();
 if(!screen||ECR_L2[screen]){const QE=window.QuestEntrainement,ec=QE&&QE.ecran(ECR_L2[screen||'home']);if(ec){try{return ec.afficher(app,QE)}catch(e){document.body.classList.remove('m01');console.error(e)}}} // lot 2 : écrans de M01 seulement si la bascule est allumée ET si l'écran existe ; sinon (ou en cas d'erreur) l'écran actuel
 ({home:vHome,build:vBuild,plan:vPlan,run:vRun,resume:vResume,hist:vHist}[screen]||vHome)()}
document.getElementById('tabs').onclick=e=>{const b=e.target.closest('button');if(!b)return;tab=b.dataset.t;if(tab==='train'&&S.active&&!menuL2())screen='run'; // lot 2 : menu M01 allumé = on y arrive, son bandeau de reprise mène à la séance (Q20)
 else if(tab==='train'&&S.active)screen='home';else if(tab==='train'&&!['build','plan','hist'].includes(screen))screen='home';render();window.scrollTo(0,0)};
function topbar(){const{n,p}=niveau();return`<div class="top"><div class="brand">QUEST <span>·</span></div><div class="lvl" title="Niveau"><b>${n}</b><div><div>Niveau ${n}</div><div class="bar"><i style="width:${Math.round(p*100)}%"></i></div></div></div></div>`}

/* ---------- accueil Entraînement ---------- */
// Lot 2 (intégration M01) : l'écran Entraînement actuel est découpé en sections, réutilisées telles quelles par
// « Mes séances » et « Progression » (aucun contenu nouveau). vHome produit exactement le même écran qu'avant.
function homeData(){const z=semaine(),k=S.profil.corps,now=Date.now();
 const wk=S.seances.filter(s=>s.fin>=now-7*864e5),xpW=wk.reduce((a,s)=>a+(+s.xp||0),0),setsW=wk.reduce((a,s)=>a+nbS(s),0);
 const lights=Object.entries(z).filter(([m])=>ORDER.includes(m)).map(([m,n])=>({z:m,op:Math.min(1,.25+n/10),pulse:false}));
 const bars=ORDER.map(m=>[m,z[m]||0]).sort((a,b)=>b[1]-a[1]);
 return{z,k,now,wk,xpW,setsW,lights,bars}}
const HSEC={
 reprise:()=>(S.active?`<div class="resume"><div class="grow"><b>Séance en cours</b><div class="small">${esc(S.active.nom)} · commencée à ${new Date(S.active.debut).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}</div></div><button class="btn p sm" id="rep">Reprendre</button></div>`:''),
 hero:({k,wk,xpW,setsW,lights})=>`<div class="hero"><div class="ame" id="heroAme">${ameSVG(k,'front',lights)}</div><div class="kpis">
  <div class="kpi"><b>${wk.length}</b><span>séance${wk.length>1?'s':''} sur 7 jours</span></div>
  <div class="kpi"><b>${nf(setsW)}</b><span>séries validées</span></div>
  <div class="kpi"><b>${nf(xpW)}</b><span>XP gagnée sur 7 jours</span></div></div></div>`,
 brouillon:()=>`${!S.active&&!brouillonVide(S.plan)?`<div class="resume" style="margin-top:14px"><div class="grow"><b>Brouillon de séance</b><div class="small">${esc(S.plan.nom||autoNom(S.plan.items))} · ${S.plan.items.length} exercice${S.plan.items.length>1?'s':''}</div></div><button class="btn sm" id="brouillon">Reprendre</button></div>`:''}`,
 nouvelle:()=>`<button class="btn p w" id="new" style="margin-top:14px">Nouvelle séance</button>`,
 modeles:()=>`<h2>Mes modèles</h2>${S.modeles.length?S.modeles.map(m=>`<div class="card"><div class="row"><div class="grow"><h3>${esc(m.nom)}</h3><div class="small">${m.items.length} exercice${m.items.length>1?'s':''} · environ ${estimeMin(m.items)} min${nbInconnus(m.items)?` · <span class="indispo">${nbInconnus(m.items)} temporairement indisponible${nbInconnus(m.items)>1?'s':''}</span>`:''}</div></div><button class="btn p sm" data-go="${esc(m.id)}">Lancer</button></div><div class="row" style="margin-top:8px"><button class="btn sm ghost" data-ed="${esc(m.id)}">Modifier</button><button class="btn sm ghost danger" data-del="${esc(m.id)}">Supprimer</button></div></div>`).join(''):`<div class="empty">Aucun modèle pour l'instant. Compose une séance, puis enregistre-la comme modèle pour la relancer en un geste.</div>`}`,
 semaine:({bars},repere)=>`<h2>Cette semaine</h2><div class="card"><div class="small" style="margin-bottom:8px">Séries par muscle sur 7 jours (muscle principal 1, secondaire 0,5).${repere?' Repère : environ 10 séries par muscle et par semaine.':''}</div><div class="bars">${bars.map(([m,n])=>`<div class="bar2"><span>${ZL[m]}</span><div class="tr"><i style="width:${Math.min(100,n*10)}%"></i></div><span class="v">${nf(n)}</span></div>`).join('')}</div></div>`,
 radar:()=>`<div class="card"><h3>Tes stats de la semaine</h3><div class="small">Forme des 7 derniers jours (XP par stat). La partie « capacité » viendra avec tes performances mesurées.</div>${radar(statsSemaine())}</div>`,
 historique:()=>`<h2>Historique</h2>${histList(S.seances.slice(-3).reverse())}${S.seances.length>3?`<button class="btn ghost w" id="allh">Voir tout l'historique (${S.seances.length})</button>`:''}`};
function bindHome(){
 $('#new')&&($('#new').onclick=ENT_CMD.nouvelle);
 $('#brouillon')&&($('#brouillon').onclick=ENT_CMD.brouillon);
 $('#rep')&&($('#rep').onclick=ENT_CMD.reprendre);$('#allh')&&($('#allh').onclick=ENT_CMD.historique);
 app.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>ENT_CMD.lancer(b.dataset.go));
 app.querySelectorAll('[data-ed]').forEach(b=>b.onclick=()=>ENT_CMD.modifier(b.dataset.ed));
 app.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>ENT_CMD.supprimer(b.dataset.del));
 bindHist();
}
function vHome(){const d=homeData(),k=d.k,lights=d.lights;
 app.innerHTML=topbar()+HSEC.reprise()+HSEC.hero(d)+'\n '+HSEC.brouillon()+'\n '+HSEC.nouvelle()+'\n '+HSEC.modeles()+'\n '+HSEC.semaine(d,true)+'\n '+HSEC.radar()+'\n '+HSEC.historique();
 bindHome();
 labels(k).then(()=>{if(screen==='home'&&tab==='train'){const h=$('#heroAme');if(h)h.innerHTML=ameSVG(k,'front',lights)}})}
// Lot 2 (intégration M01, 21/12) : destinations du menu, faites UNIQUEMENT de contenus qui existent déjà.
// Mes séances = brouillon, nouvelle séance, modèles ; Progression = 7 jours, séries par muscle, radar (sans le « Repère »
// non justifié, Q5) ; Comprendre son corps et Grimoire = consultation en lecture seule de la carte des muscles et du catalogue.
const retourL2=t=>`<div class="row"><button class="btn sm ghost" id="back">← Retour</button><h1 class="grow">${t}</h1></div>`;
function vSeances(){app.innerHTML=topbar()+retourL2('Mes séances')+'<div style="margin-top:4px"></div>'+HSEC.brouillon()+'\n '+HSEC.nouvelle()+'\n '+HSEC.modeles();
 $('#back').onclick=()=>go('home');bindHome()}
function vProgression(){const d=homeData(),k=d.k;
 app.innerHTML=topbar()+retourL2('Progression')+HSEC.hero(d)+'\n '+HSEC.semaine(d,false)+'\n '+HSEC.radar();
 $('#back').onclick=()=>go('home');
 labels(k).then(()=>{if(screen==='progression'&&tab==='train'){const h=$('#heroAme');if(h)h.innerHTML=ameSVG(k,'front',d.lights)}})}
const CO={view:'front',z:null,q:''};
const exLigneRO=e=>`<div class="ex"><div class="b" data-i="${esc(e.id)}"><div class="t">${esc(e.nom)} <span class="stars">${stars(e.tier)}</span></div><div class="m">${Object.entries(e.zones).map(([z,[r]])=>`<span class="badge ${r}">${ZL[z]}${r==='p'?'':' (aide)'}</span>`).join('')}${esc(e.diff)} · ${esc(eqLabel(e))}</div></div></div>`;
function bindRO(){app.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>exInfo(exo(b.dataset.i),false))}
function vCorps(){const k=S.profil.corps,v=CO.view,lights=CO.z&&zonesView(k,v).includes(CO.z)?[{z:CO.z,op:1,pulse:true}]:[];
 const L=CO.z?EX.filter(e=>e.zones[CO.z]).sort((a,b)=>(a.zones[CO.z][0]==='p'?0:1)-(b.zones[CO.z][0]==='p'?0:1)):[];
 app.innerHTML=topbar()+retourL2('Comprendre son corps')+`<div class="row" style="justify-content:space-between"><div class="small">Touche un muscle de ton âme pour voir les exercices qui le travaillent. Consultation seulement : rien n'est ajouté à une séance.</div><div class="views"><button data-v="front" class="${v==='front'?'on':''}">Face</button><button data-v="back" class="${v==='back'?'on':''}">Dos</button></div></div>
 <div class="ame" id="cAme">${ameSVG(k,v,lights)}</div>
 <div class="chips">${ORDER.map(z=>`<button class="chip${CO.z===z?' on':''}" data-z="${z}">${ZL[z]}<small>${EX.filter(e=>e.zones[z]).length}</small></button>`).join('')}</div>
 <div id="list">${CO.z?`<div class="lab">${ZL[CO.z]} : ${L.length} exercice${L.length>1?'s':''}</div>`+L.map(exLigneRO).join(''):`<div class="empty" style="margin-top:10px">Choisis un muscle pour voir ses exercices.</div>`}</div>`;
 $('#back').onclick=()=>go('home');
 app.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{CO.view=b.dataset.v;vCorps()});
 const choisir=z=>{CO.z=CO.z===z?null:z;if(CO.z&&!zonesView(k,CO.view).includes(CO.z))CO.view=CO.view==='front'?'back':'front';vCorps()};
 app.querySelectorAll('[data-z]').forEach(b=>b.onclick=()=>choisir(b.dataset.z));
 const lier=()=>{const sv=$('#cAme svg');if(sv)sv.onclick=ev=>{const z=zoneAt(sv,ev);if(z)choisir(z)}};lier();bindRO();
 labels(k).then(()=>{if(screen!=='corps')return;const h=$('#cAme');if(h){h.innerHTML=ameSVG(k,CO.view,CO.z&&zonesView(k,CO.view).includes(CO.z)?[{z:CO.z,op:1,pulse:true}]:[]);lier()}})}
function vGrimoire(){
 app.innerHTML=topbar()+retourL2('Grimoire des techniques')+`<div class="small">Tous les exercices de Quest, avec leurs consignes. Consultation seulement : rien n'est ajouté à une séance.</div>
 <input class="search" id="q" type="search" placeholder="Chercher un exercice (nom, muscle, numéro)" value="${esc(CO.q)}" aria-label="Chercher un exercice"><div id="list"></div>`;
 const dessiner=()=>{const q=CO.q.trim().toLowerCase(),L=EX.filter(e=>!q||(e.nom+' '+e.id+' '+Object.keys(e.zones).map(z=>ZL[z]).join(' ')).toLowerCase().includes(q)).sort((a,b)=>a.nom.localeCompare(b.nom,'fr'));
  $('#list').innerHTML=`<div class="lab">${L.length} exercice${L.length>1?'s':''}</div>`+L.map(exLigneRO).join('');bindRO()};
 $('#back').onclick=()=>go('home');const q=$('#q');q.oninput=()=>{CO.q=q.value;dessiner()};dessiner()}
// Lot 2 (socle) : les gestes de l'écran Entraînement, écrits une seule fois, partagés avec entrainement/socle.js (futur menu M01).
// Même code qu'avant, déplacé ici sans changement de comportement.
const ENT_CMD={
 nouvelle:()=>remplacerPlan({nom:'',items:[],modeleId:null},()=>{ui.sel=[];ui.autre=null;go('build','train')}),
 brouillon:()=>go('plan','train'),
 reprendre:()=>go('run','train'),
 historique:()=>go('hist','train'),
 lancer:id=>{const m=S.modeles.find(x=>x.id===id);startRun(m.nom,JSON.parse(JSON.stringify(m.items)),m.id)},
 modifier:id=>{const m=S.modeles.find(x=>x.id===id);remplacerPlan({nom:m.nom,items:JSON.parse(JSON.stringify(m.items)),modeleId:m.id},()=>go('plan','train'))},
 supprimer:id=>confirmBox('Supprimer ce modèle ?','Supprimer',()=>{S.modeles=S.modeles.filter(x=>x.id!==id);save('modeles');render()}),
 detail:id=>histDetail(id),
 ouvrir:e=>{if(['seances','progression','corps','grimoire'].includes(e))go(e,'train')}}; // lot 2 : destinations de M01 (écrans existants)
function radar(st){const W=300,c=150,R=105,vals=STATS.map(s=>st[s]),mx=Math.max(200,...vals);
 const pt=(i,r)=>{const a=-Math.PI/2+i*Math.PI/3;return[c+r*Math.cos(a),c+r*Math.sin(a)]};
 const ring=f=>STATS.map((_,i)=>pt(i,R*f).join(',')).join(' ');
 const poly=vals.map((v,i)=>pt(i,R*Math.max(.04,v/mx)).join(',')).join(' ');
 return`<svg class="radar" viewBox="0 0 ${W} ${W}" role="img" aria-label="Radar des 6 stats">${[.33,.66,1].map(f=>`<polygon points="${ring(f)}" fill="none" stroke="#33264d"/>`).join('')}
 <polygon points="${poly}" fill="#a855f755" stroke="#c084fc" stroke-width="2"/>${STATS.map((s,i)=>{const[x,y]=pt(i,R+26);return`<text x="${x}" y="${y}" fill="#a597bb" font-size="13" font-weight="700" text-anchor="middle" dominant-baseline="middle">${s}</text><text x="${x}" y="${y+15}" fill="#f1ecf8" font-size="12" text-anchor="middle" dominant-baseline="middle">${Math.round(vals[i])}</text>`}).join('')}</svg>`}
function histList(list){if(!list.length)return`<div class="empty">Ta première séance apparaîtra ici.</div>`;return list.map(s=>{const d=new Date(s.debut);return`<button class="hist" data-h="${esc(s.id)}"><div class="d">${s.debut?d.getDate():'?'}<small>${s.debut?d.toLocaleDateString('fr-FR',{month:'short'}):'date inconnue'}</small></div><div class="grow"><b>${esc(s.nom)}</b><div class="small">${dureeTxt(s)} · ${nbS(s)} séries${s.volume?' · '+nf(s.volume)+' kg soulevés':''}${s.records&&s.records.length?' · <span class="rec">'+s.records.length+' record'+(s.records.length>1?'s':'')+'</span>':''}</div></div><b style="color:var(--v2)">${xpS(s)}</b></button>`}).join('')}
function bindHist(){app.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>histDetail(b.dataset.h))}
function vHist(){app.innerHTML=topbar()+`<div class="row"><button class="btn sm ghost" id="back">← Retour</button><h1 class="grow">Historique</h1></div><div style="margin-top:12px">${histList([...S.seances].reverse())}</div>`;$('#back').onclick=()=>go('home');bindHist()}
// ANO1c : UN contrôle commun pour tous les chemins qui remplacent le brouillon (Nouvelle séance, S'entraîner depuis l'accueil, Refaire,
// modifier un modèle). Brouillon non vide : le reprendre, le remplacer explicitement, ou annuler. Le nouveau brouillon n'est affiché
// qu'après son écriture ; refusée, l'ancien brouillon est gardé tel quel.
const brouillonVide=p=>!p||!Array.isArray(p.items)||!p.items.length;
function remplacerPlan(nouveau,suite){const ancien=S.plan;
 const poser=()=>{S.plan=nouveau;save('plan').then(ok=>{if(!ok&&!brouillonVide(ancien)){S.plan=ancien;toast('Le téléphone a refusé d\'écrire : ton brouillon est gardé tel quel.');return}suite()})};
 if(brouillonVide(ancien)||JSON.stringify(ancien)===JSON.stringify(nouveau))return poser();
 modal(`<h3>Tu as un brouillon de séance</h3><p class="small" style="margin-top:6px">« ${esc(ancien.nom||autoNom(ancien.items))} » · ${ancien.items.length} exercice${ancien.items.length>1?'s':''}. Le remplacer l'effacera.</p><div style="display:grid;gap:10px;margin-top:16px"><button class="btn p" id="brep">Reprendre mon brouillon</button><button class="btn" id="brem">Le remplacer</button><button class="btn ghost" data-close>Annuler</button></div>`,(m,c)=>{m.id='brouillonq';
  m.querySelector('#brep').onclick=()=>{c();go('plan','train')};m.querySelector('#brem').onclick=()=>{c();poser()}})}
function histDetail(id){const s=S.seances.find(x=>String(x.id)===String(id));if(!s)return;id=s.id;
 modal(`<h3>${esc(s.nom)}</h3><div class="small">${s.debut?fmtD(s.debut):'Date inconnue'} · ${dureeTxt(s)} · ${xpS(s)}</div><div class="small" id="dureeNote" style="margin-top:4px">${esc(dureeNote(s))}</div>`+s.items.map(it=>{const e=exo(it.ex,it);const d=it.sets.filter(x=>x.done);if(!d.length)return'';return`<div class="card" style="margin-top:10px"><b>${esc(e.nom)}</b>${e.inconnu?`<div class="small indispo">Référence ${esc(it.ex)} · données gardées</div>`:''}<div class="small">${d.map(x=>e.mode==='temps'?esc(x.sec)+' s':(esc(x.reps)+(+x.kg?' × '+nf(x.kg)+' kg':' reps'))).join(' · ')}</div></div>`}).join('')+
 `<div class="row" style="margin-top:14px"><button class="btn ghost danger grow" id="delh">Supprimer</button><button class="btn p grow" id="again">Refaire</button></div>`,(m,c)=>{
  m.querySelector('#delh').onclick=()=>{c();confirmBox('Supprimer cette séance de l\'historique ? Son XP sera retirée.','Supprimer',()=>{S.seances=S.seances.filter(x=>x.id!==id);save('seances');render()})};
  m.querySelector('#again').onclick=()=>{c();if(nbInconnus(s.items))toast(nbInconnus(s.items)+' exercice(s) temporairement indisponible(s) : laissé(s) de côté');
   // lot 1C (D04) : l'objectif connu est reproposé ; pour une ancienne séance sans objectif, le dernier résultat est proposé comme SUGGESTION, signalée comme telle
   const items=s.items.filter(it=>EXI[it.ex]).map(it=>{const t=EXI[it.ex].mode==='temps',K=x=>x.cibleAuDepart||x.cibleInitiale||null,connu=it.sets.some(x=>K(x));
    if(connu){const sets=it.sets.filter(x=>K(x)&&(t?K(x).sec!=null:K(x).reps!=null)).map(x=>{const k=K(x);return t?{sec:String(k.sec)}:{reps:String(k.reps),kg:k.kg!=null?String(k.kg):''}});return{ex:it.ex,rest:it.rest||90,sets}}
    return{ex:it.ex,rest:it.rest||90,suggestion:true,sets:it.sets.filter(x=>x.done).map(x=>t?{sec:x.sec}:{reps:x.reps,kg:x.kg})}}).filter(it=>it.sets.length);
   remplacerPlan({nom:s.nom,items,modeleId:null},()=>go('plan','train'))}})}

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
 box.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>exInfo(exo(b.dataset.i)))}
function exInfo(e,canAdd=true){if(!e||e.inconnu)return toast('Exercice temporairement indisponible : ses données sont gardées');const k=S.profil.corps,v=bestView(e),inPlan=S.plan.items.some(x=>x.ex===e.id);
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
function autoNom(items){const c={};for(const it of items){const e=exo(it.ex,it);for(const[z,[r]]of Object.entries(e.zones||{}))if(r==='p')c[z]=(c[z]||0)+1;if(e.autre)c[e.autre]=(c[e.autre]||0)+1}
 const top=Object.entries(c).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([z])=>ZL[z]);return top.length?top.join(' + '):'Ma séance'}
function vPlan(){const P=S.plan;if(!P.nom&&P.items.length)P.nom=autoNom(P.items);
 app.innerHTML=`<div class="row" style="margin-bottom:10px"><button class="btn sm ghost" id="back">← Exercices</button><h1 class="grow" style="font-size:22px">Ma séance</h1></div>
 <input class="txt" id="nom" value="${esc(P.nom)}" placeholder="Nom de la séance" aria-label="Nom de la séance">
 <div class="small" style="margin-top:6px">${P.items.length} exercice${P.items.length>1?'s':''} · environ ${estimeMin(P.items)} min</div>
 ${P.items.length?P.items.map((it,i)=>{const e=exo(it.ex,it),t=e.mode==='temps',s0=it.sets[0]||{};return`<div class="pl"><div class="hd"><div class="grow" data-i="${e.id}" style="cursor:pointer"><b>${i+1}. ${esc(e.nom)}</b><div class="small">${esc(e.muscles)}</div></div>
  <button class="mini" data-up="${i}" aria-label="Monter">↑</button><button class="mini" data-dn="${i}" aria-label="Descendre">↓</button><button class="mini" data-rm="${i}" aria-label="Retirer">✕</button></div>
  ${it.suggestion?`<div class="small" style="margin:4px 0 6px">Objectif inconnu pour cette ancienne séance : ton dernier résultat est proposé comme suggestion, modifiable.</div>`:''}<div class="ctrl"><label>Séries</label><div><span class="step"><button data-s="${i}" data-d="-1" aria-label="Moins de séries">−</button><span>${it.sets.length}</span><button data-s="${i}" data-d="1" aria-label="Plus de séries">+</button></span></div>
  <label>${t?'Durée':'Répétitions'}</label><div><span class="step"><button data-r="${i}" data-d="-1" aria-label="Moins">−</button><span>${esc(t?(s0.sec||0)+' s':(s0.reps||0))}</span><button data-r="${i}" data-d="1" aria-label="Plus">+</button></span></div>
  ${!t&&e.charge?`<label>Charge</label><div><span class="step"><button data-k="${i}" data-d="-1" aria-label="Moins de charge">−</button><span>${s0.kg===''||s0.kg==null?'—':nf(s0.kg)+' kg'}</span><button data-k="${i}" data-d="1" aria-label="Plus de charge">+</button></span></div>`:''}
  ${!t?`<label>Rythme</label><div class="chips" style="padding:0;flex-wrap:wrap;gap:6px">${Object.entries(VIT).map(([kk,V])=>`<button class="chip${(it.tempo||tempoDefaut(e))===kk?' on':''}" data-tpi="${i}" data-val="${kk}" style="min-height:36px;padding:0 10px">${V.nom}</button>`).join('')}</div>`:''}
  <label>Repos</label><div class="chips" style="padding:0;flex-wrap:wrap;gap:6px">${[30,60,90,120,180].map(r=>`<button class="chip${+it.rest===r?' on':''}" data-rest="${i}" data-val="${r}" style="min-height:36px;padding:0 10px">${r<60?r+' s':String(r/60).replace('.',',')+' min'}</button>`).join('')}</div></div></div>`}).join(''):`<div class="empty" style="margin-top:12px">Ta séance est vide. Ajoute des exercices.</div>`}
 <button class="btn ghost w" id="more" style="margin-top:6px">+ Ajouter des exercices</button>
 <button class="btn p w" id="go" style="margin-top:10px" ${P.items.length?'':'disabled'}>Lancer la séance</button>
 <button class="btn w" id="savem" style="margin-top:10px" ${P.items.length?'':'disabled'}>${P.modeleId?'Mettre à jour le modèle':'Enregistrer comme modèle'}</button>`;
 const upd=()=>{save('plan');vPlan()};
 $('#back').onclick=$('#more').onclick=()=>go('build');
 $('#nom').oninput=e=>{P.nom=e.target.value;save('plan')};
 app.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>exInfo(exo(b.dataset.i),false));
 app.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>{const i=+b.dataset.up;if(i>0){[P.items[i-1],P.items[i]]=[P.items[i],P.items[i-1]];upd()}});
 app.querySelectorAll('[data-dn]').forEach(b=>b.onclick=()=>{const i=+b.dataset.dn;if(i<P.items.length-1){[P.items[i+1],P.items[i]]=[P.items[i],P.items[i+1]];upd()}});
 app.querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{P.items.splice(+b.dataset.rm,1);upd()});
 app.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const it=P.items[+b.dataset.s],d=+b.dataset.d;if(d>0&&it.sets.length<10)it.sets.push({...it.sets[it.sets.length-1]});if(d<0&&it.sets.length>1)it.sets.pop();upd()});
 app.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{const it=P.items[+b.dataset.r],e=exo(it.ex,it),d=+b.dataset.d;it.sets.forEach(s=>{if(e.mode==='temps')s.sec=Math.max(5,Math.min(600,(+s.sec||0)+d*5));else s.reps=Math.max(1,Math.min(100,(+s.reps||0)+d))});upd()});
 app.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const it=P.items[+b.dataset.k],d=+b.dataset.d;it.sets.forEach(s=>{const v=s.kg===''||s.kg==null?0:+s.kg;s.kg=Math.max(0,Math.round((v+d*2.5)*10)/10)||''});upd()});
 app.querySelectorAll('[data-rest]').forEach(b=>b.onclick=()=>{P.items[+b.dataset.rest].rest=+b.dataset.val;upd()});
 app.querySelectorAll('[data-tpi]').forEach(b=>b.onclick=()=>{P.items[+b.dataset.tpi].tempo=b.dataset.val;upd()});
 $('#go').onclick=()=>{if(!P.items.length)return;startRun(P.nom||autoNom(P.items),JSON.parse(JSON.stringify(P.items)),P.modeleId)};
 $('#savem').onclick=()=>{if(!P.items.length)return;const nom=(P.nom||autoNom(P.items)).trim();
  if(P.modeleId){const m=S.modeles.find(x=>x.id===P.modeleId);if(m){m.nom=nom;m.items=JSON.parse(JSON.stringify(P.items))}}
  else{const m={id:uid(),nom,items:JSON.parse(JSON.stringify(P.items))};S.modeles.push(m);P.modeleId=m.id}
  Promise.all([save('modeles'),save('plan')]).then(o=>{if(o.every(Boolean))toast('Modèle enregistré : '+nom)});vPlan()}}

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
/* ---------- DÉMOS DE L'IDOLE : fondu enchaîné entre 3 poses (haut, milieu, bas) ----------
   DEMOS[famille][g|f] = dossier dans img/demo/ contenant haut.webp, milieu.webp, bas.webp.
   La position y (0 = haut, 1 = bas) du mode guidé pilote l'opacité des 3 couches. */
const DEMOS={'Pompe':{g:'pompe_g',f:'pompe_f',r:'2/1'},'Squat':{g:'squat_g',f:'squat_f',r:'2/3'},'Fente':{g:'fente_g',f:'fente_f',r:'2/3',im:['haut','q1','q2','bas'],k:[0,.3,.8,1]},'Charnière de hanche':{g:'charniere_g',f:'charniere_f',r:'11/20',im:['haut','q1','q2','bas'],k:[0,.3,.65,1]}};
const DEMO_EXCLUS={'8.4':'tenu : chaise au mur, posture statique'}; // ANO7c : compatibilité par exercice, pas par famille seule
// Lot 4 (décision de Kenny du 23/12/2026) : « DÉMONSTRATION EXACTE UNIQUEMENT », aussi dans les écrans actuels. Une démonstration n'est
// affichée que si l'inventaire audité (entrainement/demonstrations.js) dit que ces images montrent réellement CET exercice. Sinon, et
// aussi si l'inventaire n'est pas chargé, c'est le repli : l'âme du joueur, immobile, avec les vraies consignes de l'exercice, jamais
// présentée comme une démonstration. Aucune image n'est retirée de l'app. Pour revenir à l'affichage par famille : DEMO_EXACTE_SEULE=false.
const DEMO_EXACTE_SEULE=true;
const demoExacte=e=>{try{const I=window.QuestDemonstrations;return!!(I&&typeof I.affichable==='function'&&I.affichable(String(e.id)))}catch(x){return false}};
// Repli du mode guidé : l'âme immobile et les consignes « Exécution » et « Points clés » du catalogue, telles quelles.
const consignesDe=e=>(Array.isArray(e.lignes)?e.lignes:[]).filter(x=>Array.isArray(x)&&/^(exécution|points clés)/i.test(String(x[0])));
function repliHTML(e){const l=consignesDe(e);
 return`<div class="drepli" id="grepli"><img src="${ameSrc(S.profil.corps,'front')}" alt="Ton âme"><div class="small"><b>Suis les consignes et le rythme. Démonstration indisponible.</b>${l.map(([a,b])=>`<span><b>${esc(a)} :</b> ${esc(b)}</span>`).join('')}</div></div>`}
function demoDe(e){if(!e||e.mode==='temps'||DEMO_EXCLUS[e.id])return null;if(DEMO_EXACTE_SEULE&&!demoExacte(e))return null;const d=DEMOS[e.famille];if(!d)return null;const sx=(S.profil.corps||'').startsWith('fille_')?'f':'g';return d[sx]?{dir:d[sx],r:d.r||'2/1',im:d.im||['haut','milieu','bas'],k:d.k||[0,.5,1]}:null}
function demoHTML(d,id){return`<div class="idole" id="${id}" style="aspect-ratio:${d.r}">${d.im.map((n,i)=>`<img src="img/demo/${d.dir}/${n}.webp" alt="" data-k="${d.k[i]}" style="opacity:${i?0:1}">`).join('')}</div>`}
function demoPos(el,y){if(!el)return;const im=[...el.children];y=Math.max(0,Math.min(1,y));
 const k=im.map(m=>+m.dataset.k);im.forEach((m,i)=>{let o=0;if(y===k[i])o=1;else if(i>0&&y>k[i-1]&&y<k[i])o=(y-k[i-1])/(k[i]-k[i-1]);else if(i<k.length-1&&y>k[i]&&y<k[i+1])o=(k[i+1]-y)/(k[i+1]-k[i]);m.style.opacity=o.toFixed(3)})}
function demoBoucle(el,e){if(!el)return()=>{};const ph=phasesOf(e,tempoDefaut(e)),cyc=ph.reduce((a,p)=>a+p.d,0),start=(FAM[e.famille]||['E'])[0]==='E'?0:1;let raf=0,t0=performance.now(),on=true;
 const f=now=>{if(!on||!el.isConnected)return;demoPos(el,posAt(ph,start,((now-t0)/1000)%cyc));raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f);return()=>{on=false;cancelAnimationFrame(raf)}}
function posAt(ph,start,r){let j=0;while(j<ph.length-1&&r>=ph[j].d){r-=ph[j].d;j++}const p=ph[j],f=Math.min(1,r/p.d),ease=f<.5?2*f*f:1-((-2*f+2)**2)/2;
 if(p.k==='e')return start===0?ease:1-ease;if(p.k==='c')return start===0?1-ease:ease;return p.k==='b'?(start===0?1:0):(start===0?0:1)}
/* ---------- SÉANCE EN COURS (lot 1C) ----------
   L'interface lit l'état du contrôleur de séance (seance.js) et lui envoie des commandes. Elle ne tient AUCUN temps métier :
   décompte, effort, pause, cible, repos et points de reprise sont dans le contrôleur. Le rendu (fondu de l'âme, compteur, voix, sons)
   lit l'instantané du contrat de rendu v1, à sa propre cadence ; il ne valide rien et ne compte rien. */
const C=window.QuestSeance;
let revVue=0,cleRun='',arrets=[];
const num0=v=>v===''||v==null||!Number.isFinite(+v)?null:+v;
function nouvelleSerie(it,e){const l=it.sets[it.sets.length-1]||{},k=l.done&&l.cibleAuDepart?l.cibleAuDepart:{reps:num0(l.reps),kg:num0(l.kg),sec:num0(l.sec)};
 const s=e.mode==='temps'?{sec:k.sec!=null?String(k.sec):''}:{reps:k.reps!=null?String(k.reps):'',kg:k.kg!=null?String(k.kg):''};s.done=false;return C.preparerSerie(s,e.mode,true)}
// Commande au contrôleur : séance, révision vue à l'écran, identifiant d'opération. Une commande périmée ou rejouée est refusée sans effet.
function cmd(nom,args,op){const A=S.active;if(!A)return Promise.resolve({ok:false,motif:'aucune_seance'});
 return C.exec(nom,Object.assign({sessionId:A.id,rev:revVue,op:op||C.nouvelleOp()},args||{})).then(r=>{
  if(!r.ok){if(r.motif==='perime'){toast('Données modifiées dans une autre fenêtre de Quest : cette action n\'est pas enregistrée ici. Mise à jour…');arreterOverlays()} // l'écran se recharge (onglet périmé) ; l'action refusée est gardée et montrée au démarrage
   else if(r.motif==='ailleurs'){toast('Une série est en cours dans une autre fenêtre de Quest : termine-la là-bas.');syncRun(true)}
   else if(r.motif==='ecriture'){toast('Pas enregistré : le téléphone a refusé d\'écrire. Rien n\'est validé : réessaie.');syncRun(true)} // état remis comme avant : l'écran est refait sur cet état
   else if(r.motif==='valeurs')toast('Valeur impossible : vérifie le nombre saisi');
   else if(r.motif==='revision'||r.motif==='operation_repetee'||r.motif==='etat')syncRun(true)}
  return r})}
function cleEtat(){const A=S.active;if(!A)return'';const E=A.effort,it=A.items[A.cur];return[C.etat(A),A.cur,E?E.serieId+':'+E.etat+':'+(E.motif||'')+(C.ailleurs()?':ailleurs':''):'',it?it.sets.map(s=>s.done?1:s.etat==='passee'?2:0).join(''):''].join('|')}
function syncRun(force){if(screen!=='run'||!S.active){arreterOverlays();return}const k=cleEtat();if(force||k!==cleRun)vRun()}
function arreterOverlays(){arrets.forEach(f=>{try{f()}catch(e){}});arrets=[];document.querySelectorAll('#seff,#rest').forEach(x=>x.remove());g4Synchroniser()}
function signalSeance(type){if(type==='depart'){ton(880,.15);vib(80)}else if(type==='cible'){bip(2);vib([80,60,80])}else if(type==='repos_fini'){bip(3);vib([120,80,120])}}
function lireCible(i,it,t){const g=f=>{const inp=app.querySelector(`input[data-n="${i}"][data-f="${f}"]`);return inp?inp.value.replace(',','.').replace(/[^0-9.]/g,''):undefined};
 const v={};const r=g(t?'sec':'reps'),k=g('kg');if(r!==undefined)v[t?'sec':'reps']=r;if(k!==undefined)v.kg=k;return v}
function demarrerSerie(i,mode){unlockAudio();const A=S.active,it=curItem(),e=exo(it.ex,it),s=it.sets[i];if(!s)return;
 const vit=it.tempo||tempoDefaut(e),start=(FAM[e.famille]||['E'])[0]==='E'?0:1,dec=C.DECOMPTES.includes(+S.profil.decompte)?+S.profil.decompte:C.DECOMPTE_DEFAUT;
 const go2=()=>cmd('demarrer',{serieId:s.id,mode,phases:mode==='guide'?phasesOf(e,vit):null,tempo:vit,depart:start,decompte:dec});
 const v=lireCible(i,it,e.mode==='temps'); // ce qui est saisi dans la ligne devient la cible de cette série (réglage hors effort)
 const diff=Object.keys(v).some(k=>String(s[k]??'')!==v[k]);
 if(diff)cmd('regler',{serieId:s.id,valeurs:v}).then(r=>{if(r.ok)go2()});else go2()}
// Textes de la pause et de la confirmation : les mêmes pour l'écran actuel et pour l'écran du lot 4 (étape 4-C).
function textePause(E,t){const R=E.reprise,abs=['masquage','pagehide','suspension'].includes(E.motif);
 return E.motif==='fermeture'?(t?`Quest s'est fermé pendant l'effort. Durée sûre : <b>${Math.round(R.connuMs/1000)} s</b>.${R.maxMs>R.connuMs+999?` Entre ${Math.round(R.connuMs/1000)} s et ${Math.round(R.maxMs/1000)} s : Quest ne sait pas.`:''}${R.horlogeRecule?' L\'heure du téléphone a reculé : rien n\'est ajouté.':''}`:`Quest s'est fermé pendant la série guidée. <b>${E.cycles}</b> répétition${E.cycles>1?'s':''} comptée${E.cycles>1?'s':''} jusqu'au dernier point sûr.`)
   :abs?(t?'Série en pause.':`Quest est passé en arrière-plan : la série est en pause. Rien n'a été compté pendant l'absence. <b>${E.cycles}</b> répétition${E.cycles>1?'s':''} comptée${E.cycles>1?'s':''}${E.cycles<E.cible.reps?' ; la répétition commencée reprendra au début':''}.`):'Série en pause.'}
function textesConfirmation(E,t){const R=E.reprise;return[E.mode==='guide'?`Répétitions guidées : <b>${E.cycles}</b> sur ${E.cible.reps}. Si tu en as fait un autre nombre, corrige.`:`Objectif : ${E.cible.sec} s.`,
  t&&E.incertainMs?`Dont environ ${Math.round(E.incertainMs/1000)} s pendant que Quest était en arrière-plan : durée estimée, à confirmer ou corriger.`:'',t&&R&&R.maxMs>R.connuMs+999?`Durée sûre ${Math.round(R.connuMs/1000)} s, au plus ${Math.round(R.maxMs/1000)} s.`:'',
  t&&E.ambiguMs>999?`Durée sûre : <b>${Math.round(E.accMs/1000)} s</b>. Pendant que Quest était en arrière-plan, l'heure du téléphone a avancé d'environ ${Math.round(E.ambiguMs/1000)} s de plus que le chronomètre (téléphone en veille, ou heure changée) : Quest ne peut pas savoir, rien n'est ajouté. Si tu as continué l'effort, corrige.`:''].filter(Boolean)}
// Lot 4, étape 4-C : nouveaux écrans d'effort et de repos, seulement si la bascule du nouvel Entraînement est allumée et si composants et scène sont chargés.
function ecrans4C(){try{const QE=window.QuestEntrainement,X=window.QuestEcrans;return QE&&QE.actif()&&X&&X.pret()?X:null}catch(e){return null}}
// Lot 4 (contre-audit du lot 4-C) : RETOUR DU TÉLÉPHONE pendant un écran d'effort ou de repos du NOUVEL Entraînement (bascule allumée).
// Tant qu'un tel écran est affiché, une entrée d'historique « de garde » est posée. Retour : ferme d'abord le dialogue ouvert par-dessus
// (consignes, question, réglages) ; sinon, pendant l'effort, met la série en pause (la commande du bouton Pause, rien d'autre) ; sinon rien.
// Ce geste ne ferme jamais l'écran et ne quitte jamais la séance. Avec les écrans actuels (bascule éteinte), rien n'est posé ni écouté.
// Même prudence que pour le menu (m01Histo) : jamais de pushState ni de back() tant qu'un retrait est en cours, ici ou là.
const G4_JETON='g4.'+Math.random().toString(36).slice(2),g4={attente:false,minuteur:0,garde:0};
const g4Ecran=()=>{const o=document.querySelector('#seff.qe-ecran,#rest.qe-ecran,#qbilan[data-feuille],#qliste[data-feuille]');return o&&o.isConnected?o:null}; // 4-D : aussi pendant qu'une fenêtre (détails du bilan, liste des exercices) est ouverte
addEventListener('quest:feuille',()=>g4Synchroniser());
const g4Notre=()=>{try{const st=history.state;return!!(st&&st.questG4===G4_JETON)}catch(e){return false}};
function g4Synchroniser(){clearTimeout(g4.minuteur);g4.minuteur=setTimeout(()=>{if(g4.attente||m01Histo.attente)return g4Synchroniser();
  const notre=g4Notre(),ecran=!!g4Ecran();
  try{if(ecran&&!notre)history.pushState({questG4:G4_JETON},'');
   else if(!ecran&&notre){g4.attente=true;clearTimeout(g4.garde);g4.garde=setTimeout(()=>{g4.attente=false},1500);history.back()}}catch(e){g4.attente=false}},200)}
addEventListener('popstate',()=>{if(g4.attente){g4.attente=false;clearTimeout(g4.garde);g4Synchroniser();return} // notre retrait
 if(m01Histo.attente)return;                                    // retrait du menu en cours : ce n'est pas un retour du joueur
 const o=g4Ecran();
 if(g4Notre()){if(!o)g4Synchroniser();return}                     // arrivée SUR notre entrée (elle était restée sous une autre) : sans écran, elle est retirée
 if(!o)return;
 if(o.id==='qbilan'||o.id==='qliste'){try{o.fermerDessus()}catch(e){console.error(e)}return} // 4-D : le retour ferme la fenêtre ouverte, rien d'autre ; la garde a été consommée
 try{history.pushState({questG4:G4_JETON},'')}catch(e){}           // la garde est reposée : l'écran reste
 try{if(o.fermerDessus&&o.fermerDessus())return;const p=o.dataset.etat==='effort'?o.querySelector('#epause'):null;if(p)p.click()}catch(e){console.error(e)}});
const joueurScene=()=>({sexe:S.profil.corps.startsWith('fille')?'f':'g',corps:S.profil.corps,image:ameSrc(S.profil.corps,'front')});
function basculerVoix(){S.profil.voix=S.profil.voix===false;save('profil');if(S.profil.voix===false)try{speechSynthesis.cancel()}catch(e){}return S.profil.voix!==false}
function prochaineSerie(){const A=S.active,it=curItem(),e=exo(it.ex,it),j=it.sets.findIndex(s=>!s.done&&s.etat!=='passee');if(j<0)return null;const s=it.sets[j],t=e.mode==='temps',vit=it.tempo||tempoDefaut(e);
 return{texte:`${e.nom} · série ${j+1} : ${t?s.sec+' s':s.reps+' reps'+(+s.kg?' × '+nf(s.kg)+' kg':'')}`,temps:t,sec:s.sec,reps:s.reps,kg:s.kg,charge:!!e.charge,inconnu:!!e.inconnu,
  rythmes:t?null:Object.entries(VIT).map(([cle,V])=>({cle,nom:V.nom,choisi:vit===cle})),modeGarde:t?null:(C.modePrefere(A,A.cur)==='libre'?'libre (✓)':'guidé')}}
function effortOverlay(){const A=S.active,E=A&&A.effort,x=E&&A.items[E.ii];if(!E||!x)return;const e=exo(x.ex,x),si=x.sets.findIndex(s=>s.id===E.serieId),s=x.sets[si];if(!s)return;
 const t=E.mode==='temps',V=VIT[E.tempo]||VIT.controle,CC=2*Math.PI*46;let o=null;
 // lot 4, étape 4-C : avec la bascule, l'écran est composé par entrainement/ecrans.js ; les commandes et le rendu ci-dessous restent les mêmes (mêmes identifiants)
 const X=ecrans4C();if(X){try{o=X.effort({exercice:{id:e.id,nom:e.nom,famille:e.famille,mode:e.mode,charge:!!e.charge},joueur:joueurScene(),consignes:consignesDe(e),serie:{numero:si+1,total:x.sets.length},etat:E.etat,mode:E.mode,cible:E.cible,cycles:E.cycles||0,propose:E.propose||{},
   textes:{pause:E.etat==='pause'?textePause(E,t):'',confirmation:E.etat==='confirmation'?textesConfirmation(E,t):[]},voix:{active:()=>S.profil.voix!==false,basculer:basculerVoix},instantane:()=>C.instantane(),fmtT})}catch(err){console.error(err);o=null}}
 if(!o){o=document.createElement('div');o.className='over'+(E.mode==='guide'?' guide':'');o.id='seff';
 const tete=`<div class="lbl">${esc(e.nom)} · série ${si+1}${E.mode==='guide'?' · '+esc(V.nom.toLowerCase()):''}</div>`;
 const ring=`<div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="#2b2140" stroke-width="6"/><circle id="arc" cx="50" cy="50" r="46" fill="none" stroke="#5be3a1" stroke-width="6" stroke-linecap="round" stroke-dasharray="${CC}"/></svg><div class="n" id="rn"></div></div>`;
 const d=demoDe(e),scene=E.mode==='guide'?`<div class="gstage"><div class="gtrack"><div class="gdot" id="gdot"></div></div><div class="gmid"><div class="gword" id="gw">Prêt</div><div class="gcount"><b id="gn">${E.cycles||0}</b><span>/ ${E.cible.reps}</span></div></div></div>
 ${d?demoHTML(d,'gid'):(DEMO_EXACTE_SEULE?repliHTML(e):'')+'<div class="small gnote" id="gnote">Suis le rythme : le mot et le repère te guident.</div>'}`:'';
 const voixB=`<button class="btn sm ghost" id="gvoix">${S.profil.voix===false?'Voix coupée':'Voix active'}</button>`;
 if(E.etat==='decompte')o.innerHTML=tete+(E.mode==='guide'?scene:ring)+`<div class="lbl">Départ dans <b id="dct"></b></div><div class="row"><button class="btn sm ghost" id="eann">Annuler</button>${E.mode==='guide'?voixB:''}</div>`;
 else if(E.etat==='effort'&&!t)o.innerHTML=tete+scene+`<button class="btn p" id="gstop" style="min-width:230px">Je m'arrête</button><div class="row"><button class="btn sm ghost" id="epause">Pause</button>${voixB}<button class="btn sm ghost" id="gcancel">Annuler la série</button></div>`;
 else if(E.etat==='effort')o.innerHTML=tete+ring+`<div class="lbl">Objectif : ${E.cible.sec} s</div><button class="btn p" id="stop" style="min-width:220px">J'ai fini</button><div class="row"><button class="btn sm ghost" id="epause">Pause</button><button class="btn sm ghost" id="cancel">Annuler</button></div>`;
 else if(E.etat==='pause'){const msg=textePause(E,t);
  o.innerHTML=tete+(t?ring:'')+`<h3>En pause</h3><p class="small" style="max-width:340px">${msg}</p><button class="btn p" id="ereprendre" style="min-width:220px">Reprendre</button><div class="row"><button class="btn sm" id="estop">Terminer la série</button><button class="btn sm ghost" id="eann">Annuler la série</button></div>`}
 else if(E.etat==='confirmation'){const p=E.propose||{},P=textesConfirmation(E,t).map(x=>`<p class="small">${x}</p>`);
  o.innerHTML=tete+`<h3>Confirme ta série</h3>${P[0]}
  ${P.slice(1).join('')}
  <div class="row" style="gap:10px;justify-content:center"><label class="small">${t?'Secondes':'Répétitions'}<input class="txt" style="width:96px;margin-top:4px" id="cv" inputmode="numeric" value="${esc(t?p.sec:p.reps)}"></label>${!t?`<label class="small">Charge (kg)<input class="txt" style="width:96px;margin-top:4px" id="ckg" inputmode="decimal" value="${esc(p.kg??'')}" placeholder="${e.charge?'kg':'PDC'}"></label>`:''}</div>
  <button class="btn p" id="cok" style="min-width:220px">Valider la série</button><button class="btn sm ghost" id="eann">Ne pas valider</button>`}}
 document.body.appendChild(o);if(o.demarrer){try{o.demarrer()}catch(err){console.error(err)}arrets.push(o.detruire);g4Synchroniser()}
 const B=(id,f)=>{const b=o.querySelector('#'+id);if(b){const op=C.nouvelleOp();b.onclick=()=>f(op)}};
 // mêmes identifiants qu'avant le lot 1C pour les boutons qui existaient (gstop, gcancel, stop, cancel)
 ['eann','gcancel','cancel'].forEach(id=>B(id,op=>{try{speechSynthesis.cancel()}catch(e){}cmd('annuler',{},op)}));B('epause',op=>{try{speechSynthesis.cancel()}catch(e){}cmd('pause',{motif:'manuel'},op)});
 B('ereprendre',op=>{unlockAudio();cmd('reprendre',{},op)});['estop','gstop','stop'].forEach(id=>B(id,op=>{try{speechSynthesis.cancel()}catch(e){}cmd('arreter',{},op)}));
 B('cok',op=>{const v=o.querySelector('#cv').value.replace(',','.').replace(/[^0-9.]/g,''),kg=o.querySelector('#ckg');
  cmd('confirmer',{serieId:s.id,valeurs:t?{sec:v}:{reps:v,kg:kg?kg.value.replace(',','.').replace(/[^0-9.]/g,''):''}},op).then(r=>{if(!r.ok)return;
   if(E.mode==='guide')dire(r.source==='guide'?'Bravo, série validée':'Série validée');bip(1);if(r.dernier)askFinish(true)})});
 const gv=o.querySelector('#gvoix');if(gv)gv.onclick=ev=>{S.profil.voix=S.profil.voix===false;save('profil');ev.target.textContent=S.profil.voix===false?'Voix coupée':'Voix active';if(S.profil.voix===false)try{speechSynthesis.cancel()}catch(e){}};
 if(E.etat==='decompte'||E.etat==='effort'||E.etat==='pause')arrets.push(rendu(o,E,e))}
// RENDU (contrat v1) : lit l'instantané, met à jour l'affichage, la voix et les sons. Il ne modifie jamais l'état sportif.
// En cas d'erreur du rendu, il s'arrête et laisse un affichage neutre : le moteur continue (1C-11).
function rendu(o,E,e){let raf=0,on=true,der='',cdv=-1;const ph=E.phases||[],CC=2*Math.PI*46;
 const dot=o.querySelector('#gdot'),gw=o.querySelector('#gw'),gn=o.querySelector('#gn'),gid=o.querySelector('#gid'),rn=o.querySelector('#rn'),arc=o.querySelector('#arc'),dct=o.querySelector('#dct');
 const f=()=>{if(!on||!o.isConnected)return;try{const v=C.instantane();
   if(v.state==='countdown'){const c=Math.ceil(v.countdownRemainingMs/1000);if(dct)dct.textContent=c+' s';if(gw)gw.textContent=String(c);if(c!==cdv){cdv=c;if(E.mode==='guide')dire(String(c));ton(660);vib(60)}
    if(E.mode==='guide'&&v.poseProgress!=null){if(dot)dot.style.top=(v.poseProgress*100)+'%';demoPos(gid,v.poseProgress)}}
   else if(E.mode==='guide'&&v.phaseId){const j=ph.findIndex(p=>p.k===v.phaseId),p=ph[j]||{};if(gn)gn.textContent=v.completedCycles;if(dot)dot.style.top=(v.poseProgress*100)+'%';demoPos(gid,v.poseProgress);
    const key=v.cycleIndex+':'+v.phaseId;if(v.state==='active'&&key!==der){der=key;if(gw)gw.textContent=p.w||'';o.dataset.k=v.phaseId;
     if(v.phaseId==='c'){ton(990,.1);vib(40)}else if(v.phaseId==='e')ton(520,.1);
     if(j===0){if(v.cycleIndex<2)dire(p.w);else dire(String(v.cycleIndex));if(v.cycleIndex===E.cible.reps-1&&E.cible.reps>2)setTimeout(()=>dire('Dernière !'),400)}else if(v.cycleIndex<2&&p.k!=='h'&&p.k!=='b')dire(p.w)}}
   else if(v.protocole==='temps'&&rn&&v.elapsedMs!=null){const tot=Math.max(1,(v.target&&v.target.sec)||30)*1000,left=tot-v.elapsedMs;rn.textContent=left>0?fmtT(Math.ceil(left/1000)):'+'+fmtT(Math.floor(-left/1000));if(arc)arc.setAttribute('stroke-dashoffset',String(CC*Math.min(1,v.elapsedMs/tot)))}
   if(v.state==='active'||v.state==='countdown')raf=requestAnimationFrame(f)}
  catch(err){console.error(err);on=false;const n=o.querySelector('#gnote')||gw;if(n)n.textContent='Affichage du rythme indisponible : la série continue, arrête-la quand tu as fini.'}};
 raf=requestAnimationFrame(f);return()=>{on=false;cancelAnimationFrame(raf)}}
function restOverlay(){const A=S.active,st=C.etat(A);if(st!=='repos'&&st!=='repos_pause')return;const CC=2*Math.PI*46;
 const it=curItem(),e=exo(it.ex,it),j=it.sets.findIndex(s=>!s.done&&s.etat!=='passee'),s=j>=0?it.sets[j]:null,t=e.mode==='temps',vit=it.tempo||tempoDefaut(e);
 // lot 4, étape 4-C : avec la bascule, l'écran est composé par entrainement/ecrans.js ; les commandes ci-dessous restent les mêmes (mêmes identifiants)
 let o=null;const X=ecrans4C();if(X){try{o=X.repos({etat:st,joueur:joueurScene(),serie:{faites:it.sets.filter(q=>q.done).length,total:it.sets.length},total:()=>A.restTot,instantane:()=>C.instantane(),fmtT,prochain:s?prochaineSerie:null})}catch(err){console.error(err);o=null}}
 const neuf=!!o;if(!o){o=document.createElement('div');o.className='over';o.id='rest';
 o.innerHTML=`<div class="lbl">Repos${st==='repos_pause'?' en pause':''}</div><div class="ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="none" stroke="#2b2140" stroke-width="6"/><circle id="arc" cx="50" cy="50" r="46" fill="none" stroke="#a855f7" stroke-width="6" stroke-linecap="round" stroke-dasharray="${CC}" stroke-dashoffset="0"/></svg><div class="n" id="rn">0:00</div></div>
 ${s?`<div class="lbl">Ensuite : ${nextLabel()}</div>${!t?`<div class="small" id="rmode">Mode gardé : ${C.modePrefere(A,A.cur)==='libre'?'libre (✓)':'guidé'}</div>`:''}<div class="row" style="gap:10px;justify-content:center;flex-wrap:wrap"><label class="small">${t?'Secondes':'Répétitions'}<input class="txt" style="width:86px;margin-top:4px" id="nv" inputmode="numeric" value="${esc(t?s.sec:s.reps)}"></label>${!t&&!e.inconnu?`<label class="small">Charge (kg)<input class="txt" style="width:86px;margin-top:4px" id="nkg" inputmode="decimal" value="${esc(s.kg)}" placeholder="${e.charge?'kg':'PDC'}"></label>`:''}</div>
 ${!t?`<div class="row" style="gap:6px;flex-wrap:wrap;justify-content:center">${Object.entries(VIT).map(([kk,V])=>`<button class="chip${vit===kk?' on':''}" data-ntp="${kk}" style="min-height:34px;padding:0 12px">${V.nom}</button>`).join('')}</div>`:''}`:''}
 <div class="row"><button class="btn" id="m15">− 15 s</button><button class="btn" id="rpause">${st==='repos_pause'?'Reprendre':'Pause'}</button><button class="btn" id="p15">+ 15 s</button></div><button class="btn p" id="skip" style="min-width:200px">Passer le repos</button>`}
 document.body.appendChild(o);
 const tick=neuf?()=>o.tic():()=>{const v=C.instantane(),left=(v.restRemainingMs||0)/1000;const rn=o.querySelector('#rn');if(rn)rn.textContent=fmtT(Math.ceil(left));o.querySelector('#arc').setAttribute('stroke-dashoffset',String(CC*(1-Math.max(0,left)/Math.max(1,A.restTot||1))))};
 if(neuf){try{o.demarrer()}catch(err){console.error(err)}arrets.push(o.detruire);g4Synchroniser()}else{const tk=setInterval(tick,250);tick();arrets.push(()=>clearInterval(tk))}
 const B=(id,f)=>{const b=o.querySelector('#'+id);if(b){const op=C.nouvelleOp();b.onclick=()=>f(op)}};
 o.querySelector('#m15').onclick=()=>cmd('repos',{action:'ajuster',deltaS:-15}).then(tick);o.querySelector('#p15').onclick=()=>cmd('repos',{action:'ajuster',deltaS:15}).then(tick); // chaque appui compte
 B('rpause',op=>cmd('repos',{action:st==='repos_pause'?'reprendre':'pause'},op));B('skip',op=>cmd('repos',{action:'passer'},op));
 if(s){const reg=()=>{const v={},a=o.querySelector('#nv').value.replace(',','.').replace(/[^0-9.]/g,''),k=o.querySelector('#nkg');v[t?'sec':'reps']=a;if(k)v.kg=k.value.replace(',','.').replace(/[^0-9.]/g,'');cmd('regler',{serieId:s.id,valeurs:v}).then(r=>{if(r.ok){const l=o.querySelector('.lbl+.ring~.lbl');if(l)l.innerHTML='Ensuite : '+nextLabel();if(o.apresReglage)o.apresReglage()}})};
  o.querySelector('#nv').onchange=reg;const k=o.querySelector('#nkg');if(k)k.onchange=reg;
  o.querySelectorAll('[data-ntp]').forEach(b=>b.onclick=()=>cmd('regler',{serieId:s.id,tempo:b.dataset.ntp}).then(r=>{if(r.ok){o.querySelectorAll('[data-ntp]').forEach(x=>x.classList.toggle('on',x===b))}}))}}
function corrigerSerie(i){const A=S.active,it=curItem(),e=exo(it.ex,it),s=it.sets[i],t=e.mode==='temps';if(!s||!s.done)return;const r=s.resultat||{},src=r.source||(s.declare?'declare':s.guide?'guide':'');
 const op1=C.nouvelleOp(),op2=C.nouvelleOp(),SRC={guide:'guidée',guide_corrige:'guidée, corrigée',libre:'libre',temps:'chronométrée',temps_estime:'chronométrée, durée estimée',temps_corrige:'chronométrée, corrigée',declare:'déclarée',corrige:'corrigée'};
 modal(`<h3>Série ${i+1} : ${esc(e.nom)}</h3><p class="small" style="margin-top:6px">Série ${SRC[src]||'validée'}${r.cyclesGuides!=null?' · '+r.cyclesGuides+' répétition'+(r.cyclesGuides>1?'s':'')+' guidée'+(r.cyclesGuides>1?'s':''):''}${s.cibleAuDepart?' · objectif '+(t?(s.cibleAuDepart.sec??'?')+' s':(s.cibleAuDepart.reps??'?')+' reps'):''}. Tu peux la corriger jusqu'à la fin de la séance.</p>
 <div class="row" style="gap:10px;margin-top:10px"><label class="small grow">${t?'Secondes':'Répétitions'}<input class="txt" id="xv" inputmode="numeric" value="${esc(t?s.sec:s.reps)}"></label>${!t?`<label class="small grow">Charge (kg)<input class="txt" id="xkg" inputmode="decimal" value="${esc(s.kg)}" placeholder="${e.charge?'kg':'PDC'}"></label>`:''}</div>
 <div style="display:grid;gap:10px;margin-top:16px"><button class="btn p" id="xok">Enregistrer la correction</button><button class="btn" id="xret">Retirer la validation</button><button class="btn ghost" data-close>Fermer</button></div>`,(m,c)=>{
  m.querySelector('#xok').onclick=()=>{const v=m.querySelector('#xv').value.replace(',','.').replace(/[^0-9.]/g,''),k=m.querySelector('#xkg');
   cmd('corriger',{serieId:s.id,valeurs:t?{sec:v}:{reps:v,kg:k?k.value.replace(',','.').replace(/[^0-9.]/g,''):''}},op1).then(r=>{if(r.ok){c();toast('Série corrigée');vRun()}else if(r.motif==='identique')c()})};
  m.querySelector('#xret').onclick=()=>cmd('retirer',{serieId:s.id},op2).then(r=>{if(r.ok){c();vRun()}})})}
function startRun(nom,items,modeleId){
 {const n=nbInconnus(items);if(n){if(n===items.length)return toast('Les exercices de cette séance sont temporairement indisponibles. Rien n\'est effacé.');
  toast(n+' exercice'+(n>1?'s':'')+' temporairement indisponible'+(n>1?'s':'')+' : laissé'+(n>1?'s':'')+' de côté pour cette séance');items=items.filter(it=>EXI[it.ex])}} // le modèle ou le brouillon d'origine n'est pas modifié
 // une seule séance active : la reprise est proposée d'abord, le remplacement doit être demandé explicitement
 if(S.active){modal(`<h3>Une séance est déjà en cours</h3><p class="small" style="margin-top:6px">« ${esc(S.active.nom||'Séance')} » n'est pas terminée. La remplacer effacerait ses séries non terminées.</p><div style="display:grid;gap:10px;margin-top:16px"><button class="btn p" id="srep">Reprendre la séance en cours</button><button class="btn" id="srem">La remplacer</button><button class="btn ghost" data-close>Annuler</button></div>`,(m,c)=>{m.querySelector('#srep').onclick=()=>{c();go('run','train')};m.querySelector('#srem').onclick=()=>{c();S.active=null;startRun(nom,items,modeleId)}});return}
 unlockAudio();const FRAIS=['id','etat','resultat','resultatRetire','validationId','revision','valide','cibleAuDepart','cibleInitiale','cibleModifiee','cibleCourante','declare','ts','mode','effort','cotes','importe'];
 S.active={id:uid(),nom,modeleId:modeleId||null,debut:Date.now(),cur:0,rev:0,ops:[],items:items.map(it=>{const e=exo(it.ex,it);return{ex:it.ex,rest:it.rest,tempo:it.tempo,sets:it.sets.map(s=>{const n={...s,done:false,guide:undefined};FRAIS.forEach(k=>delete n[k]);return C.preparerSerie(n,e.mode,true)})}}),restEnd:null,restTot:0,work:null,infos:false,effort:null};
 save('active');wakeOn();go('run','train')}
function curItem(){return S.active.items[S.active.cur]}
// Lot 4, étape 4-D : séance en cours (exercice courant, liste des exercices) et bilan composés avec les composants 4-A, derrière la
// bascule. L'app donne des textes déjà établis et branche les commandes avec le MÊME code que pour les écrans actuels (mêmes
// identifiants). Module absent, incomplet ou en erreur : écrans actuels.
function ecrans4D(){try{const QE=window.QuestEntrainement,X=window.QuestEcransD;return QE&&QE.actif()&&X&&X.pret()?X:null}catch(e){return null}}
const exosListe=A=>A.items.map(x=>{const ee=exo(x.ex,x);return{nom:ee.inconnu?'Exercice indisponible':ee.nom,faites:x.sets.filter(q=>q.done).length,total:x.sets.length,fait:x.sets.every(q=>q.done)}});
function listeCtx(A,it,e,o){const t=e.mode==='temps',j=it.sets.findIndex(x=>!x.done&&x.etat!=='passee'),vit=it.tempo||tempoDefaut(e),d=demoDe(e),b=o.best;let demo=null;
 if(d){const z=document.createElement('div');z.innerHTML=demoHTML(d,'rDemo');demo=z.firstElementChild}
 return{nom:A.nom,duree:fmtT((Date.now()-A.debut)/1000),courant:A.cur,exercices:exosListe(A),demo,
  exercice:{nom:e.nom,muscles:e.muscles,temps:t,record:b?(b.u==='1RM'?nf(b.v)+' kg (1RM estimé)':b.u==='s'?b.v+' s':b.v+' reps'):null,consignes:e.lignes,consignesOuvertes:!!A.infos},
  guide:!t&&!o.allDone&&j>=0?{rythmes:Object.entries(VIT).map(([cle,V])=>({cle,nom:V.nom,choisi:vit===cle})),rythmeTexte:tempoTxt(e,vit),libre:C.modePrefere(A,A.cur)==='libre',serie:j+1,reps:it.sets[j].reps||'',aide:'L\'app te donne le rythme et compte avec toi (+20 % d\'XP). À la fin, tu confirmes ou corriges. Tu peux aussi valider une série à la main.'}:null,
  series:it.sets.map((s,i)=>{const l=o.last&&o.last[i],src=s.resultat&&s.resultat.source,k0=s.cibleAuDepart;
   return{i,n:i+1,faite:!!s.done,passee:s.etat==='passee',valeur:t?s.sec:s.reps,kg:s.kg,indication:e.charge?'kg':'PDC',
    mention:s.done?(s.declare?'déclarée':/corrige/.test(src||'')?(s.guide?'guidé, corrigé':'corrigée'):s.guide?'guidé':src==='temps_estime'?'estimée':'validée'):s.etat==='passee'?'passée':'',
    avant:l?(t?l.sec+' s':(l.reps+(+l.kg?' × '+nf(l.kg)+' kg':''))):null,
    objectif:s.done&&k0&&(t?k0.sec!=null&&String(k0.sec)!==String(s.sec):k0.reps!=null&&String(k0.reps)!==String(s.reps))?(t?k0.sec+' s':String(k0.reps)):null}}),
  retirer:it.sets.length>1&&jSuppr(it)>=0,repos:it.rest,decomptes:C.DECOMPTES.map(x=>({valeur:x,texte:x?x+' s':'aucun',choisi:o.dec===x})),
  precedent:A.cur>0,suivant:A.cur<A.items.length-1?'Exercice suivant':'Finir la séance',suivantPrincipal:!!o.allDone,passer:!o.allDone,
  note:(d?'':t?'Exercice tenu : pas d\'animation de mouvement pour l\'instant. ':'Pas encore d\'animation exacte de ce mouvement : ton âme reste immobile, suis les consignes. ')+(t?'':'PDC = poids du corps (laisse le champ de charge vide).')}}
function listePoser(r,A){app.replaceChildren(r);arrets.push(()=>{try{r.detruire()}catch(e){}});try{r.demarrer()}catch(e){}
 r.querySelectorAll('[data-aller]').forEach(b=>b.onclick=()=>{const i=+b.dataset.aller;if(!(i>=0&&i<A.items.length))return;if(i===A.cur){r.fermerDessus();return}A.cur=i;save('active');vRun();window.scrollTo(0,0)})} // même geste que « Précédent » / « Suivant », répété
function bilanCtx(s){const d=dureeSe(s),x=xpTotal(),{n}=niveau(x),de=100*(n-1)**2,a=100*n**2,faits=(s.items||[]).filter(it=>(it.sets||[]).some(q=>q&&q.done)),rec=s.records||[];
 return{nom:s.nom,date:s.debut?fmtD(s.debut):'date inconnue',joueur:joueurScene(),duree:d&&d.entrainementMs!=null?fmtT(d.entrainementMs/1000):null,exercices:faits.length,series:nbS(s),
  xp:Number.isFinite(s.xp)?s.xp:null,xpTexte:Number.isFinite(s.xp)?nf(s.xp):null,niveau:{n,xp:x,de,a,texte:nf(x)+' / '+nf(a)+' XP'},
  records:rec.length?(rec.length>1?rec.length+' records battus':'1 record battu'):null,modele:!s.modeleId,
  details:{xp:(s.xpDetail||[]).map(([l,v])=>[String(l),'+'+v]),bareme:'Barème d\'expérience provisoire, à calibrer.',
   exercices:faits.map(it=>{const e=exo(it.ex,it),t=e.mode==='temps';return{nom:e.inconnu?'Exercice indisponible':e.nom,series:it.sets.filter(q=>q&&q.done).map(q=>t?q.sec+' s':q.reps+(+q.kg?' × '+nf(q.kg)+' kg':' reps')).join(' · ')}}),
   volume:+s.volume>0?nf(+s.volume)+' kg':null,
   records:rec.map(r=>exo(r.ex).nom+' : '+(r.u==='1RM'?nf(r.v)+' kg de 1RM estimé (avant '+nf(r.avant)+')':r.u==='s'?r.v+' s (avant '+r.avant+')':r.v+' reps (avant '+r.avant+')')),
   attente:depenseEnAttente(s)}}}
function vRunIndispo(A,it){const n=it.sets.filter(s=>s.done).length; // C1 : exercice absent du catalogue pendant une séance en cours
 let neuf=null;const XD=ecrans4D();if(XD){try{neuf=XD.liste({nom:A.nom,duree:fmtT((Date.now()-A.debut)/1000),courant:A.cur,exercices:exosListe(A),exercice:{nom:'Exercice temporairement indisponible',indisponible:`Cet exercice (référence ${it.ex}) ne figure pas dans le catalogue de cette version de Quest. Ses ${it.sets.length} série${it.sets.length>1?'s':''} ${it.sets.length>1?'sont gardées telles quelles':'est gardée telle quelle'}${n?' ('+n+' déjà validée'+(n>1?'s':'')+')':''} : rien n'est effacé. Elles ne rapportent pas d'XP tant que l'exercice est indisponible.`},
  precedent:A.cur>0,suivant:A.cur<A.items.length-1?'Exercice suivant':'Finir la séance',suivantPrincipal:true})}catch(err){console.error('[quest] séance en cours 4-D',err);neuf=null}}
 if(neuf)listePoser(neuf,A);else app.innerHTML=`<div class="runhd"><div><div class="small">${esc(A.nom)}</div><div class="clock" id="clk">${fmtT((Date.now()-A.debut)/1000)}</div></div><button class="btn sm ghost" id="fin">Terminer</button></div>
 <div class="dots">${A.items.map((x,i)=>`<i class="${i===A.cur?'c':x.sets.every(s=>s.done)?'d':''}"></i>`).join('')}</div>
 <div class="card" id="indispo" style="margin-top:14px"><div class="small">Exercice ${A.cur+1} sur ${A.items.length}</div><h3>Exercice temporairement indisponible</h3>
 <p class="small" style="margin-top:6px">Cet exercice (référence ${esc(it.ex)}) ne figure pas dans le catalogue de cette version de Quest. Ses ${it.sets.length} série${it.sets.length>1?'s':''} ${it.sets.length>1?'sont gardées telles quelles':'est gardée telle quelle'}${n?' ('+n+' déjà validée'+(n>1?'s':'')+')':''} : rien n'est effacé. Elles ne rapportent pas d'XP tant que l'exercice est indisponible.</p></div>
 <div class="row" style="margin-top:14px"><button class="btn ghost" id="prev" ${A.cur?'':'disabled'} aria-label="Exercice précédent">←</button><button class="btn p grow" id="next">${A.cur<A.items.length-1?'Exercice suivant →':'Finir la séance'}</button></div>`;
 render.tick=setInterval(()=>{const c=$('#clk');if(c)c.textContent=fmtT((Date.now()-A.debut)/1000)},1000);
 $('#prev').onclick=()=>{if(A.cur>0){A.cur--;save('active');vRun()}};
 $('#next').onclick=()=>{if(A.cur<A.items.length-1){A.cur++;save('active');vRun();window.scrollTo(0,0)}else askFinish()};
 $('#fin').onclick=askFinish}
const jSuppr=it=>{for(let j=it.sets.length-1;j>=0;j--){const s=it.sets[j],E=S.active&&S.active.effort;if(s&&!s.done&&!s.valide&&s.etat!=='confirmee'&&s.etat!=='partielle'&&!(E&&E.serieId===s.id))return j}return -1}; // « − Série » : dernière série PRÉVUE seulement
function vRun(){arreterOverlays();const A=S.active;if(!A)return go('home');if(C.migrer(A,id=>{const x=EXI[id];return x?x.mode:null}))save('active'); // séance posée par une autre version : identifiants ajoutés, rien d'autre
 revVue=A.rev||0;cleRun=cleEtat();const it=curItem(),e=exo(it.ex,it);if(e.inconnu)return vRunIndispo(A,it);const k=S.profil.corps,v=bestView(e),t=e.mode==='temps';
 const last=lastSets(e.id),best=bestBefore(e.id,Date.now()+1);
 const dots=A.items.map((x,i)=>`<i class="${i===A.cur?'c':x.sets.every(s=>s.done)?'d':''}"></i>`).join('');
 const allDone=it.sets.every(s=>s.done||s.etat==='passee'),dec=C.DECOMPTES.includes(+S.profil.decompte)?+S.profil.decompte:C.DECOMPTE_DEFAUT;
 let neuf=null;const XD=ecrans4D();if(XD){try{neuf=XD.liste(listeCtx(A,it,e,{last,best,allDone,dec}))}catch(err){console.error('[quest] séance en cours 4-D',err);neuf=null}}
 if(neuf)listePoser(neuf,A);else app.innerHTML=`<div class="runhd"><div><div class="small">${esc(A.nom)}</div><div class="clock" id="clk">${fmtT((Date.now()-A.debut)/1000)}</div></div><button class="btn sm ghost" id="fin">Terminer</button></div>
 <div class="dots">${dots}</div>
 <div class="runtop"><div class="ame" id="rAme">${ameSVG(k,v,lightsFor(e,v))}</div><div><div class="small">Exercice ${A.cur+1} sur ${A.items.length}</div><h1 style="font-size:22px">${esc(e.nom)}</h1>
 <div class="small">${esc(e.muscles)}</div>${best?`<div class="small" style="margin-top:4px">Ton record : <span class="rec">${best.u==='1RM'?nf(best.v)+' kg (1RM estimé)':best.u==='s'?best.v+' s':best.v+' reps'}</span></div>`:''}
 <button class="btn sm ghost" id="tinf" style="margin-top:8px">${A.infos?'Masquer':'Voir'} les consignes</button></div></div>
 ${demoDe(e)?`<div class="dbox">${demoHTML(demoDe(e),'rDemo')}<div class="small">Ton âme te montre le mouvement · fais-le avec elle en série guidée</div></div>`:''}
 ${A.infos?`<div class="infos">${e.lignes.map(([a,b])=>`<p><b>${esc(a)} :</b> ${esc(b)}</p>`).join('')}</div>`:''}
 ${!t&&!allDone?(()=>{const vit=it.tempo||tempoDefaut(e),j=it.sets.findIndex(x=>!x.done&&x.etat!=='passee');return`<div class="gbox"><div class="row" style="gap:6px;flex-wrap:wrap"><span class="small" style="margin-right:4px">Rythme</span>${Object.entries(VIT).map(([kk,V])=>`<button class="chip${vit===kk?' on':''}" data-tp="${kk}" style="min-height:34px;padding:0 12px">${V.nom}</button>`).join('')}<span class="small">${tempoTxt(e,vit)}</span></div>
 ${C.modePrefere(A,A.cur)==='libre'?`<div class="small" id="mlibre" style="margin-top:10px">Mode gardé : <b>libre</b>. Fais ta série, puis valide-la avec ✓ dans le tableau.</div><button class="btn sm ghost w" id="ggo" style="margin-top:8px">▶ Repasser en guidé · série ${j+1} · ${esc(it.sets[j].reps||'')} reps</button>`:`<button class="btn p w" id="ggo" style="margin-top:10px">▶ Série ${j+1} guidée · ${esc(it.sets[j].reps||'')} reps</button><div class="small" style="margin-top:6px">L'app te donne le rythme et compte avec toi (+20 % d'XP). À la fin, tu confirmes ou corriges. Tu peux aussi valider à la main avec ✓.</div>`}</div>`})():''}
 <table class="sets"><thead><tr><th>#</th><th>Dernière fois</th><th>${t?'Secondes':'Reps'}</th>${!t?'<th>kg</th>':''}<th></th></tr></thead><tbody>
 ${it.sets.map((s,i)=>{const l=last&&last[i];const prev=l?(t?l.sec+' s':(l.reps+(+l.kg?' × '+nf(l.kg):''))):'—';
  const src=s.resultat&&s.resultat.source,tag=s.done?(s.declare?'déclarée':/corrige/.test(src||'')?(s.guide?'guidé, corrigé':'corrigée'):s.guide?'guidé':src==='temps_estime'?'estimée':''):s.etat==='passee'?'passée':'',k0=s.cibleAuDepart,obj=s.done&&k0&&(t?k0.sec!=null&&String(k0.sec)!==String(s.sec):k0.reps!=null&&String(k0.reps)!==String(s.reps))?`<div class="gtag">obj. ${t?k0.sec+' s':k0.reps}</div>`:'',ro=s.done?' readonly':'';
  return`<tr class="${s.done?'done':''}${s.etat==='passee'?' passee':''}"><td>${i+1}${tag?`<div class="gtag">${tag}</div>`:''}</td><td class="prev">${prev}</td>
  <td><input inputmode="numeric" pattern="[0-9]*" data-f="${t?'sec':'reps'}" data-n="${i}" value="${esc(t?s.sec:s.reps)}" aria-label="${t?'Secondes':'Répétitions'} série ${i+1}"${ro}>${obj}</td>
  ${!t?`<td><input inputmode="decimal" data-f="kg" data-n="${i}" value="${esc(s.kg)}" placeholder="${e.charge?'kg':'PDC'}" aria-label="Charge série ${i+1}"${ro}></td>`:''}
  <td><button class="ok" data-ok="${i}" aria-label="${s.done?'Corriger':'Valider'} la série ${i+1}">${s.done?'✎':t?'▶':'✓'}</button></td></tr>`}).join('')}</tbody></table>
 <div class="row" style="margin-top:6px"><button class="btn sm ghost" id="adds">+ Série</button>${it.sets.length>1&&jSuppr(it)>=0?`<button class="btn sm ghost" id="rms">− Série</button>`:''}<div class="grow"></div><span class="small">Repos ${it.rest} s</span></div>
 <div class="row" style="margin-top:6px;gap:6px;flex-wrap:wrap"><span class="small" style="margin-right:4px">Décompte avant la série</span>${C.DECOMPTES.map(d=>`<button class="chip${dec===d?' on':''}" data-dec="${d}" style="min-height:32px;padding:0 10px">${d?d+' s':'aucun'}</button>`).join('')}</div>
 <div class="row" style="margin-top:14px"><button class="btn ghost" id="prev" ${A.cur?'':'disabled'} aria-label="Exercice précédent">←</button><button class="btn ${allDone?'p':''} grow" id="next">${A.cur<A.items.length-1?'Exercice suivant →':'Finir la séance'}</button></div>
 ${!allDone?`<div class="row" style="margin-top:8px"><button class="btn sm ghost" id="pass">Passer l'exercice</button></div>`:''}
 <div class="note">${demoDe(e)?'':e.mode==='temps'?'Exercice tenu : pas d\'animation de mouvement pour l\'instant. ':DEMO_EXACTE_SEULE?'Pas encore d\'animation exacte de ce mouvement : ton âme reste immobile, suis les consignes. ':`Famille « ${esc(e.famille||'—')} » : l'animation de ton âme pour ce mouvement arrivera avec les images. `}PDC = poids du corps (laisse vide).</div>`;
 demoBoucle($('#rDemo'),e);
 render.tick=setInterval(()=>{const c=$('#clk');if(c)c.textContent=fmtT((Date.now()-A.debut)/1000)},1000);
 labels(k).then(()=>{const a=$('#rAme');if(a&&screen==='run')a.innerHTML=ameSVG(k,v,lightsFor(e,v))});
 app.querySelectorAll('input[data-f]').forEach(inp=>inp.onchange=()=>{const s=it.sets[+inp.dataset.n];if(!s||s.done)return;cmd('regler',{serieId:s.id,saisie:true,valeurs:{[inp.dataset.f]:inp.value.replace(',','.').replace(/[^0-9.]/g,'')}})}); // saisie du tableau = résultat à confirmer ; l'objectif affiché avant reste l'objectif (contrat, D04)
 app.querySelectorAll('[data-ok]').forEach(b=>{const op=C.nouvelleOp();b.onclick=()=>{unlockAudio();const i=+b.dataset.ok,s=it.sets[i];if(!s)return;
  if(s.done)return corrigerSerie(i); // D17 : correction (ou retrait) avant la clôture
  if(t)return demarrerSerie(i,'temps');
  const v=lireCible(i,it,false);if(!(+v.reps>0)){toast('Indique le nombre de répétitions');return}
  cmd('confirmer',{serieId:s.id,valeurs:v},op).then(r=>{if(r.ok&&r.dernier)askFinish(true)})}});
 $('#adds').onclick=()=>{it.sets.push(nouvelleSerie(it,e));save('active');vRun()};
 app.querySelectorAll('[data-dec]').forEach(b=>b.onclick=()=>{S.profil.decompte=+b.dataset.dec;save('profil');vRun()}); // D08 : préférence gardée
 $('#pass')&&($('#pass').onclick=()=>confirmBox('Passer cet exercice ? Tes séries validées restent ; les autres ne comptent pas.','Passer',()=>cmd('passer',{ii:A.cur}).then(r=>{if(!r.ok)return;if(r.dernier)askFinish();else{vRun();window.scrollTo(0,0)}})));
 $('#rms')&&($('#rms').onclick=()=>{const j=jSuppr(it);if(j<0||it.sets.length<2)return;cmd('supprimerSerie',{serieId:it.sets[j].id}).then(r=>{if(r.ok)vRun()})}); // jamais une série validée (le contrôleur refuse aussi)
 $('#tinf').onclick=()=>{A.infos=!A.infos;save('active');vRun()};
 app.querySelectorAll('[data-tp]').forEach(b=>b.onclick=()=>{it.tempo=b.dataset.tp;save('active');vRun()});
 $('#ggo')&&($('#ggo').onclick=()=>{const j=it.sets.findIndex(x=>!x.done&&x.etat!=='passee');if(j<0)return;demarrerSerie(j,'guide')});
 $('#prev').onclick=()=>{if(A.cur>0){A.cur--;save('active');vRun()}};
 $('#next').onclick=()=>{if(A.cur<A.items.length-1){A.cur++;save('active');vRun();window.scrollTo(0,0)}else askFinish()};
 $('#fin').onclick=askFinish;
 const st=C.etat(A);if(st==='repos'||st==='repos_pause')restOverlay();else if(A.effort){if(C.ailleurs())ailleursNote();else effortOverlay()}}
// Série tenue par une autre fenêtre de Quest (deux onglets) : pas de minuteur ici, rien n'y est compté ; cette fenêtre se met à jour quand l'autre écrit.
function ailleursNote(){const d=document.createElement('div');d.className='card';d.id='ailleurs';d.style.marginBottom='12px';d.innerHTML='<b>Série en cours dans une autre fenêtre de Quest.</b><div class="small" style="margin-top:4px">Termine-la là-bas. Si cette fenêtre-là est fermée, la série est reprise ici, en pause, au bout de quelques secondes.</div>';app.prepend(d)}
function nextLabel(){const A=S.active,it=curItem(),e=exo(it.ex,it),j=it.sets.findIndex(s=>!s.done&&s.etat!=='passee');if(j<0)return'';const s=it.sets[j];
 return`${esc(e.nom)} · série ${j+1} : ${e.mode==='temps'?s.sec+' s':s.reps+' reps'+(+s.kg?' × '+nf(s.kg)+' kg':'')}`}
// D12 : la séance se clôt avec les SEULES séries confirmées. Aucun bouton ne valide le reste d'office ; une série faite sans l'app se
// déclare volontairement, valeurs explicites cochées une par une (provenance « déclarée », hors classement).
function askFinish(auto){const A=S.active;if(!A)return;if(A.effort)return toast('Termine ou annule d\'abord la série en cours');
 const dispo=A.items.filter(it=>EXI[it.ex]),n=dispo.reduce((a,it)=>a+it.sets.filter(s=>s.done).length,0),reste=[];dispo.forEach(it=>it.sets.forEach(s=>{if(!s.done)reste.push([it,s])}));const left=reste.length;
 if(!n){confirmBox('Aucune série validée. Abandonner la séance ?','Abandonner',async()=>{if(A.items.some(it=>!EXI[it.ex]&&it.sets.some(x=>x.done)))await D.mettreDeCote('active','séance abandonnée : séries d\'un exercice temporairement indisponible',A); // C1 : jamais effacées en silence
   S.active=null;save('active');wakeOff();go('home')});return}
 if(auto&&!left){modal(`<h3>Dernière série validée 💪</h3><p class="small">Tu peux terminer, ou ajouter une série si tu as encore de l'énergie.</p><div class="row" style="margin-top:16px"><button class="btn ghost grow" id="plus1">+ Une série</button><button class="btn p grow" id="yes">Terminer</button></div>`,(m,c)=>{m.querySelector('#yes').onclick=()=>{c();finish()};m.querySelector('#plus1').onclick=()=>{c();const it=curItem();it.sets.push(nouvelleSerie(it,exo(it.ex,it)));save('active');vRun()}});return}
 if(!left)return confirmBox('Terminer la séance ?','Terminer',finish);
 modal(`<h3>Terminer maintenant ?</h3><p class="small">${left} série${left>1?'s':''} pas validée${left>1?'s':''} : ${left>1?'elles ne comptent pas':'elle ne compte pas'}. Seules tes séries validées sont gardées.</p><div style="display:grid;gap:10px;margin-top:16px"><button class="btn p" id="yes">Terminer avec mes séries validées</button><button class="btn" id="decl">J'ai fait des séries sans l'app : les déclarer</button><button class="btn ghost" data-close>Continuer la séance</button></div>`,(m,c)=>{
  m.querySelector('#yes').onclick=()=>{c();finish()};
  m.querySelector('#decl').onclick=()=>{c();declarerSeries(reste)}})}
function declarerSeries(reste){const op=C.nouvelleOp();
 modal(`<h3>Déclarer des séries</h3><p class="small" style="margin-top:6px">Coche seulement les séries que tu as vraiment faites et indique ce que tu as fait. Elles comptent comme des séries déclarées (hors classement).</p>
 <div style="display:grid;gap:8px;margin-top:10px">${reste.map(([it,s],k)=>{const e=exo(it.ex,it),t=e.mode==='temps',i=it.sets.indexOf(s);return`<div class="card" style="padding:10px"><label class="row" style="gap:8px"><input type="checkbox" data-dk="${k}"><b class="grow">${esc(e.nom)} · série ${i+1}</b></label><div class="row" style="gap:8px;margin-top:6px"><label class="small grow">${t?'Secondes':'Répétitions'}<input class="txt" data-dv="${k}" inputmode="numeric" value="${esc(t?s.sec:s.reps)}"></label>${!t?`<label class="small grow">Charge (kg)<input class="txt" data-dkg="${k}" inputmode="decimal" value="${esc(s.kg)}" placeholder="${e.charge?'kg':'PDC'}"></label>`:''}</div></div>`}).join('')}</div>
 <div style="display:grid;gap:10px;margin-top:14px"><button class="btn p" id="dok">Déclarer et terminer</button><button class="btn ghost" data-close>Annuler</button></div>`,(m,c)=>{
  m.querySelector('#dok').onclick=()=>{const L=[];reste.forEach(([it,s],k)=>{if(!m.querySelector(`[data-dk="${k}"]`).checked)return;const t=exo(it.ex,it).mode==='temps',v=m.querySelector(`[data-dv="${k}"]`).value.replace(',','.').replace(/[^0-9.]/g,''),kg=m.querySelector(`[data-dkg="${k}"]`);
    L.push({serieId:s.id,valeurs:t?{sec:v}:{reps:v,kg:kg?kg.value.replace(',','.').replace(/[^0-9.]/g,''):''}})});
   if(!L.length)return toast('Coche au moins une série, ou annule');
   cmd('declarer',{series:L},op).then(r=>{if(r.ok){c();finish()}})}})}
/* FIN DE SÉANCE À EFFET UNIQUE (lot 1B, C4). Contrat : docs/lot1b_protection/CONTRATS_IDEMPOTENCE.md
 * Verrou : une seule fin de séance à la fois pour tous les onglets (verrou du navigateur, relâché tout seul si l'onglet meurt).
 *          Sous le verrou, l'onglet vérifie qu'il est à jour ; périmé, il ne produit rien, se recharge et reprend la demande.
 * ORDRE (audit de clôture, B02 et B03) : la séance est ENREGISTRÉE d'abord ; ses effets ne sont donnés qu'ensuite. Une séance qui
 * n'a pas pu être enregistrée ne laisse donc rien derrière elle : ni journal du corps, ni file du classement, ni envoi au serveur.
 * Phase A : l'intention et l'heure de fin sont notées dans le registre localStorage « quest_fin_seances » (ligne « debut »).
 * Phase C : UNE transaction IndexedDB qui AJOUTE la séance à l'historique enregistré, retire la séance en cours et marque la quête
 *           d'éveil sur le profil enregistré (store.modifier) : un autre onglet qui écrit au même moment n'est pas écrasé.
 *           Refusée par IndexedDB ET par le secours : rien n'est annoncé, la ligne du registre est retirée, la séance reste ouverte
 *           telle quelle. Le joueur peut la modifier, l'abandonner ou réessayer : tout repart de zéro, avec une nouvelle heure de fin.
 * Phase B : effets, donnés pour la séance ENREGISTRÉE seulement, par les abonnés de « seance:terminee » (journal du corps, file du
 *           classement). Chaque abonné ne compte une séance qu'UNE fois (moteur.js range sa contribution sous l'identifiant de la
 *           séance, arbitrage A1 ; la file ne garde que la meilleure série par exercice) : ils peuvent être redonnés sans risque.
 *           La ligne ne passe à « effets » que si le journal du corps a CONFIRMÉ l'enregistrement.
 * Une transaction IndexedDB ne couvre pas localStorage. Coupure entre C et B, ou journal refusé : la séance est dans
 * l'historique avec une ligne « debut », reprendreEffets() donne ses effets au démarrage suivant.
 * ARBITRAGE FINAL (décision 2, double panne). Une séance encore « en cours » avec une ligne « debut » peut venir de deux histoires que
 * rien ne distingue : une coupure entre A et C (le joueur avait demandé la fin), ou un refus de la phase C suivi d'un refus du retrait de
 * la ligne (le joueur a lu « elle reste ouverte »). Elle n'est donc JAMAIS terminée d'office : au démarrage, reprendreFin() pose la
 * question (« La garder ouverte » / « Terminer la séance », même heure de fin que la demande d'origine). Tant que l'app reste ouverte,
 * le retrait de la ligne est réessayé (retirerLigne). Un nouvel essai demandé par le joueur ne reprend jamais une ligne « debut ».
 * CHAQUE écriture est vérifiée. Registre refusé : la séance n'est pas terminée, elle reste ouverte. Le barème d'XP est inchangé. */
const REPRISE=Symbol('reprise au démarrage'),REG_K='quest_fin_seances',APRES_K='quest_apres_recharge',CONNUS_A=['id','nom','modeleId','debut','cur','items','restEnd','restTot','work','infos','rev','ops','effort','restPause','restSignale','dernierMode'],CONNUS_IT=['ex','rest','tempo','sets','dernierMode']; // lot 1C : l'état de travail du contrôleur ne va pas dans l'historique
const regLire=()=>{try{const r=JSON.parse(localStorage.getItem(REG_K)||'{}');return r&&typeof r==='object'&&!Array.isArray(r)?r:{}}catch(e){return{}}};
const regEcrire=r=>{for(const[k,v]of Object.entries(r))if(!v||!(Date.now()-v.fin<60*864e5))delete r[k];try{localStorage.setItem(REG_K,JSON.stringify(r));return true}catch(e){return false}};
const champsEnPlus=(o,connus)=>Object.fromEntries(Object.entries(o).filter(([k])=>!connus.includes(k))); // C1 : un champ inconnu (autre version) traverse la fin de séance
const sousVerrou=(nom,fn)=>{try{if(navigator.locks&&navigator.locks.request)return navigator.locks.request(nom,fn)}catch(e){}return Promise.resolve().then(fn)}; // navigateur sans verrou : même chemin, sans exclusion entre onglets
const adopter=(cible,src)=>{for(const k of Object.keys(cible))delete cible[k];return Object.assign(cible,src)}; // remplace le contenu sans changer l'objet
let finEnCours=false;
function finish(reprise){reprise=reprise===REPRISE;const A=S.active;if(!A||finEnCours)return Promise.resolve(false);
 const deja=S.seances.find(s=>s.id===A.id);
 if(deja){S.active=null;save('active');wakeOff();ui.last=deja.id;go('resume','train');return Promise.resolve(false)} // déjà dans l'historique : aucun effet n'est rejoué
 if(store.perime){rechargerPerime();return Promise.resolve(false)} // onglet déjà su périmé (une écriture vient d'être refusée) : rien n'est produit, l'action est à refaire après la mise à jour
 finEnCours=true;store.occuper(1);
 return sousVerrou('quest-fin-seance',async()=>{
  // Un autre onglet a écrit depuis le chargement de celui-ci (il a peut-être terminé cette séance) : rien n'est produit ici.
  // L'onglet se recharge, puis reprend la demande sur l'état enregistré.
  if(!(await store.aJour())){if(!reprise)try{sessionStorage.setItem(APRES_K,JSON.stringify({fin:A.id}))}catch(e){}return false}
  return finir(A,reprise)}).catch(e=>{console.error(e);return false}).finally(()=>{finEnCours=false;store.occuper(-1)})}
async function finir(A,reprise){
 const reg=regLire(),l0=reg[A.id]||null,ligne=l0&&(reprise||l0.e!=='debut')?l0:null, // une ligne « debut » laissée par un essai refusé n'est pas reprise par un nouvel essai du joueur : il repart de zéro
  fin=ligne&&Number.isFinite(ligne.fin)?ligne.fin:Date.now(); // reprise : même heure de fin, donc même séance
 let xp=0,nb=0,vol=0,bonusG=0;const xpM={},records=[],det=[];
 for(const it of A.items){const e=exo(it.ex,it);if(e.inconnu)continue; // exercice indisponible : séries gardées, aucune XP ni record inventés
  const d=it.sets.filter(s=>s.done);if(!d.length)continue;const z=zonesOf(e);
  for(const s of d){let g=Math.round(XP.serie*XP.tier[e.tier||1]);if(s.guide){const b=Math.round(g*(XP.guide-1));bonusG+=b;g+=b}xp+=g;nb++;if(+s.kg>0&&+s.reps>0)vol+=s.kg*s.reps;for(const[m,w]of Object.entries(z))xpM[m]=(xpM[m]||0)+g*w}
  const b=bestBefore(e.id,A.debut);let top=null;for(const s of d){const p=perf(e,s);if(!top||(p.u===top.u&&p.v>top.v)||(p.u==='1RM'&&top.u!=='1RM'))top=p}
  if(b&&top&&top.u===b.u&&top.v>b.v+1e-9){records.push({ex:e.id,v:top.v,u:top.u,avant:b.v});xp+=XP.record}}
 det.push(['Séries validées',xp]);
 if(bonusG)det.push(['Bonus mode guidé (+20 %)',bonusG]);
 if(records.length)det.push(['Records battus',records.length*XP.record]);
 if(nb>=3){xp+=XP.fin;det.push(['Séance terminée',XP.fin])}
 const jours=new Set(S.seances.filter(s=>s.fin>=fin-7*864e5).map(s=>day(s.debut)));jours.add(day(A.debut));const reg7=Math.min(7,jours.size)*XP.jour;xp+=reg7;det.push([`Régularité (${jours.size} jour${jours.size>1?'s':''} actif${jours.size>1?'s':''} sur 7)`,reg7]);
 det[0][1]=nb?Math.round(det[0][1]-records.length*XP.record-bonusG):0;
 const se={...champsEnPlus(A,CONNUS_A),id:A.id,nom:A.nom,modeleId:A.modeleId,debut:A.debut,fin,items:A.items.map(it=>({...champsEnPlus(it,CONNUS_IT),ex:it.ex,rest:it.rest,sets:it.sets})),xp:Math.round(xp),xpDetail:det,xpMuscles:Object.fromEntries(Object.entries(xpM).map(([k,v])=>[k,Math.round(v)])),records,nbSeries:nb,volume:Math.round(vol)};
 // quête d'éveil : même règle et même montant qu'avant, mais appliquée ici, pour être enregistrée avec la séance dans la même transaction
 const q=S.profil.quete,eveil=!!(q&&!q.faite&&fin<=q.fin&&se.nbSeries>=1);if(eveil){se.xp+=q.xp;se.xpDetail.push(['Quête : '+q.nom,q.xp])}
 // Phase A, vérifiée : la ligne doit être relue telle qu'elle a été écrite. Sinon rien n'est commencé.
 const premiere=!ligne;
 if(premiere){reg[A.id]={fin,e:'debut'};const relu=regEcrire(reg)&&regLire()[A.id];if(!relu||relu.fin!==fin){echecFin(A,'Le téléphone a refusé d\'écrire (stockage local plein ou indisponible).');return false}}
 const aDonner=premiere||ligne.e==='debut'; // effets pas encore donnés (première fois, ou reprise d'une ligne restée à « debut »)
 // Texte du résumé (« contribution du jour ») : calculé AVANT l'écriture, sans rien enregistrer, pour être rangé dans la séance par la même transaction.
 if(!se.corps){try{const M=Quest.moteur;if(M&&S.profil.poids)se.corps=aDonner&&M.apercuSeance?M.apercuSeance(se):M.gainsDuJour()}catch(e){console.error(e)}}
 if(eveil)q.faite=true;
 S.seances.push(se);S.active=null;wakeOff();
 // Phase C : la séance est AJOUTÉE à ce qui est enregistré ; rien n'est réécrit depuis la mémoire de cet onglet.
 const r=await store.modifier(['seances','active','profil'],lu=>{const H=Array.isArray(lu.seances)?lu.seances:[];if(H.some(s=>s&&s.id===se.id))return null; // déjà enregistrée
  const p=JSON.parse(JSON.stringify(lu.profil&&typeof lu.profil==='object'&&!Array.isArray(lu.profil)?lu.profil:S.profil));if(eveil&&p.quete&&typeof p.quete==='object')p.quete.faite=true; // copie : « lu » reste ce qui est enregistré (base du secours si l'écriture échoue)
  return{seances:H.concat([se]),active:lu.active&&lu.active.id!==se.id?lu.active:null,profil:p}});
 if(r.ok&&!r.persiste){ // ni IndexedDB ni le secours n'ont pris la séance : elle n'est PAS annoncée comme enregistrée, elle reste ouverte
  S.seances=S.seances.filter(s=>s!==se);S.active=A;if(eveil)q.faite=false;wakeOn();
  if(premiere)retirerLigne(A.id,fin); // rien n'a été produit : l'intention est retirée (vérifié, réessayé si le téléphone refuse aussi cela) ; un nouvel essai repartira de la séance telle qu'elle sera alors
  echecFin(A,'Le téléphone a refusé d\'enregistrer la séance (stockage plein ou indisponible).');return false}
 const E=r.ecrit||r.lu;if(Array.isArray(E.seances))S.seances=E.seances;if(E.profil&&typeof E.profil==='object')adopter(S.profil,E.profil);S.active=r.ecrit?r.ecrit.active:null;
 // Phase B, seulement maintenant. Première fois, ou reprise d'une ligne restée à « debut » : les effets sont donnés à tous les abonnés,
 // pour la séance telle qu'elle est ENREGISTRÉE. Une séance déjà comptée par le journal du corps ne l'est pas une seconde fois.
 const rec=S.seances.find(s=>s&&s.id===se.id)||se;let effets=true,corps=null;
 // Sans Web Locks (copie isolée du 19/12) : si la transaction de CET onglet n'a rien ajouté (la séance était déjà enregistrée par un autre
 // onglet au même instant), c'est l'autre onglet qui donne les effets ; celui-ci ne les redonne pas (une seule émission).
 if(aDonner&&(r.ecrit||!premiere)){const d=donnerEffets(rec,fin);effets=d.effets;corps=d.corps}
 ui.last=se.id;go('resume','train');
 if(r.perime)try{sessionStorage.setItem(APRES_K,JSON.stringify({resume:se.id}))}catch(e){} // l'onglet va se recharger : le résumé sera réaffiché
 if(!effets)toast('Séance enregistrée. Le journal du corps n\'a pas pu être mis à jour : Quest réessaiera au prochain démarrage.');
 else if(!premiere)toast('Séance enregistrée après une interruption.');
 if(corps)await corps;
 return r.ok&&!r.secours}
// Effets d'une séance ENREGISTRÉE (phase B). Rend { effets : le journal du corps a confirmé, corps : écriture du texte du résumé ou null }.
// Le texte « contribution du jour » (se.corps) est normalement déjà dans la séance enregistrée (aperçu calculé avant l'écriture). S'il
// manquait (journal du corps créé à l'instant, reprise au démarrage), il est ajouté par une seconde écriture qui ne touche qu'à ce
// champ ; si elle échoue, seul ce texte manquera au résumé relu plus tard.
function donnerEffets(se,fin){const sans=!se.corps;hooks.emit('seance:terminee',se);const effets=journalConfirme(se.id);
 if(effets){const r=regLire();r[se.id]={fin,e:'effets'};regEcrire(r)}
 if(!se.corps){try{if(Quest.moteur&&S.profil.poids)se.corps=Quest.moteur.gainsDuJour()}catch(e){console.error(e)}} // texte du résumé, relu sans rien écrire
 const c=se.corps,corps=sans&&c?store.modifier(['seances'],lu=>{const H=Array.isArray(lu.seances)?lu.seances:[],i=H.findIndex(s=>s&&s.id===se.id);if(i<0||H[i].corps)return null;const n=H.slice();n[i]={...H[i],corps:c};return{seances:n}}).catch(e=>{console.error(e);return null}):null;
 return{effets,corps}}
// Le journal du corps a-t-il ENREGISTRÉ la contribution de cette séance ? (sans moteur actif, il n'y a rien à confirmer)
const journalConfirme=id=>{try{const M=Quest.moteur;return!(M&&M.actif&&M.actif())||!!M.seanceComptee(id)}catch(e){console.error(e);return false}};
// La séance n'a pas pu être terminée : on le dit, sans rien annoncer d'autre. Elle reste en cours, avec toutes ses séries.
function echecFin(A,cause){if(screen!=='run'){screen='run';tab='train'}render();
 if(document.getElementById('finko'))return;
 modal(`<h3>Séance non enregistrée</h3><p class="small" style="margin-top:6px">${esc(cause)} Ta séance n'est <b>pas terminée</b> : elle reste ouverte, avec toutes tes séries.</p><p class="small" style="margin-top:6px">Garde Quest ouvert, libère de la place sur le téléphone, puis réessaie.</p>
 <div class="row" style="margin-top:16px"><button class="btn ghost grow" data-close>Fermer</button><button class="btn p grow" id="finre">Réessayer</button></div>`,(m,c)=>{m.id='finko';m.querySelector('#finre').onclick=()=>{c();finish()}})}
// Au démarrage : redonne les effets d'une séance DÉJÀ dans l'historique dont la ligne de registre est restée à « debut » (le journal du
// corps n'avait pas confirmé). Sans risque de double compte : chaque abonné ne compte une séance qu'une fois.
function reprendreEffets(){const reg=regLire();for(const[id,l]of Object.entries(reg)){if(!l||l.e!=='debut')continue;const se=S.seances.find(s=>String(s.id)===id);if(!se)continue;
  donnerEffets(se,l.fin)}}
// Retire du registre la ligne « debut » d'une fin de séance refusée, et VÉRIFIE qu'elle n'y est plus. Si le téléphone refuse aussi cette
// écriture (double panne), le retrait est réessayé tant que l'app reste ouverte. Rend true quand la ligne n'y est plus.
function retirerLigne(id,fin,n=0){const rg=regLire(),l=rg[id];
 if(!l||l.e!=='debut'||l.fin!==fin||S.seances.some(s=>s.id===id))return true; // déjà retirée, remplacée par un nouvel essai, ou séance enregistrée depuis
 delete rg[id];if(regEcrire(rg)&&!regLire()[id])return true;
 if(n<40)setTimeout(()=>retirerLigne(id,fin,n+1),Math.min(30000,2000*(n+1)));return false}
// Au démarrage : retire une séance « en cours » qui est déjà dans l'historique ; termine celle dont les effets étaient déjà donnés (état
// laissé par l'ordre d'avant l'audit de clôture) ; pour une ligne restée à « debut », pose la question (jamais de fin d'office).
function reprendreFin(){const A=S.active;if(!A)return false;
 if(S.seances.some(s=>s.id===A.id)){S.active=null;save('active');wakeOff();if(screen==='run')go('home','train');return true}
 const l=regLire()[A.id];if(!l)return false;
 if(l.e!=='debut'){finish(REPRISE);return true}
 demanderFinAmbigue(A.id);return true}
// La question n'est posée qu'une fois le verrou obtenu (aucune fin de séance en cours dans un autre onglet) et l'onglet à jour.
function demanderFinAmbigue(id){sousVerrou('quest-fin-seance',async()=>{if(!(await store.aJour()))return; // un autre onglet vient d'écrire : celui-ci se recharge, et reposera la question s'il le faut
  const A=S.active,l=regLire()[id];if(!A||A.id!==id||!l||l.e!=='debut'||S.seances.some(s=>s.id===id)||document.getElementById('findoute'))return;
  modal(`<h3>Séance à confirmer</h3><p class="small" style="margin-top:6px">Quest s'est fermé, ou le téléphone a refusé d'écrire, pendant l'enregistrement de « ${esc(A.nom||'ta séance')} ». Elle n'a <b>pas été enregistrée</b> : elle est toujours ouverte, avec toutes tes séries.</p><p class="small" style="margin-top:6px">Que veux-tu faire ?</p>
  <div class="row" style="margin-top:16px"><button class="btn ghost grow" id="fingarder">La garder ouverte</button><button class="btn p grow" id="finterminer">Terminer la séance</button></div>`,(m,c)=>{m.id='findoute';
   m.querySelector('#fingarder').onclick=()=>{c();retirerLigne(id,l.fin)};
   m.querySelector('#finterminer').onclick=()=>{c();const a=S.active;if(!a||a.id!==id)return;
    const apres=a.items.some(it=>it.sets.some(s=>s.done&&s.ts>l.fin)); // des séries validées après la demande d'origine : c'est un nouvel essai, avec l'heure de maintenant
    finish(apres?undefined:REPRISE)}})}).catch(e=>console.error(e))}
// Après le rechargement d'un onglet périmé : reprend la fin de séance demandée, ou réaffiche le résumé qui était à l'écran.
function apresRecharge(){let ap=null;try{ap=JSON.parse(sessionStorage.getItem(APRES_K)||'null');sessionStorage.removeItem(APRES_K)}catch(e){}if(!ap)return;
 const id=ap.fin||ap.resume;if(ap.fin&&S.active&&S.active.id===ap.fin)return void finish();
 if(id&&S.seances.some(s=>s.id===id)){if(ap.fin)toast('Séance déjà terminée dans un autre onglet.');ui.last=id;go('resume','train')}}
/* ONGLET PÉRIMÉ (lot 1B). donnees.js prévient quand un autre onglet a modifié les données ou le journal du corps : cet onglet ne doit
 * plus rien écrire depuis sa mémoire. Visible, il se recharge (au plus 4 fois par minute, puis il le demande) ; caché, il attend d'être regardé.
 * CLÔTURE (A11) : le rechargement ne coupe jamais une action en cours et ne perd jamais une action en silence.
 *  - Il attend la fin d'une série guidée, d'un minuteur (.over), d'une fenêtre ouverte (.modal), d'une saisie au clavier, et de tout
 *    module qui l'a retenu par Quest.onglet.retenir() (prévu pour les interruptions du lot 1C ; relacher() le libère).
 *  - 'onglet:perime' est émis une fois, avant tout rechargement, pour qu'un module puisse mettre son état à l'abri.
 *  - Une écriture refusée parce que l'onglet était périmé est gardée (REFUS_K) : après le rechargement, apresRefus() la compare aux
 *    données enregistrées, la met de côté si elle en diffère et le dit au joueur. Si elle n'a pas pu être gardée, l'onglet ne se
 *    recharge pas seul : il l'explique et attend. */
// Compte des rechargements : par fenêtre. Deux cadres d'une même page (copie d'essai deux.html) partagent sessionStorage : sans le nom du cadre, ils se compteraient l'un l'autre.
const RECH_K='quest_recharges'+(window.name?':'+window.name:'');
const REFUS_K='quest_action_refusee',NOMS_CLES={profil:'ton profil',active:'ta séance en cours',seances:'ton historique de séances',modeles:'tes modèles de séance',plan:'ton brouillon de séance',courses:'tes courses',courseActive:'ta course en cours'};
let rechargePrevue=null,rechargeAttente=null,retenu=0,perimeEmis=false,refusNonGarde=null;
const actionEnCours=()=>{if(retenu>0)return true;if(document.querySelector('.over,.modal:not(#perime)'))return true;
 const a=document.activeElement;return!!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&!a.disabled)};
function fenetrePerime(texte){if(document.getElementById('perime'))return;
 modal(`<h3>Quest est ouvert ailleurs</h3><p class="small" style="margin-top:6px">${texte}</p><button class="btn p w" id="prl" style="margin-top:16px">Recharger</button>`,m=>{m.id='perime';m.querySelector('#prl').onclick=()=>{try{sessionStorage.removeItem(RECH_K)}catch(e){}location.reload()}})}
function rechargerPerime(motif){if(!perimeEmis){perimeEmis=true;hooks.emit('onglet:perime',{motif:motif||'données'})}
 if(rechargePrevue||document.visibilityState==='hidden')return;
 if(refusNonGarde){fenetrePerime(`Tes données viennent de changer dans un autre onglet ou une autre fenêtre de Quest. Ta dernière action ici (${esc(refusNonGarde)}) n'a pas été enregistrée et le téléphone n'a pas pu la garder de côté : elle est encore à l'écran derrière cette fenêtre. Note ce dont tu as besoin, puis recharge.`);return}
 if(actionEnCours()){if(!rechargeAttente){toast('Données modifiées dans un autre onglet : mise à jour à la fin de cette action.');rechargeAttente=setInterval(()=>{if(!actionEnCours()){clearInterval(rechargeAttente);rechargeAttente=null;rechargerPerime()}},600)}return}
 let h=[];try{h=JSON.parse(sessionStorage.getItem(RECH_K)||'[]').filter(t=>Date.now()-t<60000)}catch(e){}
 if(h.length>=4){fenetrePerime(`Tes données viennent de changer dans un autre onglet ou une autre fenêtre de Quest. Rien n'est perdu. Ferme les autres, puis recharge celle-ci.`);return}
 h.push(Date.now());try{sessionStorage.setItem(RECH_K,JSON.stringify(h))}catch(e){}
 toast('Données modifiées dans un autre onglet : mise à jour…');rechargePrevue=setTimeout(()=>location.reload(),350)}
store.surPerime(rechargerPerime);
Quest.onglet={retenir(){retenu++},relacher(){retenu=Math.max(0,retenu-1)},get perime(){return store.perime},get retenu(){return actionEnCours()}};
// Écriture refusée (onglet périmé) : gardée pour le prochain démarrage de cet onglet. Les refus successifs s'ajoutent, la dernière valeur de chaque clé l'emporte.
store.surRefus(obj=>{let g={le:Date.now(),cles:{}};try{const v=JSON.parse(sessionStorage.getItem(REFUS_K)||'null');if(v&&v.cles)g=v}catch(e){}
 Object.assign(g.cles,obj);g.le=Date.now();
 try{sessionStorage.setItem(REFUS_K,JSON.stringify(g));if(sessionStorage.getItem(REFUS_K)==null)throw 0}catch(e){refusNonGarde=Object.keys(g.cles).map(k=>NOMS_CLES[k]||k).join(', ')}});
// Au démarrage qui suit : ce qui avait été refusé et qui diffère des données enregistrées est mis de côté et annoncé.
async function apresRefus(){let g=null;try{g=JSON.parse(sessionStorage.getItem(REFUS_K)||'null')}catch(e){}if(!g||!g.cles)return;
 const diff=Object.keys(g.cles).filter(k=>D.CLES.includes(k)&&!D.egal(g.cles[k],S[k]));
 if(!diff.length){try{sessionStorage.removeItem(REFUS_K)}catch(e){}return}
 let garde=true;for(const k of diff)if(!(await D.mettreDeCote('refus:'+k,'modification faite dans un onglet périmé, non enregistrée',g.cles[k])))garde=false;
 if(garde)try{sessionStorage.removeItem(REFUS_K)}catch(e){}
 const quoi=diff.map(k=>NOMS_CLES[k]||k).join(', ');
 modal(`<h3>Une action n'a pas été enregistrée</h3><p class="small" style="margin-top:6px">Quest était ouvert dans un autre onglet ou une autre fenêtre, qui avait déjà modifié tes données. Ce que tu as fait ici juste avant la mise à jour (${esc(quoi)}) n'a donc pas été enregistré : les données de l'autre fenêtre ont été gardées.</p><p class="small" style="margin-top:8px">${garde?'Une copie de ce que cet onglet voulait enregistrer est mise de côté sur ce téléphone (Mon âme, « Sauvegarde », éléments mis de côté). Elle fait partie du fichier de sauvegarde.':'Le téléphone n\'a pas pu mettre de copie de côté. Elle reste gardée tant que cet onglet est ouvert.'} Vérifie ta séance et refais l'action si besoin.</p><button class="btn p w" data-close style="margin-top:16px">J'ai compris</button>`,m=>{m.id='refus'})}
/* ÉCRITURE NON CONFIRMÉE (clôture, corrections 1 et 2). donnees.js appelle ceci quand ni IndexedDB ni le stockage de secours n'ont
 * confirmé une écriture : le joueur est prévenu, rien n'est annoncé comme enregistré, et il peut réessayer. La fin de séance et les
 * quêtes ont leur propre fenêtre (elles savent quoi défaire). */
let echecCles=new Set();
function echecEcriture(e){(e&&e.cles||[]).forEach(k=>{if(D.CLES.includes(k))echecCles.add(k)});if(!echecCles.size||document.getElementById('ecrit'))return;
 modal(`<h3>Enregistrement impossible</h3><p class="small" style="margin-top:6px">Le téléphone n'a pas pu enregistrer ta dernière action : son stockage est plein ou indisponible. Elle est encore à l'écran, mais elle sera perdue si tu fermes Quest maintenant.</p><p class="small" style="margin-top:8px">Libère de la place sur le téléphone, puis réessaie.</p><div class="row" style="margin-top:16px"><button class="btn ghost grow" data-close>Plus tard</button><button class="btn p grow" id="ecre">Réessayer</button></div>`,(m,c)=>{m.id='ecrit';
  m.querySelector('#ecre').onclick=async()=>{const cles=[...echecCles];echecCles=new Set();c();const r=await store.lotR(Object.fromEntries(cles.map(k=>[k,S[k]])));if(r.persiste)toast('Enregistré.')}})}
store.surEchec(echecEcriture);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;if(store.perime)rechargerPerime();else store.aJour()}); // au retour sur l'onglet : vérifie qu'il est à jour
// Lot 4 (contre-audit du lot 4-C) : l'estimation de dépense de cette séance attend-elle encore (heure de l'appareil à vérifier, app
// incomplète) ? Rend la phrase à montrer dans les détails du bilan, ou null. Une valeur inconnue n'est jamais présentée comme zéro.
function depenseEnAttente(s){try{const c=Quest.moteur&&Quest.moteur.contribution?Quest.moteur.contribution(s.id):null;if(!c)return null;
 // contre-audit du 24/12 : chaque cas a sa phrase (clôture avec ou sans séries au journal du corps, date dans le futur, estimation enregistrée après coup)
 if(c.etat==='close')return c.seriesInscrites===false?'Dépense non estimée et séries non ajoutées au suivi de ton corps : estimation close à ta demande, la date de cette séance étant dans le futur de l\'appareil. Ta séance et ton XP restent enregistrés.':'Dépense non estimée : estimation close à ta demande.';
 if(c.etat==='comptee')return c.horsCalcul&&c.kcal!=null?TXT_TARDIVE:null;
 if(c.etat!=='en_attente')return null;
 if(c.attente==='date_a_confirmer')return'Date du téléphone à confirmer : ni la dépense ni les séries de cette séance ne sont encore dans le suivi de ton corps. Confirme la date dans Mon âme. Ta séance et ton XP sont enregistrés.';
 return c.attente==='date_future'?'Cette séance est datée dans le futur de l\'appareil : ni sa dépense ni ses séries ne sont encore dans le suivi de ton corps. Vérifie la date et l\'heure du téléphone.':c.attente==='module_absent'?'Estimation de dépense en attente. Elle sera comptée une seule fois, à la prochaine ouverture complète de l\'app.':'Estimation de dépense en attente : l\'heure de l\'appareil est à vérifier. Elle sera comptée une seule fois, dès que possible.'}catch(e){return null}}
const TXT_TARDIVE='Dépense estimée après coup : elle est notée dans ton journal à la date de la séance. Ton corps simulé, déjà calculé pour ce jour-là, n\'est pas recalculé.';
function vResume(){const s=S.seances.find(x=>x.id===ui.last)||S.seances[S.seances.length-1];if(!s)return go('home');const k=S.profil.corps;
 { const XD=ecrans4D();let r=null;if(XD){try{r=XD.bilan(bilanCtx(s))}catch(err){console.error('[quest] bilan 4-D',err);r=null}}
  if(r){arreterOverlays();app.replaceChildren();document.body.appendChild(r);arrets.push(()=>{try{r.detruire()}catch(e){}r.remove()});try{r.demarrer()}catch(e){}
   r.querySelector('#home').onclick=()=>go('home');const m=r.querySelector('#savem');
   if(m)m.onclick=()=>{enregistrerModele(s);vResume()};return} }
 const zm=Object.entries(s.xpMuscles||{}).filter(([m])=>ORDER.includes(m)),mx=Math.max(1,...zm.map(([,v])=>v));
 const L=v=>zm.filter(([m])=>zonesView(k,v).includes(m)).map(([m,x])=>({z:m,op:Math.max(.25,x/mx),pulse:x/mx>.5}));
 const{n}=niveau();
 app.innerHTML=topbar()+`<h1>Séance terminée</h1><div class="sub">${esc(s.nom)} · ${s.debut?fmtD(s.debut):'date inconnue'}</div>${s.corps&&s.corps.texte?`<div class="card corpsj"><b>✦ Ton âme aujourd'hui</b><p class="small">${esc(s.corps.texte)}</p><p class="small" style="opacity:.7">Estimation du moteur du corps, recalée par tes pesées.</p></div>`:''}
 <div class="grid2" style="margin-top:12px"><div class="ame" style="height:260px" id="sf">${ameSVG(k,'front',L('front'))}</div><div class="ame" style="height:260px" id="sb">${ameSVG(k,'back',L('back'))}</div></div>
 <div class="grid3" style="margin-top:10px"><div class="kpi" id="kpiDuree">${(d=>d&&d.entrainementMs!=null?`<b>${fmtT(d.entrainementMs/1000)}</b><span>durée</span>`:`<b>–</b><span>durée inconnue</span>`)(dureeSe(s))}</div><div class="kpi"><b>${nbS(s)}</b><span>séries</span></div><div class="kpi"><b>${nf(+s.volume||0)}</b><span>kg soulevés</span></div></div>
 <div class="card" style="margin-top:12px"><div class="row"><h3 class="grow">XP gagnée</h3><b style="font-size:24px;color:var(--v2)">${Number.isFinite(s.xp)?'+'+s.xp:'inconnue'}</b></div>${(s.xpDetail||[]).map(([a,b])=>`<div class="row small" style="justify-content:space-between;margin-top:4px"><span>${esc(a)}</span><span>+${b}</span></div>`).join('')}<div class="small" style="margin-top:8px">Niveau ${n}. Barème provisoire, à calibrer.</div></div>${(t=>t?`<div class="small" id="depAttente" style="margin-top:8px;opacity:.75">${esc(t)}</div>`:'')(depenseEnAttente(s))}
 ${(s.records||[]).length?`<div class="card"><h3>Records battus</h3>${s.records.map(r=>`<div class="small" style="margin-top:4px"><span class="rec">${esc(exo(r.ex).nom)}</span> : ${r.u==='1RM'?nf(r.v)+' kg de 1RM estimé (avant '+nf(r.avant)+')':r.u==='s'?r.v+' s (avant '+r.avant+')':r.v+' reps (avant '+r.avant+')'}</div>`).join('')}</div>`:''}
 <div class="card"><h3>Muscles travaillés</h3><div class="bars" style="margin-top:8px">${Object.entries(s.xpMuscles||{}).sort((a,b)=>b[1]-a[1]).map(([m,x])=>`<div class="bar2"><span>${esc(ZL[m]||m)}</span><div class="tr"><i style="width:${Math.round(x/Math.max(...Object.values(s.xpMuscles))*100)}%"></i></div><span class="v">${x}</span></div>`).join('')}</div></div>
 <div class="note">Ton âme évoluera au bilan de la semaine, avec le moteur du corps (en préparation).</div>
 ${s.modeleId?'':`<button class="btn w" id="savem" style="margin-top:12px">Enregistrer comme modèle</button>`}<button class="btn p w" id="home" style="margin-top:10px">Retour à l'accueil</button>`;
 labels(k).then(()=>{if(screen!=='resume')return;$('#sf').innerHTML=ameSVG(k,'front',L('front'));$('#sb').innerHTML=ameSVG(k,'back',L('back'))});
 $('#home').onclick=()=>go('home');
 $('#savem')&&($('#savem').onclick=()=>{enregistrerModele(s);vResume()})}
function enregistrerModele(s){const m={id:uid(),nom:s.nom,items:s.items.map(it=>({ex:it.ex,rest:it.rest,sets:it.sets.filter(x=>x.done).map(x=>exo(it.ex,it).mode==='temps'?{sec:x.sec}:{reps:x.reps,kg:x.kg})})).filter(it=>it.sets.length)};S.modeles.push(m);s.modeleId=m.id;store.lotR({modeles:S.modeles,seances:S.seances}).then(r=>{if(r.persiste)toast('Modèle enregistré')})}

/* ---------- autres onglets ---------- */
function vAme(){
 app.innerHTML=topbar()+`<h1>Mon âme</h1><div class="sub">Règle ton corps puis touche « Valider mon âme ». Il évoluera avec tes séances.</div>
 <iframe id="crea" class="crea" src="createur.html" title="Créateur d'âme"></iframe>
 <div id="compteBox"></div>
 <div id="sauvBox"></div>
 <div id="attBox"></div>
 <button class="btn ghost w" id="intro" style="margin-top:10px">Revoir l'intro et refaire le bilan d'éveil</button>
 <button class="btn ghost w" id="bascAcc" style="margin-top:10px">${accueilBeta()?'Utiliser l\'ancien accueil (secours)':'Revenir au nouvel accueil'}</button>
 ${window.QuestEntrainement?`<button class="btn ghost w" id="bascEnt" style="margin-top:10px">${QuestEntrainement.actif()?'Utiliser l\'ancien Entraînement (secours)':'Essayer le nouvel Entraînement'}</button>`:''}
 <div class="small" style="margin-top:14px;text-align:center;opacity:.7">Version ${APPV}</div>`;
 $('#intro').onclick=()=>onboarding();
 $('#bascAcc').onclick=async()=>{await basculerAccueil(!accueilBeta());if(tab==='ame')vAme()};
 $('#bascEnt')&&($('#bascEnt').onclick=async()=>{const QE=QuestEntrainement,r=QE.actif()?QE.desactiver():await QE.activer(); // lot 2 : allumer prend d'abord un point de restauration confirmé
  if(!r.ok)toast(r.raison==='point_refuse'?'Le point de restauration n\'a pas pu être créé : l\'Entraînement ne change pas.':'Le téléphone n\'a pas pu enregistrer ce choix : l\'Entraînement ne change pas.');else toast(QE.actif()?'Nouvel Entraînement activé':'Ancien Entraînement rétabli');if(tab==='ame')vAme()});
 if(Quest.compte)Quest.compte.carte($('#compteBox'));
 if(Quest.sauvegarde)Quest.sauvegarde.carte($('#sauvBox'));
 try{carteAttentes($('#attBox'))}catch(e){console.error(e)}}
/* Lot 4 (arbitrage du 24/12) : estimations de dépense en attente, consultables dans Mon âme. « Réessayer » représente chaque contribution
   au journal du corps (une seule fois chacune) ; « Clore sans estimation » y renonce, sur confirmation. Une estimation absente n'est
   jamais affichée comme zéro. Ni les séances, ni l'historique, ni l'XP ne sont touchés. La carte n'apparaît que s'il y a une attente. */
const ATT_MOTIF={horloge:'L\'heure de l\'appareil est à vérifier.',module_absent:'Le calcul des durées n\'était pas chargé : ferme puis rouvre l\'app.',date_future:'La date de cette séance est dans le futur de l\'appareil : vérifie sa date et son heure.',date_a_confirmer:'Elle attend la confirmation de la date du téléphone (carte « Corps simulé en pause »). Rien d\'autre à faire ici.'};
function attentesListe(){let l=[];try{l=Quest.moteur&&Quest.moteur.enAttente?Quest.moteur.enAttente():[]}catch(e){console.error(e);l=[]}
 // Réserve du contre-audit (24/12, 22 h 13) : une attente « date à confirmer » qui reste alors que la pause est terminée (apresPause) se traite comme les autres : « Réessayer », ou « Clore sans estimation ».
 const pause=l.some(a=>a.attente==='date_a_confirmer')&&!!suspensionLue();
 return l.map(a=>{const aConf=a.attente==='date_a_confirmer',apresPause=aConf&&!pause;const c=String(a.cle).indexOf('course:')===0,src=c?(S.courses||[]).find(x=>x&&x.id!=null&&'course:'+x.id===a.cle):(S.seances||[]).find(x=>x&&x.id!=null&&String(x.id)===a.cle);
  const j=Number.isFinite(+a.depuis)?Math.floor((Date.now()-a.depuis)/864e5):null;
  return{cle:String(a.cle),nom:c?'Course':src&&src.nom?src.nom:'Séance',date:aConf&&pause?'date à confirmer':src&&Number.isFinite(+src.debut)&&a.attente!=='date_future'?fmtD(src.debut):'date à vérifier',motif:apresPause?'La pause du corps simulé est terminée, mais cette estimation n\'a pas été reprise.':ATT_MOTIF[a.attente]||'',aConfirmer:aConf&&pause,apresPause,
   attendu:{attente:a.attente,seriesInscrites:!!a.seriesInscrites,debutArrive:!!a.debutArrive},
   depuis:j==null||j<0?'':j===0?'En attente depuis aujourd\'hui.':j===1?'En attente depuis hier.':'En attente depuis '+j+' jours.',source:!!a.source,ancienne:!!a.ancienne,futur:(a.attente==='date_future'||apresPause)&&a.seriesInscrites===false,arrive:!!a.debutArrive}})}
function tardivesListe(){let l=[];try{l=Quest.moteur&&Quest.moteur.tardives?Quest.moteur.tardives():[]}catch(e){console.error(e);l=[]}
 const now=Date.now();return l.filter(a=>a.le!=null&&now-a.le>=0&&now-a.le<TARD_JOURS*864e5).sort((a,b)=>b.le-a.le).map(a=>{const c=String(a.cle).indexOf('course:')===0,src=c?(S.courses||[]).find(x=>x&&x.id!=null&&'course:'+x.id===a.cle):(S.seances||[]).find(x=>x&&x.id!=null&&String(x.id)===a.cle);
  return{nom:c?'Course':src&&src.nom?src.nom:'Séance',date:src&&Number.isFinite(+src.debut)?fmtD(src.debut):'',kcal:Math.round(a.kcal)}})}
const TARD_JOURS=7; // la note « enregistrée après coup » reste visible sept jours après le moment où la dépense a été comptée, puis s'efface seule
function carteTardives(){const l=tardivesListe();if(!l.length)return'';
 return`<div class="card" id="tardCarte" style="margin-top:10px"><h3>${l.length>1?l.length+' dépenses enregistrées après coup':'1 dépense enregistrée après coup'}</h3>
 <p class="small" style="margin-top:6px">${l.length>1?'Ces estimations sont arrivées':'Cette estimation est arrivée'} après la journée de la séance. ${l.length>1?'Elles sont notées':'Elle est notée'} dans ton journal, à la date de la séance. Ton corps simulé, déjà calculé pour ce jour-là, n'est pas recalculé : ${l.length>1?'ces dépenses n\'y sont pas intégrées':'cette dépense n\'y est pas intégrée'}. Ta séance, tes séries et ton XP ne changent pas.</p>
 ${l.map(a=>`<div class="tard small" style="margin-top:8px;padding-top:8px;border-top:1px solid #ffffff1f"><b>${esc(a.nom)}</b>${a.date?' · '+esc(a.date):''} · environ ${a.kcal} kcal</div>`).join('')}
 <p class="small" style="margin-top:8px;opacity:.75">Cette note s'efface seule au bout de ${TARD_JOURS} jours.</p></div>`}
/* Protection contre le saut de date (arbitrages du 24/12, 16 h 11). Quand deux journées ou plus seraient appliquées d'un coup, le corps
   simulé est en pause : rien n'est appliqué tant que le joueur n'a pas confirmé la date du téléphone. Carte non bloquante dans Mon âme,
   message bref au démarrage. L'Entraînement, l'historique et l'XP ne dépendent pas de cette carte. Sans maquette. */
const jourLong=j=>{try{return new Date(j+'T12:00:00').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}catch(e){return j}};
function suspensionLue(){try{return Quest.moteur&&Quest.moteur.suspension?Quest.moteur.suspension():null}catch(e){console.error(e);return null}}
let suspDit='';
function direSuspension(){const s=suspensionLue();if(!s)return;const k=s.depuis+'|'+s.date;if(k===suspDit)return;suspDit=k;toast('Ton corps simulé est en pause : date du téléphone à confirmer dans Mon âme.')}
function carteSuspension(){const s=suspensionLue();if(!s)return'';
 return`<div class="card" id="suspCarte" data-depuis="${esc(s.depuis)}" data-date="${esc(s.date)}" style="margin-top:10px"><h3>Corps simulé en pause</h3>
 <p class="small" id="suspTexte" style="margin-top:6px">Dernier jour connu de Quest : <b>${esc(jourLong(s.depuis))}</b>. Date du téléphone : <b>${esc(jourLong(s.date))}</b>. Est-ce la bonne date ?</p>
 <p class="small" style="margin-top:6px">Si oui, ${s.jours} journées seront prises en compte d'un coup dans le suivi de ton corps${s.plafond?' (les 60 dernières seulement, comme après toute longue absence)':''}. Si la date du téléphone est fausse, corrige-la : rien n'a été compté.</p>
 <p class="small" id="suspEtat" style="margin-top:6px">En attendant, ton corps affiché reste celui du ${esc(jourLong(s.depuis))}.${s.seances?' '+(s.seances>1?s.seances+' séances terminées depuis attendent':'1 séance terminée depuis attend')+' cette confirmation pour entrer dans le suivi de ton corps : '+(s.seances>1?'elles sont enregistrées, avec leurs':'elle est enregistrée, avec ses')+' séries et '+(s.seances>1?'leur':'son')+' XP.':''} Tes repas et tes pesées sont notés à la date affichée par le téléphone.</p>
 <button class="btn p w" id="suspOui" style="margin-top:12px;min-height:48px">Oui, c'est la bonne date</button>
 <button class="btn ghost w" id="suspNon" style="margin-top:8px;min-height:48px">Non, je corrige la date</button></div>`}
function carteAttentes(box){if(!box)return;const l=attentesListe(),tard=carteSuspension()+carteTardives();
 const brancherSuspension=()=>{const o=box.querySelector('#suspOui'),n=box.querySelector('#suspNon'),carte=box.querySelector('#suspCarte');if(!carte)return;
  n.onclick=()=>modal(`<h3>Corriger la date du téléphone</h3><p class="small" style="margin-top:6px">Ouvre les réglages du téléphone, rubrique date et heure, et choisis la date et l'heure automatiques. Reviens ensuite dans Quest : la pause se lèvera seule. Rien n'a été compté pendant la pause.</p><div class="row" style="margin-top:16px"><button class="btn p grow" data-close>Compris</button></div>`);
  o.onclick=async()=>{o.disabled=true;n.disabled=true;const attendu={depuis:carte.dataset.depuis,date:carte.dataset.date};let r=null;   // la situation présentée sur la carte, vérifiée au moment d'écrire
   try{r=await Quest.moteur.confirmerDateVerifie(attendu)}catch(e){console.error(e)}
   const x=r&&r.resultat;toast(x==='confirmee'?'Date confirmée : '+(r.jours>1?r.jours+' journées prises':'1 journée prise')+' en compte.':x==='changee'?'La situation a changé : relis la carte avant de confirmer.':x==='inutile'?'Il n\'y avait plus rien à confirmer.':'Le téléphone n\'a pas pu enregistrer la confirmation.');
   if(box.isConnected)carteAttentes(box)}};
 if(!l.length){box.innerHTML=tard;brancherSuspension();return}
 box.innerHTML=tard+`<div class="card" id="attCarte" style="margin-top:10px"><h3>${l.length>1?l.length+' estimations en attente':'1 estimation en attente'}</h3>
 <p class="small" style="margin-top:6px">La dépense de ${l.length>1?'ces séances':'cette séance'} n'a pas encore pu être estimée pour le suivi de ton corps. Elle n'est pas comptée comme zéro. Ta séance, tes séries et ton XP sont déjà enregistrés et ne changent pas.</p>
 ${l.map((a,i)=>`<div class="att" data-att="${i}" style="margin-top:10px;padding-top:10px;border-top:1px solid #ffffff1f"><b>${esc(a.nom)}</b> <span class="small">· ${esc(a.date)}</span>
  <div class="small" style="margin-top:4px">${esc(a.motif)} ${esc(a.depuis)}${a.futur?' Ses séries ne sont pas encore dans le suivi de ton corps non plus.':''}${a.source?'':' Cette séance n\'est plus dans ton historique : l\'estimation ne peut plus être faite.'}</div>
  ${a.aConfirmer?'':`<button class="btn sm ghost" data-clore="${i}" style="margin-top:8px;min-height:48px">Clore sans estimation</button>`}</div>`).join('')}
 ${l.some(a=>!a.aConfirmer)?'<button class="btn p w" id="attRe" style="margin-top:12px">Réessayer</button>':''}</div>`;
 brancherSuspension();
 // Écritures simultanées : le résultat n'est annoncé qu'après relecture de ce qui est ENREGISTRÉ (un autre onglet a pu écrire au même instant).
 const re=box.querySelector('#attRe');if(re)re.onclick=async()=>{re.disabled=true;let r=null;try{r=await Quest.moteur.reconcilierVerifie()}catch(e){console.error(e)}
  toast(!r?'Le nouvel essai n\'a pas pu être fait.':r.comptees?(r.comptees>1?r.comptees+' estimations comptées':'1 estimation comptée')+(r.restantes?', '+r.restantes+' toujours en attente':'')+(r.tardives?'. '+(r.tardives>1?r.tardives+' sont enregistrées':r.comptees>1?'1 est enregistrée':'Elle est enregistrée')+' après coup : notée'+(r.tardives>1?'s':'')+' dans ton journal, sans recalcul de ton corps pour ce jour déjà passé.':''):r.closes&&!r.restantes?'Rien à compter : '+(r.closes>1?'ces estimations ont été closes':'cette estimation a été close')+' entre-temps.':'Toujours en attente : rien n\'a changé.');if(box.isConnected)carteAttentes(box)};
 const texteClore=a=>a.apresPause&&a.futur?(!a.source?`« ${esc(a.nom)} » attendait la confirmation de la date du téléphone et n'est plus dans ton historique : ni sa dépense ni ses séries n'ont été ajoutées au suivi de ton corps, et elles ne peuvent plus l'être. Si tu clos, cette ligne disparaît et rien n'est ajouté : aucune donnée n'est inventée. Ce choix est définitif.`:(a.arrive?`« ${esc(a.nom)} » attendait la confirmation de la date du téléphone : rien n'a encore été ajouté au suivi de ton corps. Si tu clos, ses séries y seront ajoutées, mais sa dépense restera inconnue, jamais comptée comme zéro. Avec « Réessayer », la dépense serait estimée aussi.`:`« ${esc(a.nom)} » attendait la confirmation de la date du téléphone et sa date est dans le futur de l'appareil : ni sa dépense ni ses séries n'ont été ajoutées au suivi de ton corps. Si tu clos maintenant, elles n'y seront jamais ajoutées. Pour les garder, corrige d'abord la date et l'heure du téléphone, puis touche « Réessayer ».`)+` Ta séance reste entière dans ton historique, avec ses séries et son XP. Ce choix est définitif.`):a.futur?(a.arrive?`« ${esc(a.nom)} » était datée dans le futur de l'appareil : rien n'a encore été ajouté au suivi de ton corps. Sa date est maintenant passée : si tu clos, ses séries y seront ajoutées, mais sa dépense restera inconnue, jamais comptée comme zéro. Avec « Réessayer », la dépense serait estimée aussi.`:`« ${esc(a.nom)} » est datée dans le futur de l'appareil : ni sa dépense ni ses séries n'ont été ajoutées au suivi de ton corps. Si tu clos maintenant, elles n'y seront jamais ajoutées. Pour les garder, corrige d'abord la date et l'heure du téléphone, puis touche « Réessayer ».`)+` Ta séance reste entière dans ton historique, avec ses séries et son XP. Ce choix est définitif.`:`La dépense de « ${esc(a.nom)} » ne sera ni estimée ni ajoutée au suivi de ton corps. Elle restera inconnue, jamais comptée comme zéro. Ta séance, tes séries, ton historique et ton XP ne changent pas. Ce choix est définitif.`;
 const demanderClore=a=>modal(`<h3>Clore sans estimation ?</h3><p class="small" id="attTexte" style="margin-top:6px">${texteClore(a)}</p><div class="row" style="margin-top:16px"><button class="btn ghost grow" data-close>Annuler</button><button class="btn p grow" id="attOui">Clore</button></div>`,
   (m,c)=>m.querySelector('#attOui').onclick=async()=>{c();let r=null;try{r=await Quest.moteur.cloreVerifie(a.cle,a.attendu)}catch(e){console.error(e)}   // a.attendu : la situation que cette confirmation a présentée
    const x=r&&r.resultat,ct=r&&r.contribution;
    if(x==='changee'){toast('La situation de cette estimation a changé : relis avant de confirmer.');if(box.isConnected)carteAttentes(box);const n=attentesListe().find(y=>y.cle===a.cle);if(n&&!n.aConfirmer)demanderClore(n);return}
    toast(x==='close'?(a.apresPause&&!a.source?'Estimation close : rien n\'a été ajouté au suivi de ton corps.':ct&&ct.seriesInscrites===false?'Estimation close : ni dépense ni séries ajoutées au suivi de ton corps. Ta séance reste dans ton historique.':a.futur?'Estimation close : séries ajoutées au suivi de ton corps, aucune dépense comptée.':'Estimation close : aucune dépense comptée.'):x==='comptee'?'Entre-temps, cette dépense a été comptée : il n\'y avait plus rien à clore.':x==='occupee'?'Une autre fenêtre de Quest traite déjà cette estimation.':x==='suspendue'?'Cette estimation attend la confirmation de la date du téléphone.':x==='absente'?'Cette estimation n\'était plus en attente.':'Le téléphone n\'a pas pu enregistrer ce choix.');if(box.isConnected)carteAttentes(box)});
 box.querySelectorAll('[data-clore]').forEach(b=>b.onclick=()=>{const a=l[+b.dataset.clore];if(a)demanderClore(a)})}
function ameInit(){const k=S.profil.corps,sx=k.startsWith('fille_')?'f':'g',nm=k.replace(/^(garcon|fille)_/,'');
 if(S.profil.ame)return S.profil.ame;const L=sx==='g'?['tres_mince','mince','moyen','enrobe','forte','tres_fort','obesite']:['tres_mince','mince','moyenne','enrobee','forte','tres_forte','obesite'],c=L.indexOf(nm);
 return{s:sx,cran:c>=0?c:2,morph:c>=0?null:nm,h:0,v:{}}}
window.addEventListener('message',e=>{if(e.origin!==location.origin)return;const d=e.data||{},f=$('#crea');if(!f||e.source!==f.contentWindow)return;
 if(d.type==='quest-ready')f.contentWindow.postMessage({type:'quest-init',ame:ameInit()},location.origin);
 if(d.type==='quest-ame'&&BODIES[d.corps]){S.profil.corps=d.corps;S.profil.ame=d.ame;S.profil.ameImg=null;save('profil').then(ok=>{if(ok)toast('Âme enregistrée : '+BODIES[d.corps].nom)});composeAme(d.corps,d.vues).then(()=>{if(tab==='ame'){}}).catch(e=>console.error(e));labels(d.corps);hooks.emit('ame:changee',{corps:d.corps,ame:d.ame})}});
function vQuete(){let G=null;try{if(Quest.quetes&&S.profil.poids)G=Quest.quetes.generer()}catch(e){}
 const bloc=(t,L)=>`<h2>${t}</h2>`+(L&&L.length?L.map(x=>`<div class="card"><div class="row"><b class="grow">${esc(x.nom)}</b><b style="color:${x.pct>=100?'#7dffb0':'var(--v2)'}">${x.pct}%</b></div><div class="qbar2"><i style="width:${x.pct}%"></i></div><div class="small" style="margin-top:4px">${esc(x.effet||'')} · +${esc(x.xp)} XP</div></div>`).join(''):'<div class="empty">Rien pour l\'instant.</div>');
 app.innerHTML=topbar()+`<h1>Quêtes</h1><div class="sub">Calculées sur tes séances, tes repas notés et ton corps. Réclame l'XP depuis l'accueil.</div>`+(G?bloc('Aujourd\'hui',G.Jour)+bloc('Cette semaine',G.Semaine)+bloc('Ce mois',G.Mois):`<div class="card" style="margin-top:12px">Fais ton bilan d'éveil (Mon âme › Revoir l'intro) pour recevoir des quêtes sur mesure.</div>`)+`<div id="classBox"></div>`;
 if(Quest.compte)Quest.compte.classement($('#classBox'))}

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
 // un seul fond pour tout le premier lancement : le reflet, puis la vidéo qui se fige sur l'âme ; tout le reste se pose dessus
 ob.innerHTML=`<div class="obs"><div id="obbg"></div><div id="obfg"></div></div>`;const bg=ob.querySelector('#obbg'),fg=ob.querySelector('#obfg');
 const P={sexe:S.profil.corps.startsWith('fille')?'fille':'garcon',rep:[],age:28,poids:75,taille:175,ville:S.profil.ville||''};
 const fin=()=>{tab='accueil';screen='home';document.body.classList.remove('obon');render();labels(S.profil.corps);ob.classList.add('out');setTimeout(()=>ob.remove(),950)};
 function reflet(){bg.className='';bg.innerHTML=`<div class="rfbg" style="background-image:url(intro/reflet.jpg)"></div><div class="htw"></div><div class="vign"></div>`;
  fg.innerHTML=`<div class="rf" id="rf" style="position:absolute;inset:0"><div class="rfr"></div><div class="rfr" style="animation-delay:1.3s"></div><div class="rfdot"></div>
  <div class="rft"><p class="t1">C'est toi.</p><p class="t2">TOUCHE TON REFLET</p></div>
  ${Quest.sauvegarde&&Quest.sauvegarde.restaurerFichier&&store.idb?`<button id="obsv" style="position:absolute;left:50%;transform:translateX(-50%);bottom:calc(22px + var(--safeb));background:none;border:0;padding:10px 14px;color:#f4f1fa;opacity:.62;font:inherit;font-size:12.5px;text-decoration:underline;text-underline-offset:3px">J'ai déjà une sauvegarde</button>`:''}</div>`;
  // A7 : accès discret à la restauration d'un fichier AVANT le premier bilan (premier lancement seulement : cet écran n'existe pas ensuite).
  // Même contrôle, même aperçu et même confirmation que dans Mon âme ; annuler ramène ici sans rien changer.
  const sv=fg.querySelector('#obsv');if(sv)sv.onclick=e=>{e.stopPropagation();Quest.sauvegarde.restaurerFichier()};
  fg.querySelector('#rf').onclick=()=>{unlockAudio();naissance()}}
 function naissance(){bg.innerHTML=`<video class="vid" id="vd" src="intro/naissance.mp4" poster="intro/reflet.jpg" autoplay muted playsinline preload="auto"></video><div class="htw"></div>`;
  fg.innerHTML=`<div class="bsh" id="bsh"></div><div class="bbox" id="bbox"><p class="kick">TON ÂME</p><h1 class="ttl glow">A PRIS FORME</h1><p class="sub2">Elle vient de toi. Elle te ressemble.</p>
  <p class="cq">Ton âme est-elle une fille ou un garçon ?</p><div class="crow"><button class="cut sx" data-sx="garcon">Garçon</button><button class="cut sx" data-sx="fille">Fille</button></div>
  <button class="cut cta hshine" id="evl" style="margin-top:6px">ÉVEILLER MON ÂME ›</button></div>`;
  const v=bg.querySelector('#vd');let shown=false;const show=()=>{if(shown)return;shown=true;v.classList.add('fz');fg.querySelector('#bsh').classList.add('in');fg.querySelector('#bbox').classList.add('in')};
  const t=setTimeout(show,10400);v.addEventListener('ended',()=>{clearTimeout(t);show()});v.addEventListener('error',()=>{clearTimeout(t);show()});v.play&&v.play().catch(()=>{});
  const upd=()=>fg.querySelectorAll('.sx').forEach(b=>b.classList.toggle('on',b.dataset.sx===P.sexe));
  fg.querySelectorAll('.sx').forEach(b=>b.onclick=()=>{P.sexe=b.dataset.sx;upd()});upd();
  fg.querySelector('#evl').onclick=()=>{clearTimeout(t);if(!v.ended){try{v.pause()}catch(e){}}v.classList.add('fz');bilan(0)}}
 function sysWin(step,inner){bg.classList.add("dim");return`
  <div class="hwin sys"><div class="shd"><span>[!] SYSTÈME</span><span>${step<8?'ÉTAPE '+(step+1)+' / 8':'COMPLET'}</span></div>
  <div class="sbar">${[0,1,2,3,4,5,6,7].map(i=>`<i class="${i<step?'d':i===step?'c':''}"></i>`).join('')}</div>${inner}</div>`}
 function bilan(n){if(n<6){const[q,a]=QS[n];fg.innerHTML=sysWin(n,`<p class="sk">BILAN D'ÉVEIL</p><h2 class="sh2">${esc(q)}</h2><div class="sans">${a.map((t,i)=>`<button class="bans" data-i="${i}" style="animation-delay:${.15+i*.08}s"><b>▸</b>${esc(t)}</button>`).join('')}</div>${n?'<button class="sback" id="bk">‹ Question précédente</button>':''}`);
   fg.querySelectorAll('.bans').forEach(b=>b.onclick=()=>{P.rep[n]=+b.dataset.i;bilan(n+1)});const bk=fg.querySelector('#bk');if(bk)bk.onclick=()=>bilan(n-1);return}
  if(n===6){const F=[['Âge','age',' ans',1,10,99],['Poids','poids',' kg',1,30,250],['Taille','taille',' cm',1,120,230]];
   fg.innerHTML=sysWin(6,`<p class="sk">CALIBRAGE DU CORPS</p><h2 class="sh2">Tes mesures réelles</h2><p class="sp">Elles servent à choisir ton corps de départ, tes besoins en protéines et, plus tard, ta force relative et ton classement.</p>
   ${F.map(([l,k,u])=>`<div class="bln"><span>${l}</span><span class="stp"><button class="bst" data-k="${k}" data-d="-1" aria-label="Moins">−</button><input class="bnum" inputmode="numeric" data-k="${k}" value="${P[k]}" aria-label="${l}"><small>${u.trim()}</small><button class="bst" data-k="${k}" data-d="1" aria-label="Plus">+</button></span></div>`).join('')}
   <div class="bln"><span>Ville</span><input class="bcity" id="city" value="${esc(P.ville)}" placeholder="ex. Bruxelles" aria-label="Ville"></div>
   <button class="cut cta blue hshine" id="ana">LANCER L'ANALYSE ›</button><button class="sback" id="bk">‹ Question précédente</button>`);
   const lim=k=>F.find(f=>f[1]===k);
   fg.querySelectorAll('.bst').forEach(b=>{let rep=null;const step=()=>{const[, k,, , mn,mx]=lim(b.dataset.k);P[k]=Math.max(mn,Math.min(mx,P[k]+ +b.dataset.d));fg.querySelector(`.bnum[data-k="${k}"]`).value=P[k]};
    b.onpointerdown=()=>{step();rep=setTimeout(function r(){step();rep=setTimeout(r,70)},400)};['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>clearTimeout(rep)))});
   fg.querySelectorAll('.bnum').forEach(i=>i.onchange=()=>{const[, k,, , mn,mx]=lim(i.dataset.k);const v=parseInt(i.value,10);P[k]=isNaN(v)?P[k]:Math.max(mn,Math.min(mx,v));i.value=P[k]});
   fg.querySelector('#city').oninput=e=>P.ville=e.target.value.trim();
   fg.querySelector('#bk').onclick=()=>bilan(5);fg.querySelector('#ana').onclick=()=>bilan(7);return}
  const imc=P.poids/((P.taille/100)**2);let c=cranIMC(imc),corps=P.sexe+'_'+CRAN[P.sexe][c],src='IMC';
  const pm={sexe:P.sexe,age:P.age,poids:P.poids,taille:P.taille,bilan:{rep:P.rep.slice()}};if(Quest.moteur){try{hooks.emit('bilan:termine',{profil:pm});const ce=Quest.moteur.etat().corps;if(BODIES[ce]){corps=ce;const ci=CRAN[P.sexe].indexOf(ce.slice(P.sexe.length+1));if(ci>=0)c=ci;src='estimation du gras'}}catch(e){}}
  const prot=Math.round(((Quest.moteur&&Quest.moteur.cibleProt())||P.poids*1.6)/5)*5,R=P.rep;
  const lignes=[['Objectif',QS[0][1][R[0]]],['Échéance',['3 mois','6 mois','1 an','Sans limite'][R[1]]],['Rythme',['2 séances de 40 min','3 séances de 50 min','4 séances de 60 min'][R[2]]],
   ['Niveau',['Débutant','Reprise en douceur','Confirmé'][R[3]]],['Matériel',['Poids du corps','Haltères','Salle de sport'][R[5]]],
   ['Corps de départ',(BODIES[corps]?BODIES[corps].nom:'—')+' · '+src],['Protéines / jour',prot+' g par jour'],['Classement',(P.ville||'Ta ville')+' · arrive avec les comptes']];
  const sp=seanceProposee(P);
  fg.innerHTML=sysWin(8,`<p class="sk ok">ANALYSE TERMINÉE</p><h2 class="sh2">Ton plan d'éveil</h2>${lignes.map(([a,b],i)=>`<div class="bln res" style="animation-delay:${.1+i*.15}s"><span>${a}</span><b>${esc(b)}</b></div>`).join('')}
   <div class="bq bln" style="animation-delay:1.4s"><p class="sk ok">[!] PREMIÈRE QUÊTE</p><b>Terminer ta première séance</b><small>${esc(sp.items.map(it=>exo(it.ex,it).nom).join(' · '))}<br>+60 XP · se termine à minuit</small></div>
   <button class="cut cta hshine bln" id="acc" style="animation-delay:1.7s">ACCEPTER LA QUÊTE ›</button>`);
  fg.querySelector('#acc').onclick=()=>{const sexePrec=S.profil.corps.split('_')[0];
   Object.assign(S.profil,{onboard:Date.now(),sexe:P.sexe,age:P.age,poids:P.poids,taille:P.taille,ville:P.ville,bilan:{rep:R.slice(),imc:+imc.toFixed(1),prot,seancesSemaine:[2,3,4][R[2]]}});
   if(BODIES[corps]){S.profil.corps=corps;S.profil.ame={s:P.sexe==='fille'?'f':'g',cran:c,morph:null,h:0,v:{}}}
   S.profil.eq=[['aucun'],['aucun','halt'],[]][R[5]];ui.eq=S.profil.eq.slice();
   S.profil.quete={id:'eveil',nom:'Terminer ta première séance',xp:60,fin:minuit(),debut:Date.now(),seance:sp,faite:false};
   save('profil');hooks.emit('bilan:termine',{profil:S.profil});fin()}}
 reflet()}
// quête d'éveil : validée par la première séance terminée avant minuit (XP ajoutée au résumé).
// Depuis le lot 1B elle est appliquée dans finish(), avec la même règle, pour être enregistrée avec la séance en une seule transaction.

/* ---------- ACCUEIL : l'âme au centre + la fenêtre Système (maquettes A et B) ---------- */
function decompte(t){const s=Math.max(0,Math.round((t-Date.now())/1000));return String(Math.floor(s/3600)).padStart(2,'0')+':'+String(Math.floor(s/60)%60).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function lundi(){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-((d.getDay()+6)%7));return d.getTime()}
const ICO={"train": "<path d=\"M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12\"/>", "course": "<circle cx=\"14\" cy=\"4\" r=\"2\"/><path d=\"M8 21l3-6 3 2v4M7 12l3-4 4 1 3 3 3-1\"/>", "hist": "<circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/>", "quete": "<path d=\"M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.4 6.8 19.2l1-5.9L3.5 9.2l5.9-.8z\"/>", "ame": "<circle cx=\"12\" cy=\"6\" r=\"3\"/><path d=\"M5 21c1-5 3.5-8 7-8s6 3 7 8\"/>", "mus": "<path d=\"M7 14c-2-1-3-4-1-6 1.5-1.5 4-1 5 1l2 3c1 1.5 3 2 5 1\"/><path d=\"M5 18c4 2 10 2 14-2\"/>"};
function vAccueil(){const{n,p}=niveau(),k=S.profil.corps,q=S.profil.quete,obj=(S.profil.bilan&&S.profil.bilan.seancesSemaine)||3;
 const ns=S.seances.filter(s=>s.debut>=lundi()).length,jours=new Set(S.seances.map(s=>day(s.debut))),serie=(()=>{let c=0,d=new Date();d.setHours(0,0,0,0);if(!jours.has(day(d.getTime())))d.setDate(d.getDate()-1);while(jours.has(day(d.getTime()))){c++;d.setDate(d.getDate()-1)}return c})();
 const qtab=ui.qtab||'Jour',QJ=[];let G=null;try{if(Quest.quetes&&S.profil.poids)G=Quest.quetes.generer()}catch(e){console.error(e)}
 const qok=S.profil.qok||{},eveil=q&&Date.now()<=q.fin;
 if(eveil)QJ.push({id:'eveil',nom:q.nom,txt:q.faite?'1 / 1':'0 / 1',pct:q.faite?100:0,xp:q.xp,fin:q.fin,auto:1});
 const zn=t=>String(t).replace(/\b(pectoraux|dos|epaules|quadriceps|ischios|fessiers|abdos|biceps|triceps|mollets|trapezes|obliques|avantbras)\b/g,z=>(ZL[z]||z).toLowerCase());
 const fq=x=>({...x,nom:zn(x.nom),txt:`${String(x.prog).replace('.',',')} / ${String(x.cible).replace('.',',')} ${x.unite}`});
 const Lq=G?{Jour:QJ.concat(G.Jour.map(fq)),Semaine:G.Semaine.map(fq),Mois:G.Mois.map(fq)}
  :{Jour:QJ.length?QJ:[{id:'j',nom:'1 séance aujourd\'hui',txt:jours.has(day(Date.now()))?'1 / 1':'0 / 1',pct:jours.has(day(Date.now()))?100:0,auto:1}],Semaine:[{id:'s',nom:'Séances cette semaine',txt:Math.min(ns,obj)+' / '+obj,pct:Math.min(100,ns/obj*100),auto:1}],Mois:[]};
 const ACT={prot:'+ Noter',repas:'+ Noter',pesee:'Se peser',bilan:'Faire le bilan'};ui.qcur=Lq[qtab]||[];
 const rows=ui.qcur.map((x,i)=>{const k=x.id+'@'+x.fin,pris=qok[k],w=x.pct;return`<div class="hq"><div class="hql"><span class="${w>=100?'done':''}">${esc(x.nom)}</span><b class="${w>=100?'ok':''}">${esc(x.txt)}</b></div><div class="hqb"><i style="width:${Math.round(w)}%"></i></div>
  ${!x.auto&&w>=100&&!pris?`<button class="qbtn ok" data-qc="${i}">RÉCLAMER +${esc(x.xp)} XP</button>`:pris?`<small class="qxp">+${esc(x.xp)} XP reçus</small>`:ACT[x.id]?`<button class="qbtn" data-qa="${i}">${ACT[x.id]}</button>`:x.effet?`<small class="qxp">${esc(x.effet)} · +${esc(x.xp)} XP</small>`:''}</div>`}).join('')||`<div class="hq"><span class="hqn">Fais ton bilan d'éveil pour recevoir tes quêtes.</span></div>`;
 const fin={Jour:q&&Date.now()<=q.fin?q.fin:minuit(),Semaine:lundi()+7*864e5,Mois:new Date(new Date().getFullYear(),new Date().getMonth()+1,1).getTime()}[qtab];
 const IC=(id,svg,lbl)=>`<button class="hic" data-hub="${id}"><i><svg viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${svg}</svg></i>${lbl}</button>`;
 app.innerHTML=`<div class="home2"><div class="hbg2 hbg" style="background-image:url(intro/ciel.jpg)"></div><div class="htw"></div><div class="haura2 c"></div><div class="hring2 c"></div>
 <div class="hsoul2 c" id="hsoul" role="button" aria-label="Mon âme"><img class="hsoul" src="${ameSrc(k,'front')}" alt="Ton âme"></div><div class="htopg"></div>
 <div class="hbar"><div class="hav" style="background-image:url(${ameSrc(k,'front')})"></div><div class="grow"><b>NIVEAU ${n}</b><div class="xpb"><i style="width:${Math.round(p*100)}%"></i></div><small>${xpTotal()} XP</small></div><span class="pill">🔥 ${serie} j</span></div>
 <div class="hwin hq2 w"><div class="hqh"><span>[!] QUÊTES</span><span id="hqt">${decompte(fin)}</span></div>
 <div class="hqtabs">${['Jour','Semaine','Mois'].map(t=>`<button data-qt="${t}" class="${t===qtab?'on':''}">${t.toUpperCase()}</button>`).join('')}</div>${rows}
 <div class="hqr">${G?'Quêtes calculées sur tes séances et ton corps (estimations).':'Fais ton bilan d\'éveil pour des quêtes sur mesure.'}</div></div>
 <div class="hnav l">${IC('train',ICO.train,'Séance')}${IC('course',ICO.course,'Courir')}${IC('hist',ICO.hist,'Historique')}</div>
 <div class="hnav r">${IC('quete',ICO.quete,'Quêtes')}${IC('ame',ICO.ame,'Mon âme')}${IC('mus',ICO.mus,'Muscles')}</div>
 <div class="hbot"></div><div class="hcta c">${q&&!q.faite&&Date.now()<=q.fin&&q.seance&&q.seance.items.length?`<button class="cut cta hshine" id="qgo"><small>QUÊTE D'ÉVEIL · ${q.seance.items.length} EXERCICES · +${esc(q.xp)} XP</small><b>LANCER LA SÉANCE ›</b></button>`:`<button class="cut cta hshine" id="tgo"><small>ENTRAÎNEMENT</small><b>NOUVELLE SÉANCE ›</b></button>`}</div></div>`;
 app.querySelectorAll('[data-hub]').forEach(b=>b.onclick=()=>{const h=b.dataset.hub;
  if(h==='train')go(S.active?'run':'home','train');else if(h==='hist')go('hist','train');
  else if(h==='mus'){if(S.active)go('run','train');else{S.plan=S.plan&&S.plan.items?S.plan:{nom:'',items:[],modeleId:null};ui.sel=ui.sel||[];go('build','train')}}
  else go('home',h)});
 $('#hsoul').onclick=()=>go('home','ame');
 app.querySelectorAll('[data-qt]').forEach(b=>b.onclick=()=>{ui.qtab=b.dataset.qt;vAccueil()});
 render.tick=setInterval(()=>{const e=$('#hqt');if(e)e.textContent=decompte(fin)},1000);
 app.querySelectorAll('[data-qc]').forEach(b=>b.onclick=()=>{const x=ui.qcur[+b.dataset.qc];const xp=reclamerQuete(x);if(xp)qConf.then(ok=>{if(ok)toast('Quête réussie : +'+xp+' XP')});else if(!document.getElementById('qko'))toast('Déjà réclamée');vAccueil()}); // la réussite est annoncée une fois la récompense enregistrée (clôture, correction 2)
 app.querySelectorAll('[data-qa]').forEach(b=>b.onclick=()=>saisie(ui.qcur[+b.dataset.qa].id));
 const qg=$('#qgo');if(qg)qg.onclick=()=>remplacerPlan({nom:q.seance.nom,items:JSON.parse(JSON.stringify(q.seance.items)),modeleId:null},()=>go('plan','train'));
 const tg=$('#tgo');if(tg)tg.onclick=()=>remplacerPlan({nom:'',items:[],modeleId:null},()=>{ui.sel=[];ui.autre=null;go('build','train')})}

/* ---------- NOUVEL ACCUEIL (BÊTA, 15/12/2026) ----------
   Le module accueil/accueil.js dessine l'accueil validé (décor du toit urbain, interface, panneau des quêtes).
   Il ne lit et n'écrit les données QUE par l'objet ci-dessous, qui reprend les calculs de l'ancien accueil sans les changer
   (niveau, XP, série, quêtes du moteur, réclamation, saisies). L'ancien accueil (vAccueil) reste intact et sert de secours.
   OFFICIEL depuis le 15/12 au soir (décision de Kenny) : le nouvel accueil est celui par défaut. L'ancien reste en secours :
   automatiquement si le nouveau plante à l'affichage, ou sur demande (localStorage 'quest_accueil' = 'ancien', réglable dans
   Mon âme ou Réglages, ou adresse ?accueil=ancien ; ?accueil=beta remet le nouveau). Aucune donnée du joueur n'est touchée. */
const ACC_K='quest_accueil';
function accueilBeta(){let v=null;try{v=localStorage.getItem(ACC_K)}catch(e){}return v!=='ancien'&&!!Quest.accueilBeta}
function navSkin(){const nv=document.getElementById('tabs');if(!nv)return;const on=accueilBeta();if(!navSkin.old)navSkin.old=nv.innerHTML;
 if(on&&!nv.classList.contains('beta')){nv.classList.add('beta');nv.innerHTML='<div>'+[['accueil','ic_accueil','Accueil'],['train','ic_haltere','Entraînement'],['course','ic_coureur','Course'],['quete','ic_parchemin','Quêtes'],['ame','ic_silhouette','Mon âme']]
  .map(([t,ic,l])=>`<button data-t="${t}"><span class="bic${ic==='ic_haltere'?' lg':''}" style="--m:url(${new URL('accueil/assets/ui/'+ic+'.webp',location.href).href})"></span>${l}</button>`).join('')+'</div>'}
 else if(!on&&nv.classList.contains('beta')){nv.classList.remove('beta');nv.innerHTML=navSkin.old}
 nv.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab))}
async function sauvegardeAvantBeta(){ // point de restauration des données, fait une seule fois, avant la première activation
 try{const K='sauvegarde_avant_accueil_beta';if(await store.get(K))return;const snap={date:Date.now(),version:APPV};
  for(const k of['profil','modeles','seances','active','plan','courses','courseActive'])snap[k]=await store.get(k);
  snap.local={};for(const k of['quest_moteur','quest_quetes_ok']){try{snap.local[k]=localStorage.getItem(k)}catch(e){}}
  store.set(K,snap)}catch(e){console.error(e)}}
// A10 : ACTIVER le nouvel accueil est la transition d'interface (c'est là que l'ancienne copie « avant bêta » était prise) : un point de
// restauration À JOUR est pris à ce moment (un seul point de ce motif existe : il est remplacé, jamais empilé ; rien n'est créé si les
// données n'ont pas changé depuis le dernier point). Revenir à l'ancien accueil (secours) est un simple changement d'affichage : aucun
// point, aucune donnée touchée (RC04 du lot 1). Afficher l'accueil, changer d'onglet ou recharger la page n'en crée jamais.
// AUDIT B04 : la transition n'a lieu qu'APRÈS la confirmation du point (pointObligatoire relit le point dans IndexedDB). Point refusé :
// le choix d'accueil n'est pas écrit, l'accueil ne change pas, le joueur est prévenu.
const pointAccueil=()=>D.pointObligatoire('avant un changement d\'accueil').catch(e=>{console.error(e);return{ok:false,id:null}});
const REFUS_POINT='Le point de restauration n\'a pas pu être créé (téléphone plein ou stockage indisponible) : l\'accueil ne change pas.';
async function basculerAccueil(beta){const v=beta?'beta':'ancien';
 if(beta&&!(await pointAccueil()).ok){toast(REFUS_POINT);return false} // A10 : un point à jour avant d'ACTIVER le nouvel accueil ; revenir à l'ancien (secours) est un simple changement d'affichage, rien n'est copié
 let ok=false;try{localStorage.setItem(ACC_K,v);ok=localStorage.getItem(ACC_K)===v}catch(e){}
 if(!ok){toast('Le téléphone n\'a pas pu enregistrer ce choix : l\'accueil ne change pas.');return false} // clôture, correction 2
 if(beta)sauvegardeAvantBeta();navSkin();
 toast(beta?'Nouvel accueil rétabli':'Ancien accueil (secours) activé');return true}
function accueilBetaStop(){document.body.classList.remove('acc2');try{Quest.accueilBeta&&Quest.accueilBeta.demonter()}catch(e){console.error(e)}}
function rafraichirAccueil(){if(accueilBeta()&&document.body.classList.contains('acc2')){try{return Quest.accueilBeta.rafraichir()}catch(e){console.error(e)}}vAccueil()}
function vAccueilBeta(){sauvegardeAvantBeta();try{document.body.classList.add('acc2');Quest.accueilBeta.monter(app,ACC_API)}
 catch(e){console.error(e);accueilBetaStop();toast('Nouvel accueil indisponible : ancien accueil affiché');vAccueil()}}
const ZNOM=t=>String(t).replace(/\b(pectoraux|dos|epaules|quadriceps|ischios|fessiers|abdos|biceps|triceps|mollets|trapezes|obliques|avantbras)\b/g,z=>(ZL[z]||z).toLowerCase());
const ACC_ACT={prot:'+ Noter',repas:'+ Noter',pesee:'Se peser',bilan:'Faire le bilan'};
/* RÉCLAMATION D'UNE QUÊTE (lot 1B, C3). Barème inchangé : l'XP est celle de la quête, calculée par le moteur.
 * Contrat : docs/lot1b_protection/CONTRATS_IDEMPOTENCE.md
 * - profil.qok et profil.xpQ sont écrits ensemble (même objet, même transaction IndexedDB) : c'est là que vit la récompense.
 * - « quest_quetes_ok » (garde-fou du moteur, localStorage) reste lu : une quête marquée d'un côté OU de l'autre n'est jamais payée.
 * - Avant de laisser le moteur marquer son garde-fou, l'intention (clé + XP) est notée dans « quest_quetes_en_cours ».
 *   Une coupure entre le garde-fou et le profil est ainsi réparée au démarrage (reprendreQuetes) : l'XP due est payée une fois.
 * - Garde-fou marqué SANS intention et profil non marqué (profil plus ancien remis par une restauration) : rien n'est payé, comme avant.
 * - La dernière vérification porte sur le profil ENREGISTRÉ, dans la transaction qui écrit.
 * Au démarrage, Quest.quetes.reclamer est remplacé par cette fonction : tout appelant passe par le même garde-fou.
 * moteur.js n'est pas modifié ; sa fonction d'origine reste appelée ici (reclamerMoteur). */
let reclamerMoteur=null;
let qConf=Promise.resolve(false); // clôture, correction 2 : issue du dernier paiement de quête (vrai = récompense ENREGISTRÉE). La réussite n'est annoncée qu'après. // la fonction d'origine de moteur.js (fichier non modifié), gardée au démarrage
const QEC='quest_quetes_en_cours';
const qMiroir=()=>{try{const r=JSON.parse(localStorage.getItem('quest_quetes_ok')||'{}');return r&&typeof r==='object'&&!Array.isArray(r)?r:{}}catch(e){return{}}};
const qecLire=()=>{try{const r=JSON.parse(localStorage.getItem(QEC)||'{}');return r&&typeof r==='object'&&!Array.isArray(r)?r:{}}catch(e){return{}}};
const qecEcrire=r=>{try{if(Object.keys(r).length)localStorage.setItem(QEC,JSON.stringify(r));else localStorage.removeItem(QEC);return true}catch(e){return false}};
const qecFin=k=>{const r=qecLire();if(k in r){delete r[k];qecEcrire(r)}};
// Paie la quête SUR LE PROFIL ENREGISTRÉ, dans une transaction : le marqueur et l'XP sont ajoutés à ce qui est enregistré, sauf si la
// quête y est déjà. La mémoire de l'onglet reprend ensuite le profil enregistré. Un autre onglet qui paie une autre quête au même
// moment n'est donc pas écrasé, et la même quête n'est payée qu'une fois.
function qPayer(k,xp,P){return store.modifier(['profil'],lu=>{const p=lu.profil&&typeof lu.profil==='object'&&!Array.isArray(lu.profil)?JSON.parse(JSON.stringify(lu.profil)):JSON.parse(JSON.stringify({...P,qok:{...P.qok,[k]:undefined},xpQ:Math.max(0,(+P.xpQ||0)-xp)}));
   if(!p.qok||typeof p.qok!=='object'||Array.isArray(p.qok))p.qok={};if(p.qok[k])return null;p.qok[k]=1;p.xpQ=(Number.isFinite(p.xpQ)?p.xpQ:0)+xp;return{profil:p}}).then(r=>{
  if(r.ok&&!r.persiste){ // ni IndexedDB ni le secours n'ont pris la récompense : elle n'est pas comptée, et on le dit
   const enr=r.lu.profil;if(enr&&typeof enr==='object')adopter(P,enr);else{if(P.qok)delete P.qok[k];P.xpQ=Math.max(0,(+P.xpQ||0)-xp)}
   try{rafraichirAccueil()}catch(e){console.error(e)} // l'intention reste notée : la récompense sera payée au prochain démarrage (reprendreQuetes)
   if(!document.getElementById('qko'))modal(`<h3>Récompense non enregistrée</h3><p class="small" style="margin-top:6px">Le téléphone a refusé d'écrire (stockage plein ou indisponible). Les ${esc(xp)} XP de cette quête ne sont <b>pas comptés</b> pour l'instant.</p><p class="small" style="margin-top:6px">Rien n'est perdu : Quest les ajoutera au prochain démarrage, dès que le téléphone acceptera d'écrire.</p><button class="btn p w" data-close style="margin-top:16px">Fermer</button>`,m=>{m.id='qko'});
   return r}
  const enr=r.ecrit?r.ecrit.profil:r.lu.profil;if(enr&&typeof enr==='object')adopter(P,enr);
  if(!r.ok){toast('Quête déjà réclamée')}
  if(!r.ok||r.perime)try{rafraichirAccueil()}catch(e){console.error(e)}
  if(!r.secours)qecFin(k); // écriture mise à l'abri dans le secours : l'intention reste jusqu'au prochain démarrage
  return r})}
function reclamerQuete(x){if(!x||x.id==null||!(x.pct>=100))return 0; // quête non terminée, ou progression illisible : rien à payer, rien à marquer
 const k=x.id+'@'+x.fin,P=S.profil;if(!P.qok||typeof P.qok!=='object')P.qok={};
 if(P.qok[k]){const R=qMiroir();if(!R[k]){R[k]=Date.now();try{localStorage.setItem('quest_quetes_ok',JSON.stringify(R))}catch(e){}}return 0} // miroir perdu : réparé, rien n'est payé
 if(qMiroir()[k]){ // garde-fou marqué, profil en mémoire non marqué : autre onglet, ou profil plus ancien restauré. Rien n'est payé.
  store.get('profil').then(enr=>{if(enr&&enr.qok&&enr.qok[k]&&!P.qok[k]){P.qok[k]=1;if(Number.isFinite(enr.xpQ))P.xpQ=enr.xpQ;try{rafraichirAccueil()}catch(e){console.error(e)}}}); // rattrape un autre onglet
  // Clôture, correction 2 : si une intention de paiement attend encore pour cette quête (paiement non confirmé plus tôt, téléphone plein),
  // toucher « Réclamer » réessaie tout de suite, aux mêmes conditions que la reprise du démarrage : le profil ENREGISTRÉ n'est payé qu'une fois.
  const e=qecLire()[k];if(e&&e.xp>0){P.qok[k]=1;P.xpQ=(+P.xpQ||0)+e.xp;qConf=qPayer(k,e.xp,P).then(r=>!!(r&&r.ok&&r.persiste),er=>{console.error(er);return false});return e.xp}
  return 0}
 // Intention notée AVANT le garde-fou du moteur, et VÉRIFIÉE (relue). Si elle n'a pas pu être écrite, rien n'est marqué ni payé :
 // la quête reste réclamable. Sans elle, une coupure laisserait le garde-fou marqué et l'XP perdue.
 const E=qecLire();E[k]={xp:+x.xp||0,le:Date.now()};
 if(!qecEcrire(E)||!qecLire()[k]){if(!document.getElementById('qko'))modal(`<h3>Récompense non enregistrée</h3><p class="small" style="margin-top:6px">Le téléphone a refusé d'écrire (stockage local plein ou indisponible). La quête n'est <b>pas</b> réclamée et aucune XP n'est comptée.</p><p class="small" style="margin-top:6px">Rien n'est perdu : libère de la place, puis réclame-la de nouveau.</p><button class="btn p w" data-close style="margin-top:16px">Fermer</button>`,m=>{m.id='qko'});return 0}
 let xp=0;try{xp=(reclamerMoteur||Quest.quetes.reclamer)(x)||0}catch(e){console.error(e)}
 if(!xp){qecFin(k);return 0}
 P.qok[k]=1;P.xpQ=(+P.xpQ||0)+xp;qConf=qPayer(k,xp,P).then(r=>!!(r&&r.ok&&r.persiste),e=>{console.error(e);return false});
 return xp}
// Au démarrage : termine un paiement de quête interrompu entre le garde-fou du moteur (localStorage) et le profil (IndexedDB).
function reprendreQuetes(){const E=qecLire(),P=S.profil,M=qMiroir();if(!P.qok||typeof P.qok!=='object')P.qok={};
 for(const[k,e]of Object.entries(E)){
  if(P.qok[k]||!M[k]||!e||!(e.xp>0)){qecFin(k);continue} // profil déjà enregistré, ou rien n'avait été marqué : rien à réparer
  P.qok[k]=1;P.xpQ=(+P.xpQ||0)+e.xp;qPayer(k,e.xp,P).then(r=>{if(r.ok&&r.persiste)toast('Récompense de quête récupérée après une interruption : +'+e.xp+' XP')})}}
const ACC_API={
 version:()=>APPV,
 corps:()=>S.profil.corps,
 image:()=>ameSrc(S.profil.corps,'front'),           // personnage statique du joueur (curseurs compris), en attendant le moteur AAE de face
 niveau:()=>{const x=xpTotal(),{n,p}=niveau(x);return{n,p,xp:x,de:100*(n-1)**2,a:100*n**2}},
 seances:()=>S.seances.length,
 bilan:()=>onboarding(),
 serie:()=>{const jours=new Set(S.seances.map(s=>day(s.debut)));let c=0,d=new Date();d.setHours(0,0,0,0);if(!jours.has(day(d.getTime())))d.setDate(d.getDate()-1);while(jours.has(day(d.getTime()))){c++;d.setDate(d.getDate()-1)}return c},
 quetes:()=>{ // même liste que l'onglet « Jour » de l'ancien accueil
  const q=S.profil.quete,qok=S.profil.qok||{},QJ=[];let G=null;try{if(Quest.quetes&&S.profil.poids)G=Quest.quetes.generer()}catch(e){console.error(e)}
  if(q&&Date.now()<=q.fin)QJ.push({id:'eveil',nom:q.nom,txt:q.faite?'1 / 1':'0 / 1',pct:q.faite?100:0,xp:q.xp,fin:q.fin,auto:1,faite:!!q.faite});
  const fq=x=>({...x,nom:ZNOM(x.nom),txt:`${String(x.prog).replace('.',',')} / ${String(x.cible).replace('.',',')} ${x.unite}`});
  const aj=day(Date.now()),fait=S.seances.some(s=>day(s.debut)===aj);
  const L=G?QJ.concat(G.Jour.map(fq)):(QJ.length?QJ:[{id:'j',nom:'1 séance aujourd\'hui',txt:fait?'1 / 1':'0 / 1',pct:fait?100:0,auto:1,faite:fait}]);
  return{liste:L.map(x=>({...x,pris:!!qok[x.id+'@'+x.fin],action:ACC_ACT[x.id]||null})),surMesure:!!G,fin:q&&Date.now()<=q.fin?q.fin:minuit()}},
 reclamer:x=>reclamerQuete(x),
 confirmee:()=>qConf,                                // promesse : la dernière récompense réclamée est-elle enregistrée ? (clôture, correction 2)
 saisir:id=>saisie(id),
 gains:()=>{try{if(!S.profil.poids||!Quest.moteur)return null;return Quest.moteur.gainsDuJour()}catch(e){return null}},
 entrainer:()=>{const q=S.profil.quete;if(S.active)return go('run','train');
  if(q&&!q.faite&&Date.now()<=q.fin&&q.seance&&q.seance.items.length)return remplacerPlan({nom:q.seance.nom,items:JSON.parse(JSON.stringify(q.seance.items)),modeleId:null},()=>go('plan','train'));
  remplacerPlan({nom:'',items:[],modeleId:null},()=>{ui.sel=[];ui.autre=null;go('build','train')})},
 onglet:t=>{if(t==='train')return go(S.active&&!menuL2()?'run':'home','train');go('home',t)}, // lot 2 : avec M01, on arrive au menu (bandeau de reprise)
 classement:()=>{go('home','quete');setTimeout(()=>{const b=$('#classBox');if(b)b.scrollIntoView({block:'start'})},60)},
 ancienAccueil:()=>{basculerAccueil(false).then(render)},
 toast:m=>toast(m),modal:(h,b)=>modal(h,b),esc
};
/* ---------- SAISIES du moteur du corps : protéines (mode léger), pesée, bilan du mois ---------- */
// Clôture, correction 2 : le journal du corps (repas, pesée, mensurations) est écrit par moteur.js, qui ne dit pas s'il a réussi.
// On le vérifie ici, sans toucher au moteur, en comparant ce qui est enregistré à ce que le moteur a en mémoire.
const journalEcrit=()=>{try{const m=Quest.moteur&&Quest.moteur._brut&&Quest.moteur._brut();return !!m&&localStorage.getItem('quest_moteur')===JSON.stringify(m)}catch(e){return false}};
function echecJournal(){if(document.getElementById('jko'))return;
 modal(`<h3>Enregistrement impossible</h3><p class="small" style="margin-top:6px">Le téléphone n'a pas pu enregistrer ta saisie : son stockage est plein ou indisponible. Elle est encore comptée à l'écran, mais elle sera perdue si tu fermes Quest maintenant.</p><p class="small" style="margin-top:8px">Libère de la place sur le téléphone, puis réessaie.</p><div class="row" style="margin-top:16px"><button class="btn ghost grow" data-close>Plus tard</button><button class="btn p grow" id="jkre">Réessayer</button></div>`,(m,c)=>{m.id='jko';
  m.querySelector('#jkre').onclick=()=>{c();try{Quest.moteur.repas({prot:0})}catch(e){console.error(e)} // réécrit le journal tel qu'il est en mémoire, sans rien y ajouter
   if(journalEcrit()){toast('Enregistré.');if(tab==='accueil')rafraichirAccueil()}else echecJournal()}})}
function saisie(id){const M=Quest.moteur;if(!M)return;const re=()=>{if(tab==='accueil')rafraichirAccueil()},actif=()=>!M.actif||M.actif();
 if(id==='prot'||id==='repas'){modal(`<h3>Protéines mangées</h3><p class="small">Ajoute ce que tu viens de manger. Repères : 1 œuf ≈ 6 g, 100 g de poulet ≈ 25 g, 1 yaourt grec ≈ 10 g, 1 dose de whey ≈ 24 g.</p>
  <div class="row" style="margin-top:12px;flex-wrap:wrap">${[6,10,20,25,30].map(g=>`<button class="btn ghost" data-g="${g}">+${g} g</button>`).join('')}</div>
  <div class="row" style="margin-top:10px"><input class="inp grow" id="pg" inputmode="numeric" placeholder="Autre quantité (g)"><button class="btn p" id="pok">Ajouter</button></div>`,(m,c)=>{
  const add=g=>{g=+g;if(!(g>0&&g<300))return;const a=actif();M.repas({prot:g});c();if(!a||journalEcrit())toast('+'+g+' g de protéines');else echecJournal();re()};
  m.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>add(b.dataset.g));m.querySelector('#pok').onclick=()=>add(m.querySelector('#pg').value)});return}
 const mois=id==='bilan',fille=S.profil.sexe==='fille';
 modal(`<h3>${mois?'Bilan du corps':'Pesée'}</h3><p class="small">${mois?'Mesure au mètre ruban, le matin, à jeun. Tour de taille au nombril, cou sous la pomme d\'Adam'+(fille?', hanches au plus large':'')+'.':'Le matin, à jeun, après être allé aux toilettes : c\'est la pesée la plus fiable.'}</p>
  <div class="bln2"><span>Poids (kg)</span><input class="inp" id="kg" inputmode="decimal" value="${esc(S.profil.poids||'')}"></div>
  ${mois?`<div class="bln2"><span>Tour de taille (cm)</span><input class="inp" id="tt" inputmode="decimal"></div><div class="bln2"><span>Cou (cm)</span><input class="inp" id="cou" inputmode="decimal"></div>${fille?'<div class="bln2"><span>Hanches (cm)</span><input class="inp" id="ha" inputmode="decimal"></div>':''}`:''}
  <button class="btn p w" id="mok" style="margin-top:12px">Enregistrer</button>`,(m,c)=>m.querySelector('#mok').onclick=()=>{const n=k=>{const e=m.querySelector('#'+k);return e?parseFloat(String(e.value).replace(',','.')):NaN};
  const kg=n('kg');if(!(kg>=30&&kg<=300))return toast('Poids entre 30 et 300 kg');const a=actif();M.pesee(kg);S.profil.poids=kg;
  if(mois){const ms={taille:n('tt'),cou:n('cou')};if(fille)ms.hanches=n('ha');if(ms.taille>40&&ms.cou>20)M.mensurations(ms)}const jOk=!a||journalEcrit();c();save('profil').then(ok=>{if(ok&&jOk)toast('Enregistré');else if(!jOk)echecJournal()});re()})} // « Enregistré » seulement si le journal ET le profil sont écrits ; un profil refusé ouvre la fenêtre « Enregistrement impossible »
hooks.on('corps:bilan',({corps,changement})=>{if(!changement||!BODIES[corps]||corps===S.profil.corps)return;const av=S.profil.corps;S.profil.corps=corps;save('profil');hooks.emit('ame:changee',{corps,auto:1});
 setTimeout(()=>modal(`<h3 class="ttl" style="font-size:28px">Ton âme a changé</h3><p class="small">${esc(BODIES[av]?BODIES[av].nom:'')} → <b>${esc(BODIES[corps].nom)}</b>. C'est le résultat estimé de tes séances, de tes repas et de tes pesées des dernières semaines.</p><img src="img/${BODIES[corps].front}" alt="" style="width:100%;max-height:50vh;object-fit:contain;margin-top:10px"><button class="btn p w" data-close style="margin-top:10px">Continuer</button>`),400);if(tab==='accueil')rafraichirAccueil()});

/* ---------- COURSE : GPS écran allumé, vue en perspective avec le coureur en 8 directions (repris de la maquette V1) ----------
   La carte Google réelle viendra avec la clé Google Cloud (feuille de route 4.4). En attendant, le sol est une grille
   en perspective qui tourne avec ta direction, et ton vrai trajet GPS y est tracé. */
const CR={run:null,watch:null,raf:0,demo:null,rot:0};
const R_T=6371000,rad=Math.PI/180;
function hav(a,b){const dl=(b[0]-a[0])*rad,dn=(b[1]-a[1])*rad,x=Math.sin(dl/2)**2+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*Math.sin(dn/2)**2;return 2*R_T*Math.asin(Math.min(1,Math.sqrt(x)))}
function loc(o,p){return[(p[1]-o[1])*rad*R_T*Math.cos(o[0]*rad),(p[0]-o[0])*rad*R_T]}
function allure(sec,m){if(m<20)return'—';const s=sec/(m/1000);return Math.floor(s/60)+"'"+String(Math.round(s%60)).padStart(2,'0')+'"'}
function km(m){return(m/1000).toFixed(2).replace('.',',')}
function elapsed(r,now=Date.now()){return(r.acc+(r.pause?0:now-r.t0))/1000*(r.demo?4:1)}
function newRun(demo){return{id:uid(),debut:Date.now(),t0:Date.now(),acc:0,pause:false,pts:[],dist:0,splits:[],demo:!!demo,head:0}}
function onPos(p){const r=CR.run;if(!r||r.pause)return;const c=p.coords,pt=[c.latitude,c.longitude,p.timestamp||Date.now(),c.accuracy||0];
 r.last=pt;if(pt[3]>35)return dessinerHud();
 const L=r.pts[r.pts.length-1];
 if(L){const d=hav(L,pt),dt=(pt[2]-L[2])/1000;if(d<2)return dessinerHud();if(!r.demo&&dt>0&&d/dt>12)return;
  const before=r.dist;r.dist+=d;const [x,y]=loc(L,pt);r.head=Math.atan2(x,y);
  const kmPass=Math.floor(r.dist/1000);if(kmPass>Math.floor(before/1000)){r.splits.push(elapsed(r))}}
 r.pts.push(pt);if(!r.demo&&r.pts.length%5===0){S.courseActive=r;save('courseActive')}dessinerHud()}
function gpsStart(){if(CR.watch!=null||CR.run.demo)return;if(!('geolocation'in navigator)){toast('GPS indisponible sur cet appareil');return}
 CR.watch=navigator.geolocation.watchPosition(onPos,e=>{const h=$('#gps');if(h)h.textContent=e.code===1?'GPS refusé : autorise la localisation pour Quest':'Signal GPS perdu, je cherche…'},{enableHighAccuracy:true,maximumAge:0,timeout:20000})}
function gpsStop(){if(CR.watch!=null){try{navigator.geolocation.clearWatch(CR.watch)}catch(e){}CR.watch=null}clearInterval(CR.demo);CR.demo=null;cancelAnimationFrame(CR.raf)}
// démo : un parcours simulé autour d'un point fixe (accéléré ×4), jamais enregistré
function demoStart(){const o=[50.8466,4.3528];let a=0,t=Date.now(),d=0,x=0,y=0;const seg=[[0,180],[90,120],[0,140],[-90,200],[180,90],[-90,60],[0,260]];let si=0,left=seg[0][1];
 CR.demo=setInterval(()=>{const v=3.1*4;let step=v;while(step>0){const s=Math.min(step,left);const ang=seg[si][0]*rad;x+=Math.sin(ang)*s;y+=Math.cos(ang)*s;step-=s;left-=s;if(left<=0){si=(si+1)%seg.length;left=seg[si][1]}}
  t+=1000;onPos({coords:{latitude:o[0]+y/(R_T*rad),longitude:o[1]+x/(R_T*rad*Math.cos(o[0]*rad)),accuracy:5},timestamp:t})},1000)}
function vCourse(){if(S.courseActive&&!CR.run){CR.run=S.courseActive}
 if(CR.run)return vCourseRun();
 const L=(S.courses||[]).slice().reverse();
 app.innerHTML=topbar()+`<h1>Course</h1><div class="sub">Ton âme court sur ton vrai trajet GPS. Garde l'écran allumé : une app web ne suit pas le GPS écran éteint.</div>
 <div class="crs-hero"><div class="crs-sp" style="background-position:0 0"></div></div>
 <button class="btn p w" id="cgo" style="margin-top:14px">▶ Démarrer une course</button>
 <button class="btn ghost w" id="cdemo" style="margin-top:10px">Voir une course simulée (démo, non enregistrée)</button>
 <h2>Mes courses</h2>${L.length?L.map(c=>`<button class="hist" data-c="${esc(c.id)}"><div class="grow"><b>${km(c.dist)} km · ${fmtT(c.duree)}</b><div class="small">${new Date(c.debut).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})} · ${allure(c.duree,c.dist)} /km</div></div><span class="xp">+${esc(c.xp)} XP</span></button>`).join(''):'<div class="empty">Aucune course pour l\'instant.</div>'}
 <div class="note">La vraie carte Google (rues, parcs) arrivera avec la clé Google Cloud. Ton trajet, ta distance et ton allure sont déjà réels.</div>`;
 $('#cgo').onclick=()=>{unlockAudio();CR.run=newRun(false);S.courseActive=CR.run;save('courseActive');wakeOn();vCourseRun()};
 $('#cdemo').onclick=()=>{CR.run=newRun(true);wakeOn();vCourseRun()};
 app.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>vCourseFin(S.courses.find(c=>c.id===b.dataset.c)))}
function vCourseRun(){const r=CR.run;document.body.classList.add('acc');
 app.innerHTML=`<div class="crun"><canvas id="cv"></canvas><div class="cdrag" id="cdrag" aria-label="Glisse le doigt pour tourner la vue"></div>
 <div class="chud"><div class="cut2 cbox big"><span>DISTANCE${r.demo?' · DÉMO':''}</span><b class="ttl" id="cd">0,00<small> KM</small></b></div><div class="cut2 cbox"><span>DURÉE</span><b class="ttl" id="ct">0:00</b><small id="cp">— /km</small></div></div>
 <div class="cgps" id="gps">${r.demo?'Parcours simulé':'Recherche du signal GPS…'}</div><div class="ccam" id="ccam">GLISSE POUR TOURNER · DE DOS</div>
 <div class="cbtm"><p>L'écran reste allumé pendant la course.</p><div class="crow"><button class="cut sec" id="cpause">${r.pause?'REPRENDRE':'PAUSE'}</button><button class="cut cta" id="cend" style="flex:1.4;text-align:center">TERMINER</button></div></div></div>`;
 const cv=$('#cv'),ctx=cv.getContext('2d'),sp=new Image();sp.src='img/course_sprite.webp';
 const fit=()=>{const b=cv.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);cv.width=b.width*d;cv.height=b.height*d;ctx.setTransform(d,0,0,d,0,0)};fit();const ro=new ResizeObserver(fit);ro.observe(cv);
 let drag=null;const dg=$('#cdrag');dg.onpointerdown=e=>{drag={x:e.clientX,r:CR.rot};try{dg.setPointerCapture(e.pointerId)}catch(_){}};dg.onpointermove=e=>{if(drag)CR.rot=drag.r+(e.clientX-drag.x)*.6};dg.onpointerup=dg.onpointercancel=()=>drag=null;
 const LBL=['DE DOS','TROIS-QUARTS DOS','PROFIL','TROIS-QUARTS FACE','DE FACE','TROIS-QUARTS FACE','PROFIL','TROIS-QUARTS DOS'],ROWS=[0,1,2,3,4,3,2,1];let lastCam=-1,head=r.head||0;
 const frame=now=>{if(!document.body.contains(cv)){ro.disconnect();return}
  const W=cv.clientWidth,H=cv.clientHeight;head+=((r.head||0)-head+Math.PI*3)%(Math.PI*2)-Math.PI;head=head*0.9+(r.head||0)*0.1;
  const a=head+CR.rot*rad,ca=Math.cos(a),sa=Math.sin(a),o=r.pts[0],P=r.pts.length?loc(o,r.pts[r.pts.length-1]):[0,0];
  const hz=H*.18,f=W*1.05,CH=9,B=14,sy0=hz+f*CH/B; // horizon, focale, hauteur caméra, recul
  const proj=(wx,wy)=>{const dx=wx-P[0],dy=wy-P[1],xr=dx*ca-dy*sa,z=dx*sa+dy*ca+B;return z<1?null:[W/2+f*xr/z,hz+f*CH/z,z]};
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#3b2370');g.addColorStop(.18,'#1a1230');g.addColorStop(.19,'#15111f');g.addColorStop(1,'#0b0a10');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // grille au sol (20 m)
  ctx.lineWidth=1;const S20=10,gx=Math.round(P[0]/S20)*S20,gy=Math.round(P[1]/S20)*S20;
  for(let i=-20;i<=20;i++)for(const vert of[0,1]){ctx.beginPath();let st=false;for(let j=-20;j<=20;j++){const wx=vert?gx+i*S20:gx+j*S20,wy=vert?gy+j*S20:gy+i*S20,q=proj(wx,wy);if(!q){st=false;continue}if(!st){ctx.moveTo(q[0],q[1]);st=true}else ctx.lineTo(q[0],q[1])}
   ctx.strokeStyle='rgba(143,69,255,.22)';ctx.stroke()}
  // trajet
  if(r.pts.length>1){const pts=r.pts.map(p=>loc(o,p));for(const[w,c]of[[14,'rgba(143,69,255,.35)'],[5,'#d8c1ff']]){ctx.beginPath();let st=false;for(let i=0;i<pts.length;i++){const q=proj(pts[i][0],pts[i][1]);if(!q){st=false;continue}const lw=Math.max(1,w*B/q[2]);ctx.lineWidth=lw;if(!st){ctx.moveTo(q[0],q[1]);st=true}else ctx.lineTo(q[0],q[1])}ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
   const s0=proj(pts[0][0],pts[0][1]);if(s0){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s0[0],s0[1],Math.max(3,8*B/s0[2]),0,7);ctx.fill()}}
  // ombre + coureur
  const cam=((Math.round(CR.rot/45)%8)+8)%8,row=ROWS[cam],moving=!r.pause&&r.pts.length>1&&(Date.now()-(r.pts[r.pts.length-1][2]||0)<(r.demo?3e5:8000)||r.demo&&!r.pause);
  const fi=moving?Math.floor(now/90)%8:0,h=Math.min(H*.3,230),w=h*100/160;
  ctx.fillStyle='rgba(143,69,255,.55)';ctx.beginPath();ctx.ellipse(W/2,sy0,w*.55,w*.13,0,0,7);ctx.fill();
  if(sp.complete&&sp.naturalWidth){const fw=sp.naturalWidth/8,fh=sp.naturalHeight/5;ctx.save();ctx.translate(W/2,sy0+h*.03);if(cam>4)ctx.scale(-1,1);ctx.shadowColor='rgba(201,168,255,.8)';ctx.shadowBlur=14;ctx.drawImage(sp,fi*fw,row*fh,fw,fh,-w/2,-h,w,h);ctx.restore()}
  if(cam!==lastCam){lastCam=cam;const c=$('#ccam');if(c)c.textContent='GLISSE POUR TOURNER · '+LBL[cam]}
  CR.raf=requestAnimationFrame(frame)};
 cancelAnimationFrame(CR.raf);CR.raf=requestAnimationFrame(frame);
 render.tick=setInterval(dessinerHud,1000);dessinerHud();
 if(r.demo){if(!CR.demo&&!r.pause)demoStart()}else if(!r.pause)gpsStart();
 $('#cpause').onclick=()=>{if(r.pause){r.pause=false;r.t0=Date.now();if(r.demo)demoStart();else gpsStart()}else{r.acc+=Date.now()-r.t0;r.pause=true;gpsStop();CR.raf=requestAnimationFrame(()=>{})}if(!r.demo){S.courseActive=r;save('courseActive')}vCourseRun()};
 $('#cend').onclick=()=>confirmBox(r.dist<50?'Moins de 50 m parcourus. Arrêter quand même ?':'Terminer la course ?','Terminer',finCourse)}
function dessinerHud(){const r=CR.run;if(!r)return;const d=$('#cd'),t=$('#ct'),p=$('#cp'),g=$('#gps');if(!d)return;const e=elapsed(r);
 d.innerHTML=km(r.dist)+'<small> KM</small>';t.textContent=fmtT(e);p.textContent=allure(e,r.dist)+' /km';
 if(g&&!r.demo){g.textContent=r.pause?'En pause':r.last?(r.last[3]>35?'Signal GPS faible ('+Math.round(r.last[3])+' m)':'GPS ok · précision '+Math.round(r.last[3])+' m'):'Recherche du signal GPS…'}}
function finCourse(){const r=CR.run;gpsStop();wakeOff();const duree=elapsed(r);if(!r.pause)r.acc+=Date.now()-r.t0;
 const kmF=r.dist/1000,xp=Math.round(kmF*25)+(kmF>=1?30:0);
 const c={id:r.id,debut:r.debut,fin:Date.now(),duree,dist:Math.round(r.dist),splits:r.splits,pts:r.pts.map(p=>[+p[0].toFixed(6),+p[1].toFixed(6),p[2]]),xp,demo:r.demo};
 CR.run=null;S.courseActive=null;save('courseActive');document.body.classList.remove('acc');
 if(!r.demo&&r.dist>=50){S.courses=S.courses||[];S.courses.push(c);save('courses');hooks.emit('course:terminee',c)}
 vCourseFin(c)}
function vCourseFin(c){if(!c)return vCourse();document.body.classList.remove('acc');const pts=c.pts.length?c.pts.map(p=>loc(c.pts[0],p)):[];
 let x0=Math.min(0,...pts.map(p=>p[0])),x1=Math.max(1,...pts.map(p=>p[0])),y0=Math.min(0,...pts.map(p=>p[1])),y1=Math.max(1,...pts.map(p=>p[1]));const Wd=340,Hd=240,sc=Math.min((Wd-40)/(x1-x0||1),(Hd-40)/(y1-y0||1));
 const xy=p=>[(20+(p[0]-x0)*sc+(Wd-40-(x1-x0)*sc)/2).toFixed(1),(Hd-20-(p[1]-y0)*sc-(Hd-40-(y1-y0)*sc)/2).toFixed(1)];const path=pts.map((p,i)=>(i?'L':'M')+xy(p).join(' ')).join(' ');
 const sp=c.splits.map((t,i)=>t-(i?c.splits[i-1]:0)),best=sp.length?Math.min(...sp):0;
 app.innerHTML=topbar()+`<div class="small">${new Date(c.debut).toLocaleString('fr-FR',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}${c.demo?' · démo, non enregistrée':''}</div><h1 class="ttl" style="font-size:34px;margin:2px 0 10px">Course terminée</h1>
 <div class="cmap"><svg viewBox="0 0 ${Wd} ${Hd}" role="img" aria-label="Trajet complet"><defs><pattern id="gr" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#2b2140" stroke-width="1"/></pattern></defs><rect width="${Wd}" height="${Hd}" fill="url(#gr)"/>
 ${path?`<path d="${path}" fill="none" stroke="#8f45ff" stroke-width="12" stroke-linejoin="round" stroke-linecap="round" opacity=".35"/><path d="${path}" fill="none" stroke="#d8c1ff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${xy(pts[0])[0]}" cy="${xy(pts[0])[1]}" r="7" fill="#fff"/><circle cx="${xy(pts[pts.length-1])[0]}" cy="${xy(pts[pts.length-1])[1]}" r="8" fill="#8f45ff"/>`:''}</svg></div>
 <div class="cgrid">${[['DISTANCE',km(c.dist)+' km'],['DURÉE',fmtT(c.duree)],['ALLURE',allure(c.duree,c.dist)+' /km'],['MEILLEUR KM',best?allure(best,1000):'—'],['POINTS GPS',c.pts.length],['XP',c.demo?'démo':'+'+c.xp]].map(([a,b])=>`<div class="cut2 cbox"><span>${a}</span><b class="ttl">${b}</b></div>`).join('')}</div>
 ${sp.length?`<h2>Temps par km</h2>${sp.map((t,i)=>`<div class="split"><span>km ${i+1}</span><span class="sbar2"><i style="width:${Math.round(best/t*100)}%"></i></span><b>${allure(t,1000)}</b></div>`).join('')}`:''}
 <div class="note">XP de course provisoire : 25 XP par km, +30 dès 1 km. L'endurance de ton âme sera calculée par le moteur du corps.</div>
 <button class="btn p w" id="cok" style="margin-top:12px">OK</button>`;
 $('#cok').onclick=()=>vCourse()}
/* ---------- démarrage ---------- */
// C17 : IndexedDB ne répond pas alors qu'il contenait un profil. On le dit, au lieu d'afficher un premier lancement.
function avisStockage(suite){modal(`<h3>Stockage du téléphone indisponible</h3><p class="small" style="margin-top:6px">Quest n'arrive pas à ouvrir tes données pour l'instant. Elles ne sont pas effacées.</p><p class="small" style="margin-top:6px">Ferme complètement Quest puis rouvre-le. Si tu continues maintenant, ce que tu fais est gardé à part et te sera proposé au retour de tes données.</p>
 <div style="display:grid;gap:10px;margin-top:16px"><button class="btn p" id="stre">Réessayer</button><button class="btn ghost" id="stco">Continuer sans mes données</button></div>`,(m,c)=>{m.id='stock';m.querySelector('#stre').onclick=()=>location.reload();m.querySelector('#stco').onclick=()=>{D.panneDebut();c();suite&&suite()}})}
async function boot(){try{const C=await D.charger();
 if(C.recharger){location.reload();return} // des données locales viennent d'être remises en place : on repart d'un état unique
 const[ex,bo]=await Promise.all([fetch('data/exos.json').then(r=>r.json()),fetch('data/bodies.json').then(r=>r.json())]);
 EX=ex;EXI=Object.fromEntries(EX.map(e=>[e.id,e]));BODIES=bo;Quest.exos=EXI;Quest.bodies=BODIES;Quest.save=save;Quest.demos=DEMOS;
 if(Quest.quetes&&Quest.quetes.reclamer&&!reclamerMoteur){reclamerMoteur=Quest.quetes.reclamer;Quest.quetes.reclamer=reclamerQuete} // C3 : un seul point d'entrée gardé
 for(const k of D.CLES){const v=C.etat[k];if(v!=null)S[k]=v} // C1 : état déjà passé par la lecture tolérante (rien n'est jeté, voir donnees.js)
 Quest.donnees={charge:C,recharger:()=>location.reload()};
 if(!BODIES[S.profil.corps]){if(S.profil.corps&&S.profil.corps!=='garcon_A_pose'&&!(await D.mettreDeCote('profil.corps','corps inconnu de cette version',S.profil.corps)))C.avis.push('Le corps de ton âme est inconnu de cette version et n\'a pas pu être mis de côté : il est laissé tel quel dans tes données.');S.profil.corps='garcon_A_pose'}
 if(S.profil.eq)ui.eq=S.profil.eq.slice();
 if(S.active){screen='run';tab='train';wakeOn()}
 try{const a=new URLSearchParams(location.search).get('accueil');if(a==='beta'||a==='ancien'){
   if(a==='beta'){const deja=localStorage.getItem(ACC_K)!=='ancien',pt=await pointAccueil(); // le point à jour est demandé dans tous les cas (clôture, A10 : SR05)
    if(deja||pt.ok){localStorage.setItem(ACC_K,'beta');sauvegardeAvantBeta()}else C.avis.push(REFUS_POINT)} // audit B04 : venant de l'ancien accueil, pas de transition sans point confirmé ; déjà sur le nouveau, il n'y a pas de transition à refuser
   else localStorage.setItem(ACC_K,a);
   history.replaceState(null,'',location.pathname)}}catch(e){}
 if(document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true})); // attend accueil/accueil.js (chargé après app.js)
 {const CS=window.QuestSeance;CS.installer({active:()=>S.active,ecrire:()=>save('active'),emit:(e,d)=>hooks.emit(e,d),signal:signalSeance,perime:()=>store.perime});CS.restaurer(id=>{const e=EXI[id];return e?e.mode:null});Quest.seance=CS} // lot 1C : aucune écriture avant charger()
 {const QE=window.QuestEntrainement;if(QE){QE.installer({etat:()=>S,instantane:()=>window.QuestSeance.instantane(),point:m=>D.pointObligatoire(m).catch(e=>{console.error(e);return{ok:false,id:null}}),
   brouillonVide,autoNom,estimeMin,nbInconnus,nbS,semaine,statsSemaine,commandes:ENT_CMD,image:()=>ameSrc(S.profil.corps,'front')});Quest.entrainement=QE;
  QE.enregistrer('seances',{afficher:()=>vSeances()});QE.enregistrer('progression',{afficher:()=>vProgression()});QE.enregistrer('corps',{afficher:()=>vCorps()});QE.enregistrer('grimoire',{afficher:()=>vGrimoire()}); // lot 2 : destinations de M01 (écrans existants) // lot 2 (socle) : installé après charger(), comme le contrôleur
  try{const a=new URLSearchParams(location.search).get('entrainement');if(a==='nouveau'||a==='ancien'){ // essais seulement : aucun réglage visible tant que le menu n'existe pas
   const r=a==='nouveau'?await QE.activer():QE.desactiver();if(!r.ok)C.avis.push(r.raison==='point_refuse'?'Le point de restauration n\'a pas pu être créé : l\'Entraînement ne change pas.':'Le téléphone n\'a pas pu enregistrer ce choix : l\'Entraînement ne change pas.');
   const u=new URLSearchParams(location.search);u.delete('entrainement');history.replaceState(null,'',location.pathname+(u.toString()?'?'+u:''))}}catch(e){console.error(e)}}}
 navSkin();render();labels(S.profil.corps);
 window.QuestSeance.abonner(o=>{revVue=o.revision;if(screen==='run')syncRun()});
 if(!reprendreFin())apresRecharge(); // C4 : fin de séance interrompue ; sinon suite d'un rechargement d'onglet périmé
 reprendreEffets(); // C4 : effets d'une séance enregistrée que le journal du corps n'avait pas confirmés
 try{if(Quest.moteur&&Quest.moteur.reconcilierVerifie){Quest.moteur.reconcilierVerifie().then(r=>{if(r&&r.tardives)toast((r.tardives>1?r.tardives+' dépenses enregistrées':'1 dépense enregistrée')+' après coup. Détail dans Mon âme.')}).catch(e=>console.error(e))}   // annoncé d'après ce qui est enregistré, une fois stable
  direSuspension();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')try{direSuspension()}catch(e){console.error(e)}})}catch(e){console.error(e)} // lot 4 : contributions en attente (heure du téléphone, module des durées), représentées une fois l'historique chargé
 apresRefus(); // A11 : une modification refusée parce que l'onglet était périmé n'est jamais perdue en silence
 reprendreQuetes(); // C3 : paiement de quête interrompu
 C.avis.forEach((m,i)=>setTimeout(()=>toast(m),500+i*2400));
 const suite=()=>{if(!S.profil.onboard)onboarding()};
 if(C.indisponible)avisStockage(suite);else{suite();if(C.conflit&&Quest.sauvegarde)Quest.sauvegarde.conflit(C.conflit)}}catch(err){console.error(err);const m=document.getElementById('bootmsg');if(m)m.textContent='Impossible de charger les données. Vérifie ta connexion puis recharge la page.'}}
if('serviceWorker'in navigator){try{const had=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{const up=()=>{try{r.update()}catch(e){}};up();document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')up()})}).catch(()=>{});navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had&&!document.querySelector('.over'))location.reload()})}catch(e){}}
boot();
}
