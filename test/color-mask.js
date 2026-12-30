/* Sakugame — Color Guess : masque d'une zone calculé dans le navigateur, à partir d'une image d'AniList (aucun fichier à stocker).
   ColorMask.build(img, spec) → { base, alpha, orig, hex, e, part } en 480 × 480. spec : c couleur approchée, h écart de teinte, r/x chroma mini/maxi (× celle de c),
   l/t clarté mini/maxi, keep/cut/nolk polygones (0-1), m plus petit morceau (pixels à 230), all garde tous les morceaux, y décalage du cadrage (0-1). */
(function (G) {
  'use strict';
  const N = 480, S = 230, P2 = Math.PI / 180;
  const lin = new Float32Array(256); for (let i = 0; i < 256; i++) { const v = i / 255; lin[i] = v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }
  function lab(d, n) { const o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const r = lin[d[i * 4]], g = lin[d[i * 4 + 1]], b = lin[d[i * 4 + 2]], l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b); o[i * 3] = 21.04542553 * l + 79.3617785 * m - .40720468 * s; o[i * 3 + 1] = 197.79984951 * l - 242.8592205 * m + 45.05937099 * s; o[i * 3 + 2] = 2.59040371 * l + 78.27717662 * m - 80.8675766 * s; } return o; }
  const canvas = n => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
  const ctx = c => c.getContext('2d', { willReadFrequently: true });
  const hue = (a, b) => Math.atan2(b, a) / P2, dh = (a, b) => Math.abs(((a - b + 540) % 360 + 360) % 360 - 180);
  function crop(img, n, y) { const c = canvas(n), g = ctx(c), w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, s = Math.min(w, h); g.imageSmoothingQuality = 'high'; g.drawImage(img, (w - s) / 2, (h - s) * (y || 0), s, s, 0, 0, n, n); return c; }
  function poly(list, n) { const c = canvas(n), g = ctx(c); g.fillStyle = '#fff'; list.forEach(p => { g.beginPath(); if (typeof p[0] === 'number') g.rect(p[0] * n, p[1] * n, (p[2] - p[0]) * n, (p[3] - p[1]) * n); else p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](q[0] * n, q[1] * n)); g.fill(); }); const d = g.getImageData(0, 0, n, n).data, o = new Uint8Array(n * n); for (let i = 0; i < o.length; i++) o[i] = d[i * 4] > 127 ? 1 : 0; return o; }
  function morph(m, n, grow) { const o = new Uint8Array(m); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; if (!!m[i] === grow) continue; const t = grow ? 1 : 0; if ((x && !!m[i - 1] === grow) || (x < n - 1 && !!m[i + 1] === grow) || (y && !!m[i - n] === grow) || (y < n - 1 && !!m[i + n] === grow)) o[i] = t; } return o; }
  function label(m, n, v) { const L = new Int32Array(n * n), sz = [0], st = []; let k = 0; for (let i = 0; i < L.length; i++) { if (L[i] || !!m[i] !== v) continue; k++; let c = 0; st.push(i); L[i] = k; while (st.length) { const j = st.pop(), x = j % n, y = (j - x) / n; c++; const T = q => { if (!L[q] && !!m[q] === v) { L[q] = k; st.push(q); } }; if (x) T(j - 1); if (x < n - 1) T(j + 1); if (y) T(j - n); if (y < n - 1) T(j + n); } sz.push(c); } return { L, sz }; }
  function smooth(Q, n) { const o = new Float32Array(Q.length); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 3; let w = 0, a = 0, b = 0, c = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= n || Y >= n) continue; const j = (Y * n + X) * 3, e = (Q[j] - Q[i]) ** 2 + (Q[j + 1] - Q[i + 1]) ** 2 + (Q[j + 2] - Q[i + 2]) ** 2, k = Math.exp(-(u * u + v * v) / 6 - e / 60); w += k; a += Q[j] * k; b += Q[j + 1] * k; c += Q[j + 2] * k; } o[i] = a / w; o[i + 1] = b / w; o[i + 2] = c / w; } return o; }
  const median = a => { const s = Float32Array.from(a).sort(); return s[s.length >> 1] || 0; };
  function build(img, o) {
    const C = G.ColorCore, big = crop(img, N, o.y), small = crop(img, S, o.y), n = S, nn = n * n, Q = smooth(lab(ctx(small).getImageData(0, 0, n, n).data, nn), n);
    const box = new Uint8Array(nn).fill(1); if (o.keep) box.set(poly(o.keep, n)); if (o.cut) poly(o.cut, n).forEach((v, i) => { if (v) box[i] = 0; });
    const T = C.okl(C.toRgb(o.c)); let h0 = hue(T[1], T[2]), c0 = Math.hypot(T[1], T[2]), l0 = T[0];
    // La vraie teinte de l'image, au plus près de la couleur annoncée.
    { const B = new Float64Array(61); for (let i = 0; i < nn; i++) { if (!box[i]) continue; const a = Q[i * 3 + 1], b = Q[i * 3 + 2], c = Math.hypot(a, b), l = Q[i * 3]; if (c < c0 * .45 || Math.abs(l - l0) > 26) continue; const d = ((hue(a, b) - h0 + 540) % 360 + 360) % 360 - 180; if (Math.abs(d) <= 20) B[Math.round(d) + 30] += 1 - Math.abs(d) / 45; }
      let best = 0, bk = 30; for (let k = 6; k < 55; k++) { let s = 0; for (let u = -4; u <= 4; u++) s += B[k + u]; if (s > best) { best = s; bk = k; } } h0 += bk - 30; const cs = [], ls = []; for (let i = 0; i < nn; i++) { if (!box[i]) continue; const a = Q[i * 3 + 1], b = Q[i * 3 + 2], c = Math.hypot(a, b); if (c > c0 * .45 && c < c0 * 2.2 && dh(hue(a, b), h0) < 9 && Math.abs(Q[i * 3] - l0) < 26) { cs.push(c); ls.push(Q[i * 3]); } } if (cs.length > 60) { c0 = median(cs); l0 = median(ls); } }
    const H = o.h || 20, R = o.r || .5, X = o.x || 1.9, D = new Float32Array(nn), m = new Uint8Array(nn);
    for (let i = 0; i < nn; i++) { const l = Q[i * 3], a = Q[i * 3 + 1], b = Q[i * 3 + 2], c = Math.hypot(a, b), need = c0 * R * Math.min(1, Math.max(.45, l / Math.max(l0, 10))); let d = Math.max(dh(hue(a, b), h0) / H, need / Math.max(c, .3), c / (c0 * X)); if ((o.l && l < o.l) || (o.t && l > o.t)) d = 9; D[i] = d; m[i] = d < 1 && box[i] ? 1 : 0; }
    // Les traits noirs à l'intérieur de la zone relient les mèches.
    const near = morph(morph(m, n, true), n, true), lines = new Uint8Array(m); for (let i = 0; i < nn; i++) if (!m[i] && near[i] && box[i] && Q[i * 3] < 32) lines[i] = 1;
    let r = o.nb ? new Uint8Array(m) : lines; r = morph(morph(r, n, true), n, false); for (let i = 0; i < nn; i++) if (!box[i]) r[i] = 0;
    { const { L, sz } = label(r, n, true); let mx = 1; for (let k = 2; k < sz.length; k++) if (sz[k] > sz[mx]) mx = k; const min = o.m || (o.all ? 40 : 160); for (let i = 0; i < nn; i++) if (r[i] && L[i] !== mx && sz[L[i]] < min) r[i] = 0; if (o.one) for (let i = 0; i < nn; i++) if (r[i] && L[i] !== mx) r[i] = 0; }
    { const { L, sz } = label(r, n, false); for (let i = 0; i < nn; i++) if (!r[i] && box[i] && sz[L[i]] < (o.hole || 45)) r[i] = 1; }
    const inn = morph(r, n, false), g1 = morph(r, n, true); for (let i = 0; i < nn; i++) if (g1[i] && !r[i] && box[i]) r[i] = 1;
    // Agrandissement adouci
    const mc = canvas(n), mg = ctx(mc), md = mg.createImageData(n, n); for (let i = 0; i < nn; i++) { md.data[i * 4] = r[i] ? 255 : 0; md.data[i * 4 + 1] = inn[i] ? 255 : 0; md.data[i * 4 + 3] = 255; } mg.putImageData(md, 0, 0);
    const bc = canvas(N), bg = ctx(bc); bg.imageSmoothingQuality = 'high'; bg.filter = 'blur(1.1px)'; bg.drawImage(mc, 0, 0, N, N); const ma = bg.getImageData(0, 0, N, N).data;
    const im = ctx(big).getImageData(0, 0, N, N), O = lab(im.data, N * N), NN = N * N, al = new Uint8ClampedArray(NN); let cnt = 0; for (let i = 0; i < NN; i++) { al[i] = Math.max(0, Math.min(255, (ma[i * 4] - 60) * 1.7)); if (al[i] > 127) cnt++; }
    // Couleur : le ton le plus présent dans la zone.
    const bins = new Map(), key = (a, b, c) => (a + 100) * 1e6 + (b + 100) * 1e3 + c + 100, idx = []; for (let i = 0; i < NN; i++) { if (ma[i * 4 + 1] < 200) continue; const c = Math.hypot(O[i * 3 + 1], O[i * 3 + 2]); if (dh(hue(O[i * 3 + 1], O[i * 3 + 2]), h0) > H || c < c0 * R * .8) continue; idx.push(i); const k = key(Math.round(O[i * 3] / 3), Math.round(O[i * 3 + 1] / 3), Math.round(O[i * 3 + 2] / 3)); bins.set(k, (bins.get(k) || 0) + 1); }
    let bk = 0, bv = -1; bins.forEach((v, k) => { let s = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) s += bins.get(k + a * 1e6 + b * 1e3 + c) || 0; if (s > bv) { bv = s; bk = k; } });
    const A0 = Math.floor(bk / 1e6) - 100, B0 = Math.floor(bk % 1e6 / 1e3) - 100, C0 = bk % 1e3 - 100, pl = [], pa = [], pb = []; idx.forEach(i => { if (Math.abs(O[i * 3] / 3 - A0) <= 1.5 && Math.abs(O[i * 3 + 1] / 3 - B0) <= 1.5 && Math.abs(O[i * 3 + 2] / 3 - C0) <= 1.5) { pl.push(O[i * 3]); pa.push(O[i * 3 + 1]); pb.push(O[i * 3 + 2]); } });
    const t = o.hex ? C.okl(C.toRgb(o.hex)) : [median(pl), median(pa), median(pb)], hex = o.hex || C.toHex(C.unokl(t[0], t[1], t[2])), ht = hue(t[1], t[2]), ct = Math.hypot(t[1], t[2]);
    let e = o.e; if (!e) { const z = []; for (let i = 0; i < NN; i++) if (al[i] > 200) z.push(O[i * 3] - t[0]); z.sort((a, b) => a - b); const lo = z[z.length * .01 | 0] || 0, hi = z[z.length * .99 | 0] || 0; e = Math.round(1e3 * Math.min(1, 56 / Math.max(-lo, 1), 34 / Math.max(hi, 1))) / 1e3; }
    // Hors de la zone, la même teinte (sourcils, reflets, yeux) perd sa couleur : elle donnerait la réponse.
    const no = o.nolk ? poly(o.nolk, N) : null, lk = new Float32Array(NN); for (let i = 0; i < NN; i++) { if (o.nl || (no && no[i])) continue; const a = O[i * 3 + 1], b = O[i * 3 + 2], c = Math.hypot(a, b); lk[i] = Math.max(0, Math.min(1, ((o.hue || 24) - dh(hue(a, b), ht)) / 8)) * Math.max(0, Math.min(1, (c - ct * .45) / 2)); }
    const d = im.data, grey = v => C.unokl(v, 0, 0)[0]; const gl = new Uint8Array(1001); for (let i = 0; i <= 1000; i++) gl[i] = grey(i / 10);
    const orig = canvas(N); ctx(orig).drawImage(big, 0, 0);
    for (let i = 0; i < NN; i++) { const L = O[i * 3], a = al[i] / 255, f = 1 - lk[i], x = f < 1 ? C.unokl(L, O[i * 3 + 1] * f, O[i * 3 + 2] * f) : null, v = gl[Math.round(10 * Math.max(3, Math.min(99, 62 + (L - t[0]) * e)))]; for (let k = 0; k < 3; k++) { const q = x ? x[k] : d[i * 4 + k]; d[i * 4 + k] = v * a + q * (1 - a); } }
    return { base: im, alpha: al, orig, hex, e, part: cnt / NN };
  }
  G.ColorMask = { build, SRC: 'https://s4.anilist.co/file/anilistcdn/character/large/' };
})(window);
