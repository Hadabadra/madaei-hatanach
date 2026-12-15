// 7.0.0 — מדריך ״שנות דור ודור״ בנוי מחדש:
//   #964 — כל תקופה היא קטגוריה, ותחתיה כרטיס סקירה + כרטיס לכל מאורע ולכל מלחמה. בכל כרטיס מאורע: מי עמד
//          בראש באותה שנה — מנהיג/שופט, מלך יהודה ומלך ישראל, הנביאים, מלכי האומות שנלחמו בהם, ובבית שני —
//          שליטי פרס, יון, חשמונאי, בית הורדוס ונציבי רומי (guides/_shared/kings-sync.js), עם קישורים לכרטיסים.
//   #957 — טבלה משווה של מלכי יהודה וישראל, הנביאים והאויבים; והאותו מידע בכרטיס כל מלך במדריך האישים.
//   #958 — טבלת השליטים ושרי הצבא בבית שני; מלחמות נוספות ב-period-wars-2.js.
//   #960 — הסבר מורחב לכל תקופה (guides/_shared/period-texts.js).
//   #961 — ייצוא ״מי חי בשנים…״: טבלה עם תיאור קצר, כקובץ HTML עם ציון הזכויות והקישורים.
// נטען אחרי shell/periods-page.js ולפני shell/virtual-refs.js. אין להפוך ל-type="module".

// מזהי כרטיסי המלכים באישי התנ״ך (כמו KINGS_J / KINGS_I ב-shell/guides.js)
const KS_IDS = { 'שלמה': 'p1087', 'רחבעם': 'p0429', 'אבים': 'p0626', 'אסא': 'p0623', 'יהושפט': 'p1704', 'יהורם': 'p1762',
  'אחזיהו': 'p1815', 'עתליה': 'p1130s1', 'יהואש': 'p1651', 'אמציהו': 'p0519', 'עזיהו': 'p0329', 'יותם': 'p1689', 'אחז': 'p0613',
  'חזקיהו': 'p0357', 'מנשה': 'p1718', 'אמון': 'p0862', 'יאשיהו': 'p1386', 'יהואחז': 'p1894', 'יהויקים': 'p1014', 'יהויכין': 'p1300',
  'צדקיהו': 'p1722', 'ירבעם בן נבט': 'p1657', 'נדב': 'p0334', 'בעשא': 'p0370', 'זמרי': 'p0410s2', 'עמרי': 'p0690', 'אחאב': 'p1611',
  'אחזיה בן אחאב': 'p1814', 'יהורם בן אחאב': 'p1761', 'יהוא': 'p1745', 'יהואחז בן יהוא': 'p1895', 'יואש בן יהואחז': 'p1652',
  'ירבעם בן יואש': 'p1658', 'זכריה בן ירבעם': 'p1829', 'שלום בן יבש': 'p1839', 'מנחם בן גדי': 'p1911', 'פקחיה': 'p0478', 'פקח בן רמליהו': 'p0468' };

// שם ← [מדריך, שם הכרטיס]; null כשאין כרטיס
const KS_ALIAS = { 'מיכה המורשתי': 'מיכה', 'יונה בן אמיתי': 'יונה', 'חנני הרואה': 'חנני', 'אוריהו בן שמעיהו': 'אוריהו',
  'בן הדד מלך ארם': 'בן הדד (מלך ארם בימי אחאב)', 'פרעה נכה מלך מצרים': 'פרעה נכה', 'יוחנן כהן גדול': 'יוחנן כהן גדול' };
function ksCard(name){
  if (!name) return null;
  if (KS_ALIAS[name] && KS_ALIAS[name] !== name) return ksCard(KS_ALIAS[name]);
  if (/^פרעה נכה/.test(name)) name = 'פרעה נכה';
  const ppl = dataCache.people || [], tal = dataCache.amoraim || [];
  if (KS_IDS[name]){ const e = ppl.find(x => x.id === KS_IDS[name]); if (e) return ['people', e.name]; }
  const head = String(name).split(/\s+(?:מלך|ו|—|\()/)[0].trim();
  for (const [cat, list] of [['people', ppl], ['amoraim', tal]]){
    let e = list.find(x => x.name === name) || list.find(x => x.name === head);
    if (!e) e = list.find(x => x.name.indexOf(head + ' (') === 0 || x.name.indexOf(head + ' בן ') === 0);
    if (e) return [cat, e.name];
  }
  return null;
}
function ksLink(name, label){
  const c = ksCard(name);
  const t = esc(label || name);
  return c ? `<a href="#" class="xlink" data-goto-cat="${esc(c[0])}" data-goto-entry="${esc(c[1])}">${PERIOD_LINK_ICON[c[0]] || ''} ${t}</a>` : t;
}
const ksYears = x => esc(periodYearStr(x.from)) + (x.to !== x.from ? '–' + esc(periodYearStr(x.to)) : '');
const KS_NOTE = 'שנות המלכים לפי חשבון סדר עולם כמקובל (סדר הדורות), עם החפיפות שבכתוב: יהורם בחיי יהושפט, עזיהו בחיי אמציהו, יותם בימי צרעת עזיהו. אורך המלכות והסנכרון — מן הפסוקים שבספר מלכים. השנים לא נבדקו כאן מול לשון סדר עולם — <b>לא אומת</b>.';

// --- כרטיסי המאורעות והמלחמות ---
const PV7_USED = new Set();
function pv7Name(t, pname){
  let n = t; if (PV7_USED.has(n)) n = t + ' (' + pname + ')';
  PV7_USED.add(n); return n;
}
function pv7YearOf(e){
  if (e.y) return { y: e.y, by: '' };
  // בלי שנה: לפי המלך הראשון שבקישורים (ימי מלכותו)
  const C = kingsSyncCompute(), all = C.judah.concat(C.israel);
  for (const l of e.links || []){
    const k = all.find(x => { const c = ksCard(x.name); return c && c[1] === l[1]; });
    if (k) return { y: Math.round((k.from + k.to) / 2), by: 'בימי ' + k.name };
  }
  return null;
}
function pv7ContextHTML(e){
  const Y = pv7YearOf(e); if (!Y) return '';
  const w = whoAtYear(Y.y); if (!w) return '';
  const rows = [];
  const row = (label, items) => { if (items.length) rows.push(`<tr><th style="text-align:start;padding-inline-end:0.8em;white-space:nowrap;vertical-align:top;">${label}</th><td>${items.join(' · ')}</td></tr>`); };
  row('מנהיג / שופט', w.leaders.map(l => ksLink(l.name) + ` <span class="muted">(${esc(l.title)}${l.unv ? ', לא אומת' : ''})</span>`));
  if (Y.y >= 2516 && Y.y <= 2871 && typeof JUDGE_YEARS === 'object')
    row('שופט', Object.keys(JUDGE_YEARS).filter(n => Y.y >= JUDGE_YEARS[n][0] && Y.y <= JUDGE_YEARS[n][1]).map(n => ksLink(n) + ' <span class="muted">(לא אומת)</span>'));
  row('מלך יהודה', w.judah.map(k => ksLink(k.name) + ` <span class="muted">(${ksYears(k)})</span>`));
  row('מלך ישראל', w.israel.map(k => ksLink(k.name) + ` <span class="muted">(${ksYears(k)})</span>`));
  row('נביאים', w.prophets.map(p => ksLink(p.name) + (p.unv ? ' <span class="muted">(לא אומת)</span>' : '')));
  row('נלחמו בהם', w.enemies.map(x => ksLink(x.name) + ` <span class="muted">(${esc(x.src)})</span>`));
  row('שליטים מישראל', w.rulers.filter(r => r.side === 'ours').map(r => ksLink(r.name) + ` <span class="muted">(${esc(r.title)})</span>`));
  row('שליטי האומות', w.rulers.filter(r => r.side === 'them').map(r => ksLink(r.name) + ` <span class="muted">(${esc(r.title)})</span>`));
  if (!rows.length) return '';
  return `<h3 style="margin-top:1em;">מי עמד בראש ${Y.by ? esc(Y.by) : 'בשנת ' + esc(periodYearStr(Y.y))}</h3>`
    + `<table class="pv7-ctx" style="border-collapse:collapse;">${rows.join('')}</table>`
    // #991 — ההערה על חשבון שנות המלכים רק כשיש מלכים בטבלה, וההערה על שליטי בית שני רק כשיש שליטים
    + ((w.judah.length || w.israel.length || w.rulers.length) ? `<p class="mini-note">${(w.judah.length || w.israel.length) ? KS_NOTE : ''}${w.rulers.length ? ' שנות השליטים בבית שני — בקירוב, לפי ספרי ההיסטוריה.' : ''}</p>` : '');
}
function pv7EventExtrasHTML(ev){
  const e = ev.e;
  const links = (e.links || []).length ? `<p class="mini-note">קשור: ${e.links.map(([c, n]) => {
    const has = !dataCache[c] || dataCache[c].some(x => x.name === n);
    return has ? `<a href="#" class="xlink" data-goto-cat="${esc(c)}" data-goto-entry="${esc(n)}">${PERIOD_LINK_ICON[c] || ''} ${esc(n)}</a>` : esc(n);
  }).join(' · ')}</p>` : '';
  return links + pv7ContextHTML(e)
    + `<p style="margin-top:0.8em;"><a href="#" class="xlink" data-goto-cat="periods" data-goto-entry="${esc(ev.p.name)}">⏳ לכרטיס התקופה ״${esc(ev.p.name)}״</a></p>`;
}

// --- טבלה משווה: מלכי יהודה וישראל, הנביאים והאויבים (#957) ---
function pv7WarsOfKing(cardName){
  const out = [];
  if (!dataCache[PERIODS_PAGE_ID]) { try { dataCache[PERIODS_PAGE_ID] = buildPeriodsPageData().data; } catch(_){} }
  (dataCache[PERIODS_PAGE_ID] || []).forEach(x => {
    if (x.__event && x.__event.kind === 'war' && (x.__event.e.links || []).some(l => l[1] === cardName)) out.push(x.name);
  });
  return out;
}
function pv7KingsTableHTML(){
  const C = kingsSyncCompute(), K = KINGS_SYNC;
  const warLinks = name => { const c = ksCard(name); return c ? pv7WarsOfKing(c[1]).map(n => `<a href="#" class="xlink" data-goto-cat="periods" data-goto-entry="${esc(n)}">⚔️ ${esc(n)}</a>`) : []; };
  const rows = C.judah.map(j => {
    const isr = C.israel.filter(i => i.from <= j.to && i.to >= j.from);
    const names = new Set([j.name].concat(isr.map(i => i.name)));
    const proph = K.prophets.filter(p => p[1].some(k => names.has(k))).map(p => ksLink(p[0]) + (p[5] ? '<span class="muted">*</span>' : ''));
    const enem = K.enemies.filter(e => names.has(e[0])).map(e => ksLink(e[1]) + ` <span class="muted">(${esc(e[2])})</span>`);
    const wars = [].concat(...[...names].map(warLinks));
    return `<tr><td style="white-space:nowrap;">${ksYears(j)}</td>`
      + `<td><b>${ksLink(j.name)}</b><div class="mini-note">${esc(j.lenTxt)} · ${esc(j.src)}${j.sync ? ' · ' + esc(j.sync) : ''}</div></td>`
      + `<td>${isr.map(i => ksLink(i.name) + `<div class="mini-note">${ksYears(i)} · ${esc(i.lenTxt)} · ${esc(i.sync)} (${esc(i.src)})</div>`).join('') || '—'}</td>`
      + `<td>${proph.join(' · ') || '—'}</td><td>${enem.join('<br>') || '—'}${wars.length ? '<div class="mini-note">' + [...new Set(wars)].join(' · ') + '</div>' : ''}</td></tr>`;
  }).join('');
  return `<p class="mini-note">${KS_NOTE} גלות שומרון — בשנה השישית לחזקיהו (מלכים ב יח, י): לפי החשבון כאן שנת ${esc(periodYearStr(C.samariaFall))}. נביא שמסומן * — זמנו אינו מפורש בכתוב.</p>`
    + `<div style="overflow-x:auto;"><table class="pv7-table" style="border-collapse:collapse;width:100%;">`
    + `<thead><tr><th>שנים</th><th>מלך יהודה</th><th>מלכי ישראל בימיו</th><th>נביאים</th><th>אויבים ומלחמות</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function pv7RulersTableHTML(){
  const K = KINGS_SYNC;
  const list = K.leaders.map(l => [l[0], l[1], l[2], l[3], l[4], l[5], 'ours']).concat(K.rulers).sort((a, b) => a[2] - b[2]);
  return `<p class="mini-note">בבית שני: פרס 34 שנה, יון 180, חשמונאי 103, בית הורדוס 103 (בבלי עבודה זרה ט ע״א). שנות השליטים היחידים — בקירוב, לפי ספרי ההיסטוריה, ואינן מתיישבות תמיד עם חשבון חז״ל; מה שמסומן ״לא אומת״ — לבדיקה.</p>`
    + `<div style="overflow-x:auto;"><table class="pv7-table" style="border-collapse:collapse;width:100%;"><thead><tr><th>שנים</th><th>שם</th><th>תפקיד</th><th>מקור</th></tr></thead><tbody>`
    + list.map(r => `<tr><td style="white-space:nowrap;">${esc(periodYearStr(r[2]))}${r[3] !== r[2] ? '–' + esc(periodYearStr(r[3])) : ''}</td><td>${r[6] === 'them' ? '🏳 ' : ''}${ksLink(r[0])}</td><td>${esc(r[1])}</td><td class="mini-note">${esc(r[4])}${r[5] ? ' · <b>לא אומת</b>' : ''}</td></tr>`).join('')
    + `</tbody></table></div>`;
}

// --- בניית העמוד: קטגוריה לכל תקופה ---
buildPeriodsPageData = function(){
  PV7_USED.clear();
  const data = [], cats = [];
  PERIODS.forEach((p, i) => {
    const cid = 'per' + i;
    const ageI = PERIOD_AGES.findIndex(a => a.id === p.age);
    cats.push({ id: cid, num: numToHeb(i + 1), label: p.name, blurb: periodYearsLine(p) + (ageI >= 0 ? ' · ' + PERIOD_AGES[ageI].label : '') });
    const evs = (typeof PERIOD_EVENTS === 'object' && PERIOD_EVENTS[p.name]) || [];
    const wars = (typeof PERIOD_WARS === 'object' && PERIOD_WARS[p.name]) || [];
    const n = periodMembers(p).length;
    PV7_USED.add(p.name);
    data.push({ name: p.name, aliases: [], cat: cid,
      role: '⏳ סקירת התקופה · ' + periodYearsLine(p) + (n ? ' · ' + n + ' אישים' : ''),
      methods: [{ explanation: (typeof PERIOD_LONG === 'object' && PERIOD_LONG[p.name]) || p.text }],
      note: 'מקור: ' + p.src + (p.approx ? ' · השנים בקירוב' : ''), __period: p });
    if (p.name === 'תקופת המלכים ובית ראשון')
      data.push({ name: pv7Name('מלכי יהודה וישראל, הנביאים והאויבים — טבלה משווה', p.name), aliases: ['טבלת המלכים'], cat: cid,
        role: '👑 טבלה משווה לפי השנים', methods: [{ explanation: 'כל מלכי יהודה וישראל מימי שלמה ועד החורבן, לפי סדר השנים: כמה מלך כל אחד ובאיזה פסוק, מי מלך בממלכה השנייה באותו זמן, אילו נביאים ניבאו בימיו ואילו מלכים ועמים נלחמו בו — עם קישור לכרטיס של כל אחד ולמלחמות.' }],
        note: 'מקור: ספר מלכים ודברי הימים; כותרות ספרי הנביאים', __table: 'kings', __p: p });
    if (p.name === 'גלות בבל ובית שני')
      data.push({ name: pv7Name('השליטים, הנציבים ושרי הצבא — טבלה', p.name), aliases: ['טבלת השליטים'], cat: cid,
        role: '🏛 פרס, יון, חשמונאי, בית הורדוס ורומי', methods: [{ explanation: 'המנהיגים מישראל והשליטים מן האומות לפי סדר השנים — מימי משה ועד חורבן ביתר: מלכי פרס, אלכסנדר ומלכי יון, בית חשמונאי, הורדוס ובניו, נציבי רומי ושרי הצבא.' }],
        note: 'מקור: עבודה זרה ט ע״א; ספרי המקבים; יוסף בן מתתיהו', __table: 'rulers', __p: p });
    const push = (list, kind) => list.forEach(e => data.push({
      name: pv7Name(e.t, p.name), aliases: [], cat: cid,
      role: (kind === 'war' ? '⚔️ מלחמה' : '📌 מאורע') + (e.y ? ' · ' + (e.approx ? 'בקירוב ' : '') + 'שנת ' + periodYearStr(e.y) : ''),
      methods: [{ explanation: e.d }], note: 'מקור: ' + e.src + (e.unv ? ' · לא אומת' : ''),
      __event: { e, p, kind } }));
    push(evs, 'event'); push(wars, 'war');
  });
  if (typeof applyStoredEdits === 'function') applyStoredEdits(PERIODS_PAGE_ID, data);
  return { data, cats };
};

periodsPageHeaderHTML = function(){
  return `<div class="periods-page-head" style="grid-column:1/-1;">
    <p class="panel-hint" style="margin:0 0 0.4em;">כל תקופה מבריאת העולם ועד סוף ימי הגאונים היא קטגוריה. בכל אחת: כרטיס סקירה עם ההסבר והאישים, וכרטיס לכל מאורע ולכל מלחמה — ובו מי עמד בראש באותה שנה (מנהיג, מלך יהודה ומלך ישראל, נביאים, אויבים, שליטי האומות).</p>
    <p class="mini-note" style="margin:0;">השנים לבריאת העולם: עד חורבן בית שני — לפי סדר עולם רבה; מימי התנאים ואילך — לפי אגרת רב שרירא גאון. שנים שאינן מפורשות מסומנות ״בקירוב״ או ״לא אומת״.
    <button type="button" class="nf-btn secondary" id="pv7Export" style="margin-inline-start:0.6em;">📤 ייצוא: מי חי בשנים…</button></p>
  </div>`;
};

// כרטיס הסקירה: במקום רשימת המאורעות — קישורים לכרטיסי המאורעות שבקטגוריה
periodEventsHTML = function(p){
  const list = (dataCache[PERIODS_PAGE_ID] || []).filter(x => (x.__event && x.__event.p === p) || (x.__table && x.__p === p));
  if (!list.length) return '';
  return `<h3 style="margin-top:1em;">בתקופה זו (${list.length})</h3><div class="group-members">`
    + list.map(x => `<a href="#" class="xlink" data-goto-cat="periods" data-goto-entry="${esc(x.name)}">${x.__table ? '📊' : x.__event.kind === 'war' ? '⚔️' : '📌'} ${esc(x.name)}</a>`).join(' · ') + `</div>`;
};

// ⓘ של כל קטגוריה (תקופה) — ההסבר המורחב
(function(){
  const C = window.CAT_ABOUT = window.CAT_ABOUT || {};
  PERIODS.forEach((p, i) => {
    C[PERIODS_PAGE_ID + ':per' + i] = `<p><b>${esc(periodYearsLine(p))}</b></p><p>${esc((typeof PERIOD_LONG === 'object' && PERIOD_LONG[p.name]) || p.text)}</p><p class="mini-note">מקור: ${esc(p.src)}</p>`;
  });
})();

// כרטיס מלך במדריך האישים (#957): שנים, סנכרון, נביאים, אויבים ומלחמות
function pv7KingBoxHTML(entry){
  const name = Object.keys(KS_IDS).find(k => KS_IDS[k] === entry.id); if (!name) return '';
  const C = kingsSyncCompute(), k = C.judah.concat(C.israel).find(x => x.name === name); if (!k) return '';
  const K = KINGS_SYNC;
  const other = (k.kingdom === 'יהודה' ? C.israel : C.judah).filter(x => x.from <= k.to && x.to >= k.from);
  const proph = K.prophets.filter(p => p[1].indexOf(name) !== -1).map(p => ksLink(p[0]) + ` <span class="muted">(${esc(p[2])})</span>`);
  const enem = K.enemies.filter(e => e[0] === name).map(e => ksLink(e[1]) + ` <span class="muted">(${esc(e[2])})</span>`);
  const wars = pv7WarsOfKing(entry.name);
  return `<div class="pv7-king" style="margin-top:1em;"><h3>👑 מלך ${esc(k.kingdom)} — ${ksYears(k)}</h3>`
    + `<div>${esc(k.lenTxt)} (${esc(k.src)})${k.sync ? ' · ' + esc(k.sync) : ''}</div>`
    + (other.length ? `<div>בממלכת ${k.kingdom === 'יהודה' ? 'ישראל' : 'יהודה'} בימיו: ${other.map(x => ksLink(x.name)).join(' · ')}</div>` : '')
    + (proph.length ? `<div>נביאים בימיו: ${proph.join(' · ')}</div>` : '')
    + (enem.length ? `<div>נלחמו בו: ${enem.join(' · ')}</div>` : '')
    + (wars.length ? `<div>מלחמות: ${wars.map(n => `<a href="#" class="xlink" data-goto-cat="periods" data-goto-entry="${esc(n)}">⚔️ ${esc(n)}</a>`).join(' · ')}</div>` : '')
    + `<div class="mini-note">${KS_NOTE} <a href="#" class="xlink" data-goto-cat="periods" data-goto-entry="מלכי יהודה וישראל, הנביאים והאויבים — טבלה משווה">📊 לטבלה המשווה</a></div></div>`;
}

// --- ייצוא ״מי חי בשנים…״ (#961) ---
async function pv7ExportWhoLived(){
  const want = ['people', 'amoraim'].map(id => CATEGORIES.find(c => c.id === id)).filter(Boolean);
  await Promise.all(want.map(c => loadGuideData(c).catch(() => null)));
  const ans = await Promise.resolve(uiPrompt('שנים לבריאת העולם — מ־עד (למשל 2924-3338). אפשר גם שנה אחת.', '2924-3338'));
  if (!ans) return;
  const m = String(ans).match(/(\d{1,4})\s*(?:[-–—]\s*(\d{1,4}))?/); if (!m) return;
  const a = +m[1], b = +(m[2] || m[1]);
  const rows = [];
  const short = e => String(e.role || (e.roles || []).join(', ') || ((e.methods || [])[0] || {}).explanation || '').replace(/<[^>]+>/g, '').slice(0, 140);
  ['people', 'amoraim'].forEach(cat => (dataCache[cat] || []).forEach(e => {
    const L = typeof lifeOf === 'function' ? lifeOf(e, cat) : null;
    if (L && !L.period && L.from <= b && L.to >= a) rows.push([L.from, e.name, short(e), (L.approx ? 'בקירוב ' : '') + L.from + '–' + L.to, cat === 'people' ? 'אישים בתנ״ך' : 'אנשים מהתלמוד']);
  }));
  const C = kingsSyncCompute();
  C.judah.concat(C.israel).forEach(k => { if (k.from <= b && k.to >= a) rows.push([k.from, k.name, 'מלך ' + k.kingdom + ' (' + k.lenTxt + ', ' + k.src + ')', k.from + '–' + k.to + ' (לא אומת)', 'מלכים']); });
  KINGS_SYNC.rulers.concat(KINGS_SYNC.leaders).forEach(r => { if (r[2] <= b && r[3] >= a) rows.push([r[2], r[0], r[1] + ' (' + r[4] + ')', r[2] + '–' + r[3] + (r[5] ? ' (לא אומת)' : ''), 'מנהיגים ושליטים']); });
  const seen = new Set(), uniq = rows.sort((x, y) => x[0] - y[0]).filter(r => !seen.has(r[1]) && seen.add(r[1]));
  const h = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = `<!DOCTYPE html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>מי חי בשנים ${a}–${b}</title>
<style>body{font-family:David,Arial,sans-serif;margin:2em}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:4px 6px;text-align:start;vertical-align:top}th{background:#eee}footer{margin-top:2em;font-size:0.85em;color:#555}</style></head><body>
<h1>מי חי בשנים ${a}–${b} לבריאת העולם</h1>
<p>${uniq.length} אישים מן המדריכים של ${h(PLUGIN_DISPLAY_NAME)}: אישים בתנ״ך ואנשים מהתלמוד שידועות שנות חייהם, מלכי יהודה וישראל, ומנהיגים ושליטים. השנים לפי סדר עולם רבה ואגרת רב שרירא גאון כפי שבתוסף; מה שמסומן ״בקירוב״ או ״לא אומת״ — לבדיקה.</p>
<table><thead><tr><th>שם</th><th>תיאור קצר</th><th>שנים</th><th>מדריך</th></tr></thead><tbody>
${uniq.map(r => `<tr><td>${h(r[1])}</td><td>${h(r[2])}</td><td>${h(r[3])}</td><td>${h(r[4])}</td></tr>`).join('\n')}
</tbody></table>
<footer>${h(EXPORT_CREDIT.line1)}<br>להורדת התוסף: <a href="${EXPORT_CREDIT.store}">חנות התוספים של אוצריא</a> · <a href="${EXPORT_CREDIT.github}">GitHub</a> (${h(EXPORT_CREDIT.store)} · ${h(EXPORT_CREDIT.github)})</footer></body></html>`;
  const base = 'מי-חי-בשנים-' + a + '-' + b;
  if (typeof saveTextViaDialog === 'function'){
    const r = await saveTextViaDialog(html, base, 'html', true);
    if (r !== null) return;
  }
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob), el = document.createElement('a');
  el.href = url; el.download = base + '.html'; document.body.appendChild(el); el.click(); el.remove();
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch(_){} }, 4000);
}

// --- חיבורים ---
(function(){
  const _open = openEntryDetail;
  openEntryDetail = function(entry){
    const r = _open.apply(this, arguments);
    try {
      if (!entry || typeof entryModalInner === 'undefined' || entryModalInner.querySelector('.pv7-extras')) return r;
      let html = '';
      if (entry.__event) html = pv7EventExtrasHTML(entry.__event);
      else if (entry.__table === 'kings') html = pv7KingsTableHTML();
      else if (entry.__table === 'rulers') html = pv7RulersTableHTML();
      else if (entry.id && Object.values(KS_IDS).indexOf(entry.id) !== -1) html = pv7KingBoxHTML(entry);
      if (html){
        const box = document.createElement('div'); box.className = 'pv7-extras';
        box.innerHTML = typeof maskDivineName === 'function' ? maskDivineName(html) : html;
        entryModalInner.appendChild(box);
      }
    } catch(_){}
    return r;
  };
  document.addEventListener('click', ev => {
    const b = ev.target && ev.target.closest && ev.target.closest('#pv7Export');
    if (!b) return; ev.preventDefault(); pv7ExportWhoLived();
  });
})();
