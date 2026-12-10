# #778: סריקת התנ״ך (נוסח ספריא, Tanach with Text Only) אחר תאריכים מפורשים בפסוק. הקלט: קובצי ספר JSON בתיקייה הנוכחית.
# הפלט: /home/claude/src/tanakh-dates.json — מועמדים; ההשוואה ל-dates.js וההוספה נעשות ביד (תיאור המאורע).
import json,re,os,sys
HEB={"Genesis":"בראשית","Exodus":"שמות","Leviticus":"ויקרא","Numbers":"במדבר","Deuteronomy":"דברים","Joshua":"יהושע","Judges":"שופטים","I_Samuel":"שמואל א","II_Samuel":"שמואל ב","I_Kings":"מלכים א","II_Kings":"מלכים ב","Isaiah":"ישעיה","Jeremiah":"ירמיה","Ezekiel":"יחזקאל","Hosea":"הושע","Joel":"יואל","Amos":"עמוס","Obadiah":"עובדיה","Jonah":"יונה","Micah":"מיכה","Nahum":"נחום","Habakkuk":"חבקוק","Zephaniah":"צפניה","Haggai":"חגי","Zechariah":"זכריה","Malachi":"מלאכי","Psalms":"תהלים","Proverbs":"משלי","Job":"איוב","Song_of_Songs":"שיר השירים","Ruth":"רות","Lamentations":"איכה","Ecclesiastes":"קהלת","Esther":"אסתר","Daniel":"דניאל","Ezra":"עזרא","Nehemiah":"נחמיה","I_Chronicles":"דברי הימים א","II_Chronicles":"דברי הימים ב"}
def heb(n):
    o=['','א','ב','ג','ד','ה','ו','ז','ח','ט'];t=['','י','כ','ל','מ','נ','ס','ע','פ','צ'];h=['','ק','ר','ש','ת']
    s=h[n//100]+t[(n%100)//10]+o[n%10]
    return s.replace('יה','טו').replace('יו','טז')
clean=lambda s:re.sub(r'\s+',' ',re.sub(r'[^א-ת ]',' ',re.sub(r'[֑-ׇ]','',re.sub(r'<[^>]+>|\{[^}]*\}','',s.replace('־',' ')))))
ORD={'הראשון':1,'השני':2,'השלישי':3,'הרביעי':4,'החמישי':5,'הששי':6,'השביעי':7,'השמיני':8,'התשיעי':9,'העשירי':10,'עשתי עשר':11,'האחד עשר':11,'השנים עשר':12,'שנים עשר':12}
NAMES={'ניסן':1,'האביב':1,'זיו':2,'סיון':3,'האיתנים':7,'בול':8,'כסלו':9,'כסלי':9,'טבת':10,'שבט':11,'אדר':12,'אלול':6}
U={'אחד':1,'שנים':2,'שני':2,'שלשה':3,'שלושה':3,'ארבעה':4,'חמשה':5,'ששה':6,'שבעה':7,'שמונה':8,'תשעה':9,'עשרה':10,'עשר':10}
MO=["","ניסן","אייר","סיון","תמוז","אב","אלול","תשרי","חשון","כסלו","טבת","שבט","אדר"]
def day(words):
    w=words.split(); n=0
    if not w: return None
    if w[0]=='עשרים': n=20; w=w[1:]
    elif w[0]=='שלשים': return 30
    if w and w[0].startswith('ו') and n: w[0]=w[0][1:]
    if not w: return n or None
    if w[0] in('אחד','אחת') and len(w)>1 and w[1] in('עשר','עשרה'): return n+11
    if w[0] in('שנים','שתים','שני') and len(w)>1 and w[1] in('עשר','עשרה'): return n+12
    if w[0] in U:
        v=U[w[0]]
        if len(w)>1 and w[1] in ('עשר','עשרה') and v<10: v+=10
        return n+v
    return n or None
rx=[re.compile(r'(?:ב|ו?ב)(?P<d>(?:עשרים ו?)?(?:אחד|אחת|שנים|שתים|שני|שלשה|ארבעה|חמשה|ששה|שבעה|שמונה|תשעה|עשרה|עשור)(?: עשר| עשרה)?|שלשים) (?:יום )?ל?חדש(?: (?P<m>ה\S+(?: עשר)?|\S+))?'),
    re.compile(r'בחדש (?P<m>ה\S+(?: עשר)?) (?:ב|ו?ב)(?P<d>(?:עשרים ו?)?(?:אחד|אחת|שנים|שתים|שלשה|ארבעה|חמשה|ששה|שבעה|שמונה|תשעה|עשרה)(?: עשר| עשרה)?)'),
    re.compile(r'ב?אחד לחדש(?: (?P<m>ה\S+(?: עשר)?|\S+))?')]
out=[]
for b,hb in HEB.items():
    t=json.load(open(b+'.json'))
    for ci,ch in enumerate(t):
        for vi,v in enumerate(ch):
            s=clean(v)
            for r in rx:
                for m in r.finditer(s):
                    d=m.groupdict().get('d'); mo=m.groupdict().get('m') or ''
                    dd=1 if r is rx[2] else (10 if d=='עשור' else day(d or ''))
                    mn=ORD.get(mo.strip()) or ORD.get(' '.join(mo.split()[:2])) or NAMES.get(mo.strip())
                    out.append({'ref':f"{hb} {heb(ci+1)}:{heb(vi+1)}",'day':dd,'month':MO[mn] if mn else '','text':s[:220]})
seen=set();res=[]
for o in out:
    k=(o['ref'],o['day'],o['month'])
    if k in seen: continue
    seen.add(k); res.append(o)
json.dump(res,open('/home/claude/src/tanakh-dates.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
print(len(res), sum(1 for o in res if o['month'] and o['day']))
