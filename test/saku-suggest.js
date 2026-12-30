/* Sakugame — propositions sous un champ (Niche!, Bingo). Toucher une ligne ou Entrée choisit la fiche exacte, sans ambiguïté de nom.
   opt : { list() → fiches possibles, skip(e), pick(e), ready() } */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ok = u => /^(https:\/\/[^\s"'<>]+|data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+)$/i.test(String(u || ''));
  let uid = 0;
  window.SakuSuggest = function (input, opt) {
    const box = document.createElement('ul'), id = 'sg' + (++uid); box.className = 'sg'; box.id = id; box.hidden = true; box.setAttribute('role', 'listbox'); input.closest('form').appendChild(box);
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-controls', id); input.setAttribute('aria-expanded', 'false');
    let items = [], on = 0;
    function close() { items = []; box.hidden = true; box.innerHTML = ''; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
    function mark(scroll) { Array.from(box.children).forEach((li, i) => { li.setAttribute('aria-selected', i === on); if (i === on) { input.setAttribute('aria-activedescendant', li.id); if (scroll) li.scrollIntoView({ block: 'nearest' }); } }); }
    function place() { // jamais sous le clavier
      const r = input.getBoundingClientRect(), vk = navigator.virtualKeyboard, vv = window.visualViewport, h = Math.min(vv ? vv.height + vv.offsetTop : innerHeight, innerHeight - (vk && vk.boundingRect ? vk.boundingRect.height : 0)); box.style.maxHeight = Math.max(104, Math.min(330, h - r.bottom - 14)) + 'px';
    }
    function update() {
      const l = opt.ready && !opt.ready() ? null : opt.list(); if (!l || !input.value.trim()) return close();
      items = window.WordbombCore.suggest(l, input.value, 6, opt.skip); on = items.length && items[0].ser ? -1 : 0; if (!items.length) return close();
      box.innerHTML = items.map((x, i) => '<li role="option" id="' + id + '-' + i + '" data-n="' + i + '"><span class="sg-pic">' + (ok(x.e.img) ? '<img src="' + esc(x.e.img) + '" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '</span><span class="sg-t"><b>' + esc(x.e.name) + '</b><small>' + esc([x.as, x.e.series].filter(Boolean).join(', ')) + '</small></span></li>').join('');
      box.hidden = false; box.scrollTop = 0; input.setAttribute('aria-expanded', 'true'); mark(); place();
    }
    const choose = i => { const x = items[i]; if (!x) return; close(); opt.pick(x.e); };
    input.addEventListener('input', update); input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) close(); }, 150));
    input.addEventListener('keydown', e => {
      if (box.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); on = e.key === 'ArrowDown' ? (on + 1) % items.length : (on > 0 ? on : items.length) - 1; mark(true); } else if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    box.addEventListener('mousedown', e => e.preventDefault()); // le clavier reste ouvert
    box.addEventListener('click', e => { const li = e.target.closest('[data-n]'); e.stopPropagation(); if (li) choose(Number(li.dataset.n)); });
    if (navigator.virtualKeyboard && navigator.virtualKeyboard.addEventListener) navigator.virtualKeyboard.addEventListener('geometrychange', () => { if (!box.hidden) place(); });
    return { close, current: () => (box.hidden ? null : (items[on] || {}).e || null) };
  };
})();
