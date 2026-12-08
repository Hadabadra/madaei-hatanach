// 6.23.0 (#778) — ״ערך היום״ כעמוד מדריך רגיל, במקום החלונית עם השורות הנפתחות.
//
// כמו עמודי המסכתות (shell/masechet.js): קטגוריה וירטואלית שהנתונים שלה נבנים בזמן הפתיחה,
// מאותו מקור של החלונית הישנה (allDateEvents, guides/_shared/dates.js), ומוצגת ב-openGuide:
//   * כל חודש = קטגוריה (מתכווצת/מתרחבת, ⓘ, ספירה), ובראש ״היום״ (או התאריך שנבחר ביומן אוצריא);
//   * כל תאריך = אריח אחד (שם: התאריך, תיאור: המאורעות); החיפוש מסנן גם לפי תוכן המאורע;
//   * לחיצה על אריח = כרטיס בצד (entryOverlay) עם כל המאורעות של התאריך: מקור לחיץ, הסבר,
//     עריכה ודיווח לכל מאורע.
// עריכה, הוספה, דיווח והדפסה — אותן פונקציות של החלונית (home.js, print.js); לא שוכפל קוד.
// אין להפוך ל-type="module" — scope גלובלי משותף. נטען אחרי home.js.

const DATES_PAGE_ID = 'dates';

function datesPageOpen(){
  return !!(currentGuideCat && currentGuideCat.id === DATES_PAGE_ID && guideView.classList.contains('open'));
}

function datesDayOrder(d){
  const parts = String(d || '').split('-').map(gematriaValue).filter(n => n > 0);
  return parts.length ? Math.min.apply(null, parts) : 999;
}

// אריח אחד לכל תאריך: כל המאורעות של אותו יום בכרטיס אחד
function datesPageEntry(evs, catId){
  const ev = evs[0];
  return {
    name: ev.day + "' " + ev.month,
    // החיפוש בראש העמוד בודק name + aliases — לכן המאורעות עצמם (והמקורות) נכנסים ככינויים
    aliases: [].concat(...evs.map(e => [e.event, e.source || ''])).filter(Boolean),
    explanation: evs.map(e => e.event).join(' · '),
    role: evs.length > 1 ? evs.length + ' מאורעות' : '',
    cat: catId,
    __dateEv: ev,
    __dateEvs: evs,
    __added: evs.some(e => e.__custom),
    __edited: evs.some(e => e.__edited),
  };
}
function groupDatesByDay(list){
  const m = new Map();
  list.forEach(e => { const k = e.month + '|' + e.day; if (!m.has(k)) m.set(k, []); m.get(k).push(e); });
  return [...m.values()];
}

function buildDatesPageData(){
  const sel = (typeof dailySelectedDate !== 'undefined' && dailySelectedDate && typeof eventsForDate === 'function') ? dailySelectedDate : null;
  const t = sel ? hebrewOfDate(sel) : todayHebrew();
  const todays = sel ? eventsForDate(sel) : eventsForToday();
  const all = allDateEvents();
  const data = [];
  groupDatesByDay(todays).forEach(g => data.push(datesPageEntry(g, 'today')));
  const cats = [];
  const todayLabel = (sel ? 'התאריך שנבחר' : 'היום') + ' — ' + t.dayLetters + "' " + t.monthName;
  if (todays.length) cats.push({ id: 'today', num: '★', label: todayLabel, blurb: 'מאורעות התנ״ך והתלמוד שאירעו בתאריך הזה.' });
  let n = 0;
  HEBREW_MONTHS_ORDER.forEach(month => {
    const items = all.filter(e => e.month === month).slice().sort((x, y) => datesDayOrder(x.day) - datesDayOrder(y.day));
    if (!items.length) return;
    const id = 'm:' + month;
    cats.push({ id, num: numToHeb(++n), label: 'חודש ' + month, blurb: 'מאורעות שאירעו בחודש ' + month + ', לפי סדר הימים.' });
    groupDatesByDay(items).forEach(g => data.push(datesPageEntry(g, id)));
  });
  return { data, cats, t, sel, todays };
}

function openDatesPage(){
  const { data, cats } = buildDatesPageData();
  const cat = { id: DATES_PAGE_ID, label: 'ערך היום — מאורעות לפי תאריך', icon: '📅', noIdentify: true, virtual: true };
  dataCache[cat.id] = data;
  catsCache[cat.id] = cats;
  imagesCache[cat.id] = imagesCache[cat.id] || {};
  if (typeof closeTalmudView === 'function') { try { closeTalmudView(); } catch(_){} }
  const r = openGuide(cat, null);
  if (!templeTimerInterval) templeTimerInterval = setInterval(() => { if (datesPageOpen()) updateTempleTimer(); }, 1000);
  return r;
}

// רענון אחרי עריכה/הוספה/מחיקה, שינוי ״מתי מתחלף היום״ או בחירת תאריך ביומן אוצריא
function refreshDatesPage(){
  if (!datesPageOpen()) return;
  const { data, cats } = buildDatesPageData();
  dataCache[DATES_PAGE_ID] = data;
  catsCache[DATES_PAGE_ID] = cats;
  currentGuideData = data;
  renderGuideGrid(guideSearchBox.value);
}

// ראש העמוד: התאריך, מנין שטרות, טיימר החורבן, וכפתורי הספרייה והתוספים המשלימים
function datesPageHeaderHTML(){
  const { t, sel } = buildDatesPageData();
  const dateLine = sel
    ? `לפי התאריך שנבחר ביומן של אוצריא: ${esc(t.dayLetters)}' ${esc(t.monthName)} ${esc(hebYearStr(t.raw.year))} (${esc(sel.toLocaleDateString('he-IL'))}) · <a href="#" id="dpBackToToday">חזרה להיום</a>`
    : `היום ${esc(t.dayLetters)}' ${esc(t.monthName)} ${esc(hebYearStr(t.raw.year))} (${esc(gregDateStr())}) · שנת ${shtarotYear(t.raw.year)} למנין שטרות`;
  const q = `${t.dayLetters.length > 1 ? t.dayLetters.slice(0, -1) + '"' + t.dayLetters.slice(-1) : t.dayLetters + "'"} ${t.monthName.replace(/^מר/, '')}`;
  const moed = typeof upcomingMoed === 'function' ? upcomingMoed(sel || new Date()) : null;
  return `<div class="dates-page-head" style="grid-column:1/-1;">
    <p class="panel-hint" style="margin:0 0 0.5em;">${dateLine}</p>
    <div class="dp-timer-slot"></div>
    <p style="display:flex;flex-wrap:wrap;gap:0.4em;margin:0.6em 0 0.2em;">
      <button type="button" class="nf-btn secondary" id="dpSearchLib" data-q="${esc(q)}">🔎 חיפוש ״${esc(q)}״ בספרייה</button>
      <button type="button" class="nf-btn secondary" id="dpHilula" title="לוח ימי ההילולא של גדולי ישראל">🕯 ימי ההילולא — ״יומא דהילולא״ ↗</button>
      <button type="button" class="nf-btn secondary" id="dpKidush" title="איורים ללוח העברי: מופעי הירח, המולד ומהלך השמש">🌙 הלוח העברי — ״קידוש החודש״ ↗</button>
      ${moed ? `<button type="button" class="nf-btn secondary" id="dpMoadim" title="מקורות לכל מועד מתוך ספריית אוצריא">📚 ${esc(moed.inDays ? 'לקראת ' + moed.name : moed.name)} — ״מועדי ישראל״ ↗</button>` : ''}
      <button type="button" class="nf-btn secondary" id="dpAdd">＋ הוספת מאורע</button>
      <button type="button" class="nf-btn secondary" id="dpPrintToday" title="הדפסת מאורעות היום">🖨️ היום</button>
      <button type="button" class="nf-btn secondary" id="dpPrintAll" title="הדפסת כל המאורעות לפי חודש">🖨️ הכל</button>
    </p>
    <p class="mini-note" style="margin:0.3em 0 0;">המקור — בכל רשומה. חלק מהרשימה מבוסס על תוסף ״ביוגרפיות״ מאת Yair Daniel. מצאתם תאריך שאינו כאן? אפשר להוסיף אותו בעצמכם (＋), או <a href="#" id="dpReport">לשלוח לנו דיווח</a> ונוסיף אותו לכולם.</p>
  </div>`;
}

function wireDatesPageHeader(root){
  const $ = (id) => root.querySelector('#' + id);
  const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
  // טיימר החורבן: אותו צומת של החלונית הישנה מועבר לכאן (מזהי ttYears וכו׳ נשארים ייחודיים)
  const slot = root.querySelector('.dp-timer-slot'), timer = document.getElementById('templeTimer');
  if (slot && timer) { slot.appendChild(timer); updateTempleTimer(); }
  on('dpBackToToday', (e) => { e.preventDefault(); dailySelectedDate = null; refreshDatesPage(); });
  on('dpSearchLib', () => { try { Otzaria.call('reader.openSearchTab', { query: $('dpSearchLib').dataset.q, autoSearch: true }).catch(() => {}); } catch (e) {} });
  on('dpHilula', () => { if (typeof openStorePlugin === 'function') openStorePlugin('hilula'); });
  on('dpKidush', () => { if (typeof openStorePlugin === 'function') openStorePlugin('kidush'); });
  on('dpMoadim', () => { if (typeof openStorePlugin === 'function') openStorePlugin('moadim'); });
  on('dpAdd', () => openDateEventForm(null));
  on('dpPrintToday', () => printDailyToday());
  on('dpPrintAll', () => printAllDateEvents());
  on('dpReport', (e) => { e.preventDefault(); openPersonalArea('drafts'); });
}

// הכרטיס בצד: שורת המאורע (עם ✏️ ו-🚩 של החלונית הישנה), ושאר המאורעות של אותו תאריך
function openDateEventCard(entry){
  const evs = entry.__dateEvs || [entry.__dateEv];
  const ev = evs[0];
  let html = `<h2>📅 ${esc(ev.day)}' ${esc(ev.month)}</h2>`
    + `<div class="entry-sub">${evs.length > 1 ? evs.length + ' מאורעות מן התנ״ך והתלמוד בתאריך זה' : 'מאורע מן התנ״ך והתלמוד'}</div>`
    + (evs.some(e => e.__custom) ? `<div class="edited-note">➕ חלק מהמאורעות כאן נוספו על ידכם ונשמרו במכשיר זה.</div>`
      : evs.some(e => e.__edited) ? `<div class="edited-note">✏️ חלק מהמאורעות כאן נערכו על ידכם. לשחזור — ✏️ ליד המאורע ואז ״שחזור״.</div>` : '')
    + evs.map(x => dateEventRow(x, x.month)).join('');
  html += `<p style="margin-top:1em;"><button type="button" class="nf-btn secondary" id="dpCardSearch" data-q="${esc(ev.day + "' " + ev.month)}">🔎 חיפוש התאריך בספרייה</button></p>`;
  if (typeof setUnsaved === 'function') setUnsaved(false);
  entryModalInner.innerHTML = maskDivineName(html);
  wireDateEventLinks(entryModalInner);
  const s = entryModalInner.querySelector('#dpCardSearch');
  if (s) s.addEventListener('click', () => { try { Otzaria.call('reader.openSearchTab', { query: s.dataset.q, autoSearch: true }).catch(() => {}); } catch (e) {} });
  entryOverlay.classList.add('open');
}

// --- חיבורים לקוד הקיים ---
(function(){
  // 1. רשת המדריך: ראש העמוד מעל האריחים
  const _renderGuideGrid = renderGuideGrid;
  const timerEl = document.getElementById('templeTimer');
  const timerHome = timerEl && timerEl.parentNode, timerNext = timerEl && timerEl.nextSibling;
  renderGuideGrid = function(filterText){
    // הטיימר מושאל לראש העמוד — מחזירים אותו לבית שלו לפני שהרשת נבנית מחדש, אחרת הוא נמחק
    if (timerEl && timerHome && timerEl.parentNode !== timerHome) timerHome.insertBefore(timerEl, timerNext);
    _renderGuideGrid(filterText);
    if (!datesPageOpen()) return;
    guideGrid.insertAdjacentHTML('afterbegin', datesPageHeaderHTML());
    wireDatesPageHeader(guideGrid);
  };
  // 2. כרטיס: ערך תאריך נפתח בכרטיס התאריך (גם מניווט אחורה/קדימה ומסימניות)
  const _openEntryDetail = openEntryDetail;
  openEntryDetail = function(entry){
    if (entry && entry.__dateEv) return openDateEventCard(entry);
    return _openEntryDetail.apply(this, arguments);
  };
  // 3. עריכה/הוספה/מחיקה והגדרות קוראות ל-renderDailyEventBody — מרעננים גם את העמוד
  const _renderDaily = renderDailyEventBody;
  renderDailyEventBody = function(){
    try { _renderDaily.apply(this, arguments); } catch(_){}
    refreshDatesPage();
  };
  // 4. הטיימר נעצר כשיוצאים מהעמוד
  const stopTimer = () => { if (templeTimerInterval && !datesPageOpen() && !dailyEventOverlay.classList.contains('open')) { clearInterval(templeTimerInterval); templeTimerInterval = null; } };
  if (typeof guideBackBtn !== 'undefined' && guideBackBtn) guideBackBtn.addEventListener('click', () => setTimeout(stopTimer, 0));
})();
