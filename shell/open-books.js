// #810
// 6.24.0 — כפתורי ״פתיחה באוצריא״ בעמודי הספרים והמסכתות.
// ספר תנ״ך: הספר עצמו. מסכת (עמוד מסכת וכל מדריך מסכת — ערכין, חולין, סוכה): משנה · בבלי · ירושלמי · תוספתא —
// רק מה שקיים באמת לאותה מסכת (בבלי לפי BAVLI_DAPIM; ירושלמי — סדרים זרעים–נזיקין ונדה, בלי אבות ועדיות;
// תוספתא — כל המסכתות חוץ מאבות, תמיד, מדות וקנים).
// מזהי הספרים — כמו ב-parseMidrashRef (shell/refs.js): ״משנה X״, ״X״ (בבלי), ״תלמוד ירושלמי X״, ״תוספתא X״.
// אין להפוך ל-type="module". נטען לפני nav-history.js (שעוטף את openGuide).

const OB_TRACTATE_GUIDES = { 'parah': 'פרה', 'avodah-zarah': 'עבודה זרה', kelim: 'כלים', oholot: 'אהלות', negaim: 'נגעים', tamid: 'תמיד', zevachim: 'זבחים', menachot: 'מנחות', 'rosh-hashana': 'ראש השנה', yoma: 'יומא', kilayim: 'כלאים', eruvin: 'עירובין', shabbat: 'שבת', arachin: 'ערכין', chullin: 'חולין', sukkah: 'סוכה' };
const OB_NO_YERUSHALMI = new Set(['אבות', 'עדיות']);
const OB_NO_TOSEFTA = new Set(['אבות', 'תמיד', 'מדות', 'מידות', 'קנים']);

function obTractateBooks(name){
  const m = (typeof MISHNA_MASECHTOT !== 'undefined') ? MISHNA_MASECHTOT.find(x => x.name === name) : null;
  const bavli = typeof BAVLI_DAPIM !== 'undefined' && BAVLI_DAPIM.some(x => x.name === name);
  const out = [];
  if (m) out.push({ label: 'משנה', bookId: 'משנה ' + name });
  if (bavli) out.push({ label: 'בבלי', bookId: name });
  if (m && (['זרעים', 'מועד', 'נשים', 'נזיקין'].includes(m.seder) || name === 'נדה') && !OB_NO_YERUSHALMI.has(name)) out.push({ label: 'ירושלמי', bookId: 'תלמוד ירושלמי ' + name });
  if (m && !OB_NO_TOSEFTA.has(name)) out.push({ label: 'תוספתא', bookId: 'תוספתא ' + name });
  return out;
}
function obBooksForCat(cat){
  const id = cat && cat.id ? String(cat.id) : String(cat || '');
  if (id.startsWith('tanakh:')) { const n = id.slice(7); return [{ label: 'ספר ' + n, bookId: n }]; }
  const name = id.startsWith('masechet:') ? id.slice(9) : OB_TRACTATE_GUIDES[id];
  return name ? obTractateBooks(name) : [];
}
function obRender(cat){
  let box = document.getElementById('guideBookBtns');
  if (!box){
    const anchor = document.getElementById('guideMarotBtn') || document.getElementById('guideTempleBtn');
    if (!anchor || !anchor.parentNode) return;
    box = document.createElement('span'); box.id = 'guideBookBtns'; box.className = 'no-icons'; box.style.display = 'contents';
    anchor.parentNode.insertBefore(box, anchor.nextSibling);
  }
  const books = (window.Otzaria && Otzaria.call) ? obBooksForCat(cat) : [];
  box.innerHTML = books.map(b => `<button type="button" class="ob-btn nf-btn secondary" style="padding:0.3em 0.8em;font-size:0.87em;margin-inline:0.15em;" data-book="${esc(b.bookId)}" title="פתיחת ${esc(b.bookId)} בספריית אוצריא">${esc(b.label)} ↗</button>`).join('');
  box.querySelectorAll('.ob-btn').forEach(btn => btn.addEventListener('click', () => openInReader(btn.dataset.book, '')));
}
(function(){
  const orig = openGuide;
  openGuide = function(catId){
    const r = orig.apply(this, arguments);
    try { obRender(typeof catId === 'object' ? catId : { id: catId }); } catch(_){}
    return r;
  };
})();
