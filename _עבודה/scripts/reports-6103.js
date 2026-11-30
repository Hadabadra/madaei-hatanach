#!/usr/bin/env node
// 6.10.3 (30/11/2026) — הצעות תוכן מדיווחים #512 (בית אל) ו-#515 (טבריה), מדריך המקומות.
// כל ערך במקומות הוא שורה אחת של JSON; מחליפים רק את השורות של שני הערכים.
//   node _עבודה/scripts/reports-6103.js
'use strict';
const fs = require('fs');
const F = 'guides/places/data/places.js';
let s = fs.readFileSync(F, 'utf8');

function edit(name, fn) {
  const k = s.indexOf('{"name":' + JSON.stringify(name) + ',');
  if (k < 0) throw new Error('אין ערך ' + name);
  let end = s.indexOf('\n', k); if (end < 0) end = s.length;
  let line = s.slice(k, end), tail = '';
  if (line.endsWith(',')) { tail = ','; line = line.slice(0, -1); }
  const o = JSON.parse(line); fn(o);
  s = s.slice(0, k) + JSON.stringify(o) + tail + s.slice(end);
}
const addVerse = (o, ref, text) => { o.verses = o.verses || []; if (!o.verses.some(v => v.ref === ref)) o.verses.push({ ref, text }); };
const addMid = (o, source, note) => { o.midrash = o.midrash || []; if (!o.midrash.some(m => (m.source || m.ref) === source)) o.midrash.push({ source, note }); };

// #512 בית אל: הערת הגר״א (מהדיווח, לא אומתה), פסוקים נוספים, ותיקון רשומת ערכין שנשמרה פעמיים בצורה שבורה
edit('בית אל', o => {
  const m = o.methods[0];
  if (!/גר״א/.test(m.explanation))
    m.explanation += ' לפי הגר״א (על יהושע טז, ב) היו שלושה מקומות שיעקב קרא להם ׳בית אל׳ (מדיווח, לא אומת).';
  addVerse(o, 'בראשית יב, ח', 'ויעתק משם ההרה מקדם לבית אל ויט אהלה בית אל מים והעי מקדם');
  addVerse(o, 'בראשית יג, ג', 'וילך למסעיו מנגב ועד בית אל עד המקום אשר היה שם אהלה בתחלה בין בית אל ובין העי');
  addVerse(o, 'בראשית לה, ו', 'ויבא יעקב לוזה אשר בארץ כנען הוא בית אל הוא וכל העם אשר עמו');
  addVerse(o, 'בראשית לה, טו', 'ויקרא יעקב את שם המקום אשר דבר אתו שם אלהים בית אל');
  o.midrash = (o.midrash || []).filter(x => x.source && !/^זבחים /.test(x.source));
  addMid(o, 'בבלי, ערכין לג ע"א', 'וכי מה טיבו של יאשיהו בבית אל? אלא כשהחזירן ירמיהו, יאשיהו מלך עליהם');
});

// #515 טבריה: הערך היה כמעט ריק (רק ירושלמי). כינויים, שבט נפתלי, פסוק ומקורות חז״ל מהדיווח
edit('טבריה', o => {
  o.cat = 'cities';
  for (const a of ['טיבריא', 'טבריא']) if (!o.aliases.includes(a)) o.aliases.push(a);
  o.tribes = ['נפתלי']; o.tribeRefs = 'נפתלי: יהושע יט, לה (רקת = טבריא, מגילה ו ע"א)';
  o.methods = [{ label: 'לפי חז״ל', confidence: 'ודאי',
    explanation: 'עיר על חוף ים כנרת, בנחלת נפתלי. לפי חז״ל היא ׳רקת׳ שבספר יהושע, ונקראת טבריא ״שיושבת בטבורה של ארץ ישראל״ (מגילה ו ע״א).',
    modern: 'העיר טבריה של היום, על החוף המערבי של הכנרת.', mapQuery: 'Tiberias', geo: [32.7922, 35.5312, 13] }];
  addVerse(o, 'יהושע יט, לה', 'וערי מבצר הצדים צר וחמת רקת וכנרת');
  addMid(o, 'בבלי, מגילה ה ע"ב', 'והכתיב: וערי מבצר הצדים צר וחמת רקת וכנרת, וקיימא לן רקת זו טבריא');
  addMid(o, 'בבלי, מגילה ו ע"א', 'רקת זו טבריא... ולמה נקרא שמה טבריא? שיושבת בטבורה של ארץ ישראל');
  addMid(o, 'רש"י על ישעיהו, פרק ח, פסוק כג', 'דרך הים — אותן היושבים על ימה של טבריה, היא ארץ נפתלי');
  delete o.src;
});

fs.writeFileSync(F, s);
console.log('עודכנו: בית אל (#512), טבריה (#515)');
