// 7.6.0 (#1061) — ״ספרים וסופרים״: מדריך משלו במקום ״בחירת ספר״.
// למעלה — כפתורי הבחירה שהיו בבורר (תנ״ך, משנה, בבלי, ירושלמי, מדרשים, פרשה, ספר פתוח, ספר מהספרייה).
// למטה, כמו בכל מדריך: מחברים וספרים מ״סדר הדורות״ (הועברו לכאן מ״אנשים מהתלמוד״ — הם אינם מן התלמוד),
// וכל ספרי ספריית אוצריא ומחבריהם, כפי שהם רשומים בספרייה של המשתמש (library.getTree), כולל קטלוגים חיצוניים שהוספו לה.
// אין להפוך ל-type="module". נטען אחרי dorot-sd-ui.js.

const BOOKS_PAGE_ID = 'sfarim';
const SFARIM_CATS = ['sd-ishim', 'sd-sfarim'];
let BOOKS_LIB = null;        // [{title, bookId, author, topics, path}] — נטען פעם אחת בשיחה
let booksLibLoading = null;

function booksPageOpen(){ return typeof currentGuideCat !== 'undefined' && currentGuideCat && currentGuideCat.id === BOOKS_PAGE_ID; }

async function loadLibraryBooks(){
  if (BOOKS_LIB) return BOOKS_LIB;
  if (booksLibLoading) return booksLibLoading;
  booksLibLoading = (async () => {
    const out = [];
    if (!(window.Otzaria && Otzaria.call)) return (BOOKS_LIB = out);
    const walk = (node, path) => {
      (node.books || []).forEach(b => out.push({ title: b.title || b.bookId, bookId: b.bookId || b.title, author: (b.author || '').trim(), topics: (b.topics || '').trim(), path: node.path || path || '' }));
      (node.categories || []).forEach(c => walk(c, c.path));
    };
    try {
      const top = await Otzaria.call('library.getTree', { includeBooks: false });
      const t = top && (top.data || top);
      const cats = (t && t.categories) || [];
      for (const c of cats){
        try { const r = await Otzaria.call('library.getTree', { path: c.path, includeBooks: true }); const d = r && (r.data || r); if (d) walk(d, c.path); } catch(_){}
      }
      if (!cats.length && t) walk(t, '/');
    } catch(_){}
    BOOKS_LIB = out;
    return out;
  })();
  return booksLibLoading;
}

// 7.10.0 (#1068): שתי קטגוריות בלבד — ספרים, מחברים — מאוחדות משני המקורות (״סדר הדורות״ וספריית אוצריא) בלי כפילויות.
// התאמה לפי שם ״רופף״ (looseHeb, בלי ״ר׳/רבי/רב״ בתחילת שם מחבר). לכל כרטיס: המקורות, המחבר, הנושא, המקום בספרייה, לשון סדר הדורות,
// פתיחה באוצריא כשהספר בספרייה, וחיפוש בהיברובוקס. סינון לפי מקור — בכפתורים שבראש הדף (BOOKS_SRC).
let BOOKS_SRC = 'all';   // all | sd | lib
// מפתח האיחוד: בלי ניקוד, גרשיים וסימנים, אותיות סופיות כרגילות, ובלי ״ר׳/רבי/רבינו״ — אבל בלי להשמיט ו/י (כדי לא לאחד ספרים שונים)
const bpKey = s => String(s || '').replace(/[\u0591-\u05C7]/g, '').replace(/ד?ר(בי|בינו|בנו)?['׳]?\s*(?=[א-ת])/g, m => /^ד/.test(m) ? 'ד' : '').replace(/["״׳'`.,()\-־–]/g, ' ')
  .replace(/[ךםןףץ]/g, c => ({'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'})[c]).replace(/\s+/g, ' ').trim();
function buildBooksPageData(){
  const books = new Map(), authors = new Map(), lib = BOOKS_LIB || [];
  const add = (map, key, mk) => { if (!key) return null; if (!map.has(key)) map.set(key, mk()); return map.get(key); };
  (dataCache.amoraim || []).forEach(e => {
    if (!SFARIM_CATS.includes(e.cat)) return;
    const isBook = e.cat === 'sd-sfarim', map = isBook ? books : authors;
    // #1083: מחבר מסדר הדורות בצורת ״רמב״ם, רבינו משה בר מיימן״ — המפתח לפי השם הקצר, כדי שיתאחד עם ״רמב״ם״ שבספרייה
    const k = bpKey(isBook ? e.name : String(e.name).split(',')[0]), had = map.has(k);
    const c = add(map, k, () => Object.assign({}, e, { cat: isBook ? 'books' : 'authors', __src: new Set(), __lib: [], aliases: (e.aliases || []).slice(), midrash: (e.midrash || []).slice() }));
    if (had && c !== e) (e.midrash || []).forEach(m => c.midrash.push(m));   // אותו שם פעמיים בסדר הדורות — כרטיס אחד, כל הערכים בו
    c.__src.add('sd');
  });
  lib.forEach(b => {
    const c = add(books, bpKey(b.title), () => ({ name: b.title, aliases: [], cat: 'books', __src: new Set(), __lib: [], methods: [], note: '' }));
    c.__src.add('lib'); c.__lib.push(b); if (!c.__bookId) c.__bookId = b.bookId;
    if (b.author) b.author.split(/\s*[,;]\s*|\s+ו(?=[א-ת]{2,}\s)/).filter(x => x.length > 1).forEach(an => {
      const a = add(authors, bpKey(an), () => ({ name: an, aliases: [], cat: 'authors', __src: new Set(), __lib: [], methods: [], note: '' }));
      a.__src.add('lib'); a.__lib.push(b);
    });
  });
  const SRC = { sd: 'סדר הדורות', lib: 'ספריית אוצריא' }, data = [];
  const finish = (c, isBook) => {
    if (BOOKS_SRC !== 'all' && !c.__src.has(BOOKS_SRC)) return;
    const srcs = [...c.__src].map(x => SRC[x]).join(' + ');
    const lb = c.__lib[0], ex = [];
    ex.push('מקור: ' + srcs + '.');
    if (isBook && lb){ if (lb.author) ex.push('מחבר: ' + lb.author + '.'); if (lb.topics) ex.push('נושא: ' + lb.topics + '.'); ex.push('בספריית אוצריא: ' + (lb.path || '/').replace(/^\//, '').replace(/\//g, ' ← ') + '.'); }
    if (!isBook && c.__lib.length) ex.push('ספריו בספריית אוצריא: ' + c.__lib.length + ' (ברשימה הלחיצה למטה).');
    if (c.__src.has('sd')) ex.push('לשון ״סדר הדורות״ מובאת למטה; ״📜 בסדר הדורות״ פותח את הערך בספר.');
    ex.push('שנת הדפסה, מקום ומשפחה — כשהם כתובים בלשון המקור; אין להם עדיין שדה נפרד.');
    const role = (isBook ? '📕 ספר' : '✍ מחבר') + ' · ' + srcs + (isBook && lb && lb.author ? ' · ' + lb.author : '') + (!isBook && c.__lib.length ? ' · ' + c.__lib.length + ' ספרים בספרייה' : '');
    const o = Object.assign({}, c, { role, methods: [{ explanation: ex.join(' ') }], __hb: 'https://hebrewbooks.org/home.aspx?search=' + encodeURIComponent(c.name) });
    // #1083: קישורים בין ספר למחבריו ובין מחבר לספריו — לכרטיס שלהם בעמוד הזה
    if (isBook && lb && lb.author) o.__authors = Array.from(new Set(c.__lib.map(b => b.author).filter(Boolean).join(', ')
      .split(/\s*[,;]\s*|\s+ו(?=[א-ת]{2,}\s)/).filter(x => x.length > 1).map(an => { const a = authors.get(bpKey(an)); return a ? a.name : null; }).filter(Boolean)));
    if (!isBook && c.__lib.length) o.__books = Array.from(new Set(c.__lib.map(b => { const k = books.get(bpKey(b.title)); return k ? k.name : null; }).filter(Boolean)));
    delete o.__src; delete o.__lib; data.push(o);
  };
  [...books.values()].sort((a, b) => a.name.localeCompare(b.name, 'he')).forEach(c => finish(c, true));
  [...authors.values()].sort((a, b) => a.name.localeCompare(b.name, 'he')).forEach(c => finish(c, false));
  // קישור רק לכרטיס שמוצג בסינון הנוכחי
  const shown = new Set(data.map(x => x.name));
  data.forEach(x => { if (x.__authors) x.__authors = x.__authors.filter(n => shown.has(n) && n !== x.name); if (x.__books) x.__books = x.__books.filter(n => shown.has(n) && n !== x.name); });
  const cats = [
    { id: 'books', num: 'א', label: 'ספרים', blurb: 'כל הספרים — מ״סדר ספרים״ שבסדר הדורות ומספריית אוצריא שלכם (כולל קטלוגים חיצוניים), מאוחדים: ספר שמופיע בשניהם — כרטיס אחד.' },
    { id: 'authors', num: 'ב', label: 'מחברים', blurb: 'כל המחברים — מ״אישים״ שבסדר הדורות ומספריית אוצריא, מאוחדים, ולכל אחד ספריו שבספרייה.' }
  ];
  return { data, cats };
}

function booksPageHeaderHTML(){
  const gates = [['tanakh', '📖', 'תנ״ך'], ['mishna', '📕', 'משנה'], ['bavli', '📚', 'בבלי'], ['yerushalmi', '📕', 'ירושלמי'], ['midrash', '📜', 'מדרשים'], ['parasha', '🕮', 'פרשת השבוע'], ['leshon', '🔤', 'דקדוק ולשון']];
  return `<div class="books-page-head" style="grid-column:1/-1;">
    <p class="panel-hint" style="margin:0 0 0.4em;">במה לומדים עכשיו? בחרו — ונציג את כל הערכים שיש להם מקור במה שתבחרו. למטה: ספרים ומחברים מ״סדר הדורות״ ומספריית אוצריא.</p>
    <div class="book-choice-grid bp-gates" style="margin-bottom:0.5em;grid-template-columns:repeat(auto-fill,minmax(9em,1fr));">${gates.map(g => `<button type="button" class="book-choice bp-gate" data-bp-gate="${g[0]}"><span class="bc-icon">${g[1]}</span><span class="bc-label">${g[2]}</span></button>`).join('')}
      <button type="button" class="book-choice bp-gate" data-bp-row="openPageRow"><span class="bc-icon">📖</span><span class="bc-label">הספר הפתוח</span></button>
      <button type="button" class="book-choice bp-gate" data-bp-row="libraryBookRow"><span class="bc-icon">🔎</span><span class="bc-label">ספר מהספרייה</span></button></div>
    <div class="bp-src" style="display:flex;gap:0.4em;flex-wrap:wrap;margin:0 0 0.5em;align-items:center;"><span class="mini-note">מקור:</span>${[['all', 'הכל'], ['sd', 'סדר הדורות'], ['lib', 'ספריית אוצריא']].map(x => `<button type="button" class="nf-btn ${BOOKS_SRC === x[0] ? '' : 'secondary'}" data-bp-src="${x[0]}" style="padding:0.2em 0.8em;">${x[1]}</button>`).join('')}</div>
    ${BOOKS_LIB ? '' : '<p class="mini-note" id="booksLibNote">⏳ טוען את רשימת ספרי הספרייה…</p>'}
  </div>`;
}

async function openBooksPage(){
  const am = CATEGORIES.find(c => c.id === 'amoraim');
  if (am && !dataCache.amoraim) { try { await loadGuideData(am); } catch(_){} }
  const show = () => {
    const { data, cats } = buildBooksPageData();
    const cat = { id: BOOKS_PAGE_ID, label: 'ספרים וסופרים', icon: '📚', noIdentify: true, virtual: true };
    dataCache[cat.id] = typeof applyStoredEdits === 'function' ? applyStoredEdits(cat.id, data) : data;
    catsCache[cat.id] = cats;
    imagesCache[cat.id] = imagesCache[cat.id] || {};
    return openGuide(cat, null);
  };
  const r = await show();
  if (!BOOKS_LIB) loadLibraryBooks().then(() => { if (booksPageOpen()) show(); }).catch(() => {});
  return r;
}

// #1061: צורה ״רופפת״ של מילה לחיפוש סלחני — בלי ו/י/א שאינן בראש מילה, בלי כפילות אותיות, אותיות סופיות כרגילות
function looseHeb(s){
  return String(s || '')
    .replace(/[\u0591-\u05C7]/g, '')
    .replace(/[״׳"'`\-־–.,()]/g, ' ')
    .replace(/[ךםןףץ]/g, c => ({'ך':'כ','ם':'מ','ן':'נ','ף':'פ','ץ':'צ'})[c])
    .split(/\s+/).filter(Boolean)
    .map(w => w[0] + w.slice(1).replace(/[ויא]/g, '').replace(/(.)\1+/g, '$1'))
    .join(' ');
}

(function(){
  // הכרטיס בעמוד הבית: ״בחירת ספר״ ← ״ספרים וסופרים״
  const card = document.getElementById('bookChooserCard');
  if (card){
    const l = card.querySelector('.label'); if (l) l.textContent = 'ספרים וסופרים';
    card.addEventListener('click', ev => { ev.stopImmediatePropagation(); ev.preventDefault(); openBooksPage(); }, true);
  }
  document.querySelectorAll('.vs-icons figcaption').forEach(f => { if (f.textContent === 'בחירת ספר') f.textContent = 'ספרים וסופרים'; });

  document.addEventListener('click', ev => {
    const g = ev.target && ev.target.closest && ev.target.closest('.bp-gate');
    if (!g) return;
    ev.preventDefault();
    if (g.dataset.bpGate === 'leshon'){ ev.preventDefault(); if (window.MHKliPage) MHKliPage('', '', 'books'); return; }   // 7.23.0 (#1149)
    const sel = g.dataset.bpGate ? `#bookChooserOverlay [data-gate="${g.dataset.bpGate}"]` : '#' + g.dataset.bpRow;
    const b = document.querySelector(sel);
    if (b) { b.hidden = false; b.click(); }
  });

  const _render = renderGuideGrid;
  renderGuideGrid = function(filterText){
    // ״אנשים מהתלמוד״: המחברים והספרים מ״סדר הדורות״ עברו ל״ספרים וסופרים״ — מוסתרים כאן (הנתונים עצמם נשארים לזיהוי)
    if (typeof currentGuideCat !== 'undefined' && currentGuideCat && currentGuideCat.id === 'amoraim' && Array.isArray(currentGuideData) && currentGuideData.some(e => SFARIM_CATS.includes(e.cat))){
      currentGuideData = currentGuideData.filter(e => !SFARIM_CATS.includes(e.cat));
      if (catsCache.amoraim) catsCache.amoraim = catsCache.amoraim.filter(c => !SFARIM_CATS.includes(c.id));
    }
    // #1061: חיפוש סלחני לכתיב בדף ״ספרים וסופרים״ — מלא/חסר (ו/י באמצע מילה), אותיות סופיות, גרשיים ומקפים
    if (booksPageOpen() && filterText && typeof normalizeHeb === 'function'){
      const _norm = normalizeHeb;
      normalizeHeb = s => looseHeb(_norm(s));
      try { _render(filterText); } finally { normalizeHeb = _norm; }
    } else _render(filterText);
    if (booksPageOpen()) guideGrid.insertAdjacentHTML('afterbegin', booksPageHeaderHTML());
  };

  const _open = openEntryDetail;
  openEntryDetail = function(entry){
    const r = _open.apply(this, arguments);
    try {
      if (entry && entry.__hb && typeof entryModalInner !== 'undefined' && !entryModalInner.querySelector('.bp-hb')){
        entryModalInner.insertAdjacentHTML('beforeend', `<p><button type="button" class="nf-btn secondary bp-hb" data-bp-url="${esc(entry.__hb)}">🔎 חיפוש בהיברובוקס</button></p>`);
      }
      // #1083: ספר ← מחבריו, מחבר ← ספריו — לחיצה פותחת את הכרטיס (ומשם ״📖 פתיחת הספר״)
      if (entry && (entry.__authors || entry.__books) && typeof entryModalInner !== 'undefined' && !entryModalInner.querySelector('.bp-links')){
        const lk = n => `<a href="#" class="xlink bp-goto" data-bp-name="${esc(n).replace(/"/g, '&quot;')}">${esc(n)}</a>`;   // שמות עם גרשיים (רמב״ם/רמב"ם)
        const a = entry.__authors || [], b = entry.__books || [];
        const html = (a.length ? `<p><b>✍ ${a.length > 1 ? 'המחברים' : 'המחבר'}:</b> ${a.map(lk).join(' · ')}</p>` : '')
          + (b.length ? `<p><b>📕 ספריו (${b.length}):</b> ${b.slice(0, 120).map(lk).join(' · ')}${b.length > 120 ? ' · …' : ''}</p>` : '');
        if (html) entryModalInner.insertAdjacentHTML('beforeend', `<div class="bp-links">${html}</div>`);
      }
      if (entry && entry.__bookId && typeof entryModalInner !== 'undefined' && !entryModalInner.querySelector('.bp-open')){
        entryModalInner.insertAdjacentHTML('beforeend', `<p><button type="button" class="nf-btn bp-open" data-bp-book="${esc(entry.__bookId)}">📖 פתיחת הספר בספריית אוצריא</button></p>`);
      }
    } catch(_){}
    return r;
  };
  document.addEventListener('click', ev => {
    const g = ev.target && ev.target.closest && ev.target.closest('.bp-goto');
    if (g){ ev.preventDefault(); if (typeof openEntryCardByName === 'function') openEntryCardByName(g.dataset.bpName); return; }
    const b = ev.target && ev.target.closest && ev.target.closest('.bp-open');
    if (!b) return; ev.preventDefault();
    if (typeof openInReader === 'function') openInReader(b.dataset.bpBook, '');
  });
})();

// 7.10.0 (#1068): סינון לפי מקור, וחיפוש בהיברובוקס
document.addEventListener('click', ev => {
  const s = ev.target && ev.target.closest && ev.target.closest('[data-bp-src]');
  if (s){ ev.preventDefault(); BOOKS_SRC = s.dataset.bpSrc; openBooksPage(); return; }
  const u = ev.target && ev.target.closest && ev.target.closest('[data-bp-url]');
  if (u){ ev.preventDefault(); const url = u.dataset.bpUrl; if (window.hbOpenExternal) window.hbOpenExternal(url); else if (window.Otzaria && Otzaria.call) Otzaria.call('app.openUrl', { url }).catch(() => window.open(url, '_blank', 'noopener')); else window.open(url, '_blank', 'noopener'); }
});
