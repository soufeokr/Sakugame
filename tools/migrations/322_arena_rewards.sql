-- 322 — Gemme bleue, grimoire rare, points Arena sur le serveur et récompenses (version test).
-- À appliquer APRÈS tools/migrations/arena_matchmaking.sql (tables arena_ratings, arena_matches, arena_elo_log).
--
-- • Gemme bleue (objet 'blue_gem') : uniquement gagnée en récompense. 1 gemme = 1 paquet de 10 cartes
--   du grimoire rare : rare 55 %, épique 25 %, légendaire 15 %, mythique 4,9 %, spéciale 0,1 %.
-- • Points Arena : chaque joueur d'une partie classée envoie le camp gagnant. La partie compte quand tous
--   les rapports reçus sont d'accord (tous les joueurs, ou au moins un après 15 minutes). Désaccord = partie annulée.
-- • Semaine (lundi 0 h, heure de Paris) : paliers selon les points gagnés en classé (gains moins pertes).
-- • Mois : classement par cote en fin de mois (5 parties classées minimum dans le mois). Top 500 récompensé.

-- ---------- Grimoire rare ----------
create or replace function public.summon_blue(p_request uuid)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare
 who uuid:=auth.uid(); old_order public.summon_orders%rowtype; gems integer; wallet bigint;
 tiers text[]:=array['rare','epic','legendary','mythic','special']; weights integer[]:=array[550,250,150,49,1];
 cards jsonb[]:=array[]::jsonb[]; k integer; i integer; v integer; tier text; x jsonb; result jsonb;
begin
 if who is null then raise exception 'not_authenticated'; end if;
 if p_request is null then raise exception 'invalid_request'; end if;
 select coins into wallet from public.player_wallets where user_id=who for update;
 if not found then raise exception 'account_missing'; end if;
 select * into old_order from public.summon_orders where user_id=who and request_id=p_request;
 if found then
  if old_order.portal<>'blue' then raise exception 'request_conflict'; end if;
  return old_order.result;
 end if;
 select quantity into gems from public.player_items where user_id=who and item='blue_gem' for update;
 if coalesce(gems,0)<1 then raise exception 'no_gem'; end if;
 for k in 1..10 loop
  v:=public.summon_uniform(1000); tier:=null;
  for i in 1..5 loop
   v:=v-weights[i];
   if v<0 then tier:=tiers[i]; exit; end if;
  end loop;
  cards:=array_append(cards,public.summon_gem_one(tier));
 end loop;
 foreach x in array cards loop
  insert into public.player_cards(user_id,card_id,level,quantity) values(who,x->>'id',0,1)
   on conflict(user_id,card_id,level) do update set quantity=public.player_cards.quantity+1;
 end loop;
 update public.player_items set quantity=quantity-1 where user_id=who and item='blue_gem';
 result:=jsonb_build_object('request_id',p_request,'portal','blue','packs',jsonb_build_array(to_jsonb(cards)),
   'coins',wallet,'blue_gems',gems-1,'free_used',0,'paid_count',0,'price',0);
 insert into public.summon_orders(user_id,request_id,portal,pack_count,result) values(who,p_request,'blue',1,result);
 return result;
end $function$;

-- ---------- Objets et pièces donnés en récompense ----------
create or replace function public.arena_give(p_user uuid, p_kind text, p_amount integer)
returns void language plpgsql security definer set search_path to '' as $$
begin
 if p_amount is null or p_amount <= 0 then return; end if;
 if p_kind = 'coins' then
  update public.player_wallets set coins = coins + p_amount where user_id = p_user;
  if not found then raise exception 'account_missing'; end if;
 elsif p_kind in ('blue_gem','summon_gem') then
  insert into public.player_items(user_id, item, quantity) values (p_user, p_kind, p_amount)
   on conflict (user_id, item) do update set quantity = public.player_items.quantity + p_amount;
 else raise exception 'invalid_reward'; end if;
end $$;

-- ---------- Fin de partie et calcul des points ----------
-- Même formule que la version test d'Arena (b350) : chacun utilise le multiplicateur de son rang.
-- Victoire : moyenne d'une formule linéaire mult × (25 + écart) et d'une courbe Elo 50 × mult × (1 − chance prévue),
-- entre 10 et 250, + bonus de série dès la 3e victoire d'affilée (+5 par victoire de plus, max +25). Égalité : 0.
create or replace function public.arena_tier(p_elo integer) returns integer
language sql immutable set search_path to '' as $$
 select case when p_elo >= 1800 then 6 when p_elo >= 1500 then 5 when p_elo >= 1200 then 4 when p_elo >= 900 then 3
             when p_elo >= 600 then 2 when p_elo >= 300 then 1 else 0 end
$$;

create or replace function public.arena_curve(p_mult numeric, p_gap numeric) returns integer
language sql immutable set search_path to '' as $$
 select greatest(10, least(250, round((greatest(10, least(250, p_mult * (25 + p_gap)))
   + 50 * p_mult * (1 - 1 / (1 + power(10, p_gap / 400.0)))) / 2)))::int
$$;

create or replace function public.arena_points(p_me integer, p_opp integer, p_score numeric, p_streak integer) returns integer
language plpgsql immutable set search_path to '' as $$
declare t integer := public.arena_tier(p_me); g numeric[] := array[1,0.9,0.8,0.75,0.7,0.6,0.5]; l numeric[] := array[0.25,0.35,0.45,0.55,0.6,0.6,0.5];
  n integer := coalesce(p_streak, 0) + 1;
begin
 if p_score = 1 then
  return least(250, public.arena_curve(g[t + 1], p_opp - p_me) + case when n >= 3 then least(25, 5 * (n - 2)) else 0 end);
 elsif p_score = 0 then
  return -public.arena_curve(l[t + 1], p_me - p_opp);
 end if;
 return 0;
end $$;

create or replace function public.arena_finalize(p_match uuid)
returns void language plpgsql security definer set search_path to '' as $$
declare m public.arena_matches; w integer; n_rep integer; n_all integer; side integer; u uuid;
  my_elo integer; opp integer; d integer; sc numeric; cur public.arena_ratings;
begin
 select * into m from public.arena_matches where id = p_match for update;
 if not found or m.status <> 'open' then return; end if;
 select count(*), count(distinct value::int), min(value::int) into n_rep, n_all, w from jsonb_each_text(m.reports);
 if n_rep = 0 then
  if m.created_at < now() - interval '2 hours' then update public.arena_matches set status='void', done_at=now() where id=p_match; end if;
  return;
 end if;
 if n_all > 1 then update public.arena_matches set status='void', done_at=now() where id=p_match; return; end if;
 if n_rep < jsonb_array_length(m.teams->0) + jsonb_array_length(m.teams->1) and m.created_at > now() - interval '15 minutes' then return; end if;
 for side in 0..1 loop
  select round(avg((m.ratings->>x)::numeric))::int into opp from jsonb_array_elements_text(m.teams->(1-side)) x;
  for u in select x::uuid from jsonb_array_elements_text(m.teams->side) x loop
   insert into public.arena_ratings(user_id) values (u) on conflict (user_id) do nothing;
   select * into cur from public.arena_ratings where user_id = u for update;
   my_elo := coalesce((m.ratings->>u::text)::int, cur.elo);
   sc := case when w = -1 then 0.5 when side = w then 1 else 0 end;
   d := public.arena_points(my_elo, coalesce(opp, 100), sc, cur.streak);
   d := greatest(d, -cur.elo);
   update public.arena_ratings set elo = elo + d, games = games + 1, wins = wins + (case when sc = 1 then 1 else 0 end),
     streak = case when sc = 1 then streak + 1 else 0 end, best = greatest(best, elo + d), updated_at = now() where user_id = u;
   insert into public.arena_elo_log(user_id, match_id, delta, elo_after, won)
    values (u, p_match, d, cur.elo + d, sc = 1);
  end loop;
 end loop;
 update public.arena_matches set status='done', winner=w, done_at=now() where id=p_match;
end $$;

-- Un joueur de la partie envoie le camp gagnant (0 ou 1, dans l'ordre de match.teams ; -1 = égalité).
create or replace function public.arena_report(p_match uuid, p_winner integer)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare who uuid := auth.uid(); m public.arena_matches; r public.arena_ratings;
begin
 if who is null then raise exception 'not_authenticated'; end if;
 if p_winner not in (-1, 0, 1) then raise exception 'invalid_winner'; end if;
 select * into m from public.arena_matches where id = p_match for update;
 if not found then raise exception 'unknown_match'; end if;
 if not ((m.teams->0) ? who::text or (m.teams->1) ? who::text) then raise exception 'not_in_match'; end if;
 if m.status = 'open' and not m.reports ? who::text then
  update public.arena_matches set reports = reports || jsonb_build_object(who::text, p_winner) where id = p_match;
 end if;
 perform public.arena_finalize(p_match);
 select * into m from public.arena_matches where id = p_match;
 select * into r from public.arena_ratings where user_id = who;
 return jsonb_build_object('status', m.status, 'elo', coalesce(r.elo, 100), 'games', coalesce(r.games, 0),
   'best', coalesce(r.best, 100), 'streak', coalesce(r.streak, 0),
   'delta', (select l.delta from public.arena_elo_log l where l.user_id = who and l.match_id = p_match));
end $$;

-- Parties laissées ouvertes (un joueur n'a jamais répondu) : réglées au passage.
create or replace function public.arena_finalize_due()
returns void language plpgsql security definer set search_path to '' as $$
declare x uuid;
begin
 for x in select id from public.arena_matches where status = 'open' and created_at < now() - interval '15 minutes' limit 50 loop
  perform public.arena_finalize(x);
 end loop;
end $$;

-- ---------- Récompenses ----------
create table if not exists public.arena_claims (
  user_id uuid not null references auth.users(id) on delete cascade,
  period text not null,
  tier integer not null,
  at timestamptz not null default now(),
  primary key (user_id, period, tier)
);
alter table public.arena_claims enable row level security;
revoke all on public.arena_claims from anon, authenticated;

-- Classement figé de chaque mois terminé (calculé une seule fois, au premier passage après la fin du mois).
create table if not exists public.arena_month_ranks (
  month date not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  rank integer not null,
  elo integer not null,
  primary key (month, user_id)
);
alter table public.arena_month_ranks enable row level security;
revoke all on public.arena_month_ranks from anon, authenticated;

-- Paliers de la semaine : points gagnés en classé (gains moins pertes). Le dernier est volontairement dur :
-- +500 en une semaine, c'est par exemple 30 victoires pour 10 défaites au rang Or, contre des joueurs de son niveau.
create or replace function public.arena_week_tiers()
returns jsonb language sql immutable set search_path to '' as $$
 select '[{"need":30,"kind":"coins","amount":150},{"need":100,"kind":"coins","amount":400},{"need":200,"kind":"coins","amount":800},{"need":350,"kind":"coins","amount":1500},{"need":500,"kind":"blue_gem","amount":1}]'::jsonb
$$;

-- Récompense du mois selon la place.
create or replace function public.arena_month_reward(p_rank integer)
returns jsonb language sql immutable set search_path to '' as $$
 select case
  when p_rank between 1 and 10 then '{"kind":"summon_gem","amount":1}'::jsonb
  when p_rank between 11 and 100 then '{"kind":"blue_gem","amount":1}'::jsonb
  when p_rank between 101 and 200 then '{"kind":"coins","amount":5000}'::jsonb
  when p_rank between 201 and 350 then '{"kind":"coins","amount":3000}'::jsonb
  when p_rank between 351 and 500 then '{"kind":"coins","amount":1500}'::jsonb
  else null end
$$;

create or replace function public.arena_week_start(p_at timestamptz default now())
returns timestamptz language sql stable set search_path to '' as $$
 select (date_trunc('week', p_at at time zone 'Europe/Paris')) at time zone 'Europe/Paris'
$$;

create or replace function public.arena_month_start(p_at timestamptz default now())
returns timestamptz language sql stable set search_path to '' as $$
 select (date_trunc('month', p_at at time zone 'Europe/Paris')) at time zone 'Europe/Paris'
$$;

-- Classement d'un mois : dernière cote du mois, 5 parties classées minimum dans le mois, joueurs bannis exclus.
create or replace function public.arena_month_table(p_from timestamptz, p_to timestamptz)
returns table(user_id uuid, elo integer, rank integer) language sql stable security definer set search_path to '' as $$
 with g as (
   select l.user_id, count(*) n, (array_agg(l.elo_after order by l.at desc, l.id desc))[1] last_elo, max(l.at) last_at
     from public.arena_elo_log l where l.at >= p_from and l.at < p_to group by l.user_id)
 select g.user_id, g.last_elo, (row_number() over (order by g.last_elo desc, g.last_at asc))::int
   from g where g.n >= 5 and not exists (select 1 from public.player_bans b where b.user_id = g.user_id)
$$;

create or replace function public.arena_freeze_month(p_month timestamptz)
returns void language plpgsql security definer set search_path to '' as $$
declare d date := (p_month at time zone 'Europe/Paris')::date;
begin
 if p_month >= public.arena_month_start() then return; end if;
 if exists (select 1 from public.arena_month_ranks where month = d) then return; end if;
 perform pg_advisory_xact_lock(hashtext('arena_month_' || d));
 if exists (select 1 from public.arena_month_ranks where month = d) then return; end if;
 insert into public.arena_month_ranks(month, user_id, rank, elo)
  select d, t.user_id, t.rank, t.elo from public.arena_month_table(p_month, p_month + interval '1 month') t where t.rank <= 500;
end $$;

-- Tout ce qu'affiche le panneau Récompenses d'Arena.
create or replace function public.arena_rewards_status()
returns jsonb language plpgsql security definer set search_path to '' as $$
declare who uuid := auth.uid(); r public.arena_ratings; ws timestamptz := public.arena_week_start(); ms timestamptz := public.arena_month_start();
  pm timestamptz := public.arena_month_start(public.arena_month_start() - interval '1 day'); gain integer; mine jsonb; last jsonb; top jsonb; pr record;
begin
 if who is null then raise exception 'not_authenticated'; end if;
 perform public.arena_finalize_due();
 perform public.arena_freeze_month(pm);
 select * into r from public.arena_ratings where user_id = who;
 select coalesce(sum(delta), 0) into gain from public.arena_elo_log where user_id = who and at >= ws;
 select jsonb_build_object('rank', t.rank, 'elo', t.elo) into mine from public.arena_month_table(ms, ms + interval '1 month') t where t.user_id = who;
 select coalesce(jsonb_agg(jsonb_build_object('rank', t.rank, 'name', p.display_name, 'avatar', public.player_avatar(t.user_id), 'elo', t.elo, 'me', t.user_id = who) order by t.rank), '[]'::jsonb)
   into top from public.arena_month_table(ms, ms + interval '1 month') t join public.player_public_profiles p on p.user_id = t.user_id where t.rank <= 10;
 select mr.rank, mr.elo into pr from public.arena_month_ranks mr where mr.month = (pm at time zone 'Europe/Paris')::date and mr.user_id = who;
 if found then
  last := jsonb_build_object('rank', pr.rank, 'elo', pr.elo, 'reward', public.arena_month_reward(pr.rank),
    'claimed', exists (select 1 from public.arena_claims c where c.user_id = who and c.period = 'm' || to_char(pm at time zone 'Europe/Paris', 'YYYY-MM')));
 end if;
 return jsonb_build_object(
  'elo', coalesce(r.elo, 100), 'games', coalesce(r.games, 0), 'wins', coalesce(r.wins, 0), 'best', coalesce(r.best, 100), 'streak', coalesce(r.streak, 0),
  'week', jsonb_build_object('gain', gain, 'ends', floor(extract(epoch from ws + interval '7 days') * 1000),
    'tiers', public.arena_week_tiers(),
    'claimed', coalesce((select jsonb_agg(c.tier order by c.tier) from public.arena_claims c where c.user_id = who and c.period = 'w' || to_char(ws at time zone 'Europe/Paris', 'YYYY-MM-DD')), '[]'::jsonb)),
  'month', jsonb_build_object('ends', floor(extract(epoch from ms + interval '1 month') * 1000), 'mine', mine, 'top', top,
    'played', (select count(*) from public.arena_elo_log l where l.user_id = who and l.at >= ms)),
  'last_month', last,
  'items', (select coalesce(jsonb_object_agg(i.item, i.quantity), '{}'::jsonb) from public.player_items i where i.user_id = who and i.item in ('blue_gem','summon_gem')));
end $$;

-- Réclamer un palier de la semaine en cours (index 0 à 4), s'il est atteint.
create or replace function public.arena_claim_week(p_tier integer)
returns jsonb language plpgsql security definer set search_path to '' as $$
declare who uuid := auth.uid(); ws timestamptz := public.arena_week_start(); t jsonb; gain integer; per text;
begin
 if who is null then raise exception 'not_authenticated'; end if;
 t := public.arena_week_tiers()->p_tier;
 if t is null then raise exception 'invalid_tier'; end if;
 select coalesce(sum(delta), 0) into gain from public.arena_elo_log where user_id = who and at >= ws;
 if gain < (t->>'need')::int then raise exception 'not_reached'; end if;
 per := 'w' || to_char(ws at time zone 'Europe/Paris', 'YYYY-MM-DD');
 insert into public.arena_claims(user_id, period, tier) values (who, per, p_tier) on conflict do nothing;
 if not found then raise exception 'already_claimed'; end if;
 perform public.arena_give(who, t->>'kind', (t->>'amount')::int);
 return public.arena_rewards_status();
end $$;

-- Réclamer la récompense du mois précédent.
create or replace function public.arena_claim_month()
returns jsonb language plpgsql security definer set search_path to '' as $$
declare who uuid := auth.uid(); pm timestamptz := public.arena_month_start(public.arena_month_start() - interval '1 day'); rk integer; rw jsonb;
begin
 if who is null then raise exception 'not_authenticated'; end if;
 perform public.arena_freeze_month(pm);
 select mr.rank into rk from public.arena_month_ranks mr where mr.month = (pm at time zone 'Europe/Paris')::date and mr.user_id = who;
 rw := public.arena_month_reward(rk);
 if rw is null then raise exception 'not_ranked'; end if;
 insert into public.arena_claims(user_id, period, tier) values (who, 'm' || to_char(pm at time zone 'Europe/Paris', 'YYYY-MM'), 0) on conflict do nothing;
 if not found then raise exception 'already_claimed'; end if;
 perform public.arena_give(who, rw->>'kind', (rw->>'amount')::int);
 return public.arena_rewards_status();
end $$;

revoke all on function public.arena_give(uuid, text, integer), public.arena_finalize(uuid), public.arena_points(integer, integer, numeric, integer),
  public.arena_curve(numeric, numeric), public.arena_tier(integer), public.arena_finalize_due(),
  public.arena_month_table(timestamptz, timestamptz), public.arena_freeze_month(timestamptz) from public, anon, authenticated;
revoke all on function public.summon_blue(uuid), public.arena_report(uuid, integer), public.arena_rewards_status(),
  public.arena_claim_week(integer), public.arena_claim_month() from public, anon;
grant execute on function public.summon_blue(uuid), public.arena_report(uuid, integer), public.arena_rewards_status(),
  public.arena_claim_week(integer), public.arena_claim_month() to authenticated;
