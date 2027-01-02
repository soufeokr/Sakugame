/* Sakugame — fenêtre des nouveautés de la 1.1 (même style que celle du lancement de la 1.0).
   Montrée une seule fois par appareil, après la fenêtre de lancement si celle-ci est ouverte. */
(function () {
  'use strict';
  const KEY = 'saku-release-1.1-seen';
  const lang = () => { const l = (window.SAKU_I18N && SAKU_I18N.lang) || 'en'; return l === 'fr' || l === 'es' ? l : 'en'; };
  const T = {
    fr: {
      kicker: 'SAKUGAME · VERSION 1.1', title: 'Sakugame passe en 1.1 !',
      intro: 'Une grosse mise à jour : un nouveau mode de jeu, une navigation repensée et un site plus beau et plus fluide.',
      what: [
        ['i-swords', 'Arena', 'Un combat de cartes avec les personnages de ta collection. Parties classées en 1v1 ou en 2v2 avec un ami, entraînement contre l’IA, parties entre amis, et un tutoriel pour apprendre.'],
        ['i-trophy', 'Rangs et récompenses', 'Monte du Bronze à la Légende. Chaque semaine, tes points en classé débloquent des paliers ; chaque mois, le top 500 est récompensé. À la clé : la nouvelle gemme bleue et son grimoire rare.'],
        ['i-home', 'Navigation facilitée', 'Jouer, Cartes, Arena et Profil toujours en haut, un menu plus simple, et une adresse propre à chaque page.'],
        ['i-palette', 'Nouveau look', 'Interface et aspect visuel revus, nouvelles couleurs, et de nouveaux designs pour les cartes.'],
        ['i-cards', 'Packs', 'Une étiquette « Nouveau » sur les cartes que tu viens de débloquer.'],
        ['i-check', 'Corrections', 'De nombreux bugs corrigés partout sur le site.']
      ],
      contest: 'Concours TikTok en cours : publie une vidéo sur Sakugame, les 3 plus vues gagnent une gemme.',
      sub: 'Découvrir Arena', ok: 'C’est parti !', close: 'Fermer'
    },
    en: {
      kicker: 'SAKUGAME · VERSION 1.1', title: 'Sakugame 1.1 is here!',
      intro: 'A big update: a new game mode, a redesigned navigation and a smoother, better-looking site.',
      what: [
        ['i-swords', 'Arena', 'A card battle with the characters from your collection. Ranked 1v1 or 2v2 games with a friend, training against the AI, friendly games, and a tutorial to learn.'],
        ['i-trophy', 'Ranks and rewards', 'Climb from Bronze to Legend. Each week, your ranked points unlock reward tiers; each month, the top 500 are rewarded. Up for grabs: the new blue gem and its rare grimoire.'],
        ['i-home', 'Easier navigation', 'Play, Cards, Arena and Profile always at the top, a simpler menu, and a proper address for every page.'],
        ['i-palette', 'New look', 'Reworked interface and visuals, new colours, and new card designs.'],
        ['i-cards', 'Packs', 'A “New” label on the cards you just unlocked.'],
        ['i-check', 'Fixes', 'Many bugs fixed across the site.']
      ],
      contest: 'TikTok contest running: post a video about Sakugame, the 3 most viewed win a gem.',
      sub: 'Discover Arena', ok: 'Let’s go!', close: 'Close'
    },
    es: {
      kicker: 'SAKUGAME · VERSIÓN 1.1', title: '¡Sakugame llega a la 1.1!',
      intro: 'Una gran actualización: un nuevo modo de juego, una navegación renovada y una web más bonita y fluida.',
      what: [
        ['i-swords', 'Arena', 'Un combate de cartas con los personajes de tu colección. Partidas clasificatorias 1v1 o 2v2 con un amigo, entrenamiento contra la IA, partidas entre amigos y un tutorial para aprender.'],
        ['i-trophy', 'Rangos y recompensas', 'Sube de Bronce a Leyenda. Cada semana, tus puntos en clasificatoria desbloquean niveles; cada mes, el top 500 recibe premios. En juego: la nueva gema azul y su grimorio raro.'],
        ['i-home', 'Navegación más fácil', 'Jugar, Cartas, Arena y Perfil siempre arriba, un menú más sencillo y una dirección propia para cada página.'],
        ['i-palette', 'Nuevo aspecto', 'Interfaz y apariencia renovadas, nuevos colores y nuevos diseños de cartas.'],
        ['i-cards', 'Sobres', 'Una etiqueta «Nuevo» en las cartas que acabas de desbloquear.'],
        ['i-check', 'Correcciones', 'Muchos errores corregidos en toda la web.']
      ],
      contest: 'Concurso de TikTok en curso: publica un vídeo sobre Sakugame, los 3 más vistos ganan una gema.',
      sub: 'Descubrir Arena', ok: '¡Vamos!', close: 'Cerrar'
    }
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const ic = id => '<svg class="ic" aria-hidden="true"><use href="#' + id + '"/></svg>';
  const UNTIL = Date.parse('2026-12-15T23:00:00Z');   // l'annonce de la 1.1 n'a plus lieu d'être ensuite
  const seen = () => { if (Date.now() > UNTIL) return true; try { return localStorage.getItem(KEY) === '1'; } catch (e) { return true; } };
  let open = false;

  function render() {
    const w = T[lang()];
    let d = document.getElementById('releaseNotice'); if (d) d.remove();
    d = document.createElement('dialog');
    d.id = 'releaseNotice'; d.className = 'trade-dialog ln-dialog rn-dialog'; d.setAttribute('aria-labelledby', 'rnTitle'); d.setAttribute('data-noi18n', '');
    d.innerHTML = '<div class="ln-shell">' +
      '<button type="button" class="ln-x" data-rn="close" aria-label="' + esc(w.close) + '">×</button>' +
      '<header class="ln-head"><span class="ln-kicker">' + esc(w.kicker) + '</span><h2 id="rnTitle">' + esc(w.title) + '</h2><p>' + esc(w.intro) + '</p></header>' +
      '<section class="ln-block"><ul class="ln-what">' +
        w.what.map(x => '<li><span class="ln-ico">' + ic(x[0]) + '</span><div><b>' + esc(x[1]) + '</b><p>' + esc(x[2]) + '</p></div></li>').join('') + '</ul></section>' +
      '<p class="ln-note rn-contest">' + esc(w.contest) + '</p>' +
      '<div class="ln-actions"><button type="button" class="ln-sub" data-rn="arena">' + esc(w.sub) + '</button><button type="button" class="ln-ok" data-rn="ok">' + esc(w.ok) + '</button></div>' +
      '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', e => {
      const b = e.target.closest('[data-rn]');
      if (b) { finish(b.dataset.rn === 'arena'); return; }
      if (e.target === d) finish(false);
    });
    d.addEventListener('cancel', e => { e.preventDefault(); finish(false); });
    open = true;
    try { d.showModal(); } catch (e) { d.setAttribute('open', ''); }
    const ok = d.querySelector('.ln-ok'); if (ok) ok.focus({preventScroll: true});
  }

  function finish(toArena) {
    const d = document.getElementById('releaseNotice');
    if (d) { try { d.close(); } catch (e) {} d.remove(); }
    open = false;
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
    if (toArena && typeof sakuNavGo === 'function') sakuNavGo('arena');
  }

  // Attend que la page soit prête et qu'aucune autre fenêtre (lancement 1.0, consentement…) ne soit ouverte.
  function check() {
    if (seen() || open) return;
    const consent = document.getElementById('sakuConsent');
    if (document.querySelector('dialog[open]') || (consent && consent.offsetParent)) { setTimeout(check, 1500); return; }
    render();
  }
  window.sakuReleaseNotice = render;
  if (document.readyState === 'complete') setTimeout(check, 2500);
  else window.addEventListener('load', () => setTimeout(check, 2500));
})();
