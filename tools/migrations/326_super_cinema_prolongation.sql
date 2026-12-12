-- 326 — Super Cinéma prolongé de 7 jours : fin du portail le 21/12/2026 à 23:59:59 (heure de Paris).
-- Seul le portail 'cinema' est concerné ; The Strongest (14/12) et Retro (21/12) ne changent pas.
-- Les taux (spéciale 0,05 %) et les 10 cartes Hoshi restent identiques.
update public.portal_schedule
   set ends_at = timestamp '2026-12-21 23:59:59' at time zone 'Europe/Paris'
 where portal = 'cinema';
