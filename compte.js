/* Quest — comptes, sauvegarde en ligne, classement régional, anti-triche, RGPD (priorité 5)
 * Serveur : Supabase (Postgres + Auth), appelé en fetch simple, sans bibliothèque.
 * La configuration est dans config.js : window.QUEST_SERVEUR = { url, cle } (clé « anon » publique, faite pour être dans l'app).
 * Sans configuration, l'app marche comme avant, hors ligne, et la carte Compte l'explique.
 * Le schéma SQL et les règles anti-triche sont dans serveur/supabase.sql (le serveur recalcule tout lui-même).
 */
(function () {
'use strict';
const Q = window.Quest; if (!Q) return;
const CFG = window.QUEST_SERVEUR || {}, ON = !!(CFG.url && CFG.cle);
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const SK = 'quest_session', AK = 'quest_attente';
let ses = null; try { ses = JSON.parse(localStorage.getItem(SK) || 'null'); } catch (e) {}
const garder = s => { ses = s; try { s ? localStorage.setItem(SK, JSON.stringify(s)) : localStorage.removeItem(SK); } catch (e) {} };
const toast = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); };
const ZL = { pectoraux: 'Pectoraux', dos: 'Dos', epaules: 'Épaules', biceps: 'Biceps', triceps: 'Triceps', avantbras: 'Avant-bras', abdos: 'Abdos', obliques: 'Obliques', trapezes: 'Trapèzes', fessiers: 'Fessiers', quadriceps: 'Quadriceps', ischios: 'Ischio-jambiers', mollets: 'Mollets' };

/* ---------- appels serveur ---------- */
function sessionDe(r) { return { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: Date.now() + (r.expires_in || 3600) * 1000, user: { id: r.user && r.user.id, email: r.user && r.user.email } }; }
async function brut(chemin, o = {}, jeton) {
  // clé publishable : uniquement dans « apikey » (ce n'est pas un JWT) ; le jeton du joueur connecté va dans Authorization
  const h = { apikey: CFG.cle, 'Content-Type': 'application/json', ...(jeton ? { Authorization: 'Bearer ' + jeton } : {}), ...(o.headers || {}) };
  const r = await fetch(CFG.url.replace(/\/$/, '') + chemin, { ...o, headers: h });
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
  if (!r.ok) { const m = (j && (j.msg || j.message || j.error_description || j.error)) || ('Erreur ' + r.status); const e = new Error(traduire(m)); e.status = r.status; throw e; }
  return j;
}
function traduire(m) {
  if (/Invalid login credentials/i.test(m)) return 'E-mail ou mot de passe incorrect.';
  if (/already registered|already been registered/i.test(m)) return 'Un compte existe déjà avec cet e-mail.';
  if (/Password should be/i.test(m)) return 'Mot de passe trop court (8 caractères minimum).';
  if (/duplicate key.*pseudo|profils_pseudo_key/i.test(m)) return 'Ce pseudo est déjà pris.';
  if (/rate limit/i.test(m)) return 'Trop de tentatives, réessaie dans quelques minutes.';
  if (/Email not confirmed/i.test(m)) return 'E-mail pas encore confirmé.';
  return m;
}
async function jeton() {
  if (!ses) return null;
  if (Date.now() > ses.expires_at - 60e3) {
    // un seul renouvellement à la fois : deux appels simultanés ne doivent pas user deux fois le même jeton
    jeton.enCours = jeton.enCours || brut('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: ses.refresh_token }) })
      .then(r => { garder(sessionDe(r)); }, e => { if (e.status === 400 || e.status === 401) garder(null); }).finally(() => { jeton.enCours = null; });
    await jeton.enCours; if (!ses) return null;
  }
  return ses.access_token;
}
async function api(chemin, o = {}) { const t = await jeton(); if (!t) throw new Error('Connecte-toi d\'abord.'); return brut(chemin, o, t); }

/* ---------- comptes ---------- */
async function inscription(email, mdp, pseudo) {
  const pris = await brut('/rest/v1/profils?pseudo=eq.' + encodeURIComponent(pseudo) + '&select=id'); if (pris && pris.length) throw new Error('Ce pseudo est déjà pris.');
  const r = await brut('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email, password: mdp }) });
  if (!r || !r.access_token) throw new Error('Compte créé, mais le serveur demande de confirmer l\'e-mail. Désactive « Confirm email » dans Supabase (voir le guide).');
  garder(sessionDe(r));
  await majProfil(pseudo);
  await sauvegarder(); await envoyerAttente();
}
async function connexion(email, mdp) {
  garder(sessionDe(await brut('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password: mdp }) })));
  const p = await monProfil(); if (p && p.pseudo) { Q.S.profil.pseudo = p.pseudo; if (p.ville && !Q.S.profil.ville) Q.S.profil.ville = p.ville; Q.save('profil'); }
  else await majProfil(Q.S.profil.pseudo || ('Ame' + Math.floor(1000 + Math.random() * 9000)));
}
async function deconnexion() { try { await api('/auth/v1/logout', { method: 'POST' }); } catch (e) {} garder(null); }
async function monProfil() { const r = await api('/rest/v1/profils?id=eq.' + ses.user.id + '&select=*'); return r && r[0]; }
async function majProfil(pseudo) {
  const P = Q.S.profil, n = Math.floor(Math.sqrt(xp() / 100)) + 1;
  const ligne = { id: ses.user.id, sexe: P.sexe === 'fille' ? 'fille' : (String(P.corps || '').startsWith('fille') ? 'fille' : 'garcon'), ville: String(P.ville || '').trim().slice(0, 60), niveau: Math.min(999, n) };
  if (P.poids >= 30 && P.poids <= 300) ligne.poids = P.poids;
  if (pseudo) ligne.pseudo = pseudo; else if (P.pseudo) ligne.pseudo = P.pseudo;
  await api('/rest/v1/profils?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(ligne) });
  if (pseudo) { P.pseudo = pseudo; Q.save('profil'); }
}
const xp = () => Q.S.seances.reduce((a, s) => a + (s.xp || 0), 0) + (Q.S.courses || []).reduce((a, c) => a + (c.xp || 0), 0) + (Q.S.profil.xpQ || 0);

/* ---------- sauvegarde ---------- */
function paquet() { const S = Q.S; let m = null; try { m = localStorage.getItem('quest_moteur'); } catch (e) {}
  let ok = null; try { ok = localStorage.getItem('quest_quetes_ok'); } catch (e) {}
  return { v: 1, le: Date.now(), profil: S.profil, seances: S.seances, modeles: S.modeles, courses: S.courses || [], plan: S.plan, moteur: m, quetesOk: ok }; }
async function sauvegarder() { await api('/rest/v1/sauvegardes?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ id: ses.user.id, donnees: paquet(), maj_le: new Date().toISOString() }) });
  Q.S.profil.sauveLe = Date.now(); Q.save('profil'); }
async function restaurer() {
  const r = await api('/rest/v1/sauvegardes?id=eq.' + ses.user.id + '&select=donnees,maj_le'); const d = r && r[0] && r[0].donnees;
  if (!d) throw new Error('Aucune sauvegarde en ligne pour ce compte.');
  for (const k of ['profil', 'seances', 'modeles', 'courses', 'plan']) if (d[k] != null) { Q.S[k] = d[k]; Q.save(k); }
  try { if (d.moteur) localStorage.setItem('quest_moteur', d.moteur); if (d.quetesOk) localStorage.setItem('quest_quetes_ok', d.quetesOk); } catch (e) {}
  return r[0].maj_le;
}

/* ---------- performances : la meilleure série de chaque exercice chargé ---------- */
function meilleures(se) {
  const out = {}, poids = +Q.S.profil.poids;
  if (!(poids >= 30 && poids <= 300)) return [];
  for (const it of se.items || []) {
    const e = Q.exos && Q.exos[it.ex]; if (!e || e.mode === 'temps' || !e.charge) continue;
    const zone = Object.entries(e.zones || {}).find(([, [r]]) => r === 'p'); if (!zone || !ZL[zone[0]]) continue;
    for (const s of it.sets) { const kg = +s.kg, reps = +s.reps; if (!s.done || s.declare || !(kg > 0) || !(reps >= 1 && reps <= 30)) continue;
      const e1 = kg * (1 + reps / 30); if (!out[it.ex] || e1 > out[it.ex].e1) out[it.ex] = { exo: it.ex, zone: zone[0], kg, reps, poids_corps: poids, e1 }; }
  }
  return Object.values(out).map(({ e1, ...p }) => p);
}
const attente = () => { try { return JSON.parse(localStorage.getItem(AK) || '[]'); } catch (e) { return []; } };
function mettreEnAttente(l) { const a = attente(); for (const p of l) { const i = a.findIndex(x => x.exo === p.exo); if (i < 0) a.push(p); else if (p.kg * (1 + p.reps / 30) > a[i].kg * (1 + a[i].reps / 30)) a[i] = p; } try { localStorage.setItem(AK, JSON.stringify(a)); } catch (e) {} }
async function envoyerAttente() {
  if (!ON || !ses || !navigator.onLine) return; const a = attente(); if (!a.length) return; const garde = [], msgs = [];
  for (const p of a) {
    try { await api('/rest/v1/perfs?on_conflict=joueur,exo', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(p) }); }
    catch (e) { if (!e.status || e.status >= 500) garde.push(p); else msgs.push((Q.exos[p.exo] ? Q.exos[p.exo].nom + ' : ' : '') + e.message); }
  }
  try { localStorage.setItem(AK, JSON.stringify(garde)); } catch (e) {}
  if (msgs.length) toast(msgs[0]);
}
Q.hooks.on('seance:terminee', se => { const l = meilleures(se); if (l.length) mettreEnAttente(l); if (ON && ses) setTimeout(() => { envoyerAttente().then(() => majProfil()).then(sauvegarder).catch(() => {}); }, 300); });
Q.hooks.on('course:terminee', () => { if (ON && ses) sauvegarder().catch(() => {}); });
window.addEventListener('online', () => envoyerAttente().catch(() => {}));

/* ---------- RGPD ---------- */
function exporter() {
  const b = new Blob([JSON.stringify({ ...paquet(), compte: ses ? { id: ses.user.id, email: ses.user.email } : null }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'quest-mes-donnees-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
const CONFID = `<h3>Confidentialité</h3><div class="small conf">
<p><b>Sans compte</b>, tout reste sur ton téléphone : rien n'est envoyé.</p>
<p><b>Avec un compte</b>, Quest garde sur son serveur (Supabase, hébergé dans l'Union européenne) :</p>
<ul><li>ton e-mail et ton mot de passe chiffré, pour te connecter ;</li><li>ton pseudo, ta ville, ton sexe, ton niveau et ton poids, pour le classement ;</li><li>tes meilleures séries par exercice (charge, répétitions), visibles dans le classement avec ton pseudo ;</li><li>une sauvegarde privée de tes séances, courses, repas notés et mesures, que toi seul peux lire.</li></ul>
<p>Ces données servent uniquement à faire marcher Quest : sauvegarde, classement, anti-triche. Pas de publicité, pas de revente.</p>
<p>Le poids, les mesures et les repas sont des données de santé : on ne les rend jamais publics, sauf le rapport force / poids de corps dans le classement.</p>
<p><b>Tes droits</b> : tu peux télécharger toutes tes données et supprimer ton compte à tout moment, depuis « Mon âme ». La suppression efface tout sur le serveur, immédiatement.</p>
<p>En Belgique, il faut avoir au moins 13 ans pour créer un compte seul ; en dessous, il faut l'accord d'un parent.</p>
<p>Contact : ${esc(CFG.contact || 'adresse de contact à venir')}.</p></div><button class="btn p w" data-close style="margin-top:12px">Fermer</button>`;
const modal = (html, bind) => { const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="box">${html}</div>`; document.body.appendChild(m); const c = () => m.remove();
  m.addEventListener('click', e => { if (e.target === m) c(); }); m.querySelectorAll('[data-close]').forEach(b => b.onclick = c); bind && bind(m, c); return c; };

/* ---------- carte « Compte » dans Mon âme ---------- */
function carte(el) {
  if (!el) return; const P = Q.S.profil;
  const pied = `<div class="row" style="margin-top:10px"><button class="btn ghost grow" data-x="exp">Télécharger mes données</button><button class="btn ghost grow" data-x="conf">Confidentialité</button></div>`;
  if (!ON) el.innerHTML = `<h2>Compte</h2><div class="card"><b>Comptes bientôt ouverts</b><p class="small" style="margin-top:6px">Le serveur des comptes et du classement n'est pas encore branché. En attendant, tout reste sur ce téléphone (${Q.S.seances.length} séance${Q.S.seances.length > 1 ? 's' : ''}).</p></div>${pied}`;
  else if (!ses) el.innerHTML = `<h2>Compte</h2><div class="card"><b>Sauvegarde et classement</b><p class="small" style="margin-top:6px">Crée un compte pour sauvegarder ta progression en ligne et entrer dans le classement de ta ville. Sans compte, tout reste sur ce téléphone.</p>
    <div class="row" style="margin-top:10px"><button class="btn p grow" data-x="ins">Créer un compte</button><button class="btn ghost grow" data-x="con">Se connecter</button></div></div>${pied}`;
  else el.innerHTML = `<h2>Compte</h2><div class="card"><div class="row"><div class="grow"><b>${esc(P.pseudo || 'Mon compte')}</b><div class="small">${esc(ses.user.email || '')}${P.ville ? ' · ' + esc(P.ville) : ''}</div></div><span class="pill2">✓ connecté</span></div>
    <p class="small" style="margin-top:6px">${P.sauveLe ? 'Dernière sauvegarde : ' + new Date(P.sauveLe).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Pas encore sauvegardé.'} La sauvegarde se fait aussi après chaque séance.</p>
    <div class="row" style="margin-top:10px"><button class="btn p grow" data-x="sav">Sauvegarder</button><button class="btn ghost grow" data-x="res">Restaurer</button></div>
    <div class="row" style="margin-top:8px"><button class="btn ghost grow" data-x="dec">Se déconnecter</button><button class="btn ghost grow danger" data-x="sup">Supprimer mon compte</button></div></div>${pied}`;
  const re = () => carte(el), occupe = async (b, f) => { b.disabled = true; const t = b.textContent; b.textContent = '…'; try { await f(); } catch (e) { toast(e.message || 'Erreur réseau'); } b.disabled = false; b.textContent = t; };
  el.querySelectorAll('[data-x]').forEach(b => b.onclick = () => ({
    exp: exporter, conf: () => modal(CONFID),
    ins: () => formulaire(true, re), con: () => formulaire(false, re),
    sav: () => occupe(b, async () => { await sauvegarder(); toast('Sauvegardé en ligne'); re(); }),
    res: () => modal(`<h3>Restaurer la sauvegarde ?</h3><p class="small">Les données de ce téléphone seront remplacées par celles du serveur.</p><div class="row" style="margin-top:14px"><button class="btn ghost grow" data-close>Annuler</button><button class="btn p grow" id="ok">Restaurer</button></div>`,
      (m, c) => m.querySelector('#ok').onclick = () => occupe(m.querySelector('#ok'), async () => { await restaurer(); c(); toast('Restauré'); setTimeout(() => location.reload(), 600); })),
    dec: () => occupe(b, async () => { await deconnexion(); toast('Déconnecté'); re(); }),
    sup: () => modal(`<h3>Supprimer ton compte ?</h3><p class="small">Ton compte, ton profil, tes performances du classement et ta sauvegarde en ligne seront effacés tout de suite, sans retour possible. Les données de ce téléphone restent, sauf si tu coches la case.</p>
      <label class="small" style="display:flex;gap:8px;margin-top:10px"><input type="checkbox" id="loc"> Effacer aussi les données de ce téléphone</label>
      <div class="row" style="margin-top:14px"><button class="btn ghost grow" data-close>Annuler</button><button class="btn p grow danger2" id="ok">Supprimer</button></div>`,
      (m, c) => m.querySelector('#ok').onclick = () => occupe(m.querySelector('#ok'), async () => { const loc = m.querySelector('#loc').checked; await api('/rest/v1/rpc/supprimer_mon_compte', { method: 'POST', body: '{}' }); garder(null); try { localStorage.removeItem(AK); } catch (e) {} c(); toast('Compte supprimé');
        if (loc) { try { localStorage.clear(); indexedDB.deleteDatabase('quest'); } catch (e) {} setTimeout(() => location.reload(), 700); } else { delete Q.S.profil.pseudo; Q.save('profil'); re(); } }))
  }[b.dataset.x] || (() => {}))());
}
function formulaire(nouveau, apres) {
  const P = Q.S.profil;
  modal(`<h3>${nouveau ? 'Créer un compte' : 'Se connecter'}</h3>
   ${nouveau ? `<label class="lab">Pseudo (visible dans le classement)<input class="inp w100" id="ps" maxlength="20" autocomplete="nickname" value="${esc(P.pseudo || '')}"></label>` : ''}
   <label class="lab">E-mail<input class="inp w100" id="em" type="email" autocomplete="email" inputmode="email"></label>
   <label class="lab">Mot de passe${nouveau ? ' (8 caractères minimum)' : ''}<input class="inp w100" id="mp" type="password" autocomplete="${nouveau ? 'new-password' : 'current-password'}"></label>
   ${nouveau ? `<label class="lab">Ville (pour le classement)<input class="inp w100" id="vi" maxlength="60" value="${esc(P.ville || '')}"></label>
   <label class="small" style="display:flex;gap:8px;margin-top:10px;align-items:flex-start"><input type="checkbox" id="ok13"><span>J'ai au moins 13 ans, ou l'accord d'un parent, et j'accepte la <a href="#" id="cf">politique de confidentialité</a>.</span></label>` : ''}
   <p class="small err" id="er"></p><button class="btn p w" id="go" style="margin-top:8px">${nouveau ? 'Créer mon compte' : 'Connexion'}</button>`, (m, c) => {
    const cf = m.querySelector('#cf'); if (cf) cf.onclick = e => { e.preventDefault(); modal(CONFID); };
    const go = m.querySelector('#go'), er = m.querySelector('#er'), v = id => (m.querySelector('#' + id) || {}).value || '';
    go.onclick = async () => {
      const em = v('em').trim(), mp = v('mp'), ps = v('ps').trim(); er.textContent = '';
      if (!/^\S+@\S+\.\S+$/.test(em)) return er.textContent = 'E-mail invalide.';
      if (mp.length < (nouveau ? 8 : 1)) return er.textContent = 'Mot de passe trop court (8 caractères minimum).';
      if (nouveau) { if (!/^[A-Za-z0-9_À-ÿ.-]{3,20}$/.test(ps)) return er.textContent = 'Pseudo : 3 à 20 lettres, chiffres, point, tiret ou _.';
        if (!m.querySelector('#ok13').checked) return er.textContent = 'Coche la case pour continuer.';
        P.ville = v('vi').trim(); Q.save('profil'); }
      go.disabled = true; go.textContent = '…';
      try { if (nouveau) await inscription(em, mp, ps); else await connexion(em, mp); c(); toast(nouveau ? 'Compte créé, progression sauvegardée' : 'Connecté'); apres && apres(); envoyerAttente().catch(() => {}); }
      catch (e) { er.textContent = e.message || 'Erreur réseau'; go.disabled = false; go.textContent = nouveau ? 'Créer mon compte' : 'Connexion'; }
    };
  });
}

/* ---------- classement régional par muscle puis par exercice ---------- */
const UI = { zone: null, exo: null, portee: 'ville' };
function exosDe(zone) { return Object.values(Q.exos || {}).filter(e => e.charge && e.mode !== 'temps' && e.zones && e.zones[zone] && e.zones[zone][0] === 'p'); }
function exoParDefaut(zone) { const L = exosDe(zone); if (!L.length) return null; const n = {}; for (const s of Q.S.seances) for (const it of s.items) if (L.some(e => e.id === it.ex)) n[it.ex] = (n[it.ex] || 0) + 1;
  return (Object.entries(n).sort((a, b) => b[1] - a[1])[0] || [L[0].id])[0]; }
async function classement(el) {
  if (!el) return; const P = Q.S.profil;
  if (!ON) { el.innerHTML = `<h2>Classement</h2><div class="card"><b>Classement de ta ville</b><p class="small" style="margin-top:6px">Il s'ouvrira avec les comptes : force relative au poids de corps, par muscle et par exercice, avec une vidéo exigée pour le top 10.</p></div>`; return; }
  UI.zone = UI.zone || 'pectoraux'; if (!UI.exo || !exosDe(UI.zone).some(e => e.id === UI.exo)) UI.exo = exoParDefaut(UI.zone);
  const sexe = String(P.corps || '').startsWith('fille') ? 'fille' : 'garcon', ville = (P.ville || '').trim(), portee = ville ? UI.portee : 'tout';
  el.innerHTML = `<h2>Classement</h2><div class="chips cz">${Object.keys(ZL).filter(z => exosDe(z).length).map(z => `<button class="chip ${z === UI.zone ? 'on' : ''}" data-z2="${z}">${ZL[z]}</button>`).join('')}</div>
   <div class="row" style="margin-top:8px"><select class="inp grow" id="cex" aria-label="Exercice">${exosDe(UI.zone).map(e => `<option value="${e.id}" ${e.id === UI.exo ? 'selected' : ''}>${esc(e.nom)}</option>`).join('')}</select>
   <button class="btn ghost sm" id="cpo">${portee === 'ville' ? esc(ville) : 'Tout Quest'}</button></div>
   <p class="small" style="margin-top:6px">${sexe === 'fille' ? 'Filles' : 'Garçons'} · rapport charge estimée sur 1 répétition / poids de corps. Le top 10 demande une vidéo.</p><div id="clist"><div class="empty">Chargement…</div></div>`;
  el.querySelectorAll('[data-z2]').forEach(b => b.onclick = () => { UI.zone = b.dataset.z2; UI.exo = null; classement(el); });
  el.querySelector('#cex').onchange = e => { UI.exo = e.target.value; classement(el); };
  el.querySelector('#cpo').onclick = () => { if (!ville) return toast('Ajoute ta ville dans ton compte'); UI.portee = UI.portee === 'ville' ? 'tout' : 'ville'; classement(el); };
  const L = el.querySelector('#clist');
  let rows; try { rows = await brut('/rest/v1/rpc/classement', { method: 'POST', body: JSON.stringify({ p_exo: UI.exo, p_ville: portee === 'ville' ? ville : '', p_sexe: sexe, p_limite: 50 }) }, await jeton().catch(() => null)); }
  catch (e) { L.innerHTML = `<div class="empty">Classement indisponible (${esc(e.message)}).</div>`; return; }
  const moi = ses && ses.user.id;
  L.innerHTML = rows.length ? rows.map(r => `<div class="crk ${r.joueur === moi ? 'moi' : ''}"><b class="rg">${r.rang}</b><div class="grow"><b>${esc(r.pseudo)}</b> <small>niv. ${r.niveau}</small>
     <div class="small">${String(r.kg).replace('.', ',')} kg × ${r.reps} · ×${Number(r.ratio).toFixed(2).replace('.', ',')} son poids${r.video ? ` · <a href="${esc(r.video)}" target="_blank" rel="noopener nofollow">vidéo</a>` : ''}${r.attente_video ? ' · <span class="att">en attente de vidéo pour le top 10</span>' : ''}</div></div>
     ${r.joueur === moi ? (r.attente_video || r.rang <= 10 && !r.video ? `<button class="btn sm p" data-vid="1">Vidéo</button>` : '') : moi ? `<button class="btn sm ghost" data-sig="${r.joueur}" aria-label="Signaler">⚑</button>` : ''}</div>`).join('')
    : `<div class="empty">Personne encore sur cet exercice${portee === 'ville' ? ' à ' + esc(ville) : ''}. Fais une série chargée pour ouvrir le classement.</div>`;
  if (!ses) L.insertAdjacentHTML('beforeend', `<p class="small" style="margin-top:8px">Crée un compte dans « Mon âme » pour y apparaître.</p>`);
  L.querySelectorAll('[data-sig]').forEach(b => b.onclick = () => modal(`<h3>Signaler ce joueur ?</h3><p class="small">À 3 signalements, il sort du classement en attendant une vérification.</p><input class="inp w100" id="mo" maxlength="200" placeholder="Motif (facultatif)" style="margin-top:10px"><div class="row" style="margin-top:14px"><button class="btn ghost grow" data-close>Annuler</button><button class="btn p grow" id="ok">Signaler</button></div>`,
    (m, c) => m.querySelector('#ok').onclick = async () => { try { await api('/rest/v1/signalements', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ cible: b.dataset.sig, motif: m.querySelector('#mo').value.trim() }) }); toast('Signalement envoyé'); }
      catch (e) { toast(e.status === 409 ? 'Tu l\'as déjà signalé' : e.message); } c(); }));
  const vb = L.querySelector('[data-vid]'); if (vb) vb.onclick = () => modal(`<h3>Lien de ta vidéo</h3><p class="small">Filme ta série en entier, de profil, charge visible, puis colle le lien (YouTube, Instagram, TikTok…). Le lien est public dans le classement.</p><input class="inp w100" id="vu" placeholder="https://" style="margin-top:10px"><button class="btn p w" id="ok" style="margin-top:12px">Envoyer</button>`,
    (m, c) => m.querySelector('#ok').onclick = async () => { const u = m.querySelector('#vu').value.trim(); if (!/^https:\/\/\S{4,290}$/.test(u)) return toast('Lien https:// attendu');
      try { await api('/rest/v1/perfs?joueur=eq.' + moi + '&exo=eq.' + encodeURIComponent(UI.exo), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ video: u }) }); c(); toast('Vidéo ajoutée'); classement(el); } catch (e) { toast(e.message); } });
}

Q.compte = { actif: ON, connecte: () => !!ses, carte, classement, exporter, confidentialite: () => modal(CONFID), _meilleures: meilleures, _attente: attente, _envoyer: envoyerAttente };
if (ON && ses) setTimeout(() => envoyerAttente().catch(() => {}), 3000);
})();
