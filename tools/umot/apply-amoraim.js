// מוסיף ל״אנשים מהתלמוד״: קטגוריית מלכי ושליטי אומות העולם (#873) והרחבת הסבוראים (#872). אידמפוטנטי.
const fs = require('fs'), path = require('path'), vm = require('vm');
const F = path.join(__dirname, '../../guides/amoraim/data/amoraim-data.js');
const UMOT = require('./umot-talmud.js');
let VER = {}; try { VER = JSON.parse(fs.readFileSync(path.join(__dirname, 'umot-talmud-verify.json'), 'utf8')); } catch (_) {}
const SAV = require('../savoraim/savoraim.js');
let s = fs.readFileSync(F, 'utf8');
const ctx = { window: {}, document: {} }; vm.createContext(ctx);
vm.runInContext(s + ';this.__D=DATA;', ctx);
const known = new Set(); ctx.__D.forEach(d => { known.add(d.name); });
const lines = []; let addU = 0, addS = 0, enr = 0;
const MOVE = {};   // ערך קיים ב״חכמים נוספים״ (other) — עובר לקטגוריה החדשה ומקבל את ההסבר כשיטה נוספת
for (const [name, aliases, role, place, yrs, expl, refs] of UMOT) {
  if (known.has(name)) { MOVE[name] = { role, place, yrs, expl, refs }; continue; }
  const v = (VER[name] || {}).refs || [];
  const midrash = refs.map(([disp], i) => ({ ref: disp, text: '', verified: v[i] ? v[i][1] === true : false }));
  const unver = midrash.filter(m => !m.verified).map(m => m.ref);
  lines.push(JSON.stringify({ name, cat: 'umot', aliases, role, dor: '', place, mentions: 0, inMishnah: false,
    methods: [{ explanation: expl + (unver.length ? ` (לא אומת מול נוסח המקור: ${unver.join('; ')})` : '') }],
    midrash: midrash.map(({ ref, text }) => ({ ref, text })), src: refs.map(r => r[0]).join('; '),
    life: { from: yrs[0], to: yrs[1], approx: true, basis: 'לפי המקורות וספרות המחקר, בקירוב' } }));
  known.add(name); addU++;
}
for (const [name, aliases, place, yrs, dor, expl, src, ok] of SAV.NEW) {
  if (known.has(name)) continue;
  lines.push(JSON.stringify({ name, cat: 'savoraim', aliases, role: 'סבורא', dor, place, mentions: 0, inMishnah: false,
    methods: [{ explanation: expl + (ok ? '' : ' — לא אומת') }], midrash: [{ ref: src, text: '' }], src,
    life: { from: yrs[0], to: yrs[1], approx: !ok, basis: ok ? 'לפי סדר הדורות' : 'משוער — לא אומת' } }));
  known.add(name); addS++;
}
s = s.split('\n').map(line => {
  const m = line.match(/^\{"name":"([^"]+)","cat":"[^"]+"/);
  if (m && MOVE[m[1]]) {
    const obj = JSON.parse(line.replace(/,\s*$/, '')), u = MOVE[m[1]];
    if (obj.cat === 'umot' || obj.cat !== 'other') return line;
    obj.cat = 'umot'; obj.role = obj.role || u.role; obj.place = obj.place || u.place;
    obj.methods = (obj.methods || []).concat([{ explanation: u.expl + ' (' + u.refs.map(r => r[0]).join('; ') + ')' }]);
    obj.life = { from: u.yrs[0], to: u.yrs[1], approx: true, basis: 'לפי המקורות וספרות המחקר, בקירוב' };
    addU++;
    return JSON.stringify(obj) + (line.trim().endsWith(',') ? ',' : '');
  }
  if (!m || !SAV.ENRICH[m[1]]) return line;
  const obj = JSON.parse(line.replace(/,\s*$/, '')), [yrs, add] = SAV.ENRICH[m[1]];
  if (obj.life) return line;
  obj.life = { from: yrs[0], to: yrs[1], approx: false, basis: 'לפי סדר הדורות' };
  obj.methods = obj.methods && obj.methods.length ? obj.methods : [{ explanation: '' }];
  obj.methods[0].explanation = (obj.methods[0].explanation + ' ' + add).trim();
  if (obj.cat !== 'savoraim' && m[1] === 'רב אחאי') {} 
  enr++;
  return JSON.stringify(obj) + (line.trim().endsWith(',') ? ',' : '');
}).join('\n');
if (lines.length) {
  const end = s.indexOf('\n];', s.indexOf('const DATA'));
  let head = s.slice(0, end).replace(/\s+$/, '');
  if (!head.endsWith(',') && !head.endsWith('[')) head += ',';
  s = head + '\n' + lines.join(',\n') + ',' + s.slice(end);
}
if (!s.includes('{"id":"umot"')) {
  const c = s.indexOf('const CATS = ['), e = s.indexOf('\n];', c);
  s = s.slice(0, e) + '\n  {"id":"umot","num":"י","label":"מלכים, מלכות ושליטי אומות העולם","blurb":"קיסרים, מלכים, מלכות, מושלים ושרים מן העמים בתלמודים ובמדרשים — מה תפקידם, מה עשו, ומה היה מפגשם עם חכמי ישראל.","era":"כל התקופות"},' + s.slice(e);
}
fs.writeFileSync(F, s);
console.log(`אומות העולם: נוספו ${addU}; סבוראים: נוספו ${addS}, הועשרו ${enr}`);
