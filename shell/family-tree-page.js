// =====================================================================
//  shell/family-tree-page.js — עמוד עץ משפחה (6.11.0 #549; 6.13.0 — עיצוב ושימוש כמו באתרי גנאלוגיה)
//
//  נפתח מהעץ שבכרטיס (״🌳 עץ מורחב״) ומכפתור ״🌳 עץ משפחה״ בסרגל מדריך האישים.
//  • פריסה מסודרת (כל ענף ברוחב של צאצאיו) — הקווים לא נחתכים.
//  • גרירה להזזה, גלגלת להגדלה, ״התאמה למסך״, חיפוש אדם, היסטוריה (״הקודם״).
//  • תצוגה: אבות / צאצאים / שניהם; לחיצה = פרטים בחלונית, לחיצה כפולה = מרכוז.
//  • ייצוא: תמונה, PDF והדפסה, GEDCOM (הפורמט של אתרי הגנאלוגיה) — תמיד עם
//    ״כל הזכויות שמורות״ וקישור לתוסף (EXPORT_CREDIT, shell/core.js).
//  • ייבוא GEDCOM: פתיחת עץ משפחה מקובץ (למשל מאתר גנאלוגיה) באותו צופה. נשאר
//    בזיכרון בלבד; לא נשלח לשום מקום.
//  העץ של התנ״ך נבנה על relIds בלבד (כמו family-tree.js) — לא מחבר אנשים לפי שם.
// =====================================================================

const FTP_BOX_W = 168, FTP_BOX_H = 52, FTP_GAP_X = 22, FTP_GAP_Y = 70;
let ftpState = { src: null, rootId: null, up: 3, down: 3, mode: 'both', sel: null, hist: [], zoom: 1, panX: 0, panY: 0, lay: null };

// ---- מקורות נתונים: התנ״ך, או עץ שיובא מקובץ GEDCOM ----
function ftpTanakhSrc(){
  const pick = (e, f) => ftRel(e, f).map(x => ({ id: x.pid || null, name: x.name }));
  return {
    kind: 'tanakh', title: 'אישי התנ״ך',
    get(id){
      const e = ftPerson(id); if (!e) return null;
      const sub = [e.era, (e.roles || [])[0], e.tribe ? 'שבט ' + e.tribe : ''].filter(Boolean)[0] || '';
      return { id: e.id, name: e.name, sub, gender: e.gender, entry: e,
        facts: [['תפקידים', (e.roles || []).join(' · ')], ['תקופה', e.era], ['שבט', e.tribe], ['מקום מגורים', e.dwelling], ['גיל', e.age], ['מקום קבורה', e.burialPlace], ['פסוק', (e.verses || [])[0] && e.verses[0].ref]] };
    },
    parents: id => { const e = ftPerson(id); return e ? pick(e, 'father').concat(pick(e, 'mother')) : []; },
    children: id => { const e = ftPerson(id); return e ? pick(e, 'children') : []; },
    spouses: id => { const e = ftPerson(id); return e ? pick(e, 'spouses') : []; },
    siblings: id => { const e = ftPerson(id); return e ? pick(e, 'siblings') : []; },
    all(){ return (typeof ftpAllPeople === 'function' ? ftpAllPeople() : []); },
  };
}
// כל האנשים שיש להם מזהה — לחיפוש
function ftpAllPeople(){
  const seen = new Set();
  return ((typeof dataCache === 'object' && dataCache && dataCache['people']) || [])
    .filter(e => e && e.id && !seen.has(e.id) && seen.add(e.id)).map(e => ({ id: e.id, name: e.name }));
}

// ---- פריסה: עץ מסודר (tidy) — כל צומת ברוחב סכום ילדיו, ההורה במרכזם ----
function ftpTidy(rootId, nextFn, depthMax, dir, seen){
  const nodes = [];
  let leafCol = 0;
  const walk = (item, depth, parentKey) => {
    const key = (item.id || 'n:' + item.name) + '@' + dir + depth + ':' + nodes.length;
    const node = { key, id: item.id, name: item.name, depth: depth * dir, parentKey, col: 0 };
    nodes.push(node);
    let kids = [];
    if (item.id && depth < depthMax){
      kids = nextFn(item.id).filter(k => !k.id || !seen.has(k.id));
      kids.forEach(k => { if (k.id) seen.add(k.id); });
    }
    if (!kids.length){ node.col = leafCol++; return node; }
    const cs = kids.map(k => walk(k, depth + 1, key));
    node.col = (cs[0].col + cs[cs.length - 1].col) / 2;
    return node;
  };
  const root = walk({ id: rootId, name: '' }, 0, null);
  return { nodes, root, width: Math.max(leafCol, 1) };
}
function ftpLayout(){
  const S = ftpState, src = S.src, seen = new Set([S.rootId]);
  const showUp = S.mode !== 'down', showDown = S.mode !== 'up';
  const anc = ftpTidy(S.rootId, src.parents, showUp ? S.up : 0, -1, seen);
  const des = ftpTidy(S.rootId, src.children, showDown ? S.down : 0, 1, seen);
  const nodes = [], shiftA = des.root.col - anc.root.col; // השורש באותה עמודה בשני החצאים
  anc.nodes.forEach(n => { if (n.depth !== 0){ n.col += shiftA; if (n.parentKey === anc.root.key) n.parentKey = des.root.key; nodes.push(n); } });
  des.nodes.forEach(n => { if (n.depth === 0) n.self = true; nodes.push(n); });
  const self = nodes.find(n => n.self);
  // בני זוג — באותה שורה, אחרי האדם
  src.spouses(S.rootId).forEach((s, i) => nodes.push({ key: 'sp:' + i, id: s.id, name: s.name, depth: 0, col: self.col + 1 + i, spouse: true, parentKey: null }));
  const minCol = Math.min(...nodes.map(n => n.col)), maxCol = Math.max(...nodes.map(n => n.col));
  const depths = nodes.map(n => n.depth), minD = Math.min(...depths), maxD = Math.max(...depths);
  return { nodes, minCol, maxCol, minD, maxD };
}

// ---- ציור SVG (משמש גם למסך וגם לייצוא — אותו ציור בדיוק) ----
function ftpCol(v, d){ const c = getComputedStyle(document.documentElement).getPropertyValue(v); return (c || '').trim() || d; }
function maskDivineNameText(s){ return (typeof maskDivineName === 'function') ? String(maskDivineName(s)).replace(/<[^>]+>/g, '') : s; }
function ftpSvg(forExport){
  const S = ftpState, src = S.src, L = ftpLayout(); S.lay = L;
  const unitX = FTP_BOX_W + FTP_GAP_X, unitY = FTP_BOX_H + FTP_GAP_Y;
  const top = forExport ? 80 : 30, side = 30, bottom = forExport ? 70 : 30;
  const W = (L.maxCol - L.minCol + 1) * unitX - FTP_GAP_X + side * 2;
  const H = (L.maxD - L.minD + 1) * unitY - FTP_GAP_Y + top + bottom;
  const pos = {};
  // RTL: עמודה 0 מימין
  L.nodes.forEach(n => { pos[n.key] = { x: W - side - (n.col - L.minCol + 1) * unitX + FTP_GAP_X, y: top + (n.depth - L.minD) * unitY, n }; });
  const cLine = ftpCol('--color-outline', '#999'), cBox = ftpCol('--color-surface', '#fff'), cBox2 = ftpCol('--color-surface-container-high', '#f1ece3'),
        cText = ftpCol('--color-on-surface', '#222'), cSelf = ftpCol('--color-primary', '#6b4f2a'), cFaint = ftpCol('--color-on-surface-variant', '#777');
  const font = ftpCol('--font-main', 'sans-serif');
  let lines = '', boxes = '', gens = '';
  // תוויות דורות בשוליים
  if (!forExport) for (let d = L.minD; d <= L.maxD; d++){
    const lab = d === 0 ? '' : d < 0 ? ['הורים', 'סבים', 'סבי סבים'][-d - 1] || ('דור ' + (-d) + ' למעלה') : ['ילדים', 'נכדים', 'נינים'][d - 1] || ('דור ' + d + ' למטה');
    if (lab) gens += `<text x="${W - 8}" y="${top + (d - L.minD) * unitY - 10}" text-anchor="end" font-family="${esc(font)}" font-size="11" fill="${cFaint}">${esc(lab)}</text>`;
  }
  Object.values(pos).forEach(p => {
    const n = p.n, link = n.parentKey ? pos[n.parentKey] : null;
    if (link){
      const up = n.depth < 0; // אב קדמון: הקו יורד אל הצאצא שמתחתיו
      const a = up ? { x: p.x + FTP_BOX_W / 2, y: p.y + FTP_BOX_H } : { x: p.x + FTP_BOX_W / 2, y: p.y };
      const b = up ? { x: link.x + FTP_BOX_W / 2, y: link.y } : { x: link.x + FTP_BOX_W / 2, y: link.y + FTP_BOX_H };
      const my = (a.y + b.y) / 2;
      lines += `<path d="M${a.x},${a.y} V${my} H${b.x} V${b.y}" fill="none" stroke="${cLine}" stroke-width="1.5" stroke-linejoin="round"/>`;
    }
    if (n.spouse){
      const s = Object.values(pos).find(q => q.n.self);
      if (s) lines += `<line x1="${s.x}" y1="${s.y + FTP_BOX_H / 2}" x2="${p.x + FTP_BOX_W}" y2="${p.y + FTP_BOX_H / 2}" stroke="${cSelf}" stroke-width="1.5" stroke-dasharray="5 4"/>`;
    }
    const info = n.id ? src.get(n.id) : null;
    const label = String(info ? info.name : n.name || '');
    const shown = maskDivineNameText(label.length > 20 ? label.slice(0, 19) + '…' : label);
    const sub = info && info.sub ? (info.sub.length > 26 ? info.sub.slice(0, 25) + '…' : info.sub) : (info ? '' : 'אין קישור ודאי');
    const isSel = !forExport && S.sel && n.id === S.sel;
    const stroke = n.self ? cSelf : isSel ? cSelf : cLine, sw = n.self ? 2.6 : isSel ? 2 : 1.1;
    const fill = n.self ? cBox2 : cBox;
    boxes += `<g class="ftp-box${info ? '' : ' ftp-none'}" ${info ? `data-pid="${esc(info.id)}"` : ''}>`
      + `<rect x="${p.x}" y="${p.y}" width="${FTP_BOX_W}" height="${FTP_BOX_H}" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${info ? '' : ' stroke-dasharray="4 3"'}/>`
      + (n.spouse ? `<text x="${p.x + FTP_BOX_W - 10}" y="${p.y + 15}" font-size="11" fill="${cSelf}" text-anchor="start">♥</text>` : '')
      + `<text x="${p.x + FTP_BOX_W / 2}" y="${p.y + (sub ? 22 : 31)}" text-anchor="middle" font-family="${esc(font)}" font-size="15" fill="${info ? cText : cFaint}"${n.self ? ' font-weight="700"' : ' font-weight="600"'}>${esc(shown)}</text>`
      + (sub ? `<text x="${p.x + FTP_BOX_W / 2}" y="${p.y + 40}" text-anchor="middle" font-family="${esc(font)}" font-size="11" fill="${cFaint}">${esc(sub)}</text>` : '')
      + `<title>${esc(label)}</title></g>`;
  });
  let extra = '';
  if (forExport){
    const rootInfo = src.get(S.rootId);
    extra = `<text x="${W / 2}" y="40" text-anchor="middle" font-family="${esc(font)}" font-size="22" font-weight="700" fill="${cText}">עץ משפחה — ${esc(maskDivineNameText(rootInfo ? rootInfo.name : ''))}</text>`
      + `<text x="${W / 2}" y="${H - 38}" text-anchor="middle" font-family="${esc(font)}" font-size="11" fill="${cFaint}">${esc(EXPORT_CREDIT.line1)}</text>`
      + `<text x="${W / 2}" y="${H - 20}" text-anchor="middle" font-family="${esc(font)}" font-size="11" fill="${cFaint}">${esc(EXPORT_CREDIT.line2)}</text>`;
  }
  const g = forExport ? `<g>` : `<g class="ftp-world" transform="translate(${S.panX},${S.panY}) scale(${S.zoom})">`;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" ${forExport ? `width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"` : 'width="100%" height="100%"'} direction="rtl">`
    + (forExport ? `<rect width="100%" height="100%" fill="${cBox}"/>` : '') + g + extra + gens + lines + boxes + '</g></svg>', W, H };
}

// ---- מסך ----
function ftpApplyTransform(){
  const w = document.querySelector('#ftPage .ftp-world');
  if (w) w.setAttribute('transform', `translate(${ftpState.panX},${ftpState.panY}) scale(${ftpState.zoom})`);
  const z = document.querySelector('#ftPage .ftp-zoomval'); if (z) z.textContent = Math.round(ftpState.zoom * 100) + '%';
}
function ftpFit(){
  const S = ftpState, cv = document.querySelector('#ftPage .ftp-canvas'); if (!cv) return;
  const { W, H } = ftpSvg(false);
  const r = cv.getBoundingClientRect();
  S.zoom = Math.max(0.25, Math.min(1.4, Math.min(r.width / W, r.height / H) * 0.95));
  S.panX = (r.width - W * S.zoom) / 2; S.panY = Math.max(8, (r.height - H * S.zoom) / 2);
  ftpRender(true);
}
function ftpRender(keepView){
  const ov = document.getElementById('ftPage'), S = ftpState;
  if (!ov || !S.src || !S.rootId) return;
  const info = S.src.get(S.rootId);
  ov.querySelector('.ftp-title').textContent = '🌳 ' + (info ? info.name : '') + (S.src.kind === 'ged' ? ' · ' + S.src.title : '');
  ov.querySelector('.ftp-canvas').innerHTML = ftpSvg(false).svg;
  ov.querySelector('.ftp-back').disabled = !S.hist.length;
  ov.querySelector('.ftp-card').style.display = S.src.kind === 'tanakh' ? '' : 'none';
  ov.querySelector('.ftp-tanakh').style.display = S.src.kind === 'ged' ? '' : 'none';
  ov.querySelectorAll('.ftp-mode button').forEach(b => b.classList.toggle('on', b.dataset.mode === S.mode));
  if (!keepView) requestAnimationFrame(ftpFit); else ftpApplyTransform();
  ftpInfo();
}
function ftpSetRoot(id, push){
  const S = ftpState;
  if (!id || id === S.rootId) return;
  if (push !== false && S.rootId) S.hist.push(S.rootId);
  S.rootId = id; S.sel = id; ftpRender(false);
}
function ftpChips(list){
  return list.map(x => x.id ? `<button type="button" class="ftp-chip" data-go="${esc(x.id)}">${esc(maskDivineNameText((ftpState.src.get(x.id) || x).name))}</button>`
    : `<span class="ftp-chip ftp-none">${esc(x.name)}</span>`).join('');
}
function ftpInfo(){
  const ov = document.getElementById('ftPage'), S = ftpState, box = ov && ov.querySelector('.ftp-info');
  if (!box) return;
  const id = S.sel || S.rootId, p = id && S.src.get(id);
  if (!p){ box.innerHTML = ''; return; }
  const facts = (p.facts || []).filter(f => f[1]).map(f => `<div class="ftp-fact"><b>${esc(f[0])}</b><span>${esc(String(f[1]))}</span></div>`).join('');
  const rel = (t, l) => l.length ? `<div class="ftp-rel"><b>${esc(t)}</b><div>${ftpChips(l)}</div></div>` : '';
  box.innerHTML = `<h3>${esc(maskDivineNameText(p.name))}</h3>${p.sub ? `<div class="mini-note">${esc(p.sub)}</div>` : ''}
    <div class="ftp-info-btns">${id !== S.rootId ? `<button type="button" class="panel-btn" data-go="${esc(id)}">🌳 מרכוז העץ</button>` : ''}
      ${S.src.kind === 'tanakh' ? `<button type="button" class="panel-btn secondary ftp-open-card" data-pid="${esc(id)}">לכרטיס ←</button>` : ''}</div>
    ${facts}${rel('הורים', S.src.parents(id))}${rel('בני זוג', S.src.spouses(id))}${rel('אחים', S.src.siblings(id))}${rel('ילדים', S.src.children(id))}`;
}
function ftpSearchList(){
  const dl = document.getElementById('ftpPeople'); if (!dl) return;
  const all = ftpState.src.all();
  dl.innerHTML = all.slice(0, 5000).map(x => `<option value="${esc(x.name)}"></option>`).join('');
  ftpState.byName = new Map(all.map(x => [x.name, x.id]));
}

function openFamilyTreePage(entry, src){
  let ov = document.getElementById('ftPage');
  if (!ov){
    ov = document.createElement('div');
    ov.id = 'ftPage';
    ov.innerHTML = `<div class="ftp-bar">
        <button type="button" class="ftp-close" title="סגירה">→ חזרה</button>
        <button type="button" class="ftp-back" title="האדם הקודם">↶ הקודם</button>
        <span class="ftp-title"></span>
        <input type="search" class="ftp-search" list="ftpPeople" placeholder="חיפוש אדם בעץ…"><datalist id="ftpPeople"></datalist>
        <span class="ftp-mode" role="group" aria-label="תצוגה"><button type="button" data-mode="up">אבות</button><button type="button" data-mode="both">הכל</button><button type="button" data-mode="down">צאצאים</button></span>
        <label>למעלה <select class="ftp-up">${[1,2,3,4,5,6,8,10].map(n => `<option${n === 3 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label>למטה <select class="ftp-down">${[1,2,3,4,5,6,8,10].map(n => `<option${n === 3 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <span class="ftp-zoom"><button type="button" class="ftp-zout" title="הקטנה">−</button><span class="ftp-zoomval">100%</span><button type="button" class="ftp-zin" title="הגדלה">+</button><button type="button" class="ftp-fit" title="התאמה למסך">⤢</button></span>
        <button type="button" class="panel-btn secondary ftp-card">לכרטיס</button>
        <button type="button" class="panel-btn secondary ftp-tanakh">↩ לעץ התנ״ך</button>
        <span class="ftp-more">
          <button type="button" class="panel-btn secondary ftp-png">🖼 תמונה</button>
          <button type="button" class="panel-btn secondary ftp-pdf">📄 PDF / הדפסה</button>
          <button type="button" class="panel-btn secondary ftp-ged" title="קובץ GEDCOM — הפורמט של אתרי הגנאלוגיה (MyHeritage, FamilySearch, Geni ועוד)">⬇ GEDCOM</button>
          <button type="button" class="panel-btn secondary ftp-imp" title="פתיחת עץ משפחה מקובץ GEDCOM (.ged)">⬆ פתיחת קובץ עץ</button>
          <button type="button" class="panel-btn secondary ftp-yev" title="פתיחת המשפחה של האדם המוצג בתוסף ״משפחות יבמות״ (תרשים ללימוד מסכת יבמות)">👪 משפחות יבמות ↗</button>
        </span>
      </div>
      <div class="ftp-body"><div class="ftp-canvas" tabindex="0"></div><aside class="ftp-info"></aside></div>
      <div class="ftp-foot mini-note">גרירה — הזזה · גלגלת — הגדלה · מעבר בעכבר על אדם — פרטים בחלונית · לחיצה — לכרטיס שלו · לחיצה כפולה — מרכוז העץ עליו. מסגרת מקווקוות = אין קישור ודאי (כמה אנשים בשם זה). הייצוא כולל ציון זכויות וקישור לתוסף.</div>`;
    document.body.appendChild(ov);
    const S = ftpState, $q = s => ov.querySelector(s);
    $q('.ftp-close').addEventListener('click', () => ov.classList.remove('open'));
    $q('.ftp-back').addEventListener('click', () => { const id = S.hist.pop(); if (id) ftpSetRoot(id, false); });
    $q('.ftp-up').addEventListener('change', e => { S.up = +e.target.value; ftpRender(false); });
    $q('.ftp-down').addEventListener('change', e => { S.down = +e.target.value; ftpRender(false); });
    $q('.ftp-mode').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b){ S.mode = b.dataset.mode; ftpRender(false); } });
    $q('.ftp-zin').addEventListener('click', () => ftpZoomAt(1.2));
    $q('.ftp-zout').addEventListener('click', () => ftpZoomAt(1 / 1.2));
    $q('.ftp-fit').addEventListener('click', ftpFit);
    $q('.ftp-card').addEventListener('click', () => { const e = ftPerson(S.sel || S.rootId); ov.classList.remove('open'); if (e && typeof openEntryDetail === 'function') openEntryDetail(e); });
    $q('.ftp-tanakh').addEventListener('click', () => { S.src = ftpTanakhSrc(); S.hist = []; S.rootId = S.tanakhRoot || ftpDefaultRoot(); S.sel = S.rootId; ftpSearchList(); ftpRender(false); });
    $q('.ftp-png').addEventListener('click', ftpExportPng);
    $q('.ftp-pdf').addEventListener('click', ftpExportPdf);
    $q('.ftp-ged').addEventListener('click', ftpExportGed);
    $q('.ftp-imp').addEventListener('click', ftpImportGed);
    // 6.14.0 — ״משפחות יבמות״: האדם המוצג (או הנבחר) עם הוריו, אחיו, בני זוגו וילדיו
    $q('.ftp-yev').addEventListener('click', () => { if (typeof openInYevamosFamily === 'function') openInYevamosFamily(S.src, S.sel || S.rootId); });
    $q('.ftp-search').addEventListener('change', e => { const id = S.byName && S.byName.get(e.target.value.trim()); if (id){ ftpSetRoot(id); e.target.value = ''; } });
    $q('.ftp-info').addEventListener('click', ev => {
      const go = ev.target.closest('[data-go]'); if (go){ ftpSetRoot(go.dataset.go); return; }
      const c = ev.target.closest('.ftp-open-card'); if (c){ const e = ftPerson(c.dataset.pid); ov.classList.remove('open'); if (e && typeof openEntryDetail === 'function') openEntryDetail(e); }
    });
    const cv = $q('.ftp-canvas');
    let drag = null, moved = false;
    cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, px: S.panX, py: S.panY }; moved = false; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; S.panX = drag.px + dx; S.panY = drag.py + dy; ftpApplyTransform(); });
    cv.addEventListener('pointerup', e => { drag = null; if (moved) return; const g = e.target.closest && e.target.closest('[data-pid]'); if (!g) return;
      clearTimeout(S.clickT); const pid = g.dataset.pid; // לחיצה — לכרטיס; לחיצה כפולה — מרכוז (מחכים רגע להבחין ביניהן)
      S.clickT = setTimeout(() => { if (S.src.kind === 'tanakh'){ const en = ftPerson(pid); if (en && typeof openEntryDetail === 'function'){ ov.classList.remove('open'); openEntryDetail(en); } } else { S.sel = pid; ftpRender(true); } }, 280); });
    cv.addEventListener('mouseover', e => { const g = e.target.closest && e.target.closest('[data-pid]'); if (g && g.dataset.pid !== S.sel){ S.sel = g.dataset.pid; ftpInfo(); } });
    cv.addEventListener('dblclick', e => { clearTimeout(S.clickT); const g = e.target.closest('[data-pid]'); if (g) ftpSetRoot(g.dataset.pid); });
    cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); ftpZoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    cv.addEventListener('keydown', e => { if (e.key === '+' || e.key === '=') ftpZoomAt(1.2); else if (e.key === '-') ftpZoomAt(1 / 1.2); else if (e.key === '0') ftpFit(); });
    ov.addEventListener('keydown', e => { if (e.key === 'Escape') ov.classList.remove('open'); });
  }
  const S = ftpState;
  S.src = src || ftpTanakhSrc(); S.hist = [];
  S.rootId = entry && entry.id ? entry.id : ftpDefaultRoot();
  if (S.src.kind === 'tanakh') S.tanakhRoot = S.rootId;
  S.sel = S.rootId;
  ftpSearchList();
  ov.classList.add('open');
  ftpRender(false);
}
function ftpZoomAt(f, cx, cy){
  const S = ftpState, cv = document.querySelector('#ftPage .ftp-canvas'); if (!cv) return;
  const r = cv.getBoundingClientRect(); if (cx === undefined){ cx = r.width / 2; cy = r.height / 2; }
  const z = Math.max(0.2, Math.min(3, S.zoom * f)), k = z / S.zoom;
  S.panX = cx - (cx - S.panX) * k; S.panY = cy - (cy - S.panY) * k; S.zoom = z; ftpApplyTransform();
}
function ftpDefaultRoot(){
  const all = ftpTanakhSrc().all();
  const a = all.find(x => /^אברהם/.test(x.name)) || all[0];
  return a ? a.id : null;
}
// כפתור בסרגל המדריך (מדריך האישים)
function openFamilyTreeFromGuide(){ openFamilyTreePage(null); }

// ---- ייצוא ----
function ftpFileName(){ const i = ftpState.src.get(ftpState.rootId); return 'עץ-משפחה-' + String(i ? i.name : '').replace(/[\\/:*?"<>|\s]+/g, '-'); }
function ftpExportPng(){
  const { svg, W, H } = ftpSvg(true);
  const img = new Image();
  img.onload = () => {
    const scale = 2, c = document.createElement('canvas');
    c.width = W * scale; c.height = H * scale;
    const ctx = c.getContext('2d'); ctx.scale(scale, scale); ctx.drawImage(img, 0, 0);
    c.toBlob(blob => saveBlobViaDialog(blob, ftpFileName(), 'png'), 'image/png');
  };
  img.onerror = () => Otzaria.call('ui.showError', { message: 'יצירת התמונה נכשלה.' }).catch(() => {});
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function ftpExportPdf(){
  if (typeof printRoot === 'undefined' || typeof runPrintSheet !== 'function') return;
  const { svg } = ftpSvg(true);
  printRoot.innerHTML = `<div class="print-tree">${svg}</div>`;
  const s = printRoot.querySelector('svg'); if (s){ s.removeAttribute('width'); s.removeAttribute('height'); s.style.width = '100%'; s.style.height = 'auto'; }
  printRoot.appendChild(exportCreditEl());
  runPrintSheet(ftpFileName() + '.pdf');
}
// GEDCOM 5.5.1 — האנשים שבעץ המוצג והקשרים ביניהם
function ftpGedText(){
  const S = ftpState, src = S.src, L = S.lay || ftpLayout();
  const ids = [...new Set(L.nodes.filter(n => n.id).map(n => n.id))];
  const idx = new Map(ids.map((id, i) => [id, '@I' + (i + 1) + '@']));
  const fams = new Map(); // "אב|אם" → {husb, wife, chil:Set}
  const famOf = (h, w) => { const k = (h || '') + '|' + (w || ''); if (!fams.has(k)) fams.set(k, { h, w, c: new Set() }); return fams.get(k); };
  ids.forEach(id => {
    const ps = src.parents(id).filter(p => p.id && idx.has(p.id));
    if (ps.length){
      const gen = x => (src.get(x.id) || {}).gender;
      const h = ps.find(p => gen(p) !== 'נ' && gen(p) !== 'F'), w = ps.find(p => p !== h);
      famOf(h && h.id, w && w.id).c.add(id);
    }
    src.spouses(id).filter(s => s.id && idx.has(s.id)).forEach(s => {
      const g = (src.get(id) || {}).gender, male = g !== 'נ' && g !== 'F';
      const h = male ? id : s.id, w = male ? s.id : id;
      if (![...fams.values()].some(f => f.h === h && f.w === w)) famOf(h, w);
    });
  });
  const famList = [...fams.values()].filter(f => f.c.size || (f.h && f.w));
  const out = ['0 HEAD', '1 SOUR MADAEI_HATANACH', '2 NAME ' + PLUGIN_DISPLAY_NAME, '1 GEDC', '2 VERS 5.5.1', '2 FORM LINEAGE-LINKED', '1 CHAR UTF-8', '1 LANG Hebrew',
    '1 NOTE ' + EXPORT_CREDIT.line1, '2 CONT ' + EXPORT_CREDIT.line2];
  ids.forEach(id => {
    const p = src.get(id) || { name: id };
    out.push('0 ' + idx.get(id) + ' INDI', '1 NAME ' + String(p.name).replace(/\n/g, ' '));
    const g = p.gender; if (g === 'ז' || g === 'M') out.push('1 SEX M'); else if (g === 'נ' || g === 'F') out.push('1 SEX F');
    (p.facts || []).filter(f => f[1]).forEach((f, i) => out.push((i ? '2 CONT ' : '1 NOTE ') + f[0] + ': ' + String(f[1]).replace(/\n/g, ' ')));
    famList.forEach((f, i) => { if (f.c.has(id)) out.push('1 FAMC @F' + (i + 1) + '@'); if (f.h === id || f.w === id) out.push('1 FAMS @F' + (i + 1) + '@'); });
  });
  famList.forEach((f, i) => {
    out.push('0 @F' + (i + 1) + '@ FAM');
    if (f.h) out.push('1 HUSB ' + idx.get(f.h)); if (f.w) out.push('1 WIFE ' + idx.get(f.w));
    f.c.forEach(c => out.push('1 CHIL ' + idx.get(c)));
  });
  out.push('0 TRLR');
  return out.join('\r\n') + '\r\n';
}
async function ftpExportGed(){
  const text = ftpGedText(), name = ftpFileName();
  const r = (typeof saveTextViaDialog === 'function') ? await saveTextViaDialog(text, name, 'ged', true) : null;
  if (r === null){
    const url = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/plain;charset=utf-8' })), a = document.createElement('a');
    a.href = url; a.download = name + '.ged'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
  } else if (r) Otzaria.call('notifications.showInApp', { message: 'נשמר: ' + r, type: 'success' }).catch(() => {});
}

// ---- ייבוא GEDCOM ----
function ftpParseGed(text){
  const P = new Map(), F = new Map(); let cur = null, curTag = '', lvl1 = '';
  String(text).replace(/^﻿/, '').split(/\r?\n/).forEach(line => {
    const m = line.match(/^\s*(\d+)\s+(@[^@]+@\s+)?(\S+)\s?(.*)$/); if (!m) return;
    const lv = +m[1], xref = m[2] && m[2].trim(), tag = m[3], val = (m[4] || '').trim();
    if (lv === 0){
      cur = null; lvl1 = '';
      if (tag === 'INDI'){ cur = { id: xref, name: '', gender: '', facts: [], famc: [], fams: [] }; P.set(xref, cur); curTag = 'I'; }
      else if (tag === 'FAM'){ cur = { id: xref, h: null, w: null, c: [] }; F.set(xref, cur); curTag = 'F'; }
      return;
    }
    if (!cur) return;
    if (lv === 1) lvl1 = tag;
    if (curTag === 'I'){
      if (lv === 1 && tag === 'NAME' && !cur.name) cur.name = val.replace(/\//g, '').replace(/\s+/g, ' ').trim();
      else if (lv === 1 && tag === 'SEX') cur.gender = val[0] === 'F' ? 'F' : val[0] === 'M' ? 'M' : '';
      else if (lv === 1 && tag === 'FAMC') cur.famc.push(val);
      else if (lv === 1 && tag === 'FAMS') cur.fams.push(val);
      else if (lv === 2 && tag === 'DATE' && (lvl1 === 'BIRT' || lvl1 === 'DEAT')) cur.facts.push([lvl1 === 'BIRT' ? 'לידה' : 'פטירה', val]);
      else if (lv === 2 && tag === 'PLAC' && (lvl1 === 'BIRT' || lvl1 === 'DEAT')) cur.facts.push([lvl1 === 'BIRT' ? 'מקום לידה' : 'מקום פטירה', val]);
      else if (lv === 1 && tag === 'OCCU') cur.facts.push(['עיסוק', val]);
    } else if (curTag === 'F' && lv === 1){
      if (tag === 'HUSB') cur.h = val; else if (tag === 'WIFE') cur.w = val; else if (tag === 'CHIL') cur.c.push(val);
    }
  });
  return { P, F };
}
function ftpGedSrc(parsed, fileName){
  const { P, F } = parsed;
  const one = id => id && P.has(id) ? { id, name: P.get(id).name || '(ללא שם)' } : null;
  const famsOf = id => [...F.values()].filter(f => f.h === id || f.w === id);
  const famcOf = id => [...F.values()].filter(f => f.c.includes(id));
  return {
    kind: 'ged', title: fileName || 'קובץ GEDCOM',
    get(id){ const p = P.get(id); if (!p) return null; const born = (p.facts.find(f => f[0] === 'לידה') || [])[1]; const died = (p.facts.find(f => f[0] === 'פטירה') || [])[1];
      return { id, name: p.name || '(ללא שם)', sub: [born, died].filter(Boolean).join(' – '), gender: p.gender, facts: p.facts }; },
    parents: id => famcOf(id).flatMap(f => [one(f.h), one(f.w)]).filter(Boolean),
    children: id => famsOf(id).flatMap(f => f.c.map(one)).filter(Boolean),
    spouses: id => famsOf(id).map(f => one(f.h === id ? f.w : f.h)).filter(Boolean),
    siblings: id => famcOf(id).flatMap(f => f.c.filter(c => c !== id).map(one)).filter(Boolean),
    all: () => [...P.values()].map(p => ({ id: p.id, name: p.name || '(ללא שם)' })),
  };
}
async function ftpImportGed(){
  let text = null, name = '';
  try {
    if (typeof otzOk === 'function' && otzOk()){
      const pick = otzData(await Otzaria.call('fs.pickUserFile', { title: 'פתיחת עץ משפחה (GEDCOM)', extensions: ['ged', 'gedcom', 'txt'] }));
      if (!pick || pick.cancelled) return;
      const raw = otzData(await Otzaria.call('fs.readTextFile', { token: pick.token }));
      text = typeof raw === 'string' ? raw : (raw && raw.content) || ''; name = pick.name || '';
    } else {
      text = await new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.ged,.gedcom,.txt';
        i.onchange = () => { const f = i.files[0]; if (!f) return res(null); name = f.name; const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsText(f, 'utf-8'); }; i.click(); });
      if (text === null) return;
    }
  } catch(e){ Otzaria.call('ui.showError', { message: 'פתיחת הקובץ נכשלה.' }).catch(() => {}); return; }
  const parsed = ftpParseGed(text);
  if (!parsed.P.size){ Otzaria.call('ui.showError', { message: 'הקובץ אינו קובץ GEDCOM תקין (לא נמצאו אנשים).' }).catch(() => {}); return; }
  const src = ftpGedSrc(parsed, name);
  // שורש: מי שיש לו הכי הרבה קרובים
  let best = null, bs = -1; parsed.P.forEach((p, id) => { const s = src.parents(id).length + src.children(id).length + src.spouses(id).length; if (s > bs){ bs = s; best = id; } });
  const S = ftpState; S.src = src; S.hist = []; S.rootId = best; S.sel = best; ftpSearchList(); ftpRender(false);
  Otzaria.call('notifications.showInApp', { message: 'נפתח עץ עם ' + parsed.P.size + ' אנשים. הקובץ נשאר אצלכם ולא נשלח לשום מקום.', type: 'success' }).catch(() => {});
}

// שמירת קובץ בינארי (תמונה) בדיאלוג ״שמור בשם״ של אוצריא; מחוץ לאוצריא — הורדה רגילה
async function saveBlobViaDialog(blob, baseName, ext){
  if (typeof otzOk === 'function' && otzOk()){
    let token = null;
    try {
      const b = otzData(await Otzaria.call('fs.beginBinaryWrite', { purpose: 'user-file', expectedSize: blob.size }));
      if (b && b.uploadUrl){
        token = b.writeToken;
        const put = await fetch(b.uploadUrl, { method: 'PUT', headers: { 'Content-Type': blob.type }, body: blob });
        if (!put.ok) throw new Error('upload ' + put.status);
        const c = otzData(await Otzaria.call('fs.commitUserFileWrite', { writeToken: token, suggestedName: baseName.slice(0, 120), extension: ext, title: 'שמירת קובץ' }));
        token = null;
        if (c && !c.cancelled) Otzaria.call('notifications.showInApp', { message: 'נשמר: ' + (c.name || baseName + '.' + ext), type: 'success' }).catch(() => {});
        return;
      }
    } catch(e){ if (token) Otzaria.call('fs.abortBinaryWrite', { writeToken: token }).catch(() => {}); }
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = baseName + '.' + ext; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
