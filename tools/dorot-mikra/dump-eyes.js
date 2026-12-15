// מוציא ל-/tmp/eyes.json את PERIOD_EVENTS, LIFE_KNOWN, PERIODS, אנשי המדריך והמלכים — קלט ל-compare.py. הרצה מתיקיית הריפו: node tools/dorot-mikra/dump-eyes.js
const fs=require('fs');global.window=global;
global.document={getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],addEventListener:()=>{}};global.addEventListener=()=>{};
const ly=fs.readFileSync('shell/life-years.js','utf8');const src=fs.readFileSync('guides/_shared/period-events.js','utf8')+'\n'+ly.slice(ly.indexOf('const LIFE_KNOWN'),ly.indexOf('const LIFE_KNOWN_BASIS'))+'\n;module.exports={PERIOD_EVENTS,LIFE_KNOWN};';
const m=new module.constructor();m._compile(src,'x.js');
const pp=fs.readFileSync('shell/periods-page.js','utf8');const i=pp.indexOf('const PERIODS = [');let dep=0,j=pp.indexOf('[',i);for(let k=j;k<pp.length;k++){if(pp[k]=='[')dep++;if(pp[k]==']'){dep--;if(!dep){j=[j,k];break}}}
const PERIODS=eval(pp.slice(j[0],j[1]+1));
const ppl=fs.readFileSync('guides/people/data/people-data.js','utf8');
const people=[];for(const line of ppl.split('\n')){const t=line.trim().replace(/,$/,'');if(t.startsWith('{"id"'))try{const o=JSON.parse(t);people.push({id:o.id,name:o.name,aliases:o.aliases,era:o.era,cat:o.cat,age:o.age,life:o.life||null,refs:(o.verses||[]).map(v=>v.ref)})}catch(e){}}
fs.writeFileSync('/tmp/eyes.json',JSON.stringify({ev:m.exports.PERIOD_EVENTS,lk:m.exports.LIFE_KNOWN,periods:PERIODS.map(p=>({name:p.name,from:p.from,to:p.to,people:p.people})),people}));
console.log(Object.keys(m.exports.PERIOD_EVENTS).length, people.length, PERIODS.length);
const ks=fs.readFileSync('guides/_shared/kings-sync.js','utf8');const mm=new module.constructor();mm._compile(ks+'\n;module.exports=kingsSyncCompute();','k.js');
const E=JSON.parse(fs.readFileSync('/tmp/eyes.json','utf8'));E.kings=mm.exports.judah.concat(mm.exports.israel).map(k=>({name:k.name,kingdom:k.kingdom,from:k.from,to:k.to}));fs.writeFileSync('/tmp/eyes.json',JSON.stringify(E));console.log('kings',E.kings.length);
