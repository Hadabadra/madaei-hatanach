// 6.25.0 — מדריך ״תקופות״: הדורות והתקופות מבריאת העולם ועד סוף ימי הגאונים, כעמוד מדריך רגיל.
//
// באותו דפוס של ״ערך היום״ (shell/dates-page.js): קטגוריה וירטואלית שהנתונים שלה נבנים בזמן הפתיחה.
//   * כל עידן = קטגוריה; כל תקופה = אריח (שם התקופה, השנים לבריאת העולם, מספר האישים).
//   * לחיצה על אריח = כרטיס בצד: השנים, הסבר, המקור, והאישים מן המדריכים ״אישים בתנ״ך״ ו״אנשים
//     מהתלמוד״ ששייכים לתקופה — כל שם לחיץ ופותח את הכרטיס שלו (data-goto-cat, shell/arachin.js).
//   * ״לכל האישים בתקופה״ — פותח את המדריך עצמו מסונן לתקופה.
// השיוך לתקופה לקוח מהנתונים הקיימים: השדה era באישי התנ״ך (DETAILED_ERA_ORDER, #74),
// והקטגוריות של אנשי התלמוד (תנאים, אמוראים, סבוראים, גאונים). לא שוכפל קוד ולא נוספו נתונים לערכים.
// השנים: עד חורבן בית שני — לפי סדר עולם רבה; מימי התנאים ואילך — לפי אגרת רב שרירא גאון
// (שטרות → לבריאה: +3448). מה שאינו מפורש שם מסומן ״בקירוב״.
// אין להפוך ל-type="module" — scope גלובלי משותף. נטען אחרי dates-page.js.

const PERIODS_PAGE_ID = 'periods';

const PERIOD_AGES = [
  { id: 'age:bereshit', label: 'מבריאת העולם ועד ירידת מצרים', blurb: 'עשרים הדורות מאדם ועד אברהם, ימי האבות והשבטים.' },
  { id: 'age:mitzrayim', label: 'מצרים, המדבר וכיבוש הארץ', blurb: 'שעבוד מצרים, יציאת מצרים ומתן תורה, ארבעים שנה במדבר וכיבוש הארץ בימי יהושע.' },
  { id: 'age:bayit1', label: 'השופטים, המלכים ובית ראשון', blurb: 'מימי השופטים, דרך שמואל, שאול ודוד, ועד חורבן הבית הראשון.' },
  { id: 'age:bayit2', label: 'גלות בבל ובית שני', blurb: 'שבעים שנות גלות בבל, שיבת ציון ובניין הבית השני, ועד חורבנו.' },
  { id: 'age:chazal', label: 'חכמי המשנה והתלמוד והגאונים', blurb: 'הזוגות, התנאים, האמוראים, הסבוראים והגאונים — עד סוף ימי הגאונים.' },
];

// people: ערכי era באישי התנ״ך · amoraim: מזהי קטגוריות באנשי התלמוד
const PERIODS = [
  { age: 'age:bereshit', name: 'עשרה דורות מאדם עד נח', from: 1, to: 1056, people: ['עשרה דורות מאדם עד נח'],
    text: 'מבריאת אדם הראשון ועד הולדת נח. עשרה דורות שבהם האריכו ימים מאות שנים, ובסופם התקלקל הדור.',
    src: 'סדר עולם רבה, פרק א' },
  { age: 'age:bereshit', name: 'עשרה דורות מנח עד אברהם', from: 1056, to: 1948, people: ['עשרה דורות מנח עד אברהם'],
    text: 'מהולדת נח ועד הולדת אברהם אבינו. בתקופה זו המבול (שנת 1656) ודור הפלגה.',
    src: 'סדר עולם רבה, פרק א' },
  { age: 'age:bereshit', name: 'אבותינו ואמותינו', from: 1948, to: 2238, people: ['אבותינו ואמותינו'],
    text: 'אברהם, יצחק ויעקב, שרה, רבקה, רחל ולאה — מהולדת אברהם ועד ירידת יעקב ובניו למצרים.',
    src: 'סדר עולם רבה, פרקים א–ב' },
  { age: 'age:bereshit', name: 'שבטי ישראל', from: 2192, to: 2332, approx: true, people: ['שבטי ישראל'],
    text: 'שנים עשר בני יעקב ובני ביתם, מהולדתם בבית לבן ועד מות אחרון השבטים במצרים.',
    src: 'סדר עולם רבה, פרקים ב–ג' },
  { age: 'age:mitzrayim', name: 'גלות מצרים', from: 2238, to: 2448, people: ['גלות מצרים'],
    text: 'מאתיים ועשר שנים מירידת יעקב למצרים ועד יציאת מצרים, ובהן שנות השעבוד.',
    src: 'סדר עולם רבה, פרק ג' },
  { age: 'age:mitzrayim', name: 'יציאת מצרים ודור המדבר', from: 2448, to: 2488, people: ['יציאת מצרים ודור המדבר'],
    text: 'יציאת מצרים, קריעת ים סוף ומתן תורה, ארבעים שנות ההליכה במדבר, ועד מות משה רבינו.',
    src: 'סדר עולם רבה, פרקים ה–י' },
  { age: 'age:mitzrayim', name: 'כניסה לארץ וכיבוש', from: 2488, to: 2516, people: ['כניסה לארץ וכיבוש'],
    text: 'הכניסה לארץ בהנהגת יהושע, שבע שנות כיבוש ושבע שנות חלוקה, ועד מות יהושע.',
    src: 'סדר עולם רבה, פרקים יא–יב' },
  // #906 — הזקנים שהאריכו ימים אחרי יהושע (יהושע כד, לא; שופטים ב, ז). בבלי שבת קה ע״ב: לא נספד יהושע כהלכה,
  // ולכן נענשו. משך התקופה אינו מפורש; סדר עולם רבה (פרק יב) — כפי שמובא בסדר הדורות — לא אומת.
  { age: 'age:bayit1', name: 'תקופת הזקנים', from: 2516, to: 2533, approx: true, people: [],
    text: 'אחרי מות יהושע הנהיגו את ישראל ״הזקנים אשר האריכו ימים אחרי יהושע״ (יהושע כד, לא; שופטים ב, ז). בבבלי, שבת קה ע״ב: ״כל המתעצל בהספדו של חכם אינו מאריך ימים״ — ועל הזקנים שלא ספדו את יהושע כראוי נאמר שימים האריכו, ושנים לא האריכו. אורך התקופה אינו מפורש בכתוב — השנים כאן בקירוב, לא אומת.',
    src: 'יהושע כד, לא; שופטים ב, ז; בבלי שבת קה ע״ב' },
  { age: 'age:bayit1', name: 'תקופת השופטים', from: 2516, to: 2871, approx: true, people: ['תקופת השופטים'],
    text: 'מאחרי מות יהושע והזקנים ועד מות עלי הכהן — ימי עתניאל, אהוד, דבורה, גדעון, יפתח, שמשון ושאר השופטים.',
    src: 'סדר עולם רבה, פרקים יב–יג' },
  { age: 'age:bayit1', name: 'תקופת שמואל, שאול ודוד', from: 2871, to: 2924, people: ['תקופת שמואל, שאול ודוד'],
    text: 'הנהגת שמואל הנביא, מלכות שאול ומלכות דוד — ועד מלכות שלמה.',
    src: 'סדר עולם רבה, פרקים יג–יד' },
  { age: 'age:bayit1', name: 'תקופת המלכים ובית ראשון', from: 2924, to: 3327, people: ['תקופת המלכים ובית ראשון'],
    text: 'ממלכות שלמה ובניין הבית הראשון (שנת 2928), דרך חלוקת הממלכה ליהודה וישראל וגלות עשרת השבטים, ועד גלות יהויכין.',
    src: 'סדר עולם רבה, פרקים טו–כד' },
  { age: 'age:bayit1', name: 'חורבן בית ראשון', from: 3327, to: 3338, people: ['חורבן בית ראשון'],
    text: 'גלות יהויכין והחרש והמסגר, מלכות צדקיהו, חורבן הבית הראשון בשנת 3338, ורצח גדליה בן אחיקם אחריו.',
    src: 'סדר עולם רבה, פרקים כה–כו' },
  { age: 'age:bayit2', name: 'גלות בבל ובית שני', from: 3338, to: 3828, people: ['גלות בבל ובית שני', 'גלות בבל ופרס'],
    text: 'שבעים שנות גלות בבל, מלכות פרס ושיבת ציון, בניין הבית השני (שנת 3408) — ועד חורבנו בשנת 3828.',
    src: 'סדר עולם רבה, פרקים כח–ל' },
  { age: 'age:chazal', name: 'הזוגות', from: 3520, to: 3768, approx: true, amoraim: ['schools'],
    text: 'חמשת הזוגות — נשיא ואב בית דין בכל דור — מיוסי בן יועזר ויוסי בן יוחנן ועד הלל ושמאי, ובתי המדרש שלהם.',
    src: 'משנה, אבות א; חגיגה ב, ב' },
  { age: 'age:chazal', name: 'תקופת התנאים', from: 3768, to: 3979, approx: true, amoraim: ['tannaim'],
    text: 'חכמי המשנה והברייתא, מתלמידי הלל ושמאי ועד רבינו הקדוש, שחתם את המשנה.',
    src: 'אגרת רב שרירא גאון' },
  { age: 'age:chazal', name: 'תקופת האמוראים', from: 3979, to: 4235, approx: true, amoraim: ['amoraim-early', 'amoraim-mid', 'amoraim-late'],
    text: 'חכמי התלמוד בבבל ובארץ ישראל, מרב ושמואל ורבי יוחנן ועד רב אשי ורבינא, סוף הוראה.',
    src: 'אגרת רב שרירא גאון' },
  { age: 'age:chazal', name: 'תקופת הסבוראים', from: 4235, to: 4349, approx: true, amoraim: ['savoraim'],
    text: 'החכמים שאחרי חתימת התלמוד, שהשלימו את עריכתו והוסיפו בו דברי סברא.',
    src: 'אגרת רב שרירא גאון' },
  { age: 'age:chazal', name: 'תקופת הגאונים', from: 4349, to: 4798, approx: true, amoraim: ['geonim'],
    text: 'ראשי ישיבות סורא ופומבדיתא, מאחרי הסבוראים ועד רב האי גאון — בעלי התשובות, השאילתות, הלכות גדולות ורב סעדיה גאון.',
    src: 'אגרת רב שרירא גאון' },
];

function periodsPageOpen(){
  return !!(currentGuideCat && currentGuideCat.id === PERIODS_PAGE_ID && guideView.classList.contains('open'));
}
// שנה מלאה עם האלפים (hebYearStr משמיט אותם — מתאים לשנה הנוכחית בלבד): 2448 → ב׳תמ״ח
function periodYearStr(n){
  const th = Math.floor(n / 1000), r = n % 1000;
  let s = r ? numToHeb(r) : '';
  s = s.length > 1 ? s.slice(0, -1) + '״' + s.slice(-1) : s ? s + '׳' : '';
  return (th ? numToHeb(th) + '׳' : '') + s + ' (' + n + ')';
}
function periodYearsLine(p){
  return (p.approx ? 'בקירוב, ' : '') + 'משנת ' + periodYearStr(p.from) + ' עד שנת ' + periodYearStr(p.to) + ' לבריאת העולם'
    + (p.to > 3828 ? ' (' + Math.max(1, p.from - 3760) + '–' + (p.to - 3760) + ' למניינם)' : '');
}
// האישים מן המדריכים שכבר נטענו (people / amoraim), לפי השיוך שבנתונים
function periodMembers(p){
  const out = [];
  const ppl = dataCache.people || [], tal = dataCache.amoraim || [];
  if (p.people) ppl.forEach(e => { if (e && e.name && p.people.indexOf(e.era) !== -1) out.push({ cat: 'people', name: e.name }); });
  if (p.amoraim) tal.forEach(e => { if (e && e.name && (p.amoraim.indexOf(e.cat) !== -1 || (e.xcats || []).some(x => p.amoraim.indexOf(x) !== -1))) out.push({ cat: 'amoraim', name: e.name }); });
  return out;
}

function buildPeriodsPageData(){
  // 6.27.0 (#883) — כרטיס תקופה הוא ערך רגיל (methods/note), ולכן עריכה, דיווח, סימנייה והדפסה עובדים כבשאר המדריכים
  const data = PERIODS.map(p => {
    const n = periodMembers(p).length;
    const evs = (typeof PERIOD_EVENTS === 'object' && PERIOD_EVENTS[p.name]) || [];
    return {
      name: p.name,
      aliases: [],
      role: periodYearsLine(p) + (n ? ' · ' + n + ' אישים' : '') + (evs.length ? ' · ' + evs.length + ' מאורעות' : ''),
      methods: [{ explanation: p.text }],
      note: 'מקור: ' + p.src + (p.approx ? ' · השנים בקירוב' : ''),
      cat: p.age,
      __period: p,
    };
  });
  if (typeof applyStoredEdits === 'function') applyStoredEdits(PERIODS_PAGE_ID, data);
  // עריכה מקומית שהחליפה את האובייקט — מחזירים את הקישור לתקופה לפי השם המקורי
  const byName = new Map(PERIODS.map(p => [p.name, p]));
  data.forEach(e => { if (!e.__period) e.__period = byName.get(e.__origName || e.name) || null; });
  const cats = PERIOD_AGES.map((a, i) => ({ id: a.id, num: numToHeb(i + 1), label: a.label, blurb: a.blurb }));
  return { data, cats };
}

async function openPeriodsPage(){
  // האישים נטענים מן המדריכים עצמם (בפעם הראשונה בלבד)
  const want = ['people', 'amoraim'].map(id => CATEGORIES.find(c => c.id === id)).filter(Boolean);
  await Promise.all(want.map(c => loadGuideData(c).catch(() => null)));
  const { data, cats } = buildPeriodsPageData();
  const cat = { id: PERIODS_PAGE_ID, label: 'שנות דור ודור — תקופות ומאורעות', icon: '⏳', noIdentify: true, virtual: true };
  dataCache[cat.id] = data;
  catsCache[cat.id] = cats;
  imagesCache[cat.id] = imagesCache[cat.id] || {};
  if (typeof closeTalmudView === 'function') { try { closeTalmudView(); } catch(_){} }
  return openGuide(cat, null);
}

function periodsPageHeaderHTML(){
  return `<div class="periods-page-head" style="grid-column:1/-1;">
    <p class="panel-hint" style="margin:0 0 0.4em;">התקופות מבריאת העולם ועד סוף ימי הגאונים, לפי סדר הדורות. לחיצה על תקופה מציגה את שנותיה, הסבר ומקור, ואת כל האישים מן המדריכים ״אישים בתנ״ך״ ו״אנשים מהתלמוד״ שחיו בה.</p>
    <p class="mini-note" style="margin:0;">השנים לבריאת העולם: עד חורבן בית שני — לפי סדר עולם רבה; מימי התנאים ואילך — לפי אגרת רב שרירא גאון. שנים שאינן מפורשות במקור מסומנות ״בקירוב״.</p>
  </div>`;
}

// 6.27.0 (#886) — מאורעות התקופה, עם קישורים לכל המדריכים (guides/_shared/period-events.js)
const PERIOD_LINK_ICON = { people: '👤', amoraim: '📜', places: '📍', animal: '🐾', flora: '🌿', domem: '💎', beithamikdash: '🏛', archaeology: '🏺' };
function periodEventsHTML(p){
  // #934 — מלחמות ישראל בתקופה (guides/_shared/period-wars.js), כרשימה נפרדת אחרי המאורעות
  const wars = (typeof PERIOD_WARS === 'object' && PERIOD_WARS[p.name]) || [];
  return periodListHTML((typeof PERIOD_EVENTS === 'object' && PERIOD_EVENTS[p.name]) || [], 'מאורעות בתקופה')
    + periodListHTML(wars, '⚔️ מלחמות ישראל בתקופה');
}
function periodListHTML(evs, title){
  if (!evs.length) return '';
  // קישור רק לערך שקיים במדריך שלו (כשהמדריך כבר נטען); אחרת שם בלי קישור
  const has = (c, n) => !dataCache[c] || dataCache[c].some(e => e.name === n);
  const link = ([c, n]) => has(c, n) ? `<a href="#" class="xlink" data-goto-cat="${esc(c)}" data-goto-entry="${esc(n)}">${PERIOD_LINK_ICON[c] || ''} ${esc(n)}</a>` : esc(n);
  return `<h3 style="margin-top:1em;">${esc(title)} (${evs.length})</h3><ol class="period-events" style="padding-inline-start:1.3em;">`
    + evs.map(e => `<li style="margin-bottom:0.7em;"><b>${esc(e.t)}</b>`
      + (e.y ? ` <span class="muted">— ${e.approx ? 'בקירוב ' : ''}שנת ${esc(periodYearStr(e.y))}</span>` : '')
      + `<div>${esc(e.d)}</div>`
      + `<div class="mini-note">מקור: ${esc(e.src)}${e.unv ? ' · <b>לא אומת</b>' : ''}</div>`
      + ((e.links || []).length ? `<div class="mini-note">${e.links.map(link).join(' · ')}</div>` : '')
      + `</li>`).join('') + `</ol>`;
}
// #903 — שנים ליד כל אחד. שופטים: שנות ההנהגה לפי חשבון סדר עולם רבה (פרק יב) כפי שמסכמו ״סדר הדורות״ —
// לא אומת מול כל המפרשים (יש חילוקים במניין שנות השעבוד). אחרים — שנות חייו מכרטיסו (lifeOf), כשאינן שנות התקופה.
// #950 (12/12/2026) — תוקן: שבע שנות שעבוד מדין (שופטים ו, א) לא נמנו, ולכן גדעון ומי שאחריו הוקדמו בשבע שנים.
const JUDGE_YEARS = { 'עתניאל': [2516, 2556], 'אהוד': [2556, 2636], 'דבורה': [2636, 2676], 'ברק': [2636, 2676], 'גדעון': [2683, 2723],
  'אבימלך': [2723, 2726], 'תולע': [2726, 2749], 'יאיר': [2748, 2770], 'יפתח': [2787, 2792], 'אבצן': [2792, 2798],
  'אילון': [2798, 2807], 'אלון': [2798, 2807], 'עבדון': [2807, 2814], 'שמשון': [2811, 2831], 'עלי': [2831, 2871] };
function memberYearsHTML(m){
  const base = String(m.name).replace(/\s*\(.*?\)\s*/g, ' ').trim().split(/\s+/)[0].replace(/׳$/, '');
  if (m.period === 'תקופת השופטים' && JUDGE_YEARS[base] && !/אבינועם|פורה|הראשי/.test(m.name)){
    const [a, b] = JUDGE_YEARS[base];
    return ` <span class="muted" title="שנות הנהגה לפי סדר עולם רבה (סיכום סדר הדורות) — לא אומת">(שפט ${esc(periodYearStr(a))}–${esc(periodYearStr(b))})</span>`;
  }
  const list = dataCache[m.cat] || [];
  const e = list.find(x => x.name === m.name);
  const L = e && typeof lifeOf === 'function' ? lifeOf(e, m.cat) : null;
  if (!L || L.period) return '';
  return ` <span class="muted" title="${esc(L.basis || '')}">(${L.approx ? 'בקירוב ' : ''}${esc(periodYearStr(L.from))}–${esc(periodYearStr(L.to))})</span>`;
}
function periodExtrasHTML(p){
  const members = periodMembers(p).map(m => Object.assign(m, { period: p.name }));
  const link = m => `<a href="#" class="xlink group-member" data-goto-cat="${esc(m.cat)}" data-goto-entry="${esc(m.name)}">${esc(m.name)}</a>${memberYearsHTML(m)}`;
  let html = periodEventsHTML(p);
  if (members.length){
    const shown = members.slice(0, 300);
    html += `<h3 style="margin-top:1em;">האישים בתקופה (${members.length})</h3>`
      + `<div class="group-members">${shown.map(link).join(' · ')}${members.length > shown.length ? ' · …' : ''}</div>`;
  } else {
    html += `<p class="mini-note" style="margin-top:1em;">אין עדיין במדריכים אישים המשויכים לתקופה זו.</p>`;
  }
  const guide = p.people ? 'people' : 'amoraim';
  const gcat = CATEGORIES.find(c => c.id === guide);
  html += `<p style="margin-top:1em;"><button type="button" class="nf-btn secondary" id="ppOpenGuide">${esc((gcat && gcat.icon) || '👤')} לכל האישים בתקופה במדריך ״${esc(gcat ? gcat.label : guide)}״</button></p>`;
  // 11/12/2026 — תקופות שבהן פעלו נביאים: קישור לתוסף ״דורות הנבואה״ (נפתח כשהוא מותקן)
  if (p.people && members.some(m => /נביא/.test(String(m.role || (m.roles || []).join(' ')) + ' ' + JSON.stringify(((dataCache.people || []).find(e => e.name === m.name) || {}).roles || []))))
    html += `<p><button type="button" class="nf-btn secondary" data-store-plugin="dorot">📜 ״דורות הנבואה״ — סדר הנביאים ודורותיהם ›</button></p>`;
  return html;
}
function decoratePeriodCard(entry){
  const p = entry.__period; if (!p || entryModalInner.querySelector('.period-extras')) return;
  const box = document.createElement('div');
  box.className = 'period-extras';
  box.innerHTML = maskDivineName(periodExtrasHTML(p));
  entryModalInner.appendChild(box);
  const b = box.querySelector('#ppOpenGuide');
  if (b) b.addEventListener('click', () => openGuideForPeriod(p));
}

// פתיחת המדריך עצמו מסונן לתקופה: באישי התנ״ך — סינון ״תקופה״; באנשי התלמוד — הקטגוריות
function openGuideForPeriod(p){
  entryOverlay.classList.remove('open');
  const guide = p.people ? 'people' : 'amoraim';
  Promise.resolve(openGuide(guide, null)).then(() => {
    if (p.people){ activeGuideEra = p.people[0]; }
    else { activeGuideChips.clear(); p.amoraim.forEach(id => activeGuideChips.add(id)); }
    if (typeof renderGuideEraChips === 'function') { try { renderGuideEraChips(); } catch(_){} }
    renderGuideGrid('');
  });
}

// --- חיבורים לקוד הקיים ---
(function(){
  const _renderGuideGrid = renderGuideGrid;
  renderGuideGrid = function(filterText){
    _renderGuideGrid(filterText);
    if (periodsPageOpen()) guideGrid.insertAdjacentHTML('afterbegin', periodsPageHeaderHTML());
  };
  const _openEntryDetail = openEntryDetail;
  openEntryDetail = function(entry){
    const r = _openEntryDetail.apply(this, arguments);
    if (entry && entry.__period && periodsPageOpen()) decoratePeriodCard(entry);
    return r;
  };
  const card = document.getElementById('periodsCard');
  if (card) card.addEventListener('click', () => openPeriodsPage());
})();

// ⓘ של כל עידן: רשימת התקופות שבו עם השנים (במקום ההודעה ״טרם נכתב״)
(function(){
  const C = window.CAT_ABOUT = window.CAT_ABOUT || {};
  PERIOD_AGES.forEach(a => {
    C[PERIODS_PAGE_ID + ':' + a.id] = '<ul>' + PERIODS.filter(p => p.age === a.id)
      .map(p => `<li><b>${esc(p.name)}</b> — ${esc(periodYearsLine(p))}. ${esc(p.text)} <span class="muted">(${esc(p.src)})</span></li>`).join('') + '</ul>';
  });
})();
