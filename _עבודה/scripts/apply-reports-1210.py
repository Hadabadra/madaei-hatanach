#!/usr/bin/env python3
"""הצעות עריכה ודיווחי תוכן מ-07–08/12/2026 שיש בהם מקור ברור (#753 #765 #770 #785 #787 #792 #793 #794 #803 #805).
הרצה חוזרת בטוחה."""
import json,re
DEC=json.JSONDecoder()
S=''
def edit(name, fn, nth=0):
    global S
    ms=list(re.finditer(r'"name":\s?'+re.escape(json.dumps(name,ensure_ascii=False))+',',S))
    if len(ms)<=nth: print('לא נמצא:',name); return False
    m=ms[nth]; i=S.rfind('{',0,m.start()); o,end=DEC.raw_decode(S,i); fn(o)
    S=S[:i]+json.dumps(o,ensure_ascii=False,separators=(',',':'))+S[end:]; return True
def addnote(o,t,key='note'):
    if t not in (o.get(key) or ''): o[key]=((o.get(key) or '')+' '+t).strip()
def iss(*n): return 'לפי דיווח משתמש, '+', '.join(f'[#{x}](https://github.com/Hadabadra/madaei-hatanach/issues/{x})' for x in n)+'.'

# --- בעלי חיים ---
F='guides/animal/data/animal-data.js'; S=open(F,encoding='utf8').read()
# #768 #770 קוף — ברכת הרואה (ברכות נח ע״ב). את ״מדור המבול״ לא הוספנו: אין לכך מקור בדיווח, והמקור שבכרטיס (סנהדרין קט ע״א) מדבר בדור הפלגה
edit('קוף', lambda o: addnote(o,'הרואה קוף מברך ״ברוך משנה הבריות״ (ברכות נח ע״ב; שולחן ערוך אורח חיים רכה, ח). '+iss(768,770)))
# #793 כלב ים — ״טהורה״ בספרא לעניין טומאה, לא לאכילה
edit('כלב ים', lambda o: addnote(o,'״חיה טהורה״ שבספרא היא לעניין טומאת עורו, ולא לאכילה: באכילה הוא אסור, כשאר בעלי חיים שבמים שאין להם סנפיר וקשקשת (ויקרא יא, י). '+iss(793)))
# #792 עכבר — ירושלמי דמאי א, ג
edit('עכבר', lambda o: addnote(o,'בירושלמי (דמאי א, ג) מסופר על רבי פנחס בן יאיר, שבא למקום שהעכברים היו אוכלים בו את התבואה, ואמר שהדבר בא משום שאינם מעשרים; כשקיבלו עליהם לעשר — פסקה המכה. '+iss(792)))
# #794 שעיר — אינו שעיר העזים של הקרבנות
edit('שעיר', lambda o: addnote(o,'אין לבלבלו עם ״שעיר עזים״ שהוקרב לה׳ במקדש (כגון שעיר החטאת ושעיר המשתלח). '+iss(794)))
open(F,'w',encoding='utf8').write(S); print('בע״ח — בוצע')


# --- דומם ---
F='guides/domem/data/domem-data.js'; S=open(F,encoding='utf8').read()
def beitzit(o):
    o['identification']='אניית-משא (לפי אוצר לעזי רש״י) — לא אומת.'
    addnote(o,'בעברית של ימינו ״ביצית״ היא תא הביצה של האשה; כאן המילה בלשון חז״ל, ולפי לעז רש״י — שם לספינה. '+iss(787))
edit('ביצית', beitzit)
open(F,'w',encoding='utf8').write(S); print('דומם — בוצע')

# --- אישים בתנ״ך ---
F='guides/people/data/people-data.js'; S=open(F,encoding='utf8').read()
# #753 אליעזר = עוג (מסכת סופרים כא, ט; פרקי דרבי אליעזר טז)
edit('אליעזר', lambda o: addnote(o,'יש אומרים שאליעזר הוא עוג מלך הבשן (מסכת סופרים כא, ט; וכן בפרקי דרבי אליעזר טז). '+iss(753)))
# #765 ידו בן זכריהו — רק הפסוק שבו הוא נזכר; השאר הם ״ידו״ = יָדוֹ
def ido(o):
    o['verses']=[v for v in o['verses'] if v['ref']=='דברי הימים א כז, כא']
    o['cat']='divreihayamim'; o['era']='תקופת שמואל, שאול ודוד'
    o['roles']=['נגיד לחצי שבט המנשה בגלעד']
edit('ידו', ido)
# #785 צרפית
def tzarfatit(o):
    o.update(cat='melachim', gender='נ', era='תקופת המלכים ובית ראשון')
    o['roles']=['אלמנה','כלכלה את אליהו כשברח מאחאב']
    if 'יונה' not in o['children']: o['children']=['יונה']
    addnote(o,'לפי המדרש היא אמו של יונה הנביא, ובנה שהחיה אליהו הוא יונה (רד״ק מלכים א יז, ט בשם מדרש; ירושלמי סוכה ה, א). '+iss(785))
    if not o['verses']:
        o['verses']=[{'ref':'מלכים א יז, ט','text':'ק֠וּם לֵ֤ךְ צָֽרְפַ֙תָה֙ אֲשֶׁ֣ר לְצִיד֔וֹן וְיָשַׁבְתָּ֖ שָׁ֑ם הִנֵּ֨ה צִוִּ֥יתִי שָׁ֛ם אִשָּׁ֥ה אַלְמָנָ֖ה לְכַלְכְּלֶֽךָ׃'}]
edit('צרפית', tzarfatit)
# #805 אברהם — מקור לשם אמו בשדה, וכרטיס לאמתלאי
def avraham(o):
    o.setdefault('fieldSources',{})['mother']='בבא בתרא צא ע״א'
edit('אברהם', avraham)
if '"name":"אמתלאי בת כרנבו"' not in S:
    card={"id":"p2130","era":"עשרה דורות מנח עד אברהם","name":"אמתלאי בת כרנבו","cat":"sefer-bereshit","aliases":["אמתלאי"],"gender":"נ","father":"כרנבו","mother":"","spouses":["תרח"],"children":["אברהם"],"siblings":[],"roles":["אם אברהם אבינו"],"tribe":"","birthPlace":"","dwelling":"","deathPlace":"","burialPlace":"","age":"","note":"שמה אינו מפורש במקרא, אלא בגמרא: ״אמיה דאברהם — אמתלאי בת כרנבו״ (בבא בתרא צא ע״א). "+iss(805),"verses":[],"midrash":[{"ref":"בבלי, בבא בתרא צא ע״א","text":"ואמר רב חנן בר רבא אמר רב: אמיה דאברהם — אמתלאי בת כרנבו."}],"fieldSources":{"father":"בבא בתרא צא ע״א","children":"בבא בתרא צא ע״א"}}
    i=S.find('"id":"p0093"'); i=S.rfind('{',0,i)
    S=S[:i]+json.dumps(card,ensure_ascii=False,separators=(',',':'))+','+S[i:]
open(F,'w',encoding='utf8').write(S); print('אישים — בוצע')

# --- צומח (ליטרל JS, לא JSON) — #803 בטנים: כינוי ״פיסטוק״ ---
F='guides/flora/data/flora-data.js'; S=open(F,encoding='utf8').read()
i=S.find('{name:"בטנים"'); j=S.find('\n  {name:',i+5)
seg=S[i:j]
if 'aliases:[]' in seg:
    S=S[:i]+seg.replace('aliases:[]','aliases:["פיסטוק"]',1)+S[j:]
    open(F,'w',encoding='utf8').write(S); print('צומח — בוצע')
