-- 336 — Relève avancée d'un jour : 28/12/2026 à 00:00 (Paris). Kizuna jusqu'au 26/01/2027, Underground jusqu'au 10/02/2027.
update public.portal_schedule set ends_at='2026-12-27 22:59:59+00' where portal in ('retro','cinema');
update public.portal_schedule set ends_at='2027-01-26 22:59:59+00' where portal='kizuna';
update public.portal_schedule set ends_at='2027-02-10 22:59:59+00' where portal='underground';
-- kizuna_open() : même fonction que 334, avec p_start par défaut à '2026-12-27 23:00:00+00'.
