# Arena : traductions

- Les textes s'écrivent en français dans le code : `$v('…')` dans `ui.js`, `$t('…')` dans `engine.js` et `apply.js`.
- Ajouter la même phrase, à l'espace près, dans `i18n-en.js` et `i18n-es.js`.
- Nouvelle technique dans `signatures.js` : ajouter son nom dans ces deux fichiers s'il est en français.
- `node tools/test_arena_i18n.js` signale tout oubli. Un texte oublié s'affiche en français.
- `$t` ne traduit pas tout de suite : en ligne, l'état de la partie est partagé et chaque joueur le lit dans sa langue (voir `i18n.js`).
