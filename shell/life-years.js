// 6.26.0 — שנות חיים ופעילות לכל אדם (#874), קישור למדריך התקופות, וסינון לפי טווח שנים (#875).
// מקור השנים, לפי סדר עדיפות:
//  1. entry.life = {from, to, approx, basis} — מפורש בנתונים (סבוראים, אומות העולם, גאונים).
//  2. LIFE_KNOWN — דורות בראשית, האבות, משה ודוד: חשבון הפסוקים וסדר עולם רבה.
//  3. שנה מפורשת בהסבר: ״בשנת N לשטרות״ (מנין שטרות = שנה לבריאה פחות 3448).
//  4. הדור (תנאים/אמוראים) או המאה (גאונים) — בקירוב, לפי החלוקה המקובלת.
//  5. התקופה (era) של אישי התנ״ך — לפי מדריך התקופות, בקירוב.
// כל שנה שאינה מפורשת מסומנת ״בקירוב״, עם הבסיס לחישוב.
const LIFE_KNOWN = {
  'אדם הראשון': [1, 930], 'שת': [130, 1042], 'אנוש': [235, 1140], 'קינן': [325, 1235], 'מהללאל': [395, 1290],
  'ירד': [460, 1422], 'חנוך': [622, 987], 'מתושלח': [687, 1656], 'למך': [874, 1651], 'נח': [1056, 2006],
  'שם': [1558, 2158], 'ארפכשד': [1658, 2096], 'שלח': [1693, 2126], 'עבר': [1723, 2187], 'פלג': [1757, 1996],
  'רעו': [1787, 2026], 'שרוג': [1819, 2049], 'נחור': [1849, 1997], 'תרח': [1878, 2083], 'אברהם': [1948, 2123],
  'שרה': [1958, 2085], 'ישמעאל': [2034, 2171], 'יצחק': [2048, 2228], 'יעקב': [2108, 2255], 'לוי': [2195, 2332],
  'יוסף': [2199, 2309], 'משה': [2368, 2488], 'אהרן': [2365, 2487], 'יהושע': [2406, 2516], 'דוד': [2854, 2924],
};
const LIFE_KNOWN_BASIS = 'לפי חשבון השנים שבפסוקים ולפי סדר עולם רבה';
// גיבוי לאישי התנ״ך שאין להם תקופה: הזמן שבו מתרחש הספר (בקירוב, לפי סדר עולם)
const BOOK_YEARS = { shemot: [2238, 2488, 'ספר שמות'], vayikra: [2448, 2449, 'ספר ויקרא'], bamidbar: [2448, 2488, 'ספר במדבר'], devarim: [2488, 2488, 'ספר דברים'],
  yehoshua: [2488, 2516, 'ספר יהושע'], shoftim: [2516, 2871, 'ספר שופטים'], rut: [2787, 2830, 'מגילת רות'], shmuel: [2830, 2924, 'ספר שמואל'], melachim: [2924, 3338, 'ספר מלכים'],
  yeshayahu: [3142, 3228, 'ספר ישעיהו'], yirmiyahu: [3298, 3340, 'ספר ירמיהו'], yechezkel: [3332, 3352, 'ספר יחזקאל'], eicha: [3338, 3338, 'מגילת איכה'],
  esther: [3392, 3406, 'מגילת אסתר'], daniel: [3319, 3392, 'ספר דניאל'], ezra: [3390, 3442, 'ספר עזרא'], nechemia: [3426, 3442, 'ספר נחמיה'] };
const LIFE_CE = 3760;   // שנה לבריאה פחות 3760 = שנה למניינם
const TANNA_CE = { 'ראשון': [10, 80], 'שני': [80, 120], 'שלישי': [120, 140], 'רביעי': [140, 165], 'חמישי': [165, 200], 'שישי': [200, 220] };
const AMORA_CE = { 'ראשון': [220, 250], 'שני': [250, 290], 'שלישי': [290, 320], 'רביעי': [320, 350], 'חמישי': [350, 375], 'שישי': [375, 425], 'שביעי': [425, 460], 'שמיני': [460, 500] };
const CENT_N = { 'החמישית': 5, 'השישית': 6, 'השביעית': 7, 'השמינית': 8, 'התשיעית': 9, 'העשירית': 10, 'האחת עשרה': 11 };
const CAT_CE = { schools: [-240, 10], tannaim: [10, 220], 'amoraim-early': [220, 290], 'amoraim-mid': [290, 375], 'amoraim-late': [375, 500], savoraim: [475, 589], geonim: [589, 1038] };

function lifeOf(entry, catId){
  if (!entry || entry.__period || entry.__date) return null;
  if (entry.life && entry.life.from) return entry.life;
  catId = catId || (typeof catIdOfEntry === 'function' ? catIdOfEntry(entry) : '');
  if (catId === 'people'){
    const k = LIFE_KNOWN[entry.name] || (entry.aliases || []).map(a => LIFE_KNOWN[a]).find(Boolean);
    if (k) return { from: k[0], to: k[1], approx: entry.name === 'מרים', basis: LIFE_KNOWN_BASIS };
    if (entry.era && typeof PERIODS !== 'undefined'){
      const p = PERIODS.find(x => x.people && x.people.indexOf(entry.era) !== -1);
      if (p) return { from: p.from, to: p.to, approx: true, period: true, basis: 'לפי התקופה ״' + p.name + '״ (שנות התקופה, לא שנות חייו)' };
    }
    const b = BOOK_YEARS[entry.cat];
    if (b) return { from: b[0], to: b[1], approx: true, period: true, basis: 'לפי זמנו של הספר שבו הוא נזכר (' + b[2] + '), לא שנות חייו' };
    return null;
  }
  if (catId !== 'amoraim') return null;
  const expl = ((entry.methods || [])[0] || {}).explanation || '';
  const se = expl.match(/(\d{3,4}) לשטרות/);
  if (se) { const y = +se[1] + 3448; return { from: y - 20, to: y, approx: true, basis: 'לפי השנה המפורשת במקור (' + se[1] + ' לשטרות); תחילת פעולתו משוערת' }; }
  const dor = String(entry.dor || '');
  const g = dor.match(/דור (ראשון|שני|שלישי|רביעי|חמישי|שישי|שביעי|שמיני)/);
  if (g && /tannaim|schools/.test(entry.cat) && TANNA_CE[g[1]]) return ceLife(TANNA_CE[g[1]], 'לפי הדור (' + g[0] + ' לתנאים)');
  if (g && !/סבוראים/.test(dor) && AMORA_CE[g[1]] && /amoraim|nesiut|other/.test(entry.cat)) return ceLife(AMORA_CE[g[1]], 'לפי הדור (' + g[0] + ' לאמוראים)');
  const c = dor.match(/המאה (החמישית|השישית|השביעית|השמינית|התשיעית|העשירית|האחת עשרה)/);
  if (c) { const n = CENT_N[c[1]]; return ceLife([(n - 1) * 100, n * 100], 'לפי המאה (' + c[0] + ')'); }
  if (CAT_CE[entry.cat]) return ceLife(CAT_CE[entry.cat], 'לפי התקופה (שנות התקופה, לא שנות חייו)', true);
  return null;
}
function ceLife(r, basis, period){ return { from: r[0] + LIFE_CE, to: r[1] + LIFE_CE, approx: true, period: !!period, basis }; }

function lifeYearStr(n){ return (typeof periodYearStr === 'function') ? periodYearStr(n) : String(n); }
function lifeCe(n){ const c = n - LIFE_CE; return c > 0 ? c : (1 - c) + ' לפני מניינם'; }
function lifeLineHTML(entry, catId){
  const L = lifeOf(entry, catId);
  if (!L) return '';
  const both = L.from !== L.to;
  const ce = (L.from - LIFE_CE > -400) ? ` <span class="muted">(${lifeCe(L.from)}${both ? '–' + lifeCe(L.to) : ''} למניינם)</span>` : '';
  const what = L.period ? 'התקופה' : 'חי ופעל';
  const txt = both ? `${what}: בין שנת ${lifeYearStr(L.from)} לשנת ${lifeYearStr(L.to)} לבריאת העולם` : `${what}: שנת ${lifeYearStr(L.from)} לבריאת העולם`;
  return `<div class="life-line"><span class="life-txt">🕰️ ${esc(txt)}${ce}${L.approx ? ' · <span class="conf-tag">בקירוב</span>' : ''}</span>`
    + ` <button type="button" class="nf-btn secondary life-period-btn" data-life-mid="${Math.round((L.from + L.to) / 2)}">⏳ מה קרה באותה תקופה</button>`
    + `<div class="mini-note">${esc(L.basis || '')}</div></div>`;
}
function periodForYear(y){
  if (typeof PERIODS === 'undefined') return null;
  const hits = PERIODS.filter(p => y >= p.from && y <= p.to);
  return hits.sort((a, b) => (a.to - a.from) - (b.to - b.from))[0] || PERIODS.reduce((b, p) => Math.abs(p.from - y) < Math.abs(b.from - y) ? p : b, PERIODS[0]);
}

// --- סינון לפי טווח שנים במדריכי האנשים ---
let guideYearRange = null;   // {from, to} בשנים לבריאה
const LIFE_GUIDES = ['people', 'amoraim'];
function parseYearInput(raw, unit){
  let s = String(raw || '').trim(); if (!s) return null;
  let n;
  if (/^\d+$/.test(s)) n = +s;
  else {   // שנה עברית: ה׳תשפ״ז / תשפז / ד׳רל״ו
    const V = { א:1,ב:2,ג:3,ד:4,ה:5,ו:6,ז:7,ח:8,ט:9,י:10,כ:20,ך:20,ל:30,מ:40,ם:40,נ:50,ן:50,ס:60,ע:70,פ:80,ף:80,צ:90,ץ:90,ק:100,ר:200,ש:300,ת:400 };
    const m = s.match(/^([א-ט])['׳]\s*(.*)$/); let th = 0;
    if (m){ th = V[m[1]] * 1000; s = m[2]; }
    n = th + [...s.replace(/[^א-ת]/g, '')].reduce((a, ch) => a + (V[ch] || 0), 0);
    if (!th && n < 1000) n += 5000;   // ״תשפז״ בלי אלפים — האלף הנוכחי
    unit = 'am';
  }
  return unit === 'ce' ? n + LIFE_CE : n;
}
function yearRangeOk(entry){
  if (!guideYearRange || !currentGuideCat || LIFE_GUIDES.indexOf(currentGuideCat.id) === -1) return true;
  const L = lifeOf(entry, currentGuideCat.id);
  if (!L) return false;
  return L.to >= guideYearRange.from && L.from <= guideYearRange.to;
}
function renderYearRow(){
  const row = document.getElementById('guideYearRow'); if (!row) return;
  const on = currentGuideCat && LIFE_GUIDES.indexOf(currentGuideCat.id) !== -1;
  const gid = currentGuideCat ? currentGuideCat.id : '';
  if (gid !== renderYearRow.last){   // מעבר למדריך אחר — הסינון לא עובר איתו
    renderYearRow.last = gid; guideYearRange = null;
    ['gyFrom', 'gyTo'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  }
  row.classList.toggle('hidden', !on);
  if (!on) guideYearRange = null;
}
(function(){
  const filters = document.getElementById('guideFilters'), era = document.getElementById('guideEraRow');
  if (filters && era && !document.getElementById('guideYearRow')){
    era.insertAdjacentHTML('afterend', `<div class="filter-row hidden" id="guideYearRow"><span class="filter-label">שנים:</span>
      <span class="year-range">בין <input id="gyFrom" type="text" inputmode="numeric" size="7" placeholder="למשל 2448" aria-label="משנה">
      ל- <input id="gyTo" type="text" inputmode="numeric" size="7" placeholder="למשל 3338" aria-label="עד שנה">
      <select id="gyUnit" aria-label="מנין השנים"><option value="am">לבריאת העולם</option><option value="ce">למניינם</option></select>
      <button type="button" class="chip" id="gyApply">הצג</button> <button type="button" class="chip" id="gyClear">נקה</button></span>
      <span class="mini-note" id="gyNote">אפשר להקליד מספר (2448) או שנה עברית (ב׳תמ״ח). מי שאין לו שנים ידועות — לא יוצג בסינון זה.</span></div>`);
    const apply = () => {
      const u = document.getElementById('gyUnit').value;
      let a = parseYearInput(document.getElementById('gyFrom').value, u), b = parseYearInput(document.getElementById('gyTo').value, u);
      if (a == null && b == null){ guideYearRange = null; }
      else { if (a == null) a = -99999; if (b == null) b = 99999; if (a > b) [a, b] = [b, a]; guideYearRange = { from: a, to: b }; }
      renderGuideGrid(guideSearchBox.value);
    };
    document.getElementById('gyApply').addEventListener('click', apply);
    ['gyFrom', 'gyTo'].forEach(id => document.getElementById(id).addEventListener('keydown', ev => { if (ev.key === 'Enter') apply(); }));
    document.getElementById('gyClear').addEventListener('click', () => {
      document.getElementById('gyFrom').value = ''; document.getElementById('gyTo').value = ''; guideYearRange = null; renderGuideGrid(guideSearchBox.value);
    });
  }
  const _mgf = matchesGuideFilters;
  matchesGuideFilters = function(entry){ return _mgf(entry) && yearRangeOk(entry); };
  const _rgg = renderGuideGrid;
  renderGuideGrid = function(ft){ renderYearRow(); return _rgg.apply(this, arguments); };
  const _red = renderEntryDetailHTML;
  renderEntryDetailHTML = function(entry, catIdOverride){
    let html = _red.apply(this, arguments);
    try {
      const catId = catIdOverride || (currentGuideCat ? currentGuideCat.id : null) || catIdOfEntry(entry);
      let add = lifeLineHTML(entry, catId);
      if (entry && entry.umotNote) add = `<div class="field-label">מלכי ושרי אומות העולם</div><p>${esc(entry.umotNote)}</p>` + add;
      if (add){ const i = html.indexOf('</h2>'); html = i === -1 ? add + html : html.slice(0, i + 5) + add + html.slice(i + 5); }
    } catch(_){}
    return html;
  };
  document.addEventListener('click', ev => {
    const b = ev.target.closest && ev.target.closest('.life-period-btn'); if (!b) return;
    ev.preventDefault(); ev.stopPropagation();
    const p = periodForYear(+b.dataset.lifeMid); if (!p) return;
    if (typeof entryOverlay !== 'undefined') entryOverlay.classList.remove('open');
    // #905 — לפתוח גם את כרטיס התקופה (openPeriodCard לא היה קיים)
    Promise.resolve(openPeriodsPage()).then(() => setTimeout(() => {
      const list = (typeof dataCache !== 'undefined' && dataCache[PERIODS_PAGE_ID]) || [];
      const e = list.find(x => x.__period === p || (x.__period && x.__period.name === p.name));
      if (e && typeof openEntryDetail === 'function') openEntryDetail(e);
    }, 120));
  }, true);
})();
