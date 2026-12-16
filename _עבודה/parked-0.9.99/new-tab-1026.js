// #1026 — פתיחה בלשונית נפרדת. הוצא מהחבילה ב-7.3.1: החנות סימנה את 7.2.0–7.3.0 כדורשות אוצריא 0.9.99
// ומשתמשי 0.9.98.3 לא יכלו לעדכן. להחזיר אחרי שאוצריא 0.9.99 תצא — יחד עם allowMultipleInstances במניפסט
// ושתי שורות הכפתור ב-shell/entry-detail.js (ר' git show 9777855).

// ---- 7.2.0 (#1026): פתיחה בלשונית נפרדת של אוצריא (0.9.99: plugin.openSelf עם newTab) ----
// דורש contributes.toolTab.allowMultipleInstances במניפסט. בגרסה ישנה — הודעה במקום פעולה
// (במארח ישן newTab מתעלמים ממנו, והלשונית הראשית הייתה מנווטת — לא רוצים את זה).
// שם הכרטיסייה החדשה: title ב-openSelf, וגם ui.setTabInfo (שם מורכב בזמן ריצה — ר' מלכודת האריזה למעלה).
function ntMsg(t){ Otzaria.call('ui.showMessage', { message: t }).catch(() => {}); }
async function openInNewTab(param, title){
  if (!(window.Otzaria && Otzaria.call)) return false;
  if (!(await appVersionAtLeast(SDK_999))){
    ntMsg('פתיחה בלשונית נפרדת דורשת אוצריא 0.9.99 ומעלה');
    return false;
  }
  const t = String(title || '').slice(0, 60);
  const res = await Otzaria.call('plugin.openSelf', { newTab: true, title: t ? 'עינים · ' + t : undefined, param: Object.assign({ tabTitle: t }, param || {}) }).catch(() => null);
  const ok = !otz999Failed(res) && otz999Data(res) !== false;
  if (!ok) ntMsg('לא ניתן לפתוח לשונית נוספת (אולי כבר פתוחות 10 לשוניות של התוסף)');
  return ok;
}
window.openInNewTab = openInNewTab;

// המופע החדש: שם הלשונית לפי מה שנפתח בה
if (window.Otzaria && Otzaria.on){
  Otzaria.on('plugin.page_opened', (d) => {
    let p = d && d.param; if (typeof p === 'string'){ try { p = JSON.parse(p); } catch(e){ return; } }
    if (!p || !p.tabTitle) return;
    appVersionAtLeast(SDK_999).then(ok => { if (ok) Otzaria.call(['ui', 'setTabInfo'].join('.'), { title: 'עינים · ' + String(p.tabTitle).slice(0, 60) }).catch(() => {}); });
  });
}

// כפתור ״⧉ לשונית נפרדת״ בסרגל המדריך — פותח את המדריך הנוכחי בלשונית חדשה
(function(){
  const bar = document.getElementById('guideViewBar'); if (!bar || !(window.Otzaria && Otzaria.call)) return;
  const b = document.createElement('button'); b.type = 'button'; b.id = 'guideNewTabBtn'; b.className = 'tool-btn';
  b.title = 'פתיחת המדריך בלשונית נפרדת של אוצריא (0.9.99 ומעלה)'; b.setAttribute('aria-label', 'לשונית נפרדת'); b.textContent = '⧉';
  b.addEventListener('click', () => { const c = (typeof currentGuideCat !== 'undefined' && currentGuideCat) ? currentGuideCat : null; if (c && !c.virtual) openInNewTab({ kind: 'guide', catId: c.id }, c.label); else ntMsg('את המסך הזה אי אפשר לפתוח בלשונית נפרדת'); });
  const title = document.getElementById('guideViewTitle'); if (title && title.nextSibling) bar.insertBefore(b, title.nextSibling); else bar.appendChild(b);
})();
