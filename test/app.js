    const firebaseConfig = {
      apiKey: "AIzaSyAbXV8BIBF5jdfGxIUja2tIEkRh72s2gaU",
      authDomain: "sakugame-e14de.firebaseapp.com",
      databaseURL: "https://sakugame-e14de-default-rtdb.europe-west1.firebasedatabase.app/",
      projectId: "sakugame-e14de",
      storageBucket: "sakugame-e14de.firebasestorage.app",
      messagingSenderId: "921379342493",
      appId: "1:921379342493:web:804fbf88163c2df0ddac74",
      measurementId: "G-EFHR28CLN5"
    };
    firebase.initializeApp(firebaseConfig);
    const database = firebase.database();

    // 🔢 BUILD STAMP — must match <meta saku-build> in index.html.
    // If a stale index.html pairs with a fresh app.js (browser/Pages cache
    // mix after an update), the new code would crash on missing elements —
    // so we shout a loud "hard refresh!" warning instead of failing quietly.
    const SAKU_BUILD = '387';
    document.addEventListener('DOMContentLoaded', () => {
      const m = document.querySelector('meta[name="saku-build"]');
      const htmlBuild = m ? m.getAttribute('content') : null;
      if (htmlBuild !== SAKU_BUILD) {
        const msg = tPO('cache_mix', { p: (htmlBuild || '?'), a: SAKU_BUILD });
        console.error('[Sakugame] ' + msg);
        setTimeout(() => { try { showNotification(msg, 9000); } catch (e) { alert(msg); } }, 800);
      }
    });

    // ===== SVG ICON HELPER — inline UI icons from the sprite in index.html =====
    // Usage: ic('target') → <svg class="ic"><use href="#i-target"/></svg>
    // Icons inherit the text color (currentColor), so they always match.
    function ic(n, cls) {
      return '<svg class="ic' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
    }
    const GAME_ICONS = { guesswho: 'game-guesswho', undercover: 'game-undercover', battle: 'game-battle', race: 'game-race', blur: 'game-blur', hotcold: 'game-hotcold', codenames: 'game-codenames', snapshot: 'game-snapshot', wordbomb: 'game-wordbomb', niche: 'game-niche', bingo: 'game-bingo', color: 'game-color' }; // b279 : logos des jeux

    // 🌐 i18n shims (lang.js). Everything stays English if lang.js fails to load.
    function tPO(id, vars) { // sentence pattern with a name/word inside
      if (window.tP) return tP(id, vars);
      var en = {
        pos_board: "{n}'s board", switch_board: "Switch to {n}'s board",
        secret_already: "{n}'s secret is already found — switch board with the color chips!",
        think_secret: "You think {n}'s secret is {c}?",
        guess_mode: "Guess mode: click the card you think is {n}'s secret! (you are on their glowing board)",
        hunt_secret: "Hunt {n}'s secret before the others!",
        wait_question: "You are the TARGET — wait for {n}'s question…",
        wait_answer: "Waiting for {n}'s answer…",
        found_secret: "{a} found {n}'s secret:",
        hc_direct: "🎯 DIRECT HIT! {n} WAS the secret — no scoring needed!",
        hc_round_word: "{c} guesses",
        hc_log_mine: "My guesses ({c})",
        hc_top_mine_tip: "{c} of your guesses logged",
        mix_label: "Mix: {v} generic · {r} favorites",
        hc_rescore: "0 = nothing alike · 100 = that's exactly it! If they're proposing <b>{s}</b>, just send 100 — otherwise answer honestly, it decides the round.",
        hc_hide_you: "You <b>HIDE</b> this round — pick any character from the pool!",
        hc_track: "Track down the secret — this is guess <b>#{c}</b>! Scores only guide you — every guess counts 1, so find it in as few as possible!",
        hc_wait_hide: "<b>{n}</b> is choosing the secret character…",
        hc_wait_score: "<b>{n}</b> is scoring your proposal…",
        hc_found: "<b>{n}</b> found the secret in <b>{c}</b> guesses!",
        hc_reveal: "The secret was <b>{s}</b>.",
        hc_continue_wait: "Waiting for <b>{n}</b> to start the next round…",
        hc_done_found: "You found it in <b>{c}</b> guesses — <b>{t}</b> total so far! Waiting for the others…",
        hc_done_bust: "Cap reached — <b>{t}</b> guesses on your total. Waiting for the others…",
        hc_ans_by: "<b>{n}</b>'s guess",
        hc_win_total: "<b>{n}</b> wins with the fewest guesses — <b>{t}</b> total!",
        hc_win_you_total: "Fewest guesses (<b>{t}</b> total) — <b>you win the Hot & Cold!</b>",
        hc_hidden_by: "hidden by {n}",
        hc_start_round: "Start round {r} — you hide!",
        hc_pts_found: "found it in {c}",
        hc_pts_bust: "busted at {c}",
        hc_pts_left: "dropped out",
        hc_draw: "Dead even on guesses — <b>it's a draw!</b>",
        hc_draw_pts: "Dead even on points — <b>it's a draw!</b>",
        hc_win_you_total_pts: "Most points (<b>{t}</b> total) — <b>you win the Hot & Cold!</b>",
        hc_win_total_pts: "<b>{n}</b> wins with the most points — <b>{t}</b> total!",
        hc_pts_word: "{c} pts",
        hc_wins_name: "<b>{n}</b> wins!",
        hc_by_forfeit: "by forfeit — too many players left",
        hc_top_plural: "{c} guesses logged"
      }[id] || id;
      return String(en).replace(/\{(\w+)\}/g, function (m, k) { return (vars && (k in vars)) ? vars[k] : m; });
    }
    function bgIsCovers() { // true in Blur 🎬 anime-covers mode (localized titles apply there only)
      const b = (currentRoom && currentRoom.bg) || {};
      const s = (currentRoom && currentRoom.settings) || {};
      return (b.mode || s.bgMode) === 'covers';
    }
    // Localized anime DISPLAY title (FR/ES picked from AniList synonyms; EN → unchanged)
    function dTitle(n) { return (window.SAKU_I18N ? SAKU_I18N.translateAnimeTitle(n) : n); }
    // Extra accepted guess spellings for a cover (its FR/ES titles)
    function dAlt(n) { return (window.SAKU_I18N ? SAKU_I18N.animeAltTitles(n) : []); }

    // ===== HOW TO PLAY — slideshow guides on the Games menu =====
    // Each game has a short step-by-step presentation with demo scenes (mock gameplay).
    var HT = { game: null, idx: 0 };
    // 🐢 Lazy data pools (characters.js/animes.js load after first paint — see the
    // loader in index.html): read them THROUGH these getters so the demo scenes
    // keep working whatever the load state. buildHowto() re-runs on data arrival.
    var HT_POOL = (typeof GENERIC_CHARACTERS !== 'undefined' && GENERIC_CHARACTERS.length) ? GENERIC_CHARACTERS : [];
    var HT_BLUR_IMG = (typeof ANIME_COVERS !== 'undefined' && ANIME_COVERS.length) ? ANIME_COVERS[0].image : '';
    var HT_SNAP_IMG = (typeof ANIME_COVERS !== 'undefined' && ANIME_COVERS.length) ? (((typeof SNAP_PICS !== 'undefined' ? (SNAP_PICS[ANIME_COVERS[0].id] || {}) : {}).b)) || HT_BLUR_IMG : '';
    var HT_BLUR_NAME = (typeof ANIME_COVERS !== 'undefined' && ANIME_COVERS.length) ? ANIME_COVERS[0].name : 'anime cover';
    var HT_CARD_IMG = (typeof GENERIC_CHARACTERS !== 'undefined' && GENERIC_CHARACTERS.length) ? GENERIC_CHARACTERS[0].image : '';
    var HT_CARD_NAME = (typeof GENERIC_CHARACTERS !== 'undefined' && GENERIC_CHARACTERS.length) ? GENERIC_CHARACTERS[0].name : 'Levi';
    var HT_BOARD = '', HT_BOARD_OUT = '';
    var HT_SNAP_SEQ = [];
    var HT_UW = { a: 'Blue Lock', b: 'Ao Ashi', imgA: '', imgB: '' }; // fallback till undercover.js lands
    function htRefreshDataRefs() {
      HT_POOL = (typeof GENERIC_CHARACTERS !== 'undefined' && GENERIC_CHARACTERS.length) ? GENERIC_CHARACTERS : [];
      HT_BLUR_IMG = (typeof ANIME_COVERS !== 'undefined' && ANIME_COVERS.length) ? ANIME_COVERS[0].image : '';
      HT_SNAP_IMG = (typeof ANIME_COVERS !== 'undefined' && ANIME_COVERS.length) ? (((typeof SNAP_PICS !== 'undefined' ? (SNAP_PICS[ANIME_COVERS[0].id] || {}) : {}).b)) || HT_BLUR_IMG : '';
      HT_BLUR_NAME = (typeof ANIME_COVERS !== 'undefined' && ANIME_COVERS.length) ? ANIME_COVERS[0].name : 'anime cover';
      { const sp = (typeof SNAP_PICS !== 'undefined' && typeof ANIME_COVERS !== 'undefined' && ANIME_COVERS.length) ? (SNAP_PICS[ANIME_COVERS[0].id] || {}) : {};
        HT_SNAP_SEQ = [ sp.p && sp.p[0], sp.p && sp.p[1], HT_SNAP_IMG ].filter(Boolean);
        // real Undercover pair straight from the game's own deck (with its official artwork)
        try {
          const pr = (typeof UNDERCOVER_PAIRS !== 'undefined' && UNDERCOVER_PAIRS.length) ? UNDERCOVER_PAIRS.find(function (p) { return p && p.imgA && p.imgB; }) || UNDERCOVER_PAIRS[0] : null;
          if (pr) HT_UW = { a: pr.a, b: pr.b, imgA: pr.imgA || '', imgB: pr.imgB || '' };
        } catch (e) {}
      }
      if (typeof HT_NAMES !== 'undefined') {
        HT_BOARD = '<div class="mk-grid">' + HT_NAMES.map(function (n, i) { return htCharReal(n, i === 3 ? 'secret' : ''); }).join('') + '</div>';
        HT_BOARD_OUT = '<div class="mk-grid">' + HT_NAMES.map(function (n, i) { return htCharReal(n, [0, 2, 6].indexOf(i) >= 0 ? 'out' : (i === 3 ? 'secret' : '')); }).join('') + '</div>';
      }
    }

    function htChip(txt, cls) { return '<span class="mk-chip' + (cls ? ' ' + cls : '') + '">' + txt + '</span>'; }
    function htQ(text, btn) {
      return '<div class="mk-q"><div class="mk-in">' + text + '</div><div class="mk-btn">' + (btn || 'Send') + '</div></div>';
    }
    function htScene(html) { return '<div class="mock">' + html + '</div>'; }

    // Real character photos straight from the game pool (characters.js)
    const HT_NAMES = ['Levi', 'Naruto Uzumaki', 'Eren Yeager', 'Mikasa Ackerman', 'Rem', 'Saitama', 'Light Yagami', 'Usagi Tsukino'];
    function htImgFail(img) { // fallback if a character photo ever fails to load
      const d = document.createElement('div');
      d.className = 'mk-face'; d.textContent = img.dataset.l || '?';
      img.replaceWith(d);
    }
    function htCharReal(name, extra) {
      const c = HT_POOL.find(function (x) { return x.name === name; }) || HT_POOL.find(function (x) { return x.al && x.al.indexOf(name) >= 0; }) || {}; // fallback: known aliases (e.g. "Roronoa Zoro" → Zoro Roronoa) keep the photo working
      const face = c.image
        ? '<img class="mk-photo" src="' + c.image + '" alt="" loading="lazy" data-l="' + name[0] + '" onerror="htImgFail(this)">'
        : '<div class="mk-face">' + escapeHtml(name[0]) + '</div>';
      return '<div class="mk-char' + (extra ? ' ' + extra : '') + '"><div class="mk-photo-wrap">' + face + '</div><span class="mk-name">' + escapeHtml(name) + '</span>' + (extra === 'secret' ? '<span class="mk-badge">?</span>' : '') + '</div>';
    }
    htRefreshDataRefs(); // HT_BOARD / HT_BOARD_OUT computed from whatever pool state exists now
    function htUwCard(word, img) { // undercover role word + the real game illustration
      const art = img ? '<img class="mk-uw-img" src="' + img + '" alt="" loading="lazy" data-l="' + escapeHtml((word || '?')[0]) + '" onerror="htImgFail(this)">' : '';
      return '<div class="mk-uw">' + art + '<span>' + escapeHtml(word || '?') + '</span></div>';
    }
    function htMiniBoard(who, outIdx) {
      const items = HT_NAMES.slice(0, 6).map(function (n, i) { return htCharReal(n, outIdx.indexOf(i) >= 0 ? 'out' : ''); }).join('');
      return '<div class="mk-mini"><div class="mk-label">' + who + '</div><div class="mk-grid mk-grid3">' + items + '</div></div>';
    }

    // 🎬 authentic per-game demo widgets — mini replicas of each REAL game screen,
    // so every tutorial shows exactly what its game looks like (not the 1v1 board)
    function htBadges(items) { return '<div class="mk-badges">' + items.map(function (x) { return '<span class="mk-pill' + (x[1] ? ' ' + x[1] : '') + '">' + x[0] + '</span>'; }).join('') + '</div>'; }
    function htStrip(name, label, right) { // the "your secret" banner (br-mysecret look)
      const c = HT_POOL.find(function (x) { return x.name === name; }) || {};
      const img = c.image ? '<img class="mk-strip-img" src="' + c.image + '" alt="" loading="lazy" data-l="' + escapeHtml(name[0]) + '" onerror="htImgFail(this)">' : '<div class="mk-strip-face">' + escapeHtml(name[0]) + '</div>';
      return '<div class="mk-strip">' + img + '<div class="mk-strip-info"><div class="mk-strip-label">' + label + '</div><div class="mk-strip-name">' + escapeHtml(name) + '</div></div><div class="mk-strip-right">' + (right || '') + '</div></div>';
    }
    function htColorRow(chips) { // Battle Royale's per-player colored board chips
      return '<div class="mk-colorrow">' + chips.map(function (c) { return '<span class="mk-cchip' + (c[2] ? ' on' : '') + '"><span class="mk-cdot" style="background:' + c[1] + '"></span>' + escapeHtml(c[0]) + '</span>'; }).join('') + '</div>';
    }
    function htHunters(list) { // Wanted!'s hunters bar (lives + mic)
      return '<div class="mk-hunters">' + list.map(function (h) { return '<span class="mk-hunter' + (h.me ? ' me' : '') + '">' + escapeHtml(h.n) + ' <span class="mk-hearts">' + escapeHtml(h.h) + '</span></span>'; }).join('') + '</div>';
    }
    function htHcRow(name, score, cls) { // Cold Case's live score list rows
      const c = HT_POOL.find(function (x) { return x.name === name; }) || {};
      const img = c.image ? '<img class="mk-hc-img" src="' + c.image + '" alt="" loading="lazy" data-l="' + escapeHtml(name[0]) + '" onerror="htImgFail(this)">' : '<div class="mk-hc-img">' + escapeHtml(name[0]) + '</div>';
      return '<div class="mk-hc-row">' + img + '<div class="mk-hc-name">' + escapeHtml(name) + '</div><div class="mk-hc-num ' + cls + '">' + score + '</div></div>';
    }
    const HT_CN_NAMES10 = ['Levi', 'Zoro Roronoa', 'Naruto Uzumaki', 'Eren Yeager', 'Mikasa Ackerman', 'Ichigo Kurosaki', 'Rem', 'Saitama', 'Light Yagami', 'Usagi Tsukino']; // 🎯 10 DISTINCT cards + genuine sword-fighters for the demo clue ("sword, 2" → Levi & Zoro) — exact AniList pool names so every card carries its photo
    function htCnBoard(clsFor) { // Ninja' real 4×6 card board
      return '<div class="mk-cn">' + HT_CN_NAMES10.map(function (n, i) { return htCharReal(n, clsFor ? (clsFor(i) || '') : ''); }).join('') + '</div>';
    }

    function buildHowto() {
      htRefreshDataRefs(); // scenes always reflect the currently available pools
      return {
      guesswho: { title: 'Detective', icon: 'game-guesswho', players: '2 players', slides: [
        { t: 'Two players, two secrets', d: 'You each receive a secret anime character from a shared AniList board. Take turns asking yes/no questions — the first player to name the opponent\'s secret wins.',
          s: htScene(htStrip('Mikasa Ackerman', 'Your secret — tap to hide', '?') + HT_BOARD + '<div class="mk-note">The real screen: your secret strip on top, the shared board of true characters below.</div>') },
        { t: 'Ask smart questions', d: 'On your turn, type one yes/no question about appearance, powers or series. The answer is public — pick questions that cut your remaining cards in half!',
          s: htScene(htQ('Does your character use a sword?') + '<div class="mk-chips">' + htChip('YES', 'ok') + htChip('NO', 'no') + '</div>') },
        { t: 'Eliminate as you go', d: 'Tap the cards on your own board to cross out characters that no longer fit. It is your personal workspace — organize it however you like.',
          s: htScene(HT_BOARD_OUT + '<div class="mk-note">3 eliminated — 5 suspects left.</div>') },
        { t: 'Make the final call', d: 'Confident about the secret? Fire your guess! A correct name wins the game instantly — a wrong one gives your opponent free information.',
          s: htScene(htQ('My guess: Mikasa Ackerman', 'GUESS!') + '<div class="mk-chips">' + htChip('Correct — you win!', 'ok') + '</div>') }
      ]},
      undercover: { title: 'Undercover', icon: 'game-undercover', players: '3-12 players', slides: [
        { t: 'Secret roles', d: 'Everyone receives the same secret word… except one Undercover (a very similar word) and one Mr. White (no word at all). Peek at your card and keep it secret!',
          s: htScene('<div class="mk-roles3"><div class="mk-role">' + htChip('Citizen', 'ok') + '<div class="mk-word">' + htUwCard(HT_UW.a, HT_UW.imgA) + '</div></div><div class="mk-role">' + htChip('Undercover', 'no') + '<div class="mk-word">' + htUwCard(HT_UW.b, HT_UW.imgB) + '</div></div><div class="mk-role">' + htChip('Mr. White', 'dim') + '<div class="mk-word">???</div></div></div><div class="mk-note">A real pair straight from the game\'s own decks — close enough to fool everyone.</div>') },
        { t: 'One clue each', d: 'Round after round, every player gives a one-word clue about their word. Citizens must prove they know it — without making it obvious for the impostors.',
          s: htScene('<div class="mk-log"><p><b>SakuraFan:</b> strikers</p><p><b>Kira_42:</b> football</p><p><b>Yuki:</b> ego</p><p><b>Tensa:</b> isagi</p></div>') },
        { t: 'Listen carefully', d: 'The Undercover bluffs with clues that almost fit, and Mr. White improvises from the other players\' clues. An odd clue is your best lead — remember who said what.',
          s: htScene('<div class="mk-log"><p><b>SakuraFan:</b> blue prison</p><p class="mk-odd"><b>Kira_42:</b> esperion youth team??</p><p><b>Tensa:</b> bachira</p><div class="mk-note">Esperion is the team in Ao Ashi — not in Blue Lock. Suspicious…</div></div>') },
        { t: 'Time to vote', d: 'After the clues, everyone votes to eliminate one suspect. The player with the most votes leaves — and their role is revealed to the table.',
          s: htScene('<div class="mk-chipwrap">' + htChip('SakuraFan') + htChip('Kira_42 (3 votes)', 'no') + htChip('Yuki') + htChip('Tensa') + '</div><div class="mk-note">Kira_42 was… the Undercover! Their word was ' + escapeHtml(HT_UW.b) + '.</div>') },
        { t: 'How it ends', d: 'Citizens win by voting out every impostor. Impostors win once they equal the citizens. And Mr. White can steal everything: when caught, one correct guess of the secret word = instant solo win!',
          s: htScene('<div class="mk-chips">' + htChip('Citizens win!', 'ok') + htChip('Impostors win!', 'no') + htChip('Mr. White steals it!', 'dim') + '</div>') }
      ]},
      battle: { title: 'Detective Royale', icon: 'game-battle', players: '3-12 players', slides: [
        { t: 'Everyone hides a secret', d: 'Each player secretly receives a character. 3 to 12 detectives sit at one big table — and everyone is both hunter and prey.',
          s: htScene(htBadges([['Question time', 'ok'], ['3-12 detectives', 'dim']]) + htStrip('Mikasa Ackerman', 'Your secret — tap to hide', '0 pts') + htColorRow([['You', '#02a9ff', true], ['Aria', '#ff9800'], ['Rex', '#ab47bc'], ['Noa', '#26c6da']]) + HT_BOARD) },
        { t: 'One board PER rival', d: 'This is the key to Battle Royale: you do NOT share one big board. Every opponent has their OWN private suspect board on your screen. Cross out cards independently — Aria\'s answers only shrink Aria\'s board!',
          s: htScene(htColorRow([['Aria', '#ff9800', true], ['Rex', '#ab47bc']]) + '<div class="mk-duo">' + htMiniBoard("Aria's suspects", []) + htMiniBoard("Rex's suspects", [1, 4]) + '</div><div class="mk-note">Same game, two different boards — eliminate per rival.</div>') },
        { t: 'One question for the whole table', d: 'On your turn, ask ONE yes/no question — every opponent answers it publicly. Their answers narrow your boards and everyone else\'s at the same time.',
          s: htScene(htQ('Is your character from a shonen?') + '<div class="mk-chipwrap">' + htChip('Aria: YES', 'ok') + htChip('Rex: NO', 'no') + htChip('Noa: YES', 'ok') + '</div>') },
        { t: 'Track and strike', d: 'As answers arrive, eliminate on each rival\'s board — then fire a guess at any rival when you feel sure. Each correctly exposed secret scores big points.',
          s: htScene(HT_BOARD_OUT + htQ('Rex is… Light Yagami!', 'GUESS')) },
        { t: 'Ranking decides the winner', d: 'Points for exposed secrets, sharp guesses and keeping your own secret alive. When the game ends, the top of the leaderboard takes the crown.',
          s: htScene('<div class="mk-board-list"><p>' + htChip('1st — Aria', 'ok') + ' 340 pts</p><p>' + htChip('2nd — You', 'dim') + ' 290 pts</p><p>' + htChip('3rd — Rex', 'dim') + ' 210 pts</p></div>') }
      ]},
      race: { title: 'Wanted!', icon: 'game-race', players: '3-12 players', slides: [
        { t: 'The Target and the Hunters', d: 'One player is the TARGET — only they know the mystery character. Everyone else is a hunter racing to name it first and win the game.',
          s: htScene(htBadges([['Question time', 'ok'], ['Free guesses!', 'warn']]) + htHunters([{ n: 'Aria 👑 TARGET', h: '' }, { n: 'You', h: '♥♥♥', me: true }, { n: 'Rex', h: '♥♥♥' }, { n: 'Noa', h: '♥♥♥' }]) + HT_BOARD + '<div class="mk-note">The real hunters bar: lives per hunter — the Target sees the mystery character, hunters only see the board.</div>') },
        { t: 'Inside the Target seat', d: 'When YOU are the Target: only your screen shows the mystery character. Answer every question honestly with YES or NO — then sit back and enjoy the hunt. If every hunter burns all their lives on wrong guesses, the win is yours!',
          s: htScene(htStrip('Mikasa Ackerman', 'Mystery — only YOU see this', 'TARGET') + '<div class="mk-chips">' + htChip('YES', 'ok') + htChip('NO', 'no') + htChip('…answer honestly, keep a straight face!', 'dim') + '</div>') },
        { t: 'The mic goes around', d: 'Hunters take turns holding the mic: one yes/no question each, answered publicly by the Target. Each hunter has a limited question budget — spend them wisely!',
          s: htScene(htHunters([{ n: 'Aria 👑 TARGET', h: '' }, { n: 'You', h: '♥♥♥' }, { n: 'Rex 🎙', h: '♥♥♥', me: true }, { n: 'Noa', h: '♥♥' }]) + htQ('Can the character fly?') + '<div class="mk-note">Target answers: YES — the mic chip marks who may ask.</div>') },
        { t: 'Guess at ANY moment', d: 'No turns for guessing — fire it whenever inspiration strikes! But every wrong guess costs 1 of your 3 lives. Lose all three and you watch the rest of the hunt from the bench.',
          s: htScene('<div class="mk-lives">' + ic('heart') + ic('heart') + '<span class="mk-dead">' + ic('heart') + '</span></div>' + htQ('It\'s Mikasa Ackerman!', 'GUESS') + '<div class="mk-note">High risk, high reward — bold guesses win races.</div>') }
      ]},
      blur: { title: 'Blur Guess', icon: 'game-blur', players: 'solo or up to 12', slides: [
        { t: 'Pick your mode', d: 'Play solo to train, or with up to 12 players. Two modes: blurred anime characters, or blurred anime covers from 1500 anime.',
          s: htScene(htBadges([['Round 1/10', 'dim'], ['Blur stage 1/5', 'ok'], ['12s', 'warn']]) + (HT_BLUR_IMG ? '<img class="mk-img b3 mk-bigimg" src="' + HT_BLUR_IMG + '" alt="anime cover demo">' : '<div class="mk-note">1500 covers in the pool!</div>') + '<div class="mk-who">Who is this?!</div>' + htQ('Type the name…', 'GUESS!') + '<div class="mk-chips" style="justify-content:center">' + htChip('Characters mode', 'ok') + htChip('Anime covers mode') + '</div>') },
        { t: 'Five stages, five payouts', d: 'The image unblurs over 5 stages, and the payout melts as it clears: stage 1 pays 5 pts… stage 5 pays only 1 pt. Trust your gut early!',
          s: htScene(HT_BLUR_IMG ? '<div class="mk-stages"><div><img class="mk-img b3" src="' + HT_BLUR_IMG + '" alt=""><span class="mk-badge2">5 pts</span></div><div><img class="mk-img b2" src="' + HT_BLUR_IMG + '" alt=""><span class="mk-badge2">3 pts</span></div><div><img class="mk-img b1" src="' + HT_BLUR_IMG + '" alt=""><span class="mk-badge2">1 pt</span></div></div><div class="mk-note">Stage 1 → 3 of 5 — already nameable?</div>' : '<div class="mk-note">Stage 1 = 5 pts … stage 5 = 1 pt.</div>') },
        { t: 'Fast fingers win big', d: 'The FIRST correct guess in a round adds a +3 speed bonus (then +2 and +1 for the next players). A stage-1 first guess is the jackpot: 5 + 3 = 8 points!',
          s: htScene(htQ('My answer: ' + HT_BLUR_NAME, 'SUBMIT') + '<div class="mk-chips">' + htChip('Correct! +8 pts', 'ok') + htChip('5 base + 3 speed bonus', 'dim') + '</div>') },
        { t: 'Build your streak', d: 'Rounds chain and the leaderboard remembers everything. In multiplayer, the most consistent eye wins — learn studios, eras and art styles!',
          s: htScene('<div class="mk-board-list"><p>' + htChip('1st — You', 'ok') + ' 24 pts</p><p>' + htChip('2nd — Aria', 'dim') + ' 19 pts</p><p>' + htChip('3rd — Rex', 'dim') + ' 14 pts</p></div>') }
      ]},
      cards: {
        title: 'Anime Cards', icon: 'cards', players: 'solo · free boosters', solo: true, cta: 'Open the cards',
        slides: [
          { t: 'A collectible card game', d: 'Every character of the Sakugame library is a card — real art, real name, real series. Open boosters, keep the cards you like, and fill your album one pull at a time. No money, no accounts required: just play.',
            s: htScene('<div class="mk-cards-row">' +
              '<div class="mk-card"><img src="' + (HT_CARD_IMG || '') + '" alt=""><b>' + (HT_CARD_NAME || 'Levi') + '</b><i>Common</i></div>' +
              '<div class="mk-card rare"><img src="' + (HT_CARD_IMG || '') + '" alt=""><b>' + (HT_CARD_NAME || 'Levi') + '</b><i>Rare</i></div>' +
              '<div class="mk-card mythic"><img src="' + (HT_CARD_IMG || '') + '" alt=""><b>' + (HT_CARD_NAME || 'Levi') + '</b><i>Mythic</i></div>' +
              '</div><div class="mk-note">5000 characters, six rarities, one album.</div>') },
          { t: 'One free booster every 10 minutes', d: 'A booster holds 5 cards. A new free one lands every 10 minutes and you can stack up to 15 — log in, grab yours, come back later. Pick a series to aim your booster at the characters you love.',
            s: htScene(htBadges([['5 cards', 'ok'], ['Free', 'ok'], ['Every 10 min', 'warn']]) +
              '<div class="mk-chips">' + htChip('Any series', 'ok') + htChip('Shonen', 'dim') + htChip('Seinen', 'dim') + htChip('Isekai', 'dim') + '</div>' +
              '<div class="mk-note">The reserve caps at 15 boosters.</div>') },
          { t: 'Six rarities', d: 'Common, Uncommon, Rare, Epic, Legendary and Mythic. The rarest cards are the hardest to pull — and a duplicate simply adds a copy to your collection. Chase the Mythics!',
            s: htScene('<div class="mk-chips">' +
              htChip('Common', 'dim') + htChip('Uncommon', 'dim') + htChip('Rare', 'dim') +
              htChip('Epic', 'dim') + htChip('Legendary', 'dim') + htChip('Mythic', 'dim') + '</div>' +
              '<div class="mk-note">Rarity colours: grey · green · blue · violet · orange · red.</div>') },
          { t: 'Your album, everywhere', d: 'The album shows what you own, what is missing and how close you are to completing each rarity. Guests keep their collection in their browser; signing in with Discord syncs it to your account so it follows you on any device.',
            s: htScene('<div class="mk-board-list"><p>' + htChip('1248 / 5000 collected', 'ok') + '</p><p>' +
              htChip('Mythic 12', 'dim') + ' ' + htChip('Legendary 47', 'dim') + '</p></div>' +
              '<div class="mk-note">Guests: this browser only. Discord account: synced.</div>') }
        ]
      },
      snapshot: { title: 'Snapshot!', icon: 'game-snapshot', players: 'solo or up to 12', slides: [
        { t: 'Name that anime!', d: 'Play solo to train, or race up to 12 players at once! Every round, up to 4 stills from ONE anime (out of 700+ shows) join the frame one by one — first one to type the right title banks the points!',
          s: htScene(htBadges([['Round 1/10', 'dim'], ['Stills 1/4', 'ok'], ['8s', 'warn']]) + (HT_SNAP_SEQ[0] ? '<img class="mk-img mk-bigimg" src="' + HT_SNAP_SEQ[0] + '" alt="anime still demo">' : '<div class="mk-note">4 stills per round!</div>') + '<div class="mk-who">Which anime is this?!</div>' + htQ('Type the anime title…', 'GUESS!')) },
        { t: 'Four stills, four payouts', d: 'Stage 1 shows ONE deep-cut still (brutal!)… then three easier ones at 8-second beats, ending with the official art AND a hint. Payout melts as it gets easy: stage 1 = 4 pts, stage 4 = 1 pt. Trust your gut early!',
          s: htScene(HT_SNAP_SEQ.length >= 2 ? '<div class="mk-stages">' + HT_SNAP_SEQ.map(function (u, i) { return '<div><img class="mk-img" src="' + u + '" alt=""><span class="mk-badge2">' + (i === 0 ? '4 pts' : i === 1 ? '2 pts' : '1 pt') + '</span></div>'; }).join('') + '</div><div class="mk-note">Deep-cut frame → more frames → official art + hint.</div>' : '<div class="mk-note">Stage 1 = 4 pts … stage 4 = 1 pt.</div>') },
        { t: 'Stuck? Wait for the hint', d: 'The 4th still lands with a HANGMAN hint: about a third of the title\'s letters are revealed, every other letter stays _ . Any known alias works as an answer — SNK, AoT, the full romaji… (typing the second word alone, like "Titan", does NOT count!)',
          s: htScene(htBadges([['Stills 4/4', 'warn'], ['Hint time!', 'ok']]) + '<div class="mk-chips" style="justify-content:center">' + htChip('A__A__ O_ _I___', 'ok') + '</div>' + htQ('Attack on Titan', 'GUESS!') + '<div class="mk-note">Full title or any full alias counts — single words from the title don\'t.</div>') },
        { t: 'Fast fingers win big', d: 'The FIRST correct guess in a round adds a +3 speed bonus (then +2 and +1). A stage-1 first guess is the jackpot: 4 + 3 = 7 points! The host picks 4-20 rounds — most points at the end wins.',
          s: htScene(htQ('Attack on Titan', 'SUBMIT') + '<div class="mk-chips">' + htChip('Correct! +7 pts', 'ok') + htChip('4 base + 3 speed bonus', 'dim') + '</div>' + '<div class="mk-board-list"><p>' + htChip('1st — You', 'ok') + ' 21 pts</p><p>' + htChip('2nd — Aria', 'dim') + ' 17 pts</p></div>') }
      ]},
      bingo: { title: 'Bingo', icon: 'game-bingo', players: 'solo or up to 12', slides: [
        { t: 'One grid for everyone', d: 'Each square holds a trait: a type of anime, an era, a hair color… On your turn, name a character.', s: htScene(htBadges([['Pink hair', ''], ['Isekai', '']]) + htQ('Zero Two', 'SEND')) },
        { t: 'Tick as many as you can', d: 'The character ticks every free square it fits, in your color. The most squares wins the game.', s: htScene('<div class="mk-chips">' + htChip('Pink hair', 'ok') + htChip('Mecha', 'ok') + htChip('+2', '') + '</div>') }
      ]},
      color: { title: 'Color Guess', icon: 'game-color', players: 'solo or up to 12', slides: [
        { t: 'Find the missing color', d: 'Part of an anime character has lost its color. Everyone mixes the color at the same time and sees the picture change live.', s: htScene('<div class="mk-chips">' + htChip('Hair', '') + htChip('?', 'ok') + '</div>') },
        { t: 'The closer, the better', d: 'Each guess gets a percentage. Play for points, or for hearts: the furthest guess loses one. Teams score the average of their members.', s: htScene('<div class="mk-chips">' + htChip('54%', '') + htChip('96%', 'ok') + '</div>') }
      ]},
      niche: { title: 'Niche!', icon: 'game-niche', players: 'solo or up to 12', slides: [
        { t: 'Find the least known answer', d: 'Everyone gets the same category. Secretly type an answer that fits it: the less known it is, the more points you get.', s: htScene(htBadges([['Pink hair', '']]) + htQ('Yuno Gasai', 'SEND')) },
        { t: 'Less known, more points', d: 'Each answer is worth 10 to 100 points. The same answer as someone else? Half points. The most niche of the round gets +10.', s: htScene('<div class="mk-chips">' + htChip('+12', '') + htChip('+94', 'ok') + '</div>') }
      ]},
      wordbomb: { title: 'Wordbomb', icon: 'game-wordbomb', players: 'solo or up to 12', slides: [
        { t: 'Say a name before it blows', d: 'A few letters appear on the bomb. Type a character or an anime that contains them before the fuse burns out.', s: htScene(htBadges([['SHI', 'warn']]) + htQ('Shinji', 'SEND')) },
        { t: 'Last one standing', d: 'Too slow? The bomb goes off and you lose a life. Every name can be used only once, and the fuse keeps getting shorter.', s: htScene('<div class="mk-chips">' + htChip('Shinji', 'ok') + htChip('Kashima', 'ok') + '</div>') }
      ]},
      hotcold: { title: 'Cold Case', icon: 'game-hotcold', players: '2-12 players', slides: [
        { t: 'One hides, everyone hunts', d: 'The HIDER picks any character from the whole pool. Every other player hunts at the same time, in their own lane — proposing characters at their own pace, one proposal at a time.',
          s: htScene(htBadges([['Round 1/2', 'dim'], ['You are the HIDER', 'warn']]) + htStrip('Levi', 'Hide this one?', 'Hide it! ✓') + htQ('Type a character name…', '🎲') + '<div class="mk-note">The hider picks ANY character — the seekers never see this strip.</div>') },
        { t: 'Hot or cold, 0 to 100', d: 'The hider scores every proposal: 0 = nothing alike… 90+ = so close it burns. An exact hit is found instantly — no scoring needed! Each seeker stops when THEY find it (or after 100 tries).',
          s: htScene(htBadges([['Round 1/2', 'dim'], ['You are a SEEKER', 'ok']]) + htQ('Type a character name…', 'GUESS!') + '<div class="mk-hc">' + htHcRow('Mikasa Ackerman', 82, 'hot') + htHcRow('Naruto Uzumaki', 41, 'warm') + htHcRow('Saitama', 5, 'cold') + '</div><div class="mk-note">The live score list — 82 burns, 41 is lukewarm, 5 freezes.</div>') },
        { t: 'Fewer guesses wins', d: 'Everyone hides once! Your classement score = the TOTAL NUMBER of guesses you took across every secret (16 + 14 guesses = 30). Scores only guide you — the LOWEST guess count takes the match!',
          s: htScene('<div class="mk-board-list"><p>' + htChip('1st — You', 'ok') + ' with 30 guesses</p><p>' + htChip('2nd — Aria', 'dim') + ' with 34 guesses</p><p>' + htChip('3rd — Rex', 'dim') + ' with 41 guesses</p></div>') }
      ]},
      codenames: { title: 'Code Names', icon: 'game-codenames', players: '4-12 players', slides: [
        { t: 'Two teams, 24 characters', d: 'Split into RED and BLUE (2+ each). A 4×6 grid of anime characters is dealt — 🔵 8, 🔴 7, 8 bystanders… and ONE 💀 assassin. BLUE always starts (it owns the extra agent!). Only the two NINJAS see the color key.',
          s: htScene(htBadges([['🔴 0/7', 'red'], ['🔵 0/8', 'blue']]) + '<div class="mk-cluebar">You are a SHOGUN — wait for the clue…</div>' + htCnBoard() + '<div class="mk-note">The real 4×6 board — names only, all colors hidden.</div>') },
        { t: 'One word, then tap the targets', d: 'On your team\'s turn its Ninja gives ONE word — "sword" — then TAPS the cards it targets (2 taps = 2 picks allowed). Teammates flip up to that many cards. Every correct pick keeps the turn alive… and finishing the count with only good picks earns a +1 BONUS, chainable until a wrong pick or a pass!',
          s: htScene(htBadges([['🔴 2/7', 'red'], ['🔵 0/8', 'blue']]) + '<div class="mk-cluebar">Clue: ⚔ "sword, 2" — tap up to 2 cards!</div>' + htCnBoard(function (i) { return [0, 1].indexOf(i) >= 0 ? 'rev-red' : ''; }) + '<div class="mk-note">Levi & Zoro live by the sword — that\'s your RED pair! A spot-on clue like this flips both at once.</div>') },
        { t: 'Wrong card? Turn over. Black card? Game over.', d: 'Picking a bystander ends your turn right away. Picking an OPPONENT agent helps them win instead! And the single 💀 black card = INSTANT LOSS for the team that picks it. First team to find all its agents wins!',
          s: htScene('<div class="mk-cluebar">NINJA key — only you see every color</div>' + htCnBoard(function (i) { return ['key-red', 'key-red', 'key-blue', 'key-beige', 'key-red', 'key-blue', 'key-black', 'key-blue', 'key-beige', 'key-red'][i]; }) + '<div class="mk-note">💀 The white-ringed card = assassin — instant loss! Beige = bystander, ends your turn. (Levi & Zoro are red — matching the clue!)</div>') }
      ]}
      };
    }
    let HOWTO = buildHowto();
    // 🐢 when the lazy game-data pools arrive (index.html loader), rebuild the
    // demo scenes so they show real character photos & a real cover
    if (window.sakuDataReady) window.sakuDataReady.then(function () { try { HOWTO = buildHowto(); } catch (e) {} }, function () {});

    // ? tutorial button on every "Choose a Game" card → that game's slideshow
    function openHowtoCard(e, g) { try { if (e && e.stopPropagation) e.stopPropagation(); } catch (err) {} openHowTo(g); }
    function decoratePickCards() { // static grids (create screen + lobby settings): cards are in the HTML
      try {
        document.querySelectorAll('.game-pick-card[data-game]').forEach(function (c) {
          if (c.querySelector('.gp-howto')) return;
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'gp-howto'; b.title = 'How to play'; b.setAttribute('aria-label', 'How to play');
          b.innerHTML = '?';
          b.onclick = function (e) { openHowtoCard(e, c.dataset.game); };
          c.appendChild(b);
        });
      } catch (e) {}
    }
    if (typeof document !== 'undefined') { try { decoratePickCards(); } catch (e) {} }

    function openHowTo(g) {
      if (!HOWTO[g]) return;
      HT.game = g; HT.idx = 0;
      renderHowTo();
      // 📱 swipe left/right = prev/next slide (passive listeners — scrolling stays silky)
      const hs = document.getElementById('howtoSlide');
      if (hs && !hs._swipeBound) {
        hs._swipeBound = true;
        let sx = 0, sy = 0;
        hs.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
        hs.addEventListener('touchend', (e) => {
          const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) howtoNav(dx < 0 ? 1 : -1);
        }, { passive: true });
      }
      document.getElementById('howtoModal').style.display = 'flex';
      document.body.style.overflow = 'hidden';
    }
    function closeHowTo() {
      const preview=document.getElementById('guideImageDialog');if(preview&&preview.open)preview.close();
      const m = document.getElementById('howtoModal');
      if (m) m.style.display = 'none';
      document.body.style.overflow = '';
    }
    function howtoNav(d) {
      const guide=window.sakuGameGuide&&window.sakuGameGuide(HT.game);
      const n = guide ? guide.slides : HOWTO[HT.game].slides.length;
      HT.idx = Math.min(n - 1, Math.max(0, HT.idx + d));
      renderHowTo();
    }
    function howtoGo(i) { HT.idx = i; renderHowTo(); }
    function renderHowTo() {
      const meta = HOWTO[HT.game]; if (!meta) return;
      const guide=window.sakuGameGuide && window.sakuGameGuide(HT.game);
      const slide=document.getElementById('howtoSlide'),prev=document.getElementById('howtoPrev'),next=document.getElementById('howtoNext'),dots=document.getElementById('howtoDots');
      document.getElementById('howtoModal').classList.toggle('howto-guide',!!guide);
      prev.style.display=guide?'none':'';next.style.display=guide?'none':'';dots.style.display=guide?'none':'';
      if(guide){const n=guide.slides;HT.idx=Math.min(n-1,Math.max(0,HT.idx));document.getElementById('howtoModal').dataset.game=HT.game;document.getElementById('howtoIcon').innerHTML=ic(meta.icon);document.getElementById('howtoTitle').textContent=meta.title;document.getElementById('howtoPlayers').textContent=guide.players;
        prev.style.display='';next.style.display='';dots.style.display='';guide.mount(slide,HT.idx);
        prev.disabled=HT.idx===0;next.disabled=HT.idx===n-1;
        dots.innerHTML=Array.from({length:n},(_,i)=>'<button type="button" class="howto-dot'+(i===HT.idx?' on':'')+'" onclick="howtoGo('+i+')" aria-label="'+(i+1)+' / '+n+'"'+(i===HT.idx?' aria-current="step"':'')+'></button>').join('');
        document.getElementById('howtoCta').innerHTML=ic('play')+' '+(window.t?t('Host a room'):'Host a room');document.getElementById('howtoModal').classList.toggle('howto-last',HT.idx===n-1);return;}
      const n = meta.slides.length;
      document.getElementById('howtoIcon').innerHTML = ic(meta.icon);
      document.getElementById('howtoTitle').textContent = meta.title;
      document.getElementById('howtoPlayers').textContent = meta.players;
      const s = meta.slides[HT.idx];
      document.getElementById('howtoSlide').innerHTML =
        '<div class="ht-scene">' + s.s + '</div>' +
        '<div class="ht-text"><h4>' + s.t + '</h4><p>' + s.d + '</p><div class="ht-step">Step ' + (HT.idx + 1) + ' of ' + n + '</div></div>';
      document.getElementById('howtoPrev').disabled = HT.idx === 0;
      document.getElementById('howtoNext').disabled = HT.idx === n - 1;
      document.getElementById('howtoDots').innerHTML = meta.slides.map(function(_, i) {
        return '<span class="howto-dot' + (i === HT.idx ? ' on' : '') + '" onclick="howtoGo(' + i + ')"></span>';
      }).join('');
      document.getElementById('howtoCta').innerHTML = ic(meta.solo ? 'cards' : 'play') + ' ' + (meta.cta || 'Host a room');
    }
    function howtoPlayNow() {
      const g = HT.game;
      closeHowTo();
      if (HOWTO[g] && HOWTO[g].solo) { showCards(); return; }   // 🎴 no room for the card game
      showHostRoom();
      const sel = document.getElementById('gameSelect');
      if (sel) { try { selectHostGame(g); } catch (e) { sel.value=g; onGameSelectChange(); } }
    }
    window.addEventListener('saku-lang-change',function(){const m=document.getElementById('howtoModal');if(m&&m.style.display==='flex')renderHowTo();});
    document.addEventListener('keydown', function (e) {
      const m = document.getElementById('howtoModal');
      if (!m || m.style.display !== 'flex') return;
      if (e.key === 'Escape') closeHowTo();
      else if (e.key === 'ArrowRight') howtoNav(1);
      else if (e.key === 'ArrowLeft') howtoNav(-1);
    });

    // ===== CUSTOM NOTIFICATION & INTERACTION SYSTEM =====
    let interactionCallback = null;
    function showNotification(message, duration = 3000) {
      const container = document.getElementById('notificationContainer');
      if (!container) return;
      const note = document.createElement('div');
      note.className = 'notification-message';
      note.textContent = message;
      container.appendChild(note);
      note.setAttribute('role', 'status');
      const hide = () => {
        if (note._held) { setTimeout(hide, 600); return; } // le joueur est en train de la faire glisser
        note.classList.add('fade-out');
        setTimeout(() => note.remove(), 350);
      };
      setTimeout(hide, duration);
    }
    function showInteraction(title, message, buttons) {
      const win = document.getElementById('interactionWindow');
      document.getElementById('interactionTitle').innerHTML = title;
      document.getElementById('interactionMessage').innerHTML = message;
      const btnContainer = document.getElementById('interactionButtons');
      btnContainer.innerHTML = '';
      buttons.forEach(btn => {
        const b = document.createElement('button');
        b.innerHTML = btn.label;
        b.className = btn.class || '';
        b.onclick = () => {
          win.classList.remove('show');
          if (btn.onclick) btn.onclick();
        };
        btnContainer.appendChild(b);
      });
      win.classList.add('show');
    }
    function closeInteraction() { document.getElementById('interactionWindow').classList.remove('show'); }

    // ===== PLAYER ACCOUNTS (Firebase Auth, username-only) =====
    // Internally each username maps to a synthetic email: username@sakugame.app
    // Players never see or use an email address.
    let currentAccount = null;   // { uid, username, wins, losses, avatar } when logged in
    let gameResultCounted = false; // ensures stats are counted once per game

    // ===== PROFILE PICTURES (avatars) =====
    // Logged-in players pick one of the 12 built-in anime avatars below
    // (images hosted on the AniList CDN, exactly like the game cards),
    // OR upload their own picture: the browser shrinks it to a tiny 96×96
    // JPEG which is stored as text on their Firebase profile (no paid
    // Firebase Storage needed). Avatars follow players into rooms via
    // rooms/{code}/players/{pid}/avatar so everyone sees them.
    const AVATAR_PRESETS = [
      { n: 'Levi — Attack on Titan',        img: 'https://s4.anilist.co/file/anilistcdn/character/large/b45627-CR68RyZmddGG.png' },
      { n: 'Naruto Uzumaki — Naruto',       img: 'https://s4.anilist.co/file/anilistcdn/character/large/b17-phjcWCkRuIhu.png' },
      { n: 'Luffy Monkey D. — One Piece',   img: 'https://s4.anilist.co/file/anilistcdn/character/large/b40-MNypXsxSRb1R.png' },
      { n: 'Son Goku — Dragon Ball',       img: 'https://s4.anilist.co/file/anilistcdn/character/large/246-wsRRr6z1kii8.png' },
      { n: 'Eren Yeager — Attack on Titan', img: 'https://s4.anilist.co/file/anilistcdn/character/large/b40882-dsj7IP943WFF.jpg' },
      { n: 'Rem — Re:Zero',                 img: 'https://s4.anilist.co/file/anilistcdn/character/large/b88575-Ayu8UPDA8NS6.png' },
      { n: 'Nezuko Kamado — Demon Slayer',  img: 'https://s4.anilist.co/file/anilistcdn/character/large/b127518-NRlq1CQ1v1ro.png' },
      { n: 'Zoro Roronoa — One Piece',      img: 'https://s4.anilist.co/file/anilistcdn/character/large/b62-S7oAeA9WInjV.png' },
      { n: 'Satoru Gojo — Jujutsu Kaisen', img: 'https://s4.anilist.co/file/anilistcdn/character/large/b127691-9zqh1xpIubn7.png' },
      { n: 'Itachi Uchiha — Naruto',        img: 'https://s4.anilist.co/file/anilistcdn/character/large/b14-9Kb1E5oel1ke.png' },
      { n: 'Shouto Todoroki — MHA',         img: 'https://s4.anilist.co/file/anilistcdn/character/large/b89220-KNBwaVFAR8FD.png' },
      { n: 'Zero Two — Darling in the FranXX', img: 'https://s4.anilist.co/file/anilistcdn/character/large/b124381-pkTKi6HHNuVR.png' },
    ];

    function myAvatar() { return (currentAccount && currentAccount.avatar) ? currentAccount.avatar : null; }

    // A little round bubble: the picture if set, a silhouette if not.
    function avatarCircle(url, cls) {
      cls = cls || 'ava-lobby';
      if (url) return '<span class="ava ' + cls + '"><img src="' + escapeHtml(String(url)) + '" alt="" loading="lazy" onerror="this.parentNode.classList.add(\'ava-empty\'); this.remove();"></span>';
      return '<span class="ava ' + cls + ' ava-empty"></span>';
    }

    // The top-bar account button shows a mini avatar when the player has one.
    function updateUserButton() {
      const btn = document.getElementById('usernameBtn');
      if (!btn) return;
      const av = myAvatar();
      btn.innerHTML = (av ? '<span class="ava ava-btn"><img src="' + escapeHtml(String(av)) + '" alt="" onerror="this.parentNode.classList.add(\'ava-empty\'); this.remove();"></span> ' : '<span class="ava ava-btn ava-empty"></span> ') + '<span class="user-btn-name">' + escapeHtml(String(playerName)) + '</span>';
      if (window.sakuFriendsPublish && currentAccount) window.sakuFriendsPublish();
      if (window.sakuShowcaseProgressChanged && currentAccount) window.sakuShowcaseProgressChanged();
      if (document.getElementById('accountScreen') && document.getElementById('accountScreen').classList.contains('active')) sakuAccountRender();
    }

    // Show/hide a standalone circular <img> (game screens).
    function setAvatarImg(id, url) {
      const el = document.getElementById(id);
      if (!el) return;
      if (url) { el.src = String(url); el.style.display = 'inline-block'; }
      else { el.removeAttribute('src'); el.style.display = 'none'; }
    }

    // ----- avatar picker modal -----
    function openAvatarModal() {
      if (!currentAccount) { showNotification(t('Sign in with Discord to set a profile picture.')); return; }
      const grid = document.getElementById('avatarGrid');
      grid.innerHTML = '';
      AVATAR_PRESETS.forEach(p => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'avatar-pick';
        b.title = p.n;
        b.innerHTML = '<img src="' + escapeHtml(p.img) + '" alt="' + escapeHtml(p.n) + '" loading="lazy">';
        b.addEventListener('click', () => saveAvatar(p.img));
        grid.appendChild(b);
      });
      const err = document.getElementById('avatarError');
      if (err) err.textContent = '';
      const dcBtn = document.getElementById('avatarDiscordBtn');
      if (dcBtn) dcBtn.style.display = sakuMyDcAvatar() ? '' : 'none';
      document.getElementById('avatarModal').classList.add('show');
    }
    function closeAvatarModal() { document.getElementById('avatarModal').classList.remove('show'); }
    // 🖼️ Re-adopt the Discord profile picture as the account picture
    function sakuUseDiscordAvatar() {
      const url = sakuMyDcAvatar();
      if (!url) { showNotification(t('Your Discord account has no picture.')); return; }
      saveAvatar(url);
    }

    function renderProfileAvatar() {
      const wrap = document.getElementById('profileAvatar');
      if (wrap) wrap.innerHTML = avatarCircle(myAvatar(), 'ava-profile');
    }

    async function saveAvatar(url) {
      if (!currentAccount) { showNotification(t('Sign in with Discord to set a profile picture.')); return; }
      try {
        await sakuAcctRef(sakuMyDcId()).child('avatar').set(url || null); // null = remove picture
        if (currentAccount) currentAccount.avatar = url || null;
        // Keep the room copy in sync so other players see the new picture immediately
        if (roomCode && currentRoom && currentRoom.players && currentRoom.players[playerId]) {
          try { await database.ref('rooms/' + roomCode + '/players/' + playerId + '/avatar').set(url || ''); } catch (e) {}
        }
        renderProfileAvatar();
        updateUserButton();
        closeAvatarModal();
        showNotification(url ? 'Profile picture updated!' : 'Profile picture removed.');
      } catch (e) {
        const err = document.getElementById('avatarError');
        if (err) err.textContent = 'Could not save the picture: ' + ((e && e.message) || 'unknown error');
      }
    }

    // Upload own picture → shrink to 96×96 JPEG → save as text (data URL)
    function onAvatarFileSelected(ev) {
      const file = ev.target && ev.target.files ? ev.target.files[0] : null;
      ev.target.value = ''; // allow picking the same file again later
      const err = document.getElementById('avatarError');
      if (err) err.textContent = '';
      if (!file) return;
      if (!/^image\//.test(file.type)) { if (err) err.textContent = 'Please choose an image file (PNG, JPG…).'; return; }
      if (file.size > 8 * 1024 * 1024) { if (err) err.textContent = 'That image is too big (max 8 MB).'; return; }
      const reader = new FileReader();
      reader.onerror = () => { if (err) err.textContent = 'Could not read that file.'; };
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => { if (err) err.textContent = 'Could not load that image.'; };
        img.onload = () => {
          const S = 96;
          const canvas = document.createElement('canvas');
          canvas.width = S; canvas.height = S;
          const ctx = canvas.getContext('2d');
          const m = Math.min(img.width, img.height || img.width);
          ctx.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, S, S);
          let dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          if (dataUrl.length > 15000) dataUrl = canvas.toDataURL('image/jpeg', 0.6);
          saveAvatar(dataUrl);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    }


    // ================= 🔐 DISCORD-ONLY ACCOUNTS (b163) =================
    // There is no backend in this project, so the Discord OAuth popup IS the identity
    // proof: whoever completes it as a given Discord user owns that account. One account
    // per Discord ID lives in the DB with a random session token, and the browser keeps
    // { dc, session } in localStorage — that pair is what signs you back in.
    const SAKU_ACCT_LS = 'saku-acct-session';
    function sakuAcctRef(dcId) { return window.sakuLocalAccountRef(dcId); } // V1 : profil local au navigateur
    function sakuMyDcId() { return currentAccount ? String(currentAccount.uid).replace(/^dc_/, '') : null; }
    function sakuNewSession() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12); }
    function sakuSessionLoad() {
      try { const v = JSON.parse(localStorage.getItem(SAKU_ACCT_LS) || 'null'); return (v && v.dc && v.session) ? v : null; } catch (e) { return null; }
    }
    function sakuSessionSave(v) { try { localStorage.setItem(SAKU_ACCT_LS, JSON.stringify(v)); } catch (e) {} }
    function sakuSessionClear() { try { localStorage.removeItem(SAKU_ACCT_LS); } catch (e) {} }
    // The Discord avatar IS the account picture: a first login adopts it, and it stays the
    // fallback so every account shows a face even before anyone opens the picture picker.
    function sakuAcctName(a) { return String((a && (a.name || (a.dc && (a.dc.globalName || a.dc.username)))) || 'Discord user'); }
    function sakuMyDcAvatar() { return (currentAccount && currentAccount.dcAvatar) ? currentAccount.dcAvatar : null; }

    // Adopt a signed-in account (same shape the rest of the app already expects)
    async function sakuAdoptAccount(a) {
      const dc = (a && a.dc) || {};
      currentAccount = {
        uid: 'dc_' + dc.id, username: sakuAcctName(a),
        wins: a.wins || 0, losses: a.losses || 0, uWins: a.uWins || 0, uLosses: a.uLosses || 0,
        anilist: a.anilist || null, avatar: a.avatar || (a.dc && a.dc.avatar) || null, watchStatuses: a.watchStatuses || null,
        cards: a.cards || null, dcUsername: dc.username || null, dcAvatar: (a.dc && a.dc.avatar) || null
      };
      if (window.sakuProgressAttach) window.sakuProgressAttach();
      if (window.sakuPlayerAttach) window.sakuPlayerAttach();
      if (window.sakuFriendsAttach) window.sakuFriendsAttach();
      if (window.sakuNotifAttach) window.sakuNotifAttach();
      if (window.sakuReferralAttach) window.sakuReferralAttach();
      // 🎴 fold the guest card collection into the freshly signed-in account
      try { if (typeof cardsMergeOnSignIn === 'function') cardsMergeOnSignIn(a); } catch (e) {}
      playerName = currentAccount.username;
      if (window.sakuShowcaseAttach) window.sakuShowcaseAttach();
      updateUserButton();
      try { sakuRenderDiscordBox(dc); } catch (e) {}
      // Already inside a room → refresh the displayed name + picture there too
      if (roomCode && currentRoom && currentRoom.players && currentRoom.players[playerId]) {
        database.ref('rooms/' + roomCode + '/players/' + playerId).update({ name: playerName, avatar: myAvatar() || '', uid: sakuSeatUid() });
      }
      // Sitting on the host screen when signing in → load the synced AniList account
      const hostScreen = document.getElementById('hostRoomScreen');
      if (hostScreen && hostScreen.classList.contains('active')) autoSyncHostAccount();
      // Inside a room when signing in → drop the synced account into the pool
      if (roomCode) syncMyAccountIntoRoom();
    }

    // Replaces Firebase's onAuthStateChanged: validate the stored session against the DB
    async function sakuRestoreSession() {
      // V1 : la session est gérée par Supabase (saku-session.js)
      try { sakuSessionClear(); } catch (e) {}
      if (window.sakuSessionBridge) { try { window.sakuSessionBridge.start(); } catch (e) { console.warn(e); } }
      else { currentAccount = null; updateUserButton(); }
    }
    // deferred on purpose: the restore touches playerName/currentAccount, which are
    // declared further down this file — a macrotask guarantees the whole script ran first
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { sakuRestoreSession(); });
    else setTimeout(sakuRestoreSession, 0);

    function onUserButton() {
      if (currentAccount) { if (window.sakuPlayerToggle) window.sakuPlayerToggle(); else sakuNavGo('account'); }
      else changeUsername();
    }

    // 🗂️ Account menu tabs (Game / Account / Support) + Discord copy
    function switchAcctTab(tab) {
      if (tab === 'account') { try { sakuDiscordRefreshFromDb(); } catch (e) {} }
      ['game', 'account', 'support', 'perso'].forEach(t => {
        const pane = document.getElementById('acctPane' + t.charAt(0).toUpperCase() + t.slice(1));
        if (pane) pane.style.display = (t === tab) ? 'block' : 'none';
      });
      document.querySelectorAll('.acct-tab').forEach(b => {
        const on = b.getAttribute('data-tab') === tab;
        b.classList.toggle('on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      try { localStorage.setItem('sakugame_acct_tab', tab); } catch (e) { }
    }
    const DISCORD_INVITE_URL = 'https://discord.gg/Uh26KzWMzm';

    function copyDiscord() {
      const h = DISCORD_INVITE_URL;
      try {
        navigator.clipboard.writeText(h).then(
          () => showNotification(window.t ? t('Discord invite copied!') : 'Discord invite copied!'),
          () => showNotification('Discord invite: ' + h));
      } catch (e) { showNotification('Discord invite: ' + h); }
    }

    async function openAuthModal() {
      const signedIn = !!currentAccount;
      document.getElementById('authFormView').style.display = signedIn ? 'none' : 'flex';
      document.getElementById('authModal').classList.toggle('auth-signin-mode', !signedIn);
      document.getElementById('authProfileView').style.display = signedIn ? 'block' : 'none';
      paintAdminBtn();
      if (signedIn) {
        let lastTab = 'game';
        try { lastTab = localStorage.getItem('sakugame_acct_tab') || 'game'; } catch (e) { }
        switchAcctTab(lastTab);
        const snap = await sakuAcctRef(sakuMyDcId()).once('value');
        const p = snap.val() || {};
        document.getElementById('profileName').textContent = (currentAccount && currentAccount.username) || p.username || 'Account';
        if (currentAccount) currentAccount.avatar = p.avatar || null;
        renderProfileAvatar();
        document.getElementById('profileWins').textContent = p.wins || 0;
        document.getElementById('profileLosses').textContent = p.losses || 0;
        const uwEl = document.getElementById('profileUWins');
        const ulEl = document.getElementById('profileULosses');
        if (uwEl) uwEl.textContent = p.uWins || 0;
        if (ulEl) ulEl.textContent = p.uLosses || 0;
        document.getElementById('anilistSyncInput').value = p.anilist || '';
        const puReset = document.getElementById('profileUsernameInput'); if (puReset) puReset.value = '';
        if (currentAccount) currentAccount.anilist = p.anilist || null;
        if (currentAccount) currentAccount.watchStatuses = Array.isArray(p.watchStatuses) ? p.watchStatuses : null;
        try { loadWatchStatusesIntoUI(); } catch (e) {}
      } else {
        showAuthError('');
      }
      document.getElementById('authModal').classList.add('show');
    }

    function closeAuthModal() { document.getElementById('authModal').classList.remove('show'); showAuthError(''); }
    function showAuthError(msg) { const el = document.getElementById('authError'); if (el) el.textContent = msg || ''; }
    // Discord is the ONLY way in — one button, no form to fill
    function loginWithDiscord() {
      // V1 : connexion Discord via Supabase (redirection PKCE)
      try { Promise.resolve(window.sakuSessionBridge.signIn()).catch(function () { showNotification(t('Discord login failed — try again.')); }); }
      catch (e) { showNotification(t('Discord login failed — try again.')); }
    }

    async function logoutAccount() {
      sakuSessionClear();
      if (window.sakuSessionBridge) { try { await window.sakuSessionBridge.signOut(); } catch (e) { console.warn(e); } }
      currentAccount = null;
      if (window.sakuProgressDetach) window.sakuProgressDetach();
      if (window.sakuPlayerDetach) window.sakuPlayerDetach();
      if (window.sakuFriendsDetach) window.sakuFriendsDetach();
      if (window.sakuNotifDetach) window.sakuNotifDetach();
      if (window.sakuReferralDetach) window.sakuReferralDetach();
      if (window.sakuShowcaseDetach) window.sakuShowcaseDetach();
      if (typeof cardsLoad === 'function') cardsLoad();
      anilistAutoSyncDone = false;
      updateUserButton();
      try { sakuRenderDiscordBox(null); } catch (e) {}
      closeAuthModal();
      showNotification(t('Logged out.'));
    }

    // ===== PROFILE MENU ACTIONS =====

    // Change display username. The LOGIN stays attached to the original name
    // internally (auth email never changes → no verification-email problem):
    // the /usernames registry maps display name → original login name.
    async function changeAccountUsername(newNameArg) {
      if (!currentAccount) return;
      const btn = document.getElementById('profileUsernameBtn');
      const newName = (newNameArg != null ? String(newNameArg) : ((document.getElementById('profileUsernameInput') || {}).value || '')).trim();
      if (!/^[A-Za-z0-9_]{3,20}$/.test(newName)) { showNotification('Username: 3-20 characters, letters, numbers and _ only.'); return; }
      if (btn) btn.disabled = true;
      try {
        // b163 · display name only — the Discord identity stays the login, no registry needed
        await sakuAcctRef(sakuMyDcId()).update({ name: newName });
        currentAccount.username = newName;
        playerName = newName;
        updateUserButton();
        document.getElementById('profileName').textContent = newName;
        const puClear = document.getElementById('profileUsernameInput'); if (puClear) puClear.value = '';
        if (roomCode && currentRoom && currentRoom.players && currentRoom.players[playerId]) {
          database.ref('rooms/' + roomCode + '/players/' + playerId + '/name').set(playerName);
        }
        showNotification('Username changed to: ' + newName);
      } catch (e) { showNotification('Error: ' + e.message); }
      if (btn) btn.disabled = false;
    }

    // Lightweight AniList check (user exists + enough favorites) without full download
    async function checkAniListUser(username) {
      const query = 'query ($username: String) { User(name: $username) { name favourites { characters(page: 1, perPage: 1) { pageInfo { total } } } } }';
      const response = await fetch(ANILIST_API, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ query, variables: { username } })
      });
      const data = await response.json();
      if (data.errors) throw new Error(data.errors[0].message);
      if (!data.data || !data.data.User) return null;
      return { name: data.data.User.name, total: (data.data.User.favourites.characters.pageInfo.total || 0) };
    }

    async function saveAnilistSync() {
      if (!currentAccount) return;
      const btn = document.getElementById('anilistSaveBtn');
      const raw = document.getElementById('anilistSyncInput').value.trim();
      btn.disabled = true;
      try {
        if (!raw) {
          // Empty field = remove the sync
          if (currentAccount && currentAccount.anilist) {
            await sakuAcctRef(sakuMyDcId()).child('anilist').remove();
            currentAccount.anilist = null; anilistAutoSyncDone = false; if(window.sakuShowcaseProgressChanged)window.sakuShowcaseProgressChanged();
            showNotification('AniList sync removed.');
          } else { showNotification('Enter your AniList username.'); }
          btn.disabled = false; return;
        }
        const info = await checkAniListUser(raw);
        if (!info) { showNotification('AniList user not found: ' + raw); btn.disabled = false; return; }
        if (info.total < 6) { showNotification(info.name + ' has only ' + info.total + ' favorites. Need at least 6.'); btn.disabled = false; return; }
        await sakuAcctRef(sakuMyDcId()).child('anilist').set(info.name);
        if (currentAccount) currentAccount.anilist = info.name;
        if(window.sakuShowcaseProgressChanged)window.sakuShowcaseProgressChanged();
        anilistAutoSyncDone = false; // allow auto-load next time you host
        document.getElementById('anilistSyncInput').value = info.name;
        showNotification('AniList account synced: ' + info.name);
        if (roomCode) syncMyAccountIntoRoom(); // if currently in a room, add it right away
      } catch (e) { showNotification('Error checking AniList: ' + e.message); }
      btn.disabled = false;
    }

    // Auto-load the synced AniList account when the host screen opens
    let anilistAutoSyncDone = false;
    async function autoSyncHostAccount() {
      if (anilistAutoSyncDone) return;
      if (!currentAccount || !currentAccount.anilist) return;
      const name = currentAccount.anilist;
      if (hostAccounts.find(a => a.username.toLowerCase() === name.toLowerCase())) { anilistAutoSyncDone = true; return; }
      anilistAutoSyncDone = true;
      try {
        showNotification((window.t ? t('Loading synced AniList account') : 'Loading synced AniList account') + ' (' + name + ')...');
        const built = await buildRoomAccount(name);
        if (built.favCount < 6) { showNotification(name + ' has only ' + built.favCount + ' favorites. Need at least 6.'); return; }
        hostAccounts.push(built.entry);
      } catch (e) { showNotification('Could not load synced AniList: ' + e.message); }
    }

    // Auto-add the logged-in player's synced AniList account to the current room.
    // Runs on room join, on login while inside a room, and right after syncing.
    async function syncMyAccountIntoRoom() {
      if (!currentAccount || !currentAccount.anilist || !roomCode) return;
      const name = currentAccount.anilist;
      const lower = name.toLowerCase();
      const existing = Object.keys(currentRoom ? (currentRoom.accounts || {}) : {});
      if (existing.some(k => k.toLowerCase() === lower)) return; // already in the room
      try {
        showNotification((window.t ? t('Loading your synced AniList account') : 'Loading your synced AniList account') + ' (' + name + ')...');
        const built = await buildRoomAccount(name);
        if (built.favCount < 6) { showNotification(name + ' has only ' + built.favCount + ' favorites. Need at least 6.'); return; }
        await database.ref('rooms/' + roomCode + '/accounts/' + name).set(built.entry);
        touchActivity();
        showNotification((window.t ? t('Your AniList account') : 'Your AniList account') + ' (' + name + ') ' + (window.t ? t('was added to the room.') : 'was added to the room.'));
      } catch (e) { showNotification('Could not load synced AniList: ' + e.message); }
    }

    // Count the player's own result once per finished game (logged-in players only).
    function recordGameResult(won) {
      if (!currentAccount) return; // guests: no stats
      sakuAcctRef(sakuMyDcId()).child(won ? 'wins' : 'losses').transaction(v => (v || 0) + 1);
      if (window.sakuProgressGame) window.sakuProgressGame('classic', currentRoom.progressGameId, won);
    }

    // Same, but for Undercover games — counted in separate counters (uWins/uLosses).
    function recordUndercoverResult(won) {
      if (!currentAccount) return; // guests: no stats
      sakuAcctRef(sakuMyDcId()).child(won ? 'uWins' : 'uLosses').transaction(v => (v || 0) + 1);
      if (window.sakuProgressGame && currentRoom.uc && (currentRoom.players[playerId] || {}).outInGame !== currentRoom.uc.gameId) window.sakuProgressGame('undercover', currentRoom.uc.gameId, won);
    }

    const ANILIST_API = 'https://graphql.anilist.co';

    async function fetchAniListFavorites(username) {
      let allCharacters = [];
      let hasNextPage = true;
      let page = 1;
      while (hasNextPage) {
        const query = `
          query ($username: String, $page: Int) {
            User(name: $username) {
              name
              favourites {
                characters(page: $page, perPage: 50) {
                  pageInfo { hasNextPage }
                  nodes {
                    id
                    name { full alternative }
                    image { large }
                    gender
                    media(page: 1, perPage: 1, sort: POPULARITY_DESC) {
                      nodes { title { romaji } type }
                    }
                  }
                }
              }
            }
          }
        `;
        const response = await fetch(ANILIST_API, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ query, variables: { username, page } })
        });
        const data = await response.json();
        if (data.errors) throw new Error(data.errors[0].message);
        const characterData = data.data.User.favourites.characters;
        allCharacters.push(...characterData.nodes);
        hasNextPage = characterData.pageInfo.hasNextPage;
        page++;
      }
      return { name: username, characters: allCharacters };
    }

    // 🗃️ WATCHED LIST — every anime on the account, ALL list-statuses, so the
    // HC/Blur "Watched" pools can filter live by the account owner's own
    // checkboxes (account pane). Chunked 500-per-request via MediaListCollection.
    async function fetchAniListWatched(username) {
      const entries = [];
      let chunk = 1; let hasNext = true;
      while (hasNext && chunk <= 20) { // 20×500 hard cap — paranoid loop guard
        const query = `
          query ($username: String, $chunk: Int) {
            MediaListCollection(userName: $username, type: ANIME, chunk: $chunk) {
              hasNextChunk
              lists { entries { status media { id title { romaji english } } } }
            }
          }
        `;
        // ⚖️ AniList rate limit (90/min): a 429 must not silently empty the
        // watched list — back off and retry the chunk up to 3 times first.
        let ok = false; let data = null;
        for (let attempt = 0; attempt < 3 && !ok; attempt++) {
          try {
            const response = await fetch(ANILIST_API, {
              method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
              body: JSON.stringify({ query, variables: { username, chunk } })
            });
            if (response.status === 429) throw new Error('rate limited');
            data = await response.json();
            if (data.errors) throw new Error(data.errors[0].message);
            ok = true;
          } catch (e) {
            if (attempt < 2) await new Promise(r => setTimeout(r, 2000 * (attempt + 1)));
            else throw e;
          }
        }
        const col = data.data && data.data.MediaListCollection;
        if (!col) break;
        (col.lists || []).forEach(l => { (l.entries || []).forEach(e => { if (e && e.media && e.media.id != null) entries.push(e); }); });
        hasNext = !!col.hasNextChunk;
        chunk++;
      }
      return entries;
    }

    // Compact watched entries for the room: {i: AniList media id, t: romaji
    // title, e?: english (if it adds a new spelling), s: list status}.
    function mapAniListWatched(entries) {
      const out = []; const seen = new Set();
      (entries || []).forEach(e => {
        const m = e && e.media;
        if (!m || m.id == null || seen.has(m.id)) return;
        seen.add(m.id);
        const t = (m.title && m.title.romaji) || '';
        if (!t) return;
        const en = (m.title && m.title.english) || '';
        const w = { i: m.id, t: t, s: String(e.status || 'COMPLETED').toLowerCase() };
        if (en && bgNorm(en) !== bgNorm(t)) w.e = en;
        out.push(w);
      });
      return out;
    }

    // Fetch favorites + watched list and build the room account entry. The
    // watched fetch is best-effort: a failure must never block the favorites.
    async function buildRoomAccount(name) {
      const userData = await fetchAniListFavorites(name);
      const favs = userData.characters;
      const mappedChars = mapAniListChars(favs);
      let watched = [];
      try { watched = mapAniListWatched(await fetchAniListWatched(name)); } catch (e) { watched = []; }
      const ws = (currentAccount && Array.isArray(currentAccount.watchStatuses) && currentAccount.watchStatuses.length) ? currentAccount.watchStatuses.slice() : WATCH_STATUS_DEFAULT.slice();
      return { entry: { username: name, characters: mappedChars, count: mappedChars.length, watched: watched, ws: ws }, favCount: favs.length };
    }

    // Map raw AniList favorite nodes to compact room entries. Keeps the
    // alternative names ("Deku", "Goku Son", "Burdock"…) in `al` so the
    // Blur Guess matcher/autocomplete can find characters by any of their
    // names — pure-Japanese aliases and duplicates of the main name are dropped.
    function mapAniListChars(favs) {
      return favs.map(char => {
        const media = (char.media && char.media.nodes && char.media.nodes[0]) ? char.media.nodes[0] : { title: { romaji: 'Unknown' }, type: 'ANIME' };
        const full = char.name ? char.name.full : '';
        const seenAl = new Set([bgNorm(full)]);
        const al = [];
        (char.name && Array.isArray(char.name.alternative) ? char.name.alternative : []).forEach(a => {
          const n = bgNorm(a);
          if (!n || seenAl.has(n)) return;
          seenAl.add(n);
          al.push(a);
        });
        const entry = {
          id: char.id,
          name: full || 'Unknown',
          image: char.image ? char.image.large : '',
          series: media.title ? media.title.romaji : 'Unknown',
          gender: (char.gender || 'Unknown').toLowerCase(),
          mediaType: (media.type || 'ANIME').toLowerCase()
        };
        if (al.length) entry.al = al;
        return entry;
      });
    }

    let roomCode = null;
    // 🆔 PERSISTENT PLAYER ID — used to be random per page load, so a closed
    // app lost its seat forever. Kept in localStorage now: a refresh or a
    // reopened app reclaims the same seat in the room.
    let playerId;
    try {
      playerId = localStorage.getItem('sakugame_pid') || ('player_' + Math.random().toString(36).substr(2, 9));
      localStorage.setItem('sakugame_pid', playerId);
    } catch (e) { playerId = 'player_' + Math.random().toString(36).substr(2, 9); }
    let playerName = 'Player ' + Math.floor(Math.random() * 1000);
    let isHost = false;
    let currentRoom = null;
    let roomRef = null;
    let kickRef = null;
    let beingKicked = false;
    let hostAccounts = [];
    let characters = [];
    let mySecret = null;
    let selectedCharacter = null;
    let myEliminated = new Set();
    let guessMode = false;
    let guessingCharacter = null;
    let roomVisibility = 'private';
    // 🔒 b325: room visibility — private (code only) · friends (listed for the host's friends) · public (listed for everyone)
    function sakuVis(v) { return v === 'public' || v === 'friends' ? v : 'private'; }
    // 🧪 Le site test partage ses salons avec le vrai site : un jeu qui n'existe que sur le test reste en salon privé.
    const SAKU_TEST_ONLY = /\/test\//.test(location.pathname) ? ['wordbomb', 'niche', 'bingo', 'color'] : [];
    function sakuVisLabel(v) { v = sakuVis(v); return v === 'public' ? 'Public' : v === 'friends' ? 'Friends' : 'Private'; }
    let sakuUidHealed = null;
    function sakuSeatUid() { try { return sakuMyDcId() || null; } catch (e) { return null; } }
    let hostSource = 'generic'; // character pool for the next room: 'generic' | 'favorites' | 'mix' (Detective games)
    let hostPool = 'random';    // 🎲 Hot & Cold + Blur Guess pool: 'random' (full website pool) | 'watched' (only anime the synced accounts have seen)
    let hostMixCount = 12;      // 🔀 Detective Mix split: how many board slots come from the generic pool
    // 👀 AniList list-statuses that count as "watched" (account-pane checkboxes)
    const WATCH_STATUS_DEFAULT = ['watching', 'completed', 'paused'];
    const WATCH_STATUS_MAP = { current: 'watching', repeating: 'watching', completed: 'completed', paused: 'paused', dropped: 'dropped', planning: 'planning' };
    function watchStatusOk(s, ws) {
      const g = WATCH_STATUS_MAP[String(s || '').toLowerCase()] || 'watching';
      return (Array.isArray(ws) && ws.length ? ws : WATCH_STATUS_DEFAULT).indexOf(g) >= 0;
    }
    function selectHostPool(p) {
      hostPool = p === 'watched' ? 'watched' : 'random';
      const e1 = document.getElementById('hostPoolRandom');
      const e2 = document.getElementById('hostPoolWatched');
      if (e1) e1.classList.toggle('selected', hostPool === 'random');
      if (e2) e2.classList.toggle('selected', hostPool === 'watched');
    }
    function updateHostMix() {
      const block = document.getElementById('hostMixBlock');
      const show = hostSource === 'mix';
      if (block) block.style.display = show ? 'block' : 'none';
      if (!show) return;
      const total = parseInt(document.getElementById('hostCharCountSlider').value, 10) || 24;
      const slider = document.getElementById('hostMixSlider');
      slider.max = total;
      hostMixCount = clampN(slider.value, 0, total, Math.floor(total / 2));
      const lab = document.getElementById('hostMixLabel');
      if (lab) lab.textContent = tPO('mix_label', { v: hostMixCount, r: total - hostMixCount });
    }
    // ✅ Account-pane checkboxes: which list-statuses YOUR watched pool counts
    function currentWatchStatuses() {
      const map = [['wsWatching', 'watching'], ['wsCompleted', 'completed'], ['wsPaused', 'paused'], ['wsDropped', 'dropped'], ['wsPlanning', 'planning']];
      const out = [];
      map.forEach(p => { const el = document.getElementById(p[0]); if (el && el.checked) out.push(p[1]); });
      return out.length ? out : WATCH_STATUS_DEFAULT.slice();
    }
    async function saveWatchStatuses() {
      const sel = currentWatchStatuses();
      if (currentAccount) currentAccount.watchStatuses = sel;
      if (currentAccount) { try { await sakuAcctRef(sakuMyDcId()).child('watchStatuses').set(sel); } catch (e) {} }
      // refresh my entry inside the room too (the raw watched list is unchanged)
      if (roomCode && currentAccount && currentAccount.anilist) {
        try { await database.ref('rooms/' + roomCode + '/accounts/' + currentAccount.anilist + '/ws').set(sel); } catch (e) {}
      }
      loadWatchStatusesIntoUI();
      showNotification('Watched statuses updated.');
    }
    function loadWatchStatusesIntoUI() {
      const sel = (currentAccount && Array.isArray(currentAccount.watchStatuses) && currentAccount.watchStatuses.length) ? currentAccount.watchStatuses : WATCH_STATUS_DEFAULT;
      const map = { watching: 'wsWatching', completed: 'wsCompleted', paused: 'wsPaused', dropped: 'wsDropped', planning: 'wsPlanning' };
      Object.keys(map).forEach(k => { const el = document.getElementById(map[k]); if (el) el.checked = sel.indexOf(k) >= 0; });
    }
    let codeBlurred = false;
    // b130: secret hide/show = tap the card itself (Cold Case mechanic) — no button

    // ===== UNDERCOVER MODE state =====
    let hostGame = 'guesswho';     // game selected on the create-room screen
    let hostMaxPlayers = 8;        // 👥 ONE shared seat count for every game (b115) — per-game floors are enforced when a room is created/updated
    let ucUndercovers = 1;         // 🕵️ how many Undercovers sneak in (1-4, default 1 — the engine re-clamps at word-deal time)
    let ucMrWhite = false;         // Mr. White option on the create-room screen
    let ucStatCountedFor = null;   // "roomCode_gameId" already counted (stats, once per game)
    let ucWatchBusy = false;       // re-entrancy guard for the host watchdog
    let ucLaunching = false;       // restart guard (host side)
    let ucActionKey = '';          // avoids rebuilding the clue input while typing
    let ucWordHidden = false;      // hide/show my secret word

    // ===== MULTIPLAYER GUESS WHO (Battle Royale & Race) + QUEUE state =====
    // game === 'battle': everyone has a secret, questions are public, each
    //   opponent gets a ❌ color, finds give points, ranking at the end.
    // game === 'race': one player is the TARGET (picks the mystery character
    //   & answers questions); the hunters race to find it first.
    const GAME_LABELS = { guesswho: 'Detective', undercover: 'Undercover', battle: 'Detective Royale', race: 'Wanted!', blur: 'Blur Guess', hotcold: 'Cold Case', codenames: 'Code Names', snapshot: 'Snapshot!', wordbomb: 'Wordbomb', niche: 'Niche!', bingo: 'Bingo', color: 'Color Guess' };
    let hostHcMode = 'shared';    // 🔀 Hot & Cold hint mode: 'shared' (everyone sees every proposal) | 'individual' (each seeker sees ONLY their own)
    let hostHcHideRank = false;   // 📊 Hot & Cold: hide the live points ranking until match end
    function setHostHcMode(m) {
      hostHcMode = m === 'individual' ? 'individual' : 'shared';
      document.getElementById('hostHcModeShared').classList.toggle('selected', hostHcMode === 'shared');
      document.getElementById('hostHcModeIndividual').classList.toggle('selected', hostHcMode === 'individual');
    }
    function setHostHcRank(h) {
      hostHcHideRank = !!h;
      document.getElementById('hostHcRankShow').classList.toggle('selected', !hostHcHideRank);
      document.getElementById('hostHcRankHide').classList.toggle('selected', hostHcHideRank);
    }
    const RACE_DEFAULT_LIVES = 3;     // hunter wrong guesses before they're out (race)
    const RACE_DEFAULT_QUESTIONS = 8; // max questions each hunter may ask (race)
    let hostRaceLives = RACE_DEFAULT_LIVES;         // race option on the create-room screen
    let hostRaceQuestions = RACE_DEFAULT_QUESTIONS; // race option on the create-room screen

    // ===== 🌫️ BLUR GUESS state =====
    // A picture (character portrait OR anime cover) clears over 5 stages,
    // one every `settings.bgStageSec` seconds (customizable, default 12 s).
    // Base points = 6 - stage (stage 1 = 5 pts … stage 5 = 1 pt); with several
    // players the fastest correct answers add a 🏅 speed bonus (+3/+2/+1).
    // Blur has NO character-count board: rounds are drawn from the FULL source
    // pool (generic 1001 / synced favorites / mix — or the 500 anime covers).
    const BLUR_STAGE_SEC = 12;         // default seconds per blur stage
    const BLUR_STAGES = 5;             // number of unblur stages
    const BLUR_ROUNDS_DEFAULT = 10;    // default number of rounds per game
    const BLUR_ROUNDS_MAX = 80;        // rounds slider max
    const BLUR_STAGE_SEC_MIN = 5, BLUR_STAGE_SEC_MAX = 30; // ⏱ timer slider bounds
    let hostBgRounds = BLUR_ROUNDS_DEFAULT; // rounds option on the create-room screen
    let hostBiSize = 5, hostBiSeconds = 30; // 🔢 Bingo : taille de la grille et temps par tour
    let hostCo = { coRounds: 8, coSeconds: 20, coMode: 'points', coLives: 3, coTeams: 0 }; // 🎨 Color Guess
    let hostNiRounds = 8, hostNiSeconds = 25, hostNiTypes = 'series,anime,look,mix,special'; // 🎯 Niche!
    let hostWbLives = 3, hostWbSeconds = 12; // 💣 Wordbomb : vies et durée de départ
    let hostSnStageSec = 8;             // secondes par image (0 = sans limite)
    let hostSnRounds = 10;              // 📸 Snapshot! rounds option (4–20)
    let hostBgDiff = ['easy', 'normal', 'hard', 'extreme']; // 🎚️ Blur difficulty bands (multi-select set)
    let hostBgGroup = 0;    // 🧩 Blur 🎬 covers: group seasons & parts (b116)
    let hostSnDiff = ['easy', 'normal', 'hard', 'extreme']; // 🎚️ Snapshot! difficulty bands (multi-select set)
    let hostSnGroup = 0;                // 🧩 Snapshot! unite seasons & parts of one franchise
    let hostBgStageSec = BLUR_STAGE_SEC;    // timer option on the create-room screen
    let hostBgMode = 'characters';          // 'characters' | 'covers' on the create-room screen
    document.documentElement.classList.add('host-bg-chars'); // mode Personnages par défaut : pas d'option de saisons
    let bgWatchBusy = false;           // host watchdog guard
    let bgHostTimer = null;            // host-only 1s heartbeat for stages/reveals
    let blurTicker = null;             // 500ms countdown renderer (display only)
    let bgSugHits = [];                // current suggestion rows (for ← keyboard nav)
    let bgSugIndex = -1;               // highlighted suggestion (↑/↓ arrows)
    let brActiveBoard = null;      // 🎨 opponent pid whose colored board I'm viewing (battle)
    let brGuessMode = false;       // click-a-card-to-guess mode (battle)
    let rcGuessMode = false;       // same for race
    let brMarks = {};              // { opponentPid: {charId:true} } — my ❌ notes PER BOARD, like myEliminated in 2P
    let rcMarks = {};              // { charId: true } — my own marks in race
    let lastBrGameId = null, lastRcGameId = null; // reset local marks on a new deal
    let brWatchBusy = false, rcWatchBusy = false;   // host watchdog guards
    const QUEUE_MAX = 8;           // max people waiting in a room's queue
    let imQueued = false;          // I'm in this room's queue (not seated)
    let queuePromoting = false;    // host-side promote guard
    let publicRoomsRef = null;     // live 🌐 list listener (join screen only)

    // Aperçu en direct dans la fenêtre du pseudo : initiale de l'avatar + compteur de caractères.
    function sakuGuestNamePreview() {
      const input = document.getElementById('newUsernameInput'); if (!input) return;
      const v = input.value.trim(), ava = document.getElementById('guestNameAvatar'), cnt = document.getElementById('guestNameCount');
      if (ava) ava.textContent = v ? Array.from(v)[0].toUpperCase() : '?';
      if (cnt) { cnt.textContent = input.value.length + '/20'; cnt.classList.toggle('bad', v.length > 0 && v.length < 2); }
    }
    function changeUsername() {
      const input = document.getElementById('newUsernameInput');
      input.value = playerName;
      const acc = document.getElementById('guestNameAccount'); if (acc) acc.hidden = !!currentAccount;
      sakuGuestNamePreview();
      document.getElementById('usernameModal').classList.add('show');
      input.focus();
      input.select();
    }
    function closeUsernameModal() {
      const modal = document.getElementById('usernameModal');
      const wasOpen = modal.classList.contains('show');
      modal.classList.remove('show');
      if (wasOpen) { const trigger = document.getElementById('usernameBtn'); if (trigger) trigger.focus(); }
    }
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && document.getElementById('usernameModal').classList.contains('show')) closeUsernameModal();
    });
    // 📑 guest modal tabs (Account / Support — same support content as the account modal)
    function switchUnameTab(tab) {
      ['account', 'support', 'perso'].forEach(t => {
        const pane = document.getElementById('unamePane' + t.charAt(0).toUpperCase() + t.slice(1));
        if (pane) pane.style.display = (t === tab) ? 'block' : 'none';
      });
      document.querySelectorAll('#usernameModal .acct-tab').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    }
    // ✏️ inline username editor (pencil next to the name — a simple box, no popup)
    function toggleNameEdit() {
      const row = document.getElementById('nameEditRow');
      if (!row) return;
      const showing = row.style.display === 'none';
      row.style.display = showing ? 'flex' : 'none';
      if (showing) { const inp = document.getElementById('inlNameInput'); if (inp) { inp.value = (document.getElementById('profileName') || {}).textContent || ''; try { inp.focus(); } catch (e) {} } }
    }
    async function saveNameEdit() {
      const inp = document.getElementById('inlNameInput');
      const val = ((inp && inp.value) || '').trim();
      if (!/^[A-Za-z0-9_]{3,20}$/.test(val)) { showNotification(window.t ? t('Username: 3-20 characters, letters, numbers and _ only.') : 'Username: 3-20 characters, letters, numbers and _ only.'); return; }
      await changeAccountUsername(val);
      toggleNameEdit(); // collapse the inline box after the attempt
    }
    async function confirmUsernameChange() {
      const newName = document.getElementById('newUsernameInput').value.trim();
      if (!newName || newName.length < 2) { showNotification('Please enter a valid username (at least 2 characters)'); return; }
      if (currentAccount) { closeUsernameModal(); await changeAccountUsername(newName); return; } // signed in: account rename
      playerName = newName;
      updateUserButton();
      if (roomCode && currentRoom) { await database.ref('rooms/' + roomCode + '/players/' + playerId + '/name').set(playerName); }
      closeUsernameModal(); showNotification('Username changed to: ' + playerName);
    }

    function showScreen(screenId) {
      if(window.sakuMobileScreenChanged)window.sakuMobileScreenChanged(screenId);
      // ⚡ b327: les modules vident les grandes grilles de l'écran qu'on quitte (moins d'éléments en mémoire)
      const prevScreen = document.querySelector('.screen.active');
      if (prevScreen && prevScreen.id !== screenId) setTimeout(() => { try { document.dispatchEvent(new CustomEvent('saku-screen-leave', { detail: prevScreen.id })); } catch (e) {} }, 0);
      setTimeout(() => { try { document.dispatchEvent(new CustomEvent('saku-screen-show', { detail: screenId })); } catch (e) {} }, 0);
      document.body.classList.toggle('home-cards-atmosphere', screenId === 'cardHomeScreen');
      document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
      document.getElementById(screenId).classList.add('active');
      document.body.classList.toggle('summon-view', screenId === 'summonScreen');
      document.getElementById('winningScreen').classList.remove('show');
      document.getElementById('ucEndScreen').classList.remove('show');
      document.getElementById('multiEndScreen').classList.remove('show');
      document.getElementById('hcEndScreen').classList.remove('show');
      document.getElementById('interactionWindow').classList.remove('show');
      // The floating 💬 chat button exists in the lobby and during games
      const chatBtn = document.getElementById('chatToggleBtn');
      const chatVisible = (screenId === 'lobbyScreen' || screenId === 'gameScreen' || screenId === 'undercoverScreen' || screenId === 'battleScreen' || screenId === 'raceScreen' || screenId === 'blurScreen' || screenId === 'hotcoldScreen');
      // 📱 b121: during any GAME screen the phone hides the big site logo (body.in-game)
      document.body.classList.toggle('in-game', ['gameScreen', 'battleScreen', 'raceScreen', 'blurScreen', 'snapshotScreen', 'wordbombScreen', 'nicheScreen', 'bingoScreen', 'colorScreen', 'codenamesScreen', 'hotcoldScreen', 'undercoverScreen'].indexOf(screenId) !== -1);
      if (chatBtn) chatBtn.style.display = chatVisible ? 'flex' : 'none';
      document.body.classList.toggle('has-chat-fab', !!chatVisible); // laisse de la place sous le contenu pour la bulle de discussion
      if (!chatVisible) { closeChatOverlay(); chatUnread = 0; updateChatBadge(); }
      // The 🌐 public room list only streams while the join screen is open
      if (screenId === 'joinRoomScreen') startPublicRoomsWatch(); else stopPublicRoomsWatch();
      if (screenId === 'homepageScreen' && window.sakuProgressClipboard) window.sakuProgressClipboard();
    }
    // ============== 📱 VIRTUAL KEYBOARD (phone) ==============
    // The viewport meta uses interactive-widget=overlays-content: the keyboard
    // OVERLAYS the page instead of squishing it (no more whole-page jump). We
    // only lift the chat window above the keyboard via the --kb custom property.
    // ============== 📱 VIRTUAL KEYBOARD (phone) ==============
    // The viewport meta uses interactive-widget=overlays-content: the keyboard
    // OVERLAYS the page instead of squishing it. The chat window is lifted so
    // its typing row sits JUST above the keyboard, Discord-style.
    // ============== 📱 VIRTUAL KEYBOARD (phone) ==============
    // The keyboard OVERLAYS the page (no squish) via the viewport meta AND — on
    // Chromium/Brave (incl. the installed webapp, where visualViewport may never
    // report the keyboard) — the VirtualKeyboard API, which also feeds the
    // env(keyboard-inset-height) CSS fallback. The chat window is lifted so its
    // typing row sits JUST above the keyboard, Discord-style.
    try { if (navigator.virtualKeyboard) navigator.virtualKeyboard.overlaysContent = true; } catch (e) {}
    function sakuKbMeasure() {
      let kb = 0;
      try { if (window.visualViewport) kb = Math.max(0, window.innerHeight - window.visualViewport.height); } catch (e) {}
      try { if (navigator.virtualKeyboard && navigator.virtualKeyboard.boundingRect) kb = Math.max(kb, navigator.virtualKeyboard.boundingRect.height); } catch (e) {}
      return kb > 60 ? kb : 0; // 📏 ignore tiny fluctuations (browser chrome show/hide)
    }
    function sakuKbApply() {
      const kb = sakuKbMeasure();
      document.documentElement.style.setProperty('--kb', kb > 0 ? kb + 'px' : '0px');
      if (document.body) document.body.classList.toggle('kb-open', kb > 0);
      // 📜 keep the LAST messages pinned right above the typing row while typing
      if (kb > 0) { const c = document.getElementById('chatOverlayMessages'); if (c) c.scrollTop = c.scrollHeight; }
    }
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', sakuKbApply);
      window.visualViewport.addEventListener('scroll', sakuKbApply);
    }
    try { if (navigator.virtualKeyboard) navigator.virtualKeyboard.addEventListener('geometrychange', sakuKbApply); } catch (e) {}
    // ⌨️ focus fallback: lift immediately when the chat input takes focus (phones
    // only — PCs have no virtual keyboard), so the typing row is never covered
    const sakuChatInpEl = document.getElementById('chatOverlayInput');
    if (sakuChatInpEl) {
      sakuChatInpEl.addEventListener('focus', function () {
        if (!window.matchMedia('(max-width: 900px)').matches) return;
        if (document.body) document.body.classList.add('kb-open');
        setTimeout(sakuKbApply, 250);
        setTimeout(sakuKbApply, 600); // ⌨️ keyboard fully open by then — final exact placement
        setTimeout(function () { const c = document.getElementById('chatOverlayMessages'); if (c) c.scrollTop = c.scrollHeight; }, 650);
      });
      sakuChatInpEl.addEventListener('blur', function () {
        setTimeout(function () { if (sakuKbMeasure() === 0 && document.body) document.body.classList.remove('kb-open'); }, 300);
      });
    }

    // 📱 b122: Ninja clue field — same Discord-style lift as the chat input
    document.addEventListener('focusin', function (e) {
      if (!window.matchMedia || !window.matchMedia('(max-width: 900px)').matches) return;
      if (e.target && e.target.id === 'cnClueWord') {
        if (document.body) document.body.classList.add('kb-open');
        setTimeout(sakuKbApply, 250);
        setTimeout(sakuKbApply, 600);
      }
    });
    document.addEventListener('focusout', function (e) {
      if (e.target && e.target.id === 'cnClueWord') {
        setTimeout(function () { if (sakuKbMeasure() === 0 && document.body) document.body.classList.remove('kb-open'); }, 300);
      }
    });

    // ============== 🚫 NSFW (18+) CONTENT FILTER ==============
    // Toggle in Settings → Account (default ON). Hides adult characters & covers
    // via the id lists in nsfwdata.js (generated from AniList's isAdult flags).
    function nsfwHidden() { try { return localStorage.getItem('sakuHideNsfw') !== '0'; } catch (e) { return true; } }
    function sakuCleanChars(list) {
      if (!nsfwHidden() || typeof NSFW_CHARACTER_IDS === 'undefined') return list || [];
      return (list || []).filter(function (c) { return !(c && NSFW_CHARACTER_IDS.has(c.id)); });
    }
    function sakuCleanAnimes(list) {
      if (!nsfwHidden() || typeof NSFW_ANIME_IDS === 'undefined') return list || [];
      return (list || []).filter(function (a) { return !(a && NSFW_ANIME_IDS.has(a.id)); });
    }
    function setNsfwSwitchStates() { document.querySelectorAll('.nsfw-switch').forEach(function (cb) { cb.checked = nsfwHidden(); }); }
    function toggleNsfwFilter(cb) {
      const on = !!(cb && cb.checked);
      try { localStorage.setItem('sakuHideNsfw', on ? '1' : '0'); } catch (e) {}
      setNsfwSwitchStates();
      showNotification(on ? t('18+ content hidden.') : t('18+ content visible.'));
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', setNsfwSwitchStates); else setNsfwSwitchStates();

    // ================= 📍 MENU BAR POSITION (user setting: Bottom / Top) =================
    // Per-device preference kept in localStorage ('saku-barpos'). 'top' pins the
    // bottom bar to the top of every page via the body.bar-top CSS overrides.
    function sakuBarPos() { try { return localStorage.getItem('saku-barpos') === 'top' ? 'top' : 'bottom'; } catch (e) { return 'bottom'; } }
    function sakuSyncBarPos() {
      const pos = sakuBarPos();
      if (document.body) document.body.classList.toggle('bar-top', pos === 'top');
      ['barPosBottom', 'barPosBottom2'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.toggle('selected', pos === 'bottom'); });
      ['barPosTop', 'barPosTop2'].forEach(id => { const el = document.getElementById(id); if (el) el.classList.toggle('selected', pos === 'top'); });
    }
    function setBarPos(pos) {
      try { localStorage.setItem('saku-barpos', pos === 'top' ? 'top' : 'bottom'); } catch (e) {}
      sakuSyncBarPos();
      showNotification(t(pos === 'top' ? 'Menu bar pinned to the top.' : 'Menu bar pinned to the bottom.'));
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sakuSyncBarPos); else sakuSyncBarPos();

    // Graphics: medium preserves full-size images but removes animated petals.
    function sakuGfxMode() {
      try { const mode = localStorage.getItem('saku-graphics'); return ['high','medium','low'].includes(mode) ? mode : 'high'; } catch (e) { return 'high'; }
    }
    function sakuGfxHigh() { return sakuGfxMode() !== 'low'; }
    function sakuGfxLow() { return sakuGfxMode() === 'low'; }
    function sakuSyncGfx() {
      const mode = sakuGfxMode();
      if (document.documentElement) {
        document.documentElement.classList.toggle('gfx-low', mode === 'low');
        document.documentElement.classList.toggle('gfx-medium', mode === 'medium');
      }
      try { if (typeof cardsRenderAlbum === 'function') cardsRenderAlbum(); } catch (e) {}
      try { if (typeof encRender === 'function' && typeof encData !== 'undefined' && encData) encRender(true); } catch (e) {}
      ['High','Medium','Low'].forEach(name => ['gfx' + name, 'gfx' + name + '2'].forEach(id => {
        const el = document.getElementById(id); if (el) { const selected = name.toLowerCase() === mode; el.classList.toggle('selected', selected); const radio = el.querySelector('input'); if (radio) radio.checked = selected; }
      }));
      const select = document.getElementById('navGraphics'); if (select) select.value = mode;
    }
    function sakuSetGfx(value) {
      const mode = value === true ? 'high' : value === false ? 'low' : value;
      if (!['high','medium','low'].includes(mode)) return;
      try { localStorage.setItem('saku-graphics', mode); } catch (e) {}
      sakuSyncGfx();
      showNotification(t(mode === 'high' ? 'Graphics quality: high.' : mode === 'medium' ? 'Graphics quality: medium.' : 'Graphics quality: low — lighter on slow devices.'));
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sakuSyncGfx); else sakuSyncGfx();

    // ================= 🎮 DISCORD ACCOUNT LINK (OAuth2 · static-safe, b121) =================
    // SETUP (5 minutes, no server needed):
    //   1) https://discord.com/developers/applications → "New Application" (name it Sakugame)
    //   2) OAuth2 → Redirects → add the EXACT page URL, e.g. https://your-domain.tld/index.html
    //   3) paste the application's CLIENT ID below, redeploy — done.
    // Security model: the popup is Discord's own domain; we only read /users/@me with the
    // token and store the public profile under users/{uid}/discord. Password sign-in untouched.
    const SAKU_DISCORD_CLIENT_ID = '1559704038067540069';
    function sakuDiscordConfigured() { return typeof SAKU_DISCORD_CLIENT_ID === 'string' && SAKU_DISCORD_CLIENT_ID.length >= 15 && SAKU_DISCORD_CLIENT_ID.indexOf('PUT_') !== 0; }
    function sakuDiscordAuthUrl() {
      let redir = 'https://example.invalid/index.html';
      try { if (window.location && window.location.origin && window.location.origin !== 'null') redir = window.location.origin + window.location.pathname; } catch (e) {}
      return 'https://discord.com/oauth2/authorize?client_id=' + encodeURIComponent(SAKU_DISCORD_CLIENT_ID) +
        '&response_type=token&redirect_uri=' + encodeURIComponent(redir) + '&scope=identify';
    }
    // 🚪 the single entry point: Discord OAuth popup → verified identity → account
    function sakuDiscordStartLink() { loginWithDiscord(); }
    // full-page OAuth return: Discord sends us back with #access_token=… in the URL
    async function sakuDiscordHandleReturn() { return; /* V1 : le retour OAuth est géré par Supabase */ }
    async function sakuLegacyDiscordHandleReturn() {
      let h = '';
      try { h = String(window.location.hash || ''); } catch (e) {}
      if (h.indexOf('access_token=') < 0) return;
      let token = null;
      try { token = new URLSearchParams(h.substring(1)).get('access_token'); } catch (e) {}
      try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) {} // scrub the token out of the URL bar
      let pending = null;
      try { pending = localStorage.getItem('saku-dc-pending'); localStorage.removeItem('saku-dc-pending'); } catch (e) {}
      if (!token || !pending) return;
      try {
        const res = await fetch('https://discord.com/api/users/@me', { headers: { Authorization: 'Bearer ' + token } });
        if (!res || !res.ok) throw new Error('discord api');
        const du = await res.json();
        await sakuDiscordSignInWith(du);
      } catch (e) { showNotification(t('Discord link failed — try again.')); }
    }
    // 🔑 The Discord identity IS the account: create it on first login, otherwise take the
    // session over (a new device signing in signs the previous browser out).
    async function sakuDiscordSignInWith(du) {
      const dcId = String((du && du.id) || '');
      if (!dcId) { showNotification(t('Discord login failed — try again.')); return; }
      const clean = {
        id: dcId, username: String(du.username || ''),
        globalName: String(du.global_name || du.username || ''),
        avatar: du.avatar ? ('https://cdn.discordapp.com/avatars/' + dcId + '/' + du.avatar + '.png?size=128') : null,
        linkedAt: Date.now()
      };
      const session = sakuNewSession();
      try {
        const ref = sakuAcctRef(dcId);
        const cur = (await ref.once('value')).val() || {};
        await ref.update({
          dc: clean, session,
          createdAt: cur.createdAt || Date.now(),
          name: cur.name || null,
          wins: cur.wins || 0, losses: cur.losses || 0, uWins: cur.uWins || 0, uLosses: cur.uLosses || 0,
          avatar: cur.avatar || clean.avatar || null, anilist: cur.anilist || null, watchStatuses: cur.watchStatuses || null
        });
        sakuSessionSave({ dc: dcId, session });
        await sakuAdoptAccount((await ref.once('value')).val() || {});
        showNotification(t('Signed in with Discord!'));
      } catch (e) { showNotification(t('Discord login failed — try again.')); }
    }
    function sakuDiscordCached() { try { const v = localStorage.getItem('saku-dc-cache'); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
    // paints the Account-tab card: either the ✅ synced identity or the Sync button
    function sakuRenderDiscordBox(provided) {
      const box = document.getElementById('discordLinkBox');
      if (!box) return;
      const d = provided !== undefined ? provided : sakuDiscordCached();
      const tt = (k) => (window.t ? t(k) : k);
      if (d && d.id) {
        box.innerHTML = '<span class="dc-icon">' + (d.avatar ? '<img src="' + escapeHtml(d.avatar) + '" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:10px;">' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.27 5.33C17.9 4.7 16.42 4.21 14.92 4c-.25.45-.48.92-.68 1.43a12.3 12.3 0 0 0-4.48 0c-.2-.51-.43-.98-.68-1.43-1.5.21-2.98.7-4.35 1.33C1.95 9.05 1.16 12.64 1.5 16.18c1.82 1.35 3.58 2.17 5.31 2.72.43-.58.81-1.2 1.14-1.85a9 9 0 0 1-1.78-.85c.15-.11.3-.22.43-.34 3.42 1.56 7.12 1.56 10.49 0 .14.12.28.23.43.34-.57.34-1.16.62-1.78.85.33.65.71 1.27 1.14 1.85 1.73-.55 3.49-1.37 5.31-2.72.41-4.26-.69-7.96-2.92-10.85Z"/></svg>') + '</span>' +
          '<div class="dc-mid"><div class="dc-label">' + tt('Linked ✓') + '</div><div class="dc-handle">' + escapeHtml(d.globalName || d.username) + '</div></div>' +
          '<button type="button" class="dc-copy" onclick="logoutAccount()"><svg class="ic"><use href="#i-door"/></svg> ' + tt('Log out') + '</button>';
      } else {
        box.innerHTML = '<span class="dc-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.27 5.33C17.9 4.7 16.42 4.21 14.92 4c-.25.45-.48.92-.68 1.43a12.3 12.3 0 0 0-4.48 0c-.2-.51-.43-.98-.68-1.43-1.5.21-2.98.7-4.35 1.33C1.95 9.05 1.16 12.64 1.5 16.18c1.82 1.35 3.58 2.17 5.31 2.72.43-.58.81-1.2 1.14-1.85a9 9 0 0 1-1.78-.85c.15-.11.3-.22.43-.34 3.42 1.56 7.12 1.56 10.49 0 .14.12.28.23.43.34-.57.34-1.16.62-1.78.85.33.65.71 1.27 1.14 1.85 1.73-.55 3.49-1.37 5.31-2.72.41-4.26-.69-7.96-2.92-10.85Z"/></svg></span>' +
          '<div class="dc-mid"><div class="dc-label">Discord</div><div class="dc-handle">' + tt('Not signed in') + '</div></div>' +
          '<button type="button" class="dc-join dc-sync-btn" onclick="sakuDiscordStartLink()"><svg class="ic"><use href="#i-discord"/></svg> ' + tt('Sign in with Discord') + '</button>';
      }
    }
    // fresh read from the DB (when the Account tab opens) so other devices' links show up too
    let _dcDbN = 0;
    async function sakuDiscordRefreshFromDb() {
      if (!currentAccount) { sakuRenderDiscordBox(null); return; }
      const n = ++_dcDbN;
      try {
        const snap = await sakuAcctRef(sakuMyDcId()).once('value');
        if (n !== _dcDbN) return; // a newer refresh won
        const v = (snap.val() || {}).dc || null;
        try { if (v) localStorage.setItem('saku-dc-cache', JSON.stringify(v)); else localStorage.removeItem('saku-dc-cache'); } catch (e) {}
        if (currentAccount && v && v.avatar) currentAccount.dcAvatar = v.avatar; // keep the "use my Discord picture" button fresh
        sakuRenderDiscordBox(v);
      } catch (e) {}
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { sakuDiscordHandleReturn(); sakuRenderDiscordBox(); });
    else { sakuDiscordHandleReturn(); sakuRenderDiscordBox(); }

    // ================= (V1) aucun mode admin : les minimums de joueurs s'appliquent à tous =================
    function sakuIsAdmin() { return false; }
    function paintAdminBtn() {}
    function sakuAdminToggle() {}
    // ================= 🧭 PAGE ROUTER (hash URLs + browser Back/Forward) =================
    // Pages: #/home · #/rules · #/rooms · #/join · #/setup · #/room (lobby + live game share one page).
    // Back/Forward arrows ONLY change the visible page — you STAY connected to your room:
    // the game keeps running, and walking forward drops you right back into it.
    const R_PAGES = { home: 'homepageScreen', rules: 'gamesMenuScreen', rooms: 'homepageScreen', join: 'joinRoomScreen', setup: 'hostRoomScreen', cards: 'cardsScreen', showcase: 'showcaseScreen', cardhome: 'cardHomeScreen', market: 'marketScreen', collection: 'collectionScreen', quests: 'questsScreen', ranking: 'leaderboardScreen', encyclopedia: 'encyclopediaScreen', summon: 'summonScreen', settings: 'preferencesScreen', account: 'accountScreen', referral: 'referralScreen', support: 'supportScreen', friends: 'sakuFriendsScreen' };
    const R_ROOM_SCREENS = ['lobbyScreen', 'gameScreen', 'undercoverScreen', 'battleScreen', 'raceScreen', 'blurScreen', 'hotcoldScreen', 'codenamesScreen', 'spectateScreen', 'selectionScreen', 'snapshotScreen', 'wordbombScreen', 'nicheScreen', 'bingoScreen', 'colorScreen'];
    let R_lastRoomScreen = 'lobbyScreen'; // live room screen, so Forward re-enters the exact game view
    let R_muteHash = false;    // hash change came from us — skip the next hashchange render
    let R_fromRouter = false;  // screen change came from a route render — don't push history
    let R_booted = false;      // until boot lands, pushes stay silent (deep links survive init)
    function routerRouteForScreen(id) {
      for (const r in R_PAGES) if (R_PAGES[r] === id) return r;
      return 'room'; // every other full screen lives inside a room
    }
    function routerPush(route) {
      if (!R_booted) return;
      const target = '#/' + route;
      if (location.hash !== target) { R_muteHash = true; location.hash = target; }
    }
    // wrapped AFTER its definition: every screen switch now also syncs the address bar
    const routerShowScreen = showScreen;
    let sakuRoomMinimized = false;
    function sakuRoomScreenIsActive(id) { return document.getElementById(id).classList.contains('active') || (sakuRoomMinimized && R_lastRoomScreen === id); }
    function sakuRoomWindowUpdate() {
      const b=document.getElementById('roomWindowButton'); if(!b)return;
      const live=!!(roomCode && currentRoom); b.hidden=!live;
      document.body.classList.toggle('room-minimized',live && sakuRoomMinimized);
      document.body.classList.toggle('has-room-window',live);
      if(!live){sakuRoomMinimized=false;return;}
      const game=GAME_LABELS[currentRoom.game] || 'Game';
      const lang=(window.SAKU_I18N && window.SAKU_I18N.lang)||'en';
      const isLobby=currentRoom.state==='lobby'||currentRoom.state==='teams';
      const label=isLobby ? ({fr:'Salon',en:'Room',es:'Sala'}[lang]||'Room') : game;
      document.getElementById('roomWindowLabel').textContent=label+' · '+roomCode;
      document.getElementById('roomWindowAction').textContent=sakuRoomMinimized?'↗':'−';
      const hint=sakuRoomMinimized?({fr:'Reprendre la partie',en:'Return to game',es:'Volver a la partida'}[lang]):({fr:'Réduire la partie',en:'Minimize game',es:'Minimizar partida'}[lang]);
      b.setAttribute('aria-label',hint+': '+label); b.title=hint;
    }
    function sakuRoomWindowToggle(){
      if(!roomCode||!currentRoom)return;
      if(!sakuRoomMinimized){goHome();return;}
      sakuRoomMinimized=false; document.body.classList.remove('room-minimized');
      showScreen(R_lastRoomScreen || 'lobbyScreen');
      // Refresh the visible game, including timers and end-of-game overlays.
      if(currentRoom.state==='playing' || currentRoom.state==='finished'){
        const updates={guesswho:updateGame,undercover:updateUndercover,battle:updateBattle,race:updateRace,blur:updateBlur,snapshot:updateSnapshot,wordbomb:updateWordbomb,niche:updateNiche,bingo:updateBingo,color:updateColor,codenames:updateCodenames,hotcold:updateHotcold};
        try{(updates[currentRoom.game]||updateGame)();}catch(e){console.error(e);}
      }
    }
    function sakuRoomBlocked(){
      if(!roomCode)return false;
      const lang=(window.SAKU_I18N&&window.SAKU_I18N.lang)||'en';
      showNotification(({fr:'Quitte ton salon actuel avant d’en créer ou rejoindre un autre.',en:'Leave your current room before creating or joining another.',es:'Sal de tu sala actual antes de crear o unirte a otra.'})[lang]||'Leave your current room first.',4500);
      return true;
    }
    showScreen = function (screenId) {
      const isRoom=R_ROOM_SCREENS.includes(screenId);
      if(isRoom && roomCode && sakuRoomMinimized){R_lastRoomScreen=screenId;sakuRoomWindowUpdate();return;}
      if(!isRoom && roomCode && currentRoom && R_ROOM_SCREENS.some(id=>document.getElementById(id).classList.contains('active'))) sakuRoomMinimized=true;
      routerShowScreen(screenId);
      if (isRoom) R_lastRoomScreen = screenId;
      sakuRoomWindowUpdate();
      if (!R_fromRouter) routerPush(routerRouteForScreen(screenId));
    };
    window.addEventListener('saku-lang-change',sakuRoomWindowUpdate);
    function routerCurrentRoute() {
      const r = ((location.hash || '').replace(/^#\/?/, '').split('/')[0]) || 'home';
      return (R_PAGES[r] || r === 'room') ? r : 'home';
    }
    function routerRender() {
      if (R_muteHash) { R_muteHash = false; return; }
      let route = routerCurrentRoute();
      R_fromRouter = true;
      try {
        if (route === 'room') {
          if (roomCode) { if(sakuRoomMinimized)sakuRoomWindowToggle(); else showScreen(R_lastRoomScreen || 'lobbyScreen'); } // walk back INTO your running game
          else { R_muteHash = true; try { location.replace('#/home'); } catch (e) { try { location.hash = '#/home'; } catch (e2) {} } showPlayMenu(); } // no room here → room selection
        }
        else if (route === 'rules') showGamesMenu();
        else if (route === 'rooms') showPlayMenu();
        else if (route === 'join') showJoinRoom();
        else if (route === 'setup') showHostRoom();
        else if (route === 'cards') showCardHome();
        else if (route === 'showcase') { const id=((location.hash||'').replace(/^#\/?/,'').split('/')[1]||''); showShowcase(id); }
        else if (route === 'cardhome') showCardHome();
        else if (route === 'collection') showCollection();
        else if (route === 'market') showMarket();
        else if (route === 'friends') { if (window.sakuFriendsPage) window.sakuFriendsPage.open(); else showScreen('homepageScreen'); }
        else if (route === 'quests') showQuests();
        else if (route === 'ranking') { if (window.showLeaderboard) window.showLeaderboard(); else showScreen('homepageScreen'); }
        else if (route === 'summon') { showScreen('summonScreen'); if (window.portalDashboardRefresh) window.portalDashboardRefresh(); if (window.sakuPortalShowcaseRefresh) window.sakuPortalShowcaseRefresh(); if (window.sakuPortalSummonEnter) window.sakuPortalSummonEnter(); requestAnimationFrame(summonUpdateAtmosphere); }
        else if (route === 'support') showScreen('supportScreen');
        else if (route === 'settings') showPreferencesPage();
        else if (route === 'account') showAccountPage();
        else if (route === 'referral') { if (window.sakuReferralOpen) window.sakuReferralOpen(); else showScreen('referralScreen'); }
        else if (route === 'encyclopedia') encOpen();
        else showScreen('homepageScreen');
      } catch (e) {}
      R_fromRouter = false;
      try { window.scrollTo(0, 0); } catch (e) {}
    }
    window.addEventListener('hashchange', routerRender);
    // boot: land on the page the URL asks for (deep links & refresh keep your page)
    (function routerBoot() {
      const boot = () => {
        R_booted = true;
        // home is already on screen — only re-render when the URL asks for another page
        if (!location.hash || location.hash === '#/' || location.hash === '#/home') { try { history.replaceState(null, '', '#/home'); } catch (e) {} return; }
        routerRender();
      };
      // Tous les scripts « defer » doivent être chargés (marché, quêtes, classement, vitrine…), sinon la page demandée retombait sur l'accueil.
      if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', boot); else boot();
    })();
    async function goHome() {
      showScreen('homepageScreen');
      if(typeof sakuCardHomeRefresh==='function')sakuCardHomeRefresh();
    }
    function showPlayMenu() { goHome(); }
    function showGamesMenu() { showScreen('gamesMenuScreen'); }
    function showHostRoom() { if(sakuRoomBlocked())return; showScreen('hostRoomScreen'); autoSyncHostAccount(); try { onGameSelectChange(); } catch (e) {} try { paintDiffChecks('hostBg', hostBgDiff); paintDiffChecks('hostSn', hostSnDiff); } catch (e) {} }
    function showJoinRoom() { if(sakuRoomBlocked())return; showScreen('joinRoomScreen'); }

    // 🌐 language radios (Personalization tab — the old bar buttons are gone).
    // One source of truth: SAKU_I18N.setLang(); the radios just mirror it.
    function sakuLangNow() { return (window.SAKU_I18N && SAKU_I18N.lang) || 'en'; }
    function sakuSyncLangRadios() {
      const l = sakuLangNow();
      const navFlag = document.getElementById('navCurrentFlagUse'); if (navFlag) navFlag.setAttribute('href', '#nav-flag-' + l);
      document.querySelectorAll('#navLanguagePicker [data-language]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.language === l)));
      ['langPickEn', 'langPickFr', 'langPickEs', 'langPickEn2', 'langPickFr2', 'langPickEs2'].forEach(id => {
        const el = document.getElementById(id);
        if (!el || !el.classList) return;
        const dl = el.getAttribute ? el.getAttribute('data-lang') : (el.dataset || {}).lang;
        try { el.classList.toggle('selected', dl === l); } catch (e) {}
      });
    }
    function sakuSetLang(l) {
      if (window.SAKU_I18N && SAKU_I18N.setLang) SAKU_I18N.setLang(l);
      sakuSyncLangRadios();
    }
    (function () {
      const wrap = () => {
        if (window.SAKU_I18N && SAKU_I18N.setLang && !SAKU_I18N.__uiWrapped) {
          const orig = SAKU_I18N.setLang;
          SAKU_I18N.setLang = function (l) { orig(l); try { sakuSyncLangRadios(); } catch (e) {} };
          SAKU_I18N.__uiWrapped = true;
        }
        try { sakuSyncLangRadios(); } catch (e) {}
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wrap); else wrap();
    })();

    function generateRoomCode() { return Math.random().toString(36).substr(2, 4).toUpperCase(); }
    function shuffleArray(array) {
      const arr = [...array];
      for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
      return arr;
    }
    // 🛡️ Échappe aussi " et ' : ce helper sert dans des attributs (src="…", alt="…") remplis par les données d'une salle.
    function escapeHtml(text) {
      return String(text == null ? '' : text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }
    // 🛡️ Données venant d'une salle (modifiables par n'importe quel joueur) : jamais insérées brutes dans la page.
    function sakuSafeImg(u) { u = String(u || ''); return /^https:\/\/[^\s"'<>]+$/i.test(u) ? escapeHtml(u) : ''; }
    // 👥 Homonymes (Rin, Shion, Haku…) : la série s'affiche sous le nom quand deux cartes du plateau portent le même nom.
    function sakuHomonymSeries(char, list) {
      const key = String((char && char.name) || '').trim().toLowerCase();
      if (!key || !Array.isArray(list)) return '';
      const dup = list.some(o => o && o !== char && o.id !== char.id && String(o.name || '').trim().toLowerCase() === key);
      return dup && char.series ? '<small class="card-series">' + sakuSafeName(char.series) + '</small>' : '';
    }
    function sakuYouTag() { return ' ' + (window.t ? t('(You)') : '(You)'); } // « (toi) » après son propre nom
    function sakuSafeName(n, fallback) { return escapeHtml(String(n || fallback || '')).replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
    function toggleBlur() {
      codeBlurred = !codeBlurred;
      const codeEl = document.getElementById('displayRoomCode');
      if (codeBlurred) codeEl.classList.add('blurred'); else codeEl.classList.remove('blurred');
      const btn = document.getElementById('blurCodeBtn'); // libellé selon l'état : masquer / afficher
      if (btn) { const k = codeBlurred ? 'Show code' : 'Hide code'; btn.querySelector('span').textContent = window.t ? t(k) : k; btn.setAttribute('aria-pressed', codeBlurred ? 'true' : 'false'); }
    }

    // ===== 🔗 SHARE ROOM (one-tap join link) =====
    function roomShareLink() {
      return location.origin + location.pathname + '?room=' + roomCode;
    }
    async function shareRoom() {
      if (!roomCode) return;
      const url = roomShareLink();
      const game = GAME_LABELS[(currentRoom || {}).game] || 'a game';
      const text = tPO('share_text', { g: game, c: roomCode });
      // Phones: native share sheet. Computers: straight to the clipboard.
      const isMobile = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent || '');
      if (navigator.share && isMobile) {
        try { await navigator.share({ title: tPO('share_title', { c: roomCode }), text: text, url: url }); return; }
        catch (e) { if (e && e.name === 'AbortError') return; /* cancelled */ }
      }
      try {
        await navigator.clipboard.writeText(url);
        showNotification('Room link copied! Send it to your friends — one tap and they join the room.', 4000);
      } catch (e) {
        showInteraction(ic('link') + ' Room link', 'Copy this link and send it to your friends:<br><br><code style="user-select: all; word-break: break-all; color: var(--accent);">' + url + '</code>', [
          { label: 'OK', onclick: () => { closeInteraction(); }, class: 'primary' }
        ]);
      }
    }
    // A share link opened the app (?room=CODE): jump straight into the room.
    function shareLinkCode() {
      try {
        const c = (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        return c.length === 4 ? c : null;
      } catch (e) { return null; }
    }
    async function tryShareLinkJoin() {
      const code = shareLinkCode();
      if (!code || roomCode) return;
      try { history.replaceState(null, '', location.pathname); } catch (e) {} // clean the URL
      showNotification('Opening shared room ' + code + '…', 3000);
      await joinRoomByCode(code);
    }

    function selectHostSource(type) {
      hostSource = type;
      const map = { favorites: 'hostSrcFavorites', generic: 'hostSrcGeneric', mix: 'hostSrcMix', watched: 'hostSrcWatched' };
      Object.values(map).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('selected', id === map[type]);
      });
      try { updateHostMix(); } catch (e) {} // 🔀 the Mix split bar only shows in Mix mode
    }

    function selectVisibility(type) {
      type = sakuVis(type);
      if (type === 'friends' && !currentAccount) { showNotification('Sign in with Discord to open a room to your friends.'); type = 'private'; }
      roomVisibility = type;
      document.querySelectorAll('#hostRoomScreen input[name="visibility"]').forEach(function(input){input.checked=input.value===type;input.closest('.radio-option').classList.toggle('selected',input.checked);});
    }

    function updateHostCharCount() {
      const value = document.getElementById('hostCharCountSlider').value;
      document.getElementById('hostCharCountValue').textContent = value;
      const mixSlider = document.getElementById('hostMixSlider');
      mixSlider.max = value;
      if (parseInt(mixSlider.value) > parseInt(value)) { mixSlider.value = Math.floor(value / 2); }
      updateHostMix();
    }

    // ===== CREATE-ROOM SCREEN — GAME PICKER =====
    // 🎮 Single screen: small game cards (no tabs) — clicking a card updates
    // the hidden <select id="gameSelect"> so all existing logic keeps working.
    function selectHostGame(game) {
      const sel = document.getElementById('gameSelect');
      // keep your live edits when flipping between game cards
      if (sel && sel.value && sel.value !== game) { try { cfgSession[sel.value] = collectRoomConfig(); } catch (e) {} }
      if (sel) sel.value = game;
      try { onGameSelectChange(); } catch (e) {}
    }
    // ===== LOBBY SETTINGS MODAL — GAME PICKER =====
    // 🎮 Same mini cards as the create screen — they drive the hidden
    // <select id="modalGameSelect"> so modalGameChanged() stays untouched.
    function modalCardGame(g) {
      const sel = document.getElementById('modalGameSelect');
      if (sel) sel.value = g;
      try { modalGameChanged(); } catch (e) {}
      syncModalGameCards();
      try { syncGamePickBtn(); } catch (e) {} // refresh the compact bar label
    }
    function syncModalGameCards() {
      const sel = document.getElementById('modalGameSelect');
      if (!sel) return;
      document.querySelectorAll('#modalGamePick .game-pick-card').forEach(function (c) { c.classList.toggle('selected', c.dataset.game === sel.value); });
    }

    // ===== 💾 SETTINGS MEMORY =====
    // ① AUTO per game: creating a room stores the whole form under that game —
    //    picking that game card again restores exactly what you last played.
    // ② NAMED configs: 💾 Save (top-left) snapshots the CURRENT game's setup
    //    under a name you choose; 📂 Load lists them to reload anytime.
    const LAST_GAME_CFG_KEY = 'sakugame_last_games_v2';
    const NAMED_CFG_KEY = 'sakugame_configs_v1';
    let cfgSession = {}; // live edits per game while the form is open (memory only)
    // ⏱ Durées : 0 = sans limite de temps (bouton sous le curseur).
    const SAKU_NO_LIMIT_MS = 1e12;
    function sakuSecs(v, min, max, dflt) { return v === 0 || v === '0' ? 0 : clampN(v, min, max, dflt); }
    function sakuSecOf(el) { return el.dataset.off ? 0 : Number(el.value); }
    function sakuSecPaint(id, v) { // id = curseur ; la valeur et le bouton sont à côté
      const el = document.getElementById(id), off = v === 0; if (!el) return; if (off) el.dataset.off = '1'; else { delete el.dataset.off; el.value = v; }
      el.disabled = off; const out = document.getElementById(id.replace('Slider', 'Value')), b = el.parentNode.querySelector('.no-limit'); if (out) out.textContent = off ? '∞' : v + 's'; if (b) b.setAttribute('aria-pressed', off);
    }
    function sakuNoLimit(b) { const el = b.parentNode.querySelector('input[type=range]'); if (el.dataset.off) delete el.dataset.off; else el.dataset.off = '1'; sakuSecPaint(el.id, sakuSecOf(el)); el.oninput(); }
    function clampN(v, min, max, dflt) {
      const n = parseInt(v, 10);
      if (isNaN(n)) return dflt;
      return Math.min(max, Math.max(min, n));
    }
    function collectRoomConfig() {
      return {
        game: (document.getElementById('gameSelect') || {}).value || hostGame || 'guesswho',
        visibility: roomVisibility || 'private', source: hostSource || 'generic',
        maxPlayers: hostMaxPlayers, ucMw: !!ucMrWhite, ucCount: ucUndercovers, hcMode: hostHcMode, hcHideRank: !!hostHcHideRank,
        charCount: clampN(document.getElementById('hostCharCountSlider').value, 12, 80, 24),
        mix: clampN(document.getElementById('hostMixSlider').value, 0, 80, 12),
        pool: hostPool,
        raceLives: hostRaceLives, raceQuestions: hostRaceQuestions,
        bgMode: hostBgMode, bgRounds: hostBgRounds, bgStageSec: hostBgStageSec, bgDiff: sakuDiffSetSan(hostBgDiff), bgGroup: hostBgGroup ? 1 : 0,
        snStageSec: hostSnStageSec, snRounds: hostSnRounds, snDiff: sakuDiffSetSan(hostSnDiff), snGroup: hostSnGroup ? 1 : 0, // 📸 Snapshot! options
        wbLives: hostWbLives, wbSeconds: hostWbSeconds, // 💣 Wordbomb
        niRounds: hostNiRounds, niSeconds: hostNiSeconds, niTypes: hostNiTypes, // 🎯 Niche!
        biSize: hostBiSize, biSeconds: hostBiSeconds, // 🔢 Bingo
        ...hostCo // 🎨 Color Guess
      };
    }
    // Restore a snapshot into the whole form (clamped + guarded)
    function applyRoomConfig(cfg) {
      if (!cfg || typeof cfg !== 'object') return;
      const GAMES = ['guesswho', 'battle', 'race', 'blur', 'undercover', 'hotcold', 'codenames', 'snapshot', 'wordbomb', 'niche', 'bingo', 'color'];
      if (['guesswho', 'battle', 'race', 'blur', 'undercover', 'hotcold', 'codenames', 'snapshot', 'wordbomb', 'niche', 'bingo', 'color'].indexOf(cfg.game) >= 0) { hostGame = cfg.game; document.getElementById('gameSelect').value = cfg.game; }
      // 🔒 visibility radios
      let vis = sakuVis(cfg.visibility); if (vis === 'friends' && !currentAccount) vis = 'private';
      roomVisibility = vis;
      document.querySelectorAll('#hostRoomScreen input[name="visibility"]').forEach(function (inp) {
        inp.checked = inp.value === vis;
        const lab = inp.closest('.radio-option');
        if (lab) lab.classList.toggle('selected', inp.value === vis);
      });
      // 👥 player counts
      hostMaxPlayers = clampN(cfg.maxPlayers || cfg.multiMax || cfg.ucMax || cfg.hcMax, 2, 12, 8); // b115: one knob now — legacy presets still load
      document.getElementById('hostMaxPlayersSlider').value = hostMaxPlayers; updateMaxPlayers();
      if (cfg.hcMode) setHostHcMode(cfg.hcMode === 'individual' ? 'individual' : 'shared');
      setHostHcRank(!!cfg.hcHideRank);
      ucUndercovers = clampN(cfg.ucCount, 1, 4, 1);
      document.getElementById('hostUcUndercoversSlider').value = ucUndercovers; updateUcUndercovers();
      // 🃏 pool + Detective board
      if (['generic', 'favorites', 'mix', 'watched'].indexOf(cfg.source) >= 0) selectHostSource(cfg.source);
      document.getElementById('hostCharCountSlider').value = clampN(cfg.charCount, 12, 80, 24); updateHostCharCount();
      document.getElementById('hostMixSlider').value = clampN(cfg.mix, 0, parseInt(document.getElementById('hostMixSlider').max) || 80, 12); updateHostMix();
      if (cfg.pool) selectHostPool(cfg.pool === 'watched' ? 'watched' : 'random');
      // ⚡ race
      hostRaceLives = clampN(cfg.raceLives, 1, 5, RACE_DEFAULT_LIVES);
      document.getElementById('hostRaceLivesSlider').value = hostRaceLives; updateRaceLivesSlider();
      hostRaceQuestions = clampN(cfg.raceQuestions, 1, 15, RACE_DEFAULT_QUESTIONS);
      document.getElementById('hostRaceQuestionsSlider').value = hostRaceQuestions; updateRaceQuestionsSlider();
      // 🌫️ blur
      hostBgRounds = clampN(cfg.bgRounds, 5, 80, BLUR_ROUNDS_DEFAULT);
      document.getElementById('hostBgRoundsSlider').value = hostBgRounds; updateBgRoundsSlider();
      hostBgStageSec = sakuSecs(cfg.bgStageSec, 5, 30, BLUR_STAGE_SEC);
      sakuSecPaint('hostBgStageSecSlider', hostBgStageSec);
      selectHostBgMode(cfg.bgMode === 'covers' ? 'covers' : 'characters');
      // 🔢 bingo
      biSetSize('host', cfg.biSize); hostBiSeconds = sakuSecs(cfg.biSeconds, 15, 60, 30); sakuSecPaint('hostBiSecondsSlider', hostBiSeconds);
      // 🎨 color
      hostCo = coSan(cfg); coPaint('host', hostCo);
      // 🎯 niche
      hostNiRounds = clampN(cfg.niRounds, 3, 15, 8); document.getElementById('hostNiRoundsSlider').value = hostNiRounds;
      hostNiSeconds = sakuSecs(cfg.niSeconds, 15, 60, 25); sakuSecPaint('hostNiSecondsSlider', hostNiSeconds);
      niSetTypes('host', cfg.niTypes); updateNiSliders();
      // 💣 wordbomb
      hostWbLives = clampN(cfg.wbLives, 1, 5, 3); document.getElementById('hostWbLivesSlider').value = hostWbLives;
      hostWbSeconds = sakuSecs(cfg.wbSeconds, 6, 20, 12); sakuSecPaint('hostWbSecondsSlider', hostWbSeconds); updateWbSliders();
      // 📸 snapshot
      hostSnStageSec = sakuSecs(cfg.snStageSec, 8, 8, 8); sakuSecPaint('hostSnStageSecSlider', hostSnStageSec);
      hostSnRounds = clampN(cfg.snRounds, 4, 20, 10);
      document.getElementById('hostSnRoundsSlider').value = hostSnRounds; updateSnRoundsSlider();
      selectBgDiff(cfg.bgDiff); selectSnDiff(cfg.snDiff); selectSnGroup(cfg.snGroup); selectBgGroup(cfg.bgGroup); // 🎚️ bands · 🧩 family
      // 🕵️ undercover
      selectUcMrWhite(!!cfg.ucMw);
    }
    // map { game → last played snapshot }  (+ one-time migration of the old global default)
    function loadLastMap() {
      let map = null;
      try { map = JSON.parse(localStorage.getItem(LAST_GAME_CFG_KEY) || 'null'); } catch (e) {}
      if (!map || typeof map !== 'object') {
        map = {};
        try {
          const old = JSON.parse(localStorage.getItem('sakugame_room_cfg_v1') || 'null');
          if (old && old.game) {
            map[old.game] = old;
            try { localStorage.setItem(LAST_GAME_CFG_KEY, JSON.stringify(map)); } catch (e) {}
            try { localStorage.removeItem('sakugame_room_cfg_v1'); } catch (e) {}
          }
        } catch (e) {}
      }
      return map;
    }
    function rememberLastFor(game) {
      try {
        const map = loadLastMap();
        map[game] = collectRoomConfig();
        localStorage.setItem(LAST_GAME_CFG_KEY, JSON.stringify(map));
      } catch (e) {}
    }

    // ===== 🗂️ NAMED CONFIGS (Save / Load buttons, top-left of create room) =====
    let cfgSaveContext = 'form'; // 'form' = create screen · 'room' = lobby ⚙️ settings
    let cfgLoadContext = 'form';
    function loadNamedCfgs() {
      try { const l = JSON.parse(localStorage.getItem(NAMED_CFG_KEY) || '[]'); return Array.isArray(l) ? l : []; } catch (e) { return []; }
    }
    function storeNamedCfgs(l) { try { localStorage.setItem(NAMED_CFG_KEY, JSON.stringify(l)); } catch (e) {} }
    function openConfigSave(context) {
      cfgSaveContext = context === 'room' && isHost && currentRoom ? 'room' : 'form';
      const g = cfgSaveContext === 'room' ? (currentRoom.game || 'guesswho') : ((document.getElementById('gameSelect') || {}).value || 'guesswho');
      const inp = document.getElementById('cfgNameInput');
      if (inp) inp.value = (GAME_LABELS[g] || g) + ' config';
      document.getElementById('configSaveModal').classList.add('show');
      setTimeout(function () { try { inp.focus(); inp.select(); } catch (e) {} }, 60);
    }
    function closeConfigSave() { document.getElementById('configSaveModal').classList.remove('show'); }
    function confirmConfigSave() {
      const fromRoom = cfgSaveContext === 'room' && isHost && currentRoom;
      const g = fromRoom ? (currentRoom.game || 'guesswho') : ((document.getElementById('gameSelect') || {}).value || 'guesswho');
      const snap = fromRoom ? collectModalConfig() : collectRoomConfig();
      const inp = document.getElementById('cfgNameInput');
      const name = ((inp && inp.value) || '').trim().slice(0, 30) || ((GAME_LABELS[g] || g) + ' config');
      const list = loadNamedCfgs();
      list.unshift({ id: Date.now(), name: name, game: g, snapshot: snap, createdAt: Date.now() });
      storeNamedCfgs(list);
      closeConfigSave();
      showNotification('Config saved!');
    }
    function openConfigLoad(context) {
      cfgLoadContext = context === 'room' && isHost && currentRoom ? 'room' : 'form';
      renderCfgLoadList();
      document.getElementById('configLoadModal').classList.add('show');
    }
    function closeConfigLoad() { document.getElementById('configLoadModal').classList.remove('show'); }
    function renderCfgLoadList() {
      const box = document.getElementById('cfgLoadList');
      if (!box) return;
      const list = loadNamedCfgs();
      if (!list.length) {
        box.innerHTML = '<p style="color: var(--muted); text-align: center;">No saved configs yet — press Save to keep your setup!</p>';
        return;
      }
      box.innerHTML = list.map(function (c) {
        const gl = GAME_LABELS[c.game] || c.game || '?';
        return '<div class="cfg-row">' +
          '<div class="cfg-name">' + escapeHtml(String(c.name)) + '<small>' + escapeHtml(gl) + '</small></div>' +
          '<button class="secondary small" onclick="onCfgRowLoadClick(' + c.id + ')">Load</button>' +
          '<button class="danger small" aria-label="Delete" title="Delete" onclick="deleteNamedCfg(' + c.id + ')"><svg class="ic"><use href="#i-trash"/></svg></button>' +
          '</div>';
      }).join('');
    }
    function onCfgRowLoadClick(id) {
      if (cfgLoadContext === 'room') loadNamedCfgToRoom(id); else loadNamedCfg(id);
    }
    function loadNamedCfg(id) {
      const c = loadNamedCfgs().find(function (x) { return x.id === id; });
      if (!c || !c.snapshot) { showNotification('Could not load this config.'); return; }
      try {
        applyRoomConfig(c.snapshot);
        // make it the session truth too, so onGameSelectChange() won't overwrite it
        cfgSession[(document.getElementById('gameSelect') || {}).value] = c.snapshot;
        onGameSelectChange();
        closeConfigLoad();
        showNotification('Config loaded!');
      } catch (e) { showNotification('Could not load this config.'); }
    }
    // 🏠 Room context: snapshot = the room's LIVE settings (same field names as the form)
    function collectModalConfig() {
      const g = (currentRoom || {}).game || 'guesswho';
      const s = (currentRoom || {}).settings || {};
      const maxP = clampN((currentRoom || {}).maxPlayers, 2, 12, 8);
      return {
        game: g, visibility: sakuVis((currentRoom || {}).visibility),
        source: currentSource() || 'generic',
        maxPlayers: maxP, ucMw: !!s.mrWhite, ucCount: clampN(s.ucCount, 1, 4, 1),
        charCount: clampN(s.characterCount, 12, 80, 24),
        mix: clampN(s.mixCount, 0, 80, Math.floor(clampN(s.characterCount, 12, 80, 24) / 2)),
        pool: currentPoolMode(), hcHideRank: !!s.hcHideRank,
        raceLives: clampN(s.raceLives, 1, 5, RACE_DEFAULT_LIVES),
        raceQuestions: clampN(s.raceQuestions, 1, 15, RACE_DEFAULT_QUESTIONS),
        bgMode: s.bgMode === 'covers' ? 'covers' : 'characters',
        bgRounds: clampN(s.bgRounds, 5, 80, BLUR_ROUNDS_DEFAULT),
        bgStageSec: sakuSecs(s.bgStageSec, 5, 30, BLUR_STAGE_SEC), bgDiff: sakuDiffSetSan(s.bgDiff), bgGroup: s.bgGroup ? 1 : 0,
        snStageSec: sakuSecs(s.snStageSec, 8, 8, 8), snRounds: clampN(s.snRounds, 4, 20, 10), snDiff: sakuDiffSetSan(s.snDiff), snGroup: s.snGroup ? 1 : 0,
        wbLives: clampN(s.wbLives, 1, 5, 3), wbSeconds: sakuSecs(s.wbSeconds, 6, 20, 12),
        niRounds: clampN(s.niRounds, 3, 15, 8), niSeconds: sakuSecs(s.niSeconds, 15, 60, 25), niTypes: niTypesSan(s.niTypes),
        biSize: clampN(s.biSize, 3, 6, 5), biSeconds: sakuSecs(s.biSeconds, 15, 60, 30),
        ...coSan(s)
      };
    }
    // …and loading writes the saved settings straight into the current room
    async function loadNamedCfgToRoom(id) {
      const c = loadNamedCfgs().find(function (x) { return x.id === id; });
      if (!c || !c.snapshot) { showNotification('Could not load this config.'); return; }
      const g = (currentRoom || {}).game || 'guesswho';
      if (c.game && c.game !== g) { showNotification('That config is for another game — switch games first!'); return; }
      closeConfigLoad();
      await applyConfigToRoom(c.snapshot);
    }
    async function applyConfigToRoom(cfg) {
      if (!isHost || !currentRoom || !roomCode) { showNotification('Could not load this config.'); return; }
      const g = currentRoom.game || 'guesswho';
      const playerCount = Object.keys(currentRoom.players || {}).length;
      const updates = { visibility: SAKU_TEST_ONLY.includes(currentRoom.game) || (sakuVis(cfg.visibility) === 'friends' && !currentAccount) ? 'private' : sakuVis(cfg.visibility) };
      if (g === 'undercover') {
        updates.maxPlayers = Math.min(12, Math.max(Math.max(3, playerCount), clampN(cfg.maxPlayers || cfg.ucMax, 3, 12, 8)));
        updates['settings/mrWhite'] = !!cfg.ucMw;
        updates['settings/ucCount'] = clampN(cfg.ucCount, 1, 4, 1); // 🕵️ re-clamped against the final headcount when the words are dealt
      } else {
        if (g === 'hotcold' || g === 'blur') {
          if (cfg.pool) updates['settings/pool'] = cfg.pool === 'watched' ? 'watched' : 'random';
        } else if (['generic', 'favorites', 'mix', 'watched'].indexOf(cfg.source) >= 0) updates['settings/source'] = cfg.source;
        if (g === 'guesswho' || g === 'battle' || g === 'race') {
          updates['settings/characterCount'] = clampN(cfg.charCount, 12, 80, 24);
          updates['settings/mixCount'] = clampN(cfg.mix, 0, 80, Math.floor(clampN(cfg.charCount, 12, 80, 24) / 2));
        }
        if (g !== 'guesswho') updates.maxPlayers = Math.min(12, Math.max(Math.max(sakuSeatFloor(g), playerCount), clampN(cfg.maxPlayers || cfg.multiMax || cfg.ucMax || cfg.hcMax, sakuSeatFloor(g), 12, 8)));
        if (g === 'hotcold' && cfg.hcMode) updates['settings/hcMode'] = cfg.hcMode === 'individual' ? 'individual' : 'shared'; // legacy presets keep the room's current mode
        if (g === 'hotcold' && cfg.hcHideRank != null) updates['settings/hcHideRank'] = !!cfg.hcHideRank;
        if (g === 'race') {
          updates['settings/raceLives'] = clampN(cfg.raceLives, 1, 5, RACE_DEFAULT_LIVES);
          updates['settings/raceQuestions'] = clampN(cfg.raceQuestions, 1, 15, RACE_DEFAULT_QUESTIONS);
        }
        if (g === 'blur') {
          updates['settings/bgRounds'] = clampN(cfg.bgRounds, 5, 80, BLUR_ROUNDS_DEFAULT);
          updates['settings/bgStageSec'] = sakuSecs(cfg.bgStageSec, 5, 30, BLUR_STAGE_SEC);
          updates['settings/bgMode'] = cfg.bgMode === 'covers' ? 'covers' : 'characters';
        }
        if (g === 'blur') { updates['settings/bgDiff'] = sakuDiffSetSan(cfg.bgDiff); updates['settings/bgGroup'] = cfg.bgGroup ? 1 : 0; }
        if (g === 'bingo') { updates['settings/biSize'] = clampN(cfg.biSize, 3, 6, 5); updates['settings/biSeconds'] = sakuSecs(cfg.biSeconds, 15, 60, 30); } // 🔢
        if (g === 'color') { const c = coSan(cfg); Object.keys(c).forEach(k => { updates['settings/' + k] = c[k]; }); } // 🎨
        if (g === 'niche') { updates['settings/niRounds'] = clampN(cfg.niRounds, 3, 15, 8); updates['settings/niSeconds'] = sakuSecs(cfg.niSeconds, 15, 60, 25); updates['settings/niTypes'] = niTypesSan(cfg.niTypes); } // 🎯
        if (g === 'wordbomb') { updates['settings/wbLives'] = clampN(cfg.wbLives, 1, 5, 3); updates['settings/wbSeconds'] = sakuSecs(cfg.wbSeconds, 6, 20, 12); } // 💣
        if (g === 'snapshot') { updates['settings/snStageSec'] = sakuSecs(cfg.snStageSec, 8, 8, 8); updates['settings/snRounds'] = clampN(cfg.snRounds, 4, 20, 10); updates['settings/snDiff'] = sakuDiffSetSan(cfg.snDiff); updates['settings/snGroup'] = cfg.snGroup ? 1 : 0; } // 📸
      }
      try {
        await database.ref('rooms/' + roomCode).update(updates);
        touchActivity();
        // 🪞 local echo → the modal refreshes instantly (listener confirms after)
        Object.keys(updates).forEach(function (k) {
          if (k === 'visibility') currentRoom.visibility = updates[k];
          else if (k === 'maxPlayers') currentRoom.maxPlayers = updates[k];
          else if (k.indexOf('settings/') === 0) { currentRoom.settings = currentRoom.settings || {}; currentRoom.settings[k.slice(9)] = updates[k]; }
        });
        try { openRoomSettings(); } catch (e) {}
        showNotification('Config loaded!');
      } catch (e) { showNotification('Could not load this config.'); }
    }
    function deleteNamedCfg(id) {
      storeNamedCfgs(loadNamedCfgs().filter(function (x) { return x.id !== id; }));
      renderCfgLoadList();
    }

    function onGameSelectChange() {
      hostGame = document.getElementById('gameSelect').value || 'guesswho';
      // 💾 auto-restore this game's last played (or in-session) settings
      try {
        let snap = cfgSession[hostGame];
        if (!snap) { const m = loadLastMap(); snap = m[hostGame] || null; }
        if (snap) applyRoomConfig(snap);
      } catch (e) {}
      // 🎮 highlight the matching mini card
      document.querySelectorAll('#hostGamePick .game-pick-card').forEach(function (c) { c.classList.toggle('selected', c.dataset.game === hostGame); });
      const isUc = hostGame === 'undercover';
      const isMulti = hostGame === 'battle' || hostGame === 'race' || hostGame === 'blur' || hostGame === 'codenames' || hostGame === 'snapshot' || hostGame === 'wordbomb' || hostGame === 'niche' || hostGame === 'bingo' || hostGame === 'color';
      const isBi = hostGame === 'bingo', isCo = hostGame === 'color', isNi = hostGame === 'niche', isWb = hostGame === 'wordbomb';
      const isBlur = hostGame === 'blur';
      const isSnap = hostGame === 'snapshot';
      const isCn = hostGame === 'codenames';
      // 🏠 Room tab: only ONE player-count control matches the game
      const hgh = document.getElementById('hostGwPlayersHint'); if (hgh) hgh.style.display = 'none'; // element removed (b124 two-section cleanup)
      const hpB = document.getElementById('hostMaxPlayersBlock');
      hpB.style.display = hostGame === 'guesswho' ? 'none' : 'block'; // b115: the SAME slider for every game
      document.getElementById('hostMaxPlayersSlider').min = sakuSeatFloor(hostGame);
      document.querySelectorAll('#hostHcSettings').forEach(el => { el.style.display = hostGame === 'hotcold' ? 'block' : 'none'; });
      // ⚙️ Game tab: pool for all but Undercover; Detective board settings for
      // guesswho/battle/race (Blur & Hot & Cold draw from the FULL pool — no count)
      document.getElementById('hostPoolGroup').style.display = (isUc || isSnap || isWb || isNi || isBi || isCo) ? 'none' : 'block'; // b110: snapshot has no character pool
      // 👀🎲 HC/Blur get the simplified Random/Watched pair; Detective games keep Generic/Favorites/Mix
      const watchUi = isBlur || hostGame === 'hotcold';
      document.getElementById('hostPoolSrcGwGroup').style.display = watchUi ? 'none' : 'block';
      document.getElementById('hostPoolSrcWatchGroup').style.display = watchUi ? 'block' : 'none';
      document.getElementById('hostGwSettings').style.display = (isUc || isBlur || isSnap || isWb || isNi || isBi || isCo || hostGame === 'hotcold' || isCn) ? 'none' : 'block'; // CN board is always a 4×6 = 24
      document.getElementById('hostUcSettings').style.display = isUc ? 'block' : 'none';
      document.getElementById('hostMultiSettings').style.display = isMulti ? 'block' : 'none';
      // ❤️/❓ sliders are Race-only, 🌫️ options are Blur-only
      document.querySelectorAll('.race-only-settings').forEach(el => { el.style.display = hostGame === 'race' ? 'block' : 'none'; });
      document.querySelectorAll('.blur-only-settings').forEach(el => { el.style.display = isBlur ? 'block' : 'none'; });
      document.querySelectorAll('.snap-only-settings').forEach(el => { el.style.display = isSnap ? 'block' : 'none'; });
      document.querySelectorAll('.bi-only-settings').forEach(el => { el.style.display = isBi ? 'block' : 'none'; });
      document.querySelectorAll('.co-only-settings').forEach(el => { el.style.display = isCo ? 'block' : 'none'; }); if (isCo) coPaint('host', hostCo);
      document.querySelectorAll('.ni-only-settings').forEach(el => { el.style.display = isNi ? 'block' : 'none'; });
      document.querySelectorAll('.wb-only-settings').forEach(el => { el.style.display = isWb ? 'block' : 'none'; });
      if (isMulti) {
        // b125: per-game title headers deleted — nothing to rename anymore
        const hmd = document.getElementById('hostMultiDesc'); if (hmd) hmd.textContent = ''; // descriptions removed (b124)
      }
      try { syncGamePickBtn(); } catch (e) {} // keep the 📱 picker button synced with the selection
      try { sakuGameCardInto(document.getElementById('hostGameCard'), hostGame); } catch (e) {}
    }
    // 📱 compact game picker (phone): a small button opens a window listing all games
    const GAME_PICK_ORDER = ['guesswho', 'battle', 'race', 'blur', 'undercover', 'hotcold', 'codenames', 'snapshot', 'wordbomb', 'niche', 'bingo', 'color'];
    const GAME_PLAYERS_TXT = { guesswho: '2 players', battle: '3-12 players', race: '3-12 players', blur: '1-12 players', undercover: '3-12 players', hotcold: '2-12 players', codenames: '4-12 players', snapshot: '1-12 players', wordbomb: '1-12 players', niche: '1-12 players', bingo: '1-12 players', color: '1-12 players' };
    let gamePickCtx = 'host'; // 'host' = create-room button · 'modal' = lobby ⚙️ settings bar
    function openGamePickModal(mode) {
      gamePickCtx = (mode === 'modal') ? 'modal' : 'host';
      const list = document.getElementById('gamePickList');
      if (!list) return;
      const cur = gamePickCtx === 'modal'
        ? ((currentRoom && currentRoom.game) || (document.getElementById('modalGameSelect') || {}).value || 'guesswho')
        : ((document.getElementById('gameSelect') || {}).value || 'guesswho');
      list.innerHTML = '';
      GAME_PICK_ORDER.forEach(function (g) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'game-pick-card' + (g === cur ? ' selected' : ''); b.dataset.game=g;
        b.innerHTML = '<div class="game-pick-img"><svg class="ic"><use href="#i-game-' + g + '"/></svg></div><div class="game-pick-content"><h4>' + (GAME_LABELS[g] || g) + '</h4><small>' + GAME_PLAYERS_TXT[g] + '</small></div>'; 
        const gph = b.querySelector('.gp-howto');
        if (gph) gph.onclick = function (e) { e.stopPropagation(); openHowTo(g); };
        b.onclick = function () {
          const ctx=gamePickCtx;closeGamePickModal();if(ctx==='modal')modalCardGame(g);else selectHostGame(g);
        };
        list.appendChild(b);
      });
      document.getElementById('gamePickModal').classList.add('show');
    }
    function closeGamePickModal() { const m = document.getElementById('gamePickModal'); if (m) m.classList.remove('show'); }
    function syncGamePickBtn() { // keep BOTH compact picker buttons (create-room + lobby settings) in sync
      const hl = document.getElementById('gamePickOpenLabel');
      if (hl) {
        const g = (document.getElementById('gameSelect') || {}).value || 'guesswho';
        hl.innerHTML = '<svg class="ic"><use href="#i-' + (GAME_ICONS[g] || 'gamepad') + '"/></svg> ' + (GAME_LABELS[g] || g) + ' <small>' + GAME_PLAYERS_TXT[g] + '</small>';
      }
      const ml = document.getElementById('modalGamePickOpenLabel');
      if (ml) {
        const gm = (currentRoom && currentRoom.game) || (document.getElementById('modalGameSelect') || {}).value || 'guesswho';
        ml.innerHTML = '<svg class="ic"><use href="#i-' + (GAME_ICONS[gm] || 'gamepad') + '"/></svg> ' + (GAME_LABELS[gm] || gm) + ' <small>' + GAME_PLAYERS_TXT[gm] + '</small>';
      }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncGamePickBtn); else syncGamePickBtn();
    function updateMaxPlayers() { // 👥 b115: one slider — value is clamped per game at room-creation time
      hostMaxPlayers = clampN(parseInt(document.getElementById('hostMaxPlayersSlider').value, 10), 2, 12, 8);
      document.getElementById('hostMaxPlayersValue').textContent = hostMaxPlayers;
    }
    // 🕵️ how many Undercovers the host wants (create-room screen) — 1-4, the
    // engine re-clamps it against the final headcount when the game starts
    function updateUcUndercovers() {
      ucUndercovers = clampN(parseInt(document.getElementById('hostUcUndercoversSlider').value, 10), 1, 4, 1);
      document.getElementById('hostUcUndercoversValue').textContent = ucUndercovers;
    }
    // 👥 b115: one shared seat count for every game (lobby ⚙️, 🏠 Room tab) —
    // the floor is the game's minimum, or who's already seated if that's higher
    async function changeRoomMaxPlayers() {
      const slider = document.getElementById('modalMaxPlayersSlider');
      if (!slider || !currentRoom) return;
      const playerCount = Object.keys((currentRoom || {}).players || {}).length;
      const mpMin = Math.max(sakuSeatFloor((currentRoom || {}).game), playerCount);
      if (parseInt(slider.value, 10) < mpMin) slider.value = mpMin; // can't go below who's already in (or the game's floor)
      document.getElementById('modalMaxPlayersValue').textContent = slider.value;
      if (isHost) { await database.ref('rooms/' + roomCode + '/maxPlayers').set(parseInt(slider.value, 10)); touchActivity(); }
    }
    function updateRaceLivesSlider() {
      hostRaceLives = parseInt(document.getElementById('hostRaceLivesSlider').value);
      document.getElementById('hostRaceLivesValue').textContent = hostRaceLives;
    }
    function updateRaceQuestionsSlider() {
      hostRaceQuestions = parseInt(document.getElementById('hostRaceQuestionsSlider').value);
      document.getElementById('hostRaceQuestionsValue').textContent = hostRaceQuestions;
    }
    function updateBgRoundsSlider() {
      hostBgRounds = parseInt(document.getElementById('hostBgRoundsSlider').value);
      document.getElementById('hostBgRoundsValue').textContent = hostBgRounds;
    }
    // 🔢 Bingo : taille de grille et temps par tour
    function biSetSize(where, v) { const n = clampN(v, 3, 6, 5); document.querySelectorAll('#' + where + 'BiSizes [data-n]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.n) === n)); if (where === 'host') hostBiSize = n; }
    async function biPickSize(where, n) {
      biSetSize(where, n);
      if (where !== 'host' && isHost && currentRoom && currentRoom.game === 'bingo') { await database.ref('rooms/' + roomCode + '/settings/biSize').set(n); touchActivity(); }
    }
    function updateBiSliders() { hostBiSeconds = sakuSecs(sakuSecOf(document.getElementById('hostBiSecondsSlider')), 15, 60, 30); sakuSecPaint('hostBiSecondsSlider', hostBiSeconds); }
    async function updateModalBi() {
      const s = sakuSecs(sakuSecOf(document.getElementById('modalBiSecondsSlider')), 15, 60, 30); sakuSecPaint('modalBiSecondsSlider', s);
      if (isHost && currentRoom && currentRoom.game === 'bingo') { await database.ref('rooms/' + roomCode + '/settings/biSeconds').set(s); touchActivity(); }
    }
    // 🎨 Color Guess : réglages (mêmes contrôles à la création et dans le salon)
    function coSan(s) { s = s || {}; const t = Number(s.coTeams); return { coRounds: clampN(s.coRounds, 3, 15, 8), coSeconds: sakuSecs(s.coSeconds, 10, 60, 20), coMode: s.coMode === 'hearts' ? 'hearts' : 'points', coLives: clampN(s.coLives, 1, 5, 3), coTeams: [2, 3, 4].includes(t) ? t : 0 }; }
    function coPaint(w, c) {
      sakuSecPaint(w + 'CoSecondsSlider', c.coSeconds); [['Rounds', ''], ['Lives', '']].forEach(([k, u]) => { document.getElementById(w + 'Co' + k + 'Slider').value = c['co' + k]; document.getElementById(w + 'Co' + k + 'Value').textContent = c['co' + k] + u; });
      document.querySelectorAll('#' + w + 'CoMode [data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === c.coMode)); document.querySelectorAll('#' + w + 'CoTeams [data-v]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.v) === c.coTeams));
      document.getElementById(w + 'CoRoundsRow').style.display = c.coMode === 'hearts' ? 'none' : ''; document.getElementById(w + 'CoLivesRow').style.display = c.coMode === 'hearts' ? '' : 'none';
    }
    async function coSet(w, k, v) {
      const c = coSan({ ...(w === 'host' ? hostCo : (currentRoom || {}).settings), [k]: v }); coPaint(w, c);
      if (w === 'host') { hostCo = c; return; }
      if (isHost && currentRoom && currentRoom.game === 'color') { await database.ref('rooms/' + roomCode + '/settings').update(c); touchActivity(); }
    }
    // 🎯 Niche! : types de catégories choisis (au moins un)
    const NI_TYPES = ['series', 'anime', 'look', 'mix', 'special'];
    function niTypesSan(v) { const l = String(v == null ? '' : v).split(',').filter(t => NI_TYPES.includes(t)); return (l.length ? l : NI_TYPES).join(','); }
    function niSetTypes(where, v) { const on = niTypesSan(v).split(','); document.querySelectorAll('#' + where + 'NiTypes [data-t]').forEach(b => b.setAttribute('aria-pressed', on.includes(b.dataset.t))); if (where === 'host') hostNiTypes = on.join(','); }
    async function niToggleType(where, t) {
      const cur = where === 'host' ? hostNiTypes.split(',') : niTypesSan(((currentRoom || {}).settings || {}).niTypes).split(',');
      const next = NI_TYPES.filter(x => x === t ? !cur.includes(x) : cur.includes(x)); if (!next.length) { showNotification('Keep at least one type of category.'); return; }
      niSetTypes(where, next.join(','));
      if (where !== 'host' && isHost && currentRoom && currentRoom.game === 'niche') { await database.ref('rooms/' + roomCode + '/settings/niTypes').set(next.join(',')); touchActivity(); }
    }
    function updateNiSliders() {
      hostNiRounds = clampN(document.getElementById('hostNiRoundsSlider').value, 3, 15, 8); hostNiSeconds = sakuSecs(sakuSecOf(document.getElementById('hostNiSecondsSlider')), 15, 60, 25);
      document.getElementById('hostNiRoundsValue').textContent = hostNiRounds; sakuSecPaint('hostNiSecondsSlider', hostNiSeconds);
    }
    async function updateModalNi() {
      const v = clampN(document.getElementById('modalNiRoundsSlider').value, 3, 15, 8), s = sakuSecs(sakuSecOf(document.getElementById('modalNiSecondsSlider')), 15, 60, 25);
      document.getElementById('modalNiRoundsValue').textContent = v; sakuSecPaint('modalNiSecondsSlider', s);
      if (isHost && currentRoom && currentRoom.game === 'niche') { await database.ref('rooms/' + roomCode + '/settings').update({ niRounds: v, niSeconds: s }); touchActivity(); }
    }
    function updateWbSliders() { // 💣 création du salon
      hostWbLives = clampN(document.getElementById('hostWbLivesSlider').value, 1, 5, 3); hostWbSeconds = sakuSecs(sakuSecOf(document.getElementById('hostWbSecondsSlider')), 6, 20, 12);
      document.getElementById('hostWbLivesValue').textContent = hostWbLives; sakuSecPaint('hostWbSecondsSlider', hostWbSeconds);
    }
    async function updateModalWb() { // 💣 réglages du salon
      const v = clampN(document.getElementById('modalWbLivesSlider').value, 1, 5, 3), s = sakuSecs(sakuSecOf(document.getElementById('modalWbSecondsSlider')), 6, 20, 12);
      document.getElementById('modalWbLivesValue').textContent = v; sakuSecPaint('modalWbSecondsSlider', s);
      if (isHost && currentRoom && currentRoom.game === 'wordbomb') { await database.ref('rooms/' + roomCode + '/settings').update({ wbLives: v, wbSeconds: s }); touchActivity(); }
    }
    function updateSnRoundsSlider() {
      hostSnRounds = parseInt(document.getElementById('hostSnRoundsSlider').value);
      document.getElementById('hostSnRoundsValue').textContent = hostSnRounds;
    }
    function selectBgDiff(d) { hostBgDiff = sakuDiffSetSan(d); paintDiffChecks('hostBg', hostBgDiff); }   // 🎚️ create-room checkboxes
    function selectSnDiff(d) { hostSnDiff = sakuDiffSetSan(d); paintDiffChecks('hostSn', hostSnDiff); }
    // 🧩 Blur 🎬 covers grouping radios (b116) — same painter as Snapshot!'
    function selectBgGroup(v) { hostBgGroup = v ? 1 : 0; paintSnGroup('hostBgGroup', hostBgGroup); }
    async function changeBgGroup(v) {
      v = v ? 1 : 0; paintSnGroup('modalBgGroup', v);
      if (isHost && currentRoom && currentRoom.game === 'blur') { await database.ref('rooms/' + roomCode + '/settings/bgGroup').set(v); touchActivity(); }
    }
    // 🧩 Snapshot! family grouping radios (b110)
    function paintSnGroup(pref, on) {
      const off = document.getElementById(pref + 'Off'), one = document.getElementById(pref + 'On');
      if (off) off.classList.toggle('selected', !on);
      if (one) one.classList.toggle('selected', !!on);
    }
    async function changeSnGroup(v) {
      v = v ? 1 : 0; paintSnGroup('modalSnGroup', v);
      if (isHost && currentRoom && currentRoom.game === 'snapshot') { await database.ref('rooms/' + roomCode + '/settings/snGroup').set(v); touchActivity(); }
    }
    function selectSnGroup(v) { hostSnGroup = v ? 1 : 0; paintSnGroup('hostSnGroup', hostSnGroup); }
    function updateBgStageSecSlider() {
      hostBgStageSec = sakuSecOf(document.getElementById('hostBgStageSecSlider')); sakuSecPaint('hostBgStageSecSlider', hostBgStageSec);
    }
    function selectHostBgMode(mode) {
      hostBgMode = mode === 'covers' ? 'covers' : 'characters';
      document.getElementById('hostBgModeChars').classList.toggle('selected', hostBgMode === 'characters');
      document.getElementById('hostBgModeCovers').classList.toggle('selected', hostBgMode === 'covers');
      document.documentElement.classList.toggle('host-bg-chars', hostBgMode !== 'covers'); // « Regrouper les saisons » ne concerne que les couvertures
    }
    function selectUcMrWhite(on) {
      ucMrWhite = !!on;
      document.getElementById('hostUcMwOff').classList.toggle('selected', !on);
      document.getElementById('hostUcMwOn').classList.toggle('selected', !!on);
    }

    async function createGameRoom() {
      if (sakuRoomBlocked()) return;
      const game = document.getElementById('gameSelect').value || 'guesswho';
        const isUc = game === 'undercover';
        const isMulti = game === 'battle' || game === 'race' || game === 'blur' || game === 'codenames';
        const isWatchGame = game === 'blur' || game === 'hotcold';
      if (!isUc && !isWatchGame && game !== 'snapshot' && game !== 'wordbomb' && game !== 'niche' && game !== 'bingo' && game !== 'color' && hostSource === 'favorites' && hostAccounts.length === 0) { showNotification('Favorites needs a synced AniList account (profile menu) — or switch the pool to Generic!'); return; }
      if (!isUc && !isWatchGame && game !== 'snapshot' && game !== 'wordbomb' && game !== 'niche' && game !== 'bingo' && game !== 'color' && hostSource === 'watched' && hostAccounts.length === 0) { showNotification('Watched needs a synced AniList account (profile menu) — or pick another pool!'); return; }
      if (isWatchGame && hostPool === 'watched' && hostAccounts.length === 0) { showNotification('Watched needs synced AniList accounts — friends auto-sync when they join with a linked account (or switch the pool to Random).'); }
      roomCode = generateRoomCode(); isHost = true;
      const charCount = parseInt(document.getElementById('hostCharCountSlider').value);
      try {
        const roomData = {
          host: playerId, game: game, visibility: SAKU_TEST_ONLY.includes(game) || (roomVisibility === 'friends' && !sakuSeatUid()) ? 'private' : sakuVis(roomVisibility),
          players: { [playerId]: { id: playerId, ready: false, name: playerName, isHost: true, avatar: myAvatar() || '', uid: sakuSeatUid() } },
          state: 'lobby', chat: {}, createdAt: Date.now(), lastActivity: Date.now()
        };
        if (isUc) {
          roomData.maxPlayers = Math.min(12, Math.max(3, hostMaxPlayers));
          roomData.settings = { mrWhite: ucMrWhite, ucCount: clampN(ucUndercovers, 1, 4, 1) };
        } else {
          roomData.maxPlayers = Math.min(12, Math.max(sakuSeatFloor(game), hostMaxPlayers)); // 👥 b115: one shared knob (+📸 snapshot finally gets a seat count — it never had one!)
          roomData.accounts = hostAccounts.reduce((acc, a) => { acc[a.username] = a; return acc; }, {});
          roomData.settings = { characterCount: charCount, mixCount: clampN(hostMixCount, 0, charCount, Math.floor(charCount / 2)), source: hostSource };
          if (game === 'hotcold') roomData.settings.hcMode = hostHcMode; // 🔀 shared | individual guesses
          if (game === 'hotcold') roomData.settings.hcHideRank = !!hostHcHideRank; // 📊 hide the live ranking until match end
          if (isWatchGame) roomData.settings.pool = hostPool; // 🎲 random (full pool) | watched (synced accounts' seen anime)
          if (game === 'race') { roomData.settings.raceLives = hostRaceLives; roomData.settings.raceQuestions = hostRaceQuestions; }
          if (game === 'blur') {
            roomData.settings.bgRounds = hostBgRounds;
            roomData.settings.bgStageSec = hostBgStageSec;
            roomData.settings.bgMode = hostBgMode;
            roomData.settings.bgDiff = sakuDiffSetSan(hostBgDiff);
            roomData.settings.bgGroup = hostBgGroup ? 1 : 0; // 🧩
          }
          if (game === 'bingo') { roomData.settings.biSize = hostBiSize; roomData.settings.biSeconds = hostBiSeconds; } // 🔢
          if (game === 'color') Object.assign(roomData.settings, hostCo); // 🎨
          if (game === 'niche') { roomData.settings.niRounds = hostNiRounds; roomData.settings.niSeconds = hostNiSeconds; roomData.settings.niTypes = hostNiTypes; } // 🎯
          if (game === 'wordbomb') { roomData.settings.wbLives = hostWbLives; roomData.settings.wbSeconds = hostWbSeconds; } // 💣
          if (game === 'snapshot') { roomData.settings.snStageSec = hostSnStageSec; roomData.settings.snRounds = hostSnRounds; roomData.settings.snDiff = sakuDiffSetSan(hostSnDiff); roomData.settings.snGroup = hostSnGroup ? 1 : 0; } // 📸
        }
        await database.ref('rooms/' + roomCode).set(roomData);
        try { rememberLastFor(game); } catch (e) {} // 💾 auto-remember this game's setup
        setupRoomListener(); setupChatListener(); setupPlayerCleanup(); markDisconnectTracking();
        saveSession(); // 🔙 remember the room so a closed app can rejoin
        showScreen('lobbyScreen');
        document.getElementById('displayRoomCode').textContent = roomCode;
        document.getElementById('lobbySettingsIcon').style.display = 'block';
        document.getElementById('lobbyGameName').innerHTML = ic(GAME_ICONS[game] || 'gamepad') + ' ' + (GAME_LABELS[game] || 'Detective');
        document.getElementById('lobbyRoomType').textContent = sakuVisLabel(roomData.visibility);
        updateLobby();
      } catch (error) { showNotification('Error creating room: ' + error.message); console.error('Firebase error:', error); }
    }

    async function joinGameRoom() {
      const input = document.getElementById('joinRoomInput');
      const code = input.value.trim().toUpperCase();
      if (code.length !== 4) { showNotification('Please enter a 4-digit room code'); return; }
      await joinRoomByCode(code);
    }

    // One shared join path for the code input AND the 🌐 public room cards.
    // Free seat + lobby → you sit down directly. Game in progress (or full)
    // → you wait in the room's QUEUE and auto-join when a seat opens.
    async function joinRoomByCode(code) {
      if (sakuRoomBlocked()) return;
      try {
        const roomSnapshot = await database.ref('rooms/' + code).once('value');
        if (!roomSnapshot.exists()) { showNotification('Room not found. Check the code and try again.'); return; }
        const room = roomSnapshot.val();
        roomCode = code; isHost = false;
        const playerCount = Object.keys(room.players || {}).length;
        const maxPlayers = room.maxPlayers || 2;
        // Rejoining a room I'm already part of? Just re-enter.
        const alreadySeated = !!(room.players && room.players[playerId]);
        const alreadyQueued = !!(room.queue && room.queue[playerId]);
        if (alreadySeated || alreadyQueued) {
          setupRoomListener(); setupChatListener(); setupPlayerCleanup();
          if (alreadySeated) markDisconnectTracking(); else markQueueDisconnect();
          saveSession();
          afterJoinUI(room);
          return;
        }
        if (room.state === 'lobby' && playerCount < maxPlayers) {
          await database.ref('rooms/' + roomCode + '/players/' + playerId).set({ id: playerId, ready: false, name: playerName, isHost: false, avatar: myAvatar() || '', uid: sakuSeatUid() });
          touchActivity();
          setupRoomListener(); setupChatListener(); setupPlayerCleanup(); markDisconnectTracking();
          saveSession();
          syncMyAccountIntoRoom(); // guest's synced AniList account joins the pool automatically
          afterJoinUI(room);
        } else {
          // ⏳ QUEUE: no free seat right now — wait for the next game
          const queueCount = Object.keys(room.queue || {}).length;
          if (queueCount >= QUEUE_MAX) { showNotification('That room\'s queue is full (' + QUEUE_MAX + ' waiting) — try another room!'); roomCode = null; return; }
          await database.ref('rooms/' + roomCode + '/queue/' + playerId).set({ id: playerId, name: playerName, avatar: myAvatar() || '', joinedAt: Date.now(), uid: sakuSeatUid() });
          touchActivity();
          setupRoomListener(); setupChatListener(); setupPlayerCleanup(); markQueueDisconnect();
          saveSession();
          afterJoinUI(room);
          showNotification((room.state === 'lobby' ? 'Room full' : 'Game in progress') + ' — you are #' + (queueCount + 1) + ' in the queue. You\'ll jump in automatically!', 5000);
        }
      } catch (error) { showNotification('Error joining room: ' + error.message); console.error('Firebase error:', error); }
    }
    function afterJoinUI(room) {
      showScreen('lobbyScreen');
      document.getElementById('displayRoomCode').textContent = roomCode;
      document.getElementById('lobbyGameName').innerHTML = ic(GAME_ICONS[room.game] || 'gamepad') + ' ' + (GAME_LABELS[room.game] || 'Detective');
      document.getElementById('lobbyRoomType').textContent = sakuVisLabel(room.visibility);
      updateLobby();
    }

    // 🌐 Re-render runtime-built strings (t()/tPO() labels) after a language
    // switch — the DOM observer can only retranslate dictionary text nodes.
    window.addEventListener('saku-lang-change', function () {
      try {
        if (!currentRoom) return;
        if (document.getElementById('lobbyScreen').classList.contains('active')) updateLobby();
        const g = currentRoom.game;
        if (currentRoom.state === 'selection' && document.getElementById('selectionScreen').classList.contains('active')) {
          if (g === 'battle' || g === 'race') { showMultiSelection(); multiSelectionTick(); }
          else if (g === 'guesswho') showCharacterSelection();
          return;
        }
        if (g === 'undercover' && document.getElementById('undercoverScreen').classList.contains('active')) updateUndercover();
        else if (g === 'battle' && document.getElementById('battleScreen').classList.contains('active')) updateBattle();
        else if (g === 'race' && document.getElementById('raceScreen').classList.contains('active')) updateRace();
        else if (g === 'blur' && document.getElementById('blurScreen').classList.contains('active')) updateBlur();
        else if (g === 'snapshot' && document.getElementById('snapshotScreen').classList.contains('active')) updateSnapshot();
        else if (g === 'wordbomb' && document.getElementById('wordbombScreen').classList.contains('active')) updateWordbomb();
        else if (g === 'niche' && document.getElementById('nicheScreen').classList.contains('active')) updateNiche();
        else if (g === 'bingo' && document.getElementById('bingoScreen').classList.contains('active')) updateBingo();
        else if (g === 'color') { if (document.getElementById('colorScreen').classList.contains('active')) updateColor(); else coRenderTeams(); }
        else if (g === 'hotcold' && document.getElementById('hotcoldScreen').classList.contains('active')) updateHotcold();
        else if (g === 'guesswho' && document.getElementById('gameScreen').classList.contains('active')) updateGame();
      } catch (e) { /* best effort — the observer already covered static text */ }
    });

    // ⏹ HOST-ONLY universal panic button (every game): end the live game and
    // pull EVERYONE back to the lobby — the room listener flips each client
    // onto lobbyScreen and clears end screens. Game blobs are purged so a
    // stale board/words/rounds can never ride along into the next game.
    async function hostEndGame() {
      if (!isHost || !currentRoom || !roomCode || !currentRoom.state || currentRoom.state === 'lobby') { showNotification('Host only!'); return; }
      try {
        await database.ref('rooms/' + roomCode).update({
          state: 'lobby', characters: null, selections: null,
          br: null, rc: null, bg: null, uc: null, sn: null, wb: null, ni: null, bi: null, co: null, hc: null, cn: null
        });
        touchActivity();
      } catch (e) { showNotification('Could not end the game: ' + e.message); }
    }
    function sakuSyncEndGameBtn() { // ⏹ visible to the host only, while a game is live
      const on = !!(isHost && currentRoom && currentRoom.state && currentRoom.state !== 'lobby');
      document.querySelectorAll('.saku-endgame').forEach(b => { b.style.display = on ? '' : 'none'; });
    }

    function setupRoomListener() {
      if (roomRef) { roomRef.off(); }
      roomRef = database.ref('rooms/' + roomCode);
      roomRef.on('value', (snapshot) => {
        const previousRoomState=currentRoom&&currentRoom.state;
        currentRoom = snapshot.val();
        if (!currentRoom) { if(roomRef){roomRef.off();roomRef=null;} roomCode=null; isHost=false; imQueued=false; clearSession(); showNotification('Room was closed'); sakuRoomWindowUpdate(); if(R_ROOM_SCREENS.some(id=>document.getElementById(id).classList.contains('active')))goHome(); return; }
        // Keep local host status in sync with the room data (supports host transfer)
        if (currentRoom.players && currentRoom.players[playerId]) {
          const wasHost = isHost;
          isHost = !!currentRoom.players[playerId].isHost;
          if (isHost && !wasHost) showNotification('You are now the room host!');
          document.getElementById('lobbySettingsIcon').style.display = isHost ? 'block' : 'none';
          // 👥 b325: my Sakugame account id on my seat — lets a "Friends" room show up for the host's friends
          const myUid = sakuSeatUid();
          if (myUid && currentRoom.players[playerId].uid !== myUid && sakuUidHealed !== roomCode + ':' + myUid) { sakuUidHealed = roomCode + ':' + myUid; database.ref('rooms/' + roomCode + '/players/' + playerId + '/uid').set(myUid).catch(() => {}); }
        }
        { const rt = document.getElementById('lobbyRoomType'), lbl = sakuVisLabel(currentRoom.visibility); if (rt && rt.textContent !== lbl && rt.dataset.vis !== lbl) { rt.textContent = lbl; rt.dataset.vis = lbl; } }
        // ⏳ QUEUE membership: waiting (queue/{pid}) vs seated (players/{pid}).
        // Seated/queue transitions flip local state + notifications exactly once.
        const meSeated = !!(currentRoom.players && currentRoom.players[playerId]);
        const meWaiting = !!(currentRoom.queue && currentRoom.queue[playerId]);
        if (meSeated) scheduleDcSelfHeal(); // our own dcAt never survives a live connection
        if (meWaiting && !meSeated) {
          if (!imQueued) {
            // I just got queued (joined a full room, or the host switched to a
            // game with fewer seats) → disconnect tracking moves to the queue entry
            cancelDisconnectTracking();
            markQueueDisconnect();
          }
          imQueued = true;
        } else if (meSeated && imQueued) {
          imQueued = false;
          cancelQueueDisconnect();
          markDisconnectTracking();      // switch disconnect tracking to the seat
          syncMyAccountIntoRoom();       // a promoted player's AniList pool joins the room
          showNotification('A seat opened — you\'re in! Ready up!', 4000);
        } else if (!meSeated && !meWaiting) {
          imQueued = false;
        }
        maybePromoteQueue(); // host moves queued people into free seats; lobbyless queue-head self-promotes
        maybeAbortEmptyGame(); // host resets the room when EVERYBODY abandoned the running game
        updateLobby();
        sakuRoomWindowUpdate();
        ensureHostPresent();
        purgeDisconnectedPlayers();
        if (currentRoom.state !== 'finished') gameResultCounted = false; // re-arm stat counting for the next game
        const isUcRoom = currentRoom.game === 'undercover';
        // 🥷🎴 legacy 'teams' state = just the merged Ninja lobby now
        if (currentRoom.state === 'lobby' || (currentRoom.game === 'codenames' && currentRoom.state === 'teams')) { if (previousRoomState && previousRoomState !== 'lobby' && previousRoomState !== 'teams' && R_ROOM_SCREENS.some(id=>document.getElementById(id).classList.contains('active'))) showScreen('lobbyScreen'); document.getElementById('winningScreen').classList.remove('show'); document.getElementById('ucEndScreen').classList.remove('show'); document.getElementById('multiEndScreen').classList.remove('show'); document.getElementById('hcEndScreen').classList.remove('show'); if(previousRoomState && previousRoomState!=='lobby' && previousRoomState!=='teams')document.getElementById('interactionWindow').classList.remove('show'); }
        // 👀 Queued visitors auto-SPECTATE the live game (public info only);
        // an `away` queue entry parks in the lobby instead (never promoted).
        if (!meSeated) {
          const meQ = (currentRoom.queue || {})[playerId] || null;
          const inGameNow = !!(currentRoom.state && currentRoom.state !== 'lobby');
          if (meWaiting && meQ && !meQ.away && inGameNow) {
            // 👀 b105: queued visitors FOLLOW the live game on its real screen
            // (read-only — secret words/cards never render for them)
            try { followGameAsSpectator(); } catch (e) {}
          } else if (imOnSpectateScreen()) {
            showScreen('lobbyScreen'); // game ended or visitor parked away
            specFollowScreen = null;
          }
          return;
        }
        if (isUcRoom) {
          if (currentRoom.state === 'playing' || currentRoom.state === 'finished') {
            // Players who chose "Return to Lobby" mid-game are NOT dragged back
            // into the game screen — they spectate from the lobby until "Play Again".
            const meIn = (currentRoom.players || {})[playerId] || {};
            const spectating = !!(currentRoom.uc && meIn.outInGame && meIn.outInGame === currentRoom.uc.gameId);
            const hasRole = !!(currentRoom.uc && currentRoom.uc.roles && currentRoom.uc.roles[playerId]);
            if (!spectating && hasRole && !sakuRoomScreenIsActive('undercoverScreen')) showScreen('undercoverScreen');
            if (hasRole) updateUndercover();
            if (isHost && currentRoom.state === 'playing') hostUndercoverWatchdog();
          }
        } else if (currentRoom.game === 'battle' || currentRoom.game === 'race') {
          const isBattle = currentRoom.game === 'battle';
          const screenId = isBattle ? 'battleScreen' : 'raceScreen';
          const gdata = isBattle ? (currentRoom.br || {}) : (currentRoom.rc || {});
          if (currentRoom.state === 'selection') {
            if (!sakuRoomScreenIsActive('selectionScreen')) showMultiSelection();
            multiSelectionTick();
          }
          if (currentRoom.state === 'playing' || currentRoom.state === 'finished') {
            const meP = (currentRoom.players || {})[playerId] || {};
            const participates = gdata.gameId && meP.outInGame !== gdata.gameId &&
              (isBattle ? !!(gdata.secrets && gdata.secrets[playerId])
                        : (gdata.targetPid === playerId || (gdata.hunters || []).indexOf(playerId) !== -1));
            if (participates && !sakuRoomScreenIsActive(screenId)) showScreen(screenId);
            if (participates) { if (isBattle) updateBattle(); else updateRace(); }
            if (isHost && currentRoom.state === 'playing') { if (isBattle) battleWatchdog(); else raceWatchdog(); }
          }
        } else if (currentRoom.game === 'bingo') {
          const bi = currentRoom.bi || {};
          if (currentRoom.state === 'playing' || currentRoom.state === 'finished') {
            const meP = (currentRoom.players || {})[playerId] || {};
            const participates = bi.gameId && meP.outInGame !== bi.gameId;
            if (participates && !sakuRoomScreenIsActive('bingoScreen')) showScreen('bingoScreen');
            if (participates) updateBingo();
            if (isHost && currentRoom.state === 'playing') { biWatchdog(); ensureBiHostTimer(); }
          }
        } else if (currentRoom.game === 'color') {
          const co = currentRoom.co || {};
          if (currentRoom.state === 'playing' || currentRoom.state === 'finished') {
            const meP = (currentRoom.players || {})[playerId] || {};
            const participates = co.gameId && meP.outInGame !== co.gameId;
            if (participates && !sakuRoomScreenIsActive('colorScreen')) showScreen('colorScreen');
            if (participates) updateColor();
            if (isHost && currentRoom.state === 'playing') { coWatchdog(); ensureCoHostTimer(); }
          }
        } else if (currentRoom.game === 'niche') {
          const ni = currentRoom.ni || {};
          if (currentRoom.state === 'playing' || currentRoom.state === 'finished') {
            const meP = (currentRoom.players || {})[playerId] || {};
            const participates = ni.gameId && meP.outInGame !== ni.gameId;
            if (participates && !sakuRoomScreenIsActive('nicheScreen')) showScreen('nicheScreen');
            if (participates) updateNiche();
            if (isHost && currentRoom.state === 'playing') { niWatchdog(); ensureNiHostTimer(); }
          }
        } else if (currentRoom.game === 'wordbomb') {
          const wb = currentRoom.wb || {};
          if (currentRoom.state === 'playing' || currentRoom.state === 'finished') {
            const meP = (currentRoom.players || {})[playerId] || {};
            const participates = wb.gameId && meP.outInGame !== wb.gameId;
            if (participates && !sakuRoomScreenIsActive('wordbombScreen')) showScreen('wordbombScreen');
            if (participates) updateWordbomb();
            if (isHost && currentRoom.state === 'playing') { wbWatchdog(); ensureWbHostTimer(); }
          }
        } else if (currentRoom.game === 'snapshot') {
          const sn = currentRoom.sn || {};
          if (currentRoom.state === 'playing' || currentRoom.state === 'finished') {
            const meP = (currentRoom.players || {})[playerId] || {};
            const participates = sn.gameId && meP.outInGame !== sn.gameId;
            if (participates && !sakuRoomScreenIsActive('snapshotScreen')) showScreen('snapshotScreen');
            if (participates) updateSnapshot();
            if (isHost && currentRoom.state === 'playing') { snWatchdog(); ensureSnHostTimer(); }
          }
        } else if (currentRoom.game === 'blur') {
          const bg = currentRoom.bg || {};
          if (currentRoom.state === 'selection') {
            // brief "dealing" transit — Blur Guess has no pick phase
            if (!sakuRoomScreenIsActive('blurScreen')) showScreen('blurScreen');
            const st = document.getElementById('bgStatus'); if (st) st.textContent = 'Dealing the pictures…';
          }
          if (currentRoom.state === 'playing' || currentRoom.state === 'finished') {
            const meP = (currentRoom.players || {})[playerId] || {};
            const participates = bg.gameId && meP.outInGame !== bg.gameId;
            if (participates && !sakuRoomScreenIsActive('blurScreen')) showScreen('blurScreen');
            if (participates) updateBlur();
            if (isHost && currentRoom.state === 'playing') { blurWatchdog(); ensureBgHostTimer(); }
          }
        } else if (currentRoom.game === 'codenames') {
          const cn = currentRoom.cn || {};
          // 🥷🎴 no separate setup screen any more — the teams board lives INSIDE
          // the lobby (updateLobby → renderCnTeams), so nothing to switch here
          if (currentRoom.state === 'playing' || currentRoom.state === 'finished') {
            const meP = (currentRoom.players || {})[playerId] || {};
            const participates = cn.gameId && meP.outInGame !== cn.gameId && !!cnTeamOf(playerId);
            if (participates && !sakuRoomScreenIsActive('codenamesScreen')) showScreen('codenamesScreen');
            if (participates) updateCodenames();
            if (isHost && currentRoom.state === 'playing') cnWatchdog();
          }
        } else if (currentRoom.game === 'hotcold') {
          const hc = currentRoom.hc || {};
          if (currentRoom.state === 'playing' || currentRoom.state === 'finished') {
            const meP = (currentRoom.players || {})[playerId] || {};
            const participates = hc.gameId && meP.outInGame !== hc.gameId;
            if (participates && !sakuRoomScreenIsActive('hotcoldScreen')) showScreen('hotcoldScreen');
            if (participates) updateHotcold();
            else document.getElementById('hcEndScreen').classList.remove('show');
          }
        } else {
          if (currentRoom.state === 'selection' && !sakuRoomScreenIsActive('selectionScreen')) { showCharacterSelection(); }
          if (currentRoom.state === 'playing' && !sakuRoomScreenIsActive('gameScreen')) { startGame(); }
          if (currentRoom.state === 'playing' || currentRoom.state === 'finished') { updateGame(); }
        }
        try { sakuSyncEndGameBtn(); } catch (e) {} // ⏹ keep the host-only button in sync with the room
      });
      // Listen for a kick targeted at me
      if (kickRef) { kickRef.off(); }
      kickRef = database.ref('rooms/' + roomCode + '/kicks/' + playerId);
      kickRef.on('value', (snap) => { if (snap.val()) handleKicked(); });
    }

    // If the host left (closed tab, kicked…), the remaining player with the
    // smallest id quietly becomes the new host so the room never gets stuck.
    function ensureHostPresent() {
      if (!roomCode || !currentRoom || !currentRoom.players) return;
      const players = currentRoom.players;
      const pids = Object.keys(players);
      if (pids.indexOf(playerId) === -1) return;
      const anyHost = pids.some(pid => players[pid].isHost);
      if (anyHost) return;
      pids.sort();
      if (pids[0] !== playerId) return;
      const updates = {};
      updates['rooms/' + roomCode + '/host'] = playerId;
      updates['rooms/' + roomCode + '/players/' + playerId + '/isHost'] = true;
      database.ref().update(updates);
    }

    function setupChatListener() {
      // One single chat for the whole room (lobby + games): the 💬 floating window
      database.ref('rooms/' + roomCode + '/gameChat').on('child_added', (snapshot) => { displayGameChatMessage(snapshot.val()); });
    }

    function setupPlayerCleanup() {
      database.ref('rooms/' + roomCode + '/players').on('value', (snapshot) => {
        const players = snapshot.val();
        // Don't kill the room while QUEUE members are still in it — the queue's
        // #1 promotes themself to host instead (see maybePromoteQueue).
        const queueCount = (currentRoom && currentRoom.queue) ? Object.keys(currentRoom.queue).length : 0;
        if ((!players || Object.keys(players).length === 0) && queueCount === 0) { database.ref('rooms/' + roomCode).remove(); }
      });
    }

    // 🛡️ The dcAt marker never CLEARED itself when the connection silently came
    // back (Firebase reconnects the websocket without telling us): the player
    // kept the "away" flag and the host's 45s purge kicked them MID-GAME while
    // they were playing normally. Self-heal: if we're connected and carrying a
    // stale marker, wipe it immediately.
    let dcSelfHealTimer = null;
    function scheduleDcSelfHeal() {
      if (dcSelfHealTimer || !roomCode) return;
      dcSelfHealTimer = setTimeout(() => {
        dcSelfHealTimer = null;
        try {
          const me = currentRoom && currentRoom.players && currentRoom.players[playerId];
          if (me && me.dcAt) database.ref('rooms/' + roomCode + '/players/' + playerId + '/dcAt').remove().catch(() => {});
        } catch (e) {}
      }, 1500);
    }

    // 📡 Firebase reconnects quietly after blips; re-arm tracking + heal on every
    // reconnect so the marker never survives a recovered connection.
    let connWatchRef = null;
    function watchConnectionSelfHeal() {
      if (connWatchRef) return;
      connWatchRef = database.ref('.info/connected');
      connWatchRef.on('value', (snap) => {
        if (snap.val() !== true || !roomCode) return;
        try { database.ref('rooms/' + roomCode + '/players/' + playerId + '/dcAt').remove().catch(() => {}); } catch (e) {}
        try {
          const me = currentRoom && currentRoom.players && currentRoom.players[playerId];
          if (me) markDisconnectTracking(); // clears dcAt + re-arms the onDisconnect hook
          else if (currentRoom && currentRoom.queue && currentRoom.queue[playerId]) markQueueDisconnect();
        } catch (e) {}
        // A blip silently DELETED our queue entry (plain onDisconnect-remove,
        // no grace) — reclaim the spot if the room thinks we're not waiting.
        try {
          if (imQueued && currentRoom && !(currentRoom.queue || {})[playerId] && !(currentRoom.players || {})[playerId]) {
            database.ref('rooms/' + roomCode + '/queue/' + playerId).set({ id: playerId, name: playerName, avatar: myAvatar() || '', joinedAt: Date.now(), uid: sakuSeatUid() });
          }
        } catch (e) {}
      });
    }

    // ===== 🔙 REJOIN AFTER CLOSED APP =====
    // The app remembers the room code; after an accidental close (or refresh),
    // the homepage offers to jump straight back in — same seat, same identity.
    const SESSION_KEY = 'sakugame_session_v1';
    let rejoinOfferShown = false; // offer once per page load (the boot retry must not stack modals)
    function saveSession() {
      try { if (roomCode) localStorage.setItem(SESSION_KEY, JSON.stringify({ code: roomCode, ts: Date.now() })); } catch (e) {}
    }
    function clearSession() { try { localStorage.removeItem(SESSION_KEY); } catch (e) {} }
    // Debug breadcrumbs: the last offer decision survives the reload, so a
    // phone test (no console access) can be diagnosed afterwards.
    function rejoinDbg(why) {
      try { localStorage.setItem('sakugame_rejoin_dbg', JSON.stringify({ why: String(why), at: Date.now() })); } catch (e) {}
      try { if (console.debug) console.debug('[rejoin]', why); } catch (e) {}
    }
    async function offerRejoinIfAny() {
      if (rejoinOfferShown || roomCode) return; // already offered, or already in a room (e.g. came via a shared link)
      try { if (shareLinkCode && shareLinkCode()) return; } catch (e) {} // a shared-link join wins priority
      let sess = null;
      try { sess = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) {}
      if (!sess || !sess.code) { rejoinDbg('no session stored'); return; }
      if (Date.now() - (sess.ts || 0) > 6 * 3600000) { clearSession(); rejoinDbg('session expired (>6h old)'); return; } // rooms rot anyway
      let room = null;
      try { room = (await database.ref('rooms/' + sess.code).once('value')).val(); } catch (e) { rejoinDbg('room read failed: ' + ((e && e.message) || e)); }
      if (!room) { clearSession(); rejoinDbg('room ' + sess.code + ' no longer exists'); return; }
      const seated = !!(room.players && room.players[playerId]);
      const queued = !!(room.queue && room.queue[playerId]);
      // 🩹 Seat gone ≠ story over! The host purges players whose dcAt marker
      // passes the 45s grace — so closing the app a bit "too long" made the
      // old code SILENTLY clear the session here and NO rejoin offer ever
      // appeared. But even purged, hopping back in (fresh seat in a lobby,
      // or the queue while a game runs) is exactly what the player wants —
      // so keep offering. The session only dies when the ROOM dies, or when
      // the player taps Dismiss.
      const g = GAME_LABELS[room.game] || room.game || 'game';
      const inProgress = room.state && room.state !== 'lobby';
      const what = (!seated && !queued)
        ? (window.t ? t('You were away too long and lost your seat in room') : 'You were away too long and lost your seat in room')
        : (inProgress ? (window.t ? t('The game is still running in room') : 'The game is still running in room')
                      : (window.t ? t('Your room is still open:') : 'Your room is still open:'));
      rejoinOfferShown = true;
      rejoinDbg('offer shown (' + (seated ? 'seat kept' : queued ? 'still queued' : 'seat lost — rejoin offered anyway') + ')');
      showInteraction(ic('refresh') + ' ' + (window.t ? t('You left a game!') : 'You left a game!'),
        what + ' <b>' + escapeHtml(sess.code) + '</b> (' + escapeHtml(g) + '). ' + (window.t ? t('Hop back in?') : 'Hop back in?'),
        [
          { label: ic('door') + ' ' + (window.t ? t('Rejoin') : 'Rejoin'), onclick: async () => { await joinRoomByCode(sess.code); }, class: 'success' },
          { label: window.t ? t('Dismiss') : 'Dismiss', onclick: () => { clearSession(); }, class: 'secondary' }
        ]);
    }

    // ===== DISCONNECT TRACKING =====
    // Phones drop their connection all the time (screen lock, app switch…).
    // Instead of instantly deleting the player (which used to BREAK the game
    // for everyone), Firebase marks the entry with a timestamp (dcAt).
    // Games skip marked players; the host purges entries after 45 seconds.
    const dcTrackingRef = () => (roomCode && playerId) ? database.ref('rooms/' + roomCode + '/players/' + playerId + '/dcAt') : null;
    function markDisconnectTracking() {
      const ref = dcTrackingRef();
      if (!ref) return;
      ref.remove(); // clear any stale marker on (re)join
      ref.onDisconnect().set(firebase.database.ServerValue.TIMESTAMP);
    }
    function cancelDisconnectTracking() {
      const ref = dcTrackingRef();
      if (ref) { try { ref.onDisconnect().cancel(); } catch (e) {} }
    }

    // HOST-ONLY: delete player entries offline for more than 45s
    const DC_GRACE_MS = 45000;
    function purgeDisconnectedPlayers() {
      if (!isHost || !currentRoom || !currentRoom.players) return;
      const now = Date.now();
      Object.keys(currentRoom.players).forEach(pid => {
        const p = currentRoom.players[pid] || {};
        if (pid !== playerId && p.dcAt && (now - Number(p.dcAt)) > DC_GRACE_MS) {
          database.ref('rooms/' + roomCode + '/players/' + pid).remove().catch(() => {});
        }
      });
    }

    /* b279 · carte du jeu choisi dans le panneau gauche du lobby (logo, joueurs, description, règles) */
    // Carte « jeu » : logo, nom, joueurs, description et bouton Comment jouer (lobby et Créer un salon).
    function sakuGameCardInto(box, g) {
      if (!box) return;
      const meta = (typeof SAKU_HOME_GAMES !== 'undefined' && SAKU_HOME_GAMES[g]) || null;
      if (!meta) { box.hidden = true; return; }
      const lang = (window.SAKU_I18N && SAKU_I18N.lang) || '';
      if (box.dataset.game === g && box.dataset.lang === lang && box.childElementCount) return;
      box.hidden = false; box.dataset.game = g; box.dataset.lang = lang;
      const tr = k => (window.t ? t(k) : k);
      box.innerHTML = '<div class="lgc-top"><svg class="lgc-logo" aria-hidden="true"><use href="#i-game-' + g + '"/></svg>' +
        '<div class="lgc-id"><span class="lgc-kicker">' + escapeHtml(tr('Game')) + '</span><strong>' + escapeHtml(meta.title) + '</strong>' +
        '<span class="lgc-players">' + escapeHtml(tr(meta.players)) + '</span></div></div>' +
        '<p class="lgc-desc">' + escapeHtml(tr(meta.desc)) + '</p>' +
        '<button type="button" class="lgc-rules secondary" onclick="openHowTo(\'' + g + '\')">' + ic('book') + ' ' + escapeHtml(tr('How to play')) + '</button>';
    }
    function sakuLobbyGameCard() {
      if (!currentRoom) return;
      sakuGameCardInto(document.getElementById('lobbyGameCard'), currentRoom.game || 'guesswho');
    }
    function updateLobby() {
      if (!currentRoom) return;
      try { sakuLobbyGameCard(); } catch (e) {}
      const playersList = document.getElementById('playersList');
      playersList.innerHTML = '';
      // 🥷🎴 SPECIAL Ninja lobby: the ready-list is REPLACED by the teams
      // board (everyone is a spectator by default — teams + bench tell the story)
      const isCnLobby = currentRoom.game === 'codenames';
      const cnBox = document.getElementById('lobbyCnBox');
      if (cnBox) cnBox.style.display = isCnLobby ? 'block' : 'none';
      playersList.style.display = isCnLobby ? 'none' : '';
      // real players only (skip transient disconnect-marker leftovers)
      const lobbyPlayers = Object.values(currentRoom.players || {}).filter(pl => pl && pl.name);
      lobbyPlayers.forEach(player => {
        const card = document.createElement('div'); card.className = 'player-card';
        if (player.ready) card.classList.add('ready');
        if (player.isHost) card.classList.add('host');
        card.innerHTML = `<div class="player-head">${avatarCircle(player.avatar, 'ava-lobby')}<div class="player-info"><div class="name">${player.isHost ? '<span class="host-badge">' + ic('crown') + ' ' + (window.t ? t('HOST') : 'HOST') + '</span>' : ''}${escapeHtml(String(player.name || ''))}</div><div class="status">${player.id === playerId ? (window.t ? t('(You)') : '(You)') : ''}</div></div></div>${player.ready ? '<div class="ready-badge">' + ic('check') + ' Ready</div>' : ''}`;
        const rightWrap = document.createElement('div');
        rightWrap.className = 'player-card-right';
        if (card.lastElementChild && card.lastElementChild.classList.contains('ready-badge')) rightWrap.appendChild(card.lastElementChild);
        // Host-only admin actions on other players: transfer host (crown) and kick (cross)
        if (isHost && player.id !== playerId) {
          const actions = document.createElement('div');
          actions.className = 'player-admin-actions';
          const crownBtn = document.createElement('button');
          crownBtn.className = 'player-admin-btn crown-btn';
          crownBtn.title = 'Make ' + (player.name || 'this player') + ' the room host';
          crownBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15"><path d="M2 8 L7 12.5 L12 4 L17 12.5 L22 8 L20 18 L4 18 Z" fill="#fff"/></svg>';
          crownBtn.addEventListener('click', (e) => { e.stopPropagation(); confirmTransferHost(player.id); });
          const kickBtn = document.createElement('button');
          kickBtn.className = 'player-admin-btn kick-btn';
          kickBtn.title = 'Kick ' + (player.name || 'this player') + ' from the room';
          kickBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M6 6 L18 18 M18 6 L6 18" stroke="#fff" stroke-width="3.2" stroke-linecap="round" fill="none"/></svg>';
          kickBtn.addEventListener('click', (e) => { e.stopPropagation(); confirmKickPlayer(player.id); });
          actions.appendChild(crownBtn);
          actions.appendChild(kickBtn);
          rightWrap.appendChild(actions);
          // Phones have no hover → tapping the card reveals the 👑/✕ buttons (touch devices only)
          if (window.matchMedia && window.matchMedia('(hover: none)').matches) {
            card.addEventListener('click', () => {
              const was = card.classList.contains('show-actions');
              document.querySelectorAll('.player-card.show-actions').forEach(c => c.classList.remove('show-actions'));
              if (!was) card.classList.add('show-actions');
            });
          }
        }
        card.appendChild(rightWrap);
        playersList.appendChild(card);
      });
      const playerCount = lobbyPlayers.length;
      const allReady = lobbyPlayers.every(p => p.ready || p.isHost); // l'hôte n'a pas à se dire prêt : il lance
      // ⏳ Queue: who's waiting for a seat (FIFO by join time)
      const queueList = Object.values(currentRoom.queue || {}).filter(q => q && q.name)
        .sort((a, b) => ((a.joinedAt || 0) - (b.joinedAt || 0)) || String(a.id).localeCompare(String(b.id)));
      const countEl = document.getElementById('lobbyPlayerCount');
      if (countEl) countEl.textContent = playerCount + '/' + (currentRoom.maxPlayers || 2) + (queueList.length ? ' · queue +' + queueList.length : '');
      const gameNameEl = document.getElementById('lobbyGameName');
      if (gameNameEl) gameNameEl.innerHTML = ic(GAME_ICONS[currentRoom.game] || 'gamepad') + ' ' + (GAME_LABELS[currentRoom.game] || 'Detective');
      const isMultiGame = currentRoom.game === 'undercover' || currentRoom.game === 'battle' || currentRoom.game === 'race';
      const isBlurGame = currentRoom.game === 'blur';
      const isHcGame = currentRoom.game === 'hotcold'; // 🔥 2-6 seats (multiplayer rework)
      const isSnGame = currentRoom.game === 'snapshot' || currentRoom.game === 'wordbomb' || currentRoom.game === 'niche' || currentRoom.game === 'bingo' || currentRoom.game === 'color'; // 📸 2-8 anime-still guessers
      const isCnGame = currentRoom.game === 'codenames'; // 🗝 4-8 (2+ per team)
      // 🗝 Ninja: the START button appears as soon as the TEAMS are
      // valid — un-teamed players are spectators (never blockers), joining = ready
      const canStart = (isHost && sakuIsAdmin() && allReady) ? true : isCnGame ? cnTeamsGate().ok : isSnGame ? (allReady && playerCount >= 1) : isMultiGame ? (allReady && playerCount >= 3) : isBlurGame ? (allReady && playerCount >= 1) : isHcGame ? (allReady && playerCount >= 2) : (allReady && playerCount === 2); // 🌫️😉 Blur & Snapshot! are playable SOLO · 🛠️ admins launch anything solo
      // Hôte : un seul bouton. Tant que la partie ne peut pas partir, il dit ce qui manque.
      const startBtn = document.getElementById('startGameBtn'), hostOnly = isHost && !imQueued && !isCnGame;
      startBtn.style.display = (isHost && !imQueued && (canStart || hostOnly)) ? 'block' : 'none';
      startBtn.disabled = !canStart;
      {
        const l = (window.SAKU_I18N && SAKU_I18N.lang) || 'en', need = (isMultiGame ? 3 : (isBlurGame || isSnGame) ? 1 : 2) - playerCount;
        const wait = lobbyPlayers.filter(p => !p.ready && !p.isHost).length;
        const txt = canStart ? { fr: 'LANCER LA PARTIE', es: 'EMPEZAR PARTIDA', en: 'START GAME' }[l]
          : need > 0 ? { fr: 'Il manque ' + need + (need > 1 ? ' joueurs' : ' joueur'), es: need > 1 ? 'Faltan ' + need + ' jugadores' : 'Falta 1 jugador', en: need + (need > 1 ? ' more players needed' : ' more player needed') }[l]
          : { fr: 'En attente de ' + wait + (wait > 1 ? ' joueurs' : ' joueur'), es: 'Esperando a ' + wait + (wait > 1 ? ' jugadores' : ' jugador'), en: 'Waiting for ' + wait + (wait > 1 ? ' players' : ' player') }[l];
        if (startBtn.dataset.txt !== txt) { startBtn.dataset.txt = txt; startBtn.setAttribute('data-noi18n', ''); startBtn.innerHTML = (canStart ? ic('gamepad') + ' ' : '') + txt; }
      }
      // My own "you're waiting" banner + hide Ready while queued
      const qBanner = document.getElementById('queueBanner');
      const readyBtn = document.getElementById('readyBtn');
      const myQ = queueList.findIndex(q => q.id === playerId);
      if (imQueued && myQ !== -1) {
        qBanner.style.display = 'block';
        const myAway = !!(queueList[myQ] && queueList[myQ].away);
        if (myAway) qBanner.innerHTML = ic('eye') + ' <b>You are parked AFK</b> — spectating only, you will NOT auto-join the next seat.';
        else {
          if (isCnLobby) { // 🥷🎴 never auto-seated — your own tap only
            qBanner.innerHTML = ic('hourglass') + ' <b>You are #' + (myQ + 1) + ' in the queue</b> — spectating for now. Join a team below to grab a seat & play!';
          } else {
            const why = currentRoom.state === 'lobby' ? 'the room is full — waiting for a free seat' : 'a game is in progress';
            qBanner.innerHTML = ic('hourglass') + ' <b>You are #' + (myQ + 1) + ' in the queue</b> — ' + why + '. You\'ll jump in automatically for the next game!';
          }
        }
        if (readyBtn) readyBtn.style.display = 'none';
      } else {
        qBanner.style.display = 'none';
        if (readyBtn) readyBtn.style.display = hostOnly ? 'none' : 'block';
      }
      // 🥷🎴 no Ready button in the merged CN lobby — joining a team IS your ready
      if (readyBtn && isCnLobby) readyBtn.style.display = 'none';
      // 👀 AFK/spectate toggle: seated → park AFK (from the lobby only);
      // queued → "I'm back" (away) or "park AFK" (auto-join on)
      const afkBtn = document.getElementById('afkBtn');
      const afkLabel = document.getElementById('afkBtnLabel');
      if (afkBtn) {
        const myEntry = queueList.find(q => q.id === playerId);
        const inLobbyNow = !currentRoom.state || currentRoom.state === 'lobby';
        if (!imQueued && inLobbyNow) { afkBtn.style.display = 'block'; if (afkLabel) afkLabel.textContent = window.t ? t('Spectate') : 'Spectate'; }
        else if (imQueued && myEntry && myEntry.away) { afkBtn.style.display = 'block'; if (afkLabel) afkLabel.textContent = window.t ? t('I\'m back!') : 'I\'m back!'; }
        else if (imQueued && inLobbyNow) { afkBtn.style.display = 'block'; if (afkLabel) afkLabel.textContent = window.t ? t('Stay AFK (no auto-join)') : 'Stay AFK (no auto-join)'; }
        else afkBtn.style.display = 'none';
      }
      // Queue section (visible to everyone, host can kick from the queue)
      const qSection = document.getElementById('queueSection');
      const qList = document.getElementById('queueList');
      if (queueList.length === 0 || isCnLobby) { qSection.style.display = 'none'; } // 🥷🎴 CN: one shared spectator bench instead
      else {
        qSection.style.display = 'block';
        // 🥷🎴 in Ninja the queue never auto-seats — it spectates until setup
        const qNote = document.getElementById('queueAutoNote');
        if (qNote) qNote.textContent = (currentRoom && currentRoom.game === 'codenames') ? '— spectators: pick a team when the setup opens' : '— joins automatically when a seat opens';
        qList.innerHTML = '';
        queueList.forEach((qp, i) => {
          const card = document.createElement('div');
          card.className = 'player-card queue-card';
          const head = document.createElement('div');
          head.className = 'player-head';
          const waitTxt = (currentRoom && currentRoom.game === 'codenames') ? 'spectating — pick a team when the setup opens' : 'waiting for a seat';
          head.innerHTML = `<span class="queue-pos">#${i + 1}</span>${avatarCircle(qp.avatar, 'ava-lobby')}<div class="player-info"><div class="name">${escapeHtml(String(qp.name || ''))}</div><div class="status">${qp.id === playerId ? '(You) — ' : ''}${qp.away ? '<span class="afk-tag">AFK — spectating</span>' : waitTxt}</div></div>`;
          card.appendChild(head);
          if (isHost && qp.id !== playerId) {
            const actions = document.createElement('div');
            actions.className = 'player-admin-actions';
            const kickBtn = document.createElement('button');
            kickBtn.className = 'player-admin-btn kick-btn';
            kickBtn.title = 'Remove ' + (qp.name || 'them') + ' from the queue';
            kickBtn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M6 6 L18 18 M18 6 L6 18" stroke="#fff" stroke-width="3.2" stroke-linecap="round" fill="none"/></svg>';
            kickBtn.addEventListener('click', (e) => { e.stopPropagation(); kickQueued(qp.id); });
            actions.appendChild(kickBtn);
            const rightWrap = document.createElement('div');
            rightWrap.className = 'player-card-right';
            rightWrap.appendChild(actions);
            card.appendChild(rightWrap);
            if (window.matchMedia && window.matchMedia('(hover: none)').matches) {
              card.addEventListener('click', () => {
                const was = card.classList.contains('show-actions');
                document.querySelectorAll('.player-card.show-actions').forEach(c => c.classList.remove('show-actions'));
                if (!was) card.classList.add('show-actions');
              });
            }
          }
          qList.appendChild(card);
        });
      }
      // 🥷🎴 SPECIAL Ninja lobby: the teams board lives HERE (same screen)
      if (isCnLobby) { renderCnTeams(); if (isHost) cnPruneTeams(); }
      if (window.coRenderTeams) coRenderTeams(); // 🎨 équipes de Color Guess
    }

    // Remove someone from the queue (host only)
    function kickQueued(pid) {
      if (!isHost) return;
      showInteraction('Remove from the queue?', 'This player will have to join again.', [
        { label: 'Cancel', onclick: () => { closeInteraction(); }, class: 'secondary' },
        { label: ic('x') + ' Remove', onclick: async () => {
          closeInteraction();
          await database.ref('rooms/' + roomCode + '/kicks/' + pid).set(Date.now());
          await database.ref('rooms/' + roomCode + '/queue/' + pid).remove();
          touchActivity();
          showNotification('Removed from the queue.');
        }, class: 'danger' }
      ]);
    }

    // ===== ⏳ QUEUE PROMOTION =====
    // Runs on every room snapshot. Normal case: the HOST fills free seats
    // from the queue, oldest first. Special case: ALL seated players left —
    // then the queue's #1 promotes THEMSELF as host so the room survives.
    async function maybePromoteQueue(force = false) {
      if (!currentRoom || !roomCode || queuePromoting) return;
      const queue = currentRoom.queue || {};
      const qPids = Object.keys(queue);
      if (qPids.length === 0) return;
      const maxP = currentRoom.maxPlayers || 2;
      const seatedCount = Object.keys(currentRoom.players || {}).length;
      const inLobby = !currentRoom.state || currentRoom.state === 'lobby';
      const sorted = Object.values(queue).filter(q => q && q.id)
        .sort((a, b) => ((a.joinedAt || 0) - (b.joinedAt || 0)) || String(a.id).localeCompare(String(b.id)));
      // Everyone seated vanished → queue #1 takes the room over (and clears the dead game)
      if (seatedCount === 0) {
        if (sorted[0].id !== playerId) return; // only queue #1 acts
        queuePromoting = true;
        try {
          const me = sorted[0];
      const updates = {
        state: 'lobby', characters: null, selections: null, secrets: null, currentTurn: null,
        eliminations: null, winner: null, currentQuestion: null, questionHistory: null,
        restarts: null, uc: null, br: null, rc: null, bg: null, sn: null, wb: null, ni: null, bi: null, co: null, hc: null, cn: null,
        host: playerId
      };
          updates['players/' + playerId] = { id: playerId, ready: false, name: me.name || playerName, isHost: true, avatar: me.avatar || '' };
          updates['queue/' + playerId] = null;
          await database.ref('rooms/' + roomCode).update(updates);
          showNotification('Everyone left — you were promoted from the queue and are now the host!', 4000);
        } finally { queuePromoting = false; }
        return;
      }
      // 🥷🎴 Ninja: nobody gets auto-seated — players are spectators by
      // default and join a team by THEIR OWN choice (even from a full room's queue)
      if (currentRoom.game === 'codenames') return;
      if (!isHost || (!inLobby && !force)) return;
      const slots = maxP - seatedCount;
      if (slots <= 0) return;
      const promote = sorted.filter(q => !q.away).slice(0, slots); // 👀 AFK spectators never get seated
      if (promote.length === 0) return;
      queuePromoting = true;
      try {
        const updates = {};
        promote.forEach(qp => {
          updates['players/' + qp.id] = { id: qp.id, ready: false, name: qp.name, isHost: false, avatar: qp.avatar || '', uid: qp.uid || null };
          updates['queue/' + qp.id] = null;
        });
        await database.ref('rooms/' + roomCode).update(updates);
        touchActivity();
        showNotification(promote.map(p => p.name).join(', ') + ' joined from the queue!');
      } finally { queuePromoting = false; }
    }

    // ===== 🚪 AUTO-ABORT AN EMPTY GAME =====
    // If EVERY seated player backed out of the current game ("To Lobby" mid-game),
    // nobody is left to play it — the room goes back to a real lobby state.
    // Without this, the game kept "running" forever with everyone watching from
    // the lobby: rules couldn't be changed and new joiners always landed in the
    // ⏳ queue (state was never 'lobby' any more).
    function maybeAbortEmptyGame() {
      if (!isHost || !currentRoom || !roomCode) return;
      const st = currentRoom.state;
      if (st !== 'playing' && st !== 'finished') return;
      const g = currentRoom.game;
      let gd = null;
      if (g === 'undercover') gd = currentRoom.uc;
      else if (g === 'battle') gd = currentRoom.br;
      else if (g === 'race') gd = currentRoom.rc;
      else if (g === 'blur') gd = currentRoom.bg;
      else if (g === 'snapshot') gd = currentRoom.sn;
      else if (g === 'wordbomb') gd = currentRoom.wb;
      else if (g === 'niche') gd = currentRoom.ni;
      else if (g === 'bingo') gd = currentRoom.bi;
      else if (g === 'color') gd = currentRoom.co;
      else if (g === 'hotcold') gd = currentRoom.hc;
      else if (g === 'codenames') gd = currentRoom.cn;
      if (!gd || !gd.gameId) return; // 2P Detective ends via its own buttons
      const seated = Object.values(currentRoom.players || {}).filter(p => p && p.id);
      if (seated.length === 0) return;
      const everyoneOut = seated.every(p => p.outInGame === gd.gameId);
      if (everyoneOut) {
        abortingEmptyGame = true; // watchdogs pause while the reset lands
        resetRoomToLobbyAfterGame().finally(() => { abortingEmptyGame = false; });
      }
    }
    let abortingEmptyGame = false;

    // Queue members get a plain onDisconnect-remove (they hold no seat, nothing to protect)
    function markQueueDisconnect() {
      const ref = database.ref('rooms/' + roomCode + '/queue/' + playerId);
      ref.onDisconnect().remove();
    }
    function cancelQueueDisconnect() {
      try { database.ref('rooms/' + roomCode + '/queue/' + playerId).onDisconnect().cancel(); } catch (e) {}
    }

    async function toggleReady() {
      if (!currentRoom || !currentRoom.players || !currentRoom.players[playerId]) return;
      const newReady = !currentRoom.players[playerId].ready;
      await database.ref('rooms/' + roomCode + '/players/' + playerId + '/ready').set(newReady);
      touchActivity();
    }

    async function leaveRoom(silent = false) {
      if (!silent) {
      showInteraction('Leave Room?', 'Are you sure you want to leave?', [
        { label: 'Cancel', onclick: () => {}, class: 'secondary' },
        { label: 'Leave', onclick: () => { leaveRoom(true); }, class: 'danger' }
      ]);
      return;
    }
      if (roomRef) {
        const leavingRef=roomRef; roomRef=null; leavingRef.off();
        cancelDisconnectTracking();
        cancelQueueDisconnect();
        try { await database.ref('rooms/' + roomCode + '/players/' + playerId).remove(); } catch (e) {}
        try { await database.ref('rooms/' + roomCode + '/queue/' + playerId).remove(); } catch (e) {}
      }
      roomCode = null; isHost = false; currentRoom = null; imQueued = false;
      if(kickRef){kickRef.off();kickRef=null;}
      clearSession();
      showScreen('homepageScreen'); // leaving a room always brings you back home
    }

    // 🗑️ DELETE ACCOUNT (GDPR right to erasure): wipes the Discord-keyed account
    // (profile, stats, avatar, AniList link). The Discord account itself is untouched.
    function openDeleteAccountModal() {
      const m = document.getElementById('deleteAccountModal'); if (m) m.classList.add('show');
    }
    function closeDeleteAccountModal() { const m = document.getElementById('deleteAccountModal'); if (m) m.classList.remove('show'); }
    async function confirmDeleteAccount() {
      if (!currentAccount) return;
      const btn = document.getElementById('deleteAccountBtn');
      btn.disabled = true;
      try {
        if (!window.sakuSessionBridge) throw new Error((l=>l==='fr'?'Service de compte indisponible':l==='es'?'Servicio de cuenta no disponible':'Account service unavailable')((window.SAKU_I18N||{}).lang));
        await window.sakuSessionBridge.deleteAccount();   // V1 : supprime le compte Supabase (pièces, cartes, ventes) + données locales
        sakuSessionClear();
        currentAccount = null;
        if (window.sakuProgressDetach) window.sakuProgressDetach();
      if (window.sakuPlayerDetach) window.sakuPlayerDetach();
      if (window.sakuFriendsDetach) window.sakuFriendsDetach();
      if (window.sakuNotifDetach) window.sakuNotifDetach();
      if (window.sakuReferralDetach) window.sakuReferralDetach();
      if (window.sakuShowcaseDetach) window.sakuShowcaseDetach();
        updateUserButton();
        try { sakuRenderDiscordBox(null); } catch (e) {}
        closeDeleteAccountModal();
        try { closeAuthModal(); } catch (e) {}
        showNotification(t('Account deleted. Goodbye!'), 5000);
      } catch (e) { showNotification('Error: ' + (e && e.message ? e.message : e)); }
      btn.disabled = false;
    }

    // ===== ROOM ACTIVITY TRACKING (auto-close idle rooms) =====
    function touchActivity() {
      if (roomCode) database.ref('rooms/' + roomCode + '/lastActivity').set(Date.now());
    }

    // ===== HOST ADMIN ACTIONS: KICK & TRANSFER HOST =====
    function confirmKickPlayer(pid) {
      if (!isHost || !currentRoom || !currentRoom.players) return;
      const target = currentRoom.players[pid];
      if (!target) return;
      showInteraction('Kick Player?', tPO('kick_q', { n: '<b>' + escapeHtml(String(target.name || 'this player')) + '</b>' }), [
        { label: 'Cancel', onclick: () => { closeInteraction(); }, class: 'secondary' },
        { label: ic('x') + ' Kick', onclick: async () => { closeInteraction(); await kickPlayer(pid); }, class: 'danger' }
      ]);
    }

    async function kickPlayer(pid) {
      if (!isHost || !currentRoom || !roomCode) return;
      // Flag the kick first so the target gets notified, then remove them from the room
      await database.ref('rooms/' + roomCode + '/kicks/' + pid).set(Date.now());
      await database.ref('rooms/' + roomCode + '/players/' + pid).remove();
      touchActivity();
      showNotification('Player kicked from the room.');
    }

    async function handleKicked() {
      if (beingKicked || !roomCode) return;
      beingKicked = true;
      const code = roomCode;
      showNotification('You have been kicked from the room.', 5000);
      try {
        cancelDisconnectTracking();
        cancelQueueDisconnect();
        await database.ref('rooms/' + code + '/kicks/' + playerId).remove();
        await database.ref('rooms/' + code + '/players/' + playerId).remove();
        await database.ref('rooms/' + code + '/queue/' + playerId).remove();
      } catch (e) {}
      if (kickRef) { kickRef.off(); kickRef = null; }
      if (roomRef) { roomRef.off(); roomRef = null; }
      roomCode = null; currentRoom = null; isHost = false; beingKicked = false;
      clearSession();
      closeInteraction();
      showScreen('homepageScreen');
    }

    function confirmTransferHost(pid) {
      if (!isHost || !currentRoom || !currentRoom.players) return;
      const target = currentRoom.players[pid];
      if (!target) return;
      showInteraction('Transfer Host?', tPO('transfer_q', { n: '<b>' + escapeHtml(String(target.name || 'this player')) + '</b>' }), [
        { label: 'Cancel', onclick: () => { closeInteraction(); }, class: 'secondary' },
        { label: ic('crown') + ' Make Host', onclick: async () => { closeInteraction(); await transferHost(pid); }, class: 'warning' }
      ]);
    }

    async function transferHost(pid) {
      if (!isHost || !currentRoom || !roomCode) return;
      // Atomic update: exactly one host at all times
      const updates = {};
      updates['rooms/' + roomCode + '/players/' + playerId + '/isHost'] = false;
      updates['rooms/' + roomCode + '/players/' + pid + '/isHost'] = true;
      await database.ref().update(updates);
      touchActivity();
      showNotification('Host permissions transferred.');
    }

    async function pushGameChat(input) {
      const message = input.value.trim();
      if (!message) return;
      const myName = (currentRoom && currentRoom.players && currentRoom.players[playerId]) ? currentRoom.players[playerId].name : playerName;
      await database.ref('rooms/' + roomCode + '/gameChat').push({ senderId: playerId, senderName: myName, text: message, timestamp: Date.now() });
      touchActivity();
      input.value = '';
    }
    // Room chat renders into the floating chat window (opened with the 💬 button)
    let chatOverlayOpen = false;
    let chatUnread = 0;
    function displayGameChatMessage(msg) {
      const container = document.getElementById('chatOverlayMessages');
      if (!container) return;
      if (container.children.length === 1 && container.children[0].style.textAlign === 'center') container.innerHTML = '';
      const msgDiv = document.createElement('div');
      const sender = (currentRoom && currentRoom.players) ? currentRoom.players[msg.senderId] : null;
      msgDiv.className = 'chat-message' + (msg.senderId === playerId ? ' own' : '');
      msgDiv.innerHTML = `<div class="sender">${avatarCircle(sender ? sender.avatar : null, 'ava-chat')}${escapeHtml(String(msg.senderName || 'Player'))}</div><div class="text">${escapeHtml(String(msg.text || ''))}</div>`;
      container.appendChild(msgDiv); container.scrollTop = container.scrollHeight;
      // 🔴 unread counter on the 💬 button when the window is closed
      if (msg.senderId !== playerId && !chatOverlayOpen) { chatUnread++; updateChatBadge(); }
    }

    function updateChatBadge() {
      const b = document.getElementById('chatUnreadBadge');
      if (b) { b.textContent = chatUnread > 0 ? String(chatUnread) : ''; b.style.display = chatUnread > 0 ? 'flex' : 'none'; }
      // 📱 mirrored badge on the in-game bar's chat button (phone Detective)
      const rb = document.getElementById('chatUnreadBadgeRow');
      if (rb) { rb.textContent = chatUnread > 0 ? String(chatUnread) : ''; rb.style.display = chatUnread > 0 ? 'flex' : 'none'; }
      // 🥷🎴 mirrored badge on the Ninja chat row button (phone)
      const cb = document.getElementById('cnChatBadgeRow');
      if (cb) { cb.textContent = chatUnread > 0 ? String(chatUnread) : ''; cb.style.display = chatUnread > 0 ? 'flex' : 'none'; }
      // 🎭👥 mirrored badge on the Detective Royale chat row button (phone)
      const bb = document.getElementById('brChatUnreadBadgeRow');
      if (bb) { bb.textContent = chatUnread > 0 ? String(chatUnread) : ''; bb.style.display = chatUnread > 0 ? 'flex' : 'none'; }
      // ⚡ mirrored badge on the Wanted! chat row button (phone)
      const xb = document.getElementById('rcChatUnreadBadgeRow');
      if (xb) { xb.textContent = chatUnread > 0 ? String(chatUnread) : ''; xb.style.display = chatUnread > 0 ? 'flex' : 'none'; }
      // 🕵️‍🔍 mirrored badge on the Undercover chat row button (phone)
      const ub = document.getElementById('ucChatUnreadBadgeRow');
      if (ub) { ub.textContent = chatUnread > 0 ? String(chatUnread) : ''; ub.style.display = chatUnread > 0 ? 'flex' : 'none'; }
      // 🎯🔥 mirrored badge on the Cold Case chat row button (phone)
      const hb = document.getElementById('hcChatUnreadBadgeRow');
      if (hb) { hb.textContent = chatUnread > 0 ? String(chatUnread) : ''; hb.style.display = chatUnread > 0 ? 'flex' : 'none'; }
      // 🌀 mirrored badge on the Blur Guess chat row button (phone)
      const gb = document.getElementById('bgChatUnreadBadgeRow');
      if (gb) { gb.textContent = chatUnread > 0 ? String(chatUnread) : ''; gb.style.display = chatUnread > 0 ? 'flex' : 'none'; }
      // 📸 mirrored badge on the Snapshot! chat row button (phone)
      document.querySelectorAll('.wb-bar [data-b=chat] i, .ni-bar [data-b=chat] i, .bi-bar [data-b=chat] i, .co-bar [data-b=chat] i').forEach(i => { i.hidden = !(chatUnread > 0); });
      const cob = document.getElementById('coChatUnreadBadgeRow'); if (cob) { cob.textContent = chatUnread > 0 ? String(chatUnread) : ''; cob.style.display = chatUnread > 0 ? 'flex' : 'none'; }
      const nib = document.getElementById('niChatUnreadBadgeRow'); if (nib) { nib.textContent = chatUnread > 0 ? String(chatUnread) : ''; nib.style.display = chatUnread > 0 ? 'flex' : 'none'; }
      const bib = document.getElementById('biChatUnreadBadgeRow'); if (bib) { bib.textContent = chatUnread > 0 ? String(chatUnread) : ''; bib.style.display = chatUnread > 0 ? 'flex' : 'none'; }
      const wbb = document.getElementById('wbChatUnreadBadgeRow'); // 💣 Wordbomb
      if (wbb) { wbb.textContent = chatUnread > 0 ? String(chatUnread) : ''; wbb.style.display = chatUnread > 0 ? 'flex' : 'none'; }
      const sb = document.getElementById('snChatUnreadBadgeRow');
      if (sb) { sb.textContent = chatUnread > 0 ? String(chatUnread) : ''; sb.style.display = chatUnread > 0 ? 'flex' : 'none'; }
    }
    function toggleChatOverlay() {
      chatOverlayOpen = !chatOverlayOpen;
      const ov = document.getElementById('chatOverlay');
      if (ov) ov.classList.toggle('show', chatOverlayOpen);
      if (chatOverlayOpen) {
        chatUnread = 0; updateChatBadge();
        const c = document.getElementById('chatOverlayMessages');
        if (c) c.scrollTop = c.scrollHeight;
        const inp = document.getElementById('chatOverlayInput');
        if (inp) inp.focus();
      }
    }
    function closeChatOverlay() { if (chatOverlayOpen) toggleChatOverlay(); }
    async function sendOverlayChatMessage() {
      const input = document.getElementById('chatOverlayInput');
      if (input) await pushGameChat(input);
    }

    // ============================================================
    // ===== 🌐 PUBLIC ROOM BROWSER (join room screen) ============
    // ============================================================
    // 👥 b325: "Friends" rooms are listed too, but only those whose host is one of my friends
    let friendRoomsRef = null, pubRoomsRaw = {}, friendRoomsRaw = {};
    function sakuFriendIds() { try { return new Set(((window.sakuFriendsList && window.sakuFriendsList()) || []).map(f => f.id)); } catch (e) { return new Set(); } }
    function mergeRoomLists() {
      const out = {}, fr = sakuFriendIds();
      Object.entries(pubRoomsRaw || {}).forEach(([code, r]) => { if (r && r.visibility === 'public') out[code] = r; });
      if (fr.size) Object.entries(friendRoomsRaw || {}).forEach(([code, r]) => {
        if (!r || !r.players) return;
        const host = Object.values(r.players).find(p => p && p.isHost);
        if (host && host.uid && fr.has(host.uid)) out[code] = Object.assign({}, r, { _friend: true });
      });
      renderPublicRooms(out);
    }
    function startPublicRoomsWatch() {
      if (publicRoomsRef) return;
      publicRoomsRef = database.ref('rooms').orderByChild('visibility').equalTo('public').limitToLast(40);
      publicRoomsRef.on('value', (snap) => { pubRoomsRaw = snap.val() || {}; mergeRoomLists(); });
      if (sakuSeatUid()) {
        if (window.sakuFriendsRefresh) window.sakuFriendsRefresh().then(mergeRoomLists).catch(() => {});
        friendRoomsRef = database.ref('rooms').orderByChild('visibility').equalTo('friends').limitToLast(60);
        friendRoomsRef.on('value', (snap) => { friendRoomsRaw = snap.val() || {}; mergeRoomLists(); }, () => { friendRoomsRaw = {}; });
      }
    }
    function stopPublicRoomsWatch() {
      if (publicRoomsRef) { publicRoomsRef.off(); publicRoomsRef = null; }
      if (friendRoomsRef) { friendRoomsRef.off(); friendRoomsRef = null; }
      friendRoomsRaw = {};
    }
    function refreshPublicRooms() {
      if (!publicRoomsRef) { startPublicRoomsWatch(); return; }
      Promise.all([publicRoomsRef.once('value'), friendRoomsRef ? friendRoomsRef.once('value') : Promise.resolve(null)])
        .then(([a, b]) => { pubRoomsRaw = a.val() || {}; if (b) friendRoomsRaw = b.val() || {}; mergeRoomLists(); showNotification('Room list refreshed'); });
    }
    let publicRoomsCache = {};
    function filterPublicRooms(){renderPublicRooms(publicRoomsCache);}
    function renderPublicRooms(rooms) {
      publicRoomsCache=rooms||{};const list=document.getElementById('publicRoomsList');if(!list)return;
      const tt=s=>window.t?t(s):s, input=document.getElementById('publicRoomsSearch'),select=document.getElementById('publicRoomsGameFilter');
      const search=String(input&&input.value||'').trim().toLocaleLowerCase(),game=String(select&&select.value||'');
      const names={guesswho:'Detective',undercover:'Undercover',battle:'Detective Royale',race:'Wanted!',blur:'Blur Guess',hotcold:'Cold Case',codenames:'Code Names',snapshot:'Snapshot!',wordbomb:'Wordbomb',niche:'Niche!',bingo:'Bingo',color:'Color Guess'};
      const states={lobby:'In the lobby',selection:'Picking characters',playing:'Game in progress',finished:'Game ending'};
      const entries=Object.entries(publicRoomsCache).filter(([,r])=>r&&r.players&&Object.keys(r.players).length>0).map(([code,r])=>{const playerCount=Object.keys(r.players).length,maxP=r.maxPlayers||2,queueCount=Object.keys(r.queue||{}).length;return {code,r,playerCount,maxP,queueCount,joinable:r.state==='lobby'&&playerCount<maxP};}).filter(e=>e.joinable||e.queueCount<QUEUE_MAX).filter(e=>!game||e.r.game===game).filter(e=>!search||[e.code,names[e.r.game]||'',...Object.values(e.r.players).map(p=>p.name||'')].join(' ').toLocaleLowerCase().includes(search)).sort((a,b)=>((b.r._friend?1:0)-(a.r._friend?1:0))||(b.joinable-a.joinable)||((b.r.lastActivity||0)-(a.r.lastActivity||0)));
      const count=document.getElementById('publicRoomsCount');if(count)count.textContent=String(entries.length);list.innerHTML='';
      if(!entries.length){list.innerHTML='<p class="pub-empty">'+escapeHtml(tt(search||game?'No rooms match your search.':'No public rooms open right now.'))+'</p>';return;}
      entries.forEach(({code,r,playerCount,maxP,queueCount,joinable})=>{
        const players=Object.values(r.players||{}),host=players.find(p=>p.isHost)||players[0],namesText=players.slice(0,4).map(p=>p.name||'?').join(', ')+(players.length>4?' +'+(players.length-4):''),card=document.createElement('article');card.className='public-room-card'+(r._friend?' is-friend-room':'');
        const icon=['guesswho','undercover','battle','race','blur','hotcold','codenames','snapshot','wordbomb','niche','bingo','color'].includes(r.game)?'game-'+r.game:'gamepad';
        const button=joinable?tt('Join'):tt('Join queue')+(queueCount?' ('+queueCount+')':'');
        card.innerHTML='<div class="pub-card-head"><span class="pub-game-icon">'+ic(icon)+'</span><span class="pub-title">'+escapeHtml(tt(names[r.game]||'Game'))+'</span>'+(r._friend?'<span class="pub-friend-tag">'+ic('friends')+' '+escapeHtml(tt('Friend'))+'</span>':'')+'<span class="pub-status '+(joinable?'is-open':'')+'">'+escapeHtml(tt(states[r.state]||'In the lobby'))+'</span></div><div class="pub-host">'+escapeHtml(tt('Host'))+' · <b>'+escapeHtml(String(host&&host.name||'?'))+'</b></div><div class="pub-names">'+escapeHtml(namesText)+'</div><div class="pub-card-bottom"><span class="pub-capacity">'+ic('user')+' '+playerCount+' / '+maxP+'</span><span class="pub-code">'+escapeHtml(tt('Code'))+' '+escapeHtml(String(code))+'</span></div>'+(queueCount?'<div class="pub-queue">'+queueCount+' '+escapeHtml(tt('in queue'))+'</div>':'')+'<button type="button" class="pub-join">'+escapeHtml(button)+' <span aria-hidden="true">→</span></button>';
        card.querySelector('.pub-join').addEventListener('click',()=>joinRoomByCode(code));list.appendChild(card);
      });
    }

    // ============================================================
    // ===== 🎭👥 MULTIPLAYER GUESS WHO — BATTLE ROYALE & RACE ====
    // ============================================================
    // Shared board pool: rooms/{code}/characters (same as 2P). Secrets live
    // in br.secrets / rc.targetPid+rc.secretId. ❌ marks are LOCAL notes only
    // (brMarks per opponent color / rcMarks for race) — like myEliminated.
    const BR_COLORS = ['#ff5252', '#40c4ff', '#69f0ae', '#ffd740', '#e040fb', '#ff9e40', '#18ffff', '#ff6e9f'];
    // 👥 In-game participants: seated players who did NOT back out of THIS game
    // (a player who pressed "To Lobby" mid-game spectates from the lobby —
    // the game skips them in rotations and doesn't wait for their answers).
    const brGamePids = (room) => { const r = room || currentRoom; const br = (r && r.br) || {}; return (br.order || []).filter(pid => (r.players || {})[pid] && ((r.players[pid] || {}).outInGame || null) !== br.gameId); };
    const rcHuntersInGame = (room) => { const r = room || currentRoom; const rc = (r && r.rc) || {}; return (rc.hunters || []).filter(pid => (r.players || {})[pid] && ((r.players[pid] || {}).outInGame || null) !== rc.gameId); };
    function brOpponents() {
      return brGamePids().filter(pid => pid !== playerId);
    }
    function brColorOf(pid) {
      const order = ((currentRoom && currentRoom.br && currentRoom.br.order) || []);
      const idx = order.indexOf(pid);
      return BR_COLORS[(idx >= 0 ? idx : 0) % BR_COLORS.length];
    }
    const rcHunters = (room) => { const r = room || currentRoom; return ((r && r.rc && r.rc.hunters) || []).filter(pid => (r.players || {})[pid]); };
    // ❤️ race: hunter with lives left (0 = out, skipped in the rotation)
    const rcLivesOf = (room, pid) => { const r = room || currentRoom; const v = ((r.rc || {}).livesLeft || {})[pid]; return (v == null) ? (((r.settings || {}).raceLives) || RACE_DEFAULT_LIVES) : v; };
    const rcQuestionsOf = (room, pid) => { const r = room || currentRoom; const v = ((r.rc || {}).questionsLeft || {})[pid]; return (v == null) ? (((r.settings || {}).raceQuestions) || RACE_DEFAULT_QUESTIONS) : v; };
    // Active hunters = in the game (not spectating) AND ❤️ lives left
    const rcActiveHunters = (room) => rcHuntersInGame(room).filter(pid => rcLivesOf(room, pid) > 0);
    const rcColorOf = (pid) => { const h = (currentRoom && currentRoom.rc && currentRoom.rc.hunters) || []; const idx = h.indexOf(pid); return BR_COLORS[(idx >= 0 ? idx : 0) % BR_COLORS.length]; };

    // 📜 Append-only game history. Each entry gets its own Firebase push key,
    // so simultaneous writes from different players can NEVER overwrite the
    // history (the old whole-array rewrite used to clobber entries — that's
    // why the battle history looked broken).
    function gameLogPushKey(base) { return database.ref('rooms/' + roomCode + '/' + base + '/log').push().key; }
    function gameLogList(gameData) {
      const raw = (gameData && gameData.log) || {};
      const arr = Array.isArray(raw) ? raw.slice() : Object.values(raw); // arrays = old rooms, push-objects = new
      return arr.filter(e => e && e.txt);
    }

    // ---------- DEAL ----------
    async function multiDeal(game) {
      if (!isHost || !currentRoom) return;
      if (game === 'blur') { await blurDeal(); return; }
      if (game === 'snapshot') { await snDeal(); return; }
      if (game === 'wordbomb') { await wbDeal(); return; }
      if (game === 'niche') { await niDeal(); return; }
      if (game === 'bingo') { await biDeal(); return; }
      if (game === 'color') { await coDeal(); return; }
      if (game === 'race') {
        const pids = Object.keys(currentRoom.players || {});
        const targetPid = pids[Math.floor(Math.random() * pids.length)];
        const hunters = shuffleArray(pids.filter(p => p !== targetPid));
        // ❤️ lives & ❓ question budget per hunter, from the room settings
        const s = currentRoom.settings || {};
        const livesLeft = {}, questionsLeft = {};
        hunters.forEach(h => { livesLeft[h] = s.raceLives || RACE_DEFAULT_LIVES; questionsLeft[h] = s.raceQuestions || RACE_DEFAULT_QUESTIONS; });
        await generateCharacterPool({ restarts: null, rc: { gameId: Date.now(), targetPid, hunters, livesLeft, questionsLeft, turnIdx: 0, secretId: null, question: null, answer: null, guess: null, phase: 'selection' } });
      } else {
        await generateCharacterPool({ restarts: null, br: { gameId: Date.now(), order: [], turnIdx: 0, secrets: {}, points: {}, found: {}, question: null, answers: {}, guess: null, phase: 'selection' } });
      }
    }

    // ---------- SELECTION (shared screen, driven from the main listener) ----------
    function showMultiSelection() {
      if (!currentRoom || !currentRoom.characters) return;
      characters = currentRoom.characters; selectedCharacter = null;
      showScreen('selectionScreen');
      renderCharacterGrid();
      const isRace = currentRoom.game === 'race';
      const targetPid = isRace ? ((currentRoom.rc || {}).targetPid || null) : null;
      const iPick = !isRace || targetPid === playerId;
      const tName = targetPid && currentRoom.players[targetPid] ? currentRoom.players[targetPid].name : '';
      document.querySelector('.selection-header h2').textContent = isRace
        ? (iPick ? 'You are the TARGET — pick the mystery character!' : 'Waiting for the TARGET…')
        : 'Choose Your Secret Character';
      document.querySelector('.selection-header p').textContent = isRace
        ? (iPick ? 'The other players will hunt it — pick well!' : tName + ' is secretly picking the mystery character')
        : 'Everyone picks one — you\'ll all try to guess each other\'s!';
      document.getElementById('confirmSelectionBtn').disabled = true;
      document.getElementById('confirmSelectionBtn').style.display = iPick ? 'inline-block' : 'none';
      document.querySelector('.selection-controls').style.display = iPick ? 'flex' : 'none';
      if (!iPick) document.getElementById('selectionStatus').textContent = tName + ' is picking… the game starts as soon as the choice is made.';
      else if (isRace) document.getElementById('selectionStatus').textContent = 'Pick a character for the others to find';
      else multiSelectionStatusText();
      multiSelectionTick();
    }
    function multiSelectionStatusText() {
      const sels = (currentRoom && currentRoom.selections) || {};
      const seated = Object.keys((currentRoom && currentRoom.players) || {});
      const need = currentRoom.game === 'race' ? [((currentRoom.rc || {}).targetPid || '')] : seated;
      const done = need.filter(pid => sels[pid]).length;
      const el = document.getElementById('selectionStatus');
      if (!el) return;
      if (currentRoom.game === 'race') { /* target-only flow: status set in showMultiSelection */ }
      else if (done >= need.length) el.textContent = 'Everyone picked — dealing!';
      else el.textContent = done + '/' + need.length + ' players picked…' + (sels[playerId] ? ' (you picked ✓)' : '');
    }
    // Called on every snapshot while state === 'selection' (main listener)
    function multiSelectionTick() {
      if (!currentRoom || currentRoom.state !== 'selection') return;
      multiSelectionStatusText();
      const sels = currentRoom.selections || {};
      const seated = Object.keys(currentRoom.players || {});
      // Too few players mid-selection → host cancels back to the lobby
      if (isHost && seated.length < 3) {
        database.ref('rooms/' + roomCode).update({ state: 'lobby', characters: null, selections: null, br: null, rc: null, bg: null, uc: null });
        return;
      }
      if (currentRoom.game === 'battle') {
        const allPicked = seated.every(pid => sels[pid]);
        if (isHost && allPicked) {
          const order = shuffleArray(seated);
          const points = {}; order.forEach(pid => { points[pid] = 0; });
          database.ref('rooms/' + roomCode).update({
            state: 'playing', selections: null,
            'br/secrets': sels, 'br/order': order, 'br/points': points, 'br/phase': 'ask', 'br/turnIdx': 0
          });
        }
      } else { // race
        const rc = currentRoom.rc || {};
        if (isHost && rc.targetPid && sels[rc.targetPid]) {
          database.ref('rooms/' + roomCode).update({
            state: 'playing', selections: null,
            'rc/secretId': sels[rc.targetPid], 'rc/phase': 'ask', 'rc/turnIdx': 0
          });
        }
      }
    }
    function selectTabNoop() {}

    // ---------- TURN HELPERS (battle & race) ----------
    const brTurnPid = (room) => { const r = room || currentRoom; const o = brGamePids(r); return o.length ? o[(((r.br || {}).turnIdx) || 0) % o.length] : null; };
    // Race turns rotate through hunters who still have ❤️ lives (0 lives = out)
    const rcTurnPid = (room) => { const r = room || currentRoom; const h = rcActiveHunters(r); return h.length ? h[(((r.rc || {}).turnIdx) || 0) % h.length] : null; };
    function battleAsk() {
      const inp = document.getElementById('brQuestionInput'); if (!inp) return;
      const text = inp.value.trim(); if (!text) return;
      if (brTurnPid() !== playerId) { showNotification("It's not your turn to ask!"); return; }
      const upd = { question: { by: playerId, text: text.slice(0, 200) }, answers: null, phase: 'answers' };
      upd['log/' + gameLogPushKey('br')] = { k: 'q', txt: playerName + ': "' + text.slice(0, 200) + '"' };
      database.ref('rooms/' + roomCode + '/br').update(upd);
      inp.value = ''; touchActivity();
    }
    // One-line readable summary of who answered what, for the history — the
    // answers node is wiped at every turn end, so it MUST be logged first.
    function brAnswersSummary(br, oPlayers) {
      const players = oPlayers || {};
      const answers = br.answers || {};
      const o = (br.order || []).filter(pid => players[pid]);
      return '"' + (br.question ? br.question.text : '?') + '" → ' + o.filter(pid => br.question && pid !== br.question.by)
        .map(pid => ((players[pid] || {}).name || '?') + ' ' + (answers[pid] === 'YES' ? 'YES' : answers[pid] === 'NO' ? 'NO' : '…'))
        .join(' · ');
    }
    function battleAnswer(v) {
      const br = (currentRoom && currentRoom.br) || {};
      if (!br.question || br.question.by === playerId) return;
      database.ref('rooms/' + roomCode + '/br/answers/' + playerId).set(v); touchActivity();
    }
    function battleNextTurn() {
      const br = (currentRoom && currentRoom.br) || {};
      if (br.phase !== 'answers') return;
      const o = (br.order || []).filter(pid => (currentRoom.players || {})[pid]);
      if (!o.length) return;
      const upd = { question: null, answers: null, phase: 'ask', turnIdx: ((br.turnIdx || 0) + 1) % o.length };
      // 📜 keep the answers in the history before wiping them
      if (br.question) upd['log/' + gameLogPushKey('br')] = { k: 'ans', txt: brAnswersSummary(br, currentRoom.players) };
      database.ref('rooms/' + roomCode + '/br').update(upd);
      touchActivity();
    }
    function battleAllAnswersIn() {
      const br = (currentRoom && currentRoom.br) || {};
      if (!br.question) return false;
      const need = brGamePids().filter(pid => pid !== br.question.by && !(currentRoom.players[pid] || {}).dcAt);
      return need.every(pid => (br.answers || {})[pid]);
    }
    // HOST watchdog: advance on a vanished asker/answers, resolve guesses, end checks
    function battleWatchdog() {
      const br = (currentRoom && currentRoom.br) || {};
      if (br.phase === 'over' || brWatchBusy || abortingEmptyGame) return;
      const players = currentRoom.players || {};
      const alive = pid => players[pid] && !players[pid].dcAt && (players[pid].outInGame || null) !== br.gameId;
      // Game is pointless with under 2 people still playing → end it
      // (0 players = everyone backed out: the auto-abort handles the lobby reset)
      const parts = brGamePids().filter(pid => alive(pid));
      if (parts.length === 0) return;
      if (parts.length < 2) {
        database.ref('rooms/' + roomCode).update({ 'br/phase': 'over', state: 'finished' });
        return;
      }
      // A guess is pending → resolve it
      if (br.guess) {
        const gs = br.guess;
        brWatchBusy = true;
        try {
          const correct = gs.charId === (br.secrets || {})[gs.target];
          const unfoundAlive = brGamePids().filter(pid => alive(pid) && !(br.found || {})[pid] && pid !== gs.target).length;
          const pts = correct ? (unfoundAlive + 1) * 100 : 0;
          const name = (players[gs.by] || {}).name || '?';
          const tName = (players[gs.target] || {}).name || '?';
          const charName = ((currentRoom.characters || []).find(c => c.id === gs.charId) || {}).name || '?';
          const upd = { 'br/guess': null, 'br/phase': 'ask', 'br/question': null, 'br/answers': null };
          // 📜 a guess interrupted a live Q&A — keep those answers in the history too
          if (br.question) upd['br/log/' + gameLogPushKey('br')] = { k: 'ans', txt: brAnswersSummary(br, players) };
          upd['br/log/' + gameLogPushKey('br')] = correct
            ? { k: 'find', txt: tPO('found_secret', { a: name, n: tName }) + ' ' + charName + '! (+' + pts + ' pts)' }
            : { k: 'miss', txt: name + ' wrongly guessed ' + charName + ' for ' + tName + '…' };
          const o = brGamePids();
          upd['br/turnIdx'] = ((br.turnIdx || 0) + 1) % Math.max(o.length, 1);
          if (correct) {
            upd['br/found/' + gs.target] = { by: gs.by, pts };
            upd['br/points/' + gs.by] = ((br.points || {})[gs.by] || 0) + pts;
            // End? Only 0 or 1 unfound secret left among players still in the game
            const stillUnfound = o.filter(pid => alive(pid) && pid !== gs.target && !(br.found || {})[pid]);
            if (stillUnfound.length <= 1) { upd['br/phase'] = 'over'; upd.state = 'finished'; }
          }
          database.ref('rooms/' + roomCode).update(upd);
        } finally { brWatchBusy = false; }
        return;
      }
      // Current asker vanished → skip their turn (works in both phases)
      const turnPid = brTurnPid();
      if (turnPid && !alive(turnPid) && seatsConnectedCount() >= 2) {
        const o = brGamePids();
        // 📜 even a skipped turn keeps any answers already given (marked asker-gone)
        const upd = { question: null, answers: null, phase: 'ask', turnIdx: ((br.turnIdx || 0) + 1) % Math.max(o.length, 1) };
        if (br.question) upd['log/' + gameLogPushKey('br')] = { k: 'ans', txt: brAnswersSummary(br, players) };
        database.ref('rooms/' + roomCode + '/br').update(upd);
      }
    }
    function seatsConnectedCount() { return Object.keys((currentRoom && currentRoom.players) || {}).filter(pid => !(currentRoom.players[pid] || {}).dcAt).length; }

    // 🎨 Every opponent has their OWN board — switch with the color chips.
    // The board I'm viewing is the "active board"; if its owner leaves or a
    // new deal starts, fall back to the first opponent.
    function brEnsureActiveBoard() {
      const opps = brOpponents();
      if (!brActiveBoard || opps.indexOf(brActiveBoard) === -1) brActiveBoard = opps[0] || null;
      return brActiveBoard;
    }

    // Guessing happens ON someone's board: in 🎯 mode, clicking a card =
    // "THIS card is the active board owner's secret".
    async function battleGuess(charId) {
      const br = (currentRoom && currentRoom.br) || {};
      const players = currentRoom.players || {};
      if (!players[playerId]) return; // 👀 spectators watch, never guess
      const target = brEnsureActiveBoard();
      if (!target || !players[target]) { showNotification('No opponent board to guess on!'); return; }
      if ((br.found || {})[target]) { showNotification(tPO('secret_already', { n: (players[target].name || '?') })); return; }
      const charName = ((currentRoom.characters || []).find(c => c.id === charId) || {}).name || '?';
      const nameOf = escapeHtml(String(players[target].name || '?'));
      showInteraction(ic('target') + ' Make a guess?', tPO('think_secret', { n: '<b>' + nameOf + '</b>', c: '<b>' + escapeHtml(charName) + '</b>' }) + '<br><small>This uses your turn — right or wrong.</small>', [
        { label: 'Cancel', onclick: () => { closeInteraction(); }, class: 'secondary' },
        { label: ic('target') + ' Guess!', onclick: async () => {
          closeInteraction();
          brGuessMode = false;
          await database.ref('rooms/' + roomCode + '/br/guess').set({ by: playerId, target: target, charId: charId });
          touchActivity();
        }, class: 'warning' }
      ]);
    }
    function battleToggleGuess() {
      const br = (currentRoom && currentRoom.br) || {};
      if (br.phase === 'over') return;
      if (brTurnPid() !== playerId) { showNotification("You can guess on your turn only!"); return; }
      if (brGuessMode) { brGuessMode = false; }
      else {
        const target = brEnsureActiveBoard();
        if (!target) { showNotification('No opponent to guess!'); return; }
        if ((br.found || {})[target]) { showNotification('That secret is already found — switch to another board!'); return; }
        brGuessMode = true;
        showNotification(tPO('guess_mode', { n: ((currentRoom.players[target] || {}).name || '?') }));
      }
      renderBattleBoard();
    }
    function battleClearMarks() {
      // Clears only the board you're viewing — each board keeps its own ❌
      const pid = brEnsureActiveBoard();
      if (pid && brMarks[pid]) { brMarks[pid] = {}; showNotification('Eliminated cards restored!'); }
      renderBattleBoard();
    }
    function brToggleMark(charId) {
      const pid = brEnsureActiveBoard();
      if (!pid) { showNotification('No opponent board selected!'); return; }
      if (!brMarks[pid]) brMarks[pid] = {};
      if (brMarks[pid][charId]) delete brMarks[pid][charId]; else brMarks[pid][charId] = true;
      renderBattleBoard();
    }

    // ---------- BATTLE ROYALE RENDER ----------
    function updateBattle() {
      const br = currentRoom.br || {};
      const players = currentRoom.players || {};
      const turnPid = brTurnPid();
      const turnName = (players[turnPid] || {}).name || '—';
      const phaseNames = { ask: 'Question time', answers: 'Answering…', over: 'Game over' };
      const phaseIcons = { ask: 'chat', answers: 'hand', over: 'flag' };
      document.getElementById('brTurnBadge').innerHTML = br.phase === 'over' ? ic('flag') + ' ' + (window.t ? t('Finished') : 'Finished') : (ic('mic') + ' ' + (window.t ? t('Turn:') : 'Turn:') + ' ' + escapeHtml(String(turnName)) + (turnPid === playerId ? sakuYouTag() : ''));
      document.getElementById('brPhaseBadge').innerHTML = phaseNames[br.phase] ? ic(phaseIcons[br.phase]) + ' ' + phaseNames[br.phase] : '';
      // New deal? Local notes (❌ marks per board + active board) start fresh
      if (br.gameId && br.gameId !== lastBrGameId) { lastBrGameId = br.gameId; brMarks = {}; brGuessMode = false; brActiveBoard = null; }
      // 🎨 Opponent color chips = BOARD SWITCHERS — one glowing board per player
      const opps = brOpponents();
      brEnsureActiveBoard();
      const chips = document.getElementById('brChips');
      chips.innerHTML = '';
      opps.forEach(pid => {
        const p = players[pid];
        const col = brColorOf(pid);
        const chip = document.createElement('button');
        chip.className = 'br-chip' + (brActiveBoard === pid ? ' sel' : '');
        chip.style.setProperty('--c', col);
        chip.title = tPO('switch_board', { n: ((p && p.name) || '?') });
        chip.innerHTML = `${avatarCircle(p.avatar, 'ava-chat')}<span class="chip-name">${escapeHtml(String(p.name || '?'))}</span><span class="chip-pts">${(br.points || {})[pid] || 0} pts</span>${(br.found || {})[pid] ? '<span class="chip-state">' + ic('search') + ' found</span>' : ''}${(p.dcAt ? '<span class="chip-state">away</span>' : '')}${turnPid === pid && br.phase !== 'over' ? '<span class="chip-state">' + ic('mic') + '</span>' : ''}`;
        chip.addEventListener('click', () => { brActiveBoard = pid; updateBattle(); });
        chips.appendChild(chip);
      });
      // My secret + my points
      const myChar = (currentRoom.characters || []).find(c => c.id === (br.secrets || {})[playerId]);
      const iAmFound = !!(br.found || {})[playerId];
      document.getElementById('brMySecretImg').src = myChar ? myChar.image : '';
      document.getElementById('brMySecretName').textContent = (myChar ? myChar.name : '—') + (iAmFound ? ' · FOUND!' : '');
      document.getElementById('brMyPoints').textContent = ((br.points || {})[playerId] || 0) + ' pts';
      renderBattleBoard(); renderBattleQA(); renderBattleLog();
      if (br.phase === 'over') renderMultiEnd('battle'); else document.getElementById('multiEndScreen').classList.remove('show');
    }
    function renderBattleBoard() {
      const board = document.getElementById('brBoard'); if (!board || !currentRoom) return;
      const br = currentRoom.br || {};
      const players = currentRoom.players || {};
      // 🎨 The whole board wears the ACTIVE PLAYER's color (border + glow), so
      // you can never mix up whose tracking notes you're editing.
      const active = brEnsureActiveBoard();
      const col = active ? brColorOf(active) : '#2a2a4a';
      board.className = 'board br-fenced' + (brGuessMode ? ' guessing' : '');
      board.style.setProperty('--boardc', col);
      board.innerHTML = '';
      const title = document.getElementById('brBoardTitle');
      if (title) title.innerHTML = active
        ? ic('palette') + ' ' + tPO('pos_board', { n: '<span style="color:' + col + '">' + escapeHtml(String((players[active] || {}).name || '?')) + '</span>' }) + (brGuessMode ? ' — ' + ic('target') + ' click their secret!' : ' — ' + ic('x') + ' tap cards to eliminate')
        : 'All Characters';
      const foundSet = {}; // charIds that are someone's revealed secret
      const secrets = br.secrets || {};
      Object.keys(br.found || {}).forEach(pid => { if (secrets[pid] != null) foundSet[secrets[pid]] = pid; });
      (currentRoom.characters || []).forEach(char => {
        const card = document.createElement('div'); card.className = 'card';
        if (foundSet[char.id] != null) { card.classList.add('br-found'); card.style.setProperty('--c', brColorOf(foundSet[char.id])); }
        // ❌ marked cards are COMPLETELY ELIMINATED — same greyed-dark look
        // with a big ✕ as in the 1v1 Detective. Tap the card again to undo.
        // Only the active board's eliminations are shown (one board = one color).
        if (active && brMarks[active] && brMarks[active][char.id]) card.classList.add('eliminated');
        const img = document.createElement('img'); img.className = 'card-img'; img.src = char.image || ''; img.alt = char.name || ''; card.appendChild(img);
        const info = document.createElement('div'); info.className = 'card-info';
        info.innerHTML = `<div class="card-name">${sakuSafeName(char.name, 'Unknown')}</div>${sakuHomonymSeries(char, currentRoom.characters)}`;
        card.appendChild(info);
        card.addEventListener('click', () => {
          if (brGuessMode) battleGuess(char.id);
          else brToggleMark(char.id);
        });
        board.appendChild(card);
      });
    }
    function renderBattleQA() {
      const area = document.getElementById('brQuestionArea'); if (!area || !currentRoom) return;
      const br = currentRoom.br || {};
      const players = currentRoom.players || {};
      if (br.phase === 'over') { area.innerHTML = '<div class="question-display"><div class="text">Game over — check the results!</div></div>'; return; }
      const turnPid = brTurnPid();
      const turnName = (players[turnPid] || {}).name || '?';
      if (!br.question) {
        area.innerHTML = turnPid === playerId
          ? `<div class="question-form"><input type="text" id="brQuestionInput" placeholder="Ask a yes/no question to EVERYONE…" maxlength="200"><button class="success" onclick="battleAsk()">Ask</button></div><div class="uc-hint-line">…or use the Guess button below the board to find a secret.</div>`
          : `<div class="question-display"><div class="label">Waiting…</div><div class="text"><b>${escapeHtml(turnName)}</b> is thinking of a question…</div></div>`;
        const inp = document.getElementById('brQuestionInput');
        if (inp) inp.addEventListener('keypress', (e) => { if (e.key === 'Enter') battleAsk(); });
        return;
      }
      const q = br.question;
      const answers = br.answers || {};
      const myAnswer = answers[playerId];
      const answerers = brGamePids().filter(pid => pid !== q.by);
      const answerChips = answerers.map(pid => {
        const a = answers[pid];
        return `<span class="qa-ans" style="--c:${brColorOf(pid)}">${avatarCircle(players[pid].avatar, 'ava-chat')}${escapeHtml(String(players[pid].name || '?'))} ${a ? (a === 'YES' ? '<span class="qa-yes">' + ic('check') + ' YES</span>' : '<span class="qa-no">' + ic('x') + ' NO</span>') : '<span style="color:var(--muted)">…</span>'}</span>`;
      }).join('');
      const allIn = battleAllAnswersIn();
      let bottom = '';
      if (q.by === playerId) {
        bottom = allIn ? `<button class="success full" onclick="battleNextTurn()">Next turn</button>` : `<div class="uc-hint-line">Waiting for everyone's answers…</div>`;
      } else if (!myAnswer) {
        bottom = `<div class="answer-buttons"><button class="success" onclick="battleAnswer('YES')">${ic('check')} YES</button><button class="danger" onclick="battleAnswer('NO')">${ic('x')} NO</button></div>`;
      } else {
        bottom = `<div class="uc-hint-line">You answered <b>${myAnswer}</b> — ${allIn ? 'everyone is in!' : 'waiting for the others…'} (you can guess on your turn)</div>`;
      }
      area.innerHTML = `<div class="question-display"><div class="label">${q.by === playerId ? 'Your question' : escapeHtml((players[q.by] || {}).name || '?') + ' asks EVERYONE'}</div><div class="text">${escapeHtml(String(q.text || ''))}</div><div class="qa-answers">${answerChips}</div>${bottom}</div>`;
    }
    function renderBattleLog() {
      const logEl = document.getElementById('brLog'); if (!logEl || !currentRoom) return;
      const log = gameLogList(currentRoom.br);
      if (log.length === 0) { logEl.innerHTML = '<p style="text-align:center;color:var(--muted);">Nothing yet</p>'; return; }
      logEl.innerHTML = '';
      log.slice(-60).reverse().forEach(e => {
        const d = document.createElement('div');
        d.className = 'br-log-' + (e.k === 'find' ? 'find' : e.k === 'miss' ? 'miss' : e.k === 'q' ? 'q' : 'info');
        d.textContent = e.txt;
        logEl.appendChild(d);
      });
    }

    // ---------- RACE ----------
    function raceAsk() {
      const inp = document.getElementById('rcQuestionInput'); if (!inp) return;
      const text = inp.value.trim(); if (!text) return;
      if (rcTurnPid() !== playerId) { showNotification("It's not your turn to ask!"); return; }
      const left = rcQuestionsOf(currentRoom, playerId);
      if (left <= 0) { showNotification('You have used all your questions — you can only guess or pass!'); return; }
      const upd = { question: { by: playerId, text: text.slice(0, 200) }, answer: null, phase: 'answers' };
      upd['questionsLeft/' + playerId] = left - 1;
      upd['log/' + gameLogPushKey('rc')] = { k: 'q', txt: playerName + ': "' + text.slice(0, 200) + '" (' + (left - 1) + ' questions left)' };
      database.ref('rooms/' + roomCode + '/rc').update(upd);
      inp.value = ''; touchActivity();
    }
    function raceAnswer(v) {
      const rc = (currentRoom && currentRoom.rc) || {};
      if (rc.targetPid !== playerId) return;
      database.ref('rooms/' + roomCode + '/rc/answer').set(v); touchActivity();
    }
    function raceNextTurn() {
      const rc = (currentRoom && currentRoom.rc) || {};
      if (rc.phase !== 'answers' || !rc.answer) return;
      const h = rcActiveHunters();
      if (!h.length) return;
      const upd = { question: null, answer: null, phase: 'ask', turnIdx: ((rc.turnIdx || 0) + 1) % h.length };
      // 📜 keep the question + answer in the history before wiping them
      if (rc.question) upd['log/' + gameLogPushKey('rc')] = { k: 'ans', txt: 'Target answered ' + (rc.answer === 'YES' ? 'YES' : 'NO') + ' to "' + rc.question.text + '"' };
      database.ref('rooms/' + roomCode + '/rc').update(upd);
      touchActivity();
    }
    // A hunter with no questions left may simply pass their turn
    function racePassTurn() {
      const rc = (currentRoom && currentRoom.rc) || {};
      if (rc.phase !== 'ask' || rc.question) return;
      if (rcTurnPid() !== playerId) return;
      if (rcQuestionsOf(currentRoom, playerId) > 0) return; // can still ask — no passing
      const h = rcActiveHunters();
      if (!h.length) return;
      const upd = { phase: 'ask', turnIdx: ((rc.turnIdx || 0) + 1) % h.length };
      upd['log/' + gameLogPushKey('rc')] = { k: 'info', txt: playerName + ' passed (out of questions)' };
      database.ref('rooms/' + roomCode + '/rc').update(upd);
      touchActivity();
    }
    function raceWatchdog() {
      const rc = (currentRoom && currentRoom.rc) || {};
      if (rc.phase === 'over' || rcWatchBusy || abortingEmptyGame) return;
      const players = currentRoom.players || {};
      const alive = pid => players[pid] && !players[pid].dcAt;
      // Target gone (left the room OR backed out to the lobby) → game over
      if (!players[rc.targetPid] || (players[rc.targetPid].outInGame || null) === rc.gameId) {
        database.ref('rooms/' + roomCode).update({ 'rc/phase': 'over', 'rc/winner': null, 'rc/endReason': 'target-left', state: 'finished' });
        return;
      }
      // No hunters left → over
      if (rcHunters().length === 0) {
        database.ref('rooms/' + roomCode).update({ 'rc/phase': 'over', 'rc/winner': null, 'rc/endReason': 'hunters-left', state: 'finished' });
        return;
      }
      // 💀 ALL hunters out of lives → the TARGET wins!
      if (rcActiveHunters().length === 0) {
        const upd = { 'rc/phase': 'over', 'rc/winner': rc.targetPid, 'rc/endReason': 'hunters-out', state: 'finished' };
        upd['rc/log/' + gameLogPushKey('rc')] = { k: 'info', txt: 'All hunters are out of lives — the TARGET wins!' };
        database.ref('rooms/' + roomCode).update(upd);
        return;
      }
      // Pending hunter guess → resolve. 🆓 Guesses are FREE now: they live
      // OUTSIDE the question flow — a wrong guess only costs a ❤️, it never
      // eats the turn, wipes the current question or skips anyone.
      if (rc.guess) {
        rcWatchBusy = true;
        try {
          const correct = rc.guess.charId === rc.secretId;
          const name = (players[rc.guess.by] || {}).name || '?';
          const charName = ((currentRoom.characters || []).find(c => c.id === rc.guess.charId) || {}).name || '?';
          const upd = { 'rc/guess': null };
          if (correct) {
            upd['rc/phase'] = 'over'; upd['rc/winner'] = rc.guess.by; upd.state = 'finished';
            upd['rc/log/' + gameLogPushKey('rc')] = { k: 'find', txt: name + ' FOUND the mystery character: ' + charName + '!' };
          } else {
            const left = Math.max(0, rcLivesOf(currentRoom, rc.guess.by) - 1);
            upd['rc/livesLeft/' + rc.guess.by] = left;
            upd['rc/log/' + gameLogPushKey('rc')] = left > 0
              ? { k: 'miss', txt: name + ' tried ' + charName + ' — wrong! ' + left + ' lives left' }
              : { k: 'miss', txt: name + ' tried ' + charName + ' — wrong… and is OUT of lives!' };
          }
          database.ref('rooms/' + roomCode).update(upd);
        } finally { rcWatchBusy = false; }
        return;
      }
      const turnPid = rcTurnPid();
      if (turnPid && !alive(turnPid)) {
        const h = rcActiveHunters();
        database.ref('rooms/' + roomCode + '/rc').update({ question: null, answer: null, phase: 'ask', turnIdx: ((rc.turnIdx || 0) + 1) % Math.max(h.length, 1) });
      }
    }
    async function raceGuess(charId) {
      const rc = (currentRoom && currentRoom.rc) || {};
      if (rc.phase === 'over') return;
      if (rc.targetPid === playerId || !rcHuntersInGame().includes(playerId)) return;
      if (rcLivesOf(currentRoom, playerId) <= 0) { showNotification('You have no lives left!'); return; }
      const charName = ((currentRoom.characters || []).find(c => c.id === charId) || {}).name || '?';
      const livesTxt = tPO('lives_left', { x: '<b>' + rcLivesOf(currentRoom, playerId) + '</b>' });
      showInteraction(ic('target') + ' Make a guess?', tPO('guess_q', { n: '<b>' + escapeHtml(charName) + '</b>' }) + '<br><small>Free guess — allowed at ANY moment, even off-turn.<br>' + livesTxt + '</small>', [
        { label: 'Cancel', onclick: () => { closeInteraction(); }, class: 'secondary' },
        { label: ic('target') + ' Guess!', onclick: async () => {
          closeInteraction();
          // ⚡ First-come-first-served: the transaction ONLY lands the guess if the
          // slot is empty — with free guessing, two hunters can click at the same
          // time and nobody's guess may be overwritten (or skipped from the log).
          try {
            const res = await database.ref('rooms/' + roomCode + '/rc/guess').transaction(cur => (cur == null ? { by: playerId, charId: charId } : undefined));
            if (res && res.committed) {
              rcGuessMode = false; renderRaceBoard(); touchActivity();
            } else {
              showNotification('Someone else\'s guess is being resolved — try again in a second!');
            }
          } catch (e) {
            // Older builds / no-transaction fallback: simple set still beats nothing
            await database.ref('rooms/' + roomCode + '/rc/guess').set({ by: playerId, charId: charId });
            rcGuessMode = false; renderRaceBoard(); touchActivity();
          }
        }, class: 'warning' }
      ]);
    }
    function raceToggleGuess() {
      const rc = (currentRoom && currentRoom.rc) || {};
      if (rc.phase === 'over') return;
      if (rc.targetPid === playerId) { showNotification('You are the TARGET — the hunters do the guessing!'); return; }
      if (!rcHuntersInGame().includes(playerId)) { showNotification('You are not in this hunt — sit back and watch!'); return; }
      if (rcLivesOf(currentRoom, playerId) <= 0) { showNotification('You are out of lives — watch the others hunt!'); return; }
      // 🆓 Guesses are FREE — anyone can shoot at any moment, even off-turn.
      // Questions stay turn-by-turn; only a WRONG guess costs 1 ❤️.
      rcGuessMode = !rcGuessMode;
      if (rcGuessMode) showNotification('Guess mode: click the card you think is the mystery character! (any time — wrong = -1 life)');
      renderRaceBoard();
    }
    function raceClearMarks() { rcMarks = {}; showNotification('Eliminated cards restored!'); renderRaceBoard(); }
    function updateRace() {
      const rc = currentRoom.rc || {};
      const players = currentRoom.players || {};
      const isTarget = rc.targetPid === playerId;
      const targetName = (players[rc.targetPid] || {}).name || '?';
      // New deal? Local notes (❌ marks) start fresh
      if (rc.gameId && rc.gameId !== lastRcGameId) { lastRcGameId = rc.gameId; rcMarks = {}; rcGuessMode = false; }
      const turnPid = rcTurnPid();
      const turnName = (players[turnPid] || {}).name || '—';
      document.getElementById('rcTurnBadge').innerHTML = rc.phase === 'over' ? ic('flag') + ' ' + (window.t ? t('Finished') : 'Finished') : (ic('mic') + ' ' + (window.t ? t('Turn:') : 'Turn:') + ' ' + escapeHtml(String(turnName)) + (turnPid === playerId ? sakuYouTag() : ''));
      document.getElementById('rcPhaseBadge').innerHTML = rc.phase === 'over' ? ic('flag') + ' Game over' : (rc.question ? ic('hand') + ' Target answering…' : ic('chat') + ' Question time');
      // Banner: target sees their own secret; hunters see the mystery card
      const banner = document.getElementById('rcBanner');
      if (isTarget) {
        const myChar = (currentRoom.characters || []).find(c => c.id === rc.secretId);
        banner.classList.remove('br-hide');
        banner.onclick = () => banner.classList.toggle('br-hide');
        banner.innerHTML = `<img src="${myChar ? sakuSafeImg(myChar.image) : ''}" alt=""><div class="br-mysecret-info"><div class="br-mysecret-label">${ic('target')} You are the TARGET — answer questions honestly (tap to hide)</div><div class="br-mysecret-name">${myChar ? sakuSafeName(myChar.name) : '—'}</div></div>`;
      } else {
        banner.onclick = null;
        banner.innerHTML = `<div class="br-mysecret-info"><div class="br-mysecret-label">${ic('bolt')} RACE — mystery character</div><div class="br-mysecret-name">${tPO('hunt_secret', { n: '<b style="color:var(--warning)">' + escapeHtml(targetName) + '</b>' })}</div></div>`;
      }
      renderRaceBoard(); renderRaceQA(); renderRaceLog(); renderRcHuntersBar();
      if (rc.phase === 'over') renderMultiEnd('race'); else document.getElementById('multiEndScreen').classList.remove('show');
    }
    // ❤️❓ Custom bar: every hunter's lives & remaining questions
    function renderRcHuntersBar() {
      const bar = document.getElementById('rcHuntersBar'); if (!bar || !currentRoom) return;
      const rc = currentRoom.rc || {};
      const players = currentRoom.players || {};
      const hunters = rcHunters();
      if (!hunters.length) { bar.innerHTML = ''; return; }
      const turnPid = rcTurnPid();
      bar.innerHTML = '';
      hunters.forEach(pid => {
        const p = players[pid] || {};
        const lives = rcLivesOf(currentRoom, pid);
        const qs = rcQuestionsOf(currentRoom, pid);
        const spectating = (p.outInGame || null) === rc.gameId;
        const maxLives = Math.max(lives, ((currentRoom.settings || {}).raceLives) || RACE_DEFAULT_LIVES);
        const out = lives <= 0 || spectating;
        const chip = document.createElement('div');
        chip.className = 'rc-hunter' + (out ? ' out' : '') + (turnPid === pid && !out && rc.phase !== 'over' ? ' turn' : '');
        chip.style.setProperty('--c', rcColorOf(pid));
        const hearts = ic('heart').repeat(lives) + ic('heart', 'ic-off').repeat(Math.max(0, maxLives - lives));
        const livesTxt = spectating ? '—' : (lives <= 0 ? ic('skull') : hearts);
        chip.innerHTML = `${avatarCircle(p.avatar, 'ava-chat')}<span class="rc-hunter-name">${escapeHtml(String(p.name || '?'))}${pid === playerId ? sakuYouTag() : ''}</span><span class="rc-hunter-res" title="Lives (wrong guesses allowed)">${livesTxt}</span><span class="rc-hunter-res" title="Questions left">${ic('help')}${qs}</span>${turnPid === pid && !out && rc.phase !== 'over' ? '<span class="rc-hunter-turn">' + ic('mic') + '</span>' : ''}`;
        bar.appendChild(chip);
      });
    }
    function renderRaceBoard() {
      const board = document.getElementById('rcBoard'); if (!board || !currentRoom) return;
      board.className = 'board' + (rcGuessMode ? ' guessing' : '');
      board.innerHTML = '';
      (currentRoom.characters || []).forEach(char => {
        const card = document.createElement('div'); card.className = 'card';
        if (rcMarks[char.id]) card.classList.add('eliminated');
        const img = document.createElement('img'); img.className = 'card-img'; img.src = char.image || ''; img.alt = char.name || ''; card.appendChild(img);
        const info = document.createElement('div'); info.className = 'card-info';
        info.innerHTML = `<div class="card-name">${sakuSafeName(char.name, 'Unknown')}</div>${sakuHomonymSeries(char, currentRoom.characters)}`;
        card.appendChild(info);
        card.addEventListener('click', () => { rcGuessMode ? raceGuess(char.id) : (rcMarks[char.id] ? delete rcMarks[char.id] : rcMarks[char.id] = true, renderRaceBoard()); });
        board.appendChild(card);
      });
    }
    function renderRaceQA() {
      const area = document.getElementById('rcQuestionArea'); if (!area || !currentRoom) return;
      const rc = currentRoom.rc || {};
      const players = currentRoom.players || {};
      if (rc.phase === 'over') { area.innerHTML = '<div class="question-display"><div class="text">Game over — check the results!</div></div>'; return; }
      const isTarget = rc.targetPid === playerId;
      const targetName = (players[rc.targetPid] || {}).name || '?';
      const turnPid = rcTurnPid();
      const turnName = (players[turnPid] || {}).name || '?';
      if (!rc.question) {
        const myLives = isTarget ? 1 : rcLivesOf(currentRoom, playerId);
        const myQs = isTarget ? 0 : rcQuestionsOf(currentRoom, playerId);
        if (isTarget) area.innerHTML = `<div class="question-display"><div class="text">${ic('target')} ${tPO('wait_question', { n: '<b>' + escapeHtml(turnName) + '</b>' })}</div></div>`;
        else if (myLives <= 0) area.innerHTML = `<div class="question-display"><div class="label">${ic('skull')} Out of lives</div><div class="text">You guessed wrong too many times — watch the others hunt!</div></div>`;
        else if (turnPid === playerId) {
          if (myQs > 0) area.innerHTML = `<div class="question-form"><input type="text" id="rcQuestionInput" placeholder="Ask the target a yes/no question…" maxlength="200"><button class="success" onclick="raceAsk()">Ask</button></div><div class="uc-hint-line">${ic('help')} ${myQs} questions left · ${ic('heart')} ${myLives} lives · guessing is FREE — anytime, even off-turn (wrong = -1 life).</div>`;
          else area.innerHTML = `<div class="question-display"><div class="label">No questions left!</div><div class="text">You can't ask anymore — <b>guess</b> the mystery character… or pass:</div><button class="secondary full" onclick="racePassTurn()" style="margin-top:8px">Pass my turn</button></div>`;
        }
        else area.innerHTML = `<div class="question-display"><div class="label">Waiting…</div><div class="text"><b>${escapeHtml(turnName)}</b> is thinking of a question…</div><div class="uc-hint-line">Free guess at ANY moment — wrong guess = -1 life (${rcLivesOf(currentRoom, playerId)} left)</div></div>`;
        const inp = document.getElementById('rcQuestionInput');
        if (inp) inp.addEventListener('keypress', (e) => { if (e.key === 'Enter') raceAsk(); });
        return;
      }
      const q = rc.question;
      let bottom = '';
      if (!rc.answer) {
        if (isTarget) bottom = `<div class="answer-buttons"><button class="success" onclick="raceAnswer('YES')">${ic('check')} YES</button><button class="danger" onclick="raceAnswer('NO')">${ic('x')} NO</button></div>`;
        else bottom = `<div class="uc-hint-line">${tPO('wait_answer', { n: '<b>' + escapeHtml(targetName) + '</b>' })}</div>`;
      } else {
        bottom = `<div class="uc-hint-line" style="font-size:1rem">Answer: ${rc.answer === 'YES' ? '<span class="qa-yes" style="font-weight:800">' + ic('check') + ' YES</span>' : '<span class="qa-no" style="font-weight:800">' + ic('x') + ' NO</span>'}</div>`;
        if (q.by === playerId) bottom += `<button class="success full" onclick="raceNextTurn()" style="margin-top:8px">Next turn</button>`;
      }
      area.innerHTML = `<div class="question-display"><div class="label">${escapeHtml((players[q.by] || {}).name || '?')} asks the target</div><div class="text">${escapeHtml(String(q.text || ''))}</div>${bottom}</div>`;
    }
    function renderRaceLog() {
      const logEl = document.getElementById('rcLog'); if (!logEl || !currentRoom) return;
      const log = gameLogList(currentRoom.rc);
      if (log.length === 0) { logEl.innerHTML = '<p style="text-align:center;color:var(--muted);">Nothing yet</p>'; return; }
      logEl.innerHTML = '';
      log.slice(-60).reverse().forEach(e => {
        const d = document.createElement('div');
        d.className = 'br-log-' + (e.k === 'find' ? 'find' : e.k === 'miss' ? 'miss' : e.k === 'q' ? 'q' : 'info');
        d.textContent = e.txt;
        logEl.appendChild(d);
      });
    }

    // ---------- 🌫️ BLUR GUESS ----------
    // Everyone (even solo) watches the same blurred portrait. It clears over
    // BLUR_STAGES stages, one every BLUR_STAGE_SEC seconds (the HOST drives
    // the clock; everyone else's countdown is display-only).
    const bgParticipants = (room) => { const r = room || currentRoom; const bg = (r && r.bg) || {}; return Object.keys((r && r.players) || {}).filter(pid => (((r.players[pid]) || {}).outInGame || null) !== bg.gameId); };

    // The ⏱ timer for one blur stage, from the room settings (host can tune
    // it mid-game in ⚙️; next stage/*next round* uses the new value).
    function bgStageMs() {
      const v = ((currentRoom && currentRoom.settings) || {}).bgStageSec;
      if (v === 0) return SAKU_NO_LIMIT_MS; // l'hôte passe à l'indice suivant quand il veut
      return Math.min(BLUR_STAGE_SEC_MAX, Math.max(BLUR_STAGE_SEC_MIN, v || BLUR_STAGE_SEC)) * 1000;
    }

    // 🎚️ DIFFICULTY by popularity: quartiles of the 1500-anime ranked pool.
    // easy = rank 1-375 | normal = 376-750 | hard = 751-1125 | extreme = 1126-1500
    const SN_DIFFS = ['all', 'easy', 'normal', 'hard', 'extreme'];
    const SN_DIFF_BANDS = ['easy', 'normal', 'hard', 'extreme']; // selectable bands (b115 multi-select)
    function sakuDiffSan(d) { return SN_DIFFS.indexOf(d) >= 0 ? d : 'all'; } // legacy single-band validator (old rooms/configs)
    // b115: difficulty is now a SET of bands. Accepts arrays, legacy 'all' /
    // single-band strings, garbage -> everything. Minimum one band, never empty.
    function sakuDiffSetSan(d) {
      if (Array.isArray(d)) { const u = {}; d.forEach(x => { if (SN_DIFF_BANDS.indexOf(x) >= 0) u[x] = 1; }); const a = SN_DIFF_BANDS.filter(x => u[x]); return a.length ? a : SN_DIFF_BANDS.slice(); }
      if (d === 'all') return SN_DIFF_BANDS.slice();
      if (SN_DIFF_BANDS.indexOf(d) >= 0) return [d];
      return SN_DIFF_BANDS.slice();
    }
    // b278 — bandes revues : le classement AniList est très tassé en tête, les
    // quartiles égaux (375) mettaient des titres déjà pointus en « Facile ».
    const SN_ANIME_BANDS = [150, 400, 800];      // animés (1500) : top 150 · 151-400 · 401-800 · 801+
    const SN_CHAR_BANDS = [300, 1000, 2500];     // personnages (≈5250) : top 300 · 301-1000 · 1001-2500 · 2501+
    function sakuBandOf(rank, cuts) { const r = (rank | 0) || 99999; return r <= cuts[0] ? 'easy' : r <= cuts[1] ? 'normal' : r <= cuts[2] ? 'hard' : 'extreme'; }
    function sakuDiffBand(rank) { return sakuBandOf((rank | 0) || 1500, SN_ANIME_BANDS); }
    function sakuDiffOf(entry) { return sakuDiffBand((entry && (entry.r | 0)) || 1500); }
    // grouped = saisons réunies : un animé prend la difficulté de sa famille (son titre le plus connu)
    function sakuFilterDiff(pool, diff, grouped) {
      const set = sakuDiffSetSan(diff);
      if (set.length >= SN_DIFF_BANDS.length) return pool || [];
      const fam = grouped ? sakuAnimeFamilies() : null;
      return (pool || []).filter(c => {
        if (!c) return false;
        const r = fam && fam.famOf[c.id] != null ? fam.rank[fam.famOf[c.id]] : (c.r | 0) || 1500;
        return set.indexOf(sakuDiffBand(r)) >= 0;
      });
    }
    // Personnages de Blur Guess : rang = ordre de popularité AniList du fichier characters.js
    let sakuCharRankMemo = null;
    function sakuCharRank(id) {
      const src = (typeof GENERIC_CHARACTERS !== 'undefined' && Array.isArray(GENERIC_CHARACTERS)) ? GENERIC_CHARACTERS : [];
      if (!sakuCharRankMemo || sakuCharRankMemo.n !== src.length) { const m = {}; src.forEach((c, i) => { if (c && m[c.id] == null) m[c.id] = i + 1; }); sakuCharRankMemo = { n: src.length, m: m }; }
      return sakuCharRankMemo.m[id] || 99999;
    }
    function sakuFilterCharDiff(pool, diff) {
      const set = sakuDiffSetSan(diff);
      if (set.length >= SN_DIFF_BANDS.length) return pool || [];
      return (pool || []).filter(c => c && set.indexOf(sakuBandOf(sakuCharRank(c.id), SN_CHAR_BANDS)) >= 0);
    }

    /* 🧩 b278 — FAMILLES D'ANIMÉS (saisons, parties, films, spin-offs).
       Calculées une seule fois sur le catalogue COMPLET (jamais sur la sélection
       filtrée) : le tirage et la vérification des réponses voient toujours les
       mêmes familles. Règles :
         1. même titre une fois les suffixes de saison retirés (« Season 3 », « Part 2 », « II »…)
            ou un titre qui en prolonge un autre (« Bleach: Sennen Kessen-hen » → « Bleach »),
            À CONDITION que les deux partagent au moins un personnage (si l'on a les
            données) — évite « Monster » ⊃ « Monster Musume », « Blood » ⊃ « Blood Lad » ;
         2. deux animés qui partagent ≥ 3 personnages (et ≥ 40 % du plus petit) sont
            la même famille — rattrape Mushoku Tensei III, The Last: Naruto, Monogatari…
         3. un crossover (Isekai Quartet, Carnival Phantasm) qui relierait plusieurs
            familles reste seul.                                                        */
    let sakuFamMemo = null;
    function sakuAnimeFamilies() {
      const list = (typeof ANIME_COVERS !== 'undefined' && Array.isArray(ANIME_COVERS)) ? ANIME_COVERS : [];
      const hasChars = typeof CHAR_ANIME_IDS !== 'undefined' && CHAR_ANIME_IDS ? 1 : 0;
      if (sakuFamMemo && sakuFamMemo.n === list.length && sakuFamMemo.c === hasChars) return sakuFamMemo;
      const ids = list.map(a => a && a.id), idx = {}; ids.forEach((id, i) => { if (id != null) idx[id] = i; });
      const parent = ids.map((_, i) => i);
      const find = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
      const union = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[Math.max(a, b)] = Math.min(a, b); };
      // personnages de chaque animé
      const chars = ids.map(() => null);
      if (hasChars) Object.keys(CHAR_ANIME_IDS).forEach(cid => { (CHAR_ANIME_IDS[cid] || []).forEach(aid => { const i = idx[aid]; if (i == null) return; (chars[i] = chars[i] || []).push(cid); }); });
      const sets = chars.map(c => c ? new Set(c) : null);
      const shared = (a, b) => { if (!sets[a] || !sets[b]) return -1; let n = 0; const [x, y] = sets[a].size < sets[b].size ? [sets[a], sets[b]] : [sets[b], sets[a]]; x.forEach(v => { if (y.has(v)) n++; }); return n; };
      const linked = (a, b) => { const n = shared(a, b); return n !== 0; }; // -1 = pas de données → on se fie au titre
      // 1. titres
      const norms = list.map(a => bgNorm(a && a.name)), keys = list.map(a => { const t = snapGroupNorm(a && a.name); return SN_GROUP_MAP[t] ? bgNorm(SN_GROUP_MAP[t]) : t; });
      const byNorm = {}; norms.forEach((n, i) => { if (n && byNorm[n] == null) byNorm[n] = i; });
      const byKey = {}; keys.forEach((k, i) => { if (k) (byKey[k] = byKey[k] || []).push(i); });
      Object.keys(byKey).forEach(k => { const m = byKey[k]; for (let a = 0; a < m.length; a++) for (let b = a + 1; b < m.length; b++) if (linked(m[a], m[b])) union(m[a], m[b]); });
      keys.forEach((k, i) => {
        if (!k) return;
        const words = k.split(' ');
        for (let w = 1; w < words.length; w++) { // préfixes du titre, du plus court au plus long
          const p = words.slice(0, w).join(' '), j = byNorm[p];
          if (p.length >= 3 && j != null && j !== i && linked(i, j)) { union(i, j); break; }
        }
      });
      // 2. personnages communs (sans crossovers) — part minimale dans le plus grand des deux : écarte les caméos (Fire Force / Soul Eater)
      if (hasChars) {
        const links = [];
        const owners = {}; chars.forEach((c, i) => { if (c) c.forEach(cid => (owners[cid] = owners[cid] || []).push(i)); });
        const seen = {};
        Object.keys(owners).forEach(cid => { const o = owners[cid]; for (let a = 0; a < o.length; a++) for (let b = a + 1; b < o.length; b++) { const key = o[a] + ':' + o[b]; if (seen[key]) continue; seen[key] = 1; const n = shared(o[a], o[b]); if (n >= 3 && n >= 0.5 * Math.min(sets[o[a]].size, sets[o[b]].size) && n >= 0.2 * Math.max(sets[o[a]].size, sets[o[b]].size)) links.push([o[a], o[b]]); } });
        // crossover = relie des familles qui ne sont PAS liées entre elles sans lui
        // (Isekai Quartet : Overlord, KonoSuba… ; les saisons de Mushoku Tensei, elles, se lient toutes entre elles)
        const roots = ids.map((_, i) => find(i));
        const partners = {}; links.forEach(([a, b]) => { (partners[a] = partners[a] || new Set()).add(roots[b]); (partners[b] = partners[b] || new Set()).add(roots[a]); });
        const crossover = i => {
          const p = partners[i]; if (!p) return false;
          const others = [...p].filter(r => r !== roots[i]); if (others.length < 2) return false;
          const up = {}; const f2 = x => { while (up[x] != null && up[x] !== x) x = up[x]; return x; };
          links.forEach(([a, b]) => { if (a === i || b === i) return; const ra = f2(roots[a]), rb = f2(roots[b]); if (ra !== rb) up[ra] = rb; });
          const c0 = f2(others[0]); return others.some(r => f2(r) !== c0);
        };
        const cross = {}; Object.keys(partners).forEach(i => { if (crossover(+i)) cross[i] = 1; });
        links.forEach(([a, b]) => { if (!cross[a] && !cross[b]) union(a, b); });
      }
      // familles : libellé = titre de base le plus connu, rang = meilleur rang
      const famOf = {}, members = {}, label = {}, rank = {};
      list.forEach((a, i) => { if (!a || a.id == null) return; const f = 'f' + ids[find(i)]; famOf[a.id] = f; (members[f] = members[f] || []).push(a); });
      Object.keys(members).forEach(f => {
        const m = members[f].slice().sort((x, y) => ((x.r | 0) || 9999) - ((y.r | 0) || 9999));
        rank[f] = (m[0].r | 0) || 1500;
        // nom affiché : le titre dominant de la famille (le plus de saisons), sa version la plus courte
        // titre racine (que prolongent les autres : « Fire Force » ⊂ « Fire Force: San no Shou »), sinon titre dominant
        const freq = {}; m.forEach(x => { const k = snapGroupNorm(x.name); freq[k] = (freq[k] || 0) + 1; });
        const score = x => { const n = bgNorm(x.name); let pre = 0; m.forEach(y => { const o = bgNorm(y.name); if (y !== x && o.indexOf(n + ' ') === 0) pre++; }); const alias = SN_GROUP_MAP[snapGroupNorm(x.name)]; return (alias && bgNorm(alias) === bgNorm(x.name) ? 100 : 0) + pre * 3 + freq[snapGroupNorm(x.name)] + (x === m[0] ? 0.5 : 0); };
        const pick = m.slice().sort((x, y) => score(y) - score(x) || bgNorm(x.name).length - bgNorm(y.name).length || ((x.r | 0) || 9999) - ((y.r | 0) || 9999))[0];
        label[f] = String(pick.name);
      });
      sakuFamMemo = { n: list.length, c: hasChars, famOf: famOf, members: members, label: label, rank: rank };
      return sakuFamMemo;
    }
    function sakuFamilyOf(entry) { const F = sakuAnimeFamilies(); const f = entry && F.famOf[entry.id]; return f ? { id: f, members: F.members[f], label: F.label[f], rank: F.rank[f] } : null; }
    // noms acceptés pour une manche groupée : tous les titres + alias des membres (ids stockés dans la manche)
    function sakuFamilyNames(memberIds) {
      const want = {}; (memberIds || []).forEach(id => { want[id] = 1; });
      const out = [];
      const titles = [];
      ((typeof ANIME_COVERS !== 'undefined' && Array.isArray(ANIME_COVERS)) ? ANIME_COVERS : []).forEach(c => { if (c && want[c.id]) { titles.push(bgNorm(c.name)); out.push(String(c.name)); (c.al || []).forEach(a => { if (a) out.push(String(a)); }); } });
      // début de titre commun à toute la famille (« Mushoku Tensei », « Shingeki no Kyojin ») : accepté s'il fait 5 lettres ou plus
      if (titles.length > 1) {
        let words = titles[0].split(' ');
        titles.forEach(t => { const w = t.split(' '); let k = 0; while (k < words.length && k < w.length && words[k] === w[k]) k++; words = words.slice(0, k); });
        const root = words.join(' ');
        if (root.replace(/ /g, '').length >= 5) out.push(root);
      }
      return out;
    }
    // checkbox painting (create-room + lobby modal use the same row markup)
    function paintDiffChecks(kind, val) {
      const set = sakuDiffSetSan(val), row = document.getElementById(kind + 'DiffRow');
      if (!row) return;
      row.querySelectorAll('.diff-check').forEach(b => {
        const d = b.getAttribute('data-d');
        b.classList.toggle('selected', d === 'all' ? set.length >= SN_DIFF_BANDS.length : set.indexOf(d) >= 0);
      });
    }
    function sakuDiffKindGet(kind) {
      if (kind === 'hostBg') return hostBgDiff;
      if (kind === 'hostSn') return hostSnDiff;
      const s = (currentRoom || {}).settings || {};
      return kind === 'modalBg' ? s.bgDiff : s.snDiff;
    }
    async function sakuDiffKindSet(kind, set) {
      set = sakuDiffSetSan(set);
      paintDiffChecks(kind, set);
      if (kind === 'hostBg') { hostBgDiff = set; return; }
      if (kind === 'hostSn') { hostSnDiff = set; return; }
      const game = kind === 'modalBg' ? 'blur' : 'snapshot';
      const field = kind === 'modalBg' ? 'bgDiff' : 'snDiff';
      if (isHost && currentRoom && currentRoom.game === game) { await database.ref('rooms/' + roomCode + '/settings/' + field).set(set); touchActivity(); }
    }
    async function toggleDiffBand(kind, band) {
      if (SN_DIFF_BANDS.indexOf(band) < 0) return;
      const set = sakuDiffSetSan(sakuDiffKindGet(kind));
      const i = set.indexOf(band);
      if (i >= 0) { if (set.length === 1) return; set.splice(i, 1); } // never un-pick the last band
      else set.push(band);
      await sakuDiffKindSet(kind, set);
    };
    async function toggleDiffAll(kind) { await sakuDiffKindSet(kind, SN_DIFF_BANDS.slice()); }

    // ⓘ bubble placement (b115): every info bubble stays fully inside its own
    // card — measured live on hover/focus, flipped up when the bottom is tight.
    function sakuPlaceInfoBubble(btn) {
      const bb = btn.querySelector('.info-bubble');
      if (!bb) return;
      bb.style.left = ''; bb.style.right = ''; bb.style.maxWidth = '';
      btn.classList.remove('flip');
      const panel = btn.closest('.modal-content, .panel, .howto-card, .screen') || document.body;
      const btnR = btn.getBoundingClientRect(), panelR = panel.getBoundingClientRect();
      if (!btnR.width || !panelR.width) return;
      const G = 10; // gutter to the panel edge
      const W = Math.min(250, Math.max(150, panelR.width - 2 * G));
      bb.style.maxWidth = W + 'px';
      const btnOffL = btnR.left - panelR.left;
      let L = Math.round(btnOffL + btnR.width / 2 - W / 2); // try centering on the icon…
      L = Math.max(G, Math.min(L, panelR.width - G - W));    // …clamped inside the panel
      bb.style.right = 'auto';
      bb.style.left = (L - btnOffL) + 'px'; // bubble left is relative to the button
      const below = panelR.bottom - btnR.bottom;
      const estH = Math.min(160, 24 + 16 * Math.ceil((bb.textContent || '').length / 34));
      if (below < estH && (btnR.top - panelR.top) > estH) btn.classList.add('flip');
    }
    document.addEventListener('pointerover', function (e) { const b = e.target.closest && e.target.closest('.info-btn'); if (b) sakuPlaceInfoBubble(b); });
    document.addEventListener('focusin', function (e) { const b = e.target.closest && e.target.closest('.info-btn'); if (b) sakuPlaceInfoBubble(b); });

    // Blur Guess has NO "character count" board: the candidate list is the
    // FULL source pool — every generic character, or the 500 anime covers in
    // 🎬 covers mode. settings/pool 'watched' narrows BOTH variants to anime
    // the synced accounts have seen (characters: by series, covers: by id).
    function bgCandidateChars() {
      const r = currentRoom || {};
      const s = r.settings || {};
      const bg = r.bg || {};
      const mode = bg.mode || s.bgMode || 'characters';
      if (mode === 'covers') {
        const covers = sakuFilterDiff(sakuCleanAnimes((typeof ANIME_COVERS !== 'undefined' && Array.isArray(ANIME_COVERS)) ? ANIME_COVERS : []), s.bgDiff, !!s.bgGroup); // 🎚️ popularity band (famille si saisons réunies)
        if (s.pool !== 'watched') return covers;
        const wset = roomWatchSet(r);
        return covers.filter(c => c && c.id != null && c.name && wset.ids[c.id]);
      }
      const generic = sakuCleanChars((typeof GENERIC_CHARACTERS !== 'undefined' && Array.isArray(GENERIC_CHARACTERS)) ? GENERIC_CHARACTERS : []);
      if (s.pool === 'watched') return watchedPoolChars(r);
      const seen = new Set();
      return sakuFilterCharDiff(generic, s.bgDiff).filter(c => { if (!c || c.id == null || !c.name || seen.has(c.id)) return false; seen.add(c.id); return true; }); // 🎚️ b278 : difficulté = popularité du personnage
    }

    // Compact the rounds entry we store in Firebase: everything the clients
    // need to show & match the answer, already resolved (image + aliases).
    function bgRoundEntry(c) {
      const e = { id: c.id, name: c.name, image: c.image || '' };
      if (c.series) e.series = c.series;
      if (Array.isArray(c.al) && c.al.length) e.al = c.al;
      return e;
    }

    // Deal a Blur Guess game: line up `bgRounds` pictures from the full
    // candidate pool, straight into 'playing' (no pick phase, no board).
    async function blurDeal() {
      const s = currentRoom.settings || {};
      const totalRounds = Math.min(BLUR_ROUNDS_MAX, Math.max(5, s.bgRounds || BLUR_ROUNDS_DEFAULT));
      const mode = s.bgMode === 'covers' ? 'covers' : 'characters';
      const gameId = Date.now();
      // brief "dealing" marker so everyone shows the blur screen right away
      await database.ref('rooms/' + roomCode).update({ restarts: null, 'bg/gameId': gameId, 'bg/phase': 'setup', 'bg/mode': mode });
      const snap = await database.ref('rooms/' + roomCode).once('value');
      const fresh = snap.val() || {};
      const cand = bgCandidateChars();
      let picks = shuffleArray(cand.slice());
      const grouped = !!(s.bgGroup && mode === 'covers');
      if (grouped) { // 🧩 b278: une seule manche par famille (Naruto OU Shippuden — pas les deux)
        const seen = {}; const uniq = [];
        picks.forEach(c => { const F = sakuFamilyOf(c), k = F ? F.id : 'a' + c.id; if (!seen[k]) { seen[k] = 1; uniq.push(c); } });
        picks = uniq;
      }
      const rounds = picks.slice(0, Math.min(totalRounds, picks.length)).map(c => {
        const e = bgRoundEntry(c);
        if (grouped) { const F = sakuFamilyOf(c); if (F && F.members.length > 1) { e.fm = F.members.map(x => x.id); e.fl = F.label; } } // membres stockés : tous les joueurs acceptent les mêmes titres
        return e;
      });
      if (!rounds.length) {
        await database.ref('rooms/' + roomCode).update({ state: 'lobby', characters: null, selections: null, bg: null });
        showNotification('Not enough pictures for Blur Guess! Check the pool settings — Watched needs synced AniList accounts with watched anime.');
        return;
      }
      const scores = {};
      Object.keys(fresh.players || {}).forEach(p => { scores[p] = 0; });
      const upd = { state: 'playing', characters: null, selections: null, 'bg/gameId': gameId, 'bg/mode': mode, 'bg/phase': 'playing',
        'bg/rounds': rounds, 'bg/roundIdx': 0, 'bg/stage': 1, 'bg/found': null, 'bg/scores': scores,
        'bg/deadline': Date.now() + bgStageMs() };
      upd['bg/log/' + gameLogPushKey('bg')] = { k: 'info', txt: (mode === 'covers' ? 'Guess the anime cover' : 'Guess the character') + ' starts — ' + rounds.length + ' rounds! Earlier guess = more points (5 → 1), the fastest score a speed bonus (+3/+2/+1)!' };
      await database.ref('rooms/' + roomCode).update(upd);
    }

    // Accent/punctuation-proof answer matching. A guess is correct when it
    // equals (after normalizing: lowercase, no accents, no punctuation):
    //   • the FULL main name or any FULL alternative name ("deku", "burdock"),
    //   • OR any single word of 4+ letters inside those names ("midoriya",
    //     "izuku", "goku" via the alias "Goku Son"),
    //   • with CLOSE SPELLINGS accepted for 5+ letter words ("kirua" ≈ "killua").
    function bgNorm(s) {
      return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    }

    // ✍️ EXTRA ALIASES the community data misses — famous translations, French
    // spellings & nicknames. Key = bgNorm() of the character's main name.
    const BG_CHAR_EXTRA = {
      // 🐉 Dragon Ball (AniList spells him "Gokuu Son" / "Son Gohan"…)
      'son goku': ['sangoku'], 'gokuu son': ['sangoku', 'goku', 'son goku'],
      'son gohan': ['sangohan'], 'son goten': ['sangoten'],
      'krillin': ['kuririn', 'kulilin'], 'kuririn': ['krillin'],
      'master roshi': ['kame sennin', 'muten roshi', 'tortue geniale'],
      'frieza': ['freezer', 'freeza'], 'piccolo': ['petit coeur'],
      'mr satan': ['hercule'], 'hercule': ['mr satan'],
      'tien shinhan': ['tenshinhan'], 'majin buu': ['buu'],
      'vegetto': ['vegito'], 'vegito': ['vegetto'], 'beerus': ['bills'],
      'android 18': ['c18', 'c 18'], 'android 17': ['c17', 'c 17'],
      // ⚔️ Hunter × Hunter
      'killua zoldyck': ['kirua', 'killua zaoldyeck', 'kirua zoldik'],
      'kurapika': ['curapika', 'kurapica'], 'leorio': ['leolio'],
      // 🏴‍☠️ One Piece
      'roronoa zoro': ['zolo'], 'monkey d luffy': ['mugiwara'],
      'jinbe': ['jinbei', 'jimbei'], 'eustass kid': ['kid', 'eustass kidd'],
      'portgas d ace': ['ace'], 'big mom': ['charlotte linlin'],
      'whitebeard': ['edward newgate'], 'blackbeard': ['marshall d teach'],
      'sakazuki': ['akainu'], 'borsalino': ['kizaru'], 'kuzan': ['aokiji'],
      // 🛡️ Attack on Titan (French spellings)
      'levi': ['livai'], 'levi ackerman': ['livai', 'livai ackerman'],
      'eren yeager': ['eren jaeger'], 'hange zoe': ['hanji zoe'],
      // 🍜 Naruto
      'obito uchiha': ['tobi'], 'nagato': ['pain'], 'pain': ['nagato'],
      // 🦸 My Hero Academia
      'izuku midoriya': ['deku'], 'katsuki bakugo': ['kacchan', 'katchan'],
      'ochaco uraraka': ['uravity'], 'ochako uraraka': ['uravity'],
      'all might': ['toshinori yagi'], 'shoto todoroki': ['shouto todoroki'],
      // 💀 Death Note
      'light yagami': ['kira'], 'l lawliet': ['l', 'ryuzaki'],
      // ⚙️ FMA / Geass / others
      'king bradley': ['wrath'], 'lelouch lamperouge': ['zero', 'lulu', 'lelouch vi britannia'],
      'rintarou okabe': ['okarin', 'hououin kyouma'], 'okabe rintarou': ['okarin', 'hououin kyouma'],
      'kurisu makise': ['christina'],
      'shigeo kageyama': ['mob'], 'ainz ooal gown': ['momonga'],
      'koro sensei': ['koro'], 'sukuna': ['ryomen sukuna'],
      'yuji itadori': ['yuuji itadori'], 'satoru gojo': ['gojo satoru'],
      'loid forger': ['twilight'], 'yor forger': ['yor briar', 'thorn princess'],
      'kazuto kirigaya': ['kirito'], 'kirigaya kazuto': ['kirito'],
      'asuna yuuki': ['asuna'], 'yuuki asuna': ['asuna'],
      'kyojuro rengoku': ['rengoku'], 'sung jinwoo': ['sung jin woo'],
    };
    // 📺 Same for ANIME TITLES — romaji title ↔ well-known English title.
    // Key = bgNorm() of the display title. Also used to search CHARACTERS by
    // their anime (typing "demon slayer" → Tanjiro, series "Kimetsu no Yaiba").
    const BG_ANIME_EXTRA = {
      'kimetsu no yaiba': ['demon slayer'],
      'shingeki no kyojin': ['attack on titan', 'aot', 'snk'],
      'boku no hero academia': ['my hero academia', 'mha'],
      'yakusoku no neverland': ['the promised neverland'],
      'shigatsu wa kimi no uso': ['your lie in april'],
      'kimi no na wa': ['your name'],
      'koe no katachi': ['a silent voice'],
      'eiga koe no katachi': ['a silent voice'],
      'sen to chihiro no kamikakushi': ['spirited away'],
      'mononoke hime': ['princess mononoke'],
      'howl no ugoku shiro': ['howl s moving castle'],
      'tonari no totoro': ['my neighbor totoro'],
      'tensei shitara slime datta ken': ['that time i got reincarnated as a slime', 'tensura'],
      'mobu saiko hyaku': ['mob psycho 100'],
      'jojo no kimyou na bouken': ['jojo s bizarre adventure'],
      'ansatsu kyoushitsu': ['assassination classroom'],
      'nanatsu no taizai': ['the seven deadly sins'],
      'ao no exorcist': ['blue exorcist'],
      'shokugeki no souma': ['food wars'],
      'kaguya sama wa kokurasetai': ['kaguya sama love is war'],
      'go toubun no hanayome': ['the quintessential quintuplets'],
      'koukaku kidoutai': ['ghost in the shell'],
      'tenki no ko': ['weathering with you'],
      'boku dake ga inai machi': ['erased'],
      'tate no yuusha no nariagari': ['the rising of the shield hero'],
      'kono subarashii sekai ni shukufuku wo': ['konosuba'],
      'yahari ore no seishun love comedy wa machigatteiru': ['oregairu', 'my teen romantic comedy snafu'],
      'sousou no frieren': ['frieren beyond journey s end'],
      'kusuriya no hitorigoto': ['the apothecary diaries'],
      'ore dake level up na ken': ['solo leveling'],
      'jibaku shounen hanako kun': ['toilet bound hanako kun'],
      '3 gatsu no lion': ['march comes in like a lion'],
      're zero kara hajimeru isekai seikatsu': ['re zero', 'rezero starting life in another world'],
      'youkoso jitsuryoku shijou shugi no kyoushitsu e': ['classroom of the elite'],
      'dungeon ni deai wo motomeru no wa machigatteiru darou ka': ['danmachi', 'is it wrong to try to pick up girls in a dungeon'],
      'hunter hunter': ['hunter x hunter'],
      'spy family': ['spy x family'],
      'naruto shippuuden': ['naruto shippuden'],
      'boruto naruto next generations': ['boruto'],
      'bleach sennen kessen hen': ['bleach thousand year blood war', 'tybw'],
      'code geass hangyaku no lelouch': ['code geass lelouch of the rebellion'],
      'kiseijuu sei no kakuritsu': ['parasyte the maxim'],
      'shinsekai yori': ['from the new world'],
      'ookami kodomo no ame to yuki': ['wolf children'],
      'kino no tabi': ['kino s journey'],
      'sword art online': ['sao'],
      'jigokuraku': ['hell s paradise'],
      'tokyo kushu': ['tokyo ghoul'], 'toukyou guru': ['tokyo ghoul'],
      'mushoku tensei isekai ittara honki dasu': ['jobless reincarnation', 'mushoku tensei'],
      'kaijuu 8 gou': ['kaiju no 8'],
      'fumetsu no anata e': ['to your eternity'],
      'diamond no ace': ['ace of diamond'],
      'kuroko no basuke': ['kuroko s basketball'],
      'haijime no ippo': ['fighting spirit'], 'hajime no ippo': ['fighting spirit'],
      'uchuu kyoudai': ['space brothers'],
      'wanpanman': ['one punch man'],
      'dr stone': ['dokuta sutoon'],
      'violet evergarden': [],
    };

    // All searchable names of a character/anime: main + community aliases +
    // our curated extras + a dash-joined variant ("Sung Jin-Woo" → "jinwoo").
    function bgNamesOf(ch) {
      if (!ch) return [];
      if (typeof ch === 'string') return [ch];
      const key = bgNorm(ch.name);
      const extra = (BG_CHAR_EXTRA[key] || []).concat(BG_ANIME_EXTRA[key] || []);
      const names = [ch.name || ''].concat(Array.isArray(ch.al) ? ch.al : [], extra, dAlt(ch.name));
      const joined = [];
      names.forEach(nm => { if (nm && nm.indexOf('-') !== -1) joined.push(nm.replace(/-/g, '')); });
      return names.concat(joined);
    }

    // Capped Levenshtein (bails out as soon as it exceeds `max`).
    function bgEditDist(a, b, max) {
      const m = a.length, n = b.length;
      if (Math.abs(m - n) > max) return max + 1;
      let prev = []; for (let j = 0; j <= n; j++) prev[j] = j;
      for (let i = 1; i <= m; i++) {
        const cur = [i]; let rowMin = i;
        for (let j = 1; j <= n; j++) {
          cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
          if (cur[j] < rowMin) rowMin = cur[j];
        }
        if (rowMin > max) return max + 1;
        prev = cur;
      }
      return prev[n];
    }
    // "Close" words: exact, or a tight spelling variant with the SAME beginning
    // (so "mikasa"≠"makise", "bleach"≠"black"… but "hyuga"≈"hyuuga",
    // "goku"≈"gokuu", "shippuden"≈"shippuuden"). Bigger variants ("kirua"≈"killua",
    // "sangoku"→"goku") are covered by the curated alias lists above.
    function bgWordClose(a, b) {
      if (a === b) return true;
      if (Math.min(a.length, b.length) < 4 || Math.max(a.length, b.length) < 5) return false;
      if (a[0] !== b[0] || a[1] !== b[1]) return false;
      const mx = Math.max(a.length, b.length);
      const cap = mx >= 8 ? 2 : 1; // d≤1 for short words; d≤2 only for long ones
      return bgEditDist(a, b, cap) <= cap;
    }

    function bgMatches(guess, ch) {
      const g = bgNorm(guess);
      if (!g) return false;
      const gWords = g.split(' ');
      return bgNamesOf(ch).some(nm => {
        const n = bgNorm(nm);
        if (!n) return false;
        if (g === n) return true;
        // any 4+ letter word of the name/alias, close spellings OK
        return n.split(' ').some(t => t.length >= 4 && gWords.some(w => w.length >= 4 && bgWordClose(w, t)));
      });
    }

    // 🧩 b116 — Blur 🎬 covers grouping (settings/bgGroup): every sibling title of
    // the round's family counts as correct (reuses Snapshot!'s normalizer).
    let bgGroupMemo = { gid: '', map: {} };
    function bgGroupSiblings(ch) { // all cover titles sharing this round's family
      if (!ch || !ch.name) return null;
      const s = (currentRoom || {}).settings || {};
      if (!s.bgGroup || !bgIsCovers()) return null;
      const bg = (currentRoom || {}).bg || {};
      const gid = String(bg.gameId || '');
      if (gid !== bgGroupMemo.gid) bgGroupMemo = { gid: gid, map: {} };
      const mk = String(ch.id || ch.name);
      if (mk in bgGroupMemo.map) return bgGroupMemo.map[mk];
      if (Array.isArray(ch.fm)) { const names = sakuFamilyNames(ch.fm); bgGroupMemo.map[mk] = names.length ? names : null; return bgGroupMemo.map[mk]; } // b278
      const pool = snapPool();
      if (!pool.length) { bgGroupMemo.map[mk] = null; return null; }
      const norms = pool.map(c => bgNorm(c.name));
      const key = snapGroupKey(ch.name, norms);
      const sibs = [];
      pool.forEach(c => { if (snapGroupKey(c.name, norms) === key) { sibs.push(c.name); (c.al || []).forEach(a => { if (a) sibs.push(a); }); } });
      bgGroupMemo.map[mk] = sibs.length ? sibs : null;
      return bgGroupMemo.map[mk];
    }
    function bgMatchesCurrent(text, ch) { // plain match first, then the family variants
      if (bgMatches(text, ch)) return true;
      const sibs = bgGroupSiblings(ch);
      if (!sibs) return false;
      return sibs.some(nm => bgMatches(text, nm));
    }
    function bgRevealName(ch) { // reveal line: family label when covers+group
      if (bgGroupSiblings(ch) && ch && ch.name) return ch.fl ? String(ch.fl) : snapGroupLabelOf(ch, snapPool());
      return bgIsCovers() ? dTitle((ch && ch.name) || '?') : ((ch && ch.name) || '?');
    }

    // ---------- ⌨️ GUESS AUTOCOMPLETE ----------
    // While typing in the Blur Guess bar, suggest characters whose name,
    // aliases OR ANIME (series) name match the typed text — "bleach" →
    // Ichigo, Rukia…; "deku" → Izuku Midoriya; "naruto" → Sasuke, Sakura…
    // Series matching is TOKEN-TOLERANT ("shippuden" ≈ "Shippuuden") and knows
    // English titles ("demon slayer" → Tanjiro!). Close spellings of names
    // work too ("kirua" → Killua). Rank: name-start hits first, then alias
    // starts, then substrings, then 📺 series matches — ties keep pool order
    // (pool = AniList popularity, so the famous characters surface first).
    // (Series search only SUGGESTS — it never counts as a correct answer.)
    // A tap fills the input AND submits the guess right away (phone-friendly).

    // Every searchable spelling of a show/series name (norm'd, alias-expanded).
    function bgSeriesKeys(series) {
      const s = bgNorm(series);
      if (!s) return [];
      return [s].concat((BG_ANIME_EXTRA[s] || []).map(bgNorm));
    }

    function bgFindSuggestions(query) {
      const g = bgNorm(query);
      if (!g) return [];
      const gWords = g.split(' ');
      const gSingle = gWords.length === 1 ? g : null;
      const pool = bgCandidateChars(); // full source pool, mode-aware (deduped by id)
      const hits = [];
      pool.forEach(c => {
        let best = null;
        bgNamesOf(c).forEach((nm, i) => {
          const n = bgNorm(nm);
          if (!n) return;
          const isMain = i === 0;
          let rank = -1;
          if (n.indexOf(g) !== -1) {
            rank = isMain ? (n.indexOf(g) === 0 ? 0 : 2) : (n.indexOf(g) === 0 ? 1 : 3);
          } else if (gSingle && gSingle.length >= 4) {
            // close spelling on a 4+ letter word: "kirua" ≈ Killua, "hyuga" ≈ Hyuuga
            if (n.split(' ').some(t => t.length >= 4 && bgWordClose(gSingle, t))) rank = 3;
          }
          if (rank >= 0 && (!best || rank < best.rank)) best = { c: c, rank: rank, via: isMain ? null : ('aka ' + nm) };
        });
        // 📺 by anime title (exact, substring either way, or close word)
        let sRank = 0;
        bgSeriesKeys(c.series).forEach(key => {
          if (sRank || !key) return;
          if (g === key) sRank = 4;
          else if ((g.length >= 3 && key.indexOf(g) !== -1) || (key.length >= 3 && g.indexOf(key) !== -1)) sRank = 5;
          else if (gWords.some(w => w.length >= 4 && key.split(' ').some(t => t.length >= 4 && bgWordClose(w, t)))) sRank = 5;
        });
        if (sRank && (!best || sRank < best.rank)) best = { c: c, rank: sRank, via: c.series };
        if (best) hits.push(best);
      });
      hits.sort((a, b) => a.rank - b.rank); // stable sort → pool (popularity) order inside a rank
      return hits.slice(0, 15);
    }

    function hideBgSuggest() {
      const box = document.getElementById('bgSuggest');
      if (box) { box.classList.remove('show'); box.innerHTML = ''; }
      bgSugHits = [];
      bgSugIndex = -1;
    }

    // Pick a suggestion (tap ↯ click, or Enter on the highlighted row):
    // fills the input AND submits the guess right away (phone-friendly).
    function bgPickSuggestion(h) {
      const inp = document.getElementById('bgGuessInput');
      if (!inp || !h) return;
      inp.value = h.c.name;
      hideBgSuggest();
      blurGuess();
    }

    // ✕ Clear the Blur Guess input (little cross at the end of the typing space)
    function bgClearGuessInput() {
      const inp = document.getElementById('bgGuessInput');
      if (!inp) return;
      inp.value = '';
      hideBgSuggest();
      try { inp.focus(); } catch (_e) {}
    }

    function updateBgSuggest() {
      const inp = document.getElementById('bgGuessInput');
      const box = document.getElementById('bgSuggest');
      if (!inp || !box) return;
      const bg = (currentRoom && currentRoom.bg) || {};
      if (bg.phase !== 'playing' || (bg.found || {})[playerId]) { hideBgSuggest(); return; }
      const q = inp.value;
      if (!bgNorm(q)) { hideBgSuggest(); return; }
      const hits = bgFindSuggestions(q);
      if (!hits.length) { hideBgSuggest(); return; }
      bgSugHits = hits;
      bgSugIndex = -1; // fresh row set → no highlight until ↑/↓
      box.innerHTML = '';
      hits.forEach((h, i) => {
        const row = document.createElement('div');
        row.className = 'bg-sug-row';
        const img = document.createElement('img');
        img.className = 'bg-sug-img'; img.src = h.c.image || ''; img.alt = ''; img.loading = 'lazy';
        const nm = document.createElement('span');
        nm.className = 'bg-sug-name'; nm.textContent = bgIsCovers() ? dTitle(h.c.name) : h.c.name;
        row.appendChild(img); row.appendChild(nm);
        if (h.via) {
          const tag = document.createElement('span');
          tag.className = 'bg-sug-via'; tag.textContent = h.via; // "aka …" or "📺 …"
          row.appendChild(tag);
        }
        // 📱 Tap-guard (scroll-friendly): we never preventDefault → phone users
        // CAN scroll the list with their finger. A row is picked only when the
        // finger LIFTS within 12px of where it landed (a real tap, not a swipe).
        // The 150ms blur-hide in the keydown wiring gives the tap time to land.
        row.addEventListener('pointerdown', (e) => { e.preventDefault(); row._psY = e.clientY; row._psX = e.clientX; }); // preventDefault: no ghost click through the closing dropdown
        row.addEventListener('pointerup', (e) => {
          if (row._psY == null) return;
          const moved = Math.abs(e.clientY - row._psY) + Math.abs(e.clientX - row._psX);
          row._psY = null; row._psX = null;
          if (moved < 12) bgPickSuggestion(h);
        });
        box.appendChild(row);
      });
      box.classList.add('show');
    }

    // ⬆⬇ keyboard navigation through the suggestion rows (wraps around);
    // Enter picks the highlighted suggestion, plain Enter still submits typing.
    function bgPaintSugSel() {
      const box = document.getElementById('bgSuggest');
      if (!box) return;
      for (let i = 0; i < box.children.length; i++) box.children[i].classList.toggle('active', i === bgSugIndex);
      const row = box.children[bgSugIndex];
      if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
    }
    function bgSugMove(d) {
      if (!bgSugHits.length) return;
      bgSugIndex = (bgSugIndex + d + bgSugHits.length) % bgSugHits.length;
      bgPaintSugSel();
    }
    function bgSugAccept() {
      if (bgSugIndex >= 0 && bgSugHits[bgSugIndex]) { bgPickSuggestion(bgSugHits[bgSugIndex]); return; }
      blurGuess();
    }
    const bgCurrentChar = (room) => {
      const r = room || currentRoom; const bg = (r && r.bg) || {};
      const total = (bg.rounds || []).length;
      const idx = Math.min(bg.roundIdx || 0, Math.max(total - 1, 0));
      // rounds entries are compact {id,name,image,series?,al?} objects
      // (old ids-only rounds fall back to the room board, pre-2026-08-15 rooms)
      const entry = (bg.rounds || [])[idx];
      if (entry && typeof entry === 'object') return entry;
      return ((r.characters || []).find(c => c.id === entry)) || {};
    };

    function blurGuess() {
      const bg = (currentRoom && currentRoom.bg) || {};
      if (!((currentRoom.players || {})[playerId])) return; // 👀 spectators watch, never guess
      if (bg.phase !== 'playing' || (bg.found || {})[playerId]) return;
      const inp = document.getElementById('bgGuessInput'); if (!inp) return;
      const text = inp.value.trim(); if (!text) return;
      const ch = bgCurrentChar();
      if (bgMatchesCurrent(text, ch)) {
        const prior = Object.keys(bg.found || {}).length; // 0 = first finder
        const base = Math.max(1, (BLUR_STAGES + 1) - (bg.stage || 1)); // stage 1 → 5 … stage 5 → 1
        const bonus = [3, 2, 1, 0][Math.min(prior, 3)];                // 🏅 speed bonus
        const pts = base + bonus;
        const upd = {};
        upd['found/' + playerId] = { stage: bg.stage || 1, rank: prior + 1, base: base, bonus: bonus, pts: pts };
        upd['scores/' + playerId] = ((bg.scores || {})[playerId] || 0) + pts;
        database.ref('rooms/' + roomCode + '/bg').update(upd);
        if (window.SakuSfx) window.SakuSfx.play('correct');
        inp.value = '';
        hideBgSuggest();
        showNotification('Correct! +' + pts + ' pts (' + base + ' base' + (bonus ? ' + ' + bonus + ' speed bonus' : '') + ')', 4000);
        touchActivity();
      } else {
        showNotification('Nope! Keep trying — it gets clearer every few seconds…', 2500);
        if (window.SakuSfx) window.SakuSfx.play('wrong');
        bgMaybeFocusGuess(); // ⌨️ keep typing on PC (e.g. after picking a suggestion with the mouse)
      }
    }

    // The reveal content (answer + who scored what) — shared by the watchdog
    // transition and the host's ⏭ Skip button.
    function blurRevealLogUpdate(bg) {
      const players = currentRoom.players || {};
      const ch = bgCurrentChar();
      const found = bg.found || {};
      const parts = bgParticipants();
      const gains = parts.filter(pid => found[pid])
        .sort((a, b) => (found[a].rank || 9) - (found[b].rank || 9))
        .map(pid => ((players[pid] || {}).name || '?') + ' +' + found[pid].pts + ' (stage ' + found[pid].stage + ')');
      const upd = { phase: 'reveal', deadline: Date.now() + 6000 };
      upd['log/' + gameLogPushKey('bg')] = { k: 'find', txt: 'Round ' + ((bg.roundIdx || 0) + 1) + '/' + (bg.rounds || []).length + ': it was ' + bgRevealName(ch) + (ch.series ? ' (' + ch.series + ')' : '') + '!' };
      upd['log/' + gameLogPushKey('bg')] = { k: gains.length ? 'ans' : 'info', txt: gains.length ? gains.join(' · ') : 'Nobody found it that time!' };
      return upd;
    }

    // Sans limite de temps : l'hôte montre l'indice suivant (le chien de garde fait le reste).
    function sakuNextClue(k) { const g = (currentRoom && currentRoom[k]) || {}; if (!isHost || g.phase !== 'playing') return; database.ref('rooms/' + roomCode + '/' + k).update({ deadline: Date.now() - 1 }); touchActivity(); }
    function sakuClueBtn(id, g, max) { const b = document.getElementById(id); if (b) b.style.display = isHost && g.phase === 'playing' && (g.stage || 1) < max && (g.deadline || 0) - Date.now() > 1e9 ? 'flex' : 'none'; }
    function blurSkip() {
      if (!isHost || !currentRoom) { showNotification('Host only!'); return; }
      const bg = currentRoom.bg || {};
      if (bg.phase !== 'playing') return;
      database.ref('rooms/' + roomCode + '/bg').update(blurRevealLogUpdate(bg));
      touchActivity();
    }

    // HOST watchdog: stages, early reveals, next round, game over.
    // Driven by the room listener AND by a 1s host timer (see below) —
    // without the timer, a room with no writes (nobody guessing/chatting)
    // would freeze the clock: the countdown hits 0 and nothing advances.
    // bgWatchBusy stays true until each write resolves so back-to-back
    // ticks can never double-log or double-advance.
    function blurWatchdog() {
      if (bgWatchBusy || abortingEmptyGame || !isHost) return;
      const bg = (currentRoom && currentRoom.bg) || {};
      if (!bg.gameId) return;
      const players = currentRoom.players || {};
      const parts = bgParticipants();
      if (parts.length === 0) return; // everyone backed out → the auto-abort resets the room
      const found = bg.found || {};
      const now = Date.now();
      const stepMs = bgStageMs(); // ⏱ customizable in the room settings
      const endBusy = () => { bgWatchBusy = false; };
      const poke = () => { touchActivity(); };
      if (bg.phase === 'playing') {
        const allFound = parts.every(pid => found[pid]);
        if (!allFound && now < (bg.deadline || 0)) return; // still waiting on this stage
        if (!allFound && (bg.stage || 1) < BLUR_STAGES) {
          bgWatchBusy = true;
          database.ref('rooms/' + roomCode + '/bg').update({ stage: (bg.stage || 1) + 1, deadline: now + stepMs })
            .then(poke).catch(() => {}).then(endBusy, endBusy);
          return;
        }
        // round over → reveal
        bgWatchBusy = true;
        database.ref('rooms/' + roomCode + '/bg').update(blurRevealLogUpdate(bg))
          .then(poke).catch(() => {}).then(endBusy, endBusy);
        return;
      }
      if (bg.phase === 'reveal' && now >= (bg.deadline || 0)) {
        const nextIdx = (bg.roundIdx || 0) + 1;
        bgWatchBusy = true;
        if (nextIdx >= (bg.rounds || []).length) {
          const winPid = parts.slice().sort((a, b) => ((bg.scores || {})[b] || 0) - ((bg.scores || {})[a] || 0))[0];
          const upd2 = { state: 'finished', 'bg/phase': 'over' };
          upd2['bg/log/' + gameLogPushKey('bg')] = { k: 'find', txt: ((players[winPid] || {}).name || '?') + ' wins Blur Guess with ' + ((bg.scores || {})[winPid] || 0) + ' pts!' };
          database.ref('rooms/' + roomCode).update(upd2).then(poke).catch(() => {}).then(endBusy, endBusy);
        } else {
          database.ref('rooms/' + roomCode + '/bg').update({ roundIdx: nextIdx, stage: 1, found: null, phase: 'playing', deadline: now + stepMs })
            .then(poke).catch(() => {}).then(endBusy, endBusy);
        }
      }
    }

    // HOST-only 1s heartbeat for the Blur Guess clock. It starts when the
    // listener sees a live blur game with me as host, and stops itself the
    // moment that's no longer true (game over, back to lobby, host moved).
    function ensureBgHostTimer() {
      if (bgHostTimer) return;
      bgHostTimer = setInterval(() => {
        const active = isHost && currentRoom && currentRoom.game === 'blur' && currentRoom.state === 'playing';
        if (!active) { clearInterval(bgHostTimer); bgHostTimer = null; return; }
        blurWatchdog();
      }, 1000);
    }

    // ---------- BLUR GUESS RENDER ----------
    const BLUR_LEVELS = [20, 12, 7, 3, 0];
    const BLUR_SCALES = [1.25, 1.2, 1.15, 1.08, 1.02];
    function updateBlurTimer() {
      const bg = (currentRoom && currentRoom.bg) || {};
      const el = document.getElementById('bgTimerBadge'); if (!el) return;
      if (bg.phase !== 'playing' && bg.phase !== 'reveal') { el.innerHTML = ic('flag') + ' Over'; return; }
      const left = Math.max(0, Math.ceil(((bg.deadline || 0) - Date.now()) / 1000));
      el.innerHTML = ic('clock') + ' ' + (left > 1e6 ? '∞' : left + 's');
    }
    function ensureBlurTicker() {
      if (blurTicker) return;
      blurTicker = setInterval(() => {
        const scr = document.getElementById('blurScreen');
        if (!scr || !scr.classList.contains('active')) { clearInterval(blurTicker); blurTicker = null; return; }
        updateBlurTimer();
      }, 500);
    }
    // ⌨️ PC only: at the start of each round, jump straight into the guess bar
    // so desktop players can type instantly (no click needed). Skipped on
    // touch devices — autofocusing there would pop the keyboard over the art,
    // and skipped while typing in the chat or after this round is found.
    function bgMaybeFocusGuess() {
      try {
        if (typeof window === 'undefined') return;
        const coarse = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (window.innerWidth && window.innerWidth < 768);
        if (coarse) return; // 📱 phones/tablets: no autofocus
        const scr = document.getElementById('blurScreen');
        if (!scr || !(scr.classList.contains('active') || scr.classList.contains('show'))) return;
        const bg = (currentRoom && currentRoom.bg) || {};
        if (bg.phase !== 'playing' || (bg.found || {})[playerId]) return;
        const ae = document.activeElement;
        if (ae && ae.tagName && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA') && ae.id !== 'bgGuessInput') return; // user is typing elsewhere (chat…)
        const inp = document.getElementById('bgGuessInput');
        if (inp && typeof inp.focus === 'function') inp.focus();
      } catch (e) {}
    }
    function updateBlur() {
      const bg = (currentRoom && currentRoom.bg) || {};
      const players = currentRoom.players || {};
      if(bg.phase==='reveal' && bg.gameId && bgParticipants().includes(playerId) && window.sakuProgressRound) window.sakuProgressRound('blur',bg.gameId,bg.roundIdx||0,!!(bg.found||{})[playerId]);
      const total = (bg.rounds || []).length;
      const idx = Math.min(bg.roundIdx || 0, Math.max(total - 1, 0));
      const ch = bgCurrentChar();
      const stage = Math.min(bg.stage || 1, BLUR_STAGES);
      const revealed = bg.phase !== 'playing';
      const bgModeNow = bg.mode || ((currentRoom.settings || {}).bgMode) || 'characters';
      const stageSec = bgStageMs() > 1e9 ? 0 : Math.round(bgStageMs() / 1000);
      document.getElementById('bgRoundBadge').innerHTML = ic(bgModeNow === 'covers' ? 'film' : 'layers') + (bg.phase === 'setup' ? ' Dealing…' : (' Round ' + Math.min(idx + 1, total || 1) + '/' + (total || '?')));
      document.getElementById('bgStageBadge').innerHTML = bg.phase === 'over' ? 'Over' : revealed && bg.phase === 'reveal' ? 'Revealed!' : ('Blur stage ' + stage + '/' + BLUR_STAGES + (stage < BLUR_STAGES ? '<span class="bg-pts"> → +' + ((BLUR_STAGES + 1) - stage) + ' pts now</span>' : ''));
      const img = document.getElementById('bgImage');
      if (img.getAttribute('data-cid') !== String(ch.id)) {
        // 🚫 No peeking: the old 0.7s filter transition let the NEW image
        // fade in from UNBLURRED for a split second at every round start.
        // Kill the animation during the swap so a round begins 100% blurred.
        img.classList.add('bg-no-anim');
        img.src = ch.image || ''; img.setAttribute('data-cid', String(ch.id));
        img.style.filter = 'blur(' + (revealed ? 0 : BLUR_LEVELS[stage - 1]) + 'px)';
        img.style.transform = 'scale(' + (revealed ? 1.02 : BLUR_SCALES[stage - 1]) + ')';
        try { void img.offsetWidth; } catch (e) {} // force reflow — apply instantly
        img.classList.remove('bg-no-anim');
        // new round → clear any leftover typing/suggestions from the previous character
        const inp = document.getElementById('bgGuessInput');
        if (inp) inp.value = '';
        hideBgSuggest();
        // 🚄 warm the NEXT round's image right away (not just during the reveal)
        if (typeof Image !== 'undefined') {
          const nxtEarly = (bg.rounds || [])[(bg.roundIdx || 0) + 1];
          if (nxtEarly && nxtEarly.image) { const preEarly = new Image(); preEarly.src = nxtEarly.image; }
        }
        // ⌨️ PC: put the caret in the search bar right away (after the DOM settles)
        if (typeof setTimeout === 'function') setTimeout(bgMaybeFocusGuess, 90); else bgMaybeFocusGuess();
      }
      img.style.filter = 'blur(' + (revealed ? 0 : BLUR_LEVELS[stage - 1]) + 'px)';
      img.style.transform = 'scale(' + (revealed ? 1.02 : BLUR_SCALES[stage - 1]) + ')';
      // While the answer is revealed, quietly preload the NEXT round's
      // picture so its swap is instant (no loading flash either)
      if (bg.phase === 'reveal' && typeof Image !== 'undefined') {
        const nxt = (bg.rounds || [])[(bg.roundIdx || 0) + 1];
        if (nxt && nxt.image) { const pre = new Image(); pre.src = nxt.image; }
      }
      document.getElementById('bgImgWrap').classList.toggle('revealed', revealed && bg.phase !== 'over');
      // guess bar
      const gin = document.getElementById('bgGuessInput');
      if (gin) { const ph = bgModeNow === 'covers' ? 'Type the anime name…' : "Type the character's name… (any name: Deku, Burdock…)"; gin.placeholder = window.t ? t(ph) : ph; }
      const myFind = (bg.found || {})[playerId];
      const barVisible = bg.phase === 'playing' && !myFind && !!((currentRoom.players || {})[playerId]); // 👀 spectators just watch
      document.getElementById('bgGuessBar').style.display = barVisible ? 'flex' : 'none';
      if (!barVisible) hideBgSuggest();
      // status line
      const st = document.getElementById('bgStatus');
      const parts = bgParticipants();
      const thinking = parts.filter(pid => !(bg.found || {})[pid]).map(pid => (players[pid] || {}).name || '?');
      if (bg.phase === 'over') st.textContent = 'Game over — check the results!';
      else if (bg.phase === 'reveal') {
        const gains = parts.filter(pid => (bg.found || {})[pid])
          .sort((a, b) => (bg.found[a].rank || 9) - (bg.found[b].rank || 9))
          .map(pid => ((players[pid] || {}).name || '?') + ' +' + bg.found[pid].pts);
        st.innerHTML = ic('check') + ' It was <b>' + escapeHtml(String(bgIsCovers() ? dTitle(ch.name) : (ch.name || '?'))) + '</b>' + (ch.series ? ' <span style="color:var(--muted);font-weight:700;">(' + escapeHtml(String(ch.series)) + ')</span>' : '') + '!' + (gains.length ? ' ' + gains.join(' · ') : ' Nobody found it!');
      } else if (myFind) {
        st.innerHTML = ic('check') + ' <b>+' + myFind.pts + ' pts!</b> Still thinking: ' + (thinking.length ? escapeHtml(thinking.join(', ')) : 'nobody — next round!');
      } else {
        st.innerHTML = stage === 1
          ? (ic(bgModeNow === 'covers' ? 'film' : 'layers') + ' <b>' + (bgModeNow === 'covers' ? 'Which anime is this?!' : 'Who is this?!') + '</b> ' + (stageSec ? tPO('clears_every', { x: stageSec }) : tPO('clears_host', {})))
          : 'Still thinking: ' + escapeHtml(thinking.join(', '));
      }
      // score chips
      const chips = document.getElementById('bgChips');
      chips.innerHTML = '';
      const sorted = parts.slice().sort((a, b) => ((bg.scores || {})[b] || 0) - ((bg.scores || {})[a] || 0));
      sorted.forEach((pid, i) => {
        const p = players[pid] || {};
        const f = (bg.found || {})[pid];
        const chip = document.createElement('div');
        chip.className = 'rc-hunter' + (f ? ' turn' : '');
        chip.style.setProperty('--c', '#02a9ff');
        chip.innerHTML = `<span class="rc-hunter-turn">${i + 1}</span>${avatarCircle(p.avatar, 'ava-chat')}<span class="rc-hunter-name">${escapeHtml(String(p.name || '?'))}${pid === playerId ? sakuYouTag() : ''}</span><span class="chip-pts">${(bg.scores || {})[pid] || 0} pts</span>${f ? '<span class="rc-hunter-res">' + ic('check') + ' stage ' + f.stage + '</span>' : ''}`;
        chips.appendChild(chip);
      });
      const skipBtn = document.getElementById('bgSkipBtn');
      if (skipBtn) skipBtn.style.display = (isHost && bg.phase === 'playing') ? 'flex' : 'none';
      sakuClueBtn('bgMoreBtn', bg, BLUR_STAGES);
      renderBlurLog();
      if (bg.phase === 'over') renderMultiEnd('blur'); else document.getElementById('multiEndScreen').classList.remove('show');
      ensureBlurTicker();
      updateBlurTimer();
    }
    function renderBlurLog() {
      const logEl = document.getElementById('bgLog'); if (!logEl || !currentRoom) return;
      const log = gameLogList(currentRoom.bg);
      if (log.length === 0) { logEl.innerHTML = '<p style="text-align:center;color:var(--muted);">Nothing yet</p>'; return; }
      logEl.innerHTML = '';
      log.slice(-60).reverse().forEach(e => {
        const d = document.createElement('div');
        d.className = 'br-log-' + (e.k === 'find' ? 'find' : e.k === 'q' ? 'q' : 'info');
        d.textContent = e.txt;
        logEl.appendChild(d);
      });
    }

    function meParticipants() {
      // players eligible to click "Play Again": seated and not spectating this game
      const gd = multiGd();
      return Object.keys((currentRoom && currentRoom.players) || {}).filter(pid => {
        const p = currentRoom.players[pid] || {};
        if (p.outInGame && p.outInGame === gd.gameId) return false;
        return true;
      });
    }
    // ================================ 🗝 CODE NAMES (4-12 players, 2 teams) ================================
    // A 5×5 grid of 25 characters. Red vs Blue; each team has ONE Ninja
    // who sees the secret color key and gives ONE-WORD + NUMBER clues (each
    // Ninja sees the key — Shoguns see plain cards, colors revealed on tap).
    // First team to reveal all its agents wins; the 🖤 black card loses instantly.
    const CN_TEAMS = ['red', 'blue'];
    function cnTeams(cn) {
      cn = cn || (currentRoom && currentRoom.cn) || {};
      const t = cn.teams || {};
      const norm = (tt) => ({ spy: (tt && tt.spy) || null, members: Object.keys((tt && tt.members) || {}).sort() });
      return { red: norm(t.red), blue: norm(t.blue) };
    }
    function cnTeamOf(pid, cn) {
      const teams = cnTeams(cn);
      if (teams.red.members.indexOf(pid) !== -1) return 'red';
      if (teams.blue.members.indexOf(pid) !== -1) return 'blue';
      return null;
    }
    function cnEmoji(team) { return team === 'red' ? '🔴' : team === 'blue' ? '🔵' : team === 'beige' ? '🤍' : '🖤'; }
    function cnColorKey(cn, idx) { const key = (cn && cn.key) || {}; return key[String(idx)] || null; }
    function cnNameOf(pid) { return ((currentRoom.players || {})[pid] || {}).name || '?'; }
    function cnPushLog(k, txt) { try { database.ref('rooms/' + roomCode + '/cn/log').push({ k: k, txt: txt, ts: Date.now() }); } catch (e) {} }

    // ---- team setup (state 'teams') ----
    // 🥷🎴 the special merged lobby: the team setup is open while the room sits in
    // 'lobby' (current flow) — legacy rooms created via cnOpenTeams use 'teams'
    // ======================================================================
    // ===== 📸 SNAPSHOT! — guess the anime from a still (RinBot-style) =====
    // ======================================================================
    // 4 discrete reveal stages released on a clock: extreme crop → wide crop →
    // full picture → written hint. Earlier guess = more points (4→1), the
    // fastest solvers grab a speed bonus (+3/+2/+1). Free-text answers:
    // accents, punctuation and near-spelling tolerated (same matcher as Blur).
    const SNAP_STAGES = 4;              // fixed ladder: 3 mystery frames + the official-art reveal
    const SNAP_BANK_SOLO = 10;           // 🎞️ b112: frame BANK a solo anime samples from (was: always the same 3)
    const SNAP_BANK_FAM = 6;             // 🧩 family rounds sample from a 6-frame bank (siblings already add variety)
    function snapStagesOf(rd) { return Math.max(SNAP_STAGES, ((rd && (rd.stages || (rd.pics || []).length)) || SNAP_STAGES)); }
    const snStageMs = () => ((currentRoom || {}).settings || {}).snStageSec === 0 ? SAKU_NO_LIMIT_MS : SNAP_STAGE_SEC * 1000;
    const SNAP_STAGE_SEC = 8;        // seconds per crop stage
    const SNAP_REVEAL_SEC = 6;       // answer shown this long between rounds
    const SNAP_BONUS = [3, 2, 1, 0]; // 🏅 speed bonus by solve order
    let snHostTimer = null, snWatchBusy = false, snTickTimer = null;

    const snParticipants = (room) => { const r = room || currentRoom; const sn = (r && r.sn) || {}; return Object.keys((r && r.players) || {}).filter(pid => (((r.players[pid]) || {}).outInGame || null) !== sn.gameId); };
    function snapMetaOf(id) { return (typeof SNAP_PICS !== 'undefined' && SNAP_PICS) ? (SNAP_PICS[id] || null) : null; }
    function snapPool() { return sakuCleanAnimes((typeof ANIME_COVERS !== 'undefined' && Array.isArray(ANIME_COVERS)) ? ANIME_COVERS : []); }

    // 🧩 GROUP SEASONS & PARTS mode (settings/snGroup) — one identity per franchise:
    // rounds never repeat a family, any sibling title wins, the reveal shows the
    // family name. Pure by-title normalization (no dataset flags) + one alias map.
    const SN_GROUP_MAP = { // normalized titles whose names share NO visible root
      'nisemonogatari': 'Bakemonogatari', 'nekomonogatari': 'Bakemonogatari',
      'nekomonogatari kuro': 'Bakemonogatari', 'nekomonogatari shiro': 'Bakemonogatari',
      'hanamonogatari': 'Bakemonogatari', 'tsukimonogatari': 'Bakemonogatari',
      'owarimonogatari': 'Bakemonogatari', 'koyomimonogatari': 'Bakemonogatari',
      'kizumonogatari': 'Bakemonogatari', 'bakemonogatari': 'Bakemonogatari'
    };
    // right-edge season decorations (normalized text): "…season 3", "…part 2",
    // "…II", "…shippuuden", "…the movie", bare trailing numbers ("… 4"), years…
    const SN_GROUP_SUFFIX_RE = /(?:\s+(?:the\s+final\s+season|final\s+season|season\s+\d+[a-z]?|season\s+[ivxl]+|\d+(?:st|nd|rd|th)\s+season|(?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth)\s+season|part\s+\d+|part\s+[ivxl]+|cour\s+\d+|shippu?u?den|the\s+movie|movie|recap|ova|ovas|special|specials|hen|[ivxl]{2,9}|\d+))+$/;
    function snapGroupNorm(name) { // "Boku no Hero Academia 4" -> "boku no hero academia" (never empty — "86" stays "86")
      const raw = bgNorm(name);
      if (!raw) return '';
      const t = raw.replace(SN_GROUP_SUFFIX_RE, '').trim();
      return t.length >= 2 ? t : raw;
    }
    function snapGroupKey(name, poolNorms) { // family id: alias map > longest-self-vs-pool prefix > trimmed self
      const t = snapGroupNorm(name);
      if (!t) return '';
      if (SN_GROUP_MAP[t]) return bgNorm(SN_GROUP_MAP[t]);
      const prefs = (poolNorms || []).filter(n => n && n.length >= 3 && n.length < t.length && t.indexOf(n) === 0 && t.charAt(n.length) === ' ');
      if (prefs.length) { prefs.sort((a, b) => a.length - b.length); return prefs[0]; } // shortest prefix = the saga root
      return t;
    }
    function snapGroupLabelOf(entry, pool) { // the DISPLAY name of the family ("Nisemonogatari" -> "Bakemonogatari")
      const name = String((entry && entry.name) || '');
      const norm = snapGroupNorm(name);
      if (SN_GROUP_MAP[norm]) return SN_GROUP_MAP[norm];
      const norms = (pool || []).map(c => bgNorm(c.name));
      const idx = norms.indexOf(snapGroupKey(name, norms));
      if (idx >= 0) return String(pool[idx].name); // a saga-root title exists in the pool — use its exact name
      const t0 = bgNorm(name); // suffix-only trim → rebuild on the original casing
      if (!t0 || norm === t0) return name;
      const cut = t0.split(' ').length - norm.split(' ').length;
      const label = name.split(/\s+/).slice(0, Math.max(1, name.split(/\s+/).length - cut)).join(' ').replace(/[\s:;,.\-–—(]+$/, '');
      return label || name;
    }
    function snapPoolNorms() { return snapPool().map(c => bgNorm(c && c.name)).filter(Boolean); }
    // 🎯 b158/b160 · the last-stage hint is a HANGMAN: ~33% of the title's letters are
    // revealed, every other letter stays _ — characters inside a word sit flush, and a
    // space appears ONLY where the title itself has one (A__A__ O_ _I___)
    function snapHangman(name) {
      const words = String(name || '?').trim().split(/\s+/);
      const letters = [];
      words.forEach(w => w.split('').forEach(ch => { if (/[A-Za-z0-9]/.test(ch)) letters.push(ch); }));
      const keep = Math.max(1, Math.round(letters.length * 0.33));
      const shown = {};
      for (let k = 0; k < keep; k++) shown[Math.floor(k * letters.length / keep)] = true;
      let n = 0;
      return words.map(w => w.split('').map(ch => {
        if (!/[A-Za-z0-9]/.test(ch)) return ch;
        const i = n++;
        return shown[i] ? ch.toUpperCase() : '_';
      }).join('')).join(' ');
    }
    function snapHintOf(entry, labelOverride) { // b111/b158: grouped rounds hint the FAMILY name
      return snapHangman(labelOverride || entry.name || '?');
    }
    // 🏔️ difficulty ladder: stage 1 = a hard deep-cut episode frame (from later in
    // the run — less iconic), stages 2-3 = other random frames (+ official cover
    // when frames run out), stage 4 = the official art = the EASY pic (+ hint).
    // b112 — fixed 4-still ladder, but the 3 frames are SAMPLED from a wide bank
    // each deal (solo: all episode thumbs, up to 10 · family: merged with the
    // sibling seasons' frames, up to 6) — replaying the same anime no longer
    // shows the same pictures. Official art always last (hint moment).
    function snapRoundEntry(entry, famThumbs) {
      const meta = snapMetaOf(entry.id) || {};
      const easy = meta.b || entry.image || '';
      const thumbs = (meta.p || []).slice();
      const half = Math.floor(thumbs.length / 2);
      const late = shuffleArray(thumbs.slice(half));   // deeper into the show
      const early = shuffleArray(thumbs.slice(0, half));
      const fam = (famThumbs || []).filter(u => u && u !== easy && u !== entry.image && thumbs.indexOf(u) < 0);
      const bank = (fam.length ? fam.concat(late, early).slice(0, SNAP_BANK_FAM) : late.concat(early).slice(0, SNAP_BANK_SOLO)); // 🏦 the bank
      const frames = bank.length <= SNAP_STAGES - 1 ? bank.slice() : shuffleArray(bank.slice()).slice(0, SNAP_STAGES - 1); // 🎲 3 of 10 (or 6)
      let pics = frames.slice();
      if (entry.image && entry.image !== easy && pics.length < SNAP_STAGES - 1) pics.push(entry.image); // cover plugs a thin bank
      if (easy) pics.push(easy);
      pics = pics.filter((u, i) => u && pics.indexOf(u) === i);
      return { al: entry.id, n: String(entry.name || '?'), pics: pics, h: snapHintOf(entry), stages: pics.length };
    }
    // the still set for one anime: Kitsu episode frames + AniList banner + cover (all distinct)
    function snapStillsOf(entry) {
      const meta = snapMetaOf(entry && entry.id) || {};
      const st = (meta.p || []).slice();
      if (meta.b && st.indexOf(meta.b) < 0) st.push(meta.b);
      if (entry && entry.image && st.indexOf(entry.image) < 0) st.push(entry.image);
      return st;
    }
    // how many stills the frame shows at a stage (stage 1→1 still … stage 4→4 stills)
    function snapShotsFor(pics, stage) { return (pics || []).slice(0, Math.min(Math.max(1, stage || 1), (pics || []).length)); } // b111: ladder = full supply

    async function snDeal() {
      const s = currentRoom.settings || {};
      const totalRounds = Math.min(20, Math.max(4, s.snRounds || 10));
      const gameId = Date.now();
      // brief "dealing" marker so everyone shows the snapshot screen right away
      await database.ref('rooms/' + roomCode).update({ restarts: null, 'sn/gameId': gameId, 'sn/phase': 'setup' });
      const snap = await database.ref('rooms/' + roomCode).once('value');
      const fresh = snap.val() || {};
      const grpOn = !!((currentRoom.settings || {}).snGroup); // 🧩 saisons réunies
      // b278 : difficulté de la FAMILLE quand les saisons sont réunies ; familles calculées sur le catalogue complet
      let pool = shuffleArray(sakuFilterDiff(snapPool(), (currentRoom.settings || {}).snDiff, grpOn).filter(c => c && c.id != null && c.name && snapStillsOf(c).length >= SNAP_STAGES));
      if (grpOn) { const seenFam = {}; pool = pool.filter(c => { const F = sakuFamilyOf(c), k = F ? F.id : 'a' + c.id; if (seenFam[k]) return false; seenFam[k] = 1; return true; }); }
      const rounds = pool.slice(0, Math.min(totalRounds, pool.length)).map(e => {
        if (!grpOn) return snapRoundEntry(e); // solo: snapRoundEntry's default long ladder
        const F = sakuFamilyOf(e);
        if (!F || F.members.length < 2) return snapRoundEntry(e);
        const ownThumbs = (snapMetaOf(e.id) || {}).p || [];
        const famThumbs = shuffleArray(F.members.filter(m => m.id !== e.id).flatMap(m => ((snapMetaOf(m.id) || {}).p || [])).filter(u => u && ownThumbs.indexOf(u) < 0)); // les autres saisons nourrissent les images
        const r = snapRoundEntry(e, famThumbs);
        r.gk = F.id; r.fm = F.members.map(m => m.id); r.n = F.label; r.h = snapHintOf(e, r.n); // famille · membres · nom · lettres
        return r;
      });
      if (!rounds.length) {
        await database.ref('rooms/' + roomCode).update({ state: 'lobby', characters: null, selections: null, sn: null });
        showNotification('Not enough anime for Snapshot! in this difficulty — try an easier band.');
        return;
      }
      const scores = {};
      Object.keys(fresh.players || {}).forEach(p => { scores[p] = 0; });
      const upd = { state: 'playing', characters: null, selections: null, 'sn/gameId': gameId, 'sn/phase': 'playing',
        'sn/rounds': rounds, 'sn/roundIdx': 0, 'sn/stage': 1, 'sn/found': null, 'sn/scores': scores,
        'sn/deadline': Date.now() + snStageMs() };
      upd['sn/log/' + gameLogPushKey('sn')] = { k: 'info', txt: '📸 Snapshot! — ' + rounds.length + ' ' + (window.t ? t('rounds! Guess the anime from its stills — earlier = more points!') : 'rounds! Guess the anime from its stills — earlier = more points!') };
      await database.ref('rooms/' + roomCode).update(upd);
    }

    function snCurrentRound() { const sn = (currentRoom && currentRoom.sn) || {}; return (sn.rounds || [])[sn.roundIdx || 0] || null; }
    function snapAliasesOf(al) {
      const e = snapPool().find(c => c && c.id === al);
      return (e && e.al) ? e.al.slice() : [];
    }
    // Title matching: full main name OR any FULL alias OR close-enough spelling
    // of any 5+ letter name/alias. (Word-level accepts are NOT used for titles —
    // "Titan" alone shouldn't win "Attack on Titan". Year's posts OK: "FMA 2009"?)
    function snMatches(text, round) {
      if (!text || !round) return false;
      const g = bgNorm(text);
      if (!g) return false;
      const names = [round.n].concat(snapAliasesOf(round.al));
      if (Array.isArray(round.fm)) names.push.apply(names, sakuFamilyNames(round.fm)); // 🧩 b278 — membres stockés dans la manche
      else if (round.gk) { // 🧩 b110 — anciennes parties : clé calculée sur le titre
        const norms = snapPoolNorms();
        snapPool().forEach(c => {
          if (!c || !c.name || c.id === round.al) return;
          if (snapGroupKey(c.name, norms) === round.gk) { names.push(String(c.name)); (c.al || []).forEach(n => names.push(String(n))); }
        });
      }
      return names.some(nm => {
        const target = bgNorm(nm);
        if (!target) return false;
        if (g === target) return true;
        if (g.length >= 5 && target.length >= 5 && bgCloseEnough(g, target)) return true;
        return false;
      });
    }
    function bgCloseEnough(a, b) { // ≤1 edit apart (same tolerance as Blur's matcher)
      if (Math.abs(a.length - b.length) > 1) return false;
      const dp = a.length <= b.length ? [a, b] : [b, a];
      const s = dp[0], l = dp[1];
      let i = 0, j = 0, edits = 0;
      while (i < s.length && j < l.length) {
        if (s[i] === l[j]) { i++; j++; }
        else { edits++; if (edits > 1) return false; if (s.length === l.length) { i++; } j++; }
      }
      return (edits + (s.length - i) + (l.length - j)) <= 1;
    }

    function snGuess() {
      const sn = (currentRoom && currentRoom.sn) || {};
      if (!((currentRoom.players || {})[playerId])) return; // 👀 spectators watch, never guess
      if (sn.phase !== 'playing' || (sn.found || {})[playerId]) return;
      const inp = document.getElementById('snGuessInput'); if (!inp) return;
      const text = inp.value.trim(); if (!text) return;
      const rd = snCurrentRound();
      if (snMatches(text, rd)) {
        const prior = Object.keys(sn.found || {}).length;               // 0 = first solver
        const base = Math.max(1, (snapStagesOf(snCurrentRound()) + 1) - (sn.stage || 1)); // b111: stage 1 → L … L → 1
        const bonus = SNAP_BONUS[Math.min(prior, 3)];
        const pts = base + bonus;
        const upd = {};
        upd['found/' + playerId] = { stage: sn.stage || 1, rank: prior + 1, base: base, bonus: bonus, pts: pts };
        upd['scores/' + playerId] = ((sn.scores || {})[playerId] || 0) + pts;
        database.ref('rooms/' + roomCode + '/sn').update(upd);
        if (window.SakuSfx) window.SakuSfx.play('correct');
        inp.value = '';
        showNotification((window.t ? t('Correct!') : 'Correct!') + ' +' + pts + ' pts (' + base + ' base' + (bonus ? ' + ' + bonus + ' 🏅' : '') + ')', 4000);
        touchActivity();
      } else {
        showNotification(window.t ? t('Nope! Keep trying — a bigger crop is coming…') : 'Nope! Keep trying — a bigger crop is coming…', 2500);
        if (window.SakuSfx) window.SakuSfx.play('wrong');
      }
    }

    // reveal content shared by the watchdog transition and the host's ⏭ button
    function snRevealLogUpdate(sn) {
      const players = currentRoom.players || {};
      const rd = (sn.rounds || [])[sn.roundIdx || 0] || {};
      const found = sn.found || {};
      const gains = snParticipants().filter(pid => found[pid])
        .sort((a, b) => (found[a].rank || 9) - (found[b].rank || 9))
        .map(pid => ((players[pid] || {}).name || '?') + ' +' + found[pid].pts + ' (stage ' + found[pid].stage + ')');
      const upd = { phase: 'reveal', deadline: Date.now() + SNAP_REVEAL_SEC * 1000 };
      upd['log/' + gameLogPushKey('sn')] = { k: 'find', txt: (window.t ? t('Round') : 'Round') + ' ' + ((sn.roundIdx || 0) + 1) + '/' + (sn.rounds || []).length + ': it was <b>' + escapeHtml(String(rd.n || '?')) + '</b>!' };
      upd['log/' + gameLogPushKey('sn')] = { k: gains.length ? 'ans' : 'info', txt: gains.length ? gains.join(' · ') : (window.t ? t('Nobody found it that time!') : 'Nobody found it that time!') };
      return upd;
    }
    function snSkip() {
      if (!isHost || !currentRoom) { showNotification('Host only!'); return; }
      const sn = currentRoom.sn || {};
      if (sn.phase !== 'playing') return;
      database.ref('rooms/' + roomCode + '/sn').update(snRevealLogUpdate(sn));
      touchActivity();
    }

    // HOST watchdog: stage ticks, early reveals, next round, game over — same
    // write-guard pattern as blurWatchdog so ticks can never double-advance.
    function snWatchdog() {
      if (snWatchBusy || abortingEmptyGame || !isHost) return;
      const sn = (currentRoom && currentRoom.sn) || {};
      if (!sn.gameId || sn.phase === 'setup') return;
      const players = currentRoom.players || {};
      const parts = snParticipants();
      if (parts.length === 0) return; // everyone backed out → auto-abort resets
      const found = sn.found || {};
      const now = Date.now();
      const stepMs = snStageMs();
      const endBusy = () => { snWatchBusy = false; };
      const poke = () => { touchActivity(); };
      if (sn.phase === 'playing') {
        const allFound = parts.every(pid => found[pid]);
        if (!allFound && now < (sn.deadline || 0)) return;
        if (!allFound && (sn.stage || 1) < snapStagesOf(snCurrentRound())) { // b111
          snWatchBusy = true;
          database.ref('rooms/' + roomCode + '/sn').update({ stage: (sn.stage || 1) + 1, deadline: now + stepMs })
            .then(poke).catch(() => {}).then(endBusy, endBusy);
          return;
        }
        snWatchBusy = true; // all found or last stage elapsed → reveal
        database.ref('rooms/' + roomCode + '/sn').update(snRevealLogUpdate(sn))
          .then(poke).catch(() => {}).then(endBusy, endBusy);
        return;
      }
      if (sn.phase === 'reveal' && now >= (sn.deadline || 0)) {
        const nextIdx = (sn.roundIdx || 0) + 1;
        snWatchBusy = true;
        if (nextIdx >= (sn.rounds || []).length) {
          const winPid = parts.slice().sort((a, b) => ((sn.scores || {})[b] || 0) - ((sn.scores || {})[a] || 0))[0];
          const upd2 = { state: 'finished', 'sn/phase': 'over' };
          upd2['sn/log/' + gameLogPushKey('sn')] = { k: 'find', txt: '🏆 ' + ((players[winPid] || {}).name || '?') + ' ' + (window.t ? t('wins Snapshot! with') : 'wins Snapshot! with') + ' ' + ((sn.scores || {})[winPid] || 0) + ' pts!' };
          database.ref('rooms/' + roomCode).update(upd2).then(poke).catch(() => {}).then(endBusy, endBusy);
        } else {
          database.ref('rooms/' + roomCode + '/sn').update({ roundIdx: nextIdx, stage: 1, found: null, phase: 'playing', deadline: now + stepMs })
            .then(poke).catch(() => {}).then(endBusy, endBusy);
        }
      }
    }
    function ensureSnHostTimer() {
      if (snHostTimer) return;
      snHostTimer = setInterval(() => {
        const active = isHost && currentRoom && currentRoom.game === 'snapshot' && currentRoom.state === 'playing';
        if (!active) { clearInterval(snHostTimer); snHostTimer = null; return; }
        snWatchdog();
      }, 1000);
    }
    function updateSnapshotTimer() { // 1s client tick for the countdown badge
      if (snTickTimer) return;
      snTickTimer = setInterval(() => {
        const on = currentRoom && currentRoom.game === 'snapshot' && document.getElementById('snapshotScreen').classList.contains('active');
        if (!on) { clearInterval(snTickTimer); snTickTimer = null; return; }
        const sn = currentRoom.sn || {};
        const left = Math.max(0, Math.ceil(((sn.deadline || 0) - Date.now()) / 1000));
        const el = document.getElementById('snTimerBadge');
        if (el) el.textContent = (sn.phase === 'reveal' ? (window.t ? t('next round in') : 'next round in') + ' ' : '') + (left > 1e6 ? '∞' : left + 's');
      }, 500);
    }

    function updateSnapshot() {
      const sn = (currentRoom && currentRoom.sn) || {};
      if (!sn.gameId) return;
      const players = currentRoom.players || {};
      if(sn.phase==='reveal' && snParticipants().includes(playerId) && window.sakuProgressRound) window.sakuProgressRound('snapshot',sn.gameId,sn.roundIdx||0,!!(sn.found||{})[playerId]);
      const tt = (k) => (window.t ? t(k) : k);
      const rd = snCurrentRound() || {};
      const stage = sn.stage || 1;
      // 🚄 eager preload: Kitsu stills are slow to fetch on demand mid-stage —
      // warm this round's 4 frames + the next round's as soon as it begins.
      const snPk = (sn.gameId || 0) + ':' + (sn.roundIdx || 0);
      if (snPk !== snLastPreload && typeof Image !== 'undefined') {
        snLastPreload = snPk;
        [sn.roundIdx || 0, (sn.roundIdx || 0) + 1].forEach(pi => {
          const prd = (sn.rounds || [])[pi] || {};
          (prd.pics || []).forEach(u => { if (u) { const pre = new Image(); pre.src = u; } });
        });
      }
      document.getElementById('snRoundBadge').innerHTML = '<svg class="ic"><use href="#i-layers"/></svg> ' + tt('Round') + ' ' + ((sn.roundIdx || 0) + 1) + '/' + (sn.rounds || []).length;
      const stageCount = snapStagesOf(rd); // b111
      document.getElementById('snStageBadge').textContent = tt('Stills') + ' ' + stage + '/' + stageCount;
      updateSnapshotTimer();
      // the still board — one more frame pops in per stage, then ALL during the reveal (b111: slots grow to the ladder)
      const shown = (sn.phase === 'reveal'||sn.phase === 'over') ? stageCount : Math.min(stage, stageCount);
      const pics = (rd.pics || []);
      const shots = document.getElementById('snShots');
      while (shots.children.length < stageCount) { const d = document.createElement('div'); d.className = 'sn-slot'; d.innerHTML = '<img alt="">'; shots.appendChild(d); }
      for (let i = 0; i < stageCount; i++) {
        const slot = shots.children[i];
        if (!slot) break;
        const im = slot.querySelector('img');
        const u = pics[i] || '';
        if (im.getAttribute('data-u') !== u) { im.setAttribute('data-u', u); im.src = u; }
        slot.classList.toggle('on', !!u && i < shown);
      }
      shots.classList.toggle('n1', shown === 1);
      document.getElementById('snImgWrap').classList.toggle('revealed', sn.phase === 'reveal');
      const hintEl = document.getElementById('snHint');
      hintEl.style.display = (sn.phase === 'reveal' || sn.phase === 'over' || stage >= stageCount) ? 'block' : 'none'; // b111
      hintEl.textContent = (sn.phase === 'reveal'||sn.phase === 'over') ? ('🎬 ' + (rd.n || '?')) : ('💡 ' + (rd.h || ''));
      // status line
      const st = document.getElementById('snStatus');
      const parts = snParticipants();
      const myFind = (sn.found || {})[playerId];
      const thinking = parts.filter(pid => !(sn.found || {})[pid]).map(pid => (players[pid] || {}).name || '?');
      if (sn.phase === 'over') st.textContent = tt('Game over — check the results!');
      else if (sn.phase === 'reveal') {
        const gains = parts.filter(pid => (sn.found || {})[pid])
          .sort((a, b) => (sn.found[a].rank || 9) - (sn.found[b].rank || 9))
          .map(pid => ((players[pid] || {}).name || '?') + ' +' + sn.found[pid].pts);
        st.innerHTML = ic('check') + ' ' + tt('It was') + ' <b>' + escapeHtml(String(rd.n || '?')) + '</b>!' + (gains.length ? ' ' + gains.join(' · ') : ' ' + tt('Nobody found it!'));
      } else if (myFind) {
        st.innerHTML = ic('check') + ' <b>+' + myFind.pts + ' pts!</b> ' + tt('Still thinking:') + ' ' + (thinking.length ? escapeHtml(thinking.join(', ')) : tt('nobody — next round!'));
      } else {
        st.innerHTML = '<svg class="ic"><use href="#i-film"/></svg> <b>' + tt('Which anime is this?!') + '</b> ' + (sn.deadline - Date.now() > 1e9 ? tPO('stills_host', {}) : tt('one more still lands every few seconds…'));
      }
      // guess bar visible till I solve it
      const bar = document.getElementById('snGuessBar');
      const iPart = parts.indexOf(playerId) >= 0;
      const barOn = (sn.phase === 'playing' && iPart && !myFind);
      bar.style.display = barOn ? 'flex' : 'none';
      if (!barOn) hideSnSuggest();
      if (updateSnapshot._lastGameId !== sn.gameId || updateSnapshot._lastRoundIdx !== (sn.roundIdx || 0)) { // new still → fresh typing box
        updateSnapshot._lastGameId=sn.gameId; updateSnapshot._lastRoundIdx = sn.roundIdx || 0;
        const inp = document.getElementById('snGuessInput');
        if (inp && barOn) inp.value = '';
        if (updateSnapshot._lastRoundIdx > 0) hideSnSuggest();
      }
      // score chips
      const chips = document.getElementById('snChips');
      chips.innerHTML = '';
      parts.slice().sort((a, b) => ((sn.scores || {})[b] || 0) - ((sn.scores || {})[a] || 0)).forEach((pid, i) => {
        const p = players[pid] || {};
        const found = (sn.found || {})[pid];
        const chip = document.createElement('div');
        chip.className = 'bg-chip' + (found ? ' found' : '') + (i === 0 && ((sn.scores || {})[pid] || 0) > 0 ? ' lead' : '');
        chip.innerHTML = (i === 0 && ((sn.scores || {})[pid] || 0) > 0 ? '<svg class="ic"><use href="#i-crown"/></svg>' : '') + avatarCircle(p.avatar || '', 'ava-chat') + '<b>' + escapeHtml(String(p.name || '?')) + '</b><span>' + ((sn.scores || {})[pid] || 0) + '</span>' + (found ? '<em>✓</em>' : '');
        chips.appendChild(chip);
      });
      document.getElementById('snSkipBtn').style.display = isHost && sn.phase === 'playing' ? '' : 'none';
      sakuClueBtn('snMoreBtn', sn, stageCount);
      if (sn.phase === 'over') renderMultiEnd('snapshot'); else document.getElementById('multiEndScreen').classList.remove('show');
      renderSnLog(sn);
    }
    function renderSnLog(sn) {
      const logEl = document.getElementById('snLog');
      if (!logEl) return;
      const log = gameLogList(sn);
      if (log.length === 0) { logEl.innerHTML = '<p style="text-align:center;color:var(--muted);">' + (window.t ? t('Nothing yet') : 'Nothing yet') + '</p>'; return; }
      logEl.innerHTML = '';
      log.slice(-60).reverse().forEach(e => {
        const d = document.createElement('div');
        d.className = 'br-log-' + ({ find: 'find', ans: 'ans', info: 'info' }[e.k] || 'info');
        d.innerHTML = e.txt;
        logEl.appendChild(d);
      });
    }

    // ⌨️ Snapshot! autocomplete — same dropdown UX as Blur (reused .bg-sug classes)
    let snSugHits = [], snSugIndex = -1;
    let snLastPreload = '';           // "gameId:roundIdx" already pre-warmed (Image cache)
    function hideSnSuggest() {
      const box = document.getElementById('snSuggest');
      if (box) { box.classList.remove('show'); box.innerHTML = ''; }
      snSugHits = []; snSugIndex = -1;
    }
    function snFindSuggestions(q) {
      const g = bgNorm(q);
      if (!g) return [];
      const ss = ((currentRoom || {}).settings || {}); // 🎚️ suggestions de la difficulté ; saisons réunies → tout le catalogue (une autre saison de la famille est acceptée)
      const pool = ss.snGroup ? snapPool() : sakuFilterDiff(snapPool(), ss.snDiff);
      const hits = [];
      pool.forEach((c, i) => {
        if (!c || !c.name) return;
        const gn = bgNorm(c.name);
        let rank = -1, via = '';
        if (gn === g) rank = 0;
        else if (gn.startsWith(g)) rank = 1;
        else if (gn.indexOf(g) >= 0) rank = 2;
        else (c.al || []).some(a => {
          const ga = bgNorm(a);
          if (!ga) return false;
          if (ga === g) { rank = 0; via = 'aka ' + a; return true; }
          if (ga.startsWith(g)) { rank = 1; via = 'aka ' + a; return true; }
          if (rank < 0 && ga.indexOf(g) >= 0) { rank = 2; via = 'aka ' + a; }
          return false;
        });
        if (rank >= 0) hits.push({ c, rank, via, i });
      });
      hits.sort((a, b) => (a.rank - b.rank) || (a.i - b.i));
      return hits.slice(0, 8);
    }
    function snPickSuggestion(h) {
      const inp = document.getElementById('snGuessInput');
      if (!inp || !h) return;
      inp.value = h.c.name;
      hideSnSuggest();
      snGuess();
    }
    function snClearGuessInput() { // ✕ at the end of the typing space
      const inp = document.getElementById('snGuessInput');
      if (!inp) return;
      inp.value = '';
      hideSnSuggest();
      try { inp.focus(); } catch (_e) {}
    }
    function updateSnSuggest() {
      const inp = document.getElementById('snGuessInput');
      const box = document.getElementById('snSuggest');
      if (!inp || !box) return;
      const sn = (currentRoom && currentRoom.sn) || {};
      if (sn.phase !== 'playing' || (sn.found || {})[playerId]) { hideSnSuggest(); return; }
      const q = inp.value;
      if (!bgNorm(q)) { hideSnSuggest(); return; }
      const hits = snFindSuggestions(q);
      if (!hits.length) { hideSnSuggest(); return; }
      snSugHits = hits; snSugIndex = -1;
      box.innerHTML = '';
      hits.forEach(h => {
        const row = document.createElement('div');
        row.className = 'bg-sug-row';
        const img = document.createElement('img');
        img.className = 'bg-sug-img'; img.src = h.c.image || ''; img.alt = ''; img.loading = 'lazy';
        const nm = document.createElement('span');
        nm.className = 'bg-sug-name'; nm.textContent = h.c.name;
        row.appendChild(img); row.appendChild(nm);
        if (h.via) {
          const tag = document.createElement('span');
          tag.className = 'bg-sug-via'; tag.textContent = h.via;
          row.appendChild(tag);
        }
        // 📱 tap-guard (scroll-friendly): pick only when the finger lifts within 12px
        row.addEventListener('pointerdown', (e) => { e.preventDefault(); row._psY = e.clientY; row._psX = e.clientX; });
        row.addEventListener('pointerup', (e) => {
          if (row._psY == null) return;
          const moved = Math.abs(e.clientY - row._psY) + Math.abs(e.clientX - row._psX);
          row._psY = null; row._psX = null;
          if (moved < 12) snPickSuggestion(h);
        });
        box.appendChild(row);
      });
      box.classList.add('show');
    }
    function snPaintSugSel() {
      const box = document.getElementById('snSuggest');
      if (!box) return;
      for (let i = 0; i < box.children.length; i++) box.children[i].classList.toggle('active', i === snSugIndex);
      const row = box.children[snSugIndex];
      if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
    }
    function snSugMove(d) {
      if (!snSugHits.length) return;
      snSugIndex = (snSugIndex + d + snSugHits.length) % snSugHits.length;
      snPaintSugSel();
    }
    function snSugAccept() { // Enter = highlighted suggestion, else the typed text
      if (snSugIndex >= 0 && snSugHits[snSugIndex]) snPickSuggestion(snSugHits[snSugIndex]);
      else { hideSnSuggest(); snGuess(); }
    }

    function cnInSetup() { return !!currentRoom && currentRoom.game === 'codenames' && (currentRoom.state === 'lobby' || currentRoom.state === 'teams'); }

    async function cnOpenTeams() {
      if (!isHost || !currentRoom || currentRoom.state !== 'lobby') return;
      await database.ref('rooms/' + roomCode + '/cn').set({ gameId: Date.now(), teams: {} });
      await database.ref('rooms/' + roomCode + '/state').set('teams');
      touchActivity();
    }
    function cnTeamsGate() {
      const room = currentRoom || {};
      const teams = cnTeams();
      const tt = (k) => (window.t ? t(k) : k);
      const redN = teams.red.members.length, blueN = teams.blue.members.length;
      // 🥷🎴 players are SPECTATORS by default — only team members count as ready,
      // so a benched player (or a queued one) never blocks the start
      if (redN + blueN < 4) return { ok: false, msg: tt('Code Names needs at least 4 players in teams (2+ per team)!') };
      if (redN < 2 || blueN < 2) return { ok: false, msg: tt('Each team needs at least 2 players!') };
      if (!teams.red.spy || !teams.blue.spy) return { ok: false, msg: tt('Each team needs a Ninja — drag a name tag into a NINJA spot!') };
      const spect = Object.keys(room.players || {}).filter(pid => !cnTeamOf(pid)).length + Object.keys(room.queue || {}).length;
      return { ok: true, msg: tt('Teams are ready — the host can deal!') + (spect ? ' ' + tt('(others spectate 👀)') : '') };
    }
    async function cnSetTeam(pid, team, spy) {
      if (!currentRoom || !roomCode || !cnInSetup()) return;
      if (pid !== playerId && !isHost) return;                    // host moves anyone, players only move themselves
      if (team && CN_TEAMS.indexOf(team) === -1) return;
      const upd = {};
      // 🥷🎴 a QUEUED spectator joining a team takes a free seat BY THEIR OWN CHOICE
      // (never automatic) — seat + team in one atomic update
      if (team && pid === playerId && !(currentRoom.players || {})[pid]) {
        const q = (currentRoom.queue || {})[pid];
        if (!q) return; // not in this room at all
        const slots = (currentRoom.maxPlayers || 8) - Object.keys(currentRoom.players || {}).length;
        if (slots <= 0) { showNotification(window.t ? t('All seats are taken — keep spectating until a seat frees up!') : 'All seats are taken — keep spectating until a seat frees up!'); return; }
        upd['players/' + pid] = { id: pid, ready: true, name: q.name || playerName, isHost: false, avatar: q.avatar || myAvatar() || '' };
        upd['queue/' + pid] = null;
      }
      const teams = cnTeams();
      if (spy === true && teams[team] && teams[team].spy && teams[team].spy !== pid) {
        showNotification(window.t ? t('That 🔑 is taken!') : 'That 🔑 is taken!'); return; // first drop wins
      }
      const cur = cnTeamOf(pid);
      if (cur === team) team = null;                              // re-tap the same team = back to the bench
      if (cur) {
        upd['cn/teams/' + cur + '/members/' + pid] = null;
        upd['players/' + pid + '/ready'] = false;                 // benched = spectator again
        if (teams[cur].spy === pid && team !== cur) upd['cn/teams/' + cur + '/spy'] = null; // 🔑 frees up — it is never auto-handled out
      }
      if (team) {
        upd['cn/teams/' + team + '/members/' + pid] = true;
        upd['players/' + pid + '/ready'] = true;                  // 🥷🎴 joining a team = being READY
        if (spy === true) upd['cn/teams/' + team + '/spy'] = pid;  // 🔑 same write = zero visual hop
        else if (spy === false && teams[team].spy === pid) upd['cn/teams/' + team + '/spy'] = null;
      }
      await database.ref('rooms/' + roomCode).update(upd);
      touchActivity();
    }
    function cnJoinTeam(team) { cnJoinRole(team, false); }
    // 🥷🎴 join a slot directly — SHOGUNS box = guesser, NINJA box = the 🔑.
    // Every path is ONE room update so the tag never hops agent→Ninja.
    async function cnJoinRole(team, asSpy) {
      if (!currentRoom || !roomCode || !cnInSetup()) return;
      const teams = cnTeams();
      const myTeam = cnTeamOf(playerId);
      const meSpy = teams[team].spy === playerId;
      if (asSpy) {
        if (meSpy) return cnSetTeam(playerId, team);              // drop back onto my NINJA box = bench
        if (teams[team].spy) { showNotification(window.t ? t('That 🔑 is taken!') : 'That 🔑 is taken!'); return; }
        if (myTeam === team) return cnSetSpy(team, playerId);     // already in the team: single write to the key
        return cnSetTeam(playerId, team, true);                   // 🔑 ATOMIC: seat/team/Ninja in one update
      } else {
        if (myTeam === team) {
          if (meSpy) return cnSetSpy(team, null);                 // Ninja → plain Shogun (single write)
          return cnSetTeam(playerId, team);                       // re-tap = bench
        }
        return cnSetTeam(playerId, team);
      }
    }

    // ---- 🥷🎴 DRAG & DROP: slide YOUR OWN name tag between the boxes ----
    let cnDnd = null;
    function cnMakeDraggable(el, pid) {
      if (!el || el._cnDnd) return; el._cnDnd = true;
      el.classList.add('cn-me-drag');
      el._cnDragPid = pid || playerId; // your own tag — or ANY tag when you're the host
      el.title = window.t ? t('Drag me to a box!') : 'Drag me to a box!';
      el.addEventListener('pointerdown', cnDragStart);
    }
    // 👑✕ host admin chips on a tag: make host & kick (queued visitors: kick only)
    function cnAdminBtns(container, p, pid, queued) {
      if (!isHost || pid === playerId) return;
      const mk = (cls, title, svg, fn) => {
        const b = document.createElement('button');
        b.className = 'player-admin-btn ' + cls; b.title = title; b.innerHTML = svg;
        b.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
        container.appendChild(b);
      };
      const crownSvg = '<svg viewBox="0 0 24 24" width="15" height="15"><path d="M2 8 L7 12.5 L12 4 L17 12.5 L22 8 L20 18 L4 18 Z" fill="#fff"/></svg>';
      const xSvg = '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M6 6 L18 18 M18 6 L6 18" stroke="#fff" stroke-width="3.2" stroke-linecap="round" fill="none"/></svg>';
      if (!queued) mk('crown-btn', 'Make host', crownSvg, () => confirmTransferHost(pid));
      mk('kick-btn', 'Kick from the room', xSvg, () => queued ? window.kickQueued && kickQueued(pid) : confirmKickPlayer(pid));
    }
    function cnDropZones() {
      const zones = [];
      const z = (id, team, spy, bench) => { const el = document.getElementById(id); if (el) zones.push({ el: el, team: team, spy: spy, bench: bench, rect: el.getBoundingClientRect() }); };
      z('cnSpect', null, null, true); // the 👀 bench strip
      CN_TEAMS.forEach(team => {
        z(team === 'red' ? 'cnBoxAgentsRed' : 'cnBoxAgentsBlue', team, false, false);
        z(team === 'red' ? 'cnBoxSpiesRed' : 'cnBoxSpiesBlue', team, true, false);
      });
      return zones;
    }
    function cnDragStart(e) {
      if (cnDnd || !cnInSetup()) return;
      if (e.target && e.target.closest && e.target.closest('button')) return; // 👑✕ admin chips are taps, not drags
      const src = e.currentTarget;
      const dragPid = src._cnDragPid || playerId;
      if (dragPid !== playerId && !isHost) return; // you drag YOURSELF — the host drags ANYONE
      const startX = e.clientX, startY = e.clientY;
      const r = src.getBoundingClientRect();
      const zones = cnDropZones();
      let moved = false, over = null;
      const hit = (zn, ev) => { const b = zn.rect; return ev.clientX >= b.left && ev.clientX <= b.right && ev.clientY >= b.top && ev.clientY <= b.bottom; };
      const ghost = src.cloneNode(true);
      ghost.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;margin:0;z-index:9999;pointer-events:none;opacity:0.9;transform:scale(1.05) rotate(1.5deg);filter:drop-shadow(0 6px 14px rgba(0,0,0,0.55));';
      const move = (ev) => {
        if (!moved) {
          if (Math.abs(ev.clientX - startX) + Math.abs(ev.clientY - startY) < 8) return; // tiny jiggle = not a drag
          document.body.appendChild(ghost);
          src.classList.add('cn-drag-src');
          moved = true;
        }
        ghost.style.left = (r.left + ev.clientX - startX) + 'px';
        ghost.style.top = (r.top + ev.clientY - startY) + 'px';
        over = null;
        zones.forEach(zn => { const h = hit(zn, ev); zn.el.classList.toggle('cn-over', h); if (h) over = zn; });
      };
      const up = () => {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
        document.removeEventListener('pointercancel', up);
        zones.forEach(zn => zn.el.classList.remove('cn-over'));
        if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
        src.classList.remove('cn-drag-src');
        cnDnd = null;
        if (moved && over) cnDropOn(over, dragPid);
      };
      cnDnd = src;
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
      document.addEventListener('pointercancel', up);
    }
    function cnDropOn(zone, pid) {
      pid = pid || playerId;
      const teams = cnTeams();
      if (pid === playerId) {
        const myTeam = cnTeamOf(playerId);
        if (zone.bench) { if (myTeam) cnSetTeam(playerId, myTeam); return; } // drop back to the 👀 bench = leave
        if (!zone.spy && myTeam === zone.team && teams[zone.team].spy !== playerId) return; // already my Shogun box
        if (zone.spy && myTeam === zone.team && teams[zone.team].spy === playerId) return;    // already my 🔑
        cnJoinRole(zone.team, !!zone.spy);
        return;
      }
      // 🥷🎴 the HOST drags any SEATED player into place — but a QUEUED spectator can
      // never be seated by anyone else (their own choice, always)
      if (!isHost) return;
      if (!(currentRoom.players || {})[pid]) {
        if ((currentRoom.queue || {})[pid]) showNotification(window.t ? t('Queued visitors join by themselves!') : 'Queued visitors join by themselves!');
        return;
      }
      const theirTeam = cnTeamOf(pid);
      if (zone.bench) { if (theirTeam) cnSetTeam(pid, theirTeam); return; }
      if (zone.spy) {
        if (teams[zone.team].spy === pid) return;
        if (teams[zone.team].spy) { showNotification(window.t ? t('That 🔑 is taken!') : 'That 🔑 is taken!'); return; }
        if (theirTeam === zone.team) cnSetSpy(zone.team, pid);
        else cnSetTeam(pid, zone.team, true); // host: team+🔑 atomically too
      } else {
        if (theirTeam === zone.team) { if (teams[zone.team].spy === pid) cnSetSpy(zone.team, null); }
        else cnSetTeam(pid, zone.team);
      }
    }
    function cnMove(pid, team) { cnSetTeam(pid, team); }          // host chips
    async function cnSetSpy(team, pid) {
      if (!currentRoom || !cnInSetup() || CN_TEAMS.indexOf(team) === -1) return;
      const teams = cnTeams();
      if (pid !== null && (teams[team].members.indexOf(pid) === -1 || teams[team].spy === pid)) return;
      // the host, the player themself, or the current Ninja may reassign the role (pid null = demote)
      if (!(isHost || pid === playerId || teams[team].spy === playerId)) return;
      await database.ref('rooms/' + roomCode + '/cn/teams/' + team + '/spy').set(pid);
      touchActivity();
    }
    async function cnRandomTeams() {
      if (!isHost || !currentRoom || !cnInSetup()) return;
      // 🥷🎴 b122: shuffle EVERY player sitting in the lobby into the boxes — any count,
      // and it NEVER launches the game (the gate banner still decides when START unlocks)
      const pids = shuffleArray(Object.keys(currentRoom.players || {}));
      if (!pids.length) { showNotification(window.t ? t('Nobody to shuffle yet!') : 'Nobody to shuffle yet!'); return; }
      const halves = [[], []];
      pids.forEach((p, i) => halves[i % 2].push(p));
      if (Math.random() < 0.5) halves.reverse(); // which half lands in RED is random too
      const mk = (arr) => { const m = {}; arr.forEach(p => { m[p] = true; }); return { spy: arr[0] || null, members: m }; };
      await database.ref('rooms/' + roomCode + '/cn/teams').set({ red: mk(halves[0]), blue: mk(halves[1]) });
      touchActivity();
    }
    // Remove vanished players from rosters (+ hand their key to the next member)
    function cnPruneTeams() {
      if (!isHost || !currentRoom || !roomCode) return;
      const players = currentRoom.players || {};
      const teams = cnTeams();
      const upd = {}; let touch = false;
      CN_TEAMS.forEach(tt => {
        const alive = teams[tt].members.filter(m => players[m]);
        teams[tt].members.forEach(m => { if (!players[m]) { upd['cn/teams/' + tt + '/members/' + m] = null; touch = true; } });
        if (alive.length === 0 && teams[tt].spy) { upd['cn/teams/' + tt + '/spy'] = null; touch = true; }
        else if (alive.length > 0 && teams[tt].spy && !players[teams[tt].spy]) { upd['cn/teams/' + tt + '/spy'] = alive[0]; touch = true; }
      });
      if (touch) database.ref('rooms/' + roomCode).update(upd).catch(() => {});
    }

    // ---- the deal: 25 cards + secret color key ----
    function cnBuildKey(first) { // b102: fixed 4×6 = 24 cards — 🔵 BLUE always starts (8 agents), 🔴 RED has 7, 8 bystanders, 1 💀
      // 🎲 shuffleArray returns a COPY — keep it! (the old code dropped the
      // shuffled result, so every board stacked agents first, then bystanders
      // and 💀 — fully random positions now)
      const cols = shuffleArray([].concat(
        Array(8).fill('blue'),
        Array(7).fill('red'),
        Array(8).fill('beige'),
        ['black']
      ));
      const key = {}; cols.forEach((c, i) => { key[String(i)] = c; });
      return key;
    }
    function cnPickBoard(room) {
      const accountData = Object.values((room && room.accounts) || {});
      const settings = (room && room.settings) || {};
      const source = settings.source || (accountData.length > 0 ? 'favorites' : 'generic');
      const generic = sakuCleanChars((typeof GENERIC_CHARACTERS !== 'undefined' && Array.isArray(GENERIC_CHARACTERS)) ? GENERIC_CHARACTERS : []);
      const seenIds = new Set(); const out = [];
      const pick = (list, n) => {
        const pool = shuffleArray((list || []).filter(c => c && c.id != null && !seenIds.has(c.id)));
        pool.slice(0, Math.max(0, n)).forEach(c => { seenIds.add(c.id); out.push(c); });
      };
      const allChars = []; accountData.forEach(a => allChars.push.apply(allChars, sakuCleanChars((a && a.characters) || [])));
      if (source === 'favorites' && accountData.length > 0) {
        const n = accountData.length, per = Math.floor(24 / n);
        accountData.forEach((acc, i) => pick(sakuCleanChars((acc && acc.characters) || []), per + (i < (24 - per * n) ? 1 : 0)));
        if (out.length < 24) pick(allChars, 24 - out.length);
      } else if (source === 'mix' && accountData.length > 0) {
        const wantG = Math.max(0, Math.min(24, settings.mixCount != null ? Math.round(24 * settings.mixCount / (settings.characterCount || 24)) : 12));
        pick(generic, wantG);
        if (out.length < 24) pick(allChars, 24 - out.length);
        if (out.length < 24) pick(generic, 24 - out.length); // short favorites → generic tops up (never the reverse dupe)
      } else if (source === 'watched' && accountData.length > 0) {
        pick(watchedPoolChars(room), 24);
      }
      if (out.length < 24) pick(generic, 24 - out.length); // top-up or the plain full-generic board
      return out.slice(0, 24);
    }
    async function cnDeal() {
      if (!isHost || !currentRoom || !roomCode) return;
      const board = cnPickBoard(currentRoom);
      if (board.length < 24) { showNotification(window.t ? t('Not enough characters in the pool for a 4×6 board!') : 'Not enough characters in the pool for a 4×6 board!'); return; }
      const first = 'blue'; // 🔵 always starts — it owns the extra agent (8 v 7)
      const key = cnBuildKey(first);
      const upd = {
        state: 'playing',
        'cn/gameId': Date.now(),
        'cn/board': board,
        'cn/key': key,
        'cn/first': first,
        'cn/turn': first,
        'cn/phase': 'clue',
        'cn/clue': null,
        'cn/guessesLeft': 0,
        'cn/revealed': null,
        'cn/sug': null,
        'cn/rem': { red: 7, blue: 8 },
        'cn/bonus': null, // 🎁 chainable +1 bonus guess active?
        'cn/winner': null,
        'cn/log': null
      };
      await database.ref('rooms/' + roomCode).update(upd);
      touchActivity();
      cnPushLog('info', '🗝 ' + (window.t ? t('Board dealt!') : 'Board dealt!') + ' ' + (window.t ? t('🔵 BLUE starts (8 agents) — 🔴 RED has 7!') : '🔵 BLUE starts (8 agents) — 🔴 RED has 7!'));
    }
    async function cnStartGame() {
      if (!isHost || !currentRoom || !cnInSetup()) return;
      const gate = cnTeamsGate();
      if (!gate.ok && !sakuIsAdmin()) { if (gate.msg) showNotification(gate.msg); return; }
      await cnDeal();
      touchActivity();
    }

    // ---- the clue (the Ninja) ----
    function cnSendClue() {
      const cn = (currentRoom && currentRoom.cn) || {};
      if (!currentRoom || currentRoom.state !== 'playing' || cn.phase !== 'clue') return;
      const teams = cnTeams(cn);
      const myTeam = cnTeamOf(playerId, cn);
      if (myTeam !== cn.turn) { showNotification(window.t ? t('Wait for your team\'s turn!') : 'Wait for your team\'s turn!'); return; }
      if (teams[myTeam].spy !== playerId) { showNotification(window.t ? t('Only the Ninja can give the clue!') : 'Only the Ninja can give the clue!'); return; }
      const w = (document.getElementById('cnClueWord').value || '').trim().replace(/\s+/g, ' ');
      const n = parseInt((document.getElementById('cnClueNum').value || '0'), 10);
      // 🥷🎴 b123: multi-word clues are welcome (freedom!) — up to 40 chars — but they may
      // never BE a visible name: exact match · one word of it · the full name inside the
      // phrase · or the full name scrambled across the clue words.
      if (!(w.length >= 1 && w.length <= 40)) { showNotification(window.t ? t('The clue must be 1-40 characters!') : 'The clue must be 1-40 characters!'); return; }
      if (!(n >= 1 && n <= 9)) { showNotification(window.t ? t('Tap the targeted cards to set the count!') : 'Tap the targeted cards to set the count!'); return; }
      const lower = w.toLowerCase();
      const wTok = new Set(lower.split(/[\s,\-'’\.]+/).filter(Boolean));
      const forbidden = (cn.board || []).some(c => {
        const nm = String((c && c.name) || '').toLowerCase().trim().replace(/\s+/g, ' ');
        if (!nm) return false;
        const nTok = nm.split(/[\s,\-'’\.]+/).filter(Boolean);
        return nm === lower || nTok.indexOf(lower) !== -1 || (nm.length >= 3 && lower.indexOf(nm) !== -1) || (nTok.length > 1 && nTok.every(tk => wTok.has(tk)));
      });
      if (forbidden) { showNotification(window.t ? t('The clue can\'t be part of a visible character name!') : 'The clue can\'t be part of a visible character name!'); return; }
      database.ref('rooms/' + roomCode).update({ 'cn/clue': { word: w, n: n, by: playerId, at: Date.now() }, 'cn/phase': 'guess', 'cn/guessesLeft': n, 'cn/sug': null });
      touchActivity();
      cnPushLog('clue-' + myTeam, cnEmoji(myTeam) + ' 🕵️ <b>' + escapeHtml(cnNameOf(playerId)) + '</b> ' + (window.t ? t('clues:') : 'clues:') + ' <b>"' + escapeHtml(w) + '" ×' + n + '</b>');
      document.getElementById('cnClueWord').value = '';
    }

    // ---- guessing (teammates) — pure resolver keeps rules unit-testable ----
    function cnResolveGuess(cn, team, idx, guesserHtml) {
      const res = { err: null, upd: {}, logs: [] };
      if (!cn || !cn.board || !cn.board[idx]) { res.err = 'card'; return res; }
      const color = cnColorKey(cn, idx);
      if (!color) { res.err = 'card'; return res; }
      const rev = cn.revealed || {};
      if (rev[String(idx)]) { res.err = 'taken'; return res; }
      const turn = cn.turn, other = turn === 'red' ? 'blue' : 'red';
      const rem = Object.assign({ red: 7, blue: 8 }, cn.rem || {});
      const left = cn.guessesLeft || 0;
      const t = (k) => (window.t ? window.t(k) : k);
      res.upd['cn/sug'] = null; // 🥷🎴 a committed pick clears every suggestion dot
      const charName = escapeHtml(String(((cn.board[idx] || {}).name) || '?'));
      res.upd['cn/revealed/' + idx] = color;
      const endTurn = () => { res.upd['cn/turn'] = other; res.upd['cn/phase'] = 'clue'; res.upd['cn/clue'] = null; res.upd['cn/guessesLeft'] = 0; res.upd['cn/bonus'] = null; };
      const win = (team2, reason) => {
        res.upd['cn/phase'] = 'over'; res.upd['cn/winner'] = { team: team2, reason: reason }; res.upd['state'] = 'finished'; res.upd['cn/guessesLeft'] = 0;
        res.logs.push({ k: 'win', txt: '🏆 ' + cnEmoji(team2) + ' ' + t('team WINS the Code Names game!') });
        res.winnerFlag = true;
      };
      if (color === turn) {
        res.upd['cn/rem/' + turn] = (rem[turn] || 0) - 1;
        res.logs.push({ k: 'find-' + turn, txt: '✅ ' + cnEmoji(turn) + ' ' + guesserHtml + ' → ' + charName });
        if (res.upd['cn/rem/' + turn] <= 0) { win(turn, 'agents'); }
        else if (left - 1 <= 0) {
          // 🎁 every guess burned so far was GOOD → chainable +1 bonus: pick
          // again for another +1, or Pass to stop voluntarily (wrong = turn over)
          res.upd['cn/guessesLeft'] = 1;
          res.upd['cn/bonus'] = true;
          res.logs.push({ k: 'bonus', txt: '🎁 ' + cnEmoji(turn) + ' ' + t('earned a +1 bonus guess — keep going or pass!') });
        }
        else { res.upd['cn/guessesLeft'] = left - 1; }
      } else if (color === 'black') {
        res.logs.push({ k: 'black', txt: '🖤 ' + guesserHtml + ' ' + t('hit the ASSASSIN') + ' (' + charName + ') — ' + t('instant loss!') });
        win(other, 'assassin');
      } else if (color === 'beige') {
        res.logs.push({ k: 'beige', txt: '🤍 ' + guesserHtml + ' → ' + charName + ' ' + t('was a bystander — turn over') });
        endTurn();
      } else { // the OTHER team's agent — revealed for them, turn handed over
        res.upd['cn/rem/' + other] = (rem[other] || 0) - 1;
        res.logs.push({ k: 'find-' + other, txt: cnEmoji(other) + ' ' + guesserHtml + ' → ' + charName + ' ' + t('…was one of the OPPONENTS\' cards! Turn over') });
        if (res.upd['cn/rem/' + other] <= 0) { win(other, 'agents'); }
        else { endTurn(); }
      }
      return res;
    }
    function cnCanIGuess(cn) {
      cn = cn || (currentRoom && currentRoom.cn) || {};
      if (!currentRoom || currentRoom.state !== 'playing' || cn.phase !== 'guess') return false;
      const myTeam = cnTeamOf(playerId, cn);
      if (myTeam !== cn.turn) return false;
      return cnTeams(cn)[myTeam].spy !== playerId;
    }
    // 🥷🎴 TWO-STEP pick, right on the card: tap = SUGGEST (your avatar dot shows
    // to everybody), the green ✓ = the real pick. Suggesting needs YOUR turn —
    // same rule as picking (wrong team / Ninja / off-turn: nothing happens).
    function cnSuggest(idx) {
      const cn = (currentRoom && currentRoom.cn) || {};
      if (!cnCanIGuess(cn)) {
        if (cn.phase === 'guess' && currentRoom && cnTeamOf(playerId, cn) === cn.turn) showNotification(window.t ? t('The Ninja watches — teammates suggest the cards!') : 'The Ninja watches — teammates suggest the cards!');
        return;
      }
      const rev = cn.revealed || {};
      if (rev[String(idx)]) return;
      const mine = !!((((cn.sug || {})[String(idx)]) || {})[playerId]);
      database.ref('rooms/' + roomCode + '/cn/sug/' + idx + '/' + playerId).set(mine ? null : true); // re-tap = unsuggest
      touchActivity();
    }
    async function doCnGuess(idx) {
      const cn = (currentRoom && currentRoom.cn) || {};
      if (!cnCanIGuess(cn)) return;
      const myTeam = cnTeamOf(playerId, cn);
      const res = cnResolveGuess(cn, myTeam, idx, '<b>' + escapeHtml(cnNameOf(playerId)) + '</b>');
      if (res.err) return;
      await database.ref('rooms/' + roomCode).update(res.upd);
      touchActivity();
      res.logs.forEach(l => cnPushLog(l.k, l.txt));
    }
    async function cnPass() {
      const cn = (currentRoom && currentRoom.cn) || {};
      if (!cnCanIGuess(cn)) return;
      const myTeam = cnTeamOf(playerId, cn);
      const other = myTeam === 'red' ? 'blue' : 'red';
      await database.ref('rooms/' + roomCode).update({ 'cn/turn': other, 'cn/phase': 'clue', 'cn/clue': null, 'cn/guessesLeft': 0, 'cn/sug': null, 'cn/bonus': null });
      touchActivity();
      cnPushLog('info', '⏭ ' + cnEmoji(myTeam) + ' <b>' + escapeHtml(cnNameOf(playerId)) + '</b> ' + (window.t ? t('passes — next team!') : 'passes — next team!'));
    }

    // ---- host watchdog (Ninja rage-quit? whole team gone? rescue the game) ----
    async function cnWatchdog() {
      if (!isHost || !roomCode || !currentRoom || currentRoom.state !== 'playing') return;
      const cn = currentRoom.cn || {};
      if (cn.phase === 'over') return;
      const players = currentRoom.players || {};
      const teams = cnTeams(cn);
      const otherT = (tt) => (tt === 'red' ? 'blue' : 'red');
      // 1) a whole team vanished → the other team wins by forfeit
      for (const tt of CN_TEAMS) {
        const alive = teams[tt].members.filter(pid => players[pid]);
        if (teams[tt].members.length > 0 && alive.length === 0) {
          await database.ref('rooms/' + roomCode).update({ 'cn/phase': 'over', 'cn/winner': { team: otherT(tt), reason: 'team-left' }, state: 'finished' });
          cnPushLog('win', cnEmoji(otherT(tt)) + ' ' + (window.t ? t('wins — the other team left!') : 'wins — the other team left!'));
          return;
        }
      }
      // 2) prune vanished members + reassign a dead Ninja's key (any state)
      cnPruneTeams();
      // 3) guess phase stalled: nobody connected can pick a card → auto end the turn
      if (cn.phase === 'guess') {
        const teamsNow = cnTeams(cn);
        const turnGuessers = teamsNow[cn.turn].members.filter(pid => players[pid] && pid !== teamsNow[cn.turn].spy);
        if (turnGuessers.length === 0) {
          await database.ref('rooms/' + roomCode).update({ 'cn/turn': otherT(cn.turn), 'cn/phase': 'clue', 'cn/clue': null, 'cn/guessesLeft': 0, 'cn/sug': null });
        }
      }
    }

    // ---- team-setup screen ----
    function renderCnTeams() {
      const room = currentRoom || {};
      const players = room.players || {};
      const teams = cnTeams();
      const seated = Object.keys(players);
      const tt = (k) => (window.t ? t(k) : k);
      CN_TEAMS.forEach(team => {
        const agentsEl = document.getElementById(team === 'red' ? 'cnAgentsRed' : 'cnAgentsBlue');
        const spiesEl = document.getElementById(team === 'red' ? 'cnSpiesRed' : 'cnSpiesBlue');
        if (agentsEl) agentsEl.innerHTML = '';
        if (spiesEl) spiesEl.innerHTML = '';
        const members = teams[team].members.filter(m => players[m]);
        const spy = teams[team].spy && players[teams[team].spy] ? teams[team].spy : null;
        const cap = document.getElementById(team === 'red' ? 'cnTeamRedTitle' : 'cnTeamBlueTitle');
        cap.innerHTML = cnEmoji(team) + ' ' + (team === 'red' ? tt('RED team') : tt('BLUE team')) + ' <small>' + members.length + tt(' player(s)') + '</small>';
        const mkRow = (pid, inSpies) => {
          const p = players[pid] || {};
          const row = document.createElement('div');
          row.className = 'cn-member' + (pid === playerId ? ' me' : '') + (inSpies ? ' spy cn-spy-slot' : '');
          row.innerHTML = avatarCircle(p.avatar || '', 'ava-chat') +
            '<span class="cn-member-name">' + escapeHtml(String(p.name || '?')) + (pid === playerId ? ' <i>(' + tt('You') + ')</i>' : '') + '</span>' +
            ''; // b122: no inline NINJA tag — the NINJA box itself says it
          // 🥷🎴 everyone is read-only… except: YOU drag your tag, the HOST drags ANYONE
          if (p.isHost) row.innerHTML += ' <span class="host-badge cn-host-crown">' + ic('crown') + '</span>';
          if (pid === playerId || isHost) cnMakeDraggable(row, pid);
          cnAdminBtns(row, p, pid, false);
          return row;
        };
        const guessers = members.filter(m => m !== spy);
        if (!guessers.length) agentsEl.innerHTML = '<p class="cn-empty">' + tt('Nobody here yet…') + '</p>';
        else guessers.forEach(pid => agentsEl.appendChild(mkRow(pid, false)));
        if (!spy) spiesEl.innerHTML = '<p class="cn-empty">' + tt('(none yet)') + '</p>';
        else spiesEl.appendChild(mkRow(spy, true));
      });
      // bench = seated players who picked no team (spectators by default 🥷🎴)
      const benchEl = document.getElementById('cnBench');
      benchEl.innerHTML = '';
      const unseated = seated.filter(pid => !cnTeamOf(pid));
      // 🥷🎴 + the ⏳ queue: spectators too — they join a team by THEIR OWN choice
      const queue = currentRoom.queue || {};
      const queuedIds = Object.keys(queue).sort((a, b) => ((queue[a] || {}).joinedAt || 0) - ((queue[b] || {}).joinedAt || 0));
      const spectWrap = document.getElementById('cnSpect');
      if (spectWrap) spectWrap.style.display = (unseated.length || queuedIds.length) ? 'flex' : 'none';
      unseated.forEach(pid => {
        const p = players[pid] || {};
        const chip = document.createElement('div');
        chip.className = 'cn-member' + (pid === playerId ? ' me' : '');
        chip.innerHTML = avatarCircle(p.avatar || '', 'ava-chat') + '<span class="cn-member-name">' + escapeHtml(String(p.name || '?')) + (pid === playerId ? ' <i>(' + tt('You') + ')</i>' : '') + '</span>' + (p.isHost ? ' <span class="host-badge cn-host-crown">' + ic('crown') + '</span>' : '');
        if (pid === playerId || isHost) cnMakeDraggable(chip, pid); // you → your tag · host → any tag
        cnAdminBtns(chip, p, pid, false);
        benchEl.appendChild(chip);
      });
      queuedIds.forEach(pid => {
        const q = queue[pid] || {};
        const chip = document.createElement('div');
        chip.className = 'cn-member cn-queued' + (pid === playerId ? ' me' : '');
        chip.innerHTML = avatarCircle(q.avatar || '', 'ava-chat') + '<span class="cn-member-name">' + escapeHtml(String(q.name || '?')) + (pid === playerId ? ' <i>(' + tt('You') + ')</i>' : '') + '</span><span class="cn-qtag">' + tt('spectating') + '</span>';
        if (pid === playerId) cnMakeDraggable(chip, pid); // ⏳ queued: I alone can drag myself in (BY CHOICE)
        cnAdminBtns(chip, null, pid, true); // host can kick a queued visitor
        benchEl.appendChild(chip);
      });
      // my join buttons adapt (Join ↔ Leave)
      const myTeam = cnTeamOf(playerId);
      // 4 Join buttons (tap way — dragging works too 🥷🎴)
      const jr = document.getElementById('cnJoinRed'), jb = document.getElementById('cnJoinBlue');
      const myRed = myTeam === 'red', myBlue = myTeam === 'blue';
      if (jr) {
        jr.textContent = (myRed && teams.red.spy !== playerId) ? tt('Leave') + ' 🔴' : tt('Join') + ' 🔴';
        jb.textContent = (myBlue && teams.blue.spy !== playerId) ? tt('Leave') + ' 🔵' : tt('Join') + ' 🔵';
        jr.classList.toggle('selected', myRed && teams.red.spy !== playerId);
        jb.classList.toggle('selected', myBlue && teams.blue.spy !== playerId);
      }
      ['red', 'blue'].forEach(t2 => { // 🔑 NINJA buttons: Join as / Leave / Taken
        const b = document.getElementById(t2 === 'red' ? 'cnJoinSpiesRed' : 'cnJoinSpiesBlue');
        if (!b) return;
        const mine = teams[t2].spy === playerId, taken = !!teams[t2].spy && !mine;
        b.textContent = mine ? tt('Leave') + ' 🔑' : taken ? tt('Taken') : tt('Join as 🔑');
        b.disabled = taken;
        b.classList.toggle('selected', mine);
      });
      // gating + host controls
      const gate = cnTeamsGate();
      document.getElementById('cnTeamsStatus').textContent = gate.msg;
      document.getElementById('cnTeamsStatus').className = 'selection-status ' + (gate.ok ? 'ready' : 'waiting');
      const rb = document.getElementById('cnRandomBtn'); if (rb) rb.style.display = isHost ? 'inline-block' : 'none';
    }

    // ---- live game screen ----
    function updateCodenames() {
      const cn = (currentRoom && currentRoom.cn) || {};
      if (!cn.gameId) return;
      if (cn.phase === 'over') { renderMultiEnd('codenames'); return; }
      document.getElementById('multiEndScreen').classList.remove('show');
      const teams = cnTeams(cn);
      const myTeam = cnTeamOf(playerId, cn);
      const turn = cn.turn, otherT = turn === 'red' ? 'blue' : 'red';
      const rem = cn.rem || { red: 9, blue: 8 };
      const tt = (k) => (window.t ? t(k) : k);
      document.getElementById('cnScoreRed').innerHTML = '🔴 <b>' + (rem.red != null ? rem.red : '?') + '</b>';
      document.getElementById('cnScoreBlue').innerHTML = '🔵 <b>' + (rem.blue != null ? rem.blue : '?') + '</b>';
      // my role chip
      const turnSpy = teams[turn].spy;
      const roleEl = document.getElementById('cnMyRole');
      roleEl.className = 'cn-role' + (myTeam ? ' ' + myTeam : '');
      roleEl.innerHTML = myTeam
        ? cnEmoji(myTeam) + ' ' + tt('Your team') + (teams[myTeam].spy === playerId ? ' · <b>' + tt('you are the 🕵️ NINJA') + '</b>' : '')
        : tt('Spectating — pick a team next round!');
      // turn banner
      const banner = document.getElementById('cnTurnBanner');
      banner.className = 'cn-turn ' + turn;
      if (cn.phase === 'clue') {
        banner.innerHTML = cnEmoji(turn) + ' ' + (turnSpy === playerId
          ? tt('Your turn — give a clue!')
          : tt('⏳ clue time —') + ' 🕵️ <b>' + escapeHtml(cnNameOf(turnSpy)) + '</b> ' + tt('is thinking…'));
      } else if (cn.bonus) {
        banner.innerHTML = '🎁 ' + cnEmoji(turn) + ' <b>' + tt('+1 BONUS guess!') + '</b> ' + tt('A right pick chains another +1 — or Pass to stop.');
      } else {
        const n = cn.guessesLeft || 0;
        banner.innerHTML = cnEmoji(turn) + ' ' + tt('pick phase —') + ' <b>' + n + '</b> ' + (n > 1 ? tt('card(s) left to pick') : tt('card left to pick'));
      }
      // the live clue
      document.getElementById('cnClueBar').innerHTML = cn.clue
        ? '<span class="cn-clue-tag' + '">' + cnEmoji(turn) + ' ' + tt('CLUE') + '</span> <b>"' + escapeHtml(String(cn.clue.word || '?')) + '"</b> <span class="cn-clue-n">×' + (cn.clue.n || '?') + '</span>'
        : '<span class="cn-clue-wait">' + tt('no clue yet…') + '</span>';
      // input area: exactly ONE of the three rows is visible
      const iAmSpyTurn = turnSpy === playerId && myTeam === turn;
      const iCanGuess = cnCanIGuess(cn);
      const clueRow = document.getElementById('cnClueInput');
      const guessRow = document.getElementById('cnGuessRow');
      const waitMsg = document.getElementById('cnWaitMsg');
      clueRow.style.display = (cn.phase === 'clue' && iAmSpyTurn) ? 'flex' : 'none';
      guessRow.style.display = (cn.phase === 'guess' && iCanGuess) ? 'flex' : 'none';
      // 🥷🎴 ninja tap-to-count: keep the selection only while it makes sense
      const cluePick = cn.phase === 'clue' && iAmSpyTurn;
      if (!cluePick) { if (cnClueSel.size) cnClueSel = new Set(); }
      else if (cnGameIdForSel !== (cn.gameId || 0)) { cnClueSel = new Set(); cnGameIdForSel = cn.gameId || 0; }
      syncCnClueNum();
      const clueHint = document.getElementById('cnClueHint');
      if (clueHint) clueHint.style.display = clueRow.style.display === 'none' ? 'none' : 'block';
      let waitTxt = '';
      if (cn.phase === 'clue' && !iAmSpyTurn) waitTxt = myTeam === turn ? tt('Waiting for YOUR Ninja to give the clue…') : tt('Waiting for the other team\'s clue…');
      if (cn.phase === 'guess' && !iCanGuess) waitTxt = myTeam === turn ? tt('Your team is picking — Ninja, stay silent! 🤫') : tt('The other team is picking…');
      waitMsg.textContent = waitTxt;
      waitMsg.style.display = waitTxt ? 'block' : 'none';
      // board + log
      const spyView = teams.red.spy === playerId || teams.blue.spy === playerId;
      renderCnBoard(cn, spyView, iCanGuess, cluePick);
      renderCnLog(cn);
      try { renderCnPhoneHead(cn, teams, rem); } catch (e) {}
    }
    // 🥷🎴 clue taps: the Ninja TAPS the targeted cards — the ×N sets itself
    let cnClueSel = new Set();        // tapped card indices (client-side only)
    let cnGameIdForSel = 0;           // last gameId the selection belongs to
    function syncCnClueNum() {
      const num = document.getElementById('cnClueNum');
      if (num) num.value = String(cnClueSel.size);
    }
    function renderCnBoard(cn, spyView, canPick, cluePick) {
      const grid = document.getElementById('cnBoard');
      grid.innerHTML = '';
      const rev = cn.revealed || {};
      (cn.board || []).forEach((c, i) => {
        const col = cnColorKey(cn, i);
        const rv = rev[String(i)] || null;
        const d = document.createElement('div');
        d.className = 'cn-card';
        if (rv) {
          d.classList.add('cn-rev', 'cn-rev-' + rv);
          d.innerHTML = '<img src="' + sakuSafeImg(c && c.image) + '" alt="" loading="lazy"><div class="cn-stamp cn-stamp-' + rv + '">' + (rv === 'black' ? '💀' : '✓') + '</div><div class="cn-side"><div class="cn-name">' + escapeHtml(String((c && c.name) || '?')) + '</div></div>';
        } else {
          if (spyView && col) d.classList.add('cn-key-' + col);
          const suggesters = Object.keys((cn.sug || {})[String(i)] || {}).filter(spid => (currentRoom.players || {})[spid]);
          const pickable = canPick && !spyView;
          if (pickable) {
            d.classList.add('can-pick');
            d.addEventListener('click', () => cnSuggest(i)); // tap = (un)suggest, not a commit
          }
          // 🥷🎴 clue phase: the Ninja taps THEIR OWN team's cards to set the count
          if (cluePick && col === cn.turn) {
            d.classList.add('cn-clueable');
            if (cnClueSel.has(i)) d.classList.add('cn-clue-sel');
            d.addEventListener('click', () => {
              if (cnClueSel.has(i)) cnClueSel.delete(i); else cnClueSel.add(i);
              d.classList.toggle('cn-clue-sel');
              syncCnClueNum();
            });
          }
          d.innerHTML = '<img src="' + sakuSafeImg(c && c.image) + '" alt="" loading="lazy">' +
            '<div class="cn-side"><div class="cn-name">' + escapeHtml(String((c && c.name) || '?')) + '</div></div>';
          // 👤 suggestion dots — public! no suggestions = no circles at all
          if (suggesters.length) {
            const side = d.querySelector('.cn-side') || d;
            const dots = document.createElement('div');
            dots.className = 'cn-sugs';
            suggesters.slice(0, 4).forEach(spid => {
              const p = (currentRoom.players || {})[spid] || {};
              const s2 = document.createElement('span');
              s2.className = 'cn-sug';
              s2.title = String(p.name || '?');
              s2.innerHTML = avatarCircle(p.avatar || '', 'ava-sug');
              dots.appendChild(s2);
            });
            side.appendChild(dots);
            // ✅ green commit circle (bottom-right of the card, per mockup) — any picking teammate confirms
            const vb = document.createElement('button');
            vb.className = 'cn-validate' + (pickable ? '' : ' locked');
            vb.title = window.t ? t('Pick this card!') : 'Pick this card!';
            vb.textContent = '✓';
            vb.addEventListener('click', (e) => { e.stopPropagation(); doCnGuess(i); });
            side.appendChild(vb);
          }
        }
        grid.appendChild(d);
      });
    }
    function renderCnLog(cn) {
      const logEl = document.getElementById('cnLog');
      if (!logEl) return;
      const log = gameLogList(cn);
      if (log.length === 0) { logEl.innerHTML = '<p style="text-align:center;color:var(--muted);">' + (window.t ? t('Nothing yet') : 'Nothing yet') + '</p>'; return; }
      logEl.innerHTML = '';
      log.slice(-60).reverse().forEach(e => {
        const d = document.createElement('div');
        d.className = 'br-log-' + ({ 'clue-red': 'cn-c-red', 'clue-blue': 'cn-c-blue', 'find-red': 'cn-f-red', 'find-blue': 'cn-f-blue', 'beige': 'cn-beige', 'black': 'cn-black', 'win': 'find', 'info': 'info' }[e.k] || 'info');
        d.innerHTML = e.txt;
        logEl.appendChild(d);
      });
    }
    // 📱 phone header (b120 · hybrid mock): SHOGUN/NINJA team panels with live remaining counts,
    // plus a mini history mirroring the full log. Phone-only (CSS) — always rendered, harmless on desktop.
    function renderCnPhoneHead(cn, teams, rem) {
      const head = document.getElementById('cnPhoneHead');
      if (!head) return;
      const players = (currentRoom && currentRoom.players) || {};
      const av = (pid) => '<span class="cnph-chip">' + avatarCircle(((players[pid] || {}).avatar) || '', 'ava-cnph') + '</span>';
      ['blue', 'red'].forEach(t => {
        const el = document.getElementById(t === 'blue' ? 'cnphBlue' : 'cnphRed');
        if (!el) return;
        const tm = (teams && teams[t]) || { spy: null, members: [] };
        const agents = (tm.members || []).filter(pid => pid !== tm.spy);
        const anames = agents.map(pid => escapeHtml(String((players[pid] || {}).name || '?'))).join(' · ');
        el.innerHTML =
          '<div class="cnph-sec cnph-agents"><h5>SHOGUN</h5><div class="cnph-avrow">' + (agents.map(av).join('') || '<span class="cnph-none">—</span>') + '</div>' + (agents.length ? '<div class="cnph-names">' + anames + '</div>' : '') + '</div>' +
          '<div class="cnph-count"><b>' + ((rem && rem[t] != null) ? rem[t] : '—') + '</b></div>' +
          '<div class="cnph-sec cnph-spy"><h5>NINJA</h5><div class="cnph-avrow">' + (tm.spy ? av(tm.spy) : '<span class="cnph-none">—</span>') + '</div>' + (tm.spy ? '<div class="cnph-names">' + escapeHtml(String((players[tm.spy] || {}).name || '?')) + '</div>' : '') + '</div>';
      });
      const log2 = document.getElementById('cnphLog');
      if (log2) {
        const log = gameLogList(cn);
        if (!log.length) log2.innerHTML = '<p class="cnph-empty">' + (window.t ? t('Nothing yet') : 'Nothing yet') + '</p>';
        else {
          log2.innerHTML = '';
          log.slice(-40).reverse().forEach(e => {
            const d = document.createElement('div');
            d.className = 'br-log-' + ({ 'clue-red': 'cn-c-red', 'clue-blue': 'cn-c-blue', 'find-red': 'cn-f-red', 'find-blue': 'cn-f-blue', 'beige': 'cn-beige', 'black': 'cn-black', 'win': 'find', 'info': 'info' }[e.k] || 'info');
            d.innerHTML = e.txt;
            log2.appendChild(d);
          });
        }
      }
    }
    // =============================== 🗝 (Ninja ends) ===============================
    function renderMultiEnd(kind) {
      const screen = document.getElementById('multiEndScreen');
      const activeScreen = document.querySelector('.screen.active');
      const sid = activeScreen ? activeScreen.id : '';
      if (sid !== 'battleScreen' && sid !== 'raceScreen' && sid !== 'blurScreen' && sid !== 'codenamesScreen' && sid !== 'snapshotScreen' && sid !== 'wordbombScreen' && sid !== 'nicheScreen' && sid !== 'bingoScreen' && sid !== 'colorScreen') { screen.classList.remove('show'); return; }
      const players = currentRoom.players || {};
      let sfxWon = null; // 🔊 victoire / défaite du joueur local
      if (window.sakuProgressMulti) window.sakuProgressMulti(kind, currentRoom);
      const title = document.getElementById('meTitle');
      const sub = document.getElementById('meSub');
      const list = document.getElementById('meList');
      list.innerHTML = '';
      if (kind === 'battle') {
        const br = currentRoom.br || {};
        const secrets = br.secrets || {};
        const ranking = (br.order || []).filter(pid => players[pid]).sort((a, b) => {
          const diff = ((br.points || {})[b] || 0) - ((br.points || {})[a] || 0);
          if (diff) return diff;
          const aF = (br.found || {})[a] ? 1 : 0, bF = (br.found || {})[b] ? 1 : 0;
          return aF - bF; // unfound ranks above on tie
        });
        const winner = ranking[0];
        const meWin = winner === playerId; sfxWon = meWin;
        title.textContent = meWin ? 'You win the Battle Royale!' : 'Battle Royale over!';
        sub.textContent = meWin ? 'Champion hunter!' : ((players[winner] || {}).name || '?') + ' takes it!';
        ranking.forEach((pid, i) => {
          const p = players[pid] || {};
          const found = (br.found || {})[pid];
          const secChar = (currentRoom.characters || []).find(c => c.id === secrets[pid]);
          const row = document.createElement('div');
          row.className = 'me-row' + (pid === playerId ? ' me' : '');
          row.style.setProperty('--c', brColorOf(pid));
          row.innerHTML = `<span class="me-rank">${(i + 1) + '.'}</span>${avatarCircle(p.avatar, 'ava-chat')}<span>${escapeHtml(String(p.name || '?'))}${pid === playerId ? sakuYouTag() : ''}</span><span class="me-pts">${(br.points || {})[pid] || 0} pts${found ? '' : ' · never found'}</span>`;
          if (secChar) { const s = document.createElement('small'); s.style.color = 'var(--muted)'; s.style.width = '100%'; s.textContent = (found ? 'secret: ' : 'secret was: ') + (secChar.name || '?'); row.appendChild(s); row.style.flexWrap = 'wrap'; }
          list.appendChild(row);
        });
      } else if (kind === 'wordbomb' || kind === 'niche' || kind === 'bingo' || kind === 'color') {
        const end = kind === 'bingo' ? biEnd() : kind === 'color' ? coEnd() : kind === 'niche' ? niEnd() : wbEnd();
        sfxWon = end.won; title.textContent = end.title; sub.textContent = end.sub;
        end.rows.forEach((e, i) => {
          if (e.head) { const h = document.createElement('div'); h.className = 'me-row co-end-team'; h.style.setProperty('--c', e.color); h.innerHTML = `<span style="color:${e.color}"><b>${escapeHtml(e.head)}</b></span><span class="me-pts">${escapeHtml(e.pts)}</span>`; list.appendChild(h); return; } // équipes de Color Guess
          const p = players[e.pid] || {}, row = document.createElement('div');
          row.className = 'me-row' + (e.pid === playerId ? ' me' : '');
          row.innerHTML = `${end.rows[0].head ? '' : '<span class="me-rank">' + (i + 1) + '.</span>'}${avatarCircle(p.avatar, 'ava-chat')}<span>${escapeHtml(String(p.name || '?'))}${e.pid === playerId ? sakuYouTag() : ''}</span><span class="me-pts">${escapeHtml(e.pts)}</span>`;
          list.appendChild(row);
        });
        if (end.extra) { const x = document.createElement('div'); x.className = 'bi-miss'; x.setAttribute('data-noi18n', ''); x.innerHTML = end.extra; list.appendChild(x); }
      } else if (kind === 'snapshot') {
        const sn = currentRoom.sn || {};
        const scores = sn.scores || {};
        const ranking = snParticipants().sort((a, b) => ((scores[b] || 0) - (scores[a] || 0)));
        const winner = ranking[0];
        const meWin = winner === playerId; sfxWon = meWin;
        title.textContent = meWin ? 'You win Snapshot!' : 'Snapshot! over!';
        sub.textContent = meWin ? 'Sharpest eyes in the room!' : ((players[winner] || {}).name || '?') + ' takes it!';
        ranking.forEach((pid, i) => {
          const p = players[pid] || {};
          const row = document.createElement('div');
          row.className = 'me-row' + (pid === playerId ? ' me' : '');
          row.innerHTML = `<span class="me-rank">${(i + 1) + '.'}</span>${avatarCircle(p.avatar, 'ava-chat')}<span>${escapeHtml(String(p.name || '?'))}${pid === playerId ? sakuYouTag() : ''}</span><span class="me-pts">${scores[pid] || 0} pts</span>`;
          list.appendChild(row);
        });
      } else if (kind === 'blur') {
        const bg = currentRoom.bg || {};
        const scores = bg.scores || {};
        const ranking = bgParticipants().sort((a, b) => ((scores[b] || 0) - (scores[a] || 0)));
        const winner = ranking[0];
        const meWin = winner === playerId; sfxWon = meWin;
        title.textContent = meWin ? 'You win Blur Guess!' : 'Blur Guess over!';
        sub.textContent = meWin ? 'Sharpest eyes in the room!' : ((players[winner] || {}).name || '?') + ' takes it!';
        ranking.forEach((pid, i) => {
          const p = players[pid] || {};
          const row = document.createElement('div');
          row.className = 'me-row' + (pid === playerId ? ' me' : '');
          row.innerHTML = `<span class="me-rank">${(i + 1) + '.'}</span>${avatarCircle(p.avatar, 'ava-chat')}<span>${escapeHtml(String(p.name || '?'))}${pid === playerId ? sakuYouTag() : ''}</span><span class="me-pts">${scores[pid] || 0} pts</span>`;
          list.appendChild(row);
        });
        const played = (bg.rounds || []).length;
        if (played) {
          const row = document.createElement('div');
          row.className = 'me-row';
          row.innerHTML = `<span class="me-rank">${ic('layers')}</span><span>${played} rounds played — the fastest eyes score speed bonuses!</span>`;
          list.appendChild(row);
        }
      } else if (kind === 'codenames') {
        const cn = currentRoom.cn || {};
        const winTeam = cn.winner ? cn.winner.team : null;
        const myTeam = cnTeamOf(playerId, cn);
        if (winTeam && myTeam) sfxWon = myTeam === winTeam;
        title.innerHTML = winTeam ? cnEmoji(winTeam) + ' ' + escapeHtml((winTeam === 'red' ? (window.t ? t('RED') : 'RED') : (window.t ? t('BLUE') : 'BLUE'))) + ' ' + (window.t ? t('team wins!') : 'team wins!') : (window.t ? t('Code Names over') : 'Code Names over');
        sub.innerHTML = (!cn.winner || !cn.winner.reason) ? ''
          : cn.winner.reason === 'assassin' ? (myTeam === winTeam ? (window.t ? t('The other team hit the 💀 assassin — lucky break!') : 'The other team hit the 💀 assassin — lucky break!') : (window.t ? t('Your team hit the 💀 assassin card…') : 'Your team hit the 💀 assassin card…'))
          : cn.winner.reason === 'team-left' ? (window.t ? t('The other team left the game!') : 'The other team left the game!')
          : (myTeam === winTeam ? (window.t ? t('All your agents found — brilliant spycraft!') : 'All your agents found — brilliant spycraft!') : (window.t ? t('They found all their agents first!') : 'They found all their agents first!'));
        const teams = cnTeams(cn);
        CN_TEAMS.forEach(team => {
          const head = document.createElement('div');
          head.className = 'me-row cn-end-head ' + team;
          head.innerHTML = '<span>' + cnEmoji(team) + ' <b>' + (team === 'red' ? 'RED' : 'BLUE') + '</b>' + (team === winTeam ? ' 🏆' : '') + '</span><span class="me-pts">' + (((cn.rem || {})[team] != null ? (cn.rem || {})[team] : '?')) + ' ' + (window.t ? t('left') : 'left') + '</span>';
          list.appendChild(head);
          teams[team].members.filter(pid => players[pid]).forEach(pid => {
            const p = players[pid] || {};
            const row = document.createElement('div');
            row.className = 'me-row cn-end-row ' + team + (pid === playerId ? ' me' : '');
            const isSpy = teams[team].spy === pid;
            row.innerHTML = `${avatarCircle(p.avatar, 'ava-chat')}<span>${escapeHtml(String(p.name || '?'))}${pid === playerId ? sakuYouTag() : ''}</span><span class="me-pts">${isSpy ? '🕵️ Ninja' : 'Shogun'}</span>`;
            list.appendChild(row);
          });
        });
        (function () { // reveal the whole key in the log, post-mortem
          const revCount = Object.keys(cn.revealed || {}).length;
          const row = document.createElement('div');
          row.className = 'me-row';
          row.innerHTML = `<span class="me-rank">${ic('key')}</span><span>${revCount}/25 ` + (window.t ? t('cards were revealed') : 'cards were revealed') + `</span>`;
          list.appendChild(row);
        })();
      } else {
        const rc = currentRoom.rc || {};
        const winner = rc.winner;
        const secretChar = (currentRoom.characters || []).find(c => c.id === rc.secretId);
        const targetWon = rc.endReason === 'hunters-out' || (winner && winner === rc.targetPid);
        sfxWon = targetWon ? rc.targetPid === playerId : (winner ? winner === playerId : null);
        if (targetWon) {
          title.textContent = winner === playerId ? 'You WIN, target!' : 'Race over — TARGET wins!';
          sub.textContent = 'All the hunters ran out of lives — the secret stays safe with ' + ((players[rc.targetPid] || {}).name || '?') + '!';
        } else if (winner) {
          title.textContent = winner === playerId ? 'You found it first!' : 'Race over!';
          sub.textContent = ((players[winner] || {}).name || '?') + ' found ' + (secretChar ? secretChar.name : 'the character') + ' first!';
        } else {
          title.textContent = 'Race over';
          sub.textContent = rc.endReason === 'target-left' ? 'The target left the game!' : 'No hunters left!';
        }
        if (secretChar) {
          const row = document.createElement('div');
          row.className = 'me-row';
          row.innerHTML = `<span class="me-rank">${ic('mask')}</span><span>The mystery character was <b>${escapeHtml(secretChar.name || '?')}</b></span>`;
          list.appendChild(row);
        }
        rcHunters().concat(rc.targetPid ? [rc.targetPid] : []).filter(pid => players[pid]).forEach(pid => {
          const p = players[pid] || {};
          const row = document.createElement('div');
          row.className = 'me-row' + (pid === playerId ? ' me' : '');
          const label = pid === rc.targetPid ? (pid === winner ? 'winning target' : 'target') : (pid === winner ? 'winner' : (rcLivesOf(currentRoom, pid) <= 0 ? 'hunter (out)' : 'hunter'));
          row.innerHTML = `${avatarCircle(p.avatar, 'ava-chat')}<span>${escapeHtml(String(p.name || '?'))}${pid === playerId ? sakuYouTag() : ''}</span><span class="me-pts">${label}</span>`;
          list.appendChild(row);
        });
      }
      if (sfxWon !== null && players[playerId] && window.SakuSfx) {
        const g = currentRoom[{ battle: 'br', wordbomb: 'wb', niche: 'ni', bingo: 'bi', color: 'co', snapshot: 'sn', blur: 'bg', codenames: 'cn', race: 'rc' }[kind]] || {};
        window.SakuSfx.result(sfxWon, roomCode + ':' + kind + ':' + (g.gameId || currentRoom.createdAt || ''));
      }
      // Replay counting (same pattern as Undercover)
      const restarts = currentRoom.restarts || {};
      if (restarts[playerId]) screen.classList.remove('show'); else screen.classList.add('show');
      const eligible = meParticipants();
      const clicked = eligible.filter(pid => restarts[pid]).length;
      const statusEl = document.getElementById('meRestartStatus');
      const btn = document.getElementById('meRestartBtn');
      if (eligible.length > 0 && clicked >= eligible.length) {
        if (isHost) { if (statusEl) statusEl.textContent = 'Everyone is ready! New game…'; launchNewMulti(); }
        else if (statusEl) statusEl.textContent = 'Waiting for the host…';
      } else if (statusEl) statusEl.textContent = 'Ready for a new game: ' + clicked + '/' + eligible.length;
      if (btn) {
        const spec = eligible.indexOf(playerId) === -1; // 👀 queued visitors never vote to replay
        if (spec) { btn.textContent = '👀 Spectating'; btn.disabled = true; }
        else if (restarts[playerId]) { btn.textContent = 'Waiting…'; btn.disabled = true; }
        else { btn.textContent = 'Play Again'; btn.disabled = false; }
      }
    }
    // ℹ️ Info bubbles (b107): flip the bubble UP when the chip sits near the
    // bottom of the scroll/viewport — pure-CSS bubbles, JS only picks a side.
    // Mouse hover on desktop, tap-to-focus on touch screens.
    function sakuInfoFlip(btn) {
      if (!btn) return;
      try {
        const r = btn.getBoundingClientRect();
        const room = (window.innerHeight || 800) - r.bottom;
        btn.classList.toggle('flip', room < 150);
      } catch (e) {}
    }
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('mouseover', function (e) {
        const b = e.target && e.target.closest ? e.target.closest('.info-btn') : null;
        if (b) sakuInfoFlip(b);
      }, true);
      document.addEventListener('focusin', function (e) {
        const b = e.target && e.target.closest ? e.target.closest('.info-btn') : null;
        if (b) sakuInfoFlip(b);
      }, true);
    }

    // 🍪 One-time local-storage notice (b107) — strictly-necessary storage
    // only, so a simple informational banner (no consent wall needed).
    function dismissSakuConsent() {
      try { localStorage.setItem('sakugame_storage_notice_v1', 'ok'); } catch (e) {}
      const c = document.getElementById('sakuConsent');
      if (c) c.style.display = 'none';
    }
    function maybeShowSakuConsent() {
      let seen = null;
      try { seen = localStorage.getItem('sakugame_storage_notice_v1'); } catch (e) {}
      if (seen === 'ok') return;
      const c = document.getElementById('sakuConsent');
      if (c) setTimeout(function () { c.style.display = 'flex'; }, 1200); // let the room load first
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', maybeShowSakuConsent); else maybeShowSakuConsent();

    // 📊 Privacy-first analytics (b107): an anonymous hit counter only —
    // NO cookies, NO identifiers, NO personal data, and Do-Not-Track honored.
    // Needs a public write rule on /publicStats (see DEPLOY.md); fails silent.
    (function sakuHitCount() {
      try {
        const h = (location && location.hostname) || '';
        if (h === 'localhost' || h === '127.0.0.1' || h === '') return; // dev/build previews don't count
        const dnt = (navigator.doNotTrack || (window.doNotTrack || ''));
        if (dnt === '1' || dnt === 'yes') return;
        const day = new Date().toISOString().slice(0, 10);
        const inc = function (path) {
          try {
            const pr = database.ref(path).transaction(v => (v || 0) + 1);
            if (pr && pr.catch) pr.catch(function () {});
          } catch (e) {}
        };
        inc('publicStats/views/' + day);
        inc('publicStats/viewsTotal');
      } catch (e) {}
    })();

    let multiLaunching = false;
    function multiRestart() {
      if (!currentRoom || !roomCode) return;
      if (meParticipants().indexOf(playerId) === -1) return; // 👀 spectators can't vote to replay
      database.ref('rooms/' + roomCode + '/restarts/' + playerId).set(true);
      touchActivity();
      showNotification('Play Again clicked! Waiting for others…');
      const btn = document.getElementById('meRestartBtn');
      if (btn) { btn.textContent = 'Waiting…'; btn.disabled = true; }
    }
    async function launchNewMulti() {
      if (multiLaunching) return;
      multiLaunching = true;
      try {
        await maybePromoteQueue(true); // ⏳ queued players take free seats first
        const snap = await database.ref('rooms/' + roomCode).once('value');
        currentRoom = snap.val();
        document.getElementById('multiEndScreen').classList.remove('show');
        if (currentRoom.game === 'codenames') await cnDeal(); // same teams, fresh 5×5 board
        else await multiDeal(currentRoom.game);
      } finally { multiLaunching = false; }
    }
    // Shared "the game is OVER → the whole room goes back to the lobby" reset.
    // WITHOUT this the room state stays 'finished' forever once players leave the
    // end screen, and QUEUED players could never take a seat (promotions only
    // happen in the lobby) — the queue looked permanently locked.
    async function resetRoomToLobbyAfterGame() {
      if (!roomCode || !currentRoom) return;
      const updates = {
        state: 'lobby', characters: null, selections: null, restarts: null, winner: null,
        secrets: null, currentTurn: null, eliminations: null, currentQuestion: null,
        questionHistory: null, uc: null, br: null, rc: null, bg: null, sn: null, wb: null, ni: null, bi: null, co: null, hc: null, cn: null
      };
      Object.keys(currentRoom.players || {}).forEach(pid => {
        updates['players/' + pid + '/ready'] = false;
        updates['players/' + pid + '/outInGame'] = null;
      });
      await database.ref('rooms/' + roomCode).update(updates);
      touchActivity();
    }
    // game data node for the current multiplayer game (battle/race/blur)
    const multiGd = (r) => { const rr = r || currentRoom; if (!rr) return {}; return rr.game === 'battle' ? (rr.br || {}) : rr.game === 'race' ? (rr.rc || {}) : rr.game === 'blur' ? (rr.bg || {}) : rr.game === 'bingo' ? (rr.bi || {}) : rr.game === 'color' ? (rr.co || {}) : rr.game === 'niche' ? (rr.ni || {}) : rr.game === 'wordbomb' ? (rr.wb || {}) : rr.game === 'snapshot' ? (rr.sn || {}) : rr.game === 'codenames' ? (rr.cn || {}) : {}; };
    async function returnToLobbyFromMulti() {
      const gd = multiGd();
      const inGame = currentRoom && (currentRoom.state === 'playing' || currentRoom.state === 'finished') && gd.gameId;
      if (!inGame) { showScreen('lobbyScreen'); return; }
      // Game over? Then this button brings EVERYONE back to a real lobby
      // (state: 'lobby') so the ⏳ queue can fill free seats again.
      if (currentRoom.state === 'finished' || gd.phase === 'over') {
        showInteraction('Return to Lobby?', 'The game is over — <b>everyone</b> goes back to the lobby' + (Object.keys((currentRoom && currentRoom.queue) || {}).length ? ' and waiting players from the queue take free seats.' : '.'), [
          { label: 'Stay here', onclick: () => { closeInteraction(); }, class: 'secondary' },
          { label: 'To Lobby', onclick: async () => { closeInteraction(); try { await resetRoomToLobbyAfterGame(); } catch (e) {} document.getElementById('multiEndScreen').classList.remove('show'); showScreen('lobbyScreen'); }, class: 'danger' }
        ]);
        return;
      }
      showInteraction('Return to Lobby?', 'The game continues for the others — you wait in the lobby until it ends.', [
        { label: 'Stay in the game', onclick: () => { closeInteraction(); }, class: 'secondary' },
        { label: 'To Lobby', onclick: async () => {
          closeInteraction();
          try {
            const updates = {};
            updates['rooms/' + roomCode + '/players/' + playerId + '/outInGame'] = gd.gameId;
            updates['rooms/' + roomCode + '/players/' + playerId + '/ready'] = false;
            await database.ref().update(updates);
          } catch (e) {}
          document.getElementById('multiEndScreen').classList.remove('show');
          showScreen('lobbyScreen');
        }, class: 'danger' }
      ]);
    }

    // Runs once per page load: removes rooms abandoned by everyone.
    // Live rooms idle > 1h are already closed by the in-room watcher; this is
    // the backstop for rooms where nobody is connected (crashed/closed tabs).
    async function cleanupStaleRooms() {
      try {
        // ⚡ Au plus une fois toutes les 10 min par navigateur, et seulement les salons inactifs
        // depuis 2 h (requête indexée sur lastActivity) : plus de téléchargement de toute la base.
        try { const lastRun = Number(localStorage.getItem('saku_cleanup_at') || 0); if (Date.now() - lastRun < 10 * 60 * 1000) return; localStorage.setItem('saku_cleanup_at', String(Date.now())); } catch (e) {}
        const now = Date.now();
        const STALE_MS = 2 * 60 * 60 * 1000; // 2 hours (conservative backstop)
        const snap = await database.ref('rooms').orderByChild('lastActivity').endAt(now - STALE_MS).limitToFirst(50).once('value');
        const rooms = snap.val() || {};
        Object.entries(rooms).forEach(([code, room]) => {
          const players = (room && room.players) || {};
          const last = (room && (room.lastActivity || room.createdAt)) || 0;
          if (Object.keys(players).length === 0 || !last || now - last > STALE_MS) {
            database.ref('rooms/' + code).remove();
          }
        });
      } catch (e) { console.error('Room cleanup failed:', e); }
    }

    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(cleanupStaleRooms, 20000); // après le démarrage : ne concurrence pas le chargement de la page
      updateUserButton();
      watchConnectionSelfHeal(); // heal dcAt markers / queue spot on every silent reconnect
      tryShareLinkJoin(); // opened via a 🔗 shared room link? jump straight in
      setTimeout(() => { try { offerRejoinIfAny(); } catch (e) {} }, 900);  // closed the app mid-game? offer to hop back in
      setTimeout(() => { try { offerRejoinIfAny(); } catch (e) {} }, 3500); // retry — the first pass can race Firebase's cold boot on phones
      // Enter on the floating chat window's input
      const chatOverlayInput = document.getElementById('chatOverlayInput');
      if (chatOverlayInput) chatOverlayInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendOverlayChatMessage(); });
      // Enter on the Join Room code field = join directly (PC & phone keyboards)
      const joinRoomInput = document.getElementById('joinRoomInput');
      if (joinRoomInput) joinRoomInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') joinGameRoom(); });
      const pairInputA = document.getElementById('pairInputA');
      if (pairInputA) pairInputA.addEventListener('keypress', (e) => { if (e.key === 'Enter') pairAniListSearch('a'); });
      const pairInputB = document.getElementById('pairInputB');
      if (pairInputB) pairInputB.addEventListener('keypress', (e) => { if (e.key === 'Enter') pairAniListSearch('b'); });
      const joinInput = document.getElementById('joinRoomInput');
      if (joinInput) joinInput.addEventListener('input', (e) => { e.target.value = e.target.value.toUpperCase(); });
      const questionInput = document.getElementById('questionInput');
      if (questionInput) questionInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') askQuestion(); });
      const bgGuessInput = document.getElementById('bgGuessInput');
      if (bgGuessInput) {
        // keydown (not keypress) so the ⬆⬇ arrows & Escape are caught:
        // ↑/↓ = navigate suggestions, Enter = highlighted suggestion (or typed text), Esc = close
        bgGuessInput.addEventListener('keydown', (e) => {
          const boxOpen = document.getElementById('bgSuggest') && document.getElementById('bgSuggest').classList.contains('show');
          if (e.key === 'ArrowDown') { if (boxOpen) { e.preventDefault(); bgSugMove(1); } }
          else if (e.key === 'ArrowUp') { if (boxOpen) { e.preventDefault(); bgSugMove(-1); } }
          else if (e.key === 'Escape') { hideBgSuggest(); }
          else if (e.key === 'Enter') { e.preventDefault(); bgSugAccept(); }
        });
        bgGuessInput.addEventListener('input', updateBgSuggest);
        bgGuessInput.addEventListener('blur', () => setTimeout(hideBgSuggest, 150)); // small delay so taps on suggestions land first
      }
      const snGuessInput = document.getElementById('snGuessInput');
      if (snGuessInput) {
        snGuessInput.addEventListener('keydown', (e) => {
          const boxOpen = document.getElementById('snSuggest') && document.getElementById('snSuggest').classList.contains('show');
          if (e.key === 'ArrowDown') { if (boxOpen) { e.preventDefault(); snSugMove(1); } }
          else if (e.key === 'ArrowUp') { if (boxOpen) { e.preventDefault(); snSugMove(-1); } }
          else if (e.key === 'Escape') { hideSnSuggest(); }
          else if (e.key === 'Enter') { e.preventDefault(); snSugAccept(); }
        });
        snGuessInput.addEventListener('input', updateSnSuggest);
        snGuessInput.addEventListener('blur', () => setTimeout(hideSnSuggest, 150));
      }
    });

    function openRoomSettings(tab) {
      if (!isHost || !currentRoom) return;
      const game = currentRoom.game || 'guesswho';
      const isUc = game === 'undercover';
      const isRace = game === 'race';
      const isMulti = game === 'battle' || game === 'race' || game === 'blur' || game === 'codenames' || game === 'snapshot' || game === 'wordbomb' || game === 'niche' || game === 'bingo' || game === 'color';
      const isBi = game === 'bingo', isCo = game === 'color', isNi = game === 'niche', isWb = game === 'wordbomb';
      const isBlur = game === 'blur';
      const isSnap = game === 'snapshot';
      const gsel = document.getElementById('modalGameSelect');
      if (gsel) gsel.value = game;
      syncModalGameCards();
      try { syncGamePickBtn(); } catch (e) {} // refresh the compact bar label
      // 🏠 Room tab: exactly one player-count control per game
      const gwHint = document.getElementById('modalGwPlayersHint'); if (gwHint) gwHint.style.display = 'none'; // element removed (b123 section cleanup)
      const mpBox = document.getElementById('modalMaxPlayersBlock');
      if (mpBox) { // b115: the SAME slider for every game but the fixed 2-player duel
        mpBox.style.display = game === 'guesswho' ? 'none' : 'block';
        if (game !== 'guesswho') {
          const fl = sakuSeatFloor(game);
          const mp = Math.min(12, Math.max(fl, currentRoom.maxPlayers || 8));
          const mpSlider = document.getElementById('modalMaxPlayersSlider');
          mpSlider.min = fl;
          mpSlider.value = mp;
          document.getElementById('modalMaxPlayersValue').textContent = mp;
        }
      }
      document.querySelectorAll('#modalHcSettings').forEach(el => { el.style.display = game === 'hotcold' ? 'block' : 'none'; });
      if (game === 'hotcold') syncHcSettingsUI(); // 🌡️ Guess mode + Ranking pairs mirror the live settings
      // ⚙️ Game tab
      document.getElementById('modalPoolGroup').style.display = (isUc || isSnap || isWb || isNi || isBi || isCo) ? 'none' : 'block'; // b110: Snapshot draws anime stills, never the character pool
      // Blur Guess & Hot & Cold draw from the FULL source pool — no character count board needed
      document.getElementById('modalGwSettings').style.display = (isUc || isBlur || isSnap || isWb || isNi || isBi || isCo || game === 'hotcold' || game === 'codenames') ? 'none' : 'block'; // CN board is always a fixed 5×5 — never a char count
      document.getElementById('modalUwSettings').style.display = isUc ? 'block' : 'none';
      const raceBox = document.getElementById('modalRaceSettings');
      if (raceBox) {
        raceBox.style.display = isRace ? 'block' : 'none';
        if (isRace) {
          const s = currentRoom.settings || {};
          const L = s.raceLives || RACE_DEFAULT_LIVES, Q = s.raceQuestions || RACE_DEFAULT_QUESTIONS;
          document.getElementById('modalRaceLivesSlider').value = L;
          document.getElementById('modalRaceLivesValue').textContent = L;
          document.getElementById('modalRaceQuestionsSlider').value = Q;
          document.getElementById('modalRaceQuestionsValue').textContent = Q;
        }
      }
      const bgBox = document.getElementById('modalBgSettings');
      if (bgBox) {
        bgBox.style.display = isBlur ? 'block' : 'none';
        if (isBlur) {
          const s = currentRoom.settings || {};
          const R = s.bgRounds || BLUR_ROUNDS_DEFAULT;
          document.getElementById('modalBgRoundsSlider').value = R;
          document.getElementById('modalBgRoundsValue').textContent = R;
          sakuSecPaint('modalBgStageSecSlider', sakuSecs(s.bgStageSec, BLUR_STAGE_SEC_MIN, BLUR_STAGE_SEC_MAX, BLUR_STAGE_SEC));
          const m = s.bgMode === 'covers' ? 'covers' : 'characters';
          document.getElementById('modalBgModeChars').classList.toggle('selected', m === 'characters');
          document.getElementById('modalBgModeCovers').classList.toggle('selected', m === 'covers');
          document.documentElement.classList.toggle('room-bg-chars', m !== 'covers');
          paintDiffChecks('modalBg', s.bgDiff); // 🎚️
          paintSnGroup('modalBgGroup', s.bgGroup); // 🧩
        }
      }
      const biBox = document.getElementById('modalBiSettings');
      if (biBox) {
        biBox.style.display = isBi ? 'block' : 'none';
        const bs = currentRoom.settings || {}, bt = sakuSecs(bs.biSeconds, 15, 60, 30); biSetSize('modal', bs.biSize);
        sakuSecPaint('modalBiSecondsSlider', bt);
      }
      const coBox = document.getElementById('modalCoSettings'); if (coBox) { coBox.style.display = isCo ? 'block' : 'none'; coPaint('modal', coSan(currentRoom.settings)); }
      const niBox = document.getElementById('modalNiSettings');
      if (niBox) {
        niBox.style.display = isNi ? 'block' : 'none';
        const ns = currentRoom.settings || {}, nr = clampN(ns.niRounds, 3, 15, 8), nt = sakuSecs(ns.niSeconds, 15, 60, 25);
        document.getElementById('modalNiRoundsSlider').value = nr; document.getElementById('modalNiRoundsValue').textContent = nr;
        sakuSecPaint('modalNiSecondsSlider', nt); niSetTypes('modal', ns.niTypes);
      }
      const wbBox = document.getElementById('modalWbSettings');
      if (wbBox) {
        wbBox.style.display = isWb ? 'block' : 'none';
        const ws = currentRoom.settings || {}, wl = clampN(ws.wbLives, 1, 5, 3), wt = sakuSecs(ws.wbSeconds, 6, 20, 12);
        document.getElementById('modalWbLivesSlider').value = wl; document.getElementById('modalWbLivesValue').textContent = wl;
        sakuSecPaint('modalWbSecondsSlider', wt);
      }
      const snBox = document.getElementById('modalSnapSettings');
      if (snBox) {
        sakuSecPaint('modalSnStageSecSlider', sakuSecs((currentRoom.settings || {}).snStageSec, 8, 8, 8));
        snBox.style.display = isSnap ? 'block' : 'none';
        if (isSnap) {
          const N = clampN((currentRoom.settings || {}).snRounds, 4, 20, 10);
          document.getElementById('modalSnRoundsSlider').value = N;
          document.getElementById('modalSnRoundsValue').textContent = N;
          paintDiffChecks('modalSn', (currentRoom.settings || {}).snDiff); // 🎚️
          paintSnGroup('modalSnGroup', (currentRoom.settings || {}).snGroup); // 🧩
        }
      }
      if (isUc) {
        const mwOn = !!(currentRoom.settings && currentRoom.settings.mrWhite);
        document.getElementById('modalUcMwOff').classList.toggle('selected', !mwOn);
        document.getElementById('modalUcMwOn').classList.toggle('selected', mwOn);
        // 🕵️ Undercovers count (1-4 — the engine re-clamps against the headcount)
        const ucN = clampN((currentRoom.settings || {}).ucCount, 1, 4, 1);
        document.getElementById('modalUcUndercoversSlider').value = ucN;
        document.getElementById('modalUcUndercoversValue').textContent = ucN;
      } else {
        document.getElementById('modalCharCountSlider').value = currentRoom.settings ? currentRoom.settings.characterCount : 24;
        const s0 = currentRoom.settings || {};
        const mx0 = document.getElementById('modalMixSlider');
        if (mx0) { mx0.max = s0.characterCount || 24; mx0.value = s0.mixCount != null ? s0.mixCount : Math.floor((s0.characterCount || 24) / 2); }
        updateModalCharCount();
        syncSourceUI();
        syncPoolUI();
        syncMixUI();
      }
      { const v = sakuVis(currentRoom.visibility), ids = { private: 'modalPrivate', friends: 'modalFriends', public: 'modalPublic' };
        Object.keys(ids).forEach(k => { const el = document.getElementById(ids[k]); if (el) el.classList.toggle('selected', k === v); }); }
      document.getElementById('settingsModal').classList.add('show');
    }

    function closeSettings() { document.getElementById('settingsModal').classList.remove('show'); }

    // Character pool source: 'generic' | 'favorites' | 'mix' (stored in room settings)
    function currentSource() {
      const settings = currentRoom ? currentRoom.settings : null;
      if (settings && settings.source) return settings.source;
      const accountCount = currentRoom ? Object.keys(currentRoom.accounts || {}).length : 0;
      return accountCount > 0 ? 'favorites' : 'generic'; // default for older rooms
    }

    function syncSourceUI() {
      const src = currentSource();
      const map = { favorites: 'modalSrcFavorites', generic: 'modalSrcGeneric', mix: 'modalSrcMix', watched: 'modalSrcWatched' };
      Object.values(map).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.classList.toggle('selected', id === map[src]);
      });
      syncMixUI();
    }

    // 👀🎲 HC/Blur rooms swap the pool section to the Random/Watched pair
    function currentPoolMode() {
      const s = (currentRoom && currentRoom.settings) || {};
      return s.pool === 'watched' ? 'watched' : 'random';
    }
    function syncPoolUI() {
      const g = (currentRoom && currentRoom.game) || 'guesswho';
      const watchUi = g === 'hotcold' || g === 'blur';
      const gw = document.getElementById('modalPoolSrcGwGroup');
      const wg = document.getElementById('modalPoolSrcWatchGroup');
      if (gw) gw.style.display = watchUi ? 'none' : 'block';
      if (wg) wg.style.display = watchUi ? 'block' : 'none';
      const p = currentPoolMode();
      const e1 = document.getElementById('modalPoolRandom');
      const e2 = document.getElementById('modalPoolWatched');
      if (e1) e1.classList.toggle('selected', p === 'random');
      if (e2) e2.classList.toggle('selected', p === 'watched');
    }
    async function changePool(p) {
      if (!isHost || !currentRoom) return;
      await database.ref('rooms/' + roomCode + '/settings/pool').set(p === 'watched' ? 'watched' : 'random');
      touchActivity();
      syncPoolUI();
    }

    // 🌡️ HC Guess mode + Ranking visibility — same toggles as the create screen
    function syncHcSettingsUI() {
      const s = (currentRoom && currentRoom.settings) || {};
      const m = s.hcMode === 'individual' ? 'individual' : 'shared';
      const e1 = document.getElementById('modalHcModeShared');
      const e2 = document.getElementById('modalHcModeIndividual');
      if (e1) e1.classList.toggle('selected', m === 'shared');
      if (e2) e2.classList.toggle('selected', m === 'individual');
      const hidden = !!s.hcHideRank;
      const r1 = document.getElementById('modalHcRankShow');
      const r2 = document.getElementById('modalHcRankHide');
      if (r1) r1.classList.toggle('selected', !hidden);
      if (r2) r2.classList.toggle('selected', hidden);
    }
    async function changeHcMode(m) {
      if (!isHost || !currentRoom) return;
      await database.ref('rooms/' + roomCode + '/settings/hcMode').set(m === 'individual' ? 'individual' : 'shared');
      touchActivity();
      syncHcSettingsUI();
    }
    async function changeHcRank(h) {
      if (!isHost || !currentRoom) return;
      await database.ref('rooms/' + roomCode + '/settings/hcHideRank').set(!!h);
      touchActivity();
      syncHcSettingsUI();
    }

    // 🔀 Mix split bar (Detective games, pool = Mix) — reads/writes settings/mixCount
    function syncMixUI() {
      const g = (currentRoom && currentRoom.game) || 'guesswho';
      const gwFam = g === 'guesswho' || g === 'battle' || g === 'race';
      const s = (currentRoom && currentRoom.settings) || {};
      const block = document.getElementById('modalMixBlock');
      const show = gwFam && currentSource() === 'mix';
      if (block) block.style.display = show ? 'block' : 'none';
      if (!show) return;
      const total = s.characterCount || 24;
      const slider = document.getElementById('modalMixSlider');
      if (slider) {
        slider.max = total;
        const v = clampN(s.mixCount != null ? s.mixCount : Math.floor(total / 2), 0, total, Math.floor(total / 2));
        if (parseInt(slider.value, 10) !== v) slider.value = v;
      }
      const lab = document.getElementById('modalMixLabel');
      if (lab) lab.textContent = tPO('mix_label', { v: slider ? parseInt(slider.value, 10) || 0 : 0, r: total - (slider ? parseInt(slider.value, 10) || 0 : 0) });
    }
    async function updateModalMix() {
      if (!currentRoom) return;
      const s = currentRoom.settings || {};
      const total = s.characterCount || 24;
      const v = clampN(document.getElementById('modalMixSlider').value, 0, total, Math.floor(total / 2));
      const lab = document.getElementById('modalMixLabel');
      if (lab) lab.textContent = tPO('mix_label', { v: v, r: total - v });
      if (currentRoom.settings) await database.ref('rooms/' + roomCode + '/settings/mixCount').set(v);
      touchActivity();
    }

    async function changeSource(type) {
      if (!isHost || !currentRoom) return;
      if (type !== 'generic' && Object.keys(currentRoom.accounts || {}).length === 0) {
        showNotification('No AniList account in this room — it will use the generic pool.');
      }
      await database.ref('rooms/' + roomCode + '/settings/source').set(type);
      touchActivity();
      syncSourceUI();
    }

    async function changeVisibility(type) {
      type = sakuVis(type);
      if (type !== 'private' && currentRoom && SAKU_TEST_ONLY.includes(currentRoom.game)) { showNotification('This game is still being tested: rooms stay private. Share the link with your friends.'); type = 'private'; }
      if (type === 'friends' && !sakuSeatUid()) { showNotification('Sign in with Discord to open a room to your friends.'); return; }
      const ids = { private: 'modalPrivate', friends: 'modalFriends', public: 'modalPublic' };
      Object.keys(ids).forEach(k => { const el = document.getElementById(ids[k]); if (el) el.classList.toggle('selected', k === type); });
      if (type === 'friends') { try { await database.ref('rooms/' + roomCode + '/players/' + playerId + '/uid').set(sakuSeatUid()); } catch (e) {} }
      await database.ref('rooms/' + roomCode + '/visibility').set(type);
      touchActivity();
      document.getElementById('lobbyRoomType').textContent = sakuVisLabel(type);
    }

    function updateModalCharCount() {
      const value = document.getElementById('modalCharCountSlider').value;
      document.getElementById('modalCharCountValue').textContent = value;
      if (currentRoom && currentRoom.settings) {
        database.ref('rooms/' + roomCode + '/settings/characterCount').set(parseInt(value));
      }
      const mixSlider = document.getElementById('modalMixSlider');
      if (mixSlider) {
        mixSlider.max = value;
        if (parseInt(mixSlider.value, 10) > parseInt(value, 10)) mixSlider.value = Math.floor(value / 2);
      }
      syncMixUI();
    }

    // 🕵️ Undercovers count (lobby settings modal): 1-4, but always leave at
    // least 2 innocent civilians — the engine re-checks both anyway at deal time
    async function updateModalUndercovers() {
      const slider = document.getElementById('modalUcUndercoversSlider');
      const pc = currentRoom ? Object.keys(currentRoom.players || {}).length : 3;
      const mwOn = !!(currentRoom && currentRoom.settings && currentRoom.settings.mrWhite);
      const cap = Math.max(1, Math.min(4, pc - (mwOn ? 2 : 2))); // innocents need seats too
      const v = clampN(parseInt(slider.value, 10), 1, cap, 1);
      slider.value = v;
      document.getElementById('modalUcUndercoversValue').textContent = v;
      if (isHost && currentRoom && currentRoom.game === 'undercover') {
        await database.ref('rooms/' + roomCode + '/settings/ucCount').set(v);
        touchActivity();
      }
    }
    async function changeUcMrWhite(on) {
      const mwOn = !!on;
      document.getElementById('modalUcMwOff').classList.toggle('selected', !mwOn);
      document.getElementById('modalUcMwOn').classList.toggle('selected', mwOn);
      if (!isHost || !currentRoom || currentRoom.game !== 'undercover') return;
      await database.ref('rooms/' + roomCode + '/settings/mrWhite').set(mwOn);
      touchActivity();
    }

    // Race room settings (lobby modal): hunter lives & question budget
    async function updateModalRaceLives() {
      const v = parseInt(document.getElementById('modalRaceLivesSlider').value);
      document.getElementById('modalRaceLivesValue').textContent = v;
      if (isHost && currentRoom && currentRoom.game === 'race') { await database.ref('rooms/' + roomCode + '/settings/raceLives').set(v); touchActivity(); }
    }
    async function updateModalRaceQuestions() {
      const v = parseInt(document.getElementById('modalRaceQuestionsSlider').value);
      document.getElementById('modalRaceQuestionsValue').textContent = v;
      if (isHost && currentRoom && currentRoom.game === 'race') { await database.ref('rooms/' + roomCode + '/settings/raceQuestions').set(v); touchActivity(); }
    }
    // Blur Guess room settings (lobby modal): number of rounds
    async function updateModalBgRounds() {
      const v = parseInt(document.getElementById('modalBgRoundsSlider').value);
      document.getElementById('modalBgRoundsValue').textContent = v;
      if (isHost && currentRoom && currentRoom.game === 'blur') { await database.ref('rooms/' + roomCode + '/settings/bgRounds').set(v); touchActivity(); }
    }
    async function updateModalBgStageSec() {
      const v = sakuSecOf(document.getElementById('modalBgStageSecSlider')); sakuSecPaint('modalBgStageSecSlider', v);
      if (isHost && currentRoom && currentRoom.game === 'blur') { await database.ref('rooms/' + roomCode + '/settings/bgStageSec').set(v); touchActivity(); }
    }
    // Snapshot! room settings (lobby modal): number of rounds
    async function updateSnStage(w) {
      const v = sakuSecOf(document.getElementById(w + 'SnStageSecSlider')) ? 8 : 0; if (w === 'host') { hostSnStageSec = v; return; }
      if (isHost && currentRoom && currentRoom.game === 'snapshot') { await database.ref('rooms/' + roomCode + '/settings/snStageSec').set(v); touchActivity(); }
    }
    async function updateModalSnRounds() {
      const v = clampN(document.getElementById('modalSnRoundsSlider').value, 4, 20, 10);
      document.getElementById('modalSnRoundsValue').textContent = v;
      if (isHost && currentRoom && currentRoom.game === 'snapshot') { await database.ref('rooms/' + roomCode + '/settings/snRounds').set(v); touchActivity(); }
    }
    async function changeBgMode(mode) {
      const m = mode === 'covers' ? 'covers' : 'characters';
      document.getElementById('modalBgModeChars').classList.toggle('selected', m === 'characters');
      document.getElementById('modalBgModeCovers').classList.toggle('selected', m === 'covers');
      document.documentElement.classList.toggle('room-bg-chars', m !== 'covers');
      if (isHost && currentRoom && currentRoom.game === 'blur') { await database.ref('rooms/' + roomCode + '/settings/bgMode').set(m); touchActivity(); }
    }

    // hard player floors per game (b115) - enforced at create / update time
    function sakuSeatFloor(g) { return { hotcold: 2, undercover: 3, battle: 3, race: 3, blur: 3, snapshot: 3, wordbomb: 3, niche: 3, bingo: 3, color: 3, codenames: 4, guesswho: 2 }[g] || 3; }
    // Seats for a game given the room's current size: duels stay 2, the rest
    // floors at its own minimum (defaults 6 / 2 when unset).
    function seatsForGame(g) {
      if (g === 'hotcold') return Math.min(12, Math.max(2, currentRoom.maxPlayers || 2));
      if (sakuSeatFloor(g) > 2) return ((currentRoom.maxPlayers || 0) >= sakuSeatFloor(g)) ? Math.max(sakuSeatFloor(g), currentRoom.maxPlayers || 0) : 6;
      return 2;
    }

    // ===== 🎮 CHANGE THE GAME FROM THE LOBBY (host) =====
    function modalGameChanged() {
      const sel = document.getElementById('modalGameSelect');
      if (!sel || !isHost || !currentRoom) return;
      const cur = currentRoom.game || 'guesswho';
      if (currentRoom.state && currentRoom.state !== 'lobby') { sel.value = cur; syncModalGameCards(); showNotification('Finish the current game first — you can switch games from the lobby.'); return; }
      const newGame = sel.value;
      if (newGame === cur) return;
      sel.value = cur; // revert until confirmed
      syncModalGameCards();
      const seats = seatsForGame(newGame);
      const seatedCount = Object.keys(currentRoom.players || {}).length;
      const overflow = Math.max(0, seatedCount - seats);
      showInteraction('Change the game?', tPO('switch_game_q', { g: '<b>' + (GAME_LABELS[newGame] || newGame) + '</b>' }) + '<br><small>Everyone stays in the room — ready states reset.' + (overflow ? '<br>' + tPO('queue_warn', { s: seats, o: '<b>' + overflow + '</b>' }) : '') + '</small>', [
        { label: 'Cancel', onclick: () => { closeInteraction(); }, class: 'secondary' },
        { label: ic('gamepad') + ' Switch', onclick: async () => { closeInteraction(); await switchRoomGame(newGame); }, class: 'warning' }
      ]);
    }
    async function switchRoomGame(newGame) {
      if (!isHost || !currentRoom || !roomCode) return;
      const oldGame = currentRoom.game || 'guesswho';
      if (newGame === oldGame) return;
      const newMax = seatsForGame(newGame);
      const s = currentRoom.settings || {};
      const updates = { game: newGame, maxPlayers: newMax, restarts: null };
      if (SAKU_TEST_ONLY.includes(newGame)) updates.visibility = 'private';
      // Per-game settings defaults (Undercover rooms have no pool settings…)
      updates['settings/characterCount'] = s.characterCount || 24;
      if (s.mixCount == null) updates['settings/mixCount'] = Math.floor((s.characterCount || 24) / 2);
      if (!s.source) updates['settings/source'] = Object.keys(currentRoom.accounts || {}).length ? 'favorites' : 'generic';
      if (!s.pool) updates['settings/pool'] = 'random'; // 🎲 HC/Blur default: full website pool
      if (newGame === 'undercover' && s.mrWhite == null) updates['settings/mrWhite'] = false;
      if (newGame === 'race') {
        updates['settings/raceLives'] = s.raceLives || RACE_DEFAULT_LIVES;
        updates['settings/raceQuestions'] = s.raceQuestions || RACE_DEFAULT_QUESTIONS;
      }
      if (newGame === 'blur') {
        updates['settings/bgRounds'] = s.bgRounds || BLUR_ROUNDS_DEFAULT;
        updates['settings/bgStageSec'] = s.bgStageSec === 0 ? 0 : s.bgStageSec || BLUR_STAGE_SEC;
        updates['settings/bgMode'] = s.bgMode || 'characters';
        updates['settings/bgDiff'] = sakuDiffSetSan(s.bgDiff);
        updates['settings/bgGroup'] = s.bgGroup ? 1 : 0; // 🧩
      }
      if (newGame === 'bingo') { updates['settings/biSize'] = clampN(s.biSize, 3, 6, 5); updates['settings/biSeconds'] = sakuSecs(s.biSeconds, 15, 60, 30); } // 🔢
      if (newGame === 'color') { const c = coSan(s); Object.keys(c).forEach(k => { updates['settings/' + k] = c[k]; }); } // 🎨
      if (newGame === 'niche') { updates['settings/niRounds'] = clampN(s.niRounds, 3, 15, 8); updates['settings/niSeconds'] = sakuSecs(s.niSeconds, 15, 60, 25); updates['settings/niTypes'] = niTypesSan(s.niTypes); } // 🎯
      if (newGame === 'wordbomb') { updates['settings/wbLives'] = clampN(s.wbLives, 1, 5, 3); updates['settings/wbSeconds'] = sakuSecs(s.wbSeconds, 6, 20, 12); } // 💣
      if (newGame === 'snapshot') { updates['settings/snStageSec'] = sakuSecs(s.snStageSec, 8, 8, 8); updates['settings/snRounds'] = clampN(s.snRounds, 4, 20, 10); updates['settings/snDiff'] = sakuDiffSetSan(s.snDiff); updates['settings/snGroup'] = s.snGroup ? 1 : 0; } // 📸
      // Fewer seats in the new mode → extra players wait in the ⏳ queue
      const seated = Object.values(currentRoom.players || {}).filter(p => p && p.id);
      const ordered = seated.filter(p => p.isHost).concat(seated.filter(p => !p.isHost)); // host keeps a seat
      const demote = ordered.slice(newMax);
      const now = Date.now();
      demote.forEach((p, i) => {
        updates['players/' + p.id] = null;
        updates['queue/' + p.id] = { id: p.id, name: p.name || 'Player', avatar: p.avatar || '', joinedAt: now + i };
      });
      seated.forEach(p => { if (!demote.some(d => d.id === p.id)) updates['players/' + p.id + '/ready'] = false; });
      await database.ref('rooms/' + roomCode).update(updates);
      touchActivity();
      showNotification('Game switched to ' + (GAME_LABELS[newGame] || newGame) + (demote.length ? ' — ' + demote.map(p => p.name || '?').join(', ') + ' moved to the queue' : '') + '!');
      // The lobby ⚙️ modal triggered this — refresh it INSTANTLY: the new
      // game's options appear without closing/reopening. Local echo of the
      // write; the listener's full snapshot lands right after.
      try {
        currentRoom.game = newGame;
        if (document.getElementById('settingsModal').classList.contains('show')) openRoomSettings('game');
      } catch (e) {}
    }

    // ============================================================
    // ===== 🌡️ GUESS WHO — HOT & COLD (multiplayer, 2-6) ==========
    // ============================================================
    // One player HIDES any character from the FULL pool; every other
    // player hunts SIMULTANEOUSLY, each in their own lane — proposing
    // characters one at a time while the hider scores each proposal
    // 0-100 from a queue (exact hits auto-score 100, no manual pass).
    // Each seeker stops when THEY find it (or bust at the attempt
    // cap); the round closes when every active lane is done. Everyone
    // hides once (full rotation); your score = the TOTAL NUMBER of
    // guesses you made — the LOWEST count wins, a tie at the bottom is
    // a draw (golf scoring).
    const HC_ATTEMPT_CAP = 100; // a lane allows up to 100 proposals (effectively unlimited — golf scoring charges 1 per guess)
    // Rotation seats (deal order — everyone hides once, in this order)
    function hcOrderOf(room) {
      const r = room || currentRoom; const hc = (r && r.hc) || {};
      return Array.isArray(hc.order) && hc.order.length ? hc.order : Object.keys((r && r.players) || {});
    }
    // Seats still in the match (not returned to the lobby mid-game)
    function hcActiveSeats(room) {
      const r = room || currentRoom; const hc = (r && r.hc) || {}; const players = (r && r.players) || {};
      return hcOrderOf(r).filter(pid => players[pid] && players[pid].outInGame !== hc.gameId);
    }
    const hcPids = (room) => hcActiveSeats(room); // seats eligible for Play-Again votes
    // Classement winner: LOWEST cumulative guess count among the ACTIVE
    // seats (golf scoring — every guess adds 1, fewest total takes it)
    function hcLowestWinner(seats, totals) {
      let best = null; let tied = false;
      (seats || []).forEach(pid => {
        const t = (totals || {})[pid] || 0;
        if (best == null || t < best.t) { best = { pid: pid, t: t }; tied = false; }
        else if (t === best.t) tied = true;
      });
      if (!best) return 'draw';
      return tied ? 'draw' : best.pid;
    }

    // 🎯 SHARED guesses score by POINTS (the seeker banks the hider's score),
    // so the winner is the BIGGEST total; individual mode keeps golf scoring
    // (fewest guesses wins).
    function hcPointsWinner(seats, totals) {
      let best = null; let tied = false;
      (seats || []).forEach(pid => {
        const t = (totals || {})[pid] || 0;
        if (best == null || t > best.t) { best = { pid: pid, t: t }; tied = false; }
        else if (t === best.t) tied = true;
      });
      if (!best) return 'draw';
      return tied ? 'draw' : best.pid;
    }
    // Effective guess mode for a room. Shared guesses are a 3+ players mode:
    // with only 2 seats (1 hider + 1 seeker) a shared log is pointless, so the
    // match always falls back to 'individual'.
    function hcModeOfRoom(r) {
      const s = ((r || {}).settings) || {};
      const n = Object.keys((r || {}).players || {}).length;
      if (n > 0 && n < 3) return 'individual';
      return s.hcMode === 'individual' ? 'individual' : 'shared';
    }
    function hcWinnerOf(seats, totals, mode) {
      return mode === 'individual' ? hcLowestWinner(seats, totals) : hcPointsWinner(seats, totals);
    }

    // 🔎 Full searchable pool — same sources as Blur Guess (generic /
    // favorites / mix from the room settings + synced AniList accounts),
    // CHARACTERS only, deduped by id AND by name so ties look clean.
    // 👀 Union of every synced account's watched list, honoring each owner's
    // own status checkboxes (ws). Memoized — the HC autocomplete re-reads the
    // pool on every keystroke, so we only rebuild when accounts actually change.
    let watchSetCacheKey = ''; let watchSetCache = null;
    function roomWatchSet(room) {
      const accounts = (room && room.accounts) || {};
      const key = Object.keys(accounts).map(k => {
        const a = accounts[k] || {};
        // includes the entries themselves (id+status) — two accounts with the
        // same list LENGTH are different pools, and a re-synced list must
        // bust the cache too
        const wl = (a.watched || []).map(w => w ? (String(w.i) + String(w.s || '').charAt(0)) : '').join(';');
        return k + ':' + wl + ':' + ((Array.isArray(a.ws) && a.ws.length ? a.ws : WATCH_STATUS_DEFAULT).join(','));
      }).join('|');
      if (watchSetCache && watchSetCacheKey === key) return watchSetCache;
      const ids = {}; const titles = {};
      Object.keys(accounts).forEach(k => {
        const a = accounts[k] || {};
        const ws = Array.isArray(a.ws) && a.ws.length ? a.ws : WATCH_STATUS_DEFAULT;
        (a.watched || []).forEach(w => {
          if (!w || w.i == null || !watchStatusOk(w.s, ws)) return;
          ids[w.i] = 1;
          const tn = bgNorm(w.t); if (tn) titles[tn] = 1;
          const en = bgNorm(w.e); if (en) titles[en] = 1;
        });
      });
      watchSetCacheKey = key;
      watchSetCache = { ids: ids, titles: titles, size: Object.keys(ids).length };
      return watchSetCache;
    }

    function dedupPoolChars(list) {
      const seenId = {}, seenName = {}; const out = [];
      (list || []).forEach(c => {
        if (!c || c.id == null || !c.name) return;
        const nk = bgNorm(c.name);
        if (seenId[c.id] || (nk && seenName[nk])) return;
        seenId[c.id] = 1; if (nk) seenName[nk] = 1;
        out.push(bgRoundEntry(c));
      });
      return out;
    }

    // 🔍 "Watched" character pool: characters whose anime is on at least one
    // synced account's watched list (checked statuses only). Matched by
    // ANIList ANIME ID first (charanimes.js map) — kills same-title collisions
    // like the "WIND BREAKER" manga vs anime — with the old series-title
    // match as a fallback for rows the id map doesn't know (manga-only chars).
    function watchedPoolChars(room) {
      const wset = roomWatchSet(room);
      const generic = sakuCleanChars((typeof GENERIC_CHARACTERS !== 'undefined' && Array.isArray(GENERIC_CHARACTERS)) ? GENERIC_CHARACTERS : []);
      const aids = (typeof CHAR_ANIME_IDS !== 'undefined' && CHAR_ANIME_IDS) ? CHAR_ANIME_IDS : null;
      return dedupPoolChars(generic.filter(c => {
        if (!c) return false;
        const la = aids ? aids[c.id] : null;
        if (la && la.length) {
          for (let i = 0; i < la.length; i++) { if (wset.ids[la[i]]) return true; }
          return false; // mapped row: strict — a title must never bridge two different shows
        }
        return !!wset.titles[bgNorm(c.series || '')]; // unmapped: legacy title match
      }));
    }

    // 🧺 shared pool for every Hot & Cold tool (hider secret pick + seekers'
    // autocomplete): settings/pool 'watched' → only watched-anime characters;
    // 'random' (default) → the full website pool.
    function hcPoolChars() {
      const r = currentRoom || {};
      const s = r.settings || {};
      const generic = sakuCleanChars((typeof GENERIC_CHARACTERS !== 'undefined' && Array.isArray(GENERIC_CHARACTERS)) ? GENERIC_CHARACTERS : []);
      return s.pool === 'watched' ? watchedPoolChars(r) : dedupPoolChars(generic);
    }

    // Ranked autocomplete over the whole pool: exact name 0/1 → starts-with
    // 2/3 → substring 4/5 (main name vs alias) → 📺 series match 6. Top 8,
    // ties keep pool order (AniList popularity — famous chars surface first).
    function hcSearch(q) {
      const g = bgNorm(q);
      if (!g) return [];
      const hits = [];
      hcPoolChars().forEach(c => {
        let best = -1;
        bgNamesOf(c).forEach((nm, i) => {
          const n = bgNorm(nm);
          if (!n) return;
          const isMain = i === 0;
          let rank = -1;
          if (n === g) rank = isMain ? 0 : 1;
          else if (n.indexOf(g) === 0) rank = isMain ? 2 : 3;
          else if (n.indexOf(g) !== -1) rank = isMain ? 4 : 5;
          if (rank >= 0 && (best < 0 || rank < best)) best = rank;
        });
        if (best < 0) {
          const keys = bgSeriesKeys(c.series);
          for (let si = 0; si < keys.length; si++) {
            const key = keys[si];
            if (key && (key.indexOf(g) !== -1 || (g.length >= 3 && g.indexOf(key) !== -1))) { best = 6; break; }
          }
        }
        if (best >= 0) hits.push({ c: c, rank: best });
      });
      // 🔤 typo fallback: nothing at all? retry per-word so "hitori gotou"
      // still surfaces "Hitori Gotoh" (match on the correct token, worst rank)
      if (!hits.length && g.indexOf(' ') !== -1) {
        const seenTokHit = {};
        g.split(/\s+/).filter(t => t.length >= 3).forEach(tk => {
          hcPoolChars().forEach(c => {
            const key = c.id != null ? c.id : c.name;
            if (seenTokHit[key]) return;
            let okTk = false;
            bgNamesOf(c).forEach(nm => { const n = bgNorm(nm); if (n && n.indexOf(tk) !== -1) okTk = true; });
            if (!okTk) { const keys = bgSeriesKeys(c.series); for (let si = 0; si < keys.length; si++) { if (keys[si] && keys[si].indexOf(tk) !== -1) { okTk = true; break; } } }
            if (okTk) { seenTokHit[key] = 1; hits.push({ c: c, rank: 20 }); }
          });
        });
      }
      hits.sort((a, b) => a.rank - b.rank);
      return hits.slice(0, 8).map(h => h.c);
    }

    // ----- autocomplete UI (shared by the hider's PICK input & the
    // guesser's GUESS input; a tap STAGES the character — never confirms) ---
    let hcWired = false;
    const hcSug = {
      pick: { inp: 'hcPickInput', box: 'hcPickSuggest', stagedBox: 'hcPickStaged', hits: [], idx: -1 },
      guess: { inp: 'hcGuessInput', box: 'hcGuessSuggest', stagedBox: 'hcGuessStaged', hits: [], idx: -1 }
    };
    let hcStagedPick = null;   // character the HIDER is about to hide
    let hcStagedGuess = null;  // character the GUESSER is about to propose
    let hcLastPhaseKey = '';   // phase watcher: clears stale local UI on changes
    let hcLastLaneKey = '';    // my-lane watcher: wipes the guess box when the lane advances
    let hcAnsKey = '';         // pending-guess watcher: recentres the slider

    function hcWireOnce() {
      if (hcWired) return;
      ['pick', 'guess'].forEach(kind => {
        const conf = hcSug[kind];
        const inp = document.getElementById(conf.inp);
        if (!inp) return;
        inp.addEventListener('input', () => { hcClearStage(kind); hcRenderSug(kind); });
        inp.addEventListener('keydown', (e) => {
          const box = document.getElementById(conf.box);
          const open = box && box.classList.contains('show');
          if (e.key === 'ArrowDown') { if (open) { e.preventDefault(); hcSugMove(kind, 1); } }
          else if (e.key === 'ArrowUp') { if (open) { e.preventDefault(); hcSugMove(kind, -1); } }
          else if (e.key === 'Escape') { hcHideSug(kind); }
          else if (e.key === 'Enter') { e.preventDefault(); hcSugAccept(kind); }
        });
        inp.addEventListener('blur', () => setTimeout(() => hcHideSug(kind), 150)); // lets row taps land first
      });
      hcWired = true;
    }
    function hcHideSug(kind) {

      const conf = hcSug[kind];
      const box = document.getElementById(conf.box);
      if (box) { box.classList.remove('show'); box.innerHTML = ''; }
      conf.hits = []; conf.idx = -1;
    }
    // ✕ Clear the seeker's guess input (little cross at the end of the typing space)
    function hcClearGuessInput() {
      const inp = document.getElementById('hcGuessInput');
      if (!inp) return;
      inp.value = '';
      hcClearStage('guess');
      hcHideSug('guess');
      try { inp.focus(); } catch (_e) {}
    }
    function hcRenderSug(kind) {
      const conf = hcSug[kind];
      const inp = document.getElementById(conf.inp);
      const box = document.getElementById(conf.box);
      if (!inp || !box) return;
      if (!bgNorm(inp.value)) { hcHideSug(kind); return; }
      const hits = hcSearch(inp.value);
      if (!hits.length) { hcHideSug(kind); return; }
      conf.hits = hits; conf.idx = -1;
      box.innerHTML = '';
      hits.forEach(c => {
        const row = document.createElement('div');
        row.className = 'bg-sug-row';
        const img = document.createElement('img');
        img.className = 'bg-sug-img'; img.src = c.image || ''; img.alt = ''; img.loading = 'lazy';
        const nm = document.createElement('span');
        nm.className = 'bg-sug-name'; nm.textContent = c.name || '';
        row.appendChild(img); row.appendChild(nm);
        // 📱 Tap-guard (scroll-friendly): a row is picked only when the finger
        // LIFTS within 12px of where it landed (a real tap, not a swipe).
        row.addEventListener('pointerdown', (e) => { e.preventDefault(); row._psY = e.clientY; row._psX = e.clientX; }); // preventDefault: no ghost click through the closing dropdown
        row.addEventListener('pointerup', (e) => {
          if (row._psY == null) return;
          const moved = Math.abs(e.clientY - row._psY) + Math.abs(e.clientX - row._psX);
          row._psY = null; row._psX = null;
          if (moved < 12) hcPickSug(kind, c);
        });
        box.appendChild(row);
      });
      box.classList.add('show');
    }
    function hcPickSug(kind, c) {
      const conf = hcSug[kind];
      const inp = document.getElementById(conf.inp);
      if (inp) inp.value = c.name || '';
      hcHideSug(kind);
      hcStage(kind, c);
    }
    function hcPaintSugSel(kind) {
      const conf = hcSug[kind];
      const box = document.getElementById(conf.box);
      if (!box) return;
      for (let i = 0; i < box.children.length; i++) box.children[i].classList.toggle('active', i === conf.idx);
      const row = box.children[conf.idx];
      if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
    }
    function hcSugMove(kind, d) {
      const conf = hcSug[kind];
      if (!conf.hits.length) return;
      conf.idx = (conf.idx + d + conf.hits.length) % conf.hits.length;
      hcPaintSugSel(kind);
    }
    function hcSugAccept(kind) {
      const conf = hcSug[kind];
      if (conf.idx >= 0 && conf.hits[conf.idx]) { hcPickSug(kind, conf.hits[conf.idx]); return; }
      if (conf.hits.length) hcPickSug(kind, conf.hits[0]);
    }
    function hcStage(kind, c) {
      const conf = hcSug[kind];
      if (kind === 'pick') hcStagedPick = c; else hcStagedGuess = c;
      const box = document.getElementById(conf.stagedBox);
      if (!box) return;
      const img = document.getElementById(conf.stagedBox + 'Img');
      const nm = document.getElementById(conf.stagedBox + 'Name');
      if (img) img.src = c.image || '';
      if (nm) nm.textContent = c.name || '';
      box.style.display = '';
    }
    function hcClearStage(kind) {
      if (kind === 'pick') hcStagedPick = null; else hcStagedGuess = null;
      const box = document.getElementById(hcSug[kind].stagedBox);
      if (box) box.style.display = 'none';
    }

    // ----- the DEAL: every seated player plays (2-6). The hiding rotation
    // is the shuffled seat order; a rematch keeps rotating (the old match's
    // "next up" seat hides first). Everyone hides exactly once.
    let hcLaunching = false;
    async function hotcoldDeal() {
      if (hcLaunching) return;
      hcLaunching = true;
      try {
        const snap = await database.ref('rooms/' + roomCode).once('value');
        const fresh = snap.val() || currentRoom || {};
        const pids = Object.keys(fresh.players || {});
        if (pids.length < 2 && !sakuIsAdmin()) { showNotification('Hot & Cold needs at least 2 players!'); return; }
        // shared asked with only 2 players → the match runs individual
        if (((fresh.settings || {}).hcMode || 'shared') !== 'individual' && hcModeOfRoom(fresh) === 'individual') {
          showNotification('Shared guesses need 3+ players — this match runs in Individual!', 4000);
        }
        const order = pids.slice();
        for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t; }
        const prev = fresh.hc || {};
        const startIdx = prev.nextStarter ? order.indexOf(prev.nextStarter) : -1;
        if (startIdx > 0) { const s0 = order.splice(startIdx, 1)[0]; order.unshift(s0); }
        const sk = {}; order.forEach(pid => { if (pid !== order[0]) sk[pid] = { a: 0, s: 'on' }; });
        const totals = {}; order.forEach(pid => { totals[pid] = 0; });
        const gameId = Date.now();
        await database.ref('rooms/' + roomCode).update({
          state: 'playing', characters: null, selections: null, restarts: null, winner: null,
          hc: {
            gameId: gameId, round: 1, phase: 'select', order: order, hider: order[0],
            secret: null, queue: null, guesses: null, sk: sk, totals: totals,
            rounds: null, winner: null, forfeit: null, nextStarter: null
          }
        });
        touchActivity();
      } finally { hcLaunching = false; }
    }

    function hcRandomPick() {
      const pool = hcPoolChars();
      if (!pool.length) { showNotification('Character pool is empty!'); return; }
      hcPickSug('pick', pool[Math.floor(Math.random() * pool.length)]);
    }

    // 🧽 small input-side eraser: wipe the typing box + close the suggestions
    function hcClearPick() {
      const inp = document.getElementById('hcPickInput');
      if (inp) { inp.value = ''; inp.focus(); }
      const sug = document.getElementById('hcPickSuggest');
      if (sug) { sug.innerHTML = ''; sug.classList.remove('show'); }
    }

    // ===== 👀 SPECTATOR MODE =====
    // Queued visitors (no free seat / game running) auto-spectate the live
    // game: a read-only screen built from PUBLIC info only. Flagging the
    // queue entry `away=true` parks you in the lobby instead (never promoted).
    async function specSetAway(on) {
      if (!roomCode) return;
      await database.ref('rooms/' + roomCode + '/queue/' + playerId + '/away').set(on ? true : null);
      touchActivity();
    }
    async function specWaitInLobby() {
      try { await specSetAway(true); } catch (e) {}
      showScreen('lobbyScreen');
    }
    // Lobby toggle: seated → park AFK in the queue; queued → flip away on/off
    async function toggleAfk() {
      if (!currentRoom || !roomCode) return;
      const me = (currentRoom.players || {})[playerId];
      const meQ = (currentRoom.queue || {})[playerId];
      if (me && !meQ) {
        if (currentRoom.state && currentRoom.state !== 'lobby') { showNotification('Finish your game first — AFK parks you from the lobby.'); return; }
        if (me.isHost && Object.keys(currentRoom.players || {}).length < 2) { showNotification('You are the last player — leave the room instead.'); return; }
        const upd = {};
        upd['queue/' + playerId] = { id: playerId, name: me.name || playerName, avatar: me.avatar || '', joinedAt: Date.now(), away: true };
        upd['players/' + playerId] = null;
        await database.ref('rooms/' + roomCode).update(upd);
        touchActivity();
        showNotification('You are parked AFK — watching only, no seat reserved.');
      } else if (meQ) {
        if (meQ.away) { await specSetAway(false); showNotification('Back in the queue — you\'ll auto-join the next free seat!'); }
        else { await specSetAway(true); showNotification('Parked AFK — you will NOT auto-join the next seat.'); }
      }
    }

    // Public, read-only snapshot of the running game (never a secret in sight)
    // 👀 =============== SPECTATOR FOLLOWS THE GAME (b105) ===============
    let specFollowScreen = null; // which game screen the spectator is parked on
    const SPEC_GAME_SCREENS = ['undercoverScreen', 'battleScreen', 'raceScreen', 'blurScreen', 'snapshotScreen', 'wordbombScreen', 'nicheScreen', 'bingoScreen', 'colorScreen', 'codenamesScreen', 'hotcoldScreen'];
    function imOnSpectateScreen() {
      const spec = document.getElementById('spectateScreen');
      if (spec && spec.classList.contains('active')) return true;
      return SPEC_GAME_SCREENS.some(id => {
        const el = document.getElementById(id);
        return el && el.classList.contains('active');
      });
    }
    // Route a queued visitor onto the REAL game screen, read-only. Guess Who
    // 1v1 duels (and setup phases like team picking) keep the classic summary
    // panel — nothing on those screens is safe to show before the game starts.
    function followGameAsSpectator() {
      const g = currentRoom.game;
      const live = currentRoom.state === 'playing' || currentRoom.state === 'finished';
      const map = {
        undercover: ['undercoverScreen', updateUndercover],
        battle: ['battleScreen', updateBattle],
        race: ['raceScreen', updateRace],
        blur: ['blurScreen', updateBlur],
        snapshot: ['snapshotScreen', updateSnapshot],
        wordbomb: ['wordbombScreen', updateWordbomb],
        niche: ['nicheScreen', updateNiche],
        bingo: ['bingoScreen', updateBingo],
        color: ['colorScreen', updateColor],
        codenames: ['codenamesScreen', updateCodenames],
        hotcold: ['hotcoldScreen', updateHotcold]
      };
      const ent = map[g] || null;
      if (!live || !ent) {
        specFollowScreen = null;
        const spec = document.getElementById('spectateScreen');
        if (spec && !spec.classList.contains('active')) showScreen('spectateScreen');
        try { renderSpectate(); } catch (e) {}
        return;
      }
      specFollowScreen = ent[0];
      const el = document.getElementById(ent[0]);
      if (el && !el.classList.contains('active')) showScreen(ent[0]);
      try { ent[1](); } catch (e) {}
    }

    function renderSpectate() {
      const r = currentRoom || {};
      const players = r.players || {};
      const s = r.settings || {};
      const g = r.game || 'guesswho';
      const nameEl = document.getElementById('specGameName');
      const phaseEl = document.getElementById('specPhase');
      const boardEl = document.getElementById('specBoard');
      const scoreEl = document.getElementById('specScore');
      const feedEl = document.getElementById('specFeed');
      if (!nameEl || !scoreEl || !feedEl) return;
      nameEl.innerHTML = ic(GAME_ICONS[g] || 'gamepad') + ' ' + (GAME_LABELS[g] || g);
      const nameOf = pid => escapeHtml(((players[pid] || {}).name) || '…');
      const av = pid => avatarCircle(((players[pid] || {}).avatar) || '', 'hc-av');
      const rows = [];
      const feedRows = [];
      let phaseTxt = '';
      if (boardEl) { boardEl.style.display = 'none'; boardEl.innerHTML = ''; }

      if (g === 'blur') {
        const bg = r.bg || {};
        const rounds = bg.rounds || [];
        const idx = Math.min(bg.roundIdx || 0, Math.max(0, rounds.length - 1));
        if (bg.phase === 'playing' && rounds.length) phaseTxt = (window.t ? t('Round') : 'Round') + ' ' + (idx + 1) + '/' + rounds.length + ' — ' + (window.t ? t('stage') : 'stage') + ' ' + (bg.stage || 1) + '/5';
        else phaseTxt = window.t ? t('Waiting for the next deal…') : 'Waiting for the next deal…';
        // 👁️ the blurred picture is public to every player — show it live too
        if (bg.phase === 'playing' && boardEl && rounds[idx] && rounds[idx].image) {
          const st = Math.max(1, Math.min(5, bg.stage || 1));
          const blurPx = [22, 16, 10, 5, 1.5][st - 1];
          boardEl.style.display = 'block';
          boardEl.innerHTML = '';
          const img = document.createElement('img');
          img.className = 'spec-blur-img'; img.src = rounds[idx].image; img.alt = ''; img.loading = 'lazy';
          img.style.filter = 'blur(' + blurPx + 'px)';
          boardEl.appendChild(img);
        }
        const sc = bg.scores || {};
        Object.keys(sc).filter(pid => players[pid]).sort((a, b) => ((sc[b] || 0) - (sc[a] || 0)) || nameOf(a).localeCompare(nameOf(b)))
          .forEach((pid, i) => rows.push('<div class="player-card"><div class="player-head"><span class="queue-pos">' + (i + 1) + '.</span>' + av(pid) + '<div class="player-info"><div class="name">' + nameOf(pid) + '</div></div></div><span class="me-pts">' + (sc[pid] || 0) + '</span></div>'));
        const log = bg.log || {};
        Object.keys(log).sort().slice(-8).forEach(k => { const e = log[k] || {}; if (e.txt) feedRows.push(String(e.txt)); });
      } else if (g === 'hotcold') {
        const hc = r.hc || {};
        const order = Array.isArray(hc.order) ? hc.order : [];
        phaseTxt = 'R' + (hc.round || 1) + '/' + order.length + ' — ' + tPO('hc_hidden_by', { n: nameOf(hc.hider) }) + (hc.phase === 'matchEnd' ? ' · ' + (window.t ? t('Match over') : 'Match over') : '');
        if (!s.hcHideRank) {
          const totals = hc.totals || {};
          const dir = s.hcMode === 'individual' ? 1 : -1;
          order.filter(pid => players[pid]).sort((a, b) => (((totals[a] || 0) - (totals[b] || 0)) * dir) || nameOf(a).localeCompare(nameOf(b)))
            .forEach((pid, i) => rows.push('<div class="player-card"><div class="player-head"><span class="queue-pos">' + (i + 1) + '.</span>' + av(pid) + '<div class="player-info"><div class="name">' + nameOf(pid) + '</div></div></div><span class="me-pts">' + (totals[pid] || 0) + '</span></div>'));
        } else {
          rows.push('<div class="player-card"><div class="player-info"><div class="status">' + (window.t ? t('Ranking hidden until match end') : 'Ranking hidden until match end') + '</div></div></div>');
        }
        if (hcModeOfRoom(r) === 'individual') {
          feedRows.push(window.t ? t('Individual guesses this match — proposals stay private.') : 'Individual guesses this match — proposals stay private.');
        } else {
          const gs = hc.guesses || {};
          Object.keys(gs).filter(k => gs[k] && gs[k].r === hc.round).sort().slice(-8)
            .forEach(k => { const gg = gs[k] || {}; feedRows.push(nameOf(gg.by) + ' → ' + escapeHtml(gg.name || '?') + ' · ' + (gg.score != null ? gg.score : '?')); });
          if (!feedRows.length) feedRows.push(window.t ? t('Nothing yet') : 'Nothing yet');
        }
      } else if (g === 'battle') {
        const br = r.br || {};
        phaseTxt = br.phase ? String(br.phase) : '';
        const pts = br.points || {};
        Object.keys(pts).filter(pid => players[pid]).sort((a, b) => ((pts[b] || 0) - (pts[a] || 0)) || nameOf(a).localeCompare(nameOf(b)))
          .forEach((pid, i) => rows.push('<div class="player-card"><div class="player-head"><span class="queue-pos">' + (i + 1) + '.</span>' + av(pid) + '<div class="player-info"><div class="name">' + nameOf(pid) + '</div></div></div><span class="me-pts">' + (pts[pid] || 0) + '</span></div>'));
      } else if (g === 'race') {
        const rc = r.rc || {};
        phaseTxt = (rc.phase ? String(rc.phase) : '') + ' — ' + tPO('hc_hidden_by', { n: nameOf(rc.targetPid) });
        const lives = rc.livesLeft || {};
        Object.keys(lives).filter(pid => players[pid]).sort((a, b) => nameOf(a).localeCompare(nameOf(b)))
          .forEach(pid => rows.push('<div class="player-card"><div class="player-head">' + av(pid) + '<div class="player-info"><div class="name">' + nameOf(pid) + '</div></div></div><span class="me-pts">' + '❤ ' + (lives[pid] != null ? lives[pid] : '?') + '</span></div>'));
      } else if (g === 'undercover') {
        const uc = r.uc || {};
        phaseTxt = String(uc.phase || '');
        const alive = ucAlivePids(r);
        alive.forEach(pid => { if (players[pid]) rows.push('<div class="player-card"><div class="player-head">' + av(pid) + '<div class="player-info"><div class="name">' + nameOf(pid) + '</div><div class="status">' + (window.t ? t('in play') : 'in play') + '</div></div></div></div>'); });
        const clues = uc.clues || {};
        Object.keys(clues).forEach(pid => { if (players[pid] && clues[pid]) feedRows.push(nameOf(pid) + ': ' + escapeHtml(String(clues[pid]))); });
      } else if (g === 'codenames') {
        const cn = r.cn || {};
        const rem = cn.rem || {};
        phaseTxt = cn.phase === 'over'
          ? (window.t ? t('game over') : 'game over')
          : (cn.turn === 'red' ? '🔴' : '🔵') + ' ' + (cn.phase === 'clue' ? (window.t ? t('clue time') : 'clue time') : (window.t ? t('pick phase') : 'pick phase')) + (cn.clue ? ' · "' + escapeHtml(String(cn.clue.word || '')) + '" ×' + (cn.clue.n || '?') : '');
        [['red', rem.red], ['blue', rem.blue]].forEach(function (kv) {
          rows.push('<div class="player-card"><div class="player-head"><span class="queue-pos">' + (kv[0] === 'red' ? '🔴' : '🔵') + '</span><div class="player-info"><div class="name">' + (kv[0] === 'red' ? 'RED' : 'BLUE') + '</div></div></div><span class="me-pts">' + (kv[1] != null ? kv[1] : '?') + ' ' + (window.t ? t('left') : 'left') + '</span></div>');
        });
        gameLogList(cn).slice(-8).reverse().forEach(function (e) { feedRows.push(e.txt); });
        if (!feedRows.length) feedRows.push(window.t ? t('Nothing yet') : 'Nothing yet');
      } else { // guesswho — public question history only
        phaseTxt = String(r.state || '');
        (r.questionHistory || []).slice(-8).forEach(item => { if (item) feedRows.push('Q: ' + escapeHtml(String(item.question || '')) + ' → ' + escapeHtml(String(item.answer || ''))); });
        if (!feedRows.length) feedRows.push(window.t ? t('Nothing yet') : 'Nothing yet');
      }
      if (rows.length === 0) rows.push('<p style="text-align:center;color:var(--muted);">' + (window.t ? t('Waiting for the next deal…') : 'Waiting for the next deal…') + '</p>');
      if (phaseEl) phaseEl.textContent = phaseTxt;
      scoreEl.innerHTML = rows.join('');
      feedEl.innerHTML = '';
      feedRows.reverse().forEach(txt => {
        const d = document.createElement('div'); d.className = 'hc-row';
        d.innerHTML = '<span class="hc-gname">' + txt + '</span>';
        feedEl.appendChild(d);
      });
    }

    // 👁️ HIDER: hide the staged character → every seeker's lane opens
    async function hcConfirmHide() {
      const hc = (currentRoom && currentRoom.hc) || {};
      if (!hcStagedPick) return;
      if (hc.phase !== 'select' || playerId !== hc.hider) { showNotification('Wait for your hiding turn!'); return; }
      await database.ref('rooms/' + roomCode + '/hc').update({ secret: hcStagedPick, phase: 'play' });
      touchActivity();
      showNotification('Secret hidden — the hunt begins!');
    }

    // 🔍 SEEKER: propose the staged character — one proposal in flight per
    // seeker. A DIRECT HIT (exact character) auto-scores 100 instantly, no
    // queue, no slider — the hider can't botch or stall a sure hit.
    async function hcConfirmGuess() {
      const hc = (currentRoom && currentRoom.hc) || {};
      if (!hcStagedGuess) return;
      if (hc.phase !== 'play' || playerId === hc.hider) return;
      const mySk = (hc.sk || {})[playerId];
      if (!mySk || (mySk.s || 'on') !== 'on') { showNotification('Your lane is already closed for this secret!'); return; }
      const queue = hc.queue || {};
      const mine = Object.keys(queue).find(k => queue[k] && queue[k].by === playerId);
      if (mine) { showNotification('One proposal at a time — yours is still waiting for a score!'); return; }
      const entry = hcStagedGuess;
      const sec = hc.secret || {};
      const directHit = (entry.id != null && sec.id != null && entry.id === sec.id)
        || (!!bgNorm(entry.name || '') && bgNorm(entry.name || '') === bgNorm(sec.name || ''));
      if (directHit) { // 🎯 auto-win: skip the scoring slider entirely
        await hcAwardScore(playerId, entry, 100, null);
        showNotification(tPO('hc_direct', { n: sec.name || entry.name || '?' }), 5000);
        return;
      }
      await database.ref('rooms/' + roomCode + '/hc/queue').push({
        by: playerId, id: (entry.id != null ? entry.id : null),
        name: entry.name || '?', image: entry.image || '', at: Date.now()
      });
      touchActivity();
    }

    // 📥 HIDER: the proposals queue — tap a card to load it into the slider
    let hcQueueSel = null;
    function hcQueueClick(k) { hcQueueSel = k; updateHotcold(); }

    // 🎚️ live slider label + color (ice blue → warm yellow → burning red)
    function hcScoreChanged() {
      const s = document.getElementById('hcScoreSlider');
      const v = document.getElementById('hcScoreValue');
      const box = document.getElementById('hcScoreBox');
      if (!s || !v) return;
      const val = Math.max(0, Math.min(100, parseInt(s.value, 10) || 0));
      v.textContent = val;
      if (box) box.style.setProperty('--hc-col', val >= 75 ? '#ff5252' : val >= 40 ? '#ffca3a' : '#29b6f6');
    }

    // 👁️ HIDER: send the manual 0-100 score for the selected proposal
    async function hcSubmitScore() {
      const hc = (currentRoom && currentRoom.hc) || {};
      if (hc.phase !== 'play' || playerId !== hc.hider || !hcQueueSel) return;
      const q = (hc.queue || {})[hcQueueSel];
      if (!q) return;
      const s = document.getElementById('hcScoreSlider');
      const score = Math.max(0, Math.min(100, s ? (parseInt(s.value, 10) || 0) : 50));
      const key = hcQueueSel;
      hcQueueSel = null;
      await hcAwardScore(q.by, q, score, key);
    }

    // Round recap payload: who found it (in how many guesses), who busted,
    // who dropped out — computed from that round's chronological guesses.
    function hcRoundRecap(round, hc, guesses, sk) {
      const keys = Object.keys(guesses || {}).filter(k => guesses[k] && guesses[k].r === round).sort();
      const found = {}; const cnts = {};
      keys.forEach(k => {
        const g = guesses[k]; if (!g || !g.by) return;
        cnts[g.by] = (cnts[g.by] || 0) + 1;
        if (g.score >= 100 && found[g.by] == null) found[g.by] = cnts[g.by];
      });
      const bust = Object.keys(sk || {}).filter(pid => ((sk[pid] || {}).s === 'busted'));
      const leftOut = Object.keys(sk || {}).filter(pid => ((sk[pid] || {}).s === 'left'));
      return {
        hider: hc.hider || null,
        secretName: ((hc.secret || {}).name) || '', secretImg: ((hc.secret || {}).image) || '',
        found: Object.keys(found).length ? found : null,
        bust: bust.length ? bust : null,
        leftOut: leftOut.length ? leftOut : null
      };
    }

    // Shared score resolution: logs the scored guess, feeds the seeker's
    // cumulative total, closes their lane on 100 (found) or at the attempt
    // cap (busted) — and closes the ROUND when every active seeker's lane
    // is done (last rotation round → matchEnd, winner = biggest total).
    // Called by the hider (manual slider) and by a seeker (direct hit, 100).
    async function hcAwardScore(seeker, entry, score, queueKey) {
      score = Math.max(0, Math.min(100, parseInt(score, 10) || 0));
      // fresh read — parallel resolvers (another seeker's auto-hit, the
      // hider's late send) must never act on a stale snapshot
      const fresh = ((await database.ref('rooms/' + roomCode).once('value')).val()) || currentRoom || {};
      const hc = fresh.hc || {};
      if (hc.phase !== 'play') { // stale score — just clear the queue item
        if (queueKey) await database.ref('rooms/' + roomCode + '/hc/queue/' + queueKey).set(null);
        return;
      }
      const sk0 = (hc.sk || {})[seeker] || { a: 0, s: 'on' };
      if ((sk0.s || 'on') !== 'on') { // lane already closed (their auto-hit landed first)
        if (queueKey) await database.ref('rooms/' + roomCode + '/hc/queue/' + queueKey).set(null);
        return;
      }
      const round = hc.round || 1;
      const attempts = (sk0.a || 0) + 1;
      const status = score >= 100 ? 'found' : (attempts >= HC_ATTEMPT_CAP ? 'busted' : 'on');
      const mode0 = hcModeOfRoom(fresh);
      // 🎯 shared guesses: every guess scores points (the hider's 0-100);
      // individual mode keeps counting attempts (fewest guesses wins)
      const total = ((hc.totals || {})[seeker] || 0) + (mode0 === 'individual' ? 1 : score);
      const gKey = database.ref('rooms/' + roomCode + '/hc/guesses').push().key;
      const gEntry = { by: seeker, name: (entry && entry.name) || '?', image: (entry && entry.image) || '', score: score, r: round, at: Date.now() };
      const upd = {};
      upd['hc/guesses/' + gKey] = gEntry;
      upd['hc/sk/' + seeker + '/a'] = attempts;
      upd['hc/sk/' + seeker + '/s'] = status;
      upd['hc/totals/' + seeker] = total;
      if (queueKey) upd['hc/queue/' + queueKey] = null;
      // closure: every ACTIVE lane (minus the hider) done?
      const skNext = Object.assign({}, hc.sk); skNext[seeker] = { a: attempts, s: status };
      const active = hcActiveSeats(fresh);
      const allDone = active.every(pid => pid === hc.hider || (((skNext[pid] || {}).s || 'on') !== 'on'));
      if (allDone) {
        const gAll = Object.assign({}, hc.guesses); gAll[gKey] = gEntry;
        upd['hc/rounds/r' + round] = hcRoundRecap(round, hc, gAll, skNext);
        const order = hcOrderOf(fresh);
        if (round < order.length) {
          upd['hc/phase'] = 'roundEnd';
        } else {
          const tNext = Object.assign({}, hc.totals); tNext[seeker] = total;
          upd['hc/phase'] = 'matchEnd';
          upd['hc/winner'] = hcWinnerOf(active, tNext, mode0);
          upd['hc/nextStarter'] = order.length > 1 ? order[1] : null; // rematch: 2nd hider starts
        }
      }
      await database.ref('rooms/' + roomCode).update(upd);
      touchActivity();
    }

    // ▶️ between rounds: only the NEXT hider in the rotation can launch
    // their round (no double-launch race)
    async function hcContinue() {
      const hc = (currentRoom && currentRoom.hc) || {};
      if (hc.phase !== 'roundEnd') return;
      const order = hcOrderOf();
      const nextIdx = hc.round || 1; // next hider's seat in the rotation
      const nextHider = order[nextIdx];
      if (!nextHider || playerId !== nextHider) return;
      const sk = {};
      hcActiveSeats().forEach(pid => { if (pid !== nextHider) sk[pid] = { a: 0, s: 'on' }; });
      if (!Object.keys(sk).length) return;
      await database.ref('rooms/' + roomCode + '/hc').update({
        round: nextIdx + 1, phase: 'select', hider: nextHider,
        secret: null, queue: null, sk: sk
      });
      touchActivity();
    }

    // 🔁 Play Again vote on the end screen (same pattern as the multi games)
    function hcPlayAgain() {
      if (!currentRoom || !roomCode) return;
      database.ref('rooms/' + roomCode + '/restarts/' + playerId).set(true);
      touchActivity();
      showNotification('Play Again clicked! Waiting for others…');
      const btn = document.getElementById('hcRestartBtn');
      if (btn) { btn.textContent = 'Waiting…'; btn.disabled = true; }
    }
    async function launchHcRematch() {
      const end = document.getElementById('hcEndScreen');
      if (end) end.classList.remove('show');
      await hotcoldDeal(); // hotcoldDeal clears restarts & rotates the first hider
    }

    function hcHeat(score) { return score >= 75 ? 'hc-hot' : score >= 40 ? 'hc-warm' : 'hc-cold'; }
    const hcNameOf = (players, pid) => ((players[pid] || {}).name) || '…';

    // 🔀 guess visibility — room setting settings/hcMode: 'shared' (default,
    // everyone sees every scored proposal) | 'individual' (a seeker only ever
    // sees THEIR OWN scored guesses; the hider keeps the full picture).
    // NOTE: data-wise the whole room syncs to every client; privacy here is
    // render-level. Round/match recaps never list other players' proposals,
    // and the proposals queue has always been hider-only.
    function hcGuessMode() { return hcModeOfRoom(currentRoom); }
    function hcVisibleGuesses(hc) {
      const all = (hc || {}).guesses || {};
      if (hcGuessMode() !== 'individual') return all;
      if (playerId === (hc || {}).hider) return all;
      if (!playerId) return {};
      const own = {};
      Object.keys(all).forEach(k => { const g = all[k]; if (g && g.by === playerId) own[k] = g; });
      return own;
    }

    // 🛡️ host backstop: departures mid-match. A seeker leaving just closes
    // their lane ('left' = done; banked points stay in the classement); the
    // hider leaving voids the current secret and rolls the rotation forward;
    // under 2 active seats the match ends on the current totals (forfeit).
    let hcGuardFor = 0;
    let hcEmptyPoolFor = 0;     // 👀 watched-pool-empty warning latch (once per match)
    function hcAbandonGuard(hc, players) {
      if (!isHost || !hc.gameId || hc.phase === 'matchEnd' || hcGuardFor === hc.gameId || !Array.isArray(hc.order)) return;
      const gameId = hc.gameId;
      const order = hc.order;
      const active = order.filter(pid => players[pid] && players[pid].outInGame !== gameId);
      const left = order.filter(pid => players[pid] && players[pid].outInGame === gameId);
      if (!left.length) return;
      const upd = {};
      let note = '';
      // a seeker who left: close their open lane so the round can end
      if (hc.phase === 'play') {
        left.forEach(pid => {
          const st = (hc.sk || {})[pid];
          if (pid !== hc.hider && st && (st.s || 'on') === 'on') upd['hc/sk/' + pid + '/s'] = 'left';
        });
      }
      if (active.length < 2) {
        upd['hc/phase'] = 'matchEnd';
        upd['hc/winner'] = hcWinnerOf(active, hc.totals || {}, hcModeOfRoom(currentRoom));
        upd['hc/forfeit'] = true;
        upd['hc/nextStarter'] = null;
        note = 'Too many players left — the match ends here.';
      } else {
        // the seat that must act next: the current hider (select/play) or
        // the upcoming hider (roundEnd). If they bailed → roll forward.
        const slot = hc.phase === 'roundEnd' ? (hc.round || 1) : (hc.round || 1) - 1;
        const slotPid = order[slot];
        if (slotPid != null && active.indexOf(slotPid) === -1) {
          if (hc.phase === 'play') upd['hc/rounds/r' + (hc.round || 1)] = hcRoundRecap(hc.round || 1, hc, hc.guesses || {}, hc.sk || {}); // 'select' | 'roundEnd': nothing to recap / recap exists
          let idx = slot + 1;
          while (idx < order.length && active.indexOf(order[idx]) === -1) idx++;
          if (idx >= order.length) {
            upd['hc/phase'] = 'matchEnd';
            upd['hc/winner'] = hcWinnerOf(active, hc.totals || {}, hcModeOfRoom(currentRoom));
            upd['hc/forfeit'] = true;
            upd['hc/nextStarter'] = null;
            note = 'The last hider left — the match ends on the current totals.';
          } else {
            const sk = {};
            active.forEach(pid => { if (pid !== order[idx]) sk[pid] = { a: 0, s: 'on' }; });
            upd['hc/round'] = idx + 1;
            upd['hc/phase'] = 'select';
            upd['hc/hider'] = order[idx];
            upd['hc/secret'] = null;
            upd['hc/queue'] = null;
            upd['hc/sk'] = sk;
            note = 'The hider left — the rotation moves on!';
          }
        } else if (hc.phase === 'play') {
          // every open lane closed by departures? the round is over
          const skNext = Object.assign({}, hc.sk);
          left.forEach(pid => {
            if (pid !== hc.hider && skNext[pid] && (skNext[pid].s || 'on') === 'on') skNext[pid] = Object.assign({}, skNext[pid], { s: 'left' });
          });
          const allDone = active.every(pid => pid === hc.hider || (((skNext[pid] || {}).s || 'on') !== 'on'));
          if (allDone) {
            upd['hc/rounds/r' + (hc.round || 1)] = hcRoundRecap(hc.round || 1, hc, hc.guesses || {}, skNext);
            if ((hc.round || 1) < order.length) {
              upd['hc/phase'] = 'roundEnd';
            } else {
              upd['hc/phase'] = 'matchEnd';
              upd['hc/winner'] = hcWinnerOf(active, hc.totals || {}, hcModeOfRoom(currentRoom));
              upd['hc/nextStarter'] = order.length > 1 ? order[1] : null;
            }
            note = 'Round over — moving on!';
          }
        }
      }
      if (!Object.keys(upd).length) return;
      hcGuardFor = gameId;
      if (note) showNotification(note);
      database.ref('rooms/' + roomCode).update(upd);
    }

    // ----- main render: everything keys off hc.phase + my seat/role ------
    function updateHotcold() {
      const hc = (currentRoom && currentRoom.hc) || {};
      const players = (currentRoom && currentRoom.players) || {};
      const meP = players[playerId] || {};
      if (!hc.gameId || meP.outInGame === hc.gameId) return;
      try { hcWireOnce(); } catch (e) {}
      const phase = hc.phase || 'select';
      const order = hcOrderOf();
      const round = hc.round || 1;
      const iHider = playerId === hc.hider;
      // 👀 watched pool empty? warn the hider once per match (block with a hint)
      if (iHider && hc.phase === 'select' && (((currentRoom.settings) || {}).pool === 'watched') && hcEmptyPoolFor !== hc.gameId && !hcPoolChars().length) {
        hcEmptyPoolFor = hc.gameId;
        showNotification('The Watched pool is empty — widen the AniList status checkboxes or switch the pool to Random (host ⚙️).');
      }
      const mySk = (hc.sk || {})[playerId] || null;
      const myStatus = mySk ? (mySk.s || 'on') : null;
      const myAttempts = (mySk && mySk.a) || 0;
      const totals = hc.totals || {};
      hcAbandonGuard(hc, players);

      // a phase hop / new round / fresh deal wipes local typing leftovers
      const pk = hc.gameId + ':' + phase + ':' + round + ':' + (hc.hider || '');
      if (pk !== hcLastPhaseKey) {
        hcLastPhaseKey = pk;
        ['pick', 'guess'].forEach(k => { hcClearStage(k); hcHideSug(k); const inp = document.getElementById(hcSug[k].inp); if (inp) inp.value = ''; });
        hcQueueSel = null;
      }

      // badges
      const rBadge = document.getElementById('hcRoundBadge');
      if (rBadge) rBadge.innerHTML = ic('target') + ' Round ' + round + '/' + order.length;
      const roleBadge = document.getElementById('hcRoleBadge');
      if (roleBadge) roleBadge.innerHTML = iHider ? (ic('eye') + ' You are the HIDER') : (((currentRoom.players || {})[playerId]) ? (ic('search') + ' You are a SEEKER') : '👀 Spectating');

      // the hider's secret strip (seekers never see it)
      const strip = document.getElementById('hcSecretStrip');
      const showStrip = iHider && !!hc.secret;
      if (strip) strip.style.display = showStrip ? '' : 'none';
      if (showStrip) {
        const si = document.getElementById('hcSecretImg'); if (si) si.src = hc.secret.image || '';
        const sn = document.getElementById('hcSecretName'); if (sn) sn.textContent = hc.secret.name || '---';
        const cc = document.getElementById('hcCountChip'); if (cc) cc.textContent = totals[playerId] || 0;
      }

      // proposals queue (chrono via push keys) + my in-flight proposal
      const queue = hc.queue || {};
      const qKeys = Object.keys(queue).filter(k => queue[k]).sort();
      const myQueueKey = qKeys.find(k => queue[k] && queue[k].by === playerId) || null;

      // action / waiting areas
      const showEl = (id, on) => { const el = document.getElementById(id); if (el) el.style.display = on ? '' : 'none'; };
      const doPick = phase === 'select' && iHider;
      const doGuess = phase === 'play' && !iHider && myStatus === 'on';
      const doInflight = phase === 'play' && !iHider && myStatus === 'on' && !!myQueueKey;
      const doQueue = phase === 'play' && iHider;
      if (doQueue && (!hcQueueSel || !queue[hcQueueSel])) hcQueueSel = qKeys[0] || null;
      if (!doQueue) hcQueueSel = null;
      // 🧹 seeker convenience: when MY lane advances (the hider scored my
      // proposal, or my lane closed), wipe the typing space + staged card —
      // don't resurrect the previous character in the box
      {
        const laneKey = round + '|' + myAttempts + '|' + (myStatus || '');
        if (hcLastLaneKey && hcLastLaneKey !== laneKey && !iHider) {
          const gi = document.getElementById('hcGuessInput');
          if (gi) gi.value = '';
          hcClearStage('guess'); hcHideSug('guess');
        }
        hcLastLaneKey = laneKey;
      }
      const selQ = (doQueue && hcQueueSel) ? queue[hcQueueSel] : null;
      showEl('hcPickArea', doPick);
      showEl('hcGuessArea', doGuess && !doInflight);
      showEl('hcInflightArea', doInflight);
      showEl('hcQueueArea', doQueue);
      showEl('hcAnswerArea', !!selQ);
      if (doInflight) {
        const it = document.getElementById('hcInflightText');
        if (it) it.innerHTML = tPO('hc_wait_score', { n: escapeHtml(hcNameOf(players, hc.hider)) });
      }

      // the hider's queue cards (proposer + character), selected one loads
      // into the scoring box
      const qBox = document.getElementById('hcQueue');
      if (doQueue && qBox) {
        qBox.innerHTML = '';
        if (!qKeys.length) {
          const p = document.createElement('p');
          p.style.cssText = 'text-align:center;color:var(--muted);margin:6px 0 0;';
          p.textContent = window.t ? t('No proposals yet — the seekers are warming up…') : 'No proposals yet — the seekers are warming up…';
          qBox.appendChild(p);
        }
        qKeys.forEach(k => {
          const q = queue[k] || {};
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'hc-qcard' + (k === hcQueueSel ? ' sel' : '');
          b.onclick = () => hcQueueClick(k);
          const img = document.createElement('img');
          img.src = q.image || ''; img.alt = ''; img.loading = 'lazy';
          const info = document.createElement('div');
          info.className = 'hc-qinfo';
          const by = document.createElement('div');
          by.className = 'hc-qby'; by.textContent = hcNameOf(players, q.by);
          const nm = document.createElement('div');
          nm.className = 'hc-qname'; nm.textContent = q.name || '?';
          info.appendChild(by); info.appendChild(nm);
          b.appendChild(img); b.appendChild(info);
          qBox.appendChild(b);
        });
      }
      if (selQ) { // scoring box mirrors the selected proposal
        if (hcQueueSel !== hcAnsKey) { // new selection → recentre the slider
          hcAnsKey = hcQueueSel;
          const sEl = document.getElementById('hcScoreSlider'); if (sEl) sEl.value = 50;
          hcScoreChanged();
        }
        const ai = document.getElementById('hcAnsImg'); if (ai) ai.src = selQ.image || '';
        const an = document.getElementById('hcAnsName'); if (an) an.textContent = selQ.name || '---';
        const al = document.getElementById('hcAnsLabel'); if (al) al.innerHTML = tPO('hc_ans_by', { n: escapeHtml(hcNameOf(players, selQ.by)) });
        const ah = document.getElementById('hcAnswerHint');
        if (ah) ah.innerHTML = tPO('hc_rescore', { s: escapeHtml(String((hc.secret && hc.secret.name) || '?')) });
      }

      // banner (instructions / round recap) + the generic waiting line
      const banner = document.getElementById('hcBanner');
      let bHtml = '';
      let wText = '';
      if (phase === 'select') {
        if (iHider) bHtml = tPO('hc_hide_you');
        else wText = tPO('hc_wait_hide', { n: escapeHtml(hcNameOf(players, hc.hider)) });
      } else if (phase === 'play') {
        if (doGuess) bHtml = tPO('hc_track', { c: myAttempts + 1 });
        else if (myStatus === 'found') wText = tPO('hc_done_found', { c: myAttempts, t: totals[playerId] || 0 });
        else if (myStatus === 'busted') wText = tPO('hc_done_bust', { t: totals[playerId] || 0 });
      } else if (phase === 'roundEnd') {
        const rr = (hc.rounds || {})['r' + round] || {};
        const bits = [];
        if (rr.secretImg) bits.push('<img class="hc-reveal-img" src="' + sakuSafeImg(rr.secretImg) + '" alt="secret" loading="eager">');
        if (rr.secretName) bits.push(tPO('hc_reveal', { s: escapeHtml(String(rr.secretName)) }));
        const fMap = rr.found || {};
        Object.keys(fMap).sort((a, b) => (fMap[a] || 0) - (fMap[b] || 0)).forEach(pid => {
          bits.push(tPO('hc_found', { n: escapeHtml(hcNameOf(players, pid)), c: fMap[pid] }));
        });
        (rr.bust || []).forEach(pid => {
          bits.push('<b>' + escapeHtml(hcNameOf(players, pid)) + '</b> ' + tPO('hc_pts_bust', { c: HC_ATTEMPT_CAP }));
        });
        (rr.leftOut || []).forEach(pid => {
          bits.push('<b>' + escapeHtml(hcNameOf(players, pid)) + '</b> ' + tPO('hc_pts_left'));
        });
        bHtml = bits.join('<br>');
        const nextHider = order[round]; // rotation seat for the next round
        if (nextHider) {
          if (playerId === nextHider) {
            bHtml += '<br><button class="success" style="margin-top:10px;" onclick="hcContinue()">' +
              tPO('hc_start_round', { r: round + 1 }) + '</button>';
          } else {
            bHtml += '<br><small>' + tPO('hc_continue_wait', { n: escapeHtml(hcNameOf(players, nextHider)) }) + '</small>';
          }
        }
      }
      if (banner) { banner.innerHTML = bHtml; banner.style.display = bHtml ? '' : 'none'; }
      const wait = document.getElementById('hcWaitArea');
      const wEl = document.getElementById('hcWaitText');
      if (wait) wait.style.display = wText && phase !== 'matchEnd' ? '' : 'none';
      if (wEl && wText) wEl.innerHTML = wText;

      // guesses log (current round, chronological; 🔀 individual mode → seekers see ONLY their own)
      const guesses = hcVisibleGuesses(hc);
      const mineOnly = hcGuessMode() === 'individual' && playerId !== hc.hider && playerId && hc.phase !== 'select';
      const gKeys = Object.keys(guesses).filter(k => guesses[k] && guesses[k].r === round).sort();
      const log = document.getElementById('hcLog');
      if (log) {
        if (!gKeys.length) {
          log.innerHTML = '<p style="text-align:center;color:var(--muted);">Nothing yet</p>';
        } else {
          log.innerHTML = '';
          gKeys.forEach((k, i) => {
            const g = guesses[k] || {};
            const row = document.createElement('div');
            row.className = 'hc-row';
            const num = document.createElement('span'); num.className = 'hc-gnum'; num.textContent = '#' + (i + 1);
            const img = document.createElement('img'); img.className = 'hc-gimg'; img.src = g.image || ''; img.alt = ''; img.loading = 'lazy';
            const texts = document.createElement('span'); texts.className = 'hc-gtexts';
            const who = document.createElement('span'); who.className = 'hc-gwho'; who.textContent = hcNameOf(players, g.by);
            const nm = document.createElement('span'); nm.className = 'hc-gname'; nm.textContent = g.name || '?';
            texts.appendChild(who); texts.appendChild(nm);
            const sc = document.createElement('span'); sc.className = 'hc-gnum ' + hcHeat(g.score || 0);
            sc.innerHTML = (g.score >= 100 ? ic('check') + ' ' : '') + (g.score != null ? g.score : '?');
            row.appendChild(num); row.appendChild(img); row.appendChild(texts); row.appendChild(sc);
            log.appendChild(row);
          });
        }
      }
      const logTitle = document.getElementById('hcLogTitle');
      if (logTitle) logTitle.innerHTML = ic('note') + ' ' + tPO(mineOnly ? 'hc_log_mine' : 'hc_round_word', { c: gKeys.length });

      // 🏆 CLASSEMENT — Σ of every scored guess (shared: most POINTS first;
      // individual: golf, fewest guesses). Lane chips show who's still hunting.
      // 📊 settings/hcHideRank parks the panel until the match ends.
      const hideRank = !!(((currentRoom || {}).settings || {}).hcHideRank) && hc.phase !== 'matchEnd';
      const sharedPts = hcGuessMode() !== 'individual';
      const rankTitle = document.getElementById('hcRankTitle');
      if (rankTitle) { rankTitle.innerHTML = ic('trophy') + ' ' + (window.t ? t('Ranking') : 'Ranking'); rankTitle.style.display = hideRank ? 'none' : ''; }
      const rank = document.getElementById('hcRank');
      if (rank) rank.style.display = hideRank ? 'none' : '';
      if (rank && !hideRank) {
        const seats = order.filter(pid => players[pid]);
        const dir = sharedPts ? -1 : 1; // shared: biggest points first · individual: golf
        const sorted = seats.slice().sort((a, b) => (((totals[a] || 0) - (totals[b] || 0)) * dir) || String(hcNameOf(players, a)).localeCompare(String(hcNameOf(players, b))));
        rank.innerHTML = '';
        sorted.forEach((pid, i) => {
          const p = players[pid] || {};
          const out = p.outInGame === hc.gameId;
          const st = ((hc.sk || {})[pid] || {}).s;
          const row = document.createElement('div');
          row.className = 'hc-row' + (pid === playerId ? ' hc-me' : '');
          let tag = '';
          if (out) tag = '<span class="hc-done-tag no">(' + (window.t ? t('(left)') : '(left)') + ')</span>';
          else if (pid !== hc.hider && st === 'found') tag = '<span class="hc-done-tag ok">' + ic('check') + '</span>';
          else if (pid !== hc.hider && st === 'busted') tag = '<span class="hc-done-tag no">×</span>';
          row.innerHTML = '<span class="hc-rank">' + (i + 1) + '.</span>' + avatarCircle(p.avatar, 'hc-av') +
            '<span class="hc-gname">' + escapeHtml(hcNameOf(players, pid)) + (pid === playerId ? sakuYouTag() : '') + tag + '</span>' +
            '<span class="hc-gnum">' + (totals[pid] || 0) + '</span>';
          rank.appendChild(row);
        });
      }

      // 🔥 BEST GUESSES of the round — everyone's shots re-sorted by the
      // hider's 0-100 scores (highest first, ties keep the earlier one),
      // name-deduped, top 5 with the proposer named — which proposals
      // actually burned the closest
      const topTitle = document.getElementById('hcTopTitle');
      if (topTitle) topTitle.innerHTML = ic('trophy') + ' ' + (mineOnly ? (window.t ? t('My best guesses') : 'My best guesses') : (window.t ? t('Best guesses') : 'Best guesses'));
      const topWrap = document.getElementById('hcTopWrap');
      const top = document.getElementById('hcTop');
      if (top && topWrap) {
        if (!gKeys.length) { topWrap.style.display = 'none'; top.innerHTML = ''; }
        else {
          const byScore = gKeys.map(k => guesses[k] || {}).filter(g => g.name)
            .sort((a, b) => ((b.score || 0) - (a.score || 0)) || ((a.at || 0) - (b.at || 0)));
          const seenNm = {};
          const unique = [];
          for (let i = 0; i < byScore.length && unique.length < 5; i++) {
            const nk = bgNorm(byScore[i].name || '');
            if (!nk || seenNm[nk]) continue;
            seenNm[nk] = 1; unique.push(byScore[i]);
          }
          top.innerHTML = '';
          unique.forEach((g, i) => {
            const row = document.createElement('div');
            row.className = 'hc-tcard';
            const rk = document.createElement('span'); rk.className = 'hc-rank'; rk.textContent = (i + 1) + '.';
            const img = document.createElement('img'); img.className = 'hc-gimg'; img.src = g.image || ''; img.alt = ''; img.loading = 'lazy';
            const texts = document.createElement('span'); texts.className = 'hc-gtexts';
            const who = document.createElement('span'); who.className = 'hc-gwho'; who.textContent = hcNameOf(players, g.by);
            const nm = document.createElement('span'); nm.className = 'hc-gname'; nm.textContent = g.name || '?';
            texts.appendChild(who); texts.appendChild(nm);
            const sc = document.createElement('span'); sc.className = 'hc-gnum ' + hcHeat(g.score || 0);
            sc.innerHTML = (g.score >= 100 ? ic('check') + ' ' : '') + (g.score != null ? g.score : '?');
            row.appendChild(rk); row.appendChild(img); row.appendChild(texts); row.appendChild(sc);
            top.appendChild(row);
          });
          top.title = tPO(mineOnly ? 'hc_top_mine_tip' : 'hc_top_plural', { c: gKeys.length });
          topWrap.style.display = '';
        }
      }

      // end screen — only on top of the game screen, like the multi games
      const end = document.getElementById('hcEndScreen');
      if (phase !== 'matchEnd') { if (end) end.classList.remove('show'); return; }
      const activeScreen = document.querySelector('.screen.active');
      if (!activeScreen || activeScreen.id !== 'hotcoldScreen') { if (end) end.classList.remove('show'); return; }
      hcRenderEnd(hc, players);
    }

    // ----- end screen: classement on cumulative totals + per-round recap --
    function hcRenderEnd(hc, players) {
      const end = document.getElementById('hcEndScreen');
      if (!end) return;
      const winner = hc.winner; // pid | 'draw'
      if (window.SakuSfx && hc.gameId && hcOrderOf().includes(playerId)) window.SakuSfx.result(winner === playerId, roomCode + ':hotcold:' + hc.gameId);
      if (window.sakuProgressGame && hc.gameId && hcOrderOf().includes(playerId) && players[playerId] && players[playerId].outInGame !== hc.gameId) window.sakuProgressGame('hotcold', hc.gameId, winner === playerId);
      const totals = hc.totals || {};
      const ptsMode = hcGuessMode() !== 'individual'; // 🎯 shared guesses score POINTS
      const title = document.getElementById('hcWinTitle');
      const sub = document.getElementById('hcWinSub');
      if (winner === 'draw') {
        if (title) title.innerHTML = ic('target') + ' ' + 'Draw!';
        if (sub) sub.innerHTML = tPO(ptsMode ? 'hc_draw_pts' : 'hc_draw');
      } else {
        if (title) title.innerHTML = ic('trophy') + ' ' + 'Winner!';
        if (sub) sub.innerHTML = winner === playerId ? tPO(ptsMode ? 'hc_win_you_total_pts' : 'hc_win_you_total', { t: totals[winner] || 0 })
          : tPO(ptsMode ? 'hc_win_total_pts' : 'hc_win_total', { n: escapeHtml(hcNameOf(players, winner)), t: totals[winner] || 0 }) +
            (hc.forfeit ? ' <small>(' + tPO('hc_by_forfeit') + ')</small>' : '');
      }
      const list = document.getElementById('hcEndList');
      if (list) {
        list.innerHTML = '';
        const order = hcOrderOf();
        const dir = ptsMode ? -1 : 1;
        const sorted = order.filter(pid => players[pid]).slice()
          .sort((a, b) => (((totals[a] || 0) - (totals[b] || 0)) * dir) || String(hcNameOf(players, a)).localeCompare(String(hcNameOf(players, b))));
        sorted.forEach((pid, i) => {
          const p = players[pid] || {};
          const out = p.outInGame === hc.gameId;
          const row = document.createElement('div');
          row.className = 'me-row' + (pid === playerId ? ' me' : '');
          const crown = (winner !== 'draw' && pid === winner) ? ic('trophy') + ' ' : '';
          const tag = escapeHtml(hcNameOf(players, pid)) + (pid === playerId ? sakuYouTag() : '') + (out ? ' <small style="color:var(--muted);">(' + tPO('hc_pts_left') + ')</small>' : '');
          row.innerHTML = '<span class="hc-rank">' + (i + 1) + '.</span>' + avatarCircle(p.avatar, 'ava-chat') + '<span>' + crown + tag + '</span><span class="me-pts">' + tPO(ptsMode ? 'hc_pts_word' : 'hc_round_word', { c: totals[pid] || 0 }) + '</span>';
          list.appendChild(row);
        });
      }
      const recap = document.getElementById('hcRoundsRecap');
      if (recap) {
        recap.innerHTML = '';
        const rks = Object.keys(hc.rounds || {}).sort((a, b) => (parseInt(a.slice(1), 10) || 0) - (parseInt(b.slice(1), 10) || 0));
        rks.forEach(rk => {
          const rr = (hc.rounds || {})[rk] || {};
          const num = parseInt(rk.slice(1), 10) || 0;
          const names = (pids) => (pids || []).map(pid => escapeHtml(hcNameOf(players, pid))).join(', ');
          let line = '<div><b>R' + num + '</b> — ';
          if (rr.secretImg) line += '<img class="hc-recap-img" src="' + sakuSafeImg(rr.secretImg) + '" alt=""> ';
          line += rr.secretName ? '<b>' + escapeHtml(rr.secretName) + '</b> ' : '';
          line += rr.hider ? '(' + tPO('hc_hidden_by', { n: escapeHtml(hcNameOf(players, rr.hider)) }) + ')' : '';
          const founds = Object.keys(rr.found || {}).sort((a, b) => ((rr.found[a] || 0) - (rr.found[b] || 0)));
          if (founds.length) line += ' · ✓ ' + names(founds);
          if (rr.bust && rr.bust.length) line += ' · ✗ ' + names(rr.bust);
          if (rr.leftOut && rr.leftOut.length) line += ' · ✗ ' + names(rr.leftOut) + ' (' + tPO('hc_pts_left') + ')';
          recap.innerHTML += line + '</div>';
        });
      }
      // replay counting (same pattern as the multi games)
      const restarts = currentRoom.restarts || {};
      if (restarts[playerId]) end.classList.remove('show'); else end.classList.add('show');
      const eligible = hcPids();
      const clicked = eligible.filter(pid => restarts[pid]).length;
      const statusEl = document.getElementById('hcRestartStatus');
      const btn = document.getElementById('hcRestartBtn');
      if (eligible.length > 0 && clicked >= eligible.length) {
        if (isHost) { if (statusEl) statusEl.textContent = 'Everyone is ready! New game…'; launchHcRematch(); }
        else if (statusEl) statusEl.textContent = 'Waiting for the host…';
      } else if (statusEl) statusEl.textContent = 'Ready for a new game: ' + clicked + '/' + eligible.length;
      if (btn) {
        const spec = eligible.indexOf(playerId) === -1; // 👀 queued visitors never vote to replay
        if (spec) { btn.textContent = '👀 Spectating'; btn.disabled = true; }
        else if (restarts[playerId]) { btn.textContent = 'Waiting…'; btn.disabled = true; }
        else { btn.textContent = 'Play Again'; btn.disabled = false; }
      }
    }

    // 🚪 leave the match (To Lobby button): mid-game you keep your banked
    // points but drop out of the classement race — after the match, the
    // usual "everyone back to the lobby" flow
    async function returnToLobbyFromHotcold() {
      const hc = (currentRoom && currentRoom.hc) || {};
      const meP = ((currentRoom && currentRoom.players) || {})[playerId] || {};
      const inGame = currentRoom && (currentRoom.state === 'playing' || currentRoom.state === 'finished') && hc.gameId && meP.outInGame !== hc.gameId;
      if (!inGame) { document.getElementById('hcEndScreen').classList.remove('show'); showScreen('lobbyScreen'); return; }
      if (hc.phase === 'matchEnd') {
        showInteraction('Return to Lobby?', 'The match is over — everyone goes back to the lobby.', [
          { label: 'Stay here', onclick: () => { closeInteraction(); }, class: 'secondary' },
          { label: 'To Lobby', onclick: async () => { closeInteraction(); try { await returnToLobby(); } catch (e) {} }, class: 'danger' }
        ]);
        return;
      }
      showInteraction('Leave the match?', 'Your banked points stay, but you stop playing — you cannot win the classement anymore.', [
        { label: 'Stay in the match', onclick: () => { closeInteraction(); }, class: 'secondary' },
        { label: 'To Lobby', onclick: async () => {
          closeInteraction();
          try {
            await database.ref('rooms/' + roomCode + '/players/' + playerId).update({ outInGame: hc.gameId, ready: false });
          } catch (e) {}
          document.getElementById('hcEndScreen').classList.remove('show');
          showScreen('lobbyScreen');
        }, class: 'danger' }
      ]);
    }

    async function hostStartGame() {
      if (!isHost || !currentRoom) return;
      // ⏳ The character/cover pools load after first paint (see index.html).
      // Dealing ANY game needs them — wait (seconds at most on a slow phone).
      if (window.sakuDataReady && typeof GENERIC_CHARACTERS === 'undefined') {
        try { showNotification('Loading game data… one second!'); } catch (e) {}
        try { await window.sakuDataReady; } catch (e) {
          showNotification('Game data failed to load — check your connection and hard-refresh (Ctrl+Shift+R).');
          return;
        }
      }
      // ⏳ Fill free seats from the queue BEFORE dealing, so waiting players
      // are part of this game
      await maybePromoteQueue(true);
      // Lancer vaut « prêt » pour l'hôte.
      { const me = currentRoom.players && currentRoom.players[playerId]; if (me && !me.ready && currentRoom.game !== 'codenames') await database.ref('rooms/' + roomCode + '/players/' + playerId + '/ready').set(true); }
      const snap = await database.ref('rooms/' + roomCode).once('value');
      currentRoom = snap.val();
      const allReady = Object.values(currentRoom.players || {}).every(p => p.ready);
      const playerCount = Object.keys(currentRoom.players || {}).length;
      const g = currentRoom.game;
      if (g === 'undercover') {
        if (playerCount < 3 && !sakuIsAdmin()) { showNotification('Undercover needs at least 3 players!'); return; }
        if (!allReady) { showNotification('All players must be ready!'); return; }
        touchActivity();
        await startUndercoverGame();
        return;
      }
      if (g === 'battle' || g === 'race') {
        if (playerCount < 3 && !sakuIsAdmin()) { showNotification((GAME_LABELS[g] || 'This game') + ' needs at least 3 players!'); return; }
        if (!allReady) { showNotification('All players must be ready!'); return; }
        touchActivity();
        await multiDeal(g);
        return;
      }
      if (g === 'codenames') {
        // 🥷🎴 merged special lobby: teams already picked on THIS screen — just deal
        const gate = cnTeamsGate();
        if (!gate.ok && !sakuIsAdmin()) { showNotification(gate.msg || 'Code Names needs at least 4 players in teams (2+ per team)!'); return; }
        touchActivity();
        await cnStartGame();
        return;
      }
      if (g === 'blur') {
        if (playerCount < 1) { showNotification('Need at least 1 player to start!'); return; }
        if (!allReady) { showNotification('All players must be ready!'); return; }
        touchActivity();
        await multiDeal('blur');
        return;
      }
      if (g === 'bingo') {
        if (!allReady) { showNotification('All players must be ready!'); return; }
        touchActivity();
        await multiDeal('bingo');
        return;
      }
      if (g === 'color') {
        if (!allReady) { showNotification('All players must be ready!'); return; }
        const why = coTeamsGate(); if (why) { showNotification(why); return; }
        touchActivity();
        await multiDeal('color');
        return;
      }
      if (g === 'niche') {
        if (!allReady) { showNotification('All players must be ready!'); return; }
        touchActivity();
        await multiDeal('niche');
        return;
      }
      if (g === 'wordbomb') {
        if (!allReady) { showNotification('All players must be ready!'); return; }
        touchActivity();
        await multiDeal('wordbomb');
        return;
      }
      if (g === 'snapshot') {
        if (playerCount < 1) { showNotification('Need at least 1 player to start!'); return; } // 📸 playable SOLO too
        if (!allReady) { showNotification('All players must be ready!'); return; }
        touchActivity();
        await multiDeal('snapshot');
        return;
      }
      if (g === 'hotcold') {
        if (playerCount < 2 && !sakuIsAdmin()) { showNotification('Need 2 players to start!'); return; }
        if (!allReady) { showNotification('All players must be ready!'); return; }
        touchActivity();
        await hotcoldDeal();
        return;
      }
      if (!allReady) { showNotification('All players must be ready!'); return; }
      if (playerCount < 2 && !sakuIsAdmin()) { showNotification('Need 2 players to start!'); return; }
      touchActivity();
      await generateCharacterPool();
    }

    async function generateCharacterPool(extraUpdates = {}) {
      const accountData = currentRoom ? Object.values(currentRoom.accounts || {}) : [];
      const settings = currentRoom ? currentRoom.settings : { characterCount: 24 };
      const totalChars = settings.characterCount || 24;
      const source = (settings && settings.source) || (accountData.length > 0 ? 'favorites' : 'generic');
      const generic = sakuCleanChars((typeof GENERIC_CHARACTERS !== 'undefined' && Array.isArray(GENERIC_CHARACTERS)) ? GENERIC_CHARACTERS : []);

      let allChars = [];
      accountData.forEach(acc => allChars.push(...sakuCleanChars(acc.characters || [])));

      const seenIds = new Set();
      const pickUnique = (list, n) => {
        const pool = shuffleArray(list.filter(c => c && c.id != null && !seenIds.has(c.id)));
        const chosen = pool.slice(0, n);
        chosen.forEach(c => seenIds.add(c.id));
        return chosen;
      };

      let selectedChars = [];
      if (source === 'favorites' && accountData.length > 0) {
        // ⚖️ every synced account shares the board EQUALLY (extra cards on the
        // odd remainder go to the first accounts). Short accounts are topped
        // up from the union of everyone's favorites.
        const n = accountData.length;
        const per = Math.floor(totalChars / n);
        let rem = totalChars - per * n;
        accountData.forEach((acc, i) => selectedChars.push(...pickUnique(shuffleArray(sakuCleanChars((acc && acc.characters) || []).slice()), per + (i < rem ? 1 : 0))));
        if (selectedChars.length < totalChars) selectedChars.push(...pickUnique(shuffleArray(allChars.slice()), totalChars - selectedChars.length));
        selectedChars = shuffleArray(selectedChars);
      } else if (source === 'mix' && accountData.length > 0) {
        // 🔀 generic/favorites split driven by the Mix bar (settings.mixCount,
        // default 50/50); if one side runs short, the other fills in so the
        // board stays full.
        const wantG = Math.max(0, Math.min(totalChars, (settings.mixCount != null ? settings.mixCount : Math.ceil(totalChars / 2))));
        const fromGeneric = pickUnique(generic.slice(), wantG);
        const fromFavs = pickUnique(allChars, totalChars - fromGeneric.length);
        selectedChars = shuffleArray([...fromGeneric, ...fromFavs]);
        if (selectedChars.length < totalChars) {
          selectedChars = shuffleArray([...selectedChars, ...pickUnique(generic.slice(), totalChars - selectedChars.length)]);
        }
      } else if (source === 'watched' && accountData.length > 0) {
        // 👀 Watched: the board comes from characters of anime the synced
        // accounts have seen (same pool as Hot & Cold / Blur Guess)
        selectedChars = pickUnique(watchedPoolChars(currentRoom), totalChars);
      } else {
        // 'generic', or any source with no AniList accounts configured
        if (source === 'watched') showNotification('Watched pool is empty — check the AniList accounts or switch the pool.');
        else if (source !== 'generic') showNotification('No AniList accounts in this room — using the generic pool.');
        selectedChars = pickUnique(generic.slice(), totalChars);
      }

      if (!selectedChars || selectedChars.length < 6) { showNotification('Not enough characters available to start.'); return; }

      await database.ref('rooms/' + roomCode).update({
        state: 'selection',
        progressGameId: Date.now(),
        characters: selectedChars,
        selections: {},
        currentTurn: null,
        ...extraUpdates
      });
    }

    function showCharacterSelection() {
      if (!currentRoom || !currentRoom.characters) { console.error('No characters available'); return; }
      characters = currentRoom.characters; selectedCharacter = null;
      // Restore the classic 2P texts/controls (multiplayer modes customize them)
      document.querySelector('.selection-header h2').textContent = 'Choose Your Secret Character';
      document.querySelector('.selection-header p').textContent = 'Pick a character for your opponent to guess';
      document.getElementById('confirmSelectionBtn').style.display = 'inline-block';
      document.querySelector('.selection-controls').style.display = 'flex';
      showScreen('selectionScreen'); renderCharacterGrid();
      // Clean up previous listener to avoid duplicates
      database.ref('rooms/' + roomCode + '/selections').off('value');
      database.ref('rooms/' + roomCode + '/selections').on('value', (snapshot) => { updateSelectionStatus(snapshot.val()); });
    }

    function renderCharacterGrid() {
      const grid = document.getElementById('characterGrid'); grid.innerHTML = '';
      if (!characters || characters.length === 0) { grid.innerHTML = '<p style="text-align: center; color: var(--muted);">No characters available</p>'; return; }
      characters.forEach(char => {
        const card = document.createElement('div'); card.className = 'selectable-card'; card.setAttribute('data-char-id', char.id);
        card.innerHTML = `<img src="${sakuSafeImg(char.image)}" alt="${sakuSafeName(char.name)}"><div class="info"><div class="char-name">${sakuSafeName(char.name, 'Unknown')}</div>${sakuHomonymSeries(char, characters)}</div>`;
        card.addEventListener('click', () => selectCharacter(char, card));
        grid.appendChild(card);
      });
    }

    function selectCharacter(char, cardElement) {
      // Race mode: only the TARGET picks the mystery character
      if (currentRoom && currentRoom.game === 'race' && currentRoom.state === 'selection') {
        const tp = (currentRoom.rc || {}).targetPid;
        if (tp && tp !== playerId) { showNotification('Only the TARGET picks the mystery character!'); return; }
      }
      document.querySelectorAll('.selectable-card').forEach(c => c.classList.remove('selected'));
      cardElement.classList.add('selected');
      selectedCharacter = char;
      document.getElementById('confirmSelectionBtn').disabled = false;
      document.getElementById('selectionStatus').className = 'selection-status ready';
      document.getElementById('selectionStatus').textContent = `Selected: ${char.name || 'Unknown'} - Click "Confirm Selection" when ready`;
    }

    function randomSelect() {
      if (!characters || characters.length === 0) return;
      const randomChar = characters[Math.floor(Math.random() * characters.length)];
      const cardElement = document.querySelector(`[data-char-id="${randomChar.id}"]`);
      if (cardElement) { selectCharacter(randomChar, cardElement); cardElement.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    }

    async function confirmSelection() {
      if (!selectedCharacter) return;
      await database.ref('rooms/' + roomCode + '/selections/' + playerId).set(selectedCharacter.id);
      touchActivity();
      document.getElementById('selectionStatus').className = 'selection-status waiting';
      document.getElementById('selectionStatus').textContent = 'Waiting for opponent to choose...';
      document.getElementById('confirmSelectionBtn').disabled = true;
      document.querySelectorAll('.selectable-card').forEach(c => { c.style.pointerEvents = 'none'; c.style.opacity = '0.5'; });
    }

    async function updateSelectionStatus(selections) {
      if (!currentRoom) return;
      // Multiplayer rooms handle their own selection flow (3-8 players)
      if (currentRoom.game === 'battle' || currentRoom.game === 'race') return;
      if (!selections) return;
      const players = Object.keys(currentRoom.players || {});
      // Opponent vanished during selection → it can't continue alone, back to the lobby
      if (players.length < 2 && isHost && currentRoom.state === 'selection') {
        showNotification('Your opponent left during selection — back to the lobby.');
        await database.ref('rooms/' + roomCode).update({ state: 'lobby', characters: null, selections: null });
        return;
      }
      const allSelected = players.every(pid => selections[pid]);
      if (allSelected && isHost) { startGameFromSelection(selections); }
    }

    async function startGameFromSelection(selections) {
      const players = Object.keys(currentRoom ? currentRoom.players : {});
      if (players.length < 2) return;
      if (currentRoom && currentRoom.state && currentRoom.state !== 'selection') return; // already started
      // 🛡️ deal-overwrite guard: a trailing duplicate deal can replace the
      // board while picks from the OLD board are in flight. Starting with a
      // secret id that is not on the CURRENT board breaks every client, so
      // drop foreign picks and wait for those players to pick again.
      const boardIds = {}; ((currentRoom && currentRoom.characters) || []).forEach(c => { if (c && c.id != null) boardIds[c.id] = 1; });
      const clean = {};
      players.forEach(pid => { if (selections[pid] != null && boardIds[selections[pid]]) clean[pid] = selections[pid]; });
      const missing = players.filter(pid => clean[pid] == null);
      if (missing.length) {
        // wipe the foreign picks so the affected players can pick again
        const clear = {};
        players.forEach(pid => { if (selections[pid] != null && !boardIds[selections[pid]]) clear[pid] = null; });
        await database.ref('rooms/' + roomCode + '/selections').update(clear);
        return;
      }
      await database.ref('rooms/' + roomCode).update({
        state: 'playing', secrets: clean, currentTurn: players[0],
        eliminations: { [players[0]]: [], [players[1]]: [] },
        questionHistory: [], currentQuestion: null
      });
    }

    async function returnToLobbyFromSelection() {
      showInteraction('Return to Lobby?', 'This will cancel character selection for all players.', [
        { label: 'Cancel', onclick: () => { closeInteraction(); }, class: 'secondary' },
        { label: 'Return', onclick: async () => { closeInteraction(); await database.ref('rooms/' + roomCode).update({ state: 'lobby', characters: null, selections: null }); await database.ref('rooms/' + roomCode + '/players/' + playerId + '/ready').set(false); showScreen('lobbyScreen'); }, class: 'danger' }
      ]);
    }

    async function returnToLobbyFromGame() {
      showInteraction('Return to Lobby?', 'This will end the current game.', [{label:'Cancel', onclick:()=>{closeInteraction();}, class:'secondary'}, {label:'Return', onclick:()=>{ closeInteraction(); returnToLobby(); }, class:'danger'}]);
    }

    function startGame() {
      // ⚠️ Failure policy: NEVER reset the whole room from here. A mismatch
      // here means this client caught a mid-transition snapshot (board
      // replaced mid-deal); the next room event retriggers startGame() while
      // state is still 'playing' and gameScreen is not active. Quietly wait.
      if (!currentRoom || !currentRoom.characters) { console.warn('startGame: waiting for board snapshot'); return; }
      characters = currentRoom.characters;
      if (!characters || characters.length === 0) { console.warn('startGame: empty board snapshot'); return; }
      mySecret = characters.find(c => c.id === (currentRoom.secrets ? currentRoom.secrets[playerId] : null));
      if (!mySecret) { console.warn('startGame: secret not on this board yet — waiting for the next snapshot'); return; }
      myEliminated.clear(); guessMode = false;
      const players = Object.keys(currentRoom.players || {});
      const opponentId = players.find(id => id !== playerId);
      document.getElementById('yourName').textContent = currentRoom.players[playerId].name || 'You';
      document.getElementById('opponentName').textContent = (opponentId && currentRoom.players[opponentId]) ? currentRoom.players[opponentId].name : 'Opponent';
      setAvatarImg('yourAvatar', currentRoom.players[playerId] ? currentRoom.players[playerId].avatar : null);
      setAvatarImg('opponentAvatar', (opponentId && currentRoom.players[opponentId]) ? currentRoom.players[opponentId].avatar : null);
      document.getElementById('myCharacterImg').src = mySecret.image || '';
      document.getElementById('myCharacterName').textContent = mySecret.name || '---';
      // 🔄 fresh game: secret card visible again
      const myCharEl = document.getElementById('myCharacter');
      if (myCharEl) myCharEl.classList.remove('ds-hide');
      showScreen('gameScreen');
      setTimeout(() => { renderBoard(); updateTurnIndicator(); updateQuestionBox(); updateHistory(); }, 100);
    }

    function renderBoard() {
      const board = document.getElementById('gameBoard');
      if (!board) { console.error('Board element not found'); return; }
      board.innerHTML = '';
      if (!characters || characters.length === 0) { board.innerHTML = '<p style="text-align: center; color: var(--muted); padding: 40px;">Error: No characters loaded</p>'; return; }
      myEliminated = new Set(currentRoom ? (currentRoom.eliminations ? (currentRoom.eliminations[playerId] || []) : []) : []);
      characters.forEach(char => {
        const card = document.createElement('div'); card.className = 'card';
        if (myEliminated.has(char.id)) card.classList.add('eliminated');
        if (guessMode) card.classList.add('guessing');
        card.innerHTML = `<img class="card-img" src="${sakuSafeImg(char.image)}" alt="${sakuSafeName(char.name)}" onerror="this.src='data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22100%22 height=%22133%22%3E%3Crect fill=%22%231a1a2e%22 width=%22100%22 height=%22133%22/%3E%3Ctext x=%2250%25%22 y=%2250%25%22 font-family=%22Arial%22 font-size=%2214%22 fill=%22%23888%22 text-anchor=%22middle%22 dy=%22.3em%22%3E?%3C/text%3E%3C/svg%3E'"><div class="card-info"><div class="card-name">${sakuSafeName(char.name, 'Unknown')}</div>${sakuHomonymSeries(char, characters)}</div>`;
        card.addEventListener('click', () => onCardClick(char));
        board.appendChild(card);
      });
      updateRemainingCount();
    }

    async function onCardClick(char) {
      if (!currentRoom || currentRoom.state !== 'playing') return;
      if (guessMode) {
        guessingCharacter = char;
        document.getElementById('guessCharImg').src = char.image || '';
        document.getElementById('guessCharName').textContent = char.name || '---';
        document.getElementById('guessModal').classList.add('show'); return;
      }
      if (myEliminated.has(char.id)) { myEliminated.delete(char.id); } else { myEliminated.add(char.id); }
      await database.ref('rooms/' + roomCode + '/eliminations/' + playerId).set([...myEliminated]);
      renderBoard();
    }

    function updateTurnIndicator() {
      const indicator = document.getElementById('turnIndicator');
      if (!currentRoom) return;
      const isMyTurn = currentRoom.currentTurn === playerId;
      indicator.textContent = isMyTurn ? 'Your Turn' : "Opponent's Turn";
      indicator.className = 'turn-indicator ' + (isMyTurn ? 'your-turn' : 'their-turn');
    }

    function updateRemainingCount() {
      const remaining = (characters ? characters.length : 0) - myEliminated.size;
      document.getElementById('remainingCount').textContent = `(${remaining} remaining)`;
    }

    async function askQuestion() {
      if (!currentRoom || currentRoom.currentTurn !== playerId) { showNotification(t('It\'s not your turn!')); return; }
      // 🕵️ ONE question per turn: never overwrite a question still waiting for an answer
      if (currentRoom.currentQuestion) { showNotification(t('One question per turn — wait for the answer first.')); return; }
      const input = document.getElementById('questionInput');
      const question = input.value.trim();
      if (!question) { showNotification(t('Please enter a question')); return; }
      await database.ref('rooms/' + roomCode).update({
        currentQuestion: { text: question, askedBy: playerId, askerName: currentRoom.players[playerId].name, timestamp: Date.now() }
      });
      touchActivity();
      input.value = '';
    }

    async function answerQuestion(answer) {
      if (!currentRoom || !currentRoom.currentQuestion) return;
      const question = currentRoom.currentQuestion;
      const historyItem = { question: question.text, answer: answer, askedBy: question.askerName, timestamp: Date.now() };
      const history = currentRoom.questionHistory ? [...currentRoom.questionHistory] : [];
      history.push(historyItem);
      // 🔄 ONE question per turn: once answered, the turn passes to the ANSWERER,
      // who gets to ask next. (Before this fix the turn bounced back to the asker,
      // so the same player could chain question after question.)
      await database.ref('rooms/' + roomCode).update({ currentTurn: playerId, currentQuestion: null, questionHistory: history });
      touchActivity();
    }

    function updateQuestionBox() {
      if (!currentRoom) return;
      const isMyTurn = currentRoom.currentTurn === playerId;
      const hasQuestion = currentRoom.currentQuestion;
      document.getElementById('questionFormArea').style.display = (isMyTurn && !hasQuestion) ? 'block' : 'none';
      document.getElementById('currentQuestionArea').style.display = (hasQuestion && !isMyTurn) ? 'block' : 'none';
      if (hasQuestion && !isMyTurn) { document.getElementById('currentQuestionText').textContent = currentRoom.currentQuestion.text; }
    }

    function updateHistory() {
      const list = document.getElementById('historyList');
      const history = (currentRoom && currentRoom.questionHistory) ? currentRoom.questionHistory : [];
      if (history.length === 0) { list.innerHTML = '<p style="text-align: center; color: var(--muted); padding: 20px;">No questions yet</p>'; return; }
      list.innerHTML = '';
      [...history].reverse().forEach(item => {
        const div = document.createElement('div'); div.className = 'history-item';
        div.innerHTML = `<div class="question">Q: ${escapeHtml(String(item.question || ''))}</div><div class="answer ${item.answer ? String(item.answer).toLowerCase() : ''}">${escapeHtml(String(item.answer || ''))}</div><div class="asker">Asked by: ${escapeHtml(String(item.askedBy || ''))}</div>`;
        list.appendChild(div);
      });
      list.scrollTop = 0;
    }


    // 🗒 Q&A log: phone bottom-sheet toggle (desktop keeps its side column)
    function toggleGwHistory() {
      const scr = document.getElementById('gameScreen');
      if (scr) scr.classList.toggle('gw-hist-open');
    }
    // 🗒👥 DR: same bottom-sheet for the battle log
    function toggleBrHistory() {
      const scr = document.getElementById('battleScreen');
      if (scr) scr.classList.toggle('br-hist-open');
    }
    // 🗒⚡ Wanted!: same bottom-sheet for the race log
    function toggleRcHistory() {
      const scr = document.getElementById('raceScreen');
      if (scr) scr.classList.toggle('rc-hist-open');
    }
    // 🗒🕵️‍🔍 Undercover: same bottom-sheet for the word history
    function toggleUcHistory() {
      const scr = document.getElementById('undercoverScreen');
      if (scr) scr.classList.toggle('uc-hist-open');
    }
    // 🗒🎯🔥 Cold Case: ranking + guess log as one bottom-sheet
    function toggleHcHistory() {
      const scr = document.getElementById('hotcoldScreen');
      if (scr) scr.classList.toggle('hc-hist-open');
    }
    function toggleBgHistory() { /* b151: Blur's Rounds history deleted — kept as a no-op for older cached pages */ }
    // 📸 b157: Snapshot!'s Rounds history deleted — kept as a no-op for older cached pages
    function toggleSnHistory() { }

    function startGuessing() {
      if (!currentRoom || currentRoom.currentTurn !== playerId) { showNotification("It's not your turn! You can only guess on your turn."); return; }
      guessMode = true;
      document.getElementById('guessBtn').innerHTML = ic('x') + ' <span class="btn-label">Cancel Guess</span><span class="btn-label-phone">Cancel</span>';
      document.getElementById('guessBtn').onclick = cancelGuessingMode;
      showNotification('Click on a character to make your guess!');
      renderBoard();
    }

    function cancelGuessingMode() {
      guessMode = false;
      document.getElementById('guessBtn').innerHTML = ic('target') + ' <span class="btn-label">Make a Guess</span><span class="btn-label-phone">Guess</span>';
      document.getElementById('guessBtn').onclick = startGuessing;
      renderBoard();
    }

    async function confirmGuess() {
      document.getElementById('guessModal').classList.remove('show');
      if (!currentRoom || !currentRoom.secrets) return;
      touchActivity();
      const opponentId = Object.keys(currentRoom.players || {}).find(id => id !== playerId);
      const opponentSecret = currentRoom.secrets[opponentId];
      const correct = guessingCharacter ? guessingCharacter.id === opponentSecret : false;
      if (correct) {
        await database.ref('rooms/' + roomCode).update({ state: 'finished', winner: playerId });
      } else {
        if (guessingCharacter) { myEliminated.add(guessingCharacter.id); }
        await database.ref('rooms/' + roomCode + '/eliminations/' + playerId).set([...myEliminated]);
        const players = Object.keys(currentRoom.players || {});
        const nextPlayer = players.find(id => id !== playerId);
        await database.ref('rooms/' + roomCode + '/currentTurn').set(nextPlayer);
        if (guessingCharacter) showNotification('Wrong guess! ' + (guessingCharacter ? guessingCharacter.name : '') + ' has been eliminated.');
        if (window.SakuSfx) window.SakuSfx.play('wrong');
      }
      cancelGuessingMode(); guessingCharacter = null;
    }

    function cancelGuess() { document.getElementById('guessModal').classList.remove('show'); guessingCharacter = null; }

    function updateGame() {
      if (!currentRoom || currentRoom.game === 'undercover') return;
      if (currentRoom.state === 'playing') {
        // Opponent left or lost connection → the game ends with your win by default
        const others = Object.keys(currentRoom.players || {}).filter(p => p !== playerId);
        const oppGone = others.length === 0 || !!(currentRoom.players[others[0]] && currentRoom.players[others[0]].dcAt);
        if (oppGone) {
          database.ref('rooms/' + roomCode).update({ state: 'finished', winner: playerId });
          showNotification('Your opponent left the game — you win by default!');
          return;
        }
        renderBoard(); updateTurnIndicator(); updateQuestionBox(); updateHistory();
      }
      if (currentRoom.state === 'finished') {
        // Count the result once per finished game (logged-in players only)
        if (!gameResultCounted && currentRoom.winner) { gameResultCounted = true; if (window.SakuSfx && currentRoom.players && currentRoom.players[playerId]) window.SakuSfx.result(currentRoom.winner === playerId, roomCode + ':classic:' + (currentRoom.progressGameId || currentRoom.createdAt || '')); recordGameResult(currentRoom.winner === playerId); }
        // Ensure characters loaded for winning screen
        if (!characters || characters.length === 0) {
          characters = currentRoom.characters || [];
        }
        const opponentId = Object.keys(currentRoom.players || {}).find(id => id !== playerId);
        const opponentSecret = characters ? characters.find(c => c.id === (currentRoom.secrets ? currentRoom.secrets[opponentId] : null)) : null;
        const winnerSecret = characters ? characters.find(c => c.id === (currentRoom.secrets ? currentRoom.secrets[currentRoom.winner] : null)) : null;
        renderWinningScreen(currentRoom.winner, winnerSecret, opponentSecret);
        // Handle restart state display
        if (currentRoom.restarts) {
          const totalPlayers = Object.keys(currentRoom.players || {}).length;
          const clickedCount = Object.keys(currentRoom.restarts || {}).length;
          const missingCount = totalPlayers - clickedCount;
          const allRestarted = Object.keys(currentRoom.players || {}).every(pid => currentRoom.restarts && currentRoom.restarts[pid]);
          const statusEl = document.getElementById('restartStatus');
          if (allRestarted) {
            // Auto-launch new game when all have clicked restart
            if (isHost) {
              if (statusEl) statusEl.textContent = 'All players ready! Launching new game...';
              launchNewGame();
            } else {
              if (statusEl) statusEl.textContent = 'Waiting for host to launch new game...';
              const restartBtn = document.getElementById('restartBtn');
              if (restartBtn) { restartBtn.textContent = 'Waiting...'; restartBtn.disabled = true; restartBtn.onclick = null; }
            }
          } else if (!currentRoom.restarts[playerId]) {
            if (statusEl) statusEl.textContent = 'Click Restart to begin a new round.';
            const restartBtn = document.getElementById('restartBtn');
            if (restartBtn) { restartBtn.textContent = 'Restart'; restartBtn.disabled = false; restartBtn.onclick = restartGame; }
          } else {
            if (statusEl) statusEl.textContent = 'Waiting for others to restart... ' + missingCount + '/' + totalPlayers;
            const restartBtn = document.getElementById('restartBtn');
            if (restartBtn) { restartBtn.textContent = 'Waiting...'; restartBtn.disabled = true; restartBtn.onclick = null; }
          }
        } else {
          const statusEl = document.getElementById('restartStatus');
          if (statusEl) statusEl.textContent = 'Click Restart to begin a new round.';
          const restartBtn = document.getElementById('restartBtn');
          if (restartBtn) { restartBtn.textContent = 'Restart'; restartBtn.disabled = false; restartBtn.onclick = restartGame; }
        }
      }
    }

    function renderWinningScreen(winnerId, winnerSecret, opponentSecret) {
      const screen = document.getElementById('winningScreen');
      const title = document.getElementById('winTitle');
      const charImg = document.getElementById('winCharImg');
      const charName = document.getElementById('winCharName');
      const playerNameEl = document.getElementById('winPlayerName');

      const isWinner = winnerId === playerId;
      if (isWinner) {
        title.textContent = 'You Win!';
        title.style.color = 'var(--success)';
        charImg.src = (winnerSecret && winnerSecret.image) ? winnerSecret.image : '';
        charName.textContent = (winnerSecret && winnerSecret.name) ? winnerSecret.name : '---';
        playerNameEl.textContent = currentRoom ? (currentRoom.players[playerId] ? currentRoom.players[playerId].name : playerName) : playerName;
      } else {
        title.textContent = 'You Lost';
        title.style.color = 'var(--danger)';
        charImg.src = (winnerSecret && winnerSecret.image) ? winnerSecret.image : '';
        charName.textContent = (winnerSecret && winnerSecret.name) ? winnerSecret.name : '---';
        playerNameEl.textContent = (currentRoom && currentRoom.players[winnerId]) ? currentRoom.players[winnerId].name : 'Opponent';
      }
      const shownPid = isWinner ? playerId : winnerId;
      setAvatarImg('winPlayerAvatar', (currentRoom && currentRoom.players && currentRoom.players[shownPid]) ? currentRoom.players[shownPid].avatar : null);

      // Only show winning screen over game (not over homepage/menu)
      const activeScreen = document.querySelector('.screen.active');
      const screenId = activeScreen ? activeScreen.id : '';
      const allowedScreens = ['gameScreen'];
      if (!allowedScreens.includes(screenId)) {
        screen.classList.remove('show');
        return;
      }

      // Don't re-show winning screen if user already clicked restart
      const userRestarted = currentRoom && currentRoom.restarts && currentRoom.restarts[playerId];
      if (userRestarted) {
        screen.classList.remove('show');
        return;
      }

      // Update the two secret cards
      const cardWinner = document.getElementById('secretCardWinner');
      const cardOpponent = document.getElementById('secretCardOpponent');

      document.getElementById('secretImgWinner').src = (winnerSecret && winnerSecret.image) ? winnerSecret.image : '';
      document.getElementById('secretNameWinner').textContent = (winnerSecret && winnerSecret.name) ? winnerSecret.name : '---';
      document.getElementById('secretLabelWinner').textContent = 'Winner';

      // Determine second card: opponent when winner, self when loser
      const mySecretId = currentRoom && currentRoom.secrets ? currentRoom.secrets[playerId] : null;
      const mySecretChar = characters && mySecretId ? characters.find(c => c.id === mySecretId) : null;
      const secondSecret = isWinner ? opponentSecret : mySecretChar;

      document.getElementById('secretImgOpponent').src = (secondSecret && secondSecret.image) ? secondSecret.image : '';
      document.getElementById('secretNameOpponent').textContent = (secondSecret && secondSecret.name) ? secondSecret.name : '---';
      document.getElementById('secretLabelOpponent').textContent = isWinner ? 'Opponent' : 'You';

      // Highlight winner card
      cardWinner.classList.add('winner-secret');
      cardOpponent.classList.remove('winner-secret');

      screen.classList.add('show');
    }
    
    function restartGame() {
      if (!currentRoom || !roomCode) return;
      document.getElementById('winningScreen').classList.remove('show');
      database.ref('rooms/' + roomCode + '/restarts/' + playerId).set(true);
      touchActivity();
      showNotification('Restart clicked! Waiting for others...');
      document.getElementById('restartBtn').textContent = 'Waiting...';
      document.getElementById('restartBtn').disabled = true;
    }
    
    let newGameLaunching = false;
    async function launchNewGame() {
      // Guard: the room listener can fire multiple times while state is still
      // 'finished' with all restarts set — only launch once. The latch MUST be
      // set BEFORE the first await: every listener event that lands while we
      // wait for the queue promotion otherwise passes the check and re-deals,
      // overwriting the board while players already pick. (Old picks used to
      // start a game against the NEW board → "secret not found" → whole room
      // bounced back to the lobby.)
      if (newGameLaunching) return;
      newGameLaunching = true;
      try {
        await maybePromoteQueue(true); // ⏳ queued players take free seats before the new deal
        if (Object.keys((currentRoom && currentRoom.players) || {}).length < 2) {
          showNotification('Not enough players left — back to the lobby.');
          await returnToLobby();
          return;
        }
        document.getElementById('winningScreen').classList.remove('show');
        // Skip the lobby: deal a brand new character pool with the SAME rules
        // (accounts, characterCount and the Mix split are kept in the room) and
        // send everyone straight to the character selection screen. Leftover
        // game data is cleared in the same atomic write to avoid UI flicker.
        await generateCharacterPool({
          secrets: null,
          eliminations: null,
          winner: null,
          currentQuestion: null,
          questionHistory: null,
          restarts: null,
          gameChat: null
        });
      } finally {
        newGameLaunching = false;
      }
      document.getElementById('restartBtn').textContent = 'Restart';
      document.getElementById('restartBtn').disabled = false;
      showNotification('New game launched! Pick your character!');
    }
    
    function returnToLobbyFromWin() {
      returnToLobby();
    }

    async function returnToLobby() {
      document.getElementById('winningScreen').classList.remove('show');
      document.getElementById('ucEndScreen').classList.remove('show');
      document.getElementById('hcEndScreen').classList.remove('show');
      await database.ref('rooms/' + roomCode).update({
        state: 'lobby', characters: null, secrets: null, selections: null, currentTurn: null,
        eliminations: null, winner: null, currentQuestion: null, questionHistory: null, gameChat: null, restarts: null, uc: null, br: null, rc: null, bg: null, hc: null
      });
      await database.ref('rooms/' + roomCode + '/players/' + playerId + '/ready').set(false);
      if (currentRoom && currentRoom.players) {
        Object.keys(currentRoom.players).forEach(async (pid) => {
          await database.ref('rooms/' + roomCode + '/players/' + pid + '/ready').set(false);
        });
      }
      
      showScreen('lobbyScreen'); updateLobby();
    }

    // ============================================================
    // ===== UNDERCOVER MODE (3-8 players) ========================
    // ============================================================
    // Words & roles live in rooms/{code}/uc — the HOST's browser acts as
    // the game master (hostUndercoverWatchdog) and moves the game forward
    // when everyone has acted. If the host leaves, ensureHostPresent()
    // promotes another player who then takes over the watchdog.
    const UC_MAX_ROUNDS = 10; // the impostor wins by surviving this many rounds

    function ucAlivePids(room) {
      const r = room || currentRoom;
      const players = r ? (r.players || {}) : {};
      const out = (r && r.uc && r.uc.out) || {};
      // players with a disconnect marker (dcAt) are skipped — the game goes on without them
      return Object.keys(players).filter(pid => !out[pid] && !(players[pid] && players[pid].dcAt));
    }

    // Is the game still PLAYABLE after players left? Only stop when it truly can't go on:
    //  - no impostor left (they all left)    → civilians win
    //  - no civilian left (nobody to vote)   → remaining impostor wins
    // Anything else (even 1 civilian vs 1 impostor) CONTINUES.
    function ucLeaveEndCheck() {
      const uc = (currentRoom && currentRoom.uc) || {};
      const roles = uc.roles || {};
      let civ = 0, uw = 0, mw = 0;
      ucAlivePids().forEach(pid => {
        const r = roles[pid] || 'civilian';
        if (r === 'civilian') civ++; else if (r === 'undercover') uw++; else mw++;
      });
      if (uw === 0 && mw === 0) return 'civilian';
      if (civ === 0) return uw > 0 ? 'undercover' : 'mrwhite';
      return null;
    }

    // Turn-by-turn clue order: the speaking order is fixed when words are dealt
    // (uc.order) and every round the alive players speak in that order.
    // Classic rule enforced: 🃏 Mr. White NEVER speaks first.
    function ucCurrentSpeaker(uc, alive) {
      const base = Array.isArray(uc.order) ? uc.order : Object.values(uc.order || {});
      const order = base.filter(p => alive.indexOf(p) !== -1);
      alive.forEach(p => { if (order.indexOf(p) === -1) order.push(p); }); // safety net
      if (order.length === 0) return null;
      const mw = Object.keys(uc.roles || {}).find(p => uc.roles[p] === 'mrwhite');
      if (order.length > 1 && mw && order[0] === mw) order.push(order.shift());
      const idx = Math.min(uc.turnIdx || 0, order.length - 1);
      return order[idx] || null;
    }

    // Winner check over the current player list:
    //  - civilians win once all impostors (Undercover AND Mr. White) are out
    //  - down to 2 alive: Undercover wins if still alive, otherwise Mr. White
    function ucWinnerCheck(outOverride) {
      const uc = (currentRoom && currentRoom.uc) || {};
      const players = (currentRoom && currentRoom.players) || {};
      const out = outOverride || uc.out || {};
      const roles = uc.roles || {};
      const alive = Object.keys(players).filter(pid => !out[pid]);
      const uwAlive = alive.some(pid => roles[pid] === 'undercover');
      const mwAlive = alive.some(pid => roles[pid] === 'mrwhite');
      const civAlive = alive.some(pid => roles[pid] === 'civilian');
      if (!uwAlive && !mwAlive) return 'civilians';
      if (!civAlive) return uwAlive ? 'undercover' : 'mrwhite';
      if (alive.length <= 2) return uwAlive ? 'undercover' : 'mrwhite';
      return null;
    }

    // Accepts built-in array form ["A","B","c"] and custom object form
    // {a, b, type, imgA?, imgB?} — returns a normalized pair or null.
    function normalizePair(entry) {
      const imgs = (typeof UNDERCOVER_IMAGES !== 'undefined') ? UNDERCOVER_IMAGES : {};
      // Type-aware image lookup: "naruto|s" = the ANIME cover when the pair is
      // about series, plain "naruto" = the character (they can share a name!)
      const imgFor = (word, type) => (imgs[String(word).toLowerCase() + '|' + type] || imgs[String(word).toLowerCase()] || null);
      if (Array.isArray(entry)) {
        if (!entry[0] || !entry[1]) return null;
        const t = entry[2] === 's' ? 's' : 'c';
        return { a: String(entry[0]), b: String(entry[1]), type: t, imgA: imgFor(entry[0], t), imgB: imgFor(entry[1], t) };
      }
      if (entry && entry.a && entry.b) {
        const t = entry.type === 's' ? 's' : 'c';
        return { a: String(entry.a), b: String(entry.b), type: t, imgA: entry.imgA || imgFor(entry.a, t), imgB: entry.imgB || imgFor(entry.b, t) };
      }
      return null;
    }

    // Built-in pairs (undercover.js) + your custom pairs (Firebase), deduped.
    async function getAllUndercoverPairs() {
      const builtIn = (typeof UNDERCOVER_PAIRS !== 'undefined' ? UNDERCOVER_PAIRS : []).map(normalizePair).filter(Boolean);
      let custom = [];
      try {
        const snap = await database.ref('undercoverPairs').once('value');
        const data = snap.val() || {};
        custom = Object.values(data).map(normalizePair).filter(Boolean);
      } catch (e) { console.error('Could not load custom pairs:', e); }
      const seen = new Set();
      const all = [];
      // Custom pairs first: if one of your pairs has the same two words as a
      // built-in, YOUR version wins (lets you upgrade a built-in via the manager)
      custom.concat(builtIn).forEach(p => {
        const key = [p.a.toLowerCase(), p.b.toLowerCase()].sort().join('|');
        if (!seen.has(key)) { seen.add(key); all.push(p); }
      });
      return all;
    }

    // Deals words & roles, then flips the room to 'playing' (all clients react)
    async function startUndercoverGame() {
      if (!currentRoom) return;
      const pids = Object.keys(currentRoom.players || {});
      if (pids.length < 3 && !sakuIsAdmin()) { showNotification('Undercover needs at least 3 players!'); return; }
      const useMw = !!(currentRoom.settings && currentRoom.settings.mrWhite);
      if (useMw && pids.length < 4 && !sakuIsAdmin()) { showNotification('Mr. White needs at least 4 players — disable it in the settings or wait for more players.'); return; }
      const pairs = await getAllUndercoverPairs();
      const pair = pairs.length ? pairs[Math.floor(Math.random() * pairs.length)] : { a: 'Naruto', b: 'Sasuke', type: 'c', imgA: null, imgB: null };
      const flip = Math.random() < 0.5;
      const roles = {};
      const shuffled = shuffleArray(pids);
      shuffled.forEach(pid => { roles[pid] = 'civilian'; });
      // 🕵️ how many UNDERCOVERS? settings.ucCount (1 default — 2+ recommended
      // with 7+ players). Always leave ≥1 civilian + the Mr. White seat.
      const ucMaxCount = Math.max(1, pids.length - (useMw ? 2 : 2));
      const ucCount = Math.min(ucMaxCount, Math.max(1, parseInt((currentRoom.settings && currentRoom.settings.ucCount) || 1, 10) || 1));
      for (let i = 0; i < ucCount; i++) roles[shuffled[i]] = 'undercover';
      // 🎭 Mr. White: a DISTINCT civilian seat — picked at random from the
      // non-undercover players (old code used shuffled[1]: he ALWAYS played 2nd
      // and got sniffed out instantly!)
      let mwPid = null;
      if (useMw) {
        const civOnly = shuffled.slice(ucCount);
        if (civOnly.length) mwPid = civOnly[Math.floor(Math.random() * civOnly.length)];
        if (mwPid) roles[mwPid] = 'mrwhite';
      }
      // Turn-by-turn speaking order: fully random shuffle; Mr. White only avoids
      // the FIRST slot — and lands at a RANDOM other one (nope, not always 2nd).
      const order = shuffleArray(pids);
      if (mwPid && order[0] === mwPid && order.length > 1) {
        order.shift();
        order.splice(1 + Math.floor(Math.random() * (order.length - 1)), 0, mwPid);
      }
      const gameId = (currentRoom.uc && currentRoom.uc.gameId) ? currentRoom.uc.gameId + 1 : 1;
      ucActionKey = '';
      await database.ref('rooms/' + roomCode).update({
        state: 'playing',
        winner: null,
        restarts: null,
        gameChat: null,
        uc: {
          gameId: gameId,
          round: 1,
          phase: 'clues',
          word: flip ? pair.b : pair.a,        // civilians' word
          uwWord: flip ? pair.a : pair.b,      // undercover's word
          wordType: pair.type === 's' ? 'anime series' : 'anime characters',
          wordImg: (flip ? pair.imgB : pair.imgA) || null,
          uwWordImg: (flip ? pair.imgA : pair.imgB) || null,
          roles: roles,
          out: null, clues: null, votes: null,
          order: order, turnIdx: 0, clueLog: null,
          lastEvent: null, mwGuess: null,
          winner: null, winnerPids: null
        }
      });
      touchActivity();
      showNotification('Words dealt! Check your secret word…');
    }

    // HOST-ONLY: advances the game when everyone has acted.
    async function hostUndercoverWatchdog() {
      if (ucWatchBusy || abortingEmptyGame) return;
      const uc = (currentRoom && currentRoom.uc) || null;
      if (!uc || currentRoom.state !== 'playing') return;
      const alive = ucAlivePids();
      if (alive.length === 0) return;
      ucWatchBusy = true;
      try {
        // Leaves/disconnects: END the game only if it truly cannot continue…
        if (uc.phase !== 'mrwhite' && uc.phase !== 'reveal') {
          const endNow = ucLeaveEndCheck();
          if (endNow) { await finishUndercover(endNow, { kind: 'leave' }); return; }
          // …Mr. White gone but the Undercover still hides? He is quietly out — game goes on!
          const mwGone = Object.keys(uc.roles || {}).find(pid => uc.roles[pid] === 'mrwhite' && !(currentRoom.players || {})[pid]);
          if (mwGone && !(uc.out || {})[mwGone]) {
            const upd = {}; upd['uc/out/' + mwGone] = true; upd['uc/lastEvent'] = { kind: 'mwleave' };
            await database.ref('rooms/' + roomCode).update(upd);
            touchActivity(); return; // next watchdog pulse evaluates the new situation
          }
        }
        if (uc.phase === 'clues') {
          const clues = uc.clues || {};
          if (alive.every(pid => clues[pid])) {
            await database.ref('rooms/' + roomCode).update({ 'uc/phase': 'voting', 'uc/votes': null, 'uc/turnIdx': 0 });
            touchActivity();
          } else {
            // Turn-by-turn: once the current speaker has said their word, pass the mic
            const speaker = ucCurrentSpeaker(uc, alive);
            if (speaker && clues[speaker]) {
              await database.ref('rooms/' + roomCode + '/uc/turnIdx').set((uc.turnIdx || 0) + 1);
              touchActivity();
            }
          }
        } else if (uc.phase === 'voting') {
          const votes = uc.votes || {};
          if (alive.every(pid => votes[pid])) await resolveUndercoverVote();
        } else if (uc.phase === 'mrwhite') {
          if (uc.mwGuess && ucsafe(uc.mwGuess.text)) { await resolveMrWhiteGuess(); }
          else {
            // Mr. White disconnected before guessing → skip his guess
            const mwPid = Object.keys(uc.roles || {}).find(pid => uc.roles[pid] === 'mrwhite');
            const playersNow = currentRoom.players || {};
            if (mwPid && !playersNow[mwPid]) {
              const win = ucWinnerCheck();
              if (win) await finishUndercover(win, { kind: 'leave' });
              else {
                await database.ref('rooms/' + roomCode).update({ 'uc/phase': 'reveal', 'uc/votes': null, 'uc/mwGuess': null, 'uc/lastEvent': { kind: 'leave' } });
                touchActivity(); scheduleNextRound();
              }
            }
          }
        } else if (uc.phase === 'reveal') {
          scheduleNextRound(); // keeps going even if a new host took over
        }
      } finally { ucWatchBusy = false; }
    }
    function ucsafe(v) { return !!(v && String(v).trim()); }

    async function resolveUndercoverVote() {
      const uc = currentRoom.uc;
      const players = currentRoom.players || {};
      const votes = Object.values(uc.votes || {});
      const tally = {};
      votes.forEach(v => { tally[v] = (tally[v] || 0) + 1; });
      let maxCount = 0;
      Object.keys(tally).forEach(pid => { if (tally[pid] > maxCount) maxCount = tally[pid]; });
      const top = Object.keys(tally).filter(pid => tally[pid] === maxCount && maxCount > 0);
      if (top.length !== 1) { // tie (or nobody voted) → nobody eliminated
        await database.ref('rooms/' + roomCode).update({ 'uc/phase': 'reveal', 'uc/votes': null, 'uc/lastEvent': { kind: 'vote', tie: true } });
        touchActivity(); scheduleNextRound(); return;
      }
      const target = top[0];
      const role = (uc.roles || {})[target] || 'civilian';
      const tname = players[target] ? (players[target].name || 'A player') : 'A player';
      const updates = {};
      updates['uc/out/' + target] = true;
      updates['uc/votes'] = null;
      updates['uc/lastEvent'] = { kind: 'vote', pid: target, name: tname, role: role, tie: false };
      if (role === 'mrwhite') {
        updates['uc/phase'] = 'mrwhite'; // Mr. White gets one last shot at guessing the word
      } else {
        const newOut = Object.assign({}, uc.out || {}, { [target]: true });
        const win = ucWinnerCheck(newOut);
        if (win) {
          await database.ref('rooms/' + roomCode).update(updates);
          touchActivity();
          await finishUndercover(win, updates['uc/lastEvent']);
          return;
        }
        updates['uc/phase'] = 'reveal';
      }
      await database.ref('rooms/' + roomCode).update(updates);
      touchActivity();
      if (updates['uc/phase'] === 'reveal') scheduleNextRound();
    }

    // ===== Mr. White last-chance guess: autocomplete + forgiving match =====
    let mwSugHits = [], mwSugIndex = -1;
    function ucNorm(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
    let mwCustomWords = null; // custom pairs from Firebase, loaded once (async)
    function warmMwPool() {
      if (mwCustomWords !== null) return;
      mwCustomWords = [];
      getAllUndercoverPairs().then(all => {
        mwCustomWords = [];
        all.forEach(p => { if (p.a) mwCustomWords.push(p.a); if (p.b) mwCustomWords.push(p.b); });
      }).catch(function () {});
    }
    function ucMwWordPool() { // every word the game can deal (built-in + custom + current round)
      const pool = new Set();
      (typeof UNDERCOVER_PAIRS !== 'undefined' ? UNDERCOVER_PAIRS : []).forEach(p => { if (p[0]) pool.add(p[0]); if (p[1]) pool.add(p[1]); });
      (mwCustomWords || []).forEach(w => pool.add(w));
      const uc = (currentRoom && currentRoom.uc) || {};
      if (uc.word) pool.add(uc.word);
      return [...pool].sort();
    }
    function hideMwSuggest() { const b = document.getElementById('ucMwSuggest'); if (b) { b.classList.remove('show'); b.innerHTML = ''; } mwSugHits = []; mwSugIndex = -1; }
    function ucMwSuggest() {
      warmMwPool(); // fire-and-forget: next keystrokes will also see custom pairs
      const inp = document.getElementById('ucMwInput');
      const box = document.getElementById('ucMwSuggest');
      if (!inp || !box) return;
      const q = ucNorm(inp.value);
      if (q.length < 2) { hideMwSuggest(); return; }
      const hits = ucMwWordPool().filter(w => {
        const n = ucNorm(w);
        return n.indexOf(q) >= 0 || n.split(' ').some(t => t.indexOf(q) === 0);
      }).slice(0, 8);
      if (!hits.length) { hideMwSuggest(); return; }
      mwSugHits = hits; mwSugIndex = -1;
      box.innerHTML = hits.map((w, i) => '<div class="bg-sug-row" onmousedown="ucMwPick(' + i + ');event.preventDefault()"><span class="bg-sug-name">' + escapeHtml(w) + '</span></div>').join('');
      box.classList.add('show');
    }
    function ucMwPick(i) {
      const inp = document.getElementById('ucMwInput');
      if (!inp || !mwSugHits[i]) return;
      inp.value = mwSugHits[i]; hideMwSuggest(); inp.focus();
    }
    function ucMwKey(e) {
      const box = document.getElementById('ucMwSuggest');
      if (e.key === 'Enter') { e.preventDefault(); hideMwSuggest(); submitMrWhiteGuess(); return; }
      if (!box || !box.classList.contains('show') || !mwSugHits.length) { if (e.key === 'Escape') hideMwSuggest(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        mwSugIndex = e.key === 'ArrowDown' ? (mwSugIndex + 1) % mwSugHits.length : (mwSugIndex - 1 + mwSugHits.length) % mwSugHits.length;
        box.querySelectorAll('.bg-sug-row').forEach((r, i) => r.classList.toggle('sel', i === mwSugIndex));
        const inp = document.getElementById('ucMwInput'); if (inp) inp.value = mwSugHits[mwSugIndex];
      } else if (e.key === 'Escape') hideMwSuggest();
    }
    // Forgiving match: exact, token reorder ("Itadori Yuji"), partial name ("Yuji"),
    // or a 4+ letter token with a small typo ("Mikassa").
    function ucWordsMatch(guess, secret) {
      const g = ucNorm(guess), n = ucNorm(secret);
      if (!g || !n) return false;
      if (g === n) return true;
      const gT = g.split(' '), nT = n.split(' ');
      if ([...gT].sort().join(' ') === [...nT].sort().join(' ')) return true;
      if (gT.length <= nT.length && gT.every(w => nT.some(t => w === t || (w.length >= 4 && t.length >= 4 && bgWordClose(w, t))))) return true;
      if ((g.length >= 4 && n.indexOf(g) >= 0) || (n.length >= 4 && g.indexOf(n) >= 0)) return true;
      return false;
    }

    async function resolveMrWhiteGuess() {
      const uc = currentRoom.uc;
      const players = currentRoom.players || {};
      const guessText = (uc.mwGuess && uc.mwGuess.text) ? String(uc.mwGuess.text) : '';
      const mwPid = Object.keys(uc.roles || {}).find(pid => uc.roles[pid] === 'mrwhite') || null;
      const mwName = (mwPid && players[mwPid]) ? players[mwPid].name : 'Mr. White';
      const correct = guessText.length > 0 && ucWordsMatch(guessText, uc.word);
      const ev = correct
        ? { kind: 'mwguess', name: mwName, guess: guessText, correct: true, word: uc.word }
        : { kind: 'mwguess', name: mwName, guess: guessText, correct: false };
      if (correct) { await finishUndercover('mrwhite', ev); return; }
      const win = ucWinnerCheck(); // MW is already out; maybe the Undercover is still hiding
      if (win) { await finishUndercover(win, ev); return; }
      await database.ref('rooms/' + roomCode).update({ 'uc/phase': 'reveal', 'uc/votes': null, 'uc/mwGuess': null, 'uc/lastEvent': ev });
      touchActivity(); scheduleNextRound();
    }

    async function finishUndercover(winnerKey, lastEvent) {
      const uc = (currentRoom && currentRoom.uc) || {};
      const players = (currentRoom && currentRoom.players) || {};
      const pids = Object.keys(players);
      const roles = uc.roles || {};
      let winnerPids = [];
      if (winnerKey === 'civilians') winnerPids = pids.filter(p => roles[p] === 'civilian');
      else if (winnerKey === 'undercover') winnerPids = pids.filter(p => roles[p] === 'undercover');
      else winnerPids = pids.filter(p => roles[p] === 'mrwhite');
      await database.ref('rooms/' + roomCode).update({
        state: 'finished',
        'uc/phase': 'over',
        'uc/winner': winnerKey,
        'uc/winnerPids': winnerPids,
        'uc/lastEvent': lastEvent || null,
        'uc/votes': null,
        'uc/mwGuess': null
      });
      touchActivity();
    }

    // Host-side 4.5s pause on the result banner, then deals the next round
    function scheduleNextRound() {
      const uc = (currentRoom && currentRoom.uc) || null;
      if (!uc || uc.phase !== 'reveal') return;
      const code = roomCode, gid = uc.gameId, rd = uc.round || 1;
      setTimeout(async () => {
        if (!roomCode || roomCode !== code || !isHost || !currentRoom || !currentRoom.uc) return;
        if (currentRoom.state !== 'playing') return;
        if (currentRoom.uc.gameId !== gid || (currentRoom.uc.round || 1) !== rd || currentRoom.uc.phase !== 'reveal') return;
        if (rd >= UC_MAX_ROUNDS) { await finishUndercover('undercover', { kind: 'limit' }); return; }
        await database.ref('rooms/' + code).update({
          'uc/round': rd + 1, 'uc/phase': 'clues', 'uc/clues': null, 'uc/votes': null, 'uc/lastEvent': null, 'uc/mwGuess': null, 'uc/turnIdx': 0
        });
        touchActivity();
      }, 4500);
    }

    // ===== PLAYER ACTIONS =====
    async function submitUndercoverClue() {
      if (!currentRoom || !currentRoom.uc || currentRoom.state !== 'playing') return;
      const uc = currentRoom.uc;
      if (uc.phase !== 'clues' || (uc.out || {})[playerId]) return;
      if (!(uc.roles || {})[playerId]) return; // 👀 spectators never send clues
      if (uc.clues && uc.clues[playerId]) return;
      // Turn-by-turn rule: you can only describe your word on your turn
      if (uc.order) {
        const sp = ucCurrentSpeaker(uc, ucAlivePids());
        if (sp && sp !== playerId) { showNotification('Not your turn yet — wait for the others!'); return; }
      }
      const input = document.getElementById('ucClueInput');
      if (!input) return;
      const text = input.value.trim();
      if (!text) { showNotification('Write a short clue first!'); return; }
      // Classic rule: you can't say your own word
      const myWord = ((uc.roles || {})[playerId] === 'undercover') ? uc.uwWord : uc.word;
      if (myWord) {
        const esc = String(myWord).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const re = new RegExp('\\b' + esc + '\\b', 'i');
        if (re.test(text)) { showNotification('You cannot say your word! Describe it instead.'); return; }
      }
      input.disabled = true;
      await database.ref('rooms/' + roomCode + '/uc/clues/' + playerId).set(text);
      // …also archived in the round history so everyone can re-read older clues
      try { await database.ref('rooms/' + roomCode + '/uc/clueLog/r' + (uc.round || 1) + '/' + playerId).set(text); } catch (e) {}
      touchActivity();
    }

    async function voteUndercover(suspectPid) {
      if (!currentRoom || !currentRoom.uc || currentRoom.state !== 'playing') return;
      const uc = currentRoom.uc;
      if (uc.phase !== 'voting') return;
      if (!(uc.roles || {})[playerId]) return; // 👀 spectators never vote
      if ((uc.out || {})[playerId]) return;
      if (uc.votes && uc.votes[playerId]) return;
      await database.ref('rooms/' + roomCode + '/uc/votes/' + playerId).set(suspectPid);
      touchActivity();
    }

    async function submitMrWhiteGuess() {
      const uc = (currentRoom && currentRoom.uc) || null;
      if (!uc || uc.phase !== 'mrwhite') return;
      const input = document.getElementById('ucMwInput');
      if (!input) return;
      const text = input.value.trim();
      if (!text) { showNotification('Type your guess first!'); return; }
      input.disabled = true;
      await database.ref('rooms/' + roomCode + '/uc/mwGuess').set({ by: playerId, text: text });
      touchActivity();
    }

    // ===== HOST: deal a NEW pair of words mid-game (same roles, round restarts) =====
    function hostRerollUndercoverWords() {
      if (!isHost || !currentRoom || currentRoom.game !== 'undercover' || !currentRoom.uc) return;
      const uc = currentRoom.uc;
      if (currentRoom.state !== 'playing' || ['clues', 'voting', 'reveal'].indexOf(uc.phase) === -1) {
        showNotification('Words can only be changed during description/vote phases.'); return;
      }
      showInteraction(ic('dice') + ' Shuffle words & roles?', 'Deals NEW words AND new roles (a new Undercover is picked among the still-playing players). The round restarts.', [
        { label: 'Cancel', onclick: () => {}, class: 'secondary' },
        { label: ic('dice') + ' Shuffle it!', class: 'warning', onclick: () => doUcWordReroll() }
      ]);
    }

    // HOST-ONLY: ⏭ skip — during clues it jumps straight to the vote, during
    // the vote it tallies the votes already cast (abstainers just don't count;
    // a tie or empty ballot eliminates nobody, same as a normal tied vote).
    async function hostSkipUndercover() {
      if (!isHost || !currentRoom || currentRoom.game !== 'undercover' || currentRoom.state !== 'playing') return;
      const uc = currentRoom.uc || {};
      if (uc.phase === 'clues') {
        await database.ref('rooms/' + roomCode).update({ 'uc/phase': 'voting', 'uc/votes': null, 'uc/turnIdx': 0 });
        touchActivity(); showNotification('⏭️ Skipped to the vote!');
      } else if (uc.phase === 'voting') {
        showNotification('⏭️ Vote skipped — tallying now!');
        await resolveUndercoverVote();
        touchActivity();
      }
    }

    async function doUcWordReroll() {
      const uc = (currentRoom && currentRoom.uc) || {};
      const pairs = await getAllUndercoverPairs();
      if (!pairs.length) { showNotification('No word pairs available!'); return; }
      let pair = pairs[Math.floor(Math.random() * pairs.length)];
      // avoid re-dealing the exact same pair when possible
      for (let i = 0; i < 6 && pair && (pair.a === uc.word || pair.b === uc.word || pair.a === uc.uwWord || pair.b === uc.uwWord); i++) {
        pair = pairs[Math.floor(Math.random() * pairs.length)];
      }
      const flip = Math.random() < 0.5;
      const updates = {
        'uc/word': flip ? pair.b : pair.a,
        'uc/uwWord': flip ? pair.a : pair.b,
        'uc/wordType': pair.type === 's' ? 'anime series' : 'anime characters',
        'uc/wordImg': (flip ? pair.imgB : pair.imgA) || null,
        'uc/uwWordImg': (flip ? pair.imgA : pair.imgB) || null,
        'uc/phase': 'clues',
        'uc/clues': null,
        'uc/votes': null,
        'uc/turnIdx': 0,
        'uc/lastEvent': { kind: 'reroll' }
      };
      updates['uc/clueLog/r' + (uc.round || 1)] = null; // fresh history slice for the restarted round
      // Roles are shuffled too: a NEW Undercover (and Mr. White if enabled)
      // is picked among the players still alive; eliminated players stay out.
      const playersNow = currentRoom.players || {};
      const oldRoles = uc.roles || {};
      const hadMw = Object.keys(oldRoles).some(pid => oldRoles[pid] === 'mrwhite');
      const aliveNow = shuffleArray(ucAlivePids());
      const newRoles = {};
      Object.keys(playersNow).forEach(pid => { newRoles[pid] = oldRoles[pid] || 'civilian'; });
      aliveNow.forEach(pid => { newRoles[pid] = 'civilian'; });
      if (aliveNow.length >= 1) newRoles[aliveNow[0]] = 'undercover';
      if (hadMw && aliveNow.length >= 3) newRoles[aliveNow[1]] = 'mrwhite';
      updates['uc/roles'] = newRoles;
      try { await database.ref('rooms/' + roomCode).update(updates); } catch (e) { showNotification('Error: ' + e.message); }
      touchActivity();
    }

    function toggleUcWord() {
      ucWordHidden = !ucWordHidden;
      const wordEl = document.getElementById('ucMyWord');
      if (ucWordHidden) wordEl.classList.add('blurred'); else wordEl.classList.remove('blurred');
      const imgEl = document.getElementById('ucMyWordImg');
      if (imgEl && imgEl.style.display !== 'none') {
        if (ucWordHidden) imgEl.classList.add('blurred'); else imgEl.classList.remove('blurred');
      }
    }

    // Return to the lobby WITHOUT ending the game: the player is marked out for
    // THIS game and waits in the lobby. The others keep playing. A fresh "Play
    // Again" automatically brings them back into the action.
    async function returnToLobbyFromUndercover() {
      const uc = (currentRoom && currentRoom.uc) || null;
      const inGame = currentRoom && (currentRoom.state === 'playing' || currentRoom.state === 'finished') && uc;
      if (!inGame) { showScreen('lobbyScreen'); return; }
      // Game over → EVERYONE goes back to a real 'lobby' state (see the
      // comment on resetRoomToLobbyAfterGame — the queue depends on it).
      if (currentRoom.state === 'finished') {
        showInteraction('Return to Lobby?', 'The game is over — <b>everyone</b> goes back to the lobby' + (Object.keys((currentRoom && currentRoom.queue) || {}).length ? ' and waiting players from the queue take free seats.' : '.'), [
          { label: 'Stay here', onclick: () => { closeInteraction(); }, class: 'secondary' },
          { label: 'To Lobby', onclick: async () => { closeInteraction(); try { await resetRoomToLobbyAfterGame(); } catch (e) {} document.getElementById('ucEndScreen').classList.remove('show'); showScreen('lobbyScreen'); }, class: 'danger' }
        ]);
        return;
      }
      showInteraction('Return to Lobby?', 'The game continues for the others — you wait in the lobby until it ends.', [
        { label: 'Stay in the game', onclick: () => { closeInteraction(); }, class: 'secondary' },
        { label: 'To Lobby', onclick: async () => {
          closeInteraction();
          try {
            const updates = {};
            updates['rooms/' + roomCode + '/players/' + playerId + '/outInGame'] = uc.gameId || 1;
            if (currentRoom.state === 'playing') updates['rooms/' + roomCode + '/uc/out/' + playerId] = true;
            updates['rooms/' + roomCode + '/players/' + playerId + '/ready'] = false;
            await database.ref().update(updates);
          } catch (e) {}
          showScreen('lobbyScreen');
        }, class: 'danger' }
      ]);
    }

    function ucRestart() {
      if (!currentRoom || !roomCode) return;
      database.ref('rooms/' + roomCode + '/restarts/' + playerId).set(true);
      touchActivity();
      showNotification('Play Again clicked! Waiting for others…');
      const btn = document.getElementById('ucRestartBtn');
      if (btn) { btn.textContent = 'Waiting…'; btn.disabled = true; }
    }

    async function launchNewUndercover() {
      if (ucLaunching) return;
      ucLaunching = true;
      try {
        await maybePromoteQueue(true); // ⏳ fill seats from the queue before re-dealing
        const snap = await database.ref('rooms/' + roomCode).once('value');
        currentRoom = snap.val();
        document.getElementById('ucEndScreen').classList.remove('show');
        await startUndercoverGame();
      } finally { ucLaunching = false; }
    }

    // ===== RENDERING =====
    function ucEventText(ev) {
      if (!ev) return '';
      if (ev.kind === 'vote') {
        if (ev.tie) return 'Tie vote — nobody was eliminated!';
        let roleTxt = 'They were a CIVILIAN… oops!';
        if (ev.role === 'undercover') roleTxt = 'They were the UNDERCOVER!';
        if (ev.role === 'mrwhite') roleTxt = 'They were MR. WHITE!';
        return ev.name + ' was voted out… ' + roleTxt;
      }
      if (ev.kind === 'mwguess') {
        return ev.correct
          ? ev.name + ' guessed the word "' + ev.word + '" — CORRECT!'
          : ev.name + ' guessed "' + ev.guess + '" — WRONG!';
      }
      if (ev.kind === 'limit') return 'Round limit reached — the impostor survived!';
      if (ev.kind === 'leave') return 'Too many players left — the game cannot continue.';
      if (ev.kind === 'mwleave') return 'Mr. White left the game — he is out! The game goes on!';
      if (ev.kind === 'reroll') return 'The host shuffled everything — NEW words AND NEW roles! Round restarts!';
      return '';
    }

    function updateUndercover() {
      if (!currentRoom || currentRoom.game !== 'undercover') return;
      const uc = currentRoom.uc || {};
      const players = currentRoom.players || {};
      const pids = Object.keys(players);
      const out = uc.out || {};
      const roles = uc.roles || {};
      const myRole = roles[playerId] || null;
      const iAmOut = !!out[playerId];

      // Header badges
      document.getElementById('ucRoundBadge').textContent = 'Round ' + (uc.round || 1);
      const phaseNames = { clues: 'Description time', voting: 'Voting time', reveal: 'Result', mrwhite: 'Mr. White guesses…', over: 'Game over' };
      const phaseIcons = { clues: 'chat', voting: 'hand', reveal: 'search', mrwhite: 'help', over: 'flag' };
      document.getElementById('ucPhaseBadge').innerHTML = phaseNames[uc.phase] ? ic(phaseIcons[uc.phase]) + ' ' + phaseNames[uc.phase] : '';
      // Host-only "🎲 New words" button (not during Mr. White's guess or after the game)
      const rb = document.getElementById('ucNewWordsBtn');
      if (rb) rb.style.display = (isHost && currentRoom.state === 'playing' && ['clues', 'voting', 'reveal'].indexOf(uc.phase) !== -1) ? 'inline-block' : 'none';
      // Host-only "⏭️ Skip" button: during descriptions it reads "Skip to the
      // vote", during the vote itself it flips to "Skip the vote"
      const sk = document.getElementById('ucSkipBtn');
      if (sk) {
        const canSkip = isHost && currentRoom.state === 'playing' && (uc.phase === 'clues' || uc.phase === 'voting');
        sk.style.display = canSkip ? 'inline-block' : 'none';
        if (canSkip) {
          const skTxt = document.getElementById('ucSkipBtnTxt');
          if (skTxt) skTxt.textContent = uc.phase === 'clues' ? 'Skip to the vote' : 'Skip the vote';
        }
      }

      // Private word card — roles stay SECRET: civilians and the undercover
      // see the exact same card (label, border, hint), only Mr. White is told
      // he's wordless (that's how the game is meant to be played).
      const wordEl = document.getElementById('ucMyWord');
      const roleLabel = document.getElementById('ucRoleLabel');
      const roleHint = document.getElementById('ucRoleHint');
      const wordCard = document.getElementById('ucWordCard');
      wordCard.className = 'uc-word-card' + (myRole === 'mrwhite' ? ' mrwhite' : '');
      if (myRole === 'mrwhite') {
        roleLabel.textContent = 'You are MR. WHITE';
        wordEl.textContent = '— no word —';
        roleHint.textContent = 'You have NO word! Listen to the clues and improvise.';
      } else if (!myRole) {
        // 👀 Spectator (queued visitor): words stay SECRET — never render them
        roleLabel.textContent = 'Spectating';
        wordEl.textContent = '👀';
        roleHint.textContent = 'You\'re watching from the queue — grab a seat next round to play!';
      } else {
        roleLabel.textContent = 'Your secret word';
        // your word is uwWord if you're the undercover — but you are NOT told that!
        wordEl.textContent = (myRole === 'undercover') ? (uc.uwWord || '---') : (uc.word || '---');
        roleHint.textContent = 'Describe your word without saying it! One player might have a slightly different word… is it you?';
      }
      const imgEl = document.getElementById('ucMyWordImg');
      const myImg = myRole === 'undercover' ? (uc.uwWordImg || null) : ((myRole === 'mrwhite' || !myRole) ? null : (uc.wordImg || null));
      if (myImg) {
        imgEl.src = myImg; imgEl.style.display = 'block';
        if (ucWordHidden) imgEl.classList.add('blurred'); else imgEl.classList.remove('blurred');
      } else { imgEl.src = ''; imgEl.style.display = 'none'; }
      if (ucWordHidden) wordEl.classList.add('blurred'); else wordEl.classList.remove('blurred');

      // Event banner (vote results, Mr. White guess…)
      const banner = document.getElementById('ucEventBanner');
      if (uc.lastEvent) { banner.style.display = 'block'; banner.textContent = ucEventText(uc.lastEvent); }
      else { banner.style.display = 'none'; banner.textContent = ''; }

      // Player tiles
      const grid = document.getElementById('ucPlayers');
      grid.innerHTML = '';
      const clues = uc.clues || {};
      const votes = uc.votes || {};
      const iVoted = !!votes[playerId];
      const speaker = (currentRoom.state === 'playing' && uc.phase === 'clues' && uc.order) ? ucCurrentSpeaker(uc, ucAlivePids()) : null;
      pids.forEach(pid => {
        const p = players[pid] || {};
        const tile = document.createElement('div');
        tile.className = 'uc-player-tile' + (out[pid] ? ' dead' : '') + (pid === playerId ? ' me' : '') + (speaker === pid ? ' speaking' : '');
        let status = '', statusCls = '';
        if (out[pid]) { status = 'out'; statusCls = 'uc-tile-out'; }
        else if (players[pid] && players[pid].dcAt) status = 'away…';
        else if (uc.phase === 'clues') {
          if (clues[pid]) { status = '“' + escapeHtml(String(clues[pid]).slice(0, 22)) + '”'; statusCls = 'uc-tile-clue'; } // b139: show the clue they said, not "said theirs"
          else if (speaker === pid) { status = ''; statusCls = 'uc-tile-speaking'; } // b141: typing dots — someone is writing
          else { status = ''; statusCls = 'uc-tile-wait'; } // a little ☁️ with a ? in it
        }
        else if (uc.phase === 'voting') status = votes[pid] ? 'voted' : 'voting…';
        tile.innerHTML = avatarCircle(p.avatar, 'ava-tile') + '<div class="uc-tile-name">' + escapeHtml(String(p.name || '?')) + (pid === playerId ? sakuYouTag() : '') + '</div>'
          + (statusCls === 'uc-tile-wait'
            ? '<div class="uc-tile-status uc-tile-wait"><svg class="ic uc-cloudsvg"><use href="#i-cloudq"/></svg></div>'
            : (statusCls === 'uc-tile-speaking'
              ? '<div class="uc-tile-status uc-tile-speaking"><span class="uc-typing"><i></i><i></i><i></i></span></div>'
              : '<div class="uc-tile-status ' + statusCls + '">' + status + '</div>'));
        if (myRole && currentRoom.state === 'playing' && uc.phase === 'voting' && !iAmOut && !iVoted && !out[pid] && pid !== playerId) {
          tile.classList.add('votable');
          const btn = document.createElement('button');
          btn.className = 'danger uc-vote-btn';
          btn.textContent = 'Vote';
          btn.addEventListener('click', (e) => { e.stopPropagation(); voteUndercover(pid); });
          tile.appendChild(btn);
        }
        grid.appendChild(tile);
      });

      // Word history — every clue of every round, grouped and readable again
      const clueList = document.getElementById('ucClueList');
      if (uc.clueLog) {
        const roundKeys = Object.keys(uc.clueLog).sort((a, b) => (parseInt(String(a).slice(1), 10) || 0) - (parseInt(String(b).slice(1), 10) || 0));
        let html = '';
        roundKeys.forEach(rk => {
          const entries = uc.clueLog[rk] || {};
          html += '<div class="uc-log-round">— Round ' + escapeHtml(String(rk).slice(1)) + ' —</div>';
          Object.keys(entries).forEach(pid => {
            html += '<div class="uc-clue"><strong>' + escapeHtml(String(players[pid] ? players[pid].name : '?')) + ':</strong>' + escapeHtml(String(entries[pid])) + '</div>';
          });
        });
        clueList.innerHTML = html || '<p style="text-align: center; color: var(--muted); font-size: 0.85rem; padding: 10px;">No clues yet this round.</p>';
      } else {
        // Fallback for rooms started before the history existed (current round only)
        const clueEntries = pids.filter(pid => clues[pid]);
        if (clueEntries.length === 0) {
          clueList.innerHTML = '<p style="text-align: center; color: var(--muted); font-size: 0.85rem; padding: 10px;">No clues yet this round.</p>';
        } else {
          clueList.innerHTML = '';
          clueEntries.forEach(pid => {
            const div = document.createElement('div');
            div.className = 'uc-clue';
            div.innerHTML = '<strong>' + escapeHtml(String(players[pid] ? players[pid].name : '?')) + ':</strong>' + escapeHtml(String(clues[pid]));
            clueList.appendChild(div);
          });
        }
      }
      clueList.scrollTop = clueList.scrollHeight;

      renderUcAction();

      // End of game: overlay + stats (players only — 👀 spectators just read the board)
      if (myRole && currentRoom.state === 'finished' && uc.winner) {
        const gid = String(roomCode) + '_' + String(uc.gameId || 1);
        if (ucStatCountedFor !== gid) {
          ucStatCountedFor = gid;
          const wpids = Array.isArray(uc.winnerPids) ? uc.winnerPids : Object.values(uc.winnerPids || {});
          if (window.SakuSfx) window.SakuSfx.result(wpids.indexOf(playerId) !== -1, roomCode + ':undercover:' + ((currentRoom.uc || {}).gameId || ''));
          recordUndercoverResult(wpids.indexOf(playerId) !== -1);
        }
        renderUcEndScreen();
      } else {
        document.getElementById('ucEndScreen').classList.remove('show');
      }
    }

    // The action area (clue input / vote hint / Mr. White guess / waiting line).
    // Rebuilt ONLY when the situation changes, so typing is never interrupted
    // by other players' updates.
    function renderUcAction() {
      const uc = (currentRoom && currentRoom.uc) || {};
      const area = document.getElementById('ucActionArea');
      const out = uc.out || {};
      const iAmOut = !!out[playerId];
      const myRole = (uc.roles || {})[playerId];
      const clues = uc.clues || {};
      const votes = uc.votes || {};
      const alive = ucAlivePids();
      const speaker = (currentRoom.state === 'playing' && uc.phase === 'clues' && uc.order) ? ucCurrentSpeaker(uc, alive) : null;
      const key = [uc.gameId, uc.round, uc.phase, !!clues[playerId], !!votes[playerId], iAmOut, myRole, currentRoom.state, speaker].join('|');
      if (key !== ucActionKey) {
        ucActionKey = key;
        area.innerHTML = '';
        if (myRole && currentRoom.state === 'playing' && uc.phase === 'clues' && !iAmOut && !clues[playerId] && (!speaker || speaker === playerId)) {
          area.innerHTML = '<div class="uc-action-form"><input type="text" id="ucClueInput" maxlength="80" placeholder="Describe your word in one short clue… (don\'t say it!)"><button class="success" onclick="submitUndercoverClue()">Send Clue</button></div>';
          const inp = document.getElementById('ucClueInput');
          inp.addEventListener('keypress', (e) => { if (e.key === 'Enter') submitUndercoverClue(); });
          inp.focus();
        } else if (currentRoom.state === 'playing' && uc.phase === 'mrwhite' && myRole === 'mrwhite') {
          area.innerHTML = '<div class="uc-action-form"><div class="mw-wrap"><input type="text" id="ucMwInput" maxlength="60" autocomplete="off" placeholder="You were caught! Last chance — guess the civilians\' word…" oninput="ucMwSuggest()" onkeydown="ucMwKey(event)"><div class="bg-suggest" id="ucMwSuggest"></div></div><button class="warning" onclick="hideMwSuggest();submitMrWhiteGuess()">Guess</button></div><div class="uc-hint-line">' + ic('search') + ' Start typing and pick a suggestion — partial names like \'Yuji\' also count!</div>';
          const inp2 = document.getElementById('ucMwInput');
          inp2.addEventListener('keypress', (e) => { if (e.key === 'Enter') submitMrWhiteGuess(); });
          inp2.focus();
        } else {
          const wait = document.createElement('div');
          wait.className = 'uc-waiting';
          wait.id = 'ucWaitingLine';
          area.appendChild(wait);
        }
      }
      // Refresh the waiting/progress line (never touches inputs)
      const wait = document.getElementById('ucWaitingLine');
      if (wait) {
        if (currentRoom.state !== 'playing' || uc.phase === 'over') wait.textContent = '';
        else if (!myRole) wait.textContent = '👀 Spectating from the queue…';
        else if (iAmOut) wait.textContent = 'You are out — watch how it ends!';
        else if (uc.phase === 'clues') {
          if (clues[playerId]) {
            wait.textContent = 'Your clue is in! Waiting for the others (' + alive.filter(p => clues[p]).length + '/' + alive.length + ')…';
          } else if (speaker && speaker !== playerId) {
            const spName = (currentRoom.players && currentRoom.players[speaker]) ? currentRoom.players[speaker].name : 'A player';
            wait.textContent = spName + ' ' + (window.t ? t('is describing their word… your turn comes after') : 'is describing their word… your turn comes after') + ' (' + alive.filter(p => clues[p]).length + '/' + alive.length + ' ' + (window.t ? t('done') : 'done') + ')';
          } else wait.textContent = '';
        }
        else if (uc.phase === 'voting') {
          wait.textContent = votes[playerId]
            ? 'Vote cast! Waiting (' + alive.filter(p => votes[p]).length + '/' + alive.length + ')…'
            : 'Click a player\'s tile to vote them out!';
        }
        else if (uc.phase === 'mrwhite') wait.textContent = 'Mr. White is trying to guess your word…';
        else if (uc.phase === 'reveal') wait.textContent = 'Next round starting…';
      }
    }

    function renderUcEndScreen() {
      const screen = document.getElementById('ucEndScreen');
      const uc = currentRoom.uc || {};
      const players = currentRoom.players || {};
      const pids = Object.keys(players);
      const roles = uc.roles || {};
      const wpids = Array.isArray(uc.winnerPids) ? uc.winnerPids : Object.values(uc.winnerPids || {});
      const iWon = wpids.indexOf(playerId) !== -1;

      const title = document.getElementById('ucWinTitle');
      if (uc.winner === 'undercover') title.textContent = 'The Undercover Wins!';
      else if (uc.winner === 'mrwhite') title.textContent = 'Mr. White Wins!';
      else title.textContent = 'Civilians Win!';
      const personal = document.getElementById('ucWinPersonal');
      personal.textContent = iWon ? 'You won this one!' : 'You lost this one!';
      personal.style.color = iWon ? 'var(--success)' : 'var(--danger)';
      const civImg = uc.wordImg ? '<img class="uc-end-img" src="' + escapeHtml(String(uc.wordImg)) + '" alt="">' : '';
      const uwImg = uc.uwWordImg ? '<img class="uc-end-img" src="' + escapeHtml(String(uc.uwWordImg)) + '" alt="">' : '';
      document.getElementById('ucWordsLine').innerHTML =
        'The <strong>' + escapeHtml(String(uc.wordType || 'anime')) + '</strong> words were:<br>' +
        civImg + ic('users') + ' Civilians: <strong style="color: var(--accent);">' + escapeHtml(String(uc.word || '?')) + '</strong>' +
        ' &nbsp;·&nbsp; ' + uwImg + ic('spy') + ' Undercover: <strong style="color: var(--warning);">' + escapeHtml(String(uc.uwWord || '?')) + '</strong>';

      // Roles reveal list
      const list = document.getElementById('ucRevealList');
      list.innerHTML = '';
      const roleLabel = { civilian: 'Civilian', undercover: 'Undercover', mrwhite: 'Mr. White' };
      const roleColor = { civilian: 'var(--text)', undercover: 'var(--warning)', mrwhite: 'var(--danger)' };
      const sorted = pids.slice().sort((a, b) => {
        const order = { undercover: 0, mrwhite: 1, civilian: 2 };
        return (order[roles[a]] !== undefined ? order[roles[a]] : 3) - (order[roles[b]] !== undefined ? order[roles[b]] : 3);
      });
      sorted.forEach(pid => {
        const p = players[pid] || {};
        const row = document.createElement('div');
        row.className = 'uc-reveal-row';
        row.innerHTML = '<span class="uc-reveal-who">' + avatarCircle(p.avatar, 'ava-chat') + '<span>' + escapeHtml(String(p.name || '?')) + (pid === playerId ? sakuYouTag() : '') + '</span></span><span class="uc-reveal-role" style="color: ' + (roleColor[roles[pid]] || 'var(--text)') + ';">' + (roleLabel[roles[pid]] || 'Civilian') + '</span>';
        list.appendChild(row);
      });

      // Only show over the undercover screen
      const activeScreen = document.querySelector('.screen.active');
      const screenId = activeScreen ? activeScreen.id : '';
      if (screenId !== 'undercoverScreen') { screen.classList.remove('show'); return; }
      // Hide again once this player clicked Play Again
      const restarts = currentRoom.restarts || {};
      if (restarts[playerId]) screen.classList.remove('show');
      else screen.classList.add('show');

      // Restart status & auto-launch (host side) — players spectating from the
      // lobby are NOT required to click "Play Again"
      const statusEl = document.getElementById('ucRestartStatus');
      const btn = document.getElementById('ucRestartBtn');
      const eligible = pids.filter(pid => !(players[pid] && players[pid].outInGame && players[pid].outInGame === uc.gameId));
      const total = eligible.length;
      const clicked = eligible.filter(pid => restarts[pid]).length;
      if (total > 0 && clicked >= total) {
        if (isHost) {
          if (statusEl) statusEl.textContent = 'Everyone is ready! Dealing new words…';
          launchNewUndercover();
        } else if (statusEl) statusEl.textContent = 'Waiting for the host to deal new words…';
      } else if (statusEl) statusEl.textContent = 'Ready for a new game: ' + clicked + '/' + total;
      if (btn) {
        if (restarts[playerId]) { btn.textContent = 'Waiting…'; btn.disabled = true; }
        else { btn.textContent = 'Play Again'; btn.disabled = false; }
      }
    }

    // ============================================================
    // ===== UNDERCOVER CUSTOM WORD PAIRS (shared via Firebase) ===
    // ============================================================
    // Custom pairs live in the /undercoverPairs node: readable by everyone
    // (rooms read them when dealing words), writable by logged-in players.
    // Each entry: { a, b, type: 'c'|'s', imgA?, imgB? } — the pictures are
    // official AniList images picked through the search in the modal.
    let pairType = 'c';                          // pair type being added: 'c' characters | 's' series
    const pairPicked = { a: null, b: null };     // AniList pick per slot: {name, img}
    let pairSearchTarget = 'a';                  // which slot the current search feeds

    function selectPairType(t) {
      pairType = t === 's' ? 's' : 'c';
      document.getElementById('pairTypeC').classList.toggle('selected', pairType === 'c');
      document.getElementById('pairTypeS').classList.toggle('selected', pairType === 's');
    }

    function pairSlotImg(slot) {
      const picked = pairPicked[slot];
      if (!picked) return null;
      const input = document.getElementById(slot === 'a' ? 'pairInputA' : 'pairInputB');
      return input.value.trim() === picked.name ? (picked.img || null) : null; // user edited the name after picking → drop the image
    }

    async function openPairsModal() {
      if (!currentAccount) { showNotification(t('Sign in with Discord first (profile menu) to manage word pairs.')); return; }
      document.getElementById('pairInputA').value = '';
      document.getElementById('pairInputB').value = '';
      pairPicked.a = null; pairPicked.b = null;
      document.getElementById('pairImgA').style.display = 'none';
      document.getElementById('pairImgB').style.display = 'none';
      document.getElementById('pairResults').innerHTML = '';
      selectPairType(pairType);
      document.getElementById('pairsModal').classList.add('show');
      renderPairList();
    }
    function closePairsModal() { document.getElementById('pairsModal').classList.remove('show'); }

    // AniList search feeding the modal — characters or anime series per pair type
    async function pairAniListSearch(slot) {
      pairSearchTarget = slot;
      const input = document.getElementById(slot === 'a' ? 'pairInputA' : 'pairInputB');
      const q = input.value.trim();
      if (q.length < 2) { showNotification('Type a name first, then search.'); return; }
      const results = document.getElementById('pairResults');
      results.innerHTML = '<p style="color: var(--muted); text-align: center; font-size: 0.85rem; padding: 8px;">Searching AniList…</p>';
      const btn = document.getElementById(slot === 'a' ? 'pairSearchABtn' : 'pairSearchBBtn');
      btn.disabled = true;
      try {
        const items = pairType === 's' ? await searchAniListAnime(q) : await searchAniListCharacters(q);
        if (!items.length) { results.innerHTML = '<p style="color: var(--muted); text-align: center; font-size: 0.85rem; padding: 8px;">Nothing found on AniList for "' + escapeHtml(q) + '".</p>'; btn.disabled = false; return; }
        results.innerHTML = '<p style="color: var(--muted); text-align: center; font-size: 0.8rem; margin-bottom: 2px;">Click a result to use it for Word ' + slot.toUpperCase() + ':</p>';
        const grid = document.createElement('div');
        grid.className = 'pair-results-grid';
        items.forEach(it => {
          const card = document.createElement('div');
          card.className = 'pair-result';
          card.innerHTML = '<img src="' + escapeHtml(it.img || '') + '" alt="" onerror="this.style.display=\'none\'"><div class="pr-name">' + escapeHtml(it.name) + '</div>';
          card.addEventListener('click', () => pickPairItem(slot, it));
          grid.appendChild(card);
        });
        results.appendChild(grid);
      } catch (e) {
        results.innerHTML = '<p style="color: var(--danger); text-align: center; font-size: 0.85rem; padding: 8px;">Search failed: ' + escapeHtml(e.message || 'error') + '</p>';
      }
      btn.disabled = false;
    }

    async function searchAniListCharacters(q) {
      const query = 'query ($s: String) { Page(page: 1, perPage: 10) { characters(search: $s, sort: [FAVOURITES_DESC]) { name { full } image { large } } } }';
      const response = await fetch(ANILIST_API, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ query, variables: { s: q } })
      });
      const data = await response.json();
      if (data.errors) throw new Error(data.errors[0].message);
      return (data.data.Page.characters || []).map(c => ({ name: c.name ? c.name.full : '?', img: c.image ? c.image.large : null }));
    }

    async function searchAniListAnime(q) {
      const query = 'query ($s: String) { Page(page: 1, perPage: 10) { media(search: $s, type: ANIME, sort: [POPULARITY_DESC]) { title { romaji } coverImage { large } } } }';
      const response = await fetch(ANILIST_API, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ query, variables: { s: q } })
      });
      const data = await response.json();
      if (data.errors) throw new Error(data.errors[0].message);
      return (data.data.Page.media || []).map(m => ({ name: m.title ? m.title.romaji : '?', img: m.coverImage ? m.coverImage.large : null }));
    }

    function pickPairItem(slot, item) {
      pairPicked[slot] = item;
      const img = document.getElementById(slot === 'a' ? 'pairImgA' : 'pairImgB');
      if (item.img) { img.src = item.img; img.style.display = 'block'; } else { img.style.display = 'none'; }
      document.getElementById(slot === 'a' ? 'pairInputA' : 'pairInputB').value = item.name;
      document.getElementById('pairResults').innerHTML = '';
      showNotification(tPO('picked_slot', { n: item.name, s: slot.toUpperCase() }));
    }

    async function addCustomPair() {
      if (!currentAccount) { showNotification(t('Sign in with Discord first (profile menu) to manage word pairs.')); return; }
      const nameA = document.getElementById('pairInputA').value.trim();
      const nameB = document.getElementById('pairInputB').value.trim();
      if (nameA.length < 2 || nameB.length < 2) { showNotification('Both words must be at least 2 characters.'); return; }
      if (nameA.toLowerCase() === nameB.toLowerCase()) { showNotification('The two words must be different!'); return; }
      const btn = document.getElementById('pairAddBtn');
      btn.disabled = true;
      try {
        // Refuse exact duplicates (in either order) of built-in or existing custom pairs
        const all = await getAllUndercoverPairs();
        const key = [nameA.toLowerCase(), nameB.toLowerCase()].sort().join('|');
        const dup = all.some(p => [p.a.toLowerCase(), p.b.toLowerCase()].sort().join('|') === key);
        if (dup) { showNotification('This pair already exists!'); btn.disabled = false; return; }
        await database.ref('undercoverPairs').push({
          a: nameA, b: nameB, type: pairType,
          imgA: pairSlotImg('a'), imgB: pairSlotImg('b'),
          createdAt: Date.now()
        });
        document.getElementById('pairInputA').value = '';
        document.getElementById('pairInputB').value = '';
        pairPicked.a = null; pairPicked.b = null;
        document.getElementById('pairImgA').style.display = 'none';
        document.getElementById('pairImgB').style.display = 'none';
        showNotification('Pair added: ' + nameA + ' vs ' + nameB);
        renderPairList();
      } catch (e) { showNotification('Error adding pair: ' + e.message); }
      btn.disabled = false;
    }

    async function renderPairList() {
      const list = document.getElementById('pairList');
      if (!list) return;
      let data = {};
      try { const snap = await database.ref('undercoverPairs').once('value'); data = snap.val() || {}; }
      catch (e) { list.innerHTML = '<p style="color: var(--danger); text-align: center; font-size: 0.85rem;">Could not load pairs (log in first?).</p>'; return; }
      const keys = Object.keys(data);
      if (!keys.length) {
        list.innerHTML = '<p style="color: var(--muted); text-align: center; font-size: 0.85rem;">No custom pairs yet — the built-in pairs are always used too.</p>';
        return;
      }
      list.innerHTML = '';
      keys.reverse().forEach(k => {
        const p = normalizePair(data[k]);
        if (!p) return;
        const row = document.createElement('div');
        row.className = 'pair-row';
        const imgA = p.imgA ? '<img src="' + escapeHtml(p.imgA) + '" alt="" onerror="this.style.display=\'none\'">' : '';
        const imgB = p.imgB ? '<img src="' + escapeHtml(p.imgB) + '" alt="" onerror="this.style.display=\'none\'">' : '';
        row.innerHTML = imgA +
          '<span class="grow"><strong>' + escapeHtml(p.a) + '</strong><span class="pair-vs">VS</span><strong>' + escapeHtml(p.b) + '</strong></span>' +
          imgB + '<span class="type-badge">' + (p.type === 's' ? ic('film') : ic('user')) + '</span>';
        const del = document.createElement('button');
        del.textContent = '✕';
        del.title = 'Delete this pair';
        del.addEventListener('click', () => removeCustomPair(k));
        row.appendChild(del);
        list.appendChild(row);
      });
    }

    async function removeCustomPair(key) {
      try {
        await database.ref('undercoverPairs/' + key).remove();
        showNotification('Pair removed.');
        renderPairList();
      } catch (e) { showNotification('Error removing pair: ' + e.message); }
    }

    // ===== AUTO-CLOSE ROOMS IDLE FOR MORE THAN 1 HOUR =====
    setInterval(() => {
      if (!roomCode || !currentRoom) return;
      // Only act while this client is actually inside the room UI
      const inRoom = ['lobbyScreen', 'selectionScreen', 'gameScreen', 'undercoverScreen'].some(id => {
        const el = document.getElementById(id);
        return el && el.classList.contains('active');
      });
      if (!inRoom) return;
      const last = currentRoom.lastActivity || currentRoom.createdAt || Date.now();
      if (Date.now() - last > 60 * 60 * 1000) {
        database.ref('rooms/' + roomCode).remove(); // triggers 'Room was closed' on all clients
      }
    }, 60 * 1000);

    window.addEventListener('beforeunload', () => {
      if (roomCode && playerId) {
        // Cancel the disconnect marker first (avoids a ghost entry), then leave cleanly
        try { database.ref('rooms/' + roomCode + '/players/' + playerId + '/dcAt').onDisconnect().cancel(); } catch (e) {}
        try { database.ref('rooms/' + roomCode + '/queue/' + playerId).onDisconnect().cancel(); } catch (e) {}
        database.ref('rooms/' + roomCode + '/players/' + playerId).remove();
        database.ref('rooms/' + roomCode + '/queue/' + playerId).remove();
      }
    });


// Right-hand navigation: keep the current room connected just like browser navigation.
function sakuNavOpen() {
  sakuPreferencesSync(); sakuSyncGfx();
  const panel = document.getElementById('sideNavigation');
  document.getElementById('navBackdrop').hidden = false;
  panel.hidden = false;
  panel.setAttribute('aria-hidden', 'false');
  document.getElementById('navMenuToggle').setAttribute('aria-expanded', 'true');
  panel.querySelector('.side-nav-close').focus();
}
function sakuNavClose(restoreFocus = true) {
  const panel = document.getElementById('sideNavigation');
  panel.hidden = true;
  panel.setAttribute('aria-hidden', 'true');
  document.getElementById('navBackdrop').hidden = true;
  const toggle = document.getElementById('navMenuToggle');
  toggle.setAttribute('aria-expanded', 'false');
  if (restoreFocus) toggle.focus();
}
function sakuNavGo(destination) {
  sakuNavClose(false);
  if (destination === 'host') showHostRoom();
  else if (destination === 'join') showJoinRoom();
  else if (destination === 'rules') showGamesMenu();
  else if (destination === 'encyclopedia') encOpen();
  else if (destination === 'support') showScreen('supportScreen');
  else if (destination === 'account') showAccountPage();
  else if (destination === 'referral') { if (window.sakuReferralOpen) window.sakuReferralOpen(); else showScreen('referralScreen'); }
  else if (destination === 'settings') showPreferencesPage();
  else if (destination === 'summon') { showScreen('summonScreen'); window.scrollTo(0, 0); if(window.portalDashboardRefresh) window.portalDashboardRefresh(); if(window.sakuPortalShowcaseRefresh) window.sakuPortalShowcaseRefresh(); if(window.sakuPortalSummonEnter) window.sakuPortalSummonEnter(); requestAnimationFrame(summonUpdateAtmosphere); }
  else if (destination === 'cardhome') showCardHome();
  else if (destination === 'showcase') showShowcase();
  else if (destination === 'collection') showCollection();
  else if (destination === 'market') showMarket();
  else if (destination === 'quests') showQuests();
  else if (destination === 'ranking' && window.showLeaderboard) window.showLeaderboard();
}
document.addEventListener('keydown', function (event) {
  const panel = document.getElementById('sideNavigation');
  if (!panel || panel.hidden) return;
  if (event.key === 'Escape') { event.preventDefault(); sakuNavClose(); }
  else if (event.key === 'Tab') {
    const controls = Array.from(panel.querySelectorAll('button:not([disabled]), summary, select:not([disabled])')).filter(el => el.getClientRects().length);
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});

function sakuChooseLanguage(lang) {
  sakuSetLang(lang);
  const picker = document.getElementById('navLanguagePicker');
  picker.open = false;
  document.getElementById('navLanguageButton').focus();
}

// A circular, visual-only carousel: input controls its position directly.
let summonPosition = 0;
let summonFrame = 0, summonSettleTimer = 0, summonWheelOrigin = null;
let summonTouchX = null, summonTouchY = null, summonTouchPosition = 0;
let summonTouchMoved = false, summonIgnoreClickUntil = 0;
const SUMMON_N = 6; // nombre de portails dans le carrousel (Basic, The Strongest, Retro, Cinéma, Spécial)
function summonNormalize(n) { return ((n % SUMMON_N) + SUMMON_N) % SUMMON_N; }
function summonDistance(i, pos) { const h = SUMMON_N / 2; return ((i - pos + h) % SUMMON_N + SUMMON_N) % SUMMON_N - h; }
function summonUpdateAtmosphere() {
  const screen = document.getElementById('summonScreen');
  if (!screen || !screen.classList.contains('active')) return;
  const slides = Array.from(screen.querySelectorAll('.summon-slide'));
  const backgrounds = Array.from(screen.querySelectorAll('.summon-bg'));
  const captions = Array.from(screen.querySelectorAll('.summon-caption'));
  const dots = Array.from(screen.querySelectorAll('.summon-pagination button'));
  const stage = screen.querySelector('.summon-stage');
  if (slides.length !== SUMMON_N || !stage) return;
  const width = stage.clientWidth;
  // Mise en page « hall » : un seul portail visible, les voisins glissent hors de la scène.
  const hall = !!stage.closest('.summon-v2');
  const step = hall ? width * .92 : window.innerWidth <= 700 ? Math.min(width * .39, 220) : Math.min(Math.max(width * .31, 220), 365);
  const nearest = summonNormalize(Math.round(summonPosition));
  slides.forEach((slide, i) => {
    const distance = summonDistance(i, summonPosition);
    const away = Math.abs(distance), near = Math.min(away, 1);
    const scale = 1 - .30 * near - .10 * Math.max(0, away - 1);
    const opacity = away <= 1 ? 1 - .48 * away : Math.max(0, .52 * (2 - away));
    slide.style.transform = `translate(calc(-50% + ${distance * step}px), -50%) scale(${scale})`;
    slide.style.opacity = String(opacity);
    slide.style.filter = 'none';
    slide.style.zIndex = String(10 - Math.round(away * 3));
    slide.style.pointerEvents = away < 1.45 ? 'auto' : 'none';
    slide.classList.toggle('is-active', i === nearest && away < .025 && !summonTouchMoved);
    const info = slide.querySelector('.portal-machine-info'); if (info) { info.tabIndex = i === nearest && away < .025 ? 0 : -1; info.disabled = !(i === nearest && away < .025); }
    slide.querySelectorAll('.portal-machine-buy, .portal-machine-resume').forEach(button=>{let active=i===nearest && away<.025 && !summonTouchMoved;button.disabled=!active;button.tabIndex=active?0:-1;});
    slide.querySelector('button').setAttribute('aria-current', String(i === nearest));
    slide.querySelector('button').tabIndex = away < 1.45 ? 0 : -1;
    captions[i].hidden = i !== nearest;
    dots[i].setAttribute('aria-current', String(i === nearest));
  });
  screen.querySelectorAll('.portal-tab').forEach((tab, i) => tab.setAttribute('aria-current', String(i === nearest)));
  if (window.sakuPortalActive) window.sakuPortalActive(nearest);
  const left = Math.floor(summonPosition), t = summonPosition - left;
  const a = summonNormalize(left), b = summonNormalize(left + 1);
  backgrounds.forEach(bg => { bg.style.opacity = '0'; });
  if (a < b) { backgrounds[a].style.opacity = '1'; backgrounds[b].style.opacity = String(t); }
  else { backgrounds[b].style.opacity = '1'; backgrounds[a].style.opacity = String(1 - t); }
}
function summonCancelMotion() {
  if (summonFrame) cancelAnimationFrame(summonFrame);
  summonFrame = 0; clearTimeout(summonSettleTimer); summonWheelOrigin = null;
}
function summonAnimateTo(target) {
  summonCancelMotion();
  const from = summonPosition;
  const reduced = window.sakuReducedMotion ? window.sakuReducedMotion() : false;
  if (reduced || Math.abs(target - from) < .001) { summonPosition = target; summonUpdateAtmosphere(); return; }
  const duration = 380 + Math.min(220, Math.abs(target - from) * 100), start = performance.now();
  const frame = now => {
    const p = Math.min(1, (now - start) / duration), ease = 1 - Math.pow(1 - p, 3);
    summonPosition = from + (target - from) * ease;
    summonUpdateAtmosphere();
    if (p < 1) summonFrame = requestAnimationFrame(frame);
    else { summonPosition = summonNormalize(target); summonFrame = 0; summonUpdateAtmosphere(); }
  };
  summonFrame = requestAnimationFrame(frame);
}
function summonSelect(index) {
  if (Date.now() < summonIgnoreClickUntil) return;
  // Shortest circular path: Cinema and Basic are adjacent, not opposite ends.
  const distance = summonDistance(index, summonPosition);
  summonAnimateTo(summonPosition + distance);
}
function summonStep(step) { summonAnimateTo(Math.round(summonPosition) + step); }
(function setupSummonCarousel() {
  const init = () => {
    const carousel = document.getElementById('summonCarousel');
    if (!carousel) return;
    carousel.addEventListener('wheel', event => {
      if (event.ctrlKey) return;
      const vertical = Math.abs(event.deltaY) > Math.abs(event.deltaX);
      // On a very short screen, keep page scrolling available for accessibility.
      if (vertical && window.innerHeight < 650) return;
      let delta = vertical ? event.deltaY : event.deltaX;
      if (event.deltaMode === 1) delta *= 16;
      else if (event.deltaMode === 2) delta *= carousel.clientWidth;
      if (Math.abs(delta) < .5) return;
      event.preventDefault();
      const origin = summonWheelOrigin === null ? Math.round(summonPosition) : summonWheelOrigin;
      summonCancelMotion(); summonWheelOrigin = origin; summonTouchMoved = false;
      summonPosition += Math.max(-.5, Math.min(.5, delta / 430));
      summonUpdateAtmosphere();
      summonSettleTimer = setTimeout(() => {
        let target = Math.round(summonPosition);
        if (target === origin && Math.abs(summonPosition - origin) > .12) target += Math.sign(summonPosition - origin);
        summonWheelOrigin = null; summonAnimateTo(target);
      }, 160);
    }, {passive:false});
    carousel.addEventListener('touchstart', event => {
      const t = event.touches[0]; summonTouchX = t.clientX; summonTouchY = t.clientY;
      summonTouchPosition = summonPosition; summonTouchMoved = false; summonCancelMotion();
    }, {passive:true});
    carousel.addEventListener('touchmove', event => {
      if (summonTouchX === null) return;
      const t = event.touches[0], dx = t.clientX - summonTouchX, dy = t.clientY - summonTouchY;
      if (!summonTouchMoved && (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.2)) return;
      summonTouchMoved = true;
      const stage = document.querySelector('.summon-stage');
      const step = stage.closest('.summon-v2') ? stage.clientWidth * .92 : window.innerWidth <= 700 ? Math.min(stage.clientWidth * .39, 220) : Math.min(Math.max(stage.clientWidth * .31, 220), 365);
      summonPosition = summonTouchPosition - dx / step; summonUpdateAtmosphere();
    }, {passive:true});
    carousel.addEventListener('touchend', event => {
      if (summonTouchX === null) return;
      const dx = event.changedTouches[0].clientX - summonTouchX;
      summonTouchX = summonTouchY = null;
      if (summonTouchMoved) {
        summonTouchMoved = false; summonIgnoreClickUntil = Date.now() + 500;
        let target = Math.round(summonPosition);
        if (Math.abs(dx) > 35 && target === Math.round(summonTouchPosition)) target += dx < 0 ? 1 : -1;
        summonAnimateTo(target);
      }
    }, {passive:true});
    carousel.addEventListener('touchcancel', () => { summonTouchX = summonTouchY = null; summonTouchMoved = false; summonAnimateTo(Math.round(summonPosition)); });
    carousel.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); summonStep(event.key === 'ArrowRight' ? 1 : -1); }
    });
    window.addEventListener('resize', summonUpdateAtmosphere);
    summonUpdateAtmosphere();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

// Dedicated account page reuses the existing account/session operations.
function showAccountPage() {
  showScreen('accountScreen');
  sakuAccountRender();
  try { window.scrollTo(0, 0); } catch (e) {}
}
function sakuAccountRender() {
  const screen = document.getElementById('accountScreen'); if (!screen) return;
  const signed = !!currentAccount;
  if (window.sakuProgressRender) window.sakuProgressRender();
  if (window.sakuReferralRender) window.sakuReferralRender();
  const put = (id, value) => { const node = document.getElementById(id); if (node) node.textContent = value; };
  const tr = text => typeof t === 'function' ? t(text) : text;
  put('accountPageName', playerName);
  put('accountPageStatus', tr(signed ? 'Signed in' : 'Guest'));
  put('accountPageIntro', tr(signed ? 'Your Sakugame profile is linked to Discord.' : 'Your progress stays in this browser while you play as a guest.'));
  put('accountPageDiscordNote', tr(signed ? 'Your profile is linked to your Discord account.' : 'Sign in to keep your profile across devices.'));
  put('accountPageAniNote', signed && currentAccount.anilist ? tr('Linked AniList account:') + ' ' + currentAccount.anilist : tr(signed ? 'Link AniList to use your anime lists in games.' : 'Sign in to link an AniList account.'));
  put('accountPageNameHint', tr(signed ? '3–20 letters, numbers or underscores.' : 'At least 2 characters, up to 20.'));
  document.getElementById('accountPageNameInput').value = playerName;
  document.getElementById('accountPageLogin').hidden = signed;
  document.getElementById('accountPageLogout').hidden = !signed;
  { const dz = document.getElementById('accountPageDanger'); if (dz) dz.hidden = !signed; }
  document.getElementById('accountPageAvatarBtn').hidden = !signed;
  document.getElementById('accountPageWatchSettings').hidden = !signed;
  loadWatchStatusesIntoUI();
  document.getElementById('accountPageAniForm').hidden = !signed;
  document.getElementById('accountPageAniInput').value = signed ? (currentAccount.anilist || '') : '';
  const holder = document.getElementById('accountPageAvatar');
  const url = myAvatar();
  holder.innerHTML = url ? '<img alt="" src="' + escapeHtml(String(url)) + '">' : '<svg class="ic"><use href="#i-user"/></svg>';
  try { setNsfwSwitchStates(); } catch (e) {}
}
async function sakuAccountSaveName(event) {
  event.preventDefault();
  const input = document.getElementById('accountPageNameInput');
  const name = input.value.trim();
  if (currentAccount && !/^[A-Za-z0-9_]{3,20}$/.test(name)) { showNotification(t('Username: 3-20 characters, letters, numbers and _ only.')); return; }
  if (!currentAccount && (name.length < 2 || name.length > 20)) { showNotification(t('Please enter a valid username (at least 2 characters)')); return; }
  if (currentAccount) await changeAccountUsername(name);
  else { document.getElementById('newUsernameInput').value = name; await confirmUsernameChange(); }
  sakuAccountRender();
}
async function sakuAccountPageLogout() { await logoutAccount(); sakuAccountRender(); }
function sakuAccountAdvanced() { openAuthModal(); switchAcctTab('account'); }

async function sakuAccountSyncAniList(event) {
  event.preventDefault();
  if (!currentAccount) return;
  document.getElementById('anilistSyncInput').value = document.getElementById('accountPageAniInput').value;
  await saveAnilistSync();
  sakuAccountRender();
}

/* Settings page shares the same preferences as the compact side menu. */
function sakuSetMotion(v){if(!['on','auto','reduce'].includes(v))return;try{localStorage.setItem('saku-motion',v);}catch(e){}if(window.sakuSyncMotion)window.sakuSyncMotion();}
function sakuPreferencesSync() {
  const lang=(window.SAKU_I18N && window.SAKU_I18N.lang)||'en';
  let gfx='high',bar='bottom';
  try { gfx=localStorage.getItem('saku-graphics')||'high'; bar=localStorage.getItem('saku-barpos')||'bottom'; } catch(e) {}
  document.querySelectorAll('[data-pref-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.prefLang===lang)));
  document.querySelectorAll('[data-pref-gfx]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.prefGfx===gfx)));
  const motion=window.sakuMotionMode?window.sakuMotionMode():'on';document.querySelectorAll('[data-pref-motion]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.prefMotion===motion)));const nm=document.getElementById('navMotion');if(nm)nm.value=motion;
  document.querySelectorAll('[data-pref-bar]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.prefBar===bar)));
}
function showPreferencesPage() { showScreen('preferencesScreen'); sakuPreferencesSync(); }
window.addEventListener('saku-lang-change',sakuPreferencesSync);

/* Home game selector: selecting does not create a room until confirmed. */
let sakuHomeSelectedGame='guesswho';
const SAKU_HOME_GAMES={
 guesswho:{title:'Detective',icon:'game-guesswho',players:'2 players',desc:'Ask questions to find your opponent’s character.'},
 undercover:{title:'Undercover',icon:'game-undercover',players:'3–12 players',desc:'Give clues and find the undercover player.'},
 battle:{title:'Detective Royale',icon:'game-battle',players:'3–12 players',desc:'Find the secret characters of the other players.'},
 race:{title:'Wanted!',icon:'game-race',players:'3–12 players',desc:'Race to identify the target’s character.'},
 blur:{title:'Blur Guess',icon:'game-blur',players:'Solo or up to 12',desc:'Recognize an image as the blur disappears.'},
 hotcold:{title:'Cold Case',icon:'game-hotcold',players:'2–12 players',desc:'Follow the clues to find the hidden character.'},
 codenames:{title:'Code Names',icon:'game-codenames',players:'4–12 players',desc:'Give one-word clues to guide your team.'},
 snapshot:{title:'Snapshot!',icon:'game-snapshot',players:'Solo or up to 12',desc:'Identify an anime from its images.'},
 wordbomb:{title:'Wordbomb',icon:'game-wordbomb',players:'Solo or up to 12',desc:'Type a character name before the bomb goes off.'},
 niche:{title:'Niche!',icon:'game-niche',players:'Solo or up to 12',desc:'One category, one answer: the less known it is, the more it scores.'},
 bingo:{title:'Bingo',icon:'game-bingo',players:'Solo or up to 12',desc:'One grid of traits: name characters that tick as many squares as possible.'},
 color:{title:'Color Guess',icon:'game-color',players:'Solo or up to 12',desc:'Find the exact missing color of an anime character, alone or in teams.'}
};
function sakuHomeGameSelect(key){
 const g=SAKU_HOME_GAMES[key];if(!g)return;sakuHomeSelectedGame=key;
 document.querySelectorAll('[data-home-game]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.homeGame===key)));
 document.getElementById('homeGameIcon').setAttribute('href','#i-'+g.icon);
 document.getElementById('homeGameName').textContent=g.title;
 document.getElementById('homeGamePlayers').textContent=typeof t==='function'?t(g.players):g.players;
 document.getElementById('homeGameDesc').textContent=typeof t==='function'?t(g.desc):g.desc;
}
function sakuHomeGameHost(){showHostRoom();const select=document.getElementById('gameSelect');if(select){select.value=sakuHomeSelectedGame;onGameSelectChange();}}
function sakuHomeGameRules(){openHowTo(sakuHomeSelectedGame);}
function sakuCardHomeRefresh(){
 const el=document.getElementById('cardHomeOwned');if(!el)return;
 try {
  if(typeof GENERIC_CHARACTERS==='undefined' || !GENERIC_CHARACTERS.length){el.textContent='—';if(window.sakuDataReady)window.sakuDataReady.then(function(){if(document.getElementById('homepageScreen').classList.contains('active'))sakuCardHomeRefresh();}).catch(function(){});return;}
  if(!cardState)cardsLoad();cardBuildPool();
  sakuIncludeOwnedCards();
  const owned=Object.keys(cardState.cards || {}).filter(function(id){return !!cardPoolById[id] && cardState.cards[id]>0;});
  el.textContent=String(owned.length);
  // Nouveau joueur : la carte « Mes cartes » propose d'ouvrir le premier pack au lieu d'afficher un 0 seul
  let cta=document.getElementById('cardHomeEmptyCta');
  if(!cta&&el.closest('.card-home-collection-text')){cta=document.createElement('small');cta.id='cardHomeEmptyCta';cta.className='card-home-empty-cta';el.closest('.card-home-collection-text').appendChild(cta);}
  if(cta){const L=(window.SAKU_I18N||{}).lang||'en';cta.textContent=({fr:'Ouvre ton premier pack : des tirages gratuits t’attendent dans Invoquer.',en:'Open your first pack: free draws are waiting in Summon.',es:'Abre tu primer sobre: tienes tiradas gratis en Invocar.'})[L]||'';cta.hidden=owned.length>0;}
  const preview=document.getElementById('cardHomePreview');
  if(preview){
   // Shuffle within each rarity; fill the second slot from the next tier if necessary.
   const buckets={}; owned.map(id=>cardPoolById[id]).forEach(c=>{const r=CARD_RARITY_ORDER.indexOf(c.rarity);(buckets[r]||(buckets[r]=[])).push(c);});
   const cards=[];Object.keys(buckets).map(Number).sort((a,b)=>b-a).forEach(r=>{const a=buckets[r];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}for(const c of a){if(cards.length<2)cards.push(c);}});
   preview.innerHTML=cards.map(c=>'<span class="card-home-preview-card">'+((c.edition==='strongest'||(c.edition==='hoshi'||c.edition==='hyoka'||c.edition==='kizuna'))&&window.sakuStrongestCard?window.sakuStrongestCard(c,true):window.sakuBasicCard(c,true,{image:cardThumb(c.image)}))+'</span>').join('');
   if(window.sakuBasicObserve)window.sakuBasicObserve(preview);
   preview.classList.toggle('empty',!cards.length);
  }
 } catch(e) { el.textContent='—'; }
}
function showCardHome(){if(matchMedia('(max-width:900px)').matches){sakuMobileGo('cards');return;}if(!document.getElementById('homepageScreen').classList.contains('active'))showScreen('homepageScreen');sakuCardHomeRefresh();requestAnimationFrame(()=>document.querySelector('#homepageScreen .card-home')?.scrollIntoView({behavior:'smooth',block:'start'}));}
window.addEventListener('saku-lang-change',function(){sakuHomeGameSelect(sakuHomeSelectedGame);});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){sakuHomeGameSelect(sakuHomeSelectedGame);});else sakuHomeGameSelect(sakuHomeSelectedGame);

window.sakuHomeSwitch=function(direction){if(direction>0)showCardHome();else goHome();};

if(window.sakuDataReady)window.sakuDataReady.then(()=>{if(document.getElementById('homepageScreen').classList.contains('active'))sakuCardHomeRefresh();}).catch(()=>{});

/* Mobile primary navigation: the two home sections are separate on phones only. */
(function(){let active='games';const cardScreens=new Set(['collectionScreen','encyclopediaScreen','summonScreen','showcaseScreen','marketScreen']);const gameScreens=new Set(['hostRoomScreen','joinRoomScreen','gamesMenuScreen','lobbyScreen','selectionScreen','spectateScreen','gameScreen','undercoverScreen','battleScreen','raceScreen','blurScreen','snapshotScreen','wordbombScreen','nicheScreen', 'bingoScreen', 'colorScreen','codenamesScreen','hotcoldScreen']);function mark(section){active=section;document.body.classList.toggle('mobile-cards-home',section==='cards');document.querySelectorAll('#mobilePrimaryNav [data-mobile-destination]').forEach(b=>{if(b.dataset.mobileDestination===section)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});}
window.sakuMobileScreenChanged=function(id){if(cardScreens.has(id))mark('cards');else if(gameScreens.has(id))mark('games');else if(id==='homepageScreen')mark(active);};
window.sakuMobileGo=function(section){if(!['games','cards'].includes(section))return;if(typeof sakuNavClose==='function')sakuNavClose(false);mark(section);showScreen('homepageScreen');if(section==='cards'&&typeof sakuCardHomeRefresh==='function')sakuCardHomeRefresh();window.scrollTo({top:0,behavior:'auto'});};
window.sakuMobileBrandHome=function(){if(matchMedia('(max-width:900px)').matches)sakuMobileGo('games');else goHome();};
})();


// ---- b280 · Page Règles : filtre par nombre de joueurs, boutons « Comment jouer » et « Créer un salon » ----
const SAKU_GAME_SEATS = { guesswho: [2, 2], undercover: [3, 12], battle: [3, 12], race: [3, 12], blur: [1, 12], hotcold: [2, 12], codenames: [4, 12], snapshot: [1, 12], wordbomb: [1, 12], niche: [1, 12], bingo: [1, 12], color: [1, 12] };
function sakuSeatsFit(g, n) {
  const r = SAKU_GAME_SEATS[g]; if (!r || n === 'all') return true;
  if (n === '1') return r[0] <= 1;
  if (n === '2') return r[0] <= 2 && r[1] >= 2;
  if (n === '3-4') return r[0] <= 4 && r[1] >= 3;
  if (n === '5') return r[1] >= 5;
  return true;
}
function sakuRulesFilter(n) {
  const scr = document.getElementById('gamesMenuScreen'); if (!scr) return;
  scr.querySelectorAll('.rules-chip').forEach(b => b.setAttribute('aria-pressed', b.dataset.n === n ? 'true' : 'false'));
  let shown = 0;
  scr.querySelectorAll('.games-grid .game-card[data-game]').forEach(c => { const ok = sakuSeatsFit(c.dataset.game, n); c.hidden = !ok; if (ok) shown++; });
  const grid = scr.querySelector('.games-grid'); let empty = grid && grid.querySelector('.rules-empty');
  if (grid && !shown && !empty) { empty = document.createElement('p'); empty.className = 'rules-empty'; empty.textContent = window.t ? t('No game fits this number of players.') : 'No game fits this number of players.'; grid.appendChild(empty); }
  if (empty) empty.hidden = !!shown;
}
function sakuRulesPlay(g) {
  try { closeHowTo(); } catch (e) {}
  showHostRoom(); selectHostGame(g);
  try { window.scrollTo(0, 0); } catch (e) {}
}
function sakuRulesEnhance() {
  document.querySelectorAll('#gamesMenuScreen .games-grid .game-card[data-game]').forEach(card => {
    if (card.querySelector('.game-card-actions')) return;
    const g = card.dataset.game, box = card;
    const row = document.createElement('div'); row.className = 'game-card-actions';
    row.innerHTML = '<button type="button" class="gca-how" onclick="event.stopPropagation();openHowTo(\'' + g + '\')" onkeydown="event.stopPropagation()">' + ic('book') + '<span>How to play</span></button>' +
      '<button type="button" class="gca-play" onclick="event.stopPropagation();sakuRulesPlay(\'' + g + '\')" onkeydown="event.stopPropagation()">' + ic('play') + '<span>Play</span></button>';
    box.appendChild(row);
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', sakuRulesEnhance); else sakuRulesEnhance();
window.addEventListener('saku-lang-change', function () {
  try { const hs = document.getElementById('hostRoomScreen'); if (hs && hs.classList.contains('active')) sakuGameCardInto(document.getElementById('hostGameCard'), hostGame); } catch (e) {}
  try { const em = document.querySelector('#gamesMenuScreen .rules-empty'); if (em) em.textContent = t('No game fits this number of players.'); } catch (e) {}
});
