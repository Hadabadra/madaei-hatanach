#!/usr/bin/env node
// 6.11.0 — דיווחים 1.12: #553 המחוז, #554/#555/#557 סבסטי, #558 שני ערכי שומרון.
'use strict';
const {DataFile}=require('./datafix-611.js');
const d=new DataFile('guides/places/data/places.js');
const I=n=>`[#${n}](https://github.com/Hadabadra/madaei-hatanach/issues/${n})`;
const MISHNA={source:'משנה, ערכין ג, ב',note:'"אחד המקדיש בחולות המחוז ואחד המקדיש בפרדסות סבסטי — נותן בזרע חומר שעורים חמשים שקל כסף."',link:''};
d.addAfter('שומרון',{name:'סבסטי',cat:'cities',aliases:['סבסטיאי','סבסטיה','פרדסות סבסטי'],
 methods:[{label:'לפי רש״י',confidence:'ודאי',explanation:'"פרדסות סבסטי — כרמים של אותו מקום, ומעולים הם מאוד" (רש״י על ערכין יד ע״א): מקום שאדמתו חשובה ביותר.'},
  {label:'לפי כפתור ופרח',confidence:'לא אומת',explanation:'רבי אשתורי הפרחי (כפתור ופרח, פרק יא) כותב שבדרך מהרי אפרים עד שומרון "קורין לו סבסטיאי, והנה לרבותינו ז״ל קורין לו כך", ומביא את המשנה בערכין. נראה שזיהה את סבסטי עם העיר שומרון ואזורה (הרי אפרים־שומרון).',
   modern:'סבסטיה, הכפר שליד תל שומרון העתיקה (העיר שהורדוס קרא לה סבסטי).',mapQuery:'Sebastia, West Bank',geo:[32.2758,35.1952,13]}],
 verses:[],midrash:[{source:'רש"י על ערכין, יד ע"א',note:'"פרדיסות סבסטי — כרמים של אותו מקום ומעולים הם מאוד."',link:''},MISHNA],
 academic:[{citation:'כפתור ופרח, פרק יא: "...עד בואך שומרון כארבע שעות, והוא מעט מערבי, וקורין לו סבסטיאי. והנה לרבותינו ז״ל קורין לו כך" (מתוך קובץ שיטות קמאי על ערכין יד ע״א)'}],
 note:'נוסף בעקבות הצעות משתמש ('+[554,555,557].map(I).join(', ')+'). ראו גם שומרון (העיר).',fromTalmud:true});
d.addAfter('סבסטי',{name:'המחוז',cat:'regions',aliases:['מחוז','חולות המחוז'],
 methods:[{label:'לפי רש״י',confidence:'לא אומת',explanation:'"מחוז — שם מקום שלא היו שדותיו חשובין" (רש״י על ערכין יד ע״א). המשנה מעמידה אותו מול פרדסות סבסטי — הגרוע מול המעולה, ושניהם נפדים באותו ערך. מקומו לא זוהה.'}],
 verses:[],midrash:[{source:'רש"י על ערכין, יד ע"א',note:'"מחוז — שם מקום שלא היו שדותיו חשובין."',link:''},MISHNA],academic:[],
 note:'נוסף בעקבות הצעת משתמש ('+I(553)+'). אינו מחוזא שבבבל.',fromTalmud:true});
// #558 — שני ערכים בשם שומרון: העיר והאזור
let k=0;const s=d.s;
const re=/\{\s*"name":\s*"שומרון"\s*,/g;let m;const pos=[];while((m=re.exec(s)))pos.push(m.index);
const {findObj}=require('./datafix-611.js');
for(const p of pos.reverse()){const x=findObj(d.s,'שומרון',p);if(!x||x.k!==p)continue;const o=x.o;
  const city=o.cat==='cities';
  o.note=((o.note||'')+' יש שני ערכים בשם "שומרון": '+(city?'זה העיר, בירת ממלכת ישראל שבנה עמרי; הערך השני הוא האזור — הרי שומרון, ושם ממלכת ישראל כולה':'זה האזור — הרי שומרון, ושם ממלכת ישראל כולה; הערך השני הוא העיר, בירת הממלכה שבנה עמרי')+' ('+I(558)+').').trim();
  if(city){o.aliases=[...new Set([...(o.aliases||[]),'שומרון העיר'])]}else{o.aliases=[...new Set([...(o.aliases||[]),'הר שומרון','ארץ שומרון'])]}
  d.s=d.s.slice(0,x.k)+JSON.stringify(o)+d.s.slice(x.e);k++}
console.log('מקומות:',d.save(),'שינויים; שומרון:',k);
