#!/usr/bin/env node
// 6.10.6 (30/11/2026) — #535: "הר שעיר" ערבב שני מקומות. הכרטיס הקיים הוא הר שעיר שבאדום (בראשית לו, ח),
// ושיוך השבט "יהודה" שבו שגוי — הוא שייך להר שעיר שבגבול נחלת יהודה (יהושע טו, י), שמקבל כרטיס משלו.
//   node _עבודה/scripts/reports-6106.js
'use strict';
const fs = require('fs');
const F = 'guides/places/data/places.js';
let s = fs.readFileSync(F, 'utf8');
const k = s.indexOf('{"name":"הר שעיר",'); if (k < 0) throw new Error('אין הר שעיר');
let end = s.indexOf('\n', k), line = s.slice(k, end), tail = '';
if (line.endsWith(',')) { tail = ','; line = line.slice(0, -1); }
const o = JSON.parse(line);
delete o.tribes; delete o.tribeRefs;
o.methods[0].explanation = 'הר בארץ אדום שבו התיישב עשו, הנקרא גם הוא אדום. אין לבלבל עם הר שעיר שבגבול נחלת יהודה (יהושע טו, י).';
const judah = { name: 'הר שעיר (גבול יהודה)', cat: 'mountains', aliases: [], tribes: ['יהודה'], tribeRefs: 'יהודה: יהושע טו, י',
  methods: [{ label: 'על המקום', confidence: 'ודאי', explanation: 'הר בגבול הצפוני של נחלת יהודה, בין בעלה (קרית יערים) לכסלון. אינו הר שעיר שבאדום.' }],
  verses: [{ ref: 'יהושע טו, י', text: 'ונסב הגבול מבעלה ימה אל הר שעיר ועבר אל כתף הר יערים מצפונה היא כסלון וירד בית שמש ועבר תמנה' }],
  midrash: [], academic: [] };
const add = s.includes('"name":"הר שעיר (גבול יהודה)"') ? '' : (tail ? '' : ',') + '\n' + JSON.stringify(judah) + (tail ? ',' : '');
s = s.slice(0, k) + JSON.stringify(o) + tail + add + s.slice(end);
fs.writeFileSync(F, s);
console.log('הר שעיר: הוסר שיוך יהודה; נוסף "הר שעיר (גבול יהודה)"');
