/* Sakugame — fenêtre d'annonce : l'édition Hyōka est décalée au 16/12 (récompense offerte aux joueurs en dédommagement).
   Même style que les fenêtres de nouveautés ; montrée une seule fois par appareil, et plus du tout une fois la date passée. */
(function () {
  'use strict';
  const KEY = 'saku-hyoka-delay-seen';
  const EXPIRES = Date.parse('2026-12-16T23:00:00Z');   // fin du 16/12 à Paris : l'annonce n'a plus d'objet ensuite
  const lang = () => { const l = (window.SAKU_I18N && SAKU_I18N.lang) || 'en'; return l === 'fr' || l === 'es' ? l : 'en'; };
  const T = {
    fr: {
      kicker: 'SAKUGAME · ANNONCE', title: 'Hyōka est décalé au 16 décembre',
      intro: 'L’édition d’hiver Hyōka ne sort pas à la date prévue : nous avons besoin d’un peu plus de temps pour la préparer comme il faut.',
      what: [
        ['i-clock', 'Nouvelle date', 'Les cartes Hyōka arrivent le 16 décembre.'],
        ['i-sparkle', 'Une récompense pour tous', 'Pour nous excuser de cette attente, tous les joueurs recevront une récompense en dédommagement.']
      ],
      note: 'Merci pour ta patience et d’être là.', ok: 'Compris !', close: 'Fermer'
    },
    en: {
      kicker: 'SAKUGAME · ANNOUNCEMENT', title: 'Hyōka is delayed to December 16',
      intro: 'The Hyōka winter edition is not coming out on the planned date: we need a bit more time to get it right.',
      what: [
        ['i-clock', 'New date', 'The Hyōka cards arrive on December 16.'],
        ['i-sparkle', 'A reward for everyone', 'To make up for the wait, every player will receive a reward as compensation.']
      ],
      note: 'Thank you for your patience and for being here.', ok: 'Got it!', close: 'Close'
    },
    es: {
      kicker: 'SAKUGAME · ANUNCIO', title: 'Hyōka se retrasa al 16 de diciembre',
      intro: 'La edición de invierno Hyōka no sale en la fecha prevista: necesitamos un poco más de tiempo para prepararla bien.',
      what: [
        ['i-clock', 'Nueva fecha', 'Las cartas Hyōka llegan el 16 de diciembre.'],
        ['i-sparkle', 'Una recompensa para todos', 'Para compensar la espera, todos los jugadores recibirán una recompensa.']
      ],
      note: 'Gracias por tu paciencia y por estar aquí.', ok: '¡Entendido!', close: 'Cerrar'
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
    if (Date.now() > EXPIRES || seen() || open) return;
    const consent = document.getElementById('sakuConsent');
    if (document.querySelector('dialog[open]') || (consent && consent.offsetParent)) { setTimeout(check, 1500); return; }
    render();
  }
  window.sakuHyokaNotice = render;
  if (document.readyState === 'complete') setTimeout(check, 3000);
  else window.addEventListener('load', () => setTimeout(check, 3000));
})();
