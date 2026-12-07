// #751: כרטיסי הבחנה ישנים (roles: ״שם משותף״ בלי disambig) → הקוד החדש: disambig = רשימת מזהי הכרטיסים.
// הווריאנטים נלקחים מההערה (״האישים עצמם: א · ב״) לפי שם מדויק או כינוי; אם אין — כל ערך ששמו ״<שם> (…)״ או ״<שם> בן …״.
// הרצה חוזרת אינה משנה כרטיס שכבר יש לו disambig.
const fs = require('fs'), vm = require('vm'), path = require('path');
const F = path.join(__dirname, '../guides/people/data/people-data.js');
let s = fs.readFileSync(F, 'utf8');
const c = { window: {} }; vm.createContext(c); vm.runInContext(s + ';this.D=DATA;', c); const D = c.D;
const isDis = e => (e.roles || []).includes('שם משותף');
let done = 0, none = [];
for (const e of D) {
  if (!isDis(e) || (Array.isArray(e.disambig) && e.disambig.length)) continue;
  const m = String(e.note || '').match(/האישים עצמם:\s*(.+)$/);
  const names = m ? m[1].replace(/[.\s]+$/, '').split('·').map(x => x.trim()).filter(Boolean) : [];
  let ids = [];
  for (const n of names) {
    const t = D.find(x => x !== e && !isDis(x) && x.name === n) || D.find(x => x !== e && !isDis(x) && (x.aliases || []).includes(n));
    if (t && !ids.includes(t.id)) ids.push(t.id);
  }
  if (ids.length < 2) {
    const base = e.name.replace(/\s*\(.*\)$/, '');
    D.filter(x => x !== e && !isDis(x) && (x.name.startsWith(base + ' (') || x.name.startsWith(base + ' בן ') || x.name.startsWith(base + ' בת '))).forEach(x => { if (!ids.includes(x.id)) ids.push(x.id); });
  }
  if (ids.length < 2) { none.push(e.name); continue; }
  // מזריקים ״disambig״ מיד אחרי המזהה של הכרטיס
  const re = new RegExp('("id":"' + e.id + '")');
  if (!re.test(s)) { none.push(e.name + ' (לא נמצא בקובץ)'); continue; }
  s = s.replace(re, '$1,"disambig":' + JSON.stringify(ids));
  done++;
}
fs.writeFileSync(F, s);
console.log(`עודכנו ${done} כרטיסי הבחנה. בלי שני כרטיסים לפחות (${none.length}): ${none.join(' · ')}`);
