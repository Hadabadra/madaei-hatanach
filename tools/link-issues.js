#!/usr/bin/env node
// הופך הפניות "#123" ביומן השינויים לקישור מלא לגיטהאב: [#123](https://github.com/<repo>/issues/123)
// (בקשת בעלת הפרויקט 30/11/2026: כל תיקון מהגיט מצוין ביומן עם קישור, לא רק מספר).
// GitHub מפנה אוטומטית מ-/issues/N ל-/pull/N, כך שהקישור נכון גם ל-PR.
// לא נוגע בהפניה שכבר בתוך קישור, בעוגן של כתובת (#section) או ב"שם-ריפו#N" (הפניה לריפו אחר).
//   node tools/link-issues.js CHANGELOG.md Hadabadra/madaei-hatanach
'use strict';
const fs = require('fs');
const [file, repo] = process.argv.slice(2);
if (!file || !/^[\w.-]+\/[\w.-]+$/.test(repo || '')) {
  console.error('שימוש: node tools/link-issues.js <קובץ> <owner/repo>');
  process.exit(1);
}
const src = fs.readFileSync(file, 'utf8');
let n = 0;
// בכל שורה: מדלגים על קטעים שכבר קישור [..](..) או כתובת, ומקשרים רק #מספר חופשי
const out = src.split('\n').map(line => line.replace(
  /(\[[^\]]*\]\([^)]*\)|https?:\/\/\S+|`[^`]*`)|(^|[^\w/\[#-])#(\d{1,5})\b/g,
  (m, skip, pre, num) => {
    if (skip) return skip;
    n++;
    return `${pre}[#${num}](https://github.com/${repo}/issues/${num})`;
  })).join('\n');
if (out !== src) fs.writeFileSync(file, out);
console.log(`${file}: ${n} הפניות קושרו ל-${repo}`);
