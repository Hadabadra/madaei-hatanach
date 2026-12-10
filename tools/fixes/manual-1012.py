# -*- coding: utf-8 -*-
"""תיקוני תוכן מדיווחים (10/12/2026): #765 #785 #805 #842 #843 #844 #845 #846. אידמפוטנטי ככל האפשר."""
import json, re, os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
P = os.path.join(ROOT, 'guides', 'people', 'data', 'people-data.js')
L = open(P, encoding='utf8').read().split('\n')
def idx(name):
    for k, l in enumerate(L):
        if l and l.startswith('{') and re.search(r'"name":"' + re.escape(name) + '"', l): return k
    return None
def get(k): return json.loads(L[k].rstrip().rstrip(','))
def put(k, e): L[k] = json.dumps(e, ensure_ascii=False, separators=(',', ':')) + (',' if L[k].rstrip().endswith(',') else '')
def note(e, t):
    if t not in (e.get('note') or ''): e['note'] = ((e.get('note') or '') + ' · ' + t).strip(' ·')
# #846 — אליה (מלאכי ג) אינו מלך; חז״ל: אליהו הנביא
k = idx('אליה (מלאכי ג)'); e = get(k); e['roles'] = [r for r in e['roles'] if r != 'מלך'] or ['הנביא']
note(e, 'חז״ל מבינים שזהו אליהו הנביא (#846)'); put(k, e)
# #842/#843 — ידו: רק הפסוק בדברי הימים א כז, כא
k = idx('ידו'); e = get(k); e['verses'] = [v for v in e['verses'] if v['ref'].startswith('דברי הימים א כז')]; note(e, 'הוסרו פסוקים שאינם על האדם (#842)'); put(k, e)
# #765 — ״ידו (בן יונה)״ נוצר משגיאת עץ (פסוקים על היונה העוף) — נמחק
# #844/#845 — ״יוסף בן פרת״: ״בן פרת״ הוא כינוי של יוסף בן יעקב — נמחק, הכינוי נוסף ליוסף
drop = {'ידו (בן יונה)', 'יוסף בן פרת'}
ids = set()
for n in drop:
    k = idx(n)
    if k is not None: ids.add(get(k)['id']); L[k] = None
L = [l for l in L if l is not None]
for k, l in enumerate(L):
    if l and l.startswith('{') and any(i in l for i in ids):
        e = get(k)
        if isinstance(e.get('disambig'), list): e['disambig'] = [x for x in e['disambig'] if x not in ids]
        put(k, e)
k = idx('יוסף בן יעקב'); e = get(k); e['aliases'] = list(dict.fromkeys((e.get('aliases') or []) + ['בן פרת', 'בן פרת יוסף'])); put(k, e)
# #785 — צרפית: לפי המדרש — אשת אמיתי ואם יונה
k = idx('צרפית'); e = get(k); e['spouses'] = ['אמיתי']; note(e, 'אשת אמיתי לפי הצעת משתמש (#785) — לא אומת'); put(k, e)
# #805 — כרטיס לאם אברהם
if idx('אמתלאי בת כרנבו') is None:
    k = idx('אברהם'); new = {'id': 'p3001', 'era': 'עשרה דורות מנח עד אברהם', 'name': 'אמתלאי בת כרנבו', 'cat': 'sefer-bereshit', 'aliases': ['אם אברהם'],
        'gender': 'נ', 'father': 'כרנבו', 'mother': '', 'spouses': ['תרח'], 'children': ['אברהם'], 'siblings': [], 'roles': ['אם אברהם אבינו'], 'tribe': '',
        'birthPlace': '', 'dwelling': '', 'deathPlace': '', 'burialPlace': '', 'age': '', 'note': 'שמה אינו מפורש במקרא — מקורו בגמרא (#805).',
        'verses': [], 'midrash': [{'ref': 'בבלי, בבא בתרא צא ע״א', 'text': 'אמיה דאברהם – אמתלאי בת כרנבו'}], 'academic': []}
    L.insert(k + 1, json.dumps(new, ensure_ascii=False, separators=(',', ':')) + ',')
open(P, 'w', encoding='utf8').write('\n'.join(L)); print('ok', ids)
