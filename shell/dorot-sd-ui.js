// 7.1.0 — ״שנות דור ודור״ מול סדר הדורות.
// (1) #1011 — בכל תקופה: כרטיס ״קורא הדורות — המקרא כמסורה״ עם המאורעות שאין אצלנו, מוצמדים לפסוק
//     (guides/_shared/dorot-mk.js, נוצר ב-tools/dorot-mikra/compare.py), קרדיט וכפתור לתוסף.
//     וגם שנות לידה/פטירה לאישים שאין להם שנים מפורשות (DOROT_MK_LIFE) — דרך lifeOf.
// (2) #1012 — בכל תקופה: כרטיס ״סדר הדורות — סדר ימות עולם״ עם כל השנים שיש להן ערך בספר
//     (guides/_shared/seder-hadorot-years.js, נוצר ב-tools/seder-hadorot/years.py), ופתיחת הספר בשורה.
// אין להפוך ל-type="module". נטען אחרי periods-v7.js ו-life-years.js.

const SDY_BOOK = 'סדר הדורות';
function sdyOpen(index){
  if (!(window.Otzaria && Otzaria.call)) return;
  Otzaria.call('reader.openBook', { bookId: SDY_BOOK, index: +index }).then(r => { if (!r || r.success === false) throw 0; })
    .catch(() => Otzaria.call('reader.openBookAtRef', { bookId: SDY_BOOK, ref: 'סדר ימות עולם', index: 0 }).catch(() => {}));
}
function mkCreditHTML(){
  const c = (typeof DOROT_MK_CREDIT === 'object') ? DOROT_MK_CREDIT : null;
  if (!c) return '';
  return `<p class="mini-note" style="margin-top:0.6em;">מקור: «${esc(c.part)}» בתוסף <b>«${esc(c.name)}»</b> מאת ${esc(c.author)} — השנים לפי ספר ״סדר הדורות״ (ו״סדר עולם רבה״), כל שנה מוצמדת שם לפסוק. הובאו כאן רק השורות שבתוסף המקור מסומנות כוודאיות ושאינן במחלוקת. תודה למחבר התוסף.
    <button type="button" class="nf-btn secondary" data-store-plugin="mikra" style="margin-inline-start:0.4em;">📖 לתוסף «${esc(c.name)}»</button></p>`;
}
function mkTableHTML(p){
  const list = (typeof DOROT_MK_EVENTS === 'object' && DOROT_MK_EVENTS[p.name]) || [];
  if (!list.length) return '';
  return `<div style="overflow-x:auto;"><table class="pv7-table" style="border-collapse:collapse;width:100%;"><thead><tr><th>שנה</th><th>מאורע</th><th>פסוק</th></tr></thead><tbody>`
    + list.map(e => `<tr><td style="white-space:nowrap;">${esc(periodYearStr(e.y))}${e.y2 ? '–' + esc(periodYearStr(e.y2)) : ''}</td><td>${esc(e.t)}</td>`
      + `<td style="white-space:nowrap;"><a href="#" class="xlink mk-verse" data-ref="${esc(e.src)}">${esc(e.src)}</a></td></tr>`).join('')
    + `</tbody></table></div>` + mkCreditHTML();
}
function sdyRange(p){
  // התקופה האחרונה ממשיכה עד סוף הספר (שנת ה׳תנ״ו), כדי שכל שנות הספר יופיעו
  const last = PERIODS[PERIODS.length - 1] === p;
  return [p.from, last ? 99999 : p.to];
}
function sdyTableHTML(p){
  if (typeof SD_YEARS === 'undefined') return '';
  const [a, b] = sdyRange(p);
  const list = SD_YEARS.filter(r => r[0] >= a && r[0] <= b);
  if (!list.length) return '';
  return `<p class="mini-note">כל השנים שיש להן ערך בחלק ״סדר ימות עולם״ שבספר ״סדר הדורות״ לרבי יחיאל היילפרין — בתוך שנות התקופה${b === 99999 ? ' ועד סוף הספר (שנת ה׳תנ״ו)' : ''}. ליד כל שנה — תחילת לשון הספר; ״פתיחה״ פותח את הספר באותה שנה בספריית אוצריא.</p>`
    + `<div style="overflow-x:auto;"><table class="pv7-table" style="border-collapse:collapse;width:100%;"><thead><tr><th>שנה</th><th>בסדר הדורות</th><th></th></tr></thead><tbody>`
    + list.map(r => `<tr><td style="white-space:nowrap;">${esc(periodYearStr(r[0]))}</td><td>${esc(r[2])}${r[3] > 3 ? ` <span class="muted">(${r[3]} פסקאות)</span>` : ''}</td>`
      + `<td><button type="button" class="nf-btn secondary sdy-open" data-sd-index="${r[1]}" style="padding:0.15em 0.6em;">📜 פתיחה</button></td></tr>`).join('')
    + `</tbody></table></div>`;
}

(function(){
  if (typeof buildPeriodsPageData !== 'function') return;
  const _build = buildPeriodsPageData;
  buildPeriodsPageData = function(){
    const r = _build.apply(this, arguments);
    try {
      PERIODS.forEach((p, i) => {
        const cid = 'per' + i, [a, b] = sdyRange(p);
        const nSd = (typeof SD_YEARS !== 'undefined') ? SD_YEARS.filter(x => x[0] >= a && x[0] <= b).length : 0;
        const nMk = ((typeof DOROT_MK_EVENTS === 'object' && DOROT_MK_EVENTS[p.name]) || []).length;
        if (nSd) r.data.push({ name: pv7Name('סדר הדורות — השנים בתקופה זו', p.name), aliases: ['סדר ימות עולם'], cat: cid,
          role: '📜 ' + nSd + ' שנים בספר', methods: [{ explanation: 'כל שנה בתקופה זו שיש לה ערך בספר ״סדר הדורות״, עם תחילת לשון הספר ופתיחה בספר עצמו.' }],
          note: 'מקור: סדר הדורות, סדר ימות עולם (ספריית אוצריא)', __table: 'sdy', __p: p });
        if (nMk) r.data.push({ name: pv7Name('קורא הדורות — מאורעות לפי הפסוקים', p.name), aliases: ['המקרא כמסורה'], cat: cid,
          role: '📖 ' + nMk + ' מאורעות · מתוך «המקרא כמסורה»', methods: [{ explanation: 'מאורעות התקופה לפי סדר הדורות, כל אחד מוצמד לפסוק — מתוך «קורא הדורות» שבתוסף «המקרא כמסורה». כאן רק מה שאין עדיין בכרטיסי המאורעות שלנו.' }],
          note: 'מקור: «המקרא כמסורה» (Bshlomecha) — סדר הדורות', __table: 'mk', __p: p });
      });
    } catch(_){}
    return r;
  };
  const _open = openEntryDetail;
  openEntryDetail = function(entry){
    const res = _open.apply(this, arguments);
    try {
      if (!entry || !entry.__table || (entry.__table !== 'sdy' && entry.__table !== 'mk')) return res;
      if (typeof entryModalInner === 'undefined' || entryModalInner.querySelector('.sdy-extras')) return res;
      const box = document.createElement('div'); box.className = 'sdy-extras';
      const html = entry.__table === 'sdy' ? sdyTableHTML(entry.__p) : mkTableHTML(entry.__p);
      box.innerHTML = typeof maskDivineName === 'function' ? maskDivineName(html) : html;
      entryModalInner.appendChild(box);
    } catch(_){}
    return res;
  };
  document.addEventListener('click', ev => {
    const s = ev.target && ev.target.closest && ev.target.closest('.sdy-open');
    if (s){ ev.preventDefault(); sdyOpen(s.dataset.sdIndex); return; }
    const v = ev.target && ev.target.closest && ev.target.closest('.mk-verse');
    if (v){
      ev.preventDefault();
      const x = typeof parseVerseRef === 'function' ? parseVerseRef(v.dataset.ref) : null;
      if (x && typeof openInReader === 'function') openInReader(x.bookId, x.ref);
    }
  });
})();

// שנות לידה/פטירה מ״קורא הדורות״ — רק כשאין לאדם שנים מפורשות משלנו
(function(){
  if (typeof lifeOf !== 'function' || typeof DOROT_MK_LIFE !== 'object') return;
  const _lo = lifeOf;
  lifeOf = function(entry){
    const base = _lo.apply(this, arguments);
    try {
      const m = entry && entry.id && DOROT_MK_LIFE[entry.id];
      if (!m || (base && !base.approx && !base.period)) return base;
      const [, b, d] = m;
      const both = b != null && d != null;
      const from = b != null ? b : (base ? base.from : d), to = d != null ? d : (base ? base.to : b);
      if (from > to) return base;
      const what = both ? 'לידה ופטירה' : (b != null ? 'שנת הלידה' : 'שנת הפטירה');
      return { from, to, approx: !both, period: false,
        basis: what + ' לפי ״סדר הדורות״, כפי שהיא מוצמדת לפסוק ב«קורא הדורות» שבתוסף «המקרא כמסורה» (Bshlomecha)'
          + (!both && base ? '; ' + (b != null ? 'הסוף' : 'ההתחלה') + ' — ' + base.basis : '') };
    } catch(_){ return base; }
  };
})();
