#!/usr/bin/env node
// 6.18.0 — דיווחי משתמשים 04–06/12/2026 (#613–#637). ריצה משורש הריפו: node _עבודה/scripts/reports-6180.js
'use strict';
const fs = require('fs');
const io = require('./data-io.js');
const { DataFile } = require('./datafix-611.js');
const I = n => `[#${n}](https://github.com/Hadabadra/madaei-hatanach/issues/${n})`;
const log = [];

// ================= אישים =================
const PF = 'guides/people/data/people-data.js';
const po = io.load(PF); const P = po.data;
const byId = id => P.find(e => e.id === id);
const byName = n => P.find(e => e.name === n);
const verseBank = new Map();
P.forEach(e => (e.verses || []).forEach(v => { if (v && v.ref && v.text && !verseBank.has(v.ref)) verseBank.set(v.ref, v); }));
const V = ref => verseBank.get(ref) || { ref, text: '' };
const addVerses = (e, list) => { const have = new Set((e.verses || []).map(v => v.ref)); list.forEach(v => { if (!have.has(v.ref)) { e.verses.push(v); have.add(v.ref); } }); };
const addMid = (e, list) => { e.midrash = e.midrash || []; const have = new Set(e.midrash.map(m => m.ref)); list.forEach(m => { if (!have.has(m.ref)) { e.midrash.push(m); have.add(m.ref); } }); };
let nextId = Math.max(...P.map(e => e.id).filter(x => /^p\d+$/.test(x)).map(x => +x.slice(1))) + 1;
const newId = () => 'p' + String(nextId++).padStart(4, '0');

// #618 + #635 — אברם הוא אברהם: איחוד הכרטיסים
{
  const avraham = byId('p0093'), avram = byId('p1228');
  if (avram) {
    addVerses(avraham, avram.verses || []);
    addMid(avraham, avram.midrash || []);
    P.splice(P.indexOf(avram), 1);
    P.forEach(e => { if (e.relIds) { const s = JSON.stringify(e.relIds); if (s.includes('"p1228"')) e.relIds = JSON.parse(s.replace(/"p1228"/g, '"p0093"')); } });
    log.push('אברם אוחד לאברהם');
  }
  avraham.mother = 'אמתלאי בת כרנבו';
  avraham.birthPlace = 'אור כשדים (ולפי רבנו בחיי על בראשית ו, ט — כותא)';
  if (!/בבא בתרא צא/.test(avraham.note)) avraham.note += `; שם אמו — אמתלאי בת כרנבו (בבא בתרא צא ע״א). הכרטיס ״אברם״ אוחד לכאן — זה שמו לפני ששונה ${I(618)}.`;
}

// #628 — יהודה בן יעקב; #629/#630 — בת שוע אשת יהודה; תמר כלת יהודה
{
  const yehuda = byId('p0658');
  const batShuaId = newId(), tamarId = newId();
  const sons = byId('p0171').children; // ילדי יעקב
  const sonIds = byId('p0171').relIds && byId('p0171').relIds.children;
  P.push({ id: batShuaId, era: 'אבותינו ואמותינו', name: 'בת שוע (אשת יהודה)', cat: 'sefer-bereshit', aliases: [], gender: 'נ',
    father: 'שוע (איש כנעני)', mother: '', spouses: ['יהודה'], children: ['ער בן יהודה', 'אונן', 'שלה'], siblings: [],
    roles: ['אשתו הראשונה של יהודה'], tribe: '', birthPlace: '', dwelling: '', deathPlace: '', burialPlace: '', age: '',
    note: `בת איש כנעני ששמו שוע (בראשית לח, ב). אינה בת שבע אשת דוד, שנקראת בדברי הימים ״בת שוע בת עמיאל״. נוסף בעקבות הצעת משתמש ${I(629)}.`,
    verses: [V('בראשית לח, ב'), V('בראשית לח, יב')], midrash: [], academic: [], expanded: false,
    relIds: { spouses: ['p0658'], children: ['p0514', 'p1217', 'p1335'] } });
  P.push({ id: tamarId, era: 'אבותינו ואמותינו', name: 'תמר (כלת יהודה)', cat: 'sefer-bereshit', aliases: [], gender: 'נ',
    father: '', mother: '', spouses: ['ער בן יהודה', 'יהודה'], children: ['פרץ', 'זרח בן יהודה'], siblings: [],
    roles: ['כלת יהודה, אם פרץ וזרח'], tribe: '', birthPlace: '', dwelling: '', deathPlace: '', burialPlace: '', age: '',
    note: `אשת ער בן יהודה, ואחר כך ילדה ליהודה את פרץ וזרח (בראשית לח). נוסף בעקבות הצעת משתמש ${I(628)}.`,
    verses: [V('בראשית לח, יא'), V('בראשית לח, כו')], midrash: [], academic: [], expanded: false,
    relIds: { spouses: ['p0514', 'p0658'], children: ['p0366', 'p1752'] } });
  const tamarD = byId('p0229d');
  if (tamarD) { tamarD.disambig = [...new Set([...(tamarD.disambig || []), tamarId])]; tamarD.note = tamarD.note.replace('האישים עצמם: תמר בת דוד.', 'האישים עצמם: תמר בת דוד · תמר (כלת יהודה).'); }
  // יהודה: לא ערך הבחנה — בן יעקב ולאה
  yehuda.roles = ['ראש שבט יהודה'];
  yehuda.note = `רביעי לבני יעקב ולאה, אבי שבט יהודה. ירד למצרים עם יעקב ומת שם. השדות הושלמו לפי הצעת משתמש ${I(628)}. אישים אחרים בשם זה: יהודה בן יואש · יהודה בן יהואש.`;
  yehuda.spouses = ['בת שוע (אשת יהודה)', 'תמר (כלת יהודה)'];
  yehuda.relIds.spouses = [batShuaId, tamarId];
  yehuda.deathPlace = 'מצרים';
  yehuda.tribe = 'יהודה (ראש השבט)';
  for (const [i, sid] of (sonIds || []).entries()) { const s = byId(sid); if (!s) continue;
    const sib = sons.filter((_, j) => j !== i); const sibIds = sonIds.filter((_, j) => j !== i);
    s.siblings = sib; s.relIds = Object.assign(s.relIds || {}, { siblings: sibIds }); }
  for (const [cid, mid, mname] of [['p0514', batShuaId, 'בת שוע (אשת יהודה)'], ['p1217', batShuaId, 'בת שוע (אשת יהודה)'], ['p1335', batShuaId, 'בת שוע (אשת יהודה)'], ['p0366', tamarId, 'תמר (כלת יהודה)'], ['p1752', tamarId, 'תמר (כלת יהודה)']]) {
    const c = byId(cid); if (!c) continue; c.mother = mname; c.relIds = Object.assign(c.relIds || {}, { mother: mid });
    if (cid === 'p0514') { c.spouses = ['תמר (כלת יהודה)']; c.relIds.spouses = [tamarId]; }
  }
  log.push('יהודה, בת שוע, תמר, אחי יהודה');
}

// #631/#632 — נעמן שר צבא ארם: כרטיס נפרד
{
  const b = byId('p0842'); const d = byId('p0842d');
  const kings = b.verses.filter(v => /^מלכים ב/.test(v.ref));
  b.verses = b.verses.filter(v => !/^מלכים ב/.test(v.ref));
  b.note = 'בן בנימן (בראשית מו, כא), ובמדבר כו, מ — בן בלע. נעמן שר צבא ארם הוא אדם אחר.';
  const nid = newId();
  P.push({ id: nid, era: 'תקופת המלכים ובית ראשון', name: 'נעמן (שר צבא ארם)', cat: 'melachim', aliases: [], gender: 'ז', father: '', mother: '',
    spouses: [], children: [], siblings: [], roles: ['שר צבא מלך ארם'], tribe: '', birthPlace: '', dwelling: 'ארם', deathPlace: '', burialPlace: '', age: '',
    note: `שר צבא מלך ארם שנרפא מצרעתו על ידי אלישע (מלכים ב ה). נוסף בעקבות הצעת משתמש ${I(631)} ${I(632)}.`,
    verses: kings, midrash: [], academic: [], expanded: false });
  d.disambig = [...new Set([...(d.disambig || []), nid])];
  d.note = `שם משותף ל-3 אישים שונים בתנ״ך ([#545](https://github.com/Hadabadra/madaei-hatanach/issues/545)). האישים עצמם: נעמן בן בנימן · נעמן (דה״י א ח) · נעמן (שר צבא ארם).`;
  const cats = new Set(P.map(e => e.cat)); if (!cats.has('melachim')) P[P.length - 1].cat = b.cat === 'sefer-bereshit' ? [...cats].find(c => /melach|kings/.test(c)) || 'sefer-bereshit' : b.cat;
  const eras = new Set(P.map(e => e.era)); if (!eras.has('תקופת המלכים ובית ראשון')) P[P.length - 1].era = [...eras].find(x => /אליהו|אלישע|מלכים/.test(x || '')) || '';
  log.push('נעמן שר צבא ארם: ' + P[P.length - 1].cat + ' / ' + P[P.length - 1].era);
}

// #633 יפת — מקורות; #634 שם — מלכי צדק
{
  const yefet = byId('p0027');
  addMid(yefet, [
    { ref: 'חזקוני על בראשית ט, כז', text: 'יפת ירחיב, על משקל ״ומלכים ירד״ (ישעיה מא,ב), ולא הוזכר השם הנכבד רק על שם הצדיק בשביל כבודו.' },
    { ref: 'אבן עזרא על בראשית ט, כז', text: 'ופי\' יפת מן יפה, ולא פי\' יפה רק הוא כמו "ירחיב" (דבר\' יב כ) ובלשון ארמית כמוהו.' }]);
  addVerses(yefet, [V('בראשית י, א'), V('בראשית י, כא'), V('בראשית ט, כג'), V('דברי הימים א א, ה')].filter(v => v.text));
  const shem = byId('p0025');
  if (!/מלכי צדק/.test(shem.note)) shem.note += `; לדעת חז״ל (נדרים לב ע״ב, והובא ברש״י על בראשית יד, יח) הוא מלכי צדק מלך שלם — ר' הכרטיס ״מלכי-צדק״ ${I(634)}.`;
}

// #636 מנוח — אשתו צללפונית; מקורות שאינם עליו הוסרו
{
  const m = byId('p1471');
  m.spouses = ['צללפונית'];
  m.midrash = (m.midrash || []).filter(x => !/בראשית ח, ט/.test(x.ref));
  m.note = `מנוח אבי שמשון, משבט דן. שם אשתו — צללפונית (בבא בתרא צא ע״א) ${I(636)}.`;
}

io.save(PF, po);
log.push('אישים נשמרו: ' + P.length);

// ================= מקומות =================
{
  const d = new DataFile('guides/places/data/places.js');
  d.edit('תמנה', o => {
    const have = new Set(o.verses.map(v => v.ref));
    for (const v of [V('בראשית לח, יב'), { ref: 'בראשית לח, יג', text: 'וַיֻּגַּ֥ד לְתָמָ֖ר לֵאמֹ֑ר הִנֵּ֥ה חָמִ֛יךְ עֹלֶ֥ה תִמְנָ֖תָה לָגֹ֥ז צֹאנֽוֹ׃' }]) if (!have.has(v.ref)) o.verses.push(v);
  });
  d.addAfter('תמנה', { name: 'כזיב', tribes: ['יהודה'], tribeRefs: 'יהודה: בראשית לח, ה', cat: 'villages', aliases: [],
    methods: [{ label: 'לפי הפשט', confidence: 'לא אומת', explanation: `המקום שבו ילדה בת שוע אשת יהודה את שלה (בראשית לח, ה). יש מזהים אותו עם אכזיב שבנחלת יהודה (יהושע טו, מד) — לא אומת. נוסף בעקבות הצעת משתמש ${I(627)}.` }],
    verses: [{ ref: 'בראשית לח, ה', text: 'וַתֹּ֤סֶף עוֹד֙ וַתֵּ֣לֶד בֵּ֔ן וַתִּקְרָ֥א אֶת־שְׁמ֖וֹ שֵׁלָ֑ה וְהָיָ֥ה בִכְזִ֖יב בְּלִדְתָּ֥הּ אֹתֽוֹ׃' }], midrash: [], academic: [] });
  d.edit('שכם', o => { o.methods[0].modern = 'העיר שכם שבשומרון, בין הר גריזים להר עיבל (בפי הערבים: נאבלוס).'; o.note = ((o.note || '') + ` התיאור הוחלף בתיאור לפי המקורות ${I(613)}.`).trim(); });
  log.push('מקומות: ' + d.save());
}

// ================= בע״ח =================
{
  const d = new DataFile('guides/animal/data/animal-data.js');
  d.edit('שור', o => { o.methods[0].explanation = o.methods[0].explanation.replace("והיחידה מביניהן הכשרה גם כקרבן 'אשה לה׳'.", `וכמו הכבש והעז כשר לקרבן ${I(621)}.`); });
  d.edit('חתול', o => { o.aliases = [...new Set([...(o.aliases || []), 'שונרא'])]; o.midrash.push({ source: 'בבלי, שבת עה ע"ב', note: `שונרא — חתול בלשון ארמית. לפי הצעת משתמש ${I(622)}.`, link: '' }); });
  log.push('בע״ח: ' + d.save());
}

// ================= צומח =================
{
  const d = new DataFile('guides/flora/data/flora-data.js');
  const BEITZA = { source: 'ביצה לד ע"א', note: '"ואין גוזזין את הירק בתספורת שלו. אבל מתקנין את הקונדס ואת העכביות, ומסיקין ואופין בפורני, ומחמין חמין באנטיכי."', link: '' };
  const add = (o, list) => { const have = new Set((o.midrash || []).map(m => m.source)); o.midrash = o.midrash || []; list.forEach(m => { if (!have.has(m.source)) o.midrash.push(m); }); };
  d.edit('עכביות', o => add(o, [{ source: 'ברטנורא על משנה עוקצים ג, ב', note: 'עכביות. עשב מלא קוצים. והוא דרדר בלשון מקרא. ובלע״ז קרדו״ש.', link: '' }, BEITZA]));
  d.edit('קונדס', o => add(o, [{ source: 'משנה, עוקצים א, ו', note: '"עֹקֶץ קוּנְרָס טֶפַח"', link: '' }, BEITZA]));
  log.push('צומח: ' + d.save());
}

// ================= דומם =================
{
  const d = new DataFile('guides/domem/data/domem-data.js');
  const BEITZA = { ref: 'ביצה לד ע"א', text: 'ואין גוזזין את הירק בתספורת שלו. אבל מתקנין את הקונדס ואת העכביות, ומסיקין ואופין בפורני, ומחמין חמין באנטיכי, ואין אופין בפורני חדשה שמא תפחת.' };
  const mk = (name, cat, explanation, identification, makorot, n) => ({ name, cat, img: null, aliases: [], tribe: null, explanation, identification,
    note: `נוסף בעקבות הצעת משתמש ${I(n)}. הזיהוי לא אומת — הצעות עריכה יתקבלו בברכה.`, gallery: [], makorot });
  const anchor = d.get('מחבת') ? 'מחבת' : 'מחט';
  d.addAfter(anchor, mk('פורני', 'cooking', 'תנור אפייה, שאופים בו פת. בגמרא: ״ומסיקין ואופין בפורני... ואין אופין בפורני חדשה שמא תפחת״.', 'תנור גדול לאפייה — לפי הקשר הגמרא (לא אומת).', [BEITZA], 615));
  d.addAfter('פורני', mk('אנטיכי', 'cooking', 'כלי לחימום מים. בגמרא: ״ומחמין חמין באנטיכי״.', 'כלי מתכת לחימום מים — לפי הקשר הגמרא (לא אומת).', [BEITZA], 616));
  d.addAfter('אנטיכי', mk('מפוח', 'tools', 'כלי לנשיפת אוויר על האש כדי ללבות אותה.', 'מפוח — כמשמעו היום. המקור שצורף בהצעה (ביצה לד ע״א) עוסק בפורני ובאנטיכי; מקור למפוח עצמו לא צורף — לא אומת.', [BEITZA], 617));
  d.addAfter('אנטיכי', mk('מלגז', 'tools', 'כלי עבודה של ברזל בעל שלוש שיניים, שמהפכים בו קש בגורן.', 'קלשון (לעז: פורק״א) — לפי רש״י.', [{ ref: 'רש"י על שבת, דף קכב:', text: 'מלגז - כמין עתר שקורין פורק"א של ברזל ולו ג\' שיניים ומהפכין בו קש בגורן.' }], 623));
  d.edit('כישור', o => { if (!o.makorot.some(m => /שבת.*קכב/.test(m.ref))) o.makorot.push({ ref: 'רש"י על שבת, דף קכב:', text: 'כוש - פלך פושי"ל.' }); o.note = (o.note || '') + ` (מקור נוסף לפי הצעת משתמש ${I(624)})`; });
  d.edit('מחט', o => { if (!o.makorot.some(m => /סקאים/.test(m.text))) o.makorot.push({ ref: 'רש"י על שבת, עה ע"ב', text: `מחט של יד - מחט קטן שתופר בו בגדים; ושל סקאים - מחט גדולה שתופרים בה שקים. (לפי הצעת משתמש ${I(625)})` }); });
  log.push('דומם: ' + d.save());
}

// ================= ״היכן נזכר״: כוש (#620), אברם (#618) =================
{
  const f = 'guides/_mentions/mentions-data.js';
  const t = fs.readFileSync(f, 'utf8');
  const a = t.indexOf('{'), b = t.lastIndexOf('}') + 1;
  const D = JSON.parse(t.slice(a, b));
  const pid = D.ents.findIndex(e => e[0] === 'people' && e[1] === 'כוש');
  const did = D.ents.findIndex(e => e[0] === 'domem' && e[1] === 'כוש');
  if (did >= 0) D.ents[did][1] = 'כישור';
  const SPINDLE = /^(משנה (כלים|אהלות|פרה|שבת)|בבלי שבת|ירושלמי שבת)$/;
  let moved = 0;
  for (const [book, v] of Object.entries(D.books)) {
    if (SPINDLE.test(book)) { if (v.e[pid]) { delete v.e[pid]; moved++; } }
    else if (v.e[did]) { delete v.e[did]; moved++; }
  }
  const avram = D.ents.findIndex(e => e[0] === 'people' && e[1] === 'אברם');
  const avraham = D.ents.findIndex(e => e[0] === 'people' && e[1] === 'אברהם');
  if (avram >= 0 && avraham >= 0) {
    for (const v of Object.values(D.books)) if (v.e[avram]) { v.e[avraham] = [...new Set([...(v.e[avraham] || []), ...v.e[avram]])].sort((x, y) => x - y); delete v.e[avram]; }
    D.f['אברם'] = avraham;
  }
  fs.writeFileSync(f, t.slice(0, a) + JSON.stringify(D) + t.slice(b));
  log.push('היכן נזכר: כוש — ' + moved + ' שיוכים תוקנו');
}

// ================= זיהוי: ״בחול״ (#637) =================
{
  const f = 'guides/_shared/identify-lexicon.js';
  let t = fs.readFileSync(f, 'utf8');
  if (!/'חול'\s*,?\s*\n\s*\],\s*\n\s*\/\/ שם פרטי שהוא גם מילה רגילה \*\*בניקוד אחר/.test(t))
    t = t.replace("'נער', 'עם', 'רע', 'טוב', 'חן', 'אור', 'קול', 'שמש', 'אש', 'מים', 'יום', 'לחם',", "'נער', 'עם', 'רע', 'טוב', 'חן', 'אור', 'קול', 'שמש', 'אש', 'מים', 'יום', 'לחם',\n    'חול', // #637: ״בין בחול בין ביום טוב״ — לא חול בן ארם");
  fs.writeFileSync(f, t);
  log.push('לקסיקון: חול');
}
console.log(log.join('\n'));
