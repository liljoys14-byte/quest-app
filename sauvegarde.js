/* Quest — « Sauvegarde sur ce téléphone » (lot 1B, C2 et C17) : la seule interface ajoutée par le lot 1B.
 * Carte dans Mon âme : créer un fichier de sauvegarde, restaurer un fichier (aperçu puis confirmation), points de restauration,
 * file du classement retenue après une restauration, données mises de côté, et choix explicite en cas de conflit de stockage.
 * Toute la logique (validation, empreinte, application, reprise) est dans donnees.js. Chargé après compte.js.
 * Clôture du lot 1B : restauration d'un fichier déclarée comme telle (origine 'fichier' : ses performances restent dans l'historique
 * et ne vont jamais au classement), « Réussi » seulement si donnees.js l'a confirmé, vidage de la quarantaine sur demande explicite,
 * conflit partiel expliqué, et entrée restaurerFichier() pour le lien discret du premier lancement (A7).
 *
 * QUATRE OBJETS À NE PAS CONFONDRE
 *  1. point de restauration : copie technique interne, dans IndexedDB, faite avant chaque opération risquée ;
 *  2. fichier de sauvegarde de progression : ce fichier-ci, restaurable, sans compte ;
 *  3. export des données personnelles : « Télécharger mes données » (compte.js), fait pour lire ses données, pas pour restaurer ;
 *  4. sauvegarde en ligne : compte.js, liée au compte.
 */
(function () {
'use strict';
const Q = window.Quest, D = window.QuestDonnees; if (!Q || !D) return;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toast = m => { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2800); };
const modal = (html, bind) => { const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="box">${html}</div>`; document.body.appendChild(m); const c = () => m.remove();
  if (document.body.classList.contains('obon')) m.style.zIndex = 95;   // A7 : au premier lancement, la fenêtre passe devant l'écran d'introduction
  m.querySelectorAll('[data-close]').forEach(b => b.onclick = c); bind && bind(m, c); return c; };
const quand = t => t ? new Date(t).toLocaleString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'date inconnue';
const pl = (n, mot) => n + ' ' + mot + (n > 1 ? 's' : '');
const compteId = () => { try { return (Q.compte && Q.compte.id && Q.compte.id()) || null; } catch (e) { return null; } };
const ligne = (nom, a, b) => `<tr><td class="small">${nom}</td><td><b>${a}</b></td>${b === undefined ? '' : `<td><b>${b}</b></td>`}</tr>`;
function tableau(a, b, titreA, titreB) { const f = r => r ? [quand(r.derniere), r.seances, r.xp + ' (niv. ' + r.niveau + ')', r.modeles, r.courses, r.enCours ? 'oui' : 'non', r.attente] : [];
  const A = f(a), B = b ? f(b) : null, noms = ['Dernière séance', 'Séances', 'XP', 'Modèles', 'Courses', 'Séance en cours', 'Performances en attente'];
  return `<table class="svtab" style="width:100%;margin-top:10px;border-collapse:collapse"><thead><tr><th></th><th class="small" style="text-align:left">${esc(titreA)}</th>${B ? `<th class="small" style="text-align:left">${esc(titreB)}</th>` : ''}</tr></thead><tbody>${noms.map((n, i) => ligne(n, esc(A[i]), B ? esc(B[i]) : undefined)).join('')}</tbody></table>`; }
const actuel = async () => D.resume(await D.instantane());

/* ---------- créer un fichier ---------- */
async function creer() {
  const p = await D.fabriquer({ app: Q.version || '', proprietaire: compteId() }), txt = JSON.stringify(p);
  if (txt.length > D.MAX_OCTETS) throw new Error('Ta progression dépasse la taille maximale d\'un fichier de sauvegarde. Rien n\'a été créé.');
  const b = new Blob([txt], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(b); a.download = 'quest-sauvegarde-' + new Date(p.le).toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  toast('Fichier de sauvegarde créé (' + pl(p.contenu.idb.seances ? p.contenu.idb.seances.length : 0, 'séance') + ')'); return p;
}

/* ---------- restaurer un fichier : rien n'est modifié avant la confirmation ---------- */
async function ouvrirFichier(f, apres) {
  if (!f) return;
  if (f.size > D.MAX_OCTETS) return refus(['Fichier trop volumineux (plus de ' + Math.round(D.MAX_OCTETS / 1048576) + ' Mo).']);
  let txt; try { txt = await f.text(); } catch (e) { return refus(['Fichier illisible.']); }
  const v = await D.valider(txt, { compte: compteId() });
  if (!v.ok) return refus(v.erreurs);
  apercu(v, apres);
}
const refus = erreurs => modal(`<h3>Sauvegarde refusée</h3><p class="small" id="svrefus" style="margin-top:6px">${erreurs.map(esc).join('<br>')}</p><p class="small" style="margin-top:6px">Rien n'a été modifié sur ce téléphone.</p><button class="btn p w" data-close style="margin-top:14px">Fermer</button>`, m => { m.id = 'svmodal'; });
async function apercu(v, apres) { const ici = await actuel();
  modal(`<h3>Restaurer cette sauvegarde ?</h3><p class="small" style="margin-top:6px">Sauvegarde du ${esc(quand(v.paquet.le))}${v.paquet.app ? ' · version ' + esc(v.paquet.app) : ''}.</p>
   ${tableau(v.resume, ici, 'Dans le fichier', 'Sur ce téléphone')}
   ${v.alertes.length ? `<div class="card" id="svalertes" style="margin-top:10px;border-color:#a855f7">${v.alertes.map(a => `<p class="small">${esc(a)}</p>`).join('')}</div>` : ''}
   <p class="small" style="margin-top:10px">Les données de ce téléphone seront remplacées par celles du fichier. Elles sont d'abord gardées dans un point de restauration.</p>
   <p class="small" id="svperf" style="margin-top:6px">Les séances du fichier rejoignent ton historique personnel. Elles ne sont pas transmises au classement : Quest ne peut pas vérifier qu'un fichier n'a pas été modifié. Seules les séances faites ensuite sur ce téléphone pourront y entrer.</p>
   <div class="row" style="margin-top:14px"><button class="btn ghost grow" data-close>Annuler</button><button class="btn p grow" id="svok">Restaurer</button></div>`, (m, c) => { m.id = 'svmodal';
    const b = m.querySelector('#svok'); b.onclick = async () => { if (b.disabled) return; b.disabled = true; b.textContent = '…';   // un seul passage, même si on touche deux fois
      try { await D.appliquer(v.paquet.contenu, { id: v.paquet.id, motif: 'avant restauration d\'un fichier', origine: 'fichier' }); c(); toast('Sauvegarde restaurée'); setTimeout(() => location.reload(), 600); }
      catch (e) { c(); refus([e.message || 'Restauration impossible.']); apres && apres(); } }; });
}

/* ---------- points de restauration ---------- */
async function revenir(id, apres) { const contenu = await D.pointContenu(id); if (!contenu) return toast('Point de restauration introuvable');
  const ici = await actuel();
  modal(`<h3>Revenir à ce point ?</h3>${tableau(D.resume(contenu), ici, 'Point de restauration', 'Sur ce téléphone')}
   <p class="small" style="margin-top:10px">L'état actuel est d'abord gardé dans un nouveau point de restauration : tu pourras y revenir.</p>
   <div class="row" style="margin-top:14px"><button class="btn ghost grow" data-close>Annuler</button><button class="btn p grow" id="svok">Revenir à ce point</button></div>`, (m, c) => { m.id = 'svmodal';
    const b = m.querySelector('#svok'); b.onclick = async () => { if (b.disabled) return; b.disabled = true; b.textContent = '…';
      try { await D.appliquer(contenu, { id: 'point_' + id + '_' + Date.now().toString(36), motif: 'avant retour à un point de restauration' }); c(); toast('Données rétablies'); setTimeout(() => location.reload(), 600); }
      catch (e) { c(); refus([e.message || 'Retour impossible.']); apres && apres(); } }; });
}

/* ---------- carte dans Mon âme ---------- */
async function carte(el) {
  if (!el) return; const re = () => carte(el), idb = D.stockage.idb;
  const [pts, quar] = await Promise.all([D.pointsLister().catch(() => []), D.quarantaine().catch(() => [])]), ret = D.attenteRetenue();
  if (!el.isConnected) return;
  el.innerHTML = `<h2>Sauvegarde sur ce téléphone</h2>
   <div class="card"><b>Fichier de sauvegarde</b><p class="small" style="margin-top:6px">Un fichier qui contient toute ta progression : séances, séance en cours, modèles, corps et quêtes. Il marche sans compte. Garde-le ailleurs que sur ce téléphone. Il ne contient ni mot de passe ni connexion.</p>
    ${idb ? '' : `<p class="small" id="svindispo" style="margin-top:6px">Le stockage principal du téléphone ne répond pas : tu peux créer un fichier, la restauration reviendra avec lui.</p>`}
    <div class="row" style="margin-top:10px"><button class="btn p grow" data-sv="creer">Créer un fichier</button><button class="btn ghost grow" data-sv="ouvrir" ${idb ? '' : 'disabled'}>Restaurer un fichier</button></div>
    <input type="file" id="svfile" accept=".json,application/json" style="display:none"></div>
   ${ret.length ? `<div class="card" id="svret" style="border-color:#a855f7"><b>${pl(ret.length, 'performance')} en attente, ${ret.length > 1 ? 'retenues' : 'retenue'}</b><p class="small" style="margin-top:6px">Après une restauration, rien n'est renvoyé au classement sans ton accord.</p>
    <div class="row" style="margin-top:10px"><button class="btn ghost grow" data-sv="lib">Envoyer au classement</button><button class="btn ghost grow danger" data-sv="abn">Ne pas envoyer</button></div></div>` : ''}
   ${pts.length ? `<div class="card" id="svpts"><b>Points de restauration</b><p class="small" style="margin-top:6px">Copies faites automatiquement avant une restauration ou un changement important. Elles restent sur ce téléphone (${pl(pts.length, 'copie')}, 3 au plus).</p>
    ${pts.map(p => `<div class="row" style="margin-top:8px"><div class="grow small"><b>${esc(quand(p.le))}</b><br>${esc(p.motif || '')} · ${pl(p.resume.seances, 'séance')} · ${p.resume.xp} XP</div><button class="btn sm ghost" data-pt="${esc(p.id)}" ${idb ? '' : 'disabled'}>Revenir</button></div>`).join('')}</div>` : ''}
   ${quar.length ? `<div class="card" id="svquar"><div class="row"><div class="grow"><b>${pl(quar.length, 'donnée')} mise${quar.length > 1 ? 's' : ''} de côté</b><div class="small">Illisibles ou écartées. Elles ne sont jamais effacées automatiquement et partent dans le fichier de sauvegarde.</div></div><button class="btn sm ghost" data-sv="quar">Voir</button></div></div>` : ''}`;
  const occupe = async (b, f) => { b.disabled = true; const t = b.textContent; b.textContent = '…'; try { await f(); } catch (e) { toast(e.message || 'Erreur'); } b.disabled = false; b.textContent = t; };
  const file = el.querySelector('#svfile'); file.onchange = () => { const f = file.files && file.files[0]; file.value = ''; ouvrirFichier(f, re); };
  el.querySelectorAll('[data-sv]').forEach(b => b.onclick = () => ({
    creer: () => occupe(b, creer), ouvrir: () => file.click(),
    lib: () => { const n = D.attenteLiberer(); if (n < 0) { toast('Le téléphone n\'a pas pu écrire : rien n\'a changé, les performances restent en attente.'); return re(); } toast(pl(n, 'performance') + ' remise' + (n > 1 ? 's' : '') + ' dans la file du classement'); try { Q.compte && Q.compte._envoyer && Q.compte._envoyer().catch(() => {}); } catch (e) {} re(); },
    abn: () => modal(`<h3>Ne pas envoyer ces performances ?</h3><p class="small" style="margin-top:6px">Elles sont retirées de la file d'attente. Tes séances ne changent pas.</p><div class="row" style="margin-top:14px"><button class="btn ghost grow" data-close>Annuler</button><button class="btn p grow" id="ok">Ne pas envoyer</button></div>`,
      (m, c) => m.querySelector('#ok').onclick = () => { D.attenteAbandonner(); c(); re(); }),
    quar: () => modal(`<h3>${pl(quar.length, 'donnée')} mise${quar.length > 1 ? 's' : ''} de côté</h3><p class="small" style="margin-top:6px">Quest ne les efface jamais seul. Elles restent sur ce téléphone et dans chaque fichier de sauvegarde, jusqu'à ce que tu les retires toi-même.</p>
      <div style="max-height:46vh;overflow:auto">${quar.slice().reverse().map(x => `<p class="small svq" style="margin-top:8px"><b>${esc(quand(x.le))}</b> · ${esc(x.cle)}<br>${esc(x.raison)}</p>`).join('')}</div>
      <div class="row" style="margin-top:14px"><button class="btn ghost grow danger" id="svqv">Retirer du téléphone</button><button class="btn p grow" data-close>Fermer</button></div>`, (m, c) => { m.id = 'svmodal';
        m.querySelector('#svqv').onclick = () => { c(); modal(`<h3>Retirer ${pl(quar.length, 'donnée')} mise${quar.length > 1 ? 's' : ''} de côté ?</h3><p class="small" style="margin-top:6px">Elles seront effacées de ce téléphone pour de bon. Si tu veux les garder, crée d'abord un fichier de sauvegarde : il les contient.</p>
          <div class="row" style="margin-top:14px"><button class="btn ghost grow" data-close>Annuler</button><button class="btn p grow" id="svqok">Retirer</button></div>`, (m2, c2) => { m2.id = 'svmodal';
            const b2 = m2.querySelector('#svqok'); b2.onclick = async () => { if (b2.disabled) return; b2.disabled = true; const n = await D.quarantaineVider(); c2();
              toast(n < 0 ? 'Le téléphone n\'a pas pu retirer ces données : rien n\'a changé.' : pl(n, 'donnée') + ' retirée' + (n > 1 ? 's' : '') + ' du téléphone'); re(); }; }); }; })
  }[b.dataset.sv] || (() => {}))());
  el.querySelectorAll('[data-pt]').forEach(b => b.onclick = () => revenir(b.dataset.pt, re));
}

/* ---------- C17 : conflit entre les données actuelles et le stockage de secours ---------- */
function conflit(c) {
  modal(`<h3>Deux versions de tes données</h3><p class="small" id="svcftxt" style="margin-top:6px">${c.partiel
    ? `Une écriture n'avait pas pu être enregistrée normalement et Quest l'avait gardée à part. Depuis, tes données ont aussi changé ailleurs (autre onglet ou restauration) : Quest ne peut pas savoir laquelle des deux versions est la plus récente (conflit relevé le ${esc(quand(c.le))}).`
    : `Pendant que le stockage du téléphone ne répondait pas, Quest a gardé des données à part (${esc(quand(c.le))}). Elles sont différentes de celles d'aujourd'hui.`} Rien n'est effacé : la version que tu ne choisis pas reste dans les points de restauration.</p>
   ${tableau(c.actuel, c.secours, 'Actuelles', 'Gardées à part')}
   <div style="display:grid;gap:10px;margin-top:16px"><button class="btn p" id="cfa">Garder les données actuelles</button><button class="btn" id="cfs">Reprendre les données gardées à part</button><button class="btn ghost" data-close>Décider plus tard</button></div>`, (m, c2) => { m.id = 'svconflit';
    const faire = (b, choix) => async () => { if (b.disabled) return; m.querySelectorAll('button').forEach(x => x.disabled = true);
      try { const fait = await D.conflitResoudre(choix); c2(); if (fait === false) return refus(['Le téléphone a refusé d\'écrire : rien n\'a changé. Les deux versions sont toujours gardées et la question te sera reposée.']); toast(choix === 'secours' ? 'Données gardées à part reprises' : 'Données actuelles gardées'); if (choix === 'secours') setTimeout(() => location.reload(), 600); }
      catch (e) { c2(); refus([e.message || 'Opération impossible.']); } };
    m.querySelector('#cfa').onclick = faire(m.querySelector('#cfa'), 'actuel'); m.querySelector('#cfs').onclick = faire(m.querySelector('#cfs'), 'secours'); });
}

// A7 : restaurer un fichier sans passer par Mon âme (lien discret du premier lancement). Même contrôle, même aperçu, même confirmation.
function restaurerFichier(apres) { if (!D.stockage.idb) { toast('Le stockage du téléphone ne répond pas : la restauration reviendra avec lui.'); return false; }
  const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json'; f.style.display = 'none'; f.id = 'svfile0'; document.body.appendChild(f);
  f.onchange = () => { const x = f.files && f.files[0]; f.remove(); ouvrirFichier(x, apres); }; f.click(); return true; }

Q.sauvegarde = { carte, conflit, creer, restaurerFichier, _ouvrirTexte: async (txt) => D.valider(txt, { compte: compteId() }) };
})();
