#!/usr/bin/env node
// 6.11.0 — #534: סינון "מקומות בבל" ו"מהתלמוד" במדריך המקומות. שדה חדש בנתונים: zone (אזור גאוגרפי-היסטורי, כרגע "בבל"),
// ו-fromTalmud (המקום נזכר בתלמוד/במשנה ואין לו פסוק בתנ"ך). שניהם מוצגים בשורת "מאפיין" (entryTagsOf).
//   node _עבודה/scripts/places-tags-534.js
'use strict';
const {DataFile}=require('./datafix-611.js');const load=require('vm');
const fs=require('fs');const F='guides/places/data/places.js';
const c={};load.runInNewContext(fs.readFileSync(F,'utf8').replace(/^(const|let) (DATA|CATS|CARD_IMAGES)\s*=/mg,'this.$2 =').replace(/^const /mg,'var '),c);
const BAVEL=new Set(['בבל','ארץ שנער','ארץ כשדים','אור כשדים','בקעת דורא','כספיא','נהרדעא','פומבדיתא','סורא','מחוזא','נרש','שכנציב','הרפניא','קורקוניא','מתא מחסיא','פרוז שבור','הוצל','בי כובבי','קטסיפון','סלואוקיה','נהר פקוד','נהר בירן','נהר כבר','תל אביב','כותה','כותא','אהוא','שוש','עילם','נציבין','חלח','חבור','גוזן','בורסיף','בבל (העיר)']);
const talmudSrc=s=>/^(בבלי|ירושלמי|תלמוד|משנה|תוספתא)/.test(String(s||''));
const d=new DataFile(F);let nb=0,nt=0;
for(const o of c.DATA){
  const base=o.name.replace(/\s*\(.*\)$/,'');
  const expl=(o.methods||[]).map(m=>(m.label||'')+' '+(m.explanation||'')).join(' ');
  const isBavel=BAVEL.has(o.name)||BAVEL.has(base)||/(?:^|[ ,(])(?:ב|ש|ל)?בבבל|בארץ בבל|במסופוטמיה|ליד (?:בבל|נהרדעא|פומבדיתא|סורא)|מערי בבל/.test(expl);
  const fromT=!(o.verses||[]).length&&(o.midrash||[]).some(m=>talmudSrc(m.source||m.ref));
  if(!isBavel&&!fromT)continue;
  d.edit(o.name,e=>{if(isBavel){e.zone='בבל';nb++}if(fromT){e.fromTalmud=true;nt++}});
}
d.save();console.log('בבל:',nb,'· מהתלמוד:',nt);
