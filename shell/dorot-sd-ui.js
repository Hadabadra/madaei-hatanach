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

// #980 — מראי מקום בתוך טקסט הכרטיס (״מקור: בראשית מז, כח; נ, יג״, הערות, הסברים) — לחיצים, בכל הכרטיסים.
// רק פסוקי תנ״ך וספרי ההיסטוריה שבספרייה; מה שכבר קישור או כפתור — לא נוגעים.
function refLinkifyCard(root){
  if (!root || !document.createTreeWalker || typeof TANAKH_BOOKS === 'undefined') return;
  const books = TANAKH_BOOKS.concat(['תהילים']).sort((a, b) => b.length - a.length).map(b => b.replace(/ /g, '\\s'));
  const re = new RegExp('(' + books.join('|') + ')\\s([א-ת]{1,3}[׳״]?),\\s?([א-ת]{1,3}[׳״]?)((?:\\s?[–-]\\s?[א-ת]{1,3}[׳״]?)?)((?:;\\s?[א-ת]{1,3}[׳״]?,\\s?[א-ת]{1,3}[׳״]?(?:\\s?[–-]\\s?[א-ת]{1,3}[׳״]?)?)*)', 'g');
  const w = document.createTreeWalker(root, 4), nodes = [];
  for (let n = w.nextNode(); n; n = w.nextNode()){
    const p = n.parentNode;
    if (!p || (p.closest && p.closest('a,button,input,textarea,select,.no-reflink,h1,h2'))) continue;
    if (n.nodeValue && /[א-ת]{3}\s[א-ת]{1,3},/.test(n.nodeValue)) nodes.push(n);
  }
  nodes.forEach(n => {
    const s = n.nodeValue; let last = 0, m; const frag = document.createDocumentFragment(); re.lastIndex = 0; let any = false;
    while ((m = re.exec(s))){
      const book = m[1].replace(/\s+/g, ' ');
      const parts = [[m.index, m.index + m[0].length - (m[5] || '').length, m[2]]];
      // ההמשך אחרי ״;״ — אותו ספר, פרק אחר
      let off = parts[0][1];
      (m[5] || '').split(';').filter(Boolean).forEach(seg => { const st = s.indexOf(seg, off); parts.push([st + seg.search(/[א-ת]/), st + seg.length, seg.trim().split(',')[0].trim()]); off = st + seg.length; });
      parts.forEach(([a, b, ch]) => {
        if (a > last) frag.appendChild(document.createTextNode(s.slice(last, a)));
        const el = document.createElement('a'); el.href = '#'; el.className = 'xlink reflink'; el.textContent = s.slice(a, b);
        el.dataset.rbook = book === 'תהילים' ? 'תהלים' : book; el.dataset.rch = ch.replace(/[׳״]/g, '');
        el.title = 'פתיחה בספריית אוצריא'; frag.appendChild(el); last = b; any = true;
      });
    }
    if (!any) return;
    if (last < s.length) frag.appendChild(document.createTextNode(s.slice(last)));
    n.parentNode.replaceChild(frag, n);
  });
}
(function(){
  const _open = openEntryDetail;
  openEntryDetail = function(){
    const r = _open.apply(this, arguments);
    try { if (typeof entryModalInner !== 'undefined') refLinkifyCard(entryModalInner); } catch(_){}
    return r;
  };
  document.addEventListener('click', ev => {
    const a = ev.target && ev.target.closest && ev.target.closest('a.reflink');
    if (!a) return; ev.preventDefault();
    if (typeof openInReader === 'function') openInReader(a.dataset.rbook, 'פרק ' + a.dataset.rch);
  });
})();

// #978 — טבלה רחבה (מלכים, שליטים, סדר הדורות, קורא הדורות) צרה מדי בתצוגת הצד: כפתור לפתיחתה בחלון רחב
function wideTableButtons(root){
  if (!root) return;
  root.querySelectorAll('table.pv7-table').forEach(t => {
    const host = t.closest('div') || t;
    if (host.previousElementSibling && host.previousElementSibling.classList && host.previousElementSibling.classList.contains('wide-btn-row')) return;
    host.insertAdjacentHTML('beforebegin', '<p class="wide-btn-row" style="margin:0.4em 0;"><button type="button" class="nf-btn secondary wide-open">⛶ פתיחת הטבלה בחלון רחב</button></p>');
  });
}
(function(){
  const _open = openEntryDetail;
  openEntryDetail = function(){
    const r = _open.apply(this, arguments);
    try { if (typeof entryModalInner !== 'undefined') setTimeout(() => wideTableButtons(entryModalInner), 0); } catch(_){}
    return r;
  };
  document.addEventListener('click', ev => {
    const b = ev.target && ev.target.closest && ev.target.closest('.wide-open');
    if (b){
      ev.preventDefault();
      const tbl = b.parentNode.nextElementSibling; if (!tbl) return;
      const ov = document.createElement('div'); ov.className = 'wide-overlay';
      ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:var(--color-surface);overflow:auto;padding:1em 1.4em;';
      ov.innerHTML = '<p style="position:sticky;top:0;background:inherit;margin:0 0 0.6em;padding:0.3em 0;"><button type="button" class="nf-btn wide-close">✕ סגירה</button></p>';
      ov.appendChild(tbl.cloneNode(true));
      document.body.appendChild(ov);
      return;
    }
    const c = ev.target && ev.target.closest && ev.target.closest('.wide-close');
    if (c){ ev.preventDefault(); const o = c.closest('.wide-overlay'); if (o) o.remove(); }
  });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape'){ const o = document.querySelector('.wide-overlay'); if (o) o.remove(); } });
})();
