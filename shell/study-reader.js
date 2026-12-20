// 7.11.0 (#1080, #1081) — מצב קריאה ולימוד: ספר מספריית אוצריא נפתח בתוך התוסף,
// כל מילה שיש לה ערך (עינים למקרא) או פירוש (לשון הקודש) — לחיצה, וריחוף מציג את תחילת ההסבר.
// בצד — חלונית (גרירה לשינוי רוחב, החלפת צד) עם כל הערכים בפרק/במסך, מחולקים לפי קטגוריה בפס דקיק;
// לחיצה פותחת את הכרטיס הקיים (עם כל אפשרויות הדיווח והעריכה) באותה חלונית, וסגירתו חוזרת לרשימה.
// לשון הקודש נטען מ-kli/ (נארז מתוך התוסף לשון הקודש ב-CI — tools/fetch-kli.sh) ב-iframe במצב הטמעה,
// דרך window.KLI_API. הרעיון בהשראת התוסף ״אנצ׳ תורנית״, באישור מפתחו.
(function(){
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const call = (m, p) => (window.Otzaria && Otzaria.call) ? Otzaria.call(m, p || {}).then(r => (r && typeof r === 'object' && 'success' in r) ? (r.success ? r.data : Promise.reject(new Error(r.error || 'שגיאה'))) : r) : Promise.reject(new Error('אוצריא אינה זמינה'));
  const pref = (k, d) => (typeof uiPrefs !== 'undefined' && uiPrefs[k] != null) ? uiPrefs[k] : d;
  const setP = (k, v) => { if (typeof setPref === 'function') setPref(k, v); else if (typeof uiPrefs !== 'undefined') uiPrefs[k] = v; };
  const ls = { get(k, d){ try { const v = localStorage.getItem('mh.sr.' + k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } },
               set(k, v){ try { localStorage.setItem('mh.sr.' + k, JSON.stringify(v)); } catch(e){} } };
  const TOK_RE = () => new RegExp('[א-ת]' + HEB_POINT_SRC + '*(?:[א-ת]' + HEB_POINT_SRC + '*)*', 'g');
  const KLI_STOP = new Set('של את על אל כי אשר לא הוא היא הם הן גם אם או עם כל זה זו זאת אין יש מה מי לו לה בו בה כן אלא רק עד אף כך כמו הנה ולא וכל וגם והוא'.split(' '));

  // ---------- מבנה ----------
  const view = document.createElement('div');
  view.id = 'srView';
  const fbHtml0 = '<div class="sr-kli-fb" hidden><p>לשון הקודש לא נטען כאן בחלונית.</p><button type="button" class="sr-b" data-kli-page>פתיחה בעמוד מלא — בתוך עינים למקרא</button></div>';
  view.innerHTML = `
    <div id="srBar">
      <button type="button" id="srBack" title="חזרה לעמוד הבית">→ חזרה</button>
      <span id="srTitle">📖 קריאה ולימוד</span>
      <button type="button" class="sr-b" id="srHome" title="ראש הספרייה — כל הספרים">🏠 ספרייה</button>
      <button type="button" class="sr-b" id="srToc" title="תוכן העניינים">☰ תוכן</button>
      <button type="button" class="sr-b" id="srPrev" title="הפרק הקודם">‹ הקודם</button>
      <button type="button" class="sr-b" id="srNext" title="הפרק הבא">הבא ›</button>
      <span class="sr-sp"></span>
      <span class="sr-seg" id="srSrc" title="מאיפה מסמנים מילים">
        <button type="button" data-v="eyes">עינים למקרא</button><button type="button" data-v="kli">לשון הקודש</button><button type="button" data-v="both">שניהם</button>
      </span>
      <button type="button" class="sr-b" id="srFsM" title="הקטנת גופן">א−</button>
      <button type="button" class="sr-b" id="srFsP" title="הגדלת גופן">א+</button>
      <button type="button" class="sr-b" id="srFlip" title="העברת החלונית לצד השני">⇄ צד</button>
      <button type="button" class="sr-b" id="srOtz" title="פתיחת המקום בקורא של אוצריא">↗ באוצריא</button>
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
      <div id="srSideKli" hidden>
        <div class="sr-sh"><button type="button" id="srKliBack" class="sr-b">→ חזרה לרשימה</button><b>לשון הקודש</b></div>
        <div id="srKliHost">${fbHtml0}</div>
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
          <select id="srAddT"><option value="both">לשניהם (יוחלט בבדיקה)</option><option value="kli">לשון הקודש — פירוש מילה</option><option value="eyes">עינים למקרא — ערך (אישיות, מקום, צמח…)</option></select></label>
        <label>אימייל לתשובה (לא חובה)<input type="email" id="srAddE"></label>
        <p class="sr-addloc" id="srAddLoc"></p>
        <button type="button" class="sr-addbtn" id="srAddSend">שליחה</button>
      </div>
    </div>`;
  document.body.appendChild(view);

  const text = $('#srText'), list = $('#srList'), tip = $('#srTip');
  let cur = null;            // { bookId, bookUid, title, lines:[], toc:[], secStart, secEnd, index }
  let marks = [];            // { key, kind:'E'|'K', name, cat, catLabel, icon, entry, gloss, word, line }
  let kliWin = null, kliReady = false, kliFrame = null;

  // ---------- לשון הקודש (kli/) ----------
  // 7.12.0 (#1084): באוצריא אין גישה ישירה בין מסגרות — התקשורת עם לשון הקודש ב-postMessage בלבד.
  // אם לא נטען תוך 40 שניות — מוצג כפתור לפתיחה בתוסף לשון הקודש עצמו (במקום עמוד ריק).
  let kliSeq = 0, kliFailed = false, kliLastWord = '';
  const kliPend = new Map();
  window.addEventListener('message', ev => {
    const m = ev.data; if (!m || !m.__kli) return;
    if (m.t === 'ready' && !m.re){ if (!kliReady){ kliReady = true; kliFailed = false; kliFb(false); kliTheme(); if (cur && pref('readerSrc', 'both') !== 'eyes') render(); } return; }
    if (m.re && kliPend.has(m.id)){ const f = kliPend.get(m.id); kliPend.delete(m.id); if (m.t === 'ping' && m.ready && !kliReady){ kliReady = true; kliFb(false); kliTheme(); if (cur) render(); } f(m); }
  });
  function kliReq(t, o, ms){
    return new Promise(res => {
      if (!kliFrame || !kliFrame.contentWindow) return res(null);
      const id = ++kliSeq; kliPend.set(id, res);
      try { kliFrame.contentWindow.postMessage(Object.assign({ __kli: 1, t, id }, o || {}), '*'); } catch(e){ kliPend.delete(id); return res(null); }
      setTimeout(() => { if (kliPend.has(id)){ kliPend.delete(id); res(null); } }, ms || 8000);
    });
  }
  function kliTheme(){ call('app.getTheme').then(th => { if (th) kliReq('theme', { theme: th }); }).catch(() => {}); }
  function kliFb(on){
    document.body.classList.toggle('kli-fail', !!on);
    document.querySelectorAll('.sr-kli-fb').forEach(e => { e.hidden = !on; });
  }
  const fbHtml = '<div class="sr-kli-fb" hidden><p>לשון הקודש לא נטען כאן בחלונית.</p><button type="button" class="sr-b" data-kli-page>פתיחה בעמוד מלא — בתוך עינים למקרא</button></div>';
  // 7.15.0 (#1118): לשון הקודש ארוז בתוך עינים למקרא (kli/) — כשהחלונית לא נטענת, פותחים אותו כעמוד מלא באותו חלון,
  // בלי מסגרת ובלי תלות בתוסף ״לשון הקודש״. כפתור ״חזרה לעינים למקרא״ בראש העמוד.
  const kliPage = (w, raw) => { const q = new URLSearchParams({ host: 'eyes' }); if (w) q.set('w', w); if (raw) q.set('raw', raw); location.href = 'kli/index.html?' + q.toString(); };
  window.MHKliPage = kliPage;
  document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-kli-page],[data-kli-plugin]'); if (!b) return; kliPage(kliLastWord); });
  function ensureKli(){
    if (kliFrame) return;
    kliFrame = document.createElement('iframe');
    kliFrame.id = 'srKli'; kliFrame.title = 'לשון הקודש';
    kliFrame.src = 'kli/index.html?embed=1';
    kliFrame.addEventListener('error', () => { kliFailed = true; kliFb(true); });
    document.body.appendChild(kliFrame);   // לא מעבירים בין הורים (העברה טוענת מחדש) — ממקמים ב-CSS: בחלונית או במסך מלא
    const t0 = Date.now();
    const ping = () => { if (kliReady) return; if (Date.now() - t0 > 15000){ kliFailed = true; kliFb(true); return; } kliReq('ping', {}, 1500); setTimeout(ping, 2000); };
    setTimeout(ping, 1500);
  }
  const kliFull = on => { const f = () => kliReq('full', { on: !!on }); if (kliReady) f(); else { const t = setInterval(() => { if (kliReady){ clearInterval(t); f(); } }, 300); setTimeout(() => clearInterval(t), 60000); } };
  window.MHKli = { ensure: ensureKli, full: kliFull, get ready(){ return kliReady; }, get failed(){ return kliFailed; }, go(w, raw){ ensureKli(); showKli(w, raw); }, fb: fbHtml };
  function showKli(word, raw){
    kliLastWord = word || '';
    view.classList.add('sr-side-on');
    $('#srSideList').hidden = true; $('#srSideKli').hidden = false; document.body.classList.add('kli-side'); kliFull(false);
    if (entryOverlayOpen()) closeEntry();
    if (kliFailed) kliFb(true);
    const go = () => kliReq('go', { word, raw });
    if (kliReady) go(); else { const t = setInterval(() => { if (kliReady){ clearInterval(t); go(); } }, 300); setTimeout(() => clearInterval(t), 60000); }
  }
  const kliBack = () => { $('#srSideKli').hidden = true; $('#srSideList').hidden = false; document.body.classList.remove('kli-side'); };
  $('#srKliBack').addEventListener('click', kliBack);

  // ---------- פתיחה/סגירה ----------
  function show(){
    document.querySelectorAll('#guideView.open, #personalView.open, #talmudView.open').forEach(e => e.classList.remove('open'));
    view.classList.add('open'); document.body.classList.add('sr-open');
    document.body.classList.toggle('sr-right', pref('readerSide', 'left') === 'right');
    syncSeg(); if (pref('readerSrc', 'both') !== 'eyes') ensureKli();
    const bar = $('#srBar'); const st = () => document.documentElement.style.setProperty('--sr-top', bar.getBoundingClientRect().height + 'px'); st();
    if (window.ResizeObserver && !bar._ro) { bar._ro = new ResizeObserver(st); bar._ro.observe(bar); }
  }
  function hide(){ kliBack(); view.classList.remove('open'); document.body.classList.remove('sr-open', 'sr-right'); closeEntry(); hideTip(); }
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
    $('#srTitle').textContent = '📖 ' + cur.title + (secTitle() ? ' — ' + secTitle() : '');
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
  }
  const exactMode = () => pref('readerExact', 'exact') === 'exact';
  const ARAM_RE = /תלמוד|בבלי|ירושלמי|תרגום|אונקלוס|זוהר|גמרא/;
  // 7.12.0 (#1084): פירושי לשון הקודש לכל המילים בפרק — בקשה אחת; במצב ״מדויק״ ערך משוער של עינים למקרא
  // במילה בודדת שהיא מילה רגילה במילון (למשל ״הדר״ בארמית) — יורד, ובמקומו פירוש המילה.
  async function kliGlossAll(seq){
    if (!kliReady) return;
    const want = new Map();
    marks.forEach(m => { if ((m.kind === 'K' || (m.kind === 'E' && m.raw)) && !want.has(m.raw || m.word)) want.set(m.raw || m.word, m.word); });
    const keys = Array.from(want.keys()), got = new Map(), ex = exactMode(), aram = ARAM_RE.test((cur && cur.title) || '');
    for (let i = 0; i < keys.length; i += 400){
      const part = keys.slice(i, i + 400), r = await kliReq('gloss', { words: part.map(k => ({ w: want.get(k), r: k })), exact: ex, aram }, 20000);
      if (seq !== renderSeq) return;
      if (r && Array.isArray(r.res)) part.forEach((k, j) => got.set(k, r.res[j]));
    }
    marks.forEach(m => {
      const g = got.get(m.raw || m.word);
      const els = text.querySelectorAll('.sr-w[data-k="' + m.key + '"]');
      if (m.kind === 'K'){
        if (g){ m.gloss = g.d; m.name = g.title; m.kg = g; } else els.forEach(e => e.classList.add('sr-none'));
      } else if (g){
        m.kg = g;
        if (ex && m.conf !== 'ודאי' && g.sure){ m.kind = 'K'; m.cat = 'kli'; m.catLabel = 'לשון הקודש'; m.gloss = g.d; m.name = g.title; els.forEach(e => { e.classList.remove('sr-E', 'sr-maybe'); e.classList.add('sr-K'); }); }
      }
    });
  }
  async function annotate(el, useE, useK){
    const plain = el.textContent;
    const work = typeof BOOK_TITLE_RE !== 'undefined' ? plain.replace(BOOK_TITLE_RE, m => m.replace(/[א-ת]/g, '־')) : plain;
    const toks = []; for (const m of work.matchAll(TOK_RE())) toks.push({ s: m.index, e: m.index + m[0].length, w: m[0].replace(HEB_POINT_RE, ''), r: plain.slice(m.index, m.index + m[0].length) });
    const cover = new Array(toks.length).fill(null);
    const line = Number(el.dataset.i);
    if (useE && typeof identify === 'function'){
      let res = [];
      try { res = await identify(plain, { withSpans: true, source: { book: cur.title } }); } catch(e){}
      res.filter(r => r.entry && r.spans && r.spans.length && !(exactMode() && r.confidence === 'אפשרי')).sort((a, b) => b.score - a.score).forEach(r => {
        r.spans.forEach(sp => {
          for (let k = sp.i; k < sp.i + sp.len; k++) if (cover[k]) return;
          const mk = { key: 'E' + marks.length, kind: 'E', name: r.name, cat: r.catId, catLabel: r.catLabel, entry: r.entry, word: toks.slice(sp.i, sp.i + sp.len).map(t => t.w).join(' '), raw: sp.len === 1 ? toks[sp.i].r : '', line, conf: r.confidence };
          marks.push(mk);
          for (let k = sp.i; k < sp.i + sp.len; k++) cover[k] = { mk, first: k === sp.i, last: k === sp.i + sp.len - 1 };
        });
      });
    }
    if (useK){
      // 7.12.0 (#1084): כל מילה — לחיצה, בלי סימון. הפירוש נשאל מלשון הקודש בבת אחת אחרי הרינדור (kliGlossAll)
      toks.forEach((t, k) => {
        if (cover[k] || t.w.length < 2 || KLI_STOP.has(t.w)) return;
        const mk = { key: 'K' + marks.length, kind: 'K', name: t.w, cat: 'kli', catLabel: 'לשון הקודש', gloss: null, word: t.w, raw: t.r, line };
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
  const markOf = k => marks.find(m => m.key === k);

  // ---------- רשימת הערכים ----------
  const CAT_ORDER = ['people', 'places', 'amoraim', 'animal', 'flora', 'domem', 'beithamikdash', 'archaeology', 'kli'];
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
    if (!cats.length){ list.innerHTML = '<p class="sr-note">' + (cur ? 'לא נמצאו ערכים ' + (scope === 'view' ? 'במסך' : 'בפרק') + '.' : '') + '</p>'; return; }
    list.innerHTML = cats.map(c => { const g = groups.get(c);
      return '<section class="sr-grp"><h4>' + (typeof catIconHtml === 'function' && c !== 'kli' ? catIconHtml(c, 16) + ' ' : (c === 'kli' ? '🔤 ' : '')) + esc(g.label) + ' <small>' + g.items.length + '</small></h4><ul>'
        + g.items.map(m => '<li><a href="#" data-k="' + m.key + '"><b>' + esc(m.name) + '</b>' + (m.word && m.word !== m.name ? ' <small>(' + esc(m.word) + ')</small>' : '') + '<span>' + esc(shortOf(m)) + '</span></a></li>').join('') + '</ul></section>'; }).join('');
  }
  function shortOf(m){
    if (m.kind === 'K') return (m.gloss || '').slice(0, 110);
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
    both.hidden = true;
    if (m.kind === 'K'){ const p = text.querySelector('[data-i="' + m.line + '"]'); showKli(m.name || m.word, p ? p.textContent.slice(0, 400) : ''); return; }
    kliBack();
    if (typeof openEntryDetail === 'function') openEntryDetail(m.entry);
    // 7.12.0 (#1084): בלימוד ליד ספר — בראש כל כרטיס המדריך שהוא שייך אליו, לחיץ
    const inner = document.querySelector('#entryOverlay .entry-modal-inner') || (typeof entryModalInner !== 'undefined' ? entryModalInner : null);
    if (inner && m.cat){ const pl = document.createElement('p'); pl.className = 'sr-parent';
      pl.innerHTML = '📚 מתוך המדריך: <a href="#">' + esc(m.catLabel || m.cat) + ' ›</a>';
      pl.querySelector('a').addEventListener('click', ev => { ev.preventDefault(); hide(); if (typeof openGuide === 'function') openGuide(m.cat, m.name); });
      inner.prepend(pl); }
    bothStrip(m);
  }
  // מילה שיש לה גם ערך בעינים למקרא וגם פירוש בלשון הקודש — שני ההסברים: הכרטיס, ומתחתיו פס עם פירוש המילה
  const both = document.createElement('div'); both.id = 'srBoth'; both.hidden = true; document.body.appendChild(both);
  function bothStrip(m){
    if (!m || m.kind !== 'E' || !m.kg){ both.hidden = true; return; }
    both.innerHTML = '<b>🔤 לשון הקודש — ' + esc(m.kg.title) + ':</b> <span>' + esc(m.kg.d) + '</span> <button type="button" class="sr-b" id="srBothGo">לפירוש המלא</button><button type="button" class="sr-b" id="srBothX" title="סגירה">✕</button>';
    both.hidden = false;
    $('#srBothGo').onclick = () => { both.hidden = true; const p = text.querySelector('[data-i="' + m.line + '"]'); showKli(m.kg.title || m.word, p ? p.textContent.slice(0, 400) : ''); };
    $('#srBothX').onclick = () => { both.hidden = true; };
  }
  function onPick(ev){
    const a = ev.target.closest && ev.target.closest('a[data-k]'); if (!a) return;
    ev.preventDefault(); if (a.classList.contains('sr-none')) return; const m = markOf(a.dataset.k); if (m) openMark(m);
  }
  text.addEventListener('click', onPick); list.addEventListener('click', onPick);
  function hideTip(){ tip.hidden = true; }
  text.addEventListener('mouseover', ev => {
    const a = ev.target.closest && ev.target.closest('a.sr-w'); if (!a || a.classList.contains('sr-none')) return;
    const m = markOf(a.dataset.k); if (!m || (m.kind === 'K' && !m.gloss)) return;
    tip.innerHTML = '<b>' + esc(m.name) + '</b><small>' + esc(m.catLabel) + (m.conf && m.conf !== 'ודאי' ? ' · ' + esc(m.conf) : '') + '</small><span>' + esc(shortOf(m)) + '</span>' + (m.kind === 'E' && m.kg ? '<small>🔤 לשון הקודש: ' + esc(String(m.kg.d).slice(0, 110)) + '</small>' : '');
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
    const t = $('#srAddT').value, tgt = t === 'kli' ? 'לשון הקודש' : t === 'eyes' ? 'עינים למקרא' : 'עינים למקרא / לשון הקודש';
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
    isOpen: () => view.classList.contains('open'),
    where: () => cur ? curRefText() + ' · bookId: ' + cur.bookId : ''   // 7.15.0 (#1118): לדיווחים
  };
})();

// 7.11.0 (#1081) — לשון הקודש כמסך מלא בתוך עינים למקרא, כרטיסי סרגל הצד וכפתור האזור האישי
(function(){
  const kv = document.createElement('div');
  kv.id = 'kliView';
  kv.innerHTML = '<div id="kliBar"><button type="button" id="kliBackBtn">→ חזרה</button><img src="icon/cats/leshon.png" alt=""><b>לשון הקודש</b><small>פירוש וניתוח לשון הקודש — בתוך עינים למקרא</small></div>' + (window.MHKli ? MHKli.fb : '');
  document.body.appendChild(kv);
  // 7.15.0 (#1118): לשון הקודש המלא נפתח תמיד כעמוד באותו חלון (kli/index.html?host=eyes) — בלי מסגרת, כך שייפתח בכל מחשב
  const openKli = () => {
    if (window.MHKliPage) return MHKliPage('');
    if (window.StudyReader && StudyReader.isOpen()) StudyReader.hide();
    if (window.MHKli){ MHKli.ensure(); MHKli.full(true); }
    kv.classList.add('open'); document.body.classList.add('kli-full');
  };
  const closeKli = () => { kv.classList.remove('open'); document.body.classList.remove('kli-full'); };
  kv.querySelector('#kliBackBtn').addEventListener('click', closeKli);
  window.openLeshonHakodesh = openKli;
  const on = (id, fn) => { const e = document.getElementById(id); if (e) e.addEventListener('click', fn); };
  on('kliCard', openKli);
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
    frag.appendChild(mk('מצב הקריאה — זיהוי מילים מ…', 'readerSrc', [['both', 'עינים למקרא + לשון הקודש'], ['eyes', 'עינים למקרא'], ['kli', 'לשון הקודש']]));
    frag.appendChild(mk('מצב הקריאה — זיהוי', 'readerExact', [['exact', 'מדויק (ייתכנו השמטות)'], ['full', 'מלא (ייתכנו טעויות)']]));
    frag.appendChild(mk('מצב הקריאה — חלונית הערכים', 'readerSide', [['left', 'משמאל'], ['right', 'מימין']]));
    row.after(frag);
  }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addRows); else setTimeout(addRows, 0);
})();
