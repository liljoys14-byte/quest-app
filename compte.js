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
const secu = cap => cap ? { gotrue_meta_security: { captcha_token: cap } } : {};
// appel d'une fonction du serveur ; si elle n'existe pas encore (correctif SQL pas encore installé), on passe par l'ancien chemin
async function rpc(nom, args, ancien) { try { return await api('/rest/v1/rpc/' + nom, { method: 'POST', body: JSON.stringify(args) }); }
  catch (e) { if (ancien && (e.status === 404 || /Could not find the function|does not exist/i.test(e.message))) return ancien(); throw e; } }
const SANTE = 'Accepte d\'abord l\'enregistrement de tes données de santé (Mon âme > Compte).';
async function inscription(email, mdp, pseudo, cap) {
  const pris = await brut('/rest/v1/profils?pseudo=eq.' + encodeURIComponent(pseudo) + '&select=id'); if (pris && pris.length) throw new Error('Ce pseudo est déjà pris.');
  const r = await brut('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email, password: mdp, ...secu(cap) }) });
  if (!r || !r.access_token) throw new Error('Compte créé, mais le serveur demande de confirmer l\'e-mail. Désactive « Confirm email » dans Supabase (voir le guide).');
  garder(sessionDe(r));
  await majProfil(pseudo);
  await sauvegarder(); await envoyerAttente();
}
async function connexion(email, mdp, cap) {
  garder(sessionDe(await brut('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password: mdp, ...secu(cap) }) })));
  const p = await monProfil(); if (p && p.pseudo) { Q.S.profil.pseudo = p.pseudo; if (p.ville && !Q.S.profil.ville) Q.S.profil.ville = p.ville; Q.save('profil'); }
  else await majProfil(Q.S.profil.pseudo || ('Ame' + Math.floor(1000 + Math.random() * 9000)));
}
async function deconnexion() { try { await api('/auth/v1/logout', { method: 'POST' }); } catch (e) {} garder(null); }
async function monProfil() { const r = await api('/rest/v1/profils?id=eq.' + ses.user.id + '&select=*'); return r && r[0]; }
async function majProfil(pseudo) {
  const P = Q.S.profil, n = Math.floor(Math.sqrt(xp() / 100)) + 1;
  const ligne = { id: ses.user.id, sexe: P.sexe === 'fille' ? 'fille' : (String(P.corps || '').startsWith('fille') ? 'fille' : 'garcon'), ville: String(P.ville || '').trim().slice(0, 60), niveau: Math.min(999, n) };
  if (pseudo) ligne.pseudo = pseudo; else if (P.pseudo) ligne.pseudo = P.pseudo;
  await api('/rest/v1/profils?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(ligne) });
  if (pseudo) { P.pseudo = pseudo; Q.save('profil'); }
}
const xp = () => Q.S.seances.reduce((a, s) => a + (s.xp || 0), 0) + (Q.S.courses || []).reduce((a, c) => a + (c.xp || 0), 0) + (Q.S.profil.xpQ || 0);

/* ---------- sauvegarde ---------- */
function paquet() { const S = Q.S; let m = null; try { m = localStorage.getItem('quest_moteur'); } catch (e) {}
  let ok = null; try { ok = localStorage.getItem('quest_quetes_ok'); } catch (e) {}
  return { v: 1, le: Date.now(), profil: S.profil, seances: S.seances, modeles: S.modeles, courses: S.courses || [], plan: S.plan, moteur: m, quetesOk: ok }; }
async function sauvegarder(encore = 1) { if (!Q.S.profil.santeOk) throw new Error(SANTE);
  try { await envoiSauvegarde(); } catch (e) { if (encore && /trop rapproch/i.test(e.message)) { await new Promise(r => setTimeout(r, 6000)); return sauvegarder(0); } throw e; }
  Q.S.profil.sauveLe = Date.now(); Q.save('profil'); }
const envoiSauvegarde = async () => { const d = { id: ses.user.id, donnees: paquet(), sante_ok: new Date(Q.S.profil.santeOk).toISOString() }, envoi = x => api('/rest/v1/sauvegardes?on_conflict=id', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(x) });
  // tant que le correctif SQL n'est pas installé, la colonne sante_ok n'existe pas encore sur le serveur
  try { await envoi(d); } catch (e) { if (!/sante_ok/.test(e.message)) throw e; delete d.sante_ok; await envoi(d); } };
async function restaurer() {
  const r = await api('/rest/v1/sauvegardes?id=eq.' + ses.user.id + '&select=donnees,maj_le'); const d = r && r[0] && r[0].donnees;
  if (!d) throw new Error('Aucune sauvegarde en ligne pour ce compte.');
  // lot 1B (C2) : rien n'est écrasé avant d'avoir vérifié la forme de ce qui arrive, et l'état actuel devient un point de restauration
  const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  if (!obj(d) || (d.profil != null && !obj(d.profil)) || (d.seances != null && !Array.isArray(d.seances)) || (d.modeles != null && !Array.isArray(d.modeles)) || (d.courses != null && !Array.isArray(d.courses)) || (d.plan != null && !obj(d.plan)))
    throw new Error('La sauvegarde en ligne est illisible. Rien n\'a été modifié sur ce téléphone.');
  const DN = window.QuestDonnees; if (DN) await DN.pointCreer('avant restauration en ligne');
  const ok = Q.S.profil.santeOk, lot = {};
  for (const k of ['profil', 'seances', 'modeles', 'courses', 'plan']) if (d[k] != null) { Q.S[k] = d[k]; lot[k] = d[k]; }
  if (ok && !Q.S.profil.santeOk) Q.S.profil.santeOk = ok;
  if (DN) await DN.stockage.lot(lot); else for (const k of Object.keys(lot)) Q.save(k);       // une seule transaction pour les cinq clés
  try { if (d.moteur) { localStorage.setItem('quest_moteur', d.moteur); localStorage.setItem('quest_moteur_remplace', Date.now().toString(36) + '.' + Math.random().toString(36).slice(2, 8)); } if (d.quetesOk) localStorage.setItem('quest_quetes_ok', d.quetesOk); } catch (e) {}   // audit B05 : journal remplacé en bloc, les actions notées avant ne sont pas refaites
  try { localStorage.removeItem('quest_quetes_en_cours'); } catch (e) {}   // une intention de paiement de quête d'avant la restauration ne vaut plus
  if (DN) DN.retenirAttente([]);   // la file du classement n'est jamais renvoyée seule après une restauration : le joueur décide (Mon âme)
  return r[0].maj_le;
}

/* ---------- performances : la meilleure série de chaque exercice chargé ---------- */
// Clôture du lot 1B (correction 5) : une séance arrivée par un fichier de sauvegarde (se.importe) ou une série déjà cochée dans une
// séance en cours importée (s.importe) reste dans l'historique personnel, mais n'est JAMAIS proposée au classement : rien ne prouve
// qu'elle a été faite. Aucun chemin, automatique ou volontaire, ne passe ailleurs que par cette fonction pour remplir la file.
function meilleures(se) {
  const out = {}, poids = +Q.S.profil.poids;
  if (!se || se.importe) return [];
  if (!(poids >= 30 && poids <= 300)) return [];
  for (const it of se.items || []) {
    const e = Q.exos && Q.exos[it.ex]; if (!e || e.mode === 'temps' || !e.charge) continue;
    const zone = Object.entries(e.zones || {}).find(([, [r]]) => r === 'p'); if (!zone || !ZL[zone[0]]) continue;
    for (const s of it.sets) { const kg = +s.kg, reps = +s.reps; if (!s.done || s.declare || s.importe || !(kg > 0) || !(reps >= 1 && reps <= 30)) continue;
      const e1 = kg * (1 + reps / 30); if (!out[it.ex] || e1 > out[it.ex].e1) out[it.ex] = { exo: it.ex, zone: zone[0], kg, reps, poids_corps: poids, e1 }; }
  }
  return Object.values(out).map(({ e1, ...p }) => p);
}
const attente = () => { try { return JSON.parse(localStorage.getItem(AK) || '[]'); } catch (e) { return []; } };
function mettreEnAttente(l) { const a = attente(); for (const p of l) { const i = a.findIndex(x => x.exo === p.exo); if (i < 0) a.push(p); else if (p.kg * (1 + p.reps / 30) > a[i].kg * (1 + a[i].reps / 30)) a[i] = p; }
  // écriture vérifiée : si le téléphone refuse, le joueur est prévenu. Audit B03 : « seance:terminee » n'est émis par app.js qu'APRÈS la
  // confirmation de l'enregistrement de la séance (phase C avant phase B) : « Ta séance est bien enregistrée » est donc vrai ici.
  const t = JSON.stringify(a); let ok = false; try { localStorage.setItem(AK, t); ok = localStorage.getItem(AK) === t; } catch (e) {}
  if (!ok) toast('Performance non mise en file pour le classement : le stockage du téléphone est plein. Ta séance est bien enregistrée.'); return ok; }
async function envoyerAttente() {
  if (!ON || !ses || !navigator.onLine || !Q.S.profil.santeOk) return; const a = attente(); if (!a.length) return; const garde = [], msgs = [];
  for (const p of a) {
    try { await rpc('enregistrer_perf', { p_exo: p.exo, p_kg: p.kg, p_reps: p.reps, p_poids: p.poids_corps }, () => api('/rest/v1/perfs?on_conflict=joueur,exo', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(p) })); }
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
  // Export des données personnelles (droit d'accès). Ce n'est PAS la sauvegarde de progression (Mon âme, « Sauvegarde sur ce téléphone »).
  // Lot 1B : complété, sans rien retirer, par ce qui manquait (séance et course en cours, file du classement). Jamais de jeton de connexion.
  const b = new Blob([JSON.stringify({ type: 'quest-export-donnees', ...paquet(), enCours: Q.S.active || null, courseEnCours: Q.S.courseActive || null, fileClassement: attente(), fileClassementRetenue: window.QuestDonnees ? window.QuestDonnees.attenteRetenue() : [],
    compte: ses ? { id: ses.user.id, email: ses.user.email } : null }, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'quest-mes-donnees-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
// TEXTE PROPOSÉ, NON VALIDÉ (arbitrage A4 ; arbitrages finaux du 17/12 : mot de passe, suppression, mineurs, anti-robot). Il décrit ce que
// fait le code et ce que disent les documentations des hébergeurs ; il ne donne aucune garantie juridique. Relecture par un juriste nécessaire.
const CONFID = `<h3>Confidentialité</h3><div class="small conf">
<p><b>Sans compte</b>, tes séances, ton profil, tes mesures et ta progression sont enregistrés sur ce téléphone, et Quest ne les envoie pas à son serveur. Si tu demandes à voir le classement public, ta demande part vers le serveur de Quest avec l'exercice et la catégorie que tu choisis, sans ta ville, ton profil ni tes séances.</p>
<p>Comme tout site, Quest charge ses fichiers depuis son hébergeur (GitHub Pages) et ses polices d'écriture depuis Google Fonts : ces services reçoivent alors des informations techniques, comme ton adresse IP. Ils ne reçoivent pas tes données Quest. Si une vérification anti-robot est activée à la création d'un compte (Cloudflare Turnstile), ce service reçoit lui aussi des informations techniques.</p>
<p><b>Avec un compte</b>, Quest garde sur son serveur (Supabase, hébergé dans l'Union européenne) :</p>
<ul><li>ton e-mail, et ton mot de passe, que le service de connexion (Supabase) conserve sous forme d'empreinte et non en clair, pour te connecter ;</li><li>ton pseudo, ta ville, ton sexe et ton niveau, visibles dans le classement ;</li><li>tes meilleures séries par exercice : le classement montre aux autres joueurs tes répétitions et ton rapport force / poids de corps, pas ta charge ni ton poids ;</li><li>une sauvegarde privée de tes séances, courses (avec leur trajet GPS), repas notés et mesures, protégée par ton compte : le classement ne la montre pas et les autres joueurs n'y ont pas accès.</li></ul>
<p>Ces données servent à faire marcher Quest : sauvegarde, classement, anti-triche. Aujourd'hui, Quest n'affiche pas de publicité et ne vend pas tes données. Si cela devait changer, cette page serait mise à jour avant.</p>
<p>Le poids, les mesures, les repas et la morphologie sont des données de santé. Quest ne les enregistre sur son serveur qu'avec ton accord explicite, donné par une case à part. Tu retires cet accord en supprimant ton compte : ces données sont alors retirées du serveur avec le reste du compte.</p><p>Les trajets de course montrent souvent ton point de départ, par exemple ton domicile : ils restent dans ta sauvegarde privée et Quest ne les publie pas.</p>
<p><b>Tes droits</b> : tu peux télécharger toutes tes données et supprimer ton compte à tout moment, depuis « Mon âme ». La suppression efface ton compte et ses données de la base de Quest dès ta demande. Des copies techniques peuvent subsister un temps chez l'hébergeur (sauvegardes, journaux).</p>
<p>Aucun système n'est infaillible : Quest limite ce qu'il collecte et protège ce qu'il garde, sans pouvoir promettre un risque nul. Un fichier de sauvegarde que tu crées contient ta progression en clair : garde-le dans un endroit sûr.</p>
<p>En créant un compte, tu déclares avoir au moins 15 ans ou l'accord d'un parent. Quest ne vérifie pas cette déclaration.</p>
<p>Contact : ${esc(CFG.contact || 'adresse de contact à venir')}.</p></div><button class="btn p w" data-close style="margin-top:12px">Fermer</button>`;
const modal = (html, bind) => { const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="box">${html}</div>`; document.body.appendChild(m); const c = () => m.remove();
  m.addEventListener('click', e => { if (e.target === m) c(); }); m.querySelectorAll('[data-close]').forEach(b => b.onclick = c); bind && bind(m, c); return c; };

/* ---------- carte « Compte » dans Mon âme ---------- */
function carte(el) {
  if (!el) return; const P = Q.S.profil;
  const pied = `<div class="row" style="margin-top:10px"><button class="btn ghost grow" data-x="exp">Télécharger mes données</button><button class="btn ghost grow" data-x="conf">Confidentialité</button></div>`;
  if (!ON) el.innerHTML = `<h2>Compte</h2><div class="card"><b>Comptes bientôt ouverts</b><p class="small" style="margin-top:6px">Le serveur des comptes et du classement n'est pas encore branché. En attendant, tout reste sur ce téléphone (${Q.S.seances.length} séance${Q.S.seances.length > 1 ? 's' : ''}).</p></div>${pied}`;
  else if (!ses) el.innerHTML = `<h2>Compte</h2><div class="card"><b>Sauvegarde et classement</b><p class="small" style="margin-top:6px">Crée un compte pour sauvegarder ta progression en ligne et entrer dans le classement de ta ville. Sans compte, ta progression reste enregistrée sur ce téléphone.</p>
    <div class="row" style="margin-top:10px"><button class="btn p grow" data-x="ins">Créer un compte</button><button class="btn ghost grow" data-x="con">Se connecter</button></div></div>${pied}`;
  else el.innerHTML = `<h2>Compte</h2><div class="card"><div class="row"><div class="grow"><b>${esc(P.pseudo || 'Mon compte')}</b><div class="small">${esc(ses.user.email || '')}${P.ville ? ' · ' + esc(P.ville) : ''}</div></div><span class="pill2">✓ connecté</span></div>
    ${P.santeOk ? '' : `<div class="card" style="margin-top:10px;border-color:#a855f7"><b>Ton accord est nécessaire</b><p class="small" style="margin-top:6px">Pour continuer la sauvegarde en ligne et le classement, Quest a besoin de ton accord explicite sur tes données de santé.</p><button class="btn p w" data-x="san" style="margin-top:8px">Voir et accepter</button></div>`}
    <p class="small" style="margin-top:6px">${P.sauveLe ? 'Dernière sauvegarde : ' + new Date(P.sauveLe).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Pas encore sauvegardé.'} La sauvegarde se fait aussi après chaque séance.</p>
    <div class="row" style="margin-top:10px"><button class="btn p grow" data-x="sav">Sauvegarder</button><button class="btn ghost grow" data-x="res">Restaurer</button></div>
    <div class="row" style="margin-top:8px"><button class="btn ghost grow" data-x="dec">Se déconnecter</button><button class="btn ghost grow danger" data-x="sup">Supprimer mon compte</button></div></div>${pied}`;
  const re = () => carte(el), occupe = async (b, f) => { b.disabled = true; const t = b.textContent; b.textContent = '…'; try { await f(); } catch (e) { toast(e.message || 'Erreur réseau'); } b.disabled = false; b.textContent = t; };
  el.querySelectorAll('[data-x]').forEach(b => b.onclick = () => ({
    exp: exporter, conf: () => modal(CONFID), san: () => accordSante(re),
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
const TXT_SANTE = 'J\'accepte que Quest garde sur son serveur européen mes données de santé (poids, mesures, repas, morphologie, séances et trajets de course) pour sauvegarder ma progression et calculer le classement. Je peux retirer cet accord à tout moment en supprimant mon compte.';
function accordSante(apres) {
  modal(`<h3>Tes données de santé</h3><p class="small" style="margin-top:6px">${TXT_SANTE}</p><p class="small" style="margin-top:6px">Sans cet accord, tout reste sur ce téléphone : pas de sauvegarde en ligne ni de classement.</p>
    <div class="row" style="margin-top:14px"><button class="btn ghost grow" data-close>Plus tard</button><button class="btn p grow" id="ok">J'accepte</button></div>`,
    (m, c) => m.querySelector('#ok').onclick = async () => { Q.S.profil.santeOk = Date.now(); Q.save('profil'); c(); apres && apres();
      try { await sauvegarder(); await envoyerAttente(); toast('Merci, sauvegarde en ligne active'); apres && apres(); } catch (e) { toast(e.message); } });
}
// Vérification anti-robot (Cloudflare Turnstile), active seulement si une clé de site est dans config.js
function antiRobot(box) {
  const o = { jeton: null, id: null, reset() { o.jeton = null; if (o.id != null && window.turnstile) window.turnstile.reset(o.id); } };
  if (!box || !CFG.captcha) return o;
  const rendre = () => { o.id = window.turnstile.render(box, { sitekey: CFG.captcha, language: 'fr', theme: 'dark', callback: t => { o.jeton = t; }, 'expired-callback': () => { o.jeton = null; }, 'error-callback': () => { o.jeton = null; } }); };
  if (window.turnstile) rendre();
  else { const sc = document.createElement('script'); sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; sc.async = true; sc.onload = rendre;
    sc.onerror = () => { box.textContent = 'Vérification anti-robot indisponible : vérifie ta connexion.'; }; document.head.appendChild(sc); }
  return o;
}
function formulaire(nouveau, apres) {
  const P = Q.S.profil;
  modal(`<h3>${nouveau ? 'Créer un compte' : 'Se connecter'}</h3>
   ${nouveau ? `<label class="lab">Pseudo (visible dans le classement)<input class="inp w100" id="ps" maxlength="20" autocomplete="nickname" value="${esc(P.pseudo || '')}"></label>` : ''}
   <label class="lab">E-mail<input class="inp w100" id="em" type="email" autocomplete="email" inputmode="email"></label>
   <label class="lab">Mot de passe${nouveau ? ' (8 caractères minimum)' : ''}<input class="inp w100" id="mp" type="password" autocomplete="${nouveau ? 'new-password' : 'current-password'}"></label>
   ${nouveau ? `<label class="lab">Ville (pour le classement)<input class="inp w100" id="vi" maxlength="60" value="${esc(P.ville || '')}"></label>
   <label class="small" style="display:flex;gap:8px;margin-top:10px;align-items:flex-start"><input type="checkbox" id="ok13" style="flex:none;margin-top:2px"><span>J'ai au moins 15 ans, ou l'accord d'un parent, et j'accepte la <a href="#" id="cf">politique de confidentialité</a>.</span></label>
   <label class="small" style="display:flex;gap:8px;margin-top:8px;align-items:flex-start"><input type="checkbox" id="okS" style="flex:none;margin-top:2px"><span>${TXT_SANTE}</span></label>` : ''}
   ${CFG.captcha ? '<div id="cap" style="margin-top:10px;min-height:65px"></div>' : ''}
   <p class="small err" id="er"></p><button class="btn p w" id="go" style="margin-top:8px">${nouveau ? 'Créer mon compte' : 'Connexion'}</button>`, (m, c) => {
    const cf = m.querySelector('#cf'); if (cf) cf.onclick = e => { e.preventDefault(); modal(CONFID); };
    const go = m.querySelector('#go'), er = m.querySelector('#er'), v = id => (m.querySelector('#' + id) || {}).value || '', cap = antiRobot(m.querySelector('#cap'));
    go.onclick = async () => {
      const em = v('em').trim(), mp = v('mp'), ps = v('ps').trim(); er.textContent = '';
      if (!/^\S+@\S+\.\S+$/.test(em)) return er.textContent = 'E-mail invalide.';
      if (mp.length < (nouveau ? 8 : 1)) return er.textContent = 'Mot de passe trop court (8 caractères minimum).';
      if (nouveau) { if (!/^[A-Za-z0-9_À-ÿ.-]{3,20}$/.test(ps)) return er.textContent = 'Pseudo : 3 à 20 lettres, chiffres, point, tiret ou _.';
        if (!m.querySelector('#ok13').checked || !m.querySelector('#okS').checked) return er.textContent = 'Coche les deux cases pour continuer.';
        P.ville = v('vi').trim(); P.santeOk = Date.now(); Q.save('profil'); }
      if (CFG.captcha && !cap.jeton) return er.textContent = 'Valide d\'abord la vérification anti-robot.';
      go.disabled = true; go.textContent = '…';
      try { if (nouveau) await inscription(em, mp, ps, cap.jeton); else await connexion(em, mp, cap.jeton); c(); toast(nouveau ? 'Compte créé, progression sauvegardée' : 'Connecté'); apres && apres();
        if (!nouveau && !P.santeOk) accordSante(apres); else envoyerAttente().catch(() => {}); }
      catch (e) { er.textContent = e.message || 'Erreur réseau'; go.disabled = false; go.textContent = nouveau ? 'Créer mon compte' : 'Connexion'; cap.reset(); }
    };
  });
}

/* ---------- classement régional par muscle puis par exercice ---------- */
const UI = { zone: null, exo: null, portee: 'ville' };
/* C14 (lot 1B), correctif APP-10 du 19/12 (assemblé le 20/12) : SANS COMPTE, rien ne part tout seul et aucune caractéristique du joueur ne part.
 * Le classement public ne s'ouvre que sur demande ; portée « Tout Quest » (pas de ville) ; catégorie choisie par le joueur
 * (pas déduite de son profil) ; exercice par défaut = le premier du catalogue (pas celui qu'il pratique le plus).
 * Contre-vérification du 19/12 : le choix n'est jamais gardé d'un affichage à l'autre ; chaque nouvelle entrée dans le classement
 * (onglet, rafraîchissement, déconnexion) repart du bouton, donc aucune requête sans un geste du joueur sur cet écran. */
const PUB = { sexe: null, zone: 'pectoraux', exo: null };
async function classementPublic(el) {
  if (!PUB.sexe) { el.innerHTML = `<h2>Classement</h2><div class="card"><b>Classement public</b><p class="small" style="margin-top:6px">Tu n'es pas connecté : Quest n'interroge pas le classement tant que tu ne le demandes pas. La consultation porte sur tout Quest, sans ta ville ni ton profil.</p>
    <div class="row" style="margin-top:10px"><button class="btn ghost grow" data-pub="garcon">Voir les garçons</button><button class="btn ghost grow" data-pub="fille">Voir les filles</button></div></div>`;
    el.querySelectorAll('[data-pub]').forEach(b => b.onclick = () => { PUB.sexe = b.dataset.pub; classementPublic(el); }); return; }
  if (!exosDe(PUB.zone).some(e => e.id === PUB.exo)) PUB.exo = (exosDe(PUB.zone)[0] || {}).id || null;
  el.innerHTML = `<h2>Classement</h2><div class="chips cz">${Object.keys(ZL).filter(z => exosDe(z).length).map(z => `<button class="chip ${z === PUB.zone ? 'on' : ''}" data-z2="${z}">${ZL[z]}</button>`).join('')}</div>
   <div class="row" style="margin-top:8px"><select class="inp grow" id="cex" aria-label="Exercice">${exosDe(PUB.zone).map(e => `<option value="${e.id}" ${e.id === PUB.exo ? 'selected' : ''}>${esc(e.nom)}</option>`).join('')}</select>
   <button class="btn ghost sm" id="cpo">${PUB.sexe === 'fille' ? 'Filles' : 'Garçons'}</button></div>
   <p class="small" style="margin-top:6px">Tout Quest · rapport charge estimée sur 1 répétition / poids de corps. Le top 10 demande une vidéo.</p><div id="clist"><div class="empty">Chargement…</div></div>`;
  el.querySelectorAll('[data-z2]').forEach(b => b.onclick = () => { PUB.zone = b.dataset.z2; PUB.exo = null; classementPublic(el); });
  el.querySelector('#cex').onchange = e => { PUB.exo = e.target.value; classementPublic(el); };
  el.querySelector('#cpo').onclick = () => { PUB.sexe = PUB.sexe === 'fille' ? 'garcon' : 'fille'; classementPublic(el); };
  const L = el.querySelector('#clist'); let rows;
  try { rows = await brut('/rest/v1/rpc/classement', { method: 'POST', body: JSON.stringify({ p_exo: PUB.exo, p_ville: '', p_sexe: PUB.sexe, p_limite: 50 }) }, null); }
  catch (e) { L.innerHTML = `<div class="empty">Classement indisponible (${esc(e.message)}).</div>`; return; }
  L.innerHTML = (rows && rows.length ? rows.map(r => `<div class="crk"><b class="rg">${r.rang}</b><div class="grow"><b>${esc(r.pseudo)}</b> <small>niv. ${r.niveau}</small>
     <div class="small">${r.kg != null ? String(r.kg).replace('.', ',') + ' kg × ' : ''}${r.reps} rép. · ×${Number(r.ratio).toFixed(2).replace('.', ',')} son poids${r.video ? ` · <a href="${esc(r.video)}" target="_blank" rel="noopener nofollow">vidéo</a>` : ''}${r.attente_video ? ' · <span class="att">en attente de vidéo pour le top 10</span>' : ''}</div></div></div>`).join('')
    : `<div class="empty">Personne encore sur cet exercice.</div>`) + `<p class="small" style="margin-top:8px">Crée un compte dans « Mon âme » pour y apparaître.</p>`;
}
const VID = /^https:\/\/(www\.|m\.|vm\.)?(youtube\.com|youtu\.be|tiktok\.com|instagram\.com|vimeo\.com|streamable\.com|drive\.google\.com)\/[^\s<>"']{1,250}$/;
function exosDe(zone) { return Object.values(Q.exos || {}).filter(e => e.charge && e.mode !== 'temps' && e.zones && e.zones[zone] && e.zones[zone][0] === 'p'); }
function exoParDefaut(zone) { const L = exosDe(zone); if (!L.length) return null; const n = {}; for (const s of Q.S.seances) for (const it of s.items) if (L.some(e => e.id === it.ex)) n[it.ex] = (n[it.ex] || 0) + 1;
  return (Object.entries(n).sort((a, b) => b[1] - a[1])[0] || [L[0].id])[0]; }
async function classement(el) {
  if (!el) return; const P = Q.S.profil;
  if (!ON) { el.innerHTML = `<h2>Classement</h2><div class="card"><b>Classement de ta ville</b><p class="small" style="margin-top:6px">Il s'ouvrira avec les comptes : force relative au poids de corps, par muscle et par exercice, avec une vidéo exigée pour le top 10.</p></div>`; return; }
  if (!ses) { PUB.sexe = null; return classementPublic(el); }   // C14 : sans compte, voir classementPublic (le choix repart de zéro à chaque entrée)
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
     <div class="small">${r.kg != null ? String(r.kg).replace('.', ',') + ' kg × ' : ''}${r.reps} rép. · ×${Number(r.ratio).toFixed(2).replace('.', ',')} son poids${r.video ? ` · <a href="${esc(r.video)}" target="_blank" rel="noopener nofollow">vidéo</a>` : ''}${r.attente_video ? ' · <span class="att">en attente de vidéo pour le top 10</span>' : ''}</div></div>
     ${r.joueur === moi ? (r.attente_video || r.rang <= 10 && !r.video ? `<button class="btn sm p" data-vid="1">Vidéo</button>` : '') : moi ? `<button class="btn sm ghost" data-sig="${r.joueur}" aria-label="Signaler">⚑</button>` : ''}</div>`).join('')
    : `<div class="empty">Personne encore sur cet exercice${portee === 'ville' ? ' à ' + esc(ville) : ''}. Fais une série chargée pour ouvrir le classement.</div>`;
  if (!ses) L.insertAdjacentHTML('beforeend', `<p class="small" style="margin-top:8px">Crée un compte dans « Mon âme » pour y apparaître.</p>`);
  L.querySelectorAll('[data-sig]').forEach(b => b.onclick = () => modal(`<h3>Signaler ce joueur ?</h3><p class="small">À 3 signalements, il sort du classement en attendant une vérification.</p><input class="inp w100" id="mo" maxlength="200" placeholder="Motif (facultatif)" style="margin-top:10px"><div class="row" style="margin-top:14px"><button class="btn ghost grow" data-close>Annuler</button><button class="btn p grow" id="ok">Signaler</button></div>`,
    (m, c) => m.querySelector('#ok').onclick = async () => { try { await api('/rest/v1/signalements', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ cible: b.dataset.sig, motif: m.querySelector('#mo').value.trim() }) }); toast('Signalement envoyé'); }
      catch (e) { toast(e.status === 409 ? 'Tu l\'as déjà signalé' : e.message); } c(); }));
  const vb = L.querySelector('[data-vid]'); if (vb) vb.onclick = () => modal(`<h3>Lien de ta vidéo</h3><p class="small">Filme ta série en entier, de profil, charge visible, puis colle le lien YouTube, TikTok, Instagram, Vimeo, Streamable ou Google Drive. Le lien est public dans le classement.</p><input class="inp w100" id="vu" placeholder="https://" style="margin-top:10px"><button class="btn p w" id="ok" style="margin-top:12px">Envoyer</button>`,
    (m, c) => m.querySelector('#ok').onclick = async () => { const u = m.querySelector('#vu').value.trim(); if (!VID.test(u)) return toast('Lien YouTube, TikTok, Instagram, Vimeo, Streamable ou Google Drive attendu');
      try { await rpc('ajouter_video', { p_exo: UI.exo, p_url: u }, () => api('/rest/v1/perfs?joueur=eq.' + moi + '&exo=eq.' + encodeURIComponent(UI.exo), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ video: u }) })); c(); toast('Vidéo ajoutée'); classement(el); } catch (e) { toast(e.message); } });
}

Q.compte = { actif: ON, connecte: () => !!ses, id: () => (ses && ses.user && ses.user.id) || null, carte, classement, exporter, confidentialite: () => modal(CONFID), _meilleures: meilleures, _attente: attente, _envoyer: envoyerAttente };
if (ON && ses) setTimeout(() => envoyerAttente().catch(() => {}), 3000);
})();
