-- Quest : correctif de sécurité (2026-12-12). À coller dans Supabase > SQL Editor > New query > Run,
-- APRÈS supabase.sql (déjà installé). Il peut être relancé sans casse.

-- 1. Le poids ne fait plus partie du profil public ---------------------------------------------
alter table public.profils drop column if exists poids;
-- pseudos réservés (pour qu'on ne puisse pas se faire passer pour l'équipe Quest)
alter table public.profils drop constraint if exists pseudo_reserve;
alter table public.profils add constraint pseudo_reserve check (pseudo !~* '(admin|moderat|officiel|support|staff)' and lower(pseudo) !~ '^(quest|modo|systeme|system)([._-]?(app|team|equipe))?$') not valid;

-- 2. Sauvegarde : consentement explicite aux données de santé, date fixée par le serveur, fréquence limitée
alter table public.sauvegardes add column if not exists sante_ok timestamptz;
alter table public.sauvegardes drop constraint if exists sauvegardes_donnees_check;
alter table public.sauvegardes drop constraint if exists taille_max;
alter table public.sauvegardes add constraint taille_max check (pg_column_size(donnees) < 1500000);
create or replace function public.sauvegardes_controle() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.sante_ok is null then raise exception 'Accepte d''abord l''enregistrement de tes données de santé'; end if;
  if tg_op = 'UPDATE' then
    if new.id <> old.id then raise exception 'Interdit'; end if;
    if old.maj_le > now() - interval '5 seconds' then raise exception 'Sauvegarde trop rapprochée, réessaie dans quelques secondes'; end if;
    new.sante_ok := least(old.sante_ok, new.sante_ok);
  end if;
  new.maj_le := now();
  return new;
end $$;
drop trigger if exists sauvegardes_controle on public.sauvegardes;
create trigger sauvegardes_controle before insert or update on public.sauvegardes for each row execute function public.sauvegardes_controle();

-- 3. Liste officielle exercice -> muscle : le plafond ne dépend plus de ce que déclare le téléphone
create table if not exists public.exos_zones (exo text primary key, zone text not null);
alter table public.exos_zones enable row level security;
revoke all on public.exos_zones from anon, authenticated;
insert into public.exos_zones (exo, zone) values
('1.4','pectoraux'), ('1.6','pectoraux'), ('1.7','pectoraux'), ('1.8','pectoraux'), ('1.9','pectoraux'), ('1.10','pectoraux'), ('1.11','pectoraux'), ('1.12','pectoraux'),
('1.13','pectoraux'), ('1.14','pectoraux'), ('1.15','pectoraux'), ('2.3','dos'), ('2.6','dos'), ('2.7','dos'), ('2.8','trapezes'), ('2.9','dos'),
('2.10','dos'), ('2.11','dos'), ('2.12','dos'), ('2.13','dos'), ('2.14','dos'), ('2.16','dos'), ('2.17','dos'), ('3.4','epaules'),
('3.5','epaules'), ('3.6','epaules'), ('3.7','epaules'), ('3.8','epaules'), ('3.9','trapezes'), ('3.10','epaules'), ('3.11','epaules'), ('3.12','epaules'),
('4.3','biceps'), ('4.4','biceps'), ('4.5','biceps'), ('4.6','biceps'), ('4.7','biceps'), ('4.8','biceps'), ('4.9','biceps'), ('4.10','biceps'),
('5.4','triceps'), ('5.5','triceps'), ('5.6','triceps'), ('5.7','triceps'), ('5.8','triceps'), ('5.9','triceps'), ('5.10','triceps'), ('6.2','avantbras'),
('6.3','avantbras'), ('6.6','avantbras'), ('6.7','avantbras'), ('6.9','avantbras'), ('7.5','abdos'), ('7.6','obliques'), ('7.13','obliques'), ('7.14','obliques'),
('7.17','obliques'), ('8.6','quadriceps'), ('8.7','quadriceps'), ('8.8','quadriceps'), ('8.9','quadriceps'), ('8.10','quadriceps'), ('8.11','quadriceps'), ('9.1','ischios'),
('9.2','ischios'), ('9.3','fessiers'), ('9.4','ischios'), ('9.5','ischios'), ('10.1','fessiers'), ('10.2','fessiers'), ('10.6','fessiers'), ('10.7','fessiers'),
('11.2','mollets'), ('11.5','mollets'), ('11.6','mollets'), ('11.8','mollets'), ('11.9','mollets'), ('12.1','trapezes'), ('12.3','trapezes'), ('12.4','trapezes'),
('13.1','ischios'), ('14.3','fessiers'), ('16.6','fessiers'), ('16.9','quadriceps'), ('16.10','quadriceps'), ('17.1','fessiers'), ('17.4','fessiers'), ('18.1','fessiers'),
('18.2','fessiers'), ('18.3','fessiers'), ('18.4','fessiers'), ('18.5','epaules'), ('18.6','epaules'), ('18.7','fessiers'), ('18.8','epaules'), ('18.9','quadriceps'),
('18.10','quadriceps'), ('18.11','ischios'), ('18.13','quadriceps'), ('18.14','dos'), ('18.15','dos'), ('18.16','trapezes'), ('18.17','obliques'), ('18.18','epaules'),
('18.19','abdos'), ('18.22','epaules'), ('22.1','ischios'), ('22.2','ischios'), ('22.3','ischios'), ('22.4','epaules'), ('22.5','trapezes'), ('23.1','ischios'),
('23.2','quadriceps'), ('23.6','pectoraux'), ('23.8','dos'), ('23.11','abdos'), ('23.13','abdos')
on conflict (exo) do update set zone = excluded.zone;

-- 4. Performances : plus aucun accès direct à la table. Écriture par enregistrer_perf / ajouter_video,
--    lecture par classement(). Les kg et le poids de corps des autres joueurs ne sortent plus.
revoke all on public.perfs from anon, authenticated;
drop policy if exists "perfs lisibles" on public.perfs;
drop policy if exists "mes perfs" on public.perfs;
drop policy if exists "mes perfs maj" on public.perfs;

create or replace function public.perfs_controle() returns trigger language plpgsql security definer set search_path = public as $$
declare p record; z text; ancien numeric;
begin
  select zone into z from public.exos_zones where exo = new.exo;
  if z is null then raise exception 'Exercice hors classement'; end if;
  new.zone := z;
  select ville, sexe into p from public.profils where id = new.joueur;
  new.ville := lower(trim(coalesce(p.ville, '')));
  new.sexe := coalesce(p.sexe, 'garcon');
  new.e1rm := round(new.kg * (1 + new.reps / 30.0), 1);
  new.ratio := round(new.e1rm / new.poids_corps, 3);
  if new.ratio > public.plafond_ratio(new.zone) then
    raise exception 'Performance au-dessus du plafond (% x le poids de corps)', public.plafond_ratio(new.zone);
  end if;
  if new.video is not null and new.video !~ '^https://(www\.|m\.|vm\.)?(youtube\.com|youtu\.be|tiktok\.com|instagram\.com|vimeo\.com|streamable\.com|drive\.google\.com)/[^\s<>"'']{1,250}$' then
    raise exception 'Lien vidéo refusé : utilise YouTube, TikTok, Instagram, Vimeo, Streamable ou Google Drive';
  end if;
  if tg_op = 'UPDATE' then
    if new.joueur <> old.joueur or new.exo <> old.exo then raise exception 'Interdit'; end if;
    ancien := old.ratio;
    if new.ratio <= ancien then
      -- pas un record : on garde l'ancienne perf et sa date ; seule la vidéo peut changer
      new.kg := old.kg; new.reps := old.reps; new.poids_corps := old.poids_corps; new.e1rm := old.e1rm; new.ratio := old.ratio; new.fait_le := old.fait_le;
      return new;
    end if;
    if new.ratio > ancien * 1.25 and old.fait_le > now() - interval '7 days' then
      raise exception 'Progression de plus de 25 %% en moins de 7 jours : record mis de côté, réessaie dans quelques jours';
    end if;
    new.video := null; -- la vidéo valait pour l'ancien record
  end if;
  new.fait_le := now();
  return new;
end $$;
drop trigger if exists perfs_controle on public.perfs;
create trigger perfs_controle before insert or update on public.perfs for each row execute function public.perfs_controle();

create or replace function public.enregistrer_perf(p_exo text, p_kg numeric, p_reps int, p_poids numeric) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  if not exists (select 1 from public.sauvegardes where id = auth.uid() and sante_ok is not null) then
    raise exception 'Accepte d''abord l''enregistrement de tes données de santé';
  end if;
  insert into public.perfs (joueur, exo, zone, kg, reps, poids_corps) values (auth.uid(), p_exo, 'pectoraux', p_kg, p_reps, p_poids)
  on conflict (joueur, exo) do update set kg = excluded.kg, reps = excluded.reps, poids_corps = excluded.poids_corps;
end $$;

create or replace function public.ajouter_video(p_exo text, p_url text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  update public.perfs set video = nullif(trim(p_url), '') where joueur = auth.uid() and exo = p_exo;
  if not found then raise exception 'Aucune performance enregistrée pour cet exercice'; end if;
end $$;

-- 5. Signalements : 10 par jour au maximum, et seuls les comptes « réels » comptent
--    (compte de plus de 3 jours qui a au moins une performance)
create or replace function public.signalements_controle() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.signalements where par = new.par and le > now() - interval '1 day') >= 10 then
    raise exception 'Trop de signalements aujourd''hui';
  end if;
  new.le := now();
  return new;
end $$;
drop trigger if exists signalements_controle on public.signalements;
create trigger signalements_controle before insert on public.signalements for each row execute function public.signalements_controle();

drop function if exists public.classement(text, text, text, int);
create function public.classement(p_exo text, p_ville text, p_sexe text, p_limite int default 50)
returns table(rang int, joueur uuid, pseudo text, niveau int, kg numeric, reps int, e1rm numeric, ratio numeric, video text, attente_video boolean)
language sql stable security definer set search_path = public as $$
  with base as (
    select f.id, f.joueur, pr.pseudo, pr.niveau, f.kg, f.reps, f.e1rm, f.ratio, f.video, f.fait_le,
           row_number() over (order by f.ratio desc, f.fait_le) brut
    from perfs f join profils pr on pr.id = f.joueur
    where f.exo = p_exo and (coalesce(p_ville, '') = '' or f.ville = lower(trim(p_ville))) and f.sexe = p_sexe
      and (select count(*) from signalements s join profils sp on sp.id = s.par
           where s.cible = f.joueur and sp.cree_le < now() - interval '3 days'
             and exists (select 1 from perfs fp where fp.joueur = s.par)) < 3
  ), top as (
    select b.*, row_number() over (order by ratio desc, fait_le) n from base b where video is not null order by ratio desc, fait_le limit 10
  ), reste as (
    select b.*, row_number() over (order by ratio desc, fait_le) + (select count(*) from top) n from base b where b.id not in (select id from top)
  ), tout as (
    select n, joueur, pseudo, niveau, kg, reps, e1rm, ratio, video, false att from top
    union all
    select n, joueur, pseudo, niveau, kg, reps, e1rm, ratio, video, (video is null and brut <= 10) from reste
  )
  -- les kg et l'e1rm (qui, avec le ratio, donneraient le poids de corps) ne sont visibles que pour soi
  select n::int, joueur, pseudo, niveau,
         case when joueur = auth.uid() then kg end, reps,
         case when joueur = auth.uid() then e1rm end, ratio, video, att
  from tout order by 1 limit greatest(1, least(p_limite, 200)) $$;

-- 6. Droits : chaque fonction n'est appelable que par qui en a besoin -------------------------------
revoke all on function public.plafond_ratio(text) from public, anon, authenticated;
revoke all on function public.perfs_controle() from public, anon, authenticated;
revoke all on function public.sauvegardes_controle() from public, anon, authenticated;
revoke all on function public.signalements_controle() from public, anon, authenticated;
revoke all on function public.enregistrer_perf(text, numeric, int, numeric) from public, anon;
revoke all on function public.ajouter_video(text, text) from public, anon;
revoke all on function public.supprimer_mon_compte() from public, anon;
revoke all on function public.classement(text, text, text, int) from public;
grant execute on function public.enregistrer_perf(text, numeric, int, numeric) to authenticated;
grant execute on function public.ajouter_video(text, text) to authenticated;
grant execute on function public.supprimer_mon_compte() to authenticated;
grant execute on function public.classement(text, text, text, int) to anon, authenticated;
