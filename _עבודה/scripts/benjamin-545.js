#!/usr/bin/env node
// #545 — בנימן: כרטיס הבחנה + כרטיס לכל אחד מארבעת האישים, ידנית (לפני split-545.js).
//   node _עבודה/scripts/benjamin-545.js <tanach.json>
'use strict';
const fs=require('fs');const T=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const F='guides/people/data/people-data.js';let L=fs.readFileSync(F,'utf8').split('\n');
const idx=id=>L.findIndex(l=>l.startsWith('{"id":'+JSON.stringify(id)+','));
const get=id=>{const i=idx(id);const l=L[i];return{i,c:l.endsWith(','),o:JSON.parse(l.replace(/,$/,''))}};
const put=x=>{L[x.i]=JSON.stringify(x.o)+(x.c?',':'')};
const V=r=>({ref:r,text:(T[r]||{}).t||''});
const base={aliases:[],gender:'ז',mother:'',spouses:[],children:[],siblings:[],roles:[],tribe:'',birthPlace:'',dwelling:'',deathPlace:'',burialPlace:'',age:'',midrash:[],academic:[]};
const B=get('p0505');
// ילדים שגויים מ-6.6.1 ("בני בנימן" = אנשי השבט, לא בניו) — הוסרו גם הכרטיסים עצמם
const BAD=['p1988','p1989','p1990','p1991','p1992','p1993','p1994'];
const kids=B.o.children,ids=B.o.relIds.children;const keepK=[],keepI=[];
kids.forEach((k,j)=>{if(!BAD.includes(ids[j])){keepK.push(k);keepI.push(ids[j])}});
B.o.children=keepK;B.o.relIds.children=keepI;
B.o.name='בנימן בן יעקב';B.o.aliases=['בנימן','בנימין','בן אוני'];
B.o.note='בן יעקב ורחל, אבי שבט בנימין. אמו קראה לו "בן אוני" (בראשית לה, יח). לפי המסורת נולד ביום פטירת רחל, י"א במרחשון — לא אומת.';
put(B);
const P=[
 {...base,id:'p0505b',name:'בנימן בן בלהן',cat:'divreihayamim',father:'בלהן',tribe:'בנימין',roles:['גיבור חיל בבית אב'],note:'מבני ידיעאל בן בנימין, מראשי בתי האבות (דברי הימים א ז, י).',verses:[V('דברי הימים א ז, י')]},
 {...base,id:'p0505c',name:'בנימן מבני חרם',cat:'ezra',note:'מבני חרם שהושיבו נשים נכריות ושלחו אותן בימי עזרא (עזרא י, לב).',verses:[V('עזרא י, לב')]},
 {...base,id:'p0505e',name:'בנימן (בוני החומה)',cat:'nechemia',note:'החזיק בבניין חומת ירושלים נגד ביתו, יחד עם חשוב (נחמיה ג, כג), ונזכר בחנוכת החומה (נחמיה יב, לד). ייתכן שהוא בנימן מבני חרם — לא אומת.',verses:[V('נחמיה ג, כג'),V('נחמיה יב, לד')]},
];
const D={...base,id:'p0505d',name:'בנימן',cat:'sefer-bereshit',era:'אבותינו ואמותינו',roles:['שם משותף'],verses:[],
 note:'שם משותף לארבעה אישים בתנ״ך ([#545](https://github.com/Hadabadra/madaei-hatanach/issues/545)). "בנימין" הוא גם שם השבט — ראו בנימן בן יעקב. האישים עצמם: בנימן בן יעקב · בנימן בן בלהן · בנימן מבני חרם · בנימן (בוני החומה).'};
// מחיקת הכרטיסים השגויים
for(const id of BAD){const i=idx(id);if(i>=0)L.splice(i,1)}
const j=idx('p0505');const add=[D,...P].filter(e=>idx(e.id)<0).map(e=>JSON.stringify(e)+',');
L.splice(j+1,0,...add);
// הפסיק האחרון לפני ]
const end=L.findIndex(l=>/^\];/.test(l));if(L[end-1].endsWith(','))L[end-1]=L[end-1].slice(0,-1);
fs.writeFileSync(F,L.join('\n'));console.log('בנימן: הבחנה + 4 אישים; הוסרו',BAD.length,'כרטיסים שגויים');
