-- 329 — Vue d'administration : colonne « derniere_activite » (en plus de derniere_connexion).
-- derniere_connexion (auth.users.last_sign_in_at) ne change qu'à la création d'une session : un joueur resté connecté
-- peut jouer tous les jours sans qu'elle bouge. derniere_activite prend la date la plus récente parmi :
-- connexion, dernière partie / manche (player_progress), ouverture de booster, amélioration de carte,
-- revente, annonce au marché (vendeur) et échange proposé.
create or replace view public.admin_discord_accounts with (security_invoker = true) as
select u.id as user_id,
       u.raw_user_meta_data->>'full_name' as discord_pseudo,
       u.raw_user_meta_data->'custom_claims'->>'global_name' as discord_nom_affiche,
       u.raw_user_meta_data->>'provider_id' as discord_id,
       p.display_name as pseudo_sakugame,
       u.created_at as inscrit_le,
       u.last_sign_in_at as derniere_connexion,
       (b.user_id is not null) as banni,
       greatest(
         u.last_sign_in_at,
         (select max(greatest(g.last_game_at, g.last_round_at)) from public.player_progress g where g.user_id = u.id),
         (select max(o.created_at) from public.summon_orders o where o.user_id = u.id),
         (select max(c.created_at) from public.card_upgrades c where c.user_id = u.id),
         (select max(r.created_at) from public.buyback_orders r where r.user_id = u.id),
         (select max(m.created_at) from public.market_listings m where m.seller = u.id),
         (select max(t.created_at) from public.trades t where t.from_user = u.id)
       ) as derniere_activite
  from auth.users u
  left join public.player_public_profiles p on p.user_id = u.id
  left join public.player_bans b on b.user_id = u.id
 order by u.created_at;
revoke all on public.admin_discord_accounts from public, anon, authenticated;
