#!/usr/bin/env node
// #545 — פיצול כל כרטיס אישים שכתוב בו "שם זה נושאים N אישים" לכרטיס הבחנה + כרטיס לכל אחד.
// האדם הראשי נשאר ב-id המקורי (relIds של עץ המשפחה לא נשברים) ומקבל שם מבחין; כרטיס ההבחנה מקבל את השם הסתמי.
// שאר האישים נמצאים בסריקת התנ"ך מהספרייה (אוצריא/תנך): פסוקים שבהם השם מופיע, בקבוצות לפי שם האב שבפסוק או לפי פרק.
// כל כרטיס שנוצר כאן מסומן "לא אומת". הרצה: node split-545.js <tanach.json> <people-data.js> [--only=p0505]
'use strict';
const fs=require('fs');
const [TJ,F,...rest]=process.argv.slice(2);const ONLY=(rest.find(a=>a.startsWith('--only='))||'').slice(7);
const MANUAL=(rest.find(a=>a.startsWith('--skip='))||'').slice(7).split(',').filter(Boolean);
const T=JSON.parse(fs.readFileSync(TJ,'utf8'));
let lines=fs.readFileSync(F,'utf8').split('\n');
const recs=[];lines.forEach((l,i)=>{if(l.startsWith('{"id"')){const c=l.endsWith(',');recs.push({i,c,o:JSON.parse(c?l.slice(0,-1):l)})}});
const byId=new Map(recs.map(r=>[r.o.id,r]));const names=new Set(recs.map(r=>r.o.name));
const BOOKCAT={'בראשית':'sefer-bereshit','שמות':'shemot','ויקרא':'vayikra','במדבר':'bamidbar','דברים':'devarim','יהושע':'yehoshua','שופטים':'shoftim','שמואל א':'shmuel','שמואל ב':'shmuel','מלכים א':'melachim','מלכים ב':'melachim','ישעיהו':'yeshayahu','ירמיהו':'yirmiyahu','יחזקאל':'yechezkel','תהילים':'tehilim','משלי':'mishlei','איוב':'iyov','שיר השירים':'shirhashirim','רות':'rut','איכה':'eicha','קהלת':'kohelet','אסתר':'esther','דניאל':'daniel','עזרא':'ezra','נחמיה':'nechemia','דברי הימים א':'divreihayamim','דברי הימים ב':'divreihayamim'};
const bookOf=r=>r.replace(/ [א-ת]+, [א-ת]+$/,'');const chOf=r=>r.replace(/, [א-ת]+$/,'');
const catOf=r=>BOOKCAT[bookOf(r)]||'treasar';
const POETIC=new Set(['ישעיהו','יחזקאל','הושע','יואל','עמוס','עובדיה','יונה','מיכה','נחום','חבקוק','צפניה','חגי','זכריה','מלאכי','תהילים','משלי','איוב','שיר השירים','איכה','קהלת']);
const ORDER=Object.keys(T);const pos=new Map(ORDER.map((r,i)=>[r,i]));
const short=r=>r.replace('דברי הימים','דה״י').replace('שמואל','שמ׳').replace('מלכים','מל׳');
const base={aliases:[],gender:'ז',father:'',mother:'',spouses:[],children:[],siblings:[],roles:[],tribe:'',birthPlace:'',dwelling:'',deathPlace:'',burialPlace:'',age:'',midrash:[],academic:[]};
let made=0,done=0,log=[];
for(const r of recs.slice()){
  const o=r.o;const m=(o.note||'').match(/שם זה נושאים (\d+) אישים שונים בתנ״ך \(לפי מאגר שמות\) — ודא לאיזה מהם הכתוב מתייחס\.?\s*/);
  if(!m||(ONLY&&o.id!==ONLY)||MANUAL.includes(o.id))continue;
  const N=+m[1];const nm=o.name.replace(/\s*\(.*\)$/,'').trim();
  const fem=o.gender==='נ';const rel=fem?'בת':'בן';
  // כרטיסים קיימים באותו שם (פוצלו קודם)
  const sibs=recs.filter(x=>x!==r&&x.o.name!==nm&&(x.o.name.startsWith(nm+' (')||x.o.name.startsWith(nm+' '+rel+' ')));
  const taken=new Set([...(o.verses||[]),...sibs.flatMap(x=>x.o.verses||[])].map(v=>v.ref));
  const mainCh=new Set((o.verses||[]).map(v=>chOf(v.ref)));
  const wre=new RegExp('(^| )[ובלמכה]?'+nm+'( |$)');
  const occ=ORDER.filter(x=>wre.test(T[x].p));
  const common=occ.length>Math.max(40,10*N);
  const manyOcc=occ.length>Math.max(15,4*N);
  const first=w=>String(w||'').replace(/\s*\(.*\)$/,'').split(' ')[0];
  const mainFather=first(o.father);
  const patRe=new RegExp('(?:^| )[ובלמכה]?'+nm+' '+rel+' ([א-ת]+)');
  const filRe=new RegExp('(?:^| )(?:בן|בת|אבי|ו?בני) [ובלמכה]?'+nm+'( |$)');
  // צורת הניקוד של השם בפסוקי האדם הראשי — מבחינה בין שם למילה רגילה (אוּרִי / אוֹרִי)
  const vow=w=>w.replace(/[\u0591-\u05AF\u05BD]/g,'');
  const tail=w=>{const c=vow(w).replace(/^[ובלמכה][\u05B0-\u05BC\u05C1\u05C2\u05C7]*(?=.{2})/,'');return c.replace(/^[א-ת][\u05B0-\u05BC\u05C1\u05C2\u05C7]*/,'')};
  const formsIn=t=>t.split(/[\s־׀]+/).filter(w=>{const c=w.replace(/[^א-ת]/g,'');return c===nm||(c.length===nm.length+1&&c.slice(1)===nm)}).map(tail);
  const forms=new Set((o.verses||[]).flatMap(v=>formsIn(v.text||'')));
  const sibFathers=sibs.map(x=>(x.o.name.match(/\((?:בן|בת) ([א-ת]+)\)/)||[])[1]).filter(Boolean);
  const groups=new Map();
  for(const ref of occ){
    if(taken.has(ref)||mainCh.has(chOf(ref)))continue;
    const p=T[ref].p;const pm=p.match(patRe);
    if(common&&!pm&&!filRe.test(p))continue;
    // שם שכיח בכתובים (אדם מפורסם או מילה רגילה): רק פסוק עם שם אב מבחין אדם אחר
    if(manyOcc&&!pm)continue;
    if(!pm&&POETIC.has(bookOf(ref))&&!filRe.test(p))continue;
    if(!pm&&sibFathers.some(f=>new RegExp('(^| )[ובלמכה]?'+f+'( |$)').test(p)))continue;
    if(!pm&&forms.size&&!formsIn(T[ref].t).some(f=>forms.has(f)))continue;
    if(pm&&mainFather&&pm[1]===mainFather)continue;
    const key=pm?'P:'+pm[1]:'C:'+chOf(ref);
    if(!groups.has(key))groups.set(key,{key,pat:pm?pm[1]:'',refs:[]});groups.get(key).refs.push(ref);
  }
  // איחוד קבוצות פרק סמוכות באותו ספר, וצירוף קבוצת פרק לקבוצת אב שבאותו פרק
  let G=[...groups.values()];
  for(const g of G.filter(g=>!g.pat)){const ch=g.key.slice(2);const pg=G.find(h=>h.pat&&h.refs.some(x=>chOf(x)===ch));if(pg){pg.refs.push(...g.refs);g.dead=1}}
  G=G.filter(g=>!g.dead).sort((a,b)=>pos.get(a.refs[0])-pos.get(b.refs[0]));
  const slots=Math.max(0,N-1-sibs.length);
  // עדיפות: קבוצות עם שם אב, ואחר כך הגדולות
  const ranked=G.slice().sort((a,b)=>(!!b.pat-!!a.pat)||(b.refs.length-a.refs.length));
  const keep=new Set(ranked.slice(0,slots));const leftover=G.filter(g=>!keep.has(g)).flatMap(g=>g.refs);
  // שם מבחין לאדם הראשי
  const firstRef=(o.verses||[])[0]&&o.verses[0].ref;
  let mainName=o.father?`${nm} ${rel} ${first(o.father)}`:o.mother?`${nm} ${rel} ${first(o.mother)}`:(firstRef?`${nm} (${short(chOf(firstRef))})`:`${nm} (הראשי)`);
  while(names.has(mainName))mainName+='׳';
  names.add(mainName);
  const persons=[{name:mainName,id:o.id,desc:o.roles&&o.roles[0]||''}];
  const newRecs=[];let k=0;
  for(const g of G){if(!keep.has(g))continue;
    g.refs.sort((a,b)=>pos.get(a)-pos.get(b));
    let name=g.pat?`${nm} ${rel} ${g.pat}`:`${nm} (${short(chOf(g.refs[0]))})`;while(names.has(name))name+='׳';names.add(name);
    const id=o.id+'s'+(++k);if(byId.has(id))continue;
    const e={id,name,...base,gender:o.gender||'ז',cat:catOf(g.refs[0]),era:'',father:g.pat||'',
      note:`אחד מ-${N} אישים בשם „${nm}". פוצל אוטומטית מהכרטיס המשותף לפי הפסוקים שבהם השם נזכר ([#545](https://github.com/Hadabadra/madaei-hatanach/issues/545)) — הזיהוי לא אומת.`,
      verses:g.refs.slice(0,12).map(x=>({ref:x,text:T[x].t})),src:'split-545'};
    newRecs.push(e);persons.push({name,id,desc:''});
  }
  for(const s of sibs)persons.push({name:s.o.name,id:s.o.id,desc:''});
  // האדם הראשי
  const cleanNote=o.note.replace(m[0],'').trim();
  o.aliases=[...new Set([nm,...(o.aliases||[])])].filter(a=>a!==mainName);
  o.name=mainName;o.note=cleanNote;
  // כרטיס ההבחנה
  const missing=N-persons.length;
  const dnote=`שם משותף ל-${N} אישים שונים בתנ״ך ([#545](https://github.com/Hadabadra/madaei-hatanach/issues/545)).`+
    (missing>0?(missing===1?' אחד מהם לא אותר בסריקה לפי הפסוקים':` ${missing} מהם לא אותרו בסריקה לפי הפסוקים`)+(leftover.length?` (השם נזכר גם ב: ${leftover.slice(0,8).join('; ')})`:'')+' — לא אומת.':'')+
    ' האישים עצמם: '+persons.map(p=>p.name).join(' · ')+'.';
  const dis={id:o.id+'d',name:nm,...base,gender:o.gender||'ז',cat:o.cat,era:o.era||'',roles:['שם משותף'],note:dnote,verses:[],
    disambig:persons.map(p=>p.id),src:'split-545'};
  const out=[JSON.stringify(dis),...newRecs.map(e=>JSON.stringify(e))];
  r.after=out;made+=newRecs.length;done++;
  log.push(`${o.id}\t${nm}\tN=${N}\t${persons.length}\t${persons.map(p=>p.name).join(' | ')}`);
}
// כתיבה: הכרטיס הראשי מתעדכן, והחדשים נכנסים אחריו
for(const r of recs.slice().reverse()){
  const l=JSON.stringify(r.o)+(r.c?',':'');
  if(r.after){lines.splice(r.i,1,l.replace(/,$/,'')+',',...r.after.map((x,j,a)=>x+(j<a.length-1||r.c?',':'')));}
  else lines[r.i]=l;
}
fs.writeFileSync(F,lines.join('\n'));fs.writeFileSync('split-545.tsv',log.join('\n')+'\n');
console.log(`פוצלו ${done} כרטיסים; נוצרו ${done} כרטיסי הבחנה ו-${made} כרטיסי אישים`);
