#!/usr/bin/env node
// 6.10.5 (30/11/2026) — מדריך האישים: #543 (אביחיל), #544 (מלכה), #542 (בלדד).
//   #543: הכרטיס "אביחיל" ערבב שלושה אישים. מעכשיו: כרטיס הבחנה + כרטיס לכל אחד —
//         אביחיל אבי צוריאל (במדבר ג, לה), אביחיל בן חורי (דברי הימים א ה, יד), אביחיל אבי אסתר (אסתר ב, טו; ט, כט).
//   #544: מלכה בת הרן (בראשית יא, כט) נרשמה בטעות כבת אביחיל — הקשר הוסר משני הצדדים.
//   #542: בלדד — "בלדד השוחי", רעו של איוב.
// אחרי הסקריפט: node _עבודה/scripts/family-links-661.js (קישורים הדדיים).
//   node _עבודה/scripts/reports-6105.js
'use strict';
const fs = require('fs');
const F = 'guides/people/data/people-data.js';
let s = fs.readFileSync(F, 'utf8');
function span(id) {
  const k = s.indexOf('{"id":' + JSON.stringify(id) + ',');
  if (k < 0) throw new Error('אין ' + id);
  let end = s.indexOf('\n', k); if (end < 0) end = s.length;
  let line = s.slice(k, end), tail = '';
  if (line.endsWith(',')) { tail = ','; line = line.slice(0, -1); }
  return { k, end, o: JSON.parse(line), tail };
}
function edit(id, fn) { const x = span(id); fn(x.o); s = s.slice(0, x.k) + JSON.stringify(x.o) + x.tail + s.slice(x.end); }
function addAfter(id, entries) {
  const x = span(id);
  const add = entries.filter(e => !s.includes('"id":' + JSON.stringify(e.id) + ',')).map(e => JSON.stringify(e)).join(',\n');
  if (!add) return;
  s = s.slice(0, x.end) + (x.tail ? '' : ',') + '\n' + add + (x.tail ? ',' : '') + s.slice(x.end);
}
const base = { aliases: [], gender: 'ז', mother: '', spouses: [], siblings: [], roles: [], birthPlace: '', dwelling: '', deathPlace: '', burialPlace: '', age: '', midrash: [], academic: [] };

// #543 אביחיל
const A1 = 'אביחיל אבי צוריאל', A2 = 'אביחיל בן חורי', A3 = 'אביחיל אבי אסתר';
let verses = {};
edit('p1526', o => {
  for (const v of o.verses || []) verses[v.ref] = v.text;
  o.cat = 'bamidbar'; o.era = ''; o.father = ''; o.children = []; o.roles = ['שם משותף'];
  o.note = 'שם משותף לכמה אישים שונים בתנ״ך. האישים עצמם: ' + [A1, A2, A3].join(' · ');
  o.verses = []; delete o.relIds;
});
addAfter('p1526', [
  { ...base, id: 'p1526a', name: A1, cat: 'bamidbar', era: 'יציאת מצרים ודור המדבר', father: '', children: ['צוריאל'], tribe: 'לוי',
    note: 'אבי צוריאל, נשיא בית אב למשפחות מררי (במדבר ג, לה).', verses: [{ ref: 'במדבר ג, לה', text: verses['במדבר ג, לה'] || '' }] },
  { ...base, id: 'p1526b', name: A2, cat: 'divreihayamim', era: '', father: 'חורי', children: [], tribe: 'גד',
    note: 'מבני גד שישבו בבשן ובגלעד (דברי הימים א ה, יד).', verses: [{ ref: 'דברי הימים א ה, יד', text: verses['דברי הימים א ה, יד'] || '' }] },
  { ...base, id: 'p1526c', name: A3, cat: 'esther', era: 'גלות בבל ופרס', father: '', children: ['אסתר בת אביחיל'], tribe: 'בנימין',
    note: 'אבי אסתר המלכה, דודו של מרדכי (אסתר ב, טו).', verses: ['אסתר ב, טו', 'אסתר ט, כט'].map(r => ({ ref: r, text: verses[r] || '' })) },
]);
// אסתר: האב הוא אביחיל אבי אסתר; צוריאל: האב הוא אביחיל אבי צוריאל
// (סדר השדות משתנה בין רשומות — מאתרים לפי השם ולוקחים את ה-id מתחילת השורה)
const idOf = name => { const i = s.indexOf('"name":' + JSON.stringify(name) + ','); if (i < 0) return null; const st = s.lastIndexOf('\n', i) + 1; const m = /^\{"id":"([^"]+)"/.exec(s.slice(st, i)); return m && m[1]; };
// חורי (דברי הימים א ה, יד) הוא אבי אביחיל בן חורי, לא של כרטיס ההבחנה
{ const h = idOf('חורי'); if (h) edit(h, o => { o.children = (o.children || []).map(c => c === 'אביחיל' ? A2 : c); if (o.relIds) delete o.relIds.children; }); }
for (const [name, father] of [['אסתר בת אביחיל', A3], ['צוריאל', A1]]) {
  const m = [null, idOf(name)];
  if (m[1]) edit(m[1], o => { o.father = father; if (o.mother === 'אביחיל') o.mother = ''; if (o.relIds) { delete o.relIds.father; delete o.relIds.mother; } });
}
// #544 מלכה בת הרן: לא בת אביחיל
edit('p0097', o => { if (o.mother === 'אביחיל') o.mother = ''; if (o.relIds) delete o.relIds.mother; });
// #542 בלדד
edit('p0439', o => {
  if (!o.aliases.includes('בלדד השוחי')) o.aliases.push('בלדד השוחי');
  o.roles = ['רעו של איוב']; o.note = o.note || 'אחד משלושת רעי איוב שבאו לנחמו (איוב ב, יא).';
});
fs.writeFileSync(F, s);
console.log('עודכנו: אביחיל (הבחנה + 3 כרטיסים), אסתר, צוריאל, מלכה, בלדד');
