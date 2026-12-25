-- 333 — Cadeau de Noël 2026 : 1 gemme violette (grimoire spécial) pour chaque joueur inscrit et non banni, avec une notification.
-- Appliquée une seule fois : ceux qui ont déjà la notification noel2026 ne reçoivent rien de plus.
with cible as (
  select a.user_id from public.player_accounts a
  where not exists (select 1 from public.player_bans b where b.user_id = a.user_id)
    and not exists (select 1 from public.notifications n where n.user_id = a.user_id and n.kind = 'gift' and n.data->>'event' = 'noel2026')
), gemme as (
  insert into public.player_items(user_id, item, quantity) select user_id, 'summon_gem', 1 from cible
  on conflict (user_id, item) do update set quantity = public.player_items.quantity + 1 returning user_id
)
insert into public.notifications(user_id, kind, actor, data)
select user_id, 'gift', null, '{"event":"noel2026","item":"summon_gem","quantity":1}'::jsonb from gemme;
