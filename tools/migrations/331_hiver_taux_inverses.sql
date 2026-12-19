-- 331 — Portail Hiver : taux de la mythique et de la spéciale inversés (19/12/2026).
-- Avant : mythique 0,05 % / spéciale 0,1 %  [44550,29800,18000,7000,500,50,100]
-- Après : mythique 0,1 % / spéciale 0,05 %  [44550,29800,18000,7000,500,100,50]
-- La pitié (mythique 400, spéciale cachée) ne change pas. La commune reste à 44,55 %.
do $patch$
declare d text;
begin
  d := pg_get_functiondef('public.summon_buy'::regproc);
  if position('weights := ARRAY[44550,29800,18000,7000,500,100,50];' in d) > 0 then return; end if;
  if position('weights := ARRAY[44550,29800,18000,7000,500,50,100];' in d) = 0 then
    raise exception 'summon_buy : taux Hiver introuvables';
  end if;
  d := replace(d, 'weights := ARRAY[44550,29800,18000,7000,500,50,100];', 'weights := ARRAY[44550,29800,18000,7000,500,100,50];');
  execute d;
end $patch$;
