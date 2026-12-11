// 6.8.0 — עמוד מסכת לכל מסכת (כמו ערכין, בכורות, חולין וסוכה), במקום עמוד זיהוי.
//
// לא נבנה קובץ נתונים לכל מסכת: העמוד מורכב בזמן הפתיחה מאותם מקורות של השער ״כל המסכת״
// (מראי המקום שבשדות + אינדקס ״היכן נזכר״, shell/mentions.js), וכל פריט הוא ערך קישור
// (masechet + dafs + link), בדיוק כמו ערכי מדריך ערכין (shell/arachin.js). לכן:
//   * הכרטיס שנפתח הוא הכרטיס המלא של הערך במדריך שלו, ומעליו שורת ההקשר (מסכת ודפים);
//   * שורת ״דף״ בסינון ממיינת לפי הדפים, וצ׳יפי ההקשר הם המדריכים (״חכמי המסכת״ ראשון);
//   * החיפוש בראש העמוד מסנן בתוך העמוד בלבד.
// אין להפוך ל-type="module" — scope גלובלי משותף. נטען אחרי shas.js, mentions.js ו-arachin.js.

const MASECHET_CTX = [
  { id: 'chachamim', guide: 'amoraim', label: 'חכמי המסכת', blurb: 'התנאים והאמוראים שנזכרים במסכת, לפי הדפים.' },
  { id: 'ishim', guide: 'people', label: 'אישים מהתנ״ך', blurb: 'אישי התנ״ך שהסוגיות מזכירות.' },
  { id: 'makom', guide: 'places', label: 'מקומות', blurb: 'ערים, ארצות, הרים ונהרות שבמסכת.' },
  { id: 'chai', guide: 'animal', label: 'בעלי חיים', blurb: 'בהמות, חיות, עופות ושרצים שבמסכת.' },
  { id: 'tzomeach', guide: 'flora', label: 'צומח', blurb: 'אילנות, פירות, ירקות ותבואה שבמסכת.' },
  { id: 'kelim', guide: 'domem', label: 'כלים, מטבעות ומידות', blurb: 'כלים, בגדים, אבנים, מטבעות ומידות שבמסכת.' },
  { id: 'mikdash', guide: 'beithamikdash', label: 'בית המקדש', blurb: 'חלקי המקדש וכליו שבמסכת.' },
  { id: 'archeo', guide: 'archaeology', label: 'ארכיאולוגיה', blurb: 'ממצאים הקשורים למה שנזכר במסכת.' },
  { id: 'tkufot', guide: 'periods', label: 'תקופות', blurb: 'תקופות שמראי המקום שלהן במסכת.' },   // #901
  { id: 'yamim', guide: 'dates', label: 'ערך היום', blurb: 'תאריכים שמקורם במסכת.' },
];

function masechetDafLabel(u){ return String(u || '').trim(); }

// #942 — כתיב הספרייה (אוצריא) שונה מכתיב רשימת המסכתות בשש מסכתות
const MASECHET_LIB_NAME = { 'נידה': 'נדה', 'עוקצין': 'עוקצים', 'עדויות': 'עדיות', 'מידות': 'מדות', 'קנים': 'קינים' };

async function openMasechetPage(name, dedicatedGuideId){
  const libN = MASECHET_LIB_NAME[name] || name;
  let hasBavli = typeof BAVLI_DAPIM !== 'undefined' && BAVLI_DAPIM.some(m => m.name === name);
  if (typeof ensureAllGuidesLoaded === 'function') await ensureAllGuidesLoaded();
  if (typeof loadMentions === 'function') { try { await loadMentions(); } catch(_){} }
  const md = (typeof mentionsData === 'function') ? mentionsData() : null;
  // 6.10.5 (#531): מסכת בלי גמרא בבלי (שקלים — בש״ס וילנא מודפס בה ירושלמי) הופיעה ריקה. אם אין לה
  // ממצאים בבבלי ואין ספר "בבלי <מסכת>" באינדקס — בונים את הדף מהמשנה
  if (hasBavli && !(md && md.books && md.books['בבלי ' + name]) && !entriesForBavliDaf(name, -1).length) hasBavli = false;
  const matches = hasBavli ? entriesForBavliDaf(libN, -1) : entriesForMishnaPerek(libN, -1);
  const book = md && md.books && md.books[(hasBavli ? 'בבלי ' : 'משנה ') + name];
  const unitsOf = {};   // catId|name → יחידות (דף/פרק:משנה)
  if (book) Object.entries(book.e).forEach(([id, us]) => {
    const ent = md.ents[id]; if (ent) unitsOf[ent[0] + '|' + ent[1]] = us.map(i => book.u[i]);
  });
  const bookId = hasBavli ? libN : 'משנה ' + libN;
  // 6.11.0 (#556) — באיזה מהספרים הערך נזכר במסכת (משנה · בבלי · ירושלמי), לסינון
  const inBook = {};
  // 6.12.0 — מראי המקום בכל ספר לחוד (בבלי · ירושלמי · משנה), כל אחד מדויק ולחיץ
  const unitsByKey = {};
  // #929 — גם התוספתא (כלים בתוספתא מחולקת לבבא קמא/מציעא/בתרא — כל אחת בתווית משלה)
  const bookKeys = kind => kind !== 'תוספתא' ? [kind + ' ' + name]
    : ['תוספתא ' + name, 'תוספתא ' + libN].concat(name === 'כלים' ? ['תוספתא כלים קמא', 'תוספתא כלים מציעא', 'תוספתא כלים בתרא'] : []);
  ['משנה', 'בבלי', 'ירושלמי', 'תוספתא'].forEach(kind => [...new Set(bookKeys(kind))].forEach(bk => {
    const b = md && md.books && md.books[bk];
    const pre = bk.startsWith('תוספתא כלים ') ? bk.slice(12) + ' ' : '';
    if (b) Object.entries(b.e).forEach(([id, us]) => {
      const ent = md.ents[id]; if (!ent) return;
      const k = ent[0] + '|' + ent[1];
      (inBook[k] = inBook[k] || []).push(kind);
      const by = unitsByKey[k] = unitsByKey[k] || {};
      by[kind] = [...new Set((by[kind] || []).concat(us.map(i => pre + b.u[i]).filter(Boolean)))];
    });
  }));
  const ownUnits = (entry) => {   // מראי מקום בשדות של הערך עצמו
    const out = [];
    (typeof studyRefPartsOf === 'function' ? studyRefPartsOf(entry) : []).forEach(p => {
      const r = parseMidrashRef(p); if (!r || r.bookId !== bookId) return;
      const n = studyRefNumber(r.ref, hasBavli ? 'דף ' : 'פרק ');
      if (n > 0) out.push(numToHeb(n) + (hasBavli ? (/ע"?ב|:/.test(r.ref) ? ':' : '.') : ''));
    });
    return out;
  };
  const data = [];
  const seen = new Set();
  matches.forEach(m => {
    const ctx = MASECHET_CTX.find(c => c.guide === m.catId);
    if (!ctx || !m.entry) return;
    const key = m.catId + '|' + m.entry.name;
    if (seen.has(key)) return; seen.add(key);
    let units = (unitsOf[key] || []).concat(ownUnits(m.entry)).map(masechetDafLabel).filter(Boolean);
    if (!hasBavli) units = units.map(u => u.split(':')[0]);
    units = [...new Set(units)].sort((a, b) => dafOrder(a) - dafOrder(b));
    const desc = m.entry.explanation || (m.entry.methods && m.entry.methods[0] && m.entry.methods[0].explanation) || m.entry.note || '';
    data.push({
      masechet: name, name: m.entry.name, aliases: m.entry.aliases || [], cat: ctx.id,
      daf: units[0] || '', dafs: units, link: { cat: m.catId, entry: m.entry.name },
      // 6.11.0 (#556) — מסכת בלי בבלי נמנית בפרקים, לא בדפים; וכל יחידה לחיצה לספרייה (linkCtxHTML)
      unitKind: hasBavli ? 'דף' : 'פרק', unitBook: hasBavli ? 'בבלי' : 'משנה',
      inBooks: [...new Set((inBook[key] || []).concat(hasBavli ? ['בבלי'] : ['משנה']))],
      unitsBy: (() => { const by = Object.assign({}, unitsByKey[key] || {}); const k0 = hasBavli ? 'בבלי' : 'משנה';
        if (!hasBavli && units.length && !by[k0]) by[k0] = units; else if (hasBavli && units.length) by[k0] = [...new Set((by[k0] || []).concat(units))].sort((a, b) => dafOrder(a) - dafOrder(b));
        return by; })(),
      role: m.entry.role, dor: m.entry.dor,
      explanation: (units.length ? 'נזכר ב-' + units.length + (hasBavli ? (units.length === 1 ? ' עמוד (' + units[0] + ')' : ' עמודים') : (units.length === 1 ? ' פרק' : ' פרקים')) + ' · ' : '')
        + String(desc).slice(0, 160),
    });
  });
  // #929 — ערכים שנזכרים במסכת רק בתוספתא
  Object.keys(inBook).forEach(key => {
    if (seen.has(key) || inBook[key].indexOf('תוספתא') === -1) return;
    const g = key.slice(0, key.indexOf('|')), nm = key.slice(key.indexOf('|') + 1);
    const ctx = MASECHET_CTX.find(c => c.guide === g); if (!ctx) return;
    const e = (dataCache[g] || []).find(x => x.name === nm); if (!e) return;
    seen.add(key);
    const tu = (unitsByKey[key] || {})['תוספתא'] || [];
    const desc = e.explanation || (e.methods && e.methods[0] && e.methods[0].explanation) || e.note || '';
    data.push({ masechet: name, name: e.name, aliases: e.aliases || [], cat: ctx.id, daf: '', dafs: [], link: { cat: g, entry: e.name },
      unitKind: hasBavli ? 'דף' : 'פרק', unitBook: 'תוספתא', inBooks: [...new Set(inBook[key])], unitsBy: unitsByKey[key] || {},
      role: e.role, dor: e.dor,
      explanation: 'נזכר בתוספתא (' + tu.slice(0, 6).join(', ') + (tu.length > 6 ? ', …' : '') + ') · ' + String(desc).replace(/<[^>]+>/g, '').slice(0, 160) });
  });
  // #901 — תקופות וערך היום שמקורם במסכת
  if (typeof virtualRefEntries === 'function') virtualRefEntries([bookId, name, libN, 'משנה ' + libN, 'תלמוד ירושלמי ' + libN], name).forEach(e => data.push(e));
  const order = id => MASECHET_CTX.findIndex(c => c.id === id);
  data.sort((a, b) => order(a.cat) - order(b.cat) || b.dafs.length - a.dafs.length || a.name.localeCompare(b.name, 'he'));
  const used = new Set(data.map(e => e.cat));
  let cats = MASECHET_CTX.filter(c => used.has(c.id)).map(c => ({ id: c.id, label: c.label, blurb: c.blurb }));
  // #940/#942 — מסכת עם מדריך ייעודי: המדריך הייעודי (קטגוריות שלו קודם) יחד עם כל הכרטיסיות המקושרות
  const ded = dedicatedGuideId ? await dedicatedGuidePart(dedicatedGuideId, name) : null;
  if (ded){ data.unshift(...ded.data); cats = ded.cats.concat(cats); }
  cats = cats.map((c, i) => Object.assign({}, c, { num: numToHeb(i + 1) }));
  const dedCat = dedicatedGuideId && CATEGORIES.find(c => c.id === dedicatedGuideId);
  const cat = { id: 'masechet:' + name, label: dedCat && dedCat.label.includes('—') ? 'מסכת ' + name + ' · ' + dedCat.label.replace(/^[^—]*—\s*/, '') : 'מסכת ' + name, icon: dedCat ? dedCat.icon : '📜', noIdentify: true, virtual: true, unitKind: hasBavli ? 'דף' : 'פרק' };
  dataCache[cat.id] = data;
  catsCache[cat.id] = cats;
  imagesCache[cat.id] = imagesCache[cat.id] || {};
  // תמונות המדריכים המקושרים (לרשת האריחים)
  MASECHET_CTX.concat(dedicatedGuideId ? [{ id: '__ded', guide: dedicatedGuideId }] : []).forEach(c => {
    const tc = CATEGORIES.find(x => x.id === c.guide);
    if (tc && (used.has(c.id) || c.id === '__ded')) loadGuideImages(tc).then(() => {
      if (currentGuideCat && currentGuideCat.id === cat.id && guideView.classList.contains('open') && guideViewMode === 'grid') renderGuideGrid(guideSearchBox.value);
    }).catch(() => null);
  });
  const fromTalmud = typeof talmudView !== 'undefined' ? talmudView.classList.contains('open') : !!document.querySelector('#talmudView.open, .talmud-view.open');
  if (typeof closeTalmudView === 'function') closeTalmudView();
  const r = openGuide(cat, null); window.__guideReturn = fromTalmud ? 'talmud' : null; return r;
}

// #940 — חלק המדריך הייעודי בעמוד המשולב: כל ערך הוא ערך קישור (masechet + link) לכרטיס המלא במדריך שלו,
// והקטגוריות שלו מקבלות מזהה ממוסגר (ded:) כדי לא להתנגש בקטגוריות העמוד.
async function dedicatedGuidePart(guideId, ctxName){
  const tc = CATEGORIES.find(c => c.id === guideId); if (!tc) return null;
  const all = await loadGuideData(tc).catch(() => []);
  const own = (all || []).filter(e => !e.masechet || e.masechet === ctxName || !MASECHET_TOOLS_SHARED(guideId));
  const gcats = catsCache[guideId] || [];
  const used = new Set(own.map(e => e.cat));
  const cats = gcats.filter(c => used.has(c.id)).map(c => ({ id: 'ded:' + c.id, label: c.label, blurb: c.blurb || '' }));
  const data = own.map(e => ({ masechet: ctxName, name: e.name, aliases: e.aliases || [], cat: 'ded:' + e.cat, daf: '', dafs: [],
    link: { cat: guideId, entry: e.name }, explanation: String(e.explanation || e.note || '').replace(/<[^>]+>/g, '').slice(0, 200) }));
  return { cats, data };
}
// מדריך משותף לשתי מסכתות (כלים+מקואות, תמיד+קנים) — מסננים לפי המסכת
function MASECHET_TOOLS_SHARED(guideId){
  if (typeof MASECHET_TOOLS === 'undefined') return false;
  return Object.values(MASECHET_TOOLS).filter(t => t.guideId === guideId).length > 1;
}
