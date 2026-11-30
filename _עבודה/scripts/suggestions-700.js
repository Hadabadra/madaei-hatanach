#!/usr/bin/env node
// 6.10.0 (29/11/2026) — הצעות עריכה ודיווחים #442–#499.
// שלב א: פענוח גנרי של גוף ההצעה (כינויים, שבט, מקורות בתנ״ך / חז״ל / נוספים) — מוסיף רק מה שחסר.
// שלב ב: הכרעות מפורשות (OVR) — מחיקות, איחודים, ערכים חדשים, ותיקוני שדות.
//   node _עבודה/scripts/suggestions-700.js /tmp/iss.json [--dry]
'use strict';
const fs = require('fs');
const ISS = require.main === module ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : [], DRY = process.argv.includes('--dry');
const GUIDE = { 'מקומות': 'guides/places/data/places.js', 'אישים בתנ״ך': 'guides/people/data/people-data.js', 'צומח': 'guides/flora/data/flora-data.js',
  'בע״ח': 'guides/animal/data/animal-data.js', 'בית המקדש': 'guides/beithamikdash/data/beithamikdash-data.js', 'ארכיאולוגיה יהודית': 'guides/archaeology/data/archaeology-data.js', 'דומם': 'guides/domem/data/domem-data.js' };
const SRC = {}; const get = f => SRC[f] = SRC[f] || fs.readFileSync(f, 'utf8');
function locate(f, name) {
  const s = get(f), m = new RegExp('\\{\\s*"name":\\s*' + JSON.stringify(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*,').exec(s);
  let i; if (m) i = m.index; else { const k = s.indexOf('"name":' + JSON.stringify(name) + ','); if (k < 0) return null; i = s.indexOf('{', s.lastIndexOf('\n', k) + 1); if (i < 0 || i > k) return null; } let d = 0, inStr = false, esc = false, j = i;
  for (; j < s.length; j++) { const c = s[j]; if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true; else if (c === '{') d++; else if (c === '}') { d--; if (!d) break; } }
  const raw = s.slice(i, j + 1), pretty = /\n/.test(raw); let obj; try { obj = JSON.parse(raw); } catch (e) { return { i, j: j + 1, bad: true }; }
  return { i, j: j + 1, obj, pretty, indent: (s.slice(s.lastIndexOf('\n', i) + 1, i).match(/^\s*/) || [''])[0] };
}
function write(f, loc, obj) { const s = get(f); const txt = obj === null ? '' : loc.pretty ? JSON.stringify(obj, null, 2).replace(/\n/g, '\n' + loc.indent) : JSON.stringify(obj);
  let a = loc.i, b = loc.j; if (obj === null) { if (s[b] === ',') b++; else if (s[a - 1] === ',') a--; while (s[b] === '\n' && s[a - 1] === '\n') b++; }
  SRC[f] = s.slice(0, a) + txt + s.slice(b); }
function append(f, obj) { const s = get(f); const loc = locate(f, (JSON.parse(s.match(/\{\s*"name":\s*("(?:[^"\\]|\\.)*")/)[0].replace(/^\{\s*"name":\s*/, '')))); // ערך ראשון כדי ללמוד סגנון
  SRC[f] = s.slice(0, loc.j) + (loc.pretty ? ',\n' + loc.indent + JSON.stringify(obj, null, 2).replace(/\n/g, '\n' + loc.indent) : ',' + (s[loc.j] === '\n' || s[loc.j + 1] === '\n' ? '\n' : '') + JSON.stringify(obj)) + s.slice(loc.j); }
const log = [], done = {}, mark = (n, t) => (done[n] = done[n] || []).push(t);
function edit(f, name, fn, issue) { const loc = locate(f, name); if (!loc || loc.bad) { log.push('⚠ ' + (loc ? 'לא ניתן לפענח' : 'אין ערך') + ' ' + name + ' (' + f.split('/')[1] + ')'); return false; }
  const o = loc.obj; fn(o); write(f, loc, o); if (issue) mark(issue, name); return true; }

// ---- פענוח מראי מקום ----
const BOOKS = ['דברי הימים א', 'דברי הימים ב', 'שיר השירים', 'שמואל א', 'שמואל ב', 'מלכים א', 'מלכים ב', 'בראשית', 'שמות', 'ויקרא', 'במדבר', 'דברים', 'יהושע', 'שופטים', 'ישעיהו', 'ירמיהו', 'ירמיה', 'יחזקאל', 'הושע', 'יואל', 'עמוס', 'עובדיה', 'יונה', 'מיכה', 'נחום', 'חבקוק', 'צפניה', 'חגי', 'זכריה', 'מלאכי', 'תהלים', 'משלי', 'איוב', 'רות', 'איכה', 'קהלת', 'אסתר', 'דניאל', 'עזרא', 'נחמיה'];
const TRACT = (fs.readFileSync('shell/shas.js', 'utf8').match(/name:'([^']+)'/g) || []).map(x => x.slice(6, -1));
const START = ['בבלי, ', 'בבלי ', 'תלמוד ירושלמי ', 'ירושלמי ', 'רש"י על ', 'רש״י על ', 'רד"ק על ', 'מצודת ציון על ', 'מצודת דוד על ', 'מלבי"ם ', 'אבן עזרא על ', 'רמב"ן על ', 'תרגום ', ...BOOKS.map(b => b + ' '), ...TRACT.map(t => t + ' ')];
const NUM = '[א-ת]{1,4}';
const REF_END = new RegExp('(?:' + NUM + '(?:[,\\s]+' + NUM + ')?|' + NUM + '\\s*ע["״][אב]|' + NUM + '[.:]|פרק ' + NUM + ', הלכה ' + NUM + ')$');
const isRef = t => t.length < 70 && /^[א-ת"״'׳ ,.:]+$/.test(t) && REF_END.test(t) && START.some(p => t.startsWith(p));
function splitSources(txt) {
  const seg = txt.split(' | ').map(x => x.trim()); if (seg.length < 2) return [];
  const out = []; let ref = seg[0];
  for (let k = 1; k < seg.length; k++) { let body = seg[k], next = null;
    if (k < seg.length - 1) { for (let i = 0; i < body.length; i++) if ((i === 0 || body[i - 1] === ' ') && isRef(body.slice(i))) { next = body.slice(i); body = body.slice(0, i).trim(); break; } }
    out.push({ ref: ref.trim(), text: body.trim() }); ref = next || ''; if (!next && k < seg.length - 1) { log.push('⚠ לא זוהה מראה מקום אחרי: ' + body.slice(-60)); break; } }
  return out.filter(x => x.ref && x.text);
}
const BK_RE = new RegExp('^(' + BOOKS.join('|') + ') ([א-ת]{1,3}) ([א-ת]{1,3})$');
const normRef = r => r.replace(/״/g, '"').replace(/^ירמיה /, 'ירמיהו ').replace(BK_RE, '$1 $2, $3');
function parse(body) {
  const t = body.split('### תוכן הדיווח').pop().replace(/\s+/g, ' ').replace(/--- אימייל.*$/, '').trim();
  const m = t.match(/(הצעת עריכה|הצעת ערך חדש): (.+?) • מדריך: (.+?) מה השתנה(.*)$/); if (!m) return null;
  const r = { kind: m[1], name: m[2].trim(), guide: m[3].replace(/^[^א-ת]+/, '').trim(), fields: {}, tanakh: [], chazal: [], extra: '' };
  let rest = m[4]; const cut = (lab) => { const i = rest.indexOf(lab); if (i < 0) return ''; const s = rest.slice(i + lab.length); rest = rest.slice(0, i); return s.trim(); };
  r.note = cut('הסבר מהמציע').replace(/^[#\s:]+/, ''); // #511 (6.10.3): הסבר חופשי מהמציע, בסוף ההודעה
  r.extra = cut('מקורות נוספים:'); r.chazalTxt = cut('מקורות חז״ל:'); r.tanakhTxt = cut('מקורות בתנ״ך:');
  for (const fm of rest.split(' • ').map(x => x.replace(/^•\s*/, '').trim()).filter(Boolean)) { const k = fm.match(/^([^:]+):\s*(.*?)\s*←\s*(.*)$/); if (k) r.fields[k[1].trim()] = k[3].replace(/~~/g, '').trim(); else if (fm.trim()) r.note = (r.note ? r.note + ' ' : '') + fm.trim(); }
  r.tanakh = splitSources(r.tanakhTxt).map(x => ({ ref: normRef(x.ref), text: x.text }));
  r.chazal = splitSources(r.chazalTxt).map(x => ({ source: x.ref.replace(/״/g, '"'), note: x.text }));
  return r;
}
module.exports = { parse };
if (require.main !== module) return;

// ---- הכרעות מפורשות ----
const SKIP_CHAZAL = { 456: ['מצודת דוד על מלכים א ג, ו'] };               // "חסד גדול" — לא על בן חסד
const OVR = {
  444: { close: 'not_planned', why: 'מדריך הארכיאולוגיה מתאר ממצאים (כמו כתובת "בית דוד"), לא אישים. דוד המלך — במדריך האישים, עם הכינויים והפסוקים האלה.' },
  458: { dup: 460 }, 459: { dup: 460 },
  460: { fn: () => true, why: '"אליהו מאחי דוד" (דה״א כז, יח) הוא אליאב — נוסף כבר ככינוי של אליאב (6.8.3, #431), ולכן לא נוסף אח נוסף.' },
  461: { dup: 462 },
};
const people = GUIDE['אישים בתנ״ך'], places = GUIDE['מקומות'], animal = GUIDE['בע״ח'];
const NEWP = (name, x) => Object.assign({ name, cat: 'lands', aliases: [], methods: [{ label: 'לפי חז״ל', confidence: 'לא אומת', explanation: '', modern: 'לא אומת' }], verses: [], midrash: [], academic: [], src: 'suggestions-700' }, x);
const BB56 = { source: 'בבלי, בבא בתרא נו ע"א', note: 'קיני, קניזי וקדמוני. תניא, רבי מאיר אומר: נפתוחא, ערבאה ושלמאה. רבי יהודה אומר: הר שעיר, עמון ומואב. רבי שמעון אומר: ערדיסקיס, אסיא ואספמיא.' };
const YEV62 = { source: 'בבלי, יבמות סב ע"ב', note: 'אמרו: שנים עשר אלף זוגים תלמידים היו לו לרבי עקיבא מגבת עד אנטיפרס, וכולן מתו בפרק אחד, מפני שלא נהגו כבוד זה לזה.' };
const GEN1519 = { ref: 'בראשית טו, יט', text: 'אֶת הַקֵּינִי וְאֶת הַקְּנִזִּי וְאֵת הַקַּדְמֹנִי' };
const TEN = 'מעשר האומות שהובטחו לאברהם (בראשית טו, יט–כא); שלוש האחרונות — קיני, קניזי וקדמוני — יירשו לעתיד לבוא. בזיהוין נחלקו התנאים (בבא בתרא נו ע"א): לרבי מאיר נפתוחא, ערבאה ושלמאה; לרבי יהודה הר שעיר, עמון ומואב; לרבי שמעון ערדיסקיס, אסיא ואספמיא.';
const MANUAL = {
  448: () => edit(places, 'בצר', o => { o.midrash = (o.midrash || []).filter(x => !/^מלבי"ם/.test(x.source)); }, 448),
  450: () => edit(places, 'בצר', o => { o.tribes = ['ראובן']; o.tribeRefs = 'ראובן: יהושע כ ח'; }, 450),
  470: () => mergeInto(places, 'יבק', 'נחל יבוק', 470),
  472: () => edit(places, 'ארץ אדום', o => { const t = JSON.stringify(o); if (o.tribes && o.tribes.includes('יהודה')) { o.tribes = o.tribes.filter(x => x !== 'יהודה'); delete o.tribeRefs; } o.methods = (o.methods || []).map(m => ({ ...m, explanation: (m.explanation || '').replace(/בנחלת יהודה/g, 'על גבול נחלת יהודה') }));
    o.note = 'הר שעיר הוא גבול נחלת יהודה (יהושע טו, י), ולא חלק ממנה. לדעת רבי יהודה (בבא בתרא נו ע"א) הוא מן "קיני, קניזי וקדמוני" שיינתנו לעתיד לבוא.'; }, 472),
  474: () => addPlace('ערדיסקיס', { aliases: [], methods: [{ label: 'לדעת רבי שמעון', confidence: 'לא אומת', explanation: 'לדעת רבי שמעון (בבא בתרא נו ע"א) — אחת משלוש הארצות "קיני, קניזי וקדמוני". ' + TEN, modern: 'לא אומת' }], midrash: [BB56] }, 474),
  475: () => addPlace('אסיא', { methods: [{ label: 'לדעת רבי שמעון', confidence: 'לא אומת', explanation: 'לדעת רבי שמעון (בבא בתרא נו ע"א) — אחת משלוש הארצות "קיני, קניזי וקדמוני". ' + TEN, modern: 'לא אומת' }], midrash: [BB56] }, 475),
  476: () => addPlace('קניזי', { methods: [{ label: 'בברית בין הבתרים', confidence: 'לא אומת', explanation: TEN, modern: 'לא אומת' }], verses: [GEN1519], midrash: [BB56] }, 476),
  477: () => addPlace('קיני', { methods: [{ label: 'בברית בין הבתרים', confidence: 'לא אומת', explanation: TEN, modern: 'לא אומת' }], verses: [GEN1519], midrash: [BB56] }, 477),
  478: () => addPlace('קדמוני', { methods: [{ label: 'בברית בין הבתרים', confidence: 'לא אומת', explanation: TEN, modern: 'לא אומת' }], verses: [GEN1519], midrash: [BB56] }, 478),
  486: () => edit(animal, 'דבורה', o => { o.midrash = (o.midrash || []).filter(x => !/מגילה יד/.test(x.source || '')); o.verses = (o.verses || []).filter(v => !/^שופטים ד/.test(v.ref)); }, 486),
  488: () => edit(people, 'דבורה', o => { o.verses = (o.verses || []).filter(v => !/^שופטים [דה]/.test(v.ref)); o.midrash = (o.midrash || []).filter(x => !/מגילה יד/.test(x.source || '')); }, 488),
  492: () => removeEntry(people, 'אבי (בת חמור)', 492, '"אבי שכם" (בראשית לד) — אביו של שכם, חמור; אין אדם בשם אבי'),
  493: () => { edit(people, 'בלהה', o => { for (const k of ['children', 'siblings']) if (o[k]) o[k] = o[k].filter(x => x !== 'פחת'); }, 493);
    edit(people, 'פחת', o => { for (const k of ['father', 'mother']) if (o[k] === 'בלהה') delete o[k]; }); },
  496: () => mergeInto(people, 'צפנת פענח', 'יוסף', 496),
  497: () => addPlace('דנהבה', { cat: 'cities', aliases: ['דנהבא'], methods: [{ label: 'עיר בלע בן בעור', confidence: 'לא אומת', explanation: 'עירו של בלע בן בעור, הראשון במלכי אדום (בראשית לו, לב). לדעת בעל ספר הישר שהביא קרני אור (מחוקקי יהודה) — בארץ אפריקה, ובלע לא היה אדומי.', modern: 'לא אומת' }],
    verses: [{ ref: 'בראשית לו, לב', text: 'וַיִּמְלֹךְ בֶּאֱדוֹם בֶּלַע בֶּן בְּעוֹר וְשֵׁם עִירוֹ דִּנְהָבָה' }], midrash: [{ source: 'מחוקקי יהודה, קרני אור על בראשית לו', note: 'ורש"ד כתב כי לפי דעת בעל ס\' הישר איננו אדומי כדברי הראב"ע רק מאפריקא שהיא דנהבה לדעתו' }] }, 497),
  445: () => addPlace('אנטיפרס', { cat: 'cities', methods: [{ label: 'עיר הורדוס', confidence: 'משוער', explanation: 'עיר שבנה הורדוס במקום אפק הקדומה, על דרך הים. בחז"ל — גבולה הדרומי של ארץ ישראל לעניין תלמידי רבי עקיבא, "מגבת עד אנטיפרס".', modern: 'תל אפק שליד ראש העין (לפי רוב החוקרים).', mapQuery: 'Tel Afek, Rosh HaAyin' }], midrash: [YEV62] }, 445),
  446: () => addPlace('גבת', { cat: 'cities', methods: [{ label: 'לפי חז״ל', confidence: 'לא אומת', explanation: '"מגבת עד אנטיפרס" (יבמות סב ע"ב) — מקום בצפון הארץ, שבו התחיל מקום מושבם של תלמידי רבי עקיבא.', modern: 'לא אומת' }], midrash: [YEV62] }, 446),
  451: () => addPlace('בצרה', { cat: 'cities', methods: [{ label: 'עיר באדום', confidence: 'משוער', explanation: 'עיר חשובה בארץ אדום ("מי זה בא מאדום חמוץ בגדים מבצרה", ישעיהו סג, א). חז"ל: שרו של רומי עתיד לטעות ולגלות לבצרה, כסבור שהיא עיר מקלט כבצר (מכות יב ע"א).', modern: 'בוסירה שבדרום ירדן (לפי רוב החוקרים).', mapQuery: 'Buseirah, Jordan' }],
    midrash: [{ source: 'בבלי, עבודה זרה נח ע"ב', note: 'בצר, לאו היינו בצרה' }, { source: 'בבלי, מכות יב ע"א', note: 'אמר ריש לקיש: שלש טעיות עתיד שרו של רומי לטעות, דכתיב: "מי זה בא מאדום חמוץ בגדים מבצרה", טועה – שאינה קולטת אלא בצר, והוא גולה לבצרה.' }] }, 451),
  452: () => true,
  502: () => { // 6.10.1 — שבעת העממים ושאר האומות שבברית בין הבתרים (בראשית טו, יט–כא; שמות ג, ח)
    const G20 = { ref: 'בראשית טו, כ', text: 'וְאֶת הַחִתִּי וְאֶת הַפְּרִזִּי וְאֶת הָרְפָאִים' }, G21 = { ref: 'בראשית טו, כא', text: 'וְאֶת הָאֱמֹרִי וְאֶת הַכְּנַעֲנִי וְאֶת הַגִּרְגָּשִׁי וְאֶת הַיְבוּסִי' };
    const EX38 = { ref: 'שמות ג, ח', text: (ISS.find(i => i.number === 502) || { body: '' }).body.match(/\(ח\) ([^׃]+׃)/) ? '(ח) ' + (ISS.find(i => i.number === 502).body.match(/\(ח\) ([^׃]+׃)/)[1]).replace(/\s+/g, ' ') : 'אֶל מְקוֹם הַכְּנַעֲנִי וְהַחִתִּי וְהָאֱמֹרִי וְהַפְּרִזִּי וְהַחִוִּי וְהַיְבוּסִי' };
    const SEVEN = 'אחד משבעת העממים שישבו בארץ כנען לפני כניסת ישראל לארץ (דברים ז, א), מן האומות שהובטחו לאברהם בברית בין הבתרים (בראשית טו, יח–כא). גבולות מושבו המדויקים לא אומתו.';
    for (const [n, al, vs] of [['חתי', ['החתי', 'חתים'], [G20, EX38]], ['אמרי', ['האמרי'], [G21, EX38]], ['פרזי', ['הפרזי'], [G20, EX38]], ['חוי', ['החוי'], [EX38]], ['יבוסי', ['היבוסי'], [G21, EX38]], ['גרגשי', ['הגרגשי'], [G21]], ['כנעני', ['הכנעני', 'כנענים'], [G21, EX38]]])
      addPlace(n, { cat: 'lands', aliases: al, methods: [{ label: 'משבעת העממים', confidence: 'לא אומת', explanation: SEVEN, modern: 'בתחומי ארץ ישראל; לא אומת' }], verses: vs }, 502);
    edit(places, 'ארץ רפאים', o => { o.aliases = [...new Set([...(o.aliases || []), 'רפאים', 'הרפאים'])]; o.verses = mergeArr(o.verses, [G20]); }, 502);
  },
  499: () => addPlace('גוים', { cat: 'lands', methods: [{ label: 'לפי רש״י', confidence: 'לא אומת', explanation: 'ממלכתו של תדעל (בראשית יד, א). לפי רש״י: מקום ששמו גוים, על שם שנתקבצו שמה מכמה אומות ומקומות והמליכו איש עליהם ושמו תדעל.', modern: 'לא אומת' }],
    verses: [{ ref: 'בראשית יד, א', text: 'וַיְהִי בִּימֵי אַמְרָפֶל מֶלֶךְ שִׁנְעָר אַרְיוֹךְ מֶלֶךְ אֶלָּסָר כְּדָרְלָעֹמֶר מֶלֶךְ עֵילָם וְתִדְעָל מֶלֶךְ גּוֹיִם' }], midrash: [{ source: 'רש"י על בראשית יד, א', note: 'מלך גוים. מקום יש ששמו גוים, על שם שנתקבצו שמה מכמה אמות ומקומות והמליכו איש עליהם ושמו תדעל' }] }, 499),
  463: () => edit(people, 'בנימן', o => { o.aliases = [...new Set([...(o.aliases || []), 'בנימין', 'בן אוני'])]; o.note = (o.note ? o.note + ' ' : '') + 'אמו קראה לו "בן אוני" (בראשית לה, יח). לפי המסורת נולד ביום פטירת רחל, י"א במרחשון — לא אומת.'; }, 463),
};
function addPlace(name, x, issue) { if (locate(places, name)) { log.push('קיים כבר: ' + name); return edit(places, name, o => { o.midrash = mergeArr(o.midrash, x.midrash); o.verses = mergeArr(o.verses, x.verses); }, issue); } append(places, NEWP(name, x)); mark(issue, name + ' (חדש)'); return true; }
const key = x => x && (x.ref || x.source || JSON.stringify(x));
function mergeArr(a, b) { const out = (a || []).slice(), seen = new Set(out.map(key)); (b || []).forEach(x => { if (!seen.has(key(x))) { seen.add(key(x)); out.push(x); } }); return out; }
function removeEntry(f, name, issue, why) { const loc = locate(f, name); if (!loc) return; write(f, loc, null); log.push('נמחק: ' + name + ' — ' + why);
  const s = get(f); SRC[f] = s.replace(new RegExp('"' + name.replace(/[()]/g, '\\$&') + '",?', 'g'), m => m.endsWith(',') ? '' : '').replace(/,\]/g, ']'); mark(issue, name + ' (נמחק)'); }
function mergeInto(f, from, into, issue) { const a = locate(f, from); if (!a) return; const A = a.obj;
  edit(f, into, o => { o.aliases = [...new Set([...(o.aliases || []), from, ...(A.aliases || [])])].filter(x => x !== o.name); for (const k of ['verses', 'midrash', 'academic']) o[k] = mergeArr(o[k], A[k]); });
  const b = locate(f, from); write(f, b, null); log.push('אוחד: ' + from + ' → ' + into); mark(issue, from + ' → ' + into); }

// ---- ריצה ----
const generic = [];
for (const it of ISS.sort((a, b) => a.number - b.number)) {
  const n = it.number; if (OVR[n] || MANUAL[n]) { if (MANUAL[n]) MANUAL[n](); continue; }
  const p = parse(it.body || ''); if (!p) continue; const f = GUIDE[p.guide]; if (!f) { log.push('⚠ #' + n + ' מדריך לא מוכר: ' + p.guide); continue; }
  const apply = o => {
    if (p.fields['כינויים']) o.aliases = [...new Set([...(o.aliases || []), ...p.fields['כינויים'].split(/,\s*/).map(x => x.replace(/\s*\(.*$/, '').trim())])].filter(x => x && x !== '—' && x !== o.name);
    if (p.fields['נחלה'] && p.fields['נחלה'] !== '—') o.region = p.fields['נחלה'].replace(/\s*\(.*$/, '').trim();
    if (p.fields['נחלת השבט — מקור'] && p.fields['נחלת השבט — מקור'] !== '—') o.tribeRefs = p.fields['נחלת השבט — מקור'];
    if (p.fields['אחים/אחיות']) { const add = p.fields['אחים/אחיות'].split(/,\s*/).filter(x => x !== 'אליהו'); o.siblings = [...new Set([...(o.siblings || []), ...add])]; }
    o.verses = mergeArr(o.verses, p.tanakh);
    o.midrash = mergeArr(o.midrash, p.chazal.filter(x => !(SKIP_CHAZAL[n] || []).includes(x.source)));
    if (p.extra) o.midrash = mergeArr(o.midrash, [{ source: 'מקורות נוספים (הצעת משתמש)', note: p.extra }]);
  };
  if (p.kind === 'הצעת ערך חדש' && !locate(f, p.name)) { const o = NEWP(p.name, { cat: f === places ? 'lands' : undefined }); apply(o); append(f, o); mark(n, p.name + ' (חדש)'); }
  else if (edit(f, p.name, apply, n)) generic.push('#' + n + ' ' + p.name + ': +' + p.tanakh.length + ' פסוקים, +' + p.chazal.length + ' מקורות' + (Object.keys(p.fields).length ? ', שדות: ' + Object.keys(p.fields).join('/') : ''));
}
edit(places, 'מחניים', o => { o.tribes = ['גד']; o.tribeRefs = 'גד: יהושע כא לח'; o.region = 'גד'; });   // #489: ממטה גד (יהושע כא, לח)
if (!DRY) for (const [f, s] of Object.entries(SRC)) fs.writeFileSync(f, s);
fs.writeFileSync('_עבודה/out/suggestions-700.json', JSON.stringify(done, null, 1));
console.log(generic.join('\n')); console.log(log.join('\n')); console.log('issues handled:', Object.keys(done).length, DRY ? '(dry)' : '');
