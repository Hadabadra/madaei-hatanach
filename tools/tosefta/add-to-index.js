#!/usr/bin/env node
// #929 — מוסיף את התוספתא לאינדקס ״היכן נזכר״ הקיים (guides/_mentions/mentions-data.js), בלי לבנות אותו מחדש
// (הבנייה המלאה דורשת את ספריית אוצריא). אותם כללי זיהוי של tools/build-mentions-index.js — הקוד שלהם נקרא משם —
// אבל רשימת ״המילים השכיחות״ נגזרת מהתוספתא עצמה (לשון חכמים). הערכים ממופים למזהים הקיימים באינדקס (ents).
// מקור הטקסט: python3 tools/tosefta/fetch.py → _עבודה/tosefta/*.json (ספריא, נוסח וינה). הרצה חוזרת מחליפה את ספרי התוספתא בלבד.
//   node tools/tosefta/add-to-index.js
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const SRC=fs.readFileSync('tools/build-mentions-index.js','utf8').split('\n');
const grab=re=>{const i=SRC.findIndex(l=>re.test(l));if(i<0)throw new Error('לא נמצא בבונה: '+re);let s=SRC[i],j=i;while(!/;\s*$/.test(s.replace(/\/\/.*$/,''))&&j<SRC.length-1){j++;s+='\n'+SRC[j];}return s;};
const ctx={require,fs,path,vm,console};vm.createContext(ctx);
['^const GUIDES=','^const loadData=','^const norm=','^const STOP=','^const NOT_NAMES=','^const FAMOUS=','^const PFX1=','^const PFX='].forEach(r=>vm.runInContext(grab(new RegExp(r)).replace(/^const /,'var '),ctx));
const {GUIDES,loadData,norm,STOP,NOT_NAMES,FAMOUS,PFX1,PFX}=ctx;
const MF='guides/_mentions/mentions-data.js';
const mtxt=fs.readFileSync(MF,'utf8');const header=mtxt.slice(0,mtxt.indexOf('const DATA'));
const DATA=JSON.parse(mtxt.slice(mtxt.indexOf('{'),mtxt.lastIndexOf('}')+1));
const idOf=new Map(DATA.ents.map((e,i)=>[e[0]+'|'+e[1],i]));
// טקסט התוספתא
const DIR='_עבודה/tosefta';
const books=fs.readdirSync(DIR).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(path.join(DIR,f),'utf8')));
const freq=new Map();for(const b of books)for(const ch of b.text)for(const h of ch)for(const w of norm(h).split(' '))freq.set(w,(freq.get(w)||0)+1);
const COMMON=new Set([...freq].sort((a,b)=>b[1]-a[1]).slice(0,2500).map(x=>x[0]));
const forms=new Map();let maxLen=1,skipped=0;
for(const [g,f] of Object.entries(GUIDES)){if(!fs.existsSync(f))continue;for(const e of loadData(f)){
  if(/\(\d+\)\s*$/.test(e.name))continue;const id=idOf.get(g+'|'+e.name);if(id===undefined){skipped++;continue;}
  const famous=(g==='people'&&FAMOUS.has(norm(e.name)))||(g==='amoraim'&&!e.src);
  for(const n0 of [e.name,...(e.aliases||[])]){const n=norm(n0).replace(/ [א-ת]$/,'');if(n.length<3||STOP.has(n)||NOT_NAMES.has(n))continue;const L=n.split(' ').length;
    if(L===1&&COMMON.has(n)&&!famous)continue;
    if(L===1&&g==='people'&&!famous&&(e.verses||[]).length<5)continue;
    maxLen=Math.max(maxLen,L);if(!forms.has(n))forms.set(n,new Set());forms.get(n).add(id);}}}
const pick=ids=>{if(ids.size===1)return ids;const byG={};ids.forEach(id=>(byG[DATA.ents[id][0]]=byG[DATA.ents[id][0]]||[]).push(id));const out=new Set();
  for(const list of Object.values(byG)){if(list.length===1){out.add(list[0]);continue;}list.filter(id=>[...forms].some(([f,s])=>s===ids&&f===norm(DATA.ents[id][1]))).forEach(id=>out.add(id));}return out;};
const heb=n=>{const o=[[400,'ת'],[300,'ש'],[200,'ר'],[100,'ק'],[90,'צ'],[80,'פ'],[70,'ע'],[60,'ס'],[50,'נ'],[40,'מ'],[30,'ל'],[20,'כ'],[10,'י'],[9,'ט'],[8,'ח'],[7,'ז'],[6,'ו'],[5,'ה'],[4,'ד'],[3,'ג'],[2,'ב'],[1,'א']];let s='';
  if(n%100===15)return heb(n-15)+'טו';if(n%100===16)return heb(n-16)+'טז';for(const [v,c] of o)while(n>=v){s+=c;n-=v;}return s;};
Object.keys(DATA.books).filter(k=>k.startsWith('תוספתא ')).forEach(k=>delete DATA.books[k]);
let pairs=0;
for(const b of books){const key='תוספתא '+b.he.replace(/^תוספתא /,'').trim();const units=[],map=new Map();
  b.text.forEach((ch,ci)=>(ch||[]).forEach((h,hi)=>{const u=heb(ci+1)+':'+heb(hi+1);let cur=null;
    const W=[];for(const w of norm(String(h).replace(/<[^>]+>/g,' ')).split(' ')){if(!w)continue;if(/^[ודכלמ]{0,3}ר$/.test(w)){W.push('רבי');continue;}W.push(w);}
    for(let i=0;i<W.length;i++){for(let n=Math.min(maxLen,W.length-i);n>=1;n--){const s=W.slice(i,i+n).join(' ');let ids=forms.get(s);
      if(!ids){const p=s.match(n===1?PFX1:PFX);if(p&&!(n===1&&COMMON.has(s))){const s2=s.slice(p[0].length);if(s2.length>=3)ids=forms.get(s2);}}
      if(!ids)continue;if(!cur){if(!map.has(u)){map.set(u,{i:units.length,s:new Set()});units.push(u);}cur=map.get(u);}pick(ids).forEach(id=>cur.s.add(id));i+=n-1;break;}}}));
  if(!units.length)continue;const byEnt={};for(const [,{i,s}] of map)for(const id of s){(byEnt[id]=byEnt[id]||[]).push(i);pairs++;}
  DATA.books[key]={u:units,e:byEnt};}
fs.writeFileSync(MF,header+'const DATA = '+JSON.stringify(DATA)+';\n');
console.log({toseftaBooks:books.length,forms:forms.size,pairs,skippedEntries:skipped,sizeMB:(fs.statSync(MF).size/1e6).toFixed(1)});
