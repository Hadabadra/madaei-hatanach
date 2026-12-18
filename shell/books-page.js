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

function buildBooksPageData(){
  const data = [];
  (dataCache.amoraim || []).forEach(e => { if (SFARIM_CATS.includes(e.cat)) data.push(e); });
  const lib = BOOKS_LIB || [];
  const authors = new Map();
  lib.forEach(b => {
    data.push({ name: b.title, aliases: [], cat: 'otz-books', role: (b.author ? '✍ ' + b.author : '') + (b.topics ? (b.author ? ' · ' : '') + b.topics : ''),
      methods: [{ explanation: 'בספריית אוצריא: ' + (b.path || '/').replace(/^\//, '').replace(/\//g, ' ← ') + '.' + (b.author ? ' מחבר: ' + b.author + '.' : '') }],
      note: '', __bookId: b.bookId });
    if (b.author) b.author.split(/\s*[,;]\s*|\s+ו(?=[א-ת]{2,}\s)/).filter(a => a.length > 1).forEach(a => { if (!authors.has(a)) authors.set(a, []); authors.get(a).push(b); });
  });
  [...authors.keys()].sort((a, b) => a.localeCompare(b, 'he')).forEach(a => {
    const books = authors.get(a);
    data.push({ name: a, aliases: [], cat: 'otz-authors', role: '📚 ' + books.length + ' ספרים בספרייה',
      methods: [{ explanation: 'ספריו בספריית אוצריא: ' + books.slice(0, 60).map(b => b.title).join(' · ') + (books.length > 60 ? ' · …' : '') }],
      note: '', __authorBooks: books.map(b => b.bookId) });
  });
  const cats = [
    { id: 'sd-ishim', num: 'א', label: 'מחברים — ״אישים״ שבסדר הדורות', blurb: 'הראשונים והאחרונים שנרשמו בחלק ״אישים״ שבספר ״סדר הדורות״ — מי היה ומה חיבר, בלשון הספר.' },
    { id: 'sd-sfarim', num: 'ב', label: 'ספרים — ״סדר ספרים״ שבסדר הדורות', blurb: 'הספרים שנרשמו בחלק ״סדר ספרים״ שבספר ״סדר הדורות״ — מי חיבר כל ספר ועל מה, בלשון הספר.' },
    { id: 'otz-books', num: 'ג', label: 'ספרי ספריית אוצריא', blurb: 'כל הספרים שבספרייה שלכם, עם המחבר והנושא כפי שרשומים בספרייה (גם קטלוגים חיצוניים שהוספתם, כמו היברובוקס ואוצר החכמה).' },
    { id: 'otz-authors', num: 'ד', label: 'מחברים בספריית אוצריא', blurb: 'כל המחברים הרשומים בספרייה, ולכל אחד — ספריו שבספרייה.' }
  ];
  return { data, cats };
}

function booksPageHeaderHTML(){
  const gates = [['tanakh', '📖', 'תנ״ך'], ['mishna', '📕', 'משנה'], ['bavli', '📚', 'בבלי'], ['yerushalmi', '📗', 'ירושלמי'], ['midrash', '📜', 'מדרשים'], ['parasha', '🕮', 'פרשת השבוע']];
  return `<div class="books-page-head" style="grid-column:1/-1;">
    <p class="panel-hint" style="margin:0 0 0.4em;">במה לומדים עכשיו? בחרו — ונציג את כל הערכים שיש להם מקור במה שתבחרו. למטה: ספרים ומחברים מ״סדר הדורות״ ומספריית אוצריא.</p>
    <div class="book-choice-grid bp-gates" style="margin-bottom:0.5em;grid-template-columns:repeat(auto-fill,minmax(9em,1fr));">${gates.map(g => `<button type="button" class="book-choice bp-gate" data-bp-gate="${g[0]}"><span class="bc-icon">${g[1]}</span><span class="bc-label">${g[2]}</span></button>`).join('')}
      <button type="button" class="book-choice bp-gate" data-bp-row="openPageRow"><span class="bc-icon">📖</span><span class="bc-label">הספר הפתוח</span></button>
      <button type="button" class="book-choice bp-gate" data-bp-row="libraryBookRow"><span class="bc-icon">🔎</span><span class="bc-label">ספר מהספרייה</span></button></div>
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
      if (entry && entry.__bookId && typeof entryModalInner !== 'undefined' && !entryModalInner.querySelector('.bp-open')){
        entryModalInner.insertAdjacentHTML('beforeend', `<p><button type="button" class="nf-btn bp-open" data-bp-book="${esc(entry.__bookId)}">📖 פתיחת הספר בספריית אוצריא</button></p>`);
      }
    } catch(_){}
    return r;
  };
  document.addEventListener('click', ev => {
    const b = ev.target && ev.target.closest && ev.target.closest('.bp-open');
    if (!b) return; ev.preventDefault();
    if (typeof openInReader === 'function') openInReader(b.dataset.bpBook, '');
  });
})();
