// 7.16.0 (#1123) — אוצר הלשון כחלק מעינים למקרא עצמו: בלי מסגרת ובלי ניווט לעמוד אחר (שניהם נכשלו באוצריא).
// הנתונים והמנוע של KLI-MULON (kli/, מחולצים בזמן האריזה — tools/fetch-kli.sh) נטענים כסקריפטים רגילים לתוך
// המסמך הזה, רק כשצריך אותם; המנוע (KLI_ENGINE) רץ על מסמך מנותק ולא נוגע בעמוד. התצוגה כולה כאן, בעיצוב של עינים:
//   כרטיס מילה (בחלונית הכרטיס הרגילה) · פירוש קצר במצב הקריאה · פירוש בעמוד הבית ובתוצאות הזיהוי · עמוד ״אוצר הלשון״.
// 7.21.0 (#1135): עמוד ״אוצר הלשון״ הוא הממשק המלא של התוסף — אותו קוד (js/app.js ואחיו), ב-Shadow DOM בתוך #kliPage
//   (js/host.js של KLI-MULON), עם הצבעים והגופנים של עינים (kli/eyes.css — tools/kli-css.js, ומעליו shell/kli-eyes.css).
// גיבוי: אם הדפדפן מסרב לסקריפט שנוסף בזמן ריצה — אותו מנוע נטען במטען נסתר (shell/_kli-engine.html), בדיוק
// בדרך שבה נטענים נתוני המדריכים (loadGuideData), והתשובות חוזרות בהודעה. התצוגה זהה בשני המקרים.
(function(){
  'use strict';
  const FILES = ['data/dict', 'data/common', 'data/wikt', 'data/forms', 'data/hspell', 'data/hspell-1', 'data/hspell-2', 'data/hspell-3', 'data/hspell-4', 'data/hspell-5', 'data/hspell-6',
    'data/milog', 'data/academy', 'data/loaz', 'data/loazdef', 'data/wikdef', 'data/mindef', 'data/laaz', 'js/icons', 'js/core', 'js/nakdan', 'js/mine', 'js/app', 'js/host', 'js/version', 'data/mh-index', 'data/grammar', 'data/hamichlol-titles', 'js/sd-links'];
  // רק לעמוד המלא — נטענים בפתיחה הראשונה שלו
  const PAGE_FILES = ['data/seder-hadorot', 'data/nirdafim',
    'data/changelog', 'data/roadmap', 'js/reader', 'js/ideas-a', 'js/ideas-b', 'js/audio'];
  const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let loading = null, engine = null, lastError = '';
  // 7.29.0 — איזה מילון נטען: אוצר הלשון (kli/), קונקורדנציה (kli-conc/), או קובץ אישי של התוסף לשון
  const MINE_KEY = 'madaei_hatanach_kli_file', IDS = /^(?:hadabadra-(?:leshon-nekia|leshon-ivrit|otzar-halashon|concordance)|milon-klei-kodesh)$/;
  let book = 'otzar', urls = null;
  const src = f => (urls && urls[f]) || (book === 'conc' ? 'kli-conc/' : 'kli/') + f + '.js';
  async function unzip(buf){   // קורא רק js/ ו-data/ ו-manifest.json מתוך קובץ otzplugin (zip)
    const d = new DataView(buf), u = new Uint8Array(buf), out = {}; let e = buf.byteLength - 22;
    while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('הקובץ אינו קובץ של תוסף');
    let p = d.getUint32(e + 16, true);
    for (let i = d.getUint16(e + 10, true); i > 0; i--){
      const m = d.getUint16(p + 10, true), size = d.getUint32(p + 20, true), nl = d.getUint16(p + 28, true), at = d.getUint32(p + 42, true), name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
      if (!/^(?:manifest\.json|(?:js|data)\/[a-z0-9-]+\.js)$/.test(name)) continue;
      const s = at + 30 + d.getUint16(at + 26, true) + d.getUint16(at + 28, true), raw = new Blob([u.subarray(s, s + size)]);
      out[name] = m === 0 ? raw : await new Response(raw.stream().pipeThrough(new DecompressionStream('deflate-raw'))).blob();
    }
    return out;
  }
  async function readMine(url){
    const z = await unzip(await (await fetch(url)).arrayBuffer()); if (!z['manifest.json']) throw new Error('הקובץ אינו קובץ של תוסף');
    const m = JSON.parse(await z['manifest.json'].text()); if (!IDS.test(m.id || '')) throw new Error('זה אינו קובץ של התוסף לשון');
    if (!z['js/app.js'] || !z['js/host.js'] || !z['data/dict.js']) throw new Error('בקובץ חסרים נתונים. כדאי להוריד גרסה עדכנית שלו');
    return { m, z };
  }
  async function chooseBook(){
    book = 'otzar'; urls = null; const want = (typeof uiPrefs !== 'undefined' && uiPrefs.kliBook) || 'otzar';
    if (want === 'conc') book = 'conc';
    if (want !== 'mine') return;
    const f = await storageGetJson(MINE_KEY).catch(() => null), r = f && f.token ? await Otzaria.call('fs.resolveFileUrl', { token: f.token }).catch(() => null) : null, u = r && (r.data || r).url;
    if (!u) throw new Error('הקובץ האישי לא נמצא. בוחרים אותו שוב בהגדרות');
    const { m, z } = await readMine(u); urls = {};
    Object.keys(z).forEach(n => { if (n !== 'manifest.json') urls[n.slice(0, -3)] = URL.createObjectURL(new Blob([z[n]], { type: 'text/javascript' })); });
    urls['js/version'] = URL.createObjectURL(new Blob(['window.KK_VERSION=' + JSON.stringify(String(m.version || '')) + ';'], { type: 'text/javascript' })); book = 'mine';
  }
  async function pickMine(){
    const r = await Otzaria.call('fs.pickUserFile', { title: 'בחירת קובץ אישי של התוסף לשון', extensions: ['otzplugin'] }), d = r && (r.data || r); if (!r || r.success === false) throw new Error('אוצריא לא אפשרה לבחור קובץ'); if (d.cancelled) return null;
    const { m } = await readMine(d.url); await storageSetJson(MINE_KEY, { token: d.token, name: m.name + ' ' + m.version }); return m.name + ' ' + m.version;
  }

  function loadScript(src){
    return new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = src; s.async = false;
      s.onload = () => res(); s.onerror = () => rej(new Error('לא נטען: ' + src));
      document.head.appendChild(s);
    });
  }
  // הקריאות של אוצר הלשון לאוצריא יוצאות בשם עינים. פתיחת ״עינים למקרא״ — כאן במקום, בלי לפתוח תוסף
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
      await Promise.all(PAGE_FILES.map(f => loadScript(src(f))));
      KLI_API.start();
    })().catch(e => { pageLoad = null; throw e; });
    return pageLoad;
  }
  const until = (test, ms, what) => new Promise((res, rej) => { const t0 = Date.now(); (function f(){ if (test()) return res(); if (Date.now() - t0 > ms) return rej(new Error(what)); setTimeout(f, 60); })(); });
  async function loadHere(){
    await chooseBook(); await loadScript(src('js/host'));
    if (!window.KLI_ENGINE) window.KLI_ENGINE = KLIHost.create(document.getElementById('kliFull'), { css: ['kli/eyes.css', 'shell/kli-eyes.css'].concat(book === 'conc' ? ['shell/kli-conc.css'] : []), call: hostCall, scroller: document.getElementById('kliPage') });
    const first = ['js/version', 'data/mh-index', 'data/grammar', 'data/hamichlol-titles', 'js/sd-links'], order = FILES.filter(f => f !== 'js/host' && !first.includes(f));
    const mine = window.HAMICHLOL_TITLES;   // לעינים יש אינדקס כותרות משלו באותו שם — כל תוסף ממשיך עם שלו
    await Promise.all(first.concat(order).map(f => loadScript(src(f))));
    if (window.HAMICHLOL_TITLES !== mine){ KLI_ENGINE.titles = window.HAMICHLOL_TITLES; window.HAMICHLOL_TITLES = mine; }
    await until(() => window.KLI_API && KLI_API.card && KLI_API.ready(), 20000, 'המנוע נטען אבל לא עלה');
    return {
      via: 'here',
      gloss: async (words, exact, aram) => words.map(x => { try { return KLI_API.gloss(x.w, x.r, exact, aram); } catch(e){ return null; } }),
      card: async (w, raw) => KLI_API.card(w, raw), choices: async (w, raw, aram) => KLI_API.choices ? KLI_API.choices(w, raw, aram) : [], suggest: async q => KLI_API.suggest(q, 12)
    };
  }
  function loadHidden(){
    return new Promise((res, rej) => {
      const fr = document.createElement('iframe'); fr.style.display = 'none'; fr.title = 'מנוע אוצר הלשון';
      const pend = new Map(); let seq = 0, ok = false;
      const ask = (t, o) => new Promise((r, j) => { const id = ++seq; pend.set(id, { r, j }); fr.contentWindow.postMessage(Object.assign({ __mhKli: 1, id, t }, o), '*');
        setTimeout(() => { if (pend.delete(id)) j(new Error('המנוע לא ענה')); }, 25000); });
      const timer = setTimeout(() => { if (!ok){ fr.remove(); rej(new Error('גם המטען הנסתר לא עלה')); } }, 45000);
      window.addEventListener('message', ev => {
        const m = ev.data; if (!m || !m.__mhKliRe || ev.source !== fr.contentWindow) return;
        if (m.t === 'ready'){ ok = true; clearTimeout(timer); return res({ via: 'hidden', gloss: (words, exact, aram) => ask('gloss', { words, exact, aram }), card: (w, raw) => ask('card', { w, raw }), choices: (w, raw, aram) => ask('choices', { w, raw, aram }), suggest: q => ask('suggest', { q }) }); }
        const p = pend.get(m.id); if (p){ pend.delete(m.id); m.err ? p.j(new Error(m.err)) : p.r(m.res); }
      });
      fr.src = 'shell/_kli-engine.html'; document.body.appendChild(fr);
    });
  }
  const PAUSED_TXT = 'מושהה לבדיקה';
  const pausedHTML = '<h2>אוצר הלשון</h2><p><b>' + PAUSED_TXT + '</b></p><p class="mini-note">המילון ייפתח שוב כשתסתיים הבדיקה. שאר עינים למקרא עובד כרגיל.</p>';
  function ensure(){
    if (window.MHKliPaused) return Promise.reject(new Error(PAUSED_TXT));
    if (engine) return Promise.resolve(engine);
    if (!loading) loading = loadHere().catch(e => { lastError = String(e.message || e); console.warn('madaei-hatanach: אוצר הלשון', e); if (((typeof uiPrefs !== 'undefined' && uiPrefs.kliBook) || 'otzar') !== 'otzar') throw e; return loadHidden(); })
      .then(e => { engine = e; document.dispatchEvent(new CustomEvent('mh-kli-ready')); return e; })
      .catch(e => { lastError += ' · ' + String(e.message || e); loading = null; throw new Error(lastError); });
    return loading;
  }

  // ״בתנ״ך 3 פעמים; ראשון…״ או ״ל׳ + בין״ הם ספירה וניתוח ולא פירוש — לא מציגים אותם כפירוש קצר
  const isInfo = d => /בתנ["״]ך \d+ פעמים/.test(String(d || ''));
  const plain = d => String(d || '').replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a);
  const clean = a => Array.isArray(a) ? a.map(g => !g || isInfo(g.d) ? null : Object.assign({}, g, { d: plain(g.d) }, g.more ? { more: g.more.filter(x => !isInfo(x)).map(plain) } : {})) : a;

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
    let out = '<h2>' + h(c.title) + '</h2><div class="entry-sub">אוצר הלשון' + (sub ? ' · ' + h(sub) : '') + '</div>'
      + '<p class="kli-full"><button type="button" class="panel-btn secondary" data-kli-full="' + h(c.title) + '">לערך המלא באוצר הלשון</button></p>';
    if (b) out += '<div class="kli-best"><b>הפירוש הקצר:</b> ' + (b.pre ? '<small>(' + h(b.pre) + '׳ + ' + h(b.title) + ')</small> ' : '') + def(b.d) + '</div>';
    const rest = c.senses.filter(s => !isInfo(s.d)).filter(s => !b || ns(s.d) !== ns(b.d));
    if (!b && !rest.length && !c.min) out += '<p><b>אין פירוש למילה הזאת.</b> <button type="button" class="panel-btn" data-kli-rep="' + h(c.title) + '">➕ להוספת פירוש</button></p>';   // 7.24.1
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
      + '<button type="button" class="panel-btn secondary" data-kli-eyes="' + h(c.title) + '">👁 זיהוי בעינים למקרא</button>'
      + '<button type="button" class="panel-btn secondary" data-kli-rep="' + h(c.title) + '">🚩 טעות בפירוש / הוספת פירוש</button></div>'
      + '<p class="mini-note">הפירושים מתוך ״אוצר הלשון״. זיהוי השורש והבניין אוטומטי ועלול לטעות.</p>';
    return out;
  }
  const errHTML = e => '<h2>אוצר הלשון</h2><p>המילון לא נטען. אפשר לנסות שוב, או לשלוח לנו את פרטי התקלה.</p><p class="mini-note">' + h(e && e.message || e) + '</p>'
    + '<div class="kli-acts"><button type="button" class="panel-btn" data-kli-retry>ניסיון נוסף</button><button type="button" class="panel-btn secondary" data-kli-rep="" data-err="' + h(e && e.message || e) + '">✉️ שליחת התקלה</button></div>';

  // הצגת מילה בתוך תיבה, עם חזרה למילה הקודמת. hist נשמר על התיבה עצמה
  // best — הפירוש שהקורא בחר למקום הזה (7.26.0): מוצג בראש הכרטיס במקום ברירת המחדל
  async function into(box, word, raw, keep, best){
    const w = String(word || '').trim(); if (!w) return;
    const hist = box.__kliHist = keep ? (box.__kliHist || []) : [];
    if (keep !== 'back' && (!hist.length || hist[hist.length - 1].w !== w)) hist.push({ w, raw: raw || '', best });
    const seq = box.__kliSeq = (box.__kliSeq || 0) + 1;
    box.classList.add('kli-card'); box.__kliNow = { w, raw };
    if (!engine) box.innerHTML = '<h2>' + h(strip(w)) + '</h2><p class="panel-hint">טוען את אוצר הלשון…</p>';
    let html;
    try { const en = await ensure(); const c = await en.card(w, raw || ''); if (c && best){ c.best = best; (c.senses || []).forEach(s => { s.best = false; }); } html = cardHTML(c); } catch(e){ html = errHTML(e); }
    if (seq !== box.__kliSeq) return;
    box.innerHTML = (hist.length > 1 ? '<p class="sr-parent"><a href="#" data-kli-back>→ חזרה ל״' + h(strip(hist[hist.length - 2].w)) + '״</a></p>' : '') + html;
    const sc = box.closest('#entryModal') || (box === out && document.getElementById('kliPage')); if (sc) sc.scrollTop = 0;
  }
  // כרטיס המילה — באותה חלונית של כרטיסי הערכים (בצד במצב הקריאה ובתוצאות, חלון בעמוד הבית)
  function openCard(word, raw, best){
    const inner = document.getElementById('entryModalInner'), ov = document.getElementById('entryOverlay'); if (!inner || !ov) return;
    if (window.MHSidePanel) MHSidePanel.prepare();
    ov.classList.add('open');
    if (window.MHKliPaused){ inner.classList.remove('kli-card'); inner.innerHTML = pausedHTML; return Promise.resolve(); }
    return into(inner, word, raw, false, best);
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
    if ('kliBack' in d){ const hs = box.__kliHist || []; hs.pop(); const p = hs[hs.length - 1]; if (p) into(box, p.w, p.raw, 'back', p.best); return; }
    if ('kliRetry' in d){ const n = box.__kliNow; if (n) into(box, n.w, n.raw); return; }
    if ('kliRef' in d) return openRef(d.kliRef);
    if ('kliFind' in d){ if (window.Otzaria && Otzaria.call) Otzaria.call('reader.openSearchTab', { query: d.kliFind, autoSearch: true }).catch(() => {}); return; }
    if ('kliEyes' in d){ identifyWithLiveContext(d.kliEyes, { includePossible: true }).then(m => { if (box && box.id === 'entryModalInner') document.getElementById('entryOverlay').classList.remove('open'); if (window.StudyReader && StudyReader.isOpen()) StudyReader.hide(); closePage(); showResults(m, d.kliEyes); }); return; }
    if ('kliRep' in d) openReportPanel({ kind: d.err ? 'באג בקוד' : 'טעות בתוכן', title: d.err ? 'אוצר הלשון לא נטען' : 'אוצר הלשון: ״' + d.kliRep + '״', details: d.err ? 'פרטי התקלה: ' + d.err + '\n' : 'מה הטעות, או הפירוש שכדאי להוסיף (ואם אפשר — המקור):\n' });
  });
  document.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('[data-kli-w],[data-kli-ref]')){ ev.preventDefault(); ev.target.click(); } });

  // ---------- עמוד ״אוצר הלשון״ (7.23.0, #1149) ----------
  // הסרגל, הלשוניות, החיפוש, ההגדרות והאודות — של עינים; מאוצר הלשון נשאב רק התוכן.
  // ״מבט כולל״ (board) — עמודות מקבילות: מילים, לועזיות, נרדפות וכללי הדקדוק, מצוירות כאן מנתונים (KLI_API.board).
  const TABS = [['board', 'מבט כולל'], ['word', 'מילים'], ['root', 'שורשים'], ['syn', 'נרדפות'], ['loaz', 'לועזיות'], ['rules', 'כללי הדקדוק'], ['nth', 'כלים'], ['fav', 'מועדפים והיסטוריה']];
  const TAB_OF = { all: 'word', hist: 'fav', audio: 'rules', terms: 'rules', taam: 'rules', pr: 'nth' /* 7.24.0 (#1171): התרגול — תת־לשונית בתוך ״כלים״ */ };
  const PH = { board: 'חיפוש בכל העמודות: מילה, שורש או נושא בדקדוק…', root: 'שורש…', syn: 'מילה — והנרדפות שלה…', loaz: 'מילה לועזית…', nth: 'משפט או פסוק לניתוח…' };
  const LETTERS = [...'אבגדהוזחטיכלמנסעפצקרשת'];
  const page = document.createElement('div'); page.id = 'kliView';
  page.innerHTML = '<div id="kliBar"><span id="kliTitle">אוצר הלשון</span>'
    + '<div id="kliSearch"><input type="search" id="kliQ" autocomplete="off" spellcheck="false" aria-label="חיפוש באוצר הלשון"><button type="button" id="kliIn" aria-pressed="false" title="חיפוש גם בתוך הפירושים">גם בפירושים</button><div id="kliDrop" class="hs-drop"></div></div>'
    + '<nav id="kliTabs" aria-label="אוצר הלשון">' + TABS.map(t => '<button type="button" data-kt="' + t[0] + '">' + t[1] + '</button>').join('') + '</nav>'
    + '<button type="button" class="tool-btn" id="kliSet" title="הגדרות אוצר הלשון" aria-label="הגדרות אוצר הלשון">⚙️</button>'
    + '<button type="button" class="tool-btn" id="kliMsg" title="פנייה למפתח" aria-label="פנייה למפתח">✉️</button></div>'
    + '<div id="kliPage"><div id="kliFull" hidden></div><div id="kliBoard" hidden></div><div id="kliOut" class="result-row-detail"></div></div>';
  document.body.appendChild(page);
  const $k = s => page.querySelector(s), full = $k('#kliFull'), q = $k('#kliQ'), drop = $k('#kliDrop'), out = $k('#kliOut'), brd = $k('#kliBoard'), tabsEl = $k('#kliTabs'), inBtn = $k('#kliIn');
  const intro = () => { out.classList.remove('kli-card'); out.__kliHist = []; out.innerHTML = '<div class="kli-intro"><h2>פירוש המילים</h2><p>כתבו מילה למעלה — כפי שהיא בספר, גם עם אותיות השימוש — ויוצגו כאן הפירוש, השורש, הניתוח והמילים הקרובות.</p><p class="co-list">' + ['אולם', 'אפוד', 'ויזד', 'טרקלין', 'רש״י'].map(w => '<span class="co-link" role="button" tabindex="0" data-kli-try="' + h(w) + '">' + h(w) + '</span>').join(' ') + '</p></div>'; };
  // הגדרות ← ״עמוד אוצר הלשון״: eyes / orig — שני העיצובים; cards — עמוד כרטיסי המילים שהיה עד 7.20
  const view = () => (typeof uiPrefs !== 'undefined' && uiPrefs.kliView) || 'eyes';
  function applyLook(){
    const el = KLI_ENGINE.doc.documentElement, orig = view() === 'orig';
    if (orig && !document.getElementById('kliOrigCss')){ const l = document.createElement('link'); l.id = 'kliOrigCss'; l.rel = 'stylesheet'; l.href = 'kli/orig.css'; document.head.appendChild(l); }
    el.classList.toggle('kli-orig', orig);
    const c = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || []).map(Number);
    el.classList.toggle('kli-dark', orig && c.length > 2 && c[3] !== 0 && (c[0] + c[1] + c[2]) / 3 < 110);
  }
  let tab = '', word = '', letter = 'א', max = 150, seqP = 0;
  const innerQ = () => KLI_ENGINE.doc.querySelector('#q');
  const mode = () => !engine || engine.via !== 'here' || view() === 'cards' ? 'cards' : 'full';
  const navSave = () => { if (typeof window.navRecord === 'function') window.navRecord(); };
  function show(what){ full.hidden = what !== 'full'; brd.hidden = what !== 'board'; out.hidden = what !== 'cards'; tabsEl.hidden = what === 'cards' && !!engine; inBtn.hidden = what !== 'full' || tab !== 'word'; }
  function mark(t){
    tab = t; tabsEl.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b.dataset.kt === t); if (b.dataset.kt === t) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    q.placeholder = PH[t] || 'מילה, ראשי תיבות או שורש…'; inBtn.hidden = full.hidden || t !== 'word';
  }
  // המנוע מודיע על כל מעבר פנימי (מילה שנפתחה, לשונית) — הסרגל וההיסטוריה של עינים מתעדכנים
  function onNav(s){
    if (full.hidden || !page.classList.contains('open')) return;
    const iq = innerQ(); if (iq && document.activeElement !== q) q.value = iq.value;
    word = s.w || ''; mark(TAB_OF[s.m] || s.m); navSave();
  }
  function board(){
    const v = strip(q.value).trim(), b = KLI_API.board(v, letter, max), P = document.getElementById('kliPage');
    const more = c => c.n > c.a.length ? '<button type="button" class="kb-more" data-kb-more>עוד ' + (c.n - c.a.length).toLocaleString('he') + '</button>' : '';
    const col = (id, title, c, row, empty) => '<section class="kb-col"><header><button type="button" data-kt="' + id + '" title="לעמוד המלא">' + title + '</button><small>' + c.n.toLocaleString('he') + '</small></header><div class="kb-list">' + (c.a.length ? c.a.map(row).join('') + more(c) : '<p class="kb-none">' + empty + '</p>') + '</div></section>';
    const item = (w, sub, d) => '<button type="button" class="kb-row" data-kli-w="' + h(w) + '"><b>' + h(w) + '</b>' + (sub ? ' <i>' + h(sub) + '</i>' : '') + (d ? '<span>' + h(d) + '</span>' : '') + '</button>';
    brd.innerHTML = '<div class="kb-letters" role="group" aria-label="אות">' + LETTERS.map(l => '<button type="button" data-kb-l="' + l + '" class="' + (!v && l === letter ? 'on' : '') + '">' + l + '</button>').join('') + '</div><div class="kb-cols">'
      + col('word', 'מילים', b.words, x => item(x.w, '', x.d), 'אין מילה כזאת. נסו צורה אחרת.')
      + col('syn', 'נרדפות', b.syn, x => '<div class="kb-row kb-syn"><b data-kli-w="' + h(x.w) + '" role="button" tabindex="0">' + h(x.w) + '</b><span>' + x.a.map(w => link(w)).join(' ') + '</span></div>', 'אין נרדפות למילה כזאת.')
      + col('loaz', 'לועזיות', b.loaz, x => item(x.w, x.lang, x.d), 'אין מילה לועזית שמתחילה כך.')
      + col('rules', 'כללי הדקדוק', b.rules, x => '<button type="button" class="kb-row" data-kb-rule="' + h(x.full) + '"><b>' + h(x.t) + '</b>' + (x.d ? '<span>' + h(x.d) + '</span>' : '') + '</button>', 'אין כלל שמזכיר את המילה.') + '</div>';
    P.scrollTop = 0;
  }
  // t — לשונית; w — מילה. בלי שניהם: מבט כולל
  async function openPage(w, raw, t, forceFull){
    if (window.MHKliPaused) return openCard('');
    if (window.StudyReader && StudyReader.isOpen()) StudyReader.hide();
    const ov = document.getElementById('entryOverlay'); if (ov) ov.classList.remove('open');
    page.classList.add('open'); drop.classList.remove('open');
    const seq = ++seqP; word = w || ''; mark(w ? 'word' : t || 'board');
    if (!engine){ show('cards'); out.classList.remove('kli-card'); out.innerHTML = '<div class="kli-intro"><p class="mini-note">טוען את אוצר הלשון…</p></div>'; }
    try { const en = await ensure(); if (en.via === 'here' && (forceFull || mode() === 'full')) await ensurePage(); } catch(e){ show('cards'); out.innerHTML = errHTML(e); return; }
    if (seq !== seqP) return;
    if (engine.via === 'here' && (forceFull || mode() === 'full')){
      KLI_ENGINE.onNav = onNav; applyLook();
      if (tab === 'board'){ show('board'); mark('board'); board(); }
      else { show('full'); mark(tab); if (w) KLI_API.go(w, raw || ''); else { innerQ().value = q.value; KLI_API.page(tab); } }
      navSave(); if (!w && matchMedia('(hover:hover)').matches) q.focus({ preventScroll: true });
      return;
    }
    show('cards');   // לפי ההגדרה, או כשעובד רק המטען הנסתר
    if (w){ q.value = strip(w); into(out, w, raw || ''); } else intro();
    navSave(); q.focus();
  }
  function closePage(){ page.classList.remove('open'); drop.classList.remove('open'); if (document.body.classList.contains('entry-side')) document.getElementById('entryOverlay').classList.remove('open'); }
  const go = w => { drop.classList.remove('open'); q.value = strip(w); into(out, w, ''); };
  page.addEventListener('click', ev => {
    const t = ev.target.closest('[data-kt],[data-kb-l],[data-kb-more],[data-kb-rule],[data-kli-try]'); if (!t) return; const d = t.dataset;
    if ('kt' in d)openPage('', '', d.kt);
    else if ('kbL' in d){ letter = d.kbL; q.value = ''; max = 150; board(); }
    else if ('kbMore' in d){ const tops = [...brd.querySelectorAll('.kb-list')].map(x => x.scrollTop); max += 300; board(); brd.querySelectorAll('.kb-list').forEach((x, i) => { x.scrollTop = tops[i]; }); }
    else if ('kbRule' in d){ word = ''; document.getElementById('entryOverlay').classList.remove('open'); show('full'); mark('rules'); KLI_API.rule(d.kbRule); }
    else go(d.kliTry);
  });
  $k('#kliMsg').addEventListener('click', () => openReportPanel({ autoTitle: 'אוצר הלשון — ' }));
  $k('#kliSet').addEventListener('click', () => { closePage(); openSettings(); const g = document.getElementById('setKliGroup'), dt = document.getElementById('setKliDetails'); if (dt) dt.open = true; if (g) setTimeout(() => g.scrollIntoView({ block: 'start' }), 80); });
  inBtn.addEventListener('click', () => { const b = KLI_ENGINE.doc.querySelector('#indefs'); innerQ().value = q.value; b.click(); inBtn.setAttribute('aria-pressed', b.getAttribute('aria-pressed')); });
  // החיפוש: במבט הכולל — מסנן את ארבע העמודות; בשאר הלשוניות — מועבר לחיפוש של אוצר הלשון, עם אותן הצעות
  let tm = null, qs = 0;
  q.addEventListener('input', () => {
    clearTimeout(tm);
    if (!brd.hidden){ tm = setTimeout(() => { max = 150; board(); }, 140); return; }
    if (!full.hidden){ const i = innerQ(); i.value = q.value; i.dispatchEvent(new Event('input', { bubbles: true })); return; }
    tm = setTimeout(async () => {
      const v = q.value.trim(), s = ++qs; if (v.length < 2){ drop.classList.remove('open'); return; }
      let a = []; try { a = await (await ensure()).suggest(v); } catch(e){}
      if (s !== qs) return;
      drop.innerHTML = a.map(w => '<div class="hs-row" data-w="' + h(w) + '"><span class="hs-name">' + h(w) + '</span></div>').join(''); drop.classList.toggle('open', !!a.length);
    }, 140);
  });
  q.addEventListener('keydown', ev => {
    if (!full.hidden && ['Enter', 'ArrowDown', 'ArrowUp', 'Escape'].includes(ev.key)){ const i = innerQ(); i.value = q.value; i.dispatchEvent(new KeyboardEvent('keydown', { key: ev.key, bubbles: true, cancelable: true })); if (ev.key !== 'Escape') ev.preventDefault(); return; }
    if (ev.key === 'Enter' && q.value.trim()){ qs++; clearTimeout(tm); if (!brd.hidden) openCard(q.value.trim()); else go(q.value.trim()); }
    else if (ev.key === 'Escape') drop.classList.remove('open');
  });
  q.addEventListener('blur', () => setTimeout(() => { if (engine && engine.via === 'here' && !full.hidden){ const s = KLI_ENGINE.doc.querySelector('#sug'); if (s) s.classList.add('hid'); } }, 250));
  drop.addEventListener('click', ev => { const r = ev.target.closest('.hs-row'); if (r) go(r.dataset.w); });

  // ---------- הגדרות אוצר הלשון — בתוך ההגדרות של עינים ----------
  function prefsHTML(){
    return KLI_API.prefs().map(p => p.o
      ? '<div class="settings-row"><div class="field-label">' + h(p.t) + '</div><div class="set-opts">' + p.o.map(o => '<button type="button" class="set-opt' + (String(o[0]) === String(p.v) ? ' active' : '') + '" data-kp="' + p.k + '" data-val="' + o[0] + '">' + h(o[1]) + '</button>').join('') + '</div></div>'
      : '<div class="settings-row toggle-row"><div class="settings-row-title">' + h(p.t) + (p.s ? '<small class="set-sub">' + h(p.s) + '</small>' : '') + '</div><button type="button" role="switch" class="switch" aria-checked="' + p.v + '" aria-label="' + h(p.t) + '" data-kp="' + p.k + '"></button></div>').join('');
  }
  const det = document.getElementById('setKliDetails');
  if (det && !window.MHKliPaused){
    const box = document.getElementById('setKliPrefs');
    det.addEventListener('toggle', async () => { if (!det.open) return; if (!engine) box.innerHTML = '<p class="mini-note">טוען את אוצר הלשון…</p>';
      try { await ensure(); box.innerHTML = engine.via === 'here' ? prefsHTML() : '<p class="mini-note">ההגדרות אינן זמינות בטעינה החלופית.</p>'; } catch(e){ box.innerHTML = '<p class="mini-note">אוצר הלשון לא נטען: ' + h(e.message || e) + '</p>'; } });
    box.addEventListener('click', ev => { const b = ev.target.closest('[data-kp]'); if (!b) return; const k = b.dataset.kp;
      KLI_API.setPref(k, 'val' in b.dataset ? b.dataset.val : b.getAttribute('aria-checked') !== 'true'); const st = box.scrollTop; box.innerHTML = prefsHTML(); box.scrollTop = st; });
  }

  // ---------- פירוש קצר בעמוד הבית ובתוצאות הזיהוי ----------
  // עד ארבע מילים — פירוש לכל אחת, בראש תוצאות הזיהוי; פסוק שלם — רק הזיהויים (המילים נפתחות במצב הקריאה)
  async function glossStrip(selected){
    if (window.MHKliPaused) return;
    const host = document.getElementById('resultsList'); if (!host || !host.parentNode) return;
    let el = document.getElementById('kliStrip');
    if (!el){ el = document.createElement('div'); el.id = 'kliStrip'; host.parentNode.insertBefore(el, host); }
    const raw = (String(selected || '').match(new RegExp('[א-ת]' + HEB_POINT_SRC + '*(?:["״׳\']?[א-ת]' + HEB_POINT_SRC + '*)*', 'g')) || []);
    const seq = el.__s = (el.__s || 0) + 1; el.innerHTML = ''; el.hidden = !raw.length || raw.length > 4; if (el.hidden) return;
    el.innerHTML = '<span class="mini-note">אוצר הלשון — מחפש פירוש…</span>';
    let r; try { r = await MHKli.gloss(raw.map(w => ({ w: strip(w), r: w })), false, false); } catch(e){ if (seq === el.__s) el.innerHTML = '<span class="mini-note">אוצר הלשון לא נטען: ' + h(e.message || e) + '</span>'; return; }
    if (seq !== el.__s) return;
    const rows = raw.map((w, i) => r[i] ? '<div class="kli-row"><b>' + h(w) + '</b><span>' + def(r[i].d) + '</span><button type="button" class="panel-btn secondary" data-kli-card="' + h(strip(w)) + '" data-raw="' + h(selected) + '">לפירוש המלא</button></div>' : '').join('');
    el.innerHTML = rows ? '<div class="field-label">פירוש המילה — אוצר הלשון</div>' + rows : ''; el.hidden = !rows;
  }
  if (typeof showResults === 'function'){ const o = showResults; window.showResults = showResults = function(m, text){ const r = o.apply(this, arguments); try { glossStrip(text); } catch(e){} return r; }; }

  window.MHKli = { pickFile: pickMine, loaded: () => !!loading || !!engine, get book(){ return book; }, ensure, openCard, openPage, closePage, glossStrip, into, state: () => page.classList.contains('open') ? { t: 'kli', m: tab, w: tab === 'word' ? word : '' } : null, restore: s => openPage(s.w || '', '', s.m || 'board'), get ready(){ return !!engine; }, get via(){ return engine && engine.via; },
    gloss: (words, exact, aram) => ensure().then(e => e.gloss(words, exact, aram)).then(clean),
    // 7.33.0 (#1266): לחיפוש החופשי (shell/free-search.js) — הפירוש, ואם אין: מילים בכתיב דומה
    lookup: async w => { const e = await ensure(), g = clean(await e.gloss([{ w, r: w }]))[0]; if (g) return { title: g.title, d: g.d, src: g.src, pre: g.pre || '', sure: !!g.sure }; const c = await e.card(w, w); return { similar: ((c && c.similar) || []).slice(0, 8) }; },
    choices: (w, raw, aram) => ensure().then(e => e.choices(w, raw, aram)).then(a => (clean(a) || []).filter(Boolean)) };
  window.MHKliPage = openPage; window.openLeshonHakodesh = () => openPage('');
  const kc = document.getElementById('kliCard'); if (kc){
    kc.addEventListener('click', () => openPage(''));
    if (window.MHKliPaused){ kc.setAttribute('aria-disabled', 'true'); kc.style.opacity = '0.55'; kc.querySelector('.label').textContent = 'אוצר הלשון — ' + PAUSED_TXT; }
  }
  const sg = document.getElementById('setKliGroup'); if (sg && window.MHKliPaused) sg.querySelector('.set-card').innerHTML = '<p class="set-note">' + PAUSED_TXT + '</p>';
})();
