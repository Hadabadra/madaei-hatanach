// 4.4.0 — יכולות SDK של אוצריא 0.9.97–0.9.98 שעוד לא נוצלו. כל קריאה כאן
// שקטה בכישלון: בגרסה או הרשאה חסרות התוסף פשוט עובד כמו קודם.
//
//   reader.current_ref_changed / current_book_changed — מעקב אחרי מקום הקריאה
//   reader.updateToolbarItem — מספר הערכים שזוהו בדף, על כפתור הסרגל
//   workspace.create         — כל מקורות הערך בשולחן עבודה חדש
//   plugin.listInstalled / plugin.openOther — מעבר לתוספי אישים/מקומות מותקנים
//   fs.beginBinaryWrite / commitUserFileWrite — שמירת קבצים בדיאלוג ״שמור בשם״
//   fs.pickUserFile / readTextFile — שחזור גיבוי של האזור האישי
//   feedback.hasReporterEmail — ר' ensureReplyEmail ב-personal.js

// ---- כפתור הסרגל: כמה ערכים זוהו בדף ----
let toolbarCountShown = -1;
function updateToolbarCount(n){
  if (!otzOk() || n === toolbarCountShown) return;
  toolbarCountShown = n;
  const title = n > 0 ? PLUGIN_DISPLAY_NAME + ' · ' + n + ' ערכים בדף' : PLUGIN_DISPLAY_NAME;
  Otzaria.call('reader.updateToolbarItem', { id: TOOLBAR_ITEM_ID, patch: { title } }).catch(() => {});
}

// ---- מעקב אחרי מקום הקריאה ----
const READ_OPT_FOLLOW = 'mh_follow_reading';   // ברירת מחדל: כבוי
let followOn = false;
let followTimer = null;
let followLastKey = '';

function locFromReaderEvent(p){
  if (!p || !(p.currentBookId || p.currentBook)) return null;
  return {
    bookId: String(p.currentBookId || p.currentBook),
    id: Number.isInteger(p.currentId) ? p.currentId : null,
    type: p.currentType || 'text',
    index: Number(p.currentIndex) || 0,
    title: String(p.currentRef || p.currentBook || p.currentBookId),
    quiet: true
  };
}

function onReaderRefChanged(p){
  if (!followOn || runMode === 'background' || document.hidden) return;
  const loc = locFromReaderEvent(p);
  if (!loc || loc.type !== 'text') return;
  const key = loc.bookId + '|' + loc.index;
  if (key === followLastKey) return;
  // גלילה יורה אירוע לכל פרק שעובר — מזהים רק אחרי שהקורא נעצר
  clearTimeout(followTimer);
  followTimer = setTimeout(() => {
    followLastKey = key;
    identifyReaderLocation(loc).catch(() => {});
  }, 1200);
}

(async function wireFollowReading(){
  for (let i = 0; i < 50 && !otzOk(); i++) await new Promise(r => setTimeout(r, 200));
  if (!otzOk()) return;
  // 6.17.0 — זיהוי אוטומטי (בסימון ובמעבר דף) כבוי לכולם פעם אחת, גם למי שהדליק בעבר; זיהוי רק מהכפתור בסרגל.
  //          אפשר להדליק שוב בהגדרות ← ״בזמן קריאה בספר״.
  if (!(await readOptFlag('mh_auto_off_617', false))){
    await writeOptFlag(READ_OPT_FOLLOW, false); await writeOptFlag(READ_OPT_AUTO, false); await writeOptFlag('mh_auto_off_617', true);
    const a = document.getElementById('optAuto'); if (a) a.checked = false;
  }
  // 6.26.0 (#877) — הזיהוי בלחיצה/בסימון חוזר להיות פעיל כברירת מחדל, פעם אחת לכולם. ביטול: הגדרות ← ״בזמן קריאה בספר״.
  if (!(await readOptFlag('mh_auto_on_626', false))){
    await writeOptFlag(READ_OPT_AUTO, true); await writeOptFlag('mh_auto_on_626', true);
    const a = document.getElementById('optAuto'); if (a) a.checked = true;
  }
  // 7.2.0 (#1021) — פעם אחת לכולם: חזרה למראה הקלאסי כברירת מחדל. המראה החדש נשאר בהגדרות ← מראה.
  // (שאלת 6.17.0 ״איזה מראה?״ בוטלה — לא נשאלת יותר.)
  if (!(await readOptFlag('mh_look_classic_720', false))){
    await writeOptFlag('mh_look_classic_720', true); await writeOptFlag('mh_look_ask_617', true);
    if (uiPrefs.look !== 'classic'){ uiPrefs.look = 'classic'; savePrefs(); applyPrefs(); const s = document.getElementById('setLook'); if (s) s.value = 'classic'; }
  }
  followOn = await readOptFlag(READ_OPT_FOLLOW, false);
  const el = document.getElementById('optFollow');
  if (el){
    el.checked = followOn;
    el.addEventListener('change', () => {
      followOn = el.checked;
      followLastKey = '';
      writeOptFlag(READ_OPT_FOLLOW, followOn);
    });
  }
  Otzaria.on('reader.current_ref_changed', onReaderRefChanged);
  Otzaria.on('reader.current_book_changed', () => { followLastKey = ''; updateToolbarCount(0); });
})();

// ---- פעולות אוצריא בכרטיס: שולחן עבודה ותוספים משלימים ----
function entrySourceRefs(entry){
  const seen = new Set(), out = [];
  (entry.verses || entry.makorot || []).forEach(v => {
    const p = v && v.ref && parseAnyRef(v.ref);
    if (!p) return;
    const k = p.bookId + '|' + p.ref;
    if (seen.has(k)) return;
    seen.add(k); out.push(p);
  });
  return out;
}

const WORKSPACE_MAX_TABS = 12;
async function openSourcesInWorkspace(entry, refs){
  const list = refs.slice(0, WORKSPACE_MAX_TABS);
  const name = (PLUGIN_DISPLAY_NAME + ' — ' + entry.name).slice(0, 100);
  try {
    const c = otzData(await Otzaria.call('ui.showConfirm', {
      title: 'שולחן עבודה ל"' + entry.name + '"',
      content: 'ייפתח שולחן עבודה בשם "' + name + '" ובו ' + list.length + ' מקורות'
        + (refs.length > list.length ? ' (הראשונים מתוך ' + refs.length + ')' : '')
        + '. הכרטיסיות הפתוחות עכשיו נשמרות בשולחן הנוכחי.'
    }));
    if (!c || c.confirmed !== true) return;
    // המשימה נכתבת לאחסון *לפני* המעבר — אחרי המעבר הכרטיסייה הזו כבר לא פעילה
    await Otzaria.call('storage.set', { key: WS_PENDING_KEY,
      value: JSON.stringify({ ts: Date.now(), refs: list.map(p => ({ bookId: p.bookId, ref: p.ref })) }) }).catch(() => {});
    await writeOptFlag(WS_PENDING_FLAG, true);
    await Otzaria.call('workspace.create', { name, switchTo: true, reuseExisting: true });
    // אם הדף הזה עדיין חי אחרי המעבר — פותח בעצמו (ומכבה את הדגל, כך שהרקע לא יכפיל)
    await openPendingWorkspaceSources();
  } catch(e){
    Otzaria.call('ui.showError', { message: 'פתיחת שולחן העבודה נכשלה. ' + ((e && e.message) || '') }).catch(() => {});
  }
}

const OWN_PLUGIN_IDS = ['com.chadbedera.madaeihatanach', 'com.chadbedera.madaeihatanachplus'];
let installedPluginsCache = null;
async function installedPlugins(){
  if (installedPluginsCache) return installedPluginsCache;
  try {
    const d = otzData(await Otzaria.call('plugin.listInstalled'));
    installedPluginsCache = Array.isArray(d) ? d : [];
  } catch(e){ installedPluginsCache = []; }
  return installedPluginsCache;
}
// מדריכים שיש להם תוסף ייעודי משלים אצל חלק מהמשתמשים
// 6.2.0 — גם תוסף ״ביוגרפיות״ (יאיר דניאל): כפתור ״פתיחה בביוגרפיות״ בכרטיסי אישים וחכמים, כשהוא מותקן
// 6.9.0 — גם ״מראות תורה״ (המחשות בתלת-ממד ותרשימים) בכרטיסי מדריך בית המקדש
const MAROT_TORAH_RE = /מראות\s*תורה|marot[\s-]*torah/i;
const COMPANION_PATTERNS = { people: /אישים|ביוגרפיות|biograph/i, amoraim: /אישים|ביוגרפיות|biograph/i, places: /מקומות/, beithamikdash: MAROT_TORAH_RE };

// 6.9.0 — ״מראות תורה״. 6.25.0 — לפי תיעוד המפתחים של התוסף (לשונית אודות ← מפתחים, פורום אוצריא 51968):
// המזהה קבוע (io.github.yehudaplus.marot-torah) — מחפשים לפיו, ורק אם לא נמצא — לפי השם (תאימות לאחור)
const MAROT_TORAH_ID = 'io.github.yehudaplus.marot-torah';
async function marotTorahPlugin(){
  if (!otzOk()) return null;
  const list = (await installedPlugins()).filter(p => p && p.enabled !== false && OWN_PLUGIN_IDS.indexOf(p.pluginId) === -1);
  return list.find(p => p.pluginId === MAROT_TORAH_ID)
      || list.find(p => MAROT_TORAH_RE.test(String(p.name || '') + ' ' + String(p.pluginId || ''))) || null;
}
// 6.25.0 — ״שלחו את המקום שהלומד נמצא בו בפועל — המשנה או העמוד — ולא רק את המסכת״ (תיעוד מראות תורה).
// אם בקורא פתוחה משנה או גמרא של המסכת המבוקשת (או, בכפתור הכללי, של כל מסכת) — שולחים את המקום המדויק.
async function marotReaderLoc(mName){
  // הספר נפתח היום בקורא הפנימי (״קריאה ולימוד״), לא בקורא של אוצריא — קודם כול המקום שם
  const own = (window.StudyReader && StudyReader.masechetLoc) ? StudyReader.masechetLoc() : null;
  if (own && (StudyReader.isOpen() || (mName && own.bookId.replace(/^משנה\s+/, '') === mName))) return own;
  if (typeof currentReaderBook !== 'function') return null;
  const b = await currentReaderBook().catch(() => null);
  if (!b || !b.bookId || b.type !== 'text' || !b.title || b.title === b.bookId) return null;
  const book = String(b.bookId).trim();
  const m = book.replace(/^משנה\s+/, '');
  const known = typeof MASECHTOT_SEDARIM !== 'undefined' && MASECHTOT_SEDARIM.some(s => s.list.indexOf(m) !== -1);
  if (!known || (mName && m !== mName)) return null;
  return { bookId: book, currentRef: String(b.title) };
}
async function openMarotTorah(cat){
  const p = await marotTorahPlugin();
  if (!p){
    offerStorePage('marot');
    return;
  }
  // 6.11.0 (#532) — כל מסכת: מראות תורה נפתח על המסכת (בבלי כשיש, אחרת משנה), בתחילתה.
  // cat יכול להיות גם שם מסכת פשוט (מכרטיסי ״ציורים וכלי עזר״), או ריק — פתיחה כללית.
  // 6.25.0 — לפי התיעוד: bookId+currentRef בלי query (query רק כשאין מקום); המקום מהקורא כשהוא באותה מסכת.
  const mName = typeof cat === 'string' ? cat : (cat && /^masechet:/.test(cat.id) ? cat.id.slice(9) : '');
  const src = { source: PLUGIN_DISPLAY_NAME };
  const here = (cat && cat.id === 'beithamikdash') ? null : await marotReaderLoc(mName);
  const hasBavli = mName && typeof BAVLI_DAPIM !== 'undefined' && BAVLI_DAPIM.some(m => m.name === mName);
  const param = here ? Object.assign(here, src)
            : mName ? Object.assign(hasBavli ? { bookId: mName, currentRef: mName + ' ב.' } : { bookId: 'משנה ' + mName, currentRef: mName + ', א, א' }, src)
            : cat && cat.id === 'beithamikdash' ? Object.assign({ query: 'בית המקדש' }, src)
            : src;
  Otzaria.call('plugin.openOther', { pluginId: p.pluginId, param: param })
    .catch(() => Otzaria.call('ui.showError', { message: 'לא ניתן לפתוח את "' + p.name + '" כרגע.' }).catch(() => {}));
}

// 6.11.0 (#498, #533) — ״גבולות הארץ״: ארץ ישראל, ארץ כנען ועשרת העממים (בראשית טו, יט–כא)
const GEVULOT_RE = /גבולות\s*(?:ה)?ארץ/;
const GEVULOT_ENTRY_RE = /^(?:ארץ ישראל|ארץ כנען|ארץ הצבי|הקיני|קיני|הקנזי|קנזי|הקדמוני|קדמוני|החתי|חתי|הפרזי|פרזי|הרפאים|רפאים|האמרי|אמרי|הכנעני|כנעני|הגרגשי|גרגשי|היבוסי|יבוסי|נהר מצרים|נחל מצרים|נהר פרת|פרת|לבוא חמת|חצר עינן|הר ההר)$/;
async function openGevulotHaaretz(query){
  const p = otzOk() ? (await installedPlugins()).find(x => x && x.enabled !== false && OWN_PLUGIN_IDS.indexOf(x.pluginId) === -1
    && GEVULOT_RE.test(String(x.name || '') + ' ' + String(x.pluginId || ''))) : null;
  if (!p){
    offerStorePage('gevulot');
    return;
  }
  Otzaria.call('plugin.openOther', { pluginId: p.pluginId, param: { query: query, source: PLUGIN_DISPLAY_NAME } })
    .catch(() => Otzaria.call('ui.showError', { message: 'לא ניתן לפתוח את "' + p.name + '" כרגע.' }).catch(() => {}));
}

// 6.1.0 — תוסף ״בית המקדש״ (מאוחד: בית ראשון + בית שני; yoniny/beit-rishon). התוסף מקבל ב-plugin.page_opened
// מיקום קריאה {bookId, currentRef} — כמו כפתור הספר שלו — ובוחר את הבית לפי הספר (מלכים א 10 ודברי הימים ב 39
// → בית ראשון; משנה מידות 89 → בית שני) ואת המקום לפי הפרק והפסוק/המשנה. בלי param — מסך הבחירה של התוסף.
const TEMPLE_PLUGIN_ID = 'com.beit-hamikdash.rishon-3d-model';
const TEMPLE_BOOKS = [
  { re: /^(?:משנה\s+)?מי?דות\s+([א-ת]{1,3})\s*,\s*([א-ת]{1,3})\s*$/, house: 'sheni', label: 'בית שני', bookId: 89, title: 'מידות' },
  { re: /^(?:משנה תורה\s*,?\s*)?הלכות בית הבחירה\s*,?\s*([א-ת]{1,3})\s*,\s*([א-ת]{1,3})\s*$/, house: 'sheni', label: 'בית שני', bookId: 337, title: 'משנה תורה, הלכות בית הבחירה' },
  { re: /^מלכים א\s+([א-ת]{1,3})\s*,\s*([א-ת]{1,3})\s*$/, house: 'rishon', label: 'בית ראשון', bookId: 10, title: 'מלכים א' },
  { re: /^דברי הימים ב\s+([א-ת]{1,3})\s*,\s*([א-ת]{1,3})\s*$/, house: 'rishon', label: 'בית ראשון', bookId: 39, title: 'דברי הימים ב' },
];
// #724 — התוסף קורא את המקום מ-ref (ו-bookId); currentRef נשאר לתאימות לאחור
function templeParam(bookId, ref){ return { bookId: bookId, ref: ref, currentRef: ref }; }
// #724 — כלי המקדש: המקום המדויק של כל כלי (לפי הטבלה שנמסרה ממפתח התוסף)
const TEMPLE_VESSEL_SPOTS = [
  { re: /^ים הנחושת|^הים(?:\s|$)/, spots: [['rishon', 'ים הנחושת', 10, 'מלכים א, ז, כג']] },
  { re: /המכונות|הכיורות|^מכונה$/, spots: [['rishon', 'המכונות והכיורות', 10, 'מלכים א, ז, כז']] },
  { re: /יכין ובועז/, spots: [['rishon', 'יכין ובועז', 10, 'מלכים א, ז, טו']] },
  { re: /^כלי הזהב שבהיכל/, spots: [['rishon', 'כלי הבית', 10, 'מלכים א, ז, מח']] },
  { re: /^ארון הברית/, spots: [['rishon', 'הארון ובדיו', 10, 'מלכים א, ח, א']] },
  { re: /^מזבח הנחושת/, spots: [['rishon', 'מזבח הנחושת', 39, 'דברי הימים ב, ד, א']] },
  { re: /^הפרוכת/, not: /בית שני/, spots: [['rishon', 'הפרוכת', 39, 'דברי הימים ב, ג, יד']] },
  { re: /^ה?מנורה/, spots: [['rishon', 'מנורות בית ראשון', 39, 'דברי הימים ב, ד, ז'], ['sheni', 'המנורה', 337, 'משנה תורה, הלכות בית הבחירה, ג, א']] },
  { re: /שולחן/, not: /משכן/, spots: [['rishon', 'השולחנות', 39, 'דברי הימים ב, ד, ח'], ['sheni', 'שולחן לחם הפנים', 337, 'משנה תורה, הלכות בית הבחירה, ג, יב']] },
  { re: /^מזבח (?:הזהב|הקטורת)/, not: /משכן/, spots: [['sheni', 'מזבח הזהב', 337, 'משנה תורה, הלכות בית הבחירה, ג, יז']] },
  { re: /^ה?כיור$|^כן \(כיור\)$/, spots: [['sheni', 'הכיור', 337, 'משנה תורה, הלכות בית הבחירה, ג, יח']] },
  { re: /^מזבח החיצון/, spots: [['sheni', 'המזבח החיצון', 337, 'משנה תורה, הלכות בית הבחירה, ב, א']] },
  { re: /^ים הנחושת|^ה?ים\b/, spots: [['rishon', 'ים הנחושת', 10, 'מלכים א, ז, כג']] },
  { re: /המכונות|הכיורות/, spots: [['rishon', 'המכונות והכיורות', 10, 'מלכים א, ז, כז']] },
  { re: /יכין ובועז/, spots: [['rishon', 'יכין ובועז', 10, 'מלכים א, ז, טו']] },
  { re: /^ה?כלי הזהב שבהיכל/, spots: [['rishon', 'כלי הבית', 10, 'מלכים א, ז, מח']] },
  { re: /^ה?ארון הברית/, spots: [['rishon', 'הארון ובדיו', 10, 'מלכים א, ח, א']] },
  { re: /^ה?מזבח הנחושת/, spots: [['rishon', 'מזבח הנחושת', 39, 'דברי הימים ב, ד, א']] },
  { re: /^ה?פרוכת/, not: /בית שני/, spots: [['rishon', 'הפרוכת', 39, 'דברי הימים ב, ג, יד']] },
  { re: /^ה?מנורה/, spots: [['rishon', 'מנורות בית ראשון', 39, 'דברי הימים ב, ד, ז'], ['sheni', 'המנורה', 337, 'משנה תורה, הלכות בית הבחירה, ג, א']] },
  { re: /שולחן/, not: /משכן/, spots: [['rishon', 'השולחנות', 39, 'דברי הימים ב, ד, ח'], ['sheni', 'שולחן לחם הפנים', 337, 'משנה תורה, הלכות בית הבחירה, ג, יב']] },
  { re: /^ה?מזבח (?:הזהב|הקטורת)/, not: /משכן/, spots: [['sheni', 'מזבח הזהב', 337, 'משנה תורה, הלכות בית הבחירה, ג, יז']] },
  { re: /^ה?כיור$/, spots: [['sheni', 'הכיור', 337, 'משנה תורה, הלכות בית הבחירה, ג, יח']] },
  { re: /^ה?מזבח החיצון/, spots: [['sheni', 'המזבח החיצון', 337, 'משנה תורה, הלכות בית הבחירה, ב, א']] },
];
function templeVesselSpots(name){
  const n = String(name || '').trim();
  const out = [];
  TEMPLE_VESSEL_SPOTS.forEach(r => {
    if (!r.re.test(n) || (r.not && r.not.test(n))) return;
    r.spots.forEach(sp => {
      if (/בית שני/.test(n) && sp[0] === 'rishon') return;
      if (/בית ראשון/.test(n) && sp[0] === 'sheni') return;
      out.push({ house: sp[0], label: sp[1], ref: sp[3], param: templeParam(sp[2], sp[3]) });
    });
  });
  return out;
}
function templeSpotOfRef(ref){
  const t = String(ref || '').replace(/[\u0591-\u05C7׳״'"]/g, '').replace(/\s+/g, ' ').trim();
  for (const b of TEMPLE_BOOKS){
    const m = t.match(b.re);
    if (m) return { house: b.house, label: b.label, ref: t, param: templeParam(b.bookId, b.title + ', ' + m[1] + ', ' + m[2]) };
  }
  return null;
}
// ערך עם templeRefs (למשל ״שנים עשר לויים על הדוכן״ בערכין) — המקומות שנקבעו לו; בכרטיסי מדריך בית המקדש —
// מראה המקום הראשון של כל בית מתוך הפסוקים והמקורות של הכרטיס. ערכים אחרים — אין כפתור.
function templeSpotsOf(entry, catId){
  if (!entry) return [];
  const list = Array.isArray(entry.templeRefs) ? entry.templeRefs
    : catId === 'beithamikdash' || (catId === 'domem' && entry.cat === 'vessels') ? [...(entry.verses || []), ...(entry.midrash || []), ...(entry.makorot || [])].map(x => x && (x.ref || x.source)) : [];
  const seen = {}, out = [];
  const vessel = (catId === 'beithamikdash' || (catId === 'domem' && entry.cat === 'vessels')) ? templeVesselSpots(entry.name) : [];
  vessel.forEach(sp => { seen[sp.house] = 1; out.push(sp); });
  list.forEach(r => { const sp = templeSpotOfRef(r); if (sp && !seen[sp.house]){ seen[sp.house] = 1; out.push(sp); } });
  // #582: כלי המקדש בדומם — גם בלי מראה מקום מזוהה, כפתור שפותח את התוסף.
  // 08/12/2026: עם שם הכלי — ״בית המקדש״ (מ-4.8.6) מחפש את המקום לפי השם ({place}) ופותח את הבית המתאים;
  // בלי param נפתח רק מסך הבחירה שלו (כך היה ב״מנורה״, שהשורה שלה בטבלה חיפשה ״המנורה״)
  if (!out.length && catId === 'domem' && entry.cat === 'vessels') out.push({ house: '', label: 'כלי המקדש', ref: entry.name, param: { place: String(entry.name).replace(/\s*\(.*\)$/, '') } });
  return out.sort((a, b) => (a.house === 'rishon' ? 0 : 1) - (b.house === 'rishon' ? 0 : 1));
}
function openTemplePlugin(param){
  const p = Object.assign({ source: PLUGIN_DISPLAY_NAME }, param || {});
  Otzaria.call('plugin.openOther', { pluginId: TEMPLE_PLUGIN_ID, param: p })
    .then(r => { if (r && r.success === false) throw r; })
    .catch(() => offerStorePage('temple'));
}

async function wireEntryOtzariaActions(container, entry, catId){
  if (!otzOk() || !entry || !entry.name || container.querySelector('.otz-actions')) return;
  const bar = document.createElement('div');
  bar.className = 'otz-actions';
  bar.style.cssText = 'margin-top:12px;display:flex;flex-wrap:wrap;gap:6px;';
  bar.addEventListener('click', ev => ev.stopPropagation());
  const refs = entrySourceRefs(entry);
  if (refs.length >= 2){
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'panel-btn secondary';
    b.textContent = '🗂 כל ' + Math.min(refs.length, WORKSPACE_MAX_TABS) + ' המקורות בשולחן עבודה חדש';
    b.title = 'workspace — פתיחת המקורות ככרטיסיות בשולחן עבודה נפרד';
    b.addEventListener('click', () => openSourcesInWorkspace(entry, refs));
    bar.appendChild(b);
  }
  // 5.9.0 — ״אוצר הלשון״ (Hadabadra/KLI-MULON): פירוש ודקדוק לשם הערך. התוסף שם מקבל {word} ב-plugin.openOther
  if (!window.MHKliPaused){
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'panel-btn secondary';
    b.textContent = '📖 פירוש ודקדוק ב״אוצר הלשון״';
    b.title = 'אוצר הלשון ארוז בתוך עינים למקרא — נפתח כאן, גם בלי התוסף (שורש, פירוש, דקדוק)';
    const word = String(entry.name).replace(/\s*\(.*\)\s*$/, '').trim();
    b.addEventListener('click', () => {   // 7.15.0 (#1118): בלי תלות בתוסף אוצר הלשון
      if (window.MHKliPage) return MHKliPage(word);
      Otzaria.call('plugin.openOther', { pluginId: 'hadabadra-concordance', param: { word: word, source: PLUGIN_DISPLAY_NAME } })
        .then(r => { if (r && r.success === false) throw r; })
        .catch(() => offerStorePage('leshon'));
    });
    bar.appendChild(b);
  }
  // 6.1.0 — ״בית המקדש״: המקום במודל התלת-ממדי, בבית ראשון ו/או בבית שני
  templeSpotsOf(entry, catId).forEach(sp => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'panel-btn secondary';
    // #807: ״מעבר ל<הכלי> בבית המקדש״ — שיהיה ברור לאן הכפתור מוביל
    const lbl = String(sp.label).replace(/^ה(?=[א-ת])/, '');
    b.textContent = '🏛 מעבר ל' + lbl + (sp.house ? ' (' + (sp.house === 'rishon' ? 'בית ראשון' : 'בית שני') + ')' : '') + ' בתוסף ״בית המקדש״ ↗';
    b.title = 'פתיחת המודל התלת-ממדי במקום של ' + sp.ref;
    b.addEventListener('click', () => openTemplePlugin(sp.param));
    bar.appendChild(b);
  });
  // 6.27.0 (#887) — כרטיסי בית המקדש וכלי המקדש: גם ״מקדש בתלת ממד״ (התוסף אינו מקבל param — נפתח בכללותו)
  if (catId === 'beithamikdash' || (catId === 'domem' && entry.cat === 'vessels')){
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'panel-btn secondary';
    b.textContent = '🏛 בתוסף ״מקדש בתלת ממד״ ↗';
    b.title = 'המחשה תלת־ממדית אינטראקטיבית של בית המקדש (תוסף נפרד)';
    b.addEventListener('click', () => openStorePlugin('temple3d'));
    bar.appendChild(b);
  }
  // 6.11.0 (#498, #533) — תוסף ״גבולות הארץ״ (כל השיטות על גבולות הארץ ועשרת העממים שהובטחו לאברהם).
  // מזהה התוסף בחנות אינו ידוע, ולכן הוא נמצא לפי השם ברשימת התוספים המותקנים, כמו ״מראות תורה״.
  if (catId === 'places' && (entry.cat === 'borders' || entry.border || GEVULOT_ENTRY_RE.test(String(entry.name || '').replace(/\s*\(.*\)$/, '')))){
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'panel-btn secondary';
    b.textContent = '🗺 בתוסף ״גבולות הארץ״ ↗';
    b.title = 'השיטות על גבולות הארץ, ועשרת העממים שהובטחו לאברהם';
    b.addEventListener('click', () => openGevulotHaaretz(entry.name));
    bar.appendChild(b);
  }
  // 6.14.0 — ירושלים, הר הבית והכותל: ״כיוון תפילה״ — הכיוון לירושלים ממקומכם, והלכות הכותל
  if (catId === 'places' && /^(?:ירושלים|ירושלם|הר הבית|הר המוריה|הר ציון|ציון|הכותל(?: המערבי)?|כותל המערבי)$/.test(String(entry.name || '').replace(/\s*\(.*\)$/, '').trim())){
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'panel-btn secondary';
    b.textContent = '🧭 הכיוון לירושלים — ״כיוון תפילה״ ↗';
    b.title = 'התוסף ״כיוון תפילה״: הכיוון לירושלים מכל מקום, מפות והלכות הכותל';
    b.addEventListener('click', () => openStorePlugin('kivun'));
    bar.appendChild(b);
  }
  container.appendChild(bar);
  const pat = COMPANION_PATTERNS[catId];
  if (!pat) { if (!bar.children.length) bar.remove(); return; }
  const others = (await installedPlugins()).filter(p => p && p.enabled !== false
    && OWN_PLUGIN_IDS.indexOf(p.pluginId) === -1 && pat.test(String(p.name || '')));
  others.slice(0, 2).forEach(p => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'panel-btn secondary';
    b.textContent = 'פתיחה ב״' + p.name + '״ ↗';
    b.addEventListener('click', () => {
      Otzaria.call('plugin.openOther', { pluginId: p.pluginId, param: { query: entry.name, source: PLUGIN_DISPLAY_NAME } })
        .catch(() => Otzaria.call('ui.showError', { message: 'לא ניתן לפתוח את "' + p.name + '" כרגע.' }).catch(() => {}));
    });
    bar.appendChild(b);
  });
  if (!bar.children.length) bar.remove();
}

// ---- שמירת קובץ בדיאלוג ״שמור בשם״ של המערכת ----
// מחזיר את שם הקובץ שנשמר, false אם המשתמש ביטל, או null כשהמסלול אינו זמין
// (גרסה/הרשאה) — ואז הקורא נופל להורדה הרגילה.
async function saveTextViaDialog(text, baseName, ext, withBom){
  if (!otzOk()) return null;
  let token = null;
  try {
    // 6.11.0 (#549) — קובץ טקסט שמיוצא נושא ציון זכויות וקישורים (לא גיבוי JSON)
    if (ext === 'txt' && typeof EXPORT_CREDIT !== 'undefined' && text.indexOf(EXPORT_CREDIT.github) === -1) text += EXPORT_CREDIT.text;
    const blob = new Blob([(withBom ? '﻿' : '') + text], { type: ext === 'json' ? 'application/json' : 'text/plain;charset=utf-8' });
    const b = otzData(await Otzaria.call('fs.beginBinaryWrite', { purpose: 'user-file', expectedSize: blob.size }));
    if (!b || !b.uploadUrl) return null;
    token = b.writeToken;
    const put = await fetch(b.uploadUrl, { method: 'PUT', headers: { 'Content-Type': blob.type }, body: blob });
    if (!put.ok) throw new Error('upload ' + put.status);
    const c = otzData(await Otzaria.call('fs.commitUserFileWrite', {
      writeToken: token, suggestedName: String(baseName).replace(/[\\/:*?"<>|]/g, '').slice(0, 120), extension: ext, title: 'שמירת קובץ'
    }));
    token = null;
    if (!c || (c.cancelled !== true && !c.name && !c.token)) return null;
    return c.cancelled ? false : (c.name || baseName + '.' + ext);
  } catch(e){
    if (token) Otzaria.call('fs.abortBinaryWrite', { writeToken: token }).catch(() => {});
    return null;
  }
}

// ---- גיבוי ושחזור של האזור האישי ----
// כל מה שהמשתמש יצר נשמר ב-localStorage של התוסף (סימניות, עריכות, טיוטות,
// דפים אישיים, הגדרות). הגיבוי הוא העתק מלא שלו, והשחזור כותב אותו בחזרה.
const BACKUP_FORMAT = 'einayim-lamikra-backup';

function collectLocalData(){
  const out = {};
  try {
    for (let i = 0; i < localStorage.length; i++){
      const k = localStorage.key(i);
      if (k != null) out[k] = localStorage.getItem(k);
    }
  } catch(e){}
  return out;
}

async function exportPersonalBackup(btn){
  const data = collectLocalData();
  const n = Object.keys(data).length;
  if (!n){ Otzaria.call('notifications.showInApp', { message: 'אין עדיין נתונים אישיים לגיבוי.', type: 'info' }).catch(() => {}); return; }
  const payload = JSON.stringify({
    format: BACKUP_FORMAT, version: 1,
    plugin: (typeof EMBEDDED_PLUGIN_VERSION !== 'undefined' ? EMBEDDED_PLUGIN_VERSION : ''),
    savedAt: new Date().toISOString(), localStorage: data
  }, null, 1);
  if (btn) btn.disabled = true;
  try {
    const res = await saveTextViaDialog(payload, 'גיבוי-' + PLUGIN_DISPLAY_NAME + '-' + new Date().toISOString().slice(0, 10), 'json', false);
    if (res === null){
      Otzaria.call('ui.showError', { message: 'השמירה לקובץ אינה זמינה בגרסת אוצריא זו (נדרשת 0.9.97 ומעלה, עם הרשאת קבצים).' }).catch(() => {});
    } else if (res){
      Otzaria.call('notifications.showInApp', { message: 'הגיבוי נשמר: ' + res + ' (' + n + ' פריטים)', type: 'success' }).catch(() => {});
    }
  } finally { if (btn) btn.disabled = false; }
}

async function importPersonalBackup(){
  let token = null;
  try {
    const pick = otzData(await Otzaria.call('fs.pickUserFile', { title: 'בחירת קובץ גיבוי של ' + PLUGIN_DISPLAY_NAME, extensions: ['json'] }));
    if (!pick || pick.cancelled) return;
    token = pick.token;
    const raw = otzData(await Otzaria.call('fs.readTextFile', { token }));
    const text = typeof raw === 'string' ? raw : (raw && raw.content) || '';
    let obj = null;
    try { obj = JSON.parse(text.replace(/^﻿/, '')); } catch(e){}
    if (!obj || obj.format !== BACKUP_FORMAT || !obj.localStorage || typeof obj.localStorage !== 'object'){
      await Otzaria.call('ui.showError', { message: 'הקובץ שנבחר אינו גיבוי של ' + PLUGIN_DISPLAY_NAME + '.' });
      return;
    }
    const entries = Object.entries(obj.localStorage).filter(([k, v]) => typeof k === 'string' && typeof v === 'string');
    const c = otzData(await Otzaria.call('ui.showConfirm', {
      title: 'שחזור גיבוי',
      content: 'ישוחזרו ' + entries.length + ' פריטים מגיבוי מתאריך ' + String(obj.savedAt || '').slice(0, 10)
        + '. נתונים קיימים באותם מפתחות יוחלפו בגרסה שבגיבוי, ושאר הנתונים יישארו. התוסף ייטען מחדש בסיום.'
    }));
    if (!c || c.confirmed !== true) return;
    let ok = 0;
    entries.forEach(([k, v]) => { try { localStorage.setItem(k, v); ok++; } catch(e){} });
    await Otzaria.call('notifications.showInApp', { message: 'שוחזרו ' + ok + ' פריטים. טוען מחדש…', type: 'success' }).catch(() => {});
    setTimeout(() => location.reload(), 700);
  } catch(e){
    Otzaria.call('ui.showError', { message: 'השחזור נכשל. ' + ((e && e.message) || '') }).catch(() => {});
  } finally {
    if (token) Otzaria.call('fs.revokeFile', { token }).catch(() => {});
  }
}

(async function wireBackupButtons(){
  const g = document.getElementById('setBackupGroup');
  if (!g) return;
  for (let i = 0; i < 50 && !otzOk(); i++) await new Promise(r => setTimeout(r, 200));
  if (!otzOk()) return;
  g.hidden = false;
  const ex = document.getElementById('setBackupExport');
  const im = document.getElementById('setBackupImport');
  if (ex) ex.addEventListener('click', () => exportPersonalBackup(ex));
  if (im) im.addEventListener('click', importPersonalBackup);
})();

// =====================================================================
//  6.14.0 — קישור לתוספים אחרים מחנות אוצריא (plugin.openOther + ההרשאה plugin.open_other).
//  התוסף מותקן → נפתח (עם param אם הוא מקבל). לא מותקן → הצעה לפתוח את דף התוסף בחנות.
//  המזהים נבדקו מול רשימת החנות (otzaria.org/api/plugins) ב-02/12/2026.
// =====================================================================
const STORE_PLUGINS = {
  yevamos: { id: 'com.dantheman.yevamos-family', name: 'משפחות יבמות', store: '6adb6c172917198d73997cab' },
  hilula:  { id: 'com.otzaria-community.hilula-calendar', name: 'יומא דהילולא', store: '6a5110052dbf0d7bcb08ab8e' },
  moadim:  { id: 'com.otzaria.moadei-yisrael', name: 'מועדי ישראל', store: '6abb760983e20a456bbcdf76' },
  kivun:   { id: 'com.shiachrina.kivuntefila', name: 'כיוון תפילה', store: '6ac80057bd083fcc18562fa0' },
  marot:   { id: 'io.github.yehudaplus.marot-torah', name: 'מראות תורה', store: '6b05ad174b9f41b9c7e71a9c' },
  gevulot: { id: 'com.natanel26.gvulot-haaretz', name: 'גבולות הארץ', store: '6a73df35f839853ad1436c4e' },
  temple:  { id: 'com.beit-hamikdash.rishon-3d-model', name: 'בית המקדש', store: '6ae7d6d59f8b919ec601bb14' },
  leshon:  { id: 'hadabadra-concordance', name: 'קונקורדנציה', store: '6b2c0f5cf912a85d8a80f1b9' },
  kidush:  { id: 'com.otzaria.kidush-hachodesh', name: 'קידוש החודש', store: '6a313ffbb3f53b688248fa40' },
  mikvaot: { id: 'com.hadabadra.mikvaot', name: 'מקוואות', store: '6ad9c9c92917198d739939b7' },   // #821
  mevoot:  { id: 'com.dantheman.mevoot-shas', name: 'מבואות הש״ס', store: '6ad523b80cdf81fe86357607' },
  // 6.27.0 (#887) — מקדש בתלת־ממד (בנוסף ל״בית המקדש״), ולוח ההמחשות — אינו בחנות, הפצה בפורום (נושא 3307)
  temple3d:{ id: 'com.mikdash.temple3d', name: 'מקדש בתלת ממד', store: '6b117b55749f0a2a342a33d7' },
  hamchashot:{ id: 'hamchashot', name: 'לוח המחשות', url: 'https://otzaria.org/forum/topic/3307' },
  // ״דורות הנבואה״ (מאת קניינא) — פורסם בחנות 19/12/2026. לא לוקחים ממנו חומר — רק קישור.
  // 7.1.0 (#1011) — «המקרא כמסורה»: ״קורא הדורות״ (סדר הדורות לפי הפסוקים) — מקור להשלמות בשנות דור ודור
  mikra:   { id: 'org.bshlomecha.mikra-kemasora', name: 'המקרא כמסורה', store: '6ad5db0ee10acf2cfe1d42cb' },
  dorot:   { id: 'com.kinyana.dorot-hanevua', nameRe: /דורות\s*ה?נבואה/, name: 'דורות הנבואה', store: '6b2478f70d099b60a308834c' },
};
async function openStorePlugin(key, param){
  const p = STORE_PLUGINS[key]; if (!p) return false;
  if (!otzOk()){ window.open(p.url || ('https://otzaria.org/plugins/' + p.store), '_blank', 'noopener'); return false; }
  const list = await installedPlugins();
  const inst = list.find(x => x && (p.id ? x.pluginId === p.id : (p.nameRe && p.nameRe.test(String(x.name || x.title || '')))));
  if (p.pending && !inst){
    Otzaria.call('ui.showMessage', { message: 'התוסף ״' + p.name + '״ עדיין בהכנה ולא פורסם בחנות התוספים. כשיותקן — הכפתור יפתח אותו ישירות.' }).catch(() => {});
    return false;
  }
  if (inst && !p.id) p.id = inst.pluginId;
  if (inst && inst.enabled === false){
    Otzaria.call('ui.showMessage', { message: 'התוסף ״' + p.name + '״ מותקן אבל כבוי. אפשר להפעיל אותו בפאנל התוספים של אוצריא.' }).catch(() => {});
    return false;
  }
  if (inst || !list.length){ // רשימה ריקה = אוצריא ישנה בלי listInstalled — מנסים בכל זאת
    try {
      const r = await Otzaria.call('plugin.openOther', { pluginId: p.id, param: Object.assign({ source: PLUGIN_DISPLAY_NAME }, param || {}) });
      if (!(r && r.success === false)) return true;
    } catch(e){ /* לא מותקן — לחנות */ }
  }
  await offerStorePage(key);
  return false;
}
// תוסף שאינו מותקן — הצעה לפתוח את דף התוסף בחנות של אוצריא (בדפדפן, באישור)
async function offerStorePage(key){
  const p = STORE_PLUGINS[key]; if (!p) return;
  const url = p.url || ('https://otzaria.org/plugins/' + p.store);
  if (!otzOk()){ window.open(url, '_blank', 'noopener'); return; }
  const res = await Otzaria.call('ui.showConfirm', { title: 'התוסף ״' + p.name + '״ אינו מותקן',
    content: p.url ? 'התוסף מופץ בפורום אוצריא (לא בחנות). לפתוח את עמוד ההורדה?' : 'אפשר להתקין אותו מחנות התוספים של אוצריא. לפתוח את דף התוסף בחנות?' }).catch(() => null);
  if (res && res.success && res.data && res.data.confirmed === true)
    Otzaria.call('app.openUrl', { url: url }).catch(() => Otzaria.call('ui.showMessage', { message: 'דף התוסף בחנות: ' + url }).catch(() => {}));
}

// ---- ״משפחות יבמות״ (DanTheMan): התוסף אינו מקבל param, אבל טוען גיבוי JSON (schemaVersion 2)
//      בהדבקה או מקובץ. בונים ״מקרה״ אחד: האדם, הוריו, אחיו, בני זוגו וילדיו — עם קווי הורים ונישואין.
function yevamosCaseOf(src, rootId){
  const nm = s => String(s || '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'ללא שם';
  const sexOf = (id, hint) => { const g = (src.get(id) || {}).gender; return g === 'ז' || g === 'M' ? 'male' : g === 'נ' || g === 'F' ? 'female' : hint || null; };
  const people = [], relations = [], byId = new Map(); let skipped = 0;
  const add = (it, x, y, hint) => {
    if (!it || !it.id) return null;
    if (byId.has(it.id)) return byId.get(it.id);
    const sex = sexOf(it.id, hint); if (!sex){ skipped++; return null; }
    const info = src.get(it.id) || {};
    const p = { id: 'e' + people.length, name: nm(info.name || it.name), sex, status: 'alive',
      notes: ('מתוך ״' + PLUGIN_DISPLAY_NAME + '״' + (info.sub ? ' — ' + info.sub : '')).slice(0, 1000), x, y };
    people.push(p); byId.set(it.id, p); return p;
  };
  const root = add({ id: rootId }, 600, 400); if (!root) return null;
  const par = src.parents(rootId);
  const pm = par.filter(x => x.id && sexOf(x.id) !== 'female')[0], pf = par.filter(x => x.id && x !== pm)[0];
  const fa = add(pm, 480, 150, 'male'), mo = add(pf, 720, 150, 'female');
  const sibs = src.siblings(rootId).filter(x => x.id).slice(0, 12);
  sibs.forEach((s, i) => add(s, 600 - 200 * (i + 1), 400));
  const sps = src.spouses(rootId).filter(x => x.id && !byId.has(x.id)).slice(0, 6);
  sps.forEach((s, i) => add(s, 800 + 200 * i, 400, root.sex === 'male' ? 'female' : 'male'));
  const kids = src.children(rootId).filter(x => x.id && !byId.has(x.id)).slice(0, 20); // מי שכבר במשפחה (נתון כפול) — לא שוב כילד
  kids.forEach((k, i) => add(k, 600 + 180 * (i - (kids.length - 1) / 2), 650));
  const rel = (a, b, kind) => { if (a && b && a !== b && !relations.some(r => r.from === a.id && r.to === b.id && r.kind === kind)) relations.push({ from: a.id, to: b.id, kind }); };
  const children = [root].concat(sibs.map(s => byId.get(s.id)).filter(Boolean));
  children.forEach(c => { if (fa && fa.sex === 'male') rel(fa, c, 'parent'); if (mo && mo.sex === 'female') rel(mo, c, 'parent'); });
  if (fa && mo && fa.sex !== mo.sex) rel(fa, mo, 'marriage');
  sps.forEach(s => { const b = byId.get(s.id); if (b && b.sex !== root.sex) rel(root, b, 'marriage'); });
  kids.forEach(k => {
    const c = byId.get(k.id); if (!c) return;
    rel(root, c, 'parent');
    const other = src.parents(k.id).map(x => x.id && byId.get(x.id)).find(o => o && o !== root && o.sex !== root.sex);
    if (other) rel(other, c, 'parent');
  });
  // ילדים בלי הורה משותף מוכר ואחים בלי הורים — קו ״אחים״ כדי שלא יישארו מנותקים
  if (!fa && !mo) children.slice(1).forEach(c => rel(root, c, 'sibling'));
  return { json: { schemaVersion: 2, cases: [{ id: 'eyes' + Date.now().toString(36), people, relations, view: { cx: 600, cy: 400, zoom: 0.8 } }], active: 0 },
           name: root.name, count: people.length, skipped };
}
async function openInYevamosFamily(src, rootId){
  const c = src && rootId ? yevamosCaseOf(src, rootId) : null;
  if (!c){
    const ok = await openStorePlugin('yevamos');
    if (ok && rootId) Otzaria.call('ui.showMessage', { message: 'לאדם הזה לא רשום אם הוא איש או אישה, ולכן לא נבנה עבורו תרשים. התוסף נפתח ריק.' }).catch(() => {});
    return;
  }
  const text = JSON.stringify(c.json, null, 2);
  let copied = false;
  try { if (navigator.clipboard && navigator.clipboard.writeText){ await navigator.clipboard.writeText(text); copied = true; } } catch(e){}
  const opened = await openStorePlugin('yevamos');
  if (!opened) return;
  let saved = null;
  if (!copied && typeof saveTextViaDialog === 'function') saved = await saveTextViaDialog(text, 'משפחות-יבמות-' + c.name.replace(/[\\/:*?"<>|\s]+/g, '-'), 'json', false);
  const how = copied ? 'המשפחה הועתקה ללוח. בתוסף: ״גיבוי״ ← מחקו את הטקסט שבתיבה, הדביקו (Ctrl+V) ← ״טעינה״.'
    : saved ? 'המשפחה נשמרה כקובץ. בתוסף: ״גיבוי״ ← בחירת קובץ ← ״טעינה״.' : 'לא ניתן היה להעתיק או לשמור את המשפחה.';
  Otzaria.call('ui.showMessage', { message: 'משפחת ' + c.name + ' (' + c.count + ' אנשים' + (c.skipped ? ', ' + c.skipped + ' בלי מין ידוע לא נכללו' : '') + '). ' + how
    + ' ⚠️ הטעינה מחליפה את המקרים שכבר יש בתוסף — אם יש לכם שם מקרים, הורידו קודם גיבוי שלהם.' }).catch(() => {});
}

// ---- ״ערך היום״: מועד קרוב (היום או בשבוע הקרוב) — לכפתור ״מועדי ישראל״ ----
function upcomingMoed(d){
  const base = d || new Date();
  const H = (k) => { const x = new Date(base.getFullYear(), base.getMonth(), base.getDate() + k); return hebrewOfDate(x); };
  const isAdarPurim = m => m === 'אדר' || m === 'אדר ב׳';
  const name = (t) => {
    const m = t.monthName, dd = t.raw.day;
    if (m === 'תשרי'){ if (dd <= 2) return 'ראש השנה'; if (dd === 3) return 'צום גדליה'; if (dd >= 4 && dd <= 9) return 'עשרת ימי תשובה'; if (dd === 10) return 'יום הכיפורים'; if (dd >= 15 && dd <= 21) return 'סוכות'; if (dd === 22) return 'שמיני עצרת'; }
    if (m === 'אלול') return 'חודש אלול';
    if (m === 'טבת' && dd === 10) return 'עשרה בטבת';
    if (m === 'שבט' && dd === 15) return 'ט״ו בשבט';
    if (isAdarPurim(m) && dd >= 13 && dd <= 15) return 'פורים';
    if (m === 'ניסן' && dd >= 14 && dd <= 22) return 'פסח';
    if (m === 'אייר' && dd === 14) return 'פסח שני';
    if (m === 'אייר' && dd === 18) return 'ל״ג בעומר';
    if (m === 'סיון' && dd >= 6 && dd <= 7) return 'שבועות';
    if (m === 'תמוז' && dd === 17) return 'שבעה עשר בתמוז';
    if (m === 'אב' && dd === 9) return 'תשעה באב';
    return '';
  };
  const chanuka = (k) => { for (let j = 0; j < 8; j++){ const t = H(k - j); if (t.monthName === 'כסלו' && t.raw.day === 25) return true; } return false; };
  for (let k = 0; k <= 7; k++){
    const n = chanuka(k) ? 'חנוכה' : name(H(k));
    if (n) return { name: n, inDays: k };
  }
  return null;
}
