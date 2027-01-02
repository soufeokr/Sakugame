/* Sakugame — Niche!, moteur (aucun affichage, testé par tools/test_niche.js).
   Une catégorie, une réponse chacun : plus la réponse est méconnue dans la catégorie, plus elle rapporte.
   Une catégorie est désignée par un texte court (« N12 », « S:Naruto », « Y:2016 »…) que chaque appareil sait retrouver. */
(function (global) {
  'use strict';
  const W = global.WordbombCore || (typeof require !== 'undefined' ? require('./wordbomb-core.js') : null);
  const TYPES = ['series', 'anime', 'look', 'mix', 'special'], BONUS = 10, SOLO_WIN = 400;
  // Couleurs qu'on confond facilement : dans ce cas les joueurs votent au lieu d'un refus direct (hn brun, hd noir, en marron ou noir, eb bleu ou rose).
  const NEAR = { h_white: ['h_blond', 'h_blue', 'h_purple'], h_blond: ['hn', 'h_red', 'h_white'], h_pink: ['h_red', 'h_purple'], h_blue: ['hd', 'h_purple', 'h_green', 'h_white'], h_red: ['hn', 'h_pink', 'h_blond'], h_green: ['h_blue', 'hd'], h_purple: ['hd', 'h_blue', 'h_pink', 'h_white'], e_red: ['en', 'e_purple', 'e_gold'], e_gold: ['en', 'e_red', 'e_green'], e_purple: ['eb', 'e_red'], e_green: ['eb', 'e_gold'] };
  const unpack = s => { const o = new Set(); let p = 0; const [n, ...m] = (s || '').split('!'); if (n) n.split('.').forEach(x => { p += parseInt(x, 36); o.add(String(p)); }); m.forEach(x => o.add(x)); return o; };

  /* dict : WordbombCore.build(...) · data : NICHE_DATA · genders : {id:'male'|'female'} · years : {id:année} */
  function build(dict, data, genders, years) {
    const chars = dict.entries.filter(e => e.kind === 'char'), titles = dict.entries.filter(e => e.kind === 'title');
    const sets = { c: {}, a: {} }, cache = {}, series = new Map();
    const get = (k, n) => sets[k][n] || (sets[k][n] = unpack(data[k][n]));
    chars.forEach(e => { if (!series.has(e.series)) series.set(e.series, []); series.get(e.series).push(e); });
    const big = Array.from(series).filter(([, l]) => l.length >= 20).map(([n]) => n);
    const kn = {}, known = x => kn[x] || (kn[x] = unpack((data.kn || {})[x]));
    const gender = e => genders[e.key.slice(1)];
    const bigG = g => Array.from(series).filter(([, l]) => l.filter(e => gender(e) === g).length >= 14).map(([n]) => n);
    const flats = new Map(); dict.forms.forEach(([, l]) => l.list.forEach(e => { if (e.kind === 'title') { let x = flats.get(e.key); if (!x) flats.set(e.key, x = []); x.push(...l.flats); } }));
    // Une suite n'est pas plus « niche » que sa série : elle garde la popularité du titre le plus connu de la franchise.
    const root = data.r || {}, kOf = e => { const t = e.kind === 'title' && dict.byKey.get('t' + root[e.key.slice(1)]); return t ? Math.min(t.k, e.k) : e.k; };
    // Animés moins connus que les 1 500 du site : acceptés, et valent le maximum. Ligne : id|année|ensembles|image|titre|autres titres.
    const more = (data.x || []).map(l => { const p = l.split('|'), key = 't' + p[0]; let e = dict.byKey.get(key); if (!e) { e = { key, kind: 'title', name: p[4], img: p[3] ? 'https://cdn.myanimelist.net/images/anime/' + p[3] + '.jpg' : '', series: '', r: '', k: 2e6 }; dict.byKey.set(key, e); p.slice(4).forEach(n => { const f = W.flat(n), c = W.canon(n); if (f.length < 3) return; let x = dict.map.get(c); if (!x) { dict.map.set(c, x = { flats: [], list: [] }); dict.forms.push([c, x]); } if (!x.flats.includes(f)) x.flats.push(f); if (!x.list.includes(e)) x.list.push(e); }); } return { e, year: Number(p[1]), g: new Set(p[2].split('.').map(i => (data.g || [])[parseInt(i, 36)])), n: p.slice(4) }; });
    const extra = f => new Set(more.filter(f).map(m => m.e.key));
    // « Attack on Titan » vaut aussi quand seule une de ses saisons ou un de ses films est dans la catégorie (même franchise, titre plus court).
    const rootOf = e => root[e.key.slice(1)] || e.key.slice(1), groups = new Map(); titles.forEach(e => { const r = rootOf(e), l = groups.get(r); if (l) l.push(e); else groups.set(r, [e]); });
    function franchise(ids) {
      const out = new Set(); titles.forEach(e => { if (!ids.has(e.key.slice(1))) return; out.add(e); const n = W.norm(e.name) + ' '; groups.get(rootOf(e)).forEach(o => { if (o !== e && n.startsWith(W.norm(o.name) + ' ')) out.add(o); }); });
      return Array.from(out);
    }
    /* Une catégorie de la liste voyage entre les joueurs par son contenu (« K:c:main+g_isekai »), jamais par son numéro de ligne :
       la liste change d'une mise à jour à l'autre, et deux joueurs pas à jour en même temps verraient deux catégories différentes. */
    const idOf = c => 'K:' + c[0] + ':' + c[2].join('+'), byCat = new Map(data.cats.map(c => [idOf(c).slice(2), c]));
    const catOf = v => { if (byCat.has(v)) return byCat.get(v); const k = v[0], s = v.slice(2).split('+'); return (k === 'c' || k === 'a') && v[1] === ':' && s.every(x => data[k][x] !== undefined) ? [k, 'mix', s, '', '', ''] : null; };
    const letters = 'ABCDEFGHIJKLMNORSTUVWYZ'.split('');
    function resolve(id) {
      if (cache[id]) return cache[id]; let k = 'c', t, list, strict = true, g, far = new Set(); const i = id.indexOf(':'), h = i < 0 ? id : id.slice(0, i), v = id.slice(i + 1);
      if ((h[0] === 'N' && i < 0) || h === 'K') {
        const c = h === 'K' ? catOf(v) : data.cats[Number(id.slice(1))]; if (!c) return null; k = c[0]; g = c[1]; t = c.slice(3, 6); strict = false;
        const s = c[2].map(n => get(k, n)), ids = new Set(Array.from(s[0]).filter(x => s.every(y => y.has(x))));
        list = k === 'c' ? chars.filter(e => ids.has(e.key.slice(1))) : c[2].some(x => x === 'movie' || x === 'original') ? titles.filter(e => ids.has(e.key.slice(1))) : franchise(ids); if (c[2][0] === 'movie') strict = true; if (k === 'a') far = extra(m => c[2].every(x => m.g.has(x)));
      } else if (h === 'S') { g = 'series'; list = series.get(v) || []; t = ['Un personnage de ' + v, 'A character from ' + v, 'Un personaje de ' + v]; strict = false; }
      else if (h === 'SF' || h === 'SM') { g = 'series'; const f = h === 'SF'; list = (series.get(v) || []).filter(e => gender(e) === (f ? 'female' : 'male')); strict = false; t = f ? ['Un personnage féminin de ' + v, 'A female character from ' + v, 'Un personaje femenino de ' + v] : ['Un personnage masculin de ' + v, 'A male character from ' + v, 'Un personaje masculino de ' + v]; }
      else if (h === 'Y') { k = 'a'; g = 'anime'; list = franchise(new Set(titles.map(e => e.key.slice(1)).filter(x => years[x] === Number(v)))); far = extra(m => m.year === Number(v)); t = ['Un animé sorti en ' + v, 'An anime released in ' + v, 'Un anime estrenado en ' + v]; }
      else if (h === 'YB') { k = 'a'; g = 'anime'; list = titles.filter(e => years[e.key.slice(1)] && years[e.key.slice(1)] < Number(v)); far = extra(m => m.year < Number(v)); t = ['Un animé sorti avant ' + v, 'An anime released before ' + v, 'Un anime estrenado antes de ' + v]; }
      else if (h === 'LC') { g = 'mix'; const l = v.toLowerCase(); list = chars.filter(e => W.norm(e.name).split(' ').some(w => w[0] === l)); t = ['Un personnage dont le nom ou le prénom commence par ' + v, 'A character whose first or last name starts with ' + v, 'Un personaje cuyo nombre o apellido empieza por ' + v]; }
      else if (h === 'LA') { k = 'a'; g = 'anime'; const l = v.toLowerCase(); list = titles.filter(e => (flats.get(e.key) || []).some(f => f[0] === l)); far = extra(m => m.n.some(n => W.flat(n)[0] === l)); t = ['Un animé dont le titre commence par ' + v, 'An anime whose title starts with ' + v, 'Un anime cuyo título empieza por ' + v]; }
      else return null;
      list = list.slice().sort((a, b) => kOf(a) - kOf(b) || a.k - b.k);
      // Réfutable à coup sûr (autre couleur de cheveux ou d'yeux connue, autre genre, autre série) : refus direct, sans vote.
      const req = h === 'K' ? catOf(v)[2] : h[0] === 'N' && i < 0 ? data.cats[Number(id.slice(1))][2] : h === 'SF' ? ['f'] : h === 'SM' ? ['m'] : [];
      const word = s => (W.norm(s).split(' ').find(w => w.length > 3) || W.norm(s)), kin = (a, b) => W.norm(a).includes(word(b)) || W.norm(b).includes(word(a));
      const never = e => k === 'c' && (req.some(r => r === 'f' ? gender(e) === 'male' : r === 'm' ? gender(e) === 'female' : r === 'h_two' ? false : !!NEAR[r] && known(r[0]).has(e.key.slice(1)) && !NEAR[r].some(x => (/_/.test(x) ? get('c', x) : known(x)).has(e.key.slice(1)))) || (h[0] === 'S' && !kin(e.series, v)));
      return (cache[id] = { never, id, kind: k, type: g, title: t, list, strict, far, keys: new Set(list.map(e => e.key).concat(Array.from(far))) });
    }
    /* Tire n catégories variées parmi les types choisis, sans répéter une série ni une catégorie. */
    function pick(types, n, rnd, avoid) {
      rnd = rnd || Math.random; const on = TYPES.filter(t => (types || TYPES).includes(t)); const use = on.length ? on : TYPES, one = l => l[Math.floor(rnd() * l.length)], out = [], seen = new Set(avoid || []);
      const draw = t => {
        if (t === 'series') { const r = rnd(); return r < .6 ? 'S:' + one(big) : r < .8 ? 'SF:' + one(bigG('female')) : 'SM:' + one(bigG('male')); }
        if (t === 'anime') { const r = rnd(); if (r < .14) return 'Y:' + (2006 + Math.floor(rnd() * 20)); if (r < .18) return 'YB:' + one([1990, 2000]); if (r < .26) return 'LA:' + one(letters); return idOf(data.cats[one(byType(rnd() < .35 ? 'studio' : 'anime'))]); }
        if (t === 'mix' && rnd() < .08) return 'LC:' + one(letters);
        return idOf(data.cats[one(byType(t))]);
      };
      let bag = [];
      for (let guard = 0; out.length < n && guard < 600; guard++) {
        if (!bag.length) { bag = use.slice(); for (let i = bag.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [bag[i], bag[k]] = [bag[k], bag[i]]; } }
        const id = draw(bag[bag.length - 1]), key = id.replace(/^S[FM]:/, 'S:'), c = resolve(id); if (seen.has(key) || !c || c.list.length < 8) continue;
        seen.add(key); out.push(id); bag.pop();
      }
      return out;
    }
    const tcache = {}; function byType(t) { return tcache[t] || (tcache[t] = data.cats.map((c, i) => c[1] === t ? i : -1).filter(i => i >= 0)); }

    /* Texte → {ok:1, entry} valable · {ok:2, entry} connu mais absent de la catégorie (les autres votent) · {ok:0, why} */
    function check(id, text) {
      if (W.norm(text) === 'l') text = 'L Lawliet'; // le seul nom d'une lettre que tout le monde écrit
      const c = resolve(id); if (!c) return { ok: 0, why: 'unknown' };
      const cn = W.canon(text), q = W.norm(text), ws = q.split(' '); if (cn.length < 2) return { ok: 0, why: 'short' };
      const kind = c.kind === 'c' ? 'char' : 'title', good = l => l ? l.list.filter(e => e.kind === kind) : [];
      const ex = dict.map.get(cn); let found = good(ex).slice();
      // « mayuri steins gate » : le nom puis la série, pour choisir entre deux homonymes.
      if (!found.length && kind === 'char' && ws.length > 1) for (let i = ws.length - 1; i > 0 && !found.length; i--) { const se = ws.slice(i); found = good(dict.map.get(W.canon(ws.slice(0, i).join(' ')))).filter(e => { const x = W.norm(e.series).split(' '); return se.some(w => w.length > 2) && se.every(w => x.includes(w)); }); }
      // Une petite faute de frappe.
      if (!found.length && cn.length >= 6) dict.forms.forEach(([f, l]) => { if (f[0] === cn[0] && f.length >= 5 && W.near(cn, f)) good(l).forEach(e => { if (!found.includes(e)) found.push(e); }); });
      if (!found.length && kind === 'char' && ws.length > 1) {
        // Nom incomplet (« Asuka Langley »), puis nom plus long que la fiche (« Levi Ackerman » quand elle s'appelle « Levi »).
        found = chars.filter(e => { const n = W.norm(e.name).split(' '); return n.length > ws.length && ws.every(w => n.includes(w)); });
        if (!found.length && !ex) ws.forEach(w => { if (w.length > 2) found = found.concat(good(dict.map.get(W.canon(w))).filter(e => W.norm(e.name) === w && e.k < 3000)); });
      }
      // Titre raccourci : « Code Geass », « Evangelion ».
      if (!found.length && kind === 'title' && q.length >= 4) { const at = n => { n = ' ' + W.norm(n) + ' '; return n.startsWith(' ' + q + ' ') || (q.length >= 8 && n.includes(' ' + q + ' ')); }; found = titles.filter(e => at(e.name)); if (!found.length) found = more.filter(m => m.n.some(at)).map(m => m.e); }
      if (!found.length) return { ok: 0, why: ex ? 'kind' : 'unknown' };
      return judge(c, found, q, kind);
    }
    function judge(c, found, q, kind) {
      // Le vrai nom passe avant un surnom ou une voyelle longue (« Akashi » n'est pas Akaashi), puis le plus connu.
      const exact = e => W.norm(e.name) === q || W.norm(e.name).split(' ').includes(q) ? 0 : 1;
      found.sort((a, b) => exact(a) - exact(b) || a.k - b.k); let hit = found.find(e => c.keys.has(e.key));
      // Une saison compte comme la série elle-même quand la série est aussi dans la catégorie.
      if (hit && kind === 'title') { const t = dict.byKey.get('t' + root[hit.key.slice(1)]); if (t && c.keys.has(t.key) && W.norm(hit.name).startsWith(W.norm(t.name) + ' ')) hit = t; }
      if (hit) return { ok: 1, entry: hit }; const may = c.strict ? null : found.find(e => !c.never(e)); return may ? { ok: 2, entry: may } : { ok: 0, why: 'no', entry: found[0] };
    }
    /* Fiche choisie dans les propositions : pas de recherche, seulement la catégorie. */
    const checkEntry = (id, e) => { const c = resolve(id), kind = c && c.kind === 'c' ? 'char' : 'title'; return !c || !e ? { ok: 0, why: 'unknown' } : e.kind !== kind ? { ok: 0, why: 'kind' } : judge(c, [e], W.norm(e.name), kind); };
    more.forEach(m => { if (!m.e.al) m.e.al = m.n.slice(1); }); const pools = { c: chars, a: titles.concat(more.map(m => m.e).filter(e => !titles.includes(e))) }, pool = id => pools[(resolve(id) || {}).kind] || [];
    /* 10 pour la réponse la plus connue de la catégorie, 100 pour la plus méconnue. */
    function value(id, key) {
      const c = resolve(id), e = dict.byKey.get(key); if (!c || !e || !c.list.length) return 0;
      if (c.far.has(key)) return 100; const k = kOf(e); let pos = 0; while (pos < c.list.length && kOf(c.list[pos]) < k) pos++;
      return Math.round(10 + 90 * Math.pow(Math.min(1, pos / Math.max(1, c.list.length - 1)), .75));
    }
    /* ans : {pid:{key, ok}} · votes : {pid:{votant:1|0}} → résultats de la manche, du plus connu au plus niche */
    function score(id, order, ans, votes, solo) {
      const res = [], none = [], count = {};
      order.forEach(p => {
        const a = (ans || {})[p]; if (!a || !a.key) { none.push({ pid: p, pts: 0, why: 'none' }); return; }
        if (a.ok === 2) { const v = Object.values((votes || {})[p] || {}), y = v.filter(x => x === 1).length; if (!y || y < v.length - y) { none.push({ pid: p, key: a.key, pts: 0, why: 'no' }); return; } }
        count[a.key] = (count[a.key] || 0) + 1; res.push({ pid: p, key: a.key, base: value(id, a.key) });
      });
      res.forEach(r => { r.dup = count[r.key] > 1 ? 1 : 0; r.pts = r.dup ? Math.floor(r.base / 2) : r.base; });
      if (!solo && res.length > 1) { const m = Math.max(...res.map(r => r.base)); res.forEach(r => { if (r.base === m && !r.dup) { r.top = 1; r.pts += BONUS; } }); }
      return res.sort((a, b) => a.base - b.base).concat(none);
    }
    return { resolve, pick, check, checkEntry, pool, value, score, big };
  }
  const api = { build, TYPES, BONUS, SOLO_WIN };
  global.NicheCore = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
