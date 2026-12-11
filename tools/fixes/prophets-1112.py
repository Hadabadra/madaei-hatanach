# בדיקת הנביאים מול שלשלת הקבלה ברמב״ם (הקדמה למשנה תורה) ומול שבע הנביאות (מגילה יד ע״א) — #950, 11/12/2026.
# מוסיף תפקיד ״נביא/נביאה״ במקום שחסר, מתקן תקופה שגויה, ומוסיף את מלאכי הנביא שלא היה לו ערך. אידמפוטנטי.
import json, re, os, urllib.request
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../guides/people/data/people-data.js')
s = open(F, encoding='utf-8').read()
ROLE = {  # מזהה: (תפקיד, מקור)
 'p1849': ('נביא', 'הושע א, א'), 'p1482': ('נביא', 'עמוס א, א; ז, יד'), 'p1672': ('נביא', 'יואל א, א'),
 'p1134': ('נביא', 'נחום א, א'), 'p1724': ('נביא', 'צפניה א, א'), 'p1821': ('נביא', 'ירמיהו א, א–ה'),
 'p1699': ('נביא', 'זכריה א, א'), 'p1917': ('נביא', 'מלכים א יא, כט'), 'p1698': ('נביא', 'דברי הימים ב כד, כ; רמב״ם, הקדמה למשנה תורה'),
 'p0547': ('נביאה', 'שופטים ד, ד; מגילה יד ע״א'), 'p0547s1': ('נביאה', 'שופטים ד, ד; מגילה יד ע״א'),
 'p0099': ('נביאה', 'מגילה יד ע״א'), 'p1102': ('נביאה', 'מגילה יד ע״א'), 'p0558': ('נביאה', 'מגילה יד ע״א'),
 'p1842': ('נביאה', 'מגילה יד ע״א')}
FIXROLE = {'p0856': ('הנביא', 'הנביאה'), 'p1312': ('הנביא', 'הנביאה')}
ERA = {'p0348': 'גלות בבל ובית שני', 'p0973': 'תקופת שמואל, שאול ודוד', 'p0264': 'תקופת השופטים'}
n = 0
def fix(m):
    global n
    o = json.loads(m.group(0)); i = o['id']; ch = False
    if i in ROLE and not any(r in ('נביא', 'הנביא', 'נביאה', 'הנביאה') for r in o.get('roles', [])):
        o['roles'] = o.get('roles', []) + [ROLE[i][0]]; o.setdefault('fieldSources', {})['roles'] = ROLE[i][1]; ch = True
    if i in FIXROLE and FIXROLE[i][0] in o.get('roles', []):
        o['roles'] = [FIXROLE[i][1] if r == FIXROLE[i][0] else r for r in o['roles']]; ch = True
    if i in ERA and o.get('era') != ERA[i]: o['era'] = ERA[i]; ch = True
    if not ch: return m.group(0)
    n += 1; return json.dumps(o, ensure_ascii=False, separators=(',', ':'))
s = re.sub(r'\{"id":"p\d+[a-z0-9]*"[^\n]*?(?=,\{"id":"|,?\s*\n)', fix, s)
if '"name":"מלאכי הנביא"' not in s:
    d = json.load(urllib.request.urlopen('https://www.sefaria.org/api/v3/texts/Malachi.1.1?version=hebrew', timeout=40))
    t = re.sub(r'<[^>]+>', '', d['versions'][0]['text']).replace('&thinsp;', '').strip()
    nid = max(int(x) for x in re.findall(r'"id":"p(\d+)', s)) + 1
    o = {'id': f'p{nid}', 'era': 'גלות בבל ובית שני', 'name': 'מלאכי הנביא', 'cat': 'treasar', 'aliases': ['מלאכי'], 'gender': 'ז',
         'father': '', 'mother': '', 'spouses': [], 'children': [], 'siblings': [], 'roles': ['נביא'], 'tribe': '', 'birthPlace': '',
         'dwelling': '', 'deathPlace': '', 'burialPlace': '', 'age': '',
         'note': 'אחרון הנביאים, בימי בית שני. לפי הרמב״ם (הקדמה למשנה תורה) — עם חגי וזכריה מבית דינו של עזרא, הם אנשי כנסת הגדולה. אינו הערך ״מלאכי״ שנוצר מן המילה ״מלאכי״ (שליחַי) בספר מלכים.',
         'verses': [{'ref': 'מלאכי א, א', 'text': t}], 'midrash': [], 'academic': [], 'expanded': False}
    end = s.index('\n];', s.index('const DATA'))
    s = s[:end].rstrip() + ',\n' + json.dumps(o, ensure_ascii=False, separators=(',', ':')) + s[end:]; n += 1
open(F, 'w', encoding='utf-8').write(s); print('תוקנו/נוספו', n)
