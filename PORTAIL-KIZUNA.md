# Portails Kizuna et Underground

Relève automatique le 28/12/2026 à 00:00 (Paris), à la fermeture de Retro et Super Cinéma.

- **Emplacements** : Kizuna prend l'emplacement 2 (Retro), Underground l'emplacement 3 (Cinéma). `portal-swap.js` décide au chargement (`window.SAKU_SWAP`) ; une page restée ouverte se recharge une fois.
- **Aperçu avant l'heure** : `?apercu=kizuna` (le serveur refuse les achats).
- **Kizuna** (clé `kizuna`) : 1 189 cartes = 22 spéciales `#S-078` à `#S-099` (`kizuna-data.js`, images `kizuna/`) + 1 167 classiques (`kizuna-selection.js`). 300 pièces, mythique 0,1 %, spéciale 0,01 % (0,05 % pendant les premières minutes, changé le 28/12/2026), fermeture le 26/01/2027 à 23:59:59 (`portal_schedule`).
- **Underground** (clé `underground`) : 1 903 cartes, 200 pièces, taux de Basic, fermeture le 10/02/2027 à 23:59:59. Voir PORTAIL-UNDERGROUND.md.
- **Grimoires** : le catalogue serveur est commun, donc les spéciales Kizuna y entrent à l'ouverture. Les cartes de Retro, Cinéma (Hoshi) et The Strongest y restent.
- **Serveur** : `tools/migrations/334_kizuna_underground.sql` (cartes en attente dans `summon_catalog_next`, `kizuna_open()` lancée par la tâche cron `kizuna-open`).
- **Arena** : 15 cartes Kizuna (personnage déjà présent dans Arena), deux capacités de niveau Spéciale chacune (`arena/cards.js`, `arena/signatures.js`, images `kizuna/arena/` : `.webp` = cadre et photo, `.jpg` = portrait). Sans version Arena : Akane Kurokawa, Itsuki Nakano, Kaiji Itou, Kotomi Ichinose, Ryou Yamada, Tsukasa Yuzaki, Yuki Yoshikawa.
- **Fenêtre d'ouverture** : `kizuna-notice.js`, une fois par appareil.
- **Remettre Retro ou Cinéma** : leurs données et leur catalogue sont intacts ; changer les emplacements dans `portal-swap.js` et les tableaux `window.SAKU_SWAP ? … : …`, puis repousser la date dans `portal_schedule`.
