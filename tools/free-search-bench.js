#!/usr/bin/env node
/*
 * tools/free-search-bench.js — מדידת החיפוש החופשי (#1266) מול tools/free-search-testset.json.
 *
 *   node tools/free-search-bench.js             — סיכום לפי תגית, ושורה לכל מקרה שנכשל. יציאה 1 אם יש כישלון
 *   node tools/free-search-bench.js --verbose   — שורה לכל מקרה
 *   node tools/free-search-bench.js --ask "מה זה שחל"  — שאלה אחת, והתשובה המלאה
 *   node tools/free-search-bench.js --file שאלות.txt [--record] — שאלה בשורה, תשובה בשורה. עם --record: מול אוצר הלשון החי
 *   node tools/free-search-bench.js --record    — רישום מחדש של תשובות אוצר הלשון (צריך kli/ מ-tools/fetch-kli.sh, ו-playwright)
 *
 * המנוע רץ ב-Node בלי DOM ובלי אוצריא, על נתוני המדריכים שבמאגר. אוצר הלשון אינו בגיט, ולכן התשובות שלו
 * לשאלות הסט שמורות ב-tools/free-search-gloss.json. מילה שאינה רשומה שם היא כישלון, ולא ״לא נמצא״.
 */
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { loadDataFile } = require('./lib/load');
const ROOT = path.join(__dirname, '..'), args = process.argv.slice(2);
const FreeSearch = require('../shell/free-search.js');
const GLOSS = path.join(__dirname, 'free-search-gloss.json');
const ask1 = args.includes('--ask') ? args[args.indexOf('--ask') + 1] : null;
const RECORD = args.includes('--record'), VERBOSE = args.includes('--verbose');

const core = fs.readFileSync(path.join(ROOT, 'shell/core.js'), 'utf8');
const cats = [...core.matchAll(/^ {2}\{ id: '([^']+)', label: '([^']+)'.*?loaderPath: '([^']+)'/gm)].map(([, id, label, loader]) => {
  const dir = path.dirname(loader), f = (fs.readFileSync(path.join(ROOT, loader), 'utf8').match(/src="([^"]+)"/g) || []).map(x => x.slice(5, -1)).filter(x => !/-images\.js$/.test(x));
  const d = loadDataFile(path.join(dir, f[f.length - 1]));
  return { id, label, data: d.DATA || [], groups: d.CATS || [] };
});
const win = {}; new Function('window', fs.readFileSync(path.join(ROOT, 'guides/_shared/burials.js'), 'utf8'))(win);

async function liveDict() {   // אוצר הלשון האמיתי, בדפדפן
  let pw; try { pw = require('playwright'); } catch (e) { pw = require(path.join(process.env.PLAYWRIGHT || '/opt/npm-tools/node_modules/playwright')); }
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0, '127.0.0.1');
  await new Promise(r => srv.on('listening', r));
  const b = await pw.chromium.launch(), p = await b.newPage();
  await p.goto('http://127.0.0.1:' + srv.address().port + '/index.html'); await p.waitForFunction(() => window.MHKli && MHKli.lookup);
  return { look: w => p.evaluate(x => MHKli.lookup(x), w), close: async () => { await b.close(); srv.close(); } };
}

const text = r => [r.answer, r.act && r.act.ref, r.act && r.act.key && r.act.key + '=' + r.act.val, r.act && r.act.catId].filter(Boolean).join(' ');
function fail(c, r) {
  if (r.kind !== c.kind) return 'סוג: ' + r.kind;
  if (c.kind === 'none' || c.kind === 'pass') return r.answer ? 'יש תשובה' : '';
  if (c.cat && (r.catId || '') !== c.cat) return 'מדריך: ' + r.catId;
  if (c.name && r.name !== c.name) return 'ערך: ' + r.name;
  if (c.field && r.field !== c.field) return 'שדה: ' + r.field;
  if (c.act && (r.act || {}).type !== c.act) return 'פעולה: ' + (r.act || {}).type;
  if (c.has && !c.has.split('|').some(x => text(r).includes(x))) return 'חסר ״' + c.has + '״';
  if (c.kind !== 'action' && !r.source) return 'בלי מקור';
  return '';
}

(async () => {
  const saved = fs.existsSync(GLOSS) ? JSON.parse(fs.readFileSync(GLOSS, 'utf8')) : {}, fresh = {}, missing = new Set();
  const live = RECORD ? await liveDict() : null;
  const lookup = async w => { if (live) return fresh[w] = await live.look(w); if (!(w in saved)) missing.add(w); return saved[w] || null; };
  const fs1 = FreeSearch.create({ cats, burials: win.BURIALS, lookup });
  if (args.includes('--file')) { for (const q of fs.readFileSync(args[args.indexOf('--file') + 1], 'utf8').split('\n').filter(Boolean)) { const r = await fs1.ask(q); console.log(q + '  →  ' + r.kind + (r.near ? ' ~' : '') + ' ' + (r.name || '') + ' [' + (r.catId || '') + '] ' + text(r).replace(/\n/g, ' / ').slice(0, 110) + (r.note ? ' {' + r.note + '}' : '') + (r.more && r.more.length ? ' +' + r.more.length : '')); } return live && live.close(); }
  if (ask1) { console.log(JSON.stringify(await fs1.ask(ask1), (k, v) => k === 'entry' ? undefined : v, 1)); if (missing.size) console.log('לא רשום:', [...missing].join(' ')); return live && live.close(); }
  const set = JSON.parse(fs.readFileSync(path.join(__dirname, 'free-search-testset.json'), 'utf8')).cases, tags = {};
  const lost = Object.entries(FreeSearch.EN).filter(([, he]) => !fs1.has(he)).map(x => x.join(':')); if (lost.length) console.log('✗ שמות באנגלית בלי כרטיס: ' + lost.join(' '));
  let ok = 0, slow = 0; await fs1.ask('מה זה אריה');
  for (const c of set) {
    missing.clear(); const t0 = Date.now(), r = await fs1.ask(c.q); slow = Math.max(slow, Date.now() - t0);
    const why = fail(c, r) || (missing.size ? 'לא רשום באוצר הלשון (--record): ' + [...missing].join(' ') : ''), t = tags[c.tag] = tags[c.tag] || [0, 0]; t[1]++;
    if (!why) { ok++; t[0]++; }
    if (why || VERBOSE) console.log((why ? '✗ ' : '✓ ') + c.q + '  →  ' + r.kind + ' ' + (r.name || '') + ' · ' + text(r).slice(0, 80) + (why ? '   [' + why + ']' : ''));
  }
  console.log(Object.entries(tags).map(([k, v]) => k + ' ' + v.join('/')).join(' · '));
  console.log('עברו ' + ok + ' מתוך ' + set.length + ' · השאלה האיטית ביותר ' + slow + ' אלפיות שנייה');
  if (live) { await live.close(); fs.writeFileSync(GLOSS, '{\n' + Object.keys(fresh).sort().map(k => ' ' + JSON.stringify(k) + ': ' + JSON.stringify(fresh[k])).join(',\n') + '\n}\n'); console.log('נרשמו ' + Object.keys(fresh).length + ' מילים'); }
  process.exitCode = ok === set.length && !lost.length ? 0 : 1;
})();
