/* Sakugame — page Amis.
   Une vraie page dans l'espace Profil (remplace l'onglet « Amis » du tiroir) :
   • ajouter un joueur (recherche par pseudo), voir ses amis, ses demandes reçues et envoyées, ses joueurs bloqués ;
   • une fiche par ami : niveau, collection, victoires, cartes de sa vitrine, et les actions (vitrine, échange,
     inviter dans mon salon, favori, retirer, bloquer).
   Tout passe par les fonctions serveur existantes (social_list, social_search, social_action, showcase_get,
   notif_room_invite) : ce fichier n'écrit rien lui-même. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const DICT = {
    'Friends': { fr: 'Amis', es: 'Amigos' },
    'Play, trade and compare collections with the players you know.': { fr: 'Joue, échange et compare tes collections avec les joueurs que tu connais.', es: 'Juega, intercambia y compara colecciones con los jugadores que conoces.' },
    'Add a friend': { fr: 'Ajouter un ami', es: 'Añadir un amigo' },
    'Search a player by name…': { fr: 'Cherche un joueur par son pseudo…', es: 'Busca un jugador por su nombre…' },
    'Type at least 2 characters.': { fr: 'Tape au moins 2 caractères.', es: 'Escribe al menos 2 caracteres.' },
    'Searching…': { fr: 'Recherche…', es: 'Buscando…' },
    'No players found.': { fr: 'Aucun joueur trouvé.', es: 'No se encontró ningún jugador.' },
    'Requests': { fr: 'Demandes', es: 'Solicitudes' },
    'Blocked': { fr: 'Bloqués', es: 'Bloqueados' },
    'Filter my friends': { fr: 'Filtrer mes amis', es: 'Filtrar mis amigos' },
    'Favorites': { fr: 'Favoris', es: 'Favoritos' },
    'All friends': { fr: 'Tous mes amis', es: 'Todos mis amigos' },
    'No friends yet': { fr: 'Pas encore d’amis', es: 'Todavía no tienes amigos' },
    'Search a player above and send a request. They appear here once they accept.': { fr: 'Cherche un joueur ci-dessus et envoie-lui une demande. Il apparaît ici dès qu’il accepte.', es: 'Busca un jugador arriba y envíale una solicitud. Aparecerá aquí cuando acepte.' },
    'No friend matches this name.': { fr: 'Aucun ami ne correspond à ce nom.', es: 'Ningún amigo coincide con este nombre.' },
    'Received': { fr: 'Reçues', es: 'Recibidas' },
    'Sent': { fr: 'Envoyées', es: 'Enviadas' },
    'No request received.': { fr: 'Aucune demande reçue.', es: 'No has recibido solicitudes.' },
    'No request sent.': { fr: 'Aucune demande envoyée.', es: 'No has enviado solicitudes.' },
    'No blocked players.': { fr: 'Aucun joueur bloqué.', es: 'No hay jugadores bloqueados.' },
    'Blocked players cannot see your showcase, invite you or send you requests.': { fr: 'Les joueurs bloqués ne voient plus ta vitrine et ne peuvent plus t’inviter ni t’envoyer de demande.', es: 'Los jugadores bloqueados no ven tu escaparate ni pueden invitarte o enviarte solicitudes.' },
    'Add': { fr: 'Ajouter', es: 'Añadir' },
    'Request sent': { fr: 'Demande envoyée', es: 'Solicitud enviada' },
    'Friend': { fr: 'Ami', es: 'Amigo' },
    'Accept': { fr: 'Accepter', es: 'Aceptar' },
    'Decline': { fr: 'Refuser', es: 'Rechazar' },
    'Cancel': { fr: 'Annuler', es: 'Cancelar' },
    'Unblock': { fr: 'Débloquer', es: 'Desbloquear' },
    'Block': { fr: 'Bloquer', es: 'Bloquear' },
    'Remove from friends': { fr: 'Retirer de mes amis', es: 'Quitar de mis amigos' },
    'Add to favorites': { fr: 'Ajouter aux favoris', es: 'Añadir a favoritos' },
    'Remove from favorites': { fr: 'Retirer des favoris', es: 'Quitar de favoritos' },
    'View showcase': { fr: 'Voir la vitrine', es: 'Ver el escaparate' },
    'Propose a trade': { fr: 'Proposer un échange', es: 'Proponer un intercambio' },
    'Invite to my room': { fr: 'Inviter dans mon salon', es: 'Invitar a mi sala' },
    'Invitation sent!': { fr: 'Invitation envoyée !', es: '¡Invitación enviada!' },
    'Level': { fr: 'Niveau', es: 'Nivel' },
    'Cards': { fr: 'Cartes', es: 'Cartas' },
    'Wins': { fr: 'Victoires', es: 'Victorias' },
    'Best game': { fr: 'Jeu préféré', es: 'Juego favorito' },
    'Showcase': { fr: 'Vitrine', es: 'Escaparate' },
    'No card in the showcase yet.': { fr: 'Aucune carte dans sa vitrine pour l’instant.', es: 'Todavía no hay cartas en su escaparate.' },
    'Pick a friend to see their profile.': { fr: 'Choisis un ami pour voir son profil.', es: 'Elige un amigo para ver su perfil.' },
    'Loading…': { fr: 'Chargement…', es: 'Cargando…' },
    'Profile unavailable.': { fr: 'Profil indisponible.', es: 'Perfil no disponible.' },
    'Close': { fr: 'Fermer', es: 'Cerrar' },
    'Sign in to find your friends': { fr: 'Connecte-toi pour retrouver tes amis', es: 'Inicia sesión para encontrar a tus amigos' },
    'Friends, requests and trades are saved on your account.': { fr: 'Amis, demandes et échanges sont enregistrés sur ton compte.', es: 'Amigos, solicitudes e intercambios se guardan en tu cuenta.' },
    'Continue with Discord': { fr: 'Continuer avec Discord', es: 'Continuar con Discord' },
    'Block this player? They will be removed from your friends.': { fr: 'Bloquer ce joueur ? Il sera retiré de tes amis.', es: '¿Bloquear a este jugador? Se quitará de tus amigos.' },
    'Remove this player from your friends?': { fr: 'Retirer ce joueur de tes amis ?', es: '¿Quitar a este jugador de tus amigos?' },
    'Could not load friends.': { fr: 'Impossible de charger tes amis.', es: 'No se pudieron cargar tus amigos.' },
    'Action could not be saved. Please try again.': { fr: 'L’action n’a pas pu être enregistrée. Réessaie.', es: 'No se pudo guardar la acción. Inténtalo de nuevo.' },
    'Unable to add this player.': { fr: 'Impossible d’ajouter ce joueur.', es: 'No se puede añadir a este jugador.' },
    'This request is no longer available.': { fr: 'Cette demande n’est plus disponible.', es: 'Esta solicitud ya no está disponible.' },
    'Too many pending requests.': { fr: 'Trop de demandes en attente.', es: 'Demasiadas solicitudes pendientes.' },
    'Friend limit reached.': { fr: 'Nombre maximum d’amis atteint.', es: 'Límite de amigos alcanzado.' },
    'This player cannot receive requests right now.': { fr: 'Ce joueur ne peut pas recevoir de demande pour le moment.', es: 'Este jugador no puede recibir solicitudes ahora.' },
    'wants to be your friend': { fr: 'veut devenir ton ami', es: 'quiere ser tu amigo' },
    'waiting for an answer': { fr: 'en attente de réponse', es: 'esperando respuesta' },
    'View profile': { fr: 'Voir le profil', es: 'Ver perfil' },
    'More actions': { fr: 'Plus d’actions', es: 'Más acciones' }
  };
  const GAMES = { classic: 'Detective', undercover: 'Undercover', battle: 'Wanted!', race: 'Race', blur: 'Blur Guess', hotcold: 'Cold Case', codenames: 'Code Names', snapshot: 'Snapshot!', wordbomb: 'Wordbomb', niche: 'Niche!', bingo: 'Bingo', color: 'Color Guess' };
  function lang() { try { return (window.SAKU_I18N && SAKU_I18N.lang) || 'en'; } catch (e) { return 'en'; } }
  function L(k) { const l = lang(); if (l === 'en') return k; if (DICT[k] && DICT[k][l]) return DICT[k][l]; try { return (window.SAKU_I18N && SAKU_I18N.t(k)) || k; } catch (e) { return k; } }
  const esc = x => String(x == null ? '' : x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = id => '<svg class="ic" aria-hidden="true"><use href="#' + id + '"/></svg>';
  const rpc = (n, a) => window.sakuRpc ? window.sakuRpc(n, a || {}) : Promise.reject(new Error('offline'));
  function me() { try { return typeof sakuMyDcId === 'function' ? sakuMyDcId() : null; } catch (e) { return null; } }
  function signed() { try { return !!(typeof currentAccount !== 'undefined' && currentAccount) && UUID.test(String(me() || '')); } catch (e) { return false; } }

  let social = { friends: [], incoming: [], outgoing: [], blocked: [] }, loaded = false, loadingFor = null;
  let tab = 'friends', filter = '', picked = null, results = [], resultsFor = '', searchSeq = 0, searchTimer = null, msg = '';
  const busy = new Set(), profiles = new Map();

  function setSocial(s) {
    s = s && typeof s === 'object' ? s : {};
    const ok = l => (Array.isArray(l) ? l : []).filter(c => c && UUID.test(String(c.id)) && c.id !== me());
    social = { friends: ok(s.friends), incoming: ok(s.incoming), outgoing: ok(s.outgoing), blocked: ok(s.blocked) };
    loaded = true; badges();
  }
  function badges() {
    const n = signed() ? social.incoming.length : 0;
    document.querySelectorAll('.saku-friend-req-badge').forEach(b => { b.hidden = !n; b.textContent = String(n); });
  }
  async function load(force) {
    if (!signed()) { social = { friends: [], incoming: [], outgoing: [], blocked: [] }; loaded = false; badges(); render(); return; }
    const who = me(); if (!force && loaded && loadingFor === who) { render(); return; }
    loadingFor = who;
    try { const s = await rpc('social_list'); if (me() !== who) return; setSocial(s); msg = ''; }
    catch (e) { msg = 'Could not load friends.'; }
    render();
  }

  /* ---------- page ---------- */
  function build() {
    if ($('sakuFriendsScreen')) return;
    const anchor = $('supportScreen'); if (!anchor) return;
    const sc = document.createElement('div'); sc.className = 'screen'; sc.id = 'sakuFriendsScreen';
    sc.innerHTML = '<main class="skf" aria-labelledby="skfTitle">' +
      '<header class="skf-head"><div><h1 id="skfTitle" data-fk="Friends"></h1><p data-fk="Play, trade and compare collections with the players you know."></p></div></header>' +
      '<div id="skfBody"></div></main>';
    anchor.after(sc);
    sc.addEventListener('click', onClick);
    sc.addEventListener('input', onInput);
    sc.addEventListener('submit', e => { e.preventDefault(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && picked && sc.classList.contains('active') && matchMedia('(max-width:900px)').matches) { picked = null; render(); } });
  }
  function labels() { document.querySelectorAll('#sakuFriendsScreen [data-fk]').forEach(n => { n.textContent = L(n.dataset.fk); }); }

  function ava(c, size) {
    const src = c && c.avatar && /^https:\/\//i.test(String(c.avatar)) ? String(c.avatar) : '';
    const letter = esc(String(c && c.name || '?').trim().charAt(0).toUpperCase() || '?');
    return '<span class="skf-ava' + (size ? ' ' + size : '') + '">' + (src ? '<img src="' + esc(src) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '<b>' + letter + '</b></span>';
  }
  const tag = id => '#' + String(id).slice(-4);
  const small = () => matchMedia('(max-width:900px)').matches;
  /* Téléphone : la fiche de l'ami s'ouvre dans un panneau posé sur la page (au-dessus de la barre du bas). */
  function sheet() {
    let sh = $('skfSheet');
    if (!sh) {
      sh = document.createElement('div'); sh.id = 'skfSheet'; sh.className = 'skf-sheet'; sh.hidden = true;
      sh.innerHTML = '<div class="skf-sheet-bg" data-skf="unpick"></div><div class="skf-sheet-body" role="dialog" aria-modal="true"></div>';
      document.body.appendChild(sh); sh.addEventListener('click', onClick);
    }
    return sh;
  }
  function hydrate(root) {
    if (!root) return;
    root.querySelectorAll('image[data-saku-src]').forEach(im => {
      if (window.sakuLoadCardImage) window.sakuLoadCardImage(im);
      else { im.setAttribute('href', im.getAttribute('data-saku-src')); im.removeAttribute('data-saku-src'); }
    });
  }
  function paintDetail() {
    const side = document.querySelector('#sakuFriendsScreen .skf-side'), sh = sheet(), body = sh.querySelector('.skf-sheet-body');
    const onPage = $('sakuFriendsScreen') && $('sakuFriendsScreen').classList.contains('active');
    if (small()) {
      if (side) side.innerHTML = '';
      const show = !!(picked && onPage);
      sh.hidden = !show; document.body.classList.toggle('skf-sheet-open', show);
      body.innerHTML = show ? detailHtml() : ''; hydrate(body);
    } else {
      sh.hidden = true; document.body.classList.remove('skf-sheet-open'); body.innerHTML = '';
      if (side) { side.innerHTML = detailHtml(); hydrate(side); }
    }
  }

  function render() {
    const body = $('skfBody'); if (!body) return;
    labels();
    if (!signed()) {
      body.innerHTML = '<section class="skf-guest"><span class="skf-guest-ic">' + icon('i-users') + '</span><h2>' + esc(L('Sign in to find your friends')) + '</h2><p>' + esc(L('Friends, requests and trades are saved on your account.')) + '</p>' +
        '<button type="button" class="skf-btn discord" data-skf="login">' + icon('i-discord') + esc(L('Continue with Discord')) + '</button></section>';
      return;
    }
    const keepFocus = document.activeElement && document.activeElement.id;
    const caret = document.activeElement && document.activeElement.selectionStart;
    const q = ($('skfSearch') && $('skfSearch').value) || '';
    const counts = { friends: social.friends.length, requests: social.incoming.length + social.outgoing.length, blocked: social.blocked.length };
    const tabBtn = (k, label, n, alert) => '<button type="button" role="tab" data-skf="tab" data-v="' + k + '" aria-selected="' + (tab === k) + '">' + esc(L(label)) +
      '<span class="skf-count' + (alert ? ' alert' : '') + '">' + n + '</span></button>';
    body.innerHTML =
      '<div class="skf-grid' + (picked ? ' has-pick' : '') + '">' +
      '<section class="skf-main">' +
        '<form class="skf-add" role="search"><label for="skfSearch">' + icon('i-user') + '<span>' + esc(L('Add a friend')) + '</span></label>' +
          '<div class="skf-add-field"><svg class="skf-glass" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>' +
          '<input id="skfSearch" type="search" maxlength="40" autocomplete="off" spellcheck="false" placeholder="' + esc(L('Search a player by name…')) + '" value="' + esc(q) + '"></div>' +
          '<div class="skf-results" id="skfResults"' + (q.trim() ? '' : ' hidden') + '>' + resultsHtml(q.trim()) + '</div></form>' +
        (msg ? '<p class="skf-msg" role="status">' + esc(L(msg)) + '</p>' : '') +
        '<div class="skf-tabs" role="tablist">' + tabBtn('friends', 'Friends', counts.friends) + tabBtn('requests', 'Requests', counts.requests, social.incoming.length > 0) + tabBtn('blocked', 'Blocked', counts.blocked) + '</div>' +
        '<div class="skf-panel">' + panelHtml() + '</div>' +
      '</section>' +
      '<aside class="skf-side" aria-live="polite"></aside>' +
      '</div>';
    if (keepFocus) { const n = $(keepFocus); if (n) { n.focus(); try { if (caret != null) n.setSelectionRange(caret, caret); } catch (e) {} } }
    paintDetail();
    if (picked) loadProfile(picked);
  }

  function resultsHtml(q) {
    if (!q) return '';
    if (q.length < 2) return '<p class="skf-empty-line">' + esc(L('Type at least 2 characters.')) + '</p>';
    if (resultsFor !== q) return '<p class="skf-empty-line">' + esc(L('Searching…')) + '</p>';
    if (!results.length) return '<p class="skf-empty-line">' + esc(L('No players found.')) + '</p>';
    return results.map(c => {
      const id = c.id, rel = c.relation;
      let act = '';
      if (rel === 'friend') act = '<span class="skf-pill ok">' + icon('i-users') + esc(L('Friend')) + '</span>';
      else if (rel === 'outgoing') act = '<span class="skf-pill">' + esc(L('Request sent')) + '</span>';
      else if (rel === 'incoming') act = '<button type="button" class="skf-btn primary sm" data-skf="act" data-a="accept" data-id="' + id + '">' + esc(L('Accept')) + '</button>';
      else act = '<button type="button" class="skf-btn primary sm" data-skf="act" data-a="request" data-id="' + id + '"' + (busy.has(id) ? ' disabled' : '') + '>+ ' + esc(L('Add')) + '</button>';
      return '<div class="skf-res"><button type="button" class="skf-res-open" data-skf="pick" data-id="' + id + '" aria-label="' + esc(L('View profile') + ' : ' + c.name) + '">' + ava(c, 'sm') + '<span class="skf-res-name"><b>' + esc(c.name) + '</b><small>' + tag(id) + '</small></span></button>' + act + '</div>';
    }).join('');
  }

  function friendCard(c) {
    const fav = !!c.favorite, on = picked === c.id;
    return '<button type="button" class="skf-card' + (on ? ' on' : '') + '" data-skf="pick" data-id="' + c.id + '" aria-pressed="' + on + '">' + ava(c) +
      '<span class="skf-card-name"><b>' + esc(c.name) + '</b><small>' + tag(c.id) + '</small></span>' +
      (fav ? '<span class="skf-star" title="' + esc(L('Favorites')) + '">★</span>' : '') +
      '<svg class="skf-chev" viewBox="0 0 20 20" aria-hidden="true"><path d="m8 6 4 4-4 4"/></svg></button>';
  }
  function panelHtml() {
    if (!loaded) return '<p class="skf-empty-line">' + esc(L('Loading…')) + '</p>';
    if (tab === 'friends') {
      const all = social.friends.slice().sort((a, b) => (b.favorite - a.favorite) || String(a.name).localeCompare(String(b.name)));
      if (!all.length) return '<div class="skf-empty"><span>' + icon('i-users') + '</span><h3>' + esc(L('No friends yet')) + '</h3><p>' + esc(L('Search a player above and send a request. They appear here once they accept.')) + '</p></div>';
      const f = filter.trim().toLowerCase(), shown = f ? all.filter(c => String(c.name).toLowerCase().includes(f)) : all;
      const favs = shown.filter(c => c.favorite), rest = shown.filter(c => !c.favorite);
      return (all.length > 6 ? '<div class="skf-filter"><input id="skfFilter" type="search" placeholder="' + esc(L('Filter my friends')) + '" value="' + esc(filter) + '" autocomplete="off"></div>' : '') +
        (!shown.length ? '<p class="skf-empty-line">' + esc(L('No friend matches this name.')) + '</p>' : '') +
        (favs.length ? '<h3 class="skf-sub">★ ' + esc(L('Favorites')) + '</h3><div class="skf-cards">' + favs.map(friendCard).join('') + '</div>' : '') +
        (rest.length ? (favs.length ? '<h3 class="skf-sub">' + esc(L('All friends')) + '</h3>' : '') + '<div class="skf-cards">' + rest.map(friendCard).join('') + '</div>' : '');
    }
    if (tab === 'requests') {
      const inc = social.incoming.map(c => '<div class="skf-row">' + ava(c, 'sm') + '<span class="skf-row-name"><b>' + esc(c.name) + '</b><small>' + esc(L('wants to be your friend')) + '</small></span>' +
        '<span class="skf-row-acts"><button type="button" class="skf-btn primary sm" data-skf="act" data-a="accept" data-id="' + c.id + '">' + esc(L('Accept')) + '</button>' +
        '<button type="button" class="skf-btn sm" data-skf="act" data-a="decline" data-id="' + c.id + '">' + esc(L('Decline')) + '</button>' +
        '<button type="button" class="skf-btn ghost sm" data-skf="act" data-a="block" data-id="' + c.id + '" title="' + esc(L('Block')) + '" aria-label="' + esc(L('Block')) + '">' + blockIc + '</button></span></div>').join('');
      const out = social.outgoing.map(c => '<div class="skf-row">' + ava(c, 'sm') + '<span class="skf-row-name"><b>' + esc(c.name) + '</b><small>' + esc(L('waiting for an answer')) + '</small></span>' +
        '<span class="skf-row-acts"><button type="button" class="skf-btn sm" data-skf="act" data-a="cancel" data-id="' + c.id + '">' + esc(L('Cancel')) + '</button></span></div>').join('');
      return '<h3 class="skf-sub">' + esc(L('Received')) + ' <span>' + social.incoming.length + '</span></h3>' + (inc || '<p class="skf-empty-line">' + esc(L('No request received.')) + '</p>') +
        '<h3 class="skf-sub">' + esc(L('Sent')) + ' <span>' + social.outgoing.length + '</span></h3>' + (out || '<p class="skf-empty-line">' + esc(L('No request sent.')) + '</p>');
    }
    const bl = social.blocked.map(c => '<div class="skf-row">' + ava(c, 'sm') + '<span class="skf-row-name"><b>' + esc(c.name) + '</b><small>' + tag(c.id) + '</small></span>' +
      '<span class="skf-row-acts"><button type="button" class="skf-btn sm" data-skf="act" data-a="unblock" data-id="' + c.id + '">' + esc(L('Unblock')) + '</button></span></div>').join('');
    return '<p class="skf-note">' + esc(L('Blocked players cannot see your showcase, invite you or send you requests.')) + '</p>' + (bl || '<p class="skf-empty-line">' + esc(L('No blocked players.')) + '</p>');
  }
  const blockIc = '<svg viewBox="0 0 24 24" aria-hidden="true" class="skf-svg"><circle cx="12" cy="12" r="8"/><path d="m6.5 6.5 11 11"/></svg>';

  /* ---------- fiche d'un ami ---------- */
  function detailHtml() {
    const isFriend = !!(picked && social.friends.find(x => x.id === picked));
    const c = picked && (social.friends.find(x => x.id === picked) || results.find(x => x.id === picked) || social.incoming.find(x => x.id === picked) || social.outgoing.find(x => x.id === picked));
    if (!c) return '<div class="skf-side-empty">' + icon('i-users') + '<p>' + esc(L('Pick a friend to see their profile.')) + '</p></div>';
    const p = profiles.get(c.id), inRoom = (() => { try { return typeof roomCode === 'string' && /^[A-Z0-9]{4}$/.test(roomCode) && typeof currentRoom !== 'undefined' && currentRoom; } catch (e) { return false; } })();
    let stats = '<p class="skf-empty-line">' + esc(L('Loading…')) + '</p>', cards = '';
    if (p === 'error') stats = '<p class="skf-empty-line">' + esc(L('Profile unavailable.')) + '</p>';
    else if (p && typeof p === 'object') {
      const games = (p.gameStats && p.gameStats.games) || {}, wins = Object.keys(games).reduce((a, k) => a + (Number(games[k].wins) || 0), 0);
      const best = Object.keys(games).filter(k => (games[k].played || 0) > 0).sort((a, b) => (games[b].played || 0) - (games[a].played || 0))[0];
      const col = p.collectionStats || {}, pc = col.total ? Math.round(col.owned / col.total * 100) : 0;
      stats = '<div class="skf-stats">' +
        '<div><small>' + esc(L('Level')) + '</small><b>' + esc(p.level != null ? p.level : '—') + '</b></div>' +
        '<div><small>' + esc(L('Wins')) + '</small><b>' + wins + '</b></div>' +
        '<div><small>' + esc(L('Best game')) + '</small><b class="skf-best">' + esc(best ? (GAMES[best] || best) : '—') + '</b></div></div>' +
        '<div class="skf-coll"><div><small>' + esc(L('Cards')) + '</small><b>' + (col.owned || 0) + ' <span>/ ' + (col.total || 0) + '</span></b></div><span class="skf-bar"><i style="width:' + Math.max(2, pc) + '%"></i></span></div>';
      const list = (p.cards || []).slice(0, 5).map(miniCard).filter(Boolean);
      cards = '<h3 class="skf-sub">' + esc(L('Showcase')) + '</h3>' + (list.length ? '<div class="skf-showcase">' + list.join('') + '</div>' : '<p class="skf-empty-line">' + esc(L('No card in the showcase yet.')) + '</p>');
    }
    return '<article class="skf-profile">' +
      '<button type="button" class="skf-x" data-skf="unpick" aria-label="' + esc(L('Close')) + '">×</button>' +
      '<header>' + ava(p && typeof p === 'object' && p.avatar ? { name: c.name, avatar: p.avatar } : c, 'lg') + '<div><h2>' + esc(c.name) + (c.favorite ? ' <span class="skf-star">★</span>' : '') + '</h2><small>' + tag(c.id) + '</small></div></header>' +
      stats + cards +
      (isFriend ? friendActs(c, inRoom) : strangerActs(c)) +
      '</div></article>';
  }
  function friendActs(c, inRoom) {
    return '<div class="skf-acts">' +
        '<button type="button" class="skf-btn primary" data-skf="act" data-a="showcase" data-id="' + c.id + '">' + icon('i-star') + esc(L('View showcase')) + '</button>' +
        '<button type="button" class="skf-btn" data-skf="act" data-a="trade" data-id="' + c.id + '">' + icon('i-cards') + esc(L('Propose a trade')) + '</button>' +
        (inRoom ? '<button type="button" class="skf-btn" data-skf="act" data-a="invite" data-id="' + c.id + '">' + icon('i-door') + esc(L('Invite to my room')) + '</button>' : '') +
      '</div>' +
      '<div class="skf-acts minor">' +
        '<button type="button" class="skf-btn ghost" data-skf="act" data-a="' + (c.favorite ? 'unfavorite' : 'favorite') + '" data-id="' + c.id + '">' + (c.favorite ? '★ ' + esc(L('Remove from favorites')) : '☆ ' + esc(L('Add to favorites'))) + '</button>' +
        '<button type="button" class="skf-btn ghost" data-skf="act" data-a="remove" data-id="' + c.id + '">' + esc(L('Remove from friends')) + '</button>' +
        '<button type="button" class="skf-btn ghost danger" data-skf="act" data-a="block" data-id="' + c.id + '">' + blockIc + esc(L('Block')) + '</button>' +
      '</div>';
  }
  /* Joueur trouvé par la recherche (pas encore ami) : on peut voir sa fiche et sa vitrine, l'ajouter ou le bloquer. */
  function strangerActs(c) {
    const rel = c.relation || (social.incoming.some(x => x.id === c.id) ? 'incoming' : social.outgoing.some(x => x.id === c.id) ? 'outgoing' : '');
    const rb = rel === 'outgoing' ? '<span class="skf-pill">' + esc(L('Request sent')) + '</span>'
      : rel === 'incoming' ? '<button type="button" class="skf-btn" data-skf="act" data-a="accept" data-id="' + c.id + '">' + esc(L('Accept')) + '</button>'
      : '<button type="button" class="skf-btn" data-skf="act" data-a="request" data-id="' + c.id + '"' + (busy.has(c.id) ? ' disabled' : '') + '>+ ' + esc(L('Add')) + '</button>';
    return '<div class="skf-acts">' +
        '<button type="button" class="skf-btn primary" data-skf="act" data-a="showcase" data-id="' + c.id + '">' + icon('i-star') + esc(L('View showcase')) + '</button>' + rb +
      '</div>' +
      '<div class="skf-acts minor">' +
        '<button type="button" class="skf-btn ghost danger" data-skf="act" data-a="block" data-id="' + c.id + '">' + blockIc + esc(L('Block')) + '</button>' +
      '</div>';
  }
  function miniCard(it) {
    try {
      if (typeof cardBuildPool === 'function') cardBuildPool();
      const e = typeof cardPoolById !== 'undefined' && cardPoolById && cardPoolById[String(it.id)]; if (!e) return '';
      const svg = e.edition && window.sakuStrongestCard ? window.sakuStrongestCard(e, true)
        : window.sakuBasicCard ? window.sakuBasicCard({ i: e.id, m: e.name, u: e.image, r: it.rarity || e.rarity, series: e.series }, true, { level: it.level || 0, series: e.series }) : '';
      return svg ? '<span class="skf-mini">' + svg + '</span>' : '';
    } catch (err) { return ''; }
  }
  async function loadProfile(id) {
    if (profiles.has(id)) return;
    profiles.set(id, null);
    try { const p = await rpc('showcase_get', { p_owner: id }); profiles.set(id, p && typeof p === 'object' ? p : 'error'); }
    catch (e) { profiles.set(id, 'error'); }
    if (picked === id) paintDetail();
  }

  /* ---------- actions ---------- */
  const ERR = { unable: 'Unable to add this player.', request_gone: 'This request is no longer available.', too_many_requests: 'Too many pending requests.', friend_limit: 'Friend limit reached.', target_full: 'This player cannot receive requests right now.' };
  function toast(t) { try { if (typeof showNotification === 'function') showNotification(L(t)); } catch (e) {} }
  async function act(a, id) {
    if (!UUID.test(String(id)) || busy.has(id)) return;
    const c = social.friends.concat(social.incoming, social.outgoing, social.blocked, results).find(x => x.id === id) || { id: id, name: '' };
    if (a === 'showcase') { picked = null; paintDetail(); if (window.showShowcase) window.showShowcase(id); return; }
    if (a === 'trade') { if (window.sakuTradeOpen) window.sakuTradeOpen({ id: id, name: c.name, cards: [] }); return; }
    if (a === 'invite') {
      try { await rpc('notif_room_invite', { p_to: id, p_code: roomCode, p_game: (currentRoom && currentRoom.game) || null }); toast('Invitation sent!'); }
      catch (e) { toast('Action could not be saved. Please try again.'); }
      return;
    }
    if (a === 'block' && !window.confirm(L('Block this player? They will be removed from your friends.'))) return;
    if (a === 'remove' && !window.confirm(L('Remove this player from your friends?'))) return;
    busy.add(id); msg = '';
    try {
      const s = await rpc('social_action', { p_action: a, p_target: id });
      setSocial(s);
      if (a === 'block' || a === 'remove') { if (picked === id) picked = null; profiles.delete(id); }
      if (a === 'accept') { tab = 'friends'; picked = id; }
      results = results.map(r => r.id !== id ? r : Object.assign({}, r, { relation: a === 'request' ? 'outgoing' : a === 'accept' ? 'friend' : r.relation }));
      if (window.sakuFriendsRefresh) window.sakuFriendsRefresh();
    } catch (e) {
      const m = String(e && e.message || '');
      msg = ERR[m] || (m === 'already_related' ? '' : 'Action could not be saved. Please try again.');
      if (m === 'already_related' || m === 'request_gone') load(true);
    } finally { busy.delete(id); render(); }
  }
  async function search(q) {
    const seq = ++searchSeq;
    if (q.length < 2) { results = []; resultsFor = ''; return; }
    try { const r = await rpc('social_search', { p_query: q }); if (seq !== searchSeq) return; results = (Array.isArray(r) ? r : []).filter(c => c && UUID.test(String(c.id))); }
    catch (e) { if (seq !== searchSeq) return; results = []; }
    resultsFor = q;
    const box = $('skfResults'); if (box) { box.hidden = !($('skfSearch').value.trim()); box.innerHTML = resultsHtml($('skfSearch').value.trim()); }
  }
  function onInput(e) {
    if (e.target.id === 'skfSearch') {
      const q = e.target.value.trim(), box = $('skfResults');
      if (box) { box.hidden = !q; box.innerHTML = resultsHtml(q); }
      clearTimeout(searchTimer); searchTimer = setTimeout(() => search(q), 300);
    } else if (e.target.id === 'skfFilter') {
      filter = e.target.value;
      const panel = document.querySelector('#sakuFriendsScreen .skf-panel'); if (panel) { panel.innerHTML = panelHtml(); const f = $('skfFilter'); if (f) { f.focus(); f.setSelectionRange(f.value.length, f.value.length); } }
    }
  }
  function onClick(e) {
    if (e.target.classList && e.target.classList.contains('has-pick')) { picked = null; render(); return; }
    const b = e.target.closest('[data-skf]'); if (!b) return;
    const k = b.dataset.skf;
    if (k === 'tab') { tab = b.dataset.v; render(); }
    else if (k === 'unpick' && !b.closest('#sakuFriendsScreen,#skfSheet')) { picked = null; render(); }
    else if (k === 'pick') { picked = picked === b.dataset.id && !matchMedia('(max-width:900px)').matches ? picked : b.dataset.id; render(); }
    else if (k === 'unpick') { picked = null; render(); }
    else if (k === 'act') act(b.dataset.a, b.dataset.id);
    else if (k === 'login') { if (typeof openAuthModal === 'function') openAuthModal(); }
  }

  function open() {
    build();
    if (typeof showScreen === 'function') showScreen('sakuFriendsScreen');
    window.scrollTo(0, 0);
    if (signed() && social.incoming.length && tab === 'friends' && !social.friends.length) tab = 'requests';
    render(); load(true);
  }
  function init() {
    build(); badges();
    window.addEventListener('saku-lang-change', render);
    window.addEventListener('resize', () => { if ($('skfBody') && signed()) paintDetail(); });
    document.addEventListener('saku-screen-show', e => { if (e.detail !== 'sakuFriendsScreen' && $('skfSheet')) { $('skfSheet').hidden = true; document.body.classList.remove('skf-sheet-open'); } });
    // Le compte change (connexion, déconnexion) : on recharge à la prochaine visite et on met à jour les pastilles.
    let lastWho = me();
    setInterval(() => {
      const who = signed() ? me() : null;
      if (who !== lastWho) { lastWho = who; loaded = false; picked = null; profiles.clear(); results = []; if (who) load(true); else { setSocial({}); loaded = false; render(); } }
      else if (who && !document.hidden) load(true);
    }, 30000);
    setTimeout(() => { lastWho = signed() ? me() : null; if (lastWho) load(true); }, 2500);
  }
  window.sakuFriendsPage = { open, reload: () => load(true), __test: { setSocial, render, profiles, state: () => ({ tab, picked, social }) } };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(init, 0)); else setTimeout(init, 0);
})();
