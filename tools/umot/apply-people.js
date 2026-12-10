// אישים בתנ״ך: קטגוריה ״מלכים, מלכות ושרי אומות העולם״ (#873). אידמפוטנטי.
const fs = require('fs'), path = require('path');
const F = path.join(__dirname, '../../guides/people/data/people-data.js');
const L = require('./umot-tanakh.js'); const M = new Map(L.map(x => [x[0], x]));
let s = fs.readFileSync(F, 'utf8'), n = 0;
// כל ערך בשורה משלו, אבל שורה יכולה להכיל כמה ערכים — עובדים לפי אובייקט עליון
s = s.replace(/\{"id":"(p\d+[a-z0-9]*)"[^\n]*?(?=,\{"id":"|,?\s*\n)/g, (m, id) => {
  const x = M.get(id); if (!x) return m;
  let o; try { o = JSON.parse(m); } catch (e) { console.error('parse', id); return m; }
  if ((o.xcats || []).includes('umot') || o.cat === 'umot') return m;
  if (!o.cat) o.cat = 'umot'; else o.xcats = [...new Set([...(o.xcats || []), 'umot'])];
  o.umotNote = x[1];
  if (x[2] && !o.life) o.life = { from: x[2][0], to: x[2][1], approx: true, basis: 'לפי סדר עולם וחשבון הפסוקים, בקירוב' };
  n++; return JSON.stringify(o);
});
if (!s.includes("id:'umot'")) {
  const c = s.indexOf('const CATS'), e = s.indexOf('\n];', c);
  s = s.slice(0, e) + "\n  {id:'umot', num:'כו', label:'מלכים, מלכות ושרי אומות העולם', blurb:'מלכים, מלכות, שרי צבא ושרים מן העמים בתנ״ך — מה תפקידם ומה היה מפגשם עם ישראל. כל ערך מופיע גם בספר שלו.', era:'כל התקופות'}," + s.slice(e);
}
fs.writeFileSync(F, s); console.log('סומנו', n, 'מתוך', L.length);
