// מחיל את tools/geonim/iggeret-geonim.js על guides/amoraim/data/amoraim-data.js (#749, #756).
// מוסיף רק שמות שאינם קיימים (לפי שם וכינויים), ומעשיר ערכים קיימים פעם אחת בלבד.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { NEW, NEW_LATER, ENRICH, SRC } = require('./iggeret-geonim.js');
const F = path.join(__dirname, '../../guides/amoraim/data/amoraim-data.js');
let s = fs.readFileSync(F, 'utf8');
const ctx = { window: {}, document: {} }; vm.createContext(ctx);
vm.runInContext(s + ';this.__D=DATA;', ctx);
const D = ctx.__D;
const known = new Set(); D.forEach(d => { known.add(d.name); (d.aliases || []).forEach(a => known.add(a)); });
const CENT = { 5: 'החמישית', 6: 'השישית', 7: 'השביעית', 8: 'השמינית', 9: 'התשיעית', 10: 'העשירית', 11: 'האחת עשרה' };
const ISSUE = '[#749](https://github.com/Hadabadra/madaei-hatanach/issues/749)';
const ce = se => se - 311;
// שנים משוערות לפי סדר האגרת, לשיוך למאה כשאין שנה מפורשת
const GUESS_CE = { 112: 600, 113: 640, 114: 700, 115: 740, 116: 770, 117: 785, 119: 720, 120: 790, 127: 815, 128: 850, 129: 905, 130: 935, 133: 965, 111: 520, 110: 500 };
let added = 0, enriched = 0; const lines = [];
for (const [name, cat, place, se, what, dur, para, expl, aliases] of NEW) {
  if (known.has(name) || aliases.some(a => known.has(a))) continue;
  const year = se ? ce(se) : GUESS_CE[para];
  const c = Math.floor((year - 1) / 100) + 1;
  const era = cat === 'savoraim' ? 'תקופת הסבוראים' : 'תקופת הגאונים';
  const when = se ? ` ${what === 'נפטר' ? 'נפטר' : what === 'החל' ? 'מלך' : what} בשנת ${se} לשטרות (בערך ${year}).` : '';
  const span = dur ? ` כיהן ${dur}.` : '';
  const role = cat === 'savoraim' ? 'סבורא' : `גאון — ראש ישיבת ${place.split(' ')[0]}`;
  lines.push(JSON.stringify({ name, cat, aliases, role, dor: `${era} — המאה ${CENT[c]}`, place, mentions: 0, inMishnah: false,
    methods: [{ explanation: `${expl}${when}${span} (${SRC}, פסקה ${para}${se ? '' : '; השנה משוערת לפי סדר האגרת'}) ${ISSUE}` }], src: `${SRC} ${para}` }));
  known.add(name); added++;
}
for (const [name, cat, place, when, expl] of NEW_LATER) {
  if (known.has(name)) continue;
  lines.push(JSON.stringify({ name, cat, aliases: [], role: `גאון — ראש ישיבת ${place}`, dor: 'תקופת הגאונים — המאה האחת עשרה', place, mentions: 0, inMishnah: false,
    methods: [{ explanation: `${expl} (${when}) ${ISSUE}` }] }));
  known.add(name); added++;
}
// העשרה: עריכה בשורה של הערך עצמו (שורה אחת לכל ערך בקובץ)
const out = s.split('\n').map(line => {
  const m = line.match(/^\{"name":"([^"]+)","cat":"(geonim|savoraim)"/);
  if (!m || !ENRICH[m[1]]) return line;
  const e = ENRICH[m[1]], obj = JSON.parse(line.replace(/,\s*$/, ''));
  const tag = `(${SRC}, פסקה ${e.para})`;
  if ((obj.methods[0].explanation || '').includes(tag)) return line;
  obj.methods[0].explanation += ` ${e.add} ${tag} ${ISSUE}`;
  if (e.aliases) obj.aliases = [...new Set([...(obj.aliases || []), ...e.aliases])];
  enriched++;
  return JSON.stringify(obj) + (line.trim().endsWith(',') ? ',' : '');
});
s = out.join('\n');
if (lines.length) {
  const end = s.indexOf('\n];', s.indexOf('const DATA'));
  let head = s.slice(0, end).replace(/\s+$/, '');
  if (!head.endsWith(',') && !head.endsWith('[')) head += ',';
  s = head + '\n' + lines.join(',\n') + ',' + s.slice(end);
}
fs.writeFileSync(F, s);
console.log(`נוספו ${added}, הועשרו ${enriched}`);
