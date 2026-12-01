// =====================================================================
//  shell/family-tree-page.js — 6.11.0 (#549): עמוד עץ משפחה מורחב
//
//  כפתור ״🌳 עץ מורחב״ בעץ שבכרטיס פותח עמוד מלא בסגנון אתרי גנאלוגיה:
//  כמה דורות של אבות למעלה וצאצאים למטה, קווים בין הורה לילד, לחיצה על אדם
//  מרכזת עליו. ייצוא: תמונה (PNG) ו-PDF/הדפסה — תמיד עם ״כל הזכויות שמורות״
//  וקישור לתוסף בחנות ובגיטהאב (EXPORT_CREDIT, shell/core.js).
//  נבנה על relIds בלבד (כמו family-tree.js) — לא מחבר אנשים לפי שם.
// =====================================================================

const FTP_BOX_W = 150, FTP_BOX_H = 44, FTP_GAP_X = 18, FTP_GAP_Y = 64;
let ftpState = { root: null, up: 3, down: 3 };

function ftpParents(p){ return ftRel(p, 'father').concat(ftRel(p, 'mother')); }
// דורות: [-up..-1] אבות, 0 האדם (+ בני זוג), [1..down] צאצאים. כל צומת: {name, pid, parentKey}
function ftpLayout(root, up, down){
  const gens = {}; const seen = new Set([root.id]);
  gens[0] = [{ name: root.name, pid: root.id, self: true, key: root.id }];
  ftRel(root, 'spouses').forEach(s => { gens[0].push({ name: s.name, pid: s.pid, spouse: true, key: 's:' + (s.pid || s.name) }); });
  let level = [gens[0][0]];
  for (let g = 1; g <= up; g++){
    const next = [];
    level.forEach(n => {
      const p = n.pid && ftPerson(n.pid);
      if (!p) return;
      ftpParents(p).forEach(pr => {
        const key = pr.pid || ('n:' + pr.name + ':' + n.key);
        if (pr.pid && seen.has(pr.pid)) return;
        if (pr.pid) seen.add(pr.pid);
        next.push({ name: pr.name, pid: pr.pid, childKey: n.key, key });
      });
    });
    if (!next.length) break;
    gens[-g] = next; level = next;
  }
  level = [gens[0][0]];
  for (let g = 1; g <= down; g++){
    const next = [];
    level.forEach(n => {
      const p = n.pid && ftPerson(n.pid);
      if (!p) return;
      ftRel(p, 'children').forEach(c => {
        if (c.pid && seen.has(c.pid)) return;
        if (c.pid) seen.add(c.pid);
        next.push({ name: c.name, pid: c.pid, parentKey: n.key, key: c.pid || ('n:' + c.name + ':' + n.key) });
      });
    });
    if (!next.length) break;
    gens[g] = next; level = next;
  }
  return gens;
}

// ציור SVG (משמש גם למסך וגם לייצוא — אותו ציור בדיוק)
function ftpSvg(root, up, down, forExport){
  const gens = ftpLayout(root, up, down);
  const keys = Object.keys(gens).map(Number).sort((a, b) => a - b);
  const maxN = Math.max(...keys.map(k => gens[k].length));
  const W = Math.max(maxN * (FTP_BOX_W + FTP_GAP_X) + FTP_GAP_X, 420);
  const top = forExport ? 70 : 20, bottom = forExport ? 70 : 20;
  const H = top + keys.length * (FTP_BOX_H + FTP_GAP_Y) - FTP_GAP_Y + bottom;
  const pos = {};
  keys.forEach((k, row) => {
    const list = gens[k], rowW = list.length * (FTP_BOX_W + FTP_GAP_X) - FTP_GAP_X;
    const x0 = (W - rowW) / 2, y = top + row * (FTP_BOX_H + FTP_GAP_Y);
    // RTL: הראשון מימין
    list.forEach((n, i) => { pos[n.key] = { x: W - x0 - (i + 1) * (FTP_BOX_W + FTP_GAP_X) + FTP_GAP_X, y, n, k }; });
  });
  const css = getComputedStyle(document.documentElement);
  const col = (v, d) => (css.getPropertyValue(v) || '').trim() || d;
  const cLine = col('--color-outline', '#999'), cBox = col('--color-surface', '#fff'), cText = col('--color-on-surface', '#222'),
        cSelf = col('--color-primary', '#6b4f2a'), cFaint = col('--color-on-surface-variant', '#777');
  const font = col('--font-main', 'sans-serif');
  let lines = '', boxes = '';
  Object.values(pos).forEach(p => {
    const n = p.n;
    const link = n.childKey ? pos[n.childKey] : n.parentKey ? pos[n.parentKey] : null;
    if (link){
      const a = n.childKey ? { x: p.x + FTP_BOX_W / 2, y: p.y + FTP_BOX_H } : { x: p.x + FTP_BOX_W / 2, y: p.y };
      const b = n.childKey ? { x: link.x + FTP_BOX_W / 2, y: link.y } : { x: link.x + FTP_BOX_W / 2, y: link.y + FTP_BOX_H };
      const my = (a.y + b.y) / 2;
      lines += `<path d="M${a.x},${a.y} V${my} H${b.x} V${b.y}" fill="none" stroke="${cLine}" stroke-width="1.4"/>`;
    }
    if (n.spouse){ const s = pos[gens[0][0].key]; lines += `<line x1="${s.x}" y1="${s.y + FTP_BOX_H / 2}" x2="${p.x + FTP_BOX_W}" y2="${p.y + FTP_BOX_H / 2}" stroke="${cLine}" stroke-dasharray="4 3"/>`; }
    const person = n.pid ? ftPerson(n.pid) : null;
    const label = String(person ? person.name : n.name);
    const shown = label.length > 20 ? label.slice(0, 19) + '…' : label;
    const stroke = n.self ? cSelf : cLine, sw = n.self ? 2.4 : 1.2;
    boxes += `<g class="ftp-box" ${person ? `data-pid="${esc(person.id)}"` : ''} style="cursor:${person ? 'pointer' : 'default'}">`
      + `<rect x="${p.x}" y="${p.y}" width="${FTP_BOX_W}" height="${FTP_BOX_H}" rx="8" fill="${cBox}" stroke="${stroke}" stroke-width="${sw}"/>`
      + `<text x="${p.x + FTP_BOX_W / 2}" y="${p.y + FTP_BOX_H / 2 + 5}" text-anchor="middle" font-family="${esc(font)}" font-size="14" fill="${person ? cText : cFaint}"${n.self ? ' font-weight="700"' : ''}>${esc(maskDivineNameText(shown))}</text>`
      + `<title>${esc(label)}</title></g>`;
  });
  let extra = '';
  if (forExport){
    extra = `<text x="${W / 2}" y="34" text-anchor="middle" font-family="${esc(font)}" font-size="20" font-weight="700" fill="${cText}">עץ משפחה — ${esc(maskDivineNameText(root.name))}</text>`
      + `<text x="${W / 2}" y="${H - 38}" text-anchor="middle" font-family="${esc(font)}" font-size="11" fill="${cFaint}">${esc(EXPORT_CREDIT.line1)}</text>`
      + `<text x="${W / 2}" y="${H - 20}" text-anchor="middle" font-family="${esc(font)}" font-size="11" fill="${cFaint}">${esc(EXPORT_CREDIT.line2)}</text>`;
  }
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" direction="rtl">`
    + (forExport ? `<rect width="100%" height="100%" fill="${cBox}"/>` : '') + extra + lines + boxes + '</svg>', W, H };
}
function maskDivineNameText(s){ return (typeof maskDivineName === 'function') ? String(maskDivineName(s)).replace(/<[^>]+>/g, '') : s; }

function ftpRender(){
  const ov = document.getElementById('ftPage');
  if (!ov || !ftpState.root) return;
  ov.querySelector('.ftp-title').textContent = '🌳 עץ משפחה מורחב — ' + ftpState.root.name;
  ov.querySelector('.ftp-canvas').innerHTML = ftpSvg(ftpState.root, ftpState.up, ftpState.down, false).svg;
}
function openFamilyTreePage(entry){
  let ov = document.getElementById('ftPage');
  if (!ov){
    ov = document.createElement('div');
    ov.id = 'ftPage';
    ov.innerHTML = `<div class="ftp-bar">
        <button type="button" class="ftp-close">→ חזרה</button>
        <span class="ftp-title"></span>
        <label>דורות למעלה <select class="ftp-up">${[1,2,3,4,5,6,8].map(n => `<option${n === 3 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label>דורות למטה <select class="ftp-down">${[1,2,3,4,5,6,8].map(n => `<option${n === 3 ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <button type="button" class="panel-btn secondary ftp-card">לכרטיס</button>
        <button type="button" class="panel-btn secondary ftp-png">🖼 ייצוא תמונה</button>
        <button type="button" class="panel-btn secondary ftp-pdf">📄 PDF / הדפסה</button>
      </div>
      <div class="ftp-canvas"></div>
      <div class="ftp-foot mini-note">לחיצה על אדם מרכזת עליו את העץ. מסגרת אפורה = אין קישור ודאי (כמה אנשים בשם זה). הייצוא כולל ציון זכויות וקישור לתוסף.</div>`;
    document.body.appendChild(ov);
    ov.querySelector('.ftp-close').addEventListener('click', () => ov.classList.remove('open'));
    ov.querySelector('.ftp-up').addEventListener('change', e => { ftpState.up = +e.target.value; ftpRender(); });
    ov.querySelector('.ftp-down').addEventListener('change', e => { ftpState.down = +e.target.value; ftpRender(); });
    ov.querySelector('.ftp-card').addEventListener('click', () => { ov.classList.remove('open'); if (typeof openEntryDetail === 'function') openEntryDetail(ftpState.root); });
    ov.querySelector('.ftp-png').addEventListener('click', ftpExportPng);
    ov.querySelector('.ftp-pdf').addEventListener('click', ftpExportPdf);
    ov.querySelector('.ftp-canvas').addEventListener('click', ev => {
      const g = ev.target.closest('[data-pid]'); if (!g) return;
      const p = ftPerson(g.dataset.pid); if (p){ ftpState.root = p; ftpRender(); }
    });
  }
  ftpState.root = entry;
  ftpRender();
  ov.classList.add('open');
}

function ftpFileName(){ return 'עץ-משפחה-' + String(ftpState.root.name).replace(/[\\/:*?"<>|\s]+/g, '-'); }
function ftpExportPng(){
  const { svg, W, H } = ftpSvg(ftpState.root, ftpState.up, ftpState.down, true);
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
  const { svg } = ftpSvg(ftpState.root, ftpState.up, ftpState.down, true);
  printRoot.innerHTML = `<div class="print-tree">${svg}</div>`;
  const s = printRoot.querySelector('svg'); if (s){ s.removeAttribute('width'); s.removeAttribute('height'); s.style.width = '100%'; s.style.height = 'auto'; }
  printRoot.appendChild(exportCreditEl());
  runPrintSheet(ftpFileName() + '.pdf');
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
