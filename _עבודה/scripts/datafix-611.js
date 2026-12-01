// עזר לסקריפטי 6.11.0: עריכת ערך JSON בתוך קובץ נתונים (מאתר את האובייקט לפי "name", מאזן סוגריים ומחליף במקום).
'use strict';
const fs=require('fs');
const reEsc=x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function findObj(s,name,from=0){const re=new RegExp('\\{\\s*"name":\\s*'+reEsc(JSON.stringify(name))+'\\s*,','g');re.lastIndex=from;const mm=re.exec(s);if(!mm)return null;const k=mm.index;
  let d=0,inS=false,esc=false;for(let i=k;i<s.length;i++){const c=s[i];if(inS){if(esc)esc=false;else if(c==='\\')esc=true;else if(c==='"')inS=false;continue}
    if(c==='"')inS=true;else if(c==='{')d++;else if(c==='}'){d--;if(d===0)return{k,e:i+1,o:JSON.parse(s.slice(k,i+1))}}}return null}
class DataFile{constructor(f){this.f=f;this.s=fs.readFileSync(f,'utf8');this.n=0}
  get(name){const x=findObj(this.s,name);return x&&x.o}
  edit(name,fn){const x=findObj(this.s,name);if(!x)throw new Error('לא נמצא: '+name+' ב-'+this.f);fn(x.o);this.s=this.s.slice(0,x.k)+JSON.stringify(x.o)+this.s.slice(x.e);this.n++;return x.o}
  // הוספת ערך חדש אחרי ערך קיים
  addAfter(name,obj){const x=findObj(this.s,name);if(!x)throw new Error('לא נמצא: '+name);if(this.get(obj.name))return false;this.s=this.s.slice(0,x.e)+','+JSON.stringify(obj)+this.s.slice(x.e);this.n++;return true}
  // מחיקת ערך (עם הפסיק שאחריו או לפניו)
  remove(name){const x=findObj(this.s,name);if(!x)return false;let a=x.k,b=x.e;const after=this.s.slice(b).match(/^\s*,/);
    if(after)b+=after[0].length;else{const before=this.s.slice(0,a).match(/,\s*$/);if(before)a-=before[0].length}
    this.s=this.s.slice(0,a)+this.s.slice(b);this.n++;return true}
  save(){fs.writeFileSync(this.f,this.s);return this.n}}
module.exports={DataFile,findObj};
