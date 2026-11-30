#!/usr/bin/env node
// 6.10.5 (30/11/2026) — #540 (וגם #537, #538, #539): ערכים שנוספו מסריקת "אוצר לעזי רש״י" (src laazei-rashi-661)
// וזיהוים הוא ערך שכבר קיים במדריך (למשל כרוכיא = עגור, קופר/ילא = קיפוד) — מאחדים: השם הנוסף הופך לכינוי
// של הערך הקיים, המקורות שלו עוברים אליו, והכפיל נמחק. רץ על כל המדריכים (בע״ח, צומח, דומם).
// בנוסף, איחודים ידניים מדיווחים: רחלים → כבש (#537: רחל היא כבשה).
// מדפיס רשימה של מה שאוחד. הרצה חוזרת אינה מזיקה.
//   node _עבודה/scripts/merge-scan-dups-6105.js
'use strict';
const fs = require('fs'), vm = require('vm');
const GUIDES = ['animal', 'flora', 'domem'];
const MANUAL = { animal: { 'רחלים': 'כבש (שה כבשים)' } };
const norm = s => String(s || '').replace(/[֑-ׇ"'״׳()]/g, '').replace(/\s+/g, ' ').trim();

// מאתר אובייקט JSON שמתחיל ב-{"name":"<שם>" ומחזיר [התחלה, סוף] לפי איזון סוגריים (מתחשב במחרוזות)
function locate(s, name) {
  // ערך כתוב כ-JSON ({"name":...) או כאובייקט JS ({name:...) — שניהם נקראים ונכתבים בחזרה כ-JSON
  let k = s.indexOf('{"name":' + JSON.stringify(name) + ',');
  if (k < 0) k = s.indexOf('{name:' + JSON.stringify(name) + ',');
  if (k < 0) return null;
  let depth = 0, inStr = false;
  for (let i = k; i < s.length; i++) {
    const c = s[i];
    if (inStr) { if (c === '\\') i++; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true; else if (c === '{') depth++; else if (c === '}') { if (--depth === 0) return [k, i + 1]; }
  }
  return null;
}
const report = [];
for (const g of GUIDES) {
  const F = `guides/${g}/data/${g}-data.js`;
  let s = fs.readFileSync(F, 'utf8');
  const c = { window: {} }; vm.createContext(c);
  vm.runInContext(s.replace(/^(\s*)(const|let) ([A-Z_]+)\s*=/gm, '$1this.$3 ='), c);
  const D = c.DATA || [];
  const pairs = [];
  for (const e of D) {
    let target = null;
    if (MANUAL[g] && MANUAL[g][e.name]) target = D.find(x => x.name === MANUAL[g][e.name]);
    else if (e.src === 'laazei-rashi-661') {
      const m = /לפי אוצר לעזי רש״י: ([^(;,]+?)\s*\(/.exec((e.methods && e.methods[0] && e.methods[0].explanation) || '');
      if (!m) continue;
      const want = norm(m[1]);
      const hits = D.filter(x => x !== e && [x.name, ...(x.aliases || [])].some(n => norm(n) === want || norm(n).replace(/ \(.*$/, '') === want));
      if (hits.length === 1) target = hits[0];
    }
    if (target && target !== e) pairs.push([e.name, target.name]);
  }
  for (const [dup, tgt] of pairs) {
    const d = locate(s, dup), t = locate(s, tgt);
    if (!d || !t) { report.push(`${g}: דילוג ${dup} → ${tgt} (לא נמצא בקובץ)`); continue; }
    const od = JSON.parse(s.slice(d[0], d[1]));
    const tTxt = s.slice(t[0], t[1]);
    if (!tTxt.startsWith('{"name"')) {
      // ערך יעד כתוב כ-JS (עם קבועים כמו SHIR_4_14) — עורכים בטקסט: כינוי ל-aliases, מקורות ל-midrash
      let nt = tTxt;
      const al = /aliases:\[([^\]]*)\]/.exec(nt);
      if (al) { if (!al[1].includes(JSON.stringify(dup))) nt = nt.replace(al[0], 'aliases:[' + (al[1].trim() ? al[1] + ',' : '') + JSON.stringify(dup) + ']'); }
      else nt = nt.replace('{name:' + JSON.stringify(tgt) + ',', '{name:' + JSON.stringify(tgt) + ', aliases:[' + JSON.stringify(dup) + '],');
      const add = (od.midrash || []).filter(m => !nt.includes(JSON.stringify(m.source || m.ref || '').slice(1, -1))).map(m => JSON.stringify(m)).join(',');
      if (add) nt = /midrash:\[/.test(nt) ? nt.replace(/midrash:\[/, m0 => m0 + add + ',') : nt.replace(/\}$/, ', midrash:[' + add + ']}');
      nt = nt.replace(/midrash:\[([^\]]*?),\]/, 'midrash:[$1]');
      const ops = [[t[0], t[1], nt], [d[0], d[1], null]].sort((a, b) => b[0] - a[0]);
      for (const [a, b2, txt] of ops) {
        if (txt !== null) { s = s.slice(0, a) + txt + s.slice(b2); continue; }
        let end = b2; while (s[end] === ' ') end++; if (s[end] === ',') end++; while (s[end] === ' ' || s[end] === '\r') end++; if (s[end] === '\n') end++;
        s = s.slice(0, a) + s.slice(end);
      }
      report.push(`${g}: ${dup} → ${tgt}`); continue;
    }
    const ot = JSON.parse(tTxt);
    ot.aliases = ot.aliases || [];
    if (!ot.aliases.includes(dup) && ot.name !== dup) ot.aliases.push(dup);
    ot.midrash = ot.midrash || [];
    for (const m of od.midrash || []) if (!ot.midrash.some(x => (x.source || x.ref) === (m.source || m.ref))) ot.midrash.push(m);
    // מחליפים את היעד ומוחקים את הכפיל — מהמאוחר לקודם, כדי שהמיקומים לא יזוזו
    const ops = [[t[0], t[1], JSON.stringify(ot)], [d[0], d[1], null]].sort((a, b) => b[0] - a[0]);
    for (const [a, b, txt] of ops) {
      if (txt !== null) { s = s.slice(0, a) + txt + s.slice(b); continue; }
      let end = b; while (s[end] === ' ') end++; if (s[end] === ',') end++; while (s[end] === ' ' || s[end] === '\r') end++; if (s[end] === '\n') end++;
      s = s.slice(0, a) + s.slice(end);
    }
    report.push(`${g}: ${dup} → ${tgt}`);
  }
  fs.writeFileSync(F, s);
}
console.log('אוחדו ' + report.filter(r => !r.includes('דילוג')).length + ':\n  ' + report.join('\n  '));
