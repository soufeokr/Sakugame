-- 330 — Retro et Super Cinéma prolongés de 7 jours : fin des deux portails le 28/12/2026 à 23:59:59 (heure de Paris).
-- The Strongest (14/12) et Hiver (15/01/2027) ne changent pas. Taux et cartes inchangés.
update public.portal_schedule
   set ends_at = timestamp '2026-12-28 23:59:59' at time zone 'Europe/Paris'
 where portal in ('retro','cinema');
