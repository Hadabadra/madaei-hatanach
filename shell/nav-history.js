// =====================================================================
//  6.16.0 (#567) — היסטוריית ניווט כמו בדפדפן: כפתורי ⟶ חזרה / ⟵ קדימה בכל
//  סרגל עליון, Alt+חיצים וכפתורי העכבר הצדדיים.
//  כל מסך מזוהה לפי מה שגלוי (דף הבית, מדריך, דף מסכת, ציורים וכלי עזר,
//  מדריך מוטמע/דף אישי, עמוד העץ). פונקציות הפתיחה עטופות כדי לדעת *איזה*
//  מדריך/דף נפתח, ו-MutationObserver רושם כל מעבר — בלי לגעת בכפתורי ״חזרה״
//  הקיימים, שממשיכים לעבוד כמו קודם (ונרשמים בהיסטוריה כמעבר רגיל).
// =====================================================================
(function(){
  const MAX = 60;
  const H = { list: [], idx: -1, restoring: false };
  let guideMeta = null, frameMeta = null, treeMeta = null;

  const wrap = (name, before) => {
    const orig = window[name]; if (typeof orig !== 'function') return;
    window[name] = function(){ if (!H.restoring) before.apply(null, arguments); return orig.apply(this, arguments); };
    window[name].__orig = orig;
  };
  wrap('openGuide', (catId) => { if (typeof catId === 'string') guideMeta = { t: 'guide', id: catId }; });
  wrap('openMasechetPage', (name) => { guideMeta = { t: 'mas', name: String(name || '') }; });
  wrap('openDatesPage', () => { guideMeta = { t: 'dates' }; });   // 6.23.0 (#778)
  wrap('openPeriodsPage', () => { guideMeta = { t: 'periods' }; });   // 6.25.0 — מדריך תקופות
  wrap('openExternalGuide', (path, title) => { frameMeta = { t: 'ext', path: String(path || ''), title: String(title || '') }; });
  wrap('openCustomHtmlPage', (name) => { frameMeta = { t: 'custom', name: String(name || '') }; });
  // #720 — גם כרטיס ערך שנפתח נרשם (כרטיס = מצב מעל המסך שמתחתיו)
  let cardMeta = null;
  wrap('openEntryDetail', (entry) => {
    try { const c = typeof catIdOfEntry === 'function' ? catIdOfEntry(entry) : null; const i = c ? dataCache[c].indexOf(entry) : -1; cardMeta = i >= 0 ? { cat: c, i } : null; } catch (e){ cardMeta = null; }
  });
  wrap('openFamilyTreePage', (entry, src) => { treeMeta = (!src && entry && entry.id) ? { t: 'tree', id: entry.id } : null; });

  const isOpen = id => { const e = document.getElementById(id); return !!(e && e.classList.contains('open')); };
  // המסך הנוכחי, מהשכבה העליונה ומטה
  function current(){
    const base = baseScreen();
    if (base && base.t !== 'kli' && cardMeta && isOpen('entryOverlay')) return { ...base, card: { ...cardMeta } };
    return base;
  }
  function baseScreen(){
    if (isOpen('kliView') && window.MHKli) return MHKli.state();   // 7.23.0 (#1149)
    if (isOpen('ftPage')) return treeMeta ? { ...treeMeta } : null;
    if (isOpen('frameWrap')) return frameMeta ? { ...frameMeta } : null;
    if (isOpen('guideView')) return guideMeta ? { ...guideMeta } : null;
    if (isOpen('talmudView')) return { t: 'talmud' };
    return { t: 'home' };
  }
  const same = (a, b) => !!a && !!b && JSON.stringify(a) === JSON.stringify(b);

  function record(){
    if (H.restoring) return;
    const s = current(); if (!s) return;       // מסך שאי אפשר לשחזר (קובץ GEDCOM, PDF מקובץ) — לא נרשם
    if (same(s, H.list[H.idx])) return;
    H.list = H.list.slice(0, H.idx + 1); H.list.push(s);
    if (H.list.length > MAX) H.list.shift();
    H.idx = H.list.length - 1; paint();
  }

  // סוגר הכול בלי לעבור דרך כפתורי ״חזרה״ (שיש להם לוגיקת חזרה משלהם)
  function hideAll(){
    ['ftPage', 'frameWrap', 'guideView', 'talmudView', 'kliView'].forEach(id => { const e = document.getElementById(id); if (e) e.classList.remove('open'); });
    const gf = document.getElementById('guideFrame'); if (gf){ gf.removeAttribute('srcdoc'); gf.src = 'about:blank'; }
    window.__guideReturn = null;
    if (typeof landing !== 'undefined' && landing) landing.style.display = '';
  }
  // בלי await: המסך מסומן כפתוח מיד, והנתונים נטענים ברקע — כך ניווט נוסף בזמן הטעינה עדיין נרשם
  function restore(s){
    H.restoring = true;
    try {
      hideAll();
      const e0 = document.getElementById('entryOverlay'); if (e0) e0.classList.remove('open');
      if (s.t === 'kli') MHKli.restore(s);
      else if (s.t === 'talmud') openTalmudView();
      else if (s.t === 'guide'){ guideMeta = s; openGuide.__orig(s.id, null); }
      else if (s.t === 'mas'){ guideMeta = s; openMasechetPage.__orig(s.name); }
      else if (s.t === 'dates'){ guideMeta = s; openDatesPage.__orig(); }
      else if (s.t === 'periods'){ guideMeta = s; openPeriodsPage.__orig(); }
      else if (s.t === 'ext'){ frameMeta = s; openExternalGuide.__orig(s.path, s.title); }
      else if (s.t === 'custom'){ frameMeta = s; openCustomHtmlPage.__orig(s.name); }
      else if (s.t === 'tree'){ const p = typeof ftPerson === 'function' && ftPerson(s.id); if (p){ treeMeta = s; openFamilyTreePage.__orig(p); } }
      if (s.card){ cardMeta = s.card; const en = dataCache[s.card.cat] && dataCache[s.card.cat][s.card.i]; if (en && typeof openEntryDetail === 'function') openEntryDetail.__orig(en); }
    } catch (e){ /* מסך שנעלם (למשל דף אישי שנמחק) — נשארים בדף הבית */ }
    setTimeout(() => { H.restoring = false; paint(); }, 150);
  }
  function go(step){
    const i = H.idx + step; if (i < 0 || i >= H.list.length) return;
    H.idx = i; paint(); restore(H.list[i]);
  }
  // 7.2.0 (#1019) — בית: סוגר כל מסך, כרטיס ואזור אישי, וחוזר לדף הראשי (נרשם בהיסטוריה)
  function goHome(){
    try {
      const e0 = document.getElementById('entryOverlay'); if (e0) e0.classList.remove('open');
      const pv = document.getElementById('personalView');
      if (pv && (pv.classList.contains('open') || pv.style.display === 'flex' || pv.style.display === 'block') && typeof closePersonalArea === 'function') closePersonalArea();
      hideAll();
    } catch (e){}
    setTimeout(record, 80);
  }
  window.navGoHome = goHome;
  window.navRecord = () => record();
  window.navHistoryBack = () => go(-1);
  window.navHistoryForward = () => go(1);
  window.__navState = () => ({ idx: H.idx, list: H.list.map(s => s.t + (s.id ? ':' + s.id : '') + (s.card ? '+card:' + s.card.cat + ':' + s.card.i : '')) });

  // ---- כפתורים: בתחילת כל סרגל (בצד ימין), בעיצוב כפתורי הסרגל הקיימים ----
  const BARS = ['.topbar', '#frameBar', '#guideViewBar', '#talmudViewBar', '#personalBar', '#ftPage .ftp-bar', '#kliBar'];
  function addButtons(bar){
    if (!bar || bar.querySelector('.hb-nav')) return;
    const g = document.createElement('span'); g.className = 'hb-nav';
    // 7.2.0 (#1019): כפתור ״בית״ — חזרה ישירה לדף הראשי מכל מסך
    g.innerHTML = '<button type="button" class="hb-navbtn hb-home" data-home="1" title="בית — לדף הראשי (Alt+Home)" aria-label="בית"><svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path fill="currentColor" d="M12 3 2 12h3v8h5v-5h4v5h5v-8h3z"/></svg></button>'
      + '<button type="button" class="hb-navbtn" data-nav="-1" title="חזרה למסך הקודם (Alt+→)" aria-label="חזרה">→</button>'
      + '<button type="button" class="hb-navbtn" data-nav="1" title="קדימה למסך הבא (Alt+←)" aria-label="קדימה">←</button>';
    g.addEventListener('click', ev => { if (ev.target.closest('[data-home]')){ ev.stopPropagation(); goHome(); return; } const b = ev.target.closest('[data-nav]'); if (b){ ev.stopPropagation(); go(+b.dataset.nav); } });
    bar.insertBefore(g, bar.firstChild); paint();
  }
  function paint(){
    document.querySelectorAll('.hb-nav [data-nav="-1"]').forEach(b => { b.disabled = H.idx <= 0; });
    document.querySelectorAll('.hb-nav [data-nav="1"]').forEach(b => { b.disabled = H.idx >= H.list.length - 1; });
  }
  BARS.forEach(sel => addButtons(document.querySelector(sel)));
  // 7.2.0 (#1019): כפתורי ״→ חזרה״ הישנים — חץ קטן בלבד (הפעולה לא השתנתה)
  function miniBack(b){ if (!b || b.dataset.mini) return; b.dataset.mini = '1'; b.textContent = '→'; b.title = 'חזרה'; b.setAttribute('aria-label', 'חזרה'); b.classList.add('hb-backmini'); }
  ['backBtn', 'guideBackBtn', 'talmudBackBtn', 'personalBackBtn'].forEach(id => miniBack(document.getElementById(id)));

  let tm = null;
  const WATCH = new Set(['entryOverlay', 'ftPage', 'frameWrap', 'guideView', 'talmudView', 'landing', 'kliView']);
  new MutationObserver(muts => {
    if (muts.some(m => m.type === 'childList')){ const ftb = document.querySelector('#ftPage .ftp-bar'); if (ftb){ addButtons(ftb); miniBack(ftb.querySelector('.ftp-close')); } }
    if (!muts.some(m => m.type === 'attributes' && WATCH.has(m.target.id))) return;
    clearTimeout(tm); tm = setTimeout(record, 60);
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'] });

  // Alt+חיצים (ב-RTL: Alt+→ = חזרה) וכפתורי העכבר הצדדיים
  document.addEventListener('keydown', ev => {
    if (!ev.altKey || ev.ctrlKey || ev.metaKey) return;
    if (ev.key === 'Home'){ ev.preventDefault(); goHome(); return; }
    if (ev.key === 'ArrowRight'){ ev.preventDefault(); go(-1); }
    else if (ev.key === 'ArrowLeft'){ ev.preventDefault(); go(1); }
  });
  document.addEventListener('mouseup', ev => { if (ev.button === 3){ ev.preventDefault(); go(-1); } else if (ev.button === 4){ ev.preventDefault(); go(1); } });

  record();
})();
