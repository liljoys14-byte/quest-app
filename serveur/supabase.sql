-- Quest V1 : comptes, sauvegarde, classement régional par exercice, anti-triche, RGPD.
-- À coller UNE fois dans Supabase > SQL Editor > New query > Run. Le script peut être relancé sans casse.

-- 1. Profils publics (pseudo, ville, sexe) --------------------------------------------------
create table if not exists public.profils (
  id uuid primary key references auth.users(id) on delete cascade,
  pseudo text not null unique check (char_length(pseudo) between 3 and 20 and pseudo ~ '^[A-Za-z0-9_À-ÿ.-]+$'),
  sexe text not null check (sexe in ('garcon','fille')),
  ville text not null default '' check (char_length(ville) <= 60),
  poids numeric check (poids between 30 and 300),
  niveau int not null default 1 check (niveau between 1 and 999),
  cree_le timestamptz not null default now()
);
alter table public.profils enable row level security;
drop policy if exists "profils lisibles" on public.profils;
create policy "profils lisibles" on public.profils for select using (true);
drop policy if exists "mon profil" on public.profils;
create policy "mon profil" on public.profils for insert with check (auth.uid() = id);
drop policy if exists "mon profil maj" on public.profils;
create policy "mon profil maj" on public.profils for update using (auth.uid() = id) with check (auth.uid() = id);

-- 2. Sauvegarde privée de l'app (séances, modèles, courses, moteur du corps) ----------------
create table if not exists public.sauvegardes (
  id uuid primary key references auth.users(id) on delete cascade,
  donnees jsonb not null,
  maj_le timestamptz not null default now(),
  check (pg_column_size(donnees) < 2000000)
);
alter table public.sauvegardes enable row level security;
drop policy if exists "ma sauvegarde" on public.sauvegardes;
create policy "ma sauvegarde" on public.sauvegardes for all using (auth.uid() = id) with check (auth.uid() = id);

-- 3. Performances : la meilleure série par exercice. Le serveur recalcule tout lui-même -------
create table if not exists public.perfs (
  id bigint generated always as identity primary key,
  joueur uuid not null references auth.users(id) on delete cascade default auth.uid(),
  exo text not null check (char_length(exo) <= 12),
  zone text not null check (zone in ('pectoraux','dos','epaules','biceps','triceps','avantbras','abdos','obliques','trapezes','fessiers','quadriceps','ischios','mollets')),
  kg numeric not null check (kg > 0 and kg <= 500),
  reps int not null check (reps between 1 and 30),
  poids_corps numeric not null check (poids_corps between 30 and 300),
  e1rm numeric,         -- calculé par le serveur (formule d'Epley)
  ratio numeric,        -- e1rm / poids de corps, calculé par le serveur
  ville text not null default '',
  sexe text not null default 'garcon',
  video text check (video is null or (video ~ '^https://' and char_length(video) <= 300)),
  fait_le timestamptz not null default now(),
  unique (joueur, exo)
);
alter table public.perfs enable row level security;
drop policy if exists "perfs lisibles" on public.perfs;
create policy "perfs lisibles" on public.perfs for select using (true);
drop policy if exists "mes perfs" on public.perfs;
create policy "mes perfs" on public.perfs for insert with check (auth.uid() = joueur);
drop policy if exists "mes perfs maj" on public.perfs;
create policy "mes perfs maj" on public.perfs for update using (auth.uid() = joueur) with check (auth.uid() = joueur);

-- Anti-triche : plafonds de force relative par zone (au-delà des records humains connus, à calibrer)
create or replace function public.plafond_ratio(z text) returns numeric language sql immutable as $$
  select case when z in ('quadriceps','fessiers','ischios') then 4.5 when z in ('dos','trapezes') then 4.0
              when z = 'pectoraux' then 3.2 when z = 'epaules' then 2.2 else 1.6 end $$;

create or replace function public.perfs_controle() returns trigger language plpgsql security definer set search_path = public as $$
declare p record; ancien numeric;
begin
  select ville, sexe into p from public.profils where id = new.joueur;
  new.ville := lower(trim(coalesce(p.ville, '')));
  new.sexe := coalesce(p.sexe, 'garcon');
  new.e1rm := round(new.kg * (1 + new.reps / 30.0), 1);
  new.ratio := round(new.e1rm / new.poids_corps, 3);
  if new.ratio > public.plafond_ratio(new.zone) then
    raise exception 'Performance au-dessus du plafond (% x le poids de corps)', public.plafond_ratio(new.zone);
  end if;
  if tg_op = 'UPDATE' then
    ancien := old.ratio;
    -- on ne garde que les records ; sauf ajout d'une vidéo sans changer la perf
    if new.ratio < ancien then new.kg := old.kg; new.reps := old.reps; new.poids_corps := old.poids_corps; new.e1rm := old.e1rm; new.ratio := old.ratio; new.fait_le := old.fait_le; return new; end if;
    -- progression trop rapide sans vidéo : plus de 25 % en moins de 7 jours
    if new.ratio > ancien * 1.25 and old.fait_le > now() - interval '7 days' and new.video is null then
      raise exception 'Progression trop rapide : ajoute une vidéo pour la valider';
    end if;
    if new.ratio > ancien then if new.video is not distinct from old.video then new.video := null; end if; new.fait_le := now(); end if; -- la vidéo valait pour l'ancien record
  else
    new.fait_le := now();
  end if;
  return new;
end $$;
drop trigger if exists perfs_controle on public.perfs;
create trigger perfs_controle before insert or update on public.perfs for each row execute function public.perfs_controle();

-- 4. Signalements : 3 signalements = retiré du classement en attendant vérification -----------
create table if not exists public.signalements (
  par uuid not null references auth.users(id) on delete cascade default auth.uid(),
  cible uuid not null references auth.users(id) on delete cascade,
  motif text not null default '' check (char_length(motif) <= 200),
  le timestamptz not null default now(),
  primary key (par, cible),
  check (par <> cible)
);
alter table public.signalements enable row level security;
drop policy if exists "je signale" on public.signalements;
create policy "je signale" on public.signalements for insert with check (auth.uid() = par);
drop policy if exists "mes signalements" on public.signalements;
create policy "mes signalements" on public.signalements for select using (auth.uid() = par);

-- 5. Classement : par exercice, ville et sexe. Top 10 réservé aux perfs avec vidéo --------------
create or replace function public.classement(p_exo text, p_ville text, p_sexe text, p_limite int default 50)
returns table(rang int, joueur uuid, pseudo text, niveau int, kg numeric, reps int, e1rm numeric, ratio numeric, video text, attente_video boolean)
language sql stable security definer set search_path = public as $$
  with base as (
    select f.id, f.joueur, pr.pseudo, pr.niveau, f.kg, f.reps, f.e1rm, f.ratio, f.video, f.fait_le,
           row_number() over (order by f.ratio desc, f.fait_le) brut
    from perfs f join profils pr on pr.id = f.joueur
    where f.exo = p_exo and (coalesce(p_ville, '') = '' or f.ville = lower(trim(p_ville))) and f.sexe = p_sexe
      and (select count(*) from signalements s where s.cible = f.joueur) < 3
  ), top as (
    select b.*, row_number() over (order by ratio desc, fait_le) n from base b where video is not null order by ratio desc, fait_le limit 10
  ), reste as (
    select b.*, row_number() over (order by ratio desc, fait_le) + (select count(*) from top) n from base b where b.id not in (select id from top)
  )
  select n::int, joueur, pseudo, niveau, kg, reps, e1rm, ratio, video, false from top
  union all
  select n::int, joueur, pseudo, niveau, kg, reps, e1rm, ratio, video, (video is null and brut <= 10) from reste
  order by 1 limit greatest(1, least(p_limite, 200)) $$;
grant execute on function public.classement(text, text, text, int) to anon, authenticated;

-- 6. RGPD : supprimer son compte et toutes ses données ------------------------------------------
create or replace function public.supprimer_mon_compte() returns void language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Non connecté'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.supprimer_mon_compte() from anon;
grant execute on function public.supprimer_mon_compte() to authenticated;

-- 7. Droits d'accès explicites (au cas où les tables ne seraient pas exposées automatiquement) -----
grant usage on schema public to anon, authenticated;
grant select on public.profils, public.perfs to anon, authenticated;
grant insert, update on public.profils, public.perfs to authenticated;
grant select, insert, update, delete on public.sauvegardes to authenticated;
grant select, insert on public.signalements to authenticated;
