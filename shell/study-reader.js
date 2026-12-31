// 7.11.0 (#1080, #1081) — מצב קריאה ולימוד: ספר מספריית אוצריא נפתח בתוך התוסף,
// כל מילה שיש לה ערך (עינים למקרא) או פירוש (אוצר הלשון) — לחיצה, וריחוף מציג את תחילת ההסבר.
// בצד — חלונית (גרירה לשינוי רוחב, החלפת צד) עם כל הערכים בפרק/במסך, מחולקים לפי קטגוריה בפס דקיק;
// לחיצה פותחת את הכרטיס הקיים (עם כל אפשרויות הדיווח והעריכה) באותה חלונית, וסגירתו חוזרת לרשימה.
// אוצר הלשון — shell/kli-native.js (מנוע KLI בתוך המסמך הזה, בלי iframe). הרעיון בהשראת התוסף ״אנצ׳ תורנית״, באישור מפתחו.
(function(){
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const call = (m, p) => (window.Otzaria && Otzaria.call) ? Otzaria.call(m, p || {}).then(r => (r && typeof r === 'object' && 'success' in r) ? (r.success ? r.data : Promise.reject(new Error(r.error || 'שגיאה'))) : r) : Promise.reject(new Error('אוצריא אינה זמינה'));
  const pref = (k, d) => k === 'readerSrc' && window.MHKliPaused ? 'eyes' : /* 7.26.1: אוצר הלשון מושהה */ (typeof uiPrefs !== 'undefined' && uiPrefs[k] != null) ? uiPrefs[k] : d;
  const setP = (k, v) => { if (typeof setPref === 'function') setPref(k, v); else if (typeof uiPrefs !== 'undefined') uiPrefs[k] = v; };
  const ls = { get(k, d){ try { const v = localStorage.getItem('mh.sr.' + k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } },
               set(k, v){ try { localStorage.setItem('mh.sr.' + k, JSON.stringify(v)); } catch(e){} } };
  const TOK_RE = () => readerTokRe();   // 7.25.0: ראשי תיבות = מילה אחת (shell/identify.js)

  // ---------- מבנה ----------
  const view = document.createElement('div');
  view.id = 'srView';
  view.innerHTML = `
    <div id="srBar">
      <button type="button" id="srBack" title="חזרה לעמוד הבית" aria-label="חזרה לעמוד הבית">→ <span class="sr-t">חזרה</span></button>
      <span id="srTitle">📖 קריאה ולימוד</span>
      <button type="button" class="sr-b" id="srHome" title="ספרייה — כל הספרים" aria-label="ספרייה">🏠 <span class="sr-t">ספרייה</span></button>
      <button type="button" class="sr-b" id="srToc" title="תוכן העניינים" aria-label="תוכן העניינים">☰ <span class="sr-t">תוכן</span></button>
      <button type="button" class="sr-b" id="srPrev" title="הפרק הקודם" aria-label="הפרק הקודם">‹ <span class="sr-t">הקודם</span></button>
      <button type="button" class="sr-b" id="srNext" title="הפרק הבא" aria-label="הפרק הבא"><span class="sr-t">הבא</span> ›</button>
      <span class="sr-sp"></span>
      <button type="button" class="sr-b" id="srMoreBtn" title="עוד כלים" aria-label="עוד כלים" aria-expanded="false">⋯</button>
      <span id="srMore">
      <span class="sr-seg" id="srSrc" title="מאיפה מסמנים מילים">
        <button type="button" data-v="eyes">עינים למקרא</button><button type="button" data-v="kli">אוצר הלשון</button><button type="button" data-v="both">שניהם</button>
      </span>
      <button type="button" class="sr-b" id="srFsM" title="הקטנת גופן">א−</button>
      <button type="button" class="sr-b" id="srFsP" title="הגדלת גופן">א+</button>
      <button type="button" class="sr-b" id="srFlip" title="העברת החלונית לצד השני">⇄ <span class="sr-t">צד</span></button>
      <button type="button" class="sr-b" id="srBridge" hidden title="שמות שאינם במדריכים — זיהוי מהמכלול, דרך הגשר של ״אחת שאלתי״">🌉 <span class="sr-t">אחת שאלתי</span></button>
      <button type="button" class="sr-b" id="srMarot" hidden title="המחשה למשנה או לעמוד שלפניך, בתוסף מראות תורה">🖼️ <span class="sr-t">מראות תורה</span></button>
      <button type="button" class="sr-b" id="srOtz" title="פתיחת המקום בקורא של אוצריא">↗ <span class="sr-t">באוצריא</span></button>
      <button type="button" class="sr-b" id="srErr" title="המילה או השם זוהו לא נכון, או שהערך המקושר אינו המתאים — הספר והמקום מצורפים לבד" aria-label="שגיאה בזיהוי או בערך המקושר">🚩 <span class="sr-t">שגיאה בזיהוי / בערך המקושר</span></button>
      <button type="button" class="sr-b" id="srMsg" title="הודעה למפתח — הספר והמקום מצורפים לבד" aria-label="הודעה למפתח">✉️ <span class="sr-t">הודעה</span></button>
      </span>
    </div>
    <div id="srBody"><nav id="srTocSide" hidden aria-label="ניווט בספר"><div class="sr-toch"><b>ניווט בספר</b><button type="button" class="sr-b" id="srTocX" title="סגירת הניווט">✕</button></div><div id="srTocList"></div></nav><div id="srText" tabindex="0"><p class="sr-empty">בחרו ספר מהספרייה — והערכים יופיעו לצדו.</p></div></div>
    <aside id="srSide">
      <div class="sr-grip" title="גרירה לשינוי רוחב"></div>
      <div id="srSideList">
        <div class="sr-sh">
          <b>ערכים</b>
          <span class="sr-seg" id="srScope"><button type="button" data-v="chap">בפרק</button><button type="button" data-v="view">במסך</button></span>
          <span id="srCount"></span>
        </div>
        <input type="search" id="srFilter" placeholder="סינון ברשימה…" autocomplete="off">
        <div id="srList"></div>
        <div class="sr-add">
          <button type="button" id="srAddBtn" class="sr-addbtn">➕ הוספת פירוש למילה ושליחתו</button>
          <small>סמנו מילה בטקסט (או לחצו עליה) ושלחו פירוש — נשלח עם המקום בספר והמקור בספרייה, ויתווסף לכולם אחרי בדיקה.</small>
        </div>
      </div>
    </aside>
    <div id="srTip" role="tooltip" hidden></div>
    <div id="srLib" hidden>
      <div class="sr-libbox">
        <div class="sr-libhead">
          <b>בחירת ספר</b>
          <input type="search" id="srLibQ" placeholder="שם ספר, מחבר או מראה מקום (למשל: בראשית פרק ב)…" autocomplete="off">
          <button type="button" class="sr-b" id="srLibX">✕</button>
        </div>
        <div id="srLibCrumbs"></div>
        <div id="srLibList"></div>
      </div>
    </div>
    <div id="srAdd" hidden>
      <div class="sr-libbox sr-addbox">
        <div class="sr-libhead"><b>➕ הוספת פירוש</b><button type="button" class="sr-b" id="srAddX">✕</button></div>
        <label>המילה<input type="text" id="srAddW"></label>
        <label>הפירוש<textarea id="srAddD" rows="4" placeholder="פירוש קצר וברור. אפשר לציין מקור (מפרש, מילון)."></textarea></label>
        <label>לאיזה תוסף
          <select id="srAddT"><option value="both">לשניהם (יוחלט בבדיקה)</option><option value="kli">אוצר הלשון — פירוש מילה</option><option value="eyes">עינים למקרא — ערך (אישיות, מקום, צמח…)</option></select></label>
        <label>אימייל לתשובה (לא חובה)<input type="email" id="srAddE"></label>
        <p class="sr-addloc" id="srAddLoc"></p>
        <button type="button" class="sr-addbtn" id="srAddSend">שליחה</button>
      </div>
    </div>`;
  document.body.appendChild(view);

  const text = $('#srText'), list = $('#srList'), tip = $('#srTip');
  let cur = null;            // { bookId, bookUid, title, lines:[], toc:[], secStart, secEnd, index }
  const PICKS_KEY = 'madaei_reader_picks';
  let picks = null, mkSeq = 0;   // picks: { ספר: [{ l שורה, t מילה בשורה, n מספר המילים, w המילה, c ההקשר, p הפירוש שנבחר }] }
  let marks = [];            // { key, kind:'E'|'K', name, cat, catLabel, icon, entry, gloss, word, line }

  // ---------- אוצר הלשון ----------
  // 7.16.0 (#1123): המנוע נטען לתוך המסמך הזה (shell/kli-native.js) — בלי מסגרת; הכרטיס נפתח בחלונית הכרטיס הרגילה.
  let kliState = '';   // '' | 'load' | 'ready' | סיבת הכישלון
  function ensureKli(){
    if (kliState === 'ready' || kliState === 'load' || !window.MHKli) return;
    if (MHKli.ready){ kliState = 'ready'; return; }
    kliState = 'load';
    MHKli.ensure().then(() => { kliState = 'ready'; if (cur && pref('readerSrc', 'both') !== 'eyes') render(); },
      e => { kliState = String(e.message || e); drawList(); });
  }

  // ---------- סרגל בשורה אחת (#1144) ----------
  // שלב 0: סמל ומילה · 1: כלי המשנה כסמל בלבד · 2: כל הכפתורים כסמל · 3: כלי המשנה בתפריט ״⋯״
  function fitBar(){
    const bar = $('#srBar'); if (!bar.clientWidth) return;
    const was = bar.dataset.fit; let n = 0;
    do { bar.dataset.fit = n; } while (bar.scrollWidth > bar.clientWidth + 1 && ++n < 4);
    if (bar.dataset.fit !== was) moreShow(false);
  }
  function moreShow(on){ $('#srMore').classList.toggle('open', on); $('#srMoreBtn').setAttribute('aria-expanded', String(on)); }
  $('#srMoreBtn').addEventListener('click', () => moreShow(!$('#srMore').classList.contains('open')));
  document.addEventListener('click', e => { if (!e.target.closest('#srMore, #srMoreBtn')) moreShow(false); });
  // ---------- פתיחה/סגירה ----------
  function show(){
    document.querySelectorAll('#guideView.open, #personalView.open, #talmudView.open').forEach(e => e.classList.remove('open'));
    view.classList.add('open'); document.body.classList.add('sr-open');
    document.body.classList.toggle('sr-right', pref('readerSide', 'left') === 'right');
    syncSeg(); if (pref('readerSrc', 'both') !== 'eyes') ensureKli(); probeBridge();
    const bar = $('#srBar'); const st = () => { fitBar(); document.documentElement.style.setProperty('--sr-top', bar.getBoundingClientRect().height + 'px'); }; st();
    if (window.ResizeObserver && !bar._ro) { bar._ro = new ResizeObserver(st); bar._ro.observe(bar); }
  }
  function hide(){ view.classList.remove('open'); document.body.classList.remove('sr-open', 'sr-right'); closeEntry(); hideTip(); }
  const entryOverlayOpen = () => { const o = document.getElementById('entryOverlay'); return !!(o && o.classList.contains('open')); };
  const closeEntry = () => { const o = document.getElementById('entryOverlay'); if (o) o.classList.remove('open'); };
  $('#srBack').addEventListener('click', hide);

  // ---------- טעינת ספר ----------
  async function fetchLines(ref, prog){
    const base = { bookId: ref.bookId }; if (ref.bookUid) base.bookUid = ref.bookUid;
    const LIM = 5000, res = []; let next = 0, end = Infinity, done = 0;
    async function worker(){
      while (next < end){
        const ci = next++; let txt = '';
        for (let a = 0; a < 4; a++){ try { txt = await call('library.getBookContent', Object.assign({}, base, { offset: ci * LIM, limit: LIM })); break; } catch(e){ if (a === 3) throw e; await new Promise(r => setTimeout(r, 150 * (a + 1))); } }
        if (typeof txt !== 'string') txt = (txt && txt.data) || (txt && txt.content) || '';
        res[ci] = txt; done++; if (prog) prog(done);
        if (!txt.trim()) end = Math.min(end, ci); else if (txt.length < LIM) end = Math.min(end, ci + 1);
        if (ci > 4000) break;
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    const n = end === Infinity ? next : end;
    return res.slice(0, n).map(x => x || '').join('').split('\n');
  }
  async function openBook(ref, index){
    show(); hideLib();
    if (!ref || !ref.bookId) { pick(); return; }
    text.innerHTML = '<p class="sr-empty">טוען את הספר…</p>'; list.innerHTML = '';
    try {
      await loadPicks();
      const same = cur && cur.bookId === ref.bookId && cur.lines && cur.lines.length;
      if (!same){
        const lines = await fetchLines(ref, n => { text.innerHTML = '<p class="sr-empty">טוען את הספר… (' + n + ')</p>'; });
        let toc = [];
        try { const t = await call('library.getBookToc', ref.bookUid ? { bookId: ref.bookId, bookUid: ref.bookUid } : { bookId: ref.bookId }); toc = flatToc(Array.isArray(t) ? t : (t && t.items) || []); } catch(e){}
        let title = ref.title || ref.bookId;
        try { const d = await call('library.getBookDetails', { bookId: ref.bookId }); if (d && d.title) title = d.title; } catch(e){}
        cur = { bookId: ref.bookId, bookUid: ref.bookUid, title, lines, toc };
      }
      ls.set('last', { bookId: cur.bookId, bookUid: cur.bookUid, title: cur.title, index: index || 0 });
      const rec = ls.get('recent', []).filter(x => x.bookId !== cur.bookId); rec.unshift({ bookId: cur.bookId, bookUid: cur.bookUid, title: cur.title }); ls.set('recent', rec.slice(0, 12));
      goTo(Number(index) || 0);
      $('#srMarot').hidden = !masechetLoc(); fitBar();
    } catch(e){
      text.innerHTML = '<p class="sr-empty">לא ניתן לטעון את הספר: ' + esc(e.message || e) + '</p>';
    }
  }
  function flatToc(items, lvl, out){
    out = out || []; lvl = lvl || 0;
    (items || []).forEach(it => {
      const idx = Number(it.index != null ? it.index : (it.lineIndex != null ? it.lineIndex : it.line));
      if (Number.isFinite(idx)) out.push({ idx, text: String(it.text || it.title || it.heading || '').replace(/<[^>]+>/g, ''), lvl: it.level != null ? it.level : lvl });
      if (it.children) flatToc(it.children, lvl + 1, out);
    });
    return out.sort((a, b) => a.idx - b.idx);
  }
  // פרק = מהכותרת העמוקה ביותר שלפני המקום ועד הכותרת הבאה (לכל היותר 250 שורות)
  function sectionOf(i){
    const t = cur.toc, L = cur.lines.length;
    if (!t.length) { const s = Math.max(0, Math.floor(i / 120) * 120); return [s, Math.min(L, s + 120)]; }
    let s = 0, k = -1;
    for (let j = 0; j < t.length; j++) if (t[j].idx <= i) { s = t[j].idx; k = j; } else break;
    let e = L; for (let j = k + 1; j < t.length; j++) if (t[j].idx > s) { e = t[j].idx; break; }
    if (e - s > 250) { const b = Math.max(s, i - 60); return [b, Math.min(e, b + 250)]; }
    return [s, e];
  }
  function goTo(i){
    if (!cur) return;
    i = Math.max(0, Math.min(cur.lines.length - 1, i));
    const [s, e] = sectionOf(i);
    cur.secStart = s; cur.secEnd = e; cur.index = i;
    const last = ls.get('last', {}); last.index = i; ls.set('last', last);
    $('#srTitle').textContent = '📖 ' + cur.title + (secTitle() ? ' — ' + secTitle() : ''); $('#srTitle').title = $('#srTitle').textContent; fitBar();
    if (window.__srDrawToc && !$('#srTocSide').hidden) window.__srDrawToc();
    render().then(() => { const el = text.querySelector('[data-i="' + i + '"]'); if (el) el.classList.add('sr-cur'); if (el && i > s) el.scrollIntoView({ block: 'center' }); else text.scrollTop = 0; });
  }
  const secTitle = () => { let h = ''; if (cur && cur.toc) cur.toc.forEach(t => { if (t.idx <= cur.secStart) h = t.text; }); return h; };
  $('#srPrev').addEventListener('click', () => { if (cur) goTo(Math.max(0, cur.secStart - 1) === cur.secStart ? 0 : sectionOf(Math.max(0, cur.secStart - 1))[0]); });
  $('#srNext').addEventListener('click', () => { if (cur && cur.secEnd < cur.lines.length) goTo(cur.secEnd); });

  // ---------- רינדור + סימון ----------
  const ALLOWED = /^(B|I|BIG|SMALL|BR|SPAN|H1|H2|H3|H4|H5|H6|SUP|SUB|STRONG|EM|U|P|DIV)$/;
  function cleanHTML(html){
    const t = document.createElement('template'); t.innerHTML = String(html || '');
    const walk = n => { Array.from(n.childNodes).forEach(c => {
      if (c.nodeType === 1){ if (!ALLOWED.test(c.tagName)) { walk(c); c.replaceWith(...c.childNodes); return; }
        Array.from(c.attributes).forEach(a => c.removeAttribute(a.name)); walk(c); }
      else if (c.nodeType !== 3) c.remove(); }); };
    walk(t.content); return t.content;
  }
  let renderSeq = 0;
  async function render(){
    if (!cur) return;
    const seq = ++renderSeq, src = pref('readerSrc', 'both');
    const useE = src !== 'kli', useK = src !== 'eyes';
    marks = [];
    const frag = document.createDocumentFragment();
    const paras = [];
    for (let i = cur.secStart; i < cur.secEnd; i++){
      const raw = cur.lines[i]; if (!raw || !raw.trim()) continue;
      const isH = /^\s*<h\d/i.test(raw);
      const el = document.createElement(isH ? 'h3' : 'p'); el.className = isH ? 'sr-h' : 'sr-p'; el.dataset.i = i;
      el.appendChild(cleanHTML(raw.replace(/<\/?h\d[^>]*>/gi, '')));
      frag.appendChild(el); paras.push(el);
    }
    text.replaceChildren(frag);
    if (!paras.length) text.innerHTML = '<p class="sr-empty">אין טקסט בפרק הזה.</p>';
    // סימון בהדרגה, כדי שהטקסט יוצג מיד
    for (const el of paras){
      if (seq !== renderSeq) return;
      if (el.classList.contains('sr-h')) continue;
      await annotate(el, useE, useK);
    }
    if (useK && seq === renderSeq) await kliGlossAll(seq);
    if (seq === renderSeq) drawList();
    if (useE && seq === renderSeq) await bridgeNames(seq);
    if (seq === renderSeq) drawList();
  }
  const exactMode = () => pref('readerExact', 'exact') === 'exact';
  const ARAM_RE = /תלמוד|בבלי|ירושלמי|תרגום|אונקלוס|זוהר|גמרא/;
  // 7.24.0 (#1170): באוצריא שם הספר הוא לפעמים שם המסכת בלבד (״עירובין״) — גם זה התלמוד הבבלי
  const isAram = t => ARAM_RE.test(t) || (typeof BAVLI_DAPIM !== 'undefined' && BAVLI_DAPIM.some(m => m.name === String(t).replace(/^מסכת\s+/, '').trim()));
  // 7.12.0 (#1084): פירושי אוצר הלשון לכל המילים בפרק — בקשה אחת; במצב ״מדויק״ ערך משוער של עינים למקרא
  // במילה בודדת שהיא מילה רגילה במילון (למשל ״הדר״ בארמית) — יורד, ובמקומו פירוש המילה.
  async function kliGlossAll(seq){
    if (kliState !== 'ready') return;
    const want = new Map();
    marks.forEach(m => { if (!m.pick && (m.kind === 'K' || (m.kind === 'E' && m.raw)) && !want.has(m.raw || m.word)) want.set(m.raw || m.word, m.word); });
    const keys = Array.from(want.keys()), got = new Map(), ex = exactMode(), aram = isAram((cur && cur.title) || '');
    for (let i = 0; i < keys.length; i += 400){
      const part = keys.slice(i, i + 400), r = await MHKli.gloss(part.map(k => ({ w: want.get(k), r: k })), ex, aram).catch(() => null);
      if (seq !== renderSeq) return;
      if (Array.isArray(r)) part.forEach((k, j) => got.set(k, r[j]));
      // 7.24.0 (#1170): בזיהוי מדויק — מילה בלי פירוש ודאי מקבלת את הפירוש המשוער, מסומן ״לא ודאי״, ולא נשארת בלי לחיצה
      const left = ex ? part.filter(k => !got.get(k)) : [];
      if (left.length){
        const r2 = await MHKli.gloss(left.map(k => ({ w: want.get(k), r: k })), false, aram).catch(() => null);
        if (seq !== renderSeq) return;
        if (Array.isArray(r2)) left.forEach((k, j) => { if (r2[j]) got.set(k, Object.assign({}, r2[j], { guess: true })); });
      }
    }
    // צירופים במקף: רק פירוש ודאי של הצירוף עצמו (ולא של אחת המילים) גובר על פירוש המילה הבודדת
    const hys = Array.from(new Set(marks.filter(m => m.kind === 'K' && m.hy && !m.pick).map(m => m.hy))), hyG = new Map();
    for (let i = 0; i < hys.length; i += 400){
      const part = hys.slice(i, i + 400), r = await MHKli.gloss(part.map(w => ({ w, r: w })), true, aram).catch(() => null);
      if (seq !== renderSeq) return;
      if (Array.isArray(r)) part.forEach((w, j) => { if (r[j] && r[j].sure && / /.test(r[j].title)) hyG.set(w, r[j]); });
    }
    marks.forEach(m => {
      if (m.pick) return;
      const hg = m.kind === 'K' && m.hy && hyG.get(m.hy);
      if (hg){ m.word = m.hy; m.raw = m.hy; }
      const g = hg || got.get(m.raw || m.word);
      const els = text.querySelectorAll('.sr-w[data-k="' + m.key + '"]');
      if (m.kind === 'K'){
        if (g){ m.gloss = g.d; m.name = g.title; m.kg = g; if (g.guess){ m.conf = 'לא ודאי'; els.forEach(e => e.classList.add('sr-guess')); } } else { m.none = true; els.forEach(e => e.classList.add('sr-none')); }
      } else if (g && !g.guess){
        m.kg = g;
        if (ex && m.conf !== 'ודאי' && g.sure){ m.alt = { name: m.name, entry: m.entry, catLabel: m.catLabel }; /* 7.25.0 (#1192): הכרטיס בעינים למקרא נשאר זמין בפס שמתחת */ m.kind = 'K'; m.cat = 'kli'; m.catLabel = 'אוצר הלשון'; m.gloss = g.d; m.name = g.title; els.forEach(e => { e.classList.remove('sr-E', 'sr-maybe'); e.classList.add('sr-K'); }); }
      }
    });
  }
  async function annotate(el, useE, useK){
    const plain = el.textContent;
    const work = typeof BOOK_TITLE_RE !== 'undefined' ? plain.replace(BOOK_TITLE_RE, m => m.replace(/[א-ת]/g, '־')) : plain;
    const toks = []; for (const m of work.matchAll(TOK_RE())) toks.push({ s: m.index, e: m.index + m[0].length, w: m[0].replace(HEB_POINT_RE, ''), r: plain.slice(m.index, m.index + m[0].length) });
    const cover = new Array(toks.length).fill(null);
    // 7.25.0: מילים המחוברות במקף (״אף־על־פי״) — נשאל גם הפירוש של הצירוף כולו
    const hy = new Array(toks.length).fill('');
    for (let a = 0; a < toks.length; a++){ let b = a; while (toks[b + 1] && /^[־\-‐‑]$/.test(plain.slice(toks[b].e, toks[b + 1].s))) b++;
      if (b > a && b - a < 5){ const p = toks.slice(a, b + 1).map(t => t.w).join(' '); for (let k = a; k <= b; k++) hy[k] = p; } a = b; }
    const line = Number(el.dataset.i);
    await applyPicks(line, toks, cover);
    if (useE && typeof identify === 'function'){
      let res = [];
      try { res = await identify(plain, { withSpans: true, source: { book: cur.title } }); } catch(e){}
      res.filter(r => r.entry && r.spans && r.spans.length && !(exactMode() && r.confidence === 'אפשרי')).sort((a, b) => b.score - a.score).forEach(r => {
        r.spans.forEach(sp => {
          for (let k = sp.i; k < sp.i + sp.len; k++) if (cover[k]) return;
          const mk = { key: 'E' + (++mkSeq), kind: 'E', tok: sp.i, n: sp.len, tw: toks.slice(sp.i, sp.i + sp.len).map(t => t.w).join(' '), name: r.name, cat: r.catId, catLabel: r.catLabel, entry: r.entry, word: toks.slice(sp.i, sp.i + sp.len).map(t => t.w).join(' '), raw: sp.len === 1 ? toks[sp.i].r : '', line, conf: r.confidence };
          marks.push(mk);
          for (let k = sp.i; k < sp.i + sp.len; k++) cover[k] = { mk, first: k === sp.i, last: k === sp.i + sp.len - 1 };
        });
      });
    }
    if (useK){
      // 7.12.0 (#1084): כל מילה — לחיצה, בלי סימון. הפירוש נשאל מאוצר הלשון בבת אחת אחרי הרינדור (kliGlossAll)
      toks.forEach((t, k) => {
        if (cover[k] || t.w.length < 2 && t.w !== 'ר') return;   // 7.24.1: גם מילות הקישור (את, על, לו…) — עד אז דילגנו עליהן
        const mk = { key: 'K' + (++mkSeq), kind: 'K', tok: k, n: 1, tw: t.w, name: t.w, cat: 'kli', catLabel: 'אוצר הלשון', gloss: null, word: t.w, raw: t.r, line, hy: hy[k] };
        marks.push(mk); cover[k] = { mk, first: true, last: true };
      });
    }
    // מכסים את הטווחים בעטיפות <a> — בצמתי הטקסט, לפי היסט מצטבר
    const ranges = [];
    cover.forEach((c, k) => { if (!c) return; if (c.first) ranges.push({ s: toks[k].s, e: toks[k].e, mk: c.mk }); else if (ranges.length) ranges[ranges.length - 1].e = toks[k].e; });
    if (!ranges.length) return;
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const nodes = []; let off = 0, n;
    while ((n = tw.nextNode())) { nodes.push({ n, s: off, e: off + n.data.length }); off += n.data.length; }
    for (let r = ranges.length - 1; r >= 0; r--){
      const R = ranges[r];
      for (let j = nodes.length - 1; j >= 0; j--){
        const N = nodes[j]; const a = Math.max(R.s, N.s), b = Math.min(R.e, N.e); if (a >= b) continue;
        const rg = document.createRange(); rg.setStart(N.n, a - N.s); rg.setEnd(N.n, b - N.s);
        const w = document.createElement('a'); w.className = 'sr-w sr-' + R.mk.kind + (R.mk.conf === 'אפשרי' ? ' sr-maybe' : ''); w.dataset.k = R.mk.key; w.href = '#';
        try { rg.surroundContents(w); } catch(e){}
      }
      // אחרי עטיפה — צמתי הטקסט משתנים; מחשבים מחדש
      nodes.length = 0; const tw2 = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); off = 0;
      while ((n = tw2.nextNode())) { nodes.push({ n, s: off, e: off + n.data.length }); off += n.data.length; }
    }
  }
  // ---------- זיהוי שמות דרך הגשר של ״אחת שאלתי״ (7.17.0, #1124) ----------
  // רק מה שלא זוהה במדריכים: תואר ושם (״רבי יוסי בן זמרא״), ומילה שאין לה גם פירוש באוצר הלשון. עד 40 בדיקות לפרק.
  const NAME_RE = /^(?:[ובלמכשה]{0,2})(רבי|רב|רבן|רבנו|הרב|אבא|מר|ר)$/, SON_RE = /^(בן|בר|ב״ר|ב"ר)$/;
  const bridgeOn = () => pref('readerBridge', 'off') === 'on' && window.AchatBridge && AchatBridge.running && AchatBridge.paired;
  async function bridgeNames(seq){
    if (!bridgeOn()) return;
    const jobs = [];
    text.querySelectorAll('.sr-p').forEach(p => {
      const plain = p.textContent, toks = []; for (const m of plain.matchAll(TOK_RE())) toks.push({ s: m.index, e: m.index + m[0].length, w: m[0].replace(HEB_POINT_RE, '') });
      // מה מכוסה: ערך של עינים — לא נוגעים; מילה של אוצר הלשון — אפשר להחליף רק כחלק משם
      const state = new Array(toks.length).fill(''); let off = 0; const tw = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let n;
      while ((n = tw.nextNode())){ const a = n.parentElement.closest('a.sr-w'), e = off + n.data.length;
        toks.forEach((t, i) => { if (t.s >= off && t.s < e) state[i] = !a ? '' : a.classList.contains('sr-E') ? 'E' : a.classList.contains('sr-none') ? 'none' : 'K'; }); off = e; }
      const used = new Set();
      for (let i = 0; i < toks.length; i++){
        const nm = toks[i].w.match(NAME_RE), nx = toks[i + 1];
        if (nm && nx && state[i] !== 'E' && state[i + 1] !== 'E' && nx.s - toks[i].e <= 2){
          let j = i + 1; if (toks[i + 2] && SON_RE.test(toks[i + 2].w) && toks[i + 3]) j = i + 3;
          const name = (nm[1] === 'ר' ? 'רבי' : nm[1]) + ' ' + toks.slice(i + 1, j + 1).map(t => t.w).join(' ');
          jobs.push({ p, s: toks[i].s, e: toks[j].e, title: name, first: 1 }); for (let k = i; k <= j; k++) used.add(k); i = j;
        }
      }
      toks.forEach((t, i) => { if (state[i] === 'none' && !used.has(i) && t.w.length > 3) jobs.push({ p, s: t.s, e: t.e, title: t.w }); });
    });
    jobs.sort((a, b) => (b.first || 0) - (a.first || 0));
    const titles = Array.from(new Set(jobs.map(j => j.title))).slice(0, 40), got = new Map(); let next = 0;
    await Promise.all([0, 1, 2].map(async () => { while (next < titles.length && seq === renderSeq){ const t = titles[next++]; const d = await AchatBridge.lookup(t); if (d) got.set(t, d); } }));
    if (seq !== renderSeq) return;
    if (AchatBridge.needUpdate) setBridgeNote('הגשר המותקן ישן: זיהוי שמות דורש את הגרסה הבאה של ״אחת שאלתי״.');
    // מהסוף להתחלה, כדי שההיסטים בפסקה יישארו נכונים
    jobs.filter(j => got.has(j.title)).sort((a, b) => b.s - a.s).forEach(j => {
      const d = got.get(j.title), line = Number(j.p.dataset.i);
      const mk = { key: 'H' + (++mkSeq), kind: 'H', name: d.title || j.title, cat: 'bridge', catLabel: 'המכלול — דרך ״אחת שאלתי״', word: j.title, wiki: d, gloss: String(d.extract), line };
      marks.push(mk); wrapRange(j.p, j.s, j.e, mk);
    });
  }
  function wrapRange(p, s, e, mk){
    const tw = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), nodes = []; let off = 0, n;
    while ((n = tw.nextNode())){ nodes.push({ n, s: off, e: off + n.data.length }); off += n.data.length; }
    nodes.reverse().forEach(N => {
      const a = Math.max(s, N.s), b = Math.min(e, N.e); if (a >= b) return;
      const old = N.n.parentElement.closest('a.sr-w');
      if (old){ old.className = 'sr-w sr-H'; old.dataset.k = mk.key; return; }   // מילה שכבר עטופה — רק מחליפים את היעד
      const rg = document.createRange(); rg.setStart(N.n, a - N.s); rg.setEnd(N.n, b - N.s);
      const w = document.createElement('a'); w.className = 'sr-w sr-H'; w.dataset.k = mk.key; w.href = '#'; try { rg.surroundContents(w); } catch(x){}
    });
  }
  let bridgeNote = ''; const setBridgeNote = t => { bridgeNote = t; drawList(); };
  function syncBridge(){ const b = $('#srBridge'); b.hidden = !(window.AchatBridge && AchatBridge.running); fitBar(); b.classList.toggle('on', !!bridgeOn()); b.setAttribute('aria-pressed', bridgeOn() ? 'true' : 'false'); }
  const probeBridge = () => { if (window.AchatBridge) AchatBridge.probe().then(() => { const was = $('#srBridge').classList.contains('on'); syncBridge(); if (!was && bridgeOn() && cur) render(); }).catch(() => {}); };
  $('#srBridge').addEventListener('click', async () => {
    if (bridgeOn()){ setP('readerBridge', 'off'); syncBridge(); render(); return; }
    if (!AchatBridge.paired && typeof showToast === 'function') showToast('אשרו את החיבור בחלון ש״אחת שאלתי״ פתחה במחשב');
    try { await AchatBridge.connect(); setP('readerBridge', 'on'); bridgeNote = ''; syncBridge(); render(); }
    catch(e){ syncBridge(); setBridgeNote('החיבור ל״אחת שאלתי״ לא הצליח: ' + (e.message || e)); }
  });
  function wikiCard(m){
    const inner = document.getElementById('entryModalInner'); if (!inner) return;
    if (window.MHSidePanel) MHSidePanel.prepare();
    inner.classList.remove('kli-card');
    inner.innerHTML = '<h2>' + esc(m.name) + '</h2><div class="entry-sub">זוהה דרך ״אחת שאלתי״ · מתוך המכלול, לא ממדריכי עינים למקרא</div>'
      + String(m.wiki.extract).split(/\n+/).filter(Boolean).slice(0, 6).map(x => '<p>' + esc(x) + '</p>').join('')
      + '<p class="mini-note">הזיהוי לפי השם בלבד — ייתכן שהכוונה כאן לאדם או לדבר אחר באותו שם.</p>'
      + '<div class="kli-acts">' + (m.wiki.url ? '<button type="button" class="panel-btn secondary" id="srWikiGo">הערך המלא במכלול ↗</button>' : '') + '<button type="button" class="panel-btn secondary" id="srWikiErr">🚩 שגיאה בזיהוי</button></div>';
    const g = inner.querySelector('#srWikiGo'); if (g) g.addEventListener('click', () => confirmOpenExternal(m.wiki.url, 'המכלול — ' + m.name));
    inner.querySelector('#srWikiErr').addEventListener('click', reportMark);
    document.getElementById('entryOverlay').classList.add('open');
  }

  // המקום המדויק בפורמט של מראות תורה: {bookId, currentRef} — רק במשנה ובבבלי (פורום אוצריא, 53568)
  function masechetLoc(){
    if (!cur) return null;
    const book = String(cur.bookId).trim(), m = book.replace(/^משנה\s+/, '');
    if (typeof MASECHTOT_SEDARIM === 'undefined' || !MASECHTOT_SEDARIM.some(x => x.list.indexOf(m) !== -1)) return null;
    const i = Math.max(cur.index || 0, cur.secStart || 0), sec = secTitle().replace(/[\u0591-\u05C7]/g, '');
    if (book === m) return { bookId: book, currentRef: (m + ' ' + (/דף/.test(sec) ? sec.slice(sec.indexOf('דף')) : 'דף ב.')).trim() };
    const ch = /פרק\s+([א-ת]{1,3})/.exec(sec);
    let mi = '';   // המשנה: האות שבראש השורה, או השורה הקרובה מעליה
    for (let k = i; ch && k >= (cur.secStart || 0) && !mi; k--){
      const h = /^\s*\(?([א-ת]{1,2})[).:]/.exec(String(cur.lines[k] || '').replace(/<[^>]+>/g, '').replace(/[\u0591-\u05C7]/g, ''));
      if (h) mi = h[1];
    }
    return { bookId: book, currentRef: ch ? m + ', ' + ch[1] + (mi ? ', ' + mi : '') : m + ', א, א' };
  }
  $('#srMarot').addEventListener('click', () => { if (cur && typeof openMarotTorah === 'function') openMarotTorah(String(cur.bookId).trim().replace(/^משנה\s+/, '')); });

  // ---------- הודעה ודיווח מהסרגל (7.17.0, #1124) ----------
  let lastMark = null;
  // הספר והמקום בגוף ההודעה עצמה, כדי שהכותב יראה מה נשלח; גרסה וסביבה נוספות ב-sendReport
  function placeLines(line){
    if (!cur) return 'הספר: לא נפתח ספר\n';
    const i = line != null ? line : (cur.index || cur.secStart || 0), p = text.querySelector('[data-i="' + i + '"]');
    const t = p ? p.textContent.replace(/\s+/g, ' ').trim() : '';
    return 'הספר: ' + cur.title + '\nהמקום: ' + (secTitle() || '—') + ', שורה ' + (i + 1) + ' (bookId: ' + cur.bookId + ')\n' + (t ? 'הקטע: ״' + t.slice(0, 220) + (t.length > 220 ? '…' : '') + '״\n' : '');
  }
  async function reportMark(){
    const m = lastMark, sel = selWord(), w = sel || (m && m.word) || '';
    const same = m && (!sel || sel === m.word);
    const opts = same ? await choicesOf(m).catch(() => []) : [];
    openReportPanel({ kind: 'טעות בתוכן', title: 'שגיאה בזיהוי' + (w ? ': ״' + w + '״' : '') + (cur ? ' — ' + cur.title : ''),
      details: placeLines(same ? m.line : null) + (w ? 'המילה: ' + w + '\n' : '') + (same ? 'זוהה כ: ' + m.name + ' (' + m.catLabel + ')' + (m.kind === 'K' && m.gloss ? ' — ' + String(m.gloss).slice(0, 160) : '') + '\n' : '') + optsText(m, opts) + '\nמה הטעות, ומה הנכון: ' });
  }
  $('#srErr').addEventListener('click', reportMark);
  $('#srMsg').addEventListener('click', () => openReportPanel({ kind: 'משוב', title: cur ? 'קריאה ולימוד: ' + cur.title + ' — ' : 'קריאה ולימוד — ', details: placeLines(null) + '\nההודעה: ' }));

  const markOf = k => marks.find(m => m.key === k);

  // ---------- בחירה בין כמה פירושים (7.26.0, #1186, #1187) ----------
  // לכל מילה: כל הפירושים של אוצר הלשון וכל הערכים של עינים למקרא, בלי הכרעה. הבחירה נשמרת לספר, לשורה ולמילה,
  // עם שלוש מילים מכל צד — כך היא נמצאת גם אם הספרייה התעדכנה והשורה זזה מעט.
  const plainLine = i => cleanHTML(String(cur.lines[i] || '').replace(/<\/?h\d[^>]*>/gi, '')).textContent;
  const toksOf = s => Array.from(s.matchAll(TOK_RE()), m => ({ w: m[0].replace(HEB_POINT_RE, '') }));
  const wordsAt = (T, t, n) => T.slice(t, t + n).map(x => x.w).join(' ');
  const ctxAt = (T, t, n) => T.slice(Math.max(0, t - 3), t + n + 3).map(x => x.w).join(' ');
  async function loadPicks(){
    if (picks) return;
    const local = ls.get('picks', null);
    const saved = typeof storageGetJson === 'function' ? await Promise.race([storageGetJson(PICKS_KEY), new Promise(r => setTimeout(() => r(null), 2500))]).catch(() => null) : null;
    picks = saved || local || {};
  }
  function savePicks(){ ls.set('picks', picks); if (typeof storageSetJson === 'function') storageSetJson(PICKS_KEY, picks); }
  function picksFor(line, toks){
    const out = [];
    ((picks && picks[cur.bookId]) || []).forEach(x => {
      if (Math.abs(x.l - line) > 40) return;
      if (x.l === line && wordsAt(toks, x.t, x.n) === x.w) return out.push({ x, t: x.t });
      if (x.l !== line && wordsAt(toksOf(plainLine(x.l)), x.t, x.n) === x.w) return;   // המילה עומדת במקומה, בשורה אחרת
      const t = toks.findIndex((_, k) => wordsAt(toks, k, x.n) === x.w && ctxAt(toks, k, x.n) === x.c);
      if (t >= 0) out.push({ x, t });
    });
    return out;
  }
  async function applyPicks(line, toks, cover){
    for (const { x, t } of picksFor(line, toks)){
      if (x.p.k === 'K' && window.MHKliPaused) continue;
      const p = x.p, base = { key: p.k + (++mkSeq), kind: p.k, tok: t, n: x.n, tw: x.w, word: x.w, raw: x.n === 1 ? toks[t].r : '', line, conf: 'לפי בחירתכם', pick: x };
      if (p.k === 'E'){
        const cat = CATEGORIES.find(c => c.id === p.cat), data = cat ? await Promise.resolve(loadGuideData(cat)).catch(() => null) : null;
        const entry = data && (data.find(e => e.name === p.name) || data.find(e => (e.aliases || []).includes(p.name))); if (!entry) continue;
        Object.assign(base, { name: entry.name, cat: cat.id, catLabel: cat.label, entry });
      } else Object.assign(base, { name: p.w, cat: 'kli', catLabel: 'אוצר הלשון', gloss: p.d });
      marks.push(base);
      for (let k = t; k < t + x.n; k++) cover[k] = { mk: base, first: k === t, last: k === t + x.n - 1 };
    }
  }
  async function choicesOf(m){
    if (m.tok == null) return [];
    if (m.opts) return m.opts;
    const p = text.querySelector('[data-i="' + m.line + '"]'), out = [];
    if (m.n === 1 && window.MHKli && !window.MHKliPaused){
      const a = await MHKli.choices(m.tw, m.raw || m.tw, isAram((cur && cur.title) || '')).catch(() => []);
      a.forEach(x => out.push({ k: 'K', w: x.w, nk: x.nk, d: x.d, pre: x.pre, from: 'אוצר הלשון' }));
    }
    if (p && typeof identify === 'function'){
      const res = await identify(p.textContent, { withSpans: true, includePossible: true, source: { book: cur.title } }).catch(() => []);
      res.filter(r => r.entry && (r.spans || []).some(s => s.i === m.tok && s.len === m.n)).sort((a, b) => b.score - a.score)
        .forEach(r => out.push({ k: 'E', cat: r.catId, name: r.name, w: r.name, d: shortOf({ kind: 'E', entry: r.entry }), from: r.catLabel }));
    }
    if (m.kind === 'E' && !out.some(o => o.k === 'E' && o.cat === m.cat && o.name === m.name)) out.push({ k: 'E', cat: m.cat, name: m.name, w: m.name, d: shortOf(m), from: m.catLabel });
    return (m.opts = out);
  }
  const isNow = (m, o) => m.kind === o.k && (o.k === 'E' ? m.cat === o.cat && m.name === o.name : String(m.gloss) === String(o.d));
  const optLine = o => (o.nk || o.w) + (o.pre ? ' (' + o.pre + '׳ + ' + o.w + ')' : '') + (o.d ? ' — ' + o.d : '') + ' [' + o.from + ']';
  function optsText(m, opts){
    if (!opts || !opts.length) return '';
    return 'הפירושים האפשריים:\n' + opts.map((o, i) => (i + 1) + '. ' + optLine(o)).join('\n') + '\nהפירוש הנכון כאן: ' + (m.pick ? optLine(opts.find(o => isNow(m, o)) || { w: m.name, d: m.gloss, from: m.catLabel }) : '(מספר מהרשימה, או פירוש אחר)') + '\n';
  }
  async function chooseBox(m){
    const opts = await choicesOf(m).catch(() => []);
    const inner = document.getElementById('entryModalInner');
    if (!inner || lastMark !== m || (opts.length < 2 && !m.pick)) return;
    inner.querySelectorAll('.sr-choose').forEach(e => e.remove());
    const box = document.createElement('div'); box.className = 'sr-choose'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'בחירת הפירוש');
    const ask = m.pick && !pref('picksSend', '');
    box.innerHTML = '<b>מה הפירוש של ״' + esc(m.tw) + '״ כאן?</b><small>' + (m.pick ? 'הפירוש המסומן נשמר לפי בחירתכם, למקום הזה בספר.' : 'בחרו את הנכון. הבחירה נשמרת למקום הזה בספר.') + '</small>'
      + opts.map((o, i) => { const on = isNow(m, o); return '<button type="button" class="sr-opt' + (on ? ' on' : '') + '" aria-pressed="' + (on && !!m.pick) + '" data-o="' + i + '"><b>' + esc(o.nk || o.w) + '</b>' + (o.pre ? ' <small>(' + esc(o.pre) + '׳ + ' + esc(o.w) + ')</small>' : '') + ' <span>' + esc(o.d || '') + '</span> <small>' + esc(o.from) + (on ? (m.pick ? ' · נבחר ✓' : ' · מוצג עכשיו') : '') + '</small></button>'; }).join('')
      + '<div class="sr-optf">' + (m.pick ? '<button type="button" class="sr-b" data-o="undo">↩ ביטול הבחירה</button>' : '') + '<button type="button" class="sr-b" data-o="rep">🚩 דיווח: מה הפירוש הנכון</button><button type="button" class="sr-b" data-o="add">➕ פירוש אחר</button></div>'
      + (ask ? '<div class="sr-ask"><b>לשלוח את הבחירות שלכם למפתחים, כדי שנתקן לכולם?</b><small>נשלחים המילה וההקשר שלה, הספר והמקום, והפירוש שבחרתם. הם יופיעו בפנייה פתוחה לכולם בגיטהאב. אפשר לשנות בהגדרות.</small><div class="sr-optf"><button type="button" class="sr-b" data-o="s-daily">כן, פעם ביום</button><button type="button" class="sr-b" data-o="s-each">כן, אחרי כל בחירה</button><button type="button" class="sr-b" data-o="s-off">לא</button></div></div>' : '');
    box.addEventListener('click', ev => {
      const b = ev.target.closest('[data-o]'); if (!b) return; ev.preventDefault(); const o = b.dataset.o;
      if (o === 'rep') return reportMark(); if (o === 'add') return openAdd(m.tw);
      if (o.slice(0, 2) === 's-'){ setP('picksSend', o.slice(2)); const q = box.querySelector('.sr-ask'); if (q) q.remove(); sendPicks(); return; }
      setPick(m, o === 'undo' ? null : opts[Number(o)]);
    });
    inner.prepend(box);
  }
  // הבחירות מצטברות ונשלחות למפתחים בפנייה אחת לגיטהאב: פעם ביום או אחרי כל בחירה, ורק אחרי שהקורא הסכים (ההגדרה picksSend)
  const PQ_KEY = 'madaei_reader_picks_queue', DAY = 864e5;
  let pq = null, pqBusy = false;
  async function loadPq(){
    if (pq) return pq;
    const s = typeof storageGetJson === 'function' ? await Promise.race([storageGetJson(PQ_KEY), new Promise(r => setTimeout(() => r(null), 2500))]).catch(() => null) : null;
    pq = s || ls.get('picksQ', null) || { at: 0, items: [] }; return pq;
  }
  function savePq(){ ls.set('picksQ', pq); if (typeof storageSetJson === 'function') storageSetJson(PQ_KEY, pq); }
  async function queuePick(m, o){
    await loadPq();
    const id = cur.bookId + '|' + m.line + '|' + m.tok, was = pq.items.find(x => x.id === id);
    pq.items = pq.items.filter(x => x.id !== id);
    if (o && !was && !m.pick && m.gloss && o.d === m.gloss){ savePq(); return; }   // 7.32.0 (#1321): נבחר מה שכבר הוצג — אין מה לתקן, ואין מה לשלוח
    if (o) pq.items.push({ id, w: m.tw, at: curRefAt(m.line), c: ctxAt(toksOf(plainLine(m.line)), m.tok, m.n), o: optLine(o), d: was ? was.d : m.pick ? '' : m.name + (m.gloss ? ' — ' + m.gloss : '') + ' [' + m.catLabel + ']' });
    if (!pq.items.length || !pq.at) pq.at = Date.now();   // היום הראשון נספר מהבחירה הראשונה
    savePq(); sendPicks();
  }
  async function sendPicks(){
    const how = pref('picksSend', ''); if (pqBusy || (how !== 'daily' && how !== 'each') || typeof sendReport !== 'function') return;
    await loadPq(); if (pqBusy || !pq.items.length || (how === 'daily' && Date.now() - pq.at < DAY)) return;
    pqBusy = true;
    try {
      const a = pq.items.splice(0, 40); pq.at = Date.now(); savePq();   // מכאן הפנייה שמורה בתור הדיווחים, גם בלי רשת
      await sendReport('הצעת פירוש', 'פירושים שנבחרו בקריאה: ' + a.slice(0, 3).map(x => '״' + x.w + '״').join(', ') + (a.length > 3 ? ' ועוד ' + (a.length - 3) : '') + ' (' + new Date().toLocaleDateString('he-IL') + ')',
        'הקורא בחר את הפירוש הנכון מתוך כמה אפשרויות:\n\n' + a.map((x, i) => (i + 1) + '. ״' + x.w + '״ — ' + x.at + '\n   ההקשר: ' + x.c + '\n   נבחר: ' + x.o + (x.d ? '\n   הוצג קודם: ' + x.d : '')).join('\n'));
    } catch(e){} finally { pqBusy = false; }
  }
  setTimeout(sendPicks, 25000);
  const curRefAt = line => { let h = ''; (cur.toc || []).forEach(t => { if (t.idx <= line) h = t.text; }); return cur.title + (h ? ' — ' + h : '') + ' (שורה ' + (line + 1) + ')'; };
  async function setPick(m, o){
    await loadPicks();
    const p = text.querySelector('[data-i="' + m.line + '"]'); if (!p || !cur) return;
    const T = toksOf(p.textContent), id = cur.bookId;
    const list = (picks[id] || []).filter(x => x !== m.pick && !(x.l === m.line && x.t === m.tok));
    if (o) list.push({ l: m.line, t: m.tok, n: m.n, w: m.tw, c: ctxAt(T, m.tok, m.n), p: o.k === 'E' ? { k: 'E', cat: o.cat, name: o.name } : { k: 'K', w: o.w, nk: o.nk, d: o.d, pre: o.pre } });
    if (list.length) picks[id] = list; else delete picks[id];
    savePicks(); await queuePick(m, o);
    await redrawLine(m.line);
    const nm = marks.find(x => x.line === m.line && x.tok === m.tok); if (nm) openMark(nm);
    if (typeof showToast === 'function') showToast(o ? 'הבחירה נשמרה למקום הזה בספר.' : 'הבחירה בוטלה.');
  }
  // סימון מחדש של שורה אחת — בלי לגלול ובלי לרנדר את כל הפרק
  async function redrawLine(line){
    const old = text.querySelector('[data-i="' + line + '"]'); if (!old) return;
    const src = pref('readerSrc', 'both'), hadH = marks.some(x => x.line === line && x.kind === 'H'), el = old.cloneNode(false);
    marks = marks.filter(x => x.line !== line);
    el.appendChild(cleanHTML(String(cur.lines[line]).replace(/<\/?h\d[^>]*>/gi, ''))); old.replaceWith(el);
    await annotate(el, src !== 'kli', src !== 'eyes');
    if (src !== 'eyes') await kliGlossAll(renderSeq);
    if (hadH) await bridgeNames(renderSeq);
    marks.sort((a, b) => a.line - b.line); drawList();
  }

  // ---------- רשימת הערכים ----------
  const CAT_ORDER = ['people', 'places', 'amoraim', 'animal', 'flora', 'domem', 'beithamikdash', 'archaeology', 'bridge', 'kli'];
  function visibleLines(){
    const r = text.getBoundingClientRect(), set = new Set();
    text.querySelectorAll('[data-i]').forEach(p => { const b = p.getBoundingClientRect(); if (b.bottom > r.top && b.top < r.bottom) set.add(Number(p.dataset.i)); });
    return set;
  }
  function drawList(){
    const scope = ls.get('scope', 'chap'), q = ($('#srFilter').value || '').trim();
    const vis = scope === 'view' ? visibleLines() : null;
    const groups = new Map(), seen = new Set();
    marks.forEach(m => {
      if (m.kind === 'K' && !m.gloss) return;
      if (vis && !vis.has(m.line)) return;
      const id = m.cat + '|' + m.name; if (seen.has(id)) return; seen.add(id);
      if (q && m.name.indexOf(q) < 0 && m.word.indexOf(q) < 0) return;
      if (!groups.has(m.cat)) groups.set(m.cat, { label: m.catLabel, items: [] });
      groups.get(m.cat).items.push(m);
    });
    const cats = Array.from(groups.keys()).sort((a, b) => (CAT_ORDER.indexOf(a) + 99) % 99 - (CAT_ORDER.indexOf(b) + 99) % 99);
    $('#srCount').textContent = seen.size ? seen.size + ' ערכים' : '';
    const kn = (pref('readerSrc', 'both') === 'eyes' || kliState === 'ready' || !kliState ? '' : '<p class="sr-note sr-klin">🔤 ' + (kliState === 'load' ? 'טוען את פירושי אוצר הלשון…' : 'אוצר הלשון לא נטען: ' + esc(kliState)) + '</p>') + (bridgeNote ? '<p class="sr-note sr-klin">🌉 ' + esc(bridgeNote) + '</p>' : '');
    if (!cats.length){ list.innerHTML = kn + '<p class="sr-note">' + (cur ? 'לא נמצאו ערכים ' + (scope === 'view' ? 'במסך' : 'בפרק') + '.' : '') + '</p>'; return; }
    list.innerHTML = kn + cats.map(c => { const g = groups.get(c);
      return '<section class="sr-grp"><h4>' + (typeof catIconHtml === 'function' && c !== 'kli' && c !== 'bridge' ? catIconHtml(c, 16) + ' ' : (c === 'kli' ? '🔤 ' : c === 'bridge' ? '🌉 ' : '')) + esc(g.label) + ' <small>' + g.items.length + '</small></h4><ul>'
        + g.items.map(m => '<li><a href="#" data-k="' + m.key + '"><b>' + esc(m.name) + '</b>' + (m.word && m.word !== m.name ? ' <small>(' + esc(m.word) + ')</small>' : '') + '<span>' + esc(shortOf(m)) + '</span></a></li>').join('') + '</ul></section>'; }).join('');
  }
  function shortOf(m){
    if (m.none) return 'אין פירוש. להוספת פירוש — לחצו על המילה.';
    if (m.kind === 'K' || m.kind === 'H') return String(m.gloss || '').slice(0, 110);
    const e = m.entry || {};
    let d = e.explanation || (e.methods && e.methods[0] && (e.methods[0].explanation || e.methods[0].modern)) || e.note || [e.role, e.dor, e.tribe, e.region].filter(Boolean).join(' · ') || '';
    if (typeof stripIssueNotes === 'function') d = stripIssueNotes(d);
    d = String(d).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    return d.length > 140 ? d.slice(0, 138) + '…' : d;
  }
  $('#srFilter').addEventListener('input', drawList);
  let scT = null; text.addEventListener('scroll', () => { hideTip(); if (ls.get('scope', 'chap') === 'view') { clearTimeout(scT); scT = setTimeout(drawList, 150); } }, { passive: true });

  // ---------- לחיצה וריחוף ----------
  function openMark(m){
    text.querySelectorAll('.sr-w.on').forEach(x => x.classList.remove('on'));
    text.querySelectorAll('.sr-w[data-k="' + m.key + '"]').forEach(x => x.classList.add('on'));
    hideTip();
    both.hidden = true; lastMark = m;
    if (m.kind === 'H') return wikiCard(m);
    if (m.kind === 'K'){ const p = text.querySelector('[data-i="' + m.line + '"]'); MHKli.openCard(m.raw || m.word, p ? p.textContent.slice(0, 400) : '', m.pick && { title: m.name, d: m.gloss, pre: m.pick.p.pre }).then(() => chooseBox(m)); altStrip(m); return; }
    if (typeof openEntryDetail === 'function') openEntryDetail(m.entry);
    // 7.12.0 (#1084): בלימוד ליד ספר — בראש כל כרטיס המדריך שהוא שייך אליו, לחיץ
    const inner = document.querySelector('#entryOverlay .entry-modal-inner') || (typeof entryModalInner !== 'undefined' ? entryModalInner : null);
    if (inner && m.cat){ const pl = document.createElement('p'); pl.className = 'sr-parent';
      pl.innerHTML = '📚 מתוך המדריך: <a href="#">' + esc(m.catLabel || m.cat) + ' ›</a>';
      pl.querySelector('a').addEventListener('click', ev => { ev.preventDefault(); hide(); if (typeof openGuide === 'function') openGuide(m.cat, m.name); });
      inner.prepend(pl); }
    bothStrip(m); chooseBox(m);
  }
  // מילה שיש לה גם ערך בעינים למקרא וגם פירוש באוצר הלשון — שני ההסברים: הכרטיס, ומתחתיו פס עם פירוש המילה
  const both = document.createElement('div'); both.id = 'srBoth'; both.hidden = true; document.body.appendChild(both);
  function bothStrip(m){
    if (!m || m.kind !== 'E' || !m.kg){ both.hidden = true; return; }
    both.innerHTML = '<b>🔤 אוצר הלשון — ' + esc(m.kg.title) + ':</b> <span>' + esc(m.kg.d) + '</span> <button type="button" class="sr-b" id="srBothGo">לפירוש המלא</button><button type="button" class="sr-b" id="srBothX" title="סגירה">✕</button>';
    both.hidden = false;
    $('#srBothGo').onclick = () => { both.hidden = true; const p = text.querySelector('[data-i="' + m.line + '"]'); MHKli.openCard(m.raw || m.kg.title || m.word, p ? p.textContent.slice(0, 400) : ''); };
    $('#srBothX').onclick = () => { both.hidden = true; };
  }
  // 7.25.0 (#1192): ובכיוון ההפוך — המילה נפתחה באוצר הלשון, ויש לה גם כרטיס בעינים למקרא (״כח״: עוצמה, וגם שרץ)
  function altStrip(m){
    if (!m || !m.alt || !m.alt.entry) return;
    both.innerHTML = '<b>📖 עינים למקרא — ' + esc(m.alt.name) + '</b> <span>(' + esc(m.alt.catLabel) + ')</span> <button type="button" class="sr-b" id="srBothGo">לכרטיס</button><button type="button" class="sr-b" id="srBothX" title="סגירה">✕</button>';
    both.hidden = false;
    $('#srBothGo').onclick = () => { both.hidden = true; if (typeof openEntryDetail === 'function') openEntryDetail(m.alt.entry); };
    $('#srBothX').onclick = () => { both.hidden = true; };
  }
  function onPick(ev){
    const a = ev.target.closest && ev.target.closest('a[data-k]'); if (!a) return;
    ev.preventDefault(); const m = markOf(a.dataset.k); if (m) openMark(m);
  }
  text.addEventListener('click', onPick); list.addEventListener('click', onPick);
  function hideTip(){ tip.hidden = true; }
  text.addEventListener('mouseover', ev => {
    const a = ev.target.closest && ev.target.closest('a.sr-w'); if (!a) return;
    const m = markOf(a.dataset.k); if (!m || (m.kind === 'K' && !m.gloss && !m.none)) return;
    tip.innerHTML = '<b>' + esc(m.name) + '</b><small>' + esc(m.catLabel) + (m.conf && m.conf !== 'ודאי' ? ' · ' + esc(m.conf) : '') + '</small><span>' + esc(shortOf(m)) + '</span>' + (m.kind === 'E' && m.kg ? '<small>🔤 אוצר הלשון: ' + esc(String(m.kg.d).slice(0, 110)) + '</small>' : '')
      + (m.kind === 'K' && !m.pick && m.kg && (m.kg.more || []).length ? '<small>או: ' + m.kg.more.map(x => esc(x.length > 60 ? x.slice(0, 58) + '…' : x)).join(' · ') + '</small><small>לבחירת הפירוש הנכון — לחצו על המילה</small>' : '');
    tip.hidden = false;
    const r = a.getBoundingClientRect(), tr = tip.getBoundingClientRect();
    let top = r.bottom + 6; if (top + tr.height > window.innerHeight - 8) top = r.top - tr.height - 6;
    tip.style.top = Math.max(4, top) + 'px';
    tip.style.left = Math.max(4, Math.min(window.innerWidth - tr.width - 4, r.left + r.width / 2 - tr.width / 2)) + 'px';
  });
  text.addEventListener('mouseout', ev => { if (ev.target.closest && ev.target.closest('a.sr-w')) hideTip(); });

  // ---------- הוספת פירוש ----------
  function selWord(){ const s = window.getSelection && String(window.getSelection() || '').trim(); return s && s.length < 60 ? s : ''; }
  function curRefText(){
    if (!cur) return '';
    const p = text.querySelector('.sr-w.on'); const line = p ? Number(p.closest('[data-i]').dataset.i) : cur.index;
    return cur.title + (secTitle() ? ' — ' + secTitle() : '') + ' (שורה ' + (line + 1) + ')';
  }
  function openAdd(word){
    $('#srAddW').value = word || selWord() || (lastWord || '');
    $('#srAddD').value = '';
    $('#srAddLoc').innerHTML = cur ? '📍 המקום: <b>' + esc(curRefText()) + '</b><br>📚 המקור בספרייה: ' + esc(cur.bookId) : '';
    $('#srAdd').hidden = false; setTimeout(() => ($('#srAddW').value ? $('#srAddD') : $('#srAddW')).focus(), 50);
  }
  let lastWord = '';
  text.addEventListener('mouseup', () => { const w = selWord(); if (w) lastWord = w; });
  text.addEventListener('click', ev => { const a = ev.target.closest && ev.target.closest('a.sr-w'); if (a) lastWord = a.textContent.replace(HEB_POINT_RE, ''); });
  $('#srAddBtn').addEventListener('click', () => openAdd());
  $('#srAddX').addEventListener('click', () => { $('#srAdd').hidden = true; });
  $('#srAddSend').addEventListener('click', async () => {
    const w = $('#srAddW').value.trim(), d = $('#srAddD').value.trim();
    if (!w || !d){ if (typeof showToast === 'function') showToast('נא למלא מילה ופירוש'); return; }
    const t = $('#srAddT').value, tgt = t === 'kli' ? 'אוצר הלשון' : t === 'eyes' ? 'עינים למקרא' : 'עינים למקרא / אוצר הלשון';
    const body = 'הצעת פירוש מתוך מצב הקריאה\nתוסף: ' + tgt + '\nמילה: ' + w + '\nפירוש: ' + d
      + (cur ? '\nמקום בספר: ' + curRefText() + '\nמקור בספרייה (bookId): ' + cur.bookId + '\nשורה בספר: ' + ((cur.index || 0) + 1) : '')
      + '\n\n---\nאימייל לתשובה: ' + ($('#srAddE').value.trim() || '(לא הוזן)');
    try {
      if (typeof sendReport === 'function') await sendReport('הצעת פירוש', 'הצעת פירוש: ' + w, body);
      else await call('feedback.report', { reportType: 'suggestion', details: body });
      $('#srAdd').hidden = true; if (typeof showToast === 'function') showToast('תודה! הפירוש נשלח לבדיקה ויתווסף לכולם.');
    } catch(e){ if (typeof showToast === 'function') showToast('השליחה נכשלה — נשמר ויישלח שוב: ' + (e.message || e)); }
  });

  // ---------- בחירת ספר ----------
  let tree = null, libPath = [];
  function pick(){ show(); $('#srLib').hidden = false; $('#srLibQ').value = ''; drawLib(); setTimeout(() => $('#srLibQ').focus(), 60); }
  function hideLib(){ $('#srLib').hidden = true; }
  $('#srHome').addEventListener('click', () => { libPath = []; pick(); });
  $('#srLibX').addEventListener('click', hideLib);
  const bookRow = (b, sub) => '<button type="button" class="sr-lrow sr-book" data-b="' + esc(JSON.stringify({ bookId: b.bookId || b.title, bookUid: b.bookUid, title: b.title || b.bookId, index: b.index })) + '"><span class="sr-ic">📖</span><b>' + esc(b.title || b.bookId) + '</b>' + (sub || b.author ? '<small>' + esc(sub || b.author) + '</small>' : '') + '</button>';
  async function drawLib(){
    const q = $('#srLibQ').value.trim(), box = $('#srLibList'), cr = $('#srLibCrumbs');
    if (q){
      cr.innerHTML = '';
      box.innerHTML = '<p class="sr-note">מחפש…</p>';
      let out = '';
      try { const r = await call('library.resolveRef', { ref: q, limit: 5 }); (r || []).filter(h => !h.isPdf).forEach(h => { out += bookRow({ bookId: h.bookId, bookUid: h.bookUid, title: h.title, index: h.index }, h.ref || 'מראה מקום'); }); } catch(e){}
      try { const f = await call('library.findBooks', { query: q, limit: 40 }); (f || []).filter(b => !b.type || b.type === 'text').forEach(b => { out += bookRow(b); }); } catch(e){}
      if ($('#srLibQ').value.trim() !== q) return;
      box.innerHTML = out || '<p class="sr-note">לא נמצא ספר.</p>'; return;
    }
    // בלי חיפוש: אחרונים + ספרים פתוחים + עיון בעץ הספרייה
    let head = '';
    const rec = ls.get('recent', []);
    if (rec.length && !libPath.length) head += '<h4>נפתחו לאחרונה</h4>' + rec.map(b => bookRow(b)).join('');
    if (!libPath.length){
      try { const st = await call('reader.getCurrentState'); const tabs = ((st && st.openTabs) || []).filter(x => x.bookId && !x.toolId && !x.isSelf && x.type !== 'pdf');
        if (tabs.length) head += '<h4>פתוחים כעת באוצריא</h4>' + tabs.map(x => bookRow({ bookId: x.bookId, bookUid: x.bookUid, title: x.title || x.bookId, index: x.index }, 'פתוח באוצריא')).join(''); } catch(e){}
    }
    if (!tree){ try { tree = await call('library.getTree', { includeBooks: true }); } catch(e){ box.innerHTML = head + '<p class="sr-note">לא ניתן לטעון את הספרייה.</p>'; return; } }
    let node = tree; const chain = [tree]; libPath.forEach(i => { node = (node.categories || [])[i] || node; chain.push(node); });
    cr.innerHTML = chain.map((c, i) => '<button type="button" data-up="' + i + '">' + esc(i ? c.title : '🏠 ספריית אוצריא') + '</button>').join(' › ');
    box.innerHTML = head + (head ? '<h4>' + esc(libPath.length ? node.title : 'הספרייה') + '</h4>' : '')
      + (node.categories || []).map((c, i) => '<button type="button" class="sr-lrow sr-dir" data-dir="' + i + '"><span class="sr-ic">📁</span><b>' + esc(c.title) + '</b></button>').join('')
      + (node.books || []).filter(b => (b.source == null || b.source === 'library') && !/\.pdf$/i.test(b.title || '') && (!b.type || b.type === 'text')).map(b => bookRow(b)).join('');
  }
  let libT = null; $('#srLibQ').addEventListener('input', () => { clearTimeout(libT); libT = setTimeout(drawLib, 250); });
  $('#srLibCrumbs').addEventListener('click', ev => { const b = ev.target.closest('[data-up]'); if (b){ libPath = libPath.slice(0, Number(b.dataset.up)); drawLib(); } });
  $('#srLibList').addEventListener('click', ev => {
    const d = ev.target.closest('[data-dir]'); if (d){ libPath.push(Number(d.dataset.dir)); drawLib(); return; }
    const b = ev.target.closest('[data-b]'); if (b){ const r = JSON.parse(b.dataset.b); openBook(r, r.index || 0); }
  });

  // ---------- תוכן עניינים ----------
  // 7.15.0 (#1118): הניווט בספר בחלונית צד קבועה (כמו בקורא של אוצריא), לא בחלון צף; הפרק הנוכחי מסומן
  function drawToc(){
    const box = $('#srTocList'); if (!box) return;
    if (!cur) { box.innerHTML = '<p class="sr-note">לא נפתח ספר.</p>'; return; }
    box.innerHTML = cur.toc.length ? cur.toc.map(t => '<button type="button" class="sr-lrow' + (t.idx === cur.secStart ? ' on' : '') + '" style="padding-inline-start:' + (0.6 + t.lvl * 1.1) + 'em" data-toc="' + t.idx + '">' + esc(t.text) + '</button>').join('') : '<p class="sr-note">לספר אין תוכן עניינים — ‹ הקודם / הבא › עוברים בין קטעים.</p>';
    const on = box.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }
  const tocShow = v => { $('#srTocSide').hidden = !v; ls.set('tocSide', !!v); if (v) drawToc(); };
  window.__srDrawToc = drawToc;
  $('#srToc').addEventListener('click', () => tocShow($('#srTocSide').hidden));
  $('#srTocX').addEventListener('click', () => tocShow(false));
  $('#srTocList').addEventListener('click', ev => { const t = ev.target.closest('[data-toc]'); if (t) goTo(Number(t.dataset.toc)); });
  if (ls.get('tocSide', true)) $('#srTocSide').hidden = false;
  $('#srLibList').addEventListener('click', ev => { const t = ev.target.closest('[data-toc]'); if (t){ hideLib(); goTo(Number(t.dataset.toc)); } }, true);

  // ---------- הגדרות בסרגל ----------
  function syncSeg(){
    if (window.MHKliPaused) $('#srSrc').style.display = 'none';
    const v = pref('readerSrc', 'both');
    $('#srSrc').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
    const s = ls.get('scope', 'chap');
    $('#srScope').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === s));
    text.style.fontSize = ls.get('fs', 1.2) + 'em';
  }
  $('#srSrc').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; setP('readerSrc', b.dataset.v); syncSeg(); if (b.dataset.v !== 'eyes') ensureKli(); render(); });
  $('#srScope').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; ls.set('scope', b.dataset.v); syncSeg(); drawList(); });
  $('#srFsP').addEventListener('click', () => { ls.set('fs', Math.min(2.4, ls.get('fs', 1.2) + 0.1)); syncSeg(); });
  $('#srFsM').addEventListener('click', () => { ls.set('fs', Math.max(0.8, ls.get('fs', 1.2) - 0.1)); syncSeg(); });
  $('#srFlip').addEventListener('click', () => { setP('readerSide', pref('readerSide', 'left') === 'right' ? 'left' : 'right'); document.body.classList.toggle('sr-right', pref('readerSide', 'left') === 'right'); });
  $('#srOtz').addEventListener('click', () => { if (cur) call('reader.openBook', { bookId: cur.bookId, index: cur.index || cur.secStart || 0 }).catch(() => {}); });

  // גרירת רוחב החלונית — אותו רוחב כמו חלונית הכרטיס (mh.sideW)
  const grip = $('#srSide .sr-grip');
  grip.addEventListener('pointerdown', ev => {
    ev.preventDefault(); grip.setPointerCapture(ev.pointerId);
    const move = e => { const w = document.body.classList.contains('sr-right') ? window.innerWidth - e.clientX : e.clientX;
      document.documentElement.style.setProperty('--side-w', Math.max(260, Math.min(w, window.innerWidth * 0.7)) + 'px'); };
    const up = () => { grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up);
      try { localStorage.setItem('mh.sideW', String(parseInt(getComputedStyle(document.documentElement).getPropertyValue('--side-w'), 10) || 460)); } catch(e){} };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up);
  });

  // ---------- ממשק לשאר הקוד ----------
  window.StudyReader = {
    open(ref, index){ return openBook(ref, index); },
    pick, hide,
    // 7.12.0 (#1084): כניסה מהכרטיס — לספרייה (עם ״נפתחו לאחרונה״ למעלה), לא ישר לספר האחרון
    resume(){ libPath = []; pick(); },
    masechetLoc: () => masechetLoc(),
    isOpen: () => view.classList.contains('open'),
    where: () => cur ? curRefText() + ' · bookId: ' + cur.bookId : ''   // 7.15.0 (#1118): לדיווחים
  };
})();

// 7.11.0 (#1081) — כרטיסי סרגל הצד וכפתור האזור האישי (עמוד אוצר הלשון — shell/kli-native.js)
(function(){
  const on = (id, fn) => { const e = document.getElementById(id); if (e) e.addEventListener('click', fn); };
  on('readerCard', () => window.StudyReader && StudyReader.resume());
  on('topPersonalBtn', () => { const p = document.getElementById('personalCard'); if (typeof openPersonalArea === 'function') openPersonalArea(); else if (p) p.click(); });

  // הגדרות מצב הקריאה — נוספות לחלונית ההגדרות הקיימת
  const addRows = () => {
  const host = document.getElementById('setResultsPopup');
  const row = host && host.closest('.settings-row');
  if (row && typeof uiPrefs !== 'undefined'){
    const mk = (title, key, opts) => {
      const d = document.createElement('div'); d.className = 'settings-row';
      d.innerHTML = '<div class="settings-row-title">' + title + '</div><div class="set-opts">' + opts.map(o => '<button class="set-opt" type="button" data-val="' + o[0] + '">' + o[1] + '</button>').join('') + '</div>';
      const sync = () => d.querySelectorAll('.set-opt').forEach(b => b.classList.toggle('active', (uiPrefs[key] || DEFAULT_PREFS[key]) === b.dataset.val));
      d.addEventListener('click', ev => { const b = ev.target.closest('.set-opt'); if (!b) return; setPref(key, b.dataset.val); sync(); });
      sync(); return d;
    };
    const frag = document.createDocumentFragment();
    frag.appendChild(mk('כפתור ״עינים למקרא״ בסרגל הקורא', 'toolbarMode', [['reader', 'פותח את הספר במצב קריאה עם הערכים'], ['identify', 'עמוד זיהוי (כמו פעם)']]));
    if (!window.MHKliPaused) frag.appendChild(mk('מצב הקריאה — זיהוי מילים מ…', 'readerSrc', [['both', 'עינים למקרא + אוצר הלשון'], ['eyes', 'עינים למקרא'], ['kli', 'אוצר הלשון']]));
    if (!window.MHKliPaused){   // 7.29.0
      const kb = mk('המילון שבתוך עינים למקרא', 'kliBook', [['otzar', 'אוצר הלשון'], ['conc', 'קונקורדנציה'], ['mine', 'קובץ אישי']]), own = document.createElement('button'), note = document.createElement('div');
      own.type = 'button'; own.className = 'set-action'; own.id = 'setKliFile'; own.textContent = 'בחירת קובץ אישי של התוסף לשון'; note.className = 'settings-row-subtitle';
      const mine = kb.querySelector('[data-val="mine"]'), later = () => { note.textContent = window.MHKli && MHKli.loaded && MHKli.loaded() ? 'יחול בפתיחה הבאה של עינים למקרא' : ''; };
      const show = async () => { const f = await storageGetJson('madaei_hatanach_kli_file').catch(() => null); mine.hidden = !(f && f.token); if (f && f.name) mine.textContent = f.name; };
      kb.addEventListener('click', ev => { if (ev.target.closest('.set-opt')) later(); });
      own.addEventListener('click', async () => { if (!hasOtzaria()) return; try { const n = await MHKli.pickFile(); if (!n) return; await show(); mine.click(); } catch(e){ note.textContent = String(e && e.message || e); } });
      kb.append(own, note); show(); frag.appendChild(kb);
    }
    frag.appendChild(mk('מצב הקריאה — זיהוי', 'readerExact', [['exact', 'מדויק (פירוש משוער מסומן ״לא ודאי״)'], ['full', 'מלא (ייתכנו טעויות)']]));
    frag.appendChild(mk('מצב הקריאה — שליחת הפירושים שבחרתם למפתחים', 'picksSend', [['daily', 'פעם ביום'], ['each', 'אחרי כל בחירה'], ['off', 'לא לשלוח']]));
    frag.appendChild(mk('מצב הקריאה — חלונית הערכים', 'readerSide', [['left', 'משמאל'], ['right', 'מימין']]));
    row.after(frag);
  }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addRows); else setTimeout(addRows, 0);
})();
