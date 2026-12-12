-- 325 — « Super Cinéma » : à la fin du portail Cinéma (07/12/2026, 23:59:59 heure de Paris),
-- il devient Super Cinéma pour 7 jours de plus.
--   • fin du portail : 14/12/2026 23:59:59 (heure de Paris), prolongée au 21/12 par la migration 326 ; la clé interne reste 'cinema'
--   • à partir du 08/12/2026 00:00 (Paris) : taux de la spéciale 0,010 % -> 0,050 % par carte
--       [44640,29800,18000,7000,500,50,10] -> [44600,29800,18000,7000,500,50,50]  (total 100000)
--     (la différence est prise sur la rareté commune, comme pour la migration 320)
--   • à la même heure : les 10 nouvelles cartes Hoshi (#S-045 à #S-054) entrent dans le catalogue
--     du portail (rareté spéciale). Un job pg_cron (chaque minute) les ajoute puis se supprime.
--     Elles apparaissent donc aussi dans le grimoire spécial/rare (summon_gem_one lit le catalogue).

update public.portal_schedule
   set ends_at = timestamp '2026-12-14 23:59:59' at time zone 'Europe/Paris'
 where portal = 'cinema';

-- Taux : tableau propre au Super Cinéma, choisi selon l'heure du serveur.
do $patch$
declare d text;
begin
  d := pg_get_functiondef('public.summon_buy'::regproc);
  if position('super_cinema' in d) > 0 then return; end if;   -- déjà appliquée
  if position('    SELECT coins INTO wallet FROM public.player_wallets WHERE user_id=who FOR UPDATE;' in d) = 0 then
    raise exception 'summon_buy : point d''insertion introuvable';
  end if;
  d := replace(d, '    SELECT coins INTO wallet FROM public.player_wallets WHERE user_id=who FOR UPDATE;',
'    -- super_cinema : à partir du 08/12/2026 00:00 (Paris), spéciale 0,05 % (commune -0,04 %)
    IF p_portal = ''cinema'' AND now() >= timestamptz ''2026-12-07 23:00:00+00'' THEN
        weights := ARRAY[44600,29800,18000,7000,500,50,50];
    END IF;

    SELECT coins INTO wallet FROM public.player_wallets WHERE user_id=who FOR UPDATE;');
  execute d;
end $patch$;

-- Nouvelles cartes du catalogue (ajoutées à l'heure dite, une seule fois).
create or replace function public.super_cinema_open(p_start timestamptz default timestamptz '2026-12-07 23:00:00+00')
returns integer language plpgsql security definer set search_path to '' as $$
declare n integer;
begin
  if now() < p_start then return -1; end if;
  insert into public.summon_catalog(portal, rarity, card_id)
  select 'cinema', 'special', v.id
    from (values ('hoshi_akaza'),('hoshi_fujino'),('hoshi_hobie_brown'),('hoshi_kaoru_touno'),('hoshi_mai_sakurajima'),
                 ('hoshi_maomao'),('hoshi_mima_kirigoe'),('hoshi_nagi_seishiro'),('hoshi_rei_ayanami'),('hoshi_ryusui_nanami')) v(id)
   where not exists (select 1 from public.summon_catalog c where c.portal='cinema' and c.rarity='special' and c.card_id=v.id);
  get diagnostics n = row_count;
  begin perform cron.unschedule('super-cinema-open'); exception when others then null; end;
  return n;
end $$;
revoke all on function public.super_cinema_open(timestamptz) from public, anon, authenticated;

do $$
begin
  if not exists (select 1 from cron.job where jobname = 'super-cinema-open')
     and not exists (select 1 from public.summon_catalog where card_id = 'hoshi_akaza') then
    perform cron.schedule('super-cinema-open', '* * * * *', 'select public.super_cinema_open()');
  end if;
end $$;
