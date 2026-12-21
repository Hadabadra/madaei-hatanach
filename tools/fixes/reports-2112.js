#!/usr/bin/env node
/* 21/12/2026 — הפרדת אישים שונים שאוחדו בכרטיס אחד (#1113 חגי, #1110 מנחם/גדי), ופסוקים שנכנסו לכרטיס בגלל התאמת תת-מחרוזת.
   הרצה חד-פעמית: node tools/fixes/reports-2112.js <verses.json>. לא משנה כרטיס שכבר תוקן. */
'use strict';
const fs = require('fs'), path = require('path'), F = path.join(__dirname, '../../guides/people/data/people-data.js');
const V = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
let s = fs.readFileSync(F, 'utf8');
function end(k){ let d = 0, q = false; for (let i = k; i < s.length; i++){ const c = s[i]; if (q){ if (c === '\\') i++; else if (c === '"') q = false; } else if (c === '"') q = true; else if (c === '{') d++; else if (c === '}' && !--d) return i + 1; } return -1; }
// הליטרל שהשדה id שלו הוא זה — גם כשהשדה אינו הראשון: הולכים אחורה עד הסוגר שעוטף אותו
function span(id){ const at = s.search(new RegExp('"id":\\s*"' + id + '"')); if (at < 0) throw new Error(id);
  for (let k = s.lastIndexOf('{', at); k >= 0; k = s.lastIndexOf('{', k - 1)){ const e = end(k); if (e > at){ try { if (JSON.parse(s.slice(k, e)).id === id) return [k, e]; } catch(x){} } } throw new Error(id); }
const get = id => { const p = span(id); return JSON.parse(s.slice(p[0], p[1])); };
const set = o => { const p = span(o.id); s = s.slice(0, p[0]) + JSON.stringify(o) + s.slice(p[1]); };
const addAfter = (id, o) => { if (s.indexOf('"id":"' + o.id + '"') >= 0) return; const p = span(id); s = s.slice(0, p[1]) + ',\n' + JSON.stringify(o) + s.slice(p[1]); };
const N = n => '([#' + n + '](https://github.com/Hadabadra/madaei-hatanach/issues/' + n + '))';
const blank = { gender: 'ז', father: '', mother: '', spouses: [], children: [], siblings: [], roles: [], tribe: '', birthPlace: '', dwelling: '', deathPlace: '', burialPlace: '', age: '', note: '', verses: [], midrash: [], academic: [], expanded: false };
const v = ref => ({ ref, text: V[ref] });

// חגי הנביא (p0348 — המזהה שקישורי התקופות והדורות מפנים אליו) מול חגי בן גד
const hg = get('p0348');
if (hg.father){
  const gen = hg.verses.filter(x => /^בראשית/.test(x.ref));
  addAfter('p0348', Object.assign({ id: 'p2150', era: 'שבטי ישראל', name: 'חגי בן גד', cat: 'sefer-bereshit', aliases: ['חגי'] }, blank, { father: 'גד בן יעקב', mother: hg.mother, tribe: 'גד',
    roles: ['מיורדי מצרים', 'אבי משפחת החגי'], note: 'מבני גד שירדו למצרים, וממנו משפחת החגי שנמנתה בערבות מואב. שמו בחיריק (חַגִּי), ואינו חגי הנביא (חַגַּי). הופרד לפי דיווח ' + N(1113) + '.',
    verses: gen.concat([v('במדבר כו, טו')]), relIds: hg.relIds }));
  Object.assign(hg, { cat: 'treasar', father: '', mother: '', roles: ['נביא'], aliases: ['חגי הנביא'], relIds: {},
    note: 'מנביאי שיבת ציון. בשנת שתיים לדריוש ניבא לזרובבל וליהושע הכהן הגדול לחדש את בניין הבית. שמו בפתח (חַגַּי), ואינו חגי בן גד בן יעקב. הופרד לפי דיווח ' + N(1113) + '.',
    verses: hg.verses.filter(x => !/^בראשית/.test(x.ref)).concat([v('עזרא ה, א'), v('עזרא ו, יד')]) });
  set(hg);
  for (const id of ['p1358', 'p2117']){ const o = get(id); o.children = o.children.map(c => c === 'חגי' ? 'חגי בן גד' : c); o.relIds.children = o.relIds.children.map(c => c === 'p0348' ? 'p2150' : c); set(o); }
}
// גדי בן סוסי המרגל מול גדי אבי מנחם מלך ישראל; נחם (דה״א ד) שקיבל את פסוקי מנחם
const gd = get('p1131');
if (gd.children.length){
  const isK = x => /^מלכים ב טו/.test(x.ref);
  addAfter('p1131', Object.assign({ id: 'p2151', era: 'תקופת המלכים ובית ראשון', name: 'גדי (אבי מנחם)', cat: 'melachim', aliases: ['גדי'] }, blank, { children: ['מנחם'],
    note: 'אביו של מנחם מלך ישראל, ונזכר רק בשם בנו. אינו גדי בן סוסי, המרגל משבט מנשה, שקדם לו במאות שנים. הופרד לפי דיווח ' + N(1110) + '.', verses: gd.verses.filter(isK), relIds: { children: ['p1911'] } }));
  gd.children = []; delete gd.relIds.children; gd.roles = ['מרגל', 'נשיא למטה מנשה']; gd.verses = gd.verses.filter(x => /^במדבר/.test(x.ref));
  gd.note = 'מן המרגלים ששלח משה, למטה יוסף למטה מנשה. אינו גדי אביו של מנחם מלך ישראל. הופרד לפי דיווח ' + N(1110) + '.'; set(gd);
  const d = get('p1131d'); d.disambig = ['p1131', 'p2151']; d.note = 'שם משותף ל-2 אישים שונים בתנ״ך: גדי בן סוסי המרגל, וגדי אבי מנחם מלך ישראל.'; set(d);
  const nh = get('p0463'), mn = get('p1911'), kv = nh.verses.filter(isK);
  kv.concat([v('מלכים ב טו, כב')]).forEach(x => { if (!mn.verses.some(y => y.ref === x.ref)) mn.verses.push(x); });
  const num = r => { const t = r.split(', ')[1]; return [...t].reduce((a, c) => a + ({ א:1,ב:2,ג:3,ד:4,ה:5,ו:6,ז:7,ח:8,ט:9,י:10,כ:20 }[c] || 0), 0); }; mn.verses.sort((a, b) => num(a.ref) - num(b.ref));
  mn.father = 'גדי (אבי מנחם)'; mn.relIds.father = 'p2151'; mn.aliases = ['מנחם בן גדי']; set(mn);
  nh.father = ''; nh.relIds = {}; nh.verses = nh.verses.filter(x => !isK(x)); nh.note = 'נזכר ברשימות שבט יהודה: ״אחות נחם״.'; set(nh);
}
// מגדיאל אלוף אדום אינו גדיאל המרגל
const gl = get('p0320');
if (gl.aliases.includes('מגדיאל')){
  if (!/"name":"מגדיאל"/.test(s)) addAfter('p0320', Object.assign({ id: 'p2152', era: 'אבותינו ואמותינו', name: 'מגדיאל', cat: 'sefer-bereshit', aliases: ['אלוף מגדיאל'] }, blank, { roles: ['מאלופי אדום'], note: 'מאלופי עשו, למשפחותם ולמקומותם.', verses: gl.verses.filter(x => !/^במדבר/.test(x.ref)), midrash: gl.midrash }));
  gl.aliases = []; gl.verses = gl.verses.filter(x => /^במדבר/.test(x.ref)); gl.midrash = []; gl.era = 'יציאת מצרים ודור המדבר'; gl.roles = ['מרגל', 'נשיא למטה זבולון']; gl.note = 'מן המרגלים ששלח משה, למטה זבולון.'; set(gl);
}
fs.writeFileSync(F, s); console.log('נכתב');
