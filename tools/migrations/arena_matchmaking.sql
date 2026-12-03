-- Arena (version test) : file d'attente des parties classées (Duel classé, 2v2).
-- Les clients passent uniquement par arena_mm_join / arena_mm_poll / arena_mm_leave (security definer).
-- La cote Elo est stockée ici (100 au départ) : le client ne peut plus envoyer sa propre cote.
create table if not exists public.arena_ratings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  elo integer not null default 100 check (elo >= 0),
  games integer not null default 0,
  wins integer not null default 0,
  streak integer not null default 0,
  best integer not null default 100,
  updated_at timestamptz not null default now()
);
alter table public.arena_ratings enable row level security;
revoke all on public.arena_ratings from anon, authenticated;

-- Chaque partie trouvée par la file est enregistrée avec ses équipes et les cotes de départ.
create table if not exists public.arena_matches (
  id uuid primary key default gen_random_uuid(),
  mode text not null,
  teams jsonb not null,
  ratings jsonb not null,
  reports jsonb not null default '{}'::jsonb,
  status text not null default 'open' check (status in ('open','done','void')),
  winner integer,
  created_at timestamptz not null default now(),
  done_at timestamptz
);
alter table public.arena_matches enable row level security;
revoke all on public.arena_matches from anon, authenticated;
create index if not exists arena_matches_open_idx on public.arena_matches (status, created_at);

-- Historique des points gagnés ou perdus : sert aux récompenses de la semaine et du mois.
create table if not exists public.arena_elo_log (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  match_id uuid not null,
  delta integer not null,
  elo_after integer not null,
  won boolean not null,
  at timestamptz not null default now()
);
alter table public.arena_elo_log enable row level security;
revoke all on public.arena_elo_log from anon, authenticated;
create index if not exists arena_elo_log_user_idx on public.arena_elo_log (user_id, at);
create index if not exists arena_elo_log_at_idx on public.arena_elo_log (at);

create or replace function public.arena_elo_of(p_user uuid) returns integer
language sql stable security definer set search_path to '' as $$
  select coalesce((select r.elo from public.arena_ratings r where r.user_id = p_user), 100)
$$;

create table if not exists public.arena_queue (
  user_id uuid primary key,
  mode text not null check (mode in ('duel','duelq','team','teamq')),
  elo integer not null,
  party uuid[] not null,
  party_elo integer not null,
  state text not null default 'waiting' check (state in ('waiting','matched')),
  match jsonb,
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);
alter table public.arena_queue enable row level security;
revoke all on public.arena_queue from anon, authenticated;
create index if not exists arena_queue_mode_idx on public.arena_queue (mode, state);

create or replace function public.arena_mm_code() returns text language plpgsql set search_path to '' as $$
declare ch text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; c text := ''; i int;
begin
  for i in 1..4 loop c := c || substr(ch, 1 + floor(random() * 32)::int, 1); end loop;
  return c;
end $$;

create or replace function public.arena_mm_poll() returns jsonb
language plpgsql security definer set search_path to '' as $$
declare who uuid := auth.uid(); r public.arena_queue; c public.arena_queue; win int; ids uuid[] := '{}';
  t0 uuid[]; t1 uuid[]; m jsonb; mid uuid; solos public.arena_queue[] := '{}'; duos public.arena_queue[] := '{}'; x public.arena_queue;
begin
  if who is null then raise exception 'not_authenticated'; end if;
  select * into r from public.arena_queue q where q.user_id = who or who = any(q.party) order by (q.user_id = who) desc limit 1;
  if not found then return jsonb_build_object('state', 'none'); end if;
  if r.state = 'matched' then return jsonb_build_object('state', 'matched', 'match', r.match); end if;
  if r.user_id <> who then return jsonb_build_object('state', 'waiting', 'window', 0); end if;
  perform pg_advisory_xact_lock(hashtext('arena_mm'));
  update public.arena_queue q set seen_at = now() where q.user_id = who;
  delete from public.arena_queue q where (q.state = 'waiting' and q.seen_at < now() - interval '25 seconds') or (q.state = 'matched' and q.seen_at < now() - interval '3 minutes');
  -- l'écart d'Elo accepté s'élargit de 10 par seconde d'attente (100 au départ, 800 au plus)
  win := least(800, 100 + 10 * extract(epoch from now() - r.created_at)::int);
  if r.mode in ('duel', 'duelq') then
    select * into c from public.arena_queue q where q.mode = r.mode and q.state = 'waiting' and q.user_id <> who
      and abs(q.elo - r.elo) <= greatest(win, least(800, 100 + 10 * extract(epoch from now() - q.created_at)::int))
      order by abs(q.elo - r.elo), q.created_at limit 1;
    if found then t0 := array[who]; t1 := array[c.user_id]; ids := array[who, c.user_id]; end if;
  else
    for x in select * from public.arena_queue q where q.mode = r.mode and q.state = 'waiting' and q.user_id <> who
        and abs(q.party_elo - r.party_elo) <= greatest(win, least(800, 100 + 10 * extract(epoch from now() - q.created_at)::int))
        order by abs(q.party_elo - r.party_elo), q.created_at limit 12 loop
      if cardinality(x.party) = 2 then duos := duos || x; else solos := solos || x; end if;
    end loop;
    if cardinality(r.party) = 2 then
      if cardinality(duos) >= 1 then t0 := r.party; t1 := duos[1].party; ids := array[who, duos[1].user_id];
      elsif cardinality(solos) >= 2 then t0 := r.party; t1 := array[solos[1].user_id, solos[2].user_id]; ids := array[who, solos[1].user_id, solos[2].user_id]; end if;
    else
      if cardinality(duos) >= 1 and cardinality(solos) >= 1 then
        t0 := array[who, solos[1].user_id]; t1 := duos[1].party; ids := array[who, solos[1].user_id, duos[1].user_id];
      elsif cardinality(solos) >= 3 then
        -- quatre joueurs seuls : le plus fort joue avec le plus faible
        select array_agg(q.user_id order by q.elo desc, q.user_id) into ids from public.arena_queue q
          where q.user_id = any(array[who, solos[1].user_id, solos[2].user_id, solos[3].user_id]);
        t0 := array[ids[1], ids[4]]; t1 := array[ids[2], ids[3]];
      end if;
    end if;
  end if;
  if cardinality(ids) = 0 or t0 is null then
    return jsonb_build_object('state', 'waiting', 'window', win);
  end if;
  insert into public.arena_matches (mode, teams, ratings)
    values (r.mode, jsonb_build_array(to_jsonb(t0), to_jsonb(t1)),
      (select jsonb_object_agg(u::text, public.arena_elo_of(u)) from unnest(t0 || t1) u))
    returning id into mid;
  m := jsonb_build_object('id', mid, 'code', public.arena_mm_code(), 'mode', r.mode, 'host', who,
    'teams', jsonb_build_array(to_jsonb(t0), to_jsonb(t1)),
    'ratings', (select jsonb_object_agg(u::text, public.arena_elo_of(u)) from unnest(t0 || t1) u),
    'at', floor(extract(epoch from now()) * 1000));
  update public.arena_queue q set state = 'matched', match = m, seen_at = now() where q.user_id = any(ids);
  return jsonb_build_object('state', 'matched', 'match', m);
end $$;

create or replace function public.arena_mm_join(p_mode text, p_elo integer, p_mate uuid default null) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare who uuid := auth.uid(); pe int; v_party uuid[];
begin
  if who is null then raise exception 'not_authenticated'; end if;
  if p_mode not in ('duel','duelq','team','teamq') then raise exception 'invalid_mode'; end if;
  if exists (select 1 from public.player_bans b where b.user_id = who) then raise exception 'unavailable'; end if;
  if p_mate is not null and (p_mode in ('duel','duelq') or p_mate = who) then raise exception 'invalid_mate'; end if;
  -- p_elo est ignoré : la cote vient du serveur. Pour un duo, on prend la moyenne des deux.
  pe := case when p_mate is null then public.arena_elo_of(who)
             else (public.arena_elo_of(who) + public.arena_elo_of(p_mate)) / 2 end;
  v_party := case when p_mate is null then array[who] else array[who, p_mate] end;
  delete from public.arena_queue q where q.user_id = any(v_party) or q.party && v_party;
  insert into public.arena_queue (user_id, mode, elo, party, party_elo) values (who, p_mode, pe, v_party, pe);
  return public.arena_mm_poll();
end $$;

create or replace function public.arena_mm_leave() returns jsonb
language plpgsql security definer set search_path to '' as $$
declare who uuid := auth.uid();
begin
  if who is null then raise exception 'not_authenticated'; end if;
  delete from public.arena_queue q where q.user_id = who and q.state = 'waiting';
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.arena_mm_code() from public, anon, authenticated;
revoke all on function public.arena_elo_of(uuid) from public, anon, authenticated;
revoke all on function public.arena_mm_poll() from public, anon;
revoke all on function public.arena_mm_join(text, integer, uuid) from public, anon;
revoke all on function public.arena_mm_leave() from public, anon;
grant execute on function public.arena_mm_poll() to authenticated;
grant execute on function public.arena_mm_join(text, integer, uuid) to authenticated;
grant execute on function public.arena_mm_leave() to authenticated;
