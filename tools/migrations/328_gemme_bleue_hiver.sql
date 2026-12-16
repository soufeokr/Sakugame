-- 328 — Dédommagement du retard du portail Hiver : 1 gemme bleue (grimoire rare) pour chaque joueur existant.
-- Appliquée une seule fois, le 16/12/2026. Les joueurs qui s'inscrivent ensuite ne la reçoivent pas.
insert into public.player_items(user_id, item, quantity)
select w.user_id, 'blue_gem', 1 from public.player_wallets w
on conflict (user_id, item) do update set quantity = public.player_items.quantity + 1;
