/* Sakugame — Color Guess : affichage (ColorView), équipes du lobby et branchement au salon (rooms/<code>/co). Règles : color-core.js.
   Images dans color-img/ : <empreinte>a = zone en gris, m = masque de la zone, o = image d'origine (montrée à la révélation seulement). */
(function () {
  'use strict';
  const C = window.ColorCore;
  const L3 = (fr, en, es) => { const l = (window.SAKU_I18N || {}).lang; return l === 'fr' ? fr : l === 'es' ? es : en; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeImg = u => /^(https:\/\/[^\s"'<>]+|data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+)$/i.test(String(u || '')) ? u : '';
  const sfx = (k, r) => { if (window.SakuSfx) window.SakuSfx.play(k, r); };
  const ava = (u, name) => { u = safeImg(u); return '<span class="co-ava"><i>' + esc((Array.from(String(name || '?'))[0] || '?').toUpperCase()) + '</i>' + (u ? '<img src="' + esc(u) + '" alt="" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '</span>'; };
  const P = { exit: 'M14 5H6v14h8M10 12h10m0 0-3.500-3.500M20 12l-3.500 3.500', end: 'm6 6 12 12M18 6 6 18', chat: 'M4 5h16v11H11l-4 4v-4H4Z', ok: 'm5 12.500 4.500 4.500L19 7.500' };
  const svg = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + P[k] + '"/></svg>';
  const heart = on => '<svg class="co-h' + (on ? '' : ' off') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.500 4 12.600a5 5 0 0 1 8-6 5 5 0 0 1 8 6Z"/></svg>';
  const ZONES = { hair: ['Les cheveux', 'The hair', 'El pelo'], hairm: ['Les cheveux et la moustache', 'The hair and mustache', 'El pelo y el bigote'], body: ['Le corps', 'The body', 'El cuerpo'], bow: ['Le nœud', 'The bow', 'El lazo'], cape: ['La cape', 'The cape', 'La capa'], cloak: ['Le manteau', 'The cloak', 'El manto'], coat: ['Le manteau', 'The coat', 'El abrigo'], eyes: ['Les yeux', 'The eyes', 'Los ojos'], gi: ['Le kimono', 'The gi', 'El gi'], gloves: ['Les gants', 'The gloves', 'Los guantes'], hat: ['Le chapeau', 'The hat', 'El sombrero'], headphones: ['Le casque audio', 'The headphones', 'Los auriculares'], jacket: ['La veste', 'The jacket', 'La chaqueta'], mask: ['Le masque', 'The mask', 'La máscara'], outfit: ['La casquette et la veste', 'The cap and jacket', 'La gorra y la chaqueta'], scarf: ['L’écharpe', 'The scarf', 'La bufanda'], shirt: ['Le haut', 'The top', 'La parte de arriba'], spots: ['Les parties lisses', 'The smooth patches', 'Las partes lisas'], suit: ['La tenue', 'The outfit', 'El traje'], sweater: ['Le pull', 'The sweater', 'El jersey'], vest: ['Le gilet', 'The vest', 'El chaleco'] };
  const zone = z => L3.apply(null, ZONES[z] || ['La zone', 'The area', 'La zona']);
  const TEAM = [['Rouge', 'Red', 'Rojo', '#ff7383'], ['Bleue', 'Blue', 'Azul', '#6cb6ff'], ['Verte', 'Green', 'Verde', '#5fd99a'], ['Jaune', 'Yellow', 'Amarillo', '#ffd35c']];
  const teamName = i => L3('Équipe ', 'Team ', 'Equipo ') + L3(TEAM[i][0].toLowerCase(), TEAM[i][1], TEAM[i][2].toLowerCase());
  const SW = ['#d92b35', '#f07b2a', '#f7c93c', '#9ccb3f', '#2f9e58', '#2bb3b8', '#6cc3f2', '#3563c9', '#7a4fc0', '#ee8fb5', '#8a5a3a', '#f0d9b0', '#f2f2f2', '#22242c'];
  const pctTxt = v => (Math.round(v * 10) / 10).toString().replace('.', L3(',', '.', ',')) + ' %', ptsTxt = v => String(Math.round((v || 0) * 10) / 10).replace('.', L3(',', '.', ','));
  const START = '#9a9a9a';

  /* host : { data(), send(hex), next(), now(), exit, end, canEnd, chat } */
  function View(root, host) {
    let st = null, ctx = {}, raf = 0, key = '', lastSec = 99, hsl = [0, 0, 60], touched = false, sent = null, pix = null, wantImg = -1, dirty = false, autoSent = '', revealed = false;
    root.innerHTML = '<div class="co" data-noi18n><div class="co-bar"><span><button type="button" data-b="exit"></button><button type="button" data-b="end"></button></span><b class="co-round"></b><button type="button" data-b="chat"></button></div>' +
      '<div class="co-pic"><canvas width="480" height="480" role="img"></canvas><img class="co-true" alt="" hidden></div>' +
      '<div class="co-side"><div class="co-head"><h2></h2><p></p></div><div class="co-time" role="timer"><i></i><span></span></div>' +
      '<div class="co-pick"><div class="co-sw">' + SW.map(c => '<button type="button" data-c="' + c + '" style="background:' + c + '"></button>').join('') + '</div>' +
      [0, 1, 2].map(i => '<label class="co-sl"><span></span><input type="range" min="0" max="' + (i ? 100 : 359) + '" step="1" data-i="' + i + '"></label>').join('') +
      '<button type="button" class="co-ok"></button></div><div class="co-cmp" hidden></div><p class="co-note"></p><div class="co-tab"><table class="co-table"></table></div><button type="button" class="co-next"></button></div></div>';
    const q = s => root.querySelector(s), box = q('.co'), cv = q('canvas'), g = cv.getContext('2d', { willReadFrequently: true }), sl = Array.from(root.querySelectorAll('.co-sl input')), tru = q('.co-true'), nameOf = p => ((ctx.players || {})[p] || {}).name || '?';
    const phone = matchMedia('(max-width:820px),(pointer:coarse) and (max-height:520px)');
    const act = () => (st.order || []).filter(p => (ctx.players || {})[p] && !(ctx.out || []).includes(p)), plays = () => !!st && C.playing(st, act()).includes(ctx.me), hex = () => C.hslToHex(hsl[0], hsl[1], hsl[2]), open = () => plays() && st.phase === 'answer' && host.now() < (st.deadline || 0);
    function focusMode() { const on = phone.matches && !!st && st.phase !== 'over' && root.isConnected && !!root.offsetParent; if (on !== box.classList.contains('focus')) { box.classList.toggle('focus', on); document.documentElement.classList.toggle('wb-focus', on); } }
    addEventListener('resize', () => { if (st) focusMode(); });

    /* --- Image --- */
    const load = (src, cors) => new Promise((ok, no) => { const i = new Image(); if (cors) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const made = new Map(); // images prêtes (la manche en cours et la suivante)
    const rowOf = n => C.rowOf(st, n, host.data());
    function ready(n) {
      if (made.has(n)) return made.get(n); const row = rowOf(n), p = row && row[5] && row[5].img ? fromAnilist(n, row) : fromFiles(n, row); made.set(n, p); p.catch(() => made.delete(n)); if (made.size > 3) made.delete(made.keys().next().value); return p;
    }
    async function fromFiles(n, row) {
      const f = 'color-img/' + String(((row || [])[5] || {}).f || n).replace(/\W/g, ''), [a, m] = await Promise.all([load(f + 'a.webp'), load(f + 'm.webp')]), c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = c.height = 480;
      x.drawImage(m, 0, 0, 480, 480); const M = x.getImageData(0, 0, 480, 480).data, al = new Uint8Array(230400); for (let i = 0; i < 230400; i++) al[i] = M[i * 4] > 6 ? M[i * 4] : 0; x.drawImage(a, 0, 0, 480, 480); return prep(n, x.getImageData(0, 0, 480, 480), al, f + 'o.webp');
    }
    async function fromAnilist(n, row) {
      const o = row[5], i = await load(window.ColorMask.SRC + o.img + '?c=1', true); await new Promise(r => setTimeout(r, 30)); // laisse l'écran se dessiner avant le calcul
      const r = window.ColorMask.build(i, Object.assign({ hex: row[3], e: row[4] }, o)); return prep(n, r.base, r.alpha, r.orig.toDataURL('image/jpeg', .9));
    }
    function prep(n, D, al, orig) {
      const d = D.data, idx = []; for (let i = 0; i < al.length; i++) if (al[i]) idx.push(i * 4);
      const N = idx.length, I = Uint32Array.from(idx), A = new Uint8Array(N), V = new Uint8Array(N), B = new Uint8Array(N * 3);
      for (let j = 0; j < N; j++) { const i = I[j]; A[j] = al[i / 4]; V[j] = Math.round(.299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]); B[j * 3] = d[i]; B[j * 3 + 1] = d[i + 1]; B[j * 3 + 2] = d[i + 2]; }
      return { D, I, A, V, B, n, orig };
    }
    async function picture(n) {
      if (wantImg === n) return; wantImg = n; pix = null; g.fillStyle = '#14233a'; g.fillRect(0, 0, 480, 480); box.classList.add('wait');
      for (let k = 0; k < 3 && wantImg === n; k++) try { const p = await ready(n); if (wantImg !== n) return; pix = p; box.classList.remove('wait'); dirty = true; return; } catch (e) { await new Promise(r => setTimeout(r, 700)); }
      if (wantImg === n) { wantImg = -1; setTimeout(() => { if (wantImg === -1 && st && root.isConnected && C.item(st) === n) picture(n); }, 1500); } // connexion lente : on réessaie tant que la manche dure
    }
    function paint(h) {
      if (!pix) return; const { D, I, A, V, B } = pix, d = D.data, row = rowOf(pix.n); if (!row) return; const T = h ? C.lut(h, row[4]) : null;
      for (let j = 0; j < I.length; j++) { const i = I[j], v = V[j] * 3, a = A[j] / 255, b = j * 3; if (!T) { d[i] = B[b]; d[i + 1] = B[b + 1]; d[i + 2] = B[b + 2]; } else { d[i] = B[b] + a * (T[v] - V[j]); d[i + 1] = B[b + 1] + a * (T[v + 1] - V[j]); d[i + 2] = B[b + 2] + a * (T[v + 2] - V[j]); } }
      g.putImageData(D, 0, 0);
    }
    /* --- Réglage --- */
    function knobs() {
      const [h, s, l] = hsl; sl.forEach((e, i) => { if (Number(e.value) !== hsl[i]) e.value = hsl[i]; });
      sl[0].style.setProperty('--t', 'linear-gradient(90deg,#f00,#ff0 17%,#0f0 33%,#0ff 50%,#00f 67%,#f0f 83%,#f00)');
      sl[1].style.setProperty('--t', 'linear-gradient(90deg,' + C.hslToHex(h, 0, l) + ',' + C.hslToHex(h, 100, l) + ')'); sl[2].style.setProperty('--t', 'linear-gradient(90deg,#000,' + C.hslToHex(h, s, 50) + ',#fff)');
      box.style.setProperty('--mine', hex()); sl.forEach((e, i) => e.style.setProperty('--k', i ? hex() : C.hslToHex(h, 100, 50)));
    }
    function set(v) { if (!open()) return; hsl = v; touched = true; knobs(); dirty = true; button(); }
    sl.forEach((e, i) => e.addEventListener('input', () => { const v = hsl.slice(); v[i] = Number(e.value); if (!i && v[1] < 5) { v[1] = 60; } set(v); }));
    box.addEventListener('click', e => {
      const b = e.target.closest('[data-b]'); if (b) { const f = host[b.dataset.b]; if (f) f(); return; }
      const c = e.target.closest('[data-c]'); if (c) { set(C.hexToHsl(c.dataset.c)); sfx('tap'); return; }
      if (e.target.closest('.co-ok')) { if (open()) { touched = true; sent = hex(); host.send(sent); sfx('card'); button(); dirty = true; } return; }
      if (e.target.closest('.co-next')) host.next();
    });
    function button() { const b = q('.co-ok'), same = sent && sent === hex(); b.classList.toggle('sent', !!same); b.innerHTML = same ? svg('ok') + L3('Validé', 'Locked in', 'Confirmado') : sent ? L3('Valider le changement', 'Lock in the change', 'Confirmar el cambio') : L3('Valider', 'Lock in', 'Confirmar'); }

    function render(state, context) {
      st = state; ctx = context || {}; const it = C.item(st), row = rowOf(it), me = plays(), ans = st.phase === 'answer';
      const k = st.gameId + ':' + st.round, fresh = k !== key; if (fresh) { if (key.split(':')[0] !== String(st.gameId)) { made.clear(); wantImg = -1; pix = null; } key = k; lastSec = 99; hsl = C.hexToHsl(START); hsl[2] = 60; touched = false; sent = ((st.ans || {})[ctx.me] || {}).c || null; if (sent) { hsl = C.hexToHsl(sent); touched = true; } knobs(); revealed = false; tru.hidden = true; tru.removeAttribute('src'); }
      box.className = box.className.replace(/\bp-\w+/g, '').trim() + ' p-' + st.phase; box.classList.toggle('solo', !!st.solo); box.classList.toggle('watch', !me); focusMode();
      if (!q('[data-b]').innerHTML) ['exit', 'end', 'chat'].forEach(x => { q('[data-b=' + x + ']').innerHTML = svg(x) + (x === 'chat' ? '<i hidden></i>' : ''); });
      q('[data-b=exit]').setAttribute('aria-label', L3('Quitter la partie', 'Leave the game', 'Salir de la partida')); q('[data-b=end]').setAttribute('aria-label', L3('Finir la partie', 'End game', 'Terminar la partida')); q('[data-b=chat]').setAttribute('aria-label', L3('Discussion', 'Chat', 'Chat'));
      q('[data-b=exit]').hidden = !host.exit; q('[data-b=end]').hidden = !(host.end && host.canEnd()); q('[data-b=chat]').hidden = !host.chat;
      const here = C.playing(st, act()), n = here.filter(p => (st.ans || {})[p]).length;
      q('.co-round').textContent = L3('Manche ', 'Round ', 'Ronda ') + (st.round + 1) + (st.mode === 'hearts' ? '' : '/' + st.rounds) + (ans && here.length > 1 ? ' (' + n + '/' + here.length + ' ' + L3('prêts', 'ready', 'listos') + ')' : '');
      if (row) { q('.co-head h2').textContent = zone(row[2]); q('.co-head p').textContent = row[0] + (row[1] !== row[0] ? ', ' + row[1] : ''); cv.setAttribute('aria-label', row[0] + ' : ' + zone(row[2])); picture(it); }
      q('.co-pick').hidden = !ans || !me; root.querySelectorAll('.co-sl span').forEach((e, i) => { e.textContent = [L3('Teinte', 'Hue', 'Tono'), L3('Saturation', 'Saturation', 'Saturación'), L3('Luminosité', 'Lightness', 'Luminosidad')][i]; }); button();
      const hearts = st.mode === 'hearts', nt = q('.co-note'); nt.textContent = ans && !me ? ((st.order || []).includes(ctx.me) ? L3('Tu es éliminé. Regarde la suite !', 'You are out. Watch the rest!', 'Estás fuera. ¡Mira el resto!') : L3('Tu regardes la partie.', 'You are watching the game.', 'Estás viendo la partida.')) : st.phase === 'reveal' ? lostText() : ans && st.solo && hearts ? L3('Reste au-dessus de ' + C.SOLO_MIN + ' % pour garder tes cœurs.', 'Stay above ' + C.SOLO_MIN + '% to keep your hearts.', 'Quédate por encima del ' + C.SOLO_MIN + ' % para conservar tus corazones.') : '';
      if (st.phase !== 'answer' && row && !revealed) {
        revealed = true; dirty = true; tru.onload = () => { tru.hidden = false; }; ready(it).then(p => { if (revealed && wantImg === it) tru.src = p.orig; }, () => {}); if (st.phase === 'reveal') { const r = (st.res || []).find(x => x.pid === ctx.me); sfx(r && r.p >= 90 ? 'reward' : r && r.p >= 50 ? 'card' : 'wrong', r && r.p >= 90 ? 'epic' : 'common'); }
        const nx = st.items[(st.round + 1) % st.items.length]; setTimeout(() => { if (rowOf(nx)) ready(nx).catch(() => {}); }, 900); // image suivante prête
      }
      compare(row); table(); const b = q('.co-next'), stop = st.seconds === 0 && st.phase === 'answer' && !st.solo; b.hidden = !((st.phase === 'reveal' || stop) && host.canEnd()); b.classList.toggle('stop', stop); b.textContent = stop ? L3('Finir la manche', 'End the round', 'Terminar la ronda') : C.ended(st, act()) ? L3('Voir le classement', 'See the results', 'Ver la clasificación') : L3('Manche suivante', 'Next round', 'Siguiente ronda');
      if (!raf) raf = requestAnimationFrame(loop);
    }
    const unitName = u => st.teams ? teamName(Number(u.slice(1))) : nameOf(u);
    function lostText() {
      if (st.mode !== 'hearts') return ''; if (!st.lost) return st.solo ? L3('Tu gardes tes cœurs.', 'You keep your hearts.', 'Conservas tus corazones.') : L3('Égalité au plus bas : personne ne perd de cœur.', 'Tied for last: nobody loses a heart.', 'Empate en lo más bajo: nadie pierde un corazón.');
      const u = st.lost[0], gone = !((st.lives || {})[u] > 0); return st.solo ? L3('Moins de ' + C.SOLO_MIN + ' % : un cœur en moins.', 'Below ' + C.SOLO_MIN + '%: one heart lost.', 'Menos del ' + C.SOLO_MIN + ' %: un corazón menos.') : unitName(u) + ' ' + (gone ? L3(st.teams ? 'est éliminée !' : 'est éliminé !', 'is out!', '¡queda fuera!') : L3('perd un cœur.', 'loses a heart.', 'pierde un corazón.'));
    }
    /* Ta couleur à côté de la vraie. */
    function compare(row) {
      const el = q('.co-cmp'), r = st.phase === 'reveal' && (st.res || []).find(x => x.pid === ctx.me); el.hidden = st.phase !== 'reveal' || !row; if (el.hidden) return;
      const h = '<div style="background:' + row[3] + '"><span>' + L3('La vraie couleur', 'The real color', 'El color real') + '</span></div>' + (r ? '<div style="background:' + (C.isHex(r.c) ? r.c : '#1b2c44') + '"><span>' + (r.c ? L3('La tienne', 'Yours', 'El tuyo') : L3('Pas de réponse', 'No answer', 'Sin respuesta')) + ' <b>' + pctTxt(r.p) + '</b></span></div>' : ''); if (el._h !== h) { el._h = h; el.innerHTML = h; }
    }
    /* Un seul tableau : qui a validé pendant la manche, puis la couleur et la précision de chacun, groupées par équipe. */
    function table() {
      const S = st.scores || {}, rev = st.phase !== 'answer', a = act(), hearts = st.mode === 'hearts', by = {}; (st.res || []).forEach(r => { by[r.pid] = r; });
      const tot = u => hearts && (st.maxLives || 3) > 3 ? '<span class="co-hs"><b>' + ((st.lives || {})[u] || 0) + '</b>' + heart(((st.lives || {})[u] || 0) > 0) + '</span>' : hearts ? '<span class="co-hs">' + Array.from({ length: st.maxLives || 3 }, (_, i) => heart(i < ((st.lives || {})[u] || 0))).join('') + '</span>' : ptsTxt(S[u]);
      const line = (p, solo) => { const r = by[p], u = C.unitOf(st, p), out = !C.alive(st, u) && !r; return '<tr class="' + (p === ctx.me ? 'me ' : '') + (out ? 'out' : '') + '"><th scope="row"><span>' + ava((((ctx.players || {})[p]) || {}).avatar, nameOf(p)) + '<b>' + esc(nameOf(p)) + '</b></span></th>' + (rev ? '<td class="c">' + (r && C.isHex(r.c) ? '<i style="background:' + r.c + '"></i>' : '') + '</td><td class="n">' + (r ? pctTxt(r.p) : '–') + '</td>' : '<td class="s">' + (out ? L3('Éliminé', 'Out', 'Fuera') : (st.ans || {})[p] ? '<em>' + svg('ok') + L3('Validé', 'Locked in', 'Listo') + '</em>' : L3('Règle sa couleur…', 'Mixing…', 'Ajustando…')) + '</td>') + '<td class="n t">' + (solo ? tot(u) : '') + '</td></tr>'; };
      const sort = l => l.slice().sort((x, y) => rev ? ((by[y] || {}).p || 0) - ((by[x] || {}).p || 0) || (by[y] ? 1 : 0) - (by[x] ? 1 : 0) : (S[C.unitOf(st, y)] || 0) - (S[C.unitOf(st, x)] || 0)); let h;
      if (st.teams) h = C.units(st, a).sort((x, y) => rev ? ((st.val || {})[y] || 0) - ((st.val || {})[x] || 0) : C.rank(st, a).indexOf(x) - C.rank(st, a).indexOf(y)).map(u => { const i = Number(u.slice(1)); return '<tr class="g' + (st.lost && st.lost.includes(u) ? ' lost' : '') + '" style="--tc:' + TEAM[i][3] + '"><th scope="rowgroup" colspan="' + (rev ? 2 : 2) + '">' + esc(teamName(i)) + '</th>' + (rev ? '<td class="n">' + ((st.val || {})[u] != null ? pctTxt(st.val[u]) : '–') + '</td>' : '') + '<td class="n t">' + tot(u) + '</td></tr>' + sort(C.members(st, u, a)).map(p => line(p, false)).join(''); }).join('');
      else h = (rev ? sort(a) : C.rank(st, a)).map(p => line(p, true).replace('class="', 'class="' + (st.lost && st.lost.includes(p) ? 'lost ' : ''))).join('');
      const head = '<thead><tr><th scope="col">' + L3('Joueur', 'Player', 'Jugador') + '</th>' + (rev ? '<th scope="col" class="c">' + L3('Couleur', 'Color', 'Color') + '</th><th scope="col" class="n">' + L3('Précision', 'Match', 'Acierto') + '</th>' : '<th scope="col"></th>') + '<th scope="col" class="n t">' + (hearts ? L3('Cœurs', 'Hearts', 'Corazones') : 'Total') + '</th></tr></thead>', el = q('.co-table'), html = head + '<tbody>' + h + '</tbody>'; el.classList.toggle('many', a.length + (st.teams ? 2 : 0) > 6); el.classList.toggle('rev', rev); if (el._h !== html) { el._h = html; el.innerHTML = html; const t = q('.co-tab'), m = el.querySelector('tr.me'); if (m && t.scrollHeight > t.clientHeight + 4) t.scrollTop = Math.max(0, m.offsetTop - t.clientHeight / 2); }
    }
    function tick() {
      if (!st) return; const now = host.now(), left = Math.max(0, (st.deadline || 0) - now), ans = st.phase === 'answer', s = Math.ceil(left / 1000);
      const free = left > 1e9; box.classList.toggle('free', free);
      q('.co-time i').style.transform = 'scaleX(' + (ans && !free ? Math.min(1, left / ((st.seconds || 2) * 1000)).toFixed(4) : 0) + ')'; q('.co-time span').textContent = ans && !free ? s + ' s' : ''; box.classList.toggle('hot', ans && left < 5000);
      if (ans && s !== lastSec) { if (s <= 5 && s > 0) sfx('tick', s <= 3 ? 'rare' : 'common'); lastSec = s; }
      // Une couleur réglée mais pas validée part toute seule à la fin du temps.
      if (ans && touched && left < 350 && autoSent !== key && plays()) { autoSent = key; if (sent !== hex()) { sent = hex(); host.send(sent); button(); } }
      if (dirty && pix) { dirty = false; paint(touched || sent ? hex() : null); }
    }
    function loop() { raf = 0; if (!root.isConnected || !st || !root.offsetParent) { focusMode(); return; } tick(); raf = requestAnimationFrame(loop); }
    return { render, get hex() { return hex(); } };
  }
  window.ColorView = View;

  /* ===================== Salon ===================== */
  let view = null, viewHost = null, timer = null, busy = false, loading = null, reported = '', newBest = false;
  const now = () => (window.sakuServerNow ? window.sakuServerNow() : Date.now()), data = () => typeof COLOR_DATA !== 'undefined' ? COLOR_DATA : null;
  function load() {
    if (data()) return Promise.resolve(); if (loading) return loading;
    return (loading = new Promise((ok, no) => { const m = document.querySelector('meta[name="color-data"]'), s = document.createElement('script'); s.src = m ? m.content : 'color-data.js'; s.onload = ok; s.onerror = () => { loading = null; no(new Error('color-data')); }; document.head.appendChild(s); }));
  }
  const san = s => ({ rounds: clampN(s.coRounds, 3, 15, 8), seconds: sakuSecs(s.coSeconds, 10, 60, 20), mode: s.coMode === 'hearts' ? 'hearts' : 'points', lives: clampN(s.coLives, 1, 5, 3), teams: [2, 3, 4].includes(Number(s.coTeams)) ? Number(s.coTeams) : 0 });
  const S = () => san((currentRoom && currentRoom.settings) || {}), gone = () => { const r = currentRoom || {}, id = (r.co || {}).gameId; return Object.keys(r.players || {}).filter(p => id && (r.players[p] || {}).outInGame === id); };
  const active = () => { const o = gone(); return Object.keys((currentRoom || {}).players || {}).filter(p => !o.includes(p)); }, ref = p => database.ref('rooms/' + roomCode + '/co' + (p ? '/' + p : ''));
  window.coParticipants = () => active().filter(p => (((currentRoom || {}).co || {}).order || []).includes(p));

  /* --- Équipes dans le lobby : rooms/<code>/coTeams/<joueur> = 0 à 3 --- */
  const seated = r => Object.keys((r || {}).players || {}).filter(p => (r.players[p] || {}).name);
  window.coTeamsGate = function () {
    const o = S(); if (!o.teams || !currentRoom) return ''; const p = seated(currentRoom), t = C.assign(p, currentRoom.coTeams, o.teams, () => 0);
    return new Set(Object.values(t)).size >= 2 ? '' : L3('Il faut au moins 2 équipes avec un joueur.', 'You need at least 2 teams with a player.', 'Hacen falta al menos 2 equipos con un jugador.');
  };
  window.coRenderTeams = function () {
    const el = document.getElementById('lobbyCoBox'); if (!el) return; const r = currentRoom || {}, o = S(), on = r.game === 'color' && o.teams > 0; el.style.display = on ? 'block' : 'none'; if (!on) return;
    const p = seated(r), T = r.coTeams || {}, mine = i => T[playerId] != null && Number(T[playerId]) === i, chip = q => '<button type="button" class="co-chip' + (q === playerId ? ' me' : '') + '"' + (isHost ? ' data-p="' + esc(q) + '"' : ' disabled') + '>' + ava(r.players[q].avatar, r.players[q].name) + esc(r.players[q].name) + '</button>', seat = !!(r.players || {})[playerId];
    const free = p.filter(q => T[q] == null || Number(T[q]) >= o.teams);
    const h = '<div class="co-th"><h3>' + L3('Équipes', 'Teams', 'Equipos') + '</h3>' + (isHost ? '<button type="button" class="secondary" data-rnd>' + L3('Répartir au hasard', 'Shuffle teams', 'Repartir al azar') + '</button>' : '') + '</div><div class="co-ts" style="--n:' + o.teams + '">' + Array.from({ length: o.teams }, (_, i) => '<section style="--tc:' + TEAM[i][3] + '"><h4>' + esc(teamName(i)) + '</h4><div>' + p.filter(q => T[q] != null && Number(T[q]) === i).map(chip).join('') + '</div>' + (seat ? '<button type="button" class="co-join" data-join="' + i + '" aria-pressed="' + mine(i) + '">' + (mine(i) ? L3('Quitter', 'Leave', 'Salir') : L3('Rejoindre', 'Join', 'Unirse')) + '</button>' : '') + '</section>').join('') + '</div>' +
      '<p>' + (free.length ? L3('Sans équipe : ', 'No team yet: ', 'Sin equipo: ') + free.map(q => esc(r.players[q].name)).join(', ') + '. ' + L3('Ils iront dans l’équipe la plus petite.', 'They will join the smallest team.', 'Irán al equipo más pequeño.') : '') + (isHost && p.length > 1 ? ' ' + L3('Touche un joueur pour le changer d’équipe.', 'Tap a player to move them to another team.', 'Toca a un jugador para cambiarlo de equipo.') : '') + '</p>';
    if (el._h !== h) { el._h = h; el.innerHTML = h; }
    if (!el._on) { el._on = 1; el.addEventListener('click', e => {
      const n = S().teams, R = v => database.ref('rooms/' + roomCode + '/' + v), j = e.target.closest('[data-join]'), c = e.target.closest('[data-p]'); if (!n || !currentRoom) return; const T = currentRoom.coTeams || {};
      if (j) { const i = Number(j.dataset.join); R('coTeams/' + playerId).set(T[playerId] != null && Number(T[playerId]) === i ? null : i); touchActivity(); }
      else if (isHost && c) { const v = T[c.dataset.p]; R('coTeams/' + c.dataset.p).set(v == null || Number(v) >= n ? 0 : (Number(v) + 1) % n); touchActivity(); }
      else if (isHost && e.target.closest('[data-rnd]')) { R('coTeams').set(C.assign(seated(currentRoom), null, n, null, true)); touchActivity(); }
    }); }
  };

  window.coDeal = async function () {
    try { await load(); if (window.sakuClockReady) await window.sakuClockReady(); } catch (e) { showNotification('Game data failed to load — check your connection and hard-refresh (Ctrl+Shift+R).'); return; }
    const snap = await database.ref('rooms/' + roomCode).once('value'), room = snap.val() || {}, o = san(room.settings || {}), pids = seated(room), t = now(), D = data(); let teams = null;
    if (o.teams) { teams = C.assign(pids, room.coTeams, o.teams); if (new Set(Object.values(teams)).size < 2) { showNotification(L3('Il faut au moins 2 équipes avec un joueur.', 'You need at least 2 teams with a player.', 'Hacen falta al menos 2 equipos con un jugador.')); return; } }
    const items = C.pick(D, o.mode === 'hearts' ? D.length : o.rounds, room.coSeen || []), upd = { state: 'playing', characters: null, selections: null, restarts: null, coSeen: items.slice(0, o.mode === 'hearts' ? 25 : o.rounds), co: C.start({ gameId: Date.now(), pids, teams, items, rounds: o.rounds, seconds: o.seconds, mode: o.mode, lives: o.lives, now: t }) }; upd.co.rows = items.map(i => JSON.stringify(D[i]));
    if (teams) upd.coTeams = teams; pids.forEach(p => { if ((room.players[p] || {}).outInGame) upd['players/' + p + '/outInGame'] = null; });
    await database.ref('rooms/' + roomCode).update(upd);
  };
  const push = u => { busy = true; const done = () => { setTimeout(() => { busy = false; }, 120); touchActivity(); }; ref().update(u).then(done, done); };
  window.coWatchdog = function () {
    if (busy || !isHost || !currentRoom || currentRoom.game !== 'color' || currentRoom.state !== 'playing') return;
    const co = currentRoom.co; if (!co || !co.gameId) return; if (!data()) { load().catch(() => {}); return; }
    const t = now(), a = window.coParticipants(); if (!a.length) return;
    if (co.phase === 'over') { busy = true; const d = () => { busy = false; }; database.ref('rooms/' + roomCode).update({ state: 'finished' }).then(d, d); return; }
    if (co.phase === 'answer') {
      const p = C.playing(co, a); if (!p.length || (co.teams && C.units(co, a).length < 2) || (co.mode === 'hearts' && !co.solo && C.units(co, a).filter(u => C.alive(co, u)).length < 2)) { push({ phase: 'over', deadline: null }); return; }
      const all = p.every(x => (co.ans || {})[x]); if (all && !co.rush && co.deadline - t > 2000) { push({ rush: 1, deadline: t + 2000 }); return; } // tout le monde a validé : 2 s pour changer d'avis
      if (t < co.deadline + 700) return; push(C.resolve(co, C.rowOf(co, C.item(co), data())[3], a, t)); return;
    }
    if (co.phase === 'reveal' && t > co.deadline) push(C.next(co, a, t));
  };
  window.ensureCoHostTimer = function () { if (timer) return; timer = setInterval(() => { if (!(isHost && currentRoom && currentRoom.game === 'color' && currentRoom.state === 'playing')) { clearInterval(timer); timer = null; return; } window.coWatchdog(); }, 300); };
  const BEST = 'saku_color_best_v1', bests = () => { try { return JSON.parse(localStorage.getItem(BEST)) || {}; } catch (e) { return {}; } }, bestKey = co => (co.mode === 'hearts' ? 'h' + co.maxLives : 'p' + co.rounds) + (co.seconds === 0 ? '_free' : ''), soloScore = (co, p) => co.mode === 'hearts' ? co.round + 1 : ((co.scores || {})[p] || 0);
  window.updateColor = function () {
    const co = currentRoom && currentRoom.co, el = document.getElementById('coRoot'); if (!co || !co.gameId || !el) return;
    if (!data() && !window.updateColor.wait) { window.updateColor.wait = 1; load().then(() => { window.updateColor.wait = 0; if (currentRoom && currentRoom.game === 'color') window.updateColor(); }, () => { window.updateColor.wait = 0; }); }
    if (!view || viewHost !== el) { viewHost = el; view = View(el, { now, data, exit: () => returnToLobbyFromMulti(), end: () => hostEndGame(), canEnd: () => !!isHost, chat: () => toggleChatOverlay(), send: h => { ref('ans/' + playerId).set({ c: h }); touchActivity(); }, next: () => { const n = currentRoom.co; if (!isHost || !n || busy) return; if (n.phase === 'reveal') push(C.next(n, window.coParticipants(), now())); else if (n.phase === 'answer' && n.seconds === 0) push({ rush: 1, deadline: now() + 1500 }); /* le temps d'envoyer les couleurs pas encore validées */ } }); }
    if (co.phase === 'over' && co.solo && (co.order || []).includes(playerId) && reported !== String(co.gameId)) { reported = String(co.gameId); const b = bests(), k = bestKey(co), s = soloScore(co, playerId); newBest = s > (b[k] || 0); if (newBest) { b[k] = s; try { localStorage.setItem(BEST, JSON.stringify(b)); } catch (e) {} } }
    view.render(co, { players: currentRoom.players || {}, me: playerId, out: gone() });
    if (co.phase === 'over') renderMultiEnd('color'); else document.getElementById('multiEndScreen').classList.remove('show');
  };
  window.coEnd = function () {
    const co = currentRoom.co || {}, P = currentRoom.players || {}, a = window.coParticipants(), rk = C.rank(co, a), win = C.winners(co, a), hearts = co.mode === 'hearts', u = (co.order || []).includes(playerId) ? C.unitOf(co, playerId) : null;
    const pts = x => hearts ? ((co.lives || {})[x] > 0 ? L3((co.lives[x] > 1 ? co.lives[x] + ' cœurs' : '1 cœur'), co.lives[x] > 1 ? co.lives[x] + ' hearts' : '1 heart', co.lives[x] > 1 ? co.lives[x] + ' corazones' : '1 corazón') : L3(co.teams ? 'éliminée' : 'éliminé', 'out', 'fuera')) : ptsTxt((co.scores || {})[x]) + ' ' + L3('pts', 'pts', 'puntos');
    const rows = co.teams ? rk.flatMap(x => [{ head: teamName(Number(x.slice(1))), color: TEAM[Number(x.slice(1))][3], pts: pts(x) }].concat(C.members(co, x, a).map(p => ({ pid: p, pts: '' })))) : rk.map(p => ({ pid: p, pts: co.solo && hearts ? '' : pts(p) }));
    if (co.solo) { const s = soloScore(co, playerId), best = Math.max(bests()[bestKey(co)] || 0, s); return { won: hearts ? s >= 8 : s >= C.SOLO_WIN * co.rounds, title: hearts ? L3(s + (s > 1 ? ' manches' : ' manche'), s + (s > 1 ? ' rounds' : ' round'), s + (s > 1 ? ' rondas' : ' ronda')) : ptsTxt(s) + ' ' + L3('points', 'points', 'puntos'), sub: newBest ? L3('Nouveau record !', 'New personal best!', '¡Nuevo récord!') : L3('Ton record : ', 'Your best: ', 'Tu récord: ') + ptsTxt(best), rows }; }
    const me = u && win.includes(u), names = win.map(x => co.teams ? teamName(Number(x.slice(1))) : (P[x] || {}).name || '?').join(', ');
    return { won: u ? me : null, title: me ? (co.teams ? L3('Ton équipe gagne !', 'Your team wins!', '¡Tu equipo gana!') : L3('Tu as l’œil !', 'You have the eye!', '¡Qué buen ojo!')) : L3('Partie terminée !', 'Game over!', '¡Fin de la partida!'), sub: win.length ? (win.length > 1 ? L3('Égalité : ', 'Tie: ', 'Empate: ') : L3('Victoire : ', 'Winner: ', 'Ganador: ')) + names : L3('Personne n’a marqué.', 'Nobody scored.', 'Nadie ha puntuado.'), rows };
  };
  window.coWon = (co, p) => { const a = (co.order || []); return co.solo ? (co.mode === 'hearts' ? co.round + 1 >= 8 : ((co.scores || {})[p] || 0) >= C.SOLO_WIN * co.rounds) : C.winners(co, window.coParticipants().length ? window.coParticipants() : a).includes(C.unitOf(co, p)); };
})();
