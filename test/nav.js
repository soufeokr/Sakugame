/* Sakugame — navigation simplifiée.
   Quatre espaces seulement : Jouer, Arena, Cartes, Profil.
   • Ordinateur : les trois premiers sont des onglets dans la barre du haut ; Profil = bouton à droite (tiroir).
   • Téléphone : les quatre sont dans la barre du bas.
   • Sous chaque espace, une rangée d'onglets mène à toutes ses pages (plus de pages cachées dans le menu).
   • Le tiroir « Profil » ne garde que ce qui concerne le joueur : quêtes, vitrine, amis, compte, réglages, aide.
   Rien n'est supprimé du site : les anciens éléments sont déplacés ou masqués, leurs identifiants restent. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const mobile = () => matchMedia('(max-width:900px)').matches;

  /* Textes : ceux qui existent déjà passent par lang.js (SAKU_I18N.t), les nouveaux sont ici.
     Chaque libellé est posé avec data-k et data-noi18n, puis retraduit au changement de langue. */
  const DICT = {
    'Overview': { fr: 'Accueil', es: 'Inicio' },
    'My showcase': { fr: 'Ma vitrine', es: 'Mi escaparate' },
    'Help': { fr: 'Aide', es: 'Ayuda' },
    'Room code': { fr: 'Code du salon', es: 'Código de sala' },
    'Got a code? Join your friends': { fr: 'Un code ? Rejoins tes amis', es: '¿Un código? Únete a tus amigos' },
    'Guest': { fr: 'Invité', es: 'Invitado' },
    'Sign in to keep your cards and progress.': { fr: 'Connecte-toi pour garder tes cartes et ta progression.', es: 'Inicia sesión para guardar tus cartas y tu progreso.' },
    'Profile': { fr: 'Profil', es: 'Perfil' },
    'Our server': { fr: 'Le serveur', es: 'El servidor' },
    'Help the site': { fr: 'Aider le site', es: 'Ayudar al sitio' },
    'Contest': { fr: 'Concours', es: 'Concurso' },
    'Enabled': { fr: 'Activées', es: 'Activadas' },
    'Leaderboard': { fr: 'Classement', es: 'Clasificación' },
    'TikTok contest': { fr: 'Concours TikTok', es: 'Concurso TikTok' },
    'Win a gem': { fr: 'Gagne une gemme', es: 'Gana una gema' },
    'Sections': { fr: 'Espaces', es: 'Secciones' },
    'Pages': { fr: 'Pages', es: 'Páginas' },
    'Browse public rooms': { fr: 'Parcourir les salons publics', es: 'Ver las salas públicas' },
    'Join a game in progress, no code needed': { fr: 'Une partie ouverte, sans code', es: 'Únete a una partida abierta, sin código' },
    'Rooms': { fr: 'Salons', es: 'Salas' },
    'or': { fr: 'ou', es: 'o' },
    'No code? Open games are waiting': { fr: 'Pas de code ? Des parties t’attendent', es: '¿Sin código? Hay partidas esperándote' },
    'Display': { fr: 'Affichage', es: 'Pantalla' },
    'Next pack in': { fr: 'Prochain pack dans', es: 'Próximo sobre en' },
    'All packs are ready': { fr: 'tous les packs sont prêts', es: 'todos los sobres están listos' },
    'Sign in': { fr: 'Se connecter', es: 'Entrar' },
    'Guest ': { fr: 'Invité', es: 'Invitado' }
  };
  function L(k) {
    let lang = 'en'; try { lang = (window.SAKU_I18N && SAKU_I18N.lang) || 'en'; } catch (e) {}
    if (lang === 'en') return k;
    if (DICT[k] && DICT[k][lang]) return DICT[k][lang];
    try { return (window.SAKU_I18N && SAKU_I18N.t(k)) || k; } catch (e) { return k; }
  }
  const T = k => '<span data-k="' + k.replace(/"/g, '&quot;') + '" data-noi18n>' + L(k) + '</span>';
  function relabel() {
    document.querySelectorAll('[data-k]').forEach(n => { n.textContent = L(n.dataset.k); });
    document.querySelectorAll('[data-k-label]').forEach(n => n.setAttribute('aria-label', L(n.dataset.kLabel)));
  }

  /* ---------- Plan du site ---------- */
  const SECTIONS = [
    { id: 'games', label: 'Play', icon: 'i-gamepad', tabs: [
      { id: 'home', label: 'Overview', go: () => window.sakuMobileGo('games') },
      { id: 'rules', label: 'Rules', go: () => window.sakuNavGo('rules') },
      { id: 'ranking', label: 'Leaderboard', go: () => window.sakuNavGo('ranking') },
      { id: 'quests', label: 'Quests', go: () => window.sakuNavGo('quests'), badgeClass: 'quest-ready-badge' }
    ] },
    { id: 'cards', label: 'Cards', icon: 'i-cards', tabs: [
      { id: 'home', label: 'Overview', go: () => window.sakuMobileGo('cards') },
      { id: 'summon', label: 'Summon', go: () => window.sakuNavGo('summon') },
      { id: 'collection', label: 'Collection', go: () => window.sakuNavGo('collection') },
      { id: 'market', label: 'Market', go: () => window.sakuNavGo('market'), badge: 'tradeNavBadge' },
      { id: 'encyclopedia', label: 'Encyclopedia', go: () => window.sakuNavGo('encyclopedia') }
    ] },
    { id: 'arena', label: 'Arena', icon: 'i-swords', tabs: [] },
    { id: 'me', label: 'Profile', icon: 'i-user', tabs: [
      { id: 'showcase', label: 'My showcase', go: () => window.sakuNavGo('showcase') },
      { id: 'friends', label: 'Friends', go: () => window.sakuNavGo('friends'), badgeClass: 'saku-friend-req-badge' },
      { id: 'account', label: 'Account', go: () => window.sakuNavGo('account') },
      { id: 'referral', label: 'Referral', go: () => window.sakuNavGo('referral'), badgeClass: 'ref-ready-badge' },
      { id: 'support', label: 'Help', go: () => window.sakuNavGo('support') }
    ] }
  ];
  /* Écran affiché → [espace, onglet]. Les écrans de partie masquent la rangée d'onglets. */
  const SCREEN = {
    hostRoomScreen: ['games', 'home'], joinRoomScreen: ['games', 'home'], gamesMenuScreen: ['games', 'rules'], leaderboardScreen: ['games', 'ranking'],
    arenaScreen: ['arena', ''],
    summonScreen: ['cards', 'summon'], collectionScreen: ['cards', 'collection'], marketScreen: ['cards', 'market'], encyclopediaScreen: ['cards', 'encyclopedia'],
    questsScreen: ['games', 'quests'], showcaseScreen: ['me', 'showcase'], accountScreen: ['me', 'account'], referralScreen: ['me', 'referral'],
    sakuFriendsScreen: ['me', 'friends'], sakuContestScreen: ['me', ''], supportScreen: ['me', 'support'], cardHomeScreen: ['cards', 'home']
  };
  const ROOM = new Set(['lobbyScreen', 'selectionScreen', 'spectateScreen', 'gameScreen', 'undercoverScreen', 'battleScreen', 'raceScreen', 'blurScreen', 'snapshotScreen', 'wordbombScreen', 'nicheScreen', 'bingoScreen', 'colorScreen', 'codenamesScreen', 'hotcoldScreen']);

  const icon = id => '<svg class="ic" aria-hidden="true"><use href="#' + id + '"/></svg>';
  function el(tag, attrs, html) { const n = document.createElement(tag); Object.keys(attrs || {}).forEach(k => n.setAttribute(k, attrs[k])); if (html != null) n.innerHTML = html; return n; }

  let current = { section: 'games', tab: 'home', room: false };

  function goSection(id) {
    if (id === 'games') window.sakuMobileGo('games');
    else if (id === 'cards') window.sakuMobileGo('cards');
    else if (id === 'arena') window.sakuNavGo('arena');
    else if (id === 'me') window.sakuNavGo('showcase');
  }
  function openProfile() {
    if (typeof sakuNavOpen === 'function') sakuNavOpen();
    if (window.sakuSocialTab) window.sakuSocialTab('menu');
    refreshProfileHead();
  }

  /* ---------- Barre du haut (ordinateur) ---------- */
  function buildTopTabs() {
    const bar = $('bottomBar'); if (!bar || $('sakuTopTabs')) return;
    const nav = el('nav', { id: 'sakuTopTabs', 'data-k-label': 'Sections', 'aria-label': L('Sections') });
    SECTIONS.forEach(s => {
      const b = el('button', { type: 'button', 'data-section': s.id }, icon(s.icon) + T(s.label));
      if (s.id === 'me') b.appendChild(el('span', { class: 'friend-badge saku-friend-req-badge', hidden: '' }));
      // Ordinateur : l'onglet Profil ouvre ses pages (la vitrine d'abord) ; le bouton menu garde les réglages.
      b.addEventListener('click', () => s.id === 'me' ? window.sakuNavGo('showcase') : goSection(s.id));
      nav.appendChild(b);
    });
    const brand = bar.querySelector('.desktop-brand');
    brand.after(nav);
    const menu = $('navMenuToggle');
    if (menu) { menu.dataset.kLabel = 'Menu'; menu.setAttribute('aria-label', L('Menu')); }
  }

  /* ---------- Rangée d'onglets de l'espace ---------- */
  function buildSubTabs() {
    if ($('sakuSubTabs')) return;
    const wrap = el('nav', { id: 'sakuSubTabs', 'data-k-label': 'Pages', 'aria-label': L('Pages') });
    SECTIONS.forEach(s => {
      if (!s.tabs.length) return;
      const row = el('div', { class: 'saku-subrow', 'data-section': s.id, hidden: '' });
      s.tabs.forEach(t => {
        const b = el('button', { type: 'button', 'data-tab': t.id }, T(t.label));
        if (t.badgeClass) b.appendChild(el('span', { class: 'friend-badge ' + t.badgeClass, hidden: '' }));
        if (t.badge) { const old = $(t.badge); if (old) b.appendChild(old); }
        b.addEventListener('click', t.go);
        row.appendChild(b);
      });
      wrap.appendChild(row);
    });
    $('bottomBar').after(wrap);
  }

  /* ---------- Barre du bas (téléphone) ---------- */
  function buildMobileNav() {
    const nav = $('mobilePrimaryNav'); if (!nav) return;
    nav.innerHTML = '';
    SECTIONS.forEach(s => {
      const pic = s.id === 'me' ? '<span class="saku-nav-ava" id="sakuNavAva">' + icon('i-user') + '</span>' : icon(s.icon);
      const b = el('button', { type: 'button', 'data-mobile-destination': s.id, 'data-section': s.id }, pic + T(s.label));
      if (s.id === 'me') b.appendChild(el('span', { class: 'friend-badge quest-ready-badge', hidden: '' }));
      b.addEventListener('click', () => goSection(s.id));
      nav.appendChild(b);
    });
  }

  /* Photo du joueur dans l'onglet Profil (téléphone) : la même que celle du bouton du compte, mise à jour avec lui. */
  function syncNavAvatar() {
    const box = $('sakuNavAva'); if (!box) return;
    const img = document.querySelector('#usernameBtn .ava img');
    const src = img && img.getAttribute('src');
    if (src) {
      if (!box.querySelector('img') || box.querySelector('img').getAttribute('src') !== src) {
        const im = document.createElement('img'); im.alt = ''; im.src = src;
        im.onerror = () => { box.innerHTML = icon('i-user'); box.classList.remove('has-pic'); };
        box.innerHTML = ''; box.appendChild(im);
      }
      box.classList.add('has-pic');
    } else if (box.classList.contains('has-pic') || !box.firstChild) { box.innerHTML = icon('i-user'); box.classList.remove('has-pic'); }
  }
  function watchAvatar() {
    const btn = $('usernameBtn'); syncNavAvatar();
    if (btn && window.MutationObserver) new MutationObserver(syncNavAvatar).observe(btn, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
  }

  /* ---------- Tiroir « Profil » ---------- */
  function buildDrawer() {
    const view = $('sideMenuView'); if (!view || view.dataset.simple) return;
    view.dataset.simple = '1';
    const oldSections = Array.from(view.querySelectorAll('details.side-nav-section'));
    const donate = view.querySelector('.side-nav-donate');
    const langRow = $('navLanguagePicker') && $('navLanguagePicker').closest('.nav-setting-row');

    /* Carte de joueur, puis 4 grandes tuiles (ce qu'on ouvre souvent), puis les réglages en liste. */
    const head = el('section', { id: 'sakuProfileHead', class: 'sk-id' });
    const tiles = el('div', { class: 'sk-tiles' });
    function tile(label, ic, fn, badgeClass, tone) {
      const b = el('button', { type: 'button', class: 'sk-tile', 'data-tone': tone },
        '<span class="sk-tile-ic">' + icon(ic) + '</span>' + T(label) + (badgeClass ? '<span class="friend-badge ' + badgeClass + '" hidden></span>' : ''));
      b.addEventListener('click', fn); return b;
    }
    tiles.appendChild(tile('Quests', 'i-trophy', () => window.sakuNavGo('quests'), 'quest-ready-badge', 'gold'));
    tiles.appendChild(tile('Friends', 'i-users', () => window.sakuNavGo('friends'), 'saku-friend-req-badge', 'ice'));
    tiles.appendChild(tile('Referral', 'i-heart', () => window.sakuNavGo('referral'), 'ref-ready-badge', 'mint'));
    tiles.appendChild(tile('Leaderboard', 'i-crown', () => { if (typeof sakuNavClose === 'function') sakuNavClose(false); window.sakuNavGo('ranking'); }, null, 'sakura'));

    const list = el('div', { class: 'sk-list' });
    const arrow = '<svg class="sk-chev" viewBox="0 0 20 20" aria-hidden="true"><path d="m8 6 4 4-4 4"/></svg>';
    function row(label, ic, fn) { const b = el('button', { type: 'button', class: 'sk-row' }, icon(ic) + T(label) + arrow); b.addEventListener('click', fn); return b; }
    list.appendChild(row('Account', 'i-user', () => window.sakuNavGo('account')));
    list.appendChild(row('Help', 'i-help', () => window.sakuNavGo('support')));

    /* Réglages directement dans le menu (plus de page Paramètres) : langue, graphisme, animations. */
    const prefs = el('section', { class: 'sk-prefs', 'aria-labelledby': 'skPrefsTitle' }, '<h3 id="skPrefsTitle">' + T('Display') + '</h3>');
    if (langRow) { langRow.classList.add('sk-lang'); prefs.appendChild(langRow); }
    function seg(label, ic, attr, opts, set) {
      const box = el('div', { class: 'sk-pref' }, '<span class="sk-pref-label">' + icon(ic) + T(label) + '</span>');
      const g = el('div', { class: 'sk-seg', role: 'group', 'data-k-label': label, 'aria-label': L(label) });
      opts.forEach(o => {
        const b = el('button', { type: 'button', ['data-pref-' + attr]: o[0], 'aria-pressed': 'false' }, T(o[1]));
        b.addEventListener('click', () => { set(o[0]); if (typeof sakuPreferencesSync === 'function') sakuPreferencesSync(); });
        g.appendChild(b);
      });
      box.appendChild(g); return box;
    }
    prefs.appendChild(seg('Graphics', 'i-sparkle', 'gfx', [['high', 'High'], ['medium', 'Medium'], ['low', 'Low']], v => { if (typeof sakuSetGfx === 'function') sakuSetGfx(v); }));
    prefs.appendChild(seg('Animations', 'i-layers', 'motion', [['on', 'Enabled'], ['reduce', 'Reduced']], v => { if (typeof sakuSetMotion === 'function') sakuSetMotion(v); }));
    // Plus d'option « selon l'appareil » : un réglage resté sur « auto » prend la valeur que l'appareil donnait.
    try { if ((localStorage.getItem('saku-motion') || 'auto') === 'auto' && typeof sakuSetMotion === 'function') sakuSetMotion(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduce' : 'on'); } catch (e) {}

    const keep = el('div', { class: 'saku-nav-legacy', hidden: '' });
    oldSections.forEach(x => keep.appendChild(x));
    view.prepend(head); head.after(tiles); tiles.after(prefs); prefs.after(list);
    if (typeof sakuPreferencesSync === 'function') sakuPreferencesSync();
    const foot = el('div', { class: 'saku-drawer-foot' });
    if (donate) {
      donate.classList.add('saku-donate-small');
      const sub = donate.querySelector('.side-nav-donate-text small'); if (sub) sub.innerHTML = T('Help the site');
      const ttl = donate.querySelector('.side-nav-donate-text b'); if (ttl) ttl.innerHTML = T('Back Sakugame');
      foot.appendChild(donate);
    }
    // Bas du menu : concours TikTok et Soutenir sur une ligne, Discord sur toute la largeur en dessous.
    const contest = el('button', { type: 'button', class: 'side-nav-donate saku-contest-link' },
      '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14.5 3c.4 2.4 1.9 3.9 4.5 4.1v3.1c-1.6 0-3-.5-4.4-1.4v6.4a5.7 5.7 0 1 1-5.7-5.7c.3 0 .6 0 .9.1v3.2a2.6 2.6 0 1 0 1.8 2.4V3z"/></svg>' +
      '<span class="side-nav-donate-text"><b>' + T('TikTok contest') + '</b><small>' + T('Win a gem') + '</small></span>');
    contest.addEventListener('click', () => window.sakuNavGo('contest'));
    foot.prepend(contest);
    foot.appendChild(el('a', { class: 'side-nav-donate saku-discord-link', href: 'https://discord.gg/Uh26KzWMzm', target: '_blank', rel: 'noopener' },
      icon('i-discord') + '<span class="side-nav-donate-text"><b data-noi18n>Discord</b><small>' + T('Our server') + '</small></span>'));
    view.appendChild(foot);
    view.appendChild(keep);
  }
  function refreshProfileHead() {
    const head = $('sakuProfileHead'); if (!head) return;
    let me = null; try { me = window.sakuArenaBridge && window.sakuArenaBridge.me(); } catch (e) {}
    const signed = !!(me && me.signedIn), bar = $('bottomBar'); let login = $('sakuTopLogin');
    if (bar && !login) { login = el('button', { type: 'button', id: 'sakuTopLogin' }, icon('i-discord') + '<span>' + T('Sign in') + '</span>'); login.addEventListener('click', () => { if (typeof openAuthModal === 'function') openAuthModal(); }); const mb = bar.querySelector('.nav-menu-toggle'); if (mb) mb.before(login); else bar.appendChild(login); }
    if (login) login.hidden = signed;
    const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const txt = id => { const n = $(id); const v = n && n.textContent.trim(); return v && v !== '—' ? v : ''; };
    const ava = me && me.avatar ? '<img src="' + esc(me.avatar) + '" alt="">' : icon('i-user');
    if (signed) {
      const lvl = (txt('playerPopLevel').match(/\d+/) || [''])[0], coins = txt('playerPopCoins');
      const bar = document.querySelector('#accountProgress .progress-bar span'), pc = bar ? parseFloat(bar.style.width) || 0 : 0;
      head.className = 'sk-id sk-id-link';
      head.innerHTML = '<span class="sk-id-ava">' + ava + (lvl ? '<b class="sk-id-lvl">' + esc(lvl) + '</b>' : '') + '</span>' +
        '<div class="sk-id-main"><strong data-noi18n>' + esc(me.name || '') + '</strong>' +
        (coins ? '<span class="sk-id-coins"><img src="summon-machines/coin.svg" alt=""> <span data-noi18n>' + esc(coins) + '</span></span>' : '') +
        (lvl ? '<span class="sk-id-xp" aria-hidden="true"><i style="width:' + Math.max(4, Math.min(100, pc)) + '%"></i></span>' : '') + '</div>' +
        '<span class="sk-id-go" aria-hidden="true"><svg viewBox="0 0 20 20"><path d="m8 6 4 4-4 4"/></svg></span>';
      // Toute l'étiquette mène à la vitrine du joueur.
      head.setAttribute('role', 'link'); head.tabIndex = 0; head.setAttribute('aria-label', (me.name || '') + ' — ' + L('My showcase'));
      head.onclick = () => window.sakuNavGo('showcase');
      head.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); window.sakuNavGo('showcase'); } };
    } else {
      head.className = 'sk-id guest'; head.removeAttribute('role'); head.removeAttribute('tabindex'); head.removeAttribute('aria-label'); head.onclick = null; head.onkeydown = null;
      head.innerHTML = '<span class="sk-id-ava">' + icon('i-user') + '</span><div class="sk-id-main"><strong>' + T('Guest') + '</strong><small>' + T('Sign in to keep your cards and progress.') + '</small></div>' +
        '<button type="button" class="sk-id-login">' + icon('i-discord') + T('Continue with Discord') + '</button>';
      head.querySelector('button').addEventListener('click', () => { if (typeof sakuNavClose === 'function') sakuNavClose(false); if (typeof openAuthModal === 'function') openAuthModal(); });
    }
  }

  /* ---------- Accueil « Jouer » : l'affiche ----------
     Une grande affiche montre le jeu choisi (son icône en géant, sa couleur), la rangée des 8 jeux juste dessous.
     À droite : le ticket « Rejoindre un salon » (4 cases pour le code) et le tableau de missions. */
  const GAME_TONE = { guesswho: '#4fa8ff', undercover: '#9277f2', battle: '#f2b33b', race: '#f06a4a', blur: '#3fc7a0', hotcold: '#e85b86', codenames: '#d46bdc', snapshot: '#86c94f', wordbomb: '#e0354b', niche: '#3cc8dc', bingo: '#7d8ff5', color: '#6fa8f5' };
  function buildHomeJoin() {
    const shell = document.querySelector('#homepageScreen .home-shell'); if (!shell || $('sakuHomeJoin')) return;
    const dash = shell.querySelector('.game-dashboard'), stage = shell.querySelector('.game-selected'),
      picker = shell.querySelector('.game-picker'), quests = shell.querySelector('.home-quest-board');
    if (!stage || !picker) return;
    const play = el('div', { class: 'sk-play' });
    const main = el('section', { class: 'sk-play-main', 'aria-labelledby': 'homeGameName' });
    const side = el('div', { class: 'sk-play-side' });

    stage.classList.add('sk-stage');
    const mark = el('span', { class: 'sk-stage-mark', 'aria-hidden': 'true' }, '<svg><use id="sakuStageMark" href="#i-game-guesswho"/></svg>');
    stage.prepend(mark);
    picker.classList.add('sk-rail');
    main.appendChild(stage); main.appendChild(picker);

    const form = el('form', { id: 'sakuHomeJoin', class: 'sk-ticket', autocomplete: 'off' },
      '<div class="sk-ticket-head"><span class="sk-ticket-ic">' + icon('i-door') + '</span><div><h2>' + T('Join Room') + '</h2><p>' + T('Got a code? Join your friends') + '</p></div></div>' +
      '<label class="sk-code"><input id="sakuHomeJoinCode" maxlength="4" data-k-label="Room code" aria-label="' + L('Room code') + '" spellcheck="false" autocapitalize="characters" autocomplete="off">' +
      '<span class="sk-cells" aria-hidden="true"><i></i><i></i><i></i><i></i></span></label>' +
      '<button type="submit" class="sk-ticket-go">' + T('Join') + '<svg class="saku-arrow-icon saku-arrow-small" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m0 0-6-6m6 6-6 6"/></svg></button>' +
      '<div class="sk-or" aria-hidden="true"><span>' + T('or') + '</span></div>');
    const input = form.querySelector('input'), cells = form.querySelectorAll('.sk-cells i');
    const paintCells = () => { const v = input.value; cells.forEach((c, i) => { c.textContent = v[i] || ''; c.classList.toggle('on', document.activeElement === input && i === Math.min(v.length, 3)); }); form.classList.toggle('full', v.length === 4); };
    input.addEventListener('input', () => { input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); paintCells(); });
    ['focus', 'blur', 'keyup', 'click'].forEach(ev => input.addEventListener(ev, paintCells));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const code = input.value.trim().toUpperCase();
      if (code.length !== 4) { const i = $('joinRoomInput'); if (i) i.value = code; window.sakuNavGo('join'); return; }
      if (typeof joinRoomByCode === 'function') joinRoomByCode(code);
    });
    // Parcourir les salons publics : dans le même ticket que le code, en bouton plein bien visible,
    // pour qu'on comprenne qu'on peut rejoindre une partie sans invitation.
    const browse = el('button', { type: 'button', class: 'sk-browse' },
      '<span class="sk-browse-ic"><svg class="ic sk-door-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4.5A1.5 1.5 0 0 1 6.5 3h8A1.5 1.5 0 0 1 16 4.5V21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M5 21l6.2-1.6V6.2L5 4.6" fill="currentColor" opacity=".9"/><circle cx="9.4" cy="13" r=".9" fill="#ffd98a"/><path d="M18.5 8.5l2-1.2M18.8 12h2.4M18.5 15.5l2 1.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M3 21h15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></span><span class="sk-browse-txt">' + T('Browse public rooms') + '<small>' + T('No code? Open games are waiting') + '</small></span><span class="sk-browse-live" id="sakuBrowseCount" hidden></span>' +
      '<svg class="saku-arrow-icon saku-arrow-small" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m0 0-6-6m6 6-6 6"/></svg>');
    browse.addEventListener('click', () => window.sakuNavGo('join'));
    form.appendChild(browse);
    side.appendChild(form);
    if (quests) side.appendChild(quests);
    play.appendChild(main); play.appendChild(side);
    shell.appendChild(play);
    if (dash) dash.hidden = true;

    const select = window.sakuHomeGameSelect;
    if (typeof select === 'function') {
      window.sakuHomeGameSelect = function (key) {
        const r = select.apply(this, arguments);
        const tone = GAME_TONE[key] || '#9fd8ff';
        play.style.setProperty('--tone', tone);
        const m = $('sakuStageMark'); if (m) m.setAttribute('href', '#i-game-' + key);
        stage.classList.remove('sk-swap'); void stage.offsetWidth; stage.classList.add('sk-swap');
        return r;
      };
      const cur = document.querySelector('[data-home-game][aria-pressed="true"]');
      window.sakuHomeGameSelect(cur ? cur.dataset.homeGame : 'guesswho');
    }
  }

  /* ---------- Accueil « Cartes » : le grimoire ----------
     En haut, le portail en grand (tout le bloc est cliquable, avec une flèche).
     En dessous, trois portes : Mes cartes (avec deux cartes en éventail), Marché, Encyclopédie. */
  function buildCardHome() {
    const home = document.querySelector('#homepageScreen .card-home'); if (!home || home.dataset.simple) return;
    home.dataset.simple = '1';
    home.querySelectorAll('.card-home-shortcuts button').forEach(b => {
      const on = b.getAttribute('onclick') || '';
      if (/showShowcase|sakuArenaBridge|sakuNavGo\('(arena|showcase)'\)/.test(on)) b.remove();
    });
    const layout = home.querySelector('.card-home-layout'), summon = home.querySelector('.card-home-summon'),
      coll = home.querySelector('.card-home-collection'), shortcuts = home.querySelector('.card-home-shortcuts');
    if (!layout || !summon) return;
    layout.classList.add('sk-cards');
    summon.classList.add('saku-pack-link', 'sk-portal');
    summon.appendChild(el('span', { class: 'saku-pack-arrow', 'aria-hidden': 'true' }, '<svg class="saku-arrow-icon saku-arrow-small" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M8 6h10v10"/></svg>'));
    summon.addEventListener('click', e => { if (e.target.closest('button')) return; window.sakuNavGo('summon'); });
    const doors = el('div', { class: 'sk-doors' });
    if (coll) { coll.classList.add('sk-door', 'sk-door-coll'); doors.appendChild(coll); }
    if (shortcuts) Array.from(shortcuts.querySelectorAll('button')).forEach(b => { b.classList.add('sk-door'); doors.appendChild(b); });
    const right = home.querySelector('.card-home-right'); if (right) right.hidden = true;
    layout.appendChild(doors);
  }

  /* ---------- Jauge de recharge des packs gratuits (bouton des packs, barre du haut) ----------
     Un pack revient toutes les 12 minutes : la jauge se remplit jusqu'au prochain pack. Pleine et dorée quand
     tous les packs sont là. L'infobulle donne le temps restant. */
  const REFILL = 12 * 60 * 1000;
  function buildDrawGauge() {
    const btn = $('topBalDraws'); if (!btn || btn.querySelector('.sk-draw-gauge')) return;
    btn.classList.add('sk-draw-btn');
    btn.appendChild(el('span', { class: 'sk-draw-gauge', 'aria-hidden': 'true' }, '<i></i>'));
    const tick = () => {
      const st = window.sakuFreeDrawState && window.sakuFreeDrawState(), bar = btn.querySelector('.sk-draw-gauge i');
      if (!st) { btn.classList.remove('sk-draw-full', 'sk-draw-filling'); bar.style.width = '0%'; return; }
      const full = st.available >= st.max;
      let pc = 100, left = 0;
      if (!full) { left = Math.max(0, st.nextAt - Date.now()); pc = Math.max(0, Math.min(100, 100 - left / REFILL * 100)); }
      bar.style.width = pc.toFixed(1) + '%';
      btn.classList.toggle('sk-draw-full', full); btn.classList.toggle('sk-draw-filling', !full);
      const val = st.available + '/' + st.max + (st.bonus ? ' +' + st.bonus : '');
      const m = Math.floor(left / 60000), sec = Math.floor(left % 60000 / 1000);
      const tip = L('Free packs') + ' · ' + val + (full ? ' · ' + L('All packs are ready') : ' · ' + L('Next pack in') + ' ' + m + ':' + String(sec).padStart(2, '0'));
      if (btn.title !== tip) { btn.title = tip; btn.setAttribute('aria-label', tip); }
    };
    tick(); setInterval(tick, 1000);
  }

  /* Fil d'Ariane « SAKUGAME / … » des pages : les onglets le remplacent. */
  function crumbs() {
    document.querySelectorAll('.screen span, .screen p, .screen small').forEach(n => {
      if (!n.children.length && /^SAKUGAME\s*[\/·]/.test(n.textContent.trim())) n.classList.add('saku-crumb');
    });
  }

  /* ---------- État : quel espace, quel onglet ---------- */
  function paint() {
    const { section, tab, room } = current;
    document.body.dataset.sakuSection = section;
    document.body.classList.toggle('saku-in-room', room);
    document.querySelectorAll('#sakuTopTabs [data-section], #mobilePrimaryNav [data-section]').forEach(b => {
      if (b.dataset.section === section && !room) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    const sub = $('sakuSubTabs');
    let shown = false;
    if (sub) sub.querySelectorAll('.saku-subrow').forEach(r => {
      const on = r.dataset.section === section && !room;
      r.hidden = !on; shown = shown || on;
      r.querySelectorAll('[data-tab]').forEach(b => { if (on && b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      if (on) { const a = r.querySelector('[aria-current]'); if (a && a.scrollIntoView && mobile()) a.scrollIntoView({ block: 'nearest', inline: 'center' }); }
    });
    document.body.classList.toggle('saku-has-subtabs', shown);
  }
  function fromScreen(id) {
    if (ROOM.has(id)) { current.room = true; current.section = 'games'; current.tab = ''; }
    else if (id === 'homepageScreen') { current.room = false; current.section = 'games'; current.tab = 'home'; }
    else if (SCREEN[id]) { current.room = false; current.section = SCREEN[id][0]; current.tab = SCREEN[id][1]; }
    paint();
  }

  /* ---------- Trois pages d'accueil distinctes ----------
     Jouer (#/home), Cartes (#/cards) et Arena (#/arena) sont trois écrans séparés, chacun avec son adresse :
     le bouton Retour du navigateur passe de l'un à l'autre, et un rechargement garde la page. */
  function splitHomes() {
    const scr = $('cardHomeScreen'), home = document.querySelector('#homepageScreen .card-home');
    if (scr && home) scr.appendChild(home);
  }
  const OWN_ROUTES = { arena: ['room', 'arenaScreen'], cards: ['cardhome', 'cardHomeScreen'], cardhome: ['cardhome', 'cardHomeScreen'], concours: ['concours', 'sakuContestScreen'], contest: ['concours', 'sakuContestScreen'] };
  // Pages du menu Arena : #/arena/regles, #/arena/rangs…
  const ARENA_SUB = { regles: 'rules', rangs: 'ranks', recompenses: 'rewards', historique: 'history', parametres: 'settings', tutoriel: 'tuto', decks: 'deck' };
  const ARENA_SLUG = Object.fromEntries(Object.entries(ARENA_SUB).map(([k, v]) => [v, k]));
  let arenaRouting = false;
  const subOf = () => ((location.hash || '').replace(/^#\/?/, '').split('/')[1]) || '';
  window.sakuArenaRoute = function (screen) {
    const sc = $('arenaScreen'); if (!sc || !sc.classList.contains('active')) return;
    const h = '#/arena' + (ARENA_SLUG[screen] ? '/' + ARENA_SLUG[screen] : '');
    if (screen === 'game' || screen === 'duel' || screen === 'search' || screen === 'friendly') return;
    if (location.hash !== h) { try { history.pushState(history.state, '', h); } catch (e) {} }
  };
  const routeOf = () => ((location.hash || '').replace(/^#\/?/, '').split('/')[0]) || 'home';
  function setHash(h) { try { history.replaceState(history.state, '', '#/' + h); } catch (e) {} }
  // Ouvre une de ces pages depuis l'adresse sans ajouter d'entrée à l'historique (le routeur du site
  // n'ajoute rien quand l'adresse correspond déjà à l'écran demandé).
  function openRoute(r) {
    const o = OWN_ROUTES[r]; if (!o) return false;
    if (o[1] === 'arenaScreen') {
      if (arenaRouting) return true;
      arenaRouting = true; setTimeout(() => { arenaRouting = false; }, 300);
      const sub = ARENA_SUB[subOf()], sc = $('arenaScreen');
      setHash('arena' + (sub ? '/' + subOf() : ''));
      if (!sc || !sc.classList.contains('active')) window.sakuNavGo('arena');
      let cur = null; try { cur = $('arenaFrame') && $('arenaFrame').contentDocument.body.dataset.screen; } catch (e) {}
      if (window.sakuArenaOpenScreen && cur !== (sub || 'menu') && !(cur === 'game' && !sub)) window.sakuArenaOpenScreen(sub || 'menu');
      return true;
    }
    setHash(o[0]);
    if (false) {} else if (o[1] === 'sakuContestScreen') { if (window.sakuContestPage) window.sakuContestPage.open(); } else window.sakuMobileGo('cards');
    return true;
  }
  window.addEventListener('hashchange', e => { if (OWN_ROUTES[routeOf()]) { e.stopImmediatePropagation(); openRoute(routeOf()); } }, true);
  document.addEventListener('saku-screen-show', e => {
    if (e.detail === 'arenaScreen' && routeOf() !== 'arena') setHash('arena');
    else if (e.detail === 'cardHomeScreen' && routeOf() !== 'cards') setHash('cards');
    else if (e.detail === 'sakuContestScreen') setTimeout(() => { if (routeOf() !== 'concours') setHash('concours'); }, 0);
  });
  const bootRoute = routeOf();

  function init() {
    if (!$('bottomBar') || typeof window.sakuMobileGo !== 'function') return;
    buildTopTabs(); buildSubTabs(); buildMobileNav(); buildDrawer(); buildHomeJoin(); buildCardHome(); splitHomes(); buildDrawGauge(); watchAvatar();
    crumbs();
    const tabBtn = $('sideMenuTab'); if (tabBtn) tabBtn.innerHTML = T('Profile');

    /* L'accueil sépare Jeux et Cartes partout (avant : sur téléphone seulement). */
    const mobileGo = window.sakuMobileGo;
    window.sakuMobileGo = function (section) {
      if (section === 'cards') {
        if (typeof sakuNavClose === 'function') sakuNavClose(false);
        document.body.classList.remove('mobile-cards-home');
        showScreen('cardHomeScreen');
        if (typeof sakuCardHomeRefresh === 'function') sakuCardHomeRefresh();
        window.scrollTo({ top: 0, behavior: 'auto' });
        fromScreen('cardHomeScreen');
        return;
      }
      mobileGo(section); fromScreen('homepageScreen');
    };
    window.showCardHome = function () { window.sakuMobileGo('cards'); };
    window.goHome = function () { window.sakuMobileGo('games'); };
    window.sakuMobileBrandHome = function () { window.sakuMobileGo('games'); };
    /* Plus de page Paramètres : les réglages sont dans le menu. Les amis ont leur page. */
    const navGo = window.sakuNavGo;
    window.sakuNavGo = function (dest) {
      if (dest === 'settings') { openProfile(); return; }
      if (dest === 'contest') { if (window.sakuContestPage) { window.sakuContestPage.open(); setTimeout(() => setHash('concours'), 0); } return; }
      if (dest === 'friends') { if (typeof sakuNavClose === 'function') sakuNavClose(false); if (window.sakuFriendsPage) window.sakuFriendsPage.open(); return; }
      return navGo.apply(this, arguments);
    };
    window.showPreferencesPage = openProfile;
    const socialTab = window.sakuSocialTab;
    if (typeof socialTab === 'function') window.sakuSocialTab = function (which) {
      if (which === 'friends') { window.sakuNavGo('friends'); return; }
      return socialTab.apply(this, arguments);
    };
    const navOpen = window.sakuNavOpen;
    if (typeof navOpen === 'function') window.sakuNavOpen = function () { const r = navOpen.apply(this, arguments); refreshProfileHead(); return r; };
    document.addEventListener('saku-screen-show', e => { fromScreen(e.detail); setTimeout(crumbs, 300); });
    const active = document.querySelector('.screen.active');
    fromScreen(active ? active.id : 'homepageScreen');
    if (OWN_ROUTES[bootRoute]) setTimeout(() => openRoute(bootRoute), 0);
    refreshProfileHead();
    window.addEventListener('saku-lang-change', () => { relabel(); refreshProfileHead(); paint(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0)); else setTimeout(init, 0);
})();
