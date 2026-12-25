/* Sakugame — cadeau offert à tous les joueurs : petite fenêtre affichée une fois.
   Elle n'apparaît que chez un joueur qui a vraiment reçu le cadeau : elle part de sa notification « gift »
   (notifications.js appelle window.sakuGiftNotice). Cadeaux connus : noel2026 (1 gemme violette). */
(function () {
  'use strict';
  const lang = () => { const l = (window.SAKU_I18N && SAKU_I18N.lang) || 'en'; return l === 'fr' || l === 'es' ? l : 'en'; };
  const UNTIL = { noel2026: Date.parse('2027-01-10T23:00:00Z') };   // après, seule la notification reste
  const T = {
    noel2026: {
      fr: { kicker: 'NOËL 2026', title: 'Joyeux Noël !', text: 'Merci d’être là et de faire vivre Sakugame. Voici un petit cadeau : 1 gemme violette, déjà dans ton inventaire. Elle ouvre le grimoire spécial.', by: 'Soufiane', ok: 'Ouvrir le grimoire', later: 'Plus tard', close: 'Fermer' },
      en: { kicker: 'CHRISTMAS 2026', title: 'Merry Christmas!', text: 'Thank you for being here and keeping Sakugame alive. Here is a little gift: 1 purple gem, already in your inventory. It opens the special grimoire.', by: 'Soufiane', ok: 'Open the grimoire', later: 'Later', close: 'Close' },
      es: { kicker: 'NAVIDAD 2026', title: '¡Feliz Navidad!', text: 'Gracias por estar aquí y por darle vida a Sakugame. Aquí tienes un pequeño regalo: 1 gema violeta, ya en tu inventario. Abre el grimorio especial.', by: 'Soufiane', ok: 'Abrir el grimorio', later: 'Más tarde', close: 'Cerrar' }
    }
  };
  const GEM = '<svg class="gn-gem" viewBox="-48 -48 96 96" aria-hidden="true"><polygon points="0,-44 38,-22 17,-10 0,-20" fill="#e6ccff"/><polygon points="38,-22 38,22 17,10 17,-10" fill="#b17cf0"/><polygon points="38,22 0,44 0,20 17,10" fill="#7a3fd0"/><polygon points="0,44 -38,22 -17,10 0,20" fill="#3e1a7a"/><polygon points="-38,22 -38,-22 -17,-10 -17,10" fill="#7a3fd0"/><polygon points="-38,-22 0,-44 0,-20 -17,-10" fill="#b17cf0"/><polygon points="0,-20 17,-10 17,10 0,20 -17,10 -17,-10" fill="#d9b8ff"/></svg>';
  const key = id => 'saku-gift-seen:' + id;
  const seen = id => { try { return localStorage.getItem(key(id)) === '1'; } catch (e) { return true; } };
  let open = false, waiting = null;

  function grimoire() { try { window.sakuNavGo('summon'); setTimeout(() => window.summonSelect && window.summonSelect(4), 250); } catch (e) {} }
  function render(event, id) {
    const w = T[event] && T[event][lang()]; if (!w || open) return;
    const d = document.createElement('dialog');
    d.id = 'giftNotice'; d.className = 'trade-dialog ln-dialog gn-dialog'; d.setAttribute('aria-labelledby', 'gnTitle'); d.setAttribute('data-noi18n', '');
    let snow = ''; for (let i = 0; i < 26; i++) snow += '<i style="left:' + (i * 37 % 100) + '%;top:' + (i * 53 % 94) + '%;--s:' + (2 + i % 4) + 'px;--o:' + (.25 + (i % 5) * .13).toFixed(2) + '"></i>';
    d.innerHTML = '<div class="ln-shell gn-shell"><span class="gn-snow" aria-hidden="true">' + snow + '</span>' +
      '<button type="button" class="ln-x" data-gn="close" aria-label="' + w.close + '">×</button>' +
      '<div class="gn-gift">' + GEM + '<b>+1</b></div>' +
      '<header class="ln-head gn-head"><span class="ln-kicker">' + w.kicker + '</span><h2 id="gnTitle">' + w.title + '</h2><p>' + w.text + '</p><span class="gn-by">' + w.by + '</span></header>' +
      '<div class="ln-actions"><button type="button" class="ln-sub" data-gn="close">' + w.later + '</button><button type="button" class="ln-ok" data-gn="go">' + w.ok + '</button></div></div>';
    document.body.appendChild(d); open = true;
    const finish = go => { try { d.close(); } catch (e) {} d.remove(); open = false; try { localStorage.setItem(key(id), '1'); } catch (e) {} if (go) grimoire(); };
    d.addEventListener('click', e => { const b = e.target.closest('[data-gn]'); if (b) finish(b.dataset.gn === 'go'); else if (e.target === d) finish(false); });
    d.addEventListener('cancel', e => { e.preventDefault(); finish(false); });
    try { d.showModal(); } catch (e) { d.setAttribute('open', ''); }
    const ok = d.querySelector('.ln-ok'); if (ok) ok.focus({ preventScroll: true });
  }
  // Attend qu'aucune autre fenêtre ne soit ouverte, et ne coupe jamais une partie ou une ouverture de booster.
  function busyNow() {
    const c = document.getElementById('sakuConsent'), s = document.querySelector('.screen.active');
    return !!document.querySelector('dialog[open]') || !!(c && c.offsetParent) || document.hidden || !!(s && !/^(homepage|gamesMenu|cardHome|collection|market|encyclopedia|quests|leaderboard|showcase|preferences|account|sakuFriends|sakuContest|referral)Screen$/.test(s.id));
  }
  window.sakuGiftNotice = function (n) {
    const ev = n && n.data && n.data.event, id = n && n.id;
    if (!ev || !T[ev] || !id || waiting || open || seen(id) || Date.now() > UNTIL[ev]) return;
    const tick = () => { if (busyNow()) { waiting = setTimeout(tick, 1500); return; } waiting = null; render(ev, id); };
    waiting = setTimeout(tick, 2500);
  };
  window.sakuGiftOpen = grimoire;
  window.sakuGiftGem = GEM;
})();
