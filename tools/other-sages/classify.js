// 6.27.0 (#888) — שיוך ״חכמים נוספים״ (cat:'other') לתקופה לפי ההקשר במקורות שבכרטיס.
// סדר עדיפויות: (1) נזכר במשנה → תנאים; (2) ההסבר אומר במפורש ״תנא״/״אמורא״ + דור;
// (3) קשר לחכם שהדור שלו ידוע: ״תלמידו של״, ״בנו של״/״בריה ד״, ״חברו של״, ״משמיה ד״, ״אמר ליה X ל…״.
// כל שיוך מסומן ctx: 'לפי ההקשר — לא אומת' ונשמר origCat. אידמפוטנטי. --dry = רק סיכום.
const fs = require('fs');
const F = 'guides/amoraim/data/amoraim-data.js', DRY = process.argv.includes('--dry');
const lines = fs.readFileSync(F, 'utf8').split('\n');
const ents = []; lines.forEach((l, i) => { if (l.startsWith('{"name":')){ const c = l.endsWith(','); ents.push({ i, c, e: JSON.parse(c ? l.slice(0, -1) : l) }); } });
const GEN = new Set(['tannaim', 'amoraim-early', 'amoraim-mid', 'amoraim-late', 'savoraim', 'geonim', 'schools']);
const norm = s => String(s || '').replace(/[֑-ׇ]/g, '').replace(/\s*\(\d+\)$/, '').replace(/^(?:ר'|רבי|רב|מר|רבן)\s+/, '').replace(/["״׳']/g, '').trim();
const known = new Map(); // שם מנורמל → cat (רק חד-משמעי)
for (const { e } of ents){ if (!GEN.has(e.cat)) continue; for (const n of [e.name, ...(e.aliases || [])]){ const k = norm(n); if (!k || k.length < 3) continue; known.set(k, known.has(k) && known.get(k) !== e.cat ? null : e.cat); } }
const catOf = n => { const k = norm(n); return k && known.get(k) || null; };
const NEXT = { tannaim: 'tannaim', 'amoraim-early': 'amoraim-mid', 'amoraim-mid': 'amoraim-late', 'amoraim-late': 'amoraim-late', schools: 'tannaim' };
const PREV = { 'amoraim-mid': 'amoraim-early', 'amoraim-late': 'amoraim-mid', 'amoraim-early': 'tannaim', tannaim: 'tannaim' };
const LBL = { tannaim: 'תנאים', 'amoraim-early': 'אמוראים א׳–ב׳', 'amoraim-mid': 'אמוראים ג׳–ד׳', 'amoraim-late': 'אמוראים ה׳–ז׳', savoraim: 'סבוראים', geonim: 'גאונים', schools: 'הזוגות' };
const NAME = '([א-ת\'"״׳ ]{2,30}?)(?=[,.;:()\\s]|$)';
const REL = [
  [new RegExp('תלמיד(?:ו|ה|ם)? של ' + NAME), 'same', 'תלמידו של'],
  [new RegExp('(?:חבירו|חברו|בן דורו) של ' + NAME), 'same', 'חברו של'],
  [new RegExp('(?:בנו|בן) של ' + NAME), 'next', 'בנו של'],
  [new RegExp('רבו (?:היה )?' + NAME), 'next', 'רבו'],
];
let stats = { mishnah: 0, explicit: 0, rel: 0, none: 0 }, byCat = {};
const decide = e => {
  if (e.inMishnah) return ['tannaim', 'נזכר במשנה'];
  const ex = (e.methods || []).map(m => m && m.explanation || '').join(' ');
  const head = ex.split(/\(מתוך|\(סדר הדורות/)[0];
  if (/(?:^|[\s,.])(?:ה)?תנא(?:[\s,.)]|$)|מן התנאים|מתנאי|תנא קדמון/.test(head) && !/אמורא/.test(head)) return ['tannaim', 'מתואר בכרטיס כתנא'];
  { const m = head.match(/אמורא[^.]{0,25}?בדור ה(ראשון|שני|שלישי|רביעי|חמישי|ששי|שישי|שביעי)/);
    if (m){ const g = { 'ראשון':1,'שני':2,'שלישי':3,'רביעי':4,'חמישי':5,'ששי':6,'שישי':6,'שביעי':7 }[m[1]];
      return [g <= 2 ? 'amoraim-early' : g <= 4 ? 'amoraim-mid' : 'amoraim-late', 'מתואר בכרטיס כאמורא בדור ה' + m[1]]; } }
  { const m = head.match(/(?:בזמנו? של|בזמן|בדורו של|בימי) ([א-ת'"״׳ ]{2,25}?)(?=[,.;:()\s]|$)/); if (m){ const c = catOf(m[1]); if (c) return [c, 'בזמנו של ' + m[1].trim()]; } }
  { const m = head.match(/(?:אביו|רבו) של ([א-ת'"״׳ ]{2,25}?)(?=[,.;:()\s]|$)/); if (m){ const c = catOf(m[1]); if (c && PREV[c]) return [PREV[c], m[0].split(' ')[0] + ' של ' + m[1].trim()]; } }
  { const m = e.name.match(/(?:בריה|בר|בן)\s+ד?((?:ר'|רבי|רב|מר)\s+[א-ת'" ]{2,25})$/); if (m){ const c = catOf(m[1]); if (c && NEXT[c]) return [NEXT[c], 'בנו של ' + m[1].trim() + ' (לפי השם)']; } }
  { const m = head.match(/(?:א"ל|א״ל|אמר ליה) ([א-ת'"״׳ ]{2,25}?) ל([א-ת'"״׳ ]{2,25}?)(?=[,.;:()"״\s]|$)/);
    if (m){ const [a, b] = [norm(m[1]), norm(m[2])]; const nm0 = norm(e.name); const other = a === nm0 ? m[2] : b === nm0 ? m[1] : null; const c = other && catOf(other); if (c) return [c, 'נשא ונתן עם ' + other.trim()]; } }
  { const m = head.match(/(?:משמו של|משמיה ד|בשם|קמיה ד|לקמיה ד|תלמידו ד|חברו ד) ?([א-ת'"״׳ ]{2,25}?)(?=[,.;:()"״\s]|$)/); if (m){ const c = catOf(m[1]); if (c) return [c, m[0].trim()]; } }
  if (/(?:^|\s)(?:ב)?תוספתא|ברייתא/.test((e.midrash || []).map(m => m.ref + ' ' + m.text).join(' ')) && /^(?:ר'|רבי|רבן)\s/.test(e.name) && !(e.midrash || []).some(m => /^בבלי|^ירושלמי/.test(m.ref) && !/תניא|תנו רבנן|תני/.test(m.text))) return ['tannaim', 'מובא בברייתא/בתוספתא'];
  for (const [re, how, lbl] of REL){ const m = ex.match(re); if (!m) continue; const c = catOf(m[1]); if (c) return [how === 'next' && lbl === 'רבו' ? NEXT[c] : c, lbl + ' ' + m[1].trim()]; }
  // משמיה ד / אמר ליה בציטוטים
  const nm = norm(e.name);
  for (const q of e.midrash || []){
    const t = String(q.text || '');
    let m = t.match(new RegExp(nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+(?:אמר\\s+)?משמיה\\s+ד' + NAME));
    if (m){ const c = catOf(m[1]); if (c) return [c, 'אמר משמיה ד' + m[1].trim() + ' (' + q.ref + ')']; }
    m = t.match(new RegExp('אמר ליה ' + NAME + ' ל' + NAME));
    if (m){ const [a, b] = [norm(m[1]), norm(m[2])]; const other = a === nm ? m[2] : b === nm ? m[1] : null; const c = other && catOf(other); if (c) return [c, 'נשא ונתן עם ' + other.trim() + ' (' + q.ref + ')']; }
  }
  return null;
};
for (const x of ents){
  const e = x.e; if (e.cat !== 'other') continue;
  const d = decide(e);
  if (!d){ stats.none++; continue; }
  const [c, why] = d;
  stats[why.startsWith('נזכר במשנה') ? 'mishnah' : why.startsWith('מתואר') || why.startsWith('מובא') ? 'explicit' : 'rel']++;
  byCat[c] = (byCat[c] || 0) + 1;
  e.origCat = 'other'; e.cat = c; e.ctx = 'שויך ל' + LBL[c] + ' לפי ההקשר: ' + why + ' — לא אומת';
  if (!e.dor) e.dor = LBL[c] + ' (לפי ההקשר — לא אומת)';
  lines[x.i] = JSON.stringify(e) + (x.c ? ',' : '');
}
console.log(JSON.stringify(stats), JSON.stringify(byCat));
if (!DRY) fs.writeFileSync(F, lines.join('\n'));
