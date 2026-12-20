// #1012 — כל ערכי ״סדר תנאים ואמוראים״ שבספר ״סדר הדורות״ (ספריית אוצריא) במדריך החכמים.
// שלב 1: קישור נוסף (sdIndex/sdTitle) לחכמים שכבר במדריך — בהשוואת שם רופפת יותר מ-6.5.0
//         (ר׳/רבי/רב, ״בריה ד״/״בר״, סוגריים). שם שמתאים לכמה חכמים — לא מקשרים.
// שלב 2: ערך שלא נמצא לו חכם במדריך, ואינו הפניה בלבד (״ע״ל…״) — נוסף כחכם חדש בקטגוריה
//         ״seder-hadorot״ (מ-7.8.0 הקטגוריה בוטלה — אחרי הרצה להריץ tools/sd-classify/classify.js, #1070), עם לשון סדר הדורות כמובאה (נחלת הכלל, ורשה תרל״ח) ומעבר לשורה בספר.
//         מסומן ״לא אומת״ שאינו כפילות של חכם הקיים במדריך בשם אחר.
//   node tools/seder-hadorot/sages.js "<…/אוצריא/ספרות עזר/תולדות עם ישראל/סדר הדורות.txt>"
const fs = require('fs'), path = require('path');
const io = require(path.resolve(__dirname, '../../_עבודה/scripts/data-io.js'));
const AF = 'guides/amoraim/data/amoraim-data.js';
const a = io.load(AF);
const L = fs.readFileSync(process.argv[2], 'utf8').split('\n');
const st = L.findIndex(l => l.includes('<h2>סדר תנאים ואמוראים</h2>')), en = L.findIndex(l => l.includes('<h2>אישים</h2>'));
const strip = s => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const norm = s => strip(s).replace(/[֑-ׇ]/g, '').replace(/\(.*?\)/g, ' ').replace(/[׳'"״]/g, "'")
  .replace(/(^| )ר' /g, '$1ר ').replace(/(^| )רבי /g, '$1ר ').replace(/(^| )רב /g, '$1ר ').replace(/(^| )רבן /g, '$1ר ')
  .replace(/ ברי'? ?ד/g, ' בר ').replace(/ בריה ד/g, ' בר ').replace(/ בר' /g, ' בר ').replace(/ בן /g, ' בר ')
  .replace(/'/g, '').replace(/[^א-ת ]/g, ' ').replace(/\s+/g, ' ').trim();
// חכמי המדריך לפי שם מנורמל
const byName = new Map();
a.data.forEach((e, i) => [e.name.replace(/\s*\(\d+\)\s*$/, ''), ...(e.aliases || [])].forEach(n => {
  const k = norm(n); if (!k) return; if (!byName.has(k)) byName.set(k, new Set()); byName.get(k).add(i); }));
const SD_NOT_NAMES = ['כתב', 'כתב היוחסין', 'היוחסין', 'וכתב', 'יען', 'ויען', 'ובתענית', 'ומקושיות', 'באשר', 'ודע', 'דע',
  'בעירובין', 'בקדושין', 'בגיטין', 'והנה', 'הנה', 'ונראה', 'ויש', 'אבל', 'אלא', 'ובתורת', 'ואסדר', 'א"ר', "בתוס'", 'ומצאתי',
  'והיה', 'ויהי', 'ועפ"ז', 'עיין', 'בשם', 'במדרש', 'אלו', 'בש"ר', 'אמר', 'ובערוך', 'והוא', 'הנזכרים'];
const linked = new Set(a.data.filter(e => e.sdIndex != null).map(e => e.sdIndex));
const heads = [];
for (let i = st + 1; i < en; i++){
  const m = L[i].match(/^<b>([^<]+)<\/b>/); if (!m) continue;
  // גוף הערך: השורה וכל השורות שאחריה עד הכותרת הבאה
  let body = strip(L[i]).slice(m[1].length).trim(), j = i + 1;
  while (j < en && !/^<b>/.test(L[j]) && !/^<h/.test(L[j])) { body += ' ' + strip(L[j]); j++; }
  heads.push({ i, h: m[1].trim().replace(/[.,:]+$/, ''), body: body.trim() });
}
let link2 = 0, added = 0, stubs = 0, amb = 0;
const usedIdx = new Set();
for (const s of heads){
  if (linked.has(s.i)) continue;
  const cand = byName.get(norm(s.h));
  if (cand && cand.size === 1){
    const e = a.data[[...cand][0]];
    if (e.sdIndex == null && !usedIdx.has(e)){ e.sdIndex = s.i; e.sdTitle = s.h; usedIdx.add(e); link2++; continue; }
    continue;   // כבר מקושר לערך אחר בסדר הדורות — כנראה אותו חכם
  }
  if (cand && cand.size > 1){ amb++; continue; }
  const short = s.body.length < 140;
  if (short && /(^|\s)(ע"ל|עיין|ע' ל|ע"ש|עי' ל|ע' ר)/.test(s.body)) { stubs++; continue; }
  if (!s.body) { stubs++; continue; }
  // #1091: פסקת-המשך שפותחת במילה מודגשת (״ויהי״, ״והנה״, ״כתב היוחסין״…) אינה חכם — שייכת לערך שלפניה.
  // ר׳ tools/fixes/reports-2012.js (הרשימה זהה), שהעביר את לשונן לערך הקודם.
  if (SD_NOT_NAMES.includes(s.h)) { stubs++; continue; }
  const name = s.h.replace(/^\(ר'\)\s*/, "ר' ").replace(/^ר' /, 'רבי ').replace(/^ר /, 'רבי ');
  const quote = s.body.length > 900 ? s.body.slice(0, 900).replace(/\s\S*$/, '') + '…' : s.body;
  if (a.data.some(e => e.sdIndex === s.i)) continue;
  a.data.push({ name, cat: 'seder-hadorot', aliases: name !== s.h ? [s.h] : [], role: 'ערך בסדר הדורות — סדר תנאים ואמוראים',
    dor: '', place: '', mentions: 0, inMishnah: false,
    methods: [{ explanation: 'חכם שערכו מובא בספר ״סדר הדורות״ (חלק ״סדר תנאים ואמוראים״), ולא נמצא לו עדיין כרטיס במדריך. לשון הספר מובאת למטה; לחיצה על ״📜 בסדר הדורות״ פותחת את הערך בספר. ייתכן שזה חכם שכבר יש לו כרטיס בשם אחר — לא אומת.' }],
    midrash: [{ ref: 'סדר הדורות, סדר תנאים ואמוראים — ' + s.h, text: quote }],
    src: 'סדר הדורות', sdIndex: s.i, sdTitle: s.h, unv: true });
  added++;
}
io.save(AF, a);
console.log({ heads: heads.length, alreadyLinked: linked.size, link2, ambiguous: amb, stubs, added, total: a.data.length });
