/* Sakugame Arena — bruitages synthétisés (Web Audio), aucune ressource externe.
   Chaque son est une fonction (contexte, sortie, temps, options) : elle joue aussi bien en direct (AudioContext)
   que dans un rendu hors ligne (OfflineAudioContext), ce qui sert à fabriquer la piste son des vidéos.
   API : ArenaSfx.play(nom, options?, délaiSecondes?) · ArenaSfx.enabled(bool) · ArenaSfx.render(nom, options, contexte, sortie, temps)
   Le volume suit le réglage « bruitages » du site (clé saku_sfx_volume_v1). */
(function () {
  'use strict';
  var VKEY = 'saku_sfx_volume_v1';
  var volume = 0.35, on = true, ctx = null, master = null;
  try { var s = localStorage.getItem(VKEY); if (s !== null) { var n = Number(s); if (isFinite(n) && n >= 0 && n <= 1) volume = n; } } catch (e) {}

  var API = { log: null, silent: false };

  /* ---------- briques ---------- */
  function noiseBuf(a) {
    if (!a.__arenaNoise) {
      var b = a.createBuffer(1, a.sampleRate, a.sampleRate), d = b.getChannelData(0), seed = 1234567;
      for (var i = 0; i < d.length; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; d[i] = seed / 2147483648 - 1; }   // bruit déterministe : même rendu à chaque fois
      a.__arenaNoise = b;
    }
    return a.__arenaNoise;
  }
  function env(g, t, amp, att, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp), t + Math.max(0.002, att));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }
  function pan(a, dest, p) { if (!p || !a.createStereoPanner) return dest; var n = a.createStereoPanner(); n.pan.value = p; n.connect(dest); return n; }
  /* note : o = {type,f,f2,dur,amp,att,lp,hp,pan,vib:[Hz,profondeur],detune} */
  function tone(a, d, t, o) {
    var g = a.createGain(), n = a.createOscillator(), dur = o.dur || 0.2;
    n.type = o.type || 'sine'; n.frequency.setValueAtTime(o.f, t);
    if (o.f2) n.frequency.exponentialRampToValueAtTime(o.f2, t + (o.glide || dur));
    if (o.detune) n.detune.value = o.detune;
    if (o.vib) { var l = a.createOscillator(), lg = a.createGain(); l.frequency.value = o.vib[0]; lg.gain.value = o.vib[1]; l.connect(lg); lg.connect(n.frequency); l.start(t); l.stop(t + dur + 0.05); }
    var node = n;
    if (o.lp) { var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; f.Q.value = 0.7; node.connect(f); node = f; }
    node.connect(g); g.connect(pan(a, d, o.pan));
    env(g, t, o.amp == null ? 0.25 : o.amp, o.att || 0.004, dur);
    n.start(t); n.stop(t + dur + 0.05);
  }
  /* bruit filtré : o = {type:'bandpass'|'lowpass'|'highpass', f, f2, q, dur, amp, att} */
  function noise(a, d, t, o) {
    var g = a.createGain(), n = a.createBufferSource(), f = a.createBiquadFilter(), dur = o.dur || 0.15;
    n.buffer = noiseBuf(a); n.loop = true; n.playbackRate.value = o.rate || 1;
    f.type = o.type || 'bandpass'; f.Q.value = o.q || 0.9; f.frequency.setValueAtTime(o.f, t);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
    n.connect(f); f.connect(g); g.connect(pan(a, d, o.pan));
    env(g, t, o.amp == null ? 0.3 : o.amp, o.att || 0.003, dur);
    n.start(t, (o.off || 0) % 0.9); n.stop(t + dur + 0.05);
  }
  function arp(a, d, t, notes, step, o) {
    notes.forEach(function (m, i) { tone(a, d, t + i * step, { type: o.type || 'triangle', f: m, dur: o.dur || 0.22, amp: o.amp || 0.2, lp: o.lp, pan: o.pan }); });
  }
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

  /* ---------- sons ---------- */
  var S = {
    place: function (a, d, t) { noise(a, d, t, { f: 1800, f2: 500, dur: 0.09, amp: 0.45 }); tone(a, d, t, { f: 150, f2: 52, dur: 0.18, amp: 0.7 }); },
    flip: function (a, d, t) { noise(a, d, t, { f: 500, f2: 3400, dur: 0.2, amp: 0.3, att: 0.07 }); tone(a, d, t + 0.12, { f: 1320, dur: 0.28, amp: 0.11 }); tone(a, d, t + 0.16, { f: 1976, dur: 0.22, amp: 0.07 }); },
    move: function (a, d, t) { noise(a, d, t, { f: 450, f2: 1400, dur: 0.17, amp: 0.25, att: 0.05 }); },
    cast: function (a, d, t) { arp(a, d, t, [660, 880, 1320], 0.06, { type: 'sine', amp: 0.16, dur: 0.3 }); noise(a, d, t, { type: 'highpass', f: 5000, dur: 0.3, amp: 0.05, att: 0.1 }); },
    slash: function (a, d, t, p) { noise(a, d, t, { type: 'highpass', f: 2200, f2: 8000, dur: 0.17, amp: p && p.big ? 0.6 : 0.45, att: 0.012 }); tone(a, d, t + 0.02, { type: 'square', f: 3100, dur: 0.1, amp: 0.05, lp: 5000 }); },
    fire: function (a, d, t) { noise(a, d, t, { type: 'lowpass', f: 400, f2: 2600, dur: 0.38, amp: 0.4, att: 0.12 }); for (var i = 0; i < 6; i++) noise(a, d, t + 0.14 + i * 0.05 + rnd(i) * 0.03, { type: 'bandpass', f: 2500 + rnd(i + 9) * 3000, dur: 0.02, amp: 0.2, q: 2 }); },
    ice: function (a, d, t) { [2093, 2637, 3136, 3951].forEach(function (f, i) { tone(a, d, t + i * 0.04, { f: f, dur: 0.32, amp: 0.1 }); }); noise(a, d, t, { type: 'highpass', f: 5500, dur: 0.12, amp: 0.14 }); },
    zap: function (a, d, t) {
      var n = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter(); n.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 1.2;
      for (var i = 0; i < 12; i++) n.frequency.setValueAtTime(300 + rnd(i) * 2200, t + i * 0.022);
      n.connect(f); f.connect(g); g.connect(d); env(g, t, 0.17, 0.004, 0.27); n.start(t); n.stop(t + 0.3);
      noise(a, d, t, { type: 'highpass', f: 4000, dur: 0.2, amp: 0.2 });
    },
    shot: function (a, d, t) { noise(a, d, t, { f: 1200, f2: 280, dur: 0.11, amp: 0.7 }); tone(a, d, t, { f: 220, f2: 50, dur: 0.16, amp: 0.65 }); },
    aim: function (a, d, t) { tone(a, d, t, { type: 'square', f: 1760, dur: 0.05, amp: 0.07, lp: 4000 }); tone(a, d, t + 0.09, { type: 'square', f: 1760, dur: 0.05, amp: 0.07, lp: 4000 }); },
    boom: function (a, d, t) { noise(a, d, t, { type: 'lowpass', f: 2200, f2: 70, dur: 0.85, amp: 0.95, att: 0.006, q: 0.6 }); tone(a, d, t, { f: 95, f2: 32, dur: 0.75, amp: 0.95 }); },
    poison: function (a, d, t) { [0, 0.07, 0.15].forEach(function (o, i) { tone(a, d, t + o, { f: 280 + i * 60, f2: 760 + i * 80, dur: 0.12, amp: 0.2 }); }); },
    psy: function (a, d, t) { tone(a, d, t, { f: 420, f2: 210, dur: 0.55, amp: 0.2, vib: [7, 22] }); tone(a, d, t, { f: 426, f2: 214, dur: 0.55, amp: 0.14, vib: [5, 18], detune: 9 }); },
    whoosh: function (a, d, t) { noise(a, d, t, { f: 400, f2: 4200, dur: 0.22, amp: 0.38, att: 0.07 }); },
    hit: function (a, d, t, p) {
      var n = (p && p.n) || 20, k = Math.min(1, 0.42 + n / 90);
      noise(a, d, t, { f: 950, f2: 240, dur: 0.11, amp: 0.55 * k }); tone(a, d, t, { f: 190, f2: 58, dur: 0.16, amp: 0.7 * k });
      if (n >= 45) { tone(a, d, t, { f: 80, f2: 28, dur: 0.45, amp: 0.95 }); noise(a, d, t, { type: 'lowpass', f: 1500, f2: 100, dur: 0.35, amp: 0.45 }); }
    },
    hitSoft: function (a, d, t) { tone(a, d, t, { type: 'triangle', f: 320, f2: 120, dur: 0.11, amp: 0.34 }); noise(a, d, t, { f: 1200, f2: 400, dur: 0.07, amp: 0.2 }); },
    zero: function (a, d, t) { tone(a, d, t, { f: 210, f2: 170, dur: 0.08, amp: 0.14 }); noise(a, d, t, { type: 'highpass', f: 3500, dur: 0.03, amp: 0.1 }); },
    heal: function (a, d, t) { arp(a, d, t, [523, 784, 1046], 0.08, { type: 'sine', amp: 0.2, dur: 0.34 }); },
    status: function (a, d, t) { tone(a, d, t, { type: 'square', f: 330, f2: 210, dur: 0.17, amp: 0.1, lp: 1300 }); },
    dodge: function (a, d, t) { noise(a, d, t, { f: 3200, f2: 700, dur: 0.22, amp: 0.3 }); tone(a, d, t + 0.02, { f: 1250, dur: 0.06, amp: 0.08 }); },
    shield: function (a, d, t) { [880, 1180, 1760, 2210].forEach(function (f, i) { tone(a, d, t, { f: f, dur: 0.55 - i * 0.07, amp: 0.15 }); }); noise(a, d, t, { type: 'highpass', f: 4500, dur: 0.05, amp: 0.2 }); },
    powerup: function (a, d, t) { arp(a, d, t, [523, 659, 784, 1046], 0.065, { type: 'triangle', amp: 0.2, dur: 0.26 }); },
    ko: function (a, d, t) {
      tone(a, d, t, { f: 130, f2: 38, dur: 0.45, amp: 0.7 }); noise(a, d, t, { type: 'highpass', f: 2800, dur: 0.5, amp: 0.4, att: 0.004 });
      for (var i = 0; i < 14; i++) noise(a, d, t + 0.03 + i * 0.028 + rnd(i + 3) * 0.02, { type: 'bandpass', f: 3000 + rnd(i) * 6500, dur: 0.045, amp: 0.2, q: 4 });
    },
    seal: function (a, d, t) { tone(a, d, t, { type: 'sawtooth', f: 440, f2: 110, dur: 0.28, amp: 0.15, lp: 900 }); },
    horn: function (a, d, t) { tone(a, d, t, { type: 'sawtooth', f: 220, dur: 0.3, amp: 0.15, lp: 1200 }); tone(a, d, t, { type: 'sawtooth', f: 330, dur: 0.3, amp: 0.1, lp: 1200 }); },
    clone: function (a, d, t) { tone(a, d, t, { f: 600, f2: 1250, dur: 0.22, amp: 0.15 }); tone(a, d, t, { f: 606, f2: 1262, dur: 0.22, amp: 0.12, detune: 14 }); },
    cleanse: function (a, d, t) { tone(a, d, t, { f: 1568, dur: 0.4, amp: 0.1 }); tone(a, d, t + 0.05, { f: 2093, dur: 0.38, amp: 0.08 }); },
    turnMine: function (a, d, t) { arp(a, d, t, [523, 784, 1046], 0.1, { type: 'triangle', amp: 0.24, dur: 0.3 }); },
    turnOpp: function (a, d, t) { arp(a, d, t, [392, 294], 0.13, { type: 'triangle', amp: 0.22, dur: 0.34 }); },
    win: function (a, d, t) {
      arp(a, d, t, [523, 659, 784, 1046, 1318], 0.11, { type: 'triangle', amp: 0.22, dur: 0.35 });
      [523, 659, 784, 1046].forEach(function (f) { tone(a, d, t + 0.62, { type: 'triangle', f: f, dur: 1.2, amp: 0.15 }); });
      noise(a, d, t + 0.62, { type: 'highpass', f: 6000, dur: 0.5, amp: 0.08 });
    },
    lose: function (a, d, t) { arp(a, d, t, [392, 349, 311, 262], 0.2, { type: 'sawtooth', amp: 0.13, dur: 0.5, lp: 900 }); },
    click: function (a, d, t) { tone(a, d, t, { type: 'triangle', f: 1100, f2: 800, dur: 0.04, amp: 0.1 }); }
  };

  /* ---------- sortie en direct ---------- */
  function live() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      if (!ctx) {
        ctx = new AC(); master = ctx.createGain(); master.gain.value = volume;
        var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
        master.connect(comp); comp.connect(ctx.destination);
      }
      return ctx;
    } catch (e) { return null; }
  }
  function unlock() { var a = live(); if (a && a.state === 'suspended') a.resume().catch(function () {}); }
  ['pointerdown', 'touchstart', 'keydown'].forEach(function (e) { document.addEventListener(e, unlock, { once: true, passive: true }); });

  API.names = Object.keys(S);
  API.enabled = function (v) { if (v !== undefined) on = !!v; return on; };
  API.setVolume = function (v) { volume = Math.max(0, Math.min(1, v)); if (master) master.gain.value = volume; };
  API.render = function (name, p, a, dest, t) { var f = S[name]; if (f) f(a, dest, t, p || {}); };
  API.play = function (name, p, delay) {
    if (!on || !S[name]) return;
    if (API.log) API.log.push({ t: Date.now() + (delay || 0) * 1000, n: name, p: p || null });
    if (API.silent) return;
    var a = live(); if (!a || a.state !== 'running') return;
    try { S[name](a, master, a.currentTime + 0.01 + (delay || 0), p || {}); } catch (e) {}
  };
  window.ArenaSfx = API;
})();
