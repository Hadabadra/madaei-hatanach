// 6.27.0 (#889, חלק התוספתא של #809) — סריקת התוספתא (ספריא: Lieberman / Zuckermandel) אחר בעלי תפקידים:
// נשיא, אב בית דין, כהן גדול, סגן, ראש הכנסת, חזן הכנסת, פרנס, גזבר, אמרכל, ממונה.
// שיוך רק כשהשם (ערך קיים באנשי התלמוד) צמוד לתואר — עד 3 מילים לפניו. כל ממצא: ציטוט + מראה מקום.
// קלט: תיקייה עם קובצי JSON מ-/api/v3/texts (ר' ההערה בסוף). פלט: _עבודה/out/tosefta-roles.tsv; --apply מוסיף לכרטיסים.
const fs = require('fs'), path = require('path');
const DIR = process.argv[2] || '/tmp/tos', APPLY = process.argv.includes('--apply');
const F = 'guides/amoraim/data/amoraim-data.js';
const lines = fs.readFileSync(F, 'utf8').split('\n');
const ents = []; lines.forEach((l, i) => { if (l.startsWith('{"name":')){ const c = l.endsWith(','); ents.push({ i, c, e: JSON.parse(c ? l.slice(0, -1) : l) }); } });
const strip = s => String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const norm = s => String(s || '').replace(/[֑-ׇ]/g, '').replace(/\s*\(\d+\)$/, '').replace(/["״׳']/g, '').trim();
// שמות מלאים (עם ר'/רבי/רבן) של ערכים בתקופות התנאים/הזוגות/נשיאות — חד-משמעיים בלבד
const byName = new Map();
for (const x of ents){ if (!/tannaim|schools|nesiut|other/.test(x.e.cat)) continue;
  for (const n of [x.e.name, ...(x.e.aliases || [])]){ const k = norm(n).replace(/^ר /, 'רבי '); if (k.split(' ').length < 2) continue; byName.set(k, byName.has(k) && byName.get(k) !== x ? null : x); } }
const ROLES = ['נשיא', 'אב בית דין', 'כהן גדול', 'סגן הכהנים', 'ראש הכנסת', 'חזן הכנסת', 'פרנס', 'גזבר', 'אמרכל', 'ממונה'];
const HEB = n => { const a = ['','א','ב','ג','ד','ה','ו','ז','ח','ט'], t = ['','י','כ','ל','מ','נ','ס','ע','פ','צ']; if (n === 15) return 'טו'; if (n === 16) return 'טז'; return t[Math.floor(n / 10)] + a[n % 10]; };
const rows = [], hits = new Map();
for (const f of fs.readdirSync(DIR)){
  const d = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  const tr = String(d.he).replace(/^תוספתא\s*/, '').replace(/\s*\(.*\)$/, '');
  (d.text || []).forEach((ch, ci) => (Array.isArray(ch) ? ch : [ch]).forEach((h, hi) => {
    const t = norm(strip(h)).replace(/(^|\s)ר(?=\s)/g, '$1רבי');
    for (const r of ROLES){
      let at = -1;
      while ((at = t.indexOf(r, at + 1)) >= 0){
        if (at > 0 && t[at - 1] !== ' ') continue;   // ״הנשיא״ — חלק מהשם (רבי יהודה הנשיא), לא תואר
        const before = t.slice(0, at).trim().split(' ').slice(-5);
        for (let k = 2; k <= 5; k++){
          const cand = before.slice(-k).join(' ').replace(/^ו/, '').replace(/\s+(?:ש?היה|שהיו|ה)$/, '');
          const x = byName.get(cand) || byName.get(cand.replace(/^(?:ו|ש|כש|ל|מ)/, ''));
          if (!x) continue;
          const ref = 'תוספתא ' + tr + ' ' + HEB(ci + 1) + ', ' + HEB(hi + 1);
          const snip = t.slice(Math.max(0, at - 90), at + 70).trim();
          rows.push([x.e.name, r, ref, snip].join('\t'));
          if (!hits.has(x)) hits.set(x, []);
          if (!hits.get(x).some(q => q.ref === ref)) hits.get(x).push({ ref, role: r, text: snip });
          break;
        }
      }
    }
  }));
}
fs.mkdirSync('_עבודה/out', { recursive: true });
fs.writeFileSync('_עבודה/out/tosefta-roles.tsv', 'ערך\tתואר\tמקור\tקטע\n' + rows.join('\n') + '\n');
console.log('hits:', rows.length, 'people:', hits.size);
for (const [x, qs] of hits) console.log(' ', x.e.name, '·', [...new Set(qs.map(q => q.role))].join('/'), '·', qs.length);
if (APPLY){
  for (const [x, qs] of hits){
    const e = x.e; e.midrash = e.midrash || [];
    for (const q of qs) if (!e.midrash.some(m => m.ref === q.ref)) e.midrash.push({ ref: q.ref, text: '…' + q.text + '…' });
    e.tosRoles = 'בתוספתא: ' + [...new Set(qs.map(q => q.role))].join(', ') + ' (' + qs.map(q => q.ref).slice(0, 4).join('; ') + ') — לא אומת';
    e.xcats = Array.from(new Set([...(e.xcats || []), 'nesiut'])).filter(c => c !== e.cat);
    lines[x.i] = JSON.stringify(e) + (x.c ? ',' : '');
  }
  fs.writeFileSync(F, lines.join('\n')); console.log('applied');
}
// הורדת הקלט: python3 tools/tosefta/fetch.py (ר' שם) — ספריא /api/v3/texts/<Tosefta …>?version=hebrew
