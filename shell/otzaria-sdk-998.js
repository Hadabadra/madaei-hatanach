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

// 6.9.0 — ״מראות תורה״: מזהה התוסף אינו ידוע מראש, ולכן הוא נמצא לפי השם ברשימת התוספים המותקנים
async function marotTorahPlugin(){
  if (!otzOk()) return null;
  return (await installedPlugins()).find(p => p && p.enabled !== false
    && OWN_PLUGIN_IDS.indexOf(p.pluginId) === -1 && MAROT_TORAH_RE.test(String(p.name || '') + ' ' + String(p.pluginId || ''))) || null;
}
async function openMarotTorah(cat){
  const p = await marotTorahPlugin();
  if (!p){
    Otzaria.call('ui.showMessage', { message: 'התוסף ״מראות תורה״ אינו מותקן. אפשר להתקין אותו מחנות התוספים של אוצריא.' }).catch(() => {});
    return;
  }
  // 6.11.0 (#532) — כל מסכת: מראות תורה נפתח על המסכת (בבלי כשיש, אחרת משנה), בתחילתה.
  // cat יכול להיות גם שם מסכת פשוט (מכרטיסי ״ציורים וכלי עזר״), או ריק — פתיחה כללית.
  const mName = typeof cat === 'string' ? cat : (cat && /^masechet:/.test(cat.id) ? cat.id.slice(9) : '');
  const hasBavli = mName && typeof BAVLI_DAPIM !== 'undefined' && BAVLI_DAPIM.some(m => m.name === mName);
  const param = mName ? (hasBavli ? { query: 'מסכת ' + mName, bookId: mName, currentRef: mName + ' ב.', source: PLUGIN_DISPLAY_NAME }
                                  : { query: 'מסכת ' + mName, bookId: 'משנה ' + mName, currentRef: mName + ', א, א', source: PLUGIN_DISPLAY_NAME })
            : cat && cat.id === 'beithamikdash' ? { query: 'בית המקדש', source: PLUGIN_DISPLAY_NAME }
            : { source: PLUGIN_DISPLAY_NAME };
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
    Otzaria.call('ui.showMessage', { message: 'התוסף ״גבולות הארץ״ אינו מותקן. אפשר להתקין אותו מחנות התוספים של אוצריא.' }).catch(() => {});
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
  { re: /^מלכים א\s+([א-ת]{1,3})\s*,\s*([א-ת]{1,3})\s*$/, house: 'rishon', label: 'בית ראשון', bookId: 10, title: 'מלכים א' },
  { re: /^דברי הימים ב\s+([א-ת]{1,3})\s*,\s*([א-ת]{1,3})\s*$/, house: 'rishon', label: 'בית ראשון', bookId: 39, title: 'דברי הימים ב' },
];
function templeSpotOfRef(ref){
  const t = String(ref || '').replace(/[\u0591-\u05C7׳״'"]/g, '').replace(/\s+/g, ' ').trim();
  for (const b of TEMPLE_BOOKS){
    const m = t.match(b.re);
    if (m) return { house: b.house, label: b.label, ref: t, param: { bookId: b.bookId, currentRef: b.title + ', ' + m[1] + ', ' + m[2] } };
  }
  return null;
}
// ערך עם templeRefs (למשל ״שנים עשר לויים על הדוכן״ בערכין) — המקומות שנקבעו לו; בכרטיסי מדריך בית המקדש —
// מראה המקום הראשון של כל בית מתוך הפסוקים והמקורות של הכרטיס. ערכים אחרים — אין כפתור.
function templeSpotsOf(entry, catId){
  if (!entry) return [];
  const list = Array.isArray(entry.templeRefs) ? entry.templeRefs
    : catId === 'beithamikdash' ? [...(entry.verses || []), ...(entry.midrash || []), ...(entry.makorot || [])].map(x => x && (x.ref || x.source)) : [];
  const seen = {}, out = [];
  list.forEach(r => { const sp = templeSpotOfRef(r); if (sp && !seen[sp.house]){ seen[sp.house] = 1; out.push(sp); } });
  return out.sort((a, b) => a.house === 'rishon' ? -1 : b.house === 'rishon' ? 1 : 0);
}
function openTemplePlugin(param){
  const p = Object.assign({ source: PLUGIN_DISPLAY_NAME }, param || {});
  Otzaria.call('plugin.openOther', { pluginId: TEMPLE_PLUGIN_ID, param: p })
    .then(r => { if (r && r.success === false) throw r; })
    .catch(() => Otzaria.call('ui.showMessage', { message: 'התוסף ״בית המקדש״ (מודל תלת-ממדי של בית ראשון ובית שני) אינו מותקן. אפשר להתקין אותו מחנות התוספים של אוצריא.' }).catch(() => {}));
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
  // 5.9.0 — ״לשון הקודש״ (Hadabadra/KLI-MULON): פירוש ודקדוק לשם הערך. התוסף שם מקבל {word} ב-plugin.openOther
  {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'panel-btn secondary';
    b.textContent = '📖 פירוש ודקדוק ב״לשון הקודש״ ↗';
    b.title = 'פתיחת השם בתוסף לשון הקודש (שורש, פירוש, דקדוק)';
    const word = String(entry.name).replace(/\s*\(.*\)\s*$/, '').trim();
    b.addEventListener('click', () => {
      Otzaria.call('plugin.openOther', { pluginId: 'milon-klei-kodesh', param: { word: word, source: PLUGIN_DISPLAY_NAME } })
        .then(r => { if (r && r.success === false) throw r; })
        .catch(() => Otzaria.call('ui.showMessage', { message: 'התוסף ״לשון הקודש״ אינו מותקן. אפשר להתקין אותו מחנות התוספים של אוצריא.' }).catch(() => {}));
    });
    bar.appendChild(b);
  }
  // 6.1.0 — ״בית המקדש״: המקום במודל התלת-ממדי, בבית ראשון ו/או בבית שני
  templeSpotsOf(entry, catId).forEach(sp => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'panel-btn secondary';
    b.textContent = '🏛 ' + sp.label + ' — בתוסף ״בית המקדש״ ↗';
    b.title = 'פתיחת המודל התלת-ממדי במקום של ' + sp.ref;
    b.addEventListener('click', () => openTemplePlugin(sp.param));
    bar.appendChild(b);
  });
  // 6.11.0 (#498, #533) — תוסף ״גבולות הארץ״ (כל השיטות על גבולות הארץ ועשרת העממים שהובטחו לאברהם).
  // מזהה התוסף בחנות אינו ידוע, ולכן הוא נמצא לפי השם ברשימת התוספים המותקנים, כמו ״מראות תורה״.
  if (catId === 'places' && GEVULOT_ENTRY_RE.test(String(entry.name || '').replace(/\s*\(.*\)$/, ''))){
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'panel-btn secondary';
    b.textContent = '🗺 בתוסף ״גבולות הארץ״ ↗';
    b.title = 'השיטות על גבולות הארץ, ועשרת העממים שהובטחו לאברהם';
    b.addEventListener('click', () => openGevulotHaaretz(entry.name));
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
