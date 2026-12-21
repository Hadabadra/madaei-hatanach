#!/usr/bin/env node
/* #1120 — כרטיסי הכוכבים מתוך stars.json אל guides/domem/data/domem-data.js. אפשר להריץ שוב: קיים מתעדכן, לא נכפל. */
'use strict';
const fs = require('fs'), path = require('path'), F = path.join(__dirname, '../../guides/domem/data/domem-data.js'), J = require('./stars.json');
let s = fs.readFileSync(F, 'utf8');
const mk = a => a.map(m => ({ ref: m.ref, text: m.text }));
// מוצא את ליטרל ה-JSON של ערך לפי שמו: סוגר מסולסל תואם, בלי להתבלבל ממרכאות בתוך מחרוזות
function span(name){
  const k = s.indexOf('{"name":' + JSON.stringify(name) + ',"cat":"celestial"'); if (k < 0) return null;
  let d = 0, q = false; for (let i = k; i < s.length; i++){ const c = s[i]; if (q){ if (c === '\\') i++; else if (c === '"') q = false; } else if (c === '"') q = true; else if (c === '{') d++; else if (c === '}' && !--d) return [k, i + 1]; }
}
const put = (sp, o) => { s = s.slice(0, sp[0]) + JSON.stringify(o) + s.slice(sp[1]); };
let nu = 0, na = 0;
for (const [name, u] of Object.entries(J.update)){
  const sp = span(name); if (!sp) throw new Error('לא נמצא: ' + name);
  const o = JSON.parse(s.slice(sp[0], sp[1]));
  ['explanation', 'identification', 'aliases'].forEach(k => { if (u[k]) o[k] = u[k]; });
  if (u.dropMakor) o.makorot = o.makorot.filter(m => m.ref.replace(/\s/g, '').indexOf(u.dropMakor.replace(/\s/g, '')) < 0);
  if (u.replaceMakorot) o.makorot = mk(u.replaceMakorot);
  (u.addMakorot ? mk(u.addMakorot) : []).forEach(m => { if (!o.makorot.some(x => x.ref === m.ref && x.text === m.text)) o.makorot.push(m); });
  if (u.noteAdd && o.note.indexOf(u.noteAdd) < 0) o.note = (u.noteAdd + ' ' + o.note).trim();
  put(sp, o); nu++;
}
let anchor = span('שבעה כוכבי לכת');
for (const e of J.add){
  const o = { name: e.name, cat: 'celestial', img: null, aliases: e.aliases, tribe: null, explanation: e.explanation, identification: e.identification,
    note: 'נוסף בעקבות [#1120](https://github.com/Hadabadra/madaei-hatanach/issues/1120).', gallery: [], makorot: mk(e.makorot), plugin: 'kidush' };
  const sp = span(e.name);
  if (sp) put(sp, o); else { anchor = span('שבעה כוכבי לכת'); s = s.slice(0, anchor[1]) + ',' + JSON.stringify(o) + s.slice(anchor[1]); na++; }
}
// קישורים בין כרטיסי הכוכבים (xlinkPrefer, shell/xlinks.js) — כל שם מוביל לכרטיס שלו; ״צדק״ ו״כוכב״ סתם אינם שם ולא מקושרים
const L = { 'שבתאי': 'שבתאי', 'כוכב צדק': 'כוכב צדק', 'מאדים': 'מאדים', 'כוכב נוגה': 'כוכב נוגה', 'נוגה': 'כוכב נוגה', 'כוכב חמה': 'כוכב חמה', 'שמש': 'שמש', 'ירח': 'ירח', 'חמה': 'שמש', 'לבנה': 'ירח',
  'כימה': 'כימה', 'כסיל': 'כסיל', 'מזרות': 'מזרות', 'הילל בן שחר': 'הילל בן שחר', 'שבעת כוכבי הלכת': 'שבעה כוכבי לכת', 'שבעה כוכבי לכת': 'שבעה כוכבי לכת' };
for (const name of [...Object.keys(J.update), ...J.add.map(e => e.name)]){ const sp = span(name), o = JSON.parse(s.slice(sp[0], sp[1]));
  o.xlinkPrefer = Object.fromEntries(Object.entries(L).filter(([, v]) => v !== name).map(([k, v]) => [k, ['domem', v]])); put(sp, o); }
fs.writeFileSync(F, s); console.log('עודכנו ' + nu + ', נוספו ' + na);
