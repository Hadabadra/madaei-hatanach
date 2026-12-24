"""#1236 — הכרטיס ״אבטיח״ (מדריך הצומח): הורדת הוודאות מ״ודאי״ ל״סביר״ והוספת ״לא אומת״,
עם אזכור שאזכורי רש״י שכבר בכרטיס תומכים בזיהוי אבטיח בתקופת רש״י. הרצה חוזרת אינה משנה דבר.
"""
P = 'guides/flora/data/flora-data.js'
s = open(P, encoding='utf8').read()
OLD_CONF = 'latin:"אבטיח (Citrullus lanatus)", confidence:"ודאי", wiki:"אבטיח",'
NEW_CONF = 'latin:"אבטיח (Citrullus lanatus)", confidence:"סביר", wiki:"אבטיח",'
OLD_EXPL = 'explanation:"אחד מחמשת מיני המזון המצרי שנתגעגעו אליהם בני ישראל במדבר."'
NEW_EXPL = ('explanation:"אחד מחמשת מיני המזון המצרי שנתגעגעו אליהם בני ישראל במדבר. '
            'הזיהוי עם אבטיח מצוי (Citrullus lanatus) לא אומת ממקור מחקרי שהצלחנו לבדוק; '
            'אזכורי רש״י בתרגום המילים (בודיק״א) שכבר בכרטיס תומכים בזיהוי אבטיח בתקופת רש״י."')
changed = False
if OLD_CONF in s:
    s = s.replace(OLD_CONF, NEW_CONF, 1); changed = True
if OLD_EXPL in s:
    s = s.replace(OLD_EXPL, NEW_EXPL, 1); changed = True
if changed:
    open(P, 'w', encoding='utf8').write(s)
print('עודכן' if changed else 'ללא שינוי')
