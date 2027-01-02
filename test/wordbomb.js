/* Sakugame — Wordbomb : affichage (WordbombView, sans accès au salon) puis branchement au salon Firebase (rooms/<code>/wb).
   Les règles sont dans wordbomb-core.js. Le cercle autour de la bombe est le chrono ; sa mèche se consume en même temps. */
(function () {
  'use strict';
  const C = window.WordbombCore;
  const L3 = (fr, en, es) => { const l = (window.SAKU_I18N || {}).lang; return l === 'fr' ? fr : l === 'es' ? es : en; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeImg = u => /^(https:\/\/[^\s"'<>]+|data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+)$/i.test(String(u || '')) ? u : '';
  const RAR = { common: 1, uncommon: 1, rare: 1, epic: 1, legendary: 1, mythic: 1, special: 1 };
  const sfx = (k, r) => { if (window.SakuSfx) window.SakuSfx.play(k, r); };
  const still = () => document.documentElement.classList.contains('motion-reduce') || matchMedia('(prefers-reduced-motion:reduce)').matches;

  // Surligne la syllabe dans un mot tapé ou un nom (les accents et espaces sont ignorés pour la recherche).
  function mark(text, syl) {
    const chars = Array.from(String(text || '')), idx = []; let f = '';
    chars.forEach((c, i) => { const x = C.flat(c); for (const k of x) { f += k; idx.push(i); } });
    const at = syl ? f.indexOf(syl) : -1; if (at < 0) return esc(text);
    const a = idx[at], b = idx[at + syl.length - 1] + 1;
    return esc(chars.slice(0, a).join('')) + '<b>' + esc(chars.slice(a, b).join('')) + '</b>' + esc(chars.slice(b).join(''));
  }

  /* Bombe : cercle du chrono, corps ombré façon animé qui rougit avec le temps, et mèche qui se consume. */
  const BALL = '<svg class="wb-ball-art" viewBox="0 0 240 240" aria-hidden="true"><defs>' +
    '<linearGradient id="wbBody" x1=".2" y1=".05" x2=".8" y2="1"><stop offset="0" stop-color="#5a4bb0"/><stop offset=".5" stop-color="#352a78"/><stop offset="1" stop-color="#1d1648"/></linearGradient>' +
    '<linearGradient id="wbBrass" x1="0" x2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#f0b13c"/><stop offset="1" stop-color="#a9641a"/></linearGradient><clipPath id="wbClip"><circle cx="120" cy="124" r="76"/></clipPath></defs>' +
    '<circle class="wb-rope-burnt" cx="120" cy="120" r="108" fill="none"/><circle class="wb-rope" cx="120" cy="120" r="108" fill="none" pathLength="1" transform="rotate(-90 120 120)"/>' +
    '<g class="wb-bomb"><path class="wb-fuse-dead" d="M164 43C168 27 186 23 199 36" fill="none"/><path class="wb-fuse" d="M164 43C168 27 186 23 199 36" fill="none"/>' +
    '<g transform="rotate(28 156 60)"><rect x="138" y="41" width="36" height="24" rx="5" fill="url(#wbBrass)" stroke="#120d2b" stroke-width="5"/><path d="M143 48h26" stroke="#fff6d2" stroke-width="2.5" opacity=".8"/></g>' +
    '<circle cx="120" cy="124" r="76" fill="url(#wbBody)" stroke="#120d2b" stroke-width="6"/>' +
    '<g clip-path="url(#wbClip)"><path d="M208 84C214 160 150 206 66 184 90 214 150 222 190 190 214 168 220 120 208 84Z" fill="#120d2b" opacity=".5"/><path d="M190 104C192 148 164 182 122 190" fill="none" stroke="#a897ff" stroke-width="5" stroke-linecap="round" opacity=".55"/><circle class="wb-heat" cx="120" cy="124" r="78" fill="#ff2f45"/></g>' +
    '<path d="M62 106C66 84 80 69 98 63" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".9"/><circle cx="60" cy="124" r="5" fill="#fff" opacity=".9"/>' +
    '</g>' +
    '<g class="wb-spark"><path d="M0-21 5-7 19-10 9 0 19 10 5 7 0 21-5 7-19 10-9 0-19-10-5-7Z" fill="#ff7a1f"/><path d="M0-13 3.500-4.500 12-6 6 0 12 6 3.500 4.500 0 13-3.500 4.500-12 6-6 0-12-6-3.500-4.500Z" fill="#ffd23f"/><circle r="4.500" fill="#fffbe8"/></g></svg>';

  const ICON = { exit: '<path d="M14 5H6v14h8M10 12h10m0 0-3.500-3.500M20 12l-3.500 3.500"/>', end: '<path d="m6 6 12 12M18 6 6 18"/>', chat: '<path d="M4 5h16v11H11l-4 4v-4H4Z"/>', send: '<path d="M5 12h13m0 0-5.500-5.500M18 12l-5.500 5.500"/>' };
  const svg = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + '</svg>';

  /* host : { submit(hit), type(texte), now(), dict(), exit(), end() si hôte, chat(), unread() } */
  function View(root, host) {
    let st = null, ctx = {}, seen = '', turnKey = '', lastTick = 0, raf = 0, msgT = 0, boomT = 0, typeT = 0, typed = '';
    root.innerHTML = '<div class="wb" data-noi18n><div class="wb-bar"><span><button type="button" data-b="exit"></button><button type="button" data-b="end"></button></span><button type="button" data-b="chat"></button></div><div class="wb-stage"><div class="wb-side wb-side-l"><div class="wb-last" aria-live="polite"></div></div>' +
      '<div class="wb-center"><div class="wb-plate"><strong class="wb-syl"></strong><span class="wb-count"></span></div><div class="wb-ring"><svg class="wb-arrow" viewBox="-20 -120 40 240" aria-hidden="true"><path d="M0-118 19-88Q0-95-19-88Z" fill="#ffd9a8"/></svg>' +
      '<div class="wb-ball">' + BALL + '<span class="wb-sec" aria-hidden="true"></span><div class="wb-boom" aria-hidden="true"></div></div><ul class="wb-seats"></ul></div><p class="wb-turn" role="status"></p></div>' +
      '<div class="wb-side wb-side-r"><p class="wb-best"></p><h3 class="wb-hist-t"></h3><ol class="wb-hist"></ol></div></div>' +
      '<form class="wb-form" autocomplete="off"><div class="wb-field"><input type="text" class="wb-input" maxlength="48" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="send"><span class="wb-live" aria-hidden="true"></span><button type="button" class="wb-clear" hidden>×</button></div><button type="submit" class="wb-send"></button><button type="button" class="wb-skip" hidden></button></form><p class="wb-msg" role="alert"></p></div>';
    const keys = document.createElement('section'); keys.className = 'wb-keys';
    const q = s => root.querySelector(s), box = q('.wb'), inp = q('.wb-input'), rope = q('.wb-rope'), spark = q('.wb-spark'), ball = q('.wb-ball'), live = q('.wb-live'), fuse = q('.wb-fuse'), fuseLen = fuse.getTotalLength() || 48;
    const mine = () => !!st && st.phase === 'playing' && st.turn === ctx.me;
    const open = () => mine() && host.now() >= (st.startAt || 0);
    const nameOf = p => ((ctx.players || {})[p] || {}).name || '?';

    function say(txt, bad, soft) { const m = q('.wb-msg'); m.textContent = txt; m.classList.toggle('bad', !!bad); m.classList.toggle('soft', !!soft); clearTimeout(msgT); if (txt) msgT = setTimeout(() => { m.textContent = ''; }, 2600); }
    q('.wb-form').addEventListener('submit', e => {
      e.preventDefault(); const text = inp.value.trim(); if (!text || !open()) return;
      const d = host.dict(); if (!d) return;
      const hit = C.check(d, text, st.syl, st.used);
      if (hit.ok) { inp.value = ''; say(''); host.submit(hit); return; }
      say(hit.why === 'syl' ? L3('Il faut « ' + st.syl.toUpperCase() + ' » dans le nom.', 'The name must contain “' + st.syl.toUpperCase() + '”.', 'El nombre debe contener «' + st.syl.toUpperCase() + '».') :
        hit.why === 'used' ? L3('Déjà utilisé dans cette partie.', 'Already used in this game.', 'Ya se ha usado en esta partida.') : L3('Nom inconnu. Essaie autre chose !', 'Unknown name. Try something else!', 'Nombre desconocido. ¡Prueba otro!'), true);
      if (host.type) { clearTimeout(typeT); typeT = 0; host.type(text.slice(0, 40), st.turnNo, 1); }
      sfx('wrong'); box.classList.remove('nope'); void box.offsetWidth; box.classList.add('nope'); if (!phone.matches) inp.select();
    });
    inp.addEventListener('input', () => {
      if (!mine() || !host.type) return; typed = inp.value.slice(0, 40);
      if (!typeT) typeT = setTimeout(() => { typeT = 0; if (mine()) host.type(typed, st.turnNo); }, 140);
    });

    function entryOf(l) { const d = host.dict(); return (d && d.byKey.get(l.key)) || { name: l.name, series: '', img: '', r: '' }; }
    function pic(e, cls) { const u = safeImg(e.img), ch = esc((Array.from(String(e.name || '?'))[0] || '?').toUpperCase()); return '<span class="' + cls + '"><i>' + ch + '</i>' + (u ? '<img src="' + esc(u) + '" alt="" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '</span>'; }
    function boom() {
      const b = q('.wb-boom'); b.innerHTML = '';
      if (!still()) { const cols = ['#ff4d5e', '#ffb02e', '#ffe9a8', '#6fd3ff', '#ff8ad0']; let h = ''; for (let i = 0; i < 40; i++) { const a = i * 137.5, r = 70 + (i % 4) * 34; h += '<i style="--a:' + a + 'deg;--r:' + r + 'px;--c:' + cols[i % 5] + ';--d:' + (i % 4) * 40 + 'ms"></i>'; } b.innerHTML = h; }
      ball.classList.remove('exploding'); void ball.offsetWidth; ball.classList.add('exploding'); clearTimeout(boomT); boomT = setTimeout(() => { ball.classList.remove('exploding'); b.innerHTML = ''; }, 1500);
    }
    function event(first) {
      const l = st.last; if (!l) { q('.wb-last').innerHTML = ''; return; }
      const k = st.gameId + ':' + l.n + ':' + l.ok, el = q('.wb-last'); if (k === seen) return; seen = k;
      const who = l.pid === ctx.me && !st.solo ? L3('Toi', 'You', 'Tú') : nameOf(l.pid);
      if (l.ok) {
        const e = entryOf(l), r = RAR[e.r] ? e.r : e.kind === 'title' ? 'title' : 'common';
        el.innerHTML = '<figure class="wb-card r-' + r + '">' + pic(e, 'wb-card-pic') + '<figcaption><strong>' + mark(e.name, l.syl) + '</strong><small>' + esc(e.series || (e.kind === 'title' ? L3('Animé', 'Anime', 'Anime') : '')) + '</small>' + (st.solo ? '' : '<em>' + esc(who) + '</em>') + '</figcaption></figure>';
        if (!first) sfx(l.life ? 'level' : 'correct');
        if (l.life && !first) {
          const li = Array.from(root.querySelectorAll('.wb-seats li')).find(x => x.dataset.p === l.pid); if (li) { const f = document.createElement('span'); f.className = 'wb-plus'; f.textContent = L3('+1 vie', '+1 life', '+1 vida'); li.append(f); setTimeout(() => f.remove(), 2200); }
          if (l.pid === ctx.me) say(L3('Clavier complet : tu gagnes une vie !', 'Keyboard complete: you gain a life!', '¡Teclado completo: ganas una vida!'));
        }
      } else {
        el.innerHTML = '<div class="wb-miss"><strong>' + L3('Boum !', 'Boom!', '¡Bum!') + '</strong><span>' + (st.solo ? '' : (l.pid === ctx.me ? (l.out ? L3('Tu es éliminé', 'You are out', 'Quedas fuera') : L3('Tu perds une vie', 'You lose a life', 'Pierdes una vida')) : esc(nameOf(l.pid)) + ' ' + (l.out ? L3('est éliminé', 'is out', 'queda fuera') : L3('perd une vie', 'loses a life', 'pierde una vida'))) + '.') + '</span>' + ((l.ex || []).length ? '<small>' + L3('On pouvait dire', 'You could say', 'Se podía decir') + '</small><ul>' + l.ex.map(x => '<li>' + mark(x, l.syl) + '</li>').join('') + '</ul>' : '') + '</div>';
        if (!first) { boom(); sfx('boom'); if (phone.matches && (l.ex || []).length) { say(L3('On pouvait dire ', 'You could say ', 'Se podía decir ') + l.ex.slice(0, 2).join(', '), false, 1); if (l.pid === ctx.me && navigator.vibrate && !still()) try { navigator.vibrate([60, 40, 90]); } catch (e) {} } }
      }
    }
    /* Les joueurs sont en cercle autour de la bombe, le joueur local toujours en bas ; la flèche vise celui dont c'est le tour. */
    let seatHtml = '', turnA = null;
    function seats() {
      const P = ctx.players || {}, order = (st.order || []).filter(p => P[p] || (st.lives || {})[p] > 0 || st.phase === 'over'), n = order.length, ul = q('.wb-seats'), ring = q('.wb-ring');
      const me = Math.max(0, order.indexOf(ctx.me)), at = i => Math.PI / 2 + (i - me) * 2 * Math.PI / Math.max(1, n);
      box.classList.toggle('many', n > 7); box.classList.toggle('mid', n > 4); box.classList.toggle('solo', !!st.solo);
      const html = order.map((p, i) => {
        const l = (st.lives || {})[p] || 0, a = at(i); let lives = ''; if (l > 6) lives = '<i class="on"></i><em>×' + l + '</em>'; else for (let k = 0; k < Math.max(st.max, l); k++) lives += '<i class="' + (k < l ? 'on' : '') + '"></i>';
        return '<li data-p="' + esc(p) + '" class="' + (Math.cos(a) < -.35 ? 'L ' : Math.cos(a) > .35 ? 'R ' : '') + (l ? '' : 'out ') + (p === ctx.me ? 'me' : '') + '" style="left:' + (50 + 41 * Math.cos(a)).toFixed(2) + '%;top:' + (50 + 38 * Math.sin(a)).toFixed(2) + '%"><b class="wb-name">' + esc(nameOf(p)) + '</b>' + pic({ name: nameOf(p), img: (P[p] || {}).avatar }, 'wb-ava') +
          '<span class="wb-words" title="' + L3('Bonnes réponses', 'Correct answers', 'Respuestas correctas') + '">' + ((st.words || {})[p] || 0) + '</span><span class="wb-lives" role="img" aria-label="' + l + '/' + st.max + ' ' + L3('vies', 'lives', 'vidas') + '">' + lives + '</span><span class="wb-said"></span></li>';
      }).join('');
      if (html !== seatHtml) { seatHtml = html; ul.innerHTML = html; }
      ul.querySelectorAll('li').forEach(li => {
        const p = li.dataset.p, on = st.phase === 'playing' && st.turn === p, tp = on && st.typing && st.typing.n === st.turnNo ? st.typing : null, ty = tp ? tp.txt : '', sd = (st.said || {})[p], el = li.querySelector('.wb-said');
        li.classList.toggle('on', on); if (on) li.setAttribute('aria-current', 'true'); else li.removeAttribute('aria-current');
        // Bulle : en direct pour celui qui joue (rouge si l'essai est refusé), puis sa dernière bonne réponse.
        const h = on ? (p === ctx.me ? '' : ty ? mark(ty, st.syl) : '<u></u><u></u><u></u>') : sd ? mark(sd.t, sd.s) : '';
        if (el._h !== h) { el._h = h; el.innerHTML = h; }
        el.classList.toggle('live', on); el.classList.toggle('bad', !!(tp && tp.bad)); li.classList.toggle('recent', !!(st.last && st.last.ok && st.last.pid === p));
      });
      const k = order.indexOf(st.turn), arrow = q('.wb-arrow'); arrow.style.display = st.phase === 'playing' && k >= 0 ? '' : 'none';
      if (k >= 0) {
        const a = at(k), w = ring.clientWidth || 1, h = ring.clientHeight || 1; let d = Math.atan2(38 * Math.sin(a) * h, 41 * Math.cos(a) * w) * 180 / Math.PI + 90;
        if (turnA !== null) d = turnA + ((d - turnA) % 360 + 540) % 360 - 180; // tourne par le chemin le plus court
        turnA = d; arrow.style.transform = 'translate(-50%,-50%) rotate(' + d.toFixed(1) + 'deg)';
      }
      q('.wb-best').innerHTML = st.solo && ctx.best ? L3('Ton record', 'Your best', 'Tu récord') + ' <b>' + ctx.best + '</b>' : '';
    }
    addEventListener('resize', () => resized());
    /* Clavier de progression : à droite sur ordinateur, sous le champ sur téléphone. */
    const phone = matchMedia('(max-width:820px),(pointer:coarse) and (max-height:520px)');
    const place = () => {
      const ph = phone.matches; if (ph) { box.insertBefore(keys, q('.wb-form')); q('.wb-form').append(q('.wb-msg')); q('.wb-ring').append(q('.wb-last')); }
      else { q('.wb-side-r').prepend(keys); box.append(q('.wb-msg')); q('.wb-side-l').append(q('.wb-last')); }
      if (st) { focusMode(); seats(); }
    };
    /* Téléphone : pendant la partie, le jeu occupe exactement la zone visible au-dessus du clavier (menus du site cachés, aucun défilement). */
    const vv = window.visualViewport;
    function focusMode(off) {
      const on = !off && phone.matches && !!st && st.phase === 'playing' && root.isConnected && !!root.offsetParent;
      if (on !== box.classList.contains('focus')) { box.classList.toggle('focus', on); document.documentElement.classList.toggle('wb-focus', on); if (!on && document.activeElement === inp) inp.blur(); }
      if (!on) return;
      // Le site laisse le clavier passer par-dessus la page (overlaysContent) : visualViewport ne bouge pas, seule l'API VirtualKeyboard donne sa hauteur.
      const vk = navigator.virtualKeyboard, over = vk && vk.boundingRect ? vk.boundingRect.height : 0;
      const top = vv ? vv.offsetTop : 0, h = Math.max(220, Math.min(vv ? vv.height : innerHeight, innerHeight - over - top));
      box.style.setProperty('--vh', h + 'px'); box.style.setProperty('--vt', top + 'px');
      box.classList.toggle('kbd', h < 560);
    }
    const resized = () => { if (st && root.isConnected) { focusMode(); if (root.offsetParent) seats(); } };
    if (navigator.virtualKeyboard && navigator.virtualKeyboard.addEventListener) navigator.virtualKeyboard.addEventListener('geometrychange', resized);
    if (vv) { vv.addEventListener('resize', resized); vv.addEventListener('scroll', () => focusMode()); }
    // Toucher le jeu ouvre le clavier, et les boutons ne le ferment jamais.
    box.addEventListener('mousedown', e => { if (box.classList.contains('focus') && e.target !== inp) e.preventDefault(); });
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-b]'); if (b) { const f = host[b.dataset.b]; if (f) { inp.blur(); f(); } return; }
      if (e.target.closest('.wb-skip')) { host.skip(st.turnNo); return; }
      if (e.target.closest('.wb-clear')) { inp.value = ''; inp.dispatchEvent(new Event('input')); inp.focus({ preventScroll: true }); return; }
      if (box.classList.contains('focus') && (st.order || []).includes(ctx.me)) inp.focus({ preventScroll: true });
    });
    inp.addEventListener('input', () => { q('.wb-clear').hidden = !inp.value || !mine(); });
    inp.addEventListener('focus', () => hint()); inp.addEventListener('blur', () => hint());
    function hint() { if (st) inp.placeholder = !mine() ? '' : phone.matches ? (document.activeElement === inp ? L3('À toi ! Écris un nom…', 'Your turn! Type a name…', '¡Te toca! Escribe un nombre…') : L3('Touche ici pour écrire', 'Tap here to type', 'Toca aquí para escribir')) : L3('Un personnage ou un animé…', 'A character or an anime…', 'Un personaje o un anime…'); }
    place(); phone.addEventListener('change', place);
    function keyboard() {
      const inGame = (st.order || []).includes(ctx.me); keys.hidden = !inGame; if (!inGame) return;
      const k = (st.keys || {})[ctx.me] || { lv: 1 }, c = k.c || {}, now = mine() ? C.flat(inp.value) : '', done = [...C.ABC].filter(x => (c[x] || 0) >= k.lv).length;
      const rows = [C.ABC.slice(0, 8), C.ABC.slice(8, 16), C.ABC.slice(16)];
      const h = '<p class="wb-keys-t"><span>' + (k.lv === 1 ? L3('24 lettres = 1 vie', '24 letters = 1 life', '24 letras = 1 vida') : L3('Chaque lettre ' + k.lv + ' fois = 1 vie', 'Each letter ' + k.lv + ' times = 1 life', 'Cada letra ' + k.lv + ' veces = 1 vida')) + '</span><b>' + done + '/' + C.ABC.length + '</b></p>' +
        rows.map(r => '<div class="wb-keys-r">' + [...r].map(x => { const n = Math.min(k.lv, c[x] || 0); return '<span class="' + (n >= k.lv ? 'full' : n ? 'part' : '') + (n < k.lv && now.includes(x) ? ' now' : '') + '" style="--p:' + Math.round(n / k.lv * 100) + '%"' + ' aria-label="' + x.toUpperCase() + ' ' + n + '/' + k.lv + '">' + x.toUpperCase() + (k.lv > 1 && n < k.lv ? '<i>' + (k.lv - n) + '</i>' : '') + '</span>'; }).join('') + '</div>').join('');
      if (keys._h !== h) { keys._h = h; keys.innerHTML = h; }
    }
    inp.addEventListener('input', () => { if (st) keyboard(); });
    function render(state, context) {
      const first = !st || st.gameId !== state.gameId; st = state; ctx = context || {};
      seats(); event(first && !!(state.last));
      const k = st.gameId + ':' + st.turnNo, me = mine();
      box.classList.toggle('mine', me); box.classList.toggle('over', st.phase === 'over'); box.classList.toggle('watch', !(st.order || []).includes(ctx.me));
      const shown = st.phase === 'playing' && host.now() >= (st.startAt || 0);
      if (k !== turnKey) { turnKey = k; lastTick = 0; inp.value = ''; q('.wb-clear').hidden = true; if (me && !ctx.quiet) { const ae = document.activeElement; if (!ae || ae === inp || !/^(INPUT|TEXTAREA)$/.test(ae.tagName)) inp.focus({ preventScroll: true }); /* sauf si le joueur écrit dans la discussion */ if (!st.solo && phone.matches && navigator.vibrate && !still()) try { navigator.vibrate(35); } catch (e) {} if (!st.solo) sfx('tap'); } }
      // Le champ n'est jamais verrouillé : le verrouiller refermerait le clavier du téléphone entre deux tours.
      const sb = q('.wb-send'); sb.disabled = !me; sb.innerHTML = '<span>' + L3('Envoyer', 'Send', 'Enviar') + '</span>' + svg('send'); sb.setAttribute('aria-label', L3('Envoyer', 'Send', 'Enviar'));
      const sk = q('.wb-skip'); sk.hidden = !(host.skip && st.seconds === 0 && st.phase === 'playing' && (me || host.canEnd())); sk.textContent = me ? L3('Passer (−1 vie)', 'Skip (−1 life)', 'Pasar (−1 vida)') : L3('Passer son tour (−1 vie)', 'Skip their turn (−1 life)', 'Saltar su turno (−1 vida)');
      hint(); inp.setAttribute('aria-label', L3('Ta réponse', 'Your answer', 'Tu respuesta')); q('.wb-clear').setAttribute('aria-label', L3('Effacer', 'Clear', 'Borrar'));
      if (!q('[data-b]').innerHTML) ['exit', 'end', 'chat'].forEach(k => { q('[data-b=' + k + ']').innerHTML = svg(k) + (k === 'chat' ? '<i hidden></i>' : ''); });
      q('[data-b=exit]').setAttribute('aria-label', L3('Quitter la partie', 'Leave the game', 'Salir de la partida')); q('[data-b=end]').setAttribute('aria-label', L3('Finir la partie', 'End game', 'Terminar la partida')); q('[data-b=chat]').setAttribute('aria-label', L3('Discussion', 'Chat', 'Chat'));
      q('[data-b=exit]').hidden = !host.exit; q('[data-b=end]').hidden = !(host.end && host.canEnd()); q('[data-b=chat]').hidden = !host.chat;
      focusMode();
      const ty = !me && phone.matches && st.typing && st.typing.n === st.turnNo ? st.typing.txt : '';
      live.innerHTML = me ? '' : ty ? '<p><small>' + esc(nameOf(st.turn)) + '</small>' + mark(ty, st.syl) + '</p>' : phone.matches && st.phase === 'playing' ? '<span>' + L3('Au tour de ', 'Now playing: ', 'Turno de ') + '<b>' + esc(nameOf(st.turn)) + '</b></span>' : '<span>' + esc(st.phase === 'over' ? '' : L3('Attends ton tour…', 'Wait for your turn…', 'Espera tu turno…')) + '</span>';
      q('.wb-turn').innerHTML = st.phase === 'over' ? L3('Partie terminée', 'Game over', 'Fin de la partida') : me ? (st.solo ? L3('Écris un nom qui contient ces lettres', 'Type a name with these letters', 'Escribe un nombre con estas letras') : L3('À toi de jouer !', 'Your turn!', '¡Te toca!')) : L3('Au tour de ', 'Now playing: ', 'Turno de ') + '<b>' + esc(nameOf(st.turn)) + '</b>';
      const hist = (st.hist || []).slice().reverse(); q('.wb-hist-t').textContent = hist.length ? L3('Déjà dit', 'Already said', 'Ya dichos') : '';
      q('.wb-hist').innerHTML = hist.map(h => { const e = entryOf(h); return '<li>' + pic(e, 'wb-mini') + '<span>' + esc(e.name) + '</span></li>'; }).join('');
      keyboard(); paint(shown); if (!raf) raf = requestAnimationFrame(loop);
    }
    function paint() {
      if (!st) return; const now = host.now(), wait = (st.startAt || 0) - now, playing = st.phase === 'playing';
      const left = playing ? Math.max(0, (st.deadline || 0) - Math.max(now, st.startAt || 0)) : 0, p = playing ? Math.min(1, left / (st.fuse || 1)) : 0;
      const syl = q('.wb-syl'), txt = playing && wait <= 0 ? st.syl.toUpperCase() : playing ? '…' : '';
      if (syl.textContent !== txt) { syl.textContent = txt; syl.classList.remove('pop'); void syl.offsetWidth; syl.classList.add('pop'); }
      const cnt = playing && wait <= 0 && st.count ? String(st.count) : '', ce = q('.wb-count'); if (ce.textContent !== cnt) { ce.textContent = cnt; ce.title = L3('Personnages possibles', 'Possible characters', 'Personajes posibles'); }
      rope.style.strokeDasharray = p + ' 1';
      // La mèche garde un bout visible jusqu'à la fin : elle brûle de 100 % à 12 %.
      const part = playing ? .12 + .88 * p : 0, at = fuse.getPointAtLength(fuseLen * part); fuse.style.strokeDasharray = fuseLen * part + ' ' + fuseLen;
      spark.setAttribute('transform', 'translate(' + at.x.toFixed(1) + ' ' + at.y.toFixed(1) + ') rotate(' + (still() ? 0 : Math.round(now / 90) * 24 % 360) + ') scale(' + (still() ? 1 : .85 + .35 * Math.abs(Math.sin(now / 70))).toFixed(2) + ')'); spark.style.display = playing && wait <= 0 && p > 0 ? '' : 'none';
      const mood = !playing || wait > 0 || p > .55 ? 'm0' : left < 3500 ? 'm2' : 'm1'; if (ball.dataset.mood !== mood) ball.dataset.mood = mood;
      const hot = playing && wait <= 0 && left < 3500, free = left > 1e9; ball.classList.toggle('hot', hot); q('.wb-sec').textContent = !playing ? '' : wait > 0 ? (st.turnNo ? '' : Math.ceil(wait / 1000)) : free ? '' : Math.ceil(left / 1000);
      if (playing && wait <= 0 && left > 0 && !free && !ctx.quiet) { const gap = left < 2000 ? 220 : left < 4000 ? 450 : 1000; if (now - lastTick >= gap) { lastTick = now; sfx('tick', hot ? 'rare' : 'common'); } }
    }
    function loop() { raf = 0; if (!root.isConnected || !st || st.phase !== 'playing' || !root.offsetParent) { focusMode(!root.offsetParent || st && st.phase !== 'playing'); paint(); return; } paint(); raf = requestAnimationFrame(loop); }
    return { render, input: inp };
  }
  window.WordbombView = View;

  /* ===================== Salon ===================== */
  if (window.WORDBOMB_DEMO) return;
  let dict = null, view = null, viewHost = null, timer = null, busy = false, offset = 0, offBound = false;
  const now = () => Date.now() + offset;
  let clockSet = null; const clockOk = new Promise(r => { clockSet = r; });
  function bindClock() { if (offBound) return; try { database.ref('.info/serverTimeOffset').on('value', s => { offset = Number(s.val()) || 0; clockSet(); }); offBound = true; } catch (e) {} }
  function getDict() {
    if (dict) return dict; if (typeof ENCYCLOPEDIA === 'undefined' || typeof ANIME_COVERS === 'undefined') return null;
    const chars = []; ENCYCLOPEDIA.list.forEach(g => g.edition ? 0 : g.cards.forEach(c => chars.push({ id: c.i, name: c.m, img: c.u, series: g.label, al: c.a, k: c.k, r: c.r })));
    // Titres français et noms courants qui manquent à la base (par identifiant AniList, puis par nom de fiche).
    const more = { 16498: ['l attaque des titans', 'attaque des titans'], 523: ['totoro', 'mon voisin totoro'], 101280: ['slime', 'moi quand je me reincarne en slime'], 431: ['le chateau ambulant', 'chateau ambulant'], 513: ['le chateau dans le ciel', 'chateau dans le ciel', 'laputa'], 578: ['le tombeau des lucioles', 'tombeau des lucioles'], 512: ['kiki la petite sorciere', 'kiki'], 109979: ['le garcon et le heron'], 235: ['detective conan', 'conan'], 20623: ['parasite', 'parasyte'], 21613: ['tanya the evil'], 10620: ['future diary', 'le journal du futur'], 849: ['haruhi suzumiya', 'suzumiya haruhi', 'haruhi'], 232: ['sakura chasseuse de cartes', 'card captor sakura', 'sakura card captor'], 1254: ['chevaliers du zodiaque', 'les chevaliers du zodiaque'], 967: ['ken le survivant', 'hokuto no ken'], 338: ['la rose de versailles', 'rose de versailles', 'lady oscar'], 245: ['great teacher onizuka', 'onizuka'], 45: ['kenshin', 'kenshin le vagabond'], 853: ['ouran', 'ouran host club'], 199: ['chihiro', 'le voyage de chihiro', 'voyage de chihiro'], 16664: ['le conte de la princesse kaguya', 'conte de la princesse kaguya'], 12355: ['les enfants loups', 'enfants loups'], 2236: ['la traversee du temps'], 20981: ['le garcon et la bete'], 6213: ['railgun'], 339: ['lain'], 185407: ['takopi'], 1453: ['juliette je t aime'], 1430: ['le chateau de cagliostro', 'cagliostro', 'lupin', 'lupin 3'], 11771: ['kuroko s basket', 'kuroko'], 164: ['princesse mononoke'], 2890: ['ponyo', 'ponyo sur la falaise'], 16662: ['le vent se leve'], 597: ['le royaume des chats'], 585: ['si tu tends l oreille'], 20555: ['souvenirs de marnie', 'marnie'], 1293: ['lamu'], 416: ['porco rosso'], 572: ['nausicaa', 'nausicaa de la vallee du vent'], 7711: ['arrietty', 'arrietty le petit monde des chapardeurs'], 106286: ['les enfants du temps'] };
    // Titres français bien écrits : ce sont eux que montrent les propositions.
    const FR = {"147105": "L’Atelier des sorciers", "161645": "Les Carnets de l’apothicaire", "132405": "Sexy Cosplay Doll", "20464": "Haikyu!! Les As du volley", "114124": "Moriarty", "147103": "Mon mariage heureux", "4081": "Le Pacte des yôkai", "98444": "Au grand air", "1029": "Souvenirs goutte à goutte", "10029": "La Colline aux coquelicots", "125426": "La Voie du tablier", "120697": "Arrête de me chauffer, Nagatoro", "99468": "Quand Takagi me taquine", "100977": "Les Brigades immunitaires", "6045": "Sawako", "159831": "Bucket List of the Dead", "177689": "L’Été où Hikaru est mort", "139589": "Kotaro en solo", "20770": "Yona, princesse de l’aube", "16498": "L’Attaque des Titans", "523": "Mon voisin Totoro", "431": "Le Château ambulant", "16664": "Le Conte de la princesse Kaguya", "12355": "Les Enfants loups", "2236": "La Traversée du temps", "20981": "Le Garçon et la Bête", "585": "Si tu tends l’oreille", "106286": "Les Enfants du temps", "967": "Ken le survivant", "10620": "Le Journal du futur", "232": "Sakura, chasseuse de cartes", "101291": "Bunny Girl Senpai", "7054": "Maid Sama!", "7711": "Arrietty, le petit monde des chapardeurs", "98436": "L’Épouse du sorcier ancien", "338": "La Rose de Versailles", "1453": "Juliette je t’aime", "21804": "Saiki Kusuo", "457": "Mushi-Shi", "99426": "Direction l’Antarctique"};
    const titles = sakuCleanAnimes(ANIME_COVERS).map((a, i) => ({ id: a.id, name: a.name, img: a.image, k: i, al: (FR[a.id] ? [FR[a.id]] : []).concat(a.al || [], (typeof BG_ANIME_EXTRA !== 'undefined' && BG_ANIME_EXTRA[bgNorm(a.name)]) || [], more[a.id] || []) }));
    const extra = { momonga: ['ainz'], 'hitori gotou': ['bocchi'], 'teach marshall': ['barbe noire', 'marshall d teach'], 'newgate edward': ['barbe blanche'], enel: ['ener'], 'guy might': ['gai', 'gai maito', 'gai sensei'], tobi: ['obito', 'obito uchiha'], pain: ['nagato uzumaki'], 'krista lenz': ['historia', 'historia reiss'], 'jinzouningen 18 gou': ['c18', 'android 18', 'cyborg 18'], 'jinzouningen 17 gou': ['c17', 'android 17', 'cyborg 17'], 'jinzouningen 16 gou': ['c16', 'cyborg 16'], 'muten roushi': ['tortue geniale', 'maitre roshi'], 'mister satan': ['mr satan', 'hercule satan', 'hercule'], yhwach: ['ywach', 'yhwach'], 'chizome akaguro': ['stain'], 'tsuyu asui': ['froppy'], 'edward elric': ['ed elric'], sylphiette: ['sylphie'], 'jin u seong': ['jinwoo', 'sung jinwoo', 'sung jin woo', 'jin woo'], 'hae in cha': ['cha hae in'], 'zero two': ['02'], 'tsubasa oozora': ['olive', 'olivier atton', 'olive atton'], howl: ['hauru', 'hauru'], kaonashi: ['sans visage'], 'tooka yatogami': ['tohka'], usopp: ['pipo'], 'captain harlock': ['albator'], zeke: ['sieg', 'sieg jager', 'zeke yeager'], 'yami yuugi': ['atem', 'pharaon'], 'kaito kuroba': ['kaito kid', 'kid'], 'bertolt hoover': ['bertholdt', 'bertholt'], 'nate river': ['near'], 'mihael keehl': ['mello'], 'ryou saeba': ['nicky larson'], cerberus: ['kero', 'kerochan'], hyoga: ['hyoga'], 'enji todoroki': ['endeavor'], 'usagi tsukino': ['bunny', 'bunny tsukino'], kite: ['kaito'], 'chrollo lucilfer': ['kuroro'] };
    if (typeof BG_CHAR_EXTRA !== 'undefined') Object.keys(BG_CHAR_EXTRA).forEach(k => { const n = C.norm(k); extra[n] = (extra[n] || []).concat(BG_CHAR_EXTRA[k]); });
    return (dict = C.build(chars, titles, extra));
  }
  const S = () => { const s = (currentRoom && currentRoom.settings) || {}; return { lives: clampN(s.wbLives, 1, 5, C.LIVES), seconds: sakuSecs(s.wbSeconds, 6, 20, C.SECONDS) }; };
  const active = r => { const x = r || currentRoom || {}, wb = x.wb || {}; return Object.keys(x.players || {}).filter(p => (x.players[p] || {}).outInGame !== wb.gameId || !wb.gameId); };
  /* Toute avancée passe par une transaction : la réponse du joueur et l'explosion décidée par l'hôte ne peuvent pas compter toutes les deux. */
  function change(from, fn) {
    return database.ref('rooms/' + roomCode + '/wb').transaction(cur => {
      if (cur === null) return null;
      if (cur.gameId !== from.gameId || cur.turnNo !== from.turnNo || cur.phase !== 'playing') return undefined;
      return fn(cur) || undefined;
    });
  }
  window.sakuNameDict = getDict; window.sakuServerNow = () => { bindClock(); return now(); }; // partagés avec Niche!
  // À attendre avant de lancer une partie : sans l'heure du serveur, le chrono serait décalé chez les autres joueurs.
  window.sakuClockReady = () => { bindClock(); return Promise.race([clockOk, new Promise(r => setTimeout(r, 2500))]); };
  window.wbParticipants = () => active().filter(p => (((currentRoom || {}).wb || {}).order || []).includes(p));
  window.wbDeal = async function () {
    await window.sakuClockReady(); const d = getDict(); if (!d) { showNotification('Game data failed to load — check your connection and hard-refresh (Ctrl+Shift+R).'); return; }
    const snap = await database.ref('rooms/' + roomCode).once('value'), room = snap.val() || {}, o = S();
    const st = C.start(d, Object.keys(room.players || {}), { lives: o.lives, seconds: o.seconds, gameId: Date.now() }, now());
    const upd = { state: 'playing', characters: null, selections: null, restarts: null, wb: st };
    Object.keys(room.players || {}).forEach(p => { if ((room.players[p] || {}).outInGame) upd['players/' + p + '/outInGame'] = null; });
    await database.ref('rooms/' + roomCode).update(upd);
  };
  window.wbWatchdog = function () {
    if (busy || !isHost || !currentRoom || currentRoom.game !== 'wordbomb' || currentRoom.state !== 'playing') return;
    const wb = currentRoom.wb, d = getDict(); if (!wb || !wb.gameId || !d) return;
    const done = () => { busy = false; touchActivity(); }, act = active(); if (!act.length) return;
    if (wb.phase === 'over') { busy = true; database.ref('rooms/' + roomCode).update({ state: 'finished' }).then(done, done); return; }
    if (C.alive(wb).some(p => !act.includes(p))) { busy = true; change(wb, c => C.prune(d, c, act, now())).then(done, done); return; }
    if (now() < (wb.deadline || 0) + 500) return; // marge pour une réponse envoyée à la dernière seconde
    busy = true; change(wb, c => now() >= (c.deadline || 0) + 500 ? C.explode(d, c, now(), act) : null).then(done, done);
  };
  window.ensureWbHostTimer = function () {
    bindClock(); if (timer) return;
    timer = setInterval(() => { if (!(isHost && currentRoom && currentRoom.game === 'wordbomb' && currentRoom.state === 'playing')) { clearInterval(timer); timer = null; return; } window.wbWatchdog(); }, 250);
  };
  const BEST = 'saku_wordbomb_best_v1';
  const bestKey = () => BEST + ((((currentRoom || {}).wb || {}).seconds === 0) ? '_free' : ''); // sans limite : record à part
  const best = () => { try { return Number(localStorage.getItem(bestKey())) || 0; } catch (e) { return 0; } };
  let reported = '';
  window.updateWordbomb = function () {
    const wb = currentRoom && currentRoom.wb, el = document.getElementById('wbRoot'); if (!wb || !wb.gameId || !el) return; bindClock();
    if (!getDict() && window.sakuDataReady && !window.updateWordbomb.wait) { window.updateWordbomb.wait = 1; window.sakuDataReady.then(() => { window.updateWordbomb.wait = 0; if (currentRoom && currentRoom.game === 'wordbomb') window.updateWordbomb(); }, () => {}); }
    if (!view || viewHost !== el) {
      viewHost = el; view = View(el, { now, dict: getDict, exit: () => returnToLobbyFromMulti(), end: () => hostEndGame(), canEnd: () => !!isHost, chat: () => toggleChatOverlay(),
        skip: n => { const from = currentRoom.wb, d = getDict(), act = active(); if (!from || from.turnNo !== n || from.seconds !== 0 || (from.turn !== playerId && !isHost)) return; change(from, c => C.explode(d, c, now(), act)).then(() => touchActivity(), () => {}); },
        type: (txt, n, bad) => { try { database.ref('rooms/' + roomCode + '/wb/typing').set({ n: n, txt: String(txt).slice(0, 40), bad: bad ? 1 : null }); } catch (e) {} },
        submit: hit => { const from = currentRoom.wb, d = getDict(), act = active(); change(from, c => now() > (c.deadline || 0) + 450 ? null : C.answer(d, c, playerId, hit, now(), act)).then(r => { if (!r || !r.committed) showNotification(L3('Trop tard, la bombe a explosé !', 'Too late, the bomb went off!', '¡Demasiado tarde, la bomba ha explotado!')); touchActivity(); }, () => {}); } });
    }
    const prev = best(), mineN = (wb.words || {})[playerId] || 0;
    if (wb.phase === 'over' && wb.solo && reported !== String(wb.gameId) && (wb.order || []).includes(playerId)) {
      reported = String(wb.gameId); window.wbNewBest = mineN > prev; if (mineN > prev) try { localStorage.setItem(bestKey(), String(mineN)); } catch (e) {}
      if (window.sakuWordbombSolo && wb.seconds !== 0) window.sakuWordbombSolo(wb.gameId, mineN);
    }
    view.render(wb, { players: currentRoom.players || {}, me: playerId, best: Math.max(prev, wb.phase === 'over' ? mineN : 0) });
    if (wb.phase === 'over') renderMultiEnd('wordbomb'); else document.getElementById('multiEndScreen').classList.remove('show');
  };
  /* Écran de fin : titre, sous-titre et classement. */
  window.wbEnd = function () {
    const wb = currentRoom.wb || {}, P = currentRoom.players || {}, w = wb.words || {}, n = w[playerId] || 0, sW = k => k + ' ' + (k > 1 ? L3('réponses', 'answers', 'respuestas') : L3('réponse', 'answer', 'respuesta'));
    const rank = C.ranking(wb).filter(p => P[p]);
    if (wb.solo) return { won: n >= C.SOLO_WIN, title: sW(n), sub: window.wbNewBest ? L3('Nouveau record !', 'New personal best!', '¡Nuevo récord!') : L3('Ton record : ', 'Your best: ', 'Tu récord: ') + Math.max(best(), n), rows: rank.map(p => ({ pid: p, pts: sW(w[p] || 0) })) };
    const me = wb.winner === playerId, inGame = (wb.order || []).includes(playerId);
    return { won: inGame ? me : null, title: me ? L3('Tu gagnes la partie !', 'You win!', '¡Has ganado!') : L3('Partie terminée !', 'Game over!', '¡Fin de la partida!'), sub: me ? L3('La mèche n’a pas eu raison de toi.', 'The fuse never got you.', 'La mecha no ha podido contigo.') : ((P[wb.winner] || {}).name || '?') + ' ' + L3('est le dernier en vie.', 'is the last one standing.', 'es el último en pie.'), rows: rank.map(p => ({ pid: p, pts: sW(w[p] || 0) })) };
  };
})();
