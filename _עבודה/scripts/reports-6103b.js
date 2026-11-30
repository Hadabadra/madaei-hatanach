#!/usr/bin/env node
// 6.10.3 (30/11/2026) — הצעות עריכה #518–#525 במדריך האישים: משפחת אלימלך (רות א) ובנות איוב (איוב מב, יד),
// ואליפז התימני (#524, איוב ב, יא). הכרעות מפורשות, לא פענוח גנרי, כי בהצעות יש סתירות:
// #518 רשם את רות כאשת כליון ו-#520 תיקן לערפה (רות ד, י: רות אשת מחלון). גם הפסוקים שבהם
// המילה "כליון" (דברים כח, סה; ישעיהו י, כב) או "ימימה" (שופטים יא, מ) אינה שם האדם יוצאים מהכרטיס.
//   node _עבודה/scripts/reports-6103b.js
'use strict';
const fs = require('fs');
const F = 'guides/people/data/people-data.js';
let s = fs.readFileSync(F, 'utf8');
const log = [];

function lineOf(id) {
  const k = s.indexOf('{"id":' + JSON.stringify(id) + ',');
  if (k < 0) throw new Error('אין ' + id);
  let end = s.indexOf('\n', k); if (end < 0) end = s.length;
  return { k, end };
}
function edit(id, fn) {
  const { k, end } = lineOf(id);
  let line = s.slice(k, end), tail = '';
  if (line.endsWith(',')) { tail = ','; line = line.slice(0, -1); }
  const o = JSON.parse(line); fn(o);
  s = s.slice(0, k) + JSON.stringify(o) + tail + s.slice(end);
  log.push(o.name);
}
const set = (o, k, v) => { o[k] = v; };
const addVerse = (o, ref, text) => { if (!o.verses.some(v => v.ref === ref)) o.verses.push({ ref, text }); };
const dropVerses = (o, refs) => { o.verses = o.verses.filter(v => !refs.includes(v.ref)); };
const dropMidrash = (o, re) => { o.midrash = (o.midrash || []).filter(m => !re.test(m.ref || m.source || '')); };
const addMid = (o, ref, text) => { o.midrash = o.midrash || []; if (!o.midrash.some(m => m.ref === ref)) o.midrash.push({ ref, text }); };

const RUTH_1_4 = 'וַיִּשְׂאוּ לָהֶם נָשִׁים מֹאֲבִיּוֹת שֵׁם הָאַחַת עָרְפָּה וְשֵׁם הַשֵּׁנִית רוּת וַיֵּשְׁבוּ שָׁם כְּעֶשֶׂר שָׁנִים';
const JOB_42_14 = 'וַיִּקְרָא שֵׁם הָאַחַת יְמִימָה וְשֵׁם הַשֵּׁנִית קְצִיעָה וְשֵׁם הַשְּׁלִישִׁית קֶרֶן הַפּוּךְ';
const JOB_2_11 = 'וַיִּשְׁמְעוּ שְׁלֹשֶׁת רֵעֵי אִיּוֹב אֵת כָּל הָרָעָה הַזֹּאת הַבָּאָה עָלָיו וַיָּבֹאוּ אִישׁ מִמְּקֹמוֹ אֱלִיפַז הַתֵּימָנִי וּבִלְדַּד הַשּׁוּחִי וְצוֹפַר הַנַּעֲמָתִי וַיִּוָּעֲדוּ יַחְדָּו לָבוֹא לָנוּד לוֹ וּלְנַחֲמוֹ';

// משפחת אלימלך — רות א, א–ה; ד, י
const family = (o, sib) => {
  set(o, 'era', 'תקופת השופטים'); set(o, 'father', 'אלימלך'); set(o, 'mother', 'נעמי');
  set(o, 'siblings', [sib]); set(o, 'tribe', 'יהודה');
  set(o, 'dwelling', 'בית לחם, שדה מואב'); set(o, 'deathPlace', 'שדה מואב');
};
edit('p1207', o => { // כליון — #518 #520
  family(o, 'מחלון'); set(o, 'cat', 'rut');   // סווג לדברים לפי "וכליון עינים" (דברים כח, סה) set(o, 'spouses', ['ערפה']);
  dropVerses(o, ['דברים כח, סה', 'ישעיהו י, כב']);
  dropMidrash(o, /דברים|ישעיה/);
});
edit('p1177', o => { family(o, 'כליון'); if (!o.spouses.includes('רות')) o.spouses.push('רות'); }); // מחלון — #519
edit('p0361', o => { // ערפה — #521 #525
  set(o, 'spouses', ['כליון']); set(o, 'tribe', 'מואביה'); addVerse(o, 'רות א, ד', RUTH_1_4);
});

// בנות איוב — איוב מב, יד (#522 #523)
const daughters = { p0477: 'ימימה', p1421: 'קציעה', p0473: 'קרן הפוך' };
for (const [id, name] of Object.entries(daughters)) edit(id, o => {
  set(o, 'father', 'איוב');
  set(o, 'siblings', Object.values(daughters).filter(n => n !== name));
  addVerse(o, 'איוב מב, יד', JOB_42_14);
  dropMidrash(o, /שופטים/);                  // "מימים ימימה" (שופטים יא, מ) אינו הבת
  if (o.era === 'תקופת השופטים') delete o.era; // ימימה סווגה בטעות לפי אותו פסוק
  set(o, 'cat', 'iyov');
});
edit('p1421', o => addMid(o, 'רש"י על איוב מב, יד', 'קְצִיעָה. רֵיחָהּ נוֹדֵף עָרֵב וּמְבֻשָּׂם, כִּקְצִיעָה שֶׁל בֹּשֶׂם'));

// #524 אליפז התימני — רעו של איוב (איוב ב, יא). לא היה לו כרטיס; ערך ההבחנה "אליפז" מפנה עכשיו גם אליו
if (!s.includes('"name":"אליפז התימני"')) {
  const { end } = lineOf('p1247');
  const entry = { id: 'p1247t', name: 'אליפז התימני', cat: 'iyov', aliases: [], gender: 'ז', father: '', mother: '', spouses: [], children: [],
    siblings: [], roles: [], tribe: '', birthPlace: 'תימן', dwelling: '', deathPlace: '', burialPlace: '', age: '',
    note: 'אחד משלושת רעי איוב שבאו לנחמו (איוב ב, יא).', verses: [{ ref: 'איוב ב, יא', text: JOB_2_11 }], midrash: [], academic: [] };
  const lineEnd = s.slice(0, end).endsWith(',') ? '' : ',';
  s = s.slice(0, end) + lineEnd + '\n' + JSON.stringify(entry) + (lineEnd ? '' : ',') + s.slice(end);
  log.push('אליפז התימני (חדש)');
}
edit('p1247', o => { if (!/אליפז התימני/.test(o.note)) o.note = o.note.replace(/אליפז בן עשו\.?$/, 'אליפז בן עשו · אליפז התימני.'); });

fs.writeFileSync(F, s);
console.log('עודכנו ' + log.length + ': ' + log.join(', '));
