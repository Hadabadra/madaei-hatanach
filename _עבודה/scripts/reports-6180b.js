#!/usr/bin/env node
// 6.18.0 (ב) — נשות השבטים לפי ספר הישר ודיווחים #647–#666. ריצה משורש הריפו.
'use strict';
const io = require('./data-io.js');
const { DataFile } = require('./datafix-611.js');
const I = n => `[#${n}](https://github.com/Hadabadra/madaei-hatanach/issues/${n})`;
const PF = 'guides/people/data/people-data.js';
const po = io.load(PF); const P = po.data;
const byId = id => P.find(e => e.id === id);
const byName = n => P.find(e => e.name === n);
const bank = new Map(); P.forEach(e => (e.verses || []).forEach(v => { if (v && v.text && !bank.has(v.ref)) bank.set(v.ref, v); }));
const V = r => bank.get(r) || null;
let next = Math.max(...P.map(e => e.id).filter(x => /^p\d+$/.test(x)).map(x => +x.slice(1))) + 1;
const nid = () => 'p' + String(next++).padStart(4, '0');
const core = s => String(s || '').replace(/\s*\([^)]*\)\s*$/, '').replace(/\s+בן\s.*$/, '').replace(/[ו]/g, '').trim();
const YASHAR = 'ספר הישר, וישב';
const ERA = 'אבותינו ואמותינו';
const blank = { father: '', mother: '', spouses: [], children: [], siblings: [], roles: [], tribe: '', birthPlace: '', dwelling: '', deathPlace: '', burialPlace: '', age: '', verses: [], midrash: [], academic: [], expanded: false };
const log = [];

// ---- עלית בת שוע (#650): שם לפי ספר הישר; ״בת שוע״ נשאר כינוי
const alit = P.find(e => e.name === 'בת שוע (אשת יהודה)');
if (alit) {
  const old = alit.name;
  alit.name = 'עלית בת שוע'; alit.aliases = ['בת שוע', 'בת שועה', 'עלית']; alit.father = 'שוע';
  alit.midrash.push({ ref: YASHAR, text: 'וירא שם יהודה בת איש כנעני ושמה עלית בת שועה, ויקחה ויבוא אליה. ותלד עלית ליהודה ער ואונן ושלה, בנים שלושה.' });
  alit.note = `בת איש כנעני ששמו שוע (בראשית לח, ב); שמה עלית — לפי ספר הישר ${I(650)}. אינה בת שבע אשת דוד, שנקראת בדברי הימים ״בת שוע בת עמיאל״.`;
  P.forEach(e => ['mother', 'spouses'].forEach(k => { if (Array.isArray(e[k])) e[k] = e[k].map(x => x === old ? alit.name : x); else if (e[k] === old) e[k] = alit.name; }));
}
const tamar = byName('תמר (כלת יהודה)');
if (tamar) { tamar.father = 'עילם בן שם (לפי ספר הישר)'; tamar.midrash.push({ ref: YASHAR, text: 'וילך יהודה בית שם ויקח את תמר בת עילם בן שם לער בכורו לאישה.' }); }

// ---- נשות השבטים לפי ספר הישר (#649, #651, #656, #657, #658)
function wife(sonId, name, aliases, father, kids, quote, issues, extra) {
  const son = byId(sonId);
  let w = byName(name);
  if (!w) { w = Object.assign({}, JSON.parse(JSON.stringify(blank)), { id: nid(), era: ERA, name, cat: 'sefer-bereshit', aliases, gender: 'נ' }); P.push(w); }
  w.father = father; w.spouses = [son.name]; w.roles = ['אשת ' + son.name.replace(/ בן יעקב$/, '') + ' (לפי ספר הישר)'];
  const ch = son.children || [], rid = (son.relIds && son.relIds.children) || [];
  w.children = []; const wr = [];
  for (const k of kids) { const j = ch.findIndex(c => core(c) === core(k)); w.children.push(j >= 0 ? ch[j] : k); wr.push(j >= 0 ? rid[j] || null : null); }
  w.relIds = { spouses: [son.id], children: wr };
  w.midrash = [{ ref: YASHAR, text: quote }];
  w.note = `אשת ${son.name} לפי ספר הישר (מדרש); בתורה שמה אינו נזכר. ${issues.map(I).join(' ')}`.trim();
  if (extra) extra(w);
  son.spouses = [...new Set([...(son.spouses || []), w.name])];
  son.relIds = son.relIds || {}; const sp = son.relIds.spouses || [];
  const si = son.spouses.indexOf(w.name); while (sp.length < son.spouses.length) sp.push(null); sp[si] = w.id; son.relIds.spouses = sp;
  wr.forEach((cid, i) => { const c = byId(cid); if (c && !c.mother) { c.mother = w.name; c.relIds = Object.assign(c.relIds || {}, { mother: w.id }); } });
  return w;
}
wife('p0792', 'אליורם בת עזי', ['אליורם'], 'עזי הכנעני', ['חנוך', 'פלוא', 'חצרן', 'כרמי'],
  'וילך ראובן בן יעקב תמנתה ויקח את אליורם בת עזי הכנעני לו לאישה ויבוא אליה. ותהר ותלד אליורם אשת ראובן לו את חנוך ואת פלוא ואת חצרון ואת כרמי, בנים ארבעה.', [649, 658]);
wife('p0800', 'עדינה בת יובב', ['עדינה', 'עידנה'], 'יובב בן יקטן', ['גרשון', 'קהת', 'מררי'],
  'וליובב בן יקטן שתי בנות, שם הגדולה עדינה ושם הקטנה ארידה. ויקח לוי את עדינה ויששכר לקח את ארידה... ותלד עדינה ללוי גרשון קהת ומררי, בנים שלושה.', [656, 658]);
wife('p0722', 'ארידה בת יובב', ['ארידה'], 'יובב בן יקטן', ['תולע', 'פוה', 'יוב', 'שמרון'],
  'ויששכר לקח את ארידה... ואריזה ילדה לו ליששכר תולע ופוה ויוב ושמרון בנים ארבעה.', [657, 658]);
wife('p0763', 'אפללת בת חמורן', ['אפללת'], 'חמורן המואבי', ['חשים'],
  'ודן הלך ארץ מואב, ויקח את אפללת בת חמורן המואבי לאישה... ויזכור אלוקים את אפללת אשת דן אחרי כן, ותלד בן ותקרא את שמו חושים.', [658]);
wife('p0837', 'מרימית בת עמורם', ['מרימית'], 'עמורם בן עוץ בן נחור', ['יחצאל', 'גוני', 'יצר', 'שלם'],
  'וילכו גד ונפתלי חרנה, ויקחו משם את בנות אמורם בן עוץ בן נחור לנשים... ותלד מרימית לנפתלי יחצאל וגוני ויצר ושלם, בנים ארבעה.', [658]);
wife('p1358', 'עוצית בת עמורם', ['עוצית'], 'עמורם בן עוץ בן נחור', ['צפיון', 'חגי', 'שוני', 'אצבן', 'ערי', 'ארודי', 'אראלי'],
  'וגד לקח את עוצית ויביאום ארצה כנען בית אביהם... ועוצית ילדה לגד צפיון וחגי שוני ואצבון ערי וארודי ואראלי, בנים שבעה.', [658]);
wife('p1906', 'עדון בת אפלל', ['עדון'], 'אפלל בן הדר בן ישמעאל', [],
  'וילך אשר ויקח את עדון בת אפלל בן הדר בן ישמעאל לאישה, ויביאה ארצה כנען. ותמת עדון אשת אשר בימים ההם, אין לה ולד.', [658]);
wife('p1906', 'הדורה בת אבימאל', ['הדורה'], 'אבימאל בן עבר בן שם', ['ימנה', 'ישוה', 'ישוי', 'בריעה'],
  'וילך אשר אל עבר הנהר ויקח את הדורה בת אבימאל בן עבר בן שם לו לאישה... ותהר הדורה אשת אשר ותלד לו את ימנה וישוה וישוי ובריעה, בנים ארבעה.', [658],
  w => { w.children.push('סרח בת אשר'); w.relIds.children.push('p1955'); w.note += ' לפני כן הייתה אשת מלכיאל בן עילם בן שם, וילדה לו את סרח — שגדלה בבית יעקב.'; });
wife('p0929', 'מרושה בת מולר', ['מרושה'], 'מולר בן אבידע בן מדין', ['סרד', 'אלון', 'יחלאל'],
  'וזבולון הלך לו מדינה, ויקח את מרושה בת מולר בן אבידע בן מדין לאישה ויביאה ארצה כנען. ותלד מרושה לזבולון סרד ואילון ויחלאל, בנים שלושה.', [658]);
wife('p0505', 'מחליא בת ארם', ['מחליא'], 'ארם בן צובא בן תרח', ['בלע', 'בכר', 'אשבל', 'גרא', 'נעמן'],
  'וישלח יעקב אל ארם בן צובא בן תרח ויקח את מחליא בת ארם אל בנימין בנו... ותהר מחליא ותלד לבנימין בלע ובכר ואשבל גרא ונעמן, בנים חמישה.', [658]);
wife('p0505', 'ערבת בת זמרן', ['ערבת'], 'זמרן בן אברהם', ['אחי', 'ראש', 'מפים', 'חפים', 'ארד'],
  'ואחרי כן הלך בנימין ויקח את ערבת בת זמרן בן אברהם על אישתו לאישה... ותלד ערבת לבנימין אחי וראש מופים וחופים וארד, בנים חמישה.', [658]);
const sarach = byId('p1955'); if (sarach && !/מלכיאל בן עילם/.test(sarach.note || '')) sarach.note = ((sarach.note || '') + ' לפי ספר הישר — בת הדורה ומלכיאל בן עילם בן שם, ואשר נשא את אמה וגידל אותה בבית יעקב.').trim();
log.push('נשות השבטים');

// ---- שמעון (#651, #652, #654, #655): בניו לפי בראשית מו, י; דינה ובונה הכנענית; שאול בן הכנענית
{
  const sh = byId('p0683');
  const mk = (name, extra) => { let e = byName(name); if (!e) { e = Object.assign({}, JSON.parse(JSON.stringify(blank)), { id: nid(), era: ERA, name, cat: 'sefer-bereshit', aliases: [], gender: 'ז', father: 'שמעון בן יעקב', tribe: 'שמעון' }, extra || {}); P.push(e); } return e; };
  const g4610 = V('בראשית מו, י');
  const yamin = mk('ימין (בן שמעון)', { aliases: [], verses: g4610 ? [g4610] : [] });
  const tzohar = mk('צחר (בן שמעון)', { aliases: ['צוחר'], verses: g4610 ? [g4610] : [] });
  const shaul = mk('שאול (בן הכנענית)', { aliases: ['שאול בן הכנענית'], verses: g4610 ? [g4610] : [], note: `בן שמעון ״בן הכנענית״ (בראשית מו, י) ${I(654)}.` });
  const boneh = mk('בונה הכנענית', { gender: 'נ', father: '', tribe: '', aliases: [] });
  boneh.spouses = ['שמעון בן יעקב']; boneh.children = [shaul.name]; boneh.relIds = { spouses: ['p0683'], children: [shaul.id] };
  boneh.roles = ['אשת שמעון (לפי ספר הישר)'];
  boneh.midrash = [{ ref: YASHAR, text: 'ואחרי כן בא שמעון אל בונה הכנענית, היא בונה אשר שבה שמעון מעיר שכם. ותהי בונה לפני דינה ותשרת אותה, ויבוא אליה שמעון ותלד לו את שאול.' }];
  boneh.note = `שבויה מעיר שכם, שפחת דינה ואשת שמעון — לפי ספר הישר ${I(652)}. אינה בונה בן ירחמאל שבדברי הימים.`;
  shaul.mother = 'בונה הכנענית (לפי ספר הישר)'; shaul.relIds = { father: 'p0683', mother: boneh.id };
  shaul.opinions = [
    { label: 'לפי ספר הישר', text: 'בן בונה הכנענית, שבויה מעיר שכם שנשאה שמעון.', source: YASHAR },
    { label: 'לפי המדרש', text: 'בן דינה, שנקראת ״הכנענית״ משום שנבעלה לכנעני (שכם). ובצרור המור: הוא זמרי בן סלוא, ושש שמות נקראו לו.', source: 'צרור המור על בראשית מו, ח' }];
  shaul.midrash = [{ ref: 'צרור המור על התורה, בראשית מו, ח', text: 'ושאול בן הכנענית זו דינה בת לאה. לפי דעת המדרש שאמרו בן דינה שנבעלה לכנעני וזה היה זמרי בן סלוא.' }];
  const dina = byId('p1769');
  const kids = [['ימואל', 'p0239'], ['ימין (בן שמעון)', yamin.id], ['אהד', 'p0260'], ['יכין (בראשית מו)', 'p1069'], ['צחר (בן שמעון)', tzohar.id], [shaul.name, shaul.id]];
  sh.children = kids.map(k => k[0]); sh.relIds = Object.assign(sh.relIds || {}, { children: kids.map(k => k[1]) });
  sh.spouses = ['דינה בת יעקב (לפי ספר הישר)', 'בונה הכנענית']; sh.relIds.spouses = ['p1769', boneh.id];
  sh.note = ((sh.note || '').replace(/\s*בניו לפי.*$/, '') + ` בניו לפי בראשית מו, י ושמות ו, טו: ימואל, ימין, אהד, יכין, צחר ושאול בן הכנענית (בבמדבר כו, יב: נמואל, ימין, יכין, זרח, שאול). נשותיו לפי ספר הישר: דינה, ובונה הכנענית ${I(651)}.`).trim();
  sh.midrash = sh.midrash || []; sh.midrash.push({ ref: YASHAR, text: 'ושמעון אחיו לקח את דינה אחותו לאישה ותלד לו ימואל וימין ואהד ויכין וצוחר, בנים חמישה.' });
  [['p0260'], ['p1069']].forEach(([id]) => { const c = byId(id); if (c) { c.father = 'שמעון בן יעקב'; c.relIds = Object.assign(c.relIds || {}, { father: 'p0683' }); } });
  for (const id of [yamin.id, tzohar.id]) { const c = byId(id); c.relIds = { father: 'p0683', mother: 'p1769' }; c.mother = 'דינה בת יעקב (לפי ספר הישר)'; }
  const y = byId('p0239'); if (y) { y.mother = 'דינה בת יעקב (לפי ספר הישר)'; y.relIds = Object.assign(y.relIds || {}, { mother: 'p1769' }); }
  if (dina) { dina.spouses = ['שמעון בן יעקב (לפי ספר הישר)']; dina.relIds = Object.assign(dina.relIds || {}, { spouses: ['p0683'] }); dina.midrash = dina.midrash || []; dina.midrash.push({ ref: YASHAR, text: 'ושמעון אחיו לקח את דינה אחותו לאישה ותלד לו ימואל וימין ואהד ויכין וצוחר, בנים חמישה.' }); }
  // בונה — כרטיס זיהוי לשני האישים
  const b0 = byId('p0488');
  if (b0 && b0.name === 'בונה') {
    b0.name = 'בונה בן ירחמאל';
    P.forEach(e => { if (Array.isArray(e.children)) e.children = e.children.map(x => x === 'בונה' ? b0.name : x); });
    P.push(Object.assign({}, JSON.parse(JSON.stringify(blank)), { id: 'p0488d', name: 'בונה', cat: 'divreihayamim', era: '', aliases: [], gender: '', roles: ['שם משותף'], disambig: ['p0488', boneh.id], src: 'split-545',
      note: `שם משותף ל-2 אישים: בונה בן ירחמאל (דברי הימים א ב, כה) · בונה הכנענית, אשת שמעון לפי ספר הישר ${I(652)}.` }));
  }
  const sd = byId('p0780d');
  if (sd) { sd.disambig = [...new Set([...(sd.disambig || []), shaul.id])]; sd.note = `שם משותף לכמה אישים בתנ״ך ([#545](https://github.com/Hadabadra/madaei-hatanach/issues/545)). האישים עצמם: שאול בן קיש · שאול (בן נכה) · שאול (בן הכנענית) ${I(653)} ${I(655)}.`; }
  log.push('שמעון, בונה, שאול');
}

// ---- זבולן (#666): הכרטיס בכתיב חסר הוא זבולן בן יעקב
{
  const a = byId('p0768'), b = byId('p0929');
  if (a && b) {
    const have = new Set(b.verses.map(v => v.ref)); a.verses.forEach(v => { if (!have.has(v.ref)) b.verses.push(v); });
    b.midrash = [...(b.midrash || []), ...(a.midrash || []).filter(m => !(b.midrash || []).some(x => x.ref === m.ref))];
    b.aliases = [...new Set([...(b.aliases || []), 'זבולן', 'זבולון'])];
    b.note = ((b.note || '') + ` הכרטיס ״זבולן״ (כתיב מלא) אוחד לכאן — אותו שבט ${I(666)}. אליצפן ואליאב בן חלון הם נשיאי השבט, לא בניו.`).trim();
    P.splice(P.indexOf(a), 1);
    P.forEach(e => { if (e.relIds) { const s = JSON.stringify(e.relIds); if (s.includes('"p0768"')) e.relIds = JSON.parse(s.replace(/"p0768"/g, '"p0929"')); } });
    P.forEach(e => { if (e.father === 'זבולן' && (e.id === 'p0744' || e.id === 'p2017')) { e.father = ''; if (e.relIds) delete e.relIds.father; } });
    log.push('זבולן אוחד');
  }
}

// ---- פוטיפר וזליכה (#647, #648), מירוד שר המשקים (#664)
{
  const pot = byId('p0638');
  let z = byName('זליכה');
  if (!z) { z = Object.assign({}, JSON.parse(JSON.stringify(blank)), { id: nid(), era: 'גלות מצרים', name: 'זליכה', cat: 'sefer-bereshit', aliases: ['אשת פוטיפר'], gender: 'נ' }); P.push(z); }
  z.spouses = ['פוטיפר']; z.relIds = { spouses: ['p0638'] }; z.dwelling = 'מצרים';
  z.verses = [V('בראשית לט, ז')].filter(Boolean);
  z.midrash = [{ ref: 'ספר הישר, וישב', text: 'ותאהב זליכה את יוסף בלבה לשכב עמה.' }];
  z.note = `אשת פוטיפר, ששמה נזכר בספר הישר ${I(647)}.`;
  pot.spouses = ['זליכה']; pot.relIds = Object.assign(pot.relIds || {}, { spouses: [z.id] });
  pot.midrash = pot.midrash || []; if (!pot.midrash.some(m => /העמק דבר/.test(m.ref))) pot.midrash.push({ ref: 'העמק דבר על בראשית לט, א', text: 'ויקנהו פוטיפר. אע״ג שלא בקל היה יכול לעשות כן אחרי אשר נמכר לדימוסיא...' });
  pot.note = ((pot.note || '') + ` אשתו — זליכה, לפי ספר הישר ${I(648)}.`).trim();
  if (!byName('מירוד')) P.push(Object.assign({}, JSON.parse(JSON.stringify(blank)), { id: nid(), era: 'גלות מצרים', name: 'מירוד', cat: 'sefer-bereshit', aliases: ['שר המשקים'], gender: 'ז',
    roles: ['שר המשקים של פרעה'], dwelling: 'מצרים', verses: [V('בראשית מ, א')].filter(Boolean),
    midrash: [{ ref: 'ספר הישר, מקץ', text: 'ויבוא מירוד שר המשקים אשר למלך, וישתחווה למלך וישב לפניו.' }],
    note: `שר המשקים שבחלומות יוסף; שמו מירוד — לפי ספר הישר ${I(664)}.` }));
}
io.save(PF, po);
log.push('אישים: ' + P.length);

// ---- מקומות: צוען (#659), תחפנחס (#663), שיחור (#662)
{
  const d = new DataFile('guides/places/data/places.js');
  const tz = d.get('צען') || d.get('צוען');
  if (tz) d.edit(tz.name, o => { o.aliases = [...new Set([...(o.aliases || []), 'צוען', 'צען'].filter(x => x !== o.name))]; (o.midrash = o.midrash || []).push({ source: 'ספר הישר, וישב', note: `"חיל ארץ צוען" ${I(659)}` }); });
  else d.addAfter('נחל מצרים', { name: 'צוען', cat: 'cities', aliases: ['צען', 'צען מצרים'], tribes: [], tribeRefs: '',
    methods: [{ label: 'לפי המקרא', confidence: 'סביר', explanation: `עיר במצרים, ״וחברון שבע שנים נבנתה לפני צען מצרים״ (במדבר יג, כב). נוסף בעקבות הצעת משתמש ${I(659)}.`, modern: 'מזוהה עם סאן אל-חג׳ר (טאניס) שבמזרח דלתת הנילוס.', mapQuery: 'San el-Hagar, Egypt', geo: [30.977, 31.88, 9] }],
    verses: [{ ref: 'במדבר יג, כב', text: 'וַיַּעֲל֣וּ בַנֶּגֶב֮ וַיָּבֹ֣א עַד־חֶבְרוֹן֒ ... וְחֶבְר֗וֹן שֶׁ֤בַע שָׁנִים֙ נִבְנְתָ֔ה לִפְנֵ֖י צֹ֥עַן מִצְרָֽיִם׃' }],
    midrash: [{ source: 'ספר הישר, וישב', note: '"חיל ארץ צוען"' }], academic: [] });
  const th = d.get('תחפנחס');
  if (th) d.edit('תחפנחס', o => { (o.midrash = o.midrash || []).push({ source: 'ספר הישר, מקץ', note: `"וכל המכשפים אשר במצרים ובגושן וברעמסס ובתחפנחס ובצוען" ${I(663)}` }); });
  else d.addAfter('נחל מצרים', { name: 'תחפנחס', cat: 'cities', aliases: ['תחפנס'], tribes: [], tribeRefs: '',
    methods: [{ label: 'לפי המקרא', confidence: 'סביר', explanation: `עיר במצרים שאליה ירדו שארית יהודה עם ירמיהו (ירמיהו מג, ז). נוסף בעקבות הצעת משתמש ${I(663)}.`, modern: 'מזוהה עם תל דפנה (Tell Defenneh) שבמזרח הדלתא — זיהוי מקובל במחקר, לא אומת במקורות חז״ל.', mapQuery: 'Tell Defenneh, Egypt', geo: [30.86, 32.17, 10] }],
    verses: [{ ref: 'ירמיהו מג, ז', text: 'וַיָּבֹ֙אוּ֙ אֶ֣רֶץ מִצְרַ֔יִם כִּ֛י לֹ֥א שָׁמְע֖וּ בְּק֣וֹל יְהֹוָ֑ה וַיָּבֹ֖אוּ עַד־תַּחְפַּנְחֵֽס׃' }],
    midrash: [{ source: 'ספר הישר, מקץ', note: '"וכל המכשפים אשר במצרים ובגושן וברעמסס ובתחפנחס ובצוען ובכל גבול מצרים"' }], academic: [] });
  d.edit('שיחור', o => { o.aliases = [...new Set([...(o.aliases || []), 'שחור'])]; (o.midrash = o.midrash || []).push({ source: 'ספר הישר, מקץ', note: `"והנה הוא עומד על שפת יאור מצרים הוא שיחור" — לפי ספר הישר השיחור הוא היאור (הנילוס) ${I(662)}.` }); });
  log.push('מקומות: ' + d.save());
}
console.log(log.join('\n'));
