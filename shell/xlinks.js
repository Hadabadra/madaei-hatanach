// 6.8.0 — קישורים בתוך הכרטיס: כל שם של ערך אחר (עיר, אדם, חכם, כלי, בעל חיים, צמח) שמוזכר
// בטקסט של הכרטיס הופך לקישור שפותח את הכרטיס שלו.
//
// מאיפה השמות: אותן צורות שאינדקס ״היכן נזכר״ משתמש בהן (guides/_mentions/mentions-data.js, השדה f —
// צורה ← ערך אחד, נבנה ב-tools/build-mentions-index.js). כך מילים רגילות (״אבן״, ״הר״, ״בית״) ושמות
// דו-משמעיים אינם הופכים לקישור, ושם שנמצא בכמה מדריכים מוביל לפי סדר העדיפות (מקומות קודם).
// כל ערך מקושר פעם אחת בכרטיס (ההופעה הראשונה). הלחיצה — data-goto-cat/entry (shell/arachin.js).
// אין להפוך ל-type="module" — scope גלובלי משותף. נטען אחרי entry-detail.js ו-mentions.js.

const XLINK_SKIP = 'a,button,summary,h1,h2,h3,h4,input,textarea,select,script,style,.mentions-where,.linked-ctx,.ftree,.family-tree,.entry-edit,.leaflet-container,.xlink';
const XLINK_PFX1 = /^(וה|וד|ול|ו|ה|ד|ל)/;   // כמו באינדקס (PFX1): לא ב/מ/כ/ש — ״שמעון״ אינו ״מעון״
let xlinkMaxLen = 1;
// בין מילים של שם: רווח אחד, או גרש ורווח אחרי ראשי תיבות (״ר׳ יונתן״, ״ר' יונתן״) — #1087
const XLINK_SEP = /^['׳]? $/;

function xlinkForms(){
  const d = (typeof mentionsData === 'function') ? mentionsData() : null;
  if (!d || !d.f) return null;
  if (!d.__xl){
    d.__xl = new Map();
    Object.entries(d.f).forEach(([f, id]) => { const e = d.ents[id]; if (e){ d.__xl.set(f, e); xlinkMaxLen = Math.max(xlinkMaxLen, f.split(' ').length); } });
  }
  return d.__xl;
}

function linkifyEntryNames(root, self, selfCat){
  if (!root || !document.createTreeWalker) return;
  let forms = xlinkForms();
  // #867 — בכרטיס של ״אנשים מהתלמוד״: שמות החכמים (גם קצרים: רב, שמואל, רבא, אביי) מקושרים לכרטיסם,
  // בעדיפות על פני שאר המדריכים. ״רב״/״רבי״ בודדים — רק כשאין אחריהם שם (אחרת זה ״רב פלוני״).
  if (forms && selfCat === 'amoraim' && typeof dataCache !== 'undefined' && dataCache.amoraim){
    if (!xlinkForms.__am){
      const m = new Map(forms);
      const SOLO = new Set(['רב', 'שמואל', 'רבא', 'אביי', 'רבה', 'רבינא', 'הלל', 'שמאי', 'לוי', 'זעירי', 'עולא', 'רבין', 'אבימי']);
      dataCache.amoraim.forEach(e => { if (e && e.name && !(Array.isArray(e.disambig) && e.disambig.length) && !/\(/.test(e.name)
          && (e.name.indexOf(' ') !== -1 || SOLO.has(e.name))){
        m.set(normalizeHeb(e.name), ['amoraim', e.name]); xlinkMaxLen = Math.max(xlinkMaxLen, e.name.split(' ').length); } });
      // 7.13.0 (#1087): ״ר׳ פלוני״ בטקסט — לכרטיס ״רבי פלוני״, ו״רבי פלוני״ — לכרטיס ״ר׳ פלוני״, כשאין כרטיס שזה שמו
      // המדויק ואין שני כרטיסים שמתאימים לאותה צורה (כמו ״רבי יונתן״ התנא ו״ר׳ יונתן״ האמורא — כל אחד לשלו).
      const alt = new Map();
      dataCache.amoraim.forEach(e => { if (!e || !e.name || /^sd-/.test(e.cat) || (Array.isArray(e.disambig) && e.disambig.length) || /\(/.test(e.name)) return;
        const n = normalizeHeb(e.name), sp = n.indexOf(' '); if (sp < 0) return;
        const head = n.slice(0, sp), rest = n.slice(sp);
        const f = head === 'רבי' ? 'ר' + rest : head === 'ר' ? 'רבי' + rest : null;
        if (f){ const k = alt.get(f); alt.set(f, k && k[1] !== e.name ? 'x' : ['amoraim', e.name]); } });
      alt.forEach((v, f) => { if (v !== 'x' && !m.has(f)) m.set(f, v); });
      xlinkForms.__am = m;
    }
    forms = xlinkForms.__am;
  }
  if (!forms){ if (typeof loadMentions === 'function') loadMentions().then(() => { if (xlinkForms()) linkifyEntryNames(root, self, selfCat); }).catch(() => null); return; }
  // #1089: שדה xlinkPrefer בכרטיס — {״רבי יונתן״: [מדריך, שם]} — לאיזה כרטיס מוביל שם דו-משמעי בכרטיס הזה
  const prefer = (self && self.xlinkPrefer && typeof self.xlinkPrefer === 'object')
    ? new Map(Object.entries(self.xlinkPrefer).filter(([, v]) => Array.isArray(v) && v.length === 2).map(([k, v]) => [normalizeHeb(k), v])) : null;
  if (prefer) prefer.forEach(v => { xlinkMaxLen = Math.max(xlinkMaxLen, String(v[1]).split(' ').length); });
  const selfNames = new Set([self && self.name].concat((self && self.aliases) || []).filter(Boolean).map(normalizeHeb));
  const done = new Set();
  root.querySelectorAll('.xlink').forEach(a => done.add(a.dataset.gotoCat + '|' + a.dataset.gotoEntry));
  const w = document.createTreeWalker(root, 4);
  const nodes = [];
  for (let n = w.nextNode(); n; n = w.nextNode()){
    const p = n.parentNode;
    if (!n.nodeValue || !/[א-ת]{3}/.test(n.nodeValue) || /[֑-ׇ]/.test(n.nodeValue)) continue;
    if (!p || (p.closest && p.closest(XLINK_SKIP))) continue;
    nodes.push(n);
  }
  nodes.forEach(n => {
    const s = n.nodeValue;
    const words = [];
    // #984 — שורת קרדיט (״מתוך תוסף ״ביוגרפיות״ של יאיר דניאל…״) אינה שם בתנ״ך: לא מקשרים בתוכה
    const skip = []; s.replace(/\(?מתוך (?:ה)?תוסף[^)·]*\)?/g, (m, i) => { skip.push([i, i + m.length]); return m; });
    s.replace(/[א-ת][א-ת׳״'"]*[א-ת]|[א-ת]/g, (m, i) => { if (!skip.some(r => i >= r[0] && i < r[1])) words.push({ t: m, i, n: normalizeHeb(m) }); return m; });
    const hits = [];
    for (let i = 0; i < words.length; i++){
      for (let L = Math.min(xlinkMaxLen, words.length - i); L >= 1; L--){
        // רצף מילים צמודות בלבד (רווח אחד ביניהן)
        let ok = true;
        for (let k = i; k < i + L - 1; k++) if (!XLINK_SEP.test(s.slice(words[k].i + words[k].t.length, words[k + 1].i))) { ok = false; break; }
        if (!ok) continue;
        const phrase = words.slice(i, i + L).map(x => x.n).join(' ');
        let ent = (prefer && prefer.get(phrase)) || forms.get(phrase), cut = 0;
        if (!ent){ const p = phrase.match(XLINK_PFX1); if (p && phrase.length - p[0].length >= 3){ ent = forms.get(phrase.slice(p[0].length)); cut = p[0].length; } }
        if (!ent) continue;
        if (L === 1 && /^(ר|רב|רבי|רבן|מר)$/.test(words[i].n) && words[i + 1] && XLINK_SEP.test(s.slice(words[i].i + words[i].t.length, words[i + 1].i))) continue;
        const key = ent[0] + '|' + ent[1];
        // 7.23.0 (#1161): רשימת ״לכל אחד כרטיס משלו״ — כל השמות לחיצים, גם אם כבר קושרו למעלה
        if ((done.has(key) && !/כרטיס משלו/.test(s)) || selfNames.has(normalizeHeb(ent[1])) && ent[0] === selfCat) { i += L - 1; break; }
        done.add(key);
        const start = words[i].i + (cut ? cutOffset(words[i].t, cut) : 0);
        const end = words[i + L - 1].i + words[i + L - 1].t.length;
        hits.push({ start, end, ent });
        i += L - 1; break;
      }
    }
    if (!hits.length) return;
    const frag = document.createDocumentFragment();
    let last = 0;
    hits.forEach(h => {
      if (h.start > last) frag.appendChild(document.createTextNode(s.slice(last, h.start)));
      const a = document.createElement('a');
      a.href = '#'; a.className = 'xlink';
      a.dataset.gotoCat = h.ent[0]; a.dataset.gotoEntry = h.ent[1];
      const cat = CATEGORIES.find(c => c.id === h.ent[0]);
      a.title = h.ent[1] + (cat ? ' — ' + cat.label : '');
      a.textContent = s.slice(h.start, h.end);
      frag.appendChild(a); last = h.end;
    });
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    n.parentNode.replaceChild(frag, n);
  });
}
// מספר האותיות בתחילית המנורמלת → מספר התווים במחרוזת המקורית (גרש/גרשיים לא נספרים)
function cutOffset(word, letters){
  let c = 0, i = 0;
  while (i < word.length && c < letters){ if (/[א-ת]/.test(word[i])) c++; i++; }
  return i;
}

(function(){
  if (typeof wireEntryDetail !== 'function') return;
  const orig = wireEntryDetail;
  window.wireEntryDetail = wireEntryDetail = function(container, entry){
    const r = orig.apply(this, arguments);
    try {
      const catId = (typeof currentGuideCat !== 'undefined' && currentGuideCat && !currentGuideCat.virtual) ? currentGuideCat.id : null;
      linkifyEntryNames(container, entry, catId);
    } catch(_){}
    return r;
  };
})();
