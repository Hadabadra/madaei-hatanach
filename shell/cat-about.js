// הסבר מקיף על קטגוריה (#755) והיסטוריית תקופת הגאונים (#756).
// ⓘ בכותרת כל קטגוריה ברשימה, וצ׳יפ ״ⓘ על הקטגוריה״ כשבוחרים קטגוריה אחת.
// הטקסט הכתוב: guides/_shared/cat-about.js (CAT_ABOUT). לכל קטגוריה מתווסף סיכום אוטומטי מהנתונים.
(function(){
  const ov = document.getElementById('catAboutOverlay');
  if (!ov) return;
  const titleEl = document.getElementById('catAboutTitle');
  const bodyEl = document.getElementById('catAboutBody');
  document.getElementById('catAboutClose').addEventListener('click', () => ov.classList.remove('open'));
  ov.addEventListener('click', e => { if (e.target === ov) ov.classList.remove('open'); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') ov.classList.remove('open'); });

  const ea = s => esc(s).replace(/"/g, '&quot;');
  const yearOf = e => { const m = ((e.methods && e.methods[0] && e.methods[0].explanation) || '').match(/בערך (\d{3,4})\)?/); return m ? +m[1] : null; };
  function count(list, f){ const m = new Map(); list.forEach(e => [].concat(f(e) || []).forEach(v => { if (v) m.set(v, (m.get(v) || 0) + 1); })); return [...m.entries()].sort((a, b) => b[1] - a[1]); }

  function autoSummary(cat, items){
    let h = `<h3>בקטגוריה</h3><p><b>${items.length}</b> ערכים${cat.era ? ` · ${esc(cat.era)}` : ''}.</p>`;
    const dors = count(items, e => e.dor && String(e.dor).replace(/^.*— /, ''));
    if (dors.length > 1) h += `<p><b>לפי דור / תקופה:</b> ${dors.slice(0, 12).map(([k, n]) => `${esc(k)} (${n})`).join(' · ')}</p>`;
    const places = count(items, e => e.place);
    if (places.length > 1) h += `<p><b>מקומות:</b> ${places.slice(0, 10).map(([k, n]) => `${esc(k)} (${n})`).join(' · ')}</p>`;
    const tags = count(items, e => typeof entryTagsOf === 'function' ? entryTagsOf(e) : []);
    if (tags.length > 1) h += `<p><b>מאפיינים:</b> ${tags.slice(0, 10).map(([k, n]) => `${esc(k)} (${n})`).join(' · ')}</p>`;
    const top = items.slice().sort((a, b) => (b.mentions || 0) - (a.mentions || 0) || (b.gallery ? 1 : 0) - (a.gallery ? 1 : 0)).slice(0, 14);
    h += `<p><b>ערכים בולטים:</b></p><div class="cat-about-links">${top.map(e => `<button type="button" class="chip" data-cat-entry="${ea(e.name)}">${esc(e.name)}</button>`).join('')}</div>`;
    return h;
  }

  // גאונים וסבוראים: טבלה כרונולוגית לפי ישיבה, מתוך הנתונים עצמם
  function geonimTable(items){
    const rows = items.map(e => ({ e, y: yearOf(e), p: /סורא|מחסיא/.test(e.place || '') ? 'סורא' : /פומבדיתא|פירוז|נהרדעא/.test(e.place || '') ? 'פומבדיתא' : 'אחר' }));
    const col = p => rows.filter(r => r.p === p).sort((a, b) => (a.y || 9999) - (b.y || 9999))
      .map(r => `<li><button type="button" class="lnk" data-cat-entry="${ea(r.e.name)}">${esc(r.e.name)}</button>${r.y ? ` <span class="muted">(${r.y})</span>` : ''}</li>`).join('');
    return `<h3>הגאונים לפי ישיבה (לפי סדר האגרת)</h3><p class="muted">שנה בסוגריים = שנה שהאגרת מציינת (תחילת כהונה או פטירה), מומרת למניינם בקירוב. בלי שנה = לפי סדר האגרת.</p>
      <div class="cat-about-cols"><div><h4>סורא (מתא מחסיא)</h4><ol>${col('סורא')}</ol></div><div><h4>פומבדיתא</h4><ol>${col('פומבדיתא')}</ol></div></div>`;
  }

  window.openCatAbout = function(catId){
    const g = currentGuideCat; if (!g) return;
    const cats = catsCache[g.id] || []; const cat = cats.find(c => c.id === catId); if (!cat) return;
    const items = (currentGuideData || []).filter(e => e.cat === catId);
    titleEl.textContent = `${cat.num ? cat.num + '. ' : ''}${cat.label}`;
    const written = (window.CAT_ABOUT || {})[g.id + ':' + catId];
    let h = cat.blurb ? `<p class="cat-about-blurb">${esc(cat.blurb)}</p>` : '';
    if (written) h += written;
    if (g.id === 'amoraim' && catId === 'geonim') h += geonimTable(items);
    h += autoSummary(cat, items);
    if (!written) h += `<p class="muted">הסבר מורחב על הקטגוריה הזו טרם נכתב (<a href="https://github.com/Hadabadra/madaei-hatanach/issues/755" data-ext="1">#755</a>). כאן מוצג הסיכום מתוך הנתונים.</p>`;
    bodyEl.innerHTML = h;
    bodyEl.scrollTop = 0;
    ov.classList.add('open');
  };

  bodyEl.addEventListener('click', e => {
    // 6.22.1 (#779): קישור לקטגוריה במדריך אחר — פותח את המדריך ובוחר את הקטגוריה
    const gl = e.target.closest('[data-goto-guide]');
    if (gl){ ov.classList.remove('open'); const chip = gl.dataset.gotoChip;
      Promise.resolve(openGuide(gl.dataset.gotoGuide)).then(() => setTimeout(() => { const c = document.querySelector('#guideChips [data-chip="' + chip + '"]'); if (c) c.click(); }, 150)); return; }
    const b = e.target.closest('[data-cat-entry]');
    if (b){ const entry = (currentGuideData || []).find(x => x.name === b.dataset.catEntry); if (entry){ ov.classList.remove('open'); openEntryDetail(entry); } return; }
    const a = e.target.closest('a[data-ext]');
    if (a){ e.preventDefault(); try { if (window.hbOpenExternal) window.hbOpenExternal(a.href, a.textContent); else Otzaria.call('app.openUrl', { url: a.href }); } catch (err) { window.open(a.href, '_blank'); } }
  });
})();
