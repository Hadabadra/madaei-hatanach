#!/usr/bin/env node
// 6.11.0 — #551: אלילי ספרוים וכותים (מלכים ב יז, ל–לא) כקטגוריה חדשה במדריך הדומם, עם זיהוי רבינו חננאל (שמות לב, ד)
// ולצדו זיהוי הגמרא (סנהדרין סג ע"ב). נרגל ואדרמלך שבאישים ערבבו אליל ואדם — פוצלו. #550 שסועה.
//   node _עבודה/scripts/idols-551.js
'use strict';
const fs=require('fs');const {DataFile}=require('./datafix-611.js');
const Tj=JSON.parse(fs.readFileSync(process.env.TANACH||'/home/claude/work/tanach.json','utf8'));
const v=r=>Tj[r].t;
const RCH='ר״ח על שמות לב, ד';const RCH_LINK='רבינו חננאל על שמות לב, ד';
const IDOLS=[
 ['סכות בנות','אנשי בבל','תרנגולות ואפרוחים','תרנגולת'],
 ['נרגל','אנשי כות','תרנגול הבר, הוא השכוי','תרנגול'],
 ['אשימא','אנשי חמת','חתול','ברחא קרחא (תיש קירח)'],
 ['נבחז','העוים','כלב','כלב'],
 ['תרתק','העוים','חמור','חמור'],
 ['אדרמלך','הספרוים','קוף','פרד — "דאדר ליה למריה בטעינה"'],
 ['ענמלך','הספרוים','טווס','סוס — "דעני ליה למריה בקרבא"'],
];
const d=new DataFile('guides/domem/data/domem-data.js');
// קטגוריה חדשה
if(!/id:'idols'/.test(d.s)){d.s=d.s.replace(/(\n  \{id:'closures'[^\n]*\n)\];/,`$1  {id:'idols', num:'כו', label:'אלילי העמים', blurb:'שמות האלילים שעשו העמים שהושיב מלך אשור בשומרון (מלכים ב יז, ל–לא), וזיהוי צורתם לפי רבינו חננאל ולפי הגמרא.'},\n];`)}
let prev='במה';
for(const [name,who,rch,bavli] of IDOLS){
  const ref=name==='סכות בנות'||name==='נרגל'||name==='אשימא'?'מלכים ב יז, ל':'מלכים ב יז, לא';
  const e={name,cat:'idols',img:null,aliases:name==='אשימא'?['אשומא','אשימה']:name==='נבחז'?['נבחן']:[],tribe:null,
    explanation:`אליל שעשו ${who} שהושיבם מלך אשור בערי שומרון (${ref}).`,
    identification:`לפי רבינו חננאל (על שמות לב, ד): ${rch}. ורבינו חננאל מוסיף: "וקרוב אני לומר שנקראו הפסילים על שמות הכוכבים". לפי הגמרא (סנהדרין סג ע״ב): ${bavli}.`,
    note:'נוסף בעקבות [#551](https://github.com/Hadabadra/madaei-hatanach/issues/551).',gallery:[],
    makorot:[{ref:ref.replace(/^מלכים ב (\S+), (\S+)$/,'מלכים ב, $1 $2'),text:v(ref)}],
    midrash:[{source:RCH_LINK,note:'"סכות בנות. תרנגולות ואפרוחים. נרגל תרנגול הבר הוא השכוי. אשומא הוא חתול. נבחן כלב. תרתק חמור. אדרמלך קוף. ענמלך טווס."',link:''},
      {source:'בבלי, סנהדרין סג ע"ב',note:'"ואנשי בבל עשו את סכות בנות — ומאי ניהו תרנגולת; ואנשי כות עשו את נרגל — תרנגול; ואנשי חמת עשו את אשימה — ברחא קרחא; והעוים עשו את נבחן ואת תרתק — כלב וחמור; ... לאדרמלך וענמלך — הפרד והסוס."',link:''}]};
  d.addAfter(prev,e);prev=name;
}
// #550 שסועה
const a=new DataFile('guides/animal/data/animal-data.js');
a.edit('שסועה',o=>{o.methods[0].latin='לא מוכרת חיה כזו היום';o.methods[0].confidence='דברי חז״ל'});
console.log('דומם:',d.save(),'שינויים · בע״ח:',a.save());
// אישים: נרגל (אליל + נרגל שראצר) ואדרמלך (אליל + בן סנחריב)
const P='guides/people/data/people-data.js';let L=fs.readFileSync(P,'utf8').split('\n');
const ed=(id,fn)=>{const i=L.findIndex(l=>l.startsWith('{"id":'+JSON.stringify(id)+','));const c=L[i].endsWith(',');const o=JSON.parse(L[i].replace(/,$/,''));fn(o);L[i]=JSON.stringify(o)+(c?',':'')};
ed('p0538',o=>{o.name='נרגל שראצר';o.aliases=['נרגל'];o.roles=['משרי מלך בבל'];o.verses=o.verses.filter(x=>!/^מלכים ב יז/.test(x.ref));
  o.note='משרי נבוכדנאצר שישבו בשער התוך בכיבוש ירושלים (ירמיהו לט, ג; לט, יג). אינו האליל "נרגל" שעשו אנשי כות (מלכים ב יז, ל) — ראו במדריך הדומם ← אלילי העמים ([#551](https://github.com/Hadabadra/madaei-hatanach/issues/551)).'});
ed('p0538d',o=>{o.note='"נרגל" הוא גם שם האליל שעשו אנשי כות (מלכים ב יז, ל) — ראו במדריך הדומם ← אלילי העמים ([#551](https://github.com/Hadabadra/madaei-hatanach/issues/551)). האישים עצמם: נרגל שראצר.'});
ed('p1077',o=>{o.verses=o.verses.filter(x=>!/^מלכים ב יז/.test(x.ref));o.name='אדרמלך בן סנחריב';o.aliases=['אדרמלך'];o.father=o.father||'סנחריב';
  o.note='בן סנחריב מלך אשור, שהכה את אביו בבית נסרך אלהיו ונמלט לארץ אררט (מלכים ב יט, לז). אינו האליל "אדרמלך" של הספרוים (מלכים ב יז, לא) — ראו במדריך הדומם ← אלילי העמים ([#551](https://github.com/Hadabadra/madaei-hatanach/issues/551)).'});
fs.writeFileSync(P,L.join('\n'));console.log('אישים: נרגל שראצר, אדרמלך בן סנחריב');
