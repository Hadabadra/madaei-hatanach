/* מראה 2027 — סרגלים עליונים באייקונים בלבד (בקשת יוסי כהן, #571).
   פועל רק כש-<html data-look="2027">; במראה הקלאסי לא נוגע בכלום.
   הטקסט של כל כפתור נשאר בכפתור (מוסתר), ועובר ל-title ול-aria-label — כך קוראי מסך ומעבר עכבר עדיין מראים אותו. */
(function () {
  'use strict';
  const BARS = '.topbar, #guideViewBar, #talmudViewBar, #personalBar, #frameBar';
  const P = {   // קווים דקים בסגנון Fluent, 24×24
    back: '<path d="M9 5l7 7-7 7"/>',
    fwd: '<path d="M15 5l-7 7 7 7"/>',
    home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6 10v9h12v-9"/>',
    scan: '<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3"/><circle cx="12" cy="12" r="3.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    cube: '<path d="M12 3 4 7.5v9L12 21l8-4.5v-9z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>',
    print: '<path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="7" rx="1.5"/><path d="M7 14h10v6H7z"/>',
    save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
    map: '<path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/>',
    book: '<path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5v13c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z"/><path d="M12 6v13.5"/>',
    edit: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/>',
    star: '<path d="m12 4 2.4 5 5.4.7-4 3.8 1 5.4L12 16.3 7.2 19l1-5.4-4-3.8 5.4-.7z"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4 7 8 6 8-6"/>',
    flag: '<path d="M6 21V4M6 4h11l-2 4 2 4H6"/>',
    tree: '<circle cx="12" cy="5.5" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/><path d="M12 7.5v4M6 16v-2.5h12V16M12 11.5v2"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.2"/>'
  };
  // אימוג'י בתחילת כפתור → אייקון קווי
  const EMOJI = { '🖨': 'print', '💾': 'save', '🗺': 'map', '📖': 'book', '📚': 'book', '✏': 'edit', '🔎': 'search', '🔍': 'search',
    '⭐': 'star', '☆': 'star', '★': 'star', '📧': 'mail', '✉': 'mail', '🚩': 'flag', '🌳': 'tree', '☰': 'list', '✕': 'close', '❌': 'close',
    '➕': 'plus', '＋': 'plus', '+': 'plus', '🧊': 'cube', 'ℹ': 'info', '→': 'back', '←': 'fwd', '🏠': 'home' };
  const BY_ID = { guideBackBtn: 'home', talmudBackBtn: 'home', guideIdentifyBtn: 'scan', guideAddNewBtn: 'plus', guideMarotBtn: 'cube' };
  const svg = k => '<svg class="l27-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + P[k] + '</svg>';
  const on = () => document.documentElement.getAttribute('data-look') === '2027';

  function fix(b) {
    if (b.closest('#guideSearchWrap')) return;
    if (b.dataset.l27) { wrap(b, ''); return; }   // הטקסט מתחלף (״פתיחת/סגירת הסינון״) — עוטפים שוב
    const text = b.textContent.replace(/\s+/g, ' ').trim();
    const first = [...text][0] || '', rest = text.slice(first.length).trim();
    let key = BY_ID[b.id] || (b.classList.contains('hb-navbtn') ? (b.dataset.nav === '-1' ? 'back' : 'fwd') : null);
    const hasIcon = !!b.querySelector('svg, img');
    if (!key && !hasIcon && EMOJI[first]) key = EMOJI[first];
    const label = (key && EMOJI[first] && !BY_ID[b.id]) ? rest : text;
    if (!key && !hasIcon) return;   // כפתור טקסט בלבד בלי אייקון מתאים — משאירים כמו שהוא
    b.dataset.l27 = '1'; b.dataset.l27o = b.innerHTML;
    if (label) { if (!b.title) b.title = label; if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', label); }
    wrap(b, key && EMOJI[first] ? first : '');
    if (key && !hasIcon) b.insertAdjacentHTML('afterbegin', svg(key));
    else if (key && b.classList.contains('hb-navbtn')) b.insertAdjacentHTML('afterbegin', svg(key));
    b.classList.add('l27-ib');
  }
  // הטקסט נעטף כדי להסתיר אותו ב-CSS; האימוג'י שהוחלף מוסר
  function wrap(b, emoji) {
    [...b.childNodes].forEach(n => {
      if (n.nodeType !== 3 || !n.textContent.trim()) return;
      let t = n.textContent;
      if (emoji && t.trim().startsWith(emoji)) t = t.replace(emoji, '').trim();
      const s = document.createElement('span'); s.className = 'l27-lbl'; s.textContent = t; n.replaceWith(s);
      const l = b.textContent.replace(/\s+/g, ' ').trim(); if (l) { b.title = l; b.setAttribute('aria-label', l); }
    });
  }
  // #605: במעבר לקלאסי — הכפתורים חוזרים בדיוק כמו שהיו (עם האימוג'י והטקסט)
  function restore() { document.querySelectorAll('[data-l27o]').forEach(b => { b.innerHTML = b.dataset.l27o; delete b.dataset.l27o; delete b.dataset.l27; b.classList.remove('l27-ib'); }); }
  function scan() { if (!on()) { restore(); return; } document.querySelectorAll(BARS).forEach(bar => bar.querySelectorAll('button').forEach(fix)); }
  let q = 0; const later = () => { if (!q) q = requestAnimationFrame(() => { q = 0; scan(); }); };
  new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-look'] });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
})();
