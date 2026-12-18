// #1070: שיוך ״חכמים נוספים מסדר הדורות״ לקטגוריות לפי לשון סדר הדורות. מה שלא ידוע — ל״חכמים נוספים״ (other).
// שימוש: node tools/sd-classify/classify.js [--dry]
const fs = require('fs');
const F = 'guides/amoraim/data/amoraim-data.js';
const lines = fs.readFileSync(F, 'utf8').split('\n');
const parse = l => { try { return JSON.parse(l.replace(/,\s*$/, '')); } catch (e) { return null; } };
const GEN = ['tannaim', 'amoraim-early', 'amoraim-mid', 'amoraim-late', 'savoraim'];
const norm = s => String(s || '').replace(/[\u0591-\u05C7"'״׳]/g, '').replace(/^ר(בי|ב|בן|בה)? /, '').trim();
// אינדקס שמות → קטגוריה, מהכרטיסים המשויכים
const idx = new Map();
for (const l of lines) { if (!l.startsWith('{"name"')) continue; const e = parse(l); if (!e || !GEN.includes(e.cat)) continue;
  for (const n of [e.name].concat(e.aliases || [])) { const k = norm(n); if (k.split(' ').length >= 2 || k.length >= 4) if (!idx.has(k)) idx.set(k, e.cat); } }
const names = [...idx.keys()].sort((a, b) => b.length - a.length);
const ORD = { 'ראשון': 1, 'שני': 2, 'שלישי': 3, 'רביעי': 4, 'חמישי': 5, 'שישי': 6, 'ששי': 6, 'שביעי': 7, 'שמיני': 8 };
const stats = {}; let changed = 0;
for (let i = 0; i < lines.length; i++) {
  const l = lines[i]; if (!l.includes('"cat":"seder-hadorot"')) continue;
  const e = parse(l); if (!e) continue;
  const text = (e.midrash || []).map(m => m.text).join(' ').replace(/[\u0591-\u05C7]/g, '');
  let cat = null, why = '';
  const isT = /(^|[^א-ת])(תנא|התנאים|מהתנאים|תנאי)([^א-ת]|$)/.test(text), isA = /אמורא/.test(text), isS = /סבורא|רבנן סבוראי/.test(text);
  const dm = text.match(/דור ה?(ראשון|שני|שלישי|רביעי|חמישי|שישי|ששי|שביעי|שמיני)/);
  // שמות מוכרים שבלשון הערך
  const cnt = {}; let t2 = ' ' + text.replace(/[^א-ת ]/g, ' ').replace(/ ר(בי|ב)? /g, ' ') + ' ';
  for (const n of names) { if (t2.includes(' ' + n + ' ')) { cnt[idx.get(n)] = (cnt[idx.get(n)] || 0) + 1; t2 = t2.split(' ' + n + ' ').join(' '); } }
  const tot = Object.values(cnt).reduce((a, b) => a + b, 0), top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
  if (isS) { cat = 'savoraim'; why = 'נזכר כסבורא'; }
  else if (isT && !isA) { cat = 'tannaim'; why = 'נזכר בלשון הספר כתנא'; }
  else if (isA || dm) {
    const g = dm ? ORD[dm[1]] : 0;
    if (g) { cat = g <= 2 ? 'amoraim-early' : g <= 4 ? 'amoraim-mid' : 'amoraim-late'; why = 'דור ' + dm[1] + ' לפי לשון הספר'; }
    else if (top && top[0].startsWith('amoraim') && top[1] / tot >= 0.6) { cat = top[0]; why = 'אמורא; הדור לפי החכמים הנזכרים עמו'; }
  } else if (top && tot >= 2 && top[1] / tot >= 0.7) { cat = top[0]; why = 'לפי החכמים הנזכרים עמו בלשון הספר'; }
  if (!cat) { cat = 'other'; why = 'לא נמצא בלשון הספר סימן לתקופה או לדור'; }
  stats[cat] = (stats[cat] || 0) + 1;
  e.cat = cat;
  e.dor = e.dor || ('לא אומת — ' + why);
  lines[i] = JSON.stringify(e) + (l.trimEnd().endsWith(',') ? ',' : ''); changed++;
}
console.log('שויכו', changed, JSON.stringify(stats));
if (!process.argv.includes('--dry')) fs.writeFileSync(F, lines.join('\n'));
