/* Sakugame — Niche! : affichage (NicheView) et branchement au salon (rooms/<code>/ni). Règles : niche-core.js.
   Pendant la réponse : la catégorie et le champ en haut. À côté : un tableau des joueurs, qui se remplit réponse par réponse à la révélation. */
(function () {
  'use strict';
  const N = window.NicheCore;
  const L3 = (fr, en, es) => { const l = (window.SAKU_I18N || {}).lang; return l === 'fr' ? fr : l === 'es' ? es : en; };
  const T3 = t => t ? L3(t[0], t[1], t[2]) : '';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeImg = u => /^(https:\/\/[^\s"'<>]+|data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+)$/i.test(String(u || '')) ? u : '';
  const sfx = (k, r) => { if (window.SakuSfx) window.SakuSfx.play(k, r); };
  const pic = (img, name, cls) => { const u = safeImg(img); return '<span class="' + cls + '"><i>' + esc((Array.from(String(name || '?'))[0] || '?').toUpperCase()) + '</i>' + (u ? '<img src="' + esc(u) + '" alt="" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '</span>'; };
  const P = { exit: 'M14 5H6v14h8M10 12h10m0 0-3.500-3.500M20 12l-3.500 3.500', end: 'm6 6 12 12M18 6 6 18', chat: 'M4 5h16v11H11l-4 4v-4H4Z', send: 'M5 12h13m0 0-5.500-5.500M18 12l-5.500 5.500', ok: 'm5 12.500 4.500 4.500L19 7.500' };
  const svg = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + P[k] + '"/></svg>';
  /* host : { answer(hit), vote(pid, 1|0), next(), now(), engine(), dict(), exit, end, canEnd, chat } */
  function View(root, host) {
    let st = null, ctx = {}, msgT = 0, raf = 0, shownN = -1, roundKey = '', lastSec = 99;
    root.innerHTML = '<div class="ni" data-noi18n><div class="ni-bar"><span><button type="button" data-b="exit"></button><button type="button" data-b="end"></button></span><b class="ni-round"></b><button type="button" data-b="chat"></button></div>' +
      '<h2 class="ni-cat"></h2><div class="ni-time" role="timer"><i></i><span></span></div>' +
      '<form class="ni-form" autocomplete="off"><div class="ni-field"><input type="text" class="ni-input" maxlength="60" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="send"></div><button type="submit" class="ni-send"></button><p class="ni-msg" role="alert"></p></form>' +
      '<div class="ni-mine" aria-live="polite"></div><div class="ni-vote"></div><div class="ni-tab"><table class="ni-table"></table></div><ul class="ni-who"></ul><button type="button" class="ni-next"></button></div>';
    const q = s => root.querySelector(s), box = q('.ni'), inp = q('.ni-input'), nameOf = p => ((ctx.players || {})[p] || {}).name || '?';
    const phone = matchMedia('(max-width:820px),(pointer:coarse) and (max-height:520px)'), vv = window.visualViewport;
    const inGame = () => !!st && (st.order || []).includes(ctx.me), open = () => inGame() && st.phase === 'answer' && host.now() < (st.deadline || 0);
    function focusMode() {
      const on = phone.matches && !!st && st.phase !== 'over' && root.isConnected && !!root.offsetParent;
      if (on !== box.classList.contains('focus')) { box.classList.toggle('focus', on); document.documentElement.classList.toggle('wb-focus', on); if (!on && document.activeElement === inp) inp.blur(); }
      if (!on) return; const vk = navigator.virtualKeyboard, over = vk && vk.boundingRect ? vk.boundingRect.height : 0, top = vv ? vv.offsetTop : 0, h = Math.max(220, Math.min(vv ? vv.height : innerHeight, innerHeight - over - top));
      box.style.setProperty('--vh', h + 'px'); box.style.setProperty('--vt', top + 'px'); document.documentElement.style.setProperty('--vt', top + 'px'); box.classList.toggle('kbd', h < 560); box.classList.toggle('tiny', h < 390);
    }
    const re = () => { if (st) focusMode(); };
    if (navigator.virtualKeyboard && navigator.virtualKeyboard.addEventListener) navigator.virtualKeyboard.addEventListener('geometrychange', re);
    if (vv) { vv.addEventListener('resize', re); vv.addEventListener('scroll', focusMode); } addEventListener('resize', re);
    box.addEventListener('mousedown', e => { if (box.classList.contains('focus') && st.phase === 'answer' && e.target !== inp) e.preventDefault(); });
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-b]'); if (b) { inp.blur(); const f = host[b.dataset.b]; if (f) f(); return; }
      const v = e.target.closest('[data-vote]'); if (v) { host.vote(v.dataset.p, Number(v.dataset.vote)); sfx('tap'); return; }
      if (e.target.closest('.ni-next')) { host.next(); return; }
      if (box.classList.contains('focus') && open()) inp.focus({ preventScroll: true });
    });
    function say(t, bad) { const m = q('.ni-msg'); m.textContent = t; m.classList.toggle('bad', !!bad); clearTimeout(msgT); if (t) msgT = setTimeout(() => { m.textContent = ''; }, 3200); }
    q('.ni-form').addEventListener('submit', e => {
      e.preventDefault(); send(sg.current());
    });
    const sg = window.SakuSuggest(inp, { list: () => { const en = host.engine(); return en && st ? en.pool(st.cat) : null; }, ready: () => open(), pick: e => send(e) });
    function send(picked) {
      const text = inp.value.trim(), en = host.engine(); if (!text || !open() || !en) return; sg.close();
      const h = picked ? en.checkEntry(st.cat, picked) : en.check(st.cat, text), c = en.resolve(st.cat), bad = t => { say(t, true); sfx('wrong'); box.classList.remove('nope'); void box.offsetWidth; box.classList.add('nope'); };
      if (!h.ok) { bad(h.why === 'no' ? '« ' + h.entry.name + ' » ' + L3('ne correspond pas à la catégorie.', 'does not fit the category.', 'no encaja en la categoría.') : h.why === 'kind' ? (c.kind === 'c' ? L3('Il faut un personnage, pas un animé.', 'You need a character, not an anime.', 'Hace falta un personaje, no un anime.') : L3('Il faut un animé, pas un personnage.', 'You need an anime, not a character.', 'Hace falta un anime, no un personaje.')) : L3('Nom inconnu. Essaie autre chose !', 'Unknown name. Try something else!', 'Nombre desconocido. ¡Prueba otro!')); return; }
      if (h.ok === 2 && st.solo) { bad('« ' + h.entry.name + ' » ' + L3('n’est pas dans la liste. Essaie autre chose !', 'is not on the list. Try something else!', 'no está en la lista. ¡Prueba otro!')); return; }
      inp.value = ''; say(''); sfx('tap'); host.answer(h);
    }
    const ent = k => { const d = host.dict(); return (d && d.byKey.get(k)) || { name: '?', img: '', series: '' }; };

    function render(state, context) {
      st = state; ctx = context || {}; const en = host.engine(), c = en && en.resolve(st.cat), mine = (st.ans || {})[ctx.me], me = inGame();
      box.className = box.className.replace(/\bp-\w+/g, '').trim() + ' p-' + st.phase; box.classList.toggle('solo', !!st.solo); box.classList.toggle('watch', !me);
      const k = st.gameId + ':' + st.round + ':' + st.phase; const fresh = k !== roundKey; if (fresh) { roundKey = k; shownN = -1; lastSec = 99; inp.value = ''; sg.close(); }
      focusMode();
      if (!q('[data-b]').innerHTML) ['exit', 'end', 'chat'].forEach(x => { q('[data-b=' + x + ']').innerHTML = svg(x) + (x === 'chat' ? '<i hidden></i>' : ''); });
      q('[data-b=exit]').setAttribute('aria-label', L3('Quitter la partie', 'Leave the game', 'Salir de la partida')); q('[data-b=end]').setAttribute('aria-label', L3('Finir la partie', 'End game', 'Terminar la partida')); q('[data-b=chat]').setAttribute('aria-label', L3('Discussion', 'Chat', 'Chat'));
      q('[data-b=exit]').hidden = !host.exit; q('[data-b=end]').hidden = !(host.end && host.canEnd()); q('[data-b=chat]').hidden = !host.chat;
      q('.ni-round').textContent = L3('Manche ', 'Round ', 'Ronda ') + (st.round + 1) + '/' + st.rounds; q('.ni-cat').textContent = T3((st.titles || {})[st.round]) || (c ? T3(c.title) : '…');
      const ans = st.phase === 'answer'; q('.ni-form').hidden = !ans || !me; q('.ni-send').innerHTML = '<span>' + (mine ? L3('Changer', 'Change', 'Cambiar') : L3('Envoyer', 'Send', 'Enviar')) + '</span>' + svg('send'); q('.ni-send').setAttribute('aria-label', L3('Envoyer', 'Send', 'Enviar'));
      inp.placeholder = mine ? L3('Encore plus niche ?', 'Even more niche?', '¿Aún más nicho?') : c && c.kind === 'a' ? L3('Un animé peu connu…', 'A little-known anime…', 'Un anime poco conocido…') : L3('Un personnage peu connu…', 'A little-known character…', 'Un personaje poco conocido…'); inp.setAttribute('aria-label', L3('Ta réponse', 'Your answer', 'Tu respuesta'));
      const mk = ans && mine ? (() => { const e = ent(mine.key); return pic(e.img, e.name, 'ni-pic') + '<div><strong>' + esc(e.name) + '</strong><small>' + esc(e.series || '') + '</small><em class="' + (mine.ok === 2 ? 'ask' : '') + '">' + (mine.ok === 2 ? L3('Pas dans la liste : les autres voteront', 'Not on the list: the others will vote', 'No está en la lista: los demás votarán') : svg('ok') + L3('Réponse valable', 'Valid answer', 'Respuesta válida')) + '</em></div>'; })() : ''; const mb = q('.ni-mine'); mb.classList.remove('top'); if (st.phase !== 'reveal' && mb._h !== mk) { mb._h = mk; mb.innerHTML = mk; }
      votes(); who(); table(); if (fresh && st.phase === 'reveal') spot(-1);
      const nx = q('.ni-next'), stop = st.seconds === 0 && (ans || st.phase === 'vote'); nx.hidden = !((st.phase === 'reveal' || stop) && host.canEnd()); nx.classList.toggle('stop', stop); nx.textContent = stop ? (st.solo ? L3('Passer la manche', 'Skip the round', 'Saltar la ronda') : ans ? L3('Finir la manche', 'End the round', 'Terminar la ronda') : L3('Finir le vote', 'End the vote', 'Terminar la votación')) : st.round + 1 >= st.rounds ? L3('Voir le classement', 'See the results', 'Ver la clasificación') : L3('Manche suivante', 'Next round', 'Siguiente ronda');
      if (fresh && ans && me && !ctx.quiet) { const a = document.activeElement; if (!a || a === inp || !/^(INPUT|TEXTAREA)$/.test(a.tagName)) inp.focus({ preventScroll: true }); sfx('card'); }
      if (st.phase !== 'answer' && document.activeElement === inp) inp.blur();
      if (!raf) raf = requestAnimationFrame(loop);
    }
    function votes() {
      const el = q('.ni-vote'); if (st.phase !== 'vote') { if (el.innerHTML) el.innerHTML = ''; el._h = ''; return; }
      const h = '<p>' + L3('Ces réponses ne sont pas dans notre liste. Elles comptent ?', 'These answers are not on our list. Do they count?', 'Estas respuestas no están en nuestra lista. ¿Cuentan?') + '</p><div>' + (st.order || []).filter(p => ((st.ans || {})[p] || {}).ok === 2).map(p => {
        const e = ent(st.ans[p].key), v = ((st.votes || {})[p] || {}), my = v[ctx.me], all = Object.values(v), can = inGame() && p !== ctx.me;
        return '<article>' + pic(e.img, e.name, 'ni-pic') + '<div><strong>' + esc(e.name) + '</strong><small>' + esc(e.series || '') + '</small><small>' + L3('Proposé par ', 'By ', 'Por ') + esc(nameOf(p)) + '</small></div>' + (can ? '<span class="ni-yn"><button type="button" data-p="' + esc(p) + '" data-vote="1" aria-pressed="' + (my === 1) + '">' + L3('Oui', 'Yes', 'Sí') + '</button><button type="button" data-p="' + esc(p) + '" data-vote="0" aria-pressed="' + (my === 0) + '">' + L3('Non', 'No', 'No') + '</button></span>' : '<span class="ni-tally">' + all.filter(x => x === 1).length + ' ' + L3('oui', 'yes', 'sí') + ', ' + all.filter(x => x === 0).length + ' ' + L3('non', 'no', 'no') + '</span>') + '</article>';
      }).join('') + '</div>'; if (el._h !== h) { el._h = h; el.innerHTML = h; }
    }
    function who() {
      const S = st.scores || {}, list = (st.order || []).filter(p => (ctx.players || {})[p] || S[p]).slice().sort((a, b) => (S[b] || 0) - (S[a] || 0));
      const h = list.map(p => { const a = (st.ans || {})[p]; return '<li class="' + (p === ctx.me ? 'me ' : '') + (st.phase === 'answer' && a ? 'done' : '') + '">' + pic((((ctx.players || {})[p]) || {}).avatar, nameOf(p), 'ni-ava') + '<b>' + esc(nameOf(p)) + '</b><span>' + (st.phase === 'reveal' && !revealed() ? (S[p] || 0) - gain(p) : S[p] || 0) + '</span></li>'; }).join('');
      const el = q('.ni-who'); if (el._h !== h) { el._h = h; el.innerHTML = h; }
    }
    const gain = p => ((st.res || []).find(r => r.pid === p) || {}).pts || 0, step = () => Math.max(900, Math.min(1700, 9000 / Math.max(1, (st.res || []).length)));
    const revealed = () => host.now() > (st.revealAt || 0) + 700 + step() * (st.res || []).length;
    /* Un seul tableau : qui a répondu pendant la manche, puis les réponses de la plus connue à la plus niche. */
    function table() {
      const S = st.scores || {}, rev = st.phase === 'reveal', done = !rev || revealed(), res = st.res || [], by = {}; res.forEach((r, i) => { by[r.pid] = [r, i]; });
      const all = (st.order || []).filter(p => (ctx.players || {})[p] || S[p]), list = rev ? res.map(r => r.pid) : all.slice().sort((a, b) => (S[b] || 0) - (S[a] || 0));
      const h = list.map(p => {
        const [r, i] = by[p] || [], a = (st.ans || {})[p], e = r && r.key ? ent(r.key) : null, note = !r ? '' : r.dup ? L3('En double : ÷ 2', 'Duplicate: ÷ 2', 'Repetida: ÷ 2') + (r.top ? ', +10' : '') : r.why === 'no' ? L3('Refusé', 'Rejected', 'Rechazada') : r.top ? L3('Bonus +10', '+10 bonus', 'Bonus +10') : e ? e.series || '' : '';
        const cell = rev ? (e ? '<div class="ni-ans">' + pic(e.img, e.name, 'ni-pic') + '<div><strong>' + esc(e.name) + '</strong><small><i class="ni-by">' + esc(nameOf(p)) + '</i><span' + (r.dup || r.top || r.why ? '' : ' class="ser"') + '>' + esc(note) + '</span></small></div></div>' : '<em><i class="ni-by">' + esc(nameOf(p)) + '</i>' + L3('Pas de réponse', 'No answer', 'Sin respuesta') + '</em>') : a ? '<em class="ok">' + svg('ok') + L3('A répondu', 'Answered', 'Ha respondido') + '</em>' : '<em>' + L3('Réfléchit…', 'Thinking…', 'Pensando…') + '</em>';
        return '<tr' + (rev ? ' data-i="' + i + '"' : '') + ' class="' + (p === ctx.me ? 'me ' : '') + (r && r.top ? 'top ' : '') + (r && r.why ? 'zero' : '') + '"><th scope="row"><span>' + pic((((ctx.players || {})[p]) || {}).avatar, nameOf(p), 'ni-ava') + '<b>' + esc(nameOf(p)) + '</b></span></th><td>' + cell + '</td>' + (rev ? '<td class="n"><b class="ni-pts">' + (r.pts ? '+' + r.pts : '0') + '</b></td>' : '') + '<td class="n">' + ((S[p] || 0) - (done ? 0 : gain(p))) + '</td></tr>';
      }).join('');
      const head = '<tr><th scope="col">' + L3('Joueur', 'Player', 'Jugador') + '</th><th scope="col">' + L3('Réponse', 'Answer', 'Respuesta') + '</th>' + (rev ? '<th scope="col" class="n">' + L3('Points', 'Points', 'Puntos') + '</th>' : '') + '<th scope="col" class="n">Total</th></tr>';
      const el = q('.ni-table'), html = '<thead>' + head + '</thead><tbody>' + h + '</tbody>'; el.classList.toggle('many', list.length > 6); el.classList.toggle('rev', rev); if (el._h !== html) { el._h = html; el.innerHTML = html; show(); }
    }
    const show = () => { if (st.phase === 'reveal') q('.ni-table').querySelectorAll('tbody tr').forEach(e => e.classList.toggle('in', Number(e.dataset.i) <= shownN)); follow(); };
    /* La ligne révélée reste à l'écran quand le tableau défile (12 joueurs sur téléphone). */
    function follow() { const t = q('.ni-tab'), e = q('.ni-table tbody tr[data-i="' + Math.max(0, Math.min(shownN, (st.res || []).length - 1)) + '"]'); if (!e || t.scrollHeight <= t.clientHeight) return; const a = t.getBoundingClientRect(), b = e.getBoundingClientRect(); if (b.bottom > a.bottom) t.scrollTop += b.bottom - a.bottom; else if (b.top < a.top) t.scrollTop -= a.top - b.top; }
    function tick() {
      if (!st) return; const now = host.now(), bar = q('.ni-time i'), tx = q('.ni-time span');
      if (st.phase === 'answer' || st.phase === 'vote') {
        const left = Math.max(0, (st.deadline || 0) - now), tot = (st.phase === 'vote' ? 15 : st.seconds || 4) * 1000, s = Math.ceil(left / 1000), free = left > 1e9; box.classList.toggle('free', free); if (free) { bar.style.transform = 'scaleX(0)'; tx.textContent = ''; box.classList.remove('hot'); return; } bar.style.transform = 'scaleX(' + Math.min(1, left / tot).toFixed(4) + ')'; tx.textContent = s + ' s'; box.classList.toggle('hot', left < 5000);
        if (s !== lastSec) { if (s <= 5 && s > 0 && st.phase === 'answer') sfx('tick', s <= 3 ? 'rare' : 'common'); lastSec = s; }
      } else { bar.style.transform = 'scaleX(0)'; tx.textContent = ''; box.classList.remove('hot'); }
      if (st.phase === 'reveal') {
        const n = Math.floor((now - (st.revealAt || 0) - 300) / step()), li = st.res || [];
        if (n !== shownN) { const was = shownN; shownN = n; show(); if (n >= 0 && n < li.length && n > was) { const r = st.res[n]; sfx(r.top ? 'reward' : r.pts ? 'card' : 'wrong', r.base > 80 ? 'epic' : 'common'); } if (n >= li.length) { who(); table(); } spot(Math.min(n, li.length - 1)); }
      }
    }
    /* Réponse en cours, en grand (la plus niche reste affichée à la fin). */
    function spot(n) {
      const r = (st.res || [])[shownN >= st.res.length ? Math.max(0, st.res.findIndex(x => x.top)) : n], el = q('.ni-mine'), e = r && r.key ? ent(r.key) : null; let h = '';
      if (e) h = pic(e.img, e.name, 'ni-pic') + '<div><strong>' + esc(e.name) + '</strong><small>' + esc(e.series || '') + '</small><small>' + (st.solo ? '' : L3('Proposé par ', 'By ', 'Por ') + esc(nameOf(r.pid))) + '</small><em>' + (r.pts ? '+' + r.pts : '0') + '</em></div>';
      el.classList.toggle('top', !!(r && r.top)); if (el._h !== h) { el._h = h; el.innerHTML = h; }
    }
    function loop() { raf = 0; if (!root.isConnected || !st || !root.offsetParent) { focusMode(); return; } tick(); raf = requestAnimationFrame(loop); }
    return { render, input: inp };
  }
  window.NicheView = View;

  /* ===================== Salon ===================== */
  if (window.WORDBOMB_DEMO) return;
  const FAR = window.WordbombCore.FAR;
  let engine = null, view = null, viewHost = null, timer = null, busy = false, loading = null;
  const now = () => (window.sakuServerNow ? window.sakuServerNow() : Date.now());
  /* Les données des catégories (115 Ko) ne sont chargées que pour ce jeu. */
  function load() {
    if (typeof NICHE_DATA !== 'undefined') return Promise.resolve(); if (loading) return loading;
    const m = document.querySelector('meta[name="niche-data"]');
    return (loading = new Promise((ok, no) => { const s = document.createElement('script'); s.src = m ? m.content : 'niche-data.js'; s.onload = ok; s.onerror = () => { loading = null; no(new Error('niche-data')); }; document.head.appendChild(s); }));
  }
  function getEngine() {
    if (engine) return engine; const d = window.sakuNameDict && window.sakuNameDict(); if (!d || typeof NICHE_DATA === 'undefined') return null;
    const g = {}, y = {}; (typeof GENERIC_CHARACTERS !== 'undefined' ? GENERIC_CHARACTERS : []).forEach(c => { g[c.id] = c.gender; }); ANIME_COVERS.forEach(a => { y[a.id] = a.year; });
    return (engine = N.build(d, NICHE_DATA, g, y));
  }
  async function ready() { await load(); if (window.sakuDataReady) await window.sakuDataReady.catch(() => {}); const e = getEngine(); if (!e) throw new Error('niche'); return e; }
  const S = () => { const s = (currentRoom && currentRoom.settings) || {}; return { rounds: clampN(s.niRounds, 3, 15, 8), seconds: sakuSecs(s.niSeconds, 15, 60, 25), types: String(s.niTypes || N.TYPES.join(',')).split(',').filter(t => N.TYPES.includes(t)) }; };
  const active = () => { const r = currentRoom || {}, ni = r.ni || {}; return Object.keys(r.players || {}).filter(p => (r.players[p] || {}).outInGame !== ni.gameId || !ni.gameId); };
  const ref = p => database.ref('rooms/' + roomCode + '/ni' + (p ? '/' + p : ''));
  window.niParticipants = () => active().filter(p => (((currentRoom || {}).ni || {}).order || []).includes(p));
  window.niDeal = async function () {
    let e; try { e = await ready(); if (window.sakuClockReady) await window.sakuClockReady(); } catch (x) { showNotification('Game data failed to load — check your connection and hard-refresh (Ctrl+Shift+R).'); return; }
    const snap = await database.ref('rooms/' + roomCode).once('value'), room = snap.val() || {}, o = S(), pids = Object.keys(room.players || {}), t = now(), scores = {};
    pids.forEach(p => { scores[p] = 0; }); const cats = e.pick(o.types, o.rounds, null, room.niSeen || []);
    const upd = { state: 'playing', characters: null, selections: null, restarts: null, niSeen: cats, ni: { titles: cats.map(c => e.resolve(c).title), gameId: Date.now(), phase: 'answer', solo: pids.length === 1, order: pids, cats, cat: cats[0], round: 0, rounds: cats.length, seconds: o.seconds, startAt: t, deadline: t + (o.seconds ? o.seconds * 1000 + 1200 : FAR), scores } };
    pids.forEach(p => { if ((room.players[p] || {}).outInGame) upd['players/' + p + '/outInGame'] = null; });
    await database.ref('rooms/' + roomCode).update(upd);
  };
  function toReveal(e, ni) {
    const act = active(), order = (ni.order || []).filter(p => act.includes(p)), res = e.score(ni.cat, order, ni.ans, ni.votes, ni.solo), scores = Object.assign({}, ni.scores), t = now(); res.forEach(r => { scores[r.pid] = (scores[r.pid] || 0) + r.pts; });
    return { phase: 'reveal', res, scores, revealAt: t, deadline: t + 700 + Math.max(900, Math.min(1700, 9000 / Math.max(1, res.length))) * res.length + (ni.solo ? 3500 : 6000) };
  }
  function nextRound(ni) {
    if (ni.round + 1 >= ni.rounds) return { phase: 'over', deadline: null }; const t = now();
    return { phase: 'answer', round: ni.round + 1, cat: ni.cats[ni.round + 1], ans: null, votes: null, res: null, revealAt: null, rush: null, startAt: t, deadline: t + (ni.seconds ? ni.seconds * 1000 + 800 : FAR) };
  }
  const push = u => { busy = true; const done = () => { setTimeout(() => { busy = false; }, 120); touchActivity(); }; ref().update(u).then(done, done); };
  window.niWatchdog = function () {
    if (busy || !isHost || !currentRoom || currentRoom.game !== 'niche' || currentRoom.state !== 'playing') return;
    const ni = currentRoom.ni, e = getEngine(); if (!ni || !ni.gameId) return; if (!e) { ready().catch(() => {}); return; }
    const t = now(), act = window.niParticipants(); if (!act.length) return;
    if (ni.phase === 'over') { busy = true; const d = () => { busy = false; }; database.ref('rooms/' + roomCode).update({ state: 'finished' }).then(d, d); return; }
    if (ni.phase === 'answer') {
      const all = act.every(p => (ni.ans || {})[p]);
      if (all && !ni.rush && ni.deadline - t > 4000) { push({ rush: 1, deadline: t + 4000 }); return; } // tout le monde a répondu : 4 s pour changer d'avis
      if (t < ni.deadline + 500) return;
      push(!ni.solo && act.length > 1 && act.some(p => ((ni.ans || {})[p] || {}).ok === 2) ? { phase: 'vote', deadline: t + (ni.seconds ? 15000 : FAR) } : toReveal(e, ni)); return;
    }
    if (ni.phase === 'vote') {
      const need = act.filter(p => ((ni.ans || {})[p] || {}).ok === 2), done = need.every(p => act.every(v => v === p || ((ni.votes || {})[p] || {})[v] !== undefined));
      if (done || t > ni.deadline + 400) push(toReveal(e, ni)); return;
    }
    if (ni.phase === 'reveal' && t > ni.deadline) push(nextRound(ni));
  };
  window.ensureNiHostTimer = function () { if (timer) return; timer = setInterval(() => { if (!(isHost && currentRoom && currentRoom.game === 'niche' && currentRoom.state === 'playing')) { clearInterval(timer); timer = null; return; } window.niWatchdog(); }, 300); };
  const BEST = 'saku_niche_best_v1', bestKey = () => BEST + ((((currentRoom || {}).ni || {}).seconds === 0) ? '_free' : ''), best = () => { try { return Number(localStorage.getItem(bestKey())) || 0; } catch (e) { return 0; } }; let reported = '', newBest = false;
  window.updateNiche = function () {
    const ni = currentRoom && currentRoom.ni, el = document.getElementById('niRoot'); if (!ni || !ni.gameId || !el) return;
    if (!getEngine() && !window.updateNiche.wait) { window.updateNiche.wait = 1; ready().then(() => { window.updateNiche.wait = 0; if (currentRoom && currentRoom.game === 'niche') window.updateNiche(); }, () => { window.updateNiche.wait = 0; }); }
    if (!view || viewHost !== el) {
      viewHost = el; view = View(el, { now, engine: getEngine, dict: () => window.sakuNameDict && window.sakuNameDict(), exit: () => returnToLobbyFromMulti(), end: () => hostEndGame(), canEnd: () => !!isHost, chat: () => toggleChatOverlay(),
        answer: h => { ref('ans/' + playerId).set({ key: h.entry.key, ok: h.ok }); touchActivity(); }, vote: (p, v) => { ref('votes/' + p + '/' + playerId).set(v); }, next: () => { const n = currentRoom.ni; if (!isHost || !n || busy) return; if (n.phase === 'reveal') push(nextRound(n)); else if (n.seconds === 0 && (n.phase === 'answer' || n.phase === 'vote')) push({ rush: 1, deadline: now() }); } });
    }
    if (ni.phase === 'over' && ni.solo && reported !== String(ni.gameId)) { reported = String(ni.gameId); const s = (ni.scores || {})[playerId] || 0; newBest = s > best(); if (newBest) try { localStorage.setItem(bestKey(), String(s)); } catch (e) {} }
    view.render(ni, { players: currentRoom.players || {}, me: playerId });
    if (ni.phase === 'over') renderMultiEnd('niche'); else document.getElementById('multiEndScreen').classList.remove('show');
  };
  window.niEnd = function () {
    const ni = currentRoom.ni || {}, P = currentRoom.players || {}, S = ni.scores || {}, rank = (ni.order || []).filter(p => P[p]).sort((a, b) => (S[b] || 0) - (S[a] || 0)), rows = rank.map(p => ({ pid: p, pts: (S[p] || 0) + ' pts' })), n = S[playerId] || 0;
    if (ni.solo) return { won: n >= N.SOLO_WIN * ni.rounds / 8, title: n + L3(' points', ' points', ' puntos'), sub: newBest ? L3('Nouveau record !', 'New personal best!', '¡Nuevo récord!') : L3('Ton record : ', 'Your best: ', 'Tu récord: ') + Math.max(best(), n), rows };
    const top = S[rank[0]] || 0, win = rank.filter(p => (S[p] || 0) === top), me = win.includes(playerId), inG = (ni.order || []).includes(playerId);
    return { won: inG ? me && top > 0 : null, title: me ? L3('Le plus niche, c’est toi !', 'You are the most niche!', '¡Eres quien más nicho sabe!') : L3('Partie terminée !', 'Game over!', '¡Fin de la partida!'), sub: win.map(p => (P[p] || {}).name || '?').join(', ') + L3(' : ', ': ', ': ') + top + L3(' points', ' points', ' puntos'), rows };
  };
})();
