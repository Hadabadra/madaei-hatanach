// #1012 — שאר חלקי ״סדר הדורות״: ״אישים״ (המחברים — ראשונים ואחרונים) ו״סדר ספרים״, כל ערך כרטיס
// במדריך החכמים (קטגוריות sd-ishim / sd-sfarim), עם לשון הספר (נחלת הכלל) ומעבר לשורה בספר (sdIndex).
// מחבר שכבר יש לו כרטיס באותו שם בדיוק (גאונים וכד׳) — רק מקושר. ערך שהוא הפניה בלבד (״עיין…״) — מדלגים.
//   node tools/seder-hadorot/parts.js "<…/סדר הדורות.txt>"   (אחרי sages.js; חוזר בלי כפילויות)
const fs = require('fs'), path = require('path');
const io = require(path.resolve(__dirname, '../../_עבודה/scripts/data-io.js'));
const AF = 'guides/amoraim/data/amoraim-data.js';
const a = io.load(AF);
const L = fs.readFileSync(process.argv[2], 'utf8').split('\n');
const at = h => L.findIndex(l => l.includes('<h2>' + h + '</h2>'));
const strip = s => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const norm = s => strip(s).replace(/[()]/g, ' ').replace(/[׳'"״]/g, '').replace(/^(ר|רבי|רב|רבינו|הג?מ) /, '').replace(/[^א-ת ]/g, ' ').replace(/\s+/g, ' ').trim();
const have = new Map(); a.data.forEach(e => [e.name, ...(e.aliases || [])].forEach(n => { const k = norm(n); if (k) have.set(k, have.has(k) ? null : e); }));
const done = new Set(a.data.map(e => e.sdIndex).filter(x => x != null));
const PARTS = [
  { h: 'אישים', end: 'סדר ספרים', cat: 'sd-ishim', role: 'מחבר — מתוך ״אישים״ שבסדר הדורות', label: 'אישים' },
  { h: 'סדר ספרים', end: 'הגהות', cat: 'sd-sfarim', role: 'ספר — מתוך ״סדר ספרים״ שבסדר הדורות', label: 'סדר ספרים' },
];
const stat = {};
for (const P of PARTS){
  const st = at(P.h), en = at(P.end); const s = stat[P.cat] = { added: 0, linked: 0, stubs: 0 };
  for (let i = st + 1; i < en; i++){
    const m = L[i].match(/^<b>\(?([^<]+)<\/b>/); if (!m || done.has(i)) continue;
    const head = m[1].trim().replace(/[.,:]+$/, '');
    if (/^שמות (המחברים|כל הספרים)/.test(head)) continue;
    const body = strip(L[i]).replace(/^\(/, '').slice(head.length).replace(/^[\s,:]+/, '').replace(/\)?:?$/, '').trim();
    if (!body || (body.length < 60 && /^(עיין|ע"ל|ע' |עי' )/.test(body))) { s.stubs++; continue; }
    const ex = P.cat === 'sd-ishim' ? have.get(norm(head)) : null;
    if (ex && ex.sdIndex == null){ ex.sdIndex = i; ex.sdTitle = head; s.linked++; continue; }
    const name = head.replace(/^ר' /, 'רבי ');
    a.data.push({ name, cat: P.cat, aliases: name !== head ? [head] : [], role: P.role, dor: '', place: '', mentions: 0, inMishnah: false,
      methods: [{ explanation: (P.cat === 'sd-ishim' ? 'מחבר' : 'ספר') + ' שנרשם בחלק ״' + P.label + '״ שבספר ״סדר הדורות״. לשון הספר מובאת למטה; ״📜 בסדר הדורות״ פותח את הערך בספר.' }],
      midrash: [{ ref: 'סדר הדורות, ' + P.label + ' — ' + head, text: body.length > 700 ? body.slice(0, 700).replace(/\s\S*$/, '') + '…' : body }],
      src: 'סדר הדורות', sdIndex: i, sdTitle: head });
    done.add(i); s.added++;
  }
}
io.save(AF, a);
console.log(stat, 'total', a.data.length);
