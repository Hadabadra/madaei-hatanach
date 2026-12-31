// shell/free-search-ui.js — החיפוש החופשי בתיבת החיפוש שבעמוד הבית (#1266): תשובה בראש חלון התוצאות, וביצוע פעולות.
// ההבנה והתשובות: shell/free-search.js. כאן רק תצוגה, קריאות לאוצריא ואישור לפני שינוי הגדרה.
// מה שאינו שאלה (שם, פסוק) ממשיך בדיוק לזיהוי הקיים; רק אם הזיהוי לא מצא כלום מנסים גם כתיב קרוב.
window.FreeSearchUI = (function(){
  'use strict';
  let engine = null;
  async function ready(){
    await Promise.all(CATEGORIES.map(c => loadGuideData(c)));
    if (!engine) engine = FreeSearch.create({
      cats: CATEGORIES.map(c => ({ id: c.id, label: c.label, get data(){ return dataCache[c.id] || []; }, get groups(){ return catsCache[c.id] || []; } })),
      burials: window.BURIALS || {},
      lookup: w => window.MHKli ? MHKli.lookup(w) : Promise.reject(new Error('no dictionary'))
    });
    return engine;
  }
  const show = s => esc(maskDivineName(s == null ? '' : s));
  const catOf = id => CATEGORIES.find(c => c.id === id) || { id, label: '', icon: '' };
  const asMatches = a => (a || []).map(m => { const c = catOf(m.catId); return { catId: c.id, catLabel: c.label, catIcon: c.icon, name: m.name, entry: m.entry }; });
  const WHY = {
    dict: 'אוצר הלשון לא נטען, ולכן המילה לא נבדקה בו. אפשר לנסות שוב.',
    maybe: 'לא נמצאה תשובה בכתיב הזה. אולי הכוונה לאחד מאלה:',
    where: 'לא כתוב מקום לערך הזה.',
    action: 'לא נמצא מה לפתוח בשם הזה.'
  };

  function boxHTML(r, found){
    const p = (cls, s) => s ? '<p class="' + cls + '">' + s + '</p>' : '';
    if (r.kind === 'none') return p('fa-text', r.why === 'field' ? 'בכרטיס ״' + show(r.name) + '״ לא נמצא: ' + esc(r.label) : esc(WHY[r.why] || 'לא נמצאה תשובה לשאלה הזאת במדריכים ובאוצר הלשון.'))
      + (r.why === 'field' ? '<div class="fa-acts"><button type="button" class="panel-btn" data-fa="card">לכרטיס המלא</button></div>' : '')
      + (found ? p('fa-more', 'ערכים שזוהו במילות השאלה') : r.why !== 'maybe' && r.more && r.more.length ? p('fa-more', 'עוד אפשרויות') : '');
    const btn = { entry: ['card', 'לכרטיס המלא'], field: ['card', 'לכרטיס המלא'], word: ['word', 'לאוצר הלשון'], group: ['group', 'לכל הקבוצה במדריך'] }[r.kind];
    return p('fa-near', r.near ? 'הובן: ' + show(r.near) : r.typed ? 'הובן: ' + show(r.typed) : '')
      + (r.kind === 'entry' ? '<h3 class="fa-title">' + show(r.name) + '</h3>' : r.kind === 'group' ? '<h3 class="fa-title">' + show(r.name) + '</h3>' : '')
      + p('fa-text', show(r.answer).replace(/\n/g, '<br>')) + p('fa-note', show(r.note)) + p('fa-src', 'מקור: ' + show(r.source))
      + (btn ? '<div class="fa-acts"><button type="button" class="panel-btn" data-fa="' + btn[0] + '">' + btn[1] + '</button></div>' : '')
      + (r.more && r.more.length ? p('fa-more', r.kind === 'group' ? 'הכרטיסים שבקבוצה' : 'עוד אפשרויות') : '');
  }
  function render(r, text, found){
    showResults(found && found.length ? found : asMatches(r.more), text);
    const box = document.getElementById('freeAnswer'), any = !!(found && found.length) || !!(r.more && r.more.length);
    box.innerHTML = boxHTML(r, !!(found && found.some(m => m.confidence !== 'אפשרי'))); box.hidden = false;
    document.getElementById('resultsTitle').textContent = 'תשובה';
    resultsQuote.textContent = 'השאלה: "' + text + '"';
    if (!any && r.kind !== 'none') noResults.style.display = 'none';
    const modal = document.getElementById('resultsModal'); modal.classList.add('fa-on'); modal.classList.toggle('fa-only', !any);
    box.onclick = ev => {
      const b = ev.target.closest('[data-fa]'); if (!b) return;
      if (b.dataset.fa === 'card') openEntryDetail(r.entry);
      else if (b.dataset.fa === 'word'){ closeResultsAll(); MHKli.openPage(r.word, '', '', true); }
      else openGroup(r.catId, r.groupId);
    };
  }
  async function openGroup(catId, groupId){
    closeResultsAll(); await openGuide(catId);
    activeGuideChips.clear(); activeGuideChips.add(groupId); renderGuideChips(); renderGuideGrid('');
  }

  // ---------- פעולות ----------
  async function act(a){
    if (a.type === 'pref'){   // הגדרה משתנה רק אחרי אישור
      if (!(await uiConfirm('לשנות את ההגדרה?\n' + a.label, 'לשנות'))) return;
      let v = a.val; if (a.key === 'scale'){ const el = document.getElementById('setScale'); v = Math.max(+el.min, Math.min(+el.max, (+uiPrefs.scale || 100) + (+a.val))); }
      setPref(a.key, v); syncSettingsUI(); return;
    }
    if (a.type === 'settings') return openSettings();
    if (a.type === 'guide') return openGuide(a.catId);
    if (a.type === 'open'){
      if (!(window.Otzaria && Otzaria.call)) return uiAlert('פתיחת ספר אפשרית רק בתוך אוצריא.');
      return openInReader(a.bookId, a.loc);
    }
    ({ kli: () => MHKliPage(''), books: openBooksPage, dates: openDatesPage, periods: openPeriodsPage, personal: () => openPersonalArea(), reader: () => window.StudyReader && StudyReader.resume() })[a.page]();
  }

  // מחזיר true אם טופל כאן; false — הזיהוי הקיים ממשיך כרגיל
  async function run(text, identifyNow){
    if (!window.FreeSearch || text.split(/\s+/).length > 14) return false;
    const en = await ready(), r = await en.ask(text);
    if (r.kind === 'action'){ homeSearch.value = ''; act(r.act).catch(e => console.warn('madaei-hatanach: free search', e)); return true; }
    if (r.kind !== 'pass' && r.kind !== 'none'){ render(r, text); return true; }
    if (r.kind === 'none' && r.more && r.more.length || r.why === 'field'){ render(r, text); return true; }
    const found = /[א-ת]/.test(text) ? await identifyNow() : [];
    if (r.kind === 'none'){ render(r, text, found); return true; }
    if (!found.length){ const b = await en.ask(text, { bare: true }); if (b.kind !== 'pass'){ render(b, text); return true; } }
    showResults(found, text); return true;
  }
  return { run, ready };
})();
