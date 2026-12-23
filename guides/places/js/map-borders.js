// 7.25.0 (#1177, #1027) — קווי ״גבולות הארץ״ על מפת המקומות.
// הקווים מחברים את נקודות הציון שבמדריך עצמו (שדה geo בכרטיסים) ואינם לקוחים מתוסף אחר. הם משוערים, ללימוד בלבד.
// הכרטיסים: tools/borders/add-borders.py (השדה borderLines = המזהים שכאן). קווי השיטות — בתוסף ״גבולות הארץ״.
(function(){
  'use strict';
  if (typeof L === 'undefined') return;
  const SOUTH = [[31.03,35.43],[30.9091,35.1316],[30.6547,34.4147],[30.7,34.33],[31.13,33.80]];
  const JORDAN = [[32.85,35.65],[32.70,35.58],[32.31,35.56],[31.77,35.55],[31.45,35.48],[31.03,35.43]];
  const EAST = [[34.23,37.24],[32.85,35.65]];
  const EUPHRATES = [[37.05,37.88],[36.83,38.02],[36.40,38.17],[35.90,38.40],[35.93,39.02],[35.33,40.15],[34.45,40.93],[34.37,41.98],[33.64,42.83],[33.35,43.78]];
  const LINES = [
    { id:'massei', c:'#B03A2E', t:'פרשת מסעי — הצפון לפי הגמרא ורש״י', p:[SOUTH, JORDAN, [[36.35,35.80],[36.20,36.16],[34.3151,36.9253],[34.23,37.24]], EAST] },
    { id:'massei2', c:'#CA6F1E', t:'פרשת מסעי — צפון מצומצם (לא אומת)', d:'8 6', p:[[[34.30,35.66],[34.19,36.35],[34.3151,36.9253],[34.23,37.24]]] },
    // מקור: ר״ש סירילאו, ירושלמי שביעית ו, א — הר ההר = הרי טריפולי, לבוא חמת = חמת. רק הקטע ששני קצותיו מפורשים אצלו
    { id:'rashas', c:'#8E6C1F', t:'הצפון לפי ר״ש סירילאו — מטריפולי לחמת', d:'12 4', p:[[[34.30,35.66],[35.135,36.755]]] },
    { id:'bavel', c:'#1F618D', t:'עולי בבל — הגבול הצפוני', p:[[[33.05,35.10],[33.25,35.69]]] },
    { id:'yam', c:'#148F77', t:'הניסין שבים — חוט מתוח', d:'3 7', p:[[[36.35,35.80],[31.13,33.80]]] },
    { id:'havtacha', c:'#7D3C98', t:'ההבטחה — מנהר מצרים ועד הפרת', p:[EUPHRATES, [[31.05,32.55],[30.60,31.75],[30.05,31.25]]] },
    { id:'yechezkel', c:'#5D6D1E', t:'יחזקאל — לעתיד לבוא', d:'10 5 2 5', p:[[[30.81,35.25],[30.6547,34.4147],[31.13,33.80]], [[34.3151,36.9253],[34.23,37.24]], EAST, JORDAN] },
    { id:'perat', c:'#34495E', t:'סוריא ומלכות שלמה — עד הפרת', d:'2 6', p:[EUPHRATES] }
  ];
  const KEY = 'eyes-map-borders';
  let on = new Set();
  try { const s = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(s)) on = new Set(s); } catch(e){}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...on])); } catch(e){} };
  let layer = null, temp = null;   // temp: קווים שנדלקו מכרטיס או מסינון הקטגוריה — לא נשמרים
  const shown = () => temp || on;

  function draw(){
    if (typeof worldMap === 'undefined' || !worldMap) return;
    if (layer) { try { layer.remove(); } catch(e){} }
    layer = L.layerGroup();
    LINES.filter(b => shown().has(b.id)).forEach(b => b.p.forEach(p =>
      L.polyline(p, { color:b.c, weight:4, opacity:.9, dashArray:b.d || null, renderer:L.svg() }).bindTooltip(b.t + ' · קו משוער', { sticky:true }).addTo(layer)));
    layer.addTo(worldMap);
    document.querySelectorAll('.eyes-borders [data-border]').forEach(c => { c.checked = shown().has(c.dataset.border); });
  }
  function addControl(){
    if (typeof worldMap === 'undefined' || !worldMap) return false;
    if (worldMap._eyesBorders) return true;
    worldMap._eyesBorders = true; layer = null;
    const Ctl = L.Control.extend({ options:{ position:'topright' }, onAdd(){
      const div = L.DomUtil.create('div', 'eyes-borders'); div.dir = 'rtl';
      div.style.cssText = 'background:var(--color-surface,#fff);color:var(--color-on-surface,#222);border-radius:10px;box-shadow:0 1px 6px rgba(0,0,0,.3);font-family:var(--font-main,inherit);max-width:270px';
      div.innerHTML = '<button type="button" class="eb-t" aria-expanded="false" style="all:unset;cursor:pointer;padding:7px 12px;font-weight:700;font-size:14px">גבולות הארץ ▾</button>'
        + '<div class="eb-p" hidden style="padding:0 12px 10px;font-size:13px;line-height:1.5;max-height:300px;overflow:auto">'
        + LINES.map(b => '<label style="display:flex;gap:7px;align-items:center;cursor:pointer;padding:3px 0"><input type="checkbox" data-border="' + b.id + '"><span style="flex:none;width:20px;border-top:4px ' + (b.d ? 'dashed ' : 'solid ') + b.c + '"></span><span>' + b.t + '</span></label>').join('')
        + '<p style="margin:7px 0">הקווים משוערים, ללימוד בלבד. לשאלה למעשה פונים לרב.</p>'
        + (typeof openGevulotHaaretz === 'function' ? '<button type="button" class="eb-l" style="all:unset;cursor:pointer;text-decoration:underline">כל השיטות — בתוסף ״גבולות הארץ״ ↗</button>' : '') + '</div>';
      L.DomEvent.disableClickPropagation(div); L.DomEvent.disableScrollPropagation(div);
      const t = div.querySelector('.eb-t'), p = div.querySelector('.eb-p');
      t.addEventListener('click', () => { p.hidden = !p.hidden; t.setAttribute('aria-expanded', String(!p.hidden)); });
      div.addEventListener('change', e => { const id = e.target.dataset && e.target.dataset.border; if (!id) return; on = new Set(shown()); temp = null; e.target.checked ? on.add(id) : on.delete(id); save(); draw(); });
      const l = div.querySelector('.eb-l'); if (l) l.addEventListener('click', () => openGevulotHaaretz(''));
      return div;
    }});
    worldMap.addControl(new Ctl());
    // סינון על הקטגוריה — הקווים העיקריים נדלקים מעצמם
    if (!temp && !on.size && typeof activeGuideChips !== 'undefined' && activeGuideChips.has('borders')) temp = new Set(['massei', 'massei2', 'bavel']);
    else if (temp && !temp.card && typeof activeGuideChips !== 'undefined' && !activeGuideChips.has('borders')) temp = null;
    draw();
    return true;
  }
  if (typeof window.initWorldMap === 'function'){ const base = window.initWorldMap; window.initWorldMap = function(){ const r = base.apply(this, arguments); try { addControl(); } catch(e){ console.warn('borders', e); } return r; }; }
  // ״הצג במפה הראשית״ מכרטיס גבול — מדליק את הקווים שלו
  const hookCard = () => { if (typeof window.focusMainMap !== 'function') return; const f = window.focusMainMap; window.focusMainMap = function(lat, lng, z, name){
    const d = (typeof dataCache !== 'undefined' && dataCache.places) || (typeof DATA !== 'undefined' ? DATA : []) || [];
    const e = d.find(x => x && x.name === name && x.borderLines);
    if (e){ temp = new Set(e.borderLines); temp.card = true; } else temp = null;
    const r = f.apply(this, arguments); setTimeout(draw, 600); return r; }; };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookCard); else hookCard();   // entry-detail.js נטען אחרי הקובץ הזה
  window.eyesBorders = { lines: LINES, draw };
  let n = 0; (function wait(){ if (addControl() || ++n > 40) return; setTimeout(wait, 200); })();
})();
