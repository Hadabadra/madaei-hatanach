// 7.0.0 (#969) — אינדקס הפוך: לכל ערך במדריכים הכלליים — באילו מדריכים ייעודיים (מסכתות וספרים) הוא מקושר.
// קורא את שדה see / links בכל מדריך ייעודי (tools/tractate-guides/specs/*.py + arachin) וכותב
// guides/_shared/linked-guides-index.js. להריץ אחרי כל בנייה של מדריך ייעודי: node tools/linked-guides/build.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.resolve(__dirname, '..', '..');
const ids = fs.readdirSync(path.join(root, 'tools/tractate-guides/specs')).filter(f => f.endsWith('.py')).map(f => f.slice(0, -3)).concat(['arachin']);
const idx = {}; let n = 0;
for (const gid of ids) {
  const fn = path.join(root, 'guides', gid, 'data', gid + '-data.js');
  if (!fs.existsSync(fn)) continue;
  const c = {}; vm.createContext(c);
  try { vm.runInContext(fs.readFileSync(fn, 'utf8').replace(/^const (\w+)/gm, 'var $1'), c); } catch (e) { console.log('skip', gid, e.message); continue; }
  for (const e of c.DATA || []) for (const l of [].concat(e.see || [], e.links || [])) {
    if (!l || !l.cat || !l.entry || l.cat === gid) continue;
    const k = l.cat + '|' + l.entry;
    (idx[k] = idx[k] || []);
    if (!idx[k].some(x => x[0] === gid && x[1] === e.name)) { idx[k].push([gid, e.name]); n++; }
  }
}
fs.writeFileSync(path.join(root, 'guides/_shared/linked-guides-index.js'),
  '// נוצר אוטומטית ע״י tools/linked-guides/build.js — אין לערוך ביד. מפתח: ״מדריך|ערך״ → [[מדריך ייעודי, ערך בו]]\nconst LINKED_GUIDES_INDEX = ' + JSON.stringify(idx) + ';\n');
console.log('ערכים:', Object.keys(idx).length, 'קישורים:', n, 'מדריכים:', ids.length);
