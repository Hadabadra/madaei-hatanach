// =====================================================================
//  7.2.0 — קישורים לתוספים חדשים בחנות:
//   • ״אנצ׳ תורנית״ (local.hamichlol.torani, #1016): בכל כרטיס שיש לשמו (או לכינוי שלו) ערך
//     בתוסף — כפתור שפותח את הערך עצמו (param {articleId}); בדף מסכת/מדריך — ״מסכת X״.
//     אינדקס הכותרות: guides/_shared/hamichlol-titles.js (tools/linked-plugins/hamichlol-titles.py).
//   • ״מחברת עירובין״ (org.otzaria.eruvin-notebook, #1017): כפתור בסרגל של מסכת/מדריך עירובין.
//  לא מותקן → הצעה לפתוח את דף התוסף בחנות (offerStorePage). אין להפוך ל-type="module".
// =====================================================================
(function(){
  if (typeof STORE_PLUGINS === 'undefined') return;
  STORE_PLUGINS.hamichlol = { id: 'local.hamichlol.torani', name: 'אנצ׳ תורנית', store: '6b1edbb1496767f325ef04fa' };
  STORE_PLUGINS.eruvinNb = { id: 'org.otzaria.eruvin-notebook', name: 'מחברת עירובין', store: '6b1e8ab8b58239433f010490' };

  const norm = t => String(t || '').replace(/[֑-ׇ]/g, '').replace(/\s*\([^)]*\)\s*/g, ' ')
    .replace(/״/g, '"').replace(/׳/g, "'").replace(/[־-]/g, ' ').replace(/\s+/g, ' ').trim();
  // כל הערכים בתוסף שמתאימים לשם או לכינויים (בלי כפילויות)
  function hmFind(names){
    const T = window.HAMICHLOL_TITLES; if (!T) return [];
    const out = [], seen = new Set();
    names.forEach(n => { const k = norm(n); if (!k || k.length < 2) return; (T[k] || []).forEach(([id, title]) => { if (!seen.has(id)){ seen.add(id); out.push({ id, title: title || k }); } }); });
    return out.slice(0, 4);
  }
  window.hamichlolFind = hmFind;
  function openHm(id){ if (typeof openStorePlugin === 'function') openStorePlugin('hamichlol', { articleId: id }); }

  // ---- כרטיס: תיבה בסוף הכרטיס ----
  if (typeof openEntryDetail === 'function'){
    const _open = openEntryDetail;
    openEntryDetail = function(entry){
      const r = _open.apply(this, arguments);
      try {
        if (entry && entry.name && typeof entryModalInner !== 'undefined' && !entryModalInner.querySelector('.hm-links')){
          // כינויים — רק במדריכים הכלליים; במדריכי המסכתות הכינויים הם רשימת מושגים קשורים (״אונן״ בפסולי עבודה)
          const cat = (typeof catIdOfEntry === 'function' && catIdOfEntry(entry)) || (typeof currentGuideCat !== 'undefined' && currentGuideCat && currentGuideCat.id) || '';
          const core = /^(people|places|animal|flora|domem|amoraim|arachin|umot)$/.test(cat);
          const person = /^(people|amoraim|umot)$/.test(cat);
          const hits = hmFind([entry.name].concat(core ? (entry.aliases || []) : []))
            .filter(h => person ? !/\((ספר|הלכה|מקוואות|שבת|יחידת מידה)\)/.test(h.title) : !/\(אישיות/.test(h.title));
          if (hits.length){
            const box = document.createElement('div');
            box.className = 'hm-links mini-note'; box.style.marginTop = '1em';
            box.innerHTML = '<b>📘 ערך בתוסף ״אנצ׳ תורנית״:</b> ' + hits.map(h =>
              '<button type="button" class="hm-btn" data-hm-id="' + esc(h.id) + '">' + esc(h.title) + ' ›</button>').join(' ');
            entryModalInner.appendChild(box);
          }
        }
        // #1018 — ״מראות תורה״ למקום המדויק (בקשת המפתח בפורום, 14/12/2026: לא רק המסכת אלא המשנה/העמוד).
        // רק בכרטיסי מדריכי המסכתות והספרים (לא בכרטיסי חכמים — שם מאות מראי מקום).
        const cat2 = (typeof catIdOfEntry === 'function' && catIdOfEntry(entry)) || (typeof currentGuideCat !== 'undefined' && currentGuideCat && currentGuideCat.id) || '';
        if (entry && !/^(people|places|animal|flora|domem|amoraim|umot|arachin)$/.test(cat2) && typeof studyRefPartsOf === 'function'
            && typeof entryModalInner !== 'undefined' && !entryModalInner.querySelector('.marot-links')){
          const locs = marotLocsOf(studyRefPartsOf(entry));
          if (locs.length){
            const box = document.createElement('div');
            box.className = 'marot-links mini-note'; box.style.marginTop = '.6em';
            box.innerHTML = '<b>🧊 המחשה בתוסף ״מראות תורה״:</b> ' + locs.map(l =>
              '<button type="button" class="hm-btn" data-marot-book="' + esc(l.bookId) + '" data-marot-ref="' + esc(l.currentRef) + '">' + esc(l.label) + ' ›</button>').join(' ');
            entryModalInner.appendChild(box);
          }
        }
      } catch(_){}
      return r;
    };
    if (_open.__orig) openEntryDetail.__orig = _open.__orig;
  }
  document.addEventListener('click', ev => {
    const b = ev.target && ev.target.closest && ev.target.closest('[data-hm-id]');
    if (!b) return; ev.preventDefault(); ev.stopPropagation(); openHm(b.dataset.hmId);
  }, true);

  // מראי מקום במשנה ובבבלי → {bookId, currentRef} בפורמט שמראות תורה מקבל (לשונית אודות ← מפתחים שלו)
  function marotLocsOf(parts){
    const names = (typeof MASECHTOT_SEDARIM !== 'undefined') ? [].concat(...MASECHTOT_SEDARIM.map(x => x.list)) : [];
    const nameRe = names.length ? names.slice().sort((a, b) => b.length - a.length).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') : '[^\\s,]+(?: [^\\s,]+)?';
    const mRe = new RegExp('^משנה,?\\s+(' + nameRe + ')\\s+([א-ת]{1,3}),\\s*([א-ת]{1,3})');
    const bRe = new RegExp('^(?:תלמוד )?בבלי,?\\s+(' + nameRe + ')\\s+(?:דף\\s+)?([א-ת]{1,4})\\s*(ע"?[אב]|ע״[אב]|[.:])');
    const out = [], seen = new Set();
    (parts || []).forEach(p0 => {
      const p = String(p0 || '').replace(/[\u0591-\u05C7]/g, '').trim();
      let m = mRe.exec(p), l = null;
      if (m) l = { bookId: 'משנה ' + m[1], currentRef: m[1] + ', ' + m[2] + ', ' + m[3], label: 'משנה ' + m[1] + ' ' + m[2] + ', ' + m[3] };
      else if ((m = bRe.exec(p))){ const side = /ב|:/.test(m[3]) ? ':' : '.'; l = { bookId: m[1], currentRef: m[1] + ' ' + m[2] + side, label: m[1] + ' ' + m[2] + side }; }
      if (l && !seen.has(l.currentRef)){ seen.add(l.currentRef); out.push(l); }
    });
    return out.slice(0, 3);
  }
  window.marotLocsOf = marotLocsOf;
  document.addEventListener('click', async ev => {
    const b = ev.target && ev.target.closest && ev.target.closest('[data-marot-ref]');
    if (!b) return; ev.preventDefault(); ev.stopPropagation();
    const p = (typeof marotTorahPlugin === 'function') ? await marotTorahPlugin() : null;
    if (!p){ if (typeof offerStorePage === 'function') offerStorePage('marot'); return; }
    Otzaria.call('plugin.openOther', { pluginId: p.pluginId, param: { bookId: b.dataset.marotBook, currentRef: b.dataset.marotRef, source: PLUGIN_DISPLAY_NAME } })
      .catch(() => Otzaria.call('ui.showError', { message: 'לא ניתן לפתוח את "' + p.name + '" כרגע.' }).catch(() => {}));
  }, true);

  // ---- 7.2.0 (#975, #976): חיבורי החכם — לחיצים לספר בספריית אוצריא (library.findBooks) ----
  const workCache = new Map();
  async function findWorkBook(w){
    const q = String(w || '').replace(/[״"׳']/g, m => m).replace(/\s*\(.*?\)\s*/g, ' ').replace(/^ספר\s+/, '').trim();
    if (!q || !(window.Otzaria && Otzaria.call)) return null;
    if (workCache.has(q)) return workCache.get(q);
    let hit = null;
    try {
      const res = await Otzaria.call('library.findBooks', { query: q, limit: 8 });
      const list = (res && res.data !== undefined ? res.data : res) || [];
      const n = t => String(t || '').replace(/[״"׳'\u0591-\u05C7]/g, '').replace(/\s+/g, ' ').trim();
      hit = list.find(b => n(b.title) === n(q)) || list.find(b => n(b.title).indexOf(n(q)) === 0) || null;
    } catch(e){}
    workCache.set(q, hit); return hit;
  }
  function worksLinkify(root){
    (root || document).querySelectorAll('.work-item[data-work]:not([data-checked])').forEach(async el => {
      el.dataset.checked = '1';
      const b = await findWorkBook(el.dataset.work);
      if (!b) { el.title = 'החיבור לא נמצא בספריית אוצריא'; return; }
      el.classList.add('work-link'); el.setAttribute('role', 'button'); el.tabIndex = 0;
      el.title = 'פתיחת ״' + (b.title || b.bookId) + '״ בספריית אוצריא';
      el.addEventListener('click', () => { if (typeof openInReader === 'function') openInReader(b.bookId, ''); else Otzaria.call('reader.open', { bookId: b.bookId }).catch(() => {}); });
    });
  }
  window.worksLinkify = worksLinkify;
  if (typeof openEntryDetail === 'function'){
    const _o2 = openEntryDetail;
    openEntryDetail = function(){ const r = _o2.apply(this, arguments); setTimeout(() => { try { worksLinkify(typeof entryModalInner !== 'undefined' ? entryModalInner : document); } catch(_){} }, 50); return r; };
    if (_o2.__orig) openEntryDetail.__orig = _o2.__orig;
  }

  // ---- סרגל המדריך: מחברת עירובין + הערך של המסכת באנצ׳ תורנית ----
  function barButton(id, label, title, onClick){
    const bar = document.getElementById('guideViewBar'); if (!bar) return null;
    let b = document.getElementById(id);
    if (!b){ b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'tool-btn plugin-bar-btn';
      const t = document.getElementById('guideViewTitle'); if (t && t.nextSibling) bar.insertBefore(b, t.nextSibling); else bar.appendChild(b); }
    b.textContent = label; b.title = title; b.onclick = onClick; b.style.display = '';
    return b;
  }
  const hide = id => { const b = document.getElementById(id); if (b) b.style.display = 'none'; };
  function masechetNameNow(){
    const c = (typeof currentGuideCat !== 'undefined') ? currentGuideCat : null;
    if (!c) return '';
    if (/^masechet:/.test(c.id || '')) return c.id.slice(9);
    if (typeof MASECHET_TOOLS === 'object'){ for (const [n, g] of Object.entries(MASECHET_TOOLS)) if (g && g.guideId === c.id) return n; }
    return '';
  }
  function refreshBar(){
    const c = (typeof currentGuideCat !== 'undefined') ? currentGuideCat : null;
    const mas = masechetNameNow();
    if ((c && c.id === 'eruvin') || mas === 'עירובין')
      barButton('eruvinNbBtn', '✏️ מחברת עירובין', 'ציור תרשימים לסוגיות עירובין — בתוסף ״מחברת עירובין״', () => openStorePlugin('eruvinNb'));
    else hide('eruvinNbBtn');
    const hit = mas ? hmFind(['מסכת ' + mas])[0] : null;
    if (hit) barButton('hmMasBtn', '📘', 'הערך ״' + hit.title + '״ בתוסף ״אנצ׳ תורנית״', () => openHm(hit.id));
    else hide('hmMasBtn');
  }
  // כל פתיחה של מדריך/דף מסכת (גם מתוך היסטוריית הניווט) מחליפה את הכותרת — מאזינים לה
  const gt = document.getElementById('guideViewTitle');
  if (gt) new MutationObserver(() => setTimeout(refreshBar, 30)).observe(gt, { childList: true, characterData: true, subtree: true });
})();
