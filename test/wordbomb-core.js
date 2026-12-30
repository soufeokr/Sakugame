/* Sakugame — Wordbomb, moteur du jeu (aucun affichage, testé par tools/test_wordbomb.js).
   Une syllabe, une bombe : le joueur dont c'est le tour écrit un personnage (prénom, nom, surnom) ou un titre d'animé qui la contient.
   L'état de la partie est un objet simple, partagé tel quel dans le salon (rooms/<code>/wb) ; chaque action rend un nouvel état. */
(function (global) {
  'use strict';
  const FAR = 1e12, LIVES = 3, SECONDS = 12, MIN_FUSE = 5000, SOLO_WIN = 15;
  const STOP = new Set(['the', 'von', 'van', 'del', 'des', 'and', 'all', 'kun', 'san', 'chan', 'sama', 'miss', 'mrs', 'for', 'with', 'from', 'jr']);

  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();
  const flat = s => norm(s).replace(/ /g, '');
  // Voyelles longues : « Yuuki », « Yūki » et « Yuki » sont la même réponse.
  const canon = s => flat(s).replace(/ou/g, 'o').replace(/oo/g, 'o').replace(/uu/g, 'u').replace(/aa/g, 'a').replace(/ii/g, 'i').replace(/ee/g, 'e');

  /* chars : [{id,name,img,series,al,k,r}] (k = popularité, 1 = le plus connu) · titles : [{id,name,img,al,k}] */
  function build(chars, titles, extra) {
    const map = new Map(), forms = [], grams = new Map(), entries = [];
    const add = (f, e) => {
      const fl = flat(f); if (fl.length < 2) return;
      const c = canon(fl); let l = map.get(c);
      if (!l) { map.set(c, l = { flats: [], list: [] }); forms.push([c, l]); }
      if (!l.flats.includes(fl)) l.flats.push(fl);
      if (!l.list.includes(e)) l.list.push(e);
    };
    const same = new Map(); // un même personnage peut avoir deux cartes (normale et spéciale) : une seule réponse
    chars.slice().sort((a, b) => a.k - b.k).forEach(ch => {
      const id = flat(ch.name) + '|' + flat(ch.series); if (same.has(id)) return; same.set(id, 1);
      const e = { key: 'c' + ch.id, kind: 'char', name: ch.name, img: ch.img || '', series: ch.series || '', r: ch.r || 'common', k: ch.k, al: (ch.al || []).concat((extra && extra[norm(ch.name)]) || []) };
      entries.push(e);
      const words = norm(ch.name).split(' ').filter(Boolean), toks = words.filter(w => w.length > 2 && !STOP.has(w));
      add(ch.name, e); if (words.length > 1) { add(words.slice().reverse().join(''), e); toks.forEach(w => add(w, e)); }
      (ch.al || []).concat((extra && extra[norm(ch.name)]) || []).forEach(a => {
        a = String(a).replace(/\([^)]*\)/g, ''); const w = norm(a).split(' ').filter(Boolean);
        if (w.length && w.length <= 3 && w.join('').length > 2) { add(a, e); if (w.length === 2) add(w[1] + w[0], e); }
      });
      const g = new Set();
      toks.forEach(w => { for (const n of [2, 3]) for (let i = 0; i + n <= w.length; i++) { const s = w.substr(i, n); if (/^[a-z]+$/.test(s)) g.add(s); } });
      g.forEach(s => { let x = grams.get(s); if (!x) grams.set(s, x = { all: 0, top: 0, ex: [] }); x.all++; if (ch.k <= 1500) { x.top++; if (x.ex.length < 24) x.ex.push(e); } });
    });
    (titles || []).forEach(t => {
      const e = { key: 't' + t.id, kind: 'title', name: t.name, img: t.img || '', series: '', r: '', k: 1e6 + (t.k || 0), al: t.al || [] }; entries.push(e);
      [t.name].concat(t.al || []).forEach(a => { if (flat(a).length > 2) add(a, e); });
    });
    // Autres noms de la série d'un personnage (« Boku no Hero Academia », « L'Attaque des Titans ») : la recherche par animé s'en sert.
    const tl = (titles || []).slice().sort((a, b) => (a.k || 0) - (b.k || 0)).map(t => { const l = [t.name].concat(t.al || []); return [l, l.map(x => norm(x) + ' ')]; }), ser = new Map();
    entries.forEach(e => {
      if (e.kind !== 'char' || !e.series) return; let l = ser.get(e.series);
      if (!l) { const n = norm(e.series.replace(/\([^)]*\)/g, '')) + ' ', eq = tl.filter(t => t[1].includes(n)), near = n.length > 4 ? tl.filter(t => !eq.includes(t) && t[1].some(x => x.startsWith(n))) : []; ser.set(e.series, l = [...new Set([e.series].concat(...eq.slice(0, 2).concat(near.slice(0, 4)).map(t => t[0])))]); }
      e.sal = l;
    });
    // Difficulté = nombre de personnages connus (1500 premiers) qui contiennent la syllabe.
    const tiers = [[], [], [], []];
    grams.forEach((x, s) => { const t = x.top >= 40 ? 0 : x.top >= 20 ? 1 : x.top >= 10 ? 2 : x.top >= 5 ? 3 : -1; if (t >= 0 && (s.length === 3 || t < 2)) tiers[t].push(s); });
    tiers.forEach(t => t.sort());
    const byKey = new Map(entries.map(e => [e.key, e]));
    return { map, forms, grams, tiers, entries, byKey };
  }

  function near(a, b) { // une seule faute (lettre en trop, manquante, différente ou deux lettres inversées)
    const la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
    let i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
    let x = la - 1, y = lb - 1; while (x >= i && y >= i && a[x] === b[y]) { x--; y--; }
    if (x - i <= 0 && y - i <= 0) return true;
    return la === lb && x - i === 1 && a[i] === b[x] && a[x] === b[i];
  }

  /* Réponse → {ok, entry, word} ou {ok:false, why:'syl'|'unknown'|'used'} */
  function check(dict, text, syl, used) {
    const fl = flat(text), c = canon(fl); used = used || {};
    if (!fl || fl.indexOf(syl) < 0) return { ok: false, why: 'syl' };
    const word = 'w' + c; let seen = false;
    const free = l => l.list.find(e => !used[e.key]);
    // La syllabe doit exister dans une vraie écriture du nom : « Gouku » ne valide pas « uku ».
    const real = l => l.flats.some(f => f.indexOf(syl) >= 0);
    let exact = dict.map.get(c); if (exact && c.indexOf(syl) < 0 && !real(exact)) return { ok: false, why: 'unknown' };
    if (exact) { seen = true; const e = free(exact); if (e && !used[word]) return { ok: true, entry: e, word, text: fl }; }
    if (!exact && fl.length >= 6) {
      let best = null;
      for (const [fc, l] of dict.forms) {
        if (fc[0] !== c[0] || (fc.indexOf(syl) < 0 && !real(l)) || fc.length < 5 || !near(c, fc)) continue;
        seen = true; const e = free(l), w = 'w' + fc; if (e && !used[w] && (!best || e.k < best.entry.k)) best = { ok: true, entry: e, word: w, text: l.flats[0] }; // clavier : lettres du vrai nom, pas de la faute
      }
      if (best) return best;
    }
    return { ok: false, why: seen ? 'used' : 'unknown' };
  }

  const pick = (l, rnd) => l[Math.floor(rnd() * l.length)];
  /* La difficulté monte avec les tours : syllabes très courantes, puis de plus en plus rares. */
  function level(st) { const n = st.solo ? st.turnNo : Math.floor(st.turnNo / Math.max(1, (st.order || []).length)); return n < 4 ? 0 : n < 9 ? 1 : n < 16 ? 2 : 3; }
  function prompt(dict, st, rnd) {
    const lv = level(st), t = rnd() < .3 && lv > 0 ? lv - 1 : lv, recent = st.recent || [];
    for (let i = 0; i < 30; i++) { const s = pick(dict.tiers[t], rnd); if (!recent.includes(s) && left(dict, s, st.used) >= 4) return s; }
    return pick(dict.tiers[0], rnd);
  }
  function left(dict, s, used) { const x = dict.grams.get(s); return x ? x.ex.filter(e => !(used || {})[e.key]).length : 0; }
  function examples(dict, s, used, n) { const x = dict.grams.get(s); return x ? x.ex.filter(e => !(used || {})[e.key]).slice(0, n || 3).map(e => e.name) : []; }

  const copy = st => JSON.parse(JSON.stringify(st));
  const alive = (st, active) => (st.order || []).filter(p => ((st.lives || {})[p] || 0) > 0 && (!active || active.includes(p)));
  function fuseOf(st) {
    if (st.seconds === 0) return FAR; const start = (st.seconds || SECONDS) * 1000, n = st.solo ? st.turnNo : Math.floor(st.turnNo / Math.max(1, (st.order || []).length));
    return Math.max(Math.min(MIN_FUSE, start), start - n * (st.solo ? 250 : 500));
  }
  function deal(dict, st, now, rnd) { // nouvelle syllabe, mèche neuve
    delete st.typing;
    st.syl = prompt(dict, st, rnd); st.count = dict.grams.get(st.syl).all;
    st.recent = (st.recent || []).concat(st.syl).slice(-12); st.fuse = fuseOf(st); st.deadline = now + st.fuse; return st;
  }
  function start(dict, pids, opt, now, rnd) {
    opt = opt || {}; rnd = rnd || Math.random;
    const order = pids.slice(); for (let i = order.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [order[i], order[k]] = [order[k], order[i]]; }
    const st = { gameId: opt.gameId || now, phase: 'playing', solo: order.length === 1, order, turn: order[0], turnNo: 0, lives: {}, words: {}, used: {}, max: Math.max(1, Math.min(5, opt.lives || LIVES)), seconds: opt.seconds === 0 ? 0 : Math.max(6, Math.min(20, opt.seconds || SECONDS)) };
    order.forEach(p => { st.lives[p] = st.max; st.words[p] = 0; });
    deal(dict, st, now, rnd); st.deadline += 3000; st.startAt = now + 3000; // 3 s pour se préparer
    return st;
  }
  function advance(dict, st, active, now, rnd) {
    const live = alive(st, active);
    if (!live.length || (!st.solo && live.length < 2)) { st.phase = 'over'; st.winner = st.solo ? null : live[0] || null; st.deadline = null; return st; }
    const at = st.order.indexOf(st.turn);
    for (let i = 1; i <= st.order.length; i++) { const p = st.order[(at + i) % st.order.length]; if (live.includes(p)) { st.turn = p; break; } }
    st.turnNo++; return deal(dict, st, now, rnd);
  }
  /* Clavier : chaque lettre écrite dans une bonne réponse compte. Q et X, trop rares, ne comptent pas. Quand les 24 autres ont été utilisées lv fois, le joueur gagne une vie,
     le clavier repart de zéro et il faut une utilisation de plus par lettre (1 fois, puis 2, puis 3…). */
  const ABC = 'abcdefghijklmnoprstuvwyz';
  function type(st, pid, text) {
    st.keys = st.keys || {}; const k = st.keys[pid] || { lv: 1 }, c = k.c || {};
    for (const x of String(text || '')) if (ABC.includes(x)) c[x] = Math.min(k.lv, (c[x] || 0) + 1);
    if ([...ABC].every(x => (c[x] || 0) >= k.lv)) { st.keys[pid] = { lv: k.lv + 1 }; st.lives[pid] = (st.lives[pid] || 0) + 1; return true; }
    st.keys[pid] = { lv: k.lv, c }; return false;
  }
  function answer(dict, state, pid, hit, now, active, rnd) {
    if (!state || state.phase !== 'playing' || state.turn !== pid || !hit || !hit.ok) return null;
    const st = copy(state); st.used = st.used || {}; st.words = st.words || {};
    if (st.used[hit.entry.key] || st.used[hit.word]) return null;
    st.used[hit.entry.key] = 1; st.used[hit.word] = 1; st.words[pid] = (st.words[pid] || 0) + 1;
    const e = hit.entry; st.last = { n: st.turnNo, pid, ok: 1, syl: st.syl, key: e.key, name: e.name, ms: Math.max(0, st.fuse - Math.max(0, st.deadline - now)) };
    if (type(st, pid, hit.text)) st.last.life = 1;
    st.said = st.said || {}; st.said[pid] = { t: e.name, s: st.syl }; // affiché sous le joueur
    st.hist = (st.hist || []).concat({ pid, key: e.key, name: e.name }).slice(-10);
    return advance(dict, st, active, now, rnd || Math.random);
  }
  function explode(dict, state, now, active, rnd) {
    if (!state || state.phase !== 'playing') return null;
    const st = copy(state), pid = st.turn; st.lives = st.lives || {};
    st.lives[pid] = Math.max(0, (st.lives[pid] || 0) - 1);
    if (st.said) delete st.said[pid];
    st.last = { n: st.turnNo, pid, ok: 0, syl: st.syl, ex: examples(dict, st.syl, st.used, 3), out: st.lives[pid] === 0 ? 1 : 0 };
    advance(dict, st, active, now, rnd || Math.random);
    if (st.phase === 'playing') { st.startAt = now + 1800; st.deadline += 1800; } // le temps de voir l'explosion
    return st;
  }
  /* Un joueur est parti : il est éliminé, et le tour passe si c'était le sien. */
  function prune(dict, state, active, now, rnd) {
    if (!state || state.phase !== 'playing') return null;
    const gone = alive(state).filter(p => !active.includes(p)); if (!gone.length) return null;
    const st = copy(state); gone.forEach(p => { st.lives[p] = 0; });
    if (gone.includes(st.turn) || alive(st).length < 2) return advance(dict, st, active, now, rnd || Math.random);
    return st;
  }
  function ranking(st) { // le dernier en vie, puis vies restantes, puis nombre de réponses
    const l = st.lives || {}, w = st.words || {};
    return (st.order || []).slice().sort((a, b) => (b === st.winner) - (a === st.winner) || (l[b] || 0) - (l[a] || 0) || (w[b] || 0) - (w[a] || 0));
  }
  /* Propositions pendant la frappe : [{e, as}] du plus probable au moins probable. `as` = surnom ou titre traduit qui correspond, s'il n'est pas le nom affiché. */
  const soft = s => norm(s).replace(/ou/g, 'o').replace(/oo/g, 'o').replace(/uu/g, 'u').replace(/aa/g, 'a').replace(/ii/g, 'i').replace(/ee/g, 'e'), cache = new WeakMap(), sers = new WeakMap();
  const names = e => { let n = cache.get(e); if (!n) cache.set(e, n = [e.name].concat(e.al || []).map(t => [' ' + soft(t) + ' ', t]).filter(x => x[0].length > 3)); return n; };
  function suggest(list, text, max, skip) {
    const q = soft(text), ws = q.split(' ').filter(Boolean); if (q.replace(/ /g, '').length < 2) return []; const out = [];
    list.forEach(e => {
      if (skip && skip(e)) return; let best = 9, as = '';
      names(e).forEach(([n, t], i) => {
        // 0 : mot entier du nom · 1 : début de mot · 2, 3 : pareil dans un surnom ou un titre traduit
        const r = !ws.every(w => n.includes(' ' + w)) ? 9 : (n === ' ' + q + ' ' || (!i && n.includes(' ' + q + ' ')) ? 0 : 1) + (i && n !== ' ' + q + ' ' ? 2 : 0);
        if (r < best) { best = r; as = i ? t : ''; }
      });
      if (best < 9) out.push([best, e, as]);
    });
    // Recherche par animé : après les noms, les personnages de la série, du plus connu au moins connu.
    const more = [], got = new Set(out.map(x => x[1])), memo = new Map();
    if (q.length >= 3 && !ws.every(w => STOP.has(w))) list.forEach(e => {
      if (!e.sal || got.has(e) || (skip && skip(e))) return; let m = memo.get(e.sal);
      if (!m) { let s = sers.get(e.sal); if (!s) sers.set(e.sal, s = e.sal.map(t => ' ' + soft(t) + ' ')); m = { r: 9, w: ws.map(w => s.some(n => n.includes(' ' + w))) }; s.forEach(n => { const r = n === ' ' + q + ' ' ? 5 : n.startsWith(' ' + q) ? 6 : ws.every(w => n.includes(' ' + w)) ? 7 : 9; if (r < m.r) m.r = r; }); memo.set(e.sal, m); }
      let r = m.r; if (r === 9 && ws.length > 1 && m.w.includes(true)) { const n = names(e); if (ws.some((w, i) => !m.w[i]) && ws.every((w, i) => m.w[i] || n.some(([x]) => x.includes(' ' + w)))) r = 8; } // « todoroki hero academia »
      if (r < 9) more.push([r, e, '']);
    });
    if (!out.length && !more.length && q.length >= 5) list.forEach(e => { // petite faute de frappe
      if (skip && skip(e)) return; const c = q.replace(/ /g, ''), h = names(e).find(([n]) => { const f = n.replace(/ /g, ''); return (f[0] === c[0] && near(c, f)) || n.trim().split(' ').some(w => w.length > 4 && w[0] === c[0] && near(c, w)); }); if (h) out.push([5, e, h[1] === e.name ? '' : h[1]]);
    });
    const by = (a, b) => a[0] - b[0] || a[1].k - b[1].k;
    const a = out.sort(by).slice(0, max || 6), m = more.sort(by).slice(0, 24), i = m.length && m[0][0] === 5 ? a.filter(x => x[0] < 2).length : a.length, A = x => ({ e: x[1], as: x[2] });
    return a.slice(0, i).map(A).concat(m.map(x => ({ e: x[1], as: '', ser: 1 })), a.slice(i).map(A)); // titre exact d'un animé : sa série passe avant les surnoms
  }
  const api = { suggest, FAR, LIVES, SECONDS, SOLO_WIN, norm, flat, canon, near, build, check, start, answer, explode, prune, alive, ranking, ABC, type, examples, level };
  global.WordbombCore = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
