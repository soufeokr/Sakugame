/* Sakugame — fenêtre d'annonce : ouverture des portails Kizuna et Underground. Montrée une seule fois par appareil,
   après la relève des portails (portal-swap.js), jusqu'à la fin de Kizuna. */
(function () {
  'use strict';
  const KEY = 'saku-kizuna-open-seen';
  const EXPIRES = Date.parse('2027-01-26T22:59:59Z');   // fin du portail Kizuna
  const lang = () => { const l = (window.SAKU_I18N && SAKU_I18N.lang) || 'en'; return l === 'fr' || l === 'es' ? l : 'en'; };
  const T = {
   "fr": {
    "kicker": "SAKUGAME · NOUVEAUX PORTAILS",
    "title": "Kizuna et Underground sont ouverts",
    "intro": "Deux nouveaux portails remplacent Retro et Super Cinéma. Kizuna (絆, « le lien ») réunit les cartes choisies par les joueurs.",
    "what": [
     [
      "i-star",
      "22 cartes Kizuna",
      "Des spéciales de #S-078 à #S-099 : Vladilena, Asa Mitaka, Yoruichi, Accelerator, Shinji Ikari, Itsuki Nakano et bien d’autres."
     ],
     [
      "i-crown",
      "Vos personnages préférés",
      "Kizuna compte aussi 1 167 cartes : celles de vos wishlists, vos favoris et vos vitrines, et leurs univers. Spéciale à 0,01 %, ouvert jusqu’au 26 janvier."
     ],
     [
      "i-sparkle",
      "Underground",
      "Plus de 1 900 personnages d’animés moins connus, au prix de Basic. Ouvert jusqu’au 10 février."
     ],
     [
      "i-sparkle",
      "Grimoires et Arena",
      "Les spéciales Kizuna rejoignent le grimoire spécial et le grimoire rare. 15 d’entre elles se jouent aussi dans Arena."
     ]
    ],
    "note": "Merci à tous ceux qui ont proposé un personnage.",
    "ok": "Découvrir les portails",
    "close": "Fermer"
   },
   "en": {
    "kicker": "SAKUGAME · NEW PORTALS",
    "title": "Kizuna and Underground are open",
    "intro": "Two new portals replace Retro and Super Cinema. Kizuna (絆, “the bond”) brings together the cards chosen by the players.",
    "what": [
     [
      "i-star",
      "22 Kizuna cards",
      "Special cards #S-078 to #S-099: Vladilena, Asa Mitaka, Yoruichi, Accelerator, Shinji Ikari, Itsuki Nakano and more."
     ],
     [
      "i-crown",
      "Your favorite characters",
      "Kizuna also has 1,167 cards: those from your wishlists, favorites and showcases, and their universes. 0.01% special rate, open until January 26."
     ],
     [
      "i-sparkle",
      "Underground",
      "More than 1,900 characters from lesser-known anime, at the Basic price. Open until February 10."
     ],
     [
      "i-sparkle",
      "Grimoires and Arena",
      "The Kizuna special cards join the special grimoire and the rare grimoire. 15 of them can also be played in Arena."
     ]
    ],
    "note": "Thank you to everyone who suggested a character.",
    "ok": "Discover the portals",
    "close": "Close"
   },
   "es": {
    "kicker": "SAKUGAME · NUEVOS PORTALES",
    "title": "Kizuna y Underground están abiertos",
    "intro": "Dos nuevos portales sustituyen a Retro y Súper Cine. Kizuna (絆, «el vínculo») reúne las cartas elegidas por los jugadores.",
    "what": [
     [
      "i-star",
      "22 cartas Kizuna",
      "Cartas especiales de #S-078 a #S-099: Vladilena, Asa Mitaka, Yoruichi, Accelerator, Shinji Ikari, Itsuki Nakano y más."
     ],
     [
      "i-crown",
      "Vuestros personajes favoritos",
      "Kizuna tiene además 1167 cartas: las de vuestras wishlists, favoritos y vitrinas, y sus universos. Especial al 0,01 %, abierto hasta el 26 de enero."
     ],
     [
      "i-sparkle",
      "Underground",
      "Más de 1900 personajes de animes menos conocidos, al precio de Basic. Abierto hasta el 10 de febrero."
     ],
     [
      "i-sparkle",
      "Grimorios y Arena",
      "Las especiales Kizuna se unen al grimorio especial y al grimorio raro. 15 de ellas también se juegan en Arena."
     ]
    ],
    "note": "Gracias a todos los que propusieron un personaje.",
    "ok": "Descubrir los portales",
    "close": "Cerrar"
   }
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const ic = id => '<svg class="ic" aria-hidden="true"><use href="#' + id + '"/></svg>';
  const seen = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return true; } };
  let open = false;

  function render() {
    const w = T[lang()];
    let d = document.getElementById('kizunaNotice'); if (d) d.remove();
    d = document.createElement('dialog');
    d.id = 'kizunaNotice'; d.className = 'trade-dialog ln-dialog rn-dialog'; d.setAttribute('aria-labelledby', 'kzTitle'); d.setAttribute('data-noi18n', '');
    d.innerHTML = '<div class="ln-shell">' +
      '<button type="button" class="ln-x" data-kz="close" aria-label="' + esc(w.close) + '">×</button>' +
      '<header class="ln-head"><span class="ln-kicker">' + esc(w.kicker) + '</span><h2 id="kzTitle">' + esc(w.title) + '</h2><p>' + esc(w.intro) + '</p></header>' +
      '<section class="ln-block"><ul class="ln-what">' +
        w.what.map(x => '<li><span class="ln-ico">' + ic(x[0]) + '</span><div><b>' + esc(x[1]) + '</b><p>' + esc(x[2]) + '</p></div></li>').join('') + '</ul></section>' +
      '<p class="ln-note">' + esc(w.note) + '</p>' +
      '<div class="ln-actions"><button type="button" class="ln-ok" data-kz="ok">' + esc(w.ok) + '</button></div>' +
      '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', e => { if (e.target.closest('[data-kz]') || e.target === d) finish(); });
    d.addEventListener('cancel', e => { e.preventDefault(); finish(); });
    open = true;
    try { d.showModal(); } catch (e) { d.setAttribute('open', ''); }
    const ok = d.querySelector('.ln-ok'); if (ok) ok.focus({preventScroll: true});
  }

  function finish() {
    const d = document.getElementById('kizunaNotice');
    if (d) { try { d.close(); } catch (e) {} d.remove(); }
    open = false;
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
  }

  // Attend que la page soit prête et qu'aucune autre fenêtre (lancement, nouveautés, consentement…) ne soit ouverte.
  function check() {
    if (!window.SAKU_SWAP || Date.now() > EXPIRES || seen() || open || window.sakuWelcomed) return;
    if (!window.sakuSecureUserId) { setTimeout(check, 3000); return; }   // pas de fenêtre devant un visiteur qui découvre le site
    const consent = document.getElementById('sakuConsent');
    if (document.querySelector('dialog[open]') || (consent && consent.offsetParent)) { setTimeout(check, 1500); return; }
    render();
  }
  window.sakuKizunaNotice = render;
  if (document.readyState === 'complete') setTimeout(check, 3000);
  else window.addEventListener('load', () => setTimeout(check, 3000));
})();
