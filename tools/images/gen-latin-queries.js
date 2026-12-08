// #750 — שאילתות תמונה לכל ערך בלי תמונה שיש לו שם מדעי בנתונים (methods[].latin / academic).
// הרצה: node tools/images/gen-latin-queries.js animal flora — מוסיף לקובצי <מדריך>-queries.json רק ערכים חדשים.
// ערך שכל זיהוייו ״לא אומת״ — מדלגים (אין תמונה לזיהוי לא ודאי).
const fs = require('fs');
for (const g of process.argv.slice(2)) {
  const w = {}; new Function('window', fs.readFileSync(`guides/${g}/data/${g}-data.js`, 'utf8').replace(/^(const|let) /mg, 'var ').replace(/var (DATA|CATS|CARD_IMAGES)\b/g, 'window.$1'))(w);
  const imgs = fs.readFileSync(`guides/${g}/data/${g}-data-images.js`, 'utf8');
  const qf = `tools/images/${g}-queries.json`, Q = JSON.parse(fs.readFileSync(qf, 'utf8'));
  let added = 0, noLatin = 0;
  for (const e of (w.DATA || [])) {
    if (e.img || imgs.includes(`"${g}:${e.name}"`) || Q[e.name]) continue;
    const ms = (e.methods || []).filter(m => m && m.latin && !/לא אומת/.test(m.confidence || ''));
    const lat = ms.map(m => (String(m.latin).replace(/\(.*?\)/g, '').trim().match(/^[A-Z][a-z]+(?: [a-z\-]+)?/) || [])[0]).find(Boolean);
    if (!lat) { noLatin++; continue; }
    Q[e.name] = { q: lat, must: [lat.split(' ')[0].toLowerCase()] }; added++;
  }
  fs.writeFileSync(qf, JSON.stringify(Q, null, 1));
  console.log(g, 'נוספו', added, 'בלי שם מדעי תקין', noLatin);
}
