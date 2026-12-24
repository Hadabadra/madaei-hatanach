"""#1243 — הכרטיס ״פסח״ (p1119): הסבר קצר מהפסוקים — משפחת נתינים שעלתה מבבל, לא חג הפסח.
נחמיה ג, ו (יוידע בן פסח) — ייתכן שהוא איש אחר בשם פסח: לא אומת.
הרצה חוזרת אינה משנה דבר.
"""
import json
P = 'guides/people/data/people-data.js'
L = open(P, encoding='utf8').read().split('\n')
NOTE = ('פסח — משפחה מבני הנתינים שעלו מבבל (עזרא ב, מט; נחמיה ז, נא), ולא חג הפסח. '
        'הפסוק בנחמיה ג, ו (יוידע בן פסח) מובא בבניין חומת ירושלים — ייתכן שהוא איש אחר בשם פסח: לא אומת.')
changed = 0
for i, l in enumerate(L):
    try:
        o = json.loads(l.rstrip().rstrip(','))
    except Exception:
        continue
    if not isinstance(o, dict):
        continue
    if o.get('id') == 'p1119':
        if o.get('note') != NOTE:
            o['note'] = NOTE
            L[i] = json.dumps(o, ensure_ascii=False, separators=(',', ':')) + (',' if l.rstrip().endswith(',') else '')
            changed += 1
    # דינה (p0860) ואבשלום (p1339): אין להם רשומת disambig — ממלאים אותה בכרטיס האיש הקיים
    fill = {'p0860': 'p1769', 'p1339': 'p1870'}
    if o.get('id') in fill and o.get('disambig') != [fill[o.get('id')]]:
        o['disambig'] = [fill[o.get('id')]]
        L[i] = json.dumps(o, ensure_ascii=False, separators=(',', ':')) + (',' if l.rstrip().endswith(',') else '')
        changed += 1
if changed:
    open(P, 'w', encoding='utf8').write('\n'.join(L))
print('עודכן:', changed)
