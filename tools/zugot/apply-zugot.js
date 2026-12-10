// 6.27.0 (#882) — חמשת הזוגות (אבות א, ד–יב; חגיגה ב, ב) בקטגוריית ״הזוגות ובתי המדרש״ של אנשי התלמוד.
// לא מעביר את הערכים מקטגוריה — מוסיף xcats:['schools'] (מופיעים גם בתנאים), ושורת ״זוג״.
// ״הראשונים היו נשיאים, ושניים להם אבות בית דין״ (חגיגה ב, ב). אידמפוטנטי.
const fs = require('fs');
const F = 'guides/amoraim/data/amoraim-data.js';
const ZUGOT = [
  ['יוסי בן יועזר איש צרידה', 1, 'נשיא', 'אבות א, ד'], ['יוסי בן יוחנן איש ירושלים', 1, 'אב בית דין', 'אבות א, ד–ה'],
  ['יהושע בן פרחיה', 2, 'נשיא', 'אבות א, ו'], ['ניתאי הארבלי', 2, 'אב בית דין', 'אבות א, ו–ז'],
  ['יהודה בן טבאי', 3, 'נשיא', 'אבות א, ח'], ['שמעון בן שטח', 3, 'אב בית דין', 'אבות א, ח–ט'],
  ['שמעיה (2)', 4, 'נשיא', 'אבות א, י'], ['אבטליון', 4, 'אב בית דין', 'אבות א, י–יא'],
  ['מנחם', 5, 'אב בית דין לפני שמאי (״יצא מנחם, נכנס שמאי״)', 'חגיגה ב, ב'],
  ['הלל הזקן (2)', 5, 'נשיא', 'אבות א, יב'], ['שמאי (2)', 5, 'אב בית דין', 'אבות א, טו'],
];
const ORD = ['', 'הראשון', 'השני', 'השלישי', 'הרביעי', 'החמישי'];
let s = fs.readFileSync(F, 'utf8'), n = 0, miss = [];
for (const [name, z, role, ref] of ZUGOT){
  const key = '{"name":' + JSON.stringify(name) + ',';
  const i = s.indexOf(key); if (i < 0){ miss.push(name); continue; }
  const j = s.indexOf('\n', i); let line = s.slice(i, j); const comma = line.endsWith(',');
  const e = JSON.parse(comma ? line.slice(0, -1) : line);
  e.xcats = Array.from(new Set([...(e.xcats || []), 'schools']));
  e.zug = 'הזוג ' + ORD[z] + ' — ' + role + (z === 3 ? ' (ויש אומרים להפך — חגיגה טז ע״ב)' : '') + ' · ' + ref + '; חגיגה ב, ב';
  if (!e.role || e.role === 'תנא') e.role = 'מן הזוגות — ' + role;
  if (!e.dor) e.dor = 'ימי הזוגות';
  line = JSON.stringify(e) + (comma ? ',' : ''); s = s.slice(0, i) + line + s.slice(j); n++;
}
// תווית הקטגוריה
s = s.replace(/\{"id":"schools","num":"א","label":"[^"]*","blurb":"[^"]*"/,
  '{"id":"schools","num":"א","label":"הזוגות ובתי המדרש","blurb":"חמשת הזוגות — נשיא ואב בית דין בכל דור, מיוסי בן יועזר ויוסי בן יוחנן ועד הלל ושמאי — ובתי המדרש של הלל ושמאי."');
fs.writeFileSync(F, s);
console.log('zugot:', n, 'updated', miss.length ? 'missing: ' + miss.join(', ') : '');
