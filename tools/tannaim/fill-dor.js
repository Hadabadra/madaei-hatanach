// #902 — דור לתנאים שאין להם: (א) מתוך ההסבר שבכרטיס (״בדור השלישי״), (ב) רשימה קצרה של תנאים ידועים
// לפי החלוקה המקובלת בספרי המבוא (לא אומת מול מקור יחיד — מסומן dorBasis). אידמפוטנטי.
const fs = require('fs'), path = require('path');
const P = path.join(__dirname, '..', '..', 'guides', 'amoraim', 'data', 'amoraim-data.js');
const ORD = { 'ראשון': 'דור ראשון', 'שני': 'דור שני', 'שלישי': 'דור שלישי', 'רביעי': 'דור רביעי', 'חמישי': 'דור חמישי', 'שישי': 'דור שישי' };
const KNOWN = { 'רבן גמליאל הזקן': 'ראשון', 'רבי יוחנן בן גודגדא': 'ראשון', 'בן בג בג': 'ראשון', 'בן בוכרי': 'ראשון',
  'רבי אלעזר בן עזריה': 'שני', 'רבי אלעזר בן פרטא': 'שלישי', 'רבי ישמעאל בר יוסי': 'חמישי', 'ר\' יוסי בן משולם': 'חמישי' };
let n1 = 0, n2 = 0;
const out = fs.readFileSync(P, 'utf8').split('\n').map(l => {
  if (!/"cat":"tannaim"/.test(l)) return l;
  const e = JSON.parse(l.replace(/,\s*$/, ''));
  if (e.dor && !/לפי ההקשר/.test(e.dor)) return l;
  const x = ((e.methods || [])[0] || {}).explanation || '';
  const m = x.match(/(?:ב|מ)?דור (?:ה)?(ראשון|שני|שלישי|רביעי|חמישי|שישי)(?![א-ת])/);
  if (m && !/אמורא/.test(x.slice(0, 40))) { e.dor = ORD[m[1]]; e.dorBasis = 'לפי ההסבר שבכרטיס'; n1++; }
  else if (KNOWN[e.name]) { e.dor = ORD[KNOWN[e.name]]; e.dorBasis = 'לפי החלוקה המקובלת לדורות התנאים — לא אומת'; n2++; }
  else return l;
  return JSON.stringify(e) + (l.trim().endsWith(',') ? ',' : '');
});
fs.writeFileSync(P, out.join('\n'));
console.log('דור מן ההסבר:', n1, '· מן הרשימה:', n2);
