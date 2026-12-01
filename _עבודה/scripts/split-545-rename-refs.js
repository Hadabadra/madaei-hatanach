#!/usr/bin/env node
// #545 שלב ב: אחרי split-545.js — כל הפניה בשם (אב/אם/ילדים/בני זוג/אחים) לשם הסתמי שהיה של האדם הראשי
// עוברת לשמו המבחין החדש. לפני הפיצול היה רק כרטיס אחד בשם הזה, ולכן ההפניה הייתה אליו (אלא אם relIds מפנה לאחר).
//   node _עבודה/scripts/split-545-rename-refs.js <people-before.js> <people-data.js>
'use strict';
const fs=require('fs');const [OLD,F]=process.argv.slice(2);
const parse=f=>fs.readFileSync(f,'utf8').split('\n').map(l=>l.startsWith('{"id"')?JSON.parse(l.replace(/,$/,'')):null);
const before=new Map(parse(OLD).filter(Boolean).map(o=>[o.id,o.name]));
const L=fs.readFileSync(F,'utf8').split('\n');const recs=L.map(l=>l.startsWith('{"id"')?JSON.parse(l.replace(/,$/,'')):null);
const ren=new Map();for(const o of recs)if(o&&before.has(o.id)&&before.get(o.id)!==o.name)ren.set(before.get(o.id),{id:o.id,name:o.name});
let n=0;
for(let i=0;i<L.length;i++){const o=recs[i];if(!o||o.src==='split-545')continue;let ch=false;
  for(const f of['father','mother']){const r=ren.get(o[f]);if(r&&r.id!==o.id&&(!o.relIds||o.relIds[f]==null||o.relIds[f]===r.id)){o[f]=r.name;ch=true;n++}}
  for(const f of['children','spouses','siblings']){(o[f]||[]).forEach((v,j)=>{const r=ren.get(v);const ri=o.relIds&&o.relIds[f]&&o.relIds[f][j];if(r&&r.id!==o.id&&(ri==null||ri===r.id)){o[f][j]=r.name;ch=true;n++}})}
  if(ch)L[i]=JSON.stringify(o)+(L[i].endsWith(',')?',':'');}
fs.writeFileSync(F,L.join('\n'));console.log('שמות שהוחלפו:',ren.size,'· הפניות שעודכנו:',n);
