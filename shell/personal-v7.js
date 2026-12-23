// 7.0.0 (#968) — האזור האישי: לשונית ״אודות״ עם הסבר נרחב על התוסף, ולשונית ״עמוד הכניסה״.
// #970 — ״כל הזכויות שמורות״ בתוסף עצמו (בלשונית אודות), לא רק בייצוא. נטען אחרי shell/personal.js.

// עמוד הפתיחה נמחק מה-DOM אחרי הטעינה (shell/splash.js) — שומרים עותק כדי להציג אותו שוב מהלשונית
const HB_SPLASH_HTML = (document.getElementById('hbSplash') || {}).outerHTML || '';

function renderPersonalAbout(){
  const ver = typeof EMBEDDED_PLUGIN_VERSION !== 'undefined' ? EMBEDDED_PLUGIN_VERSION : '';
  const guides = (typeof CATEGORIES !== 'undefined' ? CATEGORIES : []).map(c => (c.icon || '') + ' ' + esc(c.label)).join(' · ');
  const st = EXPORT_CREDIT.store, gh = EXPORT_CREDIT.github;
  personalBody.insertAdjacentHTML('beforeend', `<div class="p-about">
  <h2 style="margin-top:0;">ℹ️ אודות ${esc(PLUGIN_DISPLAY_NAME)}${ver ? ' <span class="muted" style="font-size:0.7em;">גרסה ' + esc(ver) + '</span>' : ''}</h2>
  <p>${esc(PLUGIN_DISPLAY_NAME)} הוא תוסף לאוצריא שמלווה את הלימוד בתנ״ך, במשנה ובתלמוד: כשפוגשים בפסוק או בדף שם של אדם, מקום, בעל חיים, צמח, אבן, כלי או מטבע — אפשר לראות מיד מי הוא או מה הוא, איפה עוד הוא נזכר, ומה אמרו עליו חז״ל והמפרשים.</p>
  <h3>המדריכים</h3>
  <p>${guides}</p>
  <p>כל מדריך בנוי מקטגוריות, ובכל קטגוריה כרטיסים. בכרטיס: הפסוקים או המשניות שבהם הערך נזכר, ההסברים והזיהויים בצירוף מקורותיהם, קישורים לערכים קשורים במדריכים האחרים, ולפעמים ציור, מפה או תמונה ברישיון חופשי. מדריכים ייעודיים למסכתות ולספרים (שבת, עירובין, יומא, מנחות, זבחים, יחזקאל, שמות ועוד) מסדרים את הכרטיסים לפי הדף או הפרק.</p>
  <h3>זיהוי בזמן הלימוד</h3>
  <p>מסמנים מילה או פסקה בקורא של אוצריא ובוחרים ״זיהוי בעינים למקרא״ (בתפריט הלחיצה הימנית או בכפתור שבסרגל) — והתוסף מציג את הערכים שנמצאו בה. בהגדרות אפשר לבחור אם לזהות אוטומטית עם הסימון, ואילו כפתורים יופיעו באוצריא.</p>
  <h3>שנות דור ודור, ערך היום ועוד</h3>
  <p>״שנות דור ודור״ מסדר את התקופות מבריאת העולם ועד סוף ימי הגאונים, עם כרטיס לכל מאורע ולכל מלחמה — ובו המנהיג, המלכים, הנביאים והאויבים של אותה שנה. ״ערך היום״ מציג את מה שאירע בתאריך העברי של היום. יש גם עץ משפחה, מפה, מחשבון מטבעות ומידות, וייצוא כרטסת למגיד שיעור.</p>
  <h3>עינים למקרא כמפרש על הפסוקים</h3>
  <p>מאוצריא 0.9.99 אפשר לראות את ערכי התוסף בחלונית המפרשים של כל פסוק, כ״עינים למקרא על <ספר>״: לכל פסוק — האישים, המקומות, בעלי החיים, הצמחים והחפצים שבו. מורידים את <a href="https://github.com/Hadabadra/madaei-hatanach/releases/latest/download/einayim-lamikra.db" target="_blank" rel="noopener">קובץ המסד einayim-lamikra.db</a> (מתעדכן בכל גרסה), ובאוצריא: הגדרות ← ספרייה ← ״מסדי ספרים אישיים״ ← ״הוסף קובץ מסד״.</p>
  <div id="pAboutDb" style="margin:0.6em 0;"></div>
  <h3>לשון הקודש</h3>
  ${window.MHKliPaused ? '<p>מושהה לבדיקה.</p>' : `
  <p>פירוש וניתוח של מילים, בתוך עינים: ב״מבט כולל״ ארבע עמודות מקבילות — מילים, לועזיות, נרדפות וכללי הדקדוק — ובלשוניות שלצידו שורשים, ספרי הדקדוק, ניתוח פסוק, מועדפים והיסטוריה. לחיצה על מילה פותחת את הכרטיס שלה בצד.</p>
  <p>המקורות: מאגר המילון של פרויקט כליקודש, ספר השרשים לרד״ק, אוצר לעזי רש״י, נרדפות מיאיר אור ומהכרמל למלבי״ם, ורשימות מילים ממילוג, מוויקימילון ומהאקדמיה ללשון; המקור כתוב ליד כל פירוש. זיהוי השורש והבניין אוטומטי ועלול לטעות. אפשר גם להוריד את <a href="https://github.com/Hadabadra/KLI-MULON/releases/download/db-latest/leshon-hakodesh.db" target="_blank" rel="noopener">מסד הפירושים לתנ״ך</a>, ולצרף אותו לאוצריא כמפרש.</p>
  <details class="p-kli-log"><summary>יומן השינויים של לשון הקודש</summary><div id="pKliLog"><p class="mini-note">טוען…</p></div></details>`}
  <h3>עדכונים</h3>
  <p>גרסה חדשה יוצאת מיד <a href="https://github.com/Hadabadra/madaei-hatanach/releases" target="_blank" rel="noopener">בגיטהאב</a>. כדי לא להכביד, לחנות התוספים היא עולה אוטומטית פעמיים בשבוע, בימים ראשון ורביעי, ורק אם היה עדכון; תיקון דחוף עולה מיד. הקצב תלוי גם בשאר המפתחים. מי שרוצה את החדש ביותר מוריד מגיטהאב, והתוסף מודיע כשיש שם גרסה חדשה ומה נוסף בה.</p>
  <h3>מקורות ונאמנות</h3>
  <p>המקורות הם התנ״ך, דברי חז״ל והמפרשים, וספרי עזר שבספריית אוצריא. כל ציטוט נבדק מול הנוסח. מידע שלא היה אפשר לאמת — נכנס ומסומן ״לא אומת״, כדי שמי שמכיר יוכל לתקן; מראה מקום או ציטוט לא נכתבים אם לא נמצאו בפועל. הנתונים נכתבו בסיוע בינה מלאכותית, ולכן חשוב מאוד לדווח על כל טעות.</p>
  <h3>עריכה, דיווח ושיתוף</h3>
  <p>בכל כרטיס אפשר להציע עריכה, להוסיף סימנייה, להדפיס ולייצא. דיווח על טעות או הצעה נשלחים למפתחים מלשונית ״דיווחים ומשוב״. קוד המקור פתוח בגיטהאב, וכל מי שרוצה לעזור בפיתוח מוזמן להצטרף.</p>
  <p><button type="button" class="panel-btn" data-store-plugin-url="${esc(st)}" id="pAboutStore">🛒 התוסף בחנות התוספים</button>
     <button type="button" class="panel-btn secondary" id="pAboutGh">GitHub — קוד המקור</button></p>
  <p class="p-copy">${esc(EXPORT_CREDIT.line1)}<br>להורדת התוסף: <a href="${esc(st)}" target="_blank" rel="noopener">חנות התוספים של אוצריא</a> · <a href="${esc(gh)}" target="_blank" rel="noopener">GitHub</a><br>
  <b>מפתח ראשי:</b> חד בדרא (Hadabadra). <b>מפתחים משניים:</b> חיים אליעזר שלמה, ושותפים נוספים בגיטהאב. הטקסטים נכתבו ונערכו בסיוע בינה מלאכותית.</p>
  <h3>קרדיטים</h3>
  <ul class="p-credits">
    <li>ספר ״סדר הדורות״ (ר׳ יחיאל היילפרין), ״סדר עולם רבה״, ״אגרת רב שרירא גאון״ וכל ספרי העזר — מתוך <a href="https://github.com/Sivan22/otzaria-library" target="_blank" rel="noopener">ספריית אוצריא</a>.</li>
    <li>שנות המאורעות לפי הפסוקים — «קורא הדורות» בתוסף <a href="https://otzaria.org/plugins/6ad5db0ee10acf2cfe1d42cb" target="_blank" rel="noopener">«המקרא כמסורה»</a> (Bshlomecha).</li>
    <li>חלק מהביוגרפיות — התוסף <a href="https://otzaria.org/plugins/6a3b41de42427e3be09afcba" target="_blank" rel="noopener">״ביוגרפיות״</a> (יאיר דניאל).</li>
    <li>מנוע שמות הקודש — התוסף ״שומר השם״, ברשות מחברו.</li>
    <li>נוסחי המקורות לבדיקת הציטוטים — <a href="https://www.sefaria.org" target="_blank" rel="noopener">ספריא</a>; תמונות ברישיון חופשי — <a href="https://commons.wikimedia.org" target="_blank" rel="noopener">ויקישיתוף</a> ו-Openverse, עם קרדיט בכל תמונה.</li>
    <li>מפות — OpenStreetMap ותורמיו; מפות אופליין — Planetiler/OpenMapTiles.</li>
  </ul>
</div>`);
  const open = url => { if (window.hbOpenExternal) return window.hbOpenExternal(url); try { if (window.Otzaria && Otzaria.call) return Otzaria.call('app.openUrl', { url }); } catch(_){} window.open(url, '_blank'); };
  personalBody.querySelectorAll('.p-about a[href^="http"]').forEach(a => a.addEventListener('click', ev => { ev.preventDefault(); open(a.href); }));
  const kl = personalBody.querySelector('.p-kli-log');
  if (kl) kl.addEventListener('toggle', () => { const box = document.getElementById('pKliLog'); if (!kl.open || box.dataset.ok) return; box.dataset.ok = '1';
    const put = () => { box.innerHTML = window.KK_CHANGELOG || '<p>היומן אינו זמין.</p>'; box.querySelectorAll('[data-url]').forEach(a => a.addEventListener('click', ev => { ev.preventDefault(); open(a.dataset.url); })); };
    if (window.KK_CHANGELOG) return put(); const sc = document.createElement('script'); sc.src = 'kli/data/changelog.js'; sc.onload = put; sc.onerror = put; document.head.appendChild(sc); });
  const sb = document.getElementById('pAboutStore'); if (sb) sb.addEventListener('click', () => open(st));
  if (window.PluginDB) PluginDB.render(document.getElementById('pAboutDb'));   // #1108 — המסד בתוך קבצי התוסף
  const gb = document.getElementById('pAboutGh'); if (gb) gb.addEventListener('click', () => open(gh));
}

function renderPersonalSplash(){
  personalBody.appendChild(sectionHead('🎴 עמוד הכניסה', ''));
  personalBody.insertAdjacentHTML('beforeend', `<div class="p-about">
  <p>עמוד הכניסה מוצג לרגע בכל פתיחה של התוסף, עד שכל המדריכים נטענים: הסמלים של כל המדריכים, פסוק, והסבר קצר על חשיבות התוסף. לחיצה על העמוד סוגרת אותו מיד.</p>
  <p><button type="button" class="panel-btn" id="pShowSplash">הצגת עמוד הכניסה עכשיו</button></p></div>`);
  const b = document.getElementById('pShowSplash');
  if (b) b.addEventListener('click', () => {
    if (!HB_SPLASH_HTML || document.getElementById('hbSplash')) return;
    document.body.insertAdjacentHTML('beforeend', HB_SPLASH_HTML);
    const el = document.getElementById('hbSplash');
    const close = () => { el.classList.add('out'); setTimeout(() => { try { el.remove(); } catch(_){} }, 700); };
    const ld = el.querySelector('.vs-loading'); if (ld) ld.textContent = 'לחיצה סוגרת את העמוד';
    el.addEventListener('click', close);
    setTimeout(close, 12000);
  });
}

(function(){
  const _render = renderPersonalBody;
  renderPersonalBody = function(){
    if (activePersonalTab === 'about' || activePersonalTab === 'splash'){
      returnSettingsPanel();
      personalBody.innerHTML = '';
      return activePersonalTab === 'about' ? renderPersonalAbout() : renderPersonalSplash();
    }
    return _render.apply(this, arguments);
  };
})();
