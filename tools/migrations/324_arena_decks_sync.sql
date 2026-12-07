-- 324 — Synchronisation des decks Arena entre appareils (PC, téléphone).
-- Un seul enregistrement par joueur : data = { classic|quick|team|teamq: { ts, active, decks:[{name, cards:[clé,…]}, …] } }.
-- ts = date (ms) de la dernière modification faite par le joueur : le plus récent gagne, format par format.
-- Pas de lecture/écriture directe : tout passe par arena_decks_sync (joueur connecté uniquement).
create table if not exists public.arena_decks (
  user_id uuid primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.arena_decks enable row level security;
revoke all on public.arena_decks from anon, authenticated;

create or replace function public.arena_decks_sync(p_data jsonb)
returns jsonb language plpgsql security definer set search_path to '' as $function$
declare
  who uuid := auth.uid();
  cur jsonb; merged jsonb; f text; n int; incoming jsonb; clean jsonb; d jsonb; c jsonb;
  decks jsonb; cards jsonb; k int; ts bigint; cur_ts bigint; act int; maxn int;
  now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if who is null then raise exception 'not_authenticated'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'object' or octet_length(p_data::text) > 40000 then raise exception 'invalid_data'; end if;
  insert into public.arena_decks(user_id) values (who) on conflict do nothing;
  select data into cur from public.arena_decks where user_id = who for update;
  merged := coalesce(cur, '{}'::jsonb);
  foreach f in array array['classic','quick','team','teamq'] loop
    maxn := case f when 'classic' then 20 when 'quick' then 14 when 'team' then 10 else 7 end;
    incoming := p_data -> f;
    continue when incoming is null or jsonb_typeof(incoming) <> 'object' or jsonb_typeof(incoming -> 'decks') <> 'array';
    begin ts := (incoming ->> 'ts')::bigint; exception when others then ts := 0; end;
    ts := least(greatest(coalesce(ts, 0), 0), now_ms + 86400000);
    continue when ts < 1;
    cur_ts := coalesce(((merged -> f) ->> 'ts')::bigint, 0);
    continue when ts <= cur_ts;
    decks := '[]'::jsonb; k := 0;
    for d in select * from jsonb_array_elements(incoming -> 'decks') loop
      exit when k >= 3;
      cards := '[]'::jsonb; n := 0;
      if jsonb_typeof(d -> 'cards') = 'array' then
        for c in select * from jsonb_array_elements(d -> 'cards') loop
          exit when n >= maxn;
          if jsonb_typeof(c) = 'string' and length(c #>> '{}') between 1 and 160 then cards := cards || c; n := n + 1; end if;
        end loop;
      end if;
      decks := decks || jsonb_build_array(jsonb_build_object('name', left(coalesce(d ->> 'name', ''), 24), 'cards', cards));
      k := k + 1;
    end loop;
    begin act := (incoming ->> 'active')::int; exception when others then act := 0; end;
    if act is null or act < 0 or act > 2 then act := 0; end if;
    clean := jsonb_build_object('ts', ts, 'active', act, 'decks', decks);
    merged := jsonb_set(merged, array[f], clean, true);
  end loop;
  update public.arena_decks set data = merged, updated_at = now() where user_id = who;
  return merged;
end $function$;

revoke all on function public.arena_decks_sync(jsonb) from public, anon;
grant execute on function public.arena_decks_sync(jsonb) to authenticated;
