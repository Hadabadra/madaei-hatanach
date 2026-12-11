// 6.31.0 (#952) — סגירת עמוד הפתיחה: אחרי שכל הסקריפטים נטענו (הקובץ האחרון ב-index.html) ו-load,
// ולא לפני שנייה וחצי, כדי שלא יהבהב. לחיצה על העמוד סוגרת מיד. אין להפוך ל-type="module".
(function(){
  const el = document.getElementById('hbSplash'); if (!el) return;
  const t0 = (window.performance && performance.timing && performance.timing.navigationStart) || Date.now();
  let done = false;
  const close = () => { if (done) return; done = true; el.classList.add('out'); setTimeout(() => { try { el.remove(); } catch(_){} }, 700); };
  const later = () => setTimeout(close, Math.max(0, 1500 - (Date.now() - t0)));
  el.addEventListener('click', close);
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
  setTimeout(close, 15000);   // ביטחון: לעולם לא נשאר תקוע
})();
