#!/usr/bin/env node
// 6.11.0 — #540: (1) פריטים מסריקות הספרייה שהם כפילות של ערך קיים — מתמזגים לתוכו (המקורות וההסבר עוברים, השם נכנס לכינויים);
// (2) לכל השאר — "זיהוי מודרני" (מה זה נקרא היום), מסומן "לא אומת". הנתונים: modern-ids-540.txt.
//   node _עבודה/scripts/modern-ids-540.js
'use strict';
const fs=require('fs'),path=require('path');const {DataFile}=require('./datafix-611.js');
const rows=fs.readFileSync(path.join(__dirname,'modern-ids-540.txt'),'utf8').split('\n').filter(l=>l&&!l.startsWith('#')).map(l=>l.split('|'));
const FILES={animal:'guides/animal/data/animal-data.js',flora:'guides/flora/data/flora-data.js',domem:'guides/domem/data/domem-data.js'};
const SCAN=/laazei|mishna|bartenura|commentaries|rishonim/;
const stat={modern:0,merged:0,missing:[]};
const files={};for(const g in FILES)files[g]=new DataFile(FILES[g]);
const keyOf=x=>x&&(x.ref||x.source||x.citation||'')+'|'+(x.text||x.note||'').slice(0,40);
for(const [g,name,modern,target] of rows){
  const d=files[g];const o=d.get(name);if(!o||!SCAN.test(o.src||'')){stat.missing.push(g+':'+name);continue}
  const tgt=target&&d.get(target);
  if(tgt&&!SCAN.test(tgt.src||'')){
    d.edit(target,t=>{
      t.aliases=[...new Set([...(t.aliases||[]),name])];
      for(const f of['verses','makorot','midrash']){if(!o[f]||!o[f].length)continue;t[f]=t[f]||[];const have=new Set(t[f].map(keyOf));o[f].forEach(x=>{if(!have.has(keyOf(x)))t[f].push(x)})}
      const expl=(o.methods||[]).map(m=>m.explanation).filter(Boolean).join(' ')||o.explanation||'';
      const add='"'+name+'" — '+expl.replace(/ — נוסף מתוך סריקת.*$/,'').trim()+' (אוחד מערך כפול, [#540](https://github.com/Hadabadra/madaei-hatanach/issues/540))';
      if(Array.isArray(t.methods)) t.methods.push({label:'לפי המפרשים ("'+name+'")',confidence:'לא אומת',explanation:add});
      else t.note=((t.note||'')+' '+add).trim();
    });
    d.remove(name);stat.merged++;continue;
  }
  d.edit(name,e=>{
    const line='זיהוי מודרני: '+modern+' — לא אומת.';
    if(Array.isArray(e.methods)){e.methods=e.methods.filter(m=>m.label!=='זיהוי מודרני');e.methods.unshift({label:'זיהוי מודרני',confidence:'לא אומת',explanation:'היום: '+modern+'. נכתב בלי מקור נוסף — לא אומת ([#540](https://github.com/Hadabadra/madaei-hatanach/issues/540)).'})}
    else e.identification=line+((e.identification&&e.identification!=='לא אומת')?' '+e.identification:'');
  });
  stat.modern++;
}
for(const g in files)files[g].save();
console.log('זיהוי מודרני:',stat.modern,'· מוזגו לערך קיים:',stat.merged,'· לא נמצאו:',stat.missing.length,stat.missing.slice(0,20).join(', '));
