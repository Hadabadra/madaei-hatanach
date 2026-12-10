// #893/#894 — ״יהודה בן יהואש״ ו״יהודה בן יואש״ אינם אנשים: ״אמציהו מלך יהודה בן יואש״ (מל״ב יד, יג; דה״ב כה, כג).
// מוחק את שני הכרטיסים, מעביר את הפסוקים לאמציהו (אם חסרים שם), ומסיר הפניות אליהם. אידמפוטנטי.
const fs = require('fs');
const F = 'guides/people/data/people-data.js';
let lines = fs.readFileSync(F, 'utf8').split('\n');
const BAD = ['יהודה בן יהואש', 'יהודה בן יואש'];
const parse = l => JSON.parse(l.replace(/,$/, ''));
const idx = n => lines.findIndex(l => l.startsWith('{') && l.includes('"name":' + JSON.stringify(n) + ','));
const ai = idx('אמציהו'); if (ai < 0) throw 'אמציהו לא נמצא';
const am = parse(lines[ai]); am.verses = am.verses || [];
const badIds = [];
for (const n of BAD){
  const i = idx(n); if (i < 0) continue;
  const e = parse(lines[i]); badIds.push(e.id);
  for (const v of e.verses || []) if (!am.verses.some(x => x.ref === v.ref)) am.verses.push(v);
  lines[i] = null;
}
lines[ai] = JSON.stringify(am) + (lines[ai].trim().endsWith(',') ? ',' : '');
lines = lines.filter(l => l !== null);
// הפניות לשמות או למזהים שנמחקו (רשימות ילדים/אחים/כרטיסי ״ראו גם״)
let refs = 0;
lines = lines.map(l => {
  if (!l.startsWith('{')) return l;
  let s = l;
  for (const n of BAD) s = s.split('"' + n + '",').join('').split(',"' + n + '"').join('').split('["' + n + '"]').join('[]');
  for (const id of badIds) s = s.split('"' + id + '",').join('').split(',"' + id + '"').join('').split('["' + id + '"]').join('[]');
  if (s !== l) refs++;
  return s;
});
fs.writeFileSync(F, lines.join('\n'));
console.log('removed', badIds.length, 'cards; verses on אמציהו:', am.verses.length, '; lines with refs cleaned:', refs);
