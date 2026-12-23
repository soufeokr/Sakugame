/* Sakugame — page Concours : concours de vidéos TikTok.
   Les 3 vidéos les plus vues gagnent chacune une gemme d'invocation.
   Pour fixer la date de fin, remplir CONTEST.end (ex. '2027-01-04T23:59:00+01:00') : la page affiche alors
   la date et le temps restant. Sans date, elle renvoie vers le Discord. */
(function () {
  'use strict';
  const CONTEST = { end: null, hashtag: '#Sakugamefr', tag: '@plusultra2dc', discord: 'https://discord.gg/Uh26KzWMzm' };
  const $ = id => document.getElementById(id);
  const DICT = {
    'Contest': { fr: 'Concours', es: 'Concurso' },
    'TikTok video contest': { fr: 'Concours de vidéos TikTok', es: 'Concurso de vídeos en TikTok' },
    'Post a video about Sakugame. The 3 most viewed videos each win a summoning gem.': { fr: 'Publie une vidéo sur Sakugame. Les 3 vidéos les plus vues gagnent chacune une gemme d’invocation.', es: 'Publica un vídeo sobre Sakugame. Los 3 vídeos más vistos ganan cada uno una gema de invocación.' },
    'Prizes': { fr: 'Récompenses', es: 'Premios' },
    '1st': { fr: '1er', es: '1.º' }, '2nd': { fr: '2e', es: '2.º' }, '3rd': { fr: '3e', es: '3.º' },
    '1 summoning gem': { fr: '1 gemme d’invocation', es: '1 gema de invocación' },
    'How to enter': { fr: 'Comment participer', es: 'Cómo participar' },
    'Film Sakugame': { fr: 'Filme Sakugame', es: 'Graba Sakugame' },
    'A game, a pack opening, your best cards: anything that shows the site.': { fr: 'Une partie, une ouverture de pack, tes meilleures cartes : tout ce qui montre le site.', es: 'Una partida, una apertura de sobres, tus mejores cartas: todo lo que muestre la web.' },
    'Post it on TikTok': { fr: 'Publie-la sur TikTok', es: 'Publícalo en TikTok' },
    'Add the hashtag below in the description and tag @plusultra2dc.': { fr: 'Ajoute le hashtag ci-dessous dans la description et tag @plusultra2dc.', es: 'Añade este hashtag en la descripción y etiqueta a @plusultra2dc.' },
    'Tag': { fr: 'Tag', es: 'Etiqueta' },
    'Send us the link': { fr: 'Envoie-nous le lien', es: 'Envíanos el enlace' },
    'Post your video link and your Sakugame username on our Discord.': { fr: 'Poste le lien de ta vidéo et ton pseudo Sakugame sur notre Discord.', es: 'Publica el enlace de tu vídeo y tu nombre de Sakugame en nuestro Discord.' },
    'Copy': { fr: 'Copier', es: 'Copiar' }, 'Copied': { fr: 'Copié', es: 'Copiado' },
    'Send my video on Discord': { fr: 'Envoyer ma vidéo sur Discord', es: 'Enviar mi vídeo en Discord' },
    'Rules': { fr: 'Règlement', es: 'Reglas' },
    'Views are counted on the end date of the contest.': { fr: 'Les vues sont comptées à la date de fin du concours.', es: 'Las visitas se cuentan en la fecha de fin del concurso.' },
    'You can post several videos: only your most viewed one counts.': { fr: 'Tu peux publier plusieurs vidéos : seule ta plus vue compte.', es: 'Puedes publicar varios vídeos: solo cuenta el más visto.' },
    'Bought or fake views disqualify the video.': { fr: 'Les vues achetées ou truquées disqualifient la vidéo.', es: 'Las visitas compradas o falsas descalifican el vídeo.' },
    'The gem is added to the Sakugame account you gave us.': { fr: 'La gemme est ajoutée au compte Sakugame que tu nous as indiqué.', es: 'La gema se añade a la cuenta de Sakugame que nos indicaste.' },
    'Ends on': { fr: 'Fin le', es: 'Termina el' },
    'End date announced on Discord': { fr: 'Date de fin annoncée sur le Discord', es: 'Fecha de fin anunciada en Discord' },
    'Contest over': { fr: 'Concours terminé', es: 'Concurso terminado' },
    'Which character do you want as a special in the next promo? Send it to {h} on Discord.': { fr: 'Quel personnage veux-tu en spéciale dans la prochaine promo ? Envoie-le à {h} sur Discord.', es: '¿Qué personaje quieres como especial en la próxima promo? Envíaselo a {h} por Discord.' },
    'Player ideas': { fr: 'Idées des joueurs', es: 'Ideas de los jugadores' },
    'Close': { fr: 'Fermer', es: 'Cerrar' },
    'left': { fr: 'restants', es: 'restantes' }
  };
  function lang() { try { return (window.SAKU_I18N && SAKU_I18N.lang) || 'en'; } catch (e) { return 'en'; } }
  function L(k) { const l = lang(); if (l === 'en') return k; return (DICT[k] && DICT[k][l]) || k; }
  const icon = id => '<svg class="ic" aria-hidden="true"><use href="#' + id + '"/></svg>';
  // La vraie gemme d'invocation du site (celle du grimoire spécial et du compteur en haut).
  const GEM = '<svg class="skc-gem" viewBox="-48 -48 96 96" aria-hidden="true"><polygon points="0,-44 38,-22 17,-10 0,-20" fill="#e6ccff"/><polygon points="38,-22 38,22 17,10 17,-10" fill="#b17cf0"/>' +
    '<polygon points="38,22 0,44 0,20 17,10" fill="#7a3fd0"/><polygon points="0,44 -38,22 -17,10 0,20" fill="#3e1a7a"/><polygon points="-38,22 -38,-22 -17,-10 -17,10" fill="#7a3fd0"/>' +
    '<polygon points="-38,-22 0,-44 0,-20 -17,-10" fill="#b17cf0"/><polygon points="0,-20 17,-10 17,10 0,20 -17,10 -17,-10" fill="#d9b8ff"/>' +
    '<polygon points="-11,-8 -4,-15 3,-12 -7,-2" fill="#fff" opacity=".7"/></svg>';
  const TT = '<svg class="skc-tt" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 3c.4 2.4 1.9 3.9 4.5 4.1v3.1c-1.6 0-3-.5-4.4-1.4v6.4a5.7 5.7 0 1 1-5.7-5.7c.3 0 .6 0 .9.1v3.2a2.6 2.6 0 1 0 1.8 2.4V3z"/></svg>';

  function endLine() {
    if (!CONTEST.end) return L('End date announced on Discord');
    const end = new Date(CONTEST.end), ms = end - Date.now();
    if (!(ms > 0)) return L('Contest over');
    const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24;
    let date; try { date = end.toLocaleDateString(lang(), { day: 'numeric', month: 'long' }); } catch (e) { date = end.toDateString(); }
    return L('Ends on') + ' ' + date + ' · ' + (d ? d + ' j ' : '') + h + ' h ' + L('left');
  }
  function render() {
    const sc = $('sakuContestScreen'); if (!sc) return;
    const steps = [['Film Sakugame', 'A game, a pack opening, your best cards: anything that shows the site.'],
      ['Post it on TikTok', 'Add the hashtag below in the description and tag @plusultra2dc.'],
      ['Send us the link', 'Post your video link and your Sakugame username on our Discord.']];
    sc.innerHTML = '<main class="skc" aria-labelledby="skcTitle">' +
      '<section class="skc-hero">' + TT + '<div><h1 id="skcTitle">' + L('TikTok video contest') + '</h1><p>' + L('Post a video about Sakugame. The 3 most viewed videos each win a summoning gem.') + '</p>' +
      '<span class="skc-end">' + endLine() + '</span></div></section>' +
      '<section class="skc-card"><h2>' + L('Prizes') + '</h2><ol class="skc-podium">' +
      [['2nd', 2], ['1st', 1], ['3rd', 3]].map(p => '<li class="p' + p[1] + '"><b>' + L(p[0]) + '</b>' + GEM + '<span>' + L('1 summoning gem') + '</span></li>').join('') + '</ol></section>' +
      '<section class="skc-card"><h2>' + L('How to enter') + '</h2><ol class="skc-steps">' +
      steps.map((s, i) => '<li><i aria-hidden="true">' + (i + 1) + '</i><div><b>' + L(s[0]) + '</b><span>' + L(s[1]) + '</span></div></li>').join('') + '</ol>' +
      [CONTEST.hashtag, CONTEST.tag].map(v => '<div class="skc-tag"><code data-noi18n>' + v + '</code><button type="button" data-skc="copy" data-v="' + v + '">' + L('Copy') + '</button></div>').join('') +
      '<a class="skc-go" href="' + CONTEST.discord + '" target="_blank" rel="noopener">' + icon('i-discord') + L('Send my video on Discord') + '</a></section>' +
      '<section class="skc-card"><h2>' + L('Rules') + '</h2><ul class="skc-rules">' +
      ['Views are counted on the end date of the contest.', 'You can post several videos: only your most viewed one counts.', 'Bought or fake views disqualify the video.', 'The gem is added to the Sakugame account you gave us.'].map(r => '<li>' + L(r) + '</li>').join('') +
      '</ul></section></main>';
  }
  function build() {
    if ($('sakuContestScreen')) return;
    const anchor = $('supportScreen'); if (!anchor) return;
    const sc = document.createElement('div'); sc.className = 'screen'; sc.id = 'sakuContestScreen';
    anchor.after(sc);
    sc.addEventListener('click', e => {
      const b = e.target.closest('[data-skc="copy"]'); if (!b) return;
      const done = () => { b.textContent = L('Copied'); setTimeout(() => { b.textContent = L('Copy'); }, 1500); };
      try { navigator.clipboard.writeText(b.dataset.v || CONTEST.hashtag).then(done, done); } catch (err) { done(); }
    });
    render();
  }
  function open() {
    build(); render();
    if (typeof sakuNavClose === 'function') sakuNavClose(false);
    if (typeof showScreen === 'function') showScreen('sakuContestScreen');
    window.scrollTo(0, 0);
  }
  /* ---------- Bandeau « propose un personnage » pour la prochaine promo (remplace celui du concours TikTok, dont la page reste dans le menu).
     Un clic copie le pseudo Discord. Se ferme avec la croix, reste fermé sur cet appareil ---------- */
  const PROMO_KEY = 'sakuIdeasPromo1', IDEAS_TO = '@soufiane_jv';
  function promoClosed() { try { return localStorage.getItem(PROMO_KEY) === 'closed'; } catch (e) { return false; } }
  function promo() {
    let bar = $('sakuContestPromo');
    if (promoClosed()) { if (bar) bar.remove(); return; }
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'sakuContestPromo'; bar.setAttribute('role', 'region');
      bar.addEventListener('click', e => {
        if (e.target.closest('.skp-x')) { try { localStorage.setItem(PROMO_KEY, 'closed'); } catch (err) {} bar.remove(); return; }
        if (e.target.closest('.skp-go')) {
          const b = bar.querySelector('.skp-go b'), say = t => { b.textContent = t; setTimeout(() => { if (b.isConnected) b.textContent = L('Copy'); }, 1800); };
          try { navigator.clipboard.writeText(IDEAS_TO).then(() => say(L('Copied')), () => say(IDEAS_TO)); } catch (err) { say(IDEAS_TO); }
        }
      });
      document.body.appendChild(bar);
    }
    bar.setAttribute('aria-label', L('Player ideas'));
    bar.innerHTML = '<button type="button" class="skp-go"><span class="skp-dc">' + icon('i-discord') + '</span><span class="skp-text">' + L('Which character do you want as a special in the next promo? Send it to {h} on Discord.').replace('{h}', '<strong data-noi18n>' + IDEAS_TO + '</strong>') + '</span><b aria-live="polite">' + L('Copy') + '</b></button>' +
      '<button type="button" class="skp-x" aria-label="' + L('Close') + '"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg></button>';
  }
  function promoScreen(id) { const bar = $('sakuContestPromo'); if (bar) bar.hidden = id === 'sakuContestScreen'; }

  window.sakuContestPage = { open: open, label: () => L('Contest') };
  function init() { build(); promo(); window.addEventListener('saku-lang-change', () => { render(); promo(); }); document.addEventListener('saku-screen-show', e => promoScreen(e.detail)); const a = document.querySelector('.screen.active'); if (a) promoScreen(a.id); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
