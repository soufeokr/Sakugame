/* Sakugame — notifications que l'on efface en les faisant glisser sur le côté (doigt ou souris), et saisie de la discussion au clavier du téléphone. */
(function () {
  'use strict';
  const SEL = '.notification-message,.notif-toast,.wb-msg';
  let el = null, x0 = 0, y0 = 0, dx = 0, t0 = 0, id = 0, moved = false;
  const reset = () => { if (el) { el._held = false; el.classList.remove('saku-swiping'); } el = null; };
  function dismiss(n, dir) {
    n.classList.remove('saku-swiping'); n.classList.add('saku-swipe-out'); n.style.transform = 'translateX(' + dir * (n.offsetWidth + 60) + 'px)'; n.style.opacity = '0';
    setTimeout(() => { if (n.classList.contains('wb-msg')) { n.textContent = ''; n.classList.remove('saku-swipe-out'); n.style.transform = n.style.opacity = ''; } else n.remove(); }, 190);
  }
  document.addEventListener('pointerdown', e => {
    const n = e.target.closest && e.target.closest(SEL); if (!n || e.button) return;
    el = n; x0 = e.clientX; y0 = e.clientY; dx = 0; t0 = Date.now(); id = e.pointerId; moved = false; n._held = true; n.classList.remove('saku-swipe-back');
  });
  document.addEventListener('pointermove', e => {
    if (!el || e.pointerId !== id) return; dx = e.clientX - x0;
    if (!moved) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - y0)) return; moved = true; el.classList.add('saku-swiping'); try { el.setPointerCapture(id); } catch (x) {} }
    el.style.transform = 'translateX(' + dx + 'px)'; el.style.opacity = String(Math.max(.15, 1 - Math.abs(dx) / (el.offsetWidth * .9)));
  });
  function end(e) {
    if (!el || e.pointerId !== id) return; const n = el, fast = Math.abs(dx) > 28 && Math.abs(dx) / Math.max(1, Date.now() - t0) > .45, go = moved && e.type === 'pointerup' && (fast || Math.abs(dx) > Math.min(110, n.offsetWidth * .32)), was = moved; reset();
    if (go) dismiss(n, dx < 0 ? -1 : 1); else if (was) { n.classList.add('saku-swipe-back'); n.style.transform = ''; n.style.opacity = ''; }
  }
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  // Un glissement ne doit pas déclencher le bouton « Rejoindre » d'une invitation.
  document.addEventListener('click', e => { if (moved && e.target.closest && e.target.closest(SEL)) { e.preventDefault(); e.stopPropagation(); } moved = false; }, true);

  const inp = document.getElementById('chatOverlayInput'); if (!inp) return;
  inp.setAttribute('enterkeyhint', 'send'); inp.setAttribute('autocomplete', 'off');
  // Le bouton « Envoyer » ne referme pas le clavier.
  const send = inp.parentNode.querySelector('button'); if (send) send.addEventListener('mousedown', e => e.preventDefault());
  // Téléphone qui n'annonce pas la taille de son clavier : on lui réserve un peu moins de la moitié de l'écran.
  inp.addEventListener('focus', () => setTimeout(() => {
    if (document.activeElement !== inp || navigator.virtualKeyboard || !matchMedia('(max-width:900px) and (pointer:coarse)').matches) return;
    if (innerHeight - (window.visualViewport ? visualViewport.height : innerHeight) < 60) document.documentElement.style.setProperty('--kb', Math.round(innerHeight * .46) + 'px');
  }, 700));
  inp.addEventListener('blur', () => setTimeout(() => { if (typeof sakuKbApply === 'function' && document.activeElement !== inp) sakuKbApply(); }, 320));
})();
