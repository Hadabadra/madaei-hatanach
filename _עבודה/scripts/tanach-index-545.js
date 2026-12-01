// בונה אינדקס פסוקים מהספרייה: ref -> {t: טקסט מנוקד, p: בלי ניקוד}
const fs=require('fs'),path=require('path');
const ROOT='/home/claude/lib/אוצריא/תנך';const out={};
const heb=n=>{const L=[[400,'ת'],[300,'ש'],[200,'ר'],[100,'ק'],[90,'צ'],[80,'פ'],[70,'ע'],[60,'ס'],[50,'נ'],[40,'מ'],[30,'ל'],[20,'כ'],[10,'י'],[9,'ט'],[8,'ח'],[7,'ז'],[6,'ו'],[5,'ה'],[4,'ד'],[3,'ג'],[2,'ב'],[1,'א']];let s='';if(n===15)return'טו';if(n===16)return'טז';for(const[v,c]of L){while(n>=v){if(n%100===15&&v===10){s+='טו';n-=15;continue}if(n%100===16&&v===10){s+='טז';n-=16;continue}s+=c;n-=v}}return s};
for(const sec of['תורה','נביאים','כתובים'])for(const f of fs.readdirSync(path.join(ROOT,sec))){const book=f.replace('.txt','');
 let ch='';for(const line of fs.readFileSync(path.join(ROOT,sec,f),'utf8').split('\n')){const h=line.match(/^<h2>פרק ([א-ת]+)<\/h2>/);if(h){ch=h[1];continue}
 const m=line.match(/^\(([א-ת]+)\)\s*(.*)$/);if(m&&ch){const t=m[2].replace(/<[^>]+>/g,'').replace(/&thinsp;|&nbsp;/g,' ').replace(/\s+/g,' ').trim();
 out[book+' '+ch+', '+m[1]]={t,p:t.replace(/[֑-ׇ]/g,'').replace(/[־]/g,' ').replace(/[^א-ת ]/g,' ').replace(/\s+/g,' ').trim()};}}}
fs.writeFileSync('tanach.json',JSON.stringify(out));console.log(Object.keys(out).length,'פסוקים');
