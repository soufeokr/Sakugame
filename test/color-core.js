/* Sakugame — Color Guess, moteur (aucun affichage, testé par tools/test_color.js).
   Une zone d'une image a perdu sa couleur : chacun la règle en même temps, le pourcentage mesure l'écart perçu (CIEDE2000).
   Une « unité » marque les points ou perd les cœurs : un joueur (son id) ou une équipe (« t0 » à « t3 »). */
(function (global) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r1 = v => Math.round(v * 10) / 10, SOLO_MIN = 70, SOLO_WIN = 75;
  const isHex = h => /^#[0-9a-f]{6}$/i.test(String(h || ''));
  const toRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const toHex = c => '#' + c.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
  const gam = v => 255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055);
  function hslToHex(h, s, l) { s /= 100; l /= 100; const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return toHex([f(0), f(8), f(4)]); }
  function hexToHsl(x) { const [r, g, b] = toRgb(x).map(v => v / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [Math.round(h * 60) % 360, Math.round(d ? 100 * d / (1 - Math.abs(2 * l - 1)) : 0), Math.round(l * 100)]; }
  /* OKLab ×100 : sert à colorer la zone en gardant ses ombres. */
  function okl(c) {
    const [r, g, b] = c.map(lin), l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
    return [21.04542553 * l + 79.36177850 * m - .40720468 * s, 197.79984951 * l - 242.8592205 * m + 45.05937099 * s, 2.59040371 * l + 78.27717662 * m - 80.8675766 * s];
  }
  function unokl(L, A, B) {
    L /= 100; A /= 100; B /= 100; const l = (L + .3963377774 * A + .2158037573 * B) ** 3, m = (L - .1055613458 * A - .0638541728 * B) ** 3, s = (L - .0894841775 * A - 1.291485548 * B) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s].map(v => clamp(gam(clamp(v, 0, 1)), 0, 255));
  }
  /* Gris de la zone (0-255) → couleur affichée pour la couleur choisie ; e : échelle des ombres de l'image. */
  function lut(hex, e) {
    const [L0, A, B] = okl(toRgb(hex)), out = new Uint8ClampedArray(768);
    for (let v = 0; v < 256; v++) { const L = clamp(L0 + (Math.cbrt(lin(v)) * 100 - 62) / (e || 1), 0, 100), f = Math.pow(clamp(Math.min(L / Math.max(L0, 1), (100 - L) / Math.max(100 - L0, 1)), 0, 1), .7), c = unokl(L, A * f, B * f); out[v * 3] = c[0]; out[v * 3 + 1] = c[1]; out[v * 3 + 2] = c[2]; }
    return out;
  }
  function lab(c) { const [r, g, b] = c.map(lin), f = t => t > .008856451679 ? Math.cbrt(t) : 7.787037 * t + 16 / 116, x = f((.4124564 * r + .3575761 * g + .1804375 * b) / .95047), y = f(.2126729 * r + .7151522 * g + .072175 * b), z = f((.0193339 * r + .119192 * g + .9503041 * b) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; }
  function de2000(p, q) {
    const R = Math.PI / 180, [L1, a1, b1] = p, [L2, a2, b2] = q, cm = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2, G = .5 * (1 - Math.sqrt(cm ** 7 / (cm ** 7 + 25 ** 7))), x1 = a1 * (1 + G), x2 = a2 * (1 + G), C1 = Math.hypot(x1, b1), C2 = Math.hypot(x2, b2);
    const hue = (b, a) => a || b ? (Math.atan2(b, a) / R + 360) % 360 : 0, h1 = hue(b1, x1), h2 = hue(b2, x2); let dh = h2 - h1; if (!C1 || !C2) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
    const dL = L2 - L1, dC = C2 - C1, dH = 2 * Math.sqrt(C1 * C2) * Math.sin(dh / 2 * R), Lm = (L1 + L2) / 2, Cm = (C1 + C2) / 2; let hm = h1 + h2; if (C1 && C2) hm = Math.abs(h1 - h2) <= 180 ? hm / 2 : hm < 360 ? hm / 2 + 180 : hm / 2 - 180;
    const T = 1 - .17 * Math.cos((hm - 30) * R) + .24 * Math.cos(2 * hm * R) + .32 * Math.cos((3 * hm + 6) * R) - .2 * Math.cos((4 * hm - 63) * R), Sl = 1 + .015 * (Lm - 50) ** 2 / Math.sqrt(20 + (Lm - 50) ** 2), Sc = 1 + .045 * Cm, Sh = 1 + .015 * Cm * T, Rt = -2 * Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * R);
    return Math.sqrt((dL / Sl) ** 2 + (dC / Sc) ** 2 + (dH / Sh) ** 2 + Rt * (dC / Sc) * (dH / Sh));
  }
  /* 100 = identique · écart à peine visible (≈ 3) : 95 · mauvaise teinte (≈ 30 et plus) : moins de 32. */
  function pct(a, b) { return isHex(a) && isHex(b) ? r1(100 * Math.exp(-Math.pow(de2000(lab(toRgb(a)), lab(toRgb(b))) / 27, 1.35))) : 0; }

  const unitOf = (st, p) => st.teams ? 't' + st.teams[p] : p;
  const members = (st, u, act) => (st.order || []).filter(p => unitOf(st, p) === u && (!act || act.includes(p)));
  function units(st, act) { const o = []; (st.order || []).forEach(p => { const u = unitOf(st, p); if ((!act || act.includes(p)) && !o.includes(u)) o.push(u); }); return st.teams ? o.sort() : o; }
  const alive = (st, u) => st.mode !== 'hearts' || ((st.lives || {})[u] || 0) > 0;
  /* Qui répond cette manche : présent, et encore en vie en mode cœurs. */
  const playing = (st, act) => (st.order || []).filter(p => act.includes(p) && alive(st, unitOf(st, p)));
  /* Complète les équipes : chacun garde son choix, les autres vont dans la plus petite. n équipes. */
  function assign(pids, chosen, n, rnd, reset) {
    rnd = rnd || Math.random; const t = {}, size = Array(n).fill(0); if (!reset) pids.forEach(p => { const v = Number((chosen || {})[p]); if ((chosen || {})[p] != null && v >= 0 && v < n) { t[p] = v; size[v]++; } });
    const rest = pids.filter(p => t[p] == null); for (let i = rest.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [rest[i], rest[k]] = [rest[k], rest[i]]; }
    rest.forEach(p => { const v = size.indexOf(Math.min(...size)); t[p] = v; size[v]++; }); return t;
  }
  const FAR = 1e12; // seconds 0 : sans limite de temps
  function start(o) {
    const st = { gameId: o.gameId, phase: 'answer', mode: o.mode === 'hearts' ? 'hearts' : 'points', solo: o.pids.length === 1, order: o.pids, teams: o.teams || null, items: o.items, round: 0, rounds: o.rounds, seconds: o.seconds, startAt: o.now, deadline: o.now + (o.seconds ? o.seconds * 1000 + 1200 : FAR), scores: {} };
    units(st).forEach(u => { st.scores[u] = 0; }); if (st.mode === 'hearts') { st.lives = {}; st.maxLives = o.lives; units(st).forEach(u => { st.lives[u] = o.lives; }); } return st;
  }
  const item = st => st.items[st.round % st.items.length];
  /* Fiche d'une image : celle envoyée dans le salon (st.rows) d'abord, sinon celle du fichier local. Un numéro de ligne seul
     désignerait une autre image chez un joueur qui n'a pas encore la dernière version de la liste. */
  function rowOf(st, n, data) { const i = ((st || {}).items || []).indexOf(n), t = i >= 0 && ((st || {}).rows || {})[i]; if (t) try { const r = JSON.parse(t); if (Array.isArray(r) && isHex(r[3])) return r; } catch (e) {} return (data || [])[n]; }
  /* Fin de manche. target : couleur vraie · act : joueurs présents. Renvoie les champs à écrire. */
  function resolve(st, target, act, now) {
    const res = playing(st, act).map(p => { const a = (st.ans || {})[p], c = a && isHex(a.c) ? a.c.toLowerCase() : null; return { pid: p, c, p: c ? pct(c, target) : 0 }; }).sort((a, b) => b.p - a.p || (b.c ? 1 : 0) - (a.c ? 1 : 0));
    const us = units(st, act).filter(u => alive(st, u)), val = {}, scores = Object.assign({}, st.scores), idle = res.some(r => r.c) ? 0 : (st.idle || 0) + 1;
    us.forEach(u => { const l = res.filter(r => unitOf(st, r.pid) === u); val[u] = l.length ? r1(l.reduce((s, r) => s + r.p, 0) / l.length) : 0; scores[u] = r1((scores[u] || 0) + val[u]); });
    const out = { phase: 'reveal', res, val, scores, idle, lost: null, revealAt: now, deadline: now + (st.solo ? 6000 : 8000) };
    if (st.mode === 'hearts') {
      const lives = Object.assign({}, st.lives), gone = Object.assign({}, st.out), m = Math.min(...us.map(u => val[u])), low = us.filter(u => val[u] === m), lost = st.solo ? (val[us[0]] < SOLO_MIN ? us : []) : us.length > 1 && low.length === 1 ? low : [];
      Object.keys(lives).forEach(u => { if (!us.includes(u) && lives[u] > 0) { lives[u] = 0; gone[u] = st.round; } }); // plus personne dans l'unité
      lost.forEach(u => { lives[u]--; if (lives[u] <= 0) gone[u] = st.round + 1; }); out.lives = lives; out.out = Object.keys(gone).length ? gone : null; out.lost = lost.length ? lost : null;
    }
    return out;
  }
  function ended(st, act) {
    const us = units(st, act); if ((st.idle || 0) >= 3 || !us.length) return true;
    if (st.teams && us.length < 2) return true;
    if (st.mode === 'hearts') return us.filter(u => alive(st, u)).length <= (st.solo ? 0 : 1);
    return st.round + 1 >= st.rounds;
  }
  function next(st, act, now) {
    if (ended(st, act)) return { phase: 'over', deadline: null };
    return { phase: 'answer', round: st.round + 1, ans: null, res: null, val: null, lost: null, rush: null, revealAt: null, startAt: now, deadline: now + (st.seconds ? st.seconds * 1000 + 800 : FAR) };
  }
  /* Classement des unités : cœurs restants, puis dernier éliminé, puis total. */
  function rank(st, act) {
    const s = st.scores || {}, l = st.lives || {}, o = st.out || {}; return units(st, act).sort((a, b) => st.mode === 'hearts' ? (l[b] || 0) - (l[a] || 0) || (o[b] || 0) - (o[a] || 0) || (s[b] || 0) - (s[a] || 0) : (s[b] || 0) - (s[a] || 0));
  }
  function winners(st, act) { const r = rank(st, act); if (!r.length) return []; if (st.mode === 'hearts') return [r[0]]; const m = (st.scores || {})[r[0]] || 0; return m > 0 ? r.filter(u => ((st.scores || {})[u] || 0) === m) : []; }
  /* Tirage : pas deux fois le même personnage de suite, et d'abord ce qui n'est pas sorti la partie d'avant. */
  function pick(data, n, seen, rnd) {
    rnd = rnd || Math.random; const all = data.map((_, i) => i); for (let i = all.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [all[i], all[k]] = [all[k], all[i]]; }
    const old = new Set(seen || []), l = all.filter(i => !old.has(i)).concat(all.filter(i => old.has(i))), out = [], names = new Set(), late = []; l.forEach(i => { if (names.has(data[i][0])) late.push(i); else { names.add(data[i][0]); out.push(i); } }); return out.concat(late).slice(0, n);
  }
  const api = { hslToHex, hexToHsl, toRgb, toHex, okl, unokl, isHex, lut, pct, de2000, lab, unitOf, units, members, alive, playing, assign, start, item, rowOf, resolve, ended, next, rank, winners, pick, SOLO_MIN, SOLO_WIN };
  global.ColorCore = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
