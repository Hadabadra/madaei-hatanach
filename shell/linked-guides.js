// 7.0.0 (#969) — בסוף כל כרטיס: באילו מדריכי מסכתות וספרים (המדריכים הייעודיים) הערך מקושר, עם מעבר אליהם.
// האינדקס נבנה מראש: guides/_shared/linked-guides-index.js (tools/linked-guides/build.js). אין להפוך ל-type="module".
(function(){
  if (typeof openEntryDetail !== 'function') return;
  const _open = openEntryDetail;
  openEntryDetail = function(entry){
    const r = _open.apply(this, arguments);
    try {
      if (!entry || !entry.name || typeof LINKED_GUIDES_INDEX !== 'object' || entryModalInner.querySelector('.linked-guides')) return r;
      const cat = (typeof catIdOfEntry === 'function' && catIdOfEntry(entry)) || (typeof currentGuideCat !== 'undefined' && currentGuideCat && currentGuideCat.id) || '';
      const list = LINKED_GUIDES_INDEX[cat + '|' + entry.name];
      if (!list || !list.length) return r;
      const label = id => { const c = (typeof CATEGORIES !== 'undefined' ? CATEGORIES : []).find(x => x.id === id); return c ? (c.icon || '📜') + ' ' + c.label : id; };
      const box = document.createElement('div');
      box.className = 'linked-guides mini-note';
      box.style.marginTop = '1.2em';
      box.innerHTML = '<b>📚 מקושר במדריכי המסכתות והספרים:</b> ' + list.map(([g, n]) =>
        `<a href="#" class="xlink" data-goto-cat="${esc(g)}" data-goto-entry="${esc(n)}">${esc(label(g))} — ${esc(n)}</a>`).join(' · ');
      entryModalInner.appendChild(box);
    } catch(_){}
    return r;
  };
})();
