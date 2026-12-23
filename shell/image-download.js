// 7.26.0 (#1178) — הורדת תמונה מהכרטיס, עם הקרדיט בתוך קובץ התמונה.
// הקרדיט והמקור — בדיוק כמו בשדה ״קרדיט לתמונה״ שבכרטיס — מצוירים בפס לבן מתחת לתמונה, ואין אפשרות להוריד בלעדיהם.
// לתמונה שאין לה קרדיט בכרטיס אין הורדה: אי אפשר להפיץ תמונה ברישיון חופשי בלי לתת קרדיט.
// לא מוסיפים ״כל הזכויות שמורות״ (EXPORT_CREDIT.line1): הזכויות בתמונה הן של הצלם, לפי הרישיון.
// שמירה: דיאלוג ״שמור בשם״ של אוצריא (fs.beginBinaryWrite ← העלאה ← fs.commitUserFileWrite, מ-0.9.97); בדפדפן — הורדה רגילה.
// אין להפוך ל-type="module" — scope גלובלי משותף.
const IMG_MADE_BY = 'יוצא על ידי התוסף עינים למקרא';

function wrapCanvasText(ctx, text, max){
  const out = []; let line = '';
  String(text).split(/\s+/).forEach(w => {
    // קישור ארוך מרוחב השורה — נשבר לפי תווים
    while (ctx.measureText(w).width > max){ let k = w.length; while (k > 1 && ctx.measureText(w.slice(0, k)).width > max) k--; if (line){ out.push(line); line = ''; } out.push(w.slice(0, k)); w = w.slice(k); }
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > max){ out.push(line); line = w; } else line = t;
  });
  if (line) out.push(line);
  return out;
}

async function imageWithCredit(src, name, credit){
  const im = new Image(); im.src = src; await im.decode();
  // תמונה קטנה מוגדלת לרוחב 720 כדי שהכיתוב יהיה קריא; גדולה נשארת כמו שהיא
  const W = Math.max(720, im.naturalWidth), k = W / im.naturalWidth, H = Math.round(im.naturalHeight * k);
  const fs = Math.round(W / 34), pad = Math.round(fs * 0.9), font = (b, z) => (b ? 'bold ' : '') + Math.round(fs * (z || 1)) + 'px Heebo, Arial, sans-serif';
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const parts = [[name, font(true, 1.15), 'rtl'], ['קרדיט ומקור התמונה: ' + credit, font(), 'rtl'], [IMG_MADE_BY, font(true), 'rtl'],
    ['חנות התוספים של אוצריא:', font(), 'rtl'], [EXPORT_CREDIT.store, font(), 'ltr'], ['גיטהאב:', font(), 'rtl'], [EXPORT_CREDIT.github, font(), 'ltr']];
  const rows = [];
  parts.forEach(([t, f, dir]) => { x.font = f; wrapCanvasText(x, t, W - pad * 2).forEach(l => rows.push([l, f, dir])); });
  const lh = Math.round(fs * 1.5);
  c.width = W; c.height = H + pad * 2 + rows.length * lh;
  x.fillStyle = 'white'; x.fillRect(0, 0, c.width, c.height);
  x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, W, H);
  x.fillStyle = 'black'; x.textAlign = 'right'; x.textBaseline = 'middle';
  rows.forEach(([l, f, dir], i) => { x.font = f; x.direction = dir; x.fillText(l, W - pad, H + pad + lh * (i + 0.5)); });
  const blob = await new Promise((ok, bad) => c.toBlob(b => b ? ok(b) : bad(new Error('toBlob')), 'image/jpeg', 0.92));
  // הקרדיט גם בתוך נתוני הקובץ (הערת JPEG), לתוכנות שמציגות אותם
  const note = new TextEncoder().encode([name, credit, IMG_MADE_BY, EXPORT_CREDIT.store, EXPORT_CREDIT.github].join(' | ')).slice(0, 65000);
  const head = new Uint8Array([0xFF, 0xD8, 0xFF, 0xFE, (note.length + 2) >> 8, (note.length + 2) & 255]);
  return new Blob([head, note, blob.slice(2)], { type: 'image/jpeg' });
}

async function saveImageFile(blob, name){
  const base = String(name).replace(/["״׳']/g, '').replace(/[\\/:*?<>|()\r\n]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'תמונה';
  if (!hasOtzaria()){ const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = base + '.jpg'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return true; }
  const data = r => { if (!r || r.success === false) throw new Error((r && (r.error && r.error.message || r.error)) || 'אין תשובה'); return r.data !== undefined ? r.data : r; };
  let token = null;
  try {
    const b = data(await Otzaria.call('fs.beginBinaryWrite', { purpose: 'user-file', expectedSize: blob.size })); token = b.writeToken;
    const put = await fetch(b.uploadUrl, { method: 'PUT', headers: { 'Content-Type': blob.type }, body: blob }); if (!put.ok) throw new Error('upload ' + put.status);
    const c = data(await Otzaria.call('fs.commitUserFileWrite', { writeToken: token, suggestedName: base, extension: 'jpg', title: 'שמירת התמונה' })); token = null;
    return !(c && c.cancelled);
  } finally { if (token) Otzaria.call('fs.abortBinaryWrite', { writeToken: token }).catch(() => {}); }
}

function addImageDownloads(container, entry){
  container.querySelectorAll('img[data-dl]').forEach(img => {
    const name = img.dataset.dl, credit = String(img.dataset.credit || '').trim();
    const b = document.createElement('button'); b.type = 'button'; b.className = 'img-dl'; b.textContent = '⬇ הורדת התמונה'; b.title = 'שמירת התמונה למחשב, עם הקרדיט מתחתיה';
    b.addEventListener('click', async ev => {
      ev.preventDefault(); ev.stopPropagation();
      if (!credit){ reportNotify('לתמונה הזאת עוד אין קרדיט בכרטיס, ולכן אי אפשר להוריד אותה.', 'error'); return; }
      b.disabled = true;
      try { if (await saveImageFile(await imageWithCredit(img.src, name, credit), name)) reportNotify('התמונה נשמרה, והקרדיט מתחתיה.', 'success'); }
      catch(e){ reportNotify('התמונה לא נשמרה: ' + (e && e.message || e), 'error'); }
      finally { b.disabled = false; }
    });
    const box = document.createElement('span'); box.className = 'img-dl-box'; img.replaceWith(box); box.append(img, b);
  });
}
