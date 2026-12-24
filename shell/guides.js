// תצוגת המדריך: רפרנסי DOM, תמונות, צ׳יפים, רשת הכרטיסים ופתיחה/סגירה.
// נוצר בפיצול router.js (גרסה 2.11.2). המקור: shell/router.js שורות 369-399, 460-620, 1408-1452.
// אין להפוך ל-type="module" — כל הקבצים חולקים scope גלובלי אחד.

// ---- UI ----

const landing = document.getElementById('landing');
const frameWrap = document.getElementById('frameWrap');
const guideFrame = document.getElementById('guideFrame');
const frameTitle = document.getElementById('frameTitle');
const backBtn = document.getElementById('backBtn');
const resultsOverlay = document.getElementById('resultsOverlay');
const resultsList = document.getElementById('resultsList');
const resultsQuote = document.getElementById('resultsQuote');
const closeResults = document.getElementById('closeResults');
const noResults = document.getElementById('noResults');

// ==== רינדור מדריך ילידי, בלי iframe ====
// ניסינו קודם iframe (עם ניווט ל-view.html) וגם ניווט מלא של החלון - שניהם נכשלו
// בפועל בתוך אוצריא (עמוד לבן / שגיאת טעינה). לכן כל תצוגת מדריך נבנית ישירות
// כאן, בתוך index.html עצמו, מהנתונים שכבר נטענים דרך ה-iframe הנסתר (loadGuideData) -
// כך שקריאות ל-Otzaria (פתיחת ספר, שליחת מייל וכו') תמיד רצות מהעמוד הראשי עצמו.
const guideView = document.getElementById('guideView');
const guideViewTitle = document.getElementById('guideViewTitle');
const guideSearchBox = document.getElementById('guideSearchBox');
const guideGrid = document.getElementById('guideGrid');
const guideBackBtn = document.getElementById('guideBackBtn');
const guideAddNewBtn = document.getElementById('guideAddNewBtn');
const entryOverlay = document.getElementById('entryOverlay');
const entryModalInner = document.getElementById('entryModalInner');
const entryCloseBtn = document.getElementById('entryCloseBtn');

let currentGuideData = [];
let currentGuideCat = null;


// תמונות מוטבעות (CARD_IMAGES) - נטענות יחד עם ה-DATA דרך אותו iframe נסתר, ונשמרות
// ב-imagesCache. לא כל מדריך משתמש בזה (מקומות למשל - יש לו מפה בפני עצמה; צומח - היה
// מביא תמונות חי מוויקיפדיה, לא הוטמע כאן).
function lookupEntryImage(entry, catId){
  // 6.8.0 — ערך קישור בעמוד מסכת: התמונה של ערך היעד במדריך שלו
  if (entry && entry.masechet && entry.link && entry.link.cat !== catId && dataCache[entry.link.cat]){
    const t = dataCache[entry.link.cat].find(e => e.name === entry.link.entry);
    if (t) return lookupEntryImage(t, entry.link.cat);
  }
  const images = imagesCache[catId] || {};
  if (entry.img && images[entry.img]) return images[entry.img];
  const wiki = entry.methods && entry.methods[0] && entry.methods[0].wiki;
  if (wiki && images[wiki]) return images[wiki];
  return null;
}
function lookupEntryGallery(entry, catId){
  const images = imagesCache[catId] || {};
  return (entry.gallery || []).map(k => images[k]).filter(Boolean);
}

// לחלק מהמדריכים (בעיקר צומח, כפי שהיה במקור) אין תמונות מוטבעות בכלל - הן נטענות
// באופן חי מוויקיפדיה לפי שם הערך המדעי (methods[0].wiki), בדיוק כמו שהמדריך המקורי
// עשה. זה דורש רשת (לא קובץ מקומי), אז זו הרחבה בלבד - אם זה נכשל, פשוט לא מוצגת תמונה.
const wikiThumbCache = {};
function fetchWikiThumbnail(title){
  if (!title) return Promise.resolve(null);
  if (wikiThumbCache[title] !== undefined) return Promise.resolve(wikiThumbCache[title]);
  return fetch('https://he.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title))
    .then(r => r.ok ? r.json() : null)
    .then(data => {
      const src = data && data.thumbnail && data.thumbnail.source;
      wikiThumbCache[title] = src || null;
      return wikiThumbCache[title];
    })
    .catch(() => { wikiThumbCache[title] = null; return null; });
}

// 7.2.0 (#1024): כרטיסיות מוארכות (הגדרות ← כרטיסיות במדריך) — ההסבר המלא והזיהוי המודרני
// מוצגים בכרטיסייה עצמה; פסוקים, מקורות וקישורים — בפתיחת הכרטיס.
function longCardExtra(entry, desc){
  if (typeof uiPrefs === 'undefined' || uiPrefs.cardsLong !== 'long') return '';
  const clean = t => { t = String(t || ''); if (typeof stripIssueNotes === 'function') t = stripIssueNotes(t); return t.replace(/\(\[#\d+\]\([^)]*\)\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim(); };
  const rows = [];
  (entry.methods || []).forEach(m => {
    if (!m) return;
    if (m.modern) rows.push(['זיהוי מודרני', m.modern]);
    else if (/מודרני|היום/.test(m.label || '') && m.explanation) rows.push([m.label, m.explanation]);
  });
  const seen = new Set(), uniq = rows.filter(r => { const k = clean(r[1]); if (!k || seen.has(k) || k === clean(desc)) return false; seen.add(k); return true; }).slice(0, 2);
  if (!uniq.length) return '';
  return '<div class="entry-card-long">' + uniq.map(r => '<div class="ecl-row"><b>' + esc(r[0]) + ':</b> ' + esc(clean(r[1])) + '</div>').join('') + '</div>';
}
function entryCardHTML(entry, idx){
  // "אנשים מהתלמוד" — כותרת המשנה היא תקופה+דור ("תנא · דור ד׳"), שאין לו
  // מקבילה בשדות של שאר המדריכים.
  const roleDor = [entry.role, entry.dor].filter(Boolean).join(' · ');
  const sub = entry.tribe || entry.region || roleDor
    || (entry.methods && entry.methods[0] && entry.methods[0].confidence) || '';
  let desc = entry.explanation || (entry.methods && entry.methods[0] && entry.methods[0].explanation) || entry.note || '';
  if (typeof stripIssueNotes === 'function') desc = stripIssueNotes(desc);   // #891 — בלי ״לפי בקשה בגיט״ בתצוגה המקדימה
  const img = currentGuideCat ? lookupEntryImage(entry, currentGuideCat.id) : null;
  const wikiTitle = !img && entry.methods && entry.methods[0] && entry.methods[0].wiki;
  const imgSrc = img || entry.customImage;
  return maskDivineName(`<div class="entry-card" data-idx="${idx}">
    ${imgSrc ? `<div class="entry-card-img"><img src="${imgSrc}" alt="${esc(entry.name)}" loading="lazy"></div>`
       : (wikiTitle ? `<div class="entry-card-img" data-wiki-lazy="${esc(wikiTitle)}"></div>` : '')}
    <div class="entry-card-name">${esc(entry.name)}${entry.__added ? ' <span class="edited-badge" title="נוסף על ידכם במכשיר זה">➕</span>' : (entry.__edited ? ' <span class="edited-badge" title="נערך על ידכם במכשיר זה">✏️</span>' : '')}</div>
    ${sub ? `<div class="entry-card-sub">${esc(sub)}</div>` : ''}
    ${desc ? `<div class="entry-card-desc">${esc(desc)}</div>` : ''}
    ${longCardExtra(entry, desc)}
  </div>`);
}

// 7.23.0 (#1147): תצוגת טבלה — שם, תמונה, הסבר וזיהוי מודרני. לחיצה על השם פותחת את הכרטיס (בחלונית הצד)
function guideTableOn(){ return typeof uiPrefs !== 'undefined' && uiPrefs.guideView === 'table'; }
function entryModernText(entry){
  const clean = t => { t = String(t || ''); if (typeof stripIssueNotes === 'function') t = stripIssueNotes(t); return t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').trim(); };
  const a = [entry.identification];
  (entry.methods || []).forEach(m => { if (!m) return; if (m.modern) a.push(m.modern); else if (/מודרני|היום/.test(m.label || '')) a.push(m.explanation); });
  return [...new Set(a.map(clean).filter(Boolean))].slice(0, 2).join(' · ');
}
function entryRowHTML(entry){
  const sub = entry.tribe || entry.region || [entry.role, entry.dor].filter(Boolean).join(' · ');
  let desc = entry.explanation || (entry.methods && entry.methods[0] && entry.methods[0].explanation) || entry.note || '';
  if (typeof stripIssueNotes === 'function') desc = stripIssueNotes(desc);
  const img = (currentGuideCat ? lookupEntryImage(entry, currentGuideCat.id) : null) || entry.customImage;
  const wiki = !img && entry.methods && entry.methods[0] && entry.methods[0].wiki, mod = entryModernText(entry);
  return maskDivineName(`<tr class="entry-card"><td class="c-name"><button type="button" class="gt-name">${esc(entry.name)}</button>${sub ? `<small>${esc(sub)}</small>` : ''}</td>`
    + `<td class="c-img">${img ? `<img src="${img}" alt="" loading="lazy">` : (wiki ? `<div class="entry-card-img" data-wiki-lazy="${esc(wiki)}"></div>` : '')}</td>`
    + `<td class="c-desc">${esc(desc)}</td><td class="c-mod">${esc(mod === desc ? '' : mod)}</td></tr>`);
}
function guideItemsHTML(items){
  if (!guideTableOn()) return items.map(e => entryCardHTML(e)).join('');
  return `<div class="gt-wrap"><table class="gt"><thead><tr><th>שם</th><th>תמונה</th><th>הסבר</th><th>זיהוי מודרני</th></tr></thead><tbody>${items.map(entryRowHTML).join('')}</tbody></table></div>`;
}
function lazyLoadWikiThumbnails(container){
  const targets = container.querySelectorAll('[data-wiki-lazy]');
  if (!targets.length) return;
  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      obs.unobserve(entry.target);
      const el = entry.target;
      fetchWikiThumbnail(el.dataset.wikiLazy).then(src => {
        if (src) el.innerHTML = `<img src="${src}" alt="" loading="lazy">`;
        else el.remove();
      });
    });
  }, { rootMargin: '200px' });
  targets.forEach(el => io.observe(el));
}

// 3.2.1 — ריבוי בחירה. Set ריק פירושו 'הכל'; כל צ׳יפ מתווסף/מוסר בלחיצה.
// נשמר כ-Set ולא כמחרוזת כדי שאפשר יהיה לבחור כמה קטגוריות יחד.
let activeGuideChips = new Set();
function chipSelected(id){ return activeGuideChips.size === 0 || activeGuideChips.has(id); }
// 6.26.0 (#873): ערך יכול להופיע גם בקטגוריה נוספת (xcats) — למשל מלך מואב בספר במדבר וגם ב״אומות העולם״
function inGuideCat(e, id){ return e.cat === id || (Array.isArray(e.xcats) && e.xcats.includes(id)); }
function chipsAreAll(){ return activeGuideChips.size === 0; }
const guideChips = document.getElementById('guideChips');

// ---- אפשרויות הסינון, כפי שהן בתוסף ״אישים בתנ״ך״ (2.12.0) ----
// שלוש שורות: קטגוריה (הצ׳יפים שהיו כאן מאז ומתמיד) · תקופה · א-ב. ״תקופה״ נשענת
// על השדה era שב-CATS, שקיים רק במדריך אישים — ולכן השורה מוסתרת בשאר המדריכים,
// בדיוק כמו שהיא לא קיימת שם. ב״ביוגרפיות״ אין סינון בכלל ולא הועתק ממנו דבר.
const guideFilters = document.getElementById('guideFilters');
const guideFiltersToggle = document.getElementById('guideFiltersToggle');
const guideFiltersSummary = document.getElementById('guideFiltersSummary');
const guideEraRow = document.getElementById('guideEraRow');
const guideEraChips = document.getElementById('guideEraChips');
const guideAlphaBar = document.getElementById('guideAlphaBar');
const ALEPH_BET = ['א','ב','ג','ד','ה','ו','ז','ח','ט','י','כ','ל','מ','נ','ס','ע','פ','צ','ק','ר','ש','ת'];
// 6.5.0 — Ctrl/⌘+לחיצה על צ׳יפ מוסיפה אותו לסינון (״או״) במקום להחליף. ערך מרובה נשמר כמחרוזת עם מפריד.
const MULTI_SEP = '\u0001';
const multiHas = (cur, v) => cur === 'all' || String(cur).split(MULTI_SEP).includes(v);
const multiOn = (cur, v) => cur !== 'all' && String(cur).split(MULTI_SEP).includes(v);
function multiPick(cur, v, ev){
  if (v === 'all' || !(ev && (ev.ctrlKey || ev.metaKey)) || cur === 'all') return v;
  const s = new Set(String(cur).split(MULTI_SEP));
  if (s.has(v)) s.delete(v); else s.add(v);
  return s.size ? [...s].join(MULTI_SEP) : 'all';
}
let activeGuideEra = 'all';
// #76: סינון לפי שבט — רק לערכים שיש להם tribes (שיוך מפורש בפסוקי יהושע יג–כא)
let activeGuideTribe = 'all';
const guideTribeRow = document.getElementById('guideTribeRow');
const guideTribeChips = document.getElementById('guideTribeChips');
const TRIBE_ORDER = ['ראובן','שמעון','יהודה','יששכר','זבולון','דן','נפתלי','גד','אשר','בנימין','אפרים','מנשה'];
const tribeOk = (e) => activeGuideTribe === 'all' || (e.tribes || []).some(t => multiHas(activeGuideTribe, t));
function renderGuideTribeChips(){
  if (!guideTribeRow) return;
  const have = new Set(); (currentGuideData || []).forEach(e => (e.tribes || []).forEach(t => have.add(t)));
  const list = have.size ? TRIBE_ORDER.slice() : [];
  if (!list.length){ guideTribeRow.classList.add('hidden'); guideTribeChips.innerHTML = ''; activeGuideTribe = 'all'; return; }
  guideTribeRow.classList.remove('hidden');
  guideTribeChips.innerHTML = `<button class="chip${activeGuideTribe==='all'?' active':''}" data-tribe="all">הכל</button>` +
    list.map(t => `<button class="chip${multiOn(activeGuideTribe,t)?' active':''}" data-tribe="${esc(t)}">${esc(t)}</button>`).join('');
  guideTribeChips.querySelectorAll('.chip').forEach(btn => btn.addEventListener('click', (ev) => {
    activeGuideTribe = multiPick(activeGuideTribe, btn.dataset.tribe, ev);
    guideTribeChips.querySelectorAll('.chip').forEach(b => b.classList.toggle('active', b.dataset.tribe === 'all' ? activeGuideTribe === 'all' : multiOn(activeGuideTribe, b.dataset.tribe)));
    renderGuideGrid(guideSearchBox.value);
  }));
}
let activeGuideLetter = 'all';

// 6.0.0 (סבב 6ב) — שורות סינון לפי מאפיין: ״דף״ במדריכי מסכת (שדה daf) ו״מאפיין״
// (שדה tags, ובמקומות גם עיר מקלט/לוים/נקודת גבול). שורה מוצגת רק כשיש במדריך ערכים
// עם המאפיין — כמו שורת השבט. בזכותן מדריך מסכת חדש הוא נתונים בלבד, בלי קוד חדש.
function entryTagsOf(e){
  const t = (e.tags || []).slice();
  if (e.refuge) t.push('עיר מקלט');
  if (e.levite) t.push('עיר לוים');
  if (e.border) t.push('נקודת גבול');
  // 6.11.0 (#534) — מקומות בבל, ומקומות שנזכרים רק בתלמוד ובמשנה (בלי פסוק בתנ״ך)
  if (e.zone === 'בבל') t.push('מקומות בבל');
  if (e.fromTalmud) t.push('מהתלמוד');
  // מלכי ישראל ומלכי יהודה (#508, #606): רשימה סגורה של מזהי הכרטיסים — שדה roles בנתונים לא עקבי (״מלך״ סתם)
  if (KINGS_J.has(e.id)) t.push('מלכי יהודה');
  if (KINGS_I.has(e.id)) t.push('מלכי ישראל');
  return [...new Set(t)];
}
const KINGS_J = new Set(['p0973', 'p1087', 'p0429', 'p0626', 'p1662', 'p0623', 'p1704', 'p1762', 'p1815', 'p1130s1', 'p1786', 'p1651', 'p0519', 'p0329', 'p1668',
  'p1689', 'p1688', 'p0613', 'p0357', 'p1517', 'p1718', 'p0862', 'p1386', 'p1894', 'p1014', 'p1300', 'p0698', 'p1722']);
const KINGS_I = new Set(['p0780', 'p1000', 'p0973', 'p1087', 'p1657', 'p0334', 'p0370', 'p0410s2', 'p0690', 'p1611', 'p1814', 'p1761', 'p0280', 'p1745', 'p1895',
  'p1652', 'p1785', 'p1658', 'p1829', 'p1839', 'p1911', 'p0478', 'p0468', 'p2152', 'p2153']);
function dafOrder(d){
  const m = String(d || '').match(/^([א-ת]+)([.:])?/);
  return m ? gematriaValue(m[1]) * 2 + (m[2] === ':' ? 1 : 0) : 9999;
}
const DOR_ORDER = ['דור ראשון','דור שני','דור שלישי','דור רביעי','דור חמישי','דור שישי','דור שביעי','דור שמיני'];
const CENTURY_ORDER = ['המאה החמישית','המאה השישית','המאה השביעית','המאה השמינית','המאה התשיעית','המאה העשירית','המאה האחת עשרה'];
const GUIDE_ATTR_ROWS = [   // 6.2.0: dafs — ערך שנזכר בכמה דפים (חכמי המסכת)
  { key: 'daf', label: () => (currentGuideCat && currentGuideCat.unitKind) || 'דף', of: e => Array.isArray(e.dafs) && e.dafs.length ? e.dafs : (e.daf ? [e.daf] : []), sort: (a, b) => dafOrder(a) - dafOrder(b) },
  { key: 'tag', label: 'מאפיין', of: entryTagsOf, sort: (a, b) => a.localeCompare(b, 'he') },
  // 6.18.0 (#669) — בעמוד ספר מן החומש: סינון לפי פרשה
  { key: 'parasha', label: 'פרשה', of: e => Array.isArray(e.parashot) ? e.parashot : [], sort: (a, b) => (typeof PARASHOT !== 'undefined' ? PARASHOT.findIndex(p => p.name === a) - PARASHOT.findIndex(p => p.name === b) : 0) },
  // #722 — תנאים ואמוראים: סינון לכל דור בנפרד (הצ׳יפים של הקטגוריות מחלקים רק לזוגות דורות)
  { key: 'dor', label: 'דור', of: e => (e.dor && /^(tannaim|amoraim)/.test(e.cat || '') && DOR_ORDER.includes(e.dor)) ? [e.dor] : [], sort: (a, b) => DOR_ORDER.indexOf(a) - DOR_ORDER.indexOf(b) },
  // #723 — סבוראים וגאונים: סינון לפי מאה (השדה dor מכיל ״המאה …״ בניסוחים שונים)
  { key: 'century', label: 'מאה', of: e => { if (!/^(geonim|savoraim)$/.test(e.cat || '')) return []; const m = String(e.dor || '').match(/(החמישית|השישית|השביעית|השמינית|התשיעית|העשירית|האחת עשרה)/); return m ? ['המאה ' + m[1]] : []; }, sort: (a, b) => CENTURY_ORDER.indexOf(a) - CENTURY_ORDER.indexOf(b) },
  // 6.11.0 (#556) — בעמוד מסכת: נזכר במשנה / בבבלי / בירושלמי
  { key: 'book', label: 'נזכר ב', of: e => Array.isArray(e.inBooks) ? e.inBooks : [], sort: (a, b) => ['משנה', 'תוספתא', 'בבלי', 'ירושלמי'].indexOf(a) - ['משנה', 'תוספתא', 'בבלי', 'ירושלמי'].indexOf(b) },
];
let activeGuideAttr = {};
const attrOk = (e) => GUIDE_ATTR_ROWS.every(r => !activeGuideAttr[r.key] || r.of(e).some(v => multiHas(activeGuideAttr[r.key], v)));
function renderGuideAttrRows(){
  let anchor = guideTribeRow;
  GUIDE_ATTR_ROWS.forEach(r => {
    let row = document.getElementById('guideAttrRow-' + r.key);
    if (!row && anchor){
      row = document.createElement('div');
      row.className = 'filter-row hidden';
      row.id = 'guideAttrRow-' + r.key;
      row.innerHTML = '<span class="filter-label"></span><div class="attr-chips"></div>';
      anchor.after(row);
    }
    if (!row) return;
    row.firstElementChild.textContent = (typeof r.label === 'function' ? r.label() : r.label) + ':';
    anchor = row;
    const have = new Set();
    (currentGuideData || []).forEach(e => r.of(e).forEach(v => have.add(v)));
    const list = [...have].sort(r.sort);
    const box = row.lastElementChild;
    if (!list.length){ row.classList.add('hidden'); box.innerHTML = ''; delete activeGuideAttr[r.key]; return; }
    row.classList.remove('hidden');
    const cur = activeGuideAttr[r.key] || 'all';
    box.innerHTML = `<button class="chip${cur==='all'?' active':''}" data-v="all">הכל</button>` +
      list.map(v => `<button class="chip${multiOn(cur,v)?' active':''}" data-v="${esc(v)}">${esc(v)}</button>`).join('');
    box.querySelectorAll('.chip').forEach(btn => btn.addEventListener('click', (ev) => {
      const nv = multiPick(activeGuideAttr[r.key] || 'all', btn.dataset.v, ev);
      if (nv === 'all') delete activeGuideAttr[r.key]; else activeGuideAttr[r.key] = nv;
      renderGuideGrid(guideSearchBox.value);
    }));
  });
}

function guideCatOf(catId){
  const cats = (currentGuideCat && catsCache[currentGuideCat.id]) || [];
  return cats.find(c => c.id === catId) || null;
}
// #74: תקופה מפורטת ברמת הערך (era בערך, כמו לוח התקופות של ״ביוגרפיות״) גוברת על תקופת הספר
const DETAILED_ERA_ORDER = ['עשרה דורות מאדם עד נח','עשרה דורות מנח עד אברהם','אבותינו ואמותינו','שבטי ישראל','גלות מצרים',
  'יציאת מצרים ודור המדבר','כניסה לארץ וכיבוש','תקופת השופטים','תקופת שמואל, שאול ודוד','תקופת המלכים ובית ראשון',
  'חורבן בית ראשון','גלות בבל ובית שני'];
function guideEraOf(entry){
  if (entry && entry.era) return entry.era;
  const c = guideCatOf(entry.cat);
  return (c && c.era) || '';
}
// האות הראשונה של השם, אחרי הסרת ניקוד — כמו firstLetter בתוסף אישים
function guideFirstLetter(name){
  const n = normalizeHeb(name || '');
  return n ? n[0] : '';
}
// הסינון שאינו הצ׳יפים: תקופה ואות פותחת. משמש גם ברשימה וגם בספירות שבצ׳יפים.
function matchesGuideFilters(entry){
  if (!multiHas(activeGuideEra, guideEraOf(entry))) return false;
  if (!multiHas(activeGuideLetter, guideFirstLetter(entry.name))) return false;
  if (!tribeOk(entry)) return false;
  if (!attrOk(entry)) return false;
  return true;
}

function renderGuideEraChips(){
  const cats = (currentGuideCat && catsCache[currentGuideCat.id]) || [];
  const eras = [];
  const detailed = new Set(currentGuideData.map(e => e.era).filter(Boolean));
  DETAILED_ERA_ORDER.forEach(x => { if (detailed.has(x)) eras.push(x); });
  cats.forEach(c => {
    if (c.era && !eras.includes(c.era) && currentGuideData.some(e => e.cat === c.id && !e.era)) eras.push(c.era);
  });
  if (!eras.length){
    guideEraRow.classList.add('hidden');
    guideEraChips.innerHTML = '';
    activeGuideEra = 'all';
    return;
  }
  guideEraRow.classList.remove('hidden');
  guideEraChips.innerHTML = `<button class="chip${activeGuideEra==='all'?' active':''}" data-era="all">הכל</button>` +
    eras.map(e => `<button class="chip${multiOn(activeGuideEra,e)?' active':''}" data-era="${esc(e)}">${esc(e)}</button>`).join('');
  guideEraChips.querySelectorAll('.chip').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      activeGuideEra = multiPick(activeGuideEra, btn.dataset.era, ev);
      renderGuideGrid(guideSearchBox.value);
    });
  });
}

function renderGuideAlphaBar(){
  // רק אותיות שיש להן ערכים *בהינתן* הסינון האחר, כדי שלא יוצגו אותיות מתות
  const letters = new Set();
  currentGuideData.forEach(e => {
    if (!chipSelected(e.cat)) return;
    if (!multiHas(activeGuideEra, guideEraOf(e))) return;
    if (!tribeOk(e)) return;
    const l = guideFirstLetter(e.name);
    if (l) letters.add(l);
  });
  if (activeGuideLetter !== 'all' && !String(activeGuideLetter).split(MULTI_SEP).some(l => letters.has(l))) activeGuideLetter = 'all';
  guideAlphaBar.innerHTML = `<button class="alpha-btn${activeGuideLetter==='all'?' active':''}" data-letter="all" title="הכל">*</button>` +
    ALEPH_BET.filter(l => letters.has(l))
      .map(l => `<button class="alpha-btn${multiOn(activeGuideLetter,l)?' active':''}" data-letter="${l}">${l}</button>`).join('');
  guideAlphaBar.querySelectorAll('.alpha-btn').forEach(btn => {
    btn.addEventListener('click', (ev) => {
      activeGuideLetter = multiPick(activeGuideLetter, btn.dataset.letter, ev);
      renderGuideGrid(guideSearchBox.value);
    });
  });
}

function updateGuideFiltersSummary(){
  const parts = [];
  if (!chipsAreAll()){
    const labels = [...activeGuideChips].map(id => { const c = guideCatOf(id); return c ? c.label : id; });
    parts.push((labels.length > 1 ? 'קטגוריות: ' : 'קטגוריה: ') + labels.join(', '));
  }
  if (activeGuideEra !== 'all') parts.push('תקופה: ' + String(activeGuideEra).split('\u0001').join(' או '));
  if (activeGuideTribe !== 'all') parts.push('שבט: ' + String(activeGuideTribe).split('\u0001').join(' או '));
  if (activeGuideLetter !== 'all') parts.push('אות: ' + String(activeGuideLetter).split('\u0001').join(' או '));
  GUIDE_ATTR_ROWS.forEach(r => { if (activeGuideAttr[r.key]) parts.push(r.label + ': ' + activeGuideAttr[r.key]); });
  const open = !guideFilters.classList.contains('collapsed');
  const n = guideGrid ? guideGrid.querySelectorAll('.entry-card').length : 0;
  guideFiltersSummary.innerHTML = parts.length
    ? `<span>${open ? '' : esc('סינון פעיל — ' + parts.join(' · ') + ' · ')}${n} תוצאות</span> <button type="button" class="clear-filters-btn">נקה סינונים</button>`
    : '';
  const cb = guideFiltersSummary.querySelector('.clear-filters-btn');
  if (cb) cb.addEventListener('click', () => {
    activeGuideChips.clear(); activeGuideEra = 'all'; activeGuideTribe = 'all'; activeGuideLetter = 'all'; activeGuideAttr = {};
    renderGuideGrid(guideSearchBox.value); updateGuideFiltersSummary();
  });
  guideFiltersToggle.classList.toggle('on', parts.length > 0);
  // 5.4.0 — שמירת הסינון האחרון למדריך הנוכחי
  try {
    if (currentGuideCat && typeof setPref === 'function' && typeof uiPrefs !== 'undefined'){
      const all = Object.assign({}, uiPrefs.lastFilters || {});
      const cur = { c:[...activeGuideChips], e:activeGuideEra, t:activeGuideTribe, l:activeGuideLetter, a:Object.assign({}, activeGuideAttr) };
      if (JSON.stringify(all[currentGuideCat.id] || null) !== JSON.stringify(parts.length ? cur : null)){
        if (parts.length) all[currentGuideCat.id] = cur; else delete all[currentGuideCat.id];
        uiPrefs.lastFilters = all;   // בלי setPref: applyPrefs מרנדר מחדש ותוקע את המדריך
        if (typeof savePrefs === 'function') savePrefs();
      }
    }
  } catch(_){}
}

function setGuideFiltersOpen(open){
  guideFilters.classList.toggle('collapsed', !open);
  guideFiltersToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  guideFiltersToggle.textContent = open ? '✕ סגירת הסינון' : '☰ סינון';
}
{ const tb = document.getElementById('guideTempleBtn');
  // 6.9.0 — בעמוד מסכת מידות: ישר לבית שני, בתחילת המסכת (התוסף בוחר את הבית לפי bookId 89)
  if (tb) tb.addEventListener('click', () => {
    if (typeof openTemplePlugin !== 'function') return;
    const midot = currentGuideCat && currentGuideCat.id === 'masechet:מידות';
    openTemplePlugin(midot ? { bookId: 89, ref: 'מידות, א, א', currentRef: 'מידות, א, א' } : null);
  });
  const mb = document.getElementById('guideMarotBtn');
  if (mb) mb.addEventListener('click', () => { if (typeof openMarotTorah === 'function') openMarotTorah(currentGuideCat); }); }
guideFiltersToggle.addEventListener('click', () => {
  setGuideFiltersOpen(guideFilters.classList.contains('collapsed'));
  updateGuideFiltersSummary();
});

function renderGuideChips(){
  renderGuideEraChips();
  renderGuideTribeChips();
  renderGuideAttrRows();
  renderGuideAlphaBar();
  updateGuideFiltersSummary();
  const cats = (currentGuideCat && catsCache[currentGuideCat.id]) || [];
  if (!cats.length){ guideChips.innerHTML = ''; guideChips.style.display = 'none'; return; }
  guideChips.style.display = 'flex';
  // הספירות מכבדות את שאר הסינון, אחרת צ׳יפ יבטיח 40 ערכים ויציג שניים
  const counted = currentGuideData.filter(matchesGuideFilters);
  const totalCount = counted.length;
  guideChips.innerHTML = `<button class="chip${chipsAreAll()?' active':''}" data-chip="all">הכל (${totalCount})</button>` +
    cats.map(c => {
      const n = counted.filter(e => inGuideCat(e, c.id)).length;
      return `<button class="chip${activeGuideChips.has(c.id)?' active':''}" data-chip="${esc(c.id)}">${esc(c.label)} (${n})</button>`;
    }).join('');
  // 6.21.0 (#755): כשנבחרה קטגוריה אחת — צ׳יפ להסבר עליה
  if (activeGuideChips.size === 1){ const only = [...activeGuideChips][0]; guideChips.insertAdjacentHTML('beforeend', `<button class="chip chip-info" data-cat-info="${esc(only)}" title="הסבר מקיף על הקטגוריה">ⓘ על הקטגוריה</button>`); }
  // במקומות: כפתור קפיצה ישירה למפה שבסוף הרשימה
  if (currentGuideCat && currentGuideCat.id === 'places'){
    guideChips.insertAdjacentHTML('beforeend', '<button class="chip chip-map" id="jumpToMapChip" title="למפה" aria-label="למפה">🗺️</button>');
  }
  guideChips.querySelectorAll('.chip').forEach(btn => {
    if (btn.id === 'jumpToMapChip') return;
    if (btn.dataset.catInfo){ btn.addEventListener('click', () => openCatAbout(btn.dataset.catInfo)); return; }
    btn.addEventListener('click', () => {
      // 'הכל' מנקה; קטגוריה מתווספת/מוסרת, כך שאפשר לבחור כמה יחד.
      const id = btn.dataset.chip;
      if (id === 'all') activeGuideChips.clear();
      else if (activeGuideChips.has(id)) activeGuideChips.delete(id);
      else activeGuideChips.add(id);
      guideSearchBox.value = '';
      renderGuideGrid('');
    });
  });
  // 3.2.1 — הכפתור רק גולל. הוא **אינו מאפס את הסינון** יותר: המפה מוצגת
  // עכשיו תמיד ומכבדת את הסינון, ולכן איפוס כאן היה מבטל בכוונה טובה את מה
  // שהמשתמש בדיוק סינן — זו הייתה ההתנהגות שדווחה כתקלה.
  const jumpBtn = document.getElementById('jumpToMapChip');
  if (jumpBtn) jumpBtn.addEventListener('click', () => {
    const el = document.querySelector('.eyes-uni-inline:not([hidden])') || document.getElementById('worldMap');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

// ---- ציר זמן לפי דורות (2.9) — תצוגה חלופית במדריך אישים, לצד הרשת (מתג, לא החלפה) ----
// era קיים רק על קטגוריות מדריך אישים (ר' ההערה למעלה על guideEraOf) - ולכן הכפתור
// מוצג רק שם, ומצב הציר מתאפס בכל פתיחת מדריך כדי לא "לדלוף" למדריך אחר.
let guideViewMode = 'grid';
const guideTimelineToggle = document.getElementById('guideTimelineToggle');
// סדר הדורות = סדר ה-CATS (כרונולוגי, כמו ברשימת הצ'יפים) - לא ממציאים סדר חדש.
function guideErasInOrder(){
  const cats = (currentGuideCat && catsCache[currentGuideCat.id]) || [];
  const eras = [];
  cats.forEach(c => { if (c.era && !eras.includes(c.era)) eras.push(c.era); });
  return eras;
}
// מכבד את אותו סינון (activeGuideChips/matchesGuideFilters/חיפוש) שכבר חושב ב-renderGuideGrid -
// ציר שלא מכבד את הצ'יפים היה סותר את מה שכתוב בהם.
// #61: ציר הזמן כעץ — גזע של תקופות, ענף לכל תת-קבוצה (ספר/קטגוריה באישים, דור
// באנשי התלמוד), ועלים = שמות קצרים שלחיצה עליהם פותחת את הכרטיס. ענפים מתקפלים.
const TIMELINE_GUIDES = ['people', 'amoraim'];
function timelineBranchOf(entry){
  if (currentGuideCat && currentGuideCat.id === 'amoraim' && entry.dor) return entry.dor;
  const c = guideCatOf(entry.cat);
  return (c && c.label) || '';
}
// #61: בתוך ענף — שושלת לפי relIds (ת.1ב, #67) בלבד, לא לפי שמות. ילד שהורהו (father,
// ואם אין — mother) נמצא באותו ענף מקונן תחתיו; הורה מקושר שבענף אחר מוצג כקישור קטן;
// הורה שקיים בשם אך לא הוכרע (null ב-relIds) = שם אפור בלי קישור. O(n) — Map אחד לענף.
function tlParentRef(entry){
  const r = entry.relIds || {};
  for (const f of ['father', 'mother']){
    if (entry[f] === undefined && r[f] === undefined) continue;
    const name = Array.isArray(entry[f]) ? entry[f][0] : entry[f];
    const pid = Array.isArray(r[f]) ? r[f][0] : r[f];
    if (name || pid) return { name: name || '', pid: pid || null };
  }
  return null;
}
function timelineLineageHTML(items, flatIdx){
  const byId = new Map();
  items.forEach(e => { if (e.id) byId.set(e.id, e); });
  const kids = new Map(), refOf = new Map(), roots = [];
  items.forEach(e => {
    const ref = tlParentRef(e);
    refOf.set(e, ref);
    if (ref && ref.pid && ref.pid !== e.id && byId.has(ref.pid)){
      if (!kids.has(ref.pid)) kids.set(ref.pid, []);
      kids.get(ref.pid).push(e);
    } else roots.push(e);
  });
  const seen = new Set();
  const leaf = (e, nested) => {
    seen.add(e);
    let h = `<button type="button" class="tl-leaf" data-idx="${flatIdx.length}">${esc(e.name)}</button>`;
    flatIdx.push(e);
    const ref = refOf.get(e);
    if (!nested && ref){
      const p = ref.pid && typeof findPersonById === 'function' ? findPersonById(ref.pid) : null;
      if (p) h += `<button type="button" class="tl-parent" data-pid="${esc(p.id)}" title="הורה">${esc(p.name)}</button>`;
      else if (ref.name) h += `<span class="tl-parent tl-none" title="אין קישור ודאי">${esc(ref.name)}</span>`;
    }
    const ks = (e.id && kids.get(e.id) || []).filter(k => !seen.has(k));
    if (!ks.length) return `<span class="tl-node">${h}</span>`;
    return `<div class="tl-lin"><span class="tl-node">${h}</span><div class="tl-kids">${ks.map(k => leaf(k, true)).join('')}</div></div>`;
  };
  let out = roots.map(e => leaf(e, false)).join('');
  // שארית (מעגל ב-relIds) — לא נבלעת
  items.forEach(e => { if (!seen.has(e)) out += leaf(e, false); });
  return out;
}
function renderGuideTimeline(list){
  const eras = guideErasInOrder();
  if (!eras.length){
    guideGrid.innerHTML = '<div class="grid-empty">אין נתוני תקופה למדריך זה.</div>';
    return;
  }
  const flatIdx = [];
  let html = '<div class="timeline timeline-tree">';
  eras.forEach(era => {
    const items = list.filter(e => guideEraOf(e) === era);
    if (!items.length) return;
    html += `<div class="timeline-era">
      <div class="timeline-era-head"><span class="timeline-dot"></span><h3>${esc(era)}</h3><span class="timeline-count">${items.length}</span></div>
      <div class="tl-branches">`;
    const branches = [];
    items.forEach(e => { const b = timelineBranchOf(e); let br = branches.find(x => x.name === b); if (!br){ br = { name: b, items: [] }; branches.push(br); } br.items.push(e); });
    branches.forEach(br => {
      html += `<details class="tl-branch" open><summary><span class="tl-branch-name">${esc(br.name || '—')}</span><span class="timeline-count">${br.items.length}</span></summary><div class="tl-leaves">`;
      html += timelineLineageHTML(br.items, flatIdx);
      html += '</div></details>';
    });
    html += `</div></div>`;
  });
  html += '</div>';
  guideGrid.innerHTML = html;
  guideGrid.querySelectorAll('.tl-leaf').forEach(btn => {
    const entry = flatIdx[parseInt(btn.dataset.idx, 10)];
    btn.addEventListener('click', () => openEntryDetail(entry));
  });
  guideGrid.querySelectorAll('button.tl-parent').forEach(btn => {
    btn.addEventListener('click', () => { const p = findPersonById(btn.dataset.pid); if (p) openEntryDetail(p); });
  });
}
// 6.13.0 — כפתור ״עץ משפחה״ בסרגל מדריך האישים
document.getElementById('guideTreeBtn')?.addEventListener('click', () => { if (typeof openFamilyTreeFromGuide === 'function') openFamilyTreeFromGuide(); });
// 7.23.0 (#1147) — מעבר מהיר בין כרטיסיות לטבלה; אותה הגדרה של ״תצוגת המדריכים״
const guideTableToggle = document.getElementById('guideTableToggle');
function paintTableToggle(){ if (!guideTableToggle) return; const on = guideTableOn(); guideTableToggle.classList.toggle('on', on); guideTableToggle.textContent = on ? '▤ כרטיסיות' : '☰ טבלה'; guideTableToggle.title = on ? 'מעבר לתצוגת כרטיסיות' : 'מעבר לתצוגת טבלה: שם, תמונה, הסבר וזיהוי מודרני'; }
if (guideTableToggle) guideTableToggle.addEventListener('click', () => { setPref('guideView', guideTableOn() ? 'cards' : 'table'); paintTableToggle(); renderGuideGrid(guideSearchBox.value); });
if (guideTimelineToggle) guideTimelineToggle.addEventListener('click', () => {
  guideViewMode = guideViewMode === 'timeline' ? 'grid' : 'timeline';
  guideTimelineToggle.classList.toggle('on', guideViewMode === 'timeline');
  guideTimelineToggle.textContent = guideViewMode === 'timeline' ? '☰ תצוגת רשת' : '🕰️ ציר זמן';
  renderGuideGrid(guideSearchBox.value);
});

// כשאין חיפוש והצ'יפ הפעיל הוא "הכל" - מקבצים לפי הקטגוריות המקוריות של המדריך (בדיוק
// כמו שהיה בכל מדריך בנפרד: כותרת קטגוריה + מספר סידורי + הסבר). אחרת - רשימה שטוחה.
function renderGuideGrid(filterText){
  paintTableToggle();
  renderGuideChips();
  const q = normalizeHeb(filterText || '').trim();
  let list = currentGuideData;
  if (!chipsAreAll()) list = list.filter(e => activeGuideChips.has(e.cat) || (e.xcats || []).some(x => activeGuideChips.has(x)));
  list = list.filter(matchesGuideFilters);
  if (q) list = list.filter(e => normalizeHeb(e.name + ' ' + (e.aliases || []).join(' ')).includes(q));

  if (!list.length){
    guideGrid.innerHTML = '<div class="grid-empty">לא נמצאו תוצאות התואמות את הסינון.</div>';
    return;
  }

  if (guideViewMode === 'timeline' && currentGuideCat && TIMELINE_GUIDES.includes(currentGuideCat.id)){
    renderGuideTimeline(list);
    return;
  }

  const cats = (currentGuideCat && catsCache[currentGuideCat.id]) || [];
  const noExtraFilter = activeGuideEra === 'all' && activeGuideLetter === 'all' && activeGuideTribe === 'all' && !Object.keys(activeGuideAttr).length;
  const groupByCat = chipsAreAll() && !q && noExtraFilter && cats.length;
  const flatIdx = []; // רשימת (entry) לפי סדר הופעה בפועל ב-DOM, לחיבור הקליקים
  let html = '';
  if (groupByCat){
    // 6.18.0 (#674): כל קטגוריה ניתנת לכיווץ לשם בלבד — לחיצה על הכותרת מכווצת/מרחיבה
    // 7.2.0 (#1003): ברירת המחדל בכל המדריכים — הכול מכווץ (עד שהמשתמש פותח קטגוריה; הבחירה נשמרת)
    let collapsed = guideCollapsedSet();
    try { if (localStorage.getItem(guideCollapsedKey()) === null) collapsed = new Set(cats.map(c => c.id).concat('__other')); } catch(e){}
    let firstHead = true;
    cats.forEach(c => {
      const items = list.filter(e => inGuideCat(e, c.id));
      if (!items.length) return;
      const isC = collapsed.has(c.id);
      html += `<div class="entry-section-head sec-toggle${isC ? ' collapsed' : ''}" data-sec="${esc(c.id)}" role="button" tabindex="0" aria-expanded="${!isC}" title="לחיצה: ${isC ? 'הרחבה' : 'כיווץ לשם בלבד'}"><span class="sec-chevron" aria-hidden="true">${isC ? '◂' : '▾'}</span><span class="entry-section-num">${esc(c.num||'')}</span><h3>${esc(c.label)}</h3><button type="button" class="sec-info" data-cat-info="${esc(c.id)}" title="הסבר על הקטגוריה" aria-label="הסבר על הקטגוריה ${esc(c.label)}">ⓘ</button><span class="sec-count">${items.length}</span>${firstHead ? `<button type="button" class="sec-all" data-sec-all="1">${collapsed.size ? 'הרחבת הכל' : 'כיווץ הכל'}</button>` : ''}</div>`;
      firstHead = false;
      html += `<div class="entry-section-body${isC ? ' collapsed' : ''}" data-sec-body="${esc(c.id)}">`;
      html += guideItemsHTML(items); flatIdx.push(...items);
      html += `</div>`;
    });
    const uncategorized = list.filter(e => !cats.some(c => c.id === e.cat));
    // 7.2.0 (#1003): ״השורה האחרונה״ — ערכים בלי קטגוריה — מקבלת גם היא כותרת מתכווצת
    if (uncategorized.length){
      const isC = collapsed.has('__other');
      html += `<div class="entry-section-head sec-toggle${isC ? ' collapsed' : ''}" data-sec="__other" role="button" tabindex="0" aria-expanded="${!isC}" title="לחיצה: ${isC ? 'הרחבה' : 'כיווץ לשם בלבד'}"><span class="sec-chevron" aria-hidden="true">${isC ? '◂' : '▾'}</span><span class="entry-section-num"></span><h3>שונות</h3><span class="entry-section-count">${uncategorized.length}</span></div>`;
      html += `<div class="entry-section-body${isC ? ' collapsed' : ''}" data-sec-body="__other">`;
      html += guideItemsHTML(uncategorized); flatIdx.push(...uncategorized);
      html += `</div>`;
    }
  } else {
    html += guideItemsHTML(list); flatIdx.push(...list);
  }

  // במקומות בלבד: מפת עולם מלאה עם כל ציוני הדרך, בסוף הרשימה (בדיוק כמו במקור,
  // רק שם היא הייתה בהתחלה - כאן מבקשים בסוף). אופלין לגמרי (Natural Earth + Leaflet).
  // 3.2.1 — המפה מוצגת **תמיד** במדריך המקומות, ומקבלת את הרשימה **המסוננת**.
  // עד כה היא נבנתה רק כשלא היה שום סינון פעיל (`!q && chipsAreAll() && ...`),
  // ולכן כל סינון פשוט העלים אותה — מה שנראה כמו "הסינון לא משפיע על המפה",
  // וכפתור "🗺️ למפה" נאלץ לאפס את כל הסינון רק כדי שיהיה מה להציג.
  const isPlaces = currentGuideCat && currentGuideCat.id === 'places';
  const mapFiltered = isPlaces && !(chipsAreAll() && !q && noExtraFilter);
  if (isPlaces){
    const withGeo = list.filter(e => (e.methods || []).some(m => m && m.geo));
    html += `<div class="entry-section-head" style="grid-column:1/-1;"><span class="entry-section-num">🗺️</span>
        <h3>${mapFiltered ? 'מפת המקומות שבסינון' : 'מפת כל המקומות'}</h3></div>`
      + (mapFiltered ? `<div class="mini-note" style="grid-column:1/-1;margin:-4px 0 6px;">מציגה ${withGeo.length} מקומות מתוך ${list.length} שבסינון (רק למקומות עם קואורדינטות יש סימון).</div>` : '')
      + `<div id="worldMap" style="grid-column:1/-1;height:calc(100vh - 150px);min-height:420px;border-radius:10px;overflow:hidden;"></div>`;
  }

  guideGrid.innerHTML = html;
  updateGuideFiltersSummary();
  let cardI = 0;
  // 6.19.1: הכרטיסים יושבים גם בתוך עוטף קטגוריה (#674), לכן querySelectorAll ולא children —
  // אחרת במצב ״הכל״ (מקובץ לפי קטגוריה) אף כרטיס לא נפתח.
  guideGrid.querySelectorAll('.entry-card').forEach(card => {
    const entry = flatIdx[cardI++];
    (card.querySelector('.gt-name') || card).addEventListener('click', () => openEntryDetail(entry));
  });
  lazyLoadWikiThumbnails(guideGrid);

  if (isPlaces && typeof resetWorldMap === 'function'){
    // ⚠️ list ולא currentGuideData: זה מה שגורם למפה לכבד את הסינון בפועל.
    window.DATA = list;
    window.CATS = catsCache['places'] || [];
    window.openModal = openEntryDetail;
    resetWorldMap();
    setTimeout(() => { try { initWorldMap(); } catch(e){ console.warn('madaei-hatanach: world map failed', e); } }, 50);
  }
}

guideAddNewBtn.addEventListener('click', () => openGenericProposeForm(''));

// מציג מדריך ישירות בעמוד השער (בלי iframe) - הנתונים כבר נטענים דרך loadGuideData.
async function openGuide(catId, term){
  // 6.8.0 — catId יכול להיות גם אובייקט קטגוריה וירטואלי (עמוד מסכת, shell/masechet.js)
  const cat = (catId && typeof catId === 'object') ? catId : CATEGORIES.find(c => c.id === catId);
  if (!cat) return;
  landing.style.display = 'none';
  frameWrap.classList.remove('open');
  resultsOverlay.classList.remove('open');
  guideView.classList.add('open');
  guideViewTitle.innerHTML = (cat.virtual ? '<span class="cat-icon-emoji">' + esc(cat.icon || '') + '</span>' : catIconHtml(cat.id, 26)) + ' ' + esc(cat.label);
  guideSearchBox.value = '';
  activeGuideChips.clear();
  activeGuideEra = 'all';
  activeGuideTribe = 'all';
  activeGuideLetter = 'all';
  activeGuideAttr = {};
  guideViewMode = 'grid';
  if (guideTimelineToggle){
    guideTimelineToggle.style.display = TIMELINE_GUIDES.includes(cat.id) ? '' : 'none';
    const treeBtn = document.getElementById('guideTreeBtn'); if (treeBtn) treeBtn.style.display = cat.id === 'people' ? '' : 'none';
    guideTimelineToggle.classList.remove('on');
    guideTimelineToggle.textContent = '🕰️ ציר זמן';
  }
  const templeBtn = document.getElementById('guideTempleBtn');
  const templeCat = cat.id === 'beithamikdash' || cat.id === 'masechet:מידות';
  if (templeBtn) templeBtn.style.display = (templeCat && window.Otzaria && Otzaria.call) ? '' : 'none';
  // 6.9.0 — ״מראות תורה״: הכפתור מופיע רק כשהתוסף מותקן
  const marotBtn = document.getElementById('guideMarotBtn');
  if (marotBtn){
    marotBtn.style.display = 'none';
    // 6.11.0 (#532) — גם בכל עמוד מסכת: פותח את ״מראות תורה״ על המסכת הזו
    const marotCat = templeCat || /^masechet:/.test(cat.id);
    if (marotCat && typeof marotTorahPlugin === 'function') marotTorahPlugin().then(p => {
      if (p && currentGuideCat === cat) marotBtn.style.display = '';
    }).catch(() => {});
  }
  currentGuideCat = cat;
  // 6.1.0 — הגדרה: הסינון סגור בכניסה למדריך (ברירת מחדל: פתוח, כמו קודם)
  setGuideFiltersOpen(!(typeof uiPrefs !== 'undefined' && uiPrefs.filtersClosed));
  currentGuideData = await loadGuideData(cat);
  // 5.4.0 — זכירת הסינון האחרון לכל מדריך (נשמר בהעדפות)
  try {
    const lf = (typeof uiPrefs !== 'undefined' && uiPrefs.lastFilters && uiPrefs.lastFilters[cat.id]) || null;
    if (lf){ const ids = new Set(currentGuideData.map(e => e.cat)); (lf.c||[]).forEach(x => { if (ids.has(x)) activeGuideChips.add(x); }); activeGuideEra = lf.e||'all'; activeGuideTribe = lf.t||'all'; activeGuideLetter = lf.l||'all'; activeGuideAttr = Object.assign({}, lf.a||{}); }
  } catch(_){}
  renderGuideGrid('');
  // #54: התמונות נטענות עכשיו (לא בפתיחת התוסף); כשהגיעו — מרנדרים שוב את אותו מדריך
  if (!guideImagesReady(cat.id)) loadGuideImages(cat).then(() => {
    if (currentGuideCat === cat && guideView.classList.contains('open') && guideViewMode === 'grid') renderGuideGrid(guideSearchBox.value);
  });
  if (term){
    const norm = normalizeHeb(term);
    const match = currentGuideData.find(e => normalizeHeb(e.name) === norm) ||
                  currentGuideData.find(e => (e.aliases||[]).some(a => normalizeHeb(a) === norm));
    if (match) openEntryDetail(match);
  }
}
function closeGuideView(){
  guideView.classList.remove('open');
  landing.style.display = '';
  // 6.10.0 (#461 #462): דף מסכת שנפתח מ"ציורים וכלי עזר" — החזרה מחזירה לשם, לא לדף הראשי
  const back = window.__guideReturn; window.__guideReturn = null;
  if (back === 'talmud' && typeof openTalmudView === 'function') openTalmudView();
}
guideBackBtn.addEventListener('click', closeGuideView);
guideSearchBox.addEventListener('input', () => renderGuideGrid(guideSearchBox.value));
// 6.18.0 (#674): מצב הכיווץ נשמר לכל מדריך בנפרד
function guideCollapsedKey(){ return 'mh_collapsed_' + ((currentGuideCat && currentGuideCat.id) || 'x'); }
function guideCollapsedSet(){
  try {
    const v = localStorage.getItem(guideCollapsedKey());
    // 7.2.0 (#1003): אין בחירה שמורה = הכול מכווץ (ברירת המחדל) — לפי הכותרות שבמסך
    if (v === null) return new Set([...guideGrid.querySelectorAll('.sec-toggle')].map(h => h.dataset.sec));
    return new Set(JSON.parse(v || '[]'));
  } catch(e){ return new Set(); }
}
function guideCollapsedSave(set){ try { localStorage.setItem(guideCollapsedKey(), JSON.stringify([...set])); } catch(e){} }
guideGrid.addEventListener('click', ev => {
  // 6.21.0 (#755): ⓘ בכותרת הקטגוריה — הסבר מקיף, בלי לכווץ
  const info = ev.target.closest('[data-cat-info]');
  if (info){ ev.stopPropagation(); if (typeof openCatAbout === 'function') openCatAbout(info.dataset.catInfo); return; }
  const all = ev.target.closest('[data-sec-all]');
  if (all){
    ev.stopPropagation();
    const set = guideCollapsedSet();
    const heads = [...guideGrid.querySelectorAll('.sec-toggle')].map(h => h.dataset.sec);
    guideCollapsedSave(set.size ? new Set() : new Set(heads));
    renderGuideGrid(guideSearchBox.value); return;
  }
  const h = ev.target.closest('.sec-toggle');
  if (!h) return;
  const set = guideCollapsedSet();
  if (set.has(h.dataset.sec)) set.delete(h.dataset.sec); else set.add(h.dataset.sec);
  guideCollapsedSave(set);
  const body = guideGrid.querySelector(`[data-sec-body="${CSS.escape(h.dataset.sec)}"]`);
  const c = set.has(h.dataset.sec);
  h.classList.toggle('collapsed', c); h.setAttribute('aria-expanded', String(!c));
  h.querySelector('.sec-chevron').textContent = c ? '◂' : '▾';
  if (body) body.classList.toggle('collapsed', c);
});

function closeFrame(){
  frameWrap.classList.remove('open');
  guideFrame.src = 'about:blank';
}
backBtn.addEventListener('click', closeFrame);

// כפתור "חזרה" בתוך כל מדריך רץ בתוך ה-iframe, ולכן משדר הודעה להורה במקום לנווט
// את עצמו (ניווט של ה-iframe עצמו לא בעייתי, אבל עדיף לסגור את המסגרת ולחזור לעמוד הכניסה).
window.addEventListener('message', (ev) => {
  if (!ev.data) return;
  if (ev.data.__madaeiHatanachBack) closeFrame();
  // משוב ממדריך מוטמע (guides/talmud-tools/*): עובר לממסר הדיווחים הרגיל,
  // כי הרשאת שליחת המייל בוטלה ב-2.13.2.
  if (ev.data.__madaeiHatanachFeedback){
    const src = String(ev.data.source || 'מדריך מוטמע');
    sendToDev('משוב — ' + src, String(ev.data.body || ''), src);
  }
});

document.querySelectorAll('.card[data-cat]').forEach(card => {
  card.addEventListener('click', () => openGuide(card.dataset.cat, null));
});
