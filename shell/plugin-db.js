/* #1108 — מסד הספרים של התוסף בתוך קבצי התוסף.
   המסד (SQLite, ״<התוסף> כמפרש״ לאוצריא 0.9.99) נבנה ב-CI ונארז בחבילה כקובץ JS בבסיס 64 שנטען רק בלחיצה
   (fetch של קובץ מקומי אינו עובד ב-WebView של אוצריא). מכאן:
   • ״שמירת המסד למחשב״ — כותב את הקובץ בדיאלוג ״שמור בשם״ (fs.beginBinaryWrite / fs.commitUserFileWrite);
   • ההוראות לצירוף (אין ב-SDK פעולה שמצרפת מסד — רק המשתמש בהגדרות אוצריא);
   • מצב: מצורף? איזו גרסה? יש עדכון? (library.listAttachedDatabases, 0.9.99). העדכונים עצמם — מתוך אוצריא,
     מהמניפסט החתום שב-Release ״db-latest״ (tools/commentary-db/db-update.py).
   הגדרה: window.PLUGIN_DB_CFG = { libId, name, file, script, latest }  — משותף לעינים למקרא וללשון הקודש. */
(function(){
  const C = () => window.PLUGIN_DB_CFG || {};
  const h = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const data = r => (r && r.success !== false) ? (r.data !== undefined ? r.data : r) : null;
  const hasOtz = () => typeof Otzaria !== 'undefined' && Otzaria && typeof Otzaria.call === 'function';
  const toast = (m, t) => { if (hasOtz()) Otzaria.call('notifications.showInApp', { message: m, type: t || 'info' }).catch(() => {}); else alert(m); };

  function loadB64(){
    if (window.PLUGIN_DB_B64) return Promise.resolve(window.PLUGIN_DB_B64);
    return new Promise((ok, bad) => {
      const s = document.createElement('script'); s.src = C().script;
      s.onload = () => window.PLUGIN_DB_B64 ? ok(window.PLUGIN_DB_B64) : bad(new Error('empty'));
      s.onerror = () => bad(new Error('missing'));
      document.head.appendChild(s);
    });
  }

  async function saveDb(){
    const cfg = C();
    let b64;
    try { b64 = await loadB64(); } catch(_){ b64 = null; }
    if (!b64){
      // גרסה שנארזה בלי המסד (פיתוח מקומי) — הקישור הקבוע להורדה.
      if (hasOtz()) Otzaria.call('app.openUrl', { url: cfg.latest }).catch(() => window.open(cfg.latest, '_blank'));
      else window.open(cfg.latest, '_blank');
      return;
    }
    const bin = atob(b64), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const blob = new Blob([u8], { type: 'application/octet-stream' });
    if (!hasOtz()){ const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = cfg.file; a.click(); return; }
    let token = null;
    try {
      const b = data(await Otzaria.call('fs.beginBinaryWrite', { purpose: 'user-file', expectedSize: blob.size }));
      if (!b || !b.uploadUrl) throw new Error('no upload');
      token = b.writeToken;
      const put = await fetch(b.uploadUrl, { method: 'PUT', headers: { 'Content-Type': blob.type }, body: blob });
      if (!put.ok) throw new Error('upload ' + put.status);
      const c = data(await Otzaria.call('fs.commitUserFileWrite', { writeToken: token, suggestedName: cfg.file.replace(/\.db$/, ''), extension: 'db', title: 'שמירת המסד' }));
      token = null;
      if (c && c.cancelled) return;
      toast('המסד נשמר. עכשיו: הגדרות ← ספרייה ← ״מסדי ספרים אישיים״ ← ״הוסף קובץ מסד״.', 'success');
    } catch(e){
      if (token) Otzaria.call('fs.abortBinaryWrite', { writeToken: token }).catch(() => {});
      toast('השמירה אינה זמינה בגרסת אוצריא זו. נפתח קישור להורדה.', 'warning');
      Otzaria.call('app.openUrl', { url: cfg.latest }).catch(() => {});
    }
  }

  async function status(){
    if (!hasOtz()) return null;
    try {
      const r = data(await Otzaria.call('library.listAttachedDatabases', {}));
      const list = Array.isArray(r) ? r : (r && (r.databases || r.items)) || [];
      const id = C().libId;
      return { known: true, db: list.find(d => d && (d.libraryId === id || d.library_id === id || d.id === id)) || null };
    } catch(_){ return { known: false }; }
  }

  async function render(el){
    if (!el) return;
    const cfg = C(), nc = cfg.noteClass || 'mini-note', b1 = cfg.btnClass || 'panel-btn', b2 = cfg.btn2Class || 'panel-btn secondary';
    el.innerHTML = `<div class="plugin-db-card">
      <h4 style="margin:0 0 0.4em;">📚 ״${h(cfg.name)}״ כספר בספריית אוצריא</h4>
      <p class="${nc}" style="margin:0 0 0.5em;">המסד נמצא בתוך קבצי התוסף. מצרפים אותו פעם אחת, ואוצריא מציגה את ״${h(cfg.name)}״ בחלונית המפרשים ליד הפסוקים, ומעדכנת אותו בעצמה כשיוצאת גרסה חדשה (נדרשת אוצריא 0.9.99 ומעלה).</p>
      <div class="plugin-db-status ${nc}" style="margin:0 0 0.5em;">בודק אם המסד מצורף…</div>
      <ol class="${nc}" style="margin:0 1.2em 0.6em;padding:0;">
        <li>״שמירת המסד למחשב״ ובוחרים תיקייה קבועה (לא ״הורדות״, שמתנקה).</li>
        <li>באוצריא: הגדרות ← ספרייה ← ״מסדי ספרים אישיים״ ← ״הוסף קובץ מסד״, ובוחרים את הקובץ.</li>
        <li>זהו. העדכונים מגיעים מתוך אוצריא, בשורת המסד (״בדוק עדכונים״).</li>
      </ol>
      <p style="margin:0;display:flex;gap:0.5em;flex-wrap:wrap;">
        <button type="button" class="${b1} plugin-db-save">💾 שמירת המסד למחשב</button>
        <button type="button" class="${b2} plugin-db-link">⬇ קישור להורדה ישירה</button>
      </p></div>`;
    el.querySelector('.plugin-db-save').addEventListener('click', saveDb);
    el.querySelector('.plugin-db-link').addEventListener('click', () => {
      if (hasOtz()) Otzaria.call('app.openUrl', { url: cfg.latest }).catch(() => window.open(cfg.latest, '_blank')); else window.open(cfg.latest, '_blank');
    });
    const st = el.querySelector('.plugin-db-status'), s = await status();
    if (!s || !s.known) st.textContent = 'אי אפשר לבדוק מכאן אם המסד מצורף (נדרשת אוצריא 0.9.99).';
    else if (!s.db) st.textContent = 'המסד עדיין לא מצורף לאוצריא.';
    else st.textContent = '✓ המסד מצורף' + (s.db.dbVersion ? ' · גרסה ' + s.db.dbVersion : '') + (s.db.updateAvailable ? ' · יש עדכון — עדכנו מהגדרות ← ספרייה ← ״מסדי ספרים אישיים״' : '');
  }

  window.PluginDB = { render, saveDb, status };
})();
