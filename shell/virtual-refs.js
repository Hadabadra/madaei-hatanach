// #901 — כרטיסי ״תקופות״ ו״ערך היום״ (מדריכים מחושבים) בעמודי המסכתות ובעמודי ספרי התנ״ך,
// לפי מראי המקום שבהם. מחושב בזמן פתיחת העמוד — כל שינוי בנתונים נכנס מאליו.
// אין להפוך ל-type="module". נטען אחרי periods-page.js, dates-page.js, masechet.js ו-tanakh-book.js.
function vrefParse(s){
  s = String(s || '').trim().replace(/[–-]\s*[א-ת]+$/, '');
  let r = (typeof parseAnyRef === 'function') ? parseAnyRef(s) : null;
  if (!r) { const m = s.match(/^(.+?)\s+([א-ת]{1,3}):([א-ת]{1,3})$/); if (m) r = parseAnyRef(m[1] + ' ' + m[2] + ', ' + m[3]); }
  return r;
}
function virtualRefItems(){
  const out = [];
  const split = s => String(s || '').split(/[;·]/).map(x => x.trim()).filter(Boolean);
  if (typeof PERIODS !== 'undefined') PERIODS.forEach(p => {
    const refs = split(p.src);
    ((typeof PERIOD_EVENTS === 'object' && PERIOD_EVENTS[p.name]) || []).forEach(e => refs.push(...split(e.src)));
    out.push({ kind: 'periods', name: p.name, refs, desc: p.text });
  });
  if (typeof allDateEvents === 'function' && typeof groupDatesByDay === 'function')
    groupDatesByDay(allDateEvents()).forEach(g => out.push({ kind: 'dates', name: g[0].day + "' " + g[0].month,
      refs: g.map(e => e.source).filter(Boolean), desc: g.map(e => e.event).join(' · ') }));
  return out;
}
// books: מזהי ספר (״שבת״, ״משנה שבת״, ״בראשית״...) → [{item, units:[...]}]
function virtualRefMatches(books){
  const res = [];
  virtualRefItems().forEach(it => {
    const units = [];
    it.refs.forEach(s => { const r = vrefParse(s); if (r && books.indexOf(r.bookId) !== -1) units.push(s); });
    if (units.length) res.push({ item: it, units: [...new Set(units)] });
  });
  return res;
}
const VREF_CTX = { periods: { id: 'tkufot', label: 'תקופות', blurb: 'תקופות שמראי המקום שלהן כאן.' },
                   dates: { id: 'yamim', label: 'ערך היום', blurb: 'תאריכים שמקורם כאן.' } };
function virtualRefEntries(books, ctxName){
  return virtualRefMatches(books).map(({ item, units }) => ({
    masechet: ctxName, name: item.name, aliases: [], cat: VREF_CTX[item.kind].id, daf: '', dafs: [],
    link: { cat: item.kind === 'periods' ? 'periods' : 'dates', entry: item.name }, tverses: units,
    explanation: 'מקור: ' + units.join('; ') + ' · ' + String(item.desc || '').slice(0, 140) }));
}
// לחיצה על ״במדריך…״ של כרטיס כזה — פותחת את העמוד המחושב ואת הכרטיס בו
document.addEventListener('click', ev => {
  const b = ev.target && ev.target.closest && ev.target.closest('[data-goto-cat="periods"],[data-goto-cat="dates"]');
  if (!b) return;
  ev.preventDefault(); ev.stopImmediatePropagation();
  const isP = b.dataset.gotoCat === 'periods', name = b.dataset.gotoEntry;
  Promise.resolve(isP ? openPeriodsPage() : openDatesPage()).then(() => setTimeout(() => {
    const e = (dataCache[isP ? PERIODS_PAGE_ID : DATES_PAGE_ID] || []).find(x => x.name === name);
    if (e && typeof openEntryDetail === 'function') openEntryDetail(e);
  }, 150));
}, true);
