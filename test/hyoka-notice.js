/* Sakugame — fenêtre d'annonce : ouverture du portail Hiver (excuses pour le retard, infos, gemme bleue offerte).
   Même style que les fenêtres de nouveautés ; montrée une seule fois par appareil, et plus du tout une fois le portail terminé. */
(function () {
  'use strict';
  const KEY = 'saku-winter-open-seen';
  const EXPIRES = Date.parse('2027-01-15T22:59:59Z');   // fin du portail Hiver
  const lang = () => { const l = (window.SAKU_I18N && SAKU_I18N.lang) || 'en'; return l === 'fr' || l === 'es' ? l : 'en'; };
  const T = {
    fr: {
      kicker: 'SAKUGAME · PORTAIL HIVER', title: 'Le portail Hiver est ouvert',
      intro: 'Toutes nos excuses pour le retard : l’édition Hyōka arrive plus tard que prévu. Merci d’avoir patienté, voici ce qui t’attend.',
      what: [
        ['i-star', '23 cartes Hyōka', 'Des spéciales givrées, de #S-055 à #S-077 : Kaoruko Waguri, Killua, Emilia, Eren, Light Yagami, Weather Report et bien d’autres.'],
        ['i-crown', 'Spéciale à 0,05 %', 'Cinq fois plus de chances d’obtenir une spéciale que sur The Strongest. Les cartes des animés de ces personnages sont aussi dans le portail.'],
        ['i-clock', 'Ouvert 30 jours', 'Le portail Hiver reste ouvert jusqu’au 15 janvier. The Strongest quitte l’affichage et reviendra plus tard.'],
        ['i-sparkle', 'Dans les grimoires', 'Les cartes Hyōka rejoignent le grimoire spécial et le grimoire rare, qui prennent les couleurs de l’hiver.'],
        ['i-sparkle', 'Une gemme bleue offerte', 'Pour nous excuser, chaque joueur reçoit 1 gemme bleue (grimoire rare) : elle est déjà dans ton inventaire.']
      ],
      note: 'Merci pour ta patience et d’être là.', ok: 'Découvrir le portail', close: 'Fermer'
    },
    en: {
      kicker: 'SAKUGAME · WINTER PORTAL', title: 'The Winter portal is open',
      intro: 'We are sorry for the delay: the Hyōka edition is arriving later than planned. Thank you for waiting, here is what is new.',
      what: [
        ['i-star', '23 Hyōka cards', 'Frosted special cards, #S-055 to #S-077: Kaoruko Waguri, Killua, Emilia, Eren, Light Yagami, Weather Report and more.'],
        ['i-crown', '0.05% special rate', 'Five times the chance of a special card compared with The Strongest. Cards from these characters’ anime are in the portal too.'],
        ['i-clock', 'Open for 30 days', 'The Winter portal stays open until January 15. The Strongest leaves the display and will return later.'],
        ['i-sparkle', 'In the grimoires', 'The Hyōka cards join the special grimoire and the rare grimoire, which now wear winter colors.'],
        ['i-sparkle', 'A free blue gem', 'To apologize, every player receives 1 blue gem (rare grimoire): it is already in your inventory.']
      ],
      note: 'Thank you for your patience and for being here.', ok: 'Discover the portal', close: 'Close'
    },
    es: {
      kicker: 'SAKUGAME · PORTAL DE INVIERNO', title: 'El portal de invierno está abierto',
      intro: 'Pedimos disculpas por el retraso: la edición Hyōka llega más tarde de lo previsto. Gracias por esperar, esto es lo que te espera.',
      what: [
        ['i-star', '23 cartas Hyōka', 'Cartas especiales heladas, de #S-055 a #S-077: Kaoruko Waguri, Killua, Emilia, Eren, Light Yagami, Weather Report y más.'],
        ['i-crown', 'Especial al 0,05 %', 'Cinco veces más probabilidades de obtener una especial que en The Strongest. Las cartas de los animes de estos personajes también están en el portal.'],
        ['i-clock', 'Abierto 30 días', 'El portal de invierno sigue abierto hasta el 15 de enero. The Strongest sale de la vista y volverá más adelante.'],
        ['i-sparkle', 'En los grimorios', 'Las cartas Hyōka se unen al grimorio especial y al grimorio raro, que adoptan los colores del invierno.'],
        ['i-sparkle', 'Una gema azul de regalo', 'Para disculparnos, cada jugador recibe 1 gema azul (grimorio raro): ya está en tu inventario.']
      ],
      note: 'Gracias por tu paciencia y por estar aquí.', ok: 'Descubrir el portal', close: 'Cerrar'
    }
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const ic = id => '<svg class="ic" aria-hidden="true"><use href="#' + id + '"/></svg>';
  const seen = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return true; } };
  let open = false;

  function render() {
    const w = T[lang()];
    let d = document.getElementById('hyokaNotice'); if (d) d.remove();
    d = document.createElement('dialog');
    d.id = 'hyokaNotice'; d.className = 'trade-dialog ln-dialog rn-dialog'; d.setAttribute('aria-labelledby', 'hyTitle'); d.setAttribute('data-noi18n', '');
    d.innerHTML = '<div class="ln-shell">' +
      '<button type="button" class="ln-x" data-hy="close" aria-label="' + esc(w.close) + '">×</button>' +
      '<header class="ln-head"><span class="ln-kicker">' + esc(w.kicker) + '</span><h2 id="hyTitle">' + esc(w.title) + '</h2><p>' + esc(w.intro) + '</p></header>' +
      '<section class="ln-block"><ul class="ln-what">' +
        w.what.map(x => '<li><span class="ln-ico">' + ic(x[0]) + '</span><div><b>' + esc(x[1]) + '</b><p>' + esc(x[2]) + '</p></div></li>').join('') + '</ul></section>' +
      '<p class="ln-note">' + esc(w.note) + '</p>' +
      '<div class="ln-actions"><button type="button" class="ln-ok" data-hy="ok">' + esc(w.ok) + '</button></div>' +
      '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', e => { if (e.target.closest('[data-hy]') || e.target === d) finish(); });
    d.addEventListener('cancel', e => { e.preventDefault(); finish(); });
    open = true;
    try { d.showModal(); } catch (e) { d.setAttribute('open', ''); }
    const ok = d.querySelector('.ln-ok'); if (ok) ok.focus({preventScroll: true});
  }

  function finish() {
    const d = document.getElementById('hyokaNotice');
    if (d) { try { d.close(); } catch (e) {} d.remove(); }
    open = false;
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
  }

  // Attend que la page soit prête et qu'aucune autre fenêtre (lancement, nouveautés, consentement…) ne soit ouverte.
  function check() {
    if (window.SAKU_SWAP || Date.now() > EXPIRES || seen() || open) return;   // depuis Kizuna, seule l'annonce la plus récente s'affiche
    if (!window.sakuSecureUserId) { setTimeout(check, 3000); return; }
    const consent = document.getElementById('sakuConsent');
    if (document.querySelector('dialog[open]') || (consent && consent.offsetParent)) { setTimeout(check, 1500); return; }
    render();
  }
  window.sakuHyokaNotice = render;
  if (document.readyState === 'complete') setTimeout(check, 3000);
  else window.addEventListener('load', () => setTimeout(check, 3000));
})();
