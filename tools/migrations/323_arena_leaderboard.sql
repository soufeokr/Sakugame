-- 323 — Classement Arena : leaderboard général et classement de la ligue du joueur.
-- À appliquer APRÈS 322_arena_rewards.sql (arena_ratings, arena_tier) et 313 (player_avatar).
-- 'global' : top 50 de tous les joueurs ayant joué au moins une partie classée, par Elo.
-- 'league' : top 50 des joueurs du même rang (Bronze à Légende) que le joueur connecté.
-- Comptes bannis exclus. Renvoie aussi la place du joueur connecté.
create or replace function public.leaderboard_arena(p_kind text)
returns jsonb language plpgsql stable security definer set search_path to '' as $function$
declare who uuid := auth.uid(); top jsonb; me jsonb; my_tier integer := null;
begin
 if p_kind is null or p_kind not in ('global','league') then raise exception 'invalid_kind'; end if;
 if p_kind = 'league' and who is not null then
   my_tier := public.arena_tier(coalesce((select r.elo from public.arena_ratings r where r.user_id = who), 100));
 end if;
 with base as (
   select r.user_id, p.display_name name, r.elo, r.games, r.wins, public.arena_tier(r.elo) tier
     from public.arena_ratings r join public.player_public_profiles p on p.user_id = r.user_id
    where r.games > 0 and not exists (select 1 from public.player_bans b where b.user_id = r.user_id)),
 pool as (select * from base where p_kind = 'global' or tier = my_tier),
 ranked as (
   select pool.*, rank() over (order by elo desc) pos,
          row_number() over (order by elo desc, wins desc, games asc, name) ord
     from pool)
 select coalesce((select jsonb_agg(jsonb_build_object('rank',pos,'id',user_id,'name',name,'avatar',public.player_avatar(user_id),
          'value',elo,'games',games,'tier',tier,'me',user_id = who) order by ord) from ranked where ord <= 50), '[]'::jsonb),
        (select jsonb_build_object('rank',pos,'value',elo,'games',games,'tier',tier) from ranked where user_id = who)
   into top, me;
 return jsonb_build_object('kind',p_kind,'tier',my_tier,'top',top,'me',me);
end $function$;

revoke all on function public.leaderboard_arena(text) from public;
grant execute on function public.leaderboard_arena(text) to anon, authenticated;
