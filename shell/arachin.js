// 6.0.0 (סבב 6ב) — מדריך מסכת ערכין, ותשתית ״מדריך מסכת = קישורים״.
//
// הרעיון: ערך במדריך מסכת אינו משכפל את מה שכבר יש במדריכים הקיימים. הוא נושא
// תקציר קצר לפי הסוגיה, דף (daf) והקשר (cat), ו-link: { cat, entry } לערך המלא
// במדריך המתאים (דומם, מקומות וכו׳). מסכת חדשה = קובץ נתונים של קישורים, וכל
// פריט חדש שנמצא בה נכנס קודם למדריך הנכון, ורק הקישור אליו נכנס למדריך המסכת.
//
//   link        — כפתור ״לערך המלא״ שפותח את הערך במדריך שלו
//   erechTable  — טבלת ערכי אדם (ויקרא כז, ג–ז) עם משקל הכסף ושוויו היום (coins.js)
//   sadehBox    — שדה אחוזה: חמשים שקל לבית כור ו״סלע ופונדיון לשנה״, בשווי של היום
//   tags        — שורת תגים בכרטיס (למשל ״מוקף חומה מימות יהושע״)
//   dafMatchesForTitle — בקורא: דף גמרא פתוח מציג גם את הערכים שמראה המקום שלהם הוא הדף
//
// אין להפוך ל-type="module" — כל הקבצים חולקים scope גלובלי אחד. נטען אחרי coins.js.

// רמב״ם, הלכות ערכים וחרמין א, ג — הגילים מעת לעת מיום הלידה (שם, ד)
const ERECH_ROWS = [
  { age: 'מבן חודש (31 יום) עד בן חמש שנים', m: 5, f: 3, ref: 'ויקרא כז, ו' },
  { age: 'מבן חמש עד בן עשרים', m: 20, f: 10, ref: 'ויקרא כז, ה' },
  { age: 'מבן עשרים עד בן שישים', m: 50, f: 30, ref: 'ויקרא כז, ג–ד' },
  { age: 'מבן שישים ומעלה', m: 15, f: 10, ref: 'ויקרא כז, ז' },
];

function shekelValCells(n){
  // שקל הקודש = סלע = 4 דינר (COIN_UNITS ב-coins.js); לכל שיטה משקל ושווי
  const u = (typeof COIN_UNITS !== 'undefined') && COIN_UNITS['שקל'];
  if (!u || typeof coinGrams !== 'function') return '';
  return coinGrams(u).map(r => '<div class="mini-note">' + esc(r.label) + ': ' + fmtG(r.g * n)
    + ' · <span class="coin-val" data-coin-g="' + (r.g * n) + '" data-coin-metal="silver">…</span></div>').join('');
}

function erechTableHTML(){
  let h = '<div class="coin-box"><h3>⚖️ ערכי אדם ושוויים היום</h3>'
    + '<div class="coin-scroll"><table class="coin-table"><tr><th>גיל</th><th>זכר</th><th>נקבה</th></tr>';
  ERECH_ROWS.forEach(r => {
    h += '<tr><td>' + esc(r.age) + '<div class="mini-note">' + esc(r.ref) + '</div></td>'
      + '<td><b>' + r.m + ' שקל</b>' + shekelValCells(r.m) + '</td>'
      + '<td><b>' + r.f + ' שקל</b>' + shekelValCells(r.f) + '</td></tr>';
  });
  h += '</table></div>'
    + '<p class="coin-note">פחות מבן שלושים יום — אין לו ערך (רמב״ם, הלכות ערכים וחרמין א, ג). כל השקלים בשקל הקודש, והגילים מעת לעת מיום הלידה (שם, ד). '
    + 'אין בערכין פחות מסלע ולא יותר על חמשים סלע (משנה, ערכין ב, א); עני נותן ״כפי אשר תשיג יד הנודר״ (ויקרא כז, ח).</p>'
    + '<p class="coin-note coin-src"></p>'
    + '<p class="coin-note">השווי לפי מחיר הכסף העולמי וב-2 שיטות מקובלות; אין כאן הוראה למעשה — לשאלה מעשית יש לשאול רב.</p></div>';
  setTimeout(() => { if (typeof fillCoinValues === 'function') fillCoinValues(); }, 0);
  return h;
}

// משנה, ערכין ז, א: ״נותן בזרע חמר שערים חמשים שקל כסף... נותן סלע ופנדיון לשנה״
function sadehBoxHTML(){
  const sela = (typeof COIN_UNITS !== 'undefined') && COIN_UNITS['שקל'];
  const pond = (typeof COIN_UNITS !== 'undefined') && COIN_UNITS['פונדיון'];
  if (!sela || !pond || typeof coinGrams !== 'function') return '';
  const rows = [['בשנת היובל — לבית כור', 50, 0], ['לכל שנה שנותרה עד היובל', 1, 1]];
  let h = '<div class="coin-box"><h3>🌾 פדיון שדה אחוזה בשווי של היום</h3>'
    + '<div class="coin-scroll"><table class="coin-table"><tr><th>מה</th><th>כמה</th><th>משקל ושווי</th></tr>';
  rows.forEach(r => {
    const cells = coinGrams(sela).map((s, i) => {
      const g = s.g * r[1] + coinGrams(pond)[i].g * r[2];
      return '<div class="mini-note">' + esc(s.label) + ': ' + fmtG(g)
        + ' · <span class="coin-val" data-coin-g="' + g + '" data-coin-metal="silver">…</span></div>';
    }).join('');
    h += '<tr><td>' + esc(r[0]) + '</td><td>' + (r[2] ? 'סלע ופונדיון' : r[1] + ' שקל') + '</td><td>' + cells + '</td></tr>';
  });
  h += '</table></div>'
    + '<p class="coin-note">בית כור = ״זרע חומר שעורים״ = 75,000 אמה מרובעת (רמב״ם, הלכות ערכים וחרמין ד, ד) — ר׳ ״בית כור״ במדריך דומם. '
    + 'הבעלים מוסיפים חומש (משנה, ערכין ז, ב).</p><p class="coin-note coin-src"></p>'
    + '<p class="coin-note">אין כאן הוראה למעשה — לשאלה מעשית יש לשאול רב.</p></div>';
  setTimeout(() => { if (typeof fillCoinValues === 'function') fillCoinValues(); }, 0);
  return h;
}

// #911 — מראי המקום המדויקים (פרק ופסוק) שבהם נזכר הערך בספר — כל אחד לחיץ
function tversesHTML(entry){
  const vb = r => { const x = (typeof parseAnyRef === 'function') ? parseAnyRef(r) : null;
    return x ? '<button type="button" class="ctx-unit tribe-ref" data-tbook="' + esc(x.bookId) + '" data-tref="' + esc(x.ref) + '" title="פתיחה בספרייה">' + esc(r) + '</button>' : esc(r); };
  return '<div class="linked-ctx" style="margin-top:0.75em;"><b>📖 נזכר ב:</b> ' + entry.tverses.map(vb).join(' · ') + '</div>';
}
function linkBoxHTML(entry){
  const l = entry.link;
  if (!l || !l.cat || !l.entry) return '';
  const cat = (typeof CATEGORIES !== 'undefined') && CATEGORIES.find(c => c.id === l.cat);
  const label = cat ? cat.label : l.cat;
  return '<div class="arachin-link" style="margin-top:0.75em;"><button type="button" class="panel-btn" '
    + 'data-goto-cat="' + esc(l.cat) + '" data-goto-entry="' + esc(l.entry) + '">'
    + '📖 לערך המלא: ' + esc(l.entry) + ' — במדריך ' + esc(label) + ' ›</button></div>';
}

(function(){
  if (typeof renderEntryDetailHTML !== 'function') return;
  const orig = renderEntryDetailHTML;
  window.renderEntryDetailHTML = renderEntryDetailHTML = function(entry, catArg){
    // 6.1.0 — ערך יעד שנפתח מתוך מדריך מסכת: הכרטיס המלא שלו (עם התמונות, השדות והמקורות
    // של המדריך שלו), ומעליו שורת ההקשר מהמסכת. העריכה — רק במדריך עצמו.
    const via = entry && linkedVia(entry);
    if (via){
      let full = orig.call(this, entry, via.link.cat);
      full = full.replace(/ ?<button id="entryEditBtn"[^>]*>[^<]*<\/button>/, '');
      let extra = '';
      if (via.erechTable) extra += erechTableHTML();
      if (via.sadehBox) extra += sadehBoxHTML();
      // 11/12/2026 — גם בכרטיס מקושר (עמוד מסכת/ספר משולב): ראו-גם וכפתורי התוספים של הערך במדריך שלו
      if (Array.isArray(entry.see)) extra += entry.see.map(l => linkBoxHTML({ link: l })).join('');
      extra += pluginButtonsHTML(entry, via.link.cat);
      return linkCtxHTML(via) + full + extra;
    }
    let html = orig.apply(this, arguments);
    if (!entry) return html;
    if (entry.erechTable) html += erechTableHTML();
    if (entry.sadehBox) html += sadehBoxHTML();
    if (Array.isArray(entry.tverses) && entry.tverses.length && !/class="linked-ctx"/.test(html)) html += tversesHTML(entry);   // #911
    if (entry.link) html += linkBoxHTML(entry);
    // #811–#824 — מדריכים ייעודיים: see = כמה קישורים לערכים במדריכים אחרים, בלי להחליף את הכרטיס
    if (Array.isArray(entry.see)) html += entry.see.map(l => linkBoxHTML({ link: l })).join('');
    html += pluginButtonsHTML(entry, catArg || (typeof currentGuideCat !== 'undefined' && currentGuideCat ? currentGuideCat.id : ''));
    if (Array.isArray(entry.tags) && entry.tags.length)
      html += '<p class="mini-note" style="margin-top:0.5em;">🏷️ ' + entry.tags.map(esc).join(' · ') + '</p>';
    return html;
  };
})();

// ---- 6.1.0: כרטיס מקושר מציג את הכרטיס המלא של היעד, בלי לשכפל טקסט ----
// ערך במדריך מסכת עם link נפתח ישר כערך היעד עצמו (אותו אובייקט מ-dataCache, לא העתק),
// כך שכל השדות, התמונות והמקורות באים מהמדריך שלו. LINKED_FROM זוכר מאיזה ערך מסכת הגענו,
// והוא נבדק רק כשמדריך המסכת פתוח — באותו ערך במדריך שלו לא מופיעה שורת ההקשר.
const LINKED_FROM = new WeakMap();
function linkedVia(entry){
  const v = LINKED_FROM.get(entry);
  return (v && typeof currentGuideCat !== 'undefined' && currentGuideCat && currentGuideCat.id === v.__guide) ? v : null;
}
function findLinkTarget(data, name){
  const n = normalizeHeb(name);
  return (data || []).find(e => normalizeHeb(e.name) === n) || null;
}
function linkCtxHTML(src){
  const cats = (typeof catsCache !== 'undefined' && catsCache[src.__guide]) || [];
  const ctx = (cats.find(c => c.id === src.cat) || {}).label || '';
  const tcat = CATEGORIES.find(c => c.id === src.link.cat);
  const dafs = Array.isArray(src.dafs) && src.dafs.length > 1 ? src.dafs : null;   // 6.2.0 — חכם שבכמה דפים
  // 6.11.0 (#556) — כל דף/פרק לחיץ ופותח את המקום בספרייה; במסכת בלי בבלי — ״פרק״ ולא ״דף״
  const unit = src.unitKind || 'דף', plural = unit === 'פרק' ? 'פרקים' : 'דפים';
  const unitHtml = u => {
    const r = (typeof parseAnyRef === 'function') ? parseAnyRef(unit === 'פרק' ? 'משנה, ' + src.masechet + ' ' + u + ', א' : 'בבלי, ' + src.masechet + ' ' + u) : null;
    return r ? '<button type="button" class="ctx-unit tribe-ref" data-tbook="' + esc(r.bookId) + '" data-tref="' + esc(r.ref) + '" title="פתיחה בספרייה">' + esc(u) + '</button>' : esc(u);
  };
  // #911 — עמוד ספר תנ״ך: כל פסוק שבו נזכר הערך — לחיץ ופותח את הפסוק בספרייה
  if (Array.isArray(src.tverses) && src.tverses.length){
    const vb = r => { const x = (typeof parseAnyRef === 'function') ? parseAnyRef(r) : null;
      return x ? '<button type="button" class="ctx-unit tribe-ref" data-tbook="' + esc(x.bookId) + '" data-tref="' + esc(x.ref) + '" title="פתיחה בספרייה">' + esc(r) + '</button>' : esc(r); };
    return '<div class="linked-ctx">📖 ' + esc(src.masechet || '') + (ctx ? ' · ' + esc(ctx) : '')
      + '<div class="ctx-book-row"><b>נזכר ב:</b> ' + src.tverses.map(vb).join(' · ') + '</div>'
      + ' <button type="button" class="panel-btn secondary linked-goto" data-goto-cat="' + esc(src.link.cat) + '" data-goto-entry="' + esc(src.link.entry) + '">'
      + 'במדריך ' + esc(tcat ? tcat.label : src.link.cat) + ' ›</button></div>';
  }
  const list = dafs || (src.daf ? [src.daf] : []);
  // 6.12.0 — עמוד מסכת: מראי המקום מחולקים לבבלי, ירושלמי ומשנה, כל אחד לחיץ ופותח את המקום עצמו
  const by = src.unitsBy && typeof src.unitsBy === 'object' ? src.unitsBy : null;
  if (by && Object.keys(by).some(k => (by[k] || []).length)){
    const kindHtml = (kind, u0) => {
      // #929 — תוספתא כלים: ״קמא א:ב״ = בבא קמא, פרק א הלכה ב
      const sub = kind === 'תוספתא' ? (String(u0).match(/^(קמא|מציעא|בתרא) /) || [])[1] : '';
      const u = sub ? String(u0).slice(sub.length + 1) : u0;
      const mas = src.masechet + (sub ? ' ' + sub : '');
      const parts = String(u).split(':');
      const q = kind === 'בבלי' ? 'בבלי, ' + mas + ' ' + u
        : (kind + ', ' + mas + ' ' + parts[0] + (parts[1] ? ', ' + parts[1] : ', א'));
      const label = (sub ? 'בבא ' + sub + ' ' : '') + (kind === 'בבלי' ? u : (parts[1] ? 'פרק ' + parts[0] + ' ' + (kind === 'משנה' ? 'משנה ' : 'הלכה ') + parts[1] : 'פרק ' + parts[0]));
      const r = (typeof parseAnyRef === 'function') ? parseAnyRef(q) : null;
      return r ? '<button type="button" class="ctx-unit tribe-ref" data-tbook="' + esc(r.bookId) + '" data-tref="' + esc(r.ref) + '" title="פתיחה בספרייה: ' + esc(kind + ' ' + src.masechet + ' ' + label) + '">' + esc(label) + '</button>' : esc(label);
    };
    const rows = ['בבלי', 'ירושלמי', 'משנה', 'תוספתא'].filter(k => (by[k] || []).length).map(k =>
      '<div class="ctx-book-row"><b>' + esc(k) + ':</b> ' + by[k].map(u => kindHtml(k, u)).join(', ') + '</div>').join('');
    return '<div class="linked-ctx">📜 ' + esc(src.masechet || '') + (ctx ? ' · ' + esc(ctx) : '') + (src.name !== src.link.entry ? ' · ' + esc(src.name) : '')
      + rows + (src.note ? '<div class="mini-note">' + esc(src.note) + '</div>' : '')
      + ' <button type="button" class="panel-btn secondary linked-goto" data-goto-cat="' + esc(src.link.cat) + '" data-goto-entry="' + esc(src.link.entry) + '">'
      + 'במדריך ' + esc(tcat ? tcat.label : src.link.cat) + ' ›</button></div>';
  }
  return '<div class="linked-ctx">📜 ' + esc(src.masechet || '') + (list.length ? ' ' + (list.length > 1 ? plural : unit) + ' ' + list.map(unitHtml).join(', ') : '')
    + (Array.isArray(src.inBooks) && src.inBooks.length ? ' · נזכר ב' + src.inBooks.map(esc).join(', ב') : '')
    + (ctx ? ' · ' + esc(ctx) : '') + (src.name !== src.link.entry ? ' · ' + esc(src.name) : '')
    + (src.note ? '<div class="mini-note">' + esc(src.note) + '</div>' : '')
    + ' <button type="button" class="panel-btn secondary linked-goto" data-goto-cat="' + esc(src.link.cat) + '" data-goto-entry="' + esc(src.link.entry) + '">'
    + 'במדריך ' + esc(tcat ? tcat.label : src.link.cat) + ' ›</button></div>';
}
(function(){
  if (typeof openEntryDetail !== 'function') return;
  const origOpen = openEntryDetail;
  window.openEntryDetail = openEntryDetail = function(entry){
    const l = entry && entry.masechet && entry.link;
    const tcat = l && CATEGORIES.find(c => c.id === l.cat);
    const guide = typeof currentGuideCat !== 'undefined' && currentGuideCat ? currentGuideCat.id : '';
    if (!tcat || !guide || guide === l.cat) return origOpen.apply(this, arguments);
    const show = (data) => {
      const target = findLinkTarget(data, l.entry);
      if (!target) return origOpen.call(this, entry);       // יעד שלא נמצא — התקציר, כמו קודם
      LINKED_FROM.set(target, Object.assign({ __guide: guide }, entry));
      return origOpen.call(this, target);
    };
    if (dataCache[tcat.id] && guideImagesReady(tcat.id)) return show(dataCache[tcat.id]);
    loadGuideData(tcat).then(d => loadGuideImages(tcat).catch(() => null).then(() => show(d)))
      .catch(() => origOpen.call(this, entry));
  };
})();

document.addEventListener('click', ev => {
  const b = ev.target && ev.target.closest && ev.target.closest('[data-store-plugin]');
  if (!b) return;
  ev.preventDefault(); ev.stopPropagation();
  if (typeof openStorePlugin === 'function') {
    const key = b.dataset.storePlugin;
    openStorePlugin(key, key === 'dorot' ? { v: 1, sug: 'person', name: b.dataset.storeName || '' } : undefined);
  }
}, true);

// לחיצה על ״לערך המלא״ — פותחת את המדריך היעד ואת כרטיס הערך (כמו #173 openSection)
document.addEventListener('click', ev => {
  const b = ev.target && ev.target.closest && ev.target.closest('[data-goto-cat]');
  if (!b || /^(periods|dates)$/.test(b.dataset.gotoCat)) return;   // #901 — מטופל ב-shell/virtual-refs.js
  ev.preventDefault(); ev.stopPropagation();
  if (typeof openSection === 'function') openSection(b.dataset.gotoCat, null, b.dataset.gotoEntry);
  else if (typeof openGuide === 'function') openGuide(b.dataset.gotoCat, b.dataset.gotoEntry);
}, true);

// ---- דף גמרא פתוח בקורא: הערכים שמראה המקום שלהם הוא הדף הזה ----
// title לדוגמה: ״ערכין דף יג:״ / ״תלמוד בבלי - ערכין, דף יג.״. ספרי משנה/מפרשים — לא.
function dafMatchesForTitle(title){
  const t = String(title || '').replace(/[֑-ׇ]/g, '');
  if (!t || /^משנה|על /.test(t) || typeof entriesForBavliDaf !== 'function' || typeof BAVLI_MASECHTOT === 'undefined') return [];
  const mas = BAVLI_MASECHTOT.filter(n => t.indexOf(n) !== -1).sort((a, b) => b.length - a.length)[0];
  const m = t.match(/דף\s+([א-ת]{1,3})/) || t.match(/\s([א-ת]{1,3})\s*[.:]\s*$/);
  if (!mas || !m) return [];
  return entriesForBavliDaf(mas, gematriaValue(m[1])).map(x => Object.assign(x, {
    confidence: 'ודאי', score: 1, byDaf: true, evidence: ['מראה מקום בדף הזה'], matchedVia: mas + ' ' + m[1]
  }));
}

// כפתורי תוספים אחרים לערך: plugin (STORE_PLUGINS), המחשות ״בית המקדש״ (#943), יחזקאל בתלת־ממד (#941), ״דורות הנבואה״
function pluginButtonsHTML(entry, cid){
  let html = '';
    // plugin = מפתח ב-STORE_PLUGINS (shell/otzaria-sdk-998.js) — כפתור פתיחה בתוסף אחר מהחנות
    if (entry.plugin && typeof STORE_PLUGINS !== 'undefined' && STORE_PLUGINS[entry.plugin])
      html += '<div class="arachin-link" style="margin-top:0.5em;"><button type="button" class="panel-btn secondary" data-store-plugin="'
        + esc(entry.plugin) + '">🧩 פתיחה בתוסף ״' + esc(STORE_PLUGINS[entry.plugin].name) + '״ ›</button></div>';
    // #943 — המחשות מתוסף ״בית המקדש״ (פתיחה במקום/בהדגמה לפי שמה: plugin.openOther param {place, house})
    {
      templeDemosFor(entry, cid).forEach(d => { html += '<div class="arachin-link" style="margin-top:0.5em;"><button type="button" class="panel-btn secondary" data-temple-place="'
        + esc(d.place) + '" data-temple-house="' + esc(d.house || '') + '">🏛️ המחשה בתוסף ״בית המקדש״: ' + esc(d.label || d.place) + ' ›</button></div>'; });
      // #941 — יחזקאל (גם הבית השלישי) — מקדש בתלת־ממד
      if (cid === 'yechezkel' && !entry.plugin)
        html += '<div class="arachin-link" style="margin-top:0.5em;"><button type="button" class="panel-btn secondary" data-store-plugin="temple3d">🧊 מקדש יחזקאל בתלת־ממד — בתוסף ״מקדש בתלת ממד״ ›</button></div>'; }
    // 11/12/2026 — נביאים: קישור לתוסף ״דורות הנבואה״ (נפתח כשהוא מותקן)
    if (typeof STORE_PLUGINS !== 'undefined' && STORE_PLUGINS.dorot && Array.isArray(entry.roles) && entry.roles.some(r => /^נביא(ה)?$|^הנביא(ה)?$/.test(String(r).trim())))
      html += '<div class="arachin-link" style="margin-top:0.5em;"><button type="button" class="panel-btn secondary" data-store-plugin="dorot" data-store-name="' + esc(entry.name) + '">📜 ״דורות הנבואה״ — סדר הנביאים ודורותיהם ›</button></div>';
  return html;
}

// #943 — ההמחשות וההדגמות שבתוסף ״בית המקדש״ (com.beit-hamikdash.rishon-3d-model, בית שני), לפי מדריך ושם/הסבר הערך.
// התוסף מחפש את המקום לפי השם (גם כשאינו זהה), ובלי התאמה — בחיפוש שלו. נבדק מול גרסה 5.0.2 (11/12/2026).
const TEMPLE_DEMOS = [
  // 7.3.0 (#1001): מדריך פרה אדומה — התוסף מחפש לפי השם; בלי התאמה מדויקת — נפתח החיפוש שלו
  { guides: ['parah'], re: /שריפה|השחיטה|הר המשחה|כבש|מערכה/, place: 'פרה אדומה', label: 'פרה אדומה (חיפוש בתוסף)' },
  { guides: ['yoma', 'beithamikdash'], re: /קטורת.*(לפני ולפנים|קודש הקדשים)|לפני ולפנים|כהן גדול.*קטורת/, place: 'הדגמה: הכהן הגדול נכנס בקטורת', label: 'הכהן הגדול נכנס בקטורת' },
  { guides: ['yoma'], re: /טביל|טבילות/, place: 'הדגמה: הכהן יורד לבית הטבילה', label: 'הכהן יורד לבית הטבילה' },
  { guides: ['yoma', 'tamid', 'beithamikdash'], re: /פיס|פייס/, place: 'הדגמה: ארבעת הפייסות', label: 'ארבעת הפייסות' },
  { guides: ['yoma', 'beithamikdash', 'mishkan'], re: /פרוכ/, place: 'שתי הפרוכות — בין הקודש לקודש הקדשים', label: 'הפרוכות' },
  { guides: ['sukkah', 'beithamikdash'], re: /מצו?ות ערבה|הקפ|סביב.{0,20}מזבח|מוצא|חיבוט|ערבה.{0,30}מזבח/, place: 'מצות ערבה — הדגמה', label: 'מצוות ערבה וההקפות' },
  { guides: ['sukkah', 'beithamikdash'], re: /ניסוך המים|שילוח/, place: 'ניסוך המים מן השילוח — הדגמה', label: 'ניסוך המים מן השילוח' },
  { guides: ['sukkah', 'beithamikdash'], re: /בית השואבה|שואבה/, place: 'הדגמה: שמחת בית השואבה', label: 'שמחת בית השואבה' },
  { guides: ['tamid', 'beithamikdash'], re: /סדר (ה)?(עבודה|תמיד)|דישון|הטבת|תמיד של שחר/, place: 'הדגמה: סדר עבודת הבוקר', label: 'סדר עבודת הבוקר' },
  { guides: ['tamid', 'beithamikdash', 'kelim', 'mishkan'], re: /כיור|מוכני/, place: 'הדגמה: המוכני — הכיור יורד לבור ועולה', label: 'הכיור והמוכני' },
  { guides: ['tamid', 'beithamikdash'], re: /פתיחת|מפתח|השער הגדול/, place: 'הדגמה: פתיחת השער הגדול', label: 'פתיחת השער הגדול' },
  { guides: ['tamid', 'yoma', 'beithamikdash', 'mishkan'], re: /הקטרת|קטורת/, place: 'הקטרת הקטורת', label: 'הקטרת הקטורת' },
  { guides: ['tamid', 'rosh-hashana', 'beithamikdash'], re: /חצוצר|ניסוך היין|השיר/, place: 'ניסוך היין, החצוצרות והשיר', label: 'ניסוך היין, החצוצרות והשיר' },
  { guides: ['tamid', 'zevachim', 'beithamikdash'], re: /בית המטבחים|טבעות|שחיט/, place: 'בית המטבחים', label: 'בית המטבחים והטבעות' },
  { guides: ['zevachim', 'beithamikdash', 'tamid'], re: /כבש/, place: 'הכבש הגדול', label: 'הכבש הגדול' },
  { guides: ['beithamikdash', 'tamid', 'mishkan'], re: /מנור|הדלקת הנרות/, place: 'הדלקת הנרות — מערב עד בקר', label: 'הדלקת הנרות' },
  { guides: ['beithamikdash'], re: /שופרות/, place: 'שלשה עשר שופרות', label: 'שלושה עשר השופרות' },
];
function templeDemosFor(entry, cid){
  if (!entry || !cid) return [];
  const g = String(cid).replace(/^(masechet|tanakh):.*/, '');
  if (!g) return [];
  const txt = String(entry.name || '') + ' ' + (entry.aliases || []).join(' ') + ' ' + String(entry.explanation || '').slice(0, 400);
  const out = TEMPLE_DEMOS.filter(d => d.guides.indexOf(g) !== -1 && d.re.test(txt));
  // מדריך בית המקדש: גם המקום עצמו לפי שם הערך (התוסף מוצא לפי השם או מחפש)
  if (g === 'beithamikdash' && !/משכן|שילה|גלגל|נוב|גבעון|גרפיטי|יחזקאל/.test(entry.name || '')) out.unshift({ place: String(entry.name).replace(/\s*\(.*?\)\s*/g, ' ').trim(), label: 'המקום בתלת־ממד' });
  return out.slice(0, 4);
}
document.addEventListener('click', ev => {
  const b = ev.target && ev.target.closest && ev.target.closest('[data-temple-place]');
  if (!b) return;
  ev.preventDefault(); ev.stopPropagation();
  const param = { place: b.dataset.templePlace };
  if (b.dataset.templeHouse) param.house = b.dataset.templeHouse;
  if (typeof openStorePlugin === 'function') openStorePlugin('temple', param);
}, true);
