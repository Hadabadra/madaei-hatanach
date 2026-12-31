#!/usr/bin/env node
/* 31/12/2026 — פסוקים שנכנסו לכרטיסי אישים בטעות, כי הכתיב זהה בלי ניקוד (״תִתְּנִי״ בכרטיס תתני, ״עִירוֹ״ ככרטיס של אדם וכד').
   פניות: #1253–#1258, #1269, #1296, #1297, #1249. הרצה חד-פעמית: node tools/fixes/2026-12-31-verses.js <verses.json>
   הפסוקים להסרה: tools/fixes/2026-12-31-verses.json (מזהה הכרטיס → ביטוי על מראה המקום). */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), F = path.join(__dirname, '../../guides/people/data/people-data.js');
const V = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), DROP = JSON.parse(fs.readFileSync(path.join(__dirname, '2026-12-31-verses.json'), 'utf8'));
let s = fs.readFileSync(F, 'utf8');
function end(k){ let d = 0, q = false; for (let i = k; i < s.length; i++){ const c = s[i]; if (q){ if (c === '\\') i++; else if (c === '"') q = false; } else if (c === '"') q = true; else if (c === '{') d++; else if (c === '}' && !--d) return i + 1; } return -1; }
function span(id){ const at = s.search(new RegExp('"id":\\s*"' + id + '"')); if (at < 0) throw new Error(id);
  for (let k = s.lastIndexOf('{', at); k >= 0; k = s.lastIndexOf('{', k - 1)){ const e = end(k); if (e > at){ try { if (JSON.parse(s.slice(k, e)).id === id) return [k, e]; } catch(x){} } } throw new Error(id); }
const get = id => { const p = span(id); return JSON.parse(s.slice(...p)); };
const set = o => { const p = span(o.id); s = s.slice(0, p[0]) + JSON.stringify(o) + s.slice(p[1]); };
const del = id => { const p = span(id); let a = p[0], b = p[1]; if (s[b] === ',') b++; while (/[ \t\n]/.test(s[b])) b++; s = s.slice(0, a) + s.slice(b); };
const addAfter = (id, o) => { const p = span(id); s = s.slice(0, p[1]) + ',\n' + JSON.stringify(o) + s.slice(p[1]); };
const v = ref => { if (!V[ref]) throw new Error('חסר פסוק ' + ref); return { ref, text: V[ref] }; };
const N = n => '([#' + n + '](https://github.com/Hadabadra/madaei-hatanach/issues/' + n + '))';
const blank = { gender: 'ז', father: '', mother: '', spouses: [], children: [], siblings: [], roles: [], tribe: '', birthPlace: '', dwelling: '', deathPlace: '', burialPlace: '', age: '', note: '', verses: [], midrash: [], academic: [], expanded: false };
const SHM = 'תקופת שמואל, שאול ודוד', SH2 = 'גלות בבל ובית שני', MLK = 'תקופת המלכים ובית ראשון', D = 'divreihayamim';
const mod = (id, f) => { const e = get(id); f(e); set(e); };
let n = 0;
for (const [id, r] of Object.entries(DROP)) mod(id, e => { const R = new RegExp(r), c = e.verses.length; e.verses = e.verses.filter(x => !R.test(x.ref)); n += c - e.verses.length;
  const b = r.split('|'); e.midrash = (e.midrash || []).filter(m => { const i = m.ref.indexOf(' על '); return i < 0 || !R.test(m.ref.slice(i + 4)); }); });
// פסוקי האדם עצמו, לכרטיסים שהיו בהם רק פסוקים שגויים
for (const [id, cat, era, refs] of [['p0582', D, '', ['דברי הימים א ה, טו']], ['p0795', D, SHM, ['דברי הימים א כ, ה']], ['p0823', 'sefer-bereshit', 'אבותינו ואמותינו', ['בראשית לו, מג', 'דברי הימים א א, נד']],
  ['p0882', D, '', ['דברי הימים א ח, יז']], ['p0921', D, '', ['דברי הימים א ו, כט']], ['p0928', 'melachim', SHM, ['מלכים א א, ח']], ['p1278', 'nechemia', SH2, ['נחמיה ב, יט', 'נחמיה ו, א', 'נחמיה ו, ב', 'נחמיה ו, ו']],
  ['p1381', D, SHM, ['דברי הימים א ג, ז', 'דברי הימים א יד, ו']], ['p1521', 'ezra', SH2, ['עזרא י, טו', 'נחמיה ח, ז', 'נחמיה יא, טז']], ['p0277', D, SHM, ['דברי הימים א כד, כב']]])
  mod(id, e => { e.verses = refs.map(v); e.cat = cat; e.era = era; });
// הקטגוריה והתקופה נקבעו לפי הפסוק השגוי
for (const [id, cat, era] of [['p0368', 'ezra', SH2], ['p0460', D, SHM], ['p0358', 'shmuel', SHM], ['p0398', D, SHM], ['p0432', D, SHM], ['p0290', D, SH2], ['p0516', D, SHM], ['p0567', D, SHM], ['p0688', 'ezra', SH2],
  ['p0751', D, MLK], ['p0902', 'esther', SH2], ['p0931', D, SHM], ['p0934', 'ezra', SH2], ['p0958', 'nechemia', SH2], ['p1052', D, ''], ['p1113', 'shmuel', SHM], ['p1284', 'ezra', SH2], ['p1313', D, SHM], ['p1328', D, ''],
  ['p1374', 'shmuel', SHM], ['p1432', D, ''], ['p1444', 'shmuel', SHM], ['p1447', D, SHM], ['p1497', 'nechemia', SH2], ['p1558', D, ''], ['p0529', 'ezra', SH2], ['p0244', 'ezra', SH2], ['p1026', 'shmuel', SHM], ['p1510', D, '']])
  mod(id, e => { e.cat = cat; e.era = era; });
for (const [a, b] of [['שמריה (תהילים עה)', 'שמריה (עזרא י)'], ['חלץ (ויקרא יד)', 'חלץ (שמ׳ ב כג)'], ['עדנא (דניאל ב)', 'עדנא (עזרא י)']]) s = s.split(a).join(b);
mod('p0368', e => { e.roles = ['פחת עבר הנהר']; e.umotNote = e.umotNote.replace(/ הערך מאחד גם פסוקים.*$/, ''); });
// ״כרטיסים״ שאינם אדם כלל
const gone = { p0412: '', p1945: '', p0862s1: 'p0862d', p0410s1: 'p0410d', p0346s1: 'p0346d', p0346s2: 'p0346d', p0346s3: 'p0346d', p1564: '' };
const names = {}; for (const id of Object.keys(gone)) names[id] = get(id).name;
for (const [id, dis] of Object.entries(gone)) { if (dis) mod(dis, e => { e.disambig = e.disambig.filter(x => x !== id); e.note = e.note.split(' · ' + names[id]).join('').replace(names[id] + ' · ', '').replace(/שם משותף ל-\d+ אישים/, 'שם משותף ל-' + Math.max(2, e.disambig.length) + ' אישים'); }); del(id); }
mod('p0862', e => { e.note = e.note; }); mod('p0862d', e => { e.note = 'שם משותף לכמה אישים בתנ״ך ([#545](https://github.com/Hadabadra/madaei-hatanach/issues/545)); בכרטיסים יש כרגע רק אמון מלך יהודה.'; });
s = s.replace(/אחד מ-5 אישים בשם „(זמרי|רחום)\\"/g, (m, w) => 'אחד מ-' + (w === 'זמרי' ? 4 : 2) + ' אישים בשם „' + w + '\\"');
// צפורה וצפרה — כתיב מלא וחסר של אותו שם
mod('p1912', e => { e.aliases = ['צפרה', 'ציפורה']; e.verses = ['שמות ב, כא', 'שמות ד, כה', 'שמות יח, ב'].map(v); });
// נדב מלך ישראל מול נדב בן אהרן (#1254), וסלד ואפים — בני נדב בן שמי
const nd = get('p0334'), torah = nd.verses.filter(x => /^(שמות|ויקרא|במדבר)/.test(x.ref));
mod('p2036', e => { Object.assign(e, { gender: 'ז', era: 'יציאת מצרים ודור המדבר', mother: 'אלישבע', roles: ['הכהן'], aliases: ['נדב'], midrash: nd.midrash, verses: torah.concat(e.verses), note: 'בכור אהרן; מת עם אביהוא אחיו בהקריבם אש זרה (ויקרא י). אינו נדב מלך ישראל.' }); });
Object.assign(nd, { cat: 'melachim', era: MLK, roles: ['מלך ישראל'], father: 'ירבעם בן נבט', children: [], midrash: [], verses: ['מלכים א יד, כ', 'מלכים א טו, כה', 'מלכים א טו, כו', 'מלכים א טו, כז', 'מלכים א טו, כח'].map(v), relIds: { father: 'p1657' },
  note: 'מלך על ישראל שנתיים; בעשא קשר עליו והכהו בגבתון ומלך תחתיו (מלכים א טו). אינו נדב בן אהרן.' }); set(nd);
mod('p2002', e => { e.children = ['סלד', 'אפים']; e.relIds.children = ['p0886', 'p0826']; e.verses = ['דברי הימים א ב, כח', 'דברי הימים א ב, ל'].map(v); });
for (const id of ['p0886', 'p0826']) mod(id, e => { e.father = 'נדב (בן שמי)'; e.relIds.father = 'p2002'; });
// עמרם בן קהת, ועמרם שבעזרא (#1296)
mod('p1494', e => { e.name = 'עמרם בן קהת'; e.father = 'קהת'; e.relIds.father = 'p1286'; e.era = 'גלות מצרים'; e.mother = ''; e.spouses = ['יוכבד']; e.note = 'אבי משה, אהרן ומרים.';
  e.verses = e.verses.filter(x => x.ref !== 'עזרא י, לד').concat(['דברי הימים א ה, כח', 'דברי הימים א ו, ג'].map(v)); });
mod('p2055', e => { Object.assign(e, { name: 'עמרם (עזרא י)', gender: 'ז', cat: 'ezra', era: SH2, father: '', tribe: '', verses: [v('עזרא י, לד')], relIds: {}, note: 'מבני בָּנִי, שהוציאו את הנשים הנכריות בימי עזרא. אינו עמרם אבי משה.' }); });
mod('p1286', e => { e.children = e.children.map(x => x === 'עמרם (בן קהת)' ? 'עמרם בן קהת' : x); e.relIds.children = e.relIds.children.map(x => x === 'p2055' ? 'p1494' : x); });
mod('p0212', e => { e.children = []; delete e.relIds; }); mod('p0585', e => { e.father = ''; delete e.relIds; });
s = s.split('עמרם (בן קהת)').join('עמרם (עזרא י)').split('עמרם בן מעדי').join('עמרם בן קהת');
mod('p1015', e => { e.spouses = ['אלישבע']; e.siblings = ['משה', 'מרים']; e.verses = e.verses.filter(x => x.ref !== 'שמות טו, כ'); });
// יחזקיהו המלך מול יחזקיהו בן שלום (#1257)
mod('p0442', e => { e.name = 'יחזקיהו מלך יהודה'; e.father = 'אחז בן יותם'; e.relIds.father = 'p0613'; e.cat = D; e.era = MLK; e.mother = 'אביה בת זכריה'; e.note = 'כתיב אחר של חזקיה בן אחז, אותו מלך. מלך 29 שנה בירושלם. אינו יחזקיהו בן שלום.'; e.verses = e.verses.filter(x => x.ref !== 'דברי הימים ב כח, יב'); });
s = s.split('יחזקיהו בן שלם').join('יחזקיהו מלך יהודה');
addAfter('p0442', Object.assign({ id: 'p2160', era: MLK, name: 'יחזקיהו בן שלום', cat: D, aliases: ['יחזקיהו'] }, blank, { father: 'שלום', tribe: 'אפרים', roles: ['מראשי בני אפרים'],
  note: 'מראשי בני אפרים בימי פקח, שמנעו מלהביא את שביי יהודה לשומרון. אינו חזקיהו המלך. הופרד לפי דיווח ' + N(1257) + '.', verses: [v('דברי הימים ב כח, יב')] }));
mod('p0442d', e => { e.disambig = ['p0442', 'p2160']; e.note = 'שם משותף ל-2 אישים שונים בתנ״ך. האישים עצמם: יחזקיהו מלך יהודה · יחזקיהו בן שלום.'; });
// כזבי בת צור (#1249)
addAfter('p0688', Object.assign({ id: 'p2161', era: 'יציאת מצרים ודור המדבר', name: 'כזבי בת צור', cat: 'bamidbar', aliases: ['כזבי'] }, blank, { gender: 'נ', father: 'צור (במדבר כה)', relIds: { father: 'p0789' }, note: 'בת צור, מראשי מדין. נוסף לפי הצעת משתמש ' + N(1249) + '.', verses: ['במדבר כה, טו', 'במדבר כה, יח'].map(v) }));
mod('p0688', e => { e.name = 'זבי (עזרא י)'; e.aliases = ['זבי']; e.father = ''; e.gender = 'ז'; e.spouses = []; e.note = 'מבני בֵּבָי, שהוציאו את הנשים הנכריות בימי עזרא. השם בניקוד זַבָּי.'; if (e.relIds) delete e.relIds; });
mod('p0789', e => { e.children = ['כזבי בת צור']; e.relIds = { children: ['p2161'] }; });
fs.writeFileSync(F, s);
const c = {}; vm.createContext(c); vm.runInContext(s + ';globalThis.D=DATA', c); const ids = new Set(c.D.map(e => e.id)); let bad = [];
for (const e of c.D) { for (const x of e.disambig || []) if (!ids.has(x)) bad.push(e.id + ' disambig ' + x); for (const k of Object.values(e.relIds || {})) for (const x of [].concat(k || [])) if (!ids.has(x)) bad.push(e.id + ' rel ' + x); }
console.log('הוסרו', n, 'פסוקים; כרטיסים:', c.D.length, 'כפולים:', c.D.length - ids.size, 'קישורים שבורים:', bad);
