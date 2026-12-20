// דיווחי משתמשים 20/12/2026 — תיקוני נתונים (חוזר בלי כפילויות: הרצה שנייה אינה משנה דבר).
//   node tools/fixes/reports-2012.js
// #1093 נבוכדנצר — ארבעה כרטיסים לאדם אחד · #1091 ״ויהי״ ועוד 54 ״חכמים״ שאינם אלא המשך לשון של ערך קודם בסדר הדורות
// #1089 רבי אביתר — חברו ר׳ יונתן האמורא · #1095 רהב · #1096 צפרדע · #1097 ועשו לי מקדש · #1086 שמש, ירח, כוכבי הלכת
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '../..');
process.chdir(root);
const io = require(path.resolve(root, '_עבודה/scripts/data-io.js'));
const log = [];

// עריכת אובייקט JSON אחד בתוך קובץ, במקומו (לקבצים בסגנון מעורב שאין להם טעינה/שמירה כוללת)
function objRange(t, marker, from){
  const k = t.indexOf(marker, from || 0); if (k < 0) return null;
  let d = 0, i = k, inS = false;
  for (; i < t.length; i++){ const c = t[i];
    if (inS){ if (c === '\\') i++; else if (c === '"') inS = false; continue; }
    if (c === '"') inS = true; else if (c === '{') d++; else if (c === '}'){ d--; if (!d){ i++; break; } } }
  return [k, i];
}
// סגנון json.dumps של פייתון (", " ו-": ") — כמו בקבצים שנבנו ב-tools/tractate-guides
function pyDump(v){
  if (Array.isArray(v)) return '[' + v.map(pyDump).join(', ') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).map(k => JSON.stringify(k) + ': ' + pyDump(v[k])).join(', ') + '}';
  return JSON.stringify(v);
}
function editObj(file, name, fn, py){
  let t = fs.readFileSync(file, 'utf8');
  const marker = py ? '{"masechet": "שמות", "name": ' + JSON.stringify(name) : '{"name":' + JSON.stringify(name);
  const r = objRange(t, marker); if (!r) throw new Error('not found: ' + name + ' in ' + file);
  const o = JSON.parse(t.slice(r[0], r[1]));
  const before = JSON.stringify(o);
  fn(o);
  if (JSON.stringify(o) === before) return false;
  t = t.slice(0, r[0]) + (py ? pyDump(o) : JSON.stringify(o)) + t.slice(r[1]);
  fs.writeFileSync(file, t);
  return true;
}

// ---------------------------------------------------------------- #1093 נבוכדנצר
{ const P = 'guides/people/data/people-data.js', a = io.load(P);
  const main = a.data.find(e => e.id === 'p1373');
  const dups = ['p0453', 'p0336', 'p0660'].map(id => a.data.find(e => e.id === id)).filter(Boolean);
  if (main && dups.length){
    const seen = new Set((main.verses || []).map(v => v.ref));
    dups.forEach(d => (d.verses || []).forEach(v => { if (!seen.has(v.ref)){ seen.add(v.ref); main.verses.push(v); } }));
    // סדר הפסוקים לפי סדר הספרים: מלכים, ירמיהו, יחזקאל, ואחריהם הקיימים (אסתר, עזרא, נחמיה, דניאל)
    const ORDER = ['מלכים', 'ירמיהו', 'יחזקאל', 'אסתר', 'עזרא', 'נחמיה', 'דניאל', 'דברי הימים'];
    const rank = r => { const i = ORDER.findIndex(b => String(r).startsWith(b)); return i < 0 ? 99 : i; };
    main.verses = main.verses.map((v, i) => [v, i]).sort((x, y) => rank(x[0].ref) - rank(y[0].ref) || x[1] - y[1]).map(x => x[0]);
    main.aliases = Array.from(new Set((main.aliases || []).concat(['נבוכדנאצר', 'נבכדנאצר', 'נבוכדראצר'])));
    main.era = 'חורבן בית ראשון';
    main.cat = 'melachim';
    main.note = 'מלך בבל. שמו נכתב בתנ״ך בכמה כתיבים: נבוכדנאצר ונבכדנאצר (מלכים, ירמיהו), נבוכדראצר (ירמיהו, יחזקאל), נבוכדנצר ונבכדנצר (עזרא, נחמיה, אסתר, דניאל) — כולם אדם אחד, והכרטיסים אוחדו (#1093).';
    main.umotNote = 'נבוכדנצר מלך בבל (נבוכדנאצר, נבוכדראצר): כבש את יהודה, החריב את ירושלים ואת בית המקדש הראשון והגלה את העם (מלכים ב כד–כה; ירמיהו; יחזקאל); חלומותיו ופרשת צלם הזהב — בספר דניאל.';
    a.data = a.data.filter(e => !dups.includes(e));
    io.save(P, a); log.push('#1093 people');
  }
  // אינדקס ״היכן נזכר״: המופעים של שלושת הכתיבים — לכרטיס המאוחד, והצורות מקשרות אליו
  const M = 'guides/_mentions/mentions-data.js'; let t = fs.readFileSync(M, 'utf8');
  const s = t.indexOf('{'), e = t.lastIndexOf('}') + 1; const j = JSON.parse(t.slice(s, e));
  const to = j.ents.findIndex(x => x[0] === 'people' && x[1] === 'נבוכדנצר');
  const from = j.ents.map((x, i) => (x[0] === 'people' && ['נבוכדנאצר', 'נבכדנאצר', 'נבוכדראצר'].includes(x[1])) ? i : -1).filter(i => i >= 0);
  let ch = 0;
  if (to >= 0 && from.length){
    Object.values(j.books).forEach(b => {
      from.forEach(f => { const us = b.e[f]; if (!us) return;
        b.e[to] = Array.from(new Set((b.e[to] || []).concat(us))).sort((x, y) => x - y); delete b.e[f]; ch++; });
    });
    Object.keys(j.f).forEach(k => { if (from.includes(j.f[k])){ j.f[k] = to; ch++; } });
    from.forEach(f => { if (j.ents[f][1] !== 'נבוכדנצר'){ j.ents[f] = ['people', 'נבוכדנצר']; ch++; } });
    if (ch){ fs.writeFileSync(M, t.slice(0, s) + JSON.stringify(j) + t.slice(e)); log.push('#1093 mentions'); }
  }
}

// ---------------------------------------------------------------- #1091 ״חכמים״ שאינם חכמים (סדר הדורות)
// בספר ״סדר הדורות״ (חלק סדר תנאים ואמוראים) גם פסקאות-המשך פותחות במילה מודגשת (״ויהי״, ״והנה״, ״כתב היוחסין״…).
// הייבוא (tools/seder-hadorot/sages.js, #1012) הפך כל אחת מהן לכרטיס ״חכם״. כאן: הכרטיס נמחק, והלשון שלו
// עוברת — כ״המשך״ — לכרטיס של הערך שלפניו בספר, שאליו היא שייכת.
const SD_NOT_NAMES = ['כתב', 'כתב היוחסין', 'היוחסין', 'וכתב', 'יען', 'ויען', 'ובתענית', 'ומקושיות', 'באשר', 'ודע', 'דע',
  'בעירובין', 'בקדושין', 'בגיטין', 'והנה', 'הנה', 'ונראה', 'ויש', 'אבל', 'אלא', 'ובתורת', 'ואסדר', 'א"ר', "בתוס'", 'ומצאתי',
  'והיה', 'ויהי', 'ועפ"ז', 'עיין', 'בשם', 'במדרש', 'אלו', 'בש"ר', 'אמר', 'ובערוך', 'והוא', 'הנזכרים'];
{ const P = 'guides/amoraim/data/amoraim-data.js', a = io.load(P);
  const isBad = e => e.src === 'סדר הדורות' && e.sdIndex != null && !/^sd-/.test(e.cat) && SD_NOT_NAMES.includes(e.name);
  const bad = a.data.filter(isBad);
  if (bad.length){
    const good = a.data.filter(e => e.sdIndex != null && !/^sd-/.test(e.cat) && !isBad(e)).sort((x, y) => x.sdIndex - y.sdIndex);
    let moved = 0;
    bad.sort((x, y) => x.sdIndex - y.sdIndex).forEach(b => {
      let prev = null; for (const g of good){ if (g.sdIndex < b.sdIndex) prev = g; else break; }
      const txt = ((b.midrash || [])[0] || {}).text;
      if (!prev || !txt) return;
      prev.midrash = prev.midrash || [];
      const ref = 'סדר הדורות, סדר תנאים ואמוראים — ' + (prev.sdTitle || prev.name) + ' (המשך)';
      if (!prev.midrash.some(m => m.ref === ref && m.text === txt)){ prev.midrash.push({ ref, text: txt }); moved++; }
    });
    a.data = a.data.filter(e => !isBad(e));
    io.save(P, a); log.push('#1091 removed ' + bad.length + ', text moved ' + moved);
  }
}

// ---------------------------------------------------------------- #1089 רבי אביתר
{ const P = 'guides/amoraim/data/amoraim-data.js', a = io.load(P);
  const e = a.data.find(x => x.name === 'רבי אביתר');
  if (e && !e.xlinkPrefer){
    // הקישור ״רבי יונתן״ בכרטיס הזה — לאמורא ר׳ יונתן (דור ראשון בא״י), לא לתנא רבי יונתן (תלמיד ר׳ ישמעאל): רבי אביתר
    // הוא אמורא ארץ ישראלי, ושניהם נחלקו לפני אליהו (גיטין ו ע״ב). shell/xlinks.js קורא את השדה הזה.
    e.xlinkPrefer = { 'רבי יונתן': ['amoraim', "ר' יונתן"] };
    e.dor = 'דור שני (אמוראי ארץ ישראל)';
    e.ctx = 'אמורא ארץ ישראלי בדור השני (תולדות תנאים ואמוראים להיימאן; ויקישיבה). חברו ״רבי יונתן״ שבגיטין ו ע״ב הוא האמורא ר׳ יונתן, בן דורו — לא התנא. (#1089)';
    io.save(P, a); log.push('#1089');
  }
}

// ---------------------------------------------------------------- #1095 רהב · #1096 צפרדע
{ const P = 'guides/animal/data/animal-data.js';
  if (editObj(P, 'רהב', o => {
    const m = o.methods[0];
    m.label = 'רהב — שרו של ים; כינוי למצרים';
    m.explanation = 'בפסוקי הבריאה והתהילה (איוב כו, יב; תהלים פט, יא) — לפי חז״ל זה שמו של שרו של ים (בבא בתרא עד ע״ב). באחדים מהפסוקים — כינוי למצרים (ישעיהו ל, ז; תהלים פז, ד). במדרש תהלים (מזמור ח) מבואר שהוא כינוי למלכות, וממילא נאמר גם על מצרים וגם על שרו של ים (לפי הצעת משתמש, #1095 — לא אומת).';
    o.midrash = (o.midrash || []).filter(x => !/יומא פז/.test(x.source || ''));   // ״ורהב רעיך״ (משלי ו, ג) — לשון אחרת, לא קשור
  })) log.push('#1095');
  if (editObj(P, 'צפרדע', o => {
    if ((o.midrash || []).some(x => /רמב״ן/.test(x.source || ''))) return;
    o.midrash.push(
      { source: 'אבן עזרא על שמות ז, כז', note: 'מביא שתי דעות: שהצפרדע הוא דג גדול שביאור מצרים, הנקרא בערבית ״אלתמסאח״ (התנין), ושהוא הצפרדע המקרקר — והאחרונה נכונה בעיניו.', link: '' },
      { source: 'רמב״ן על שמות י, יד', note: 'מביא בשם רבינו חננאל שהצפרדע הוא התנין שביאור; ולכן, לפי ״רק ביאור תשארנה״ (שמות ח, ה), נשאר התנין ביאור עד היום.', link: '' },
      { source: 'העמק דבר (נצי״ב) על שמות ח', note: 'שני המינים — הצפרדע והתנין — בכלל ״צפרדע״, ושניהם היו במכה (לפי הצעת משתמש, #1096 — לא אומת מול הנוסח).', link: '' });
    o.methods[0].explanation += ' כך לפי רוב הראשונים; ויש שפירשו שהוא התנין (ר׳ חננאל, הובא ברמב״ן) — ר׳ במקורות למטה.';
  })) log.push('#1096');
}

// ---------------------------------------------------------------- #1097 ועשו לי מקדש
{ const P = 'guides/mishkan/data/mishkan-data.js';
  if (editObj(P, 'ועשו לי מקדש', o => {
    o.explanation = 'הציווי על המשכן: ״ועשו לי מקדש ושכנתי בתוכם״ — נצטוו ישראל לבנות את המשכן ואת כל כליו, ככל התבנית שהראה ה׳ למשה בהר.';
    if (!o.makorot.some(m => m.ref === 'שמות, כה ט')) o.makorot.push({ ref: 'שמות, כה ט', text: 'ככל אשר אני מראה אותך את תבנית המשכן ואת תבנית כל כליו וכן תעשו' });
  }, true)) log.push('#1097');
}

// ---------------------------------------------------------------- #1086 שמש, ירח, שבעה כוכבי לכת
{ const P = 'guides/domem/data/domem-data.js';
  const SUN_ID = 'השמש היא כוכב — הקרוב ביותר אלינו מכל הכוכבים. מדעית: כוכב מסוג ״ננס צהוב״. קוטרה כ-1.39 מיליון ק״מ, כ-109 פעמים קוטר הארץ, ונפחה גדול מנפח הארץ פי כ-1.3 מיליון; מסתה כ-333,000 פעמים מסת הארץ — כ-99.8% מכל המסה שבמערכת השמש. הרכבה: בעיקר מימן (כשלושה רבעים ממסתה) והליום (כרבע), ומעט יסודות כבדים יותר. מקור אורה וחומה — היתוך גרעיני של מימן להליום בליבתה, שחומה כ-15 מיליון מעלות; חום פניה הנראים כ-5,500 מעלות צלזיוס. מרחקה הממוצע מן הארץ כ-149.6 מיליון ק״מ, ואורה מגיע אלינו בכ-8 דקות ו-20 שניות. היא סובבת על צירה פעם בכ-25 יום (באמצעה), ונמצאת באחת מזרועות הגלקסיה ״שביל החלב״, כ-26,000 שנות אור ממרכזה. הרמב״ם (הלכות יסודי התורה ג, ח) כתב, לפי חכמי התכונה שבימיו, שגוף השמש גדול מגוף הארץ כמאה ושבעים פעמים; במדידות של ימינו — גדול הרבה יותר.';
  const MOON_ID = 'זיהוי ישיר וודאי: הירח. שם נרדף נוסף בתנ״ך הוא ״לבנה״ (מלשון לובן) — למשל בשיר השירים ו, י: ״יפה כלבנה״. מדעית: הירח הוא הלוויין הטבעי היחיד של כדור הארץ. קוטרו כ-3,474 ק״מ — כרבע מקוטר הארץ — ומרחקו הממוצע מן הארץ כ-384,400 ק״מ. אין לו אור משלו: הוא מחזיר את אור השמש, ומופעיו (מולד, חצי, מלא) תלויים במקומו בין השמש לארץ. מחזור המופעים — ״חודש הלבנה״ — כ-29.53 יום; ולפי חשבון חז״ל: כ״ט יום, י״ב שעות ותשצ״ג חלקים (ראש השנה כה ע״א; רמב״ם הלכות קידוש החודש ו, ג). הוא סובב על צירו באותו זמן שבו הוא מקיף את הארץ, ולכן תמיד אותו צד שלו פונה אלינו; משיכתו גורמת לגאות ולשפל בים. הרמב״ם (הלכות יסודי התורה ג, ח) כתב שהארץ גדולה מגוף הירח כארבעים פעמים — ובמדידות של ימינו נפחה גדול משלו פי כחמישים.';
  if (editObj(P, 'שמש', o => {
    o.explanation = '״המאור הגדול״ שנברא ביום הרביעי לממשלת היום (בראשית א, טז). נעצר בגבעון בתפילת יהושע (יהושע י, יב–יג), ובו נמשלה הגאולה: ״שמש צדקה״ (מלאכי ג, כ). אחת לעשרים ושמונה שנה, כשהשמש חוזרת למקומה בשעת בריאתה, מברכים ״ברכת החמה״ (ברכות נט ע״ב). בלשון חז״ל נקראת גם ״חמה״.';
    o.identification = SUN_ID;
    o.plugin = 'kidush';
  })) log.push('#1086 שמש');
  if (editObj(P, 'ירח', o => { o.identification = MOON_ID; o.plugin = 'kidush'; })) log.push('#1086 ירח');
  ['כימה', 'כסיל', 'עש / עיש', 'מזרות'].forEach(n => { if (editObj(P, n, o => { o.plugin = 'kidush'; })) log.push('#1086 ' + n); });
  let t = fs.readFileSync(P, 'utf8');
  const NEW = 'שבעה כוכבי לכת';
  if (t.indexOf('{"name":' + JSON.stringify(NEW)) < 0){
    const o = { name: NEW, cat: 'celestial', img: null, aliases: ['כוכבי לכת'], tribe: null,
      explanation: 'חז״ל מונים שבעה ״כוכבי לכת״ — שבתאי, צדק, מאדים, חמה, נוגה, כוכב ולבנה — שסדרם לפי שעות היום והלילה נזכר בסימן המקובל ״שצ״ם חנכ״ל״. במסכת שבת (קנו ע״א) מבואר טבעו של הנולד בשעת כל אחד מהם. הרמב״ם (הלכות יסודי התורה ג, א) מונה את גלגליהם לפי סדרם מן הארץ: לבנה, כוכב, נוגה, חמה, מאדים, צדק, שבתאי — ומעליהם גלגל הכוכבים הקבועים.',
      identification: 'שבתאי — Saturn; צדק — Jupiter; מאדים — Mars; נוגה — Venus; כוכב (״כוכב חמה״) — Mercury; ועמהם החמה (השמש) והלבנה (הירח), שבמונחי ימינו אינם כוכבי לכת: השמש היא כוכב, והירח — ירח של הארץ. חמשת כוכבי הלכת נראים בעין, וכמו הארץ מקיפים את השמש: כוכב חמה הקרוב שבהם לשמש (כ-58 מיליון ק״מ ממנה); נוגה — הבהיר שבהם, הנראה כ״כוכב השחר״ או ״כוכב הערב״; מאדים — האדמדם, שצבעו מתחמוצת הברזל שעל פניו; צדק — הגדול שבכוכבי הלכת, קוטרו כפי 11 מקוטר הארץ; שבתאי — הרחוק שבנראים בעין, ומוקף טבעות. אורנוס ונפטון התגלו רק בטלסקופ, ואינם נזכרים במקורות.',
      note: 'נוסף בעקבות [#1086](https://github.com/Hadabadra/madaei-hatanach/issues/1086).', gallery: [],
      makorot: [
        { ref: 'בבלי, שבת קנו ע"א', text: 'מובא שם טבעו של הנולד בשעת חמה, נוגה, כוכב, לבנה, שבתאי, צדק ומאדים (בלשוננו — לא ציטוט).' },
        { ref: 'רמב"ם, הלכות יסודי התורה ג, א', text: 'סדר הגלגלים מן הארץ: לבנה, כוכב, נוגה, חמה, מאדים, צדק, שבתאי, ומעליהם גלגל הכוכבים (בלשוננו — לא ציטוט).' }],
      plugin: 'kidush' };
    const after = '{"name":"הילל בן שחר"';
    const r = objRange(t, after);
    if (!r) throw new Error('anchor not found');
    t = t.slice(0, r[1]) + ',' + JSON.stringify(o) + t.slice(r[1]);
    fs.writeFileSync(P, t); log.push('#1086 ' + NEW);
  }
}

console.log('done:', log.join(' · ') || '(אין שינוי — כבר הורץ)');
