#!/usr/bin/env node
// 6.10.3 (30/11/2026) — מדריך הצומח: #527 (ספיחים) ו-#528 (דודאים).
//   #527: "ספיחים" נוסף בסריקת המשנה כאילו הוא צמח. הוא אינו מין צמח אלא מה שצומח מאליו מזרע שנפל
//         (ויקרא כה, ה; ספיחי שביעית) — הכרטיס נשאר כמושג, עם הסבר נכון ופסוק.
//   #528: הכינוי "דודא" משך לכרטיס הדודאים מופעים של "דודא" = סיר (בבא מציעא ע ע"א ולעז רש"י שם).
//         הוסרו שני המקורות והכינוי.
//   node _עבודה/scripts/reports-6103c.js
'use strict';
const fs = require('fs');
const F = 'guides/flora/data/flora-data.js';
let s = fs.readFileSync(F, 'utf8');
const done = [];

// #527 ספיחים — שורת JSON אחת
{
  const k = s.indexOf('{"name":"ספיחים",');
  if (k < 0) throw new Error('אין ספיחים');
  let end = s.indexOf('\n', k), line = s.slice(k, end), tail = '';
  if (line.endsWith(',')) { tail = ','; line = line.slice(0, -1); }
  const o = JSON.parse(line);
  o.methods = [{ label: 'מושג, לא מין צמח', confidence: 'ודאי',
    explanation: 'ספיחים אינם צמח מסוים. כך נקרא כל מה שצומח מאליו, בלי זריעה, מזרע שנפל בקציר הקודם. נזכרים בעיקר בהלכות שביעית ("ספיחי שביעית", משנה שביעית ט, א).' }];
  o.verses = [{ ref: 'ויקרא כה, ה', text: 'את ספיח קצירך לא תקצור ואת ענבי נזירך לא תבצר שנת שבתון יהיה לארץ' }];
  delete o.src;
  s = s.slice(0, k) + JSON.stringify(o) + tail + s.slice(end);
  done.push('ספיחים');
}

// #528 דודאים — הערך כתוב בכמה שורות; מסירים את שני המקורות ואת הכינוי במחרוזת
for (const re of [
  /,?\{"source":"רש\\"י על בבא מציעא ע ע\\"א","note":"לעז רש״י: ילדייר[\s\S]{0,200}?\(אוצר לעזי רש״י\)"\}/,
  /,?\{"source":"בבלי, בבא מציעא ע ע\\"א","note":"אמר ליה ההוא דודא[\s\S]{0,300}?לערך זה\)"\}/,
]) {
  if (!re.test(s)) throw new Error('לא נמצא: ' + re);
  s = s.replace(re, '');
}
// הכינוי יושב בסוף הערך (aliases:["דודא"]), אחרי כל המקורות; מחליפים רק את המופע שבתוך ערך הדודאים
const st = s.indexOf('name:"דודאים"'), en = s.indexOf('{name:"', st + 10);
const seg = s.slice(st, en < 0 ? s.length : en);
if (!seg.includes('aliases:["דודא"]')) throw new Error('הכינוי "דודא" לא נמצא');
s = s.slice(0, st) + seg.replace('aliases:["דודא"]', 'aliases:[]') + s.slice(st + seg.length);
done.push('דודאים');

fs.writeFileSync(F, s);
console.log('עודכנו: ' + done.join(', '));
