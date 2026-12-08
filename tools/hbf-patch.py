#!/usr/bin/env python3
"""hb-final.js + hb-final-data.js: הודעת ההשהיה החדשה (רק המפתח הראשי השהה; חיים אליעזר שלמה ממשיך) וקישור לכוכב.
usage: hbf-patch.py <dir-with-hb-final> <version>"""
import sys,json,os
d=sys.argv[1]; ver=sys.argv[2]
p=os.path.join(d,'hb-final.js'); s=open(p,encoding='utf8').read()
a="""    if (l.store) links.push('<a href="#" data-url="' + esc(l.store) + '">\\u2b50 לדירוג התוסף בחנות</a>');"""
if "l.star" not in s and a in s:
    s=s.replace(a,"""    if (l.star) links.push('<a href="#" data-url="' + esc(l.star) + '">\\u2b50 ' + esc(l.starLabel || 'כוכב למפתח בגיטהאב') + '</a>');\n"""+a)
s=s.replace("""'<div class="hbf-note hbf-pause"><b>הפיתוח מושהה 🙏</b><br>'""","""'<div class="hbf-note hbf-pause"><b>' + esc(cfg.pauseTitle || 'הפיתוח מושהה 🙏') + '</b><br>'""")
s=s.replace("""        card.innerHTML = '<h3>כפתורים באוצריא</h3>' +""","""        card.innerHTML = pauseHtml() + '<h3>כפתורים באוצריא</h3>' +""")
open(p,'w',encoding='utf8').write(s)
p=os.path.join(d,'hb-final-data.js'); s=open(p,encoding='utf8').read()
o=json.loads(s[s.index('{'):s.rindex('}')+1]); o['version']=ver
o['pauseTitle']='חד בדרא, המפתח הראשי, השהה את עבודתו — הפיתוח ממשיך 🙏'
o['pauseMessage']=('חד בדרא, המפתח הראשי של התוסף, השהה את עבודתו, כי היא גזלה מזמן הלימוד. הפיתוח לא נעצר: '
 'חיים אליעזר שלמה הצטרף להמשך הפיתוח, ושמו נוסף לשם המפתח של התוסף. ברכות ותודה רבה לו! ומי שעוד רוצה לעזור בפיתוח — מוזמן, הקישורים כאן.')
o.setdefault('links',{}); o['links']['star']='https://github.com/shlomyeisenberg-LANG'; o['links']['starLabel']='תנו כוכב לחיים אליעזר שלמה בגיטהאב'
open(p,'w',encoding='utf8').write(s[:s.index('{')]+json.dumps(o,ensure_ascii=False)+s[s.rindex('}')+1:])
print('hb-final ok', 'pauseHtml() +' in open(os.path.join(d,'hb-final.js'),encoding='utf8').read())
