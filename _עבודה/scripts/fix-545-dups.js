// #545 — פסוק ששויך לשני ערכים של אותו פיצול: אם הפסוק בספר ובפרק שבתווית של ערך אחד
// (למשל "רפיה (דה״י א ז)") — הוא נשאר רק שם ומוסר מהערך השני. השאר נכתב לבדיקה בעין.
const fs=require('fs');const F='guides/people/data/people-data.js';
const L=fs.readFileSync(F,'utf8').split('\n');const idx=new Map();
L.forEach((l,i)=>{const m=l.match(/^\{"id":"(p\d+)"/);if(m)idx.set(m[1],i);});
const get=id=>{const l=L[idx.get(id)];return JSON.parse(l.replace(/,\s*$/,''));};
const put=(id,e)=>{const i=idx.get(id);const tail=L[i].match(/,\s*$/)?',':'';L[i]=JSON.stringify(e)+tail;};
const books={'דה״י א':'דברי הימים א','דה״י ב':'דברי הימים ב','שמ׳ א':'שמואל א','שמ׳ ב':'שמואל ב','מל״א':'מלכים א','מל״ב':'מלכים ב','נחמ׳':'נחמיה','עז׳':'עזרא','במ׳':'במדבר','בר׳':'בראשית','יהו׳':'יהושע','שופ׳':'שופטים','ירמ׳':'ירמיהו','ישע׳':'ישעיהו','יחז׳':'יחזקאל','אסת׳':'אסתר','דבר׳':'דברים','ויק׳':'ויקרא'};
const home=e=>{const m=e.name.match(/\((.+?)\s+([א-ת]{1,3})\)\s*$/);return m&&books[m[1].trim()]?books[m[1].trim()]+' '+m[2]:null;};
const dups=process.argv[2]?fs.readFileSync(process.argv[2],'utf8').trim().split('\n').map(r=>r.split('\t')):[];
let fixed=0,left=[];
dups.forEach(([name,ref,a,b])=>{const A=get(a),B=get(b);const ch=ref.replace(/,.*$/,'');
  const ha=home(A),hb=home(B);let keep=null,drop=null;
  if(ha===ch&&hb!==ch){keep=A;drop=B;} else if(hb===ch&&ha!==ch){keep=B;drop=A;}
  if(!drop){left.push([name,ref,a+' '+A.name,b+' '+B.name].join('\t'));return;}
  const before=(drop.verses||[]).length;drop.verses=(drop.verses||[]).filter(v=>v.ref!==ref);
  if(drop.verses.length<before&&drop.verses.length>0){put(drop.id,drop);fixed++;} else left.push([name,ref,a+' '+A.name,b+' '+B.name].join('\t'));});
fs.writeFileSync(F,L.join('\n'));
fs.writeFileSync('_עבודה/out/split-545-review.tsv','שם\tפסוק\tערך א\tערך ב\n'+left.join('\n')+'\n');
console.log('תוקנו',fixed,'לבדיקה בעין',left.length);
