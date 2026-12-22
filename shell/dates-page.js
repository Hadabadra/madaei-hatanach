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

// #855.1 — שורת המקור והקרדיט בתחתית העמוד, לא בראשו
function datesPageFooterHTML(){
  return `<div class="dates-page-foot" style="grid-column:1/-1;margin-top:1.2em;">
    <p class="mini-note" style="margin:0;">המקור — בכל רשומה. חלק מהרשימה מבוסס על תוסף ״ביוגרפיות״ מאת Yair Daniel. מצאתם תאריך שאינו כאן? אפשר להוסיף אותו בעצמכם (＋), או <a href="#" id="dpReport">לשלוח לנו דיווח</a> ונוסיף אותו לכולם.</p>
  </div>`;
}
// תאריך לחיפוש בספרייה בכתיב המקובל: כ״ח כסלו, ח׳ טבת (״אדר א/ב״ → ״אדר״)
function datesSearchQuery(day, month){
  const d = String(day || '').replace(/['"׳״]/g, '');
  const dd = d.length > 1 ? d.slice(0, -1) + '״' + d.slice(-1) : d + '׳';
  return dd + ' ' + String(month || '').replace(/^מר(?=חשון)/, '').replace(/\s+[אב]['׳]?$/, '');
}

// ראש העמוד: התאריך, מנין שטרות, טיימר החורבן, וכפתורי הספרייה והתוספים המשלימים
function datesPageHeaderHTML(){
  const { t, sel } = buildDatesPageData();
  // #855.4 — שני מניינים בולטים: לבריאת העולם בצד אחד, למנין שטרות בצד השני (גדולים מטיימר החורבן)
  const dateLine = sel
    ? `לפי התאריך שנבחר ביומן של אוצריא (${esc(sel.toLocaleDateString('he-IL'))}) · <a href="#" id="dpBackToToday">חזרה להיום</a>`
    : `היום ${esc(gregDateStr())}`;
  // 7.12.0 (#1084): התאריכים והשעה בשורה אחת, באותו גובה; ⓘ ליד כל אחד — הסבר בחלונית
  // 7.15.0 (#1118): חמש משבצות נמוכות בשורה אחת — בריאה, לועזי, שטרות, חורבן, השעה; טיימר החורבן הגבוה כבר לא בעמוד
  const info = k => `<button type="button" class="dp-info" data-dpinfo="${k}" title="מה זה?" aria-label="הסבר">ⓘ</button>`;
  const years = `<div class="dp-dates">`
    + `<span class="dp-d"><small>לבריאת העולם ${info('heb')}</small><b>${esc(t.dayLetters)}' ${esc(t.monthName)} ה׳${esc(hebYearStr(t.raw.year))}</b></span>`
    + `<span class="dp-d"><small>${sel ? 'התאריך שנבחר ביומן' : 'התאריך הלועזי'} ${info('greg')}</small><b>${esc(sel ? sel.toLocaleDateString('he-IL') : gregDateStr())}</b></span>`
    + `<span class="dp-d"><small>למנין שטרות ${info('shtarot')}</small><b>שנת ${shtarotYear(t.raw.year)}</b></span>`
    + `<span class="dp-d"><small>לחורבן הבית ${info('churban')}</small><b>שנת ${churbanYear(t.raw.year)}</b></span>`
    + `<span class="dp-d"><small>השעה כעת</small><b id="dpClock">${new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}</b></span>`
    + `</div>`;
  // #826 — גרשיים עבריים (״ ׳) ולא מירכאות: המירכאה קטעה את החיפוש אחרי האות הראשונה (״כ״ במקום ״כ״ח כסלו״)
  const q = datesSearchQuery(t.dayLetters, t.monthName);
  const moed = typeof upcomingMoed === 'function' ? upcomingMoed(sel || new Date()) : null;
  return `<div class="dates-page-head" style="grid-column:1/-1;">
    ${years}
    ${sel ? `<p class="panel-hint" style="margin:0 0 0.5em;">${dateLine}</p>` : ''}
    <p class="dp-actions">
      <button type="button" class="nf-btn secondary" id="dpOtzCal" title="פאנל הכלים של אוצריא — שם נמצא לוח השנה">📅 לוח השנה של אוצריא</button>
      <button type="button" class="nf-btn secondary" id="dpSearchLib" data-q="${esc(q)}">🔎 חיפוש ״${esc(q)}״ בספרייה</button>
      <button type="button" class="nf-btn secondary" id="dpHilula" title="לוח ימי ההילולא של גדולי ישראל">🕯 ימי ההילולא — ״יומא דהילולא״ ↗</button>
      <button type="button" class="nf-btn secondary" id="dpKidush" title="איורים ללוח העברי: מופעי הירח, המולד ומהלך השמש">🌙 הלוח העברי — ״קידוש החודש״ ↗</button>
      ${moed ? `<button type="button" class="nf-btn secondary" id="dpMoadim" title="מקורות לכל מועד מתוך ספריית אוצריא">📚 ${esc(moed.inDays ? 'לקראת ' + moed.name : moed.name)} — ״מועדי ישראל״ ↗</button>` : ''}
      <button type="button" class="nf-btn secondary" id="dpPrintToday" title="הדפסת מאורעות היום">🖨️ היום</button>
      <button type="button" class="nf-btn secondary" id="dpPrintAll" title="הדפסת כל המאורעות לפי חודש">🖨️ הכל</button>
    </p>
  </div>`;
}

const DP_INFO = {
  heb: ['התאריך העברי — לבריאת העולם', 'הלוח העברי מונה את השנים מבריאת העולם, והחודשים לפי מולד הלבנה. השנה העברית מתחלפת בראש השנה (א׳ תשרי), והיום מתחלף בערב — לכן אפשר לבחור בהגדרות מתי מתחלף ״ערך היום״ (בחצות, בשקיעה או בצאת הכוכבים). חודש אדר מוכפל בשנה מעוברת (אדר א׳ ואדר ב׳), כדי שהמועדים יחולו בעונתם.'],
  greg: ['התאריך הלועזי', 'התאריך לפי הלוח הכללי הנהוג בעולם, שבו היום מתחלף בחצות. הוא מוצג כדי להקל על ההתמצאות; כל המאורעות בעמוד מסודרים לפי התאריך העברי. אם בחרתם תאריך ביומן של אוצריא — העמוד מציג את המאורעות של אותו יום.'],
  shtarot: ['מנין שטרות', 'מנין השנים שנהגו בו בישראל בשטרות — גיטין, כתובות ושטרי מכר — במשך דורות רבים. הוא מתחיל בתחילת מלכות יוון (״בגולה אין מונין אלא למלכי יוונים״ — עבודה זרה י ע״א). השנה הראשונה למנין שטרות היא שנת ג׳תמ״ט לבריאת העולם, ולכן: השנה למנין שטרות = השנה העברית פחות 3449. למשל, השנה ה׳תשפ״ז היא שנת 2338 לשטרות.'],
  churban: ['לחורבן הבית', 'מנין השנים מחורבן הבית השני, שחרב בתשעה באב שנת ג׳תתכ״ח לבריאת העולם (לפי החשבון המקובל, סדר עולם). מוצגת השנה הנוכחית במנין זה: השנה העברית פחות 3828. הטיימר מונה שנים שלמות שעברו מאז ט׳ באב, ולכן הוא מראה שנה אחת פחות ממספר השנה. תחילת המניין — ט׳ באב לעת ערב: אז הוצתה האש בהיכל, והוא נשרף עד שקיעת החמה ביום העשירי (תענית כט ע״א; שולחן ערוך אורח חיים תקנח, א). שעת הערב נקבעה בקירוב לשש, ולכן השעות, הדקות והשניות הן להמחשה.']
};
// 7.18.0 (#1122): הטיימר המלא (שנים, חודשים, ימים, שעות, דקות, שניות) — ב-ⓘ של ״לחורבן הבית״
function churbanTimerHTML(){
  const u = [['ttYears', 'שנים'], ['ttMonths', 'חודשים'], ['ttDays', 'ימים'], ['ttHours', 'שעות'], ['ttMinutes', 'דקות'], ['ttSeconds', 'שניות']];
  return '<div class="temple-timer"><div class="tt-title">זמן שחלף מאז חורבן בית המקדש השני</div><div class="tt-row">'
    + u.map(x => '<div class="tt-unit"><div class="tt-value" data-tt="' + x[0] + '">0</div><div class="tt-label">' + x[1] + '</div></div>').join('')
    + '</div><div class="tt-verse">״וְהָרְאֵנוּ בְּבִנְיָנוֹ וְשַׂמְּחֵנוּ בְּתִקּוּנוֹ״</div></div>';
}
function dpInfoDialog(k){
  const v = DP_INFO[k]; if (!v) return;
  let d = document.getElementById('dpInfoDlg');
  if (!d){ d = document.createElement('div'); d.id = 'dpInfoDlg'; d.className = 'dp-info-dlg'; document.body.appendChild(d);
    d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('.dp-info-x')) d.hidden = true; }); }
  d.innerHTML = `<div class="dp-info-box" role="dialog"><button type="button" class="dp-info-x" aria-label="סגירה">✕</button><h3>${esc(v[0])}</h3>${k === 'churban' ? churbanTimerHTML() : ''}<p>${esc(v[1])}</p></div>`;
  d.hidden = false;
  if (k === 'churban') updateTempleTimer();   // ממשיך לרוץ כל שנייה בטיימר של העמוד
}
function wireDatesPageHeader(root){
  const $ = (id) => root.querySelector('#' + id);
  root.querySelectorAll('[data-dpinfo]').forEach(b => b.addEventListener('click', ev => { ev.preventDefault(); ev.stopPropagation(); dpInfoDialog(b.dataset.dpinfo); }));
  { const b = $('dpOtzCal'); if (b) b.addEventListener('click', () => {
    if (!(window.Otzaria && Otzaria.call)) return;
    Otzaria.call('navigation.goTo', { target: 'more' }).then(() => Otzaria.call('ui.showMessage', { message: 'לוח השנה נמצא בפאנל הכלים של אוצריא' })).catch(() => {});
  }); }
  const on = (id, fn) => { const el = $(id); if (el) el.addEventListener('click', fn); };
  // טיימר החורבן: אותו צומת של החלונית הישנה מועבר לכאן (מזהי ttYears וכו׳ נשארים ייחודיים)
  // 7.15.0 (#1118): במקום הטיימר — משבצת ״לחורבן הבית״ בשורת התאריכים
  on('dpBackToToday', (e) => { e.preventDefault(); dailySelectedDate = null; refreshDatesPage(); });
  on('dpSearchLib', () => { try { Otzaria.call('reader.openSearchTab', { query: $('dpSearchLib').dataset.q, autoSearch: true }).catch(() => {}); } catch (e) {} });
  on('dpHilula', () => { if (typeof openStorePlugin === 'function') openStorePlugin('hilula'); });
  on('dpKidush', () => { if (typeof openStorePlugin === 'function') openStorePlugin('kidush'); });
  on('dpMoadim', () => { if (typeof openStorePlugin === 'function') openStorePlugin('moadim'); });
  // 7.15.0 (#1118): ״הוספת מאורע״ עבר ל״הוספת ערך חדש״ בסרגל הראשי (אפשרות ״ערך היום״)
  on('dpPrintToday', () => printDailyToday());
  on('dpPrintAll', () => printAllDateEvents());
  on('dpReport', (e) => { e.preventDefault(); openPersonalArea('drafts'); });
}

// הכרטיס בצד — 6.31.0 (#951): כרטיס רגיל של מדריך (אותו סרגל: שמירה, סימנייה, שליחה, הדפסה, הצעת עריכה,
// דיווח, העתקה), ובתוכו שורות המאורעות עם ✏️ ו-🚩 לכל מאורע (עריכה/הוספה/מחיקה — פונקציות home.js).
// _stdOpenEntryDetail נקבע בחיבורים למטה: openEntryDetail הרגיל, לפני העטיפה של עמוד התאריכים.
let _stdOpenEntryDetail = null;
function dateCardEntry(entry){
  const evs = entry.__dateEvs || [entry.__dateEv];
  return Object.assign({}, entry, {
    name: entry.name,
    role: evs.length > 1 ? evs.length + ' מאורעות מן התנ״ך והתלמוד בתאריך זה' : 'מאורע מן התנ״ך והתלמוד',
    explanation: '',
    sources: evs.map(e => e.source).filter(Boolean).join('; '),
    aliases: [],
  });
}
function openDateEventCard(entry){
  const evs = entry.__dateEvs || [entry.__dateEv];
  const ev = evs[0];
  if (_stdOpenEntryDetail) {
    try { _stdOpenEntryDetail(dateCardEntry(entry)); } catch (e) { _stdOpenEntryDetail = null; return openDateEventCard(entry); }
    const box = document.createElement('div');
    box.className = 'date-card-events';
    box.innerHTML = maskDivineName(
      (evs.some(e => e.__custom) ? `<div class="edited-note">➕ חלק מהמאורעות כאן נוספו על ידכם ונשמרו במכשיר זה.</div>`
        : evs.some(e => e.__edited) ? `<div class="edited-note">✏️ חלק מהמאורעות כאן נערכו על ידכם. לשחזור — ✏️ ליד המאורע ואז ״שחזור״.</div>` : '')
      + `<div class="field-label">המאורעות</div>` + evs.map(x => dateEventRow(x, x.month)).join('')
      + `<p style="margin-top:1em;"><button type="button" class="nf-btn secondary" id="dpAddHere">➕ הוספת מאורע</button> `
      + `<button type="button" class="nf-btn secondary" id="dpCardSearch" data-q="${esc(datesSearchQuery(ev.day, ev.month))}">🔎 חיפוש התאריך בספרייה</button></p>`);
    // שורת ״כינויים״ של הכרטיס הרגיל אינה שייכת לתאריך — במקומה: מספר המאורעות
    const sub = [...entryModalInner.querySelectorAll('.entry-sub')].find(x => /^כינויים:/.test(x.textContent.trim()));
    if (sub) sub.textContent = evs.length > 1 ? evs.length + ' מאורעות מן התנ״ך והתלמוד בתאריך זה' : 'מאורע מן התנ״ך והתלמוד';
    const head = sub || entryModalInner.querySelector('h2');
    if (head && head.parentNode) head.parentNode.insertBefore(box, head.nextSibling); else entryModalInner.appendChild(box);
    wireDateEventLinks(box);
    const s = box.querySelector('#dpCardSearch');
    if (s) s.addEventListener('click', () => { try { Otzaria.call('reader.openSearchTab', { query: s.dataset.q, autoSearch: true }).catch(() => {}); } catch (e) {} });
    const a = box.querySelector('#dpAddHere');
    if (a) a.addEventListener('click', () => openDateEventForm(null));
    return;
  }
  // גיבוי — הכרטיס הקודם (אם הכרטיס הרגיל נכשל)
  let html = `<h2>📅 ${esc(ev.day)}' ${esc(ev.month)}</h2>`
    + `<div class="entry-sub">${evs.length > 1 ? evs.length + ' מאורעות מן התנ״ך והתלמוד בתאריך זה' : 'מאורע מן התנ״ך והתלמוד'}</div>`
    + evs.map(x => dateEventRow(x, x.month)).join('');
  html += `<p style="margin-top:1em;"><button type="button" class="nf-btn secondary" id="dpCardSearch" data-q="${esc(datesSearchQuery(ev.day, ev.month))}">🔎 חיפוש התאריך בספרייה</button></p>`;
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
    guideGrid.insertAdjacentHTML('beforeend', datesPageFooterHTML());
    wireDatesPageHeader(guideGrid);
  };
  // 2. כרטיס: ערך תאריך נפתח בכרטיס התאריך (גם מניווט אחורה/קדימה ומסימניות)
  const _openEntryDetail = openEntryDetail;
  _stdOpenEntryDetail = _openEntryDetail;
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

// 6.25.0 (#855.3, #831) — הסבר על כל חודש ב-ⓘ של הקטגוריה: מקום השם בתנ״ך, השם הקדום, המזל ומה שבו.
// השמות הנוכחיים — ״שמות החדשים עלו עמהם מבבל״ (ירושלמי ראש השנה א, ב); בתורה החודשים נקראים במספרם,
// מניסן, ״החדש הזה לכם ראש חדשים״ (שמות יב, ב). סדר המזלות לחודשים — כמקובל.
const MONTH_ABOUT = {
  'ניסן': ['ראשון לחודשים — ״החדש הזה לכם ראש חדשים״ (שמות יב, ב).', '״חדש האביב״ (שמות יג, ד; דברים טז, א).', 'טלה', 'יציאת מצרים וחג הפסח; ראש השנה למלכים ולרגלים (משנה ראש השנה א, א).'],
  'אייר': ['החודש השני.', '״חדש זו הוא החדש השני״ (מלכים א ו, א) — בו החל שלמה לבנות את הבית.', 'שור', 'ספירת העומר; פסח שני בי״ד בו.'],
  'סיון': ['החודש השלישי.', '״בחדש השלישי הוא חדש סיון״ (אסתר ח, ט).', 'תאומים', 'מתן תורה וחג השבועות.'],
  'תמוז': ['החודש הרביעי.', '״החדש הרביעי״ (ירמיהו לט, ב; זכריה ח, יט — ״צום הרביעי״).', 'סרטן', 'י״ז בתמוז — הובקעה העיר ונשתברו הלוחות (משנה תענית ד, ו).'],
  'אב': ['החודש החמישי.', '״בחדש החמישי״ (מלכים ב כה, ח; ״צום החמישי״ — זכריה ח, יט).', 'אריה', 'תשעה באב — חורבן שני הבתים; ט״ו באב.'],
  'אלול': ['החודש השישי.', '״בעשרים וחמשה לאלול״ (נחמיה ו, טו).', 'בתולה', 'חודש הרחמים והתשובה לפני הימים הנוראים; ראש השנה למעשר בהמה (משנה ראש השנה א, א).'],
  'תשרי': ['החודש השביעי, ובו ראש השנה לשנים.', '״בירח האתנים בחג הוא החדש השביעי״ (מלכים א ח, ב).', 'מאזנים', 'ראש השנה, יום הכיפורים, סוכות ושמיני עצרת.'],
  'חשון': ['החודש השמיני; נקרא גם מרחשון.', '״בירח בול הוא החדש השמיני״ (מלכים א ו, לח) — בו נשלם בניין הבית.', 'עקרב', 'בו התחיל המבול (בראשית ז, יא — לדעת רבי אליעזר, ראש השנה יא:).'],
  'כסלו': ['החודש התשיעי.', '״בארבעה לחדש התשעי בכסלו״ (זכריה ז, א); ״בחדש כסלו״ (נחמיה א, א).', 'קשת', 'חנוכה מכ״ה בו.'],
  'טבת': ['החודש העשירי.', '״בחדש העשירי הוא חדש טבת״ (אסתר ב, טז).', 'גדי', 'עשרה בטבת — סמך מלך בבל על ירושלים (מלכים ב כה, א).'],
  'שבט': ['החודש האחד עשר.', '״לעשתי עשר חדש הוא חדש שבט״ (זכריה א, ז).', 'דלי', 'ט״ו בשבט — ראש השנה לאילן כדברי בית הלל (משנה ראש השנה א, א).'],
  'אדר': ['החודש השנים עשר; בשנה מעוברת — אדר ראשון ואדר שני.', '״שנים עשר הוא חדש אדר״ (אסתר ג, ז).', 'דגים', 'פורים; ״משנכנס אדר מרבין בשמחה״ (תענית כט.).'],
};
(function(){
  const C = window.CAT_ABOUT = window.CAT_ABOUT || {};
  const general = '<p class="muted">שמות החודשים שבידינו — ״שמות החדשים עלו עמהם מבבל״ (ירושלמי ראש השנה א, ב); בתורה החודשים נקראים במספרם, מניסן.</p>';
  Object.keys(MONTH_ABOUT).forEach(m => {
    const [what, tanakh, mazal, inIt] = MONTH_ABOUT[m];
    C['dates:m:' + m] = `<p>${esc(what)}</p><ul><li><b>השם בתנ״ך:</b> ${esc(tanakh)}</li><li><b>המזל:</b> ${esc(mazal)}</li><li><b>מה בו:</b> ${esc(inIt)}</li></ul>${general}`;
  });
})();
