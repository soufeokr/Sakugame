/* Sakugame Arena (version test) — interface : menu, decks, Duel contre l'IA, Amical en ligne,
   règles, historique, paramètres. Intégrée au site dans une iframe (pont : window.parent.sakuArenaBridge). */
(function () {
  'use strict';
  /* $v : texte dans la langue du joueur ; $t : texte neutre rangé dans la partie (voir i18n.js). */
  var $v = window.ArenaI18n.text, $t = window.ArenaI18n.token, $r = window.ArenaI18n.resolve, LOC = window.ArenaI18n.locale;
  var A = window.Arena, AI = window.ArenaAI, APPLY = window.ArenaApply.apply;
  var RARITY_FR = A.RARITY_FR;
  var FAM = A.FAMILIES;

  /* Couleurs des familles (badges, boutons, effets). */
  var FAMC = {
    tireur: '#d9a441', electricite: '#e3b81a', feu: '#ff6a2b', glace: '#38b6f0', lame: '#8b9bc4', rempart: '#c2873a',
    vitesse: '#22c7b4', soigneur: '#3fc77f', stratege: '#8e7cf0', poison: '#6fbf2c', invocateur: '#b07cf5',
    regeneration: '#e0507f', assassin: '#c8364f', psychique: '#c060ff', explosifs: '#ff8a1f', copie: '#ee6fc6', vol: '#5f9dff',
    vampire: '#c0284f', force: '#e2574c', eveil: '#ffb020', zone: '#ff7ab6', protection: '#7fd3ff', pression: '#b5651d',
    temps: '#2ec4d6', sceau: '#9aa3b8', malediction: '#b388ff', seisme: '#b08a5a'
  };
  var ST_ICON = { para: 'ϟ', burn: '♨', freeze: '❄', venom: '☣', venom2: '☣²', prison: '◆', prison2: '◆', taunt: '⛨', seal: '⊘', mark: '◎', counter: '⚔' };
  var ST_TXT = {
    para: $v('Paralysie : ne peut pas attaquer à son prochain tour.'),
    burn: $v('Brûlure : perd des PV à la fin de chacun de ses tours ; ni déplacement ni remplacement.'),
    freeze: $v('Gel : ATK réduite jusqu’à la fin de son prochain tour.'),
    venom: $v('Venin : perd un % de ses PV max à chaque tour (doublé ou triplé) ; soins bloqués.'),
    venom2: $v('Venin ×2 : deux poisons cumulés ; soins bloqués.'),
    prison: $v('Entrave : ne peut pas attaquer (cachée : ne peut pas être retournée).'),
    prison2: $v('Entrave : ni attaque, ni capacité, ni déplacement.'),
    taunt: $v('Dur à cuire : subira la prochaine attaque adverse, dégâts réduits.'),
    mark: $v('Point faible : subit plus de dégâts de toutes les sources.'),
    counter: $v('Contre-attaque : dégâts réduits et riposte à chaque coup direct reçu.'),
    seal: $v('Annulation : pas de capacité active et passive suspendue.')
  };

  /* Pool : tableaux compacts -> objets. */
  function thumbUrl(u) { u = String(u || ''); return u.indexOf('/character/large/') >= 0 ? u.replace('/character/large/', '/character/medium/') : u; }
  var POOL = (window.ARENA_CARDS || []).map(function (a) {
    return { name: a[0], series: a[1], rarity: a[2], profil: a[3], pv: a[4], atk: a[5], characterRank: a[6], image: a[7], thumb: thumbUrl(a[7]) };
  });
  POOL.forEach(function (d, i) { Object.defineProperty(d, '__i', { value: i, enumerable: false }); });
  window.__FUSION_IMG__ = 'fusion.webp';
  function fusionImg(c) { return c && c.fusion ? (c.fusion === 'soul' ? 'fusion-soul.webp' : window.__FUSION_IMG__) : null; }
  /* Siège du joueur local : 0 (hôte / Duel) ou 1 (invité en Amical). */
  var ME = 0, OP = 1;
  function setSeat(s) { ME = s; OP = 1 - s; }

  var UI = {
    screen: 'menu', st: null, setupSel: [], setupSent: false, match: null, net: null, editing: 0, who: undefined, colMode: null, joinCode: '', sel: null, mode: 'idle', pending: null,
    busy: false, anim: false, endShown: false, search: '', rarity: 'all', series: 'all', famf: 'all',
    limit: 60, inspect: null, fxOn: true, store: null, fmt: 'classic'
  };
  /* Modes de jeu : Classique (deck 20, 5 cases), Rapide (deck 14, 4 cases), et en 2v2 chaque joueur apporte la moitié
     du deck de son équipe : 10 cartes (2v2) ou 7 (2v2 Rapide). Chaque mode a ses 3 decks. */
  var FMT = { classic: { n: 20, cols: 5, nom: $v('Classique'), base: 'classic', mm: 'duel' }, quick: { n: 14, cols: 4, nom: $v('Rapide'), base: 'quick', mm: 'duelq' },
    team: { n: 10, cols: 5, nom: '2v2', base: 'classic', mm: 'team', team: true }, teamq: { n: 7, cols: 4, nom: $v('2v2 Rapide'), base: 'quick', mm: 'teamq', team: true } };
  var MM_FMT = { duel: 'classic', duelq: 'quick', team: 'team', teamq: 'teamq' };
  function isTeamFmt(f) { return !!(FMT[f] && FMT[f].team); }
  function fmt() { return FMT[UI.fmt] ? UI.fmt : 'classic'; }
  function NEED() { return FMT[fmt()].n; }
  Object.defineProperty(UI, 'decks', { get: function () { return UI.store ? UI.store[fmt()] : null; }, set: function () {}, configurable: true });

  var RARITY_ORDER = ['special', 'mythic', 'legendary', 'epic', 'rare', 'uncommon'];
  var SERIES = Array.from(new Set(POOL.map(function (d) { return d.series; }))).sort(function (a, b) { return a.localeCompare(b, 'fr'); });
  var FAM_KEYS = Object.keys(FAM);

  /* ---------- utilitaires ---------- */
  function esc(s) { return $r(deckLabel(s == null ? '' : s)).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  /* Noms de deck par défaut (« Rapide 1 ») : enregistrés en français, affichés dans la langue du joueur. */
  function deckLabel(s) { s = String(s); var m = /^(?:(D)eck|(R)apide|2v2 R\.) (\d)$/.exec(s); return m ? (m[1] ? $v('Deck ') : m[2] ? $v('Rapide ') : '2v2 R. ') + m[3] : s; }
  function ord(n) { var l = window.ArenaI18n.lang(); return l === 'fr' ? n + (n === 1 ? 'er' : 'e') : l === 'es' ? n + '.º' : n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); }
  function toast(msg, isErr) {
    var old = document.querySelector('.toast'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'toast' + (isErr ? ' err' : ''); t.textContent = msg;
    document.body.appendChild(t); clearTimeout(toast._t); toast._t = setTimeout(function () { t.remove(); }, 2600);
  }
  function normName(n) { return String(n || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
  function famStyle(f) { return f ? ' style="--famc:' + FAMC[f] + '"' : ''; }

  /* ---------- carte ---------- */
  /* ---------- carte Arena ----------
     Inspirée du cadre Sakugame (coins coupés, liseré de rareté, plaque de nom), mais pensée pour le combat :
     jauge de PV sous l'image, étiquettes PV / ATK intégrées au cadre, repère de capacité, statuts lisibles. */
  var RGEM = { uncommon: 'U', rare: 'R', epic: $v('É'), legendary: 'L', mythic: 'M', special: 'S' };
  var ICO_PV = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 14.2 2.6 9.1A3.4 3.4 0 0 1 8 4.6a3.4 3.4 0 0 1 5.4 4.5z" fill="currentColor"/></svg>';
  var ICO_ATK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13.6 1.6 7.4 7.8l-1.2-.4-.9.9 1.1 1.1-3.1 3.1.8.8 3.1-3.1 1.1 1.1.9-.9-.4-1.2 6.2-6.2V1.6z" fill="currentColor"/></svg>';
  function abilityMark(def) {
    var a = A.abilitiesFor(def).length, p = A.passivesFor(def).length;
    if (!a && !p) return '';
    var t = a && p ? $v('Capacité active et passive') : a ? $v('Capacité active') : $v('Capacité passive');
    return '<span class="amark' + (a ? ' actv' : '') + '" title="' + t + '">' + (a && p ? '✦✦' : a ? '✦' : '◆') + '</span>';
  }
  /* barre de séparation photo / infos des cartes classiques, avec les étoiles de niveau au centre
     (0 = aucune étoile allumée, 1 bronze, 2 argent, 3 or — mêmes couleurs que sur le site) */
  var STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>';
  function sepBar(level) {
    var lv = Math.max(0, Math.min(3, level || 0)), st = '';
    for (var i = 1; i <= 3; i++) st += STAR.replace('<svg ', '<svg class="' + (i <= lv ? 'on' : 'off') + '" ');
    return '<div class="asep"><i></i><span class="astars lv-' + lv + '">' + st + '</span><i></i></div>';
  }
  /* éditions spéciales : Hoshi (cinéma, rouge et or) et The Strongest (noir et or, nuages façon emaki / yōkai) */
  var CLOUD = '<svg viewBox="0 0 140 56" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14 46c-8 0-10-10-3-12 1-9 12-11 17-5 3-12 20-15 27-4 5-9 21-9 25 3 9-5 21 1 19 11 8 0 11 7 6 7"/><path d="M36 40c-6 0-7-8-1-8 4 0 5 5 1 5"/><path d="M64 34c-7-1-7-11 1-11 6 0 7 7 2 8-3 0-4-3-1-4"/><path d="M94 40c-5 0-6-7 0-7 4 0 4 5 0 4"/><path d="M2 52h96c10 0 14-4 14-8 0-5-6-6-8-3-2 2 0 5 3 4"/><path d="M112 52h24"/></svg>';
  var EDITIONS = {
    hoshi: { let: '星', tag: 'HOSHI', deco: '<i class="aed"><b class="reel"></b></i>' },
    strongest: { let: '強', tag: 'STRONGEST', deco: '<i class="aed"><b class="kumo k1">' + CLOUD + '</b><b class="kumo k2">' + CLOUD + '</b><b class="kumo k3">' + CLOUD + '</b></i>' }
  };
  function cardFace(def, opts) {
    opts = opts || {};
    if (window.sakuCardV2 && !opts.classic) return cardFaceV2(def, opts);
    var cls = ['card', 'acard', 'r-' + def.rarity];
    if (opts.classic) cls.push('classic');
    if (opts.classic && opts.mini) cls.push('mini');
    var ed = opts.classic && EDITIONS[opts.edition] ? opts.edition : '';
    if (ed) cls.push('ed', 'ed-' + ed);
    ['selected', 'targetable', 'selectable', 'dim', 'locked', 'attacked', 'peek', 'big'].forEach(function (k) { if (opts[k]) cls.push(k); });
    if (opts.ally) cls.push('ally');
    if (opts.cls) Array.prototype.push.apply(cls, opts.cls);
    var pv = opts.pv != null ? opts.pv : def.pv, atk = opts.atk != null ? opts.atk : def.atk;
    var maxPv = Math.max(1, opts.maxPv || Math.max(def.pv, pv));
    var pct = Math.max(0, Math.min(100, Math.round(pv / maxPv * 100)));
    var src = opts.thumb || def.thumb;
    var art = src ? '<img src="' + esc(src) + '" alt="" loading="lazy" draggable="false" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'">' : '';
    var status = (opts.status || []).length ? '<div class="status">' + opts.status.map(function (k) {
      return '<span class="st-' + k + '" title="' + esc(ST_TXT[k] || k) + '">' + ST_ICON[k] + '</span>';
    }).join('') + '</div>' : '';
    var atkCls = atk > def.atk ? ' up' : (opts.atkDown ? ' down' : '');
    var techs = A.passivesFor(def).concat(A.abilitiesFor(def)).map(function (x) { return x.nom; }).join(' · ');
    return '<div class="' + cls.join(' ') + '" ' + (opts.attrs || '') + ' title="' + esc((opts.nom || def.name) + ' — ' + def.series + (techs ? ' — ' + techs : '')) + '">' +
      '<div class="afr"><div class="ain">' +
        '<div class="aart"><span class="ainit">' + esc((def.name || '?').charAt(0)) + '</span>' + art + '</div>' +
        (opts.classic ? sepBar(opts.level) : '') +
        (opts.classic ? '' : '<div class="ahp' + (pct <= 30 ? ' low' : pct <= 60 ? ' mid' : '') + '"><i style="width:' + pct + '%"></i></div>') +
        '<div class="aname"><b>' + esc(opts.nom || def.name) + '</b><small>' + esc(def.series) + '</small></div>' +
        (opts.classic && opts.mini ? '' : opts.classic ? '<div class="anum"><span class="ano">#' + esc(opts.number != null ? opts.number : '—') + '</span><span class="alet">' + (ed ? EDITIONS[ed].let : ({ common: 'C', uncommon: 'U', rare: 'R', epic: 'E', legendary: 'L', mythic: 'M', special: 'S' }[def.rarity] || '')) + '</span></div>' :
        '<div class="astats"><span class="spv' + (pv > def.pv ? ' up' : '') + '">' + ICO_PV + '<b>' + pv + '</b></span>' +
          '<span class="satk' + atkCls + '">' + ICO_ATK + '<b>' + atk + '</b></span></div>') +
      (ed ? EDITIONS[ed].deco : '') +
      '</div></div>' +
      '<span class="agem">' + (ed && !opts.mini ? EDITIONS[ed].tag : opts.classic && opts.mini ? (ed ? EDITIONS[ed].let : ({ common: 'C', uncommon: 'U', rare: 'R', epic: 'E', legendary: 'L', mythic: 'M', special: 'S' }[def.rarity] || '')) : opts.classic ? 'SG·' + ({ common: $v('COMMUNE'), uncommon: $v('PEU COMMUNE'), rare: $v('RARE'), epic: $v('ÉPIQUE'), legendary: $v('LÉGENDAIRE'), mythic: $v('MYTHIQUE'), special: $v('SPÉCIALE') }[def.rarity] || '') : (RGEM[def.rarity] || '')) + '</span>' + (opts.classic ? '' : abilityMark(def)) + status + '</div>';
  }
  /* Carte Arena = carte Sakugame (cadre, photo, barre d'étoiles, nom) + plaque de combat PV | ATK | rareté
     à la place de la plaque numéro / rareté, et une jauge de PV au bas de la photo. Les états (sélection,
     cible, statuts, capacité) restent des calques HTML par-dessus. */
  function cardFaceV2(def, opts) {
    var cls = ['card', 'acard', 'av2', 'r-' + def.rarity];
    ['selected', 'targetable', 'selectable', 'dim', 'locked', 'attacked', 'peek', 'big'].forEach(function (k) { if (opts[k]) cls.push(k); });
    if (opts.ally) cls.push('ally');
    if (opts.cls) Array.prototype.push.apply(cls, opts.cls);
    var pv = opts.pv != null ? opts.pv : def.pv, atk = opts.atk != null ? opts.atk : def.atk;
    var maxPv = Math.max(1, opts.maxPv || Math.max(def.pv, pv));
    var battle = opts.pv != null || opts.maxPv != null;
    var nom = opts.nom || def.name;
    var svg = window.sakuCardV2({
      rarity: def.rarity === 'special' || /^(common|uncommon|rare|epic|legendary|mythic)$/.test(def.rarity) ? def.rarity : 'common',
      name: String(nom || '?').toUpperCase(), series: String(def.series || '').toUpperCase(),
      url: opts.thumb || def.thumb || '', initial: String(nom || '?').charAt(0).toUpperCase(),
      level: opts.level || 0, label: nom + ' — ' + def.series, ed: /\/hyoka\//.test(def.image || '') ? 'hyoka' : /\/kizuna\//.test(def.image || '') ? 'kizuna' : undefined,
      arena: { pv: pv, atk: atk, hp: battle ? pv / maxPv : null,
        pvState: pv > def.pv ? 'up' : '', atkState: atk > def.atk ? 'up' : (opts.atkDown ? 'down' : '') }
    });
    var status = (opts.status || []).length ? '<div class="status">' + opts.status.map(function (k) {
      return '<span class="st-' + k + '" title="' + esc(ST_TXT[k] || k) + '">' + ST_ICON[k] + '</span>';
    }).join('') + '</div>' : '';
    var techs = A.passivesFor(def).concat(A.abilitiesFor(def)).map(function (x) { return x.nom; }).join(' · ');
    return '<div class="' + cls.join(' ') + '" ' + (opts.attrs || '') + ' title="' + esc(nom + ' — ' + def.series + (techs ? ' — ' + techs : '')) + '">' +
      svg + abilityMark(def) + status + '</div>';
  }
  var BACK_ART = '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="abk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfe6ff"/><stop offset="1" stop-color="#5a8fd6"/></linearGradient></defs>' +
    '<path d="M50 8 84 22v26c0 21-14 35-34 44C30 83 16 69 16 48V22z" fill="none" stroke="url(#abk)" stroke-width="2.6"/>' +
    '<path d="M50 17 76 28v20c0 16-10 27-26 34-16-7-26-18-26-34V28z" fill="#0c2240" stroke="#9fd8ff55" stroke-width="1"/>' +
    '<g fill="url(#abk)">' + [0, 72, 144, 216, 288].map(function (r) { return '<ellipse cx="50" cy="38" rx="6" ry="10" transform="rotate(' + r + ' 50 49)"/>'; }).join('') + '</g>' +
    '<circle cx="50" cy="49" r="4.2" fill="#0c2240" stroke="#bfe6ff" stroke-width="1.6"/></svg>';
  function cardBack(attrs, label, extra) {
    return '<div class="card acard aback selectable' + (extra || '') + '" ' + (attrs || '') + '>' +
      '<div class="afr"><div class="ain"><div class="abk">' + BACK_ART + '<span class="abkt">ARENA</span></div></div></div>' +
      '<div class="back-label">' + (label || 'Arena') + '</div></div>';
  }

  /* ---------- ciblage ---------- */
  function selAbility() {
    if (!UI.pending || !UI.sel || !UI.sel.uid) return null;
    var ab = null;
    A.abilitiesOf(UI.st, UI.sel.uid).forEach(function (a) { if (a.key === UI.pending.key) ab = a; });
    return ab;
  }
  function currentTargets() {
    var st = UI.st, out = { uids: new Set(), cells: new Set(), kind: null };
    if (!UI.sel || !UI.sel.uid || !st.cards[UI.sel.uid]) return out;
    if (UI.mode === 'attack') { A.legalTargetsForAttack(st, UI.sel.uid).forEach(function (u) { out.uids.add(u); }); out.kind = 'enemy'; return out; }
    if (UI.mode !== 'ability' || !UI.pending) return out;
    var ab = selAbility(); if (!ab) return out;
    var T;
    if (ab.fam) T = A.abilityTargets(st, UI.sel.uid, ab, UI.pending.stage1 || null);
    else if (ab.cible === 'case') T = A.abilityTargets(st, UI.sel.uid, ab);
    else if (ab.cible === 'allie') { T = { kind: 'ally', uids: st.players[ME].terrain.filter(Boolean), cells: [] }; }
    else T = A.abilityTargets(st, UI.sel.uid, ab);
    out.kind = T.kind;
    T.uids.forEach(function (u) { out.uids.add(u); });
    T.cells.forEach(function (c) { out.cells.add(c.owner + ':' + c.slot); });
    return out;
  }

  /* ---------- plateau ---------- */
  function zone(pi, isOpp, T) {
    var st = UI.st, p = st.players[pi];
    var see = A.insight(st, ME);
    var visible = p.terrain.filter(function (u) { return u && st.cards[u].faceUp; }).length;
    var fires = A.fires(st), cells = '';
    for (var s = 0; s < A.colsOf(st); s++) {
      var uid = p.terrain[s], pos = pi + ':' + s;
      var flamed = (st.flames || []).some(function (f) { return f.owner === pi && f.slot === s; });
      var fire = fires.filter(function (f) { return f.owner === pi && f.slot === s; });
      var deco = (flamed ? $v('<div class="flame" title="Amaterasu : 25 dégâts à la fin de chaque tour">🔥</div>') : '') +
        (fire.length ? $v('<div class="fire" title="Mur de flammes"><b>') + fire.reduce(function (a, f) { return a + f.dmg; }, 0) + ' × ' + Math.max.apply(null, fire.map(function (f) { return f.left; })) + '</b></div>' : '');
      var cellT = T.cells.has(pos);
      if (!uid) {
        var refillHere = !isOpp && st.refill && st.refill.owner === ME && st.turnOwner === ME && st.refill.slots[0] === s;
        if (refillHere) { cells += '<div class="slot refill-target" data-pos="' + pos + '"></div>'; continue; }
        var canPlace = !isOpp && st.turnOwner === ME && !st.refill && (UI.mode === 'place' || UI.mode === 'move') && st.actionsLeft > 0;
        var clickable = canPlace || cellT;
        cells += '<div class="slot' + (clickable ? (canPlace ? ' empty-targetable' : ' case-targetable') : '') + '" data-pos="' + pos + '"' +
          (clickable ? ' data-act="cell" data-owner="' + pi + '" data-slot="' + s + '"' : '') + '>' + deco + '</div>';
        continue;
      }
      var c = st.cards[uid], d = A.def(st, c), stt = A.stats(st, c);
      var attrs = 'data-act="card" data-uid="' + uid + '" data-owner="' + pi + '" data-slot="' + s + '"';
      var tg = T.uids.has(uid);
      var slotCls = 'slot filled' + (cellT ? ' case-targetable' : '');
      var cellAttrs = cellT ? ' data-act="cell" data-owner="' + pi + '" data-slot="' + s + '"' : '';
      var setupPick = st.phase === 'setup' && !isOpp;
      if (!c.faceUp && !(isOpp && see.hidden) && !setupPick) {
        cells += '<div class="' + slotCls + '" data-pos="' + pos + '"' + cellAttrs + '>' +
          cardBack(attrs + ' data-hidden="1"', isOpp ? $v('adversaire') : (A.canReveal(st, uid) ? $v('à révéler') : $v('prise dans la glace')), tg ? ' targetable' : '') + deco + '</div>';
        continue;
      }
      var targetable = tg, selectable = false, dim = false, picked = false;
      if (setupPick) {
        picked = UI.setupSel.indexOf(uid) >= 0;
        if (setupDone()) dim = !(UI.setupSel.indexOf(uid) >= 0); else selectable = true;
      } else if (st.phase === 'setup') {
        selectable = false;
      } else if (!isOpp && st.turnOwner === ME && UI.mode === 'place') {
        targetable = c.faceUp; dim = !c.faceUp;
      } else if (!isOpp && st.turnOwner === ME) {
        if (UI.mode === 'attack') dim = true;
        else if (UI.mode === 'move') { if (UI.sel && UI.sel.uid === uid) dim = true; else targetable = c.faceUp; }
        else if (UI.mode === 'ability') dim = !tg;
        else selectable = true;
      }
      if (isOpp) {
        if (UI.mode === 'attack' || UI.mode === 'ability') dim = !tg && !cellT;
        else selectable = true;
      }
      var clone = c.clone ? $v('<div class="clonep" title="Clone : encaisse 50 % des coups, attaque avec sa carte">✦<span> clone</span> ') + Math.max(0, c.clone.pv) + $v('<span> PV · ') + c.clone.atk + ' ATK</span></div>' : '';
      cells += '<div class="' + slotCls + '" data-pos="' + pos + '"' + cellAttrs + '>' + cardFace(d, {
        pv: stt.pv, atk: stt.atk, maxPv: stt.maxPv, nom: A.displayName(st, c),
        thumb: fusionImg(c),
        selected: picked || (UI.sel && UI.sel.uid === uid), targetable: targetable, ally: targetable && !isOpp,
        selectable: selectable, dim: dim, peek: !c.faceUp, cls: picked ? ['setup-picked'] : null,
        locked: c.lockedUntil >= st.turnNo || A.paralysed(st, c), attacked: c.attacked,
        status: c.faceUp ? A.statusList(st, c) : (A.imprisoned(st, c) ? ['prison'] : []),
        atkDown: (c.status && c.status.freeze && c.status.freeze.until >= st.turnNo) || (c.flatAtk < 0),
        attrs: attrs
      }) + clone + deco + '</div>';
    }
    var spy = function (who, title) {
      return '<span class="cnt spy" title="' + title + $v('">prochaine pioche <b>') + esc(A.def(st, st.cards[who.deck[who.deck.length - 1]]).name) + '</b></span>';
    };
    var counters = $v('<div class="counters"><span class="cnt" title="Cartes restantes : terrain, main et pioche"><b>') + A.totalCards(st, pi) + $v('</b> restantes</span>') +
      '<span class="cnt"><b>' + p.hand.length + $v('</b> en main</span><span class="cnt"><b>') + p.deck.length + $v('</b> en pioche</span>') +
      (isOpp ? (see.oppNext && p.deck.length ? spy(p, $v('Stratège Légendaire')) : '') : (see.myNext && p.deck.length ? spy(p, $v('Stratège')) : '')) + '</div>';
    var peekHand = isOpp && see.oppHand ? $v('<div class="peekhand">👁 main adverse : ') + (p.hand.length ? p.hand.map(function (u) { return '<span>' + esc(A.def(st, st.cards[u]).name) + '</span>'; }).join('') : $v('<span>vide</span>')) + '</div>' : '';
    return '<section class="zone ' + (isOpp ? 'opp' : 'me') + '"><div class="zonehead"><div class="zname">' + (isOpp ? esc(p.nom) : $v('Toi')) +
      (isOpp && see.hidden ? $v('<span class="tag">cartes cachées vues (Stratège)</span>') : '') + '</div>' + counters + '</div>' +
      peekHand + '<div class="board">' + cells + '</div></section>';
  }

  function handStrip() {
    var st = UI.st, p = st.players[ME], html = '';
    p.hand.forEach(function (uid, i) {
      var c = st.cards[uid], d = A.def(st, c);
      var canPlace = st.phase !== 'setup' && st.turnOwner === ME && (st.refill ? true : st.actionsLeft > 0 && p.terrain.some(function (u) { return !u || st.cards[u].faceUp; }));
      html += cardFace(d, { selectable: canPlace, selected: UI.mode === 'place' && UI.sel && UI.sel.index === i, dim: !canPlace,
        nom: A.displayName(st, c), thumb: fusionImg(c), attrs: 'data-act="hand" data-i="' + i + '"' });
    });
    // Les cases vides de la main servent de bouton Piocher (1 coup) quand c'est possible.
    var canDraw = st.phase !== 'setup' && !st.over && !st.refill && st.turnOwner === ME && st.actionsLeft > 0 && p.deck.length > 0 && !UI.busy && !UI.anim && (!isOnline() || myMove());
    for (var k = p.hand.length; k < 3; k++) html += canDraw
      ? $v('<button class="slot-empty drawslot" data-act="draw" title="Piocher une carte (1 coup)" aria-label="Piocher une carte, 1 coup">') + icon('draw') + $v('<b>Piocher</b><small>') + p.deck.length + $v(' en pioche</small></button>')
      : $v('<div class="slot-empty">main</div>');
    return $v('<div class="handwrap"><div class="zonehead"><div class="zname">Ta main <span class="tag">poser = 1 coup</span></div></div><div class="hand">') + html + '</div></div>';
  }

  /* Dernier événement du journal (hors annonces de tour). */
  function lastEvent() {
    var L = UI.st.log;
    for (var i = L.length - 1; i >= 0; i--) if (L[i].type !== 'turn') return L[i].text;
    return '';
  }
  /* Bandeau central : où en est la partie et ce qu'il faut faire maintenant. */
  function gameStrip() {
    var st = UI.st, cls = 'strip', t = '', x = '';
    var mine = st.turnOwner === ME;
    if (st.over) { cls += ' over'; t = st.over.winner === ME ? $v('Victoire') : $v('Défaite'); x = esc(st.over.reason || $v('Partie terminée.')); }
    else if (st.phase === 'setup') {
      cls += ' todo'; t = $v('Mise en place');
      x = setupDone() ? $v('Cartes choisies. En attente de ') + esc(st.players[OP].nom) + '…' : $v('Touche 2 cartes de ton terrain à retourner face visible (') + UI.setupSel.length + '/2).';
    } else if (!mine) { cls += ' opp'; t = $v('Tour de ') + esc(st.players[OP].nom); x = st.refill ? $v('Remplissage des cases vides…') : $v('Coup en cours…'); }
    else if (!teamMayAct()) { cls += ' opp'; t = $v('Coup de ') + esc(mateName()); x = $v('Ton équipe joue : ') + esc(mateName()) + $v(' choisit ce coup, tu joues le suivant.'); }
    else if (st.refill) {
      cls += ' todo'; t = $v('Case vide à remplir');
      x = $v('Touche une carte de ta main pour la poser face cachée, ou prends la carte du dessus de ta pioche. Gratuit.') + (st.refill.slots.length > 1 ? $v(' Encore ') + (st.refill.slots.length - 1) + $v(' après.') : '');
    } else if (UI.mode === 'attack') { cls += ' todo'; t = $v('Attaque'); x = $v('Touche la cible en surbrillance rouge.'); }
    else if (UI.mode === 'move') { cls += ' todo'; t = $v('Déplacement'); x = $v('Touche une de tes cartes visibles pour échanger, ou une case vide.'); }
    else if (UI.mode === 'place') { cls += ' todo'; t = $v('Poser une carte'); x = $v('Touche une case vide, ou une de tes cartes visibles pour la remplacer (elle part au fond de ta pioche).'); }
    else if (UI.mode === 'ability' && UI.pending) {
      var T = currentTargets();
      var quoi = T.kind === 'any' ? $v('une carte visible à copier') : T.kind === 'cell' ? $v('une case adverse') : (T.kind === 'ally' ? (UI.pending.cible === 'allie-puis-ennemi' ? $v('une alliée qui a déjà attaqué') : $v('une alliée')) : (UI.pending.stage1 ? $v('la cible de son attaque') : $v('une cible ennemie')));
      cls += ' todo'; t = esc(UI.pending.nom); x = $v('Choisis ') + quoi + (T.uids.size + T.cells.size ? $v(' en surbrillance.') : $v(' (aucune cible possible).'));
    } else if (UI.sel && UI.sel.uid && st.cards[UI.sel.uid] && st.cards[UI.sel.uid].owner === ME) {
      var sc = st.cards[UI.sel.uid];
      t = esc(A.displayName(st, sc)); x = sc.faceUp ? $v('Choisis une action : attaquer, capacité ou déplacer.') : $v('Carte face cachée : la révéler coûte 1 coup.');
    } else {
      t = $v('À toi de jouer');
      x = $v('Touche une carte de ton terrain pour agir, ou une carte de ta main pour la poser. ') + st.actionsLeft + $v(' coup') + (st.actionsLeft > 1 ? 's' : '') + (st.actionsLeft > 1 ? $v(' restants') : $v(' restant')) + '.';
    }
    var last = lastEvent();
    return '<div class="' + cls + '"><div class="prompt"><b>' + t + '</b><span>' + x + '</span></div>' +
      (last ? $v('<button class="lastev" data-act="journal" title="Ouvrir le journal">') + esc(last) + '</button>' : '') + '</div>';
  }
  /* Résumé de la carte regardée (téléphone : l'inspecteur n'est pas affiché). */
  function selInfo() {
    var st = UI.st, u = UI.inspect, c = u && st.cards[u];
    if (!c || (!c.faceUp && c.owner !== ME && !A.insight(st, ME).hidden)) return '';
    var s = A.stats(st, c);
    return '<button class="selinfo" data-act="sheet" data-uid="' + u + $v('" title="Voir la fiche"><b>') + esc(A.displayName(st, c)) + '</b><span class="pv">' + s.pv + '</span><span class="atk">' + s.atk + $v('</span><i>Fiche</i></button>');
  }

  function actionBar() {
    var st = UI.st, info = selInfo();
    if (st.over) return '<div class="actionbar">' + (isOnline() && UI.net && UI.net.room && UI.net.room.arena && UI.net.room.arena.mm ? $v('<button class="act go" data-act="mmagain">Rejouer</button>') : isOnline() ? $v('<button class="act go" data-act="go" data-s="friendly">Salon</button>') : $v('<button class="act go" data-act="again">Rejouer</button>')) + $v('<button class="act" data-act="go" data-s="menu">Menu Arena</button></div>');
    if (st.phase === 'setup') {
      if (setupDone()) return '<div class="actionbar">' + info + '</div>';
      var n = UI.setupSel.length;
      return '<div class="actionbar">' + info + '<button class="act go end" data-act="setupok"' + (n === 2 ? '' : ' disabled') + $v('>Retourner ces cartes (') + n + '/2)</button></div>';
    }
    var fiche = UI.inspect && st.cards[UI.inspect] ? '<button class="act fiche" data-act="sheet" data-uid="' + UI.inspect + $v('">Fiche</button>') : '';
    if (st.turnOwner !== ME) return '<div class="actionbar">' + info + fiche + '</div>';
    if (!teamMayAct()) return '<div class="actionbar">' + info + fiche + '</div>';
    if (st.refill) {
      var pp = st.players[ME];
      return '<div class="actionbar">' + info + '<button class="act go end" data-act="refilldeck"' + (pp.deck.length ? '' : ' disabled') + $v('>Prendre dans la pioche (') + pp.deck.length + ')</button></div>';
    }
    var btn = [], sel = UI.sel && UI.sel.uid ? st.cards[UI.sel.uid] : null;
    if (UI.mode === 'attack' || UI.mode === 'move' || UI.mode === 'place' || (UI.mode === 'ability' && UI.pending)) {
      btn.push($v('<button class="act" data-act="cancel">Annuler</button>'));
    } else if (sel && sel.owner === ME) {
      if (!sel.faceUp) {
        btn.push('<button class="act go" data-act="reveal"' + (st.actionsLeft > 0 && A.canReveal(st, sel.uid) ? '' : ' disabled') + $v('>Révéler <b>1 coup</b></button>'));
      } else {
        var canAct = A.canAct(st, sel.uid) && st.actionsLeft > 0, targets = A.legalTargetsForAttack(st, sel.uid);
        btn.push('<button class="act atk" data-act="toattack"' + (canAct && targets.length ? '' : ' disabled') + $v('>Attaquer') + (targets.length ? ' <b>' + targets.length + $v(' cible') + (targets.length > 1 ? 's' : '') + '</b>' : '') + '</button>');
        A.abilitiesOf(st, sel.uid).forEach(function (ab) {
          if (ab.key === 'janedoe') return;
          var used = sel.usedAbil[ab.key] || 0, blk = A.abilityBlocked(st, sel.uid, ab.key), free = ab.key === 'mimetisme', dis = (used >= ab.uses) || !!blk || (st.actionsLeft <= 0 && !free) || (ab.key === 'clonage' && sel.clone) || (A.imprisoned(st, sel) && sel.prison.full) || A.sealed(st, sel) ||
            ((ab.key === 'combo' || ab.key === 'fureur') && !(canAct && targets.length));
          btn.push('<button class="act' + (ab.fam ? ' ab' : '') + '"' + famStyle(ab.fam) + ' data-act="ability" data-key="' + ab.key + '"' + (dis ? ' disabled' : '') + ' title="' + esc(blk || ab.desc) + '">' +
            esc(ab.nom) + ' <b>' + (free ? '∞' : (ab.uses - used) + '/' + ab.uses) + '</b>' + (ab.copied ? $v('<i class="ctrlleft">copiée de ') + esc(ab.copied) + '</i>' : '') + (free ? $v('<i class="ctrlleft">sans coup</i>') : '') + (ab.key === 'controle' ? '<i class="ctrlleft">' + A.ctrlLeft(st, sel.owner) + '/' + A.CTRL_MAX + ' manip.</i>' : '') + '</button>');
        });
        btn.push('<button class="act" data-act="tomove"' + (st.actionsLeft > 0 && A.canMove(st, sel.uid) ? '' : ' disabled') + $v('>Déplacer</button>'));
      }
      btn.push($v('<button class="act ghost" data-act="deselect" title="Désélectionner" aria-label="Désélectionner">✕</button>'));
    } else {
      btn.push('<button class="act" data-act="draw"' + (st.players[ME].deck.length && st.actionsLeft ? '' : ' disabled') + $v('>Piocher <b>1 coup</b></button>'));
    }
    return '<div class="actionbar">' + info + '<div class="acts">' + btn.join('') + fiche + '</div></div>';
  }

  function inspector() {
    var st = UI.st;
    if (!UI.inspect || !st.cards[UI.inspect]) {
      return $v('<aside class="inspector"><h3>Détails</h3><p class="sub" style="margin-top:8px">Touchez une carte du plateau ou de la main pour voir ses stats, ses capacités et ses statuts. Appui long (ou clic droit) sur n’importe quelle carte : sa fiche complète.</p>') +
        $v('<p class="sub" style="margin-top:14px"><b style="color:#fff">Statuts</b><br>') + Object.keys(ST_TXT).filter(function (k) { return k !== 'venom2' && k !== 'prison2'; }).map(function (k) { return ST_ICON[k] + ' ' + esc(ST_TXT[k]); }).join('<br>') + '</p></aside>';
    }
    var c = st.cards[UI.inspect], d = A.def(st, c), s = A.stats(st, c);
    var see = A.insight(st, ME);
    if (!c.faceUp && c.owner !== ME && !see.hidden) {
      return $v('<aside class="inspector"><span class="tag" style="color:var(--muted)">Adversaire</span><h3 style="margin-top:10px">Carte face cachée</h3>') +
        $v('<p class="sub">Son identité, ses stats et ses capacités restent inconnues tant qu’elle n’a pas été révélée.</p></aside>');
    }
    var nom = A.displayName(st, c), thumb = fusionImg(c);
    var pct = Math.max(0, Math.min(100, Math.round(s.pv / s.maxPv * 100)));
    var f = A.familyOfDef(d), abs = A.abilitiesOf(st, c.uid), pass = A.passivesFor(d), blocks = '';
    if (pass.length) blocks += $v('<div class="psec">Passives</div>') + pass.map(function (p) {
      return '<div class="abil passive"><div class="t"><span>' + esc(p.nom) + '</span><em>' + (p.eff ? esc(p.eff) + ' · ' : '') + $v('passif') + (A.sealed(st, c) && p.eff ? $v(' · suspendu') : '') + '</em></div><div class="d">' + esc(p.desc) + '</div></div>';
    }).join('');
    if (abs.length) blocks += $v('<div class="psec">Actives</div>') + abs.map(function (ab) {
      var used = c.usedAbil[ab.key] || 0;
      return '<div class="abil"><div class="t"><span>' + esc(ab.nom) + '</span><em>' + (ab.eff ? esc(ab.eff) + ' · ' : '') + (ab.uses >= 99 ? $v('illimitée, sans coup') : (ab.uses - used) + '/' + ab.uses + $v(' restante(s)')) + (ab.copied ? $v(' · copiée de ') + esc(ab.copied) : '') + '</em></div><div class="d">' + esc(ab.desc) + '</div></div>';
    }).join('');
    if (!abs.length && !pass.length) blocks = $v('<p class="sub">Aucune capacité (Rare et Uncommon).</p>');
    var sts = A.statusList(st, c);
    if (sts.length || c.clone) {
      blocks += $v('<div class="psec">En jeu</div>') + sts.map(function (k) { return '<div class="abil statusx"><div class="t"><span>' + ST_ICON[k] + ' ' + esc(ST_TXT[k].split($v(' : '))[0]) + '</span></div><div class="d">' + esc(ST_TXT[k].split($v(' : '))[1] || '') + '</div></div>'; }).join('') +
        (c.clone ? $v('<div class="abil passive"><div class="t"><span>✦ Clone</span><em>') + Math.max(0, c.clone.pv) + '/' + c.clone.maxPv + $v(' PV · ') + c.clone.atk + $v(' ATK</em></div><div class="d">Encaisse 50 % des coups reçus et attaque avec sa carte.</div></div>') : '');
    }
    return '<aside class="inspector"><div class="preview">' + cardFace(d, { nom: nom, pv: s.pv, atk: s.atk, maxPv: s.maxPv, thumb: thumb, cls: ['static'], big: true, status: sts }) + '</div>' +
      '<span class="tag" style="color:var(--' + d.rarity + ')">' + RARITY_FR[d.rarity] + '</span>' +
      '<h3>' + esc(nom) + '</h3><div class="s">' + esc(d.series) + $v(' · profil ') + esc(profilFr(d.profil)) + (c.faceUp ? '' : $v(' · face cachée')) + '</div>' +
      $v('<div class="statline"><div><span>PV</span><b>') + s.pv + ' / ' + s.maxPv + '</b></div><div><span>ATK</span><b>' + s.atk + '</b></div></div>' +
      '<div class="pvbar"><i style="width:' + pct + '%"></i></div>' +
      $v('<p class="sub" style="margin:10px 0 0">Base ') + d.pv + $v(' PV / ') + d.atk + ' ATK' + (c.bonus ? ' · <span style="color:var(--pv)">+' + c.bonus + $v(' bonus d’animé</span>') : '') +
      (c.atkBoost ? ' · <span style="color:var(--sky)">+' + Math.round(c.atkBoost * 100) + $v(' % ATK (Incisif)</span>') : '') +
      (c.awaken ? ' · <span style="color:#ffb020">+' + Math.round(c.awaken * 100) + $v(' % ATK et PV (Éveil)</span>') : '') + '</p>' + blocks +
      (c.attacked ? $v('<p class="sub" style="color:#ffc9a8;margin-top:10px">A déjà attaqué ce tour.</p>') : '') + '</aside>';
  }

  /* ---------- fiche d'une carte : lire ses stats et ses capacités ----------
     Bouton ⓘ (deck), bouton « Fiche » (partie), appui long ou clic droit sur n'importe quelle carte. */
  var PROFIL_FR = { equilibre: $v('équilibré'), resistant: $v('résistant'), regeneration: $v('régénération') };
  function profilFr(p) { return PROFIL_FR[p] || p || '—'; }
  function sheetBlocks(d) {
    var pass = A.passivesFor(d), abs = A.abilitiesFor(d), out = '';
    if (pass.length) out += '<div class="psec">' + (pass.length > 1 ? $v('Passives') : $v('Passive')) + '</div>' + pass.map(function (p) {
      return '<div class="abil passive"><div class="t"><span>' + esc(p.nom) + '</span><em>' + (p.eff ? esc(p.eff) + ' · ' : '') + $v('passif</em></div><div class="d">') + esc(p.desc) + '</div></div>';
    }).join('');
    if (abs.length) out += '<div class="psec">' + (abs.length > 1 ? $v('Actives') : $v('Active')) + '</div>' + abs.map(function (ab) {
      return '<div class="abil"><div class="t"><span>' + esc(ab.nom) + '</span><em>' + (ab.eff ? esc(ab.eff) + ' · ' : '') + ab.uses + $v(' utilisation') + (ab.uses > 1 ? 's' : '') + $v(' par partie</em></div><div class="d">') + esc(ab.desc) + '</div></div>';
    }).join('');
    return out || $v('<p class="sub">Aucune capacité : les cartes Rare et Uncommon n’en ont pas.</p>');
  }
  function sheetDef(d) {
    return '<aside class="inspector sheet"><div class="preview">' + cardFace(d, { cls: ['static'], big: true }) + '</div>' +
      '<span class="tag" style="color:var(--' + d.rarity + ')">' + RARITY_FR[d.rarity] + '</span>' +
      '<h3>' + esc(d.name) + '</h3><div class="s">' + esc(d.series) + $v(' · profil ') + esc(profilFr(d.profil)) + '</div>' +
      $v('<div class="statline"><div><span>PV</span><b>') + d.pv + '</b></div><div><span>ATK</span><b>' + d.atk + '</b></div></div>' +
      sheetBlocks(d) + '</aside>';
  }
  function openSheet(html) {
    removeModal('sheetmodal');
    var m = document.createElement('div'); m.className = 'modal'; m.id = 'sheetmodal';
    m.innerHTML = $v('<div class="box sheetbox" role="dialog" aria-label="Fiche de la carte">') + html +
      $v('<div class="sheetbtns"><button class="ghostbtn" data-act="closesheet">Fermer</button></div></div>');
    document.body.appendChild(m);
    var b = m.querySelector('[data-act="closesheet"]'); if (b) b.focus({ preventScroll: true });
  }
  function sheetForPool(i) { if (POOL[i]) openSheet(sheetDef(POOL[i])); }
  function sheetForUid(uid) {
    var st = UI.st; if (!st || !st.cards[uid]) return;
    var keep = UI.inspect; UI.inspect = uid;
    var h = inspector(); UI.inspect = keep;
    openSheet(h.replace('<aside class="inspector"', '<aside class="inspector sheet"'));
  }
  /* Carte visée par un appui long / clic droit : [data-act=card|hand|pick|deckinfo]. */
  function sheetFromEl(el) {
    var act = el.dataset.act;
    if (act === 'pick' || act === 'sheet' && el.dataset.i != null) { sheetForPool(parseInt(el.dataset.i, 10)); return true; }
    if (act === 'deckrow') { sheetForPool(parseInt(el.dataset.p, 10)); return true; }
    if (!UI.st) return false;
    if (act === 'card' && el.dataset.uid) { sheetForUid(parseInt(el.dataset.uid, 10)); return true; }
    if (act === 'hand') { var u = UI.st.players[ME] && UI.st.players[ME].hand[parseInt(el.dataset.i, 10)]; if (u) { sheetForUid(u); return true; } }
    return false;
  }
  var SHEET_SEL = '[data-act="card"][data-uid],[data-act="hand"],[data-act="pick"],[data-act="deckrow"]';
  var LP = { t: null, x: 0, y: 0, fired: false };
  document.addEventListener('pointerdown', function (e) {
    LP.fired = false; clearTimeout(LP.t);
    if (e.pointerType === 'mouse') return;   // à la souris : clic droit ou bouton ⓘ
    var el = e.target.closest && e.target.closest(SHEET_SEL);
    if (!el || e.target.closest('button')) return;
    LP.x = e.clientX; LP.y = e.clientY;
    LP.t = setTimeout(function () {
      if (sheetFromEl(el)) { LP.fired = true; try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) {} }
    }, 450);
  });
  document.addEventListener('pointermove', function (e) { if (LP.t && Math.abs(e.clientX - LP.x) + Math.abs(e.clientY - LP.y) > 12) { clearTimeout(LP.t); LP.t = null; } });
  ['pointerup', 'pointercancel'].forEach(function (ev) { document.addEventListener(ev, function () { clearTimeout(LP.t); LP.t = null; }); });
  /* Après un appui long, le relâchement ne doit pas aussi choisir ou jouer la carte. */
  document.addEventListener('click', function (e) { if (LP.fired) { LP.fired = false; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('click', function (e) { if (e.target && e.target.id === 'sheetmodal') removeModal('sheetmodal'); });
  document.addEventListener('contextmenu', function (e) {
    var el = e.target.closest && e.target.closest(SHEET_SEL);
    if (!el) return;
    e.preventDefault();
    clearTimeout(LP.t); LP.t = null;
    var touch = e.pointerType === 'touch' || e.pointerType === 'pen';
    if (!document.getElementById('sheetmodal') && sheetFromEl(el) && touch) LP.fired = true;
  });

  function pipsHtml(n) {
    var out = '';
    for (var i = 0; i < Math.max(2, n); i++) out += '<span class="pip' + (n > i ? ' on' : '') + (i >= 2 ? ' extra' : '') + '"></span>';
    return out;
  }
  function logPanel() {
    var items = UI.st.log.slice(-30).map(function (l) { return '<div class="l-' + l.type + ' entry">' + esc(l.text) + '</div>'; }).join('');
    return $v('<aside class="logbox small" id="log"><div class="lt">Journal</div>') + (items || $v('<div class="sub">Aucun événement.</div>')) + '</aside>' + chatPanel();
  }
  /* Chat des parties en ligne (classé, 2v2, Amical) : messages du salon, 200 caractères au plus. */
  function chatMsgs() {
    var c = UI.net && UI.net.room && UI.net.room.chat; if (!c || typeof c !== 'object') return [];
    return Object.keys(c).map(function (k) { var m = c[k]; return m && { pid: m.senderId || m.pid, name: m.senderName || m.name, text: m.text, at: m.at || m.ts || m.time || 0 }; }).filter(function (m) { return m && m.text; })
      .sort(function (a, b) { return (a.at || 0) - (b.at || 0); }).slice(-40);
  }
  function chatPanel() {
    if (!isOnline() || !UI.net) return '';
    var my = UI.net.pid, list = chatMsgs().map(function (m) {
      return '<div class="cmsg' + (m.pid === my ? ' me' : '') + '"><b>' + esc(m.pid === my ? $v('Toi') : (m.name || $v('Joueur'))) + '</b><span>' + esc(m.text) + '</span></div>'; }).join('');
    return '<aside class="chatbox"><div class="lt">Chat</div><div class="clist">' + (list || $v('<div class="sub">Dis bonjour à ton adversaire.</div>')) + '</div>' +
      $v('<form class="cform" data-chat="1"><input class="chatin" maxlength="200" autocomplete="off" placeholder="Écris un message…" aria-label="Message"><button class="primary" type="submit" aria-label="Envoyer">') + icon('send') + '</button></form></aside>';
  }
  /* Téléphone : le chat s'ouvre au-dessus de la main ; un compteur signale les messages non lus. */
  function chatBtn() {
    var msgs = chatMsgs(), my = UI.net && UI.net.pid, unread = UI.chatOpen ? 0 : msgs.filter(function (m) { return m.pid !== my && (m.at || 0) > (UI.chatSeen || 0); }).length;
    return '<button class="ghostbtn hb hb-chat' + (UI.chatOpen ? ' on' : '') + '" data-act="chattoggle" title="Chat" aria-label="Chat' + (unread ? ', ' + unread + (unread > 1 ? $v(' nouveaux') : $v(' nouveau')) : '') + '">' + icon('chat') + '<span>Chat</span>' + (unread ? '<i class="cbadge">' + unread + '</i>' : '') + '</button>';
  }
  /* Le chat existe deux fois (colonne de droite et, sur téléphone, au-dessus de la main) : on garde celui qui est affiché. */
  function visChat(sel) { var l = document.querySelectorAll(sel); for (var i = 0; i < l.length; i++) if (l[i].offsetParent !== null) return l[i]; return null; }
  function chatSend(text) {
    var N = UI.net; text = String(text || '').trim().slice(0, 200); if (!N || !text) return;
    var m = me(), key = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    // Format imposé par les règles Firebase des salons : senderId, senderName (30 caractères max), text (250 max).
    N.ref.child('chat/' + key).set({ senderId: N.pid, senderName: String(m.name || $v('Joueur')).slice(0, 30), text: text, at: Date.now() }).catch(function () { toast($v('Message non envoyé.'), true); });
  }
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f || !f.dataset || !f.dataset.chat) return;
    e.preventDefault(); var inp = f.querySelector('input'); chatSend(inp.value); inp.value = ''; inp.focus();
  });

  function renderGame() {
    var st = UI.st, T = currentTargets(), mine = st.turnOwner === ME;
    var hb = function (act, ic, label, extra) { return '<button class="ghostbtn hb' + (extra || '') + '" data-act="' + act + '" title="' + label + '" aria-label="' + label + '">' + icon(ic) + '<span>' + label + '</span></button>'; };
    var hud = '<div class="hud"><div class="turnline"><span class="turnbadge' + (mine || st.phase === 'setup' ? '' : ' opp') + '"><i class="dot"></i>' +
        (st.over ? $v('Terminé') : st.phase === 'setup' ? $v('Mise en place') : mine ? $v('À toi') : esc(st.players[OP].nom)) + '</span>' +
        $v('<span class="who">Tour <b>') + Math.ceil(st.turnNo / 2) + '</b></span>' + (st.mode === 'quick' ? $v('<span class="modetag">Rapide</span>') : '') + '</div>' +
      $v('<div class="coups" title="Coups restants ce tour">Coups<div class="pips">') + pipsHtml(st.actionsLeft) + '</div></div>' +
      '<div class="hudbtns">' + (isOnline() ? oppStatus() : '') + hb('journal', 'log', $v('Journal'), ' hb-journal') + (isOnline() ? chatBtn() : '') + hb('rules', 'rules', $v('Règles')) +
        $v('<button class="ghostbtn hb" data-act="go" data-s="menu" title="Menu Arena" aria-label="Menu Arena">') + icon('home') + $v('<span>Menu</span></button>') +
        (st.over ? '' : $v('<button class="ghostbtn hb danger" data-act="forfeit" title="Abandonner" aria-label="Abandonner">') + icon('flag') + $v('<span>Abandonner</span></button>')) + '</div></div>';
    return '<div class="game"><div class="arena' + (st.mode === 'quick' ? ' mquick' : '') + '" id="arena" style="--cols:' + A.colsOf(st) + '">' + hud + zone(OP, true, T) + gameStrip() + zone(ME, false, T) +
      '<div class="dock">' + (UI.chatOpen && isOnline() ? '<div class="dockchat">' + chatPanel() + '</div>' : '') + handStrip() + actionBar() + '</div></div>' +
      '<div class="side">' + inspector() + logPanel() + '</div></div>';
  }

  /* ================================================================== */
  /* Effets visuels                                                      */
  /* ================================================================== */
  var layer = null;
  function fxLayer() { if (!layer || !layer.isConnected) { layer = document.createElement('div'); layer.id = 'fx'; document.body.appendChild(layer); } return layer; }
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function slotEl(pos) { return pos ? document.querySelector('.slot[data-pos="' + pos.owner + ':' + pos.slot + '"]') : null; }
  function cardEl(pos) { var s = slotEl(pos); return s ? s.querySelector('.card') : null; }
  function box(pos) {
    var el = slotEl(pos); if (!el) return null;
    var r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  }
  function add(html, css) { var d = document.createElement('div'); d.innerHTML = html; var el = d.firstChild; if (css) Object.assign(el.style, css); fxLayer().appendChild(el); return el; }
  function kill(el, ms) { setTimeout(function () { if (el && el.parentNode) el.remove(); }, ms); }
  function num(pos, text, cls, dy) {
    var b = box(pos); if (!b) return;
    var el = add('<div class="fx-num ' + (cls || '') + '">' + esc(text) + '</div>', { left: b.cx + 'px', top: (b.y + b.h * 0.35 + (dy || 0)) + 'px' });
    kill(el, 1050);
  }
  function label(pos, text, color) {
    var b = box(pos); if (!b) return;
    var el = add('<div class="fx-label">' + esc(text) + '</div>', { left: b.cx + 'px', top: (b.y + 6) + 'px' });
    el.style.setProperty('--famc', color || '#2b7fd6'); kill(el, 1150);
  }
  function ring(pos, color, size, delay) {
    var b = box(pos); if (!b) return;
    setTimeout(function () {
      var el = add('<div class="fx-ring"></div>', { left: b.cx + 'px', top: b.cy + 'px' });
      el.style.setProperty('--c', color); el.style.setProperty('--s', (size || b.w * 1.6) + 'px'); kill(el, 760);
    }, delay || 0);
  }
  function glow(pos, color) {
    var b = box(pos); if (!b) return;
    var el = add('<div class="fx-glow"></div>', { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
    el.style.setProperty('--c', color); kill(el, 740);
  }
  function flash(pos, color) {
    var b = box(pos); if (!b) return;
    var el = add('<div class="fx-flash"></div>', { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
    el.style.setProperty('--c', color || '#fff'); kill(el, 380);
  }
  function burst(pos, color, n, spread, size) {
    var b = box(pos); if (!b) return;
    for (var i = 0; i < (n || 14); i++) {
      var el = add('<div class="fx-part"></div>', { left: b.cx + 'px', top: b.cy + 'px' });
      el.style.setProperty('--c', color); el.style.setProperty('--s', (size || 4 + Math.random() * 5) + 'px');
      var a = Math.random() * Math.PI * 2, r = (spread || b.w * 0.9) * (0.4 + Math.random() * 0.6);
      el.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * r + 'px), calc(-50% + ' + Math.sin(a) * r + 'px)) scale(.2)', opacity: 0 }],
        { duration: 500 + Math.random() * 350, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'forwards' });
      kill(el, 900);
    }
  }
  function rise(pos, color, n, chars) {
    var b = box(pos); if (!b) return;
    for (var i = 0; i < (n || 8); i++) {
      var el = add('<div class="fx-num" style="font-size:' + (12 + Math.random() * 10) + 'px;text-shadow:0 0 10px ' + color + ';color:' + color + '">' + (chars ? chars[i % chars.length] : '•') + '</div>',
        { left: (b.x + b.w * (0.15 + Math.random() * 0.7)) + 'px', top: (b.y + b.h * (0.55 + Math.random() * 0.35)) + 'px', animationDuration: (700 + Math.random() * 500) + 'ms' });
      kill(el, 1300);
    }
  }
  function svgLayer() {
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'fx-svg'); s.setAttribute('width', innerWidth); s.setAttribute('height', innerHeight);
    fxLayer().appendChild(s); return s;
  }
  function svgEl(svg, tag, attrs) { var e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (var k in attrs) e.setAttribute(k, attrs[k]); svg.appendChild(e); return e; }
  function line(a, b, color, width, dur, dash) {
    var A0 = box(a), B0 = box(b); if (!A0 || !B0) return;
    var s = svgLayer();
    var l = svgEl(s, 'line', { x1: A0.cx, y1: A0.cy, x2: B0.cx, y2: B0.cy, stroke: color, 'stroke-width': width || 3, 'stroke-linecap': 'round', filter: 'drop-shadow(0 0 6px ' + color + ')' });
    if (dash) l.setAttribute('stroke-dasharray', dash);
    var len = Math.hypot(B0.cx - A0.cx, B0.cy - A0.cy);
    if (!dash) { l.setAttribute('stroke-dasharray', len); l.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: (dur || 200) * 0.6, fill: 'forwards' }); }
    s.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: dur || 320, fill: 'forwards' });
    kill(s, (dur || 320) + 30);
  }
  function bolt(points, color, dur) {
    var pts = points.map(box).filter(Boolean); if (pts.length < 2) return;
    var s = svgLayer();
    function jag() {
      var d = '';
      for (var i = 0; i < pts.length - 1; i++) {
        var p = pts[i], q = pts[i + 1], seg = 7;
        if (!i) d += 'M' + p.cx + ' ' + p.cy;
        for (var k = 1; k <= seg; k++) {
          var t = k / seg, x = p.cx + (q.cx - p.cx) * t, y = p.cy + (q.cy - p.cy) * t;
          if (k < seg) { x += (Math.random() - .5) * 26; y += (Math.random() - .5) * 26; }
          d += ' L' + x.toFixed(1) + ' ' + y.toFixed(1);
        }
      }
      return d;
    }
    var p1 = svgEl(s, 'path', { d: jag(), fill: 'none', stroke: color, 'stroke-width': 5, 'stroke-linejoin': 'round', opacity: .55, filter: 'drop-shadow(0 0 10px ' + color + ')' });
    var p2 = svgEl(s, 'path', { d: jag(), fill: 'none', stroke: '#fff', 'stroke-width': 2, 'stroke-linejoin': 'round' });
    var k = 0, iv = setInterval(function () { p1.setAttribute('d', jag()); p2.setAttribute('d', jag()); if (++k > 4) clearInterval(iv); }, 55);
    s.animate([{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }], { duration: dur || 380, fill: 'forwards' });
    kill(s, (dur || 380) + 30);
  }
  function slashAt(pos, color, cross) {
    var b = box(pos); if (!b) return;
    var s = svgLayer();
    var arcs = cross ? [[-1, -1, 1, 1], [1, -1, -1, 1]] : [[-1, -0.7, 1, 0.8]];
    arcs.forEach(function (a, i) {
      var x1 = b.cx + a[0] * b.w * 0.55, y1 = b.cy + a[1] * b.h * 0.4, x2 = b.cx + a[2] * b.w * 0.55, y2 = b.cy + a[3] * b.h * 0.4;
      var mx = (x1 + x2) / 2 + (y2 - y1) * 0.18, my = (y1 + y2) / 2 - (x2 - x1) * 0.18;
      var p = svgEl(s, 'path', { d: 'M' + x1 + ' ' + y1 + ' Q' + mx + ' ' + my + ' ' + x2 + ' ' + y2, fill: 'none', stroke: color, 'stroke-width': 7, 'stroke-linecap': 'round', filter: 'drop-shadow(0 0 10px ' + color + ')' });
      var p2 = svgEl(s, 'path', { d: 'M' + x1 + ' ' + y1 + ' Q' + mx + ' ' + my + ' ' + x2 + ' ' + y2, fill: 'none', stroke: '#fff', 'stroke-width': 2.2, 'stroke-linecap': 'round' });
      [p, p2].forEach(function (e) { var L = 400; e.setAttribute('stroke-dasharray', L); e.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 160, delay: i * 90, fill: 'both', easing: 'ease-out' }); });
    });
    s.animate([{ opacity: 1 }, { opacity: 1, offset: .6 }, { opacity: 0 }], { duration: 480, fill: 'forwards' });
    kill(s, 520);
  }
  /* Projectile d'une case à l'autre ; arc > 0 pour une trajectoire en cloche. */
  function shoot(a, b, color, size, dur, arc, kind) {
    var A0 = box(a), B0 = box(b); if (!A0 || !B0) return Promise.resolve();
    var el;
    if (kind === 'shard') el = add('<div class="fx-part" style="border-radius:2px;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)"></div>', { left: A0.cx + 'px', top: A0.cy + 'px' });
    else if (kind === 'bullet') el = add('<div class="fx-part" style="border-radius:99px"></div>', { left: A0.cx + 'px', top: A0.cy + 'px' });
    else el = add('<div class="fx-orb"></div>', { left: A0.cx + 'px', top: A0.cy + 'px' });
    el.style.setProperty('--c', color); el.style.setProperty('--s', (size || 18) + 'px');
    if (kind === 'bullet') { el.style.width = '22px'; el.style.height = '4px'; el.style.marginLeft = '-11px'; el.style.marginTop = '-2px'; }
    var dx = B0.cx - A0.cx, dy = B0.cy - A0.cy, ang = Math.atan2(dy, dx) * 180 / Math.PI;
    var frames = [];
    for (var i = 0; i <= 10; i++) {
      var t = i / 10, x = dx * t, y = dy * t - (arc || 0) * Math.sin(Math.PI * t);
      frames.push({ transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + ang + 'deg)' + (kind === 'orb-grow' ? ' scale(' + (0.6 + t) + ')' : '') });
    }
    var an = el.animate(frames, { duration: dur || 260, easing: 'linear', fill: 'forwards' });
    /* traînée */
    var trail = setInterval(function () {
      var r = el.getBoundingClientRect();
      var tr = add('<div class="fx-part"></div>', { left: (r.left + r.width / 2) + 'px', top: (r.top + r.height / 2) + 'px' });
      tr.style.setProperty('--c', color); tr.style.setProperty('--s', Math.max(3, (size || 18) * 0.45) + 'px');
      tr.animate([{ opacity: .8, transform: 'translate(-50%,-50%) scale(1)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.2)' }], { duration: 300, fill: 'forwards' });
      kill(tr, 320);
    }, 28);
    return new Promise(function (res) { an.onfinish = function () { clearInterval(trail); el.remove(); res(); }; });
  }
  function lunge(a, b, dist) {
    var el = cardEl(a), A0 = box(a), B0 = box(b); if (!el || !A0 || !B0) return;
    var dx = (B0.cx - A0.cx) * (dist || 0.22), dy = (B0.cy - A0.cy) * (dist || 0.22);
    el.animate([{ transform: 'none' }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1.06)', offset: 0.45 }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.3,.7,.4,1)' });
  }
  function shakeScreen(strong) {
    var el = document.getElementById('arena'); if (!el) return;
    el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake');
    if (strong) el.style.animationDuration = '.5s'; else el.style.animationDuration = '';
    setTimeout(function () { el.classList.remove('shake'); }, 520);
  }
  function cardAnim(pos, cls, ms) { var el = cardEl(pos); if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); setTimeout(function () { el.classList.remove(cls); }, ms || 600); }
  function setBadge(pos, delta) {
    var el = cardEl(pos); if (!el) return;
    var b = el.querySelector('.badge.pv'); if (!b) return;
    var v = parseInt(b.textContent, 10); if (!isNaN(v)) b.textContent = Math.max(0, v + delta);
  }
  function shatter(pos, ghostHtml) {
    var b = box(pos); if (!b || !ghostHtml) return;
    var orig = cardEl(pos); if (orig) orig.style.visibility = 'hidden';
    var n = 3, m = 4;
    for (var i = 0; i < n; i++) for (var j = 0; j < m; j++) {
      var w = b.w / n, h = b.h / m;
      var sh = add('<div class="fx-shard">' + ghostHtml + '</div>', { left: (b.x + i * w) + 'px', top: (b.y + j * h) + 'px', width: w + 'px', height: h + 'px' });
      var inner = sh.firstChild; if (inner) { inner.style.position = 'absolute'; inner.style.width = b.w + 'px'; inner.style.height = b.h + 'px'; inner.style.left = (-i * w) + 'px'; inner.style.top = (-j * h) + 'px'; }
      var ax = (i - 1) * (40 + Math.random() * 60), ay = (j - 1.5) * (30 + Math.random() * 40) + 60;
      sh.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + ax + 'px,' + ay + 'px) rotate(' + ((Math.random() - .5) * 120) + 'deg) scale(.6)', opacity: 0 }],
        { duration: 750 + Math.random() * 300, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards' });
      kill(sh, 1100);
    }
    burst(pos, '#ff6f8f', 18, b.w * 1.1);
  }
  function ghostFly(pos, ghostHtml, color, toY) {
    var b = box(pos); if (!b || !ghostHtml) return;
    var orig = cardEl(pos); if (orig) orig.style.visibility = 'hidden';
    var g = add('<div class="fx-ghost">' + ghostHtml + '</div>', { left: b.x + 'px', top: b.y + 'px', width: b.w + 'px', height: b.h + 'px' });
    g.animate([{ transform: 'none', opacity: 1, filter: 'none' }, { transform: 'translateY(' + (toY || -260) + 'px) rotate(-14deg) scale(.5)', opacity: 0, filter: 'drop-shadow(0 0 24px ' + color + ') brightness(1.6)' }],
      { duration: 800, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' });
    kill(g, 850);
  }
  function crosshair(pos) {
    var b = box(pos); if (!b) return;
    var s = svgLayer(), r = Math.min(b.w, b.h) * 0.32;
    var g = svgEl(s, 'g', { stroke: '#ffd47a', 'stroke-width': 2.5, fill: 'none', filter: 'drop-shadow(0 0 6px #ffd47a)' });
    svgEl(g, 'circle', { cx: b.cx, cy: b.cy, r: r });
    [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (d) { svgEl(g, 'line', { x1: b.cx + d[0] * r * 0.5, y1: b.cy + d[1] * r * 0.5, x2: b.cx + d[0] * r * 1.35, y2: b.cy + d[1] * r * 1.35 }); });
    g.animate([{ transform: 'scale(1.8)', transformOrigin: b.cx + 'px ' + b.cy + 'px', opacity: 0 }, { transform: 'scale(1)', transformOrigin: b.cx + 'px ' + b.cy + 'px', opacity: 1 }], { duration: 220, fill: 'forwards' });
    s.animate([{ opacity: 1 }, { opacity: 1, offset: .75 }, { opacity: 0 }], { duration: 520, fill: 'forwards' });
    kill(s, 560);
  }
  function banner(text, color) {
    if (!UI.fxOn) return;
    var d = document.createElement('div'); d.className = 'fx-banner'; d.innerHTML = '<span>' + esc(text) + '</span>';
    d.firstChild.style.setProperty('--c', color); document.body.appendChild(d); kill(d, 1300);
  }

  var STATUS_FX = { para: [$v('ϟ Paralysie'), '#ffe14d'], burn: [$v('♨ Brûlure'), '#ff8a3d'], freeze: [$v('❄ Gel'), '#8fe3ff'], venom: [$v('☣ Venin'), '#8dff6a'] };

  /* ---------- bruitages (arena-sfx.js) ---------- */
  var SFX_STRIKE = { tireur: 'shot', electricite: 'zap', feu: 'fire', glace: 'ice', lame: 'slash', vitesse: 'whoosh', poison: 'poison', psychique: 'psy', explosifs: 'shot', vol: 'whoosh', clone: 'whoosh', assassin: 'slash' };
  function sfx(name, p, delay) { if (window.ArenaSfx) window.ArenaSfx.play(name, p, delay); }
  function sfxOld(ev) {
    switch (ev.t) {
      case 'cast': case 'wave': case 'tempo': sfx('cast'); break;
      case 'strike': sfx(ev.riposte ? 'slash' : (SFX_STRIKE[ev.fam] || 'whoosh')); break;
      case 'shot': sfx('aim'); sfx('shot', null, 0.26); break;
      case 'chain': sfx('zap'); break;
      case 'venom': sfx('poison'); break;
      case 'slash': sfx('slash', { big: !!ev.exec }); break;
      case 'psy': case 'project': sfx('psy'); break;
      case 'dive': sfx('whoosh'); sfx('slash', null, 0.3); break;
      case 'order': case 'taunt': sfx('horn'); break;
      case 'firewall': sfx('fire'); break;
      case 'boom': sfx('whoosh'); sfx('boom', null, 0.34); break;
      case 'ice': sfx('ice', null, 0.25); break;
      case 'shield': case 'barrier': case 'guard': case 'undying': sfx('shield'); break;
      case 'powerup': sfx('powerup'); break;
      case 'seal': sfx('seal'); break;
      case 'clone': sfx('clone'); break;
      case 'cloneko': sfx('seal'); break;
      case 'cleanse': sfx('cleanse'); break;
      case 'hit': sfx(!ev.n ? 'zero' : (ev.kind === 'effect' ? 'hitSoft' : 'hit'), { n: ev.n }); break;
      case 'clonehit': case 'splash': sfx('hitSoft'); break;
      case 'heal': sfx('heal'); break;
      case 'status': case 'burntick': case 'venomtick': sfx('status'); break;
      case 'dodge': sfx('dodge'); break;
      case 'ambush': sfx('slash'); break;
      case 'drain': sfx('whoosh'); break;
      case 'bullet': sfx('shot'); break;
      case 'mark': sfx('aim'); break;
      case 'ko': sfx('ko'); break;
      case 'reveal': sfx('flip'); break;
    }
  }

  /* Effets joués sur le plateau AVANT le nouveau rendu (l'ancien état reste affiché). */
  function playOld(ev, ghosts) {
    sfxOld(ev);
    var c = ev.fam ? FAMC[ev.fam] : null;
    switch (ev.t) {
      case 'cast': label(ev.at, ev.nom, c || '#2b7fd6'); glow(ev.at, c || '#9fd8ff'); return 260;
      case 'strike': {
        var f = ev.fam;
        if (ev.riposte) { lunge(ev.from, ev.to, 0.18); slashAt(ev.to, '#cfd8ff'); return 220; }
        lunge(ev.from, ev.to);
        if (f === 'tireur') { line(ev.from, ev.to, '#ffd47a', 3, 260); burst(ev.from, '#ffd47a', 6, 26, 4); return 200; }
        if (f === 'electricite') { bolt([ev.from, ev.to], '#ffe14d', 360); return 260; }
        if (f === 'feu') return shoot(ev.from, ev.to, '#ff6a2b', 26, 300, 26).then(function () { burst(ev.to, '#ff8a3d', 16); return 30; });
        if (f === 'glace') return shoot(ev.from, ev.to, '#8fe3ff', 16, 260, 0, 'shard').then(function () { burst(ev.to, '#bfefff', 12); return 30; });
        if (f === 'lame') { slashAt(ev.to, '#e6ecff'); return 240; }
        if (f === 'vitesse') { lunge(ev.from, ev.to, 0.42); slashAt(ev.to, '#7ff7e8', true); return 260; }
        if (f === 'poison') return shoot(ev.from, ev.to, '#8dff6a', 18, 320, 40).then(function () { rise(ev.to, '#8dff6a', 6, ['○', '◦']); return 20; });
        if (f === 'psychique') { ring(ev.to, '#c060ff', null); ring(ev.to, '#e5b8ff', null, 120); return 260; }
        if (f === 'explosifs') return shoot(ev.from, ev.to, '#ff8a1f', 20, 320, 46).then(function () { ring(ev.to, '#ff8a1f', null); burst(ev.to, '#ffd166', 14); return 20; });
        if (f === 'vol') return shoot(ev.from, ev.to, '#9cc4ff', 14, 260, 80).then(function () { slashAt(ev.to, '#9cc4ff'); return 40; });
        if (f === 'clone') return shoot(ev.from, ev.to, '#c9b6f2', 14, 240, 10).then(function () { return 20; });
        if (f === 'assassin') { slashAt(ev.to, '#ff4d6d', true); return 240; }
        return shoot(ev.from, ev.to, '#eaf4ff', 14, 230, 0).then(function () { flash(ev.to, '#fff'); return 20; });
      }
      case 'shot': crosshair(ev.to); return wait(260).then(function () { line(ev.from, ev.to, '#ffe9a6', 5, 300); burst(ev.to, '#ffd47a', 12); return 120; });
      case 'chain': bolt(ev.path, '#ffe14d', 460); ev.path.slice(1).forEach(function (p) { flash(p, '#fff6b0'); }); return 360;
      case 'venom': return shoot(ev.from, ev.to, '#8dff6a', 22, 360, 60).then(function () { rise(ev.to, '#8dff6a', 9, ['○', '◦', '•']); return 60; });
      case 'slash': slashAt(ev.to, ev.exec ? '#ff4d6d' : '#e6ecff', true); lunge(ev.from, ev.to, 0.32); return 300;
      case 'psy': ring(ev.from, '#c060ff', null); return wait(140).then(function () { ring(ev.to, '#c060ff', null); ring(ev.to, '#f0d6ff', null, 140); var el = cardEl(ev.to); if (el) el.animate([{ transform: 'none' }, { transform: 'translateY(-14px) rotate(-3deg)' }, { transform: 'none' }], { duration: 420 }); return 260; });
      case 'dive': { var el2 = cardEl(ev.from); if (el2) el2.animate([{ transform: 'none' }, { transform: 'translateY(-26px) scale(1.08)', offset: .4 }, { transform: 'none' }], { duration: 360 }); return shoot(ev.from, ev.to, '#9cc4ff', 20, 300, 120).then(function () { slashAt(ev.to, '#cfe0ff', true); ring(ev.to, '#9cc4ff', null); return 60; }); }
      case 'order': line(ev.from, ev.to, '#ffd47a', 2.5, 420, '6 6'); glow(ev.to, '#ffd47a'); label(ev.to, $v('À l’attaque !'), '#8e7cf0'); return 300;
      case 'firewall': return shoot(ev.from, ev.at, '#ff6a2b', 24, 340, 70).then(function () { burst(ev.at, '#ff8a3d', 22); ring(ev.at, '#ff6a2b', null); rise(ev.at, '#ffb36b', 10, ['♨', '•']); return 80; });
      case 'boom': return shoot(ev.from, ev.at, '#ff8a1f', 22, 340, 70).then(function () {
        var b0 = box(ev.at); flash(ev.at, '#fff2c0'); ring(ev.at, '#ffd166', b0 ? b0.w * 3 : 300); ring(ev.at, '#ff6a2b', b0 ? b0.w * 2.2 : 220, 80);
        burst(ev.at, '#ffb347', 30, b0 ? b0.w * 1.8 : 160, 7); shakeScreen(true); return 120; });
      case 'ice': return shoot(ev.from, ev.at, '#bfefff', 16, 260, 0, 'shard').then(function () { burst(ev.at, '#bfefff', 18); ring(ev.at, '#8fe3ff', null); glow(ev.at, '#8fe3ff'); return 60; });
      case 'shield': glow(ev.at, '#ffd47a'); ring(ev.at, '#ffd47a', null); label(ev.at, ev.nom || $v('Dur à cuire'), '#c2873a'); return 240;
      case 'barrier': glow(ev.at, '#bfefff'); ring(ev.at, '#7fd3ff', null); return 200;
      case 'powerup': glow(ev.at, '#ffd47a'); ring(ev.at, '#ffb020', null); rise(ev.at, '#ffd47a', 8, ['▲', '✦']); return 280;
      case 'wave': ring(ev.at, c || '#ff7ab6', null); burst(ev.at, c || '#ff7ab6', 12); return 90;
      case 'seal': ring(ev.at, '#9aa3b8', null); label(ev.at, $v('⊘ Annulé'), '#9aa3b8'); return 180;
      case 'tempo': glow(ev.at, '#2ec4d6'); label(ev.at, $v('+1 coup'), '#2ec4d6'); return 200;
      case 'taunt': line(ev.from, ev.at, '#ffd47a', 3, 300, '4 5'); label(ev.at, $v('Interception !'), '#c2873a'); return 220;
      case 'afterimage': { var el3 = cardEl(ev.at); if (el3) el3.animate([{ filter: 'none' }, { filter: 'blur(2px) drop-shadow(-18px 0 0 #22c7b488) drop-shadow(18px 0 0 #22c7b444)' }, { filter: 'none' }], { duration: 300 }); return 120; }
      case 'clone': ring(ev.at, '#c9b6f2', null); burst(ev.at, '#e8deff', 16); label(ev.at, $v('Clone !'), '#b07cf5'); return 220;
      case 'cleanse': ring(ev.at, '#ffffff', null); rise(ev.at, '#ffffff', 8, ['✧', '✦']); return 120;
      case 'hit':
        if (!ev.n) { num(ev.at, '0', 'zero'); return 80; }
        setBadge(ev.at, -ev.n); cardAnim(ev.at, 'fx-hit', 450); flash(ev.at, ev.kind === 'effect' ? '#ff9a5a' : '#ffffff');
        num(ev.at, '−' + ev.n, ev.n >= 45 ? 'big' : ''); if (ev.n >= 60) shakeScreen(); return ev.kind === 'effect' ? 120 : 160;
      case 'clonehit': num(ev.at, '✦ −' + ev.n, 'clone', -40); return 60;
      case 'heal': setBadge(ev.at, ev.n); num(ev.at, '+' + ev.n, 'heal', 12); cardAnim(ev.at, 'fx-heal', 620); rise(ev.at, '#5fe0b0', 6, ['+']); return 120;
      case 'status': { var sf = STATUS_FX[ev.s] || [ev.s, '#fff']; label(ev.at || null, sf[0], sf[1]); return 140; }
      case 'dodge': cardAnim(ev.at, 'fx-dodge', 520); num(ev.at, $v('Esquive'), 'word zero'); return 220;
      case 'guard': ring(ev.at, '#b07cf5', null); label(ev.at, ev.nom || $v('Familier gardien'), '#b07cf5'); return 160;
      case 'undying': glow(ev.at, '#ffd47a'); label(ev.at, ev.nom || $v('Increvable'), '#e0507f'); return 200;
      case 'ambush': label(ev.at, ev.nom || $v('Embuscade'), '#c8364f'); flash(ev.at, '#ff4d6d'); return 140;
      case 'drain': return shoot(ev.from, ev.to, '#c060ff', 12, 280, 30).then(function () { num(ev.to, '+' + ev.n + ' ATK', 'word clone'); return 40; });
      case 'splash': ring(ev.at, '#ff8a1f', null); burst(ev.at, '#ffd166', 8); return 60;
      case 'bullet': line(ev.from, ev.to, '#ffe9a6', 3, 160); burst(ev.to, '#ffd47a', 7); return 110;
      case 'mark': line(ev.from, ev.at, '#b388ff', 2, 220, '3 4'); ring(ev.at, '#b388ff', null); label(ev.at, $v('◎ Point faible'), '#b388ff'); return 220;
      case 'burntick': rise(ev.at, '#ff8a3d', 7, ['♨', '•']); return 80;
      case 'venomtick': rise(ev.at, '#8dff6a', 7, ['○', '◦']); return 80;
      case 'cloneko': ring(ev.at, '#c9b6f2', null); burst(ev.at, '#c9b6f2', 14); num(ev.at, $v('Clone détruit'), 'word clone', -30); return 160;
      case 'ko': shatter(ev.at, ghosts[ev.uid]); return 320;
      case 'project': ghostFly(ev.at, ghosts[ev.uid], '#c060ff', ev.at && ev.at.owner === OP ? -300 : 300); return 300;
      case 'reveal': { var el4 = cardEl(ev.at); if (el4) el4.animate([{ transform: 'none' }, { transform: 'perspective(600px) rotateY(90deg)' }], { duration: 180, fill: 'forwards' }); return 160; }
      default: return 0;
    }
  }
  /* Effets joués APRÈS le nouveau rendu (cartes à leur nouvelle place). */
  function playNew(evs) {
    evs.forEach(function (ev) {
      if (ev.t === 'reveal') { cardAnim(ev.at, 'fx-flip', 520); flash(ev.at, '#bfe6ff'); }
      else if (ev.t === 'place') { sfx('place'); cardAnim(ev.at, 'fx-drop', 480); ring(ev.at, '#9fd8ff', null, 120); }
      else if (ev.t === 'move' && ev.from) {
        sfx('move');
        var a = box(ev.from), b = box(ev.at), el = cardEl(ev.at);
        if (a && b && el) el.animate([{ transform: 'translate(' + (a.cx - b.cx) + 'px,' + (a.cy - b.cy) + 'px)' }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.3,.8,.3,1)' });
      }
      else if (ev.t === 'shield') cardAnim(ev.at, 'fx-shield', 700);
    });
  }

  function snapshotGhosts() {
    var g = {};
    document.querySelectorAll('.slot .card[data-uid]').forEach(function (el) { g[el.dataset.uid] = el.outerHTML; });
    return g;
  }

  /* Joue la liste d'événements produite par une action, puis rend le nouvel état. */
  function playEvents(evs, ghosts) {
    if (!UI.fxOn || !evs.length || UI.screen !== 'game') { render(); return Promise.resolve(); }
    UI.anim = true;
    var i = 0;
    function next() {
      if (i >= evs.length) return Promise.resolve();
      var ev = evs[i++], r;
      try { r = playOld(ev, ghosts); } catch (e) { r = 0; }
      return Promise.resolve(r).then(function (ms) { return wait(Math.min(400, ms || 0)); }).then(next);
    }
    return next().then(function () { render(); playNew(evs); return wait(80); }).then(function () { UI.anim = false; });
  }

  /* ---------- interactions ---------- */
  function resetSelection() { UI.sel = null; UI.mode = 'idle'; UI.pending = null; }
  function isDuel() { return !!(UI.match && UI.match.kind === 'duel'); }
  /* Mise en place : mes 2 cartes à retourner sont-elles déjà choisies ? */
  function setupDone() {
    var st = UI.st; if (!st || st.phase !== 'setup') return false;
    if (st.setup && st.setup[ME]) return true;
    if (isOnline()) { var m = UI.net && UI.net.room && UI.net.room.arena && UI.net.room.arena.match; return !!(UI.setupSent || (m && m.setup && m.setup[ME])); }
    return false;
  }
  function confirmSetup() {
    var uids = UI.setupSel.slice(0, 2);
    if (uids.length !== 2 || setupDone()) return;
    if (isOnline()) {
      var N = UI.net; if (!N) return;
      UI.setupSent = true; render();
      N.ref.child('arena/match/setup/' + ME).set(uids).catch(function () { UI.setupSent = false; render(); toast($v('Choix non envoyé : vérifie ta connexion.'), true); });
      return;
    }
    doAction({ type: 'setup', player: ME, uids: uids });
  }
  function isOnline() { return !!(UI.match && UI.match.kind === 'online'); }

  function run(action) {
    var ghosts = snapshotGhosts();
    var turnBefore = UI.st.turnOwner, movesBefore = UI.st.actionsLeft, turnNoBefore = UI.st.turnNo;
    var res = APPLY(UI.st, action);
    var evs = UI.st.fx.splice(0);
    if (!res.ok) { toast(res.error, true); return Promise.resolve(res); }
    if (UI.st.turnNo === turnNoBefore) countTeamMove(movesBefore, UI.st.actionsLeft);
    if (isOnline()) netPush(evs);
    return playEvents(evs, ghosts).then(function () {
      if (UI.st && UI.st.turnOwner !== turnBefore && !UI.st.over) turnBanner();
      return res;
    });
  }
  function turnBanner() { if (UI.fxOn) sfx(UI.st.turnOwner === ME ? 'turnMine' : 'turnOpp'); banner(UI.st.turnOwner === ME ? (teamMatch() ? (myMove() ? $v('À vous de jouer') : $v('Tour de ton équipe')) : $v('À vous de jouer')) : $v('Tour adverse'), UI.st.turnOwner === ME ? '#2b7fd6' : '#b0306a'); }

  /* Fin de tour automatique : plus de bouton « Terminer le tour ». Le tour passe à l'adversaire dès que les coups sont joués,
     ou dès qu'il ne reste aucune action possible. En 2v2, seul le coéquipier dont c'est le coup s'en charge ; l'autre n'intervient
     qu'en secours, si l'état n'a pas bougé après quelques secondes (coéquipier déconnecté, par exemple). */
  function hasAnyAction(st) {
    var p = st.players[ME], cols = A.colsOf(st), terr = p.terrain, free = false, movable = 0;
    if (p.deck.length) return true;                                             // piocher est toujours possible
    for (var s = 0; s < cols; s++) if (!terr[s]) free = true;
    if (p.hand.length && free) return true;                                     // poser
    for (var i = 0; i < terr.length; i++) {
      var u = terr[i]; if (!u) continue;
      var c = st.cards[u];
      if (!c.faceUp) { if (A.canReveal(st, u)) return true; continue; }         // révéler
      if (p.hand.length && A.canMove(st, u)) return true;                       // remplacer
      if (A.canAct(st, u)) {
        if (A.legalTargetsForAttack(st, u).length) return true;                 // attaquer
        var abs = A.abilitiesOf(st, u);
        for (var k = 0; k < abs.length; k++) {
          var ab = abs[k];
          if (ab.key === 'janedoe' || ab.key === 'mimetisme') continue;
          if ((c.usedAbil[ab.key] || 0) < ab.uses && !A.abilityBlocked(st, u, ab.key) && !A.sealed(st, c) &&
            !(ab.key === 'clonage' && c.clone) && !(A.imprisoned(st, c) && c.prison.full) &&
            !((ab.key === 'combo' || ab.key === 'fureur') && !A.legalTargetsForAttack(st, u).length)) return true;   // capacité
        }
      }
      if (A.canMove(st, u)) movable++;
    }
    return movable > 0 && (free || movable > 1);                                // déplacer
  }
  function turnOver(st) {
    if (!st || st.over || st.phase !== 'play' || st.turnOwner !== ME || st.refill) return false;
    return st.actionsLeft <= 0 || !hasAnyAction(st);
  }
  function scheduleAutoEnd() {
    var st = UI.st;
    if (UI.autoEndT || UI.screen !== 'game' || !turnOver(st)) return;
    var sig = st.turnNo + ':' + st.actionsLeft + ':' + st.log.length, mine = myMove() || !teamMatch();
    UI.autoEndT = setTimeout(function () {
      UI.autoEndT = null;
      var s = UI.st;
      if (!s || UI.screen !== 'game' || (s.turnNo + ':' + s.actionsLeft + ':' + s.log.length) !== sig || !turnOver(s)) return;
      if (UI.anim) { scheduleAutoEnd(); return; }
      resetSelection();
      doAction({ type: 'endTurn' });
    }, mine ? 650 : 5000);
  }

  function doAction(action) {
    run(action).then(function (res) {
      if (!UI.st) return;
      if (res.ok) { UI.mode = 'idle'; UI.pending = null; }
      if (res.ok && action.type === 'setup' && UI.st.phase === 'play') turnBanner();
      if (UI.sel && UI.sel.uid && !UI.st.cards[UI.sel.uid]) resetSelection();
      render();
      if (UI.st.over) { setTimeout(showEnd, 420); return; }
      if (isDuel() && UI.st.turnOwner === OP) scheduleAI();
    });
  }

  function scheduleAI() {
    if (UI.busy) return;
    UI.busy = true;
    var fast = SET.speed === 'fast', game = UI.st;
    var finish = function () { UI.busy = false; render(); if (UI.st && UI.st.over) setTimeout(showEnd, 260); };
    var step = function () {
      if (!UI.st || UI.st !== game || !isDuel()) { UI.busy = false; return; }
      if (UI.st.over) { finish(); return; }
      if (UI.st.phase === 'setup' || UI.st.turnOwner !== OP) { UI.busy = false; render(); return; }
      var act = AI.nextAction(UI.st) || { type: 'endTurn' };
      run(act).then(function (res) {
        if (!res.ok && UI.st === game) return run({ type: 'endTurn' });
        return res;
      }).then(function () {
        if (UI.st !== game) { UI.busy = false; return; }
        if (UI.st.over) { finish(); return; }
        if (UI.st.turnOwner !== OP) { UI.busy = false; render(); return; }
        setTimeout(step, UI.fxOn ? (fast ? 200 : 380) : (fast ? 120 : 260));
      });
    };
    setTimeout(step, UI.fxOn ? (fast ? 350 : 650) : (fast ? 200 : 400));
  }

  function removeModal(id) { var m = document.getElementById(id); if (m) m.remove(); }

  function showEnd() {
    if (!UI.st || !UI.st.over || UI.endShown) return;
    UI.endShown = true;
    var w = UI.st.over.winner, res = w === -1 ? 'draw' : (w === ME ? 'win' : 'loss');
    var titre = res === 'draw' ? $v('Match nul') : (res === 'win' ? $v('Victoire') : $v('Défaite'));
    var rk = recordResult(res);
    var ranked = isOnline() && UI.net && UI.net.room && UI.net.room.arena && UI.net.room.arena.mm;
    var btns = ranked ? $v('<button class="primary" data-act="mmagain">Rejouer une partie classée</button><button class="ghostbtn" data-act="netleave">Menu Arena</button>')
      : isOnline()
      ? '<button class="primary" data-act="rematch">' + (UI.net && UI.net.wantRematch ? $v('En attente de l’adversaire…') : $v('Revanche')) + $v('</button><button class="ghostbtn" data-act="netleave">Quitter le salon</button>')
      : $v('<button class="primary" data-act="again">Rejouer</button><button class="ghostbtn" data-act="go" data-s="deck">Changer de deck</button><button class="ghostbtn" data-act="go" data-s="menu">Menu Arena</button>');
    var box0 = document.createElement('div'); box0.className = 'modal'; box0.id = 'endmodal';
    box0.innerHTML = '<div class="box endbox' + (res === 'loss' ? ' lose' : '') + '"><span class="tag" style="color:var(--sky)">' + (isOnline() ? (rk ? (teamMatch() ? $v('2v2 classé') : $v('Duel classé')) : $v('Amical')) : $v('Entraînement')) + $v(' terminé</span><div class="res">') + titre + '</div>' +
      '<p class="sub">' + esc(UI.st.over.reason) + '</p><div class="statline">' +
      $v('<div><span>Dégâts infligés</span><b>') + UI.st.stats.degats[OP] + $v('</b></div><div><span>Dégâts subis</span><b>') + UI.st.stats.degats[ME] + '</b></div>' +
      $v('<div><span>Éliminations</span><b>') + UI.st.stats.eliminations[ME] + $v('</b></div><div><span>Tours</span><b>') + Math.ceil(UI.st.turnNo / 2) + '</b></div></div>' +
      (rk ? '<div class="rankgain' + (rk.up ? ' promo' : '') + '">' + rankLogo(rk.after.t, 62, '', divPips(rk.after)) + '<div><span>' + (rk.up && rk.after.t > rk.before.t ? $v('Nouveau rang !') : rk.up ? $v('Niveau supérieur !') : $v('Rang')) + '</span>' +
        '<b>' + esc(rk.after.name) + '</b><div class="rbar2"><i style="width:' + rk.after.pct + '%"></i></div><small>' + rk.after.pts + ' Elo' + (rk.after.hi != null ? ' / ' + rk.after.hi : '') + ' · ' + (teamMatch() ? $v('équipe adverse ') : $v('adversaire ')) + rk.opp + '</small></div>' +
        '<em class="' + (rk.delta > 0 ? 'up' : rk.delta < 0 ? 'dn' : '') + '">' + (rk.delta > 0 ? '+' : '') + rk.delta + ' Elo' + (rk.bonus ? $v(' <small>dont +') + rk.bonus + $v(' série de ') + rk.streak + '</small>' : '') + '</em></div>' : '') +
      '<div class="endbtns">' + btns + '</div></div>';
    document.body.appendChild(box0);
    if (res !== 'draw') sfx(res === 'win' ? 'win' : 'lose');
    if (UI.fxOn && res === 'win') {
      var colors = ['#9fd8ff', '#ffd47a', '#f28ab0', '#5fe0b0', '#c9b6f2'];
      for (var i = 0; i < 70; i++) {
        var p = document.createElement('div'); p.className = 'fx-part';
        Object.assign(p.style, { position: 'fixed', left: (innerWidth / 2) + 'px', top: (innerHeight * 0.38) + 'px', zIndex: 90 });
        p.style.setProperty('--c', colors[i % colors.length]); p.style.setProperty('--s', (5 + Math.random() * 6) + 'px');
        document.body.appendChild(p);
        var a = Math.random() * Math.PI * 2, r = 120 + Math.random() * 380;
        p.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: 'translate(' + Math.cos(a) * r + 'px,' + (Math.sin(a) * r + 160) + 'px) rotate(360deg)', opacity: 0 }], { duration: 1200 + Math.random() * 900, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
        kill(p, 2200);
      }
    }
  }

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  /* ================================================================== */
  /* Compte, collection, decks, réglages                                 */
  /* ================================================================== */
  var HOST = null;
  try { if (window.parent !== window && window.parent.sakuArenaBridge) HOST = window.parent.sakuArenaBridge; } catch (e) { HOST = null; }
  if (window.parent !== window) document.documentElement.classList.add('in-site');
  function load(k, dflt) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? dflt : v; } catch (e) { return dflt; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function guestId() {
    var id = load('sakuArena:guest', null);
    if (!id) { id = 'g' + Math.random().toString(36).slice(2, 12); save('sakuArena:guest', id); }
    return id;
  }
  function me() {
    try { if (HOST) { var m = HOST.me(); if (m && m.pid) return m; } } catch (e) {}
    return { pid: guestId(), uid: null, name: $v('Invité'), avatar: '', signedIn: false };
  }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  /* Clé de deck : nom|série ; la rareté s'ajoute seulement pour départager deux cartes (Gojo Mythique / Gojo Spéciale). */
  var KEY = (function () { var seen = {}; return POOL.map(function (d) { var k = d.name + '|' + d.series; if (seen[k]) k += '|' + d.rarity; seen[k] = 1; return k; }); })();
  var KEYIDX = {}; KEY.forEach(function (k, i) { if (!(k in KEYIDX)) KEYIDX[k] = i; });
  function keysToIdx(keys) { return (keys || []).map(function (k) { return KEYIDX[k]; }).filter(function (i) { return i != null; }); }
  var SITEID = null, SITEID_N = -1;
  /* Rapprochement carte d'Arena -> carte du site. Passe 1 : nom + série (+ rareté), puis nom seul s'il est unique.
     Passe 2, seulement pour les cartes restées sans correspondance (noms écrits autrement : Chouji/Choji, Doflamingo Donquixote/Donquixote
     Doflamingo, Gokuu Son/Son Goku…) : numéro AniList de la photo, puis nom romanisé sans ordre, puis chemin de la photo.
     Une carte du site n'est jamais attribuée à deux cartes d'Arena. */
  function romName(s) { return norm(s).split(' ').filter(Boolean).map(function (t) { return t.length >= 3 ? t.replace(/ou/g, 'o').replace(/uu/g, 'u').replace(/oo/g, 'o') : t; }).sort().join(' '); }
  function anilistId(u) { var m = String(u || '').match(/character\/(?:large|medium)\/[a-z]?(\d+)-/); return m ? m[1] : null; }
  function picPath(u) { try { return decodeURIComponent(String(u || '').split('?')[0]).toLowerCase().replace(/^.*sakugame-pics\/main\//, ''); } catch (e) { return ''; } }
  function siteIds() {
    var cat = [];
    try { cat = HOST ? (HOST.catalogue() || []) : []; } catch (e) { cat = []; }
    if (!cat.length) return [];
    if (SITEID && SITEID_N === cat.length) return SITEID;
    var byNSR = {}, byNS = {}, byN = {}, byId = {}, byPath = {}, byRomR = {}, byRom = {}, rarOf = {};
    cat.forEach(function (c) {
      var id = String(c.id), n = norm(c.name), k = n + '|' + norm(c.series); if (!byNS[k]) byNS[k] = id;
      var kr = k + '|' + (c.rarity || ''); if (!byNSR[kr]) byNSR[kr] = id;
      (byN[n] = byN[n] || []).push(id); byId[id] = true; rarOf[id] = c.rarity;
      var pp = picPath(c.image); if (pp && !byPath[pp]) byPath[pp] = id;
      var r = romName(c.name); (byRomR[r + '|' + (c.rarity || '')] = byRomR[r + '|' + (c.rarity || '')] || []).push(id); (byRom[r] = byRom[r] || []).push(id);
    });
    var res = new Array(POOL.length).fill(null), claimed = {};
    POOL.forEach(function (d, i) {
      // Une carte normale n'est jamais reliée à la spéciale du même personnage (et inversement) : elle resterait « non possédée ».
      var same = function (x) { return x && (rarOf[x] === 'special') === (d.rarity === 'special') ? x : null; };
      var id = byNSR[norm(d.name) + '|' + norm(d.series) + '|' + d.rarity] || same(byNS[norm(d.name) + '|' + norm(d.series)]);
      if (!id) { var l = (byN[norm(d.name)] || []).filter(same); if (l.length === 1) id = l[0]; }
      if (id) { res[i] = id; claimed[id] = true; }
    });
    function take(i, id) { if (id && !claimed[id]) { res[i] = id; claimed[id] = true; return true; } return false; }
    POOL.forEach(function (d, i) {
      if (res[i]) return;
      var a = anilistId(d.image); if (a && byId[a] && take(i, a)) return;
      var r = romName(d.name), l = byRomR[r + '|' + d.rarity]; if (l && l.length === 1 && take(i, l[0])) return;
      l = byRom[r]; if (l && l.length === 1 && take(i, l[0])) return;
      var pp = picPath(d.image); if (pp) take(i, byPath[pp]);
    });
    SITEID = res; SITEID_N = cat.length;
    return SITEID;
  }
  /* Nouvelles photos : on reprend l'image actuelle du site pour chaque carte d'Arena reconnue (pic-sync les change après coup). */
  var PHOTO_AT = 0;
  function applySitePhotos() {
    var now = Date.now(); if (now - PHOTO_AT < 3000) return; PHOTO_AT = now;
    var ids = siteIds(), ph = null;
    try { ph = HOST && HOST.photos ? HOST.photos() : null; } catch (e) { ph = null; }
    if (!ph || !ids.length) return;
    for (var i = 0; i < POOL.length; i++) {
      if (/\/(hyoka|kizuna)\/arena\//.test(POOL[i].image)) continue;   // l'image du site est la carte finie, pas l'illustration
      var id = ids[i], u = id && ph.get(id);
      if (u && u !== POOL[i].image) { POOL[i].image = u; POOL[i].thumb = thumbUrl(u); }
    }
  }
  function ownedMap() { try { return HOST ? HOST.owned() : null; } catch (e) { return null; } }
  function isOwned(i, om) { if (!om) return true; var id = siteIds()[i]; return !!(id && om[id] > 0); }
  function ownedCount(om) { if (!om) return POOL.length; var n = 0; for (var i = 0; i < POOL.length; i++) if (isOwned(i, om)) n++; return n; }

  var SET = Object.assign({ fx: true, sfx: true, speed: 'normal', fam: 'split', level: 'normal', mode: 'classic' }, load('sakuArena:settings', {}));
  UI.fmt = FMT[SET.mode] ? SET.mode : 'classic';
  function saveSet() { save('sakuArena:settings', SET); }
  UI.fxOn = SET.fx !== false; A.SETTINGS.famMode = 'split';
  if (window.ArenaSfx) window.ArenaSfx.enabled(SET.sfx !== false);

  var STARTER = ['Riza Hawkeye', 'Mikoto Misaka', 'Portgas D. Ace', 'Toushirou Hitsugaya', 'Byakuya Kuchiki', 'Franky', 'Tengen Uzui', 'Tsunade Senju', 'Erwin Smith', 'Orochimaru',
    'Suguru Getou', 'Ban', 'Hisoka Morow', 'Tatsumaki', 'Solf Kimblee', 'Himiko Toga', 'Keigo Takami', 'Ryomen Sukuna', 'Gokuu Son', 'Makima'];
  function uniqueByName(list) { var seen = {}; return list.filter(function (i) { var n = norm(POOL[i].name); if (seen[n]) return false; seen[n] = 1; return true; }); }
  function power(i) { var d = POOL[i]; return d.pv + d.atk * 1.2 + (A.familyOfDef(d) ? 25 : 0); }
  function autoDeck(fromOwned) { return autoDeckN(fromOwned, NEED()); }
  function autoDeckN(fromOwned, N) {
    var om = fromOwned ? ownedMap() : null;
    var idx = POOL.map(function (_, i) { return i; }).filter(function (i) { return isOwned(i, om); });
    idx.sort(function (a, b) { return power(b) - power(a) + (Math.random() - 0.5) * 30; });
    return uniqueByName(idx).slice(0, N);
  }
  function starterDeck() {
    var out = STARTER.map(function (n) { var t = norm(n); for (var i = 0; i < POOL.length; i++) if (norm(POOL[i].name) === t) return i; return -1; }).filter(function (i) { return i >= 0; });
    return Array.from(new Set(out)).slice(0, 20);
  }

  var DECK_PFX = { classic: 'decks:', quick: 'qdecks:', team: 'tdecks:', teamq: 'tqdecks:' }, DECK_NAME = { classic: 'Deck ', quick: 'Rapide ', team: '2v2 ', teamq: '2v2 R. ' };
  function deckStoreKey(f) { return 'sakuArena:' + DECK_PFX[f || fmt()] + (UI.who || 'guest'); }
  function histKey() { return 'sakuArena:hist:' + (UI.who || 'guest'); }
  function loadDecks() {
    UI.store = { classic: null, quick: null, team: null, teamq: null };
    ['classic', 'quick', 'team', 'teamq'].forEach(function (f) {
      var N = FMT[f].n, d = load(deckStoreKey(f), null), fresh = !d || !Array.isArray(d.decks);
      if (fresh) d = { active: 0, decks: [] };
      while (d.decks.length < 3) d.decks.push({ name: DECK_NAME[f] + (d.decks.length + 1), cards: [] });
      d.decks = d.decks.slice(0, 3);
      d.decks.forEach(function (x, n) { x.name = String(x.name || (DECK_NAME[f] + (n + 1))).slice(0, 24); x.cards = (x.cards || []).filter(function (k) { return k in KEYIDX; }).slice(0, N); });
      if (!(d.active >= 0 && d.active < 3)) d.active = 0;
      d.ts = +d.ts > 0 ? +d.ts : 0;
      if (fresh) {
        d.auto = true;   // deck composé automatiquement : jamais envoyé au serveur tant que le joueur n'y a pas touché
        var first;
        if (f === 'classic') { var om = ownedMap(), mine = om ? autoDeckN(true, 20) : []; first = mine.length === 20 ? mine : starterDeck(); }
        else first = keysToIdx(UI.store[f === 'teamq' ? 'quick' : 'classic'].decks[0].cards).sort(function (a, b) { return power(b) - power(a); }).slice(0, N);   // le meilleur du Deck 1
        d.decks[0].cards = first.map(function (i) { return KEY[i]; });
      }
      UI.store[f] = d; if (fresh) save(deckStoreKey(f), d);
    });
  }
  function saveDecks() { UI.decks.ts = Date.now(); delete UI.decks.auto; save(deckStoreKey(), UI.decks); pushDecksSoon(); }

  /* ---------- synchronisation des decks entre appareils (PC, téléphone) ----------
     Chaque mode a une date de dernière modification (ts) ; le plus récent gagne, mode par mode. Un deck enregistré avant la mise à jour
     (sans date) est envoyé une seule fois avec une date minimale : si le serveur en a déjà un, c'est celui du serveur qui est repris,
     et l'ancien deck de l'appareil est gardé de côté (sakuArena:decksbackup:…). Un deck composé automatiquement n'est jamais envoyé. */
  var DECK_FMTS = ['classic', 'quick', 'team', 'teamq'], DSYNC = { busy: false, t: null, last: 0 };
  function decksPayload() {
    var o = {};
    DECK_FMTS.forEach(function (f) {
      var d = UI.store && UI.store[f]; if (!d) return;
      var has = d.decks.some(function (x) { return x.cards.length; });
      var ts = d.ts > 0 ? d.ts : (d.auto || !has ? 0 : 1);
      o[f] = { ts: ts, active: d.active, decks: d.decks.map(function (x) { return { name: x.name, cards: x.cards }; }) };
    });
    return o;
  }
  function pushDecksSoon() { if (DSYNC.t) clearTimeout(DSYNC.t); DSYNC.t = setTimeout(function () { DSYNC.t = null; syncDecks(true); }, 1500); }
  function syncDecks(force) {
    var m = me(), now = Date.now();
    if (!m.signedIn || !UI.store || !HOST || !HOST.rpc || DSYNC.busy) return;
    if (!force && now - DSYNC.last < 20000) return;
    DSYNC.busy = true; DSYNC.last = now;
    var who = UI.who;
    HOST.rpc('arena_decks_sync', { p_data: decksPayload() }).then(function (r) {
      DSYNC.busy = false;
      if (who !== UI.who || !r || typeof r !== 'object') return;
      var changed = false;
      DECK_FMTS.forEach(function (f) {
        var sd = r[f], cur = UI.store[f];
        if (!sd || !Array.isArray(sd.decks) || !cur || !(sd.ts > (cur.ts || 0))) return;
        var nd = { active: sd.active >= 0 && sd.active < 3 ? sd.active : 0, ts: +sd.ts, decks: [] }, maxN = FMT[f].n;
        for (var k = 0; k < 3; k++) {
          var x = sd.decks[k] || {};
          nd.decks.push({ name: String(x.name || (DECK_NAME[f] + (k + 1))).slice(0, 24), cards: (x.cards || []).filter(function (c) { return c in KEYIDX; }).slice(0, maxN) });
        }
        var mine = cur.decks.some(function (x) { return x.cards.length; }), same = JSON.stringify(cur.decks) === JSON.stringify(nd.decks);
        if (mine && !cur.auto && !same) save('sakuArena:decksbackup:' + (UI.who || 'guest') + ':' + f, { t: now, data: cur });
        UI.store[f] = nd; save(deckStoreKey(f), nd); changed = true;
      });
      if (changed) {
        if (!(UI.editing >= 0 && UI.editing < 3)) UI.editing = UI.decks.active;
        var ae = document.activeElement;
        if (!(ae && (ae.id === 'deckname' || /^(INPUT|TEXTAREA)$/.test(ae.tagName))) && UI.screen !== 'game') render();
      }
    }).catch(function () { DSYNC.busy = false; });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) syncDecks(false); });
  window.addEventListener('focus', function () { syncDecks(false); });
  function setFmt(f, keep) { if (!FMT[f]) return; UI.fmt = f; if (!keep) { SET.mode = f; saveSet(); } }
  function deckIdx(n) { return keysToIdx(UI.decks.decks[n].cards); }
  function setDeckIdx(n, list) { UI.decks.decks[n].cards = list.map(function (i) { return KEY[i]; }); saveDecks(); }
  function syncIdentity() {
    var m = me(), who = m.uid || 'guest';
    if (who !== UI.who) { UI.who = who; loadDecks(); UI.editing = UI.decks.active; if (m.signedIn) setTimeout(function () { syncDecks(true); }, 800); }
    if (UI.colMode == null) { var om = ownedMap(); UI.colMode = om && ownedCount(om) >= 20 ? 'mine' : 'all'; }
    return m;
  }

  /* ---------- historique ---------- */
  var LEVEL_FR = { easy: $v('Facile'), normal: 'Normal', hard: $v('Difficile') };
  function recordResult(res) {
    var h = load(histKey(), []);
    var m = UI.net && UI.net.room && UI.net.room.arena && UI.net.room.arena.match;
    var kind = !isOnline() ? 'duel' : m && m.team ? 'team' : m && m.ranked ? 'ranked' : 'online';
    h.unshift({ t: Date.now(), kind: kind, mode: (m && m.fmt) || UI.st.mode || 'classic', level: UI.match && UI.match.level || null, res: res,
      opp: UI.st.players[OP].nom, turns: Math.ceil(UI.st.turnNo / 2), elim: UI.st.stats.eliminations[ME] });
    save(histKey(), h.slice(0, 40));
    // Seules les parties en ligne trouvées par la recherche (Duel classé, 2v2) rapportent des points : ni l'IA, ni l'Amical.
    if (isOnline() && m && m.ranked && m.ratings && m.sides) {
      var mySide = m.sides[UI.net.pid], opp = Object.keys(m.sides).filter(function (id) { return m.sides[id] !== mySide; });
      var avg = opp.length ? Math.round(opp.reduce(function (t, id) { return t + (Number(m.ratings[id]) || ELO_START); }, 0) / opp.length) : ELO_START;
      var out = applyRank(res, avg, m.id);
      if (m.sid) reportRanked(m.sid, res === 'win' ? mySide : res === 'loss' ? 1 - mySide : -1);
      return out;
    }
    return null;
  }
  /* Version test : chaque joueur envoie le camp gagnant ; le serveur calcule les points quand les rapports concordent. */
  function reportRanked(sid, winner) {
    var done = load('sakuArena:reported', []); if (done.indexOf(sid) >= 0) return; save('sakuArena:reported', done.concat([sid]).slice(-60));
    rpc('arena_report', { p_match: sid, p_winner: winner }).then(function (r) {
      if (r && typeof r.elo === 'number') { UI.srv = Object.assign(UI.srv || {}, { who: UI.who, elo: r.elo, games: r.games, best: r.best, streak: r.streak }); var x = rankLoad(); x.pts = r.elo; save(rankKey(), x); }
      srvRefresh(true);
    }).catch(function () {});
  }


  /* ================================================================== */
  /* Rangs Arena : cote Elo (départ 100), 7 paliers.                     */
  /* ================================================================== */
  /* Rangs classiques, du Bronze à la Légende (mêmes seuils Elo qu'avant). Palette de chaque rang :
     clair (l), principal (m), sombre (d), fond (f), accent (a). role = la description de son emblème. */
  var TIERS = [
    { key: 'bronze', role: $v('Pierre ronde, taille brillant'),  nom: $v('Bronze'),  min: 0,  div: 3, l: '#f3c9a0', m: '#b8743a', d: '#4a2710', f: '#1c0f07' },
    { key: 'argent', role: $v('Octogone taillé à degrés'),  nom: $v('Argent'),  min: 300,  div: 3, l: '#ffffff', m: '#b8c4d2', d: '#4a5666', f: '#151b24' },
    { key: 'or', role: $v('Taille princesse'),      nom: $v('Or'),      min: 600, div: 3, l: '#fff2b8', m: '#e6b53a', d: '#6b480c', f: '#1e1404' },
    { key: 'platine', role: $v('Hexagone facetté'), nom: $v('Platine'), min: 900, div: 3, l: '#eafffb', m: '#86d6cc', d: '#255a5e', f: '#0a1a1c' },
    { key: 'diamant', role: $v('Étoile à huit branches'), nom: $v('Diamant'), min: 1200, div: 3, l: '#eaf8ff', m: '#5cc6ff', d: '#123f73', f: '#06142a' },
    { key: 'maitre', role: $v('Taille rose, cadre d’or'),  nom: $v('Maître'),  min: 1500, div: 3, l: '#e8d9ff', m: '#9a6cff', d: '#2a1458', f: '#0f0820', a: '#f2c45a' },
    { key: 'legende', role: $v('Fleur de Sakugame, couronne de flammes'), nom: $v('Légende'), min: 1800, div: 1, l: '#fff3c4', m: '#ffad2e', d: '#7a2508', f: '#1a0804', a: '#ff4f5e' }
  ];

  var ROMAN = ['I', 'II', 'III'];
  /* Elo : on gagne plus en battant un adversaire mieux classé, on perd moins en tombant contre lui. */
  var ELO_START = 100;
  /* Points de rang (b350) : chacun utilise le multiplicateur de son propre rang.
     Victoire : gain × (Elo du perdant − Elo du vainqueur), entre 10 et 250.
     Défaite  : perte × (Elo du perdant − Elo du vainqueur), entre 10 et 250 (la perte est faible en bas,
                presque égale au gain en haut). Égalité : aucun changement.
     Série de victoires : à partir de la 3e victoire d'affilée, +5 par victoire de plus (max +25). */
  var MULT_GAIN = [1, 0.9, 0.8, 0.75, 0.7, 0.6, 0.5], MULT_LOSS = [0.25, 0.35, 0.45, 0.55, 0.6, 0.6, 0.5];
  var PTS_MIN = 10, PTS_MAX = 250;
  function clampPts(v) { return Math.max(PTS_MIN, Math.min(PTS_MAX, Math.round(v))); }
  function streakBonus(n) { return n >= 3 ? Math.min(25, 5 * (n - 2)) : 0; }
  /* Courbe à mi-chemin entre la formule linéaire (multiplicateur × (25 + écart)) et une courbe Elo
     classique (K × (1 − chance de victoire prévue), K = 50 × multiplicateur) : moyenne des deux.
     Un match à Elo égal rapporte ainsi 25 × multiplicateur, et l'écart pèse moins vite qu'en linéaire. */
  var PTS_BASE = 25, PTS_K = 50;
  function curvePts(mult, ecart) {   // ecart = Elo du perdant − Elo du vainqueur
    var lin = Math.max(PTS_MIN, Math.min(PTS_MAX, mult * (PTS_BASE + ecart)));
    var elo = PTS_K * mult * (1 - 1 / (1 + Math.pow(10, ecart / 400)));
    return clampPts((lin + elo) / 2);
  }
  function rankPoints(me, opp, score, streak) {
    var t = rankInfo(me).t;
    if (score === 1) { var base = curvePts(MULT_GAIN[t], opp - me), bon = streakBonus((streak || 0) + 1); return { delta: Math.min(PTS_MAX, base + bon), bonus: Math.min(PTS_MAX, base + bon) - base }; }
    if (score === 0) return { delta: -curvePts(MULT_LOSS[t], me - opp), bonus: 0 };
    return { delta: 0, bonus: 0 };
  }
  function rankKey() { return 'sakuArena:rank:' + (UI.who || 'guest'); }
  function rankLoad() {
    var r = load(rankKey(), null); r = r && r.v === 3 && typeof r.pts === 'number' ? r : { v: 3, pts: ELO_START, best: ELO_START, games: 0, done: [] };
    // Version test : la cote est stockée sur le serveur (arena_rewards_status) ; la copie locale ne sert qu'en attendant la réponse.
    if (UI.srv && UI.srv.who === UI.who && typeof UI.srv.elo === 'number') { r.pts = UI.srv.elo; r.best = Math.max(UI.srv.best || 0, UI.srv.elo); r.games = UI.srv.games; r.streak = UI.srv.streak; }
    return r;
  }
  function rankInfo(pts) {
    var t = 0, raw = pts; pts = Math.max(pts, TIERS[0].min);
    for (var i = TIERS.length - 1; i >= 0; i--) if (pts >= TIERS[i].min) { t = i; break; }
    var T = TIERS[t], next = TIERS[t + 1], span = (next ? next.min : T.min + 500) - T.min;
    var size = T.div > 1 ? span / T.div : span, k = Math.min(T.div - 1, Math.floor((pts - T.min) / size));
    var lo = T.min + k * size, hi = T.div > 1 || next ? lo + size : null;
    var divLabel = T.div > 1 ? ROMAN[T.div - 1 - k] : '';
    return { t: t, tier: T, div: divLabel, name: T.nom + (divLabel ? ' ' + divLabel : ''), lo: lo, hi: next || T.div > 1 ? hi : null,
      pct: hi ? Math.max(0, Math.min(100, Math.round((pts - lo) / (hi - lo) * 100))) : 100, pts: raw };
  }
  /* Emblèmes de rang : une plaque hexagonale dans le métal du rang, une couronne d'éclats qui s'allonge avec
     le niveau, et au centre une pierre taillée différente à chaque rang : Bronze ronde (brillant) · Argent
     octogone à degrés · Or princesse · Platine hexagone · Diamant étoile à huit branches · Maître taille rose ·
     Légende la fleur du médaillon Sakugame. Le niveau (III, II, I) est écrit sur une banderole sous la plaque. */
  var RSEQ = 0;
  var RK_PETAL = 'M-0.3,0 -0.4,-0.3 -0.6,-0.6 -0.8,-0.8 -1.1,-1.1 -1.2,-1.4 -1.3,-1.8 -1.5,-2.1 -1.7,-2.4 -2,-2.6 -2.4,-2.9 -2.8,-3.1 -3.1,-3.4 -3.3,-3.7 -3.4,-4 -3.5,-4.3 -3.6,-4.6 -3.8,-4.9 -4.1,-5.2 -4.4,-5.5 -4.8,-5.8 -5.1,-6 -5.4,-6.3 -5.6,-6.6 -5.8,-6.9 -5.8,-7.2 -5.9,-7.5 -6,-7.8 -6.1,-8.1 -6.3,-8.4 -6.5,-8.7 -6.7,-9 -6.9,-9.3 -7.1,-9.6 -7.2,-9.8 -7.3,-10.1 -7.4,-10.4 -7.4,-10.8 -7.3,-11.1 -7.3,-11.4 -7.3,-11.8 -7.2,-12.1 -7.1,-12.4 -7.1,-12.7 -7,-13.1 -7,-13.4 -7,-13.7 -6.8,-14 -6.7,-14.4 -6.4,-14.7 -6.1,-15.1 -5.7,-15.5 -5.3,-15.9 -5,-16.2 -4.7,-16.6 -4.5,-16.9 -4.4,-17.3C0.7,-13.8 0.7,-13.8 4.4,-18.7L4.4,-18.4 4.5,-18.1 4.7,-17.8 4.9,-17.6 5.2,-17.3 5.5,-17 5.7,-16.8 5.9,-16.5 6,-16.2 6.1,-15.9 6,-15.6 6,-15.2 6,-14.9 6,-14.6 6,-14.3 6,-14 6,-13.7 6,-13.3 6,-13 6,-12.7 5.9,-12.4 5.8,-12 5.6,-11.7 5.4,-11.3 5.2,-11 5,-10.6 4.8,-10.2 4.6,-9.9 4.5,-9.5 4.4,-9.2 4.3,-8.9 4.3,-8.6 4.2,-8.2 4,-7.8 3.7,-7.5 3.4,-7.1 3.1,-6.7 2.8,-6.4 2.6,-6 2.4,-5.6 2.3,-5.3 2.2,-5 2.2,-4.6 2.1,-4.3 1.8,-3.9 1.5,-3.5 1.2,-3.2 1,-2.8 0.8,-2.4 0.7,-2.1 0.7,-1.8 0.7,-1.4 0.5,-1.1 0.4,-0.7 0.3,-0.4 0.3,0Z', RK_VEIN = 'M0,0 -0.1,-0.3 -0.1,-0.6 -0.1,-1 -0.2,-1.3 -0.2,-1.6 -0.3,-1.9 -0.3,-2.2 -0.4,-2.6 -0.4,-2.9 -0.4,-3.2 -0.5,-3.5 -0.5,-3.9 -0.5,-4.2 -0.6,-4.5 -0.6,-4.8 -0.6,-5.1 -0.6,-5.5 -0.7,-5.8 -0.7,-6.1 -0.7,-6.4 -0.7,-6.8 -0.7,-7.1 -0.7,-7.4 -0.7,-7.7 -0.7,-8 -0.8,-8.4 -0.8,-8.7 -0.8,-9 -0.8,-9.3 -0.8,-9.6 -0.7,-10 -0.7,-10.3 -0.7,-10.6 -0.7,-10.9 -0.7,-11.2 -0.7,-11.6 -0.7,-11.9 -0.7,-12.2 -0.6,-12.5 -0.6,-12.9 -0.6,-13.2 -0.6,-13.5 -0.5,-13.8 -0.5,-14.1 -0.5,-14.5 -0.4,-14.8 -0.4,-15.1 -0.4,-15.4 -0.3,-15.8 -0.3,-16.1 -0.2,-16.4 -0.2,-16.7 -0.1,-17 -0.1,-17.4 -0.1,-17.7 0,-18';
  function rankLogo(t, size, extraCls, lv) {
    var T = TIERS[t], u = 'rk' + (++RSEQ);
    function P(n) { return (Math.round(n * 100) / 100).toString(); }
    function poly(n, r, rot, cx, cy) { var o = []; for (var i = 0; i < n; i++) { var a = ((rot || 0) + i * 360 / n - 90) * Math.PI / 180; o.push([(cx == null ? 60 : cx) + Math.cos(a) * r, (cy == null ? 60 : cy) + Math.sin(a) * r]); } return o; }
    function D(ps) { return 'M' + ps.map(function (q) { return P(q[0]) + ' ' + P(q[1]); }).join('L') + 'Z'; }
    function hx(c) { return [1, 3, 5].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
    function mix(a, b, k) { var A = hx(a), B = hx(b); return '#' + A.map(function (v, i) { var x = Math.round(v + (B[i] - v) * k); return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }
    function shade(v) { var st = [T.f, T.d, T.m, T.l, '#ffffff']; v = Math.max(0, Math.min(.999, v)) * 4; var i = Math.floor(v); return mix(st[i], st[i + 1], v - i); }
    /* facettes éclairées d'en haut à gauche selon leur orientation */
    function facets(polys, cx, cy, alt) {
      var o = '';
      polys.forEach(function (p, i) {
        var x = 0, y = 0; p.forEach(function (q) { x += q[0]; y += q[1]; }); x = x / p.length - cx; y = y / p.length - cy;
        var d = (x * -.55 + y * -.83) / (Math.hypot(x, y) || 1);
        o += '<path d="' + D(p) + '" fill="' + shade(.5 + .36 * d * (p.ring % 2 ? -.7 : 1) + (alt && i % 2 ? -.12 : 0) + (p.lift || 0)) + '"/>';
      });
      return o + polys.map(function (p) { return '<path d="' + D(p) + '" fill="none" stroke="' + T.l + '" stroke-opacity=".45" stroke-width=".55" stroke-linejoin="round"/>'; }).join('');
    }
    function ringCut(outer, scales, alt, tableLift) {
      var rings = scales.map(function (k) { return outer.map(function (q) { return [60 + (q[0] - 60) * k, 60 + (q[1] - 60) * k]; }); }), polys = [], n = outer.length;
      for (var r = 0; r < rings.length - 1; r++) for (var i = 0; i < n; i++) { var p = [rings[r][i], rings[r][(i + 1) % n], rings[r + 1][(i + 1) % n], rings[r + 1][i]]; p.ring = r; polys.push(p); }
      var tb = rings[rings.length - 1]; tb.ring = 0; tb.lift = tableLift; polys.push(tb);
      return facets(polys, 60, 60, alt);
    }
    function starPts(n, r1, r2) { var o = []; for (var i = 0; i < n * 2; i++) { var a = (i * 180 / n - 90) * Math.PI / 180, r = i % 2 ? r2 : r1; o.push([60 + Math.cos(a) * r, 60 + Math.sin(a) * r]); } return o; }
    var M = 'url(#m' + u + ')', b = '';
    var defs = '<linearGradient id="m' + u + '" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="' + T.l + '"/><stop offset=".45" stop-color="' + T.m + '"/><stop offset="1" stop-color="' + T.d + '"/></linearGradient>' +
      '<radialGradient id="p' + u + '" cx=".38" cy=".28" r=".95"><stop offset="0" stop-color="' + T.m + '"/><stop offset=".5" stop-color="' + T.d + '"/><stop offset="1" stop-color="' + T.f + '"/></radialGradient>' +
      '<linearGradient id="h' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="g' + u + '"><stop offset="0" stop-color="' + T.m + '" stop-opacity=".75"/><stop offset="1" stop-color="' + T.m + '" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="s' + u + '" x1=".2" y1="0" x2=".6" y2=".7"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
      '<linearGradient id="f' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6dc"/><stop offset=".5" stop-color="' + T.m + '"/><stop offset="1" stop-color="' + (T.a || T.d) + '"/></linearGradient>';
    var div = T.div > 1 ? Math.max(1, Math.min(3, lv || 3)) : 3, sc = [0, .78, .89, 1][div];
    // couronne : flammes (Légende), éclats, cadre extérieur dès le Diamant
    if (t === 6) for (var f = 0; f < 16; f++) { var lg = f % 2 === 0, r2 = lg ? 58 : 51;
      b += '<path transform="rotate(' + (f * 22.5) + ' 60 60)" d="M60 ' + (60 - r2) + 'C64.5 21 64 28 60 32C56 28 55.5 21 60 ' + (60 - r2) + 'Z" fill="' + (lg ? T.a : T.m) + '"/>'; }
    var ns = [6, 6, 8, 12, 12, 12, 12][t], maxR = [44, 49, 52, 55, 56, 56, 56][t];
    for (var i = 0; i < ns; i++) { var lg2 = i % 2 === 0 || ns === 6, r1 = 34, re = lg2 ? maxR : 46; re = r1 + (re - r1) * sc;
      b += '<path transform="rotate(' + (i * 360 / ns + (ns === 6 ? 30 : 0)) + ' 60 60)" d="M56 ' + (60 - r1) + 'L60 ' + P(60 - re) + 'L64 ' + (60 - r1) + 'Z" fill="' + (t === 5 && lg2 ? T.a : lg2 ? T.l : T.m) + '" stroke="' + T.d + '" stroke-width=".8" stroke-linejoin="round"/>'; }
    if (t >= 4) b += '<path d="' + D(poly(6, 44, 0)) + '" fill="none" stroke="' + (T.a || T.m) + '" stroke-width="2.2" stroke-linejoin="round"/>';
    var plate = D(poly(6, 39, 0));
    b += '<path d="' + plate + '" fill="' + M + '" stroke="' + T.d + '" stroke-width="1.4" stroke-linejoin="round"/><path d="' + D(poly(6, 33, 0)) + '" fill="url(#p' + u + ')"/>';
    b += '<circle cx="60" cy="60" r="' + (t === 6 ? 27 : 25) + '" fill="url(#g' + u + ')"/>';
    if (t === 6) {   // la fleur du médaillon, aux couleurs de la Légende
      var fl = '';
      for (var q = 0; q < 5; q++) fl += '<g transform="rotate(' + (q * 72 + 36) + ') scale(.62)"><path d="' + RK_PETAL + '" fill="' + T.m + '" opacity=".95"/></g>';
      for (q = 0; q < 5; q++) fl += '<g transform="rotate(' + (q * 72) + ')"><path d="' + RK_PETAL + '" fill="url(#f' + u + ')" stroke="' + T.d + '" stroke-width=".58" stroke-linejoin="bevel"/><path d="' + RK_VEIN + '" fill="none" stroke="' + T.d + '" stroke-width=".3" opacity=".3"/></g>';
      fl += '<g stroke="#fff6dc" stroke-width=".5" stroke-linecap="round">' + [0, 72, 144, 216, 288].map(function (an) { return '<path transform="rotate(' + an + ')" d="M0 -2.2V-5"/>'; }).join('') + '</g><g fill="#fff6dc"><circle r="2.2"/>' +
        [0, 72, 144, 216, 288].map(function (an) { return '<circle transform="rotate(' + an + ')" cy="-5" r="1"/>'; }).join('') + '</g>';
      b += '<g transform="translate(60 60) scale(1.3)" style="filter:drop-shadow(0 .8px 0 ' + T.f + ')">' + fl + '</g>';
    } else {
      var out, st;
      if (t === 0) { out = poly(16, 20, 11.25); st = ringCut(out, [1, .7, .42], true, .12); }                 // brillant rond
      else if (t === 1) { out = poly(8, 20, 22.5); st = ringCut(out, [1, .74, .5], false, .32); }             // octogone à degrés
      else if (t === 2) { out = [[60, 38], [71, 49], [82, 60], [71, 71], [60, 82], [49, 71], [38, 60], [49, 49]]; st = ringCut(out, [1, .62, .3], true, .32); }   // princesse
      else if (t === 3) { out = poly(12, 21, 0).map(function (p, i) { return i % 2 ? [60 + (p[0] - 60) * .87, 60 + (p[1] - 60) * .87] : p; }); st = ringCut(out, [1, .66, .36], true, .05); }   // hexagone
      else if (t === 4) { out = starPts(8, 23, 15); st = ringCut(out, [1, .62, .3], true, .25); }             // étoile
      else {                                                                                                  // taille rose
        var o12 = poly(12, 21, 0), i12 = poly(12, 12, 15), fs = [];
        for (var j = 0; j < 12; j++) { var f1 = [o12[j], o12[(j + 1) % 12], i12[j]], f2 = [i12[j], o12[(j + 1) % 12], i12[(j + 1) % 12]], f3 = [i12[j], i12[(j + 1) % 12], [60, 60]];
          f1.ring = 0; f2.ring = 1; f3.ring = 0; f3.lift = .15; fs.push(f1, f2, f3); }
        out = o12; st = facets(fs, 60, 60, true);
      }
      b += '<path d="' + D(out) + '" fill="none" stroke="' + T.f + '" stroke-width="5.4" stroke-linejoin="round"/><path d="' + D(out) + '" fill="none" stroke="' + M + '" stroke-width="3.2" stroke-linejoin="round"/>' +
        st + '<path d="' + D(out) + '" fill="url(#s' + u + ')" opacity=".55"/><path d="' + D(out) + '" fill="none" stroke="' + T.f + '" stroke-width="1" stroke-linejoin="round"/>';
    }
    // étincelle
    if (t >= 2) { var x0 = 72, y0 = 46, r0 = t >= 4 ? 5 : 4.2, k0 = r0 * .18;
      b += '<path d="M' + x0 + ' ' + P(y0 - r0) + 'Q' + P(x0 + k0) + ' ' + P(y0 - k0) + ' ' + P(x0 + r0) + ' ' + y0 + 'Q' + P(x0 + k0) + ' ' + P(y0 + k0) + ' ' + x0 + ' ' + P(y0 + r0) + 'Q' + P(x0 - k0) + ' ' + P(y0 + k0) + ' ' + P(x0 - r0) + ' ' + y0 + 'Q' + P(x0 - k0) + ' ' + P(y0 - k0) + ' ' + x0 + ' ' + P(y0 - r0) + 'Z" fill="#fff"/>'; }
    b += '<path d="' + plate + '" fill="url(#h' + u + ')" opacity=".3"/>';
    // banderole du niveau
    if (lv && T.div > 1) {
      b += '<path d="M20 101H32V120H20L25 110.5Z" fill="' + T.d + '" stroke="' + T.f + '" stroke-width="1.1" stroke-linejoin="round"/><path d="M100 101H88V120H100L95 110.5Z" fill="' + T.d + '" stroke="' + T.f + '" stroke-width="1.1" stroke-linejoin="round"/>' +
        '<path d="M28 97H92V116H28Z" fill="' + M + '" stroke="' + T.f + '" stroke-width="1.3" stroke-linejoin="round"/><path d="M28 97H92V103H28Z" fill="#fff" opacity=".25"/>' +
        '<text x="60" y="106.5" dy=".36em" text-anchor="middle" fill="' + T.f + '" style="font:900 16px Outfit,system-ui,sans-serif;letter-spacing:1px">' + ['', 'III', 'II', 'I'][div] + '</text>';
    }
    return '<svg class="rlogo' + (extraCls ? ' ' + extraCls : '') + '" viewBox="0 0 120 124" width="' + size + '" height="' + size + $v('" role="img" aria-label="Rang ') + T.nom + (lv && T.div > 1 ? ' ' + ['', 'III', 'II', 'I'][div] : '') + '"><defs>' + defs + '</defs>' +
      '<g style="filter:drop-shadow(0 ' + Math.max(1, size / 50).toFixed(1) + 'px 0 #0009)">' + b + '</g></svg>';
  }
  function divPips(R) { return R.tier.div > 1 ? R.tier.div - ROMAN.indexOf(R.div) : 0; }
  function rankBadge(pts, size) { var R = rankInfo(pts || 0); return '<span class="rbadge" title="' + esc(R.name) + ' · ' + R.pts + ' Elo">' + rankLogo(R.t, size || 22) + '<b>' + esc(R.name) + '</b></span>'; }
  /* Applique le résultat d'un match classé (une seule fois par match). */
  function applyRank(res, oppRating, matchId) {
    var r = rankLoad(), before = rankInfo(r.pts);
    if (matchId && (r.done || []).indexOf(matchId) >= 0) return null;
    var score = res === 'win' ? 1 : res === 'loss' ? 0 : .5;
    var rp = rankPoints(r.pts, oppRating, score, r.streak), delta = rp.delta;
    r.streak = score === 1 ? (r.streak || 0) + 1 : 0;
    var pts = Math.max(0, r.pts + delta);
    delta = pts - r.pts; r.pts = pts; r.games = (r.games || 0) + 1; r.best = Math.max(r.best || 0, pts);
    if (matchId) r.done = (r.done || []).concat([matchId]).slice(-40);
    save(rankKey(), r);
    var after = rankInfo(pts);
    return { delta: delta, bonus: rp.bonus, streak: r.streak, opp: oppRating, before: before, after: after, up: after.t > before.t || (after.t === before.t && after.lo > before.lo) };
  }
  function renderRanks() {
    var rr = rankLoad(), me0 = rankInfo(rr.pts), T0 = me0.tier, nextT = TIERS[me0.t + 1];
    /* Où j'en suis : l'emblème en grand, le métier, la jauge jusqu'à la division (ou au rang) suivante. */
    var toNext = me0.hi != null ? Math.max(0, Math.ceil(me0.hi - rr.pts)) : 0;
    var nextName = me0.hi == null ? '' : (me0.tier.div > 1 && me0.div !== 'I' ? T0.nom + ' ' + ROMAN[ROMAN.indexOf(me0.div) - 1] : (nextT ? nextT.nom + (nextT.div > 1 ? ' III' : '') : ''));
    var cur = '<section class="rkme" style="--rk:' + T0.m + ';--rkl:' + T0.l + ';--rkd:' + T0.d + '">' +
      '<div class="rkme-logo">' + rankLogo(me0.t, 150, '', divPips(me0)) + '</div>' +
      $v('<div class="rkme-tx"><span class="rkme-kick">Ton rang</span><h2>') + esc(me0.name) + '</h2><p class="rkme-role">' + esc(T0.role) + '</p>' +
        '<div class="rkme-elo"><b>' + rr.pts + $v('</b><span>Elo</span><small>Meilleure cote : ') + (rr.best || rr.pts) + '</small></div>' +
        (me0.hi != null ? '<div class="rkme-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + me0.pct + '"><i style="width:' + Math.max(3, me0.pct) + '%"></i></div>' +
          $v('<p class="rkme-next">Encore <b>') + toNext + $v(' Elo</b> pour passer ') + esc(nextName) + '</p>'
          : $v('<p class="rkme-next">Tu es au sommet : il n’y a pas plus haut que Légende.</p>')) +
      '</div></section>';
    /* L'échelle : les sept métiers, du premier dessin au sommet. */
    var steps = TIERS.map(function (T, t) {
      var nx = TIERS[t + 1], range = t === 0 ? $v('moins de ') + nx.min : T.min + (nx ? '–' + (nx.min - 1) : '+');
      return '<li class="rkstep' + (t === me0.t ? ' cur' : '') + (t > me0.t ? ' locked' : '') + '" style="--rk:' + T.m + '">' + rankLogo(t, 74) +
        '<b>' + esc(T.nom) + '</b><span class="rkstep-role">' + esc(T.role) + '</span><span class="rkstep-elo">' + range + ' Elo' + (T.div > 1 ? ' · III, II, I' : '') + '</span>' +
        (t === me0.t ? $v('<em>Toi</em>') : '') + '</li>';
    }).join('');
    var ladder = $v('<section class="panel rkladder"><h2>Les sept rangs</h2><p class="sub">Chaque rang a sa pierre et trois niveaux (III, II puis I), sauf la Légende. Tout le monde part de 100 Elo.</p><ol class="rksteps">') + steps + '</ol></section>';
    return head($v('Rangs'), $v('Ta cote Elo monte après chaque victoire en Duel classé ou en 2v2, et baisse après chaque défaite.')) + cur + ladder;
  }


  /* ================================================================== */
  /* Écrans                                                              */
  /* ================================================================== */
  var ICONS = {
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    send: '<path d="M4 12l16-8-6 16-2.5-6.5z"/>',
    draw: '<rect x="6" y="3" width="12" height="17" rx="2"/><path d="M12 8v7M8.5 11.5h7"/>',
    tuto: '<path d="M2 7l10-4 10 4-10 4z"/><path d="M6 9v5c0 2 3 3.5 6 3.5s6-1.5 6-3.5V9"/><path d="M22 7v6"/>',
    rewards: '<path d="M20 12v9H4v-9"/><path d="M2 7h20v5H2zM12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"/>',
    duel: '<path d="M5 3l7 7M3 5l2-2M12 10l2 2-2 2-2-2M19 3l-7 7M21 5l-2-2M12 10"/><path d="M4 20l5-5M20 20l-5-5M3 18l3 3M21 18l-3 3"/>',
    friendly: '<circle cx="8" cy="8" r="3.2"/><circle cx="16.5" cy="9" r="2.6"/><path d="M2.5 20c.6-3.6 2.8-5.6 5.5-5.6s4.9 2 5.5 5.6M14 15.2c.8-.5 1.6-.8 2.5-.8 2.3 0 4.2 1.7 4.7 4.8"/>',
    deck: '<rect x="3" y="6" width="11" height="15" rx="2"/><path d="M7 3h10a2 2 0 0 1 2 2v13"/>',
    rules: '<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v17H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 21.5V4.5M8 7h8M8 11h6"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
    home: '<path d="M3 11 12 3l9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    log: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    ranks: '<path d="M12 2 20 6v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/><path d="m8.5 12 3.5-3 3.5 3M8.5 15.5l3.5-3 3.5 3"/>'
  };
  function icon(k) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[k] + '</svg>'; }
  function head(title, sub) {
    return $v('<header class="ahead"><button class="backbtn" data-act="go" data-s="menu" aria-label="Retour au menu Arena">') + icon('back') + '</button>' +
      '<div><span class="kicker">SAKUGAME / ARENA</span><h1>' + esc(title) + '</h1>' + (sub ? '<p class="sub">' + esc(sub) + '</p>' : '') + '</div></header>';
  }
  function deckSummary(n) {
    var list = deckIdx(n), om = ownedMap(), out = list.filter(function (i) { return !isOwned(i, om); }).length;
    var fams = list.filter(function (i) { return A.familyOfDef(POOL[i]); }).length;
    return { n: list.length, out: out, fams: fams, ok: list.length === NEED() };
  }
  function deckPicker(act) {
    return '<div class="deckpick">' + UI.decks.decks.map(function (d, n) {
      var s = deckSummary(n);
      return '<button class="dpk' + (UI.decks.active === n ? ' on' : '') + (s.ok ? '' : ' bad') + '" data-act="' + act + '" data-n="' + n + '"><b>' + esc(d.name) + '</b><span>' + s.n + '/' + NEED() + $v(' cartes</span>') +
        (s.out ? '<em>' + s.out + $v(' hors collection</em>') : '') + '</button>';
    }).join('') + '</div>';
  }

  function modeSeg(cls, keys, cur) {
    keys = keys || ['classic', 'quick']; cur = cur || fmt();
    return '<div class="seg modeseg' + (cls ? ' ' + cls : '') + $v('" role="group" aria-label="Mode de jeu">') + keys.map(function (k) {
      return '<button data-act="fmt" data-v="' + k + '" class="' + (cur === k ? 'on' : '') + '" aria-pressed="' + (cur === k) + '">' + FMT[k].nom + '<small>' + (FMT[k].team ? FMT[k].n + $v(' cartes chacun · ') : FMT[k].n + $v(' cartes · ')) + FMT[k].cols + $v(' cases</small></button>');
    }).join('') + '</div>';
  }
  /* Mode choisi dans chaque bloc du menu (Duel classé / IA : Classique ou Rapide ; 2v2 : normal ou Rapide). */
  function duelFmt() { return SET.duelMode === 'quick' || SET.duelMode == null && FMT[rankedFmt()].base === 'quick' ? 'quick' : 'classic'; }
  function teamFmt() { return SET.teamMode === 'teamq' ? 'teamq' : 'team'; }
  function rankedFmt() { return FMT[SET.rankedMode] ? SET.rankedMode : 'classic'; }
  function casualPick() { return ['easy', 'normal', 'hard'].indexOf(SET.level) >= 0 ? SET.level : 'normal'; }
  function deckOk(f) { var d = UI.store && UI.store[f]; if (!d) return false; return keysToIdx(d.decks[d.active].cards).length === FMT[f].n; }
  function deckName(f) { var d = UI.store && UI.store[f]; return d ? d.decks[d.active].name : ''; }
  function canLogin() { return !!(HOST && HOST.login && !me().signedIn); }
  function canOnline() { var m = me(); return !!(m.signedIn && HOST && HOST.rpc && db()); }
  function renderMenu() {
    var m = me(), f = fmt(), n = UI.decks.active, s = deckSummary(n), list = deckIdx(n);
    var h = load(histKey(), []), ranked = h.filter(function (x) { return x.kind === 'ranked' || x.kind === 'team'; }), wins = ranked.filter(function (x) { return x.res === 'win'; }).length;
    var SV = UI.srv && UI.srv.who === UI.who && !UI.srv.err && typeof UI.srv.games === 'number' ? UI.srv : null;
    if (SV) { ranked = { length: SV.games }; wins = SV.wins || 0; }
    var rate = ranked.length ? Math.round(wins / ranked.length * 100) + $v(' %') : '—', RK = rankInfo(rankLoad().pts);
    var counts = {}; list.forEach(function (i) { var r = POOL[i].rarity; counts[r] = (counts[r] || 0) + 1; });
    var bar = RARITY_ORDER.filter(function (r) { return counts[r]; }).map(function (r) { return '<span style="width:' + (counts[r] / NEED() * 100) + '%;background:var(--' + r + ')"></span>'; }).join('');
    // Aperçu du deck : les cartes Arena en miniature, rangées par rareté.
    var shown = list.slice().sort(function (a, b) { return RARITY_ORDER.indexOf(POOL[a].rarity) - RARITY_ORDER.indexOf(POOL[b].rarity); }).slice(0, 10);
    var minis = shown.map(function (i) { return '<span class="mmini" data-act="sheet" data-i="' + i + '" title="' + esc(POOL[i].name) + '">' + cardFace(POOL[i], {}) + '</span>'; }).join('');
    for (var k = shown.length; k < Math.min(10, NEED()); k++) minis += '<span class="mmini empty"></span>';
    var lvk = SET.level || 'normal', df = duelFmt(), tf = teamFmt(), online = canOnline();
    function link(key, title, desc) {
      return '<button class="mlink" data-act="go" data-s="' + key + '"><span class="ti">' + icon(key) + '</span><span class="tx"><b>' + title + '</b><span>' + desc + '</span></span><span class="arr" aria-hidden="true">›</span></button>';
    }
    function seg(g, keys, cur) {
      return $v('<div class="seg modeseg" role="group" aria-label="Mode">') + keys.map(function (k) {
        return '<button data-act="mmfmt" data-g="' + g + '" data-v="' + k + '" class="' + (cur === k ? 'on' : '') + '" aria-pressed="' + (cur === k) + '">' + FMT[k].nom + '<small>' + (FMT[k].team ? FMT[k].n + $v(' cartes chacun · ') : FMT[k].n + $v(' cartes · ')) + FMT[k].cols + $v(' cases</small></button>'); }).join('') + '</div>';
    }
    function playBtn(act, f2, label, extra) {
      var ok = deckOk(f2), dis = !online || !ok;
      return '<button class="primary bigplay" data-act="' + (online || !canLogin() ? act : 'login') + '" data-v="' + f2 + '"' + (dis && (online || !canLogin()) ? ' disabled' : '') + '>' + (!online ? $v('Connecte-toi pour jouer en ligne') : !ok ? $v('Ton deck ') + FMT[f2].nom + $v(' doit compter ') + FMT[f2].n + $v(' cartes') : label + $v(' <small>avec ') + esc(deckName(f2)) + '</small>') + '</button>' + (extra || '');
    }
    var levels = $v('<div class="seg lvseg" role="group" aria-label="Difficulté">') + ['easy', 'normal', 'hard'].map(function (k) {
      return '<button data-act="level" data-v="' + k + '" class="' + (lvk === k ? 'on' : '') + '">' + LEVEL_FR[k] + '</button>'; }).join('') + '</div>';
    var ftabs = $v('<div class="dtabs mtabs ftabs" role="group" aria-label="Mode du deck">') + ['classic', 'quick', 'team', 'teamq'].map(function (k) {
      return '<button class="' + (k === f ? 'on' : '') + '" data-act="fmt" data-v="' + k + '">' + FMT[k].nom + '</button>'; }).join('') + '</div>';
    var tabs = $v('<div class="dtabs mtabs" role="group" aria-label="Deck">') + UI.decks.decks.map(function (d, k) {
      var sk = deckSummary(k);
      return '<button class="' + (k === n ? 'on' : '') + '" data-act="pickactive" data-n="' + k + '">' + esc(d.name) + ' <small' + (sk.ok ? '' : ' class="bad"') + '>' + sk.n + '/' + NEED() + '</small></button>'; }).join('') + '</div>';
    return '<div class="amenu">' +
      '<section class="hero"><div class="herotx"><span class="kicker">SAKUGAME / ARENA' + (/\/test\//.test(location.pathname) ? $v(' <i class="testtag">version test</i>') : '') + '</span><h1>Arena</h1>' +
        $v('<p class="sub">Parties classées en 1v1 ou en 2v2, ou parties libres contre l’IA et entre amis. Élimine toutes les cartes adverses.</p></div>') +
        '<button class="herorank" data-act="go" data-s="ranks" style="--rk:' + RK.tier.m + ';--rkl:' + RK.tier.l + '">' + rankLogo(RK.t, 64, '', divPips(RK)) + $v('<span class="hrk"><span class="kicker">Rang · ') + (m.signedIn ? esc(m.name) : $v('invité')) + '</span><b>' + esc(RK.name) + '</b>' +
          '<span class="rbar2"><i style="width:' + RK.pct + '%"></i></span><small>' + RK.pts + ' Elo' + (RK.hi != null ? ' / ' + RK.hi : '') + ' · ' + ranked.length + $v(' partie') + (ranked.length > 1 ? 's' : '') + (ranked.length > 1 ? $v(' classées') : $v(' classée')) + (ranked.length ? ', ' + rate + $v(' de victoires') : '') + '</small></span></button></section>' +
      (tutoDone() ? '' : $v('<div class="tbanner"><span><b>Première fois dans Arena ?</b> Le tutoriel t’explique les bases en 9 étapes.</span><button class="primary" data-act="go" data-s="tuto">Suivre le tutoriel</button><button class="linkbtn" data-act="tutoquit">Plus tard</button></div>')) +
      (UI.mm ? $v('<button class="resume" data-act="go" data-s="search">Recherche en cours · ') + esc(FMT[UI.mm.fmt].nom) + $v(' — revenir</button>') : '') +
      (UI.net && !UI.mm ? '<button class="resume" data-act="go" data-s="friendly">' + (UI.net.room && UI.net.room.arena && UI.net.room.arena.party ? $v('Équipe 2v2') : $v('Salon Amical')) + $v(' en cours · ') + esc(UI.net.code) + $v(' — revenir</button>') : '') +
      (UI.st && !UI.st.over ? $v('<button class="resume" data-act="resume">Partie en cours — reprendre</button>') : '') +
      '<div class="mgrid2"><div class="mcol">' +
        (function () {
          var rf = rankedFmt(), F = FMT[rf], ok = deckOk(rf), cp = casualPick();
          var opts = ['classic', 'quick', 'team', 'teamq'].map(function (k) { return '<option value="' + k + '"' + (k === rf ? ' selected' : '') + '>' + FMT[k].nom + '</option>'; }).join('');
          var copts = [['easy', $v('Facile')], ['normal', 'Normal'], ['hard', $v('Difficile')]].map(function (o) {
            return '<option value="' + o[0] + '"' + (o[0] === cp ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('');
          var hint = F.team ? $v('Chacun apporte ') + F.n + $v(' cartes au deck de l’équipe et joue un des deux coups à chaque tour.') : F.n + $v(' cartes · ') + F.cols + $v(' cases, contre un joueur de cote proche.');
          var label = !online ? $v('Connecte-toi pour jouer') : !ok ? $v('Deck ') + F.nom + $v(' incomplet') : $v('Jouer');
          if (cp === 'friendly') cp = SET.level || 'normal';
          var cf = duelFmt(), cok = deckOk(cf);
          return '<section class="mplay"><span class="bgico" aria-hidden="true">' + icon('duel') + '</span>' +
            '<div class="mtop"><span class="ti">' + icon('duel') + $v('</span><span class="tx"><b>Partie classée</b><span>En ligne, contre des joueurs de ton niveau. Ta cote Elo change à la fin.</span></span></div>') +
            '<div class="playrow"><button class="primary bigplay" data-act="' + (online || !canLogin() ? 'mmstart' : 'login') + '" data-v="' + rf + '"' + (online && ok || (!online && canLogin()) ? '' : ' disabled') + '>' + label + (online && ok ? $v(' <small>classé · ') + esc(deckName(rf)) + '</small>' : '') + '</button>' +
            $v('<label class="msel"><span>Mode</span><select id="rankmode" aria-label="Mode de la partie classée">') + opts + '</select></label></div>' +
            '<p class="mhint">' + hint + (ok ? '' : $v(' Ton deck ') + F.nom + $v(' doit compter ') + F.n + $v(' cartes.')) + '</p>' +
            (F.team ? '<button class="ghostbtn wide2" data-act="partycreate" data-v="' + rf + '"' + (online && ok ? '' : ' disabled') + $v('>Jouer avec un ami dans ton équipe</button>') : '') + '</section>' +
            '<section class="mplay mcasual"><div class="mtop"><span class="ti">' + icon('friendly') + $v('</span><span class="tx"><b>Partie libre</b><span>Ne compte pas pour le classement.</span></span></div>') +
            '<div class="casualgrid">' +
              $v('<div class="chalf"><span class="kicker">Contre l’IA</span>') +
                '<button class="primary bigplay casual" data-act="casualgo" data-v="train"' + (cok ? '' : ' disabled') + '>' + (cok ? $v('Entraînement <small>') + FMT[cf].nom + ' · ' + esc(deckName(cf)) + '</small>' : $v('Deck ') + FMT[cf].nom + $v(' incomplet')) + '</button>' +
                $v('<label class="msel"><span>Difficulté</span><select id="casualmode" aria-label="Difficulté de l’entraînement">') + copts + '</select></label></div>' +
              $v('<div class="chalf"><span class="kicker">Entre amis</span>') +
                $v('<button class="primary bigplay casual friend" data-act="casualgo" data-v="friendly">Amical <small>avec un code de salon</small></button>') +
                $v('<p class="mhint">Crée un salon et donne le code à ton ami, ou rejoins le sien.</p></div>') +
            '</div></section>';
        })() +
        '<nav class="mlinks">' + link('tuto', $v('Tutoriel'), $v('Apprendre à jouer en 9 étapes')) + link('rewards', $v('Récompenses'), $v('Paliers de la semaine et top 500 du mois')) + link('ranks', $v('Rangs'), $v('Les 7 rangs et ta progression')) + link('rules', $v('Règles'), $v('Comment jouer, statuts et capacités')) + link('history', $v('Historique'), $v('Tes derniers combats et ton bilan')) + link('settings', $v('Paramètres'), $v('Animations et vitesse de l’IA')) + '</nav>' +
      '</div><div class="mcol">' +
        $v('<section class="mdeck"><span class="kicker">Decks · ') + FMT[f].nom + ' (' + NEED() + $v(' cartes') + (FMT[f].team ? $v(' par joueur') : '') + ')</span>' + ftabs + tabs +
          '<div class="mminis">' + minis + '</div><span class="rbar">' + bar + '</span>' +
          '<span class="mdfoot"><small>' + (s.out ? s.out + $v(' carte') + (s.out > 1 ? 's' : '') + $v(' hors collection') : (s.ok ? $v('Prêt pour le combat') : $v('Deck incomplet : ') + s.n + '/' + NEED())) + '</small>' +
          $v('<button class="cta" data-act="go" data-s="deck">Modifier mes decks <span aria-hidden="true">→</span></button></span></section>') +
        rewardsCard() +
      '</div></div></div>';
  }

  function sortKey() { return UI.sort || (SET && SET.deckSort) || 'name'; }
  window.addEventListener('scroll', function () {
    var b = document.querySelector('.totop'), sec = document.querySelector('.poolsec'); if (!b || !sec) return;
    b.hidden = sec.getBoundingClientRect().top > -500;
  }, { passive: true });
  /* Recherche tolérante : accents, ponctuation, ordre des mots et voyelles longues (Gokuu / Goku, Shouto / Shoto). */
  function fold(s) { return norm(s).replace(/ou/g, 'o').replace(/uu/g, 'u').replace(/oo/g, 'o'); }
  /* Liste des cartes de l'écran Deck : filtres, puis tri. */
  function poolList(chosen, om) {
    var q = fold(UI.search), mine = UI.colMode === 'mine' && om, ids = siteIds();
    var list = POOL.map(function (d, i) { return { d: d, i: i }; }).filter(function (o) {
      if (ids.length && !ids[o.i] && !chosen.has(o.i)) return false;   // doublon (Frieza / Freeza…) : aucune carte du site, donc jamais possédable
      if (mine && !isOwned(o.i, om)) return false;
      if (UI.hideChosen && chosen.has(o.i)) return false;
      if (UI.rarity !== 'all' && o.d.rarity !== UI.rarity) return false;
      if (UI.series !== 'all' && o.d.series !== UI.series) return false;
      if (q && !q.split(' ').every(function (w) { return fold(o.d.name + ' ' + o.d.series).indexOf(w) >= 0; })) return false;
      return true;
    });
    var so = sortKey(), byName = function (a, b) { return String(a.d.name).localeCompare(String(b.d.name), 'fr'); };
    // Rareté décroissante : spéciale, mythique, légendaire… jusqu'à peu commune.
    if (so === 'rarity') list.sort(function (a, b) { return RARITY_ORDER.indexOf(a.d.rarity) - RARITY_ORDER.indexOf(b.d.rarity) || byName(a, b); });
    else if (so === 'power') list.sort(function (a, b) { return ((b.d.pv || 0) + (b.d.atk || 0)) - ((a.d.pv || 0) + (a.d.atk || 0)) || byName(a, b); });
    else if (so === 'series') list.sort(function (a, b) { return String(a.d.series).localeCompare(String(b.d.series), 'fr') || byName(a, b); });
    else list.sort(byName);
    return list;
  }
  function poolCardHtml(o, chosen, om) {
    var own = isOwned(o.i, om);
    return '<div class="poolcard' + (chosen.has(o.i) ? ' chosen' : '') + (own ? '' : ' unowned') + '" data-act="pick" data-i="' + o.i + '">' + cardFace(o.d, {}) + (own ? '' : $v('<span class="nown">non possédée</span>')) +
      '<button class="infob" data-act="sheet" data-i="' + o.i + $v('" title="Voir la fiche" aria-label="Voir la fiche de ') + esc(o.d.name) + '">i</button></div>';
  }
  /* Ajoute la tranche suivante de cartes sans redessiner la page (défilement continu). */
  function poolMore() {
    var g = document.querySelector('.poolgrid'); if (!g || UI.screen !== 'deck') return;
    var chosen = new Set(deckIdx(UI.editing)), om = ownedMap(), list = poolList(chosen, om), from = UI.limit;
    if (from >= list.length) return;
    UI.limit = Math.min(list.length, from + 120);
    g.insertAdjacentHTML('beforeend', list.slice(from, UI.limit).map(function (o) { return poolCardHtml(o, chosen, om); }).join(''));
    var mb = document.getElementById('poolmore');
    if (mb) { if (UI.limit >= list.length) mb.remove(); else mb.textContent = $v('Afficher ') + Math.min(120, list.length - UI.limit) + $v(' cartes de plus'); }
  }
  var poolObs = null;
  function watchPool() {
    if (poolObs) { poolObs.disconnect(); poolObs = null; }
    var mb = document.getElementById('poolmore');
    if (mb && 'IntersectionObserver' in window) {
      poolObs = new IntersectionObserver(function (en) { if (en.some(function (e) { return e.isIntersecting; })) { poolMore(); var m2 = document.getElementById('poolmore'); if (!m2 && poolObs) { poolObs.disconnect(); poolObs = null; } } }, { rootMargin: '600px 0px' });
      poolObs.observe(mb);
    }
  }

  function renderDeck() {
    var n = UI.editing, deck = deckIdx(n), chosen = new Set(deck), om = ownedMap();
    var NN = NEED(), need = NN - deck.length, counts = {};
    deck.forEach(function (i) { var r = POOL[i].rarity; counts[r] = (counts[r] || 0) + 1; });
    var deckRows = deck.map(function (i, k) {
      var d = POOL[i], f = A.familyOfDef(d), own = isOwned(i, om);
      return '<div class="deckrow' + (own ? '' : ' out') + '" data-act="deckrow" data-p="' + i + '"><img src="' + esc(d.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'">' +
        '<span class="nm">' + esc(d.name) + (own ? '' : $v(' <small>hors collection</small>')) + '</span>' + 
        '<button class="infob" data-act="sheet" data-i="' + i + $v('" title="Voir la fiche" aria-label="Voir la fiche de ') + esc(d.name) + '">i</button>' +
        '<button data-act="remove" data-i="' + k + $v('" title="Retirer">×</button></div>');
    }).join('') || $v('<div class="sub" style="padding:10px 0">Aucune carte : choisis-en ') + NN + $v(' dans la liste.</div>');
    var barSegs = RARITY_ORDER.filter(function (r) { return counts[r]; }).map(function (r) { return '<span style="width:' + (counts[r] / NN * 100) + '%;background:var(--' + r + ')"></span>'; }).join('');
    var countChips = RARITY_ORDER.filter(function (r) { return counts[r]; }).map(function (r) { return '<span style="color:var(--' + r + ')">' + RARITY_FR[r] + ' ' + counts[r] + '</span>'; }).join('');
    var list = poolList(chosen, om);
    var grid = list.slice(0, UI.limit).map(function (o) { return poolCardHtml(o, chosen, om); }).join('');
    var filtered = UI.search.trim() || UI.rarity !== 'all' || UI.series !== 'all' || UI.hideChosen;
    var sorts = [['name', $v('Nom (A → Z)')], ['rarity', $v('Rareté')], ['power', $v('Puissance (PV + ATK)')], ['series', $v('Série')]];
    var nOwned = om ? ownedCount(om) : 0;
    return head($v('Deck'), $v('Compose tes decks de combat. Ils sont enregistrés automatiquement sur cet appareil.')) +
      '<div class="builder"><aside class="panel">' + modeSeg('fmtdeck', ['classic', 'quick', 'team', 'teamq']) + (FMT[fmt()].team ? $v('<p class="sub">En 2v2, ton deck est la moitié de celui de ton équipe : ') + NN + $v(' cartes.</p>') : '') +
      '<div class="dtabs">' + UI.decks.decks.map(function (d, k) { return '<button class="' + (k === n ? 'on' : '') + '" data-act="editdeck" data-n="' + k + '">' + (UI.decks.active === k ? '★ ' : '') + esc(d.name) + '</button>'; }).join('') + '</div>' +
      $v('<label class="dname"><span>Nom</span><input id="deckname" maxlength="24" value="') + esc(UI.decks.decks[n].name) + '"></label>' +
      '<div class="deckhead"><h2>' + deck.length + '<small>/' + NN + '</small></h2>' +
        (UI.decks.active === n ? $v('<span class="activetag">Deck de combat</span>') : '<button class="ghostbtn" data-act="setactive" data-n="' + n + $v('">Utiliser pour combattre</button>')) + '</div>' +
      $v('<div class="sub">Personnages uniques · Uncommon minimum (pas de Common)</div>') +
      '<div class="rbar">' + barSegs + '</div><div class="counts">' + (countChips || $v('<span>vide</span>')) + '</div>' +
      '<div class="decklist">' + deckRows + '</div>' +
      $v('<div class="dbtns"><button class="ghostbtn" data-act="autodeck">Auto (ma collection)</button><button class="ghostbtn" data-act="random">Aléatoire</button>') +
        $v('<button class="ghostbtn" data-act="clear">Vider</button></div>') +
      '<div class="sticky-cta"><button class="primary" style="width:100%" data-act="go" data-s="menu" ' + (deck.length === NN ? '' : 'disabled') + '>' +
        (deck.length === NN ? $v('Deck prêt : retour au menu') : $v('Encore ') + need + $v(' carte') + (need > 1 ? 's' : '')) + '</button></div>' +
      '</aside><section class="poolsec">' +
      '<div class="pooltools">' +
        '<div class="decksum" aria-live="polite"><b>' + deck.length + '<small>/' + NN + '</small></b><span>' + esc(UI.decks.decks[n].name) + '</span>' +
          $v('<button class="ghostbtn" data-act="totop">Filtres</button><button class="ghostbtn" data-act="todeck">Voir le deck</button></div>') +
        '<div class="colseg"><button class="' + (UI.colMode === 'mine' ? 'on' : '') + '" data-act="colmode" data-v="mine"' + (om ? '' : ' disabled') + $v('>Ma collection') + (om ? ' <b>' + nOwned + '</b>' : '') + '</button>' +
          '<button class="' + (UI.colMode !== 'mine' ? 'on' : '') + $v('" data-act="colmode" data-v="all">Toutes les cartes <b>') + POOL.length + '</b></button>' +
          '<label class="chk"><input type="checkbox" id="hidechosen"' + (UI.hideChosen ? ' checked' : '') + $v('> Masquer les cartes du deck</label></div>') +
        $v('<div class="filters"><label class="search"><span>⌕</span><input id="q" type="search" placeholder="Rechercher un personnage ou une série…" value="') + esc(UI.search) + '"></label>' +
          $v('<select id="series" aria-label="Série"><option value="all">Toutes les séries (') + SERIES.length + ')</option>' +
            SERIES.map(function (s) { return '<option value="' + esc(s) + '"' + (UI.series === s ? ' selected' : '') + '>' + esc(s) + '</option>'; }).join('') + '</select>' +
          $v('<select id="sortby" aria-label="Trier par">') + sorts.map(function (o) { return '<option value="' + o[0] + '"' + (sortKey() === o[0] ? ' selected' : '') + $v('>Trier : ') + o[1] + '</option>'; }).join('') + '</select>' +
        '</div>' +
        '<div class="chips"><button class="chip' + (UI.rarity === 'all' ? ' active' : '') + $v('" data-act="rarity" data-r="all">Toutes raretés</button>') +
          RARITY_ORDER.map(function (r) { return '<button class="chip' + (UI.rarity === r ? ' active' : '') + '" data-act="rarity" data-r="' + r + '">' + RARITY_FR[r] + '</button>'; }).join('') + '</div>' +
        '<div class="poolcount"><span><b>' + list.length + $v('</b> carte') + (list.length > 1 ? 's' : '') + (filtered ? $v(' avec ces filtres') : '') + '</span>' +
          (filtered ? $v('<button class="linkbtn" data-act="resetfilters">Effacer les filtres</button>') : '') +
          $v('<span class="sub">Touche une carte pour l’ajouter ou la retirer · ⓘ pour sa fiche</span></div>') +
      '</div>' +
      (list.length ? '<div class="poolgrid">' + grid + '</div>' : $v('<div class="poolempty"><b>Aucune carte ne correspond.</b><button class="ghostbtn" data-act="resetfilters">Effacer les filtres</button></div>')) +
      (list.length > UI.limit ? $v('<button class="ghostbtn morebtn" id="poolmore" data-act="more">Afficher ') + Math.min(120, list.length - UI.limit) + $v(' cartes de plus</button>') : '') +
      $v('<button class="totop" data-act="totop" aria-label="Revenir en haut de la liste" hidden>↑</button>') +
      '</section></div>';
  }

  function renderDuel() {
    var lv = SET.level || 'normal', df = duelFmt();
    var desc = { easy: $v('L’IA joue un deck d’Uncommon, de Rare et de quelques Épiques, et se trompe de temps en temps.'),
      normal: $v('L’IA joue un deck mélangé de toutes les raretés.'),
      hard: $v('L’IA joue un deck d’Épiques, de Légendaires, de Mythiques et de Spéciales, et choisit toujours son meilleur coup.') };
    return head($v('Entraînement'), $v('Un combat contre l’IA. Il ne compte pas pour le classement.')) +
      $v('<div class="setup"><section class="panel"><h2>1. Mode</h2>') + modeSeg('', ['classic', 'quick'], df).replace(/data-act="fmt"/g, 'data-act="mmfmt" data-g="duel"') +
      $v('<p class="sub">Deck : ') + esc(deckName(df)) + $v('</p><button class="ghostbtn" data-act="go" data-s="deck">Modifier mes decks</button></section>') +
      $v('<section class="panel"><h2>2. Difficulté</h2><div class="seg big">') + ['easy', 'normal', 'hard'].map(function (k) {
        return '<button data-act="level" data-v="' + k + '" class="' + (lv === k ? 'on' : '') + '">' + LEVEL_FR[k] + '</button>'; }).join('') + '</div>' +
      '<p class="sub">' + desc[lv] + '</p>' +
      '<button class="primary wide" data-act="startduel"' + (deckOk(df) ? '' : ' disabled') + '>' + (deckOk(df) ? $v('Lancer l’entraînement') + (df === 'quick' ? $v(' Rapide') : '') : $v('Ton deck ') + FMT[df].nom + $v(' doit compter ') + FMT[df].n + $v(' cartes')) + '</button></section></div>';
  }
  function avatarOf(p) { return '<span class="ava">' + (p && p.avatar ? '<img src="' + esc(p.avatar) + '" alt="" onerror="this.remove()">' : '') + '<b>' + esc(String((p && p.name) || '?').charAt(0).toUpperCase()) + '</b></span>'; }
  function renderFriendly() {
    var m = me(), N = UI.net, D = db();
    if (!D) return head($v('Amical'), $v('Combat en ligne contre un ami.')) + $v('<section class="panel"><p class="sub">Le mode Amical n’est disponible que depuis le site Sakugame (version test).</p></section>');
    if (!N) {
      var cf = fmt() === 'quick' ? 'quick' : 'classic', s = deckSummary(UI.decks.active);
      if (fmt() !== cf) { setFmt(cf, true); s = deckSummary(UI.decks.active); }
      return head($v('Amical'), $v('Combat en ligne contre un ami. Ne compte pas pour le classement.')) +
        $v('<div class="setup"><section class="panel"><h2>Mode et deck</h2>') + modeSeg() + $v('<p class="sub">Le mode choisi ici est celui du salon que tu crées. En rejoignant un salon, tu prends son mode.</p>') + deckPicker('pickactive') + '</section>' +
        $v('<section class="panel"><h2>Créer un salon</h2><p class="sub">Tu reçois un code à 4 caractères à donner à ton ami') + (m.signedIn ? $v(', ou invite-le directement.') : '.') + '</p>' +
        '<button class="primary wide" data-act="netcreate"' + (s.ok ? '' : ' disabled') + $v('>Créer un salon</button>') +
        $v('<h2 style="margin-top:22px">Rejoindre</h2><div class="joinrow"><input id="joincode" maxlength="4" placeholder="CODE" autocomplete="off" spellcheck="false" value="') + esc(UI.joinCode || '') + '">' +
        $v('<button class="primary" data-act="netjoin">Rejoindre</button></div>') +
        (s.ok ? '' : $v('<p class="sub warn">Ton deck ') + FMT[fmt()].nom + $v(' doit compter ') + NEED() + $v(' cartes.</p>')) +
        (m.signedIn ? '' : $v('<p class="sub">Tu joues en invité : connecte-toi sur le site pour inviter tes amis.</p>')) + '</section></div>';
    }
    var room = N.room || {}, a = room.arena || {}, players = room.players || {}, ids = Object.keys(players), party = !!a.party;
    var decks = a.decks || {}, rmode = FMT[a.mode] ? a.mode : 'classic', F = FMT[rmode];
    var seats = ids.map(function (id) {
      var p = players[id] || {}, ready = decks[id] && decks[id].length === F.n;
      return '<div class="pl">' + avatarOf(p) +
        '<span class="pn">' + esc(p.name || $v('Joueur')) + (id === N.pid ? $v(' <small>(toi)</small>') : '') + (room.host === id ? ' <small>' + (party ? $v('chef d’équipe') : $v('hôte')) + '</small>' : '') + '</span>' + rankBadge(p.rank || 0, 22) +
        '<span class="pr' + (ready ? ' ok' : '') + '">' + (ready ? $v('deck prêt') : $v('deck…')) + '</span></div>';
    }).join('');
    if (ids.length < 2) seats += '<div class="pl wait"><span class="ava"></span><span class="pn">' + (party ? $v('En attente de ton coéquipier…') : $v('En attente d’un adversaire…')) + '</span></div>';
    var modeBox = '<div class="rankedbox modebox' + (F.base === 'quick' ? ' on' : '') + $v('"><div><b>Mode ') + F.nom + '</b><span>' + (party ? F.n + $v(' cartes chacun · ') : F.n + $v(' cartes par deck · ')) + F.cols + $v(' cases sur le terrain</span></div>') +
      (N.isHost && room.state === 'lobby' && !a.searching ? $v('<button class="ghostbtn" data-act="roommode">Passer en ') + (party ? FMT[rmode === 'teamq' ? 'team' : 'teamq'].nom : rmode === 'quick' ? $v('Classique') : $v('Rapide')) + '</button>' : '') + '</div>';
    var allReady = ids.length === 2 && ids.every(function (id) { return decks[id] && decks[id].length === F.n; });
    var deckBox = $v('<section class="panel"><h2>Ton deck ') + F.nom + '</h2>' + deckPicker('pickactive') + $v('<p class="sub">Change de deck avant le lancement : il est envoyé au salon.</p></section>');
    var share = '<div class="dbtns">' + (m.signedIn && HOST && HOST.invite ? $v('<button class="ghostbtn" data-act="invite">Inviter un ami</button>') : '') +
      $v('<button class="ghostbtn" data-act="copycode">Copier le code</button><button class="ghostbtn" data-act="copylink">Copier le lien</button></div>');
    if (party) {
      var mm = UI.mm, searching = !!a.searching;
      var go2 = N.isHost
        ? (searching ? $v('<p class="sub">Recherche d’adversaires en cours…') + (mm ? ' ' + mmElapsed() : '') + $v('</p><button class="ghostbtn" data-act="mmcancel">Annuler la recherche</button>')
          : '<button class="primary wide" data-act="partysearch"' + (allReady && canOnline() ? '' : ' disabled') + '>' + (ids.length < 2 ? $v('Invite ton coéquipier pour commencer') : allReady ? $v('Chercher des adversaires') : $v('En attente des decks')) + '</button>')
        : '<p class="sub">' + (searching ? $v('Recherche d’adversaires en cours…') : $v('Ton chef d’équipe lance la recherche dès que vous êtes prêts.')) + '</p>';
      return head($v('2v2 avec un ami'), $v('Vous jouez dans la même équipe, contre deux joueurs de votre niveau. La partie est classée.')) +
        $v('<div class="setup"><section class="panel lobby"><span class="kicker">Code de l’équipe</span><div class="codebig">') + esc(N.code) + '</div>' + share +
        '<div class="players">' + seats + '</div>' + modeBox + go2 +
        $v('<button class="ghostbtn" data-act="netleave" style="margin-top:12px">Quitter l’équipe</button></section>') + deckBox + '</div>';
    }
    var canStart = N.isHost && room.state === 'lobby' && allReady;
    var resume = UI.st && isOnline() ? '<button class="primary wide" data-act="resume">' + (UI.st.over ? $v('Revoir la fin de partie') : $v('Reprendre la partie')) + '</button>' : '';
    return head($v('Amical'), $v('Salon privé : seuls les joueurs qui ont le code peuvent entrer. Ne compte pas pour le classement.')) +
      '<div class="setup"><section class="panel lobby">' + resume + $v('<span class="kicker">Code du salon</span><div class="codebig">') + esc(N.code) + '</div>' + share +
      '<div class="players">' + seats + '</div>' + modeBox +
      (room.state !== 'lobby' ? '' : N.isHost ? '<button class="primary wide" data-act="netstart"' + (canStart ? '' : ' disabled') + '>' + (canStart ? $v('Lancer la partie') : $v('En attente du deuxième joueur')) + '</button>'
        : $v('<p class="sub">L’hôte lance la partie dès que vous êtes deux.</p>')) +
      $v('<button class="ghostbtn" data-act="netleave" style="margin-top:12px">Quitter le salon</button></section>') + deckBox + '</div>';
  }

  /* Recherche d'une partie classée (Duel classé ou 2v2). */
  function mmElapsed() { var t = UI.mm ? Math.max(0, Math.round((Date.now() - UI.mm.since) / 1000)) : 0; return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); }
  function renderSearch() {
    var mm = UI.mm, N = UI.net;
    if (!mm) return head($v('Recherche'), '') + $v('<section class="panel"><p class="sub">Aucune recherche en cours.</p><button class="primary wide" data-act="go" data-s="menu">Menu Arena</button></section>');
    var F = FMT[mm.fmt], RK = rankInfo(mm.elo), body = '';
    if (mm.state === 'searching') {
      body = '<div class="mmring" aria-hidden="true">' + rankLogo(RK.t, 92, '', divPips(RK)) + $v('</div><h2>Recherche ') + (F.team ? $v('d’une partie 2v2') : $v('d’un adversaire')) + '…</h2>' +
        '<p class="sub">' + esc(F.nom) + $v(' · ta cote : <b>') + mm.elo + ' Elo</b>' + (mm.mate ? $v(' (moyenne de l’équipe)') : '') + '</p>' +
        $v('<div class="mmstats"><div><span>Temps</span><b id="mmtime">') + mmElapsed() + $v('</b></div><div><span>Écart accepté</span><b id="mmwin">± ') + (mm.window || 100) + '</b></div></div>' +
        $v('<p class="sub">L’écart d’Elo accepté s’élargit tant que personne n’est trouvé.</p>') +
        (mm.follower ? $v('<p class="sub">Ton chef d’équipe a lancé la recherche.</p>') : $v('<button class="ghostbtn" data-act="mmcancel">Annuler la recherche</button>'));
    } else {
      var room = N && N.room, players = (room && room.players) || {}, teams = (mm.match && mm.match.teams) || [];
      var flat = teams.length ? teams[0].concat(teams[1]) : [];
      var who = flat.map(function (id, i) {
        var p = players[id];
        return (i === teams[0].length ? $v('<div class="mmvs">contre</div>') : '') + '<div class="pl' + (p ? '' : ' wait') + '">' + avatarOf(p) + '<span class="pn">' + (p ? esc(p.name || $v('Joueur')) + (id === me().pid ? $v(' <small>(toi)</small>') : '') : $v('Connexion…')) + '</span>' + (p ? rankBadge(p.rank || 0, 22) : '') + '</div>';
      }).join('');
      body = '<h2>' + (F.team ? $v('Partie trouvée !') : $v('Adversaire trouvé !')) + $v('</h2><p class="sub">Connexion au salon de jeu…</p><div class="players mmplayers">') + who + '</div>' +
        $v('<button class="ghostbtn" data-act="mmabort" style="margin-top:12px">Quitter</button>');
    }
    return head(F.team ? $v('2v2 classé') : $v('Duel classé'), $v('Partie en ligne classée : ta cote Elo change à la fin.')) + '<section class="panel mmpanel">' + body + '</section>';
  }

  /* Effets des capacités de signature, par ordre alphabétique (valeurs Épique / Légendaire / Mythique / Spéciale). */
  var EFF_EX = null;
  function effectExamples() {
    if (EFF_EX) return EFF_EX;
    EFF_EX = {};
    var order = { special: 0, mythic: 1, legendary: 2, epic: 3 };
    POOL.slice().sort(function (x, y) { return (order[x.rarity] == null ? 9 : order[x.rarity]) - (order[y.rarity] == null ? 9 : order[y.rarity]); }).forEach(function (d) {
      A.signatureOf(d).forEach(function (sg) {
        var l = EFF_EX[sg.key] || (EFF_EX[sg.key] = []);
        if (l.length < 3) l.push(sg.nom + ' (' + d.name + ')');
      });
    });
    return EFF_EX;
  }
  function abilityLists() {
    var E = A.EFFECTS, ex = effectExamples(), pas = [], act = [];
    function uses(arr) {
      var u = arr.every(function (x) { return x === arr[0]; }) ? String(arr[0]) : arr.join(' / ');
      return u + $v(' utilisation') + (u === '1' ? '' : 's');
    }
    Object.keys(E).forEach(function (k) {
      if (!ex[k]) return;   // effet porté par aucune carte
      var x = E[k];
      (x.kind === $v('passive') ? pas : act).push({ n: $r(x.nom), t: x.kind === $v('passive') ? $v('passive') : $v('active · ') + uses(x.uses), d: x.d(-1), f: x.fam, e: ex[k] });
    });
    function rows(list) {
      return list.sort(function (a, b) { return a.n.localeCompare(b.n, 'fr'); }).map(function (x) {
        return '<div class="row"><b' + famStyle(x.f) + '>' + esc(x.n) + ' <em class="abt">' + esc(x.t) + '</em></b><p>' + esc(x.d) + '</p>' +
          $v('<p class="sub abex">Ex. : ') + esc(x.e.join(', ')) + '</p></div>';
      }).join('');
    }
    return $v('<h2>Capacités</h2><p class="sub">Chaque Épique, Légendaire, Mythique et Spéciale porte une vraie technique de son personnage (Getsuga Tenshō, The World, Gear Fifth…), reliée à l’un des effets ci-dessous. ') +
      $v('Une seule capacité par carte, deux pour les Spéciales. Quand une valeur change avec la rareté, elle est donnée dans l’ordre Épique / Légendaire / Mythique / Spéciale ; touche une carte en jeu pour voir sa valeur exacte.</p>') +
      $v('<p class="sub"><b style="color:#fff">Lire la capacité d’une carte</b> : bouton ⓘ dans Deck, bouton « Fiche » en partie, ou appui long (clic droit à la souris) sur n’importe quelle carte.</p>') +
      $v('<h2>Effets passifs</h2><p class="sub">Aucun coup : ils s’appliquent tant que la carte est visible.</p>') + rows(pas) +
      $v('<h2>Effets actifs</h2><p class="sub">Un coup par utilisation (sauf mention contraire).</p>') + rows(act) +
      $v('<p class="sub" style="margin-top:12px">Quelques personnages ont des capacités uniques aux règles propres (Goku, Sukuna, Megumi, Makima, Lelouch, Reze, Angel Devil, Yoru, Gogeta, Itachi, Sasuke, Hohenheim, Denji, Pochita) : elles sont décrites sur leur carte. Rare et Uncommon n’ont pas de capacité.</p>');
  }
  /* ================================================================== */
  /* Règles : comment se joue une partie et ce que font les effets.      */
  /* (Le détail de chaque capacité reste sur la fiche de la carte.)      */
  /* ================================================================== */
  function rsec(id, title, body) { return '<section class="panel rsec" id="r-' + id + '"><h2>' + title + '</h2>' + body + '</section>'; }
  function rlist(items) { return '<ul class="rlist">' + items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>'; }
  function reff(icon, name, text) { return '<div class="reff"><span class="reff-ic" aria-hidden="true">' + icon + '</span><div><b>' + name + '</b><p>' + text + '</p></div></div>'; }
  function rulesBody() {
    return '' +
      rsec('but', $v('Le but'), $v('<p class="rlead">Élimine toutes les cartes de ton adversaire.</p>') +
        $v('<p>Un joueur perd quand il n’a plus aucune carte : terrain, main et pioche vides. Avoir un terrain vide ne suffit pas, tant qu’il reste des cartes en main ou dans la pioche. Si les deux joueurs tombent à zéro sur le même effet, la partie est nulle.</p>')) +
      rsec('deck', $v('Les decks'), rlist([
        $v('Un deck compte <b>20 personnages différents</b> (14 en mode Rapide). Une même personne ne peut y être qu’une fois, quelle que soit l’édition de sa carte.'),
        $v('Les cartes communes ne jouent pas : il faut au moins la rareté <b>peu commune</b>.'),
        $v('Chaque carte a des <b>PV</b> (sa vie) et une <b>ATK</b> (les dégâts de son attaque). Plus la rareté est haute, plus elles sont fortes, et à partir d’épique elles ont une capacité.'),
        $v('Tu peux préparer trois decks par mode et choisir lequel jouer avant chaque partie.')])) +
      rsec('debut', $v('Le début de la partie'), rlist([
        $v('Chaque joueur place <b>5 cartes face cachée</b> sur sa rangée (4 en Rapide), garde <b>3 cartes en main</b> et met le reste dans sa pioche.'),
        $v('Avant le premier tour, chacun choisit <b>2 cartes de son terrain à retourner</b>. Elles sont révélées en même temps des deux côtés.'),
        $v('Le premier joueur est tiré au hasard. Pour compenser, il ne joue qu’<b>un seul coup</b> à son tout premier tour.')])) +
      rsec('tour', $v('Ton tour : deux coups'), $v('<p>À chaque tour, tu as <b>2 coups</b>. Chaque action ci-dessous en coûte un, et tu peux faire deux fois la même. Quand tu as joué tes 2 coups, <b>le tour passe tout seul à l’adversaire</b>.</p>') +
        '<dl class="racts">' +
          $v('<dt>Révéler</dt><dd>Retourne une de tes cartes cachées. Une carte cachée ne peut ni attaquer ni être attaquée.</dd>') +
          $v('<dt>Poser</dt><dd>Place une carte de ta main sur une case vide de ta rangée, face visible.</dd>') +
          $v('<dt>Remplacer</dt><dd>Une carte de ta main prend la place d’une de tes cartes visibles. L’ancienne repart au fond de ta pioche avec ses dégâts, sans ses statuts ni ses bonus, et tu pioches une carte gratuitement.</dd>') +
          $v('<dt>Attaquer</dt><dd>Une de tes cartes visibles frappe une carte adverse visible (voir plus bas).</dd>') +
          $v('<dt>Capacité</dt><dd>Utilise la capacité active d’une carte visible. Chaque capacité a un nombre d’utilisations par partie, indiqué sur la carte.</dd>') +
          $v('<dt>Déplacer</dt><dd>Échange deux de tes cartes visibles, ou déplace une carte visible vers une case vide de ta rangée.</dd>') +
          $v('<dt>Piocher</dt><dd>Prends la carte du dessus de ta pioche.</dd>') +
        '</dl>') +
      rsec('attaque', $v('Attaquer'), rlist([
        $v('Une carte attaque une carte adverse <b>en face ou en diagonale</b> : même colonne ou colonne voisine.'),
        $v('Elle inflige des dégâts égaux à son ATK, modifiés par les effets en jeu. La cible ne riposte pas, sauf si un effet le permet.'),
        $v('Chaque carte n’attaque <b>qu’une fois par tour</b>, même si tu as encore un coup.'),
        $v('Une carte qui tombe à 0 PV est éliminée et quitte le terrain.')])) +
      rsec('terrain', $v('Le terrain se remplit'), rlist([
        $v('Quand une de tes cartes est éliminée, sa case reste vide jusqu’au <b>début de ton tour suivant</b>.'),
        $v('Tu la remplis alors gratuitement, avec une carte de ta main ou la carte du dessus de ta pioche. Elle arrive <b>face cachée</b>.'),
        $v('Si ta main est vide, c’est ta pioche qui remplit la case.'),
        $v('Les cartes ne changent jamais de rangée : la tienne fait face à celle de l’adversaire, colonne contre colonne.')])) +
      rsec('bonus', $v('Bonus d’animé'), $v('<p>Une carte visible qui a une <b>alliée visible de la même série</b> juste à côté (à gauche ou à droite) gagne <b>+10 ATK et +10 PV</b>. Avec deux voisines de la même série, c’est +20. Quand le bonus disparaît, la carte garde ses PV actuels, dans la limite de son nouveau maximum.</p>')) +
      rsec('capacites', $v('Les capacités'), rlist([
        $v('Les cartes <b>épiques, légendaires et mythiques</b> ont une capacité. Les <b>spéciales</b> en ont deux. Les rares et peu communes n’en ont pas.'),
        $v('Chaque capacité porte le nom d’une vraie technique du personnage. Plus la carte est rare, plus l’effet est fort.'),
        $v('Une capacité <b>active</b> coûte un coup et a un nombre d’utilisations par partie. Elle ne se recharge pas.'),
        $v('Une capacité <b>passive</b> ne coûte rien : elle s’applique tant que la carte est face visible sur le terrain.'),
        $v('Pour savoir ce que fait une carte, touche-la puis le bouton <b>i</b> : sa fiche détaille ses capacités.')])) +
      rsec('statuts', $v('Les statuts'), $v('<p>Certains effets laissent un statut sur une carte. Une carte ne peut avoir qu’un exemplaire de chaque statut, une carte cachée n’en subit aucun, et tous disparaissent quand la carte quitte le terrain.</p><div class="reffs">') +
        reff(ST_ICON.para, $v('Paralysie'), $v('La carte ne peut pas attaquer à son prochain tour.')) +
        reff(ST_ICON.burn, $v('Brûlure'), $v('La carte perd des PV à la fin de chacun de ses tours, pendant quelques tours. Elle ne peut être ni déplacée ni remplacée.')) +
        reff(ST_ICON.freeze, $v('Gel'), $v('L’ATK de la carte baisse jusqu’à la fin de son prochain tour.')) +
        reff(ST_ICON.venom, $v('Venin'), $v('La carte perd une part de ses PV max à chaque tour, et la perte grossit d’un tour à l’autre. Elle ne peut plus être soignée. Deux venins peuvent se cumuler.')) +
        reff(ST_ICON.prison, $v('Entrave'), $v('La carte ne peut pas attaquer. Une entrave plus forte bloque aussi ses capacités et ses déplacements. Cachée, elle ne peut pas être retournée.')) +
        reff(ST_ICON.seal, $v('Annulation'), $v('La carte ne peut plus utiliser de capacité active, et ses passives sont suspendues jusqu’à la fin de son prochain tour.')) +
        reff(ST_ICON.mark, $v('Point faible'), $v('La carte subit plus de dégâts, de toutes les sources.')) +
        reff(ST_ICON.taunt, $v('Dur à cuire'), $v('La carte attire la prochaine attaque adverse et en subit moins de dégâts.')) +
        reff(ST_ICON.counter, $v('Contre-attaque'), $v('La carte subit moins de dégâts et riposte à chaque coup direct reçu.')) + '</div>') +
      rsec('effets', $v('Les autres effets'), $v('<p>Les capacités combinent quelques familles d’effets. Les connaître suffit pour lire n’importe quelle fiche.</p><div class="reffs">') +
        reff('✺', $v('Dégâts de zone'), $v('L’effet touche aussi les cartes voisines de la cible, ou toute une rangée.')) +
        reff('◎', $v('Portée libre'), $v('L’effet peut viser n’importe quelle carte adverse visible, pas seulement en face ou en diagonale.')) +
        reff('»', $v('Esquive'), $v('Une chance que l’attaque rate complètement. Certaines frappes l’ignorent.')) +
        reff('⛨', $v('Réduction de dégâts'), $v('La carte, ou ses alliées, subit un pourcentage de dégâts en moins.')) +
        reff('⚔', $v('Riposte'), $v('La carte renvoie une partie des dégâts à celle qui l’a frappée.')) +
        reff('✚', $v('Soins et régénération'), $v('La carte récupère des PV, au début de ton tour ou quand elle frappe. Jamais au-delà de son maximum, et pas sous Venin.')) +
        reff('▲', $v('Renforcement'), $v('L’ATK ou les PV de la carte, ou de ses alliées, augmentent pour un temps ou pour la partie.')) +
        reff('▼', $v('Affaiblissement'), $v('L’ATK des cartes adverses baisse pour un temps.')) +
        reff('♨', $v('Case piégée'), $v('Une case adverse brûle à la fin de chaque tour : la carte qui s’y trouve, ou celle qui arrive, perd des PV.')) +
        reff('◉', $v('Information'), $v('Tu vois des cartes cachées de l’adversaire, sa main ou sa prochaine pioche.')) + '</div>') +
      rsec('modes', $v('Les modes et les points'), rlist([
        $v('<b>Classique</b> : 20 cartes et 5 cases. <b>Rapide</b> : 14 cartes et 4 cases, pour des parties plus courtes.'),
        $v('<b>2v2</b> : chaque joueur apporte 10 cartes au deck de son équipe (7 en 2v2 Rapide). L’équipe a 2 coups par tour et chaque coéquipier en joue un, à tour de rôle ; celui qui commence change à chaque tour.'),
        $v('<b>Partie classée</b> (1v1 ou 2v2) : un adversaire de ton niveau est cherché en ligne. Ta cote Elo monte quand tu gagnes et baisse quand tu perds. Battre plus fort que soi rapporte davantage.'),
        $v('<b>Entraînement</b> contre l’IA et <b>Amical</b> entre amis ne changent pas ta cote.'),
        $v('Les points gagnés en classé débloquent les <b>récompenses de la semaine</b>, et ta cote décide de ta place dans le <b>classement du mois</b>.')]));
  }
  function renderRules() {
    var toc = [['but', $v('Le but')], ['deck', $v('Les decks')], ['debut', $v('Le début')], ['tour', $v('Ton tour')], ['attaque', $v('Attaquer')], ['terrain', $v('Le terrain')],
      ['bonus', $v('Bonus d’animé')], ['capacites', $v('Capacités')], ['statuts', $v('Statuts')], ['effets', $v('Autres effets')], ['modes', $v('Modes et points')]];
    return head($v('Règles'), $v('Comment se joue une partie d’Arena, du premier tour à la victoire.')) +
      $v('<div class="rgrid"><nav class="rtoc" aria-label="Sommaire des règles">') + toc.map(function (t) { return '<a href="#r-' + t[0] + '" data-act="rjump" data-id="' + t[0] + '">' + t[1] + '</a>'; }).join('') +
        $v('<button class="ghostbtn" data-act="go" data-s="tuto">Revoir le tutoriel</button></nav><div class="rbody">') + rulesBody() +
      '</div></div>';
  }

  /* ================================================================== */
  /* Tutoriel : neuf étapes illustrées, du but du jeu au premier match. */
  /* ================================================================== */
  /* Petit plateau d'exemple. rows : 2 chaînes de 5 caractères (adversaire en haut, toi en bas).
     . vide · h cachée · v visible · a attaquante · t cible · b bonus · n nouvelle · s statut */
  function tboard(rows, note) {
    function cell(c) {
      var cls = { '.': 'e', h: 'h', v: 'v', a: 'v a', t: 'v t', b: 'v b', n: 'h n', s: 'v s' }[c] || 'e';
      return '<span class="tcell ' + cls + '">' + (c === 's' ? ST_ICON.burn : c === 'b' ? '+10' : '') + '</span>';
    }
    return '<div class="tboard" aria-hidden="true"><div class="trow opp">' + rows[0].split('').map(cell).join('') + '</div><div class="trow me">' + rows[1].split('').map(cell).join('') + '</div>' +
      (note ? '<p class="tnote">' + note + '</p>' : '') + '</div>';
  }
  var TUTO = [
    { t: $v('Bienvenue dans Arena'), p: [$v('Arena est un combat de cartes au tour par tour avec les personnages de ta collection.'), $v('Le but est simple : <b>éliminer toutes les cartes de ton adversaire</b>, sur le terrain, dans sa main et dans sa pioche.')],
      art: function () { return tboard(['vvvhh', 'hhvvv'], $v('Ta rangée est en bas, celle de l’adversaire en haut.')); } },
    { t: $v('Ton deck'), p: [$v('Tu joues avec un deck de <b>20 personnages différents</b>, de rareté peu commune ou mieux.'), $v('Chaque carte a des <b>PV</b>, sa vie, et une <b>ATK</b>, les dégâts qu’elle inflige. Les plus rares ont aussi une capacité.')],
      art: function () { return $v('<div class="tstats"><span><b>PV</b> sa vie</span><span><b>ATK</b> ses dégâts</span><span><b>Capacité</b> à partir d’épique</span></div>'); } },
    { t: $v('La mise en place'), p: [$v('Au début, <b>5 cartes</b> sont posées face cachée sur ta rangée, <b>3</b> vont dans ta main et le reste forme ta pioche.'), $v('Tu choisis <b>2 cartes à retourner</b>. Ton adversaire fait pareil, et tout est révélé en même temps.')],
      art: function () { return tboard(['hvhvh', 'hvhhv'], $v('Deux cartes retournées de chaque côté.')); } },
    { t: $v('Deux coups par tour'), p: [$v('À ton tour, tu as <b>2 coups</b> : révéler une carte, en poser une depuis ta main, attaquer, utiliser une capacité, déplacer, remplacer ou piocher.'), $v('Quand ils sont joués, le tour passe tout seul à l’adversaire. Le premier joueur n’a qu’un coup à son tout premier tour.')],
      art: function () { return $v('<div class="tchips"><span>Révéler</span><span>Poser</span><span>Attaquer</span><span>Capacité</span><span>Déplacer</span><span>Remplacer</span><span>Piocher</span></div>'); } },
    { t: $v('Attaquer'), p: [$v('Une carte visible frappe une carte adverse visible <b>en face ou en diagonale</b>.'), $v('Elle inflige son ATK en dégâts, sans riposte, et ne peut attaquer <b>qu’une fois par tour</b>. Une carte cachée ne peut pas être visée : révèle-la ou attends que l’adversaire le fasse.')],
      art: function () { return tboard(['.vtv.', '..a..'], $v('Ta carte peut viser les trois cartes au-dessus d’elle.')); } },
    { t: $v('Remplir le terrain'), p: [$v('Une carte à 0 PV est éliminée. Au début de ton tour suivant, tu remplis sa case gratuitement avec une carte de ta main ou de ta pioche, <b>face cachée</b>.'), $v('Tu peux aussi <b>remplacer</b> une carte abîmée : elle repart au fond de ta pioche et tu pioches une carte gratuitement.')],
      art: function () { return tboard(['vvhvh', 'vvnvh'], $v('La case vide se remplit avec une carte cachée.')); } },
    { t: $v('Le bonus d’animé'), p: [$v('Place côte à côte des personnages de la <b>même série</b> : chaque voisine visible de la même série donne <b>+10 ATK et +10 PV</b>, jusqu’à +20.'), $v('Pense à tes séries quand tu construis ton deck.')],
      art: function () { return tboard(['hvvhh', '.bbv.'], $v('Deux cartes de la même série se renforcent.')); } },
    { t: $v('Capacités et statuts'), p: [$v('Les cartes épiques et plus rares ont une capacité : <b>active</b> (un coup, un nombre d’utilisations limité) ou <b>passive</b> (toujours en marche).'), $v('Certaines laissent un <b>statut</b> comme Brûlure ') + ST_ICON.burn + $v(', Gel ') + ST_ICON.freeze + $v(' ou Paralysie ') + ST_ICON.para + $v('. Touche une carte puis <b>i</b> pour lire sa fiche.')],
      art: function () { return tboard(['vsvhv', 'vvhva'], $v('L’icône sur la carte montre son statut.')); } },
    { t: $v('Prêt à jouer'), p: [$v('Commence par un <b>entraînement</b> contre l’IA : il ne compte pas pour ton rang.'), $v('Quand tu es à l’aise, lance une <b>partie classée</b> : tu gagnes des points, montes en rang et débloques des récompenses chaque semaine.')],
      art: function () { return '<div class="tend">' + rankLogo(1, 88) + rankLogo(3, 88) + rankLogo(5, 88) + '</div>'; } }
  ];
  function tutoDone() { return !!load('sakuArena:tuto', false); }
  function renderTuto() {
    var k = Math.max(0, Math.min(TUTO.length - 1, UI.tuto || 0)), T = TUTO[k], last = k === TUTO.length - 1;
    return $v('<div class="tuto"><header class="ahead"><button class="backbtn" data-act="tutoquit" aria-label="Quitter le tutoriel">') + icon('back') + '</button>' +
      $v('<div><span class="kicker">TUTORIEL · ') + (k + 1) + ' / ' + TUTO.length + '</span><h1>' + esc(T.t) + '</h1></div></header>' +
      '<section class="panel tstep"><div class="tart">' + T.art() + '</div><div class="ttx">' + T.p.map(function (x) { return '<p>' + x + '</p>'; }).join('') + '</div></section>' +
      $v('<div class="tdots" role="tablist" aria-label="Étapes du tutoriel">') + TUTO.map(function (_, i) { return '<button data-act="tutogo" data-k="' + i + '" class="' + (i === k ? 'on' : i < k ? 'done' : '') + $v('" aria-label="Étape ') + (i + 1) + '"' + (i === k ? ' aria-current="step"' : '') + '></button>'; }).join('') + '</div>' +
      '<div class="tnav">' + (k ? '<button class="ghostbtn" data-act="tutogo" data-k="' + (k - 1) + $v('">Précédent</button>') : $v('<button class="ghostbtn" data-act="tutoquit">Passer</button>')) +
        (last ? $v('<span class="tlast"><button class="ghostbtn" data-act="tutoend" data-v="rules">Lire les règles</button><button class="primary" data-act="tutoend" data-v="train">Lancer un entraînement facile</button></span>')
          : '<button class="primary" data-act="tutogo" data-k="' + (k + 1) + $v('">Suivant</button>')) + '</div></div>';
  }

  var HIST_KIND = { ranked: $v('Duel classé'), team: '2v2', duel: $v('Entraînement'), online: $v('Amical') };
  function renderHistory() {
    var h = load(histKey(), []);
    function bilan(kind) {
      var l = h.filter(function (x) { return x.kind === kind; }), w = l.filter(function (x) { return x.res === 'win'; }).length;
      return '<div><span>' + HIST_KIND[kind] + '</span><b>' + w + $v(' V · ') + (l.length - w) + $v(' D</b><small>') + (l.length ? Math.round(w / l.length * 100) + $v(' % de victoires') : $v('aucun combat')) + '</small></div>';
    }
    var rows = h.slice(0, 25).map(function (x) {
      var d = new Date(x.t), when = d.toLocaleDateString(LOC, { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString(LOC, { hour: '2-digit', minute: '2-digit' });
      var r = x.res === 'win' ? $v('Victoire') : (x.res === 'draw' ? $v('Nul') : $v('Défaite'));
      return '<div class="hrow ' + x.res + '"><b>' + r + '</b><span>' + (x.kind === 'duel' ? $v('Entraînement ') + (LEVEL_FR[x.level] || '') : (HIST_KIND[x.kind] || $v('Amical'))) + (x.mode === 'quick' || x.mode === 'teamq' ? $v(' · Rapide') : '') + $v(' · contre ') + esc(x.opp || '?') + '</span><span>' + x.turns + $v(' tours · ') + (x.elim || 0) + $v(' élim.</span><small>') + when + '</small></div>';
    }).join('') || $v('<p class="sub">Aucun combat pour l’instant.</p>');
    return head($v('Historique'), $v('Tes 40 derniers combats sur cet appareil.')) +
      '<section class="panel"><div class="statline hist">' + bilan('ranked') + bilan('team') + bilan('duel') + bilan('online') + '</div>' + rows +
      (h.length ? $v('<button class="ghostbtn" data-act="clearhist" style="margin-top:14px">Effacer l’historique</button>') : '') + '</section>';
  }

  function renderSettings() {
    function seg(act, opts, cur) { return '<div class="seg">' + opts.map(function (o) { return '<button data-act="' + act + '" data-v="' + o[0] + '" class="' + (cur === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
    return head($v('Paramètres'), $v('Réglages enregistrés sur cet appareil.')) +
      '<section class="panel setlist">' +
      $v('<div class="setrow"><div><b>Animations de combat</b><p class="sub">Frappes, éclairs, explosions… Désactive-les sur un appareil lent.</p></div>') + seg('fxset', [['1', $v('Activées')], ['0', $v('Désactivées')]], UI.fxOn ? '1' : '0') + '</div>' +
      $v('<div class="setrow"><div><b>Bruitages</b><p class="sub">Coups, éclairs, explosions, début de tour… Le volume se règle dans les préférences du site.</p></div>') + seg('sfxset', [['1', $v('Activés')], ['0', $v('Coupés')]], SET.sfx !== false ? '1' : '0') + '</div>' +
      $v('<div class="setrow"><div><b>Vitesse de l’IA</b><p class="sub">Temps entre deux coups de l’IA en Duel.</p></div>') + seg('speed', [['normal', $v('Normale')], ['fast', $v('Rapide')]], SET.speed) + '</div>' +
      '</section>';
  }

  /* ================================================================== */
  /* Récompenses (version test) : paliers de la semaine, top 500 du mois */
  /* ================================================================== */
  var GEM_BLUE = '<svg class="rwgem" viewBox="-48 -48 96 96" aria-hidden="true"><polygon points="0,-44 38,-22 17,-10 0,-20" fill="#d6f0ff"/><polygon points="38,-22 38,22 17,10 17,-10" fill="#5fb6f2"/><polygon points="38,22 0,44 0,20 17,10" fill="#2a7bd4"/><polygon points="0,44 -38,22 -17,10 0,20" fill="#123b78"/><polygon points="-38,22 -38,-22 -17,-10 -17,10" fill="#2a7bd4"/><polygon points="-38,-22 0,-44 0,-20 -17,-10" fill="#5fb6f2"/><polygon points="0,-20 17,-10 17,10 0,20 -17,10 -17,-10" fill="#abdfff"/><polygon points="-11,-8 -4,-15 3,-12 -7,-2" fill="#fff" opacity=".75"/></svg>';
  var GEM_VIOLET = GEM_BLUE.replace(/#d6f0ff/g, '#e6ccff').replace(/#5fb6f2/g, '#b17cf0').replace(/#2a7bd4/g, '#7a3fd0').replace(/#123b78/g, '#3e1a7a').replace(/#abdfff/g, '#d9b8ff').replace('rwgem', 'rwgem violet');
  var COIN = '<svg class="rwcoin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#f0b54d"/><circle cx="12" cy="12" r="7" fill="none" stroke="#2a1606" stroke-opacity=".35" stroke-width="1.6"/><path d="M12 8v8M9.5 10.5h5" stroke="#2a1606" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/></svg>';
  function prize(r, big) {
    if (!r) return '';
    if (r.kind === 'blue_gem') return '<span class="rwprize blue">' + GEM_BLUE + (big ? $v('<b>Gemme bleue</b>') : '') + '</span>';
    if (r.kind === 'summon_gem') return '<span class="rwprize violet">' + GEM_VIOLET + (big ? $v('<b>Gemme violette</b>') : '') + '</span>';
    return '<span class="rwprize coins">' + COIN + '<b>' + Number(r.amount).toLocaleString(LOC) + '</b></span>';
  }
  var MONTH_TABLE = [[1, 10, { kind: 'summon_gem', amount: 1 }], [11, 100, { kind: 'blue_gem', amount: 1 }], [101, 200, { kind: 'coins', amount: 5000 }], [201, 350, { kind: 'coins', amount: 3000 }], [351, 500, { kind: 'coins', amount: 1500 }]];
  function monthPrize(rank) { for (var i = 0; i < MONTH_TABLE.length; i++) if (rank >= MONTH_TABLE[i][0] && rank <= MONTH_TABLE[i][1]) return MONTH_TABLE[i][2]; return null; }
  function untilTxt(ms) { var s = Math.max(0, Math.floor((ms - Date.now()) / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600); return d ? d + $v(' j ') + h + $v(' h') : h + $v(' h ') + Math.floor(s % 3600 / 60) + ' min'; }
  var srvBusy = false, srvAt = 0;
  function srvRefresh(force) {
    if (!canOnline() || srvBusy || (!force && Date.now() - srvAt < 30000)) return;
    srvBusy = true; srvAt = Date.now();
    var who = UI.who;
    rpc('arena_rewards_status').then(function (r) {
      srvBusy = false; if (who !== UI.who || !r) return;
      UI.srv = Object.assign(r, { who: who, err: null });
      var x = load(rankKey(), null); if (x && x.v === 3) { x.pts = r.elo; save(rankKey(), x); }
      if (UI.screen === 'menu' || UI.screen === 'rewards' || UI.screen === 'ranks') render();
    }).catch(function (e) {
      srvBusy = false;
      UI.srv = { who: who, err: /Could not find|PGRST202|404/.test(String(e && e.message)) ? 'closed' : 'net' };
      if (UI.screen === 'rewards') render();
    });
  }
  function weekBar(w) {
    var tiers = w.tiers || [], max = tiers.length ? tiers[tiers.length - 1].need : 1, gain = Math.max(0, w.gain || 0);
    return '<div class="rwtrack"><i style="width:' + Math.min(100, gain / max * 100) + '%"></i>' + tiers.map(function (t, k) {
      return '<span class="rwmark' + (gain >= t.need ? ' on' : '') + '" style="left:' + (t.need / max * 100) + '%"></span>'; }).join('') + '</div>';
  }
  function rewardsCard() {
    var S = UI.srv && UI.srv.who === UI.who && !UI.srv.err ? UI.srv : null;
    if (!canOnline()) return '';
    srvRefresh();
    var w = S && S.week, ready = 0;
    if (w) (w.tiers || []).forEach(function (t, k) { if (w.gain >= t.need && (w.claimed || []).indexOf(k) < 0) ready++; });
    var lm = S && S.last_month && S.last_month.reward && !S.last_month.claimed;
    return $v('<button class="mrew" data-act="go" data-s="rewards"><span class="kicker">Récompenses de la semaine') + (w ? $v(' · fin dans ') + untilTxt(w.ends) : '') + '</span>' +
      (w ? '<span class="mrew-row"><b>' + (w.gain > 0 ? '+' : '') + w.gain + $v('</b><span>points gagnés en classé cette semaine</span>') + GEM_BLUE + '</span>' + weekBar(w) : $v('<span class="mrew-row"><span>Gagne des points en classé pour débloquer des pièces et une gemme bleue.</span>') + GEM_BLUE + '</span>') +
      (ready || lm ? '<span class="mrew-ready">' + (ready ? ready + $v(' récompense') + (ready > 1 ? 's' : '') + $v(' à récupérer') : $v('Ta récompense du mois t’attend')) + '</span>' : '') + '</button>';
  }
  function renderRewards() {
    var S = UI.srv && UI.srv.who === UI.who ? UI.srv : null;
    srvRefresh();
    var intro = head($v('Récompenses'), $v('Chaque semaine, les points que tu gagnes en partie classée débloquent des paliers. Chaque mois, les 500 meilleurs joueurs sont récompensés.'));
    if (!canOnline()) return intro + $v('<section class="panel rwempty"><p>Connecte-toi sur le site pour voir tes récompenses.</p></section>');
    if (!S) return intro + $v('<section class="panel rwempty"><p>Chargement…</p></section>');
    if (S.err) return intro + '<section class="panel rwempty"><p>' + (S.err === 'closed' ? $v('Les récompenses ne sont pas encore ouvertes sur le serveur.') : $v('Impossible de charger tes récompenses. Vérifie ta connexion.')) + $v('</p><button class="ghostbtn" data-act="rwreload">Réessayer</button></section>');
    var w = S.week, tiers = w.tiers || [], claimed = w.claimed || [];
    var rows = tiers.map(function (t, k) {
      var got = claimed.indexOf(k) >= 0, ok = w.gain >= t.need, last = k === tiers.length - 1;
      return '<li class="rwtier' + (ok ? ' ok' : '') + (got ? ' got' : '') + (last ? ' top' : '') + '"><span class="rwneed">+' + t.need + '</span>' + prize(t, last) +
        (got ? $v('<span class="rwstate">Récupéré</span>') : ok ? '<button class="primary rwclaim" data-act="rwclaim" data-k="' + k + $v('">Récupérer</button>') : $v('<span class="rwstate">Encore ') + (t.need - Math.max(0, w.gain)) + '</span>') + '</li>';
    }).join('');
    var week = $v('<section class="panel rwweek"><div class="rwhead"><h2>Cette semaine</h2><span class="rwends">Fin dans ') + untilTxt(w.ends) + $v(' · lundi 0 h</span></div>') +
      '<div class="rwgain"><b>' + (w.gain > 0 ? '+' : '') + w.gain + $v('</b><span>points gagnés en classé (victoires moins défaites)</span></div>') + weekBar(w) +
      '<ol class="rwtiers">' + rows + $v('</ol><p class="mhint">Les paliers se remettent à zéro chaque lundi. Une défaite fait baisser ton total de la semaine : récupère un palier dès que tu l’atteins.</p></section>');
    var M = S.month || {}, mine = M.mine, mp = mine && monthPrize(mine.rank);
    var top = (M.top || []).map(function (p) {
      return '<li class="' + (p.me ? 'me' : '') + '"><span class="rwrank">' + p.rank + '</span><span class="rwname">' + esc(p.name || $v('Joueur')) + '</span><span class="rwelo">' + p.elo + ' Elo</span></li>'; }).join('');
    var table = MONTH_TABLE.map(function (r) { return '<li><span>' + (r[0] === r[1] ? r[0] : r[0] === 1 ? 'Top ' + r[1] : ord(r[0]) + ' – ' + ord(r[1])) + '</span>' + prize(r[2], true) + '</li>'; }).join('');
    var lm = S.last_month, lmHtml = '';
    if (lm && lm.reward) lmHtml = $v('<div class="rwlast"><span>Le mois dernier, tu as fini <b>') + ord(lm.rank) + $v('</b> avec ') + lm.elo + ' Elo.</span>' + prize(lm.reward, true) +
      (lm.claimed ? $v('<span class="rwstate">Récupéré</span>') : $v('<button class="primary rwclaim" data-act="rwmonth">Récupérer</button>')) + '</div>';
    var month = $v('<section class="panel rwmonth"><div class="rwhead"><h2>Classement du mois</h2><span class="rwends">Fin dans ') + untilTxt(M.ends) + '</span></div>' + lmHtml +
      '<div class="rwme">' + (mine ? $v('<span>Tu es <b>') + ord(mine.rank) + $v('</b> ce mois-ci avec ') + mine.elo + ' Elo.</span>' + (mp ? prize(mp, true) : $v('<small>Hors du top 500 pour l’instant.</small>'))
        : $v('<span>Joue au moins 5 parties classées ce mois-ci pour entrer au classement (') + (M.played || 0) + ' / 5).</span>') + '</div>' +
      (top ? '<ol class="rwtop">' + top + '</ol>' : $v('<p class="mhint">Personne n’est encore classé ce mois-ci.</p>')) +
      $v('<h3>Récompenses de fin de mois</h3><ul class="rwtable">') + table + $v('</ul><p class="mhint">Classement selon ta cote Elo à la fin du mois. Les récompenses se récupèrent ici le mois suivant.</p></section>');
    return intro + '<div class="rwgrid">' + week + month + '</div>';
  }
  function rwClaim(kind, k) {
    var fn = kind === 'month' ? rpc('arena_claim_month') : rpc('arena_claim_week', { p_tier: Number(k) });
    fn.then(function (r) {
      if (r) UI.srv = Object.assign(r, { who: UI.who, err: null });
      toast($v('Récompense récupérée.'));
      if (HOST && typeof HOST.refreshInventory === 'function') HOST.refreshInventory();
      render();
    }).catch(function (e) {
      var c = String(e && e.message || '');
      toast(/already_claimed/.test(c) ? $v('Déjà récupérée.') : /not_reached/.test(c) ? $v('Palier pas encore atteint.') : /not_ranked/.test(c) ? $v('Pas de récompense pour ce mois.') : $v('Impossible de récupérer la récompense.'), true);
      srvRefresh(true);
    });
  }

  /* Salon ou partie en cours : le site affiche un bouton en haut pour y revenir (comme pour ses jeux). */
  var lastRoomSig = '';
  function reportRoom() {
    if (!HOST || typeof HOST.roomState !== 'function') return;
    var N = UI.net, st = UI.st, info = null;
    if (UI.mm && UI.mm.state === 'searching') info = { label: $v('Recherche ') + FMT[UI.mm.fmt].nom, code: '', live: false };
    else if (N && N.code) {
      var a = (N.room && N.room.arena) || {}, playing = !!(N.room && N.room.state === 'playing' && st && !st.over);
      info = { label: playing ? (a.match && a.match.team ? '2v2' : a.mm ? $v('Classé') : $v('Amical')) : a.party ? $v('Équipe') : a.mm ? $v('Classé') : $v('Salon'), code: N.code, live: playing };
    } else if (st && !st.over && isDuel()) info = { label: $v('Entraînement'), code: '', live: true };
    var sig = JSON.stringify(info); if (sig === lastRoomSig) return; lastRoomSig = sig;
    try { HOST.roomState(info); } catch (e) {}
  }
  setInterval(reportRoom, 1500);
  function render() {
    syncIdentity();
    applySitePhotos();
    var root = document.getElementById('app');
    document.body.dataset.screen = UI.screen;
    if (UI.screen === 'game' && UI.st) {
      var ci = visChat('.chatin'), keep = ci ? { v: ci.value, f: document.activeElement === ci, s: ci.selectionStart } : null;
      root.innerHTML = renderGame(); var lg = document.getElementById('log'); if (lg) lg.scrollTop = lg.scrollHeight;
      document.querySelectorAll('.clist').forEach(function (cl) { cl.scrollTop = cl.scrollHeight; }); if (UI.chatOpen) UI.chatSeen = Date.now();
      var ci2 = visChat('.chatin'); if (ci2 && keep) { ci2.value = keep.v; if (keep.f) { ci2.focus(); try { ci2.setSelectionRange(keep.s, keep.s); } catch (e) {} } }
      reportRoom(); scheduleAutoEnd(); return;
    }
    var html = UI.screen === 'deck' ? renderDeck() : UI.screen === 'duel' ? renderDuel() : UI.screen === 'friendly' ? renderFriendly() : UI.screen === 'search' ? renderSearch()
      : UI.screen === 'rules' ? renderRules() : UI.screen === 'tuto' ? renderTuto() : UI.screen === 'ranks' ? renderRanks() : UI.screen === 'rewards' ? renderRewards() : UI.screen === 'history' ? renderHistory() : UI.screen === 'settings' ? renderSettings() : renderMenu();
    root.innerHTML = html;
    if (UI.screen === 'deck') watchPool();
    reportRoom();
  }
  function go(screen) {
    removeModal('endmodal');
    if (UI.screen === 'game' && screen !== 'game' && isDuel() && UI.st && UI.st.over) { UI.st = null; UI.match = null; UI.busy = false; }
    if (screen === 'tuto' && UI.screen !== 'tuto') UI.tuto = 0;
    UI.screen = screen; UI.limit = 60; resetSelection();
    render(); try { window.scrollTo(0, 0); } catch (e) {}
    try { if (HOST && HOST.screen) HOST.screen(screen); } catch (e) {}
  }

  /* ---------- lancement d'un Duel ---------- */
  function aiDeck(level) {
    var idx = shuffle(POOL.map(function (_, i) { return i; })), pick;
    if (level === 'easy') {
      var W = { uncommon: 1, rare: 0.9, epic: 0.25 };
      pick = idx.filter(function (i) { return Math.random() < (W[POOL[i].rarity] || 0); });
    } else if (level === 'hard') {
      var H = { epic: 0.7, legendary: 1, mythic: 1, special: 0.7 };
      pick = idx.filter(function (i) { return Math.random() < (H[POOL[i].rarity] || 0); });
      pick = pick.filter(function (i) { return A.familyOfDef(POOL[i]); }).slice(0, 12).concat(pick);
    } else {
      pick = idx.filter(function (i) { return A.familyOfDef(POOL[i]); }).slice(0, 10).concat(idx);
    }
    var out = uniqueByName(pick.concat(idx));
    return out.slice(0, NEED());
  }
  function startDuel() {
    setFmt(duelFmt(), true);
    var deck = deckIdx(UI.decks.active);
    if (deck.length !== NEED()) { toast($v('Ton deck ') + FMT[fmt()].nom + $v(' doit compter ') + NEED() + $v(' cartes.'), true); return; }
    var lv = SET.level || 'normal';
    AI.level = lv === 'easy' ? 'easy' : 'normal';
    if (UI.mm) { toast($v('Annule d’abord ta recherche de partie.'), true); return; }
    setSeat(0); UI.match = { kind: 'duel', level: lv, mode: fmt(), id: 'd' + Date.now().toString(36) }; UI.busy = false;
    UI.st = A.newGame({ pool: POOL, mode: fmt(), deck0: deck, deck1: aiDeck(lv), nom0: $t('Vous'), nom1: $v('IA ') + LEVEL_FR[lv] });
    APPLY(UI.st, { type: 'setup', player: OP, uids: AI.chooseSetup(UI.st, OP) });
    UI.st.fx.length = 0;
    enterGame();
  }
  function enterGame() {
    removeModal('endmodal');
    UI.screen = 'game'; UI.endShown = false; resetSelection(); UI.inspect = null; UI.setupSel = []; UI.setupSent = false;
    render(); try { window.scrollTo(0, 0); } catch (e) {}
    if (UI.st.phase === 'setup') banner($v('Choisis 2 cartes à retourner'), '#2b7fd6');
    else banner(UI.st.turnOwner === ME ? $v('Vous commencez') : $v('L’adversaire commence'), UI.st.turnOwner === ME ? '#2b7fd6' : '#b0306a');
  }

  /* ================================================================== */
  /* Amical en ligne (salon Firebase rooms/{code}, jeu « arena », privé) */
  /* ================================================================== */
  var CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function ser(st) {
    var p = st.pool, r = st.rng, f = st.fx, l = st.log;
    st.pool = null; st.rng = null; st.fx = []; st.log = l.slice(-80);
    var j = JSON.stringify(st);
    st.pool = p; st.rng = r; st.fx = f; st.log = l;
    return j;
  }
  // 🛡️ L'état reçu en ligne est écrit par l'adversaire : aucune chaîne ne doit pouvoir fermer un attribut ou ouvrir une balise.
  function scrub(v, d) {
    if (d > 12) return null;
    if (typeof v === 'string') return v.replace(/[<>"`]/g, '').slice(0, 400);
    if (Array.isArray(v)) return v.slice(0, 2000).map(function (x) { return scrub(x, d + 1); });
    if (v && typeof v === 'object') { var o = {}; Object.keys(v).slice(0, 2000).forEach(function (k) { if (k === '__proto__' || k === 'constructor' || k === 'prototype' || /[<>"`]/.test(k)) return; o[k] = scrub(v[k], d + 1); }); return o; }
    return typeof v === 'number' && !isFinite(v) ? 0 : v;
  }
  function deser(j) { var st = scrub(JSON.parse(j), 0); st.pool = POOL; st.rng = Math.random; st.fx = []; st.log = Array.isArray(st.log) ? st.log : []; return st; }
  function db() { try { return HOST && HOST.db(); } catch (e) { return null; } }
  function seatPlayer(m) { return { id: m.pid, name: String(m.name || $v('Joueur')).slice(0, 30), avatar: m.avatar || '', uid: m.uid || null, ready: true, isHost: false, arena: true, online: true, rank: rankLoad().pts }; }

  function netAttach(code, ref, isHost) {
    var m = me();
    UI.net = { code: code, ref: ref, pid: m.pid, isHost: isHost, room: null, matchId: null, v: 0, q: Promise.resolve(), wantRematch: false };
    UI.net.cb = ref.on('value', function (snap) { if (UI.net && UI.net.ref === ref) onRoom(snap.val()); }, function () { toast($v('Connexion au salon perdue.'), true); });
  }
  function netCreate(party) {
    var D = db(), m = me();
    if (party) setFmt(party, true);
    var deck = deckIdx(UI.decks.active);
    if (!D) return; if (deck.length !== NEED()) { toast($v('Ton deck ') + FMT[fmt()].nom + $v(' doit compter ') + NEED() + $v(' cartes.'), true); return; }
    if (UI.net) netLeave();
    var tries = 0;
    (function attempt() {
      var code = ''; for (var i = 0; i < 4; i++) code += CODE_CH[Math.floor(Math.random() * CODE_CH.length)];
      var ref = D.ref('rooms/' + code);
      ref.once('value').then(function (snap) {
        if (snap.exists()) { if (++tries < 6) return attempt(); throw new Error('code'); }
        var p = seatPlayer(m); p.isHost = true;
        var room = { host: m.pid, game: 'arena', visibility: 'private', state: 'lobby', createdAt: Date.now(), lastActivity: Date.now(), maxPlayers: 2, chat: {},
          players: {}, arena: { decks: {}, mode: fmt(), party: !!party } };
        room.players[m.pid] = p; room.arena.decks[m.pid] = deck.map(function (i) { return KEY[i]; });
        return ref.set(room).then(function () {
          try { ref.onDisconnect().remove(); } catch (e) {}
          netAttach(code, ref, true); UI.screen = 'friendly'; render();
          if (party && HOST && HOST.invite) HOST.invite(code);
        });
      }).catch(function () { toast($v('Impossible de créer le salon. Réessaie.'), true); });
    })();
  }
  function netJoin(code) {
    var D = db(), m = me(), deck = deckIdx(UI.decks.active);
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!D) { toast($v('Mode Amical indisponible ici.'), true); return; }
    if (!/^[A-Z0-9]{4}$/.test(code)) { toast($v('Le code fait 4 caractères.'), true); return; }
    if (UI.net && UI.net.code === code) { go('friendly'); return; }
    if (UI.net) netLeave();
    var ref = D.ref('rooms/' + code);
    ref.once('value').then(function (snap) {
      var r = snap.val();
      if (!r) { toast($v('Salon introuvable.'), true); return; }
      if (r.game !== 'arena') { toast($v('Ce code correspond à un autre jeu du site.'), true); return; }
      if (r.arena && r.arena.mm && !(r.players || {})[m.pid]) { toast($v('Ce salon est réservé à une partie classée.'), true); return; }
      var players = r.players || {}, ids = Object.keys(players), inside = !!players[m.pid];
      if (!inside && ids.length >= 2) { toast($v('Ce salon est complet.'), true); return; }
      setFmt(r.arena && FMT[r.arena.mode] ? r.arena.mode : 'classic', true); deck = deckIdx(UI.decks.active);
      if (r.arena && r.arena.party && !inside && !m.signedIn) { toast($v('Connecte-toi sur le site pour jouer en 2v2 classé.'), true); return; }
      if (!inside && r.state !== 'lobby') { toast($v('La partie a déjà commencé.'), true); return; }
      if (!inside && deck.length !== NEED()) { UI.joinCode = code; go('friendly'); toast($v('Ce salon est en mode ') + FMT[fmt()].nom + $v(' : ton deck ') + FMT[fmt()].nom + $v(' doit compter ') + NEED() + $v(' cartes.'), true); return; }
      var up = { lastActivity: Date.now() };
      if (!inside) { up['players/' + m.pid] = seatPlayer(m); up['arena/decks/' + m.pid] = deck.map(function (i) { return KEY[i]; }); }
      else up['players/' + m.pid + '/online'] = true;
      return ref.update(up).then(function () {
        if (r.state === 'lobby') { try { ref.child('players/' + m.pid).onDisconnect().remove(); ref.child('arena/decks/' + m.pid).onDisconnect().remove(); } catch (e) {} }
        else { try { ref.child('players/' + m.pid + '/online').onDisconnect().set(false); } catch (e) {} }
        netAttach(code, ref, r.host === m.pid);
        UI.screen = 'friendly'; render();
      });
    }).catch(function () { toast($v('Impossible de rejoindre ce salon.'), true); });
  }
  function netSendDeck() {
    var N = UI.net; if (!N || !N.room || N.room.state !== 'lobby') return;
    var rm = N.room.arena && FMT[N.room.arena.mode] ? N.room.arena.mode : 'classic'; if (fmt() !== rm) return;
    var deck = deckIdx(UI.decks.active);
    N.ref.child('arena/decks/' + N.pid).set(deck.length === NEED() ? deck.map(function (i) { return KEY[i]; }) : null).catch(function () {});
  }
  function newMatch(room) {
    var N = UI.net, a = room.arena || {}, ids = Object.keys(room.players || {}), host = room.host;
    var fk = FMT[a.mode] ? a.mode : 'classic', F = FMT[fk], decks = a.decks || {};
    var teams = a.teams && a.teams.length === 2 ? a.teams : [[host], [ids.filter(function (id) { return id !== host; })[0]]];
    var bad = teams.some(function (t) { return t.some(function (id) { return !id || keysToIdx(decks[id]).length !== F.n; }); });
    if (bad) { toast($v('Chaque deck doit compter ') + F.n + $v(' cartes (mode ') + F.nom + ').', true); return; }
    function nm(t) { return t.map(function (id) { return String((room.players[id] || {}).name || $v('Joueur')); }).join(' & '); }
    function dk(t) { var out = []; t.forEach(function (id) { out = out.concat(keysToIdx(decks[id])); }); return out; }
    var st = A.newGame({ pool: POOL, mode: F.base, deck0: dk(teams[0]), deck1: dk(teams[1]), nom0: nm(teams[0]), nom1: nm(teams[1]) });
    st.fx.length = 0;
    var ratings = {}, sides = {};
    teams.forEach(function (t, i) { t.forEach(function (id) { sides[id] = i; ratings[id] = Number((a.ratings || {})[id]) || Number((room.players[id] || {}).rank) || ELO_START; }); });
    var match = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), v: 1, st: ser(st), fx: '[]', by: N.pid, seats: [teams[0][0], teams[1][0]], sides: sides, teams: teams,
      team: !!F.team, fmt: fk, at: Date.now(), ranked: !!a.mm, ratings: ratings, sid: a.sid || null };
    N.ref.update({ 'arena/match': match, 'arena/rematch': null, state: 'playing', lastActivity: Date.now() }).catch(function () { toast($v('Lancement impossible.'), true); });
  }
  function netPush(evs) {
    var N = UI.net; if (!N || !N.matchId) return;
    N.v += 1;
    var up = {};
    up['arena/match/v'] = N.v; up['arena/match/st'] = ser(UI.st); up['arena/match/fx'] = JSON.stringify(evs); up['arena/match/by'] = N.pid; up['arena/match/at'] = Date.now();
    up.lastActivity = Date.now();
    if (UI.st.over) up.state = 'ended';
    N.ref.update(up).catch(function () { toast($v('Coup non envoyé : vérifie ta connexion.'), true); });
  }
  function onRoom(room) {
    var N = UI.net; if (!N) return;
    if (!room) {
      if (UI.st && isOnline() && !UI.st.over) { UI.st.over = { winner: ME, reason: $v('L’adversaire a quitté le salon.') }; render(); setTimeout(showEnd, 300); }
      else if (!N.quiet) { toast(UI.mm ? $v('Un joueur ne s’est pas connecté. Relance la recherche.') : $v('Le salon a été fermé.'), !!UI.mm); }
      netReset(); if (UI.mm && UI.mm.state !== 'searching') mmClear();
      if (UI.screen === 'friendly' || UI.screen === 'search') { UI.screen = UI.screen === 'search' ? 'menu' : UI.screen; render(); }
      return;
    }
    N.room = room;
    var a = room.arena || {}, m = a.match;
    var rm = FMT[a.mode] ? a.mode : 'classic';
    if (room.state === 'lobby' && UI.fmt !== rm) { setFmt(rm, true); netSendDeck(); }
    // Équipe 2v2 : le chef d'équipe a trouvé une partie ; chacun rejoint le salon de jeu.
    if (a.party && a.mm && a.mm.code && (!UI.mm || UI.mm.state === 'searching')) { partyFollow(a.mm); return; }
    if (a.party && !N.isHost) {
      if (a.searching && !UI.mm) { UI.mm = { fmt: rm, elo: Number(a.searchElo) || rankLoad().pts, since: Number(a.searching) || Date.now(), window: 100, state: 'searching', follower: true }; }
      else if (!a.searching && UI.mm && UI.mm.follower) UI.mm = null;
    }
    // Partie classée : l'hôte lance dès que les joueurs attendus sont là avec leur deck.
    if (a.mm && room.state === 'lobby' && N.isHost && !m && !N.starting) {
      var flat = (a.teams || []).reduce(function (o, t) { return o.concat(t); }, []), need = FMT[rm].n, dks = a.decks || {};
      if (flat.length && flat.every(function (id) { return room.players && room.players[id] && dks[id] && dks[id].length === need; })) { N.starting = true; newMatch(room); }
    }
    if (m && m.id !== N.matchId) {
      var seat = m.sides && m.sides[N.pid] != null ? m.sides[N.pid] : m.seats && m.seats[0] === N.pid ? 0 : (m.seats && m.seats[1] === N.pid ? 1 : -1);
      if (seat < 0) { toast($v('Tu ne fais pas partie de cette partie.'), true); return; }
      N.matchId = m.id; N.v = m.v; N.wantRematch = false;
      try { N.ref.onDisconnect().cancel(); N.ref.child('players/' + N.pid).onDisconnect().cancel(); N.ref.child('arena/decks/' + N.pid).onDisconnect().cancel(); } catch (e) {}
      try { N.ref.child('players/' + N.pid + '/online').onDisconnect().set(false); } catch (e) {}
      setSeat(seat); UI.match = { kind: 'online' }; UI.busy = false;
      if (UI.mm) mmClear();
      UI.st = deser(m.st);
      enterGame();
      if (UI.st.over) setTimeout(showEnd, 400);
      return;
    }
    if (m && m.v > N.v) {
      N.v = m.v;
      if (m.by !== N.pid) {
        var snapshot = { st: m.st, fx: m.fx };
        N.q = N.q.then(function () { return applyRemote(snapshot); }).catch(function () {});
      }
    }
    if (m && N.isHost && UI.st && UI.st.phase === 'setup' && m.setup && m.setup[0] && m.setup[1] && !N.setupBusy) {
      N.setupBusy = true;
      var s0 = [].concat(m.setup[0]), s1 = [].concat(m.setup[1]);
      N.q = N.q.then(function () {
        if (!UI.st || UI.st.phase !== 'setup') return;
        APPLY(UI.st, { type: 'setup', player: 0, uids: s0 }); UI.st.fx.length = 0;
        return run({ type: 'setup', player: 1, uids: s1 }).then(function (res) {
          if (res.ok) { resetSelection(); render(); turnBanner(); }
        });
      }).catch(function () {}).then(function () { N.setupBusy = false; });
    }
    if (m && m.forfeit && UI.st && !UI.st.over) {
      var loser = m.sides && m.sides[m.forfeit] != null ? m.sides[m.forfeit] : m.seats[0] === m.forfeit ? 0 : 1, quit = room.players && room.players[m.forfeit];
      UI.st.over = { winner: 1 - loser, reason: (m.team && quit ? String(quit.name || $v('Un joueur')) + ' (' + UI.st.players[loser].nom + ')' : UI.st.players[loser].nom) + $v(' a abandonné.') };
      resetSelection(); render(); setTimeout(showEnd, 300);
    }
    if (m && a.rematch && N.isHost && UI.st && UI.st.over && !a.mm) {
      var ids = Object.keys(room.players || {});
      if (ids.length === 2 && ids.every(function (id) { return a.rematch[id]; })) newMatch(room);
    }
    if (UI.screen === 'friendly' || UI.screen === 'search') render();
    if (UI.screen === 'game') { var oc = document.getElementById('oppstatus'); if (oc) oc.outerHTML = oppStatus(); }
  }
  function applyRemote(snap) {
    if (!UI.st) return Promise.resolve();
    var ghosts = snapshotGhosts(), turnBefore = UI.st.turnOwner, evs = [];
    try { evs = scrub(JSON.parse(snap.fx || '[]'), 0); if (!Array.isArray(evs)) evs = []; } catch (e) { evs = []; }
    UI.st = deser(snap.st);
    if (!myMove() || UI.st.over) resetSelection();
    if (UI.inspect && !UI.st.cards[UI.inspect]) UI.inspect = null;
    if (UI.screen !== 'game') return Promise.resolve();
    return playEvents(evs, ghosts).then(function () {
      if (UI.st.turnOwner !== turnBefore && !UI.st.over) turnBanner();
      render();
      if (UI.st.over) setTimeout(showEnd, 420);
    });
  }
  function oppStatus() {
    var N = UI.net, room = N && N.room, txt = '';
    var m = room && room.arena && room.arena.match;
    if (room && room.players && m && m.sides) {
      var off = Object.keys(m.sides).filter(function (id) { return id !== N.pid && (!room.players[id] || room.players[id].online === false); });
      txt = off.length ? '<span class="oppst off">' + off.map(function (id) { var p = room.players[id]; return esc(String((p && p.name) || $v('Joueur'))); }).join(', ') + $v(' hors ligne</span>') : '<span class="oppst">' + (m.team ? $v('tout le monde est en ligne') : $v('adversaire en ligne')) + '</span>';
    } else if (room && room.players) {
      var opp = Object.keys(room.players).filter(function (id) { return id !== N.pid; })[0], p = opp && room.players[opp];
      if (!p) txt = $v('<span class="oppst off">adversaire parti</span>');
      else if (p.online === false) txt = $v('<span class="oppst off">adversaire hors ligne</span>');
      else txt = $v('<span class="oppst">adversaire en ligne</span>');
    }
    return '<span id="oppstatus">' + txt + '</span>';
  }
  function netForfeit() {
    var N = UI.net; if (!N || !N.matchId) return;
    N.ref.child('arena/match/forfeit').set(N.pid).catch(function () {});
    N.ref.update({ state: 'ended', lastActivity: Date.now() }).catch(function () {});
  }
  function netReset() { var N = UI.net; if (N) { try { N.ref.off('value', N.cb); } catch (e) {} } UI.net = null; if (isOnline()) { UI.match = null; } }
  function netLeave() {
    var N = UI.net; if (!N) return;
    var room = N.room || {}, ids = Object.keys(room.players || {});
    if (UI.st && isOnline() && !UI.st.over) netForfeit();
    var others = ids.filter(function (id) { return id !== N.pid && room.players[id] && room.players[id].online !== false; });
    try { N.ref.off('value', N.cb); } catch (e) {}
    if ((N.isHost && room.state === 'lobby') || !others.length) N.ref.remove().catch(function () {});
    else { var up = { lastActivity: Date.now() }; up['players/' + N.pid] = null; if (room.state === 'lobby') up['arena/decks/' + N.pid] = null; N.ref.update(up).catch(function () {}); }
    try { N.ref.onDisconnect().cancel(); } catch (e) {}
    UI.net = null;
    if (isOnline()) { UI.st = null; UI.match = null; }
  }
  /* ================================================================== */
  /* Parties classées : recherche d'adversaires (Supabase arena_mm_*),  */
  /* puis salon de jeu privé (Firebase rooms/{code}) créé par l'hôte.   */
  /* ================================================================== */
  function rpc(n, a) { return HOST && HOST.rpc ? HOST.rpc(n, a || {}) : Promise.reject(new Error('offline')); }
  function mmClear() { if (UI.mm && UI.mm.timer) clearTimeout(UI.mm.timer); if (UI.mm && UI.mm.tick) clearInterval(UI.mm.tick); UI.mm = null; }
  function mmErr(e) {
    var c = String((e && e.message) || '');
    return /not_authenticated/.test(c) ? $v('Connecte-toi sur le site pour jouer en ligne.') : /unavailable/.test(c) ? $v('Le jeu en ligne n’est pas disponible pour ton compte.')
      : /Could not find|PGRST202|404/.test(c) ? $v('La recherche de partie n’est pas encore ouverte.') : $v('Recherche impossible : vérifie ta connexion.');
  }
  function mmStart(f, mate, mateElo) {
    if (!canOnline()) { toast($v('Connecte-toi sur le site pour jouer en ligne.'), true); return; }
    if (!deckOk(f)) { toast($v('Ton deck ') + FMT[f].nom + $v(' doit compter ') + FMT[f].n + $v(' cartes.'), true); return; }
    if (UI.mm) mmClear();
    setFmt(f, true);
    var mine = rankLoad().pts, elo = mate ? Math.round((mine + (Number(mateElo) || ELO_START)) / 2) : mine;
    UI.mm = { fmt: f, mate: mate || null, elo: elo, since: Date.now(), window: 100, state: 'searching', party: mate && UI.net ? UI.net.code : null };
    var mm = UI.mm;
    mm.tick = setInterval(function () {
      if (UI.mm !== mm) { clearInterval(mm.tick); return; }
      var t = document.getElementById('mmtime'); if (t) t.textContent = mmElapsed();
    }, 1000);
    if (mm.party && UI.net) UI.net.ref.child('arena').update({ searching: Date.now(), searchElo: elo, mm: null }).catch(function () {});
    if (!mm.party) go('search'); else render();
    rpc('arena_mm_join', { p_mode: FMT[f].mm, p_elo: elo, p_mate: mate || null }).then(function (r) { mmHandle(mm, r); }).catch(function (e) { mmFail(mm, e); });
  }
  function mmFail(mm, e) {
    if (UI.mm !== mm) return;
    toast(mmErr(e), true);
    if (mm.party && UI.net) UI.net.ref.child('arena/searching').set(null).catch(function () {});
    mmClear(); if (UI.screen === 'search') go('menu'); else render();
  }
  function mmHandle(mm, r) {
    if (UI.mm !== mm || mm.state !== 'searching') return;
    if (r && r.state === 'matched' && r.match) { mmFound(mm, r.match); return; }
    if (!r || r.state === 'none') { mmFail(mm, new Error('lost')); return; }
    mm.window = Number(r.window) || mm.window;
    var w = document.getElementById('mmwin'); if (w) w.textContent = '± ' + mm.window;
    mm.timer = setTimeout(function () {
      if (UI.mm !== mm) return;
      rpc('arena_mm_poll').then(function (x) { mmHandle(mm, x); }).catch(function () { if (UI.mm === mm) mm.timer = setTimeout(function () { mmHandle(mm, { state: 'waiting', window: mm.window }); }, 1500); });
    }, 2000);
  }
  function mmCancel() {
    var mm = UI.mm; if (!mm) return;
    var party = mm.party && UI.net;
    mmClear();
    rpc('arena_mm_leave').catch(function () {});
    if (party) { UI.net.ref.child('arena').update({ searching: null, searchElo: null }).catch(function () {}); render(); }
    else go('menu');
  }
  /* Le chef d'équipe transmet la partie trouvée à son coéquipier, puis ferme le salon d'équipe. */
  function mmFound(mm, match) {
    if (mm.party && UI.net && UI.net.code === mm.party) {
      var pref = UI.net.ref;
      pref.child('arena').update({ mm: match, searching: null }).catch(function () {});
      leaveQuiet(); setTimeout(function () { pref.remove().catch(function () {}); }, 4000);
    }
    mmEnter(mm, match);
  }
  function partyFollow(match) {
    var N = UI.net; if (!N || N.isHost) return;
    if (UI.mm && UI.mm.match && UI.mm.match.code === match.code) return;
    leaveQuiet();
    var mm = UI.mm || { fmt: MM_FMT[match.mode] || 'team', elo: rankLoad().pts, since: Date.now(), window: 100 };
    UI.mm = mm; mm.follower = true;
    mmEnter(mm, match);
  }
  /* Quitte le salon courant sans abandon ni fermeture (passage du salon d'équipe au salon de jeu). */
  function leaveQuiet() {
    var N = UI.net; if (!N) return;
    N.quiet = true;
    try { N.ref.off('value', N.cb); } catch (e) {}
    try { N.ref.child('players/' + N.pid).onDisconnect().cancel(); N.ref.onDisconnect().cancel(); } catch (e) {}
    UI.net = null;
  }
  function mmEnter(mm, match) {
    var D = db(), m = me(), teams = match.teams || [], flat = teams.length === 2 ? teams[0].concat(teams[1]) : [];
    if (!D || flat.indexOf(m.pid) < 0) { toast($v('Partie introuvable.'), true); mmClear(); go('menu'); return; }
    mm.state = 'joining'; mm.match = match;
    var f = MM_FMT[match.mode] || 'classic'; setFmt(f, true);
    var deck = deckIdx(UI.decks.active).map(function (i) { return KEY[i]; });
    var code = String(match.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4), ref = D.ref('rooms/' + code);
    if (UI.net) leaveQuiet();
    UI.screen = 'search'; render();
    var host = match.host === m.pid;
    if (host) {
      var room = { host: m.pid, game: 'arena', visibility: 'private', state: 'lobby', createdAt: Date.now(), lastActivity: Date.now(), maxPlayers: flat.length, chat: {},
        players: {}, arena: { decks: {}, mode: f, mm: true, ranked: true, teams: teams, sid: match.id || null, ratings: match.ratings || null } };
      room.players[m.pid] = seatPlayer(m); room.arena.decks[m.pid] = deck;
      ref.set(room).then(function () {
        try { ref.onDisconnect().remove(); } catch (e) {}
        netAttach(code, ref, true); render();
      }).catch(function () { toast($v('Impossible de créer le salon de jeu.'), true); mmClear(); go('menu'); });
    } else {
      var tries = 0;
      (function attempt() {
        if (UI.mm !== mm) return;
        ref.once('value').then(function (snap) {
          var r = snap.val();
          if (!r || !r.arena || !r.arena.mm) { if (++tries < 25) { setTimeout(attempt, 800); return; } throw new Error('absent'); }
          var up = { lastActivity: Date.now() }; up['players/' + m.pid] = seatPlayer(m); up['arena/decks/' + m.pid] = deck;
          return ref.update(up).then(function () {
            try { ref.child('players/' + m.pid + '/online').onDisconnect().set(false); } catch (e) {}
            netAttach(code, ref, false); render();
          });
        }).catch(function () { if (UI.mm === mm) { toast($v('Le salon de jeu n’a pas pu être rejoint. Relance la recherche.'), true); mmClear(); go('menu'); } });
      })();
    }
    // Si un joueur ne vient pas, on abandonne le salon après 40 s.
    setTimeout(function () {
      if (UI.mm === mm && mm.state === 'joining') { toast($v('Un joueur ne s’est pas connecté. Relance la recherche.'), true); if (UI.net) netLeave(); mmClear(); go('menu'); }
    }, 40000);
  }

  /* 2v2 : l'équipe a deux coups par tour, chaque coéquipier en joue un, à tour de rôle (le premier change à chaque tour). */
  function teamMatch() { var a = UI.net && UI.net.room && UI.net.room.arena, m = a && a.match; return isOnline() && m && m.team && m.teams ? m : null; }
  function teamMate() {
    var m = teamMatch(); if (!m) return null;
    var pid = UI.net.pid, t = m.teams[m.sides[pid]] || []; return { team: t, mate: t.filter(function (id) { return id !== pid; })[0] || null };
  }
  function mateName() { var tm = teamMate(), p = tm && tm.mate && UI.net.room.players && UI.net.room.players[tm.mate]; return String((p && p.name) || $v('ton coéquipier')); }
  function teamMayAct() {
    var tm = teamMate(), st = UI.st; if (!tm || !tm.mate || !st || st.phase !== 'play') return true;
    var p = UI.net.room.players && UI.net.room.players[tm.mate];
    if (!p || p.online === false) return true;                      // coéquipier parti : on joue seul
    var n = st.tm && st.tm.t === st.turnNo ? st.tm.n || {} : {}, mine = n[UI.net.pid] || 0, his = n[tm.mate] || 0;
    if (mine !== his) return mine < his;
    return tm.team[Math.floor(st.turnNo / 2) % tm.team.length] === UI.net.pid;
  }
  function myMove() { return !!(UI.st && UI.st.turnOwner === ME && teamMayAct()); }
  function countTeamMove(before, after) {
    if (!teamMatch() || !UI.st || after >= before) return;
    var st = UI.st; if (!st.tm || st.tm.t !== st.turnNo) st.tm = { t: st.turnNo, n: {} };
    st.tm.n[UI.net.pid] = (st.tm.n[UI.net.pid] || 0) + 1;
  }

  function copy(text, ok) {
    var done = function () { toast(ok); };
    try { navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); }); } catch (e) { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) { var t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (e) {} t.remove(); }
  function shareLink(code) {
    var base = '';
    try { base = window.parent.location.origin + window.parent.location.pathname; } catch (e) { base = location.origin + location.pathname.replace(/arena\/.*$/, ''); }
    return base + '?arena=' + code;
  }

  /* Règles en jeu : les mêmes que la page Règles, dans une fenêtre. */
  function openRules() {
    removeModal('rulesmodal');
    var box0 = document.createElement('div'); box0.className = 'modal'; box0.id = 'rulesmodal';
    box0.innerHTML = $v('<div class="box rulesbox"><div class="rbhead"><h2>Règles</h2><button class="ghostbtn" data-act="closemodal">Fermer</button></div><div class="rbody inmodal">') + rulesBody() + '</div></div>';
    document.body.appendChild(box0);
  }

  /* ---------- événements ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var act = el.dataset.act;
    if (act === 'closemodal') { removeModal('rulesmodal'); return; }
    if (act === 'closesheet') { removeModal('sheetmodal'); return; }
    if (act === 'sheet') { if (el.dataset.uid) sheetForUid(parseInt(el.dataset.uid, 10)); else sheetForPool(parseInt(el.dataset.i, 10)); return; }
    if (act === 'deckrow') return;
    if (e.target.closest('#endmodal') && ['again', 'go', 'rematch', 'netleave', 'mmagain'].indexOf(act) < 0) return;

    if (act === 'go') { go(el.dataset.s); return; }
    if (act === 'resume') { if (UI.st) { UI.screen = 'game'; render(); } return; }
    /* decks */
    if (act === 'editdeck') { UI.editing = parseInt(el.dataset.n, 10); render(); return; }
    if (act === 'fmt') {
      if (UI.net && UI.net.room && UI.net.room.state === 'lobby' && el.dataset.v !== fmt() && UI.screen !== 'deck') { toast($v('Dans un salon, c’est l’hôte qui choisit le mode.'), true); return; }
      setFmt(el.dataset.v); render(); return;
    }
    if (act === 'roommode') { if (UI.net && UI.net.isHost && UI.net.room && UI.net.room.state === 'lobby') UI.net.ref.child('arena/mode').set({ classic: 'quick', quick: 'classic', team: 'teamq', teamq: 'team' }[fmt()] || 'classic').catch(function () {}); return; }
    if (act === 'setactive' || act === 'pickactive') { UI.decks.active = parseInt(el.dataset.n, 10); saveDecks(); netSendDeck(); render(); return; }
    if (act === 'pick') {
      var i = parseInt(el.dataset.i, 10), deck = deckIdx(UI.editing), pos = deck.indexOf(i);
      if (pos >= 0) deck.splice(pos, 1);
      else if (deck.length >= NEED()) { toast(NEED() + $v(' cartes maximum en mode ') + FMT[fmt()].nom + $v(' : retire-en une d’abord.'), true); return; }
      else if (deck.some(function (k) { return norm(POOL[k].name) === norm(POOL[i].name); })) { toast($v('Ce personnage est déjà dans le deck.'), true); return; }
      else deck.push(i);
      setDeckIdx(UI.editing, deck); render(); return;
    }
    if (act === 'remove') { var d2 = deckIdx(UI.editing); d2.splice(parseInt(el.dataset.i, 10), 1); setDeckIdx(UI.editing, d2); render(); return; }
    if (act === 'clear') { setDeckIdx(UI.editing, []); render(); return; }
    if (act === 'autodeck') { var ad = autoDeck(UI.colMode === 'mine'); if (ad.length < NEED()) toast($v('Pas assez de cartes éligibles : ') + ad.length + '/' + NEED() + '.', true); setDeckIdx(UI.editing, ad); render(); return; }
    if (act === 'random') {
      var om = UI.colMode === 'mine' ? ownedMap() : null;
      setDeckIdx(UI.editing, uniqueByName(shuffle(POOL.map(function (_, k) { return k; }).filter(function (k) { return isOwned(k, om); }))).slice(0, NEED())); render(); return;
    }
    if (act === 'colmode') { UI.colMode = el.dataset.v; UI.limit = 60; render(); return; }
    if (act === 'rarity') { UI.rarity = el.dataset.r; UI.limit = 60; render(); return; }
    if (act === 'more') { poolMore(); return; }
    if (act === 'resetfilters') { UI.search = ''; UI.rarity = 'all'; UI.series = 'all'; UI.hideChosen = false; UI.limit = 60; render(); return; }
    if (act === 'totop') { var pt = document.querySelector('.poolsec'); if (pt) pt.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    if (act === 'todeck') { var dl = document.querySelector('.builder aside'); if (dl) dl.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    /* réglages */
    if (act === 'fxset') { UI.fxOn = SET.fx = el.dataset.v === '1'; saveSet(); render(); return; }
    if (act === 'sfxset') { SET.sfx = el.dataset.v === '1'; if (window.ArenaSfx) window.ArenaSfx.enabled(SET.sfx); saveSet(); if (SET.sfx) sfx('click'); render(); return; }
    if (act === 'speed') { SET.speed = el.dataset.v; saveSet(); render(); return; }
    if (act === 'level') { SET.level = el.dataset.v; saveSet(); render(); return; }
    if (act === 'clearhist') { save(histKey(), []); render(); return; }
    /* duel */
    if (act === 'startduel') { startDuel(); return; }
    if (act === 'again') { removeModal('endmodal'); if (isOnline()) return; startDuel(); return; }
    /* amical */
    if (act === 'netcreate') { netCreate(); return; }
    if (act === 'mmfmt') { if (el.dataset.g === 'team') SET.teamMode = el.dataset.v; else SET.duelMode = el.dataset.v; saveSet(); setFmt(el.dataset.v, true); render(); return; }
    if (act === 'tutogo') { UI.tuto = Number(el.dataset.k) || 0; render(); window.scrollTo(0, 0); return; }
    if (act === 'tutoquit') { save('sakuArena:tuto', true); go('menu'); return; }
    if (act === 'tutoend') { save('sakuArena:tuto', true); if (el.dataset.v === 'rules') { go('rules'); return; } SET.level = 'easy'; saveSet(); go('menu'); setTimeout(function () { var b = document.querySelector('[data-act=casualgo][data-v=train]'); if (b && !b.disabled) b.click(); }, 60); return; }
    if (act === 'rjump') { var tg = document.getElementById('r-' + el.dataset.id); if (tg) { e.preventDefault(); tg.scrollIntoView({ behavior: 'smooth', block: 'start' }); } return; }
    if (act === 'rwclaim') { rwClaim('week', el.dataset.k); return; }
    if (act === 'rwmonth') { rwClaim('month'); return; }
    if (act === 'rwreload') { srvRefresh(true); render(); return; }
    if (act === 'login') { HOST.login(); return; }
    if (act === 'mmstart') { if (UI.net) { toast($v('Quitte d’abord ton salon.'), true); return; } mmStart(el.dataset.v); return; }
    if (act === 'mmcancel') { mmCancel(); return; }
    if (act === 'casualgo') { if (el.dataset.v === 'friendly') { go('friendly'); return; } SET.level = SET.level || 'normal'; startDuel(); return; }
    if (act === 'mmabort') { if (UI.net) netLeave(); mmClear(); go('menu'); return; }
    if (act === 'mmagain') { var lastF = fmt(); removeModal('endmodal'); if (UI.net) netLeave(); UI.st = null; UI.match = null; mmStart(lastF); return; }
    if (act === 'partycreate') { if (UI.mm) { toast($v('Annule d’abord ta recherche.'), true); return; } netCreate(el.dataset.v === 'teamq' ? 'teamq' : 'team'); return; }
    if (act === 'partysearch') {
      var N2 = UI.net, rm2 = N2 && N2.room; if (!N2 || !N2.isHost || !rm2) return;
      var mate = Object.keys(rm2.players || {}).filter(function (id) { return id !== N2.pid; })[0];
      if (!mate) { toast($v('Invite d’abord ton coéquipier.'), true); return; }
      mmStart(rm2.arena.mode, mate, (rm2.players[mate] || {}).rank); return;
    }
    if (act === 'netjoin') { var inp = document.getElementById('joincode'); netJoin(inp ? inp.value : ''); return; }
    if (act === 'netstart') { if (UI.net && UI.net.room) newMatch(UI.net.room); return; }
    if (act === 'netleave') { var wasMm = UI.net && UI.net.room && UI.net.room.arena && UI.net.room.arena.mm; if (UI.mm && UI.mm.party) mmCancel(); netLeave(); if (wasMm) { UI.st = null; UI.match = null; } go(wasMm ? 'menu' : 'friendly'); return; }
    if (act === 'copycode') { if (UI.net) copy(UI.net.code, $v('Code copié.')); return; }
    if (act === 'copylink') { if (UI.net) copy(shareLink(UI.net.code), $v('Lien copié.')); return; }
    if (act === 'invite') { if (UI.net && HOST && HOST.invite) HOST.invite(UI.net.code); return; }
    if (act === 'rematch') {
      if (!UI.net) return; UI.net.wantRematch = true; el.textContent = $v('En attente de l’adversaire…'); el.disabled = true;
      UI.net.ref.child('arena/rematch/' + UI.net.pid).set(true).catch(function () {}); return;
    }
    if (act === 'rules') { openRules(); return; }
    if (act === 'journal') {
      if (!UI.st) return;
      var jl = UI.st.log.slice(-80).map(function (l) { return '<div class="l-' + l.type + ' entry">' + esc(l.text) + '</div>'; }).join('');
      openSheet($v('<h2>Journal</h2><div class="logbox journal">') + (jl || $v('<div class="sub">Aucun événement.</div>')) + '</div>');
      var jb = document.querySelector('#sheetmodal .journal'); if (jb) jb.scrollTop = jb.scrollHeight;
      return;
    }
    if (act === 'forfeit') {
      if (!UI.st || UI.st.over) return;
      if (!el.classList.contains('confirm')) { el.classList.add('confirm'); el.textContent = $v('Confirmer l’abandon'); setTimeout(function () { if (el.isConnected) { el.classList.remove('confirm'); el.textContent = $v('Abandonner'); } }, 3000); return; }
      if (isOnline()) { netForfeit(); return; }
      UI.st.over = { winner: OP, reason: $v('Vous avez abandonné.') }; UI.busy = false; resetSelection(); render(); setTimeout(showEnd, 200); return;
    }

    if (!UI.st || UI.st.over || UI.screen !== 'game') return;
    if (UI.anim) return;
    if (UI.st.phase === 'setup') {
      if (act === 'setupok') { confirmSetup(); return; }
      if (act === 'card') {
        var su = parseInt(el.dataset.uid, 10), so = parseInt(el.dataset.owner, 10);
        UI.inspect = su;
        if (so === ME && !setupDone()) {
          var k = UI.setupSel.indexOf(su);
          if (k >= 0) UI.setupSel.splice(k, 1);
          else { if (UI.setupSel.length >= 2) UI.setupSel.shift(); UI.setupSel.push(su); }
        }
        render();
      }
      return;
    }
    if (act === 'card' && UI.mode === 'idle' && !myMove()) { UI.inspect = el.dataset.uid ? parseInt(el.dataset.uid, 10) : UI.inspect; render(); return; }
    if (UI.st.turnOwner !== ME) { toast($v('C’est au tour de l’adversaire.'), true); return; }
    if (!myMove()) { toast($v('Ce coup est pour ') + mateName() + '.', true); return; }

    if (act === 'draw') { doAction({ type: 'draw' }); return; }
    if (act === 'chattoggle') { UI.chatOpen = !UI.chatOpen; UI.chatSeen = Date.now(); render(); if (UI.chatOpen) { var ci = visChat('.chatin'); if (ci) ci.focus(); } return; }
    if (act === 'deselect' || act === 'cancel') { resetSelection(); render(); return; }

    if (act === 'card' || act === 'cell') {
      var owner = parseInt(el.dataset.owner, 10), slot = parseInt(el.dataset.slot, 10);
      var uid = el.dataset.uid ? parseInt(el.dataset.uid, 10) : UI.st.players[owner].terrain[slot];
      var T = currentTargets();
      if (UI.mode === 'ability' && UI.pending) {
        if (T.kind === 'cell') {
          if (T.cells.has(owner + ':' + slot)) doAction({ type: 'ability', uid: UI.sel.uid, key: UI.pending.key, cell: { owner: owner, slot: slot } });
          else toast($v('Case invalide.'), true);
          return;
        }
        if (!uid || !T.uids.has(uid)) { toast($v('Cible invalide.'), true); return; }
        if (UI.pending.cible === 'allie-puis-ennemi' && !UI.pending.stage1) { UI.pending.stage1 = uid; render(); return; }
        if (UI.pending.stage1) doAction({ type: 'ability', uid: UI.sel.uid, key: UI.pending.key, target: UI.pending.stage1, target2: uid });
        else doAction({ type: 'ability', uid: UI.sel.uid, key: UI.pending.key, target: uid });
        return;
      }
      if (act === 'cell') {
        if (UI.mode === 'place' && UI.sel) doAction({ type: 'place', handIndex: UI.sel.index, slot: slot });
        else if (UI.mode === 'move' && UI.sel) doAction({ type: 'moveSingle', uid: UI.sel.uid, slot: slot });
        return;
      }
      if (UI.mode === 'place' && UI.sel && UI.sel.index != null && owner === ME && uid) {
        if (UI.st.cards[uid].faceUp) doAction({ type: 'replace', handIndex: UI.sel.index, slot: slot });
        else toast($v('Seule une carte visible peut être remplacée.'), true);
        return;
      }
      if (UI.mode === 'attack') {
        if (T.uids.has(uid)) doAction({ type: 'attack', attacker: UI.sel.uid, target: uid }); else toast($v('Cible invalide.'), true);
        return;
      }
      if (UI.mode === 'move') {
        if (owner !== ME) { toast($v('Seules vos cartes se déplacent.'), true); return; }
        if (uid === UI.sel.uid) { resetSelection(); render(); return; }
        doAction({ type: 'moveSwap', a: UI.sel.uid, b: uid }); return;
      }
      UI.inspect = uid; UI.sel = { uid: uid }; UI.mode = 'idle'; render(); return;
    }
    if (UI.st.refill) {
      var R2 = UI.st.refill;
      if (act === 'hand') { doAction({ type: 'refill', slot: R2.slots[0], from: 'hand', handIndex: parseInt(el.dataset.i, 10) }); return; }
      if (act === 'refilldeck') { doAction({ type: 'refill', slot: R2.slots[0], from: 'deck' }); return; }
      if (act === 'card') { UI.inspect = parseInt(el.dataset.uid, 10); render(); return; }
      toast($v('Remplis d’abord ta case vide : carte de ta main ou de la pioche.'), true); return;
    }
    if (act === 'hand') {
      var hi = parseInt(el.dataset.i, 10);
      UI.sel = { index: hi, uid: null }; UI.inspect = UI.st.players[ME].hand[hi]; UI.mode = 'place'; render(); return;
    }
    if (act === 'reveal' && UI.sel && UI.sel.uid) { doAction({ type: 'reveal', uid: UI.sel.uid }); return; }
    if (act === 'toattack') { UI.mode = 'attack'; render(); return; }
    if (act === 'tomove') { UI.mode = 'move'; render(); return; }
    if (act === 'ability' && UI.sel && UI.sel.uid) {
      var key = el.dataset.key, ab = null;
      A.abilitiesOf(UI.st, UI.sel.uid).forEach(function (a) { if (a.key === key) ab = a; });
      if (!ab) return;
      if (ab.cible === 'ennemi' || ab.cible === 'allie' || ab.cible === 'case' || ab.cible === 'ennemi-cache' || ab.cible === 'allie-puis-ennemi' || ab.cible === 'visible') {
        UI.pending = { key: key, nom: ab.nom, cible: ab.cible, stage1: null }; UI.mode = 'ability'; render();
        var T2 = currentTargets();
        if (!T2.uids.size && !T2.cells.size) toast($v('Aucune cible possible pour ') + ab.nom + $v(' pour l’instant.'), true);
      } else doAction({ type: 'ability', uid: UI.sel.uid, key: key });
      return;
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target.id === 'q') {
      UI.search = e.target.value; UI.limit = 60;
      var pos = e.target.selectionStart; render();
      var q2 = document.getElementById('q'); if (q2) { q2.focus(); q2.setSelectionRange(pos, pos); }
    }
    if (e.target.id === 'joincode') { var v = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4); if (v !== e.target.value) e.target.value = v; UI.joinCode = v; }
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'series') { UI.series = e.target.value; UI.limit = 60; render(); }
    if (e.target.id === 'sortby') { UI.sort = e.target.value; SET.deckSort = UI.sort; saveSet(); UI.limit = 60; render(); }
    if (e.target.id === 'hidechosen') { UI.hideChosen = e.target.checked; UI.limit = 60; render(); }
    if (e.target.id === 'rankmode' && FMT[e.target.value]) { SET.rankedMode = e.target.value; SET.duelMode = FMT[e.target.value].base; saveSet(); setFmt(e.target.value, true); render(); }
    if (e.target.id === 'casualmode') { SET.level = e.target.value; saveSet(); render(); }
    if (e.target.id === 'deckname') { UI.decks.decks[UI.editing].name = (e.target.value.trim() || ($v('Deck ') + (UI.editing + 1))).slice(0, 24); saveDecks(); render(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.getElementById('sheetmodal')) { removeModal('sheetmodal'); return; }
    if (e.key === 'Escape' && !UI.anim) { removeModal('rulesmodal'); resetSelection(); if (UI.screen === 'game') render(); }
    if (e.key === 'Enter' && e.target && e.target.id === 'joincode') { netJoin(e.target.value); }
  });
  window.addEventListener('pagehide', function () { if (UI.net && UI.net.room && UI.net.room.state === 'lobby' && UI.net.isHost) { try { UI.net.ref.remove(); } catch (e) {} } });

  /* ---------- API pour le site ---------- */
  window.ArenaApp = {
    // Changement de langue : Arena se recharge, sauf pendant une partie, un salon ou une recherche.
    canReload: function () { return !UI.net && !UI.mm && !(UI.st && !UI.st.over); },
    join: function (code) { syncIdentity(); netJoin(code); },
    open: function (screen) { go(screen || 'menu'); },
    refresh: function () { SITEID = null; if (UI.screen !== 'game') render(); }
  };
  window.addEventListener('error', function (e) { toast($v('Erreur : ') + e.message, true); });
  UI.render = render;
  UI.rankLogo = rankLogo;
  UI.rankPoints = rankPoints;
  UI.cardFace = cardFace;   // aperçu des cartes classiques
  UI.showEnd = showEnd;
  UI.doAction = doAction;
  UI.isAnimating = function () { return UI.anim || UI.busy; };
  window.__ARENA_UI = UI;
  UI.screen = 'menu';
  render();
  try { if (HOST && HOST.ready) HOST.ready(); } catch (e) {}
})();
