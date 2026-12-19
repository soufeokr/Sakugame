# Portail Hiver (édition Hyōka)

Ouvert le 16/12/2026 pour 30 jours (fin le 15/01/2027 à 23:59:59, heure de Paris). Clé interne : `winter`.

- **Emplacement** : l'index 1 des portails (anciennement The Strongest). Toutes les listes indexées (`portal-summon.js`, `portal-info.js`, `portal-timer.js`, `portal-rates.js`, `portal-grimoire.js`) y mettent Hiver.
- **Pas de distributeur** : seul le grimoire (thème `hyoka`, `hyoka-grimoire.css`) est affiché. Le booster `summon-machines/pack-winter.png` ne sert que de visuel dans la fiche d'information du portail.
- **Cartes** : 23 spéciales Hyōka `#S-055` à `#S-077` (`hyoka-data.js`, images dans `hyoka/*.webp`), plus toutes les cartes des animés de ces personnages (même rareté que dans Basic). Mythique à 0,1 % et spéciale à 0,05 % par carte (`[44550,29800,18000,7000,500,100,50]`, taux inversés le 19/12/2026 ; au lancement : mythique 0,05 %, spéciale 0,1 %).
- **Grimoires** : le catalogue serveur est commun, donc les cartes Hyōka sont aussi dans le grimoire spécial et le grimoire rare. Les spéciales The Strongest y restent aussi (la fiche d'information utilise `pool(6)` pour les lister).
- **Arena** : 16 cartes Hyōka (celles dont le personnage existe déjà dans Arena), avec deux capacités de niveau Spéciale chacune (`arena/signatures.js`, `arena/cards.js`). Kyouko Hori, Kurisu, Kayo, Yui, Koyuki, Ruby et Kaoruko Waguri n'ont pas de version Arena.
- **Serveur** : migrations `327_portail_hiver.sql` (catalogue, fin du portail, taux dans `summon_buy`) et `328_gemme_bleue_hiver.sql` (1 gemme bleue offerte à chaque joueur existant).

## Remettre The Strongest plus tard

The Strongest n'est pas supprimé : seules les entrées d'affichage de l'emplacement 1 ont changé.

1. `index.html` : onglet, diapositive, légende et fond de l'emplacement 1 (`winter` → `strongest`, `bg-winter` → `bg-strongest`).
2. `portal-summon.js`, `portal-info.js` (`keys`, `names`, `desc`), `portal-timer.js` (`KEYS`), `portal-grimoire.js` (`THEMES[1]` → `'strongest'`) : remettre la clé `strongest`.
3. `portal-rates.js` : l'index 1 reprend le tableau `special` ; `portal-info.js` `pool(1)` : repasser sur `CARD_STRONGEST` / édition `strongest` (voir `pool(6)`).
4. Serveur : le portail `strongest` existe encore (catalogue, `summon_buy`). Mettre une nouvelle date de fin dans `portal_schedule`.
5. Le portail Hiver peut rester ouvert à côté : ajouter un septième emplacement ou le retirer de la même façon.
