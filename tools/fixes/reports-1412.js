// דיווחי משתמשים 13–14/12/2026 — תיקוני נתונים (חוזר בלי כפילויות).
const fs = require('fs'), path = require('path');
const io = require(path.resolve(__dirname, '../../_עבודה/scripts/data-io.js'));
const log = [];
// #982 — פרעה: בתיה היא בתו (שמות ב, ה ודברי הימים א ד, יח), לא אמו
{ const P = 'guides/people/data/people-data.js', a = io.load(P);
  const f = a.data.find(e => e.id === 'p0679');
  if (f && f.mother === 'בתיה'){ f.mother = ''; if (f.relIds) delete f.relIds.mother; log.push('#982'); }
  // #983 — גבר בן אורי (מלכים א ד, יט) — נציב שלמה, בימי בית ראשון; אינו בן אורי בן חור שבמדבר
  const u = a.data.find(e => e.id === 'p1187');
  if (u && (u.children || []).includes('גבר')){
    const i = u.children.indexOf('גבר'); u.children.splice(i, 1);
    if (u.relIds && Array.isArray(u.relIds.children)) u.relIds.children.splice(i, 1);
    u.note = (u.note || '') + ' · ״גבר בן אורי״ (מלכים א ד, יט) הוא נציב שלמה בימי בית ראשון — אדם אחר, ואביו אורי אחר.';
    log.push('#983');
  }
  // #1010 — צרפית: אם היא אם יונה (רד״ק בשם המדרש), הרי אמיתי בעלה — ״יונה בן אמיתי״ (יונה א, א)
  const z = a.data.find(e => e.id === 'p1967');
  if (z && /אשת אמיתי לפי הצעת משתמש \(#785\) — לא אומת/.test(z.note)){
    z.note = z.note.replace(/אשת אמיתי לפי הצעת משתמש \(#785\) — לא אומת/, 'אשת אמיתי — נובע מן המדרש: אם בנה הוא יונה, הרי הוא ״יונה בן אמיתי״ (יונה א, א). הזיהוי עצמו — לפי המדרש שהביא הרד״ק');
    log.push('#1010');
  }
  io.save(P, a);
}
// #985–#989 — איל: אייל אדום (Cervus elaphus), לא ״צבי אדום״ (שם עברי של מין אפריקני)
{ const P = 'guides/animal/data/animal-data.js'; let t = fs.readFileSync(P, 'utf8');
  const a = '"label":"צבי אדום (Red Deer)","latin":"Cervus elaphus (איל אדום)","confidence":"סביר","wiki":"צבי_אדום","explanation":"הגדול שבמיני האיילים; שמו נותר בשם המשפחה הזואולוגית \'איליים\'. יש פוסקים המחמירים בו כיום מחמת ספק לגבי שיניו הקדמיות (ניבים) — סימן טומאה אפשרי שלא נבדק בבירור."';
  if (t.includes(a)){
    t = t.replace(a, '"label":"אייל אדום (Red Deer)","latin":"Cervus elaphus","confidence":"סביר","wiki":"אייל_אדום","explanation":"הגדול שבמיני האיילים; שמו נותר בשם המשפחה הזואולוגית \'איליים\'. חי בארץ ישראל בימי קדם — עצמותיו נמצאו בחפירות, וכנראה נאכל. יש מחלוקת בין הפוסקים בימינו אם הוא כשר, מחמת הניבים שבפיו. (״צבי אדום״ הוא שם עברי של מין אחר, אפריקני — לא הוא.)"');
    fs.writeFileSync(P, t); log.push('#985-#989');
  }
}
// #992 — מות יעקב: קישור למערת המכפלה
{ const P = 'guides/_shared/period-events.js'; let t = fs.readFileSync(P, 'utf8');
  const a = "links: [['people','יעקב'],['places','חברון']] },";
  const i = t.indexOf("t: 'מות יעקב וקבורתו במערת המכפלה'");
  if (i > 0 && t.indexOf(a, i) > 0 && t.indexOf(a, i) - i < 300){
    t = t.slice(0, t.indexOf(a, i)) + "links: [['people','יעקב'],['places','מערת המכפלה'],['places','חברון']] }," + t.slice(t.indexOf(a, i) + a.length);
    fs.writeFileSync(P, t); log.push('#992');
  }
}
console.log('done:', log.join(' '));
// #1006 — מערת המכפלה: ״אדם הראשון וחוה״ (שיזוהה כקישור לכרטיס)
{ const P = 'guides/places/data/places.js'; let t = fs.readFileSync(P, 'utf8');
  const i = t.indexOf('"name": "מערת המכפלה"'), a = 'לפי חז״ל — גם אדם וחוה';
  const j = t.indexOf(a, i);
  if (i > 0 && j > 0 && j - i < 3000){ t = t.slice(0, j) + 'לפי חז״ל — גם אדם הראשון וחוה' + t.slice(j + a.length); fs.writeFileSync(P, t); console.log('#1006'); }
}
// #1005 — אדם הראשון: הובאה מאברבנאל שעוסקת בענייני אישות — אינה נחוצה לכרטיס, הוסרה (ההובאה הראשונה נשארת)
{ const P = 'guides/people/data/people-data.js', a = io.load(P);
  const e = a.data.find(x => x.id === 'p0001');
  const k = e && (e.midrash || []).findIndex(m => /אברבנאל/.test(m.ref) && /המשגל/.test(m.text || ''));
  if (k >= 0){ e.midrash.splice(k, 1); io.save(P, a); console.log('#1005'); }
}
