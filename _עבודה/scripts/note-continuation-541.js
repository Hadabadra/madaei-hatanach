#!/usr/bin/env node
// 6.11.0 — #541 (ג): הערות "המשך תולדותיו … בפרשת X" נכתבו בסריקה לפי פרשות, ובכרטיס המאוחד אין "המשך" כזה —
// כל הפסוקים כבר בכרטיס. ההפניה נמחקת מההערה (מה שבסוגריים — תוכן ההמשך — נשאר כתיאור).
'use strict';
const fs=require('fs');const F='guides/people/data/people-data.js';let s=fs.readFileSync(F,'utf8');let n=0;
const L=s.split('\n').map(l=>{if(!l.startsWith('{"id"'))return l;const c=l.endsWith(',');const o=JSON.parse(c?l.slice(0,-1):l);
  if(!/המשך תולדות/.test(o.note||''))return l;
  const before=o.note;
  o.note=o.note.replace(/([;,.]?\s*)המשך תולדות(?:יו|יה)\s*(?:\(([^)]*)\))?\s*בפרשת\s+(?:חיי שרה|לך לך|כי תשא|כי תצא|כי תבוא|אחרי מות|שלח לך|[א-ת"״׳']+)(?:\s*\(([^)]*)\))?/g,(m,p,a,b)=>{const d=a||b;return d?(p.trim()?p.trim()+' ':'')+'בהמשך: '+d:''}).replace(/\s{2,}/g,' ').replace(/^[;,.\s]+|[;,\s]+$/g,'').trim();
  if(o.note!==before)n++;return JSON.stringify(o)+(c?',':'')});
fs.writeFileSync(F,L.join('\n'));console.log('הערות שתוקנו:',n);
