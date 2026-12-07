// גאונים וסבוראים: קשרי אב–בן מתוך השמות שבאגרת רב שרירא, וחיבורים (#749, #733).
// אב–בן: ערך בשם ״רב X בר רב Y״ שיש גם ערך ״רב Y״ (או ״רב Y גאון״) — מקושרים בשני הכיוונים,
// והמקור = פסקת האגרת של ערך הבן. חיבורים — רק ייחוסים מקובלים, עם המקור. הרצה חוזרת אינה מכפילה.
const fs = require('fs'), path = require('path'), vm = require('vm');
const F = path.join(__dirname, '../../guides/amoraim/data/amoraim-data.js');
let s = fs.readFileSync(F, 'utf8');
const ctx = { window: {}, document: {} }; vm.createContext(ctx); vm.runInContext(s + ';this.__D=DATA;', ctx);
const D = ctx.__D, G = D.filter(e => e.cat === 'geonim' || e.cat === 'savoraim');
const byName = n => G.find(e => e.name === n || e.name === n + ' גאון' || (e.aliases || []).includes(n));
const para = e => { const m = JSON.stringify(e.methods || '').match(/אגרת רב שרירא גאון, פסקה (\d+)/) || (e.src || '').match(/(\d+)$/); return m ? `אגרת רב שרירא גאון, פסקה ${m[1]}` : 'אגרת רב שרירא גאון'; };
const edits = new Map(); const touch = e => { if (!edits.has(e.name)) edits.set(e.name, e); return e; };
const addRel = (e, r) => { e.relations = e.relations || []; if (!e.relations.some(x => x.type === r.type && x.name === r.name)) { e.relations.push(r); touch(e); return 1; } return 0; };
let rels = 0, works = 0;
for (const e of G) {
  const m = e.name.match(/^רב (.+?) בר רב (.+?)(?: גאון)?$/); if (!m) continue;
  const f = byName('רב ' + m[2]); if (!f || f === e) continue;
  const src = para(e);
  rels += addRel(e, { type: 'אב', name: f.name, source: src }) + addRel(f, { type: 'בן', name: e.name, source: src });
}
// קשרים מפורשים נוספים
const X = [
  ['רב שרירא גאון', 'בן', 'רב האי גאון', 'אגרת רב שרירא גאון, פסקה 134'],
  ['רב האי גאון', 'אב', 'רב שרירא גאון', 'אגרת רב שרירא גאון, פסקה 134'],
  ['רב האי גאון', 'חותן', 'רב שמואל בן חפני גאון', 'ספרות המחקר'],
  ['רב שמואל בן חפני גאון', 'חתן', 'רב האי גאון', 'ספרות המחקר'],
];
for (const [a, t, b, src] of X) { const e = byName(a), f = byName(b); if (e && f) rels += addRel(e, { type: t, name: f.name, source: src }); }
const W = {
  'רב שרירא גאון': ['אגרת רב שרירא גאון — תולדות החכמים מימי המשנה ועד ימיו', 'תשובות רבות (חלקן יחד עם רב האי בנו)'],
  'רב האי גאון': ['משפטי שבועות', 'ספר המקח והממכר', 'תשובות רבות'],
  'רב סעדיה גאון': ['האמונות והדעות', 'תפסיר — תרגום התורה לערבית', 'סידור רב סעדיה גאון', 'האגרון'],
  'רב עמרם גאון': ['סדר רב עמרם גאון — סדר התפילה השלם הראשון (אגרת רב שרירא גאון, פסקה 128)'],
  'רב עמרם בר רב ששנא': ['סדר רב עמרם גאון — סדר התפילה השלם הראשון (אגרת רב שרירא גאון, פסקה 128)'],
  'רב יהודאי גאון': ['הלכות פסוקות (אגרת רב שרירא גאון, פסקה 119)'],
  'רב אחאי משבחא': ['שאילתות (אגרת רב שרירא גאון, פסקה 115)'],
  'רב שמואל בן חפני גאון': ['פירוש לתורה בערבית', 'תשובות וספרי הלכה'],
  'רב שמעון קיירא': ['הלכות גדולות (ייחוס מסורתי ומחקרי)'],
};
for (const [n, list] of Object.entries(W)) { const e = byName(n); if (!e) continue; e.works = e.works || []; for (const w of list) if (!e.works.includes(w)) { e.works.push(w); works++; touch(e); } }
// כתיבה: כל ערך בשורה אחת
for (const [name, e] of edits) {
  const re = new RegExp('^\\{"name":' + JSON.stringify(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ',.*$', 'm');
  if (!re.test(s)) { console.log('לא נמצאה שורה:', name); continue; }
  s = s.replace(re, () => JSON.stringify(e) + (s.match(re)[0].trim().endsWith(',') ? ',' : ''));
}
fs.writeFileSync(F, s);
console.log(`קשרים חדשים: ${rels}, חיבורים: ${works}, ערכים שעודכנו: ${edits.size}`);
