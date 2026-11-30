#!/usr/bin/env node
// מוחק מ-ROADMAP פריטים שכבר בוצעו (מסומנים ✅), לפי הנחיית בעלת הפרויקט (30/11/2026):
// "מה שבוצע — לציין ביומן השינויים ולמחוק מהתכנון". הפריטים האלה כבר מתועדים ב-CHANGELOG
// בגרסה שבה שוחררו, ולכן כאן רק מוחקים.
// נמחקים: פריט רשימה עליון שמתחיל ב-✅ (עם שורות ההמשך המוזחות שלו), פסקה שמתחילה ב-✅,
// ופרק "### ✅ ..." שלם. פריט שרק חלק ממנו סומן ✅ (למשל "✅ שלב א׳") נשאר — הוא עוד פתוח.
//   node tools/roadmap-prune-done.js ROADMAP.md
'use strict';
const fs = require('fs');
const file = process.argv[2] || 'ROADMAP.md';
const lines = fs.readFileSync(file, 'utf8').split('\n');
const out = []; const removed = [];
let skip = null; // 'item' | 'para' | 'section'
for (const l of lines) {
  if (skip === 'section') { if (/^#{1,3} /.test(l)) skip = null; else continue; }
  if (skip === 'item') { if (/^\s+\S/.test(l)) continue; skip = null; }
  if (skip === 'para') { if (l.trim() !== '') continue; skip = null; }
  if (/^### ✅/.test(l)) { skip = 'section'; removed.push(l); continue; }
  if (/^\* ✅/.test(l)) { skip = 'item'; removed.push(l); continue; }
  if (/^✅ /.test(l)) { skip = 'para'; removed.push(l); continue; }
  out.push(l);
}
fs.writeFileSync(file, out.join('\n').replace(/\n{3,}/g, '\n\n'));
console.log(`${file}: נמחקו ${removed.length} פריטים שבוצעו (${lines.length} → ${out.length} שורות)`);
