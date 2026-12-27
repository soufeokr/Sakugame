-- 337 — Kizuna : spéciale à 0,01 % par carte (au lieu de 0,05 %), différence rendue à la commune ; mythique inchangée (0,1 %).
do $p$
declare d text := pg_get_functiondef('public.summon_buy'::regproc); a text := 'IF p_portal IN (''winter'',''kizuna'') THEN';
begin
  if position(a in d)=0 then raise exception 'texte introuvable'; end if;
  d := replace(d, a, 'IF p_portal = ''kizuna'' THEN
        weights := ARRAY[44590,29800,18000,7000,500,100,10];
    END IF;

    IF p_portal = ''winter'' THEN');
  execute d;
end $p$;
