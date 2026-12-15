// 7.2.0 (#1004) — ברירת המחדל חזרה למפה הקודמת (Leaflet); המשותפת בכפתור. 6.19.0 — המפה המשותפת הייתה ברירת המחדל של מפת המקומות (#570, PLAN-3.0 שלב 8, #258).
//
// המפה המשותפת של תוספי אוצריא (MapUI, Hadabadra/Mikvaot shared/map-core) מוצגת במקום מפת Leaflet,
// באותו מקום בעמוד, עם המקומות שמוצגים עכשיו — אחרי החיפוש, הקטגוריות וסינון התקופות (map-layers.js).
// מפת Leaflet נשארת זמינה בלחיצה אחת ("מפה קלאסית") בשביל מה שעוד אין במפה המשותפת: לוויין ואריחי OSM מקומיים.
// הבחירה נשמרת (localStorage "eyes-map-engine": unified / classic). Leaflet נבנה תמיד — הוא מקור הסינון.
//
// הקבצים guides/_shared/map/*.js הם העתק של המקור המשותף — לא עורכים אותם כאן; מסנכרנים ב-tools/sync-shared-map.sh.
(function(){
  'use strict';
  if (typeof L === 'undefined') return;
  const SELF = 'com.chadbedera.madaeihatanach';
  const REPO = 'https://github.com/Hadabadra/madaei-hatanach';
  const KEY = 'eyes-map-engine';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  // הבסיס העולמי של עינים למקרא (data/geo-basemap.js) מוגדר כ-const NE_DATA; המפה המשותפת קוראת window.NE_DATA
  function shareBasemap(){ try { if (!window.NE_DATA && typeof NE_DATA !== 'undefined') window.NE_DATA = NE_DATA; } catch(e){} }

  const online = () => (typeof isOnline !== 'undefined') ? !!isOnline : navigator.onLine !== false;
  const O = () => window.Otzaria;
  const call = (m, p) => { const o = O(); return o && o.call ? o.call(m, p) : Promise.reject(new Error('no-otzaria')); };
  const openLink = u => { const o = O(); if (o && o.call) o.call('app.openUrl', { url: u }).catch(() => {}); else window.open(u, '_blank', 'noopener'); };

  // 7.2.0 (#1004): ברירת המחדל — המפה הקודמת (Leaflet, ״יותר יפה״); המפה החדשה בכפתור 🌐 שבפינת המפה.
  // פעם אחת לכולם: איפוס לקלאסית; אחר כך הבחירה של המשתמש נשמרת כרגיל.
  let engine = 'classic';
  try {
    if (!localStorage.getItem(KEY + '-720')){ localStorage.setItem(KEY + '-720', '1'); localStorage.setItem(KEY, 'classic'); }
    if (localStorage.getItem(KEY) === 'unified') engine = 'unified';
  } catch(e){}
  const saveEngine = () => { try { localStorage.setItem(KEY, engine); } catch(e){} };

  const CSS = `
.eyes-uni-inline{display:flex;flex-direction:column;gap:.4em;min-height:26em;box-sizing:border-box}
.eyes-uni-inline[hidden]{display:none}
.eyes-uni-bar{display:flex;align-items:center;gap:.4em;flex-wrap:wrap}
.eyes-uni-bar .eu-n{opacity:.75;font-size:.85em;white-space:nowrap}
.eyes-uni-per{display:flex;gap:.3em;flex-wrap:wrap;flex:1 1 auto;min-width:0}
.eyes-uni-inline button.eu{font:inherit;font-size:.85em;cursor:pointer;border:0;border-radius:var(--radius-pill, 2em);padding:.3em .8em;background:var(--color-surface-container-high);color:var(--color-on-surface)}
.eyes-uni-inline button.eu[aria-pressed="true"]{background:var(--color-secondary-container);color:var(--color-on-secondary-container);font-weight:600}
.eyes-uni-inline button.eu.eu-classic{background:transparent;text-decoration:underline;text-underline-offset:.2em}
.eyes-uni-map{flex:1 1 auto;min-height:0;position:relative;border-radius:var(--radius-md, .7em);overflow:hidden}
.leaflet-bar.eyes-uni-btn a{display:flex;align-items:center;justify-content:center;cursor:pointer}
.leaflet-bar.eyes-uni-btn svg{width:1.2em;height:1.2em}`;
  function css(){ if (document.getElementById('eyes-uni-css')) return; const st = document.createElement('style'); st.id = 'eyes-uni-css'; st.textContent = CSS; document.head.append(st); }

  // המקומות שמוצגים עכשיו במפת Leaflet (אחרי חיפוש, קטגוריות ותקופות)
  function currentPoints(){
    if (typeof allMarkers === 'undefined' || !Array.isArray(allMarkers) || typeof markerLayer === 'undefined' || !markerLayer) return [];
    const D = window.DATA || (typeof DATA !== 'undefined' ? DATA : []);
    const cats = (typeof CATS !== 'undefined' && Array.isArray(CATS)) ? CATS : (Array.isArray(window.CATS) ? window.CATS : []);
    const out = [];
    allMarkers.forEach(rec => {
      if (!markerLayer.hasLayer(rec.marker)) return;
      const item = D[rec.idx]; if (!item || !item.methods) return;
      const m = item.methods[rec.mi]; if (!m || !m.geo) return;
      const cat = (cats.find(c => c.id === item.cat) || {}).label || '';
      out.push({ id: rec.idx + ':' + rec.mi, lat: +m.geo[0], lon: +m.geo[1], name: item.name,
        sub: [cat, item.methods.length > 1 ? m.label : '', m.confidence].filter(Boolean).join(' · ') });
    });
    return out;
  }

  function periodBar(){
    const P = window.eyesPeriods; if (!P) return '';
    return P.list.map(p => `<button type="button" class="eu" data-eu-per="${esc(p.id)}" aria-pressed="${P.isOn(p.id)}" title="${P.count(p.id)} מקומות">${esc(p.label)}</button>`).join('')
      + `<button type="button" class="eu" data-eu-all="1">${P.allOn() ? 'נקה' : 'הכול'}</button>`;
  }

  const leafletEl = () => document.getElementById('worldMap');
  function box(){
    const lf = leafletEl(); if (!lf) return null;
    let b = lf.previousElementSibling;
    if (b && b.classList.contains('eyes-uni-inline')) return b;
    css();
    b = document.createElement('div'); b.className = 'eyes-uni-inline'; b.hidden = true;
    b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'מפת המקומות — המפה המשותפת');
    // אותו מקום ואותו גובה כמו מפת Leaflet (בעמוד הראשי היא בתוך רשת הכרטיסים)
    b.style.gridColumn = '1/-1';
    b.style.height = lf.style.height || ((lf.offsetHeight || 540) + 'px');
    b.innerHTML = `<div class="eyes-uni-bar"><span class="eu-n"></span><div class="eyes-uni-per"></div>
      <button type="button" class="eu eu-classic" data-eu-classic="1" title="מפת Leaflet: לוויין, אריחי OSM מקומיים ואשכולות">מפה קלאסית (לוויין)</button></div>
      <div class="eyes-uni-map"></div>`;
    b.addEventListener('click', e => {
      if (e.target.closest('[data-eu-classic]')) return setEngine('classic');
      const P = window.eyesPeriods; if (!P) return;
      const p = e.target.closest('[data-eu-per]'); if (p){ P.toggle(p.dataset.euPer); return render(); }
      if (e.target.closest('[data-eu-all]')){ P.setAll(!P.allOn()); return render(); }
    });
    lf.parentNode.insertBefore(b, lf);
    return b;
  }

  // view: { selectedId } או { center:[lat,lon], zoom }
  function render(view){
    const b = box(); if (!b || b.hidden || !window.MapUI || !window.MapUI.mount) return;
    shareBasemap();
    const pts = currentPoints();
    b.querySelector('.eyes-uni-per').innerHTML = periodBar();
    b.querySelector('.eu-n').textContent = pts.length + ' מקומות';
    const el = b.querySelector('.eyes-uni-map');
    const v = view || {};
    window.MapUI.mount(el, {
      self: SELF, tab: true, online: online(), call, openLink,
      points: pts, layerId: 'eyes-places', glyph: 'ת', layerName: 'מקומות מהתנ״ך ומחז״ל',
      selectedId: v.selectedId || null, center: v.center || null, zoom: v.zoom,
      pickLabel: 'לכרטיס המלא', onPick: id => openCard(id),
      repo: REPO, issueUrl: REPO + '/issues/new?title=' + encodeURIComponent('מפת המקומות: '),
      guide: [{ t: 'מפת המקומות', d: 'זו המפה המשותפת של תוספי אוצריא. מוצגים המקומות לפי החיפוש, הקטגוריות והתקופות (בשורה שמעל המפה). לחיצה על מקום פותחת כרטיס קצר, ו"לכרטיס המלא" פותח את הערך. לוויין ואריחי OSM מקומיים נמצאים ב"מפה קלאסית".' }]
    });
  }
  function openCard(id){
    const idx = parseInt(String(id).split(':')[0], 10);
    const D = window.DATA || (typeof DATA !== 'undefined' ? DATA : []);
    const full = document.querySelector('.eyes-uni-map.mu-full'); if (full) full.classList.remove('mu-full');
    if (D[idx] && typeof openModal === 'function') openModal(D[idx]);
  }

  // מחליף בין המפה המשותפת למפת Leaflet באותו מקום בעמוד
  let pending = null;
  function apply(view){
    view = view || pending; pending = null;
    const lf = leafletEl(); if (!lf) return;
    const b = box(); if (!b) return;
    const uni = engine === 'unified' && !!(window.MapUI && window.MapUI.mount);
    b.hidden = !uni; lf.style.display = uni ? 'none' : '';
    if (uni) return render(view);
    if (typeof worldMap !== 'undefined' && worldMap) setTimeout(() => { try { worldMap.invalidateSize(); if (typeof fitAllMarkers === 'function') fitAllMarkers(); } catch(e){} }, 60);
  }
  function setEngine(e){ engine = e; saveEngine(); apply(); }
  window.eyesMapEngine = { get: () => engine, set: setEngine };

  // כרטיס מקום → "הצגה במפה" (shell/entry-detail.js): במפה המשותפת בוחרים את הנקודה
  window.eyesUnifiedFocus = function(lat, lng){
    if (engine !== 'unified') return false;
    const b = box(); if (!b || b.hidden) return false;
    const p = currentPoints().find(x => Math.abs(x.lat - lat) < 1e-6 && Math.abs(x.lon - lng) < 1e-6);
    render(p ? { selectedId: p.id } : { center: [lat, lng], zoom: 3 });
    b.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  };
  // תוסף אחר ביקש לפתוח את המפה במקום מסוים (map-layers.js)
  window.eyesUnifiedCenter = function(lat, lon){
    if (engine !== 'unified') return false;
    const b = box(); if (!b) return false;
    if (b.hidden){ pending = { center: [lat, lon], zoom: 3 }; return true; }
    render({ center: [lat, lon], zoom: 3 });
    return true;
  };

  // סינון חדש (חיפוש, קטגוריות, תקופות) — מציירים מחדש, לא בכל הקשה
  let rt = 0;
  if (typeof window.updateMapFilter === 'function'){
    const base = window.updateMapFilter;
    window.updateMapFilter = function(){ const r = base.apply(this, arguments); clearTimeout(rt); rt = setTimeout(() => { const b = engine === 'unified' && box(); if (b && !b.hidden) render(); }, 250); return r; };
  }

  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';
  function addControl(){
    if (typeof worldMap === 'undefined' || !worldMap) return false;
    if (worldMap._eyesUni) return true; worldMap._eyesUni = true;
    const Ctl = L.Control.extend({ options: { position: 'topleft' }, onAdd(){
      const div = L.DomUtil.create('div', 'leaflet-bar eyes-uni-btn');
      const a = L.DomUtil.create('a', '', div); a.href = '#'; a.title = 'מעבר למפה החדשה — המפה המשותפת לתוספי אוצריא: מצבי תצוגה (מפה, כדור הארץ, רחובות), סיבוב, מסך מלא, סינון תקופות בתוך המפה, ושכבות של תוספים אחרים (מקוואות, גבולות עירוב, כיוון תפילה). אפשר לחזור למפה זו בכל עת'; a.setAttribute('aria-label', 'המפה המשותפת'); a.innerHTML = ICON;
      L.DomEvent.disableClickPropagation(div);
      L.DomEvent.on(a, 'click', L.DomEvent.stop).on(a, 'click', () => setEngine('unified'));
      return div;
    }});
    worldMap.addControl(new Ctl());
    apply();
    return true;
  }
  if (typeof window.initWorldMap === 'function'){ const base = window.initWorldMap; window.initWorldMap = function(){ const r = base.apply(this, arguments); try { addControl(); } catch(e){} return r; }; }
  let tries = 0;
  (function wait(){ if (addControl()) return; setTimeout(wait, ++tries < 60 ? 150 : 600); })();
})();
