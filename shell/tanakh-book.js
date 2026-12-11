// 6.18.0 (#669) — עמוד לכל אחד מכ״ד ספרי התנ״ך, כמו עמודי המסכתות (shell/masechet.js):
// כרטיסים מקושרים לכל הערכים שנזכרים בספר (מאינדקס ״היכן נזכר״ ומהפסוקים שבכרטיסים עצמם),
// עם סינון לפי פרק, ובחמשת החומשים — גם לפי פרשה. אין להפוך ל-type="module".

const TANAKH_24 = [
  { name: 'בראשית', books: ['בראשית'] }, { name: 'שמות', books: ['שמות'] }, { name: 'ויקרא', books: ['ויקרא'] },
  { name: 'במדבר', books: ['במדבר'] }, { name: 'דברים', books: ['דברים'] }, { name: 'יהושע', books: ['יהושע'] },
  { name: 'שופטים', books: ['שופטים'] }, { name: 'שמואל', books: ['שמואל א', 'שמואל ב'] }, { name: 'מלכים', books: ['מלכים א', 'מלכים ב'] },
  { name: 'ישעיהו', books: ['ישעיהו'] }, { name: 'ירמיהו', books: ['ירמיהו'] }, { name: 'יחזקאל', books: ['יחזקאל'] },
  { name: 'תרי עשר', books: ['הושע', 'יואל', 'עמוס', 'עובדיה', 'יונה', 'מיכה', 'נחום', 'חבקוק', 'צפניה', 'חגי', 'זכריה', 'מלאכי'] },
  { name: 'תהלים', books: ['תהלים'] }, { name: 'משלי', books: ['משלי'] }, { name: 'איוב', books: ['איוב'] },
  { name: 'שיר השירים', books: ['שיר השירים'] }, { name: 'רות', books: ['רות'] }, { name: 'איכה', books: ['איכה'] },
  { name: 'קהלת', books: ['קהלת'] }, { name: 'אסתר', books: ['אסתר'] }, { name: 'דניאל', books: ['דניאל'] },
  { name: 'עזרא ונחמיה', books: ['עזרא', 'נחמיה'] }, { name: 'דברי הימים', books: ['דברי הימים א', 'דברי הימים ב'] },
];
const TB_GUIDES = [
  { id: 'ishim', guide: 'people', label: 'אישים', blurb: 'האישים שנזכרים בספר.' },
  { id: 'makom', guide: 'places', label: 'מקומות', blurb: 'ערים, ארצות, הרים ונהרות שבספר.' },
  { id: 'chai', guide: 'animal', label: 'בעלי חיים', blurb: 'בהמות, חיות, עופות ושרצים שבספר.' },
  { id: 'tzomeach', guide: 'flora', label: 'צומח', blurb: 'אילנות, פירות, ירקות ותבואה שבספר.' },
  { id: 'kelim', guide: 'domem', label: 'כלים, אבנים ומטבעות', blurb: 'כלים, בגדים, אבנים, מטבעות ומידות שבספר.' },
  { id: 'mikdash', guide: 'beithamikdash', label: 'המשכן ובית המקדש', blurb: 'חלקי המשכן והמקדש וכליו.' },
  { id: 'tkufot', guide: 'periods', label: 'תקופות', blurb: 'תקופות שמראי המקום שלהן בספר.' },   // #901
  { id: 'yamim', guide: 'dates', label: 'ערך היום', blurb: 'תאריכים שמקורם בספר.' },
];
const TB_MENTION_NAME = b => b === 'תהלים' ? 'תהילים' : b;

async function openTanakhBookPage(name){
  const def = TANAKH_24.find(t => t.name === name); if (!def) return;
  if (typeof ensureAllGuidesLoaded === 'function') await ensureAllGuidesLoaded();
  if (typeof loadMentions === 'function') { try { await loadMentions(); } catch(_){} }
  const md = (typeof mentionsData === 'function') ? mentionsData() : null;
  const multi = def.books.length > 1;
  const isTorah = typeof PARASHOT !== 'undefined' && PARASHA_BOOK_ORDER.indexOf(def.books[0]) !== -1;
  const units = {};   // key → Set("ספר פרק") ;  verses → [book, ch, v]
  const verses = {};
  const add = (k, book, ch, v) => {
    const lbl = (multi ? book + ' ' : '') + numToHeb(ch);
    (units[k] = units[k] || new Set()).add(lbl);
    if (v) (verses[k] = verses[k] || []).push([book, ch, v]);
  };
  // א. אינדקס ״היכן נזכר״
  def.books.forEach(book => {
    const b = md && md.books && md.books['תנ״ך ' + TB_MENTION_NAME(book)];
    if (!b) return;
    Object.entries(b.e).forEach(([id, us]) => {
      const ent = md.ents[id]; if (!ent || ent[0] === 'people') return;   // באישים — רק לפי הפסוקים שבכרטיס (שם זהה ≠ אותו אדם)
      us.forEach(i => { const [c, v] = String(b.u[i] || '').split(':'); const ch = gematriaValue(c || ''); if (ch) add(ent[0] + '|' + ent[1], book, ch, gematriaValue(v || '')); });
    });
  });
  // ב. הפסוקים שבכרטיסים עצמם
  TB_GUIDES.forEach(g => (dataCache[g.guide] || []).forEach(e => (e.verses || []).forEach(vr => {
    const r = String((vr && vr.ref) || '');
    const book = def.books.find(bk => r.startsWith(bk + ' ') || r.startsWith(bk + ','));
    if (!book) return;
    const m = r.slice(book.length).match(/([א-ת]+)\s*,\s*([א-ת]+)?/); if (!m) return;
    add(g.guide + '|' + e.name, book, gematriaValue(m[1]), m[2] ? gematriaValue(m[2]) : 0);
  })));
  const data = [];
  Object.keys(units).forEach(k => {
    const [guide, nm] = [k.slice(0, k.indexOf('|')), k.slice(k.indexOf('|') + 1)];
    const ctx = TB_GUIDES.find(c => c.guide === guide); if (!ctx) return;
    const entry = (dataCache[guide] || []).find(e => e.name === nm); if (!entry || (Array.isArray(entry.disambig) && entry.disambig.length)) return;
    const us = [...units[k]].sort((a, b) => tbOrder(a, def) - tbOrder(b, def));
    const parashot = isTorah ? [...new Set((verses[k] || []).map(([bk, ch, v]) => (PARASHOT.find(p => verseInParasha(bk, ch, v || 1, p)) || {}).name).filter(Boolean))] : [];
    const desc = entry.explanation || (entry.methods && entry.methods[0] && entry.methods[0].explanation) || entry.note || '';
    // #911 — מראה מקום מדויק: פרק ופסוק (כשידוע), לחיץ בכרטיס
    const tv = [...new Set((verses[k] || []).sort((a, b) => tbOrder((multi ? a[0] + ' ' : '') + numToHeb(a[1]), def) - tbOrder((multi ? b[0] + ' ' : '') + numToHeb(b[1]), def) || a[2] - b[2])
      .map(([bk, ch, v]) => bk + ' ' + numToHeb(ch) + (v ? ', ' + numToHeb(v) : '')))];
    const where = tv.length ? tv.slice(0, 8).map(r => r.slice(r.indexOf(' ') + 1)).join('; ') + (tv.length > 8 ? '; …' : '') : us.join(', ');
    data.push({ name: entry.name, aliases: entry.aliases || [], cat: ctx.id, daf: us[0] || '', dafs: us, parashot, tverses: tv,
      link: { cat: guide, entry: entry.name }, unitKind: 'פרק',
      explanation: 'נזכר ב' + (tv.length ? ': ' : 'פרקים: ') + where + ' · ' + String(desc).replace(/<[^>]+>/g, '').slice(0, 160) });
  });
  // #901 — תקופות וערך היום שמקורם בספר
  if (typeof virtualRefEntries === 'function') virtualRefEntries(def.books, name).forEach(e => data.push(e));
  const order = id => TB_GUIDES.findIndex(c => c.id === id);
  data.sort((a, b) => order(a.cat) - order(b.cat) || b.dafs.length - a.dafs.length || a.name.localeCompare(b.name, 'he'));
  const used = new Set(data.map(e => e.cat));
  let cats = TB_GUIDES.filter(c => used.has(c.id)).map(c => ({ id: c.id, label: c.label, blurb: c.blurb }));
  // #940 — ספר עם מדריך ייעודי: המדריך משולב בעמוד הספר, קטגוריותיו ראשונות
  const tg = TANAKH_GUIDES[name];
  const ded = (tg && typeof dedicatedGuidePart === 'function') ? await dedicatedGuidePart(tg.guideId, name) : null;
  if (ded){ data.unshift(...ded.data); cats = ded.cats.concat(cats); }
  cats = cats.map((c, i) => Object.assign({}, c, { num: numToHeb(i + 1) }));
  const dedCat = tg && CATEGORIES.find(c => c.id === tg.guideId);
  const cat = { id: 'tanakh:' + name, label: 'ספר ' + name + (tg ? ' · ' + tg.label.replace(/^[^—]*—\s*/, '') : ''), icon: dedCat ? dedCat.icon : '📖', noIdentify: true, virtual: true, unitKind: 'פרק' };
  if (dedCat) loadGuideImages(dedCat).catch(() => null);
  dataCache[cat.id] = data; catsCache[cat.id] = cats; imagesCache[cat.id] = imagesCache[cat.id] || {};
  TB_GUIDES.forEach(c => { const tc = CATEGORIES.find(x => x.id === c.guide);
    if (tc && used.has(c.id)) loadGuideImages(tc).then(() => { if (currentGuideCat && currentGuideCat.id === cat.id && guideView.classList.contains('open') && guideViewMode === 'grid') renderGuideGrid(guideSearchBox.value); }).catch(() => null); });
  const fromTalmud = typeof talmudView !== 'undefined' && talmudView.classList.contains('open');
  if (typeof closeTalmudView === 'function') closeTalmudView();
  const r = openGuide(cat, null); window.__guideReturn = fromTalmud ? 'talmud' : null; return r;
}
function tbOrder(lbl, def){
  const parts = String(lbl).split(' '); const ch = gematriaValue(parts.pop());
  const bk = parts.join(' '); const bi = Math.max(0, def.books.indexOf(bk));
  return bi * 1000 + ch;
}
// #822–#824 — מדריכים ייעודיים לספרי תנ״ך (בנוסף לעמוד הספר): כרטיס נוסף ליד הספר
const TANAKH_GUIDES = {
  'שמות': { guideId: 'mishkan', label: 'שמות — המשכן וכליו' },   // #941
  'יהושע': { guideId: 'yehoshua', label: 'יהושע — נחלות וערי מקלט' },   // #824
  'במדבר': { guideId: 'bamidbar', label: 'במדבר — המחנה והמסעות' },   // #823
  'יחזקאל': { guideId: 'yechezkel', label: 'יחזקאל מ–מח — מקדש העתיד' },   // #822
};
function tanakhBooksGridHtml(){
  // #938/#940 — ספר עם מדריך ייעודי: איקון ייחודי בתוך מסגרת הספר, והמדריך משולב בעמוד הספר
  return `<h3 class="masechet-seder-head">ספרי התנ״ך</h3><div class="cards masechtot-grid tanakh-books-grid">` +
    TANAKH_24.map(t => { const g = TANAKH_GUIDES[t.name];
      return `<div class="card${g ? ' tool-has-content' : ''}" data-tanakh-book="${esc(t.name)}" role="button" tabindex="0"${g ? ` title="${esc(g.label)} — מדריך ייעודי משולב בעמוד הספר"` : ''}>`
        + `<img class="icon-img" src="${g ? 'icon/masechtot/' + esc(g.guideId) + '.png' : 'icon/icon.png'}" alt="" onerror="this.src='icon/icon.png'"><span class="label">${esc(t.name)}</span></div>`; }).join('') + `</div>`;
}
document.addEventListener('click', ev => {
  const g = ev.target.closest && ev.target.closest('[data-tanakh-guide]');
  if (!g) return;
  ev.preventDefault(); ev.stopPropagation();
  const fromTalmud = typeof talmudView !== 'undefined' && talmudView.classList.contains('open');
  if (typeof closeTalmudView === 'function') closeTalmudView();
  openGuide(g.dataset.tanakhGuide, null); window.__guideReturn = fromTalmud ? 'talmud' : null;
}, true);
document.addEventListener('click', ev => {
  const c = ev.target.closest && ev.target.closest('[data-tanakh-book]');
  if (c){ ev.preventDefault(); ev.stopPropagation(); openTanakhBookPage(c.dataset.tanakhBook); }
}, true);
