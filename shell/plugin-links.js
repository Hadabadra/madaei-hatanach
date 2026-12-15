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
      } catch(_){}
      return r;
    };
    if (_open.__orig) openEntryDetail.__orig = _open.__orig;
  }
  document.addEventListener('click', ev => {
    const b = ev.target && ev.target.closest && ev.target.closest('[data-hm-id]');
    if (!b) return; ev.preventDefault(); ev.stopPropagation(); openHm(b.dataset.hmId);
  }, true);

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
