// 7.16.0 (#1123) — לשון הקודש כחלק מעינים למקרא עצמו: בלי מסגרת ובלי ניווט לעמוד אחר (שניהם נכשלו באוצריא).
// הנתונים והמנוע של KLI-MULON (kli/, מחולצים בזמן האריזה — tools/fetch-kli.sh) נטענים כסקריפטים רגילים לתוך
// המסמך הזה, רק כשצריך אותם; המנוע (KLI_ENGINE) רץ על מסמך מנותק ולא נוגע בעמוד. התצוגה כולה כאן, בעיצוב של עינים:
//   כרטיס מילה (בחלונית הכרטיס הרגילה) · פירוש קצר במצב הקריאה · פירוש בעמוד הבית ובתוצאות הזיהוי · עמוד ״לשון הקודש״.
// 7.21.0 (#1135): עמוד ״לשון הקודש״ הוא הממשק המלא של התוסף — אותו קוד (js/app.js ואחיו), ב-Shadow DOM בתוך #kliPage
//   (js/host.js של KLI-MULON), עם הצבעים והגופנים של עינים (kli/eyes.css — tools/kli-css.js, ומעליו shell/kli-eyes.css).
// גיבוי: אם הדפדפן מסרב לסקריפט שנוסף בזמן ריצה — אותו מנוע נטען במטען נסתר (shell/_kli-engine.html), בדיוק
// בדרך שבה נטענים נתוני המדריכים (loadGuideData), והתשובות חוזרות בהודעה. התצוגה זהה בשני המקרים.
(function(){
  'use strict';
  const FILES = ['data/dict', 'data/wikt', 'data/forms', 'data/hspell', 'data/hspell-1', 'data/hspell-2', 'data/hspell-3', 'data/hspell-4', 'data/hspell-5', 'data/hspell-6',
    'data/milog', 'data/academy', 'data/loaz', 'data/loazdef', 'data/wikdef', 'data/mindef', 'data/laaz', 'js/icons', 'js/core', 'js/nakdan', 'js/mine', 'js/app', 'js/host', 'js/version', 'data/mh-index', 'data/grammar', 'data/hamichlol-titles', 'js/sd-links'];
  // רק לעמוד המלא — נטענים בפתיחה הראשונה שלו
  const PAGE_FILES = ['data/seder-hadorot', 'data/nirdafim',
    'data/changelog', 'data/roadmap', 'js/reader', 'js/ideas-a', 'js/ideas-b', 'js/audio'];
  const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let loading = null, engine = null, lastError = '';

  function loadScript(src){
    return new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = src; s.async = false;
      s.onload = () => res(); s.onerror = () => rej(new Error('לא נטען: ' + src));
      document.head.appendChild(s);
    });
  }
  // הקריאות של לשון הקודש לאוצריא יוצאות בשם עינים. פתיחת ״עינים למקרא״ — כאן במקום, בלי לפתוח תוסף
  async function hostCall(m, p){
    if (m === 'plugin.openOther' && p && /madaeihatanach/.test(p.pluginId || '')){
      const a = p.param || {}; closePage(); return { success: typeof openSection === 'function' && !!openSection(a.section, a.term, a.entry) };
    }
    if (!(window.Otzaria && Otzaria.call)){ if (m === 'app.openUrl' && p && p.url){ window.open(p.url, '_blank', 'noopener'); return { success: true }; } return { success: false }; }
    if (m !== 'ui.exportPdf' && m !== 'ui.print') return Otzaria.call(m, p || {});
    document.documentElement.classList.add('kli-printing');
    try { return await Otzaria.call(m, p || {}); } finally { document.documentElement.classList.remove('kli-printing'); }
  }
  let pageLoad = null;
  function ensurePage(){
    if (!pageLoad) pageLoad = (async () => {
      await Promise.all(PAGE_FILES.map(f => loadScript('kli/' + f + '.js')));
      KLI_API.start();
    })().catch(e => { pageLoad = null; throw e; });
    return pageLoad;
  }
  const until = (test, ms, what) => new Promise((res, rej) => { const t0 = Date.now(); (function f(){ if (test()) return res(); if (Date.now() - t0 > ms) return rej(new Error(what)); setTimeout(f, 60); })(); });
  async function loadHere(){
    await loadScript('kli/js/host.js');
    if (!window.KLI_ENGINE) window.KLI_ENGINE = KLIHost.create(document.getElementById('kliFull'), { css: ['kli/eyes.css', 'shell/kli-eyes.css'], call: hostCall, scroller: document.getElementById('kliPage') });
    const first = ['js/version', 'data/mh-index', 'data/grammar', 'data/hamichlol-titles', 'js/sd-links'], order = FILES.filter(f => f !== 'js/host' && !first.includes(f));
    const mine = window.HAMICHLOL_TITLES;   // לעינים יש אינדקס כותרות משלו באותו שם — כל תוסף ממשיך עם שלו
    await Promise.all(first.concat(order).map(f => loadScript('kli/' + f + '.js')));
    if (window.HAMICHLOL_TITLES !== mine){ KLI_ENGINE.titles = window.HAMICHLOL_TITLES; window.HAMICHLOL_TITLES = mine; }
    await until(() => window.KLI_API && KLI_API.card && KLI_API.ready(), 20000, 'המנוע נטען אבל לא עלה');
    return {
      via: 'here',
      gloss: async (words, exact, aram) => words.map(x => { try { return KLI_API.gloss(x.w, x.r, exact, aram); } catch(e){ return null; } }),
      card: async (w, raw) => KLI_API.card(w, raw), suggest: async q => KLI_API.suggest(q, 12)
    };
  }
  function loadHidden(){
    return new Promise((res, rej) => {
      const fr = document.createElement('iframe'); fr.style.display = 'none'; fr.title = 'מנוע לשון הקודש';
      const pend = new Map(); let seq = 0, ok = false;
      const ask = (t, o) => new Promise((r, j) => { const id = ++seq; pend.set(id, { r, j }); fr.contentWindow.postMessage(Object.assign({ __mhKli: 1, id, t }, o), '*');
        setTimeout(() => { if (pend.delete(id)) j(new Error('המנוע לא ענה')); }, 25000); });
      const timer = setTimeout(() => { if (!ok){ fr.remove(); rej(new Error('גם המטען הנסתר לא עלה')); } }, 45000);
      window.addEventListener('message', ev => {
        const m = ev.data; if (!m || !m.__mhKliRe || ev.source !== fr.contentWindow) return;
        if (m.t === 'ready'){ ok = true; clearTimeout(timer); return res({ via: 'hidden', gloss: (words, exact, aram) => ask('gloss', { words, exact, aram }), card: (w, raw) => ask('card', { w, raw }), suggest: q => ask('suggest', { q }) }); }
        const p = pend.get(m.id); if (p){ pend.delete(m.id); m.err ? p.j(new Error(m.err)) : p.r(m.res); }
      });
      fr.src = 'shell/_kli-engine.html'; document.body.appendChild(fr);
    });
  }
  function ensure(){
    if (engine) return Promise.resolve(engine);
    if (!loading) loading = loadHere().catch(e => { lastError = String(e.message || e); console.warn('madaei-hatanach: לשון הקודש', e); return loadHidden(); })
      .then(e => { engine = e; document.dispatchEvent(new CustomEvent('mh-kli-ready')); return e; })
      .catch(e => { lastError += ' · ' + String(e.message || e); loading = null; throw new Error(lastError); });
    return loading;
  }

  // ״בתנ״ך 3 פעמים; ראשון…״ או ״ל׳ + בין״ הם ספירה וניתוח ולא פירוש — לא מציגים אותם כפירוש קצר
  const isInfo = d => /בתנ["״]ך \d+ פעמים/.test(String(d || ''));
  const plain = d => String(d || '').replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a);
  const clean = a => Array.isArray(a) ? a.map(g => !g || isInfo(g.d) ? null : Object.assign({}, g, { d: plain(g.d) })) : a;

  // ---------- תצוגה ----------
  const strip = s => String(s || '').replace(HEB_POINT_RE, '');
  // מילים בתוך פירוש — [[ערך]] הוא קישור; שאר הטקסט כמו שהוא
  const def = s => h(s).replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => '<a href="#" data-kli-w="' + a + '">' + (b || a) + '</a>');
  const link = w => '<span class="co-link" role="button" tabindex="0" data-kli-w="' + h(w) + '">' + h(w) + '</span>';
  const sec = (label, body) => body ? '<div class="field-label">' + label + '</div>' + body : '';
  const KIND = { lex: 'פירושים', enc: 'מן האנציקלופדיה', laaz: 'לעזי רש״י', acr: 'ראשי תיבות' };
  const senseHTML = s => '<div class="src-item kli-sense"><div class="kli-d">' + (s.nk ? '<b class="kli-nk">' + h(s.nk) + '</b> — ' : '') + def(s.d) + '</div>' + (s.src ? '<div class="src-note">מקור: ' + h(s.src) + '</div>' : '') + '</div>';
  // רשימה ארוכה — החמישה הראשונים גלויים, השאר בלחיצה
  const fold = (a, n) => a.length <= n ? a.map(senseHTML).join('') : a.slice(0, n).map(senseHTML).join('') + '<details class="kli-more"><summary>עוד ' + (a.length - n) + ' פירושים</summary>' + a.slice(n).map(senseHTML).join('') + '</details>';

  function cardHTML(c){
    if (!c) return '<p class="panel-hint">לא התקבלה מילה.</p>';
    const b = c.best && !isInfo(c.best.d) ? c.best : null, ns = s => String(s || '').trim();
    const sub = [c.lang ? (c.lang === 'ארמית' ? 'ארמית' : 'מילה לועזית (' + c.lang + ')') : '', c.root ? 'שורש ' + c.root.root + (c.root.sure ? '' : ' (משוער)') : '', c.root && c.root.binyan ? c.root.binyan : ''].filter(Boolean).join(' · ');
    let out = '<h2>🔤 ' + h(c.title) + '</h2><div class="entry-sub">לשון הקודש' + (sub ? ' · ' + h(sub) : '') + '</div>';
    if (b) out += '<div class="kli-best"><b>הפירוש הקצר:</b> ' + (b.pre ? '<small>(' + h(b.pre) + '׳ + ' + h(b.title) + ')</small> ' : '') + def(b.d) + '</div>';
    if (!c.found && !b) out += '<p>אין למילה הזאת פירוש במאגר.</p>';
    const rest = c.senses.filter(s => !isInfo(s.d)).filter(s => !b || ns(s.d) !== ns(b.d));
    const top = rest.filter(s => s.best), other = rest.filter(s => !s.best);
    out += sec('הפירוש המתאים להקשר', top.map(senseHTML).join(''));
    ['lex', 'enc', 'laaz', 'acr'].forEach(k => { const a = other.filter(s => s.kind === k); out += sec(b && k === 'lex' ? 'פירושים נוספים' : KIND[k], a.length ? fold(a, 5) : ''); });
    if (c.min && (!b || ns(c.min.d) !== ns(b.d))) out += sec('פירוש קצר נוסף', senseHTML({ d: c.min.d, src: c.min.src }));
    if ((c.construct || []).length) out += sec('אפשרות נוספת — צורת נסמך', c.construct.map(x => senseHTML({ d: x.lab + ' [[' + x.w + ']]: ' + x.d, src: 'הסמיכות נגזרה אוטומטית — לא אומת' })).join(''));
    if (c.tnk) out += sec('בתנ״ך', '<div class="src-item clickable" role="button" tabindex="0" data-kli-ref="' + h(c.tnk.ref) + '"><div class="src-source">' + h(c.tnk.ref) + ' <span class="open-hint">פתיחה בספרייה ↗</span></div><div class="src-note">' + (c.tnk.v ? h(c.tnk.v) + ' · ' : '') + h(c.tnk.count) + ' מופעים בצורה זו; זה הראשון</div></div>');
    if ((c.morph || []).length) out += sec('ניתוח הצורה', '<p>' + c.morph.map(h).join('<br>') + '</p>');
    const words = (l, a) => sec(l, a && a.length ? '<div class="co-list">' + a.map(link).join(' ') + '</div>' : '');
    out += words('ערך הבסיס', c.bases);
    if ((c.splits || []).length) out += sec('אפשר גם', '<div class="co-list">' + c.splits.map(x => h(x.p) + '׳ + ' + link(x.w)).join(' &nbsp; ') + '</div>');
    Object.keys(c.links || {}).forEach(k => { out += words(h(k === 'נרדף' ? 'מילים נרדפות' : k), c.links[k]); });
    out += words('מאותו שורש', c.same);
    out += words('כתיב מלא / חסר', (c.plene || []).map(x => x.w));
    if (!c.found) out += words('אולי התכוונתם', c.similar);
    out += '<div class="kli-acts"><button type="button" class="panel-btn secondary" data-kli-find="' + h(c.title) + '">🔎 חיפוש בספרייה</button>'
      + '<button type="button" class="panel-btn secondary" data-kli-full="' + h(c.title) + '">📖 לערך המלא בלשון הקודש</button>'
      + '<button type="button" class="panel-btn secondary" data-kli-eyes="' + h(c.title) + '">👁 זיהוי בעינים למקרא</button>'
      + '<button type="button" class="panel-btn secondary" data-kli-rep="' + h(c.title) + '">🚩 טעות בפירוש / הוספת פירוש</button></div>'
      + '<p class="mini-note">הפירושים מתוך ״לשון הקודש״. זיהוי השורש והבניין אוטומטי ועלול לטעות.</p>';
    return out;
  }
  const errHTML = e => '<h2>🔤 לשון הקודש</h2><p>המילון לא נטען. אפשר לנסות שוב, או לשלוח לנו את פרטי התקלה.</p><p class="mini-note">' + h(e && e.message || e) + '</p>'
    + '<div class="kli-acts"><button type="button" class="panel-btn" data-kli-retry>ניסיון נוסף</button><button type="button" class="panel-btn secondary" data-kli-rep="" data-err="' + h(e && e.message || e) + '">✉️ שליחת התקלה</button></div>';

  // הצגת מילה בתוך תיבה, עם חזרה למילה הקודמת. hist נשמר על התיבה עצמה
  async function into(box, word, raw, keep){
    const w = String(word || '').trim(); if (!w) return;
    const hist = box.__kliHist = keep ? (box.__kliHist || []) : [];
    if (keep !== 'back' && (!hist.length || hist[hist.length - 1].w !== w)) hist.push({ w, raw: raw || '' });
    const seq = box.__kliSeq = (box.__kliSeq || 0) + 1;
    box.classList.add('kli-card'); box.__kliNow = { w, raw };
    if (!engine) box.innerHTML = '<h2>🔤 ' + h(strip(w)) + '</h2><p class="panel-hint">טוען את לשון הקודש…</p>';
    let html;
    try { const en = await ensure(); html = cardHTML(await en.card(w, raw || '')); } catch(e){ html = errHTML(e); }
    if (seq !== box.__kliSeq) return;
    box.innerHTML = (hist.length > 1 ? '<p class="sr-parent"><a href="#" data-kli-back>→ חזרה ל״' + h(strip(hist[hist.length - 2].w)) + '״</a></p>' : '') + html;
    const sc = box.closest('#entryModal, #kliPage'); if (sc) sc.scrollTop = 0;
  }
  // כרטיס המילה — באותה חלונית של כרטיסי הערכים (בצד במצב הקריאה ובתוצאות, חלון בעמוד הבית)
  function openCard(word, raw){
    const inner = document.getElementById('entryModalInner'), ov = document.getElementById('entryOverlay'); if (!inner || !ov) return;
    if (window.MHSidePanel) MHSidePanel.prepare();
    ov.classList.add('open'); into(inner, word, raw);
  }
  function openRef(ref){
    const m = String(ref).match(/^(.+?) ([א-ת]{1,3}) ([א-ת]{1,3})$/);
    if (m && typeof openInReader === 'function') openInReader(m[1], 'פרק ' + m[2] + ' פסוק ' + m[3]);
  }
  document.addEventListener('click', ev => {
    const t = ev.target.closest && ev.target.closest('[data-kli-w],[data-kli-back],[data-kli-ref],[data-kli-find],[data-kli-eyes],[data-kli-rep],[data-kli-retry],[data-kli-card],[data-kli-full]'); if (!t) return;
    ev.preventDefault();
    const box = t.closest('.kli-card'), d = t.dataset;
    if ('kliCard' in d) return openCard(d.kliCard, d.raw || '');
    if ('kliW' in d) return box ? into(box, d.kliW, '', true) : openCard(d.kliW);
    if ('kliFull' in d) return openPage(d.kliFull, '', '', true);
    if ('kliBack' in d){ const hs = box.__kliHist || []; hs.pop(); const p = hs[hs.length - 1]; if (p) into(box, p.w, p.raw, 'back'); return; }
    if ('kliRetry' in d){ const n = box.__kliNow; if (n) into(box, n.w, n.raw); return; }
    if ('kliRef' in d) return openRef(d.kliRef);
    if ('kliFind' in d){ if (window.Otzaria && Otzaria.call) Otzaria.call('reader.openSearchTab', { query: d.kliFind, autoSearch: true }).catch(() => {}); return; }
    if ('kliEyes' in d){ identifyWithLiveContext(d.kliEyes, { includePossible: true }).then(m => { if (box && box.id === 'entryModalInner') document.getElementById('entryOverlay').classList.remove('open'); if (window.StudyReader && StudyReader.isOpen()) StudyReader.hide(); closePage(); showResults(m, d.kliEyes); }); return; }
    if ('kliRep' in d) openReportPanel({ kind: d.err ? 'באג בקוד' : 'טעות בתוכן', title: d.err ? 'לשון הקודש לא נטען' : 'לשון הקודש: ״' + d.kliRep + '״', details: d.err ? 'פרטי התקלה: ' + d.err + '\n' : 'מה הטעות, או הפירוש שכדאי להוסיף (ואם אפשר — המקור):\n' });
  });
  document.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('[data-kli-w],[data-kli-ref]')){ ev.preventDefault(); ev.target.click(); } });

  // ---------- עמוד ״לשון הקודש״ ----------
  const page = document.createElement('div'); page.id = 'kliView';
  page.innerHTML = '<div id="kliBar"><button type="button" id="kliBackBtn">→ חזרה</button><img src="icon/cats/leshon.png" alt=""><b>לשון הקודש</b>'
    + '<div id="kliSearch" hidden><input type="search" id="kliQ" autocomplete="off" spellcheck="false" placeholder="מילה, ראשי תיבות או צירוף — פירוש, שורש וניתוח…"><div id="kliDrop" class="hs-drop"></div></div>'
    + '<button type="button" class="sr-b" id="kliMsg" title="פנייה למפתח">✉️ הודעה</button></div>'
    + '<div id="kliPage"><div id="kliFull" hidden></div><div id="kliOut" class="result-row-detail"></div></div>';
  document.body.appendChild(page);
  const full = page.querySelector('#kliFull'), search = page.querySelector('#kliSearch'), q = page.querySelector('#kliQ'), drop = page.querySelector('#kliDrop'), out = page.querySelector('#kliOut');
  const intro = () => { out.classList.remove('kli-card'); out.__kliHist = []; out.innerHTML = '<div class="kli-intro"><h2>פירוש המילים</h2><p>כתבו מילה למעלה — כפי שהיא בספר, גם עם אותיות השימוש — ויוצגו כאן הפירוש, השורש, הניתוח והמילים הקרובות.</p><p class="co-list">' + ['אולם', 'אפוד', 'ויזד', 'טרקלין', 'רש״י'].map(w => '<span class="co-link" role="button" tabindex="0" data-kli-try="' + h(w) + '">' + h(w) + '</span>').join(' ') + '</p><p class="mini-note" id="kliState"></p></div>'; };
  // tab — לשונית לפתיחה (word/read/root/nth/syn/loaz/fav/rules/books/set/about); בלי word ובלי tab — חוזרים למקום שבו עצרו
  // הגדרות ← ״עמוד לשון הקודש״: eyes / orig — הממשק המלא בשני העיצובים; cards — עמוד כרטיסי המילים שהיה עד 7.20
  const view = () => (typeof uiPrefs !== 'undefined' && uiPrefs.kliView) || 'eyes';
  function applyLook(){
    const el = KLI_ENGINE.doc.documentElement, orig = view() === 'orig';
    if (orig && !document.getElementById('kliOrigCss')){ const l = document.createElement('link'); l.id = 'kliOrigCss'; l.rel = 'stylesheet'; l.href = 'kli/orig.css'; document.head.appendChild(l); }
    el.classList.toggle('kli-orig', orig);
    const c = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || []).map(Number);
    el.classList.toggle('kli-dark', orig && c.length > 2 && c[3] !== 0 && (c[0] + c[1] + c[2]) / 3 < 110);
  }
  async function openPage(word, raw, tab, forceFull){
    if (window.StudyReader && StudyReader.isOpen()) StudyReader.hide();
    const ov = document.getElementById('entryOverlay'); if (ov) ov.classList.remove('open');
    page.classList.add('open');
    if (full.hidden){ out.classList.remove('kli-card'); out.innerHTML = '<div class="kli-intro"><p class="mini-note">טוען את לשון הקודש…</p></div>'; }
    let en; try { en = await ensure(); if (en.via === 'here' && (forceFull || view() !== 'cards')) await ensurePage(); } catch(e){ out.hidden = false; full.hidden = true; out.innerHTML = errHTML(e); return; }
    if (en.via === 'here' && (forceFull || view() !== 'cards')){
      applyLook(); search.hidden = true; out.hidden = true; full.hidden = false;
      if (word) KLI_API.go(word, raw || ''); else if (tab) KLI_API.page(tab);
      if (!word && !tab) KLI_ENGINE.doc.querySelector('#q').focus();
      return;
    }
    search.hidden = false; full.hidden = true; out.hidden = false;   // לפי ההגדרה, או כשעובד רק המטען הנסתר
    if (word){ q.value = strip(word); into(out, word, raw || ''); } else intro();
    q.focus();
  }
  function closePage(){ page.classList.remove('open'); drop.classList.remove('open'); }
  const go = w => { drop.classList.remove('open'); q.value = strip(w); into(out, w, ''); };
  page.querySelector('#kliBackBtn').addEventListener('click', closePage);
  page.querySelector('#kliMsg').addEventListener('click', () => openReportPanel({ autoTitle: 'לשון הקודש — ' }));
  out.addEventListener('click', ev => { const t = ev.target.closest('[data-kli-try]'); if (t) go(t.dataset.kliTry); });
  let tm = null, qs = 0;
  q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(async () => {
    const v = q.value.trim(), s = ++qs; if (v.length < 2){ drop.classList.remove('open'); return; }
    let a = []; try { a = await (await ensure()).suggest(v); } catch(e){}
    if (s !== qs) return;
    drop.innerHTML = a.map(w => '<div class="hs-row" data-w="' + h(w) + '"><span class="hs-name">' + h(w) + '</span></div>').join(''); drop.classList.toggle('open', !!a.length);
  }, 140); });
  q.addEventListener('keydown', ev => { if (ev.key === 'Enter' && q.value.trim()){ qs++; clearTimeout(tm); go(q.value.trim()); } else if (ev.key === 'Escape') drop.classList.remove('open'); });
  drop.addEventListener('click', ev => { const r = ev.target.closest('.hs-row'); if (r) go(r.dataset.w); });

  // ---------- פירוש קצר בעמוד הבית ובתוצאות הזיהוי ----------
  // עד ארבע מילים — פירוש לכל אחת, בראש תוצאות הזיהוי; פסוק שלם — רק הזיהויים (המילים נפתחות במצב הקריאה)
  async function glossStrip(selected){
    const host = document.getElementById('resultsList'); if (!host || !host.parentNode) return;
    let el = document.getElementById('kliStrip');
    if (!el){ el = document.createElement('div'); el.id = 'kliStrip'; host.parentNode.insertBefore(el, host); }
    const raw = (String(selected || '').match(new RegExp('[א-ת]' + HEB_POINT_SRC + '*(?:["״׳\']?[א-ת]' + HEB_POINT_SRC + '*)*', 'g')) || []);
    const seq = el.__s = (el.__s || 0) + 1; el.innerHTML = ''; el.hidden = !raw.length || raw.length > 4; if (el.hidden) return;
    el.innerHTML = '<span class="mini-note">🔤 לשון הקודש — מחפש פירוש…</span>';
    let r; try { r = await MHKli.gloss(raw.map(w => ({ w: strip(w), r: w })), false, false); } catch(e){ if (seq === el.__s) el.innerHTML = '<span class="mini-note">🔤 לשון הקודש לא נטען: ' + h(e.message || e) + '</span>'; return; }
    if (seq !== el.__s) return;
    const rows = raw.map((w, i) => r[i] ? '<div class="kli-row"><b>' + h(w) + '</b><span>' + def(r[i].d) + '</span><button type="button" class="panel-btn secondary" data-kli-card="' + h(strip(w)) + '" data-raw="' + h(selected) + '">לפירוש המלא</button></div>' : '').join('');
    el.innerHTML = rows ? '<div class="field-label">🔤 פירוש המילה — לשון הקודש</div>' + rows : ''; el.hidden = !rows;
  }
  if (typeof showResults === 'function'){ const o = showResults; window.showResults = showResults = function(m, text){ const r = o.apply(this, arguments); try { glossStrip(text); } catch(e){} return r; }; }

  window.MHKli = { ensure, openCard, openPage, closePage, glossStrip, into, get ready(){ return !!engine; }, get via(){ return engine && engine.via; },
    gloss: (words, exact, aram) => ensure().then(e => e.gloss(words, exact, aram)).then(clean) };
  window.MHKliPage = openPage; window.openLeshonHakodesh = () => openPage('');
  const kc = document.getElementById('kliCard'); if (kc) kc.addEventListener('click', () => openPage(''));
})();
