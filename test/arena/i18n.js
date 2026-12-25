/* Sakugame Arena — langues (français d'origine, anglais, espagnol).
   • Les textes sont écrits en français dans le code et passent par $v() (interface) ou $t() (moteur).
   • i18n-en.js et i18n-es.js contiennent les traductions : texte français exact → texte traduit.
     Un texte absent s'affiche en français.
   • $t() entoure le texte de deux caractères invisibles au lieu de le traduire : l'état d'une partie en ligne est
     partagé entre deux joueurs, et chacun doit lire le journal et les capacités dans sa propre langue.
     La traduction se fait à l'affichage (resolve). */
(function (global) {
  'use strict';
  var A = '\u0001', B = '\u0002', RX = /\u0001([^\u0002]*)\u0002/g;
  function lang() {
    var l = null;
    try { l = (global.SAKU_I18N || (global.parent && global.parent !== global && global.parent.SAKU_I18N) || {}).lang; } catch (e) {}
    if (!l) { try { l = localStorage.getItem('sakugame_lang'); } catch (e) {} }
    if (!l) l = String((global.navigator && navigator.language) || 'en').slice(0, 2);
    return l === 'fr' || l === 'es' ? l : 'en';
  }
  // Dans la page d'Arena, la langue est fixée au chargement ; sur le site (fiche des cartes), elle suit le choix du joueur.
  var fixed = global.document && document.documentElement.hasAttribute('data-arena') ? lang() : null;
  function cur() { return fixed || lang(); }
  function text(s) {
    var l = cur(); if (l === 'fr') return s;
    var d = (global.ARENA_I18N || {})[l];
    return d && Object.prototype.hasOwnProperty.call(d, s) ? d[s] : s;
  }
  function token(s) { return A + s + B; }
  function resolve(s) {
    s = String(s == null ? '' : s);
    return s.indexOf(A) < 0 ? s : s.replace(RX, function (m, t) { return text(t); });
  }
  global.ArenaI18n = { lang: cur, text: text, token: token, resolve: resolve, locale: { fr: 'fr-FR', es: 'es-ES', en: 'en-GB' }[cur()] };

  /* Page d'Arena : filet de sécurité, tout texte neutre écrit dans la page est traduit au passage. */
  if (fixed) {
    document.documentElement.lang = fixed;
    var wrap = function (proto, prop) {
      var d = Object.getOwnPropertyDescriptor(proto, prop); if (!d || !d.set) return;
      Object.defineProperty(proto, prop, { configurable: true, enumerable: d.enumerable, get: d.get, set: function (v) { d.set.call(this, typeof v === 'string' ? resolve(v) : v); } });
    };
    wrap(Element.prototype, 'innerHTML'); wrap(Element.prototype, 'outerHTML'); wrap(Node.prototype, 'textContent'); wrap(HTMLElement.prototype, 'title');
    ['insertAdjacentHTML', 'setAttribute'].forEach(function (k) {
      var f = Element.prototype[k];
      Element.prototype[k] = function (a, v) { return f.call(this, a, typeof v === 'string' ? resolve(v) : v); };
    });
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
