/* Sakugame — Bingo : affichage (BingoView) et branchement au salon (rooms/<code>/bi). Règles : bingo-core.js.
   Une grille commune à gauche, la réponse et les joueurs à droite. Sur téléphone, le champ reste au-dessus du clavier et la grille prend la place qui reste. */
(function () {
  'use strict';
  const C = window.BingoCore;
  const lang = () => { const l = (window.SAKU_I18N || {}).lang; return l === 'fr' ? 0 : l === 'es' ? 2 : 1; };
  const L3 = (fr, en, es) => [fr, en, es][lang()];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeImg = u => /^(https:\/\/[^\s"'<>]+|data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+)$/i.test(String(u || '')) ? u : '';
  const sfx = (k, r) => { if (window.SakuSfx) window.SakuSfx.play(k, r); };
  const img = u => { u = safeImg(u); return u ? '<img src="' + esc(u) + '" alt="" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">' : ''; };
  const pic = (u, name, cls, col) => '<span class="' + cls + '"' + (col ? ' style="--c:' + col + '"' : '') + '><i>' + esc((Array.from(String(name || '?'))[0] || '?').toUpperCase()) + '</i>' + img(u) + '</span>';
  const P = { exit: 'M14 5H6v14h8M10 12h10m0 0-3.500-3.500M20 12l-3.500 3.500', end: 'm6 6 12 12M18 6 6 18', chat: 'M4 5h16v11H11l-4 4v-4H4Z', send: 'M5 12h13m0 0-5.500-5.500M18 12l-5.500 5.500' };
  const svg = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + P[k] + '"/></svg>';
  const COL = ['#ffc94d', '#62c6ff', '#ff8d7d', '#7fe08a', '#d3a0ff', '#ffa552', '#5fe3cf', '#ff90ca', '#c2dc55', '#a5b4ff', '#e2c3a2', '#ccd6e1'];
  const label = id => ((C.CELLS[id] || [])[2] || (((typeof currentRoom !== 'undefined' && currentRoom || {}).bi || {}).lab || {})[((typeof currentRoom !== 'undefined' && currentRoom || {}).bi || { cells: [] }).cells.indexOf(id)] || ['?', '?', '?'])[lang()], plain = id => label(id).replace(/\u00ad/g, ''), help = id => { const c = C.CELLS[id]; return c ? C.HELP[c[0]][lang()] : ''; };
  const cases = n => n + ' ' + (n > 1 ? L3('cases', 'squares', 'casillas') : L3('case', 'square', 'casilla'));

  /* host : { submit(hit), pass(), now(), board(), dict(), exit, end, canEnd, chat } */
  function View(root, host) {
    let st = null, ctx = {}, msgT = 0, raf = 0, seen = '', turnKey = '', lastSec = 99;
    root.innerHTML = '<div class="bi" data-noi18n><div class="bi-bar"><span><button type="button" data-b="exit"></button><button type="button" data-b="end"></button></span><b class="bi-mini"></b><button type="button" data-b="chat"></button></div>' +
      '<div class="bi-grid" role="group"></div><div class="bi-side"><h2 class="bi-turn" role="status"></h2><div class="bi-time" role="timer"><i></i><span></span></div>' +
      '<form class="bi-form" autocomplete="off"><input type="text" class="bi-input" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="send"><button type="submit" class="bi-send"></button><button type="button" class="bi-pass"></button><p class="bi-msg" role="alert"></p></form>' +
      '<div class="bi-last" aria-live="polite"></div><ol class="bi-who"></ol></div></div>';
    const q = s => root.querySelector(s), box = q('.bi'), inp = q('.bi-input'), nameOf = p => ((ctx.players || {})[p] || {}).name || (st.names || {})[p] || '?', colOf = p => COL[Math.max(0, (ctx.seats || st.order || []).indexOf(p)) % COL.length];
    const phone = matchMedia('(max-width:820px),(pointer:coarse) and (max-height:520px)'), vv = window.visualViewport;
    const inGame = () => !!st && (st.order || []).includes(ctx.me), mine = () => inGame() && st.phase === 'playing' && st.turn === ctx.me, open = () => mine() && host.now() < (st.deadline || 0) + C.LAST_OK;
    function focusMode() {
      const on = phone.matches && !!st && st.phase !== 'over' && root.isConnected && !!root.offsetParent;
      if (on !== box.classList.contains('focus')) { box.classList.toggle('focus', on); document.documentElement.classList.toggle('wb-focus', on); if (!on && document.activeElement === inp) inp.blur(); }
      if (!on) { box.classList.remove('kbd'); return; } const vk = navigator.virtualKeyboard, over = vk && vk.boundingRect ? vk.boundingRect.height : 0, top = vv ? vv.offsetTop : 0, h = Math.max(220, Math.min(vv ? vv.height : innerHeight, innerHeight - over - top));
      box.style.setProperty('--vh', h + 'px'); box.style.setProperty('--vt', top + 'px'); document.documentElement.style.setProperty('--vt', top + 'px'); box.classList.toggle('kbd', h < 560);
    }
    const re = () => { if (st) focusMode(); };
    if (navigator.virtualKeyboard && navigator.virtualKeyboard.addEventListener) navigator.virtualKeyboard.addEventListener('geometrychange', re);
    if (vv) { vv.addEventListener('resize', re); vv.addEventListener('scroll', focusMode); } addEventListener('resize', re);
    // Toucher la grille ne ferme pas le clavier.
    box.addEventListener('mousedown', e => { if (box.classList.contains('focus') && st.phase === 'playing' && e.target !== inp) e.preventDefault(); });
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-b]'); if (b) { inp.blur(); const f = host[b.dataset.b]; if (f) f(); return; }
      if (e.target.closest('.bi-pass')) { if (open() || (!mine() && host.canEnd())) { host.pass(); sfx('tap'); } return; }
      const c = e.target.closest('[data-i]'); if (c) { const i = Number(c.dataset.i), o = (st.own || {})['x' + i], id = st.cells[i]; say(plain(id) + (o ? ' : ' + ent(o.k).name + (st.solo ? '' : ' (' + nameOf(o.p) + ')') : ' — ' + help(id)), false); return; }
      if (box.classList.contains('focus') && mine()) inp.focus({ preventScroll: true });
    });
    function say(t, bad) { const m = q('.bi-msg'); m.textContent = t; m.classList.toggle('bad', !!bad); clearTimeout(msgT); if (t) msgT = setTimeout(() => { m.textContent = ''; }, 3400); }
    const ent = k => { const d = host.dict(); return (d && d.byKey.get(k)) || { name: '?', img: '', series: '' }; };
    q('.bi-form').addEventListener('submit', e => {
      e.preventDefault(); send(sg.current());
    });
    // Pendant le tour d'un autre, une proposition choisie remplit le champ et reste prête.
    let ready = null; const sg = window.SakuSuggest(inp, { list: () => { const B = host.board(); return B && st ? B.chars : null; }, ready: () => inGame() && st.phase === 'playing', skip: e => !!(st.used || {})[e.key], pick: e => { if (mine()) send(e); else { ready = e; inp.value = e.name; } } });
    function send(picked) {
      const text = inp.value.trim(), B = host.board(); if (!picked && ready && ready.name === text) picked = ready; if (!text || !st || st.phase !== 'playing' || !B || !inGame()) return;
      if (!mine()) { say(L3('Attends ton tour, ta réponse reste prête.', 'Wait for your turn, your answer stays ready.', 'Espera tu turno, tu respuesta queda lista.')); return; }
      if (!open()) return; sg.close(); const h = picked ? B.checkEntry(st, picked) : B.check(st, text);
      if (h.ok) { inp.value = ''; ready = null; say(''); host.submit(h); return; }
      const n = h.entry ? '« ' + h.entry.name + ' » ' : '';
      say(h.why === 'used' ? n + L3('a déjà été joué.', 'has already been played.', 'ya se ha jugado.') : h.why === 'none' ? n + L3('ne coche aucune case libre.', 'fits no free square.', 'no marca ninguna casilla libre.') : h.why === 'kind' ? L3('Il faut un personnage, pas un animé.', 'You need a character, not an anime.', 'Hace falta un personaje, no un anime.') : L3('Personnage inconnu. Essaie autre chose !', 'Unknown character. Try something else!', 'Personaje desconocido. ¡Prueba otro!'), true);
      sfx('wrong'); box.classList.remove('nope'); void box.offsetWidth; box.classList.add('nope'); if (!phone.matches) inp.select();
    }

    function render(state, context) {
      const first = !st || st.gameId !== state.gameId; st = state; ctx = context || {}; const over = st.phase === 'over', me = mine();
      box.classList.toggle('over', over); box.classList.toggle('mine', me); box.classList.toggle('watch', !inGame()); box.classList.toggle('solo', !!st.solo); box.style.setProperty('--n', st.size); box.dataset.n = st.size;
      if (first) { inp.value = ''; seen = ''; turnKey = ''; }
      focusMode();
      if (!q('[data-b]').innerHTML) ['exit', 'end', 'chat'].forEach(x => { q('[data-b=' + x + ']').innerHTML = svg(x) + (x === 'chat' ? '<i hidden></i>' : ''); });
      q('[data-b=exit]').setAttribute('aria-label', L3('Quitter la partie', 'Leave the game', 'Salir de la partida')); q('[data-b=end]').setAttribute('aria-label', L3('Finir la partie', 'End game', 'Terminar la partida')); q('[data-b=chat]').setAttribute('aria-label', L3('Discussion', 'Chat', 'Chat'));
      q('[data-b=end]').hidden = !(host.end && host.canEnd());
      const left = st.cells.length - Object.keys(st.own || {}).length, turn = over ? L3('Partie terminée', 'Game over', 'Fin de la partida') : st.solo ? L3('Il reste ', '', 'Quedan ') + cases(left) + L3('', ' left', '') : me ? L3('À toi de jouer !', 'Your turn!', '¡Te toca!') : L3('Au tour de ', '', 'Turno de ') + nameOf(st.turn) + L3('', '’s turn', '');
      const t = q('.bi-turn'); t.textContent = turn; t.style.setProperty('--c', colOf(st.turn)); const mini = q('.bi-mini'); mini.textContent = turn; mini.style.setProperty('--c', colOf(st.turn));
      q('.bi-form').hidden = over || !inGame(); q('.bi-pass').hidden = !me && !(st.seconds === 0 && !over && host.canEnd()); q('.bi-pass').textContent = me ? L3('Passer', 'Pass', 'Pasar') : L3('Passer son tour', 'Skip their turn', 'Saltar su turno'); q('.bi-send').innerHTML = '<span>' + L3('Envoyer', 'Send', 'Enviar') + '</span>' + svg('send'); q('.bi-send').setAttribute('aria-label', L3('Envoyer', 'Send', 'Enviar'));
      inp.placeholder = me ? L3('Un personnage…', 'A character…', 'Un personaje…') : L3('Prépare ta réponse…', 'Get your answer ready…', 'Prepara tu respuesta…'); inp.setAttribute('aria-label', L3('Ta réponse', 'Your answer', 'Tu respuesta'));
      grid(over); last(); who();
      const ev = st.gameId + ':' + ((st.last || {}).n === undefined ? '' : st.last.n);
      if (ev !== seen) { if (seen && st.last) { if (st.last.pass) sfx('tap'); else sfx(st.last.cells.length > 2 ? 'reward' : 'card', st.last.cells.length > 3 ? 'epic' : 'common'); } seen = ev; }
      const tk = st.gameId + ':' + st.turnNo; if (tk !== turnKey) { turnKey = tk; lastSec = 99; if (me) { const a = document.activeElement; if (!a || a === inp || !/^(INPUT|TEXTAREA)$/.test(a.tagName)) inp.focus({ preventScroll: true }); if (st.turnNo && !st.solo) sfx('tick', 'common'); } }
      if (over && document.activeElement === inp) inp.blur();
      if (!raf) raf = requestAnimationFrame(loop);
    }
    function grid(over) {
      const B = host.board(), now = (st.last && !st.last.pass && st.last.cells) || [], el = q('.bi-grid');
      const h = st.cells.map((id, i) => {
        const o = (st.own || {})['x' + i], x = !o && over && B ? B.example(st, i) : null, e = o ? ent(o.k) : x, k = now.indexOf(i);
        return '<button type="button" class="bi-cell' + (o ? ' on' : x ? ' ex' : '') + (k >= 0 ? ' new' : '') + '" data-i="' + i + '"' + (o ? ' style="--c:' + colOf(o.p) + ';--d:' + Math.max(0, k) * 130 + 'ms"' : '') + ' title="' + esc(plain(id) + ' — ' + help(id)) + '">' + (e ? '<span class="bi-img">' + img(e.img) + '</span>' : '') + '<span class="bi-lab">' + esc(label(id)) + (x ? '<small>' + esc(x.name) + '</small>' : '') + '</span>' + (o && !st.solo ? pic((((ctx.players || {})[o.p]) || {}).avatar, nameOf(o.p), 'bi-ava', colOf(o.p)) : '') + '</button>';
      }).join('');
      if (el._h !== h) { el._h = h; el.innerHTML = h; el.setAttribute('aria-label', L3('Grille de bingo', 'Bingo grid', 'Cartón de bingo')); }
    }
    function last() {
      const l = st.last, el = q('.bi-last'); let h = '';
      if (l && l.pass) h = '<p>' + esc(st.solo ? L3('Tour passé.', 'Turn passed.', 'Turno pasado.') : l.pass === 'time' ? nameOf(l.pid) + L3(' n’a pas trouvé à temps.', ' ran out of time.', ' se quedó sin tiempo.') : nameOf(l.pid) + L3(' passe son tour.', ' passes.', ' pasa el turno.')) + '</p>';
      else if (l) { const e = ent(l.key); h = pic(e.img, e.name, 'bi-pic', colOf(l.pid)) + '<div><strong>' + esc(e.name) + '</strong><small class="s">' + esc(e.series || '') + '</small><small class="c">' + l.cells.map(i => '<span>' + esc(plain(st.cells[i])) + '</span>').join('') + '</small></div><b style="--c:' + colOf(l.pid) + '">+' + l.cells.length + '</b>'; }
      else h = '<p>' + L3('Un personnage coche toutes les cases qui lui correspondent.', 'A character ticks every square it fits.', 'Un personaje marca todas las casillas en las que encaja.') + '</p>';
      if (el._h !== h) { el._h = h; el.innerHTML = h; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
    }
    function who() {
      const n = st.count || {}, el = q('.bi-who'), h = st.solo ? '<li class="me"><b>' + L3('Personnages utilisés', 'Characters used', 'Personajes usados') + '</b><span>' + (st.plays || 0) + '</span></li>' + (ctx.best ? '<li><b>' + L3('Ton record', 'Your best', 'Tu récord') + '</b><span>' + esc(ctx.best) + '</span></li>' : '') :
        C.ranking(st).map(p => '<li class="' + (p === ctx.me ? 'me ' : '') + (st.phase === 'playing' && p === st.turn ? 'turn' : '') + '" style="--c:' + colOf(p) + '">' + pic((((ctx.players || {})[p]) || {}).avatar, nameOf(p), 'bi-ava', colOf(p)) + '<b>' + esc(nameOf(p)) + '</b><span>' + (n[p] || 0) + '</span></li>').join('');
      if (el._h !== h) { el._h = h; el.innerHTML = h; el.classList.toggle('many', (st.order || []).length > 5); }
    }
    function tick() {
      const bar = q('.bi-time i'), tx = q('.bi-time span'); if (st.phase !== 'playing') { bar.style.transform = 'scaleX(0)'; tx.textContent = ''; box.classList.remove('hot'); return; }
      box.classList.toggle('free', st.seconds === 0); if (st.seconds === 0) { bar.style.transform = 'scaleX(0)'; tx.textContent = ''; box.classList.remove('hot'); return; }
      const left = Math.max(0, (st.deadline || 0) - host.now()), s = Math.min(st.seconds, Math.ceil(left / 1000)); bar.style.transform = 'scaleX(' + Math.min(1, left / (st.seconds * 1000)).toFixed(4) + ')'; tx.textContent = s + ' s'; box.classList.toggle('hot', left < 6000);
      if (s !== lastSec) { if (s <= 5 && s > 0 && mine()) sfx('tick', s <= 3 ? 'rare' : 'common'); lastSec = s; }
    }
    function loop() { raf = 0; if (!root.isConnected || !st || !root.offsetParent) { focusMode(); return; } tick(); raf = requestAnimationFrame(loop); }
    return { render, input: inp };
  }
  window.BingoView = View;

  /* ===================== Salon ===================== */
  let board = null, view = null, viewHost = null, timer = null, busy = false, loading = null;
  const now = () => (window.sakuServerNow ? window.sakuServerNow() : Date.now()), dict = () => window.sakuNameDict && window.sakuNameDict();
  /* Les données des catégories sont partagées avec Niche! et chargées seulement au besoin. */
  function load() {
    if (typeof NICHE_DATA !== 'undefined') return Promise.resolve(); if (loading) return loading; const m = document.querySelector('meta[name="niche-data"]');
    return (loading = new Promise((ok, no) => { const s = document.createElement('script'); s.src = m ? m.content : 'niche-data.js'; s.onload = ok; s.onerror = () => { loading = null; no(new Error('niche-data')); }; document.head.appendChild(s); }));
  }
  function getBoard() { if (board) return board; const d = dict(); if (!d || typeof NICHE_DATA === 'undefined') return null; return (board = C.build(d, NICHE_DATA, typeof CHAR_ANIME_IDS !== 'undefined' ? CHAR_ANIME_IDS : {}, ANIME_COVERS)); }
  async function ready() { await load(); if (window.sakuDataReady) await window.sakuDataReady.catch(() => {}); const b = getBoard(); if (!b) throw new Error('bingo'); return b; }
  const S = () => { const s = (currentRoom && currentRoom.settings) || {}; return { size: clampN(s.biSize, 3, 6, 5), seconds: sakuSecs(s.biSeconds, 15, 60, 30) }; };
  const active = r => { const x = r || currentRoom || {}, bi = x.bi || {}; return Object.keys(x.players || {}).filter(p => (x.players[p] || {}).outInGame !== bi.gameId || !bi.gameId); };
  /* Toute avancée passe par une transaction : la réponse du joueur et la fin du temps décidée par l'hôte ne comptent jamais toutes les deux. */
  function change(from, fn) {
    return database.ref('rooms/' + roomCode + '/bi').transaction(cur => {
      if (cur === null) return null; if (cur.gameId !== from.gameId || cur.turnNo !== from.turnNo || cur.phase !== 'playing') return undefined; return fn(cur) || undefined;
    });
  }
  window.biParticipants = () => active().filter(p => (((currentRoom || {}).bi || {}).order || []).includes(p));
  window.biDeal = async function () {
    let B; try { B = await ready(); if (window.sakuClockReady) await window.sakuClockReady(); } catch (x) { showNotification('Game data failed to load — check your connection and hard-refresh (Ctrl+Shift+R).'); return; }
    const snap = await database.ref('rooms/' + roomCode).once('value'), room = snap.val() || {}, o = S(), pids = Object.keys(room.players || {}), cells = B.pick(o.size, null, room.biSeen || []), st = C.start(cells, pids, { gameId: Date.now(), size: o.size, seconds: o.seconds }, now()); st.seats = pids; st.lab = cells.map(c => C.CELLS[c][2]); st.names = Object.fromEntries(pids.map(p => [p, String((room.players[p] || {}).name || '?').slice(0, 40)]));
    const upd = { state: 'playing', characters: null, selections: null, restarts: null, biSeen: cells, bi: st }; pids.forEach(p => { if ((room.players[p] || {}).outInGame) upd['players/' + p + '/outInGame'] = null; });
    await database.ref('rooms/' + roomCode).update(upd);
  };
  window.biWatchdog = function () {
    if (busy || !isHost || !currentRoom || currentRoom.game !== 'bingo' || currentRoom.state !== 'playing') return; const bi = currentRoom.bi; if (!bi || !bi.gameId) return;
    const done = () => { busy = false; touchActivity(); }, act = active(), t = now(); if (!act.length) return;
    if (bi.phase === 'over') { busy = true; database.ref('rooms/' + roomCode).update({ state: 'finished' }).then(done, done); return; }
    if ((bi.order || []).some(p => !act.includes(p))) { busy = true; change(bi, c => C.prune(c, act, now())).then(done, done); return; }
    if (t < (bi.deadline || 0) + 700) return; // marge pour une réponse envoyée à la dernière seconde
    busy = true; change(bi, c => now() >= (c.deadline || 0) + 700 ? C.pass(c, c.turn, now(), act, 'time') : null).then(done, done);
  };
  window.ensureBiHostTimer = function () { if (timer) return; timer = setInterval(() => { if (!(isHost && currentRoom && currentRoom.game === 'bingo' && currentRoom.state === 'playing')) { clearInterval(timer); timer = null; return; } window.biWatchdog(); }, 250); };
  const KEY = 'saku_bingo_best_v1', bests = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }; let reported = '', newBest = false;
  const bk = bi => bi.seconds === 0 ? bi.size + '_free' : bi.size; // sans limite : record à part
  const people = n => n + ' ' + (n > 1 ? L3('personnages', 'characters', 'personajes') : L3('personnage', 'character', 'personaje'));
  const bestTxt = (b, size) => !b ? '' : b.c >= size * size ? people(b.n) : cases(b.c);
  const result = bi => ({ c: Object.keys(bi.own || {}).length, n: bi.plays || 0 });
  window.updateBingo = function () {
    const bi = currentRoom && currentRoom.bi, el = document.getElementById('biRoot'); if (!bi || !bi.gameId || !el) return;
    if (!getBoard() && !window.updateBingo.wait) { window.updateBingo.wait = 1; const f = () => { window.updateBingo.wait = 0; }; ready().then(() => { f(); if (currentRoom && currentRoom.game === 'bingo') window.updateBingo(); }, f); }
    if (!view || viewHost !== el) {
      viewHost = el; view = View(el, { now, board: getBoard, dict, exit: () => returnToLobbyFromMulti(), end: () => hostEndGame(), canEnd: () => !!isHost, chat: () => toggleChatOverlay(),
        submit: h => { const from = currentRoom.bi, act = active(), B = getBoard(); change(from, c => now() > (c.deadline || 0) + C.LAST_OK ? null : C.answer(B, c, playerId, h.entry.key, now(), act)).then(r => { if (!r || !r.committed) showNotification(L3('Trop tard, le temps est écoulé !', 'Too late, time is up!', '¡Demasiado tarde, se acabó el tiempo!')); touchActivity(); }, () => {}); },
        pass: () => { const from = currentRoom.bi, act = active(), who = from.turn === playerId || !isHost ? playerId : from.turn; change(from, c => C.pass(c, who, now(), act, 'pass')).then(() => touchActivity(), () => {}); } });
    }
    if (bi.phase === 'over' && bi.solo && reported !== String(bi.gameId) && (bi.order || []).includes(playerId)) { reported = String(bi.gameId); const r = result(bi), b = bests(), k = bk(bi); newBest = r.c > 0 && C.better(r, b[k]); if (newBest) { b[k] = r; try { localStorage.setItem(KEY, JSON.stringify(b)); } catch (e) {} } }
    view.render(bi, { players: currentRoom.players || {}, me: playerId, seats: bi.seats, best: bestTxt(bests()[bk(bi)], bi.size) });
    if (bi.phase === 'over') renderMultiEnd('bingo'); else document.getElementById('multiEndScreen').classList.remove('show');
  };
  /* Écran de fin : classement, puis un exemple de réponse pour les cases restées libres. */
  window.biEnd = function () {
    const bi = currentRoom.bi || {}, P = currentRoom.players || {}, n = bi.count || {}, rank = C.ranking(bi).filter(p => P[p]), rows = rank.map(p => ({ pid: p, pts: cases(n[p] || 0) })), B = getBoard(), free = B ? B.free(bi) : [];
    const extra = free.length ? '<h3>' + L3('Il fallait trouver, par exemple', 'You could have played, for example', 'Se podía jugar, por ejemplo') + '</h3><ul>' + free.map(i => { const e = B.example(bi, i); return e ? '<li>' + pic(e.img, e.name, 'bi-pic') + '<div><small>' + esc(plain(bi.cells[i])) + '</small><strong>' + esc(e.name) + '</strong></div></li>' : ''; }).join('') + '</ul>' : '';
    if (bi.solo) { const r = result(bi), full = r.c >= bi.cells.length, b = bestTxt(bests()[bk(bi)], bi.size); return { won: full, title: full ? L3('Grille complète !', 'Full grid!', '¡Cartón completo!') : cases(r.c) + L3(' sur ', ' out of ', ' de ') + bi.cells.length, sub: newBest ? people(r.n) + ', ' + L3('nouveau record !', 'new personal best!', '¡nuevo récord!') : people(r.n) + (b ? ', ' + L3('ton record : ', 'your best: ', 'tu récord: ') + b : ''), rows, extra }; }
    const win = bi.winners || [], me = win.includes(playerId), inG = (bi.order || []).includes(playerId), names = win.map(p => (P[p] || {}).name || (bi.names || {})[p] || '?').join(', ');
    return { won: inG ? me : null, title: me ? (win.length > 1 ? L3('Égalité en tête !', 'Tied for first!', '¡Empate en cabeza!') : L3('Bingo, tu gagnes !', 'Bingo, you win!', '¡Bingo, has ganado!')) : L3('Partie terminée !', 'Game over!', '¡Fin de la partida!'), sub: win.length ? names + ' : ' + cases(n[win[0]] || 0) : L3('Personne n’a coché de case.', 'Nobody ticked a square.', 'Nadie marcó ninguna casilla.'), rows, extra };
  };
})();
