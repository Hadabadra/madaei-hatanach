// 7.17.0 (#1124) — הגשר של ״אחת שאלתי״ במצב הקריאה: שם שעינים למקרא לא מכיר נבדק במכלול דרך הגשר.
// הגשר הוא תוכנה מקומית (127.0.0.1:47917–47921, docs/BRIDGE_API.md בריפו achat-shaalti). כשהוא לא פועל — שום דבר
// לא משתנה. החיבור הראשון דורש אישור בחלון שהגשר פותח, ולכן הוא נעשה רק בלחיצה על הכפתור, לא מעצמו.
(function(){
  'use strict';
  const PORTS = [47917, 47918, 47919, 47920, 47921], TOKEN_KEY = 'achat_bridge_token';
  const MAX_MS = 120000; // התקרה של אוצריא ל-network.fetchStream. ערך גבוה ממנה נדחה מיד, לפני שהבקשה יוצאת (7.23.1)
  let port = 0, token = null, tokenRead = false, checkedAt = 0, pairing = null, needUpdate = false;
  const cache = new Map();
  const err = (code, msg) => Object.assign(new Error(msg), { code });

  async function stream(p, path, opts){
    if (!(window.Otzaria && Otzaria.call)) throw err('unavailable', 'אוצריא אינה זמינה');
    const headers = Object.assign({ 'X-Otzaria-Bridge': '1' }, opts.headers || {});
    const q = { url: 'http://127.0.0.1:' + p + path, method: opts.method || 'POST', headers, timeoutMs: Math.min(opts.ms || 20000, MAX_MS) };
    if (q.method === 'POST'){ headers['Content-Type'] = 'application/json; charset=utf-8'; q.body = JSON.stringify(opts.body || {}); }
    let it = Otzaria.call('network.fetchStream', q);
    if (it && typeof it.then === 'function' && !it[Symbol.asyncIterator]) it = await it;
    if (it && it.data && it.data[Symbol.asyncIterator]) it = it.data;
    if (!it || !it[Symbol.asyncIterator]) throw err('unreachable', 'אין חיבור לגשר');
    let text = '';
    for await (const c of it) if (c && c.type === 'data' && typeof c.body === 'string') text += c.body;
    let j = null; try { j = JSON.parse(text); } catch(e){ throw err('bad_response', 'תשובה לא תקינה מהגשר'); }
    if (j.ok) return j.data;
    throw err((j.error && j.error.code) || 'internal', (j.error && j.error.message) || 'שגיאת גשר');
  }
  const hex = b => Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
  // הגשר מוכיח שהוא מכיר את המפתח לפני שהמפתח נשלח אליו (Pairing.Proofs) — תוכנה אחרת על אותו פורט לא תקבל אותו
  async function proves(info, nonce){
    if (!token || !info.proofs) return false;
    if (!(window.crypto && crypto.subtle)) return true;
    const enc = new TextEncoder(), sha = hex(await crypto.subtle.digest('SHA-256', enc.encode(token))).toUpperCase();
    const key = await crypto.subtle.importKey('raw', enc.encode(sha), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const want = hex(await crypto.subtle.sign('HMAC', key, enc.encode(nonce)));
    return Object.values(info.proofs).some(v => String(v).toLowerCase() === want);
  }
  let paired = false;
  async function probe(force){
    if (!force && Date.now() - checkedAt < 60000) return !!port;
    checkedAt = Date.now();
    if (!tokenRead){ tokenRead = true; try { const v = await storageGet(TOKEN_KEY); if (typeof v === 'string' && v.length >= 32) token = v; } catch(e){} }
    const nonce = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    const found = await Promise.all(PORTS.map(p => stream(p, '/health', { method: 'GET', ms: 2500, headers: { 'X-Otzaria-Challenge': nonce } }).then(d => d && d.name === 'otzaria-bridge' ? { p, d } : null, () => null)));
    const f = found.find(Boolean); port = f ? f.p : 0;
    paired = f ? await proves(f.d, nonce).catch(() => false) : false;
    return !!port;
  }
  function connect(){
    if (pairing) return pairing;
    pairing = (async () => {
      if (!await probe(true)) throw err('unreachable', '״אחת שאלתי״ אינה פועלת במחשב הזה');
      if (paired) return true;
      const d = await stream(port, '/pair/request', { body: { client: 'einayim-lamikra', name: 'עינים למקרא' }, ms: MAX_MS });
      token = d.token; paired = true; try { await storageSet(TOKEN_KEY, token); } catch(e){}
      return true;
    })().finally(() => { pairing = null; });
    return pairing;
  }
  // הפתיחה של הערך במכלול, או null כשאין ערך כזה
  async function lookup(title){
    const k = String(title || '').trim(); if (!k || !port || !paired || needUpdate) return null;
    if (cache.has(k)) return cache.get(k);
    const p = stream(port, '/web/wiki', { body: { site: 'hamichlol', kind: 'summary', title: k }, headers: { 'X-Otzaria-Token': token } })
      .then(d => d && String(d.extract || '').trim() ? d : null)
      .catch(e => {
        if (e.code === 'not_found'){ if (/נקודת קצה/.test(e.message)) needUpdate = true; return null; }
        cache.delete(k); if (e.code === 'unpaired') paired = false; return null;
      });
    cache.set(k, p); return p;
  }
  // 7.23.0 (#1146): מצב החיבור וכפתור בהגדרות. הצימוד נעשה רק בלחיצה, ואחריו עינים מופיע ברשימת התוספים המצומדים
  let painting = false;
  async function paintSettings(){
    const st = document.getElementById('setAchatState'), b = document.getElementById('setAchatBtn'); if (!st || !b || painting) return;
    painting = true;
    try {
      await probe(true).catch(() => false);
      b.hidden = !!paired; b.disabled = false; b.textContent = port ? 'חיבור' : 'בדיקה חוזרת';
      st.textContent = paired ? 'מחובר ✓ — ״עינים למקרא״ מופיע ב״אחת שאלתי״ ברשימת התוספים המצומדים.'
        : port ? '״אחת שאלתי״ פועלת, אבל עינים עדיין לא מחובר אליה. לוחצים ״חיבור״ ומאשרים בחלון שייפתח במחשב.'
        : '״אחת שאלתי״ אינה פועלת כרגע במחשב הזה.';
    } finally { painting = false; }
  }
  { const b = document.getElementById('setAchatBtn'); if (b) b.addEventListener('click', async () => {
      const st = document.getElementById('setAchatState');
      if (!port) return paintSettings();
      b.disabled = true; st.textContent = 'ממתין לאישור בחלון של ״אחת שאלתי״…';
      try { await connect(); await paintSettings(); } catch(e){ st.textContent = 'החיבור לא הושלם: ' + (e.message || e); b.disabled = false; } }); }
  window.AchatBridge = { paintSettings, probe, connect, lookup, get running(){ return !!port; }, get paired(){ return paired; }, get needUpdate(){ return needUpdate; } };
})();
