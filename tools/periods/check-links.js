// בודק שכל קישור במאורעות התקופות (guides/_shared/period-events.js) מצביע על ערך קיים במדריך. הרצה: node tools/periods/check-links.js
const fs = require('fs'), path = require('path');
const ev = new Function(fs.readFileSync('guides/_shared/period-events.js', 'utf8') + ';return PERIOD_EVENTS;')();
const P = new Proxy({}, { has: (t, k) => typeof k === 'string' && /^[A-Z_0-9]+$/.test(k), get: (t, k) => k === Symbol.unscopables ? undefined : [] });
const cache = {};
function names(c){
  if (cache[c]) return cache[c];
  const dir = path.join('guides', c, 'data'); const f = fs.readdirSync(dir).find(x => x.endsWith('-data.js') || x === 'places.js');
  const m = fs.readFileSync(path.join(dir, f), 'utf8').match(/(?:const|var|let) (?:DATA|PLACES)\s*=\s*(\[[\s\S]*?\n\]);/);
  return cache[c] = new Set(new Function('P', 'with(P){return ' + m[1] + '}')(P).map(e => e.name));
}
let n = 0, bad = [];
for (const [p, list] of Object.entries(ev)) for (const e of list) for (const [c, nm] of e.links || []){ n++; if (!names(c).has(nm)) bad.push(p + ' · ' + e.t + ' → ' + c + ':' + nm); }
console.log('links:', n, 'broken:', bad.length); bad.forEach(b => console.log('  ' + b));
process.exit(bad.length ? 1 : 0);
