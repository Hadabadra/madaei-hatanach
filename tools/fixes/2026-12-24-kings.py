"""#1208 — כרטיסים חדשים לאלה בן בעשא (p2152) ולהושע בן אלה (p2153),
ותיקון זמרי: פסוקי מלך ישראל ופירוש אברבנאל עוברים ל-p0410s2, ובכרטיס p0410 נשאר ציון
שפסוק זכריה/זרח שבדברי הימים א ב, ו הוא על זמרי בן זרח, איש אחר. הרצה חוזרת אינה משנה דבר.
"""
import json, re, urllib.parse, urllib.request
P = 'guides/people/data/people-data.js'
L = open(P, encoding='utf8').read().split('\n')
def dump(o, comma=True):
    return json.dumps(o, ensure_ascii=False, separators=(',', ':')) + (',' if comma else '')
def get(ref):
    u = 'https://www.sefaria.org/api/v3/texts/' + urllib.parse.quote(ref) + '?version=hebrew'
    d = json.load(urllib.request.urlopen(u, timeout=40))
    t = d['versions'][0]['text']
    if isinstance(t, list):
        t = ' '.join(t)
    t = re.sub(r'<[^>]+>|\{.\}|&[a-z]+;', ' ', t)
    t = t.replace('[', '').replace(']', '').replace('׀', '')
    return re.sub(r'\s+', ' ', t).strip()
num = {1: 'א', 2: 'ב', 3: 'ג', 4: 'ד', 5: 'ה', 6: 'ו', 7: 'ז', 8: 'ח', 9: 'ט', 10: 'י',
       11: 'יא', 12: 'יב', 13: 'יג', 14: 'יד', 15: 'טו', 16: 'טז', 17: 'יז', 18: 'יח', 20: 'כ', 30: 'ל'}
def verse(en_ref, he_book, he_ch, n):
    return {'ref': '%s %s, %s' % (he_book, he_ch, num[n]), 'text': get(en_ref)}
idx = {}
cards = []
for i, l in enumerate(L):
    try:
        o = json.loads(l.rstrip().rstrip(','))
    except Exception:
        continue
    if isinstance(o, dict) and o.get('id'):
        idx[o['id']] = i
        cards.append(o)
# ---- כרטיסים חדשים ----
new = {}
if 'p2152' not in idx:
    verses = [verse('I Kings 16:%d' % n, 'מלכים א', 'טז', n) for n in range(6, 15)]
    new['p2152'] = {'id': 'p2152', 'era': 'תקופת המלכים ובית ראשון', 'name': 'אלה בן בעשא', 'cat': 'melachim',
        'aliases': [], 'gender': 'ז', 'father': 'בעשא', 'mother': '', 'spouses': [], 'children': ['הושע בן אלה'], 'siblings': [],
        'roles': ['מלך ישראל'], 'tribe': '', 'birthPlace': '', 'dwelling': '', 'deathPlace': '', 'burialPlace': '',
        'age': '', 'note': 'מלך ישראל אחרי בעשא אביו; נהרג על ידי זמרי שר מחצית הרכב (מלכים א טז).',
        'verses': verses, 'midrash': [], 'academic': [], 'expanded': False, 'relIds': {'father': 'p0370', 'children': ['p2153']}}
if 'p2153' not in idx:
    verses = [verse('II Kings 15:30', 'מלכים ב', 'טו', 30)]
    verses += [verse('II Kings 17:%d' % n, 'מלכים ב', 'יז', n) for n in range(1, 7)]
    verses += [verse('II Kings 18:%d' % n, 'מלכים ב', 'יח', n) for n in (9, 10)]
    new['p2153'] = {'id': 'p2153', 'era': 'תקופת המלכים ובית ראשון', 'name': 'הושע בן אלה', 'cat': 'melachim',
        'aliases': [], 'gender': 'ז', 'father': 'אלה בן בעשא', 'mother': '', 'spouses': [], 'children': [], 'siblings': [],
        'roles': ['מלך ישראל'], 'tribe': '', 'birthPlace': '', 'dwelling': '', 'deathPlace': '', 'burialPlace': '',
        'age': '', 'note': 'מלך ישראל האחרון; קשר נגד פקח בן רמליהו והרגו, ובימיו נכבשה שומרון והוגלו ישראל (מלכים ב יז-יח).',
        'verses': verses, 'midrash': [], 'academic': [], 'expanded': False, 'relIds': {'father': 'p2152'}}
if new:
    end = next(i for i, l in enumerate(L) if l.startswith('];'))
    if not L[end - 1].rstrip().endswith(','):
        L[end - 1] = L[end - 1].rstrip() + ','
    add = [dump(new[k]) for k in ('p2152', 'p2153') if k in new]
    L[end:end] = add
# ---- קשרי אב ובן הדדיים (מונע ממצאי ולידציה חדשים) ----
def ensure_child(parent_id, child_id, child_name):
    if parent_id not in idx:
        return
    i = idx[parent_id]
    p = json.loads(L[i].rstrip().rstrip(','))
    changed = False
    ch = p.setdefault('children', [])
    if child_name not in ch:
        ch.append(child_name)
        changed = True
    r = p.setdefault('relIds', {})
    rc = r.get('children')
    if rc is None:
        rc = []
        r['children'] = rc
    if child_id not in rc:
        rc.append(child_id)
        changed = True
    if changed:
        L[i] = dump(p, L[i].rstrip().endswith(','))
ensure_child('p0370', 'p2152', 'אלה בן בעשא')
ensure_child('p2152', 'p2153', 'הושע בן אלה')
if 'p2153' in idx:
    i = idx['p2153']
    t = json.loads(L[i].rstrip().rstrip(','))
    if t.get('father') != 'אלה בן בעשא':
        t['father'] = 'אלה בן בעשא'
        t.setdefault('relIds', {})['father'] = 'p2152'
        L[i] = dump(t, L[i].rstrip().endswith(','))
# ---- זמרי ----
if 'p0410' in idx and 'p0410s2' in idx:
    a = json.loads(L[idx['p0410']].rstrip().rstrip(','))
    b = json.loads(L[idx['p0410s2']].rstrip().rstrip(','))
    king_refs = ['מלכים א טז, ט', 'מלכים א טז, י', 'מלכים א טז, יב', 'מלכים א טז, טו', 'מלכים א טז, טז', 'מלכים א טז, יח']
    moved_v = [v for v in a.get('verses', []) if v['ref'] in king_refs]
    a['verses'] = [v for v in a.get('verses', []) if v['ref'] not in king_refs]
    have = {v['ref'] for v in b.get('verses', [])}
    b['verses'] = [v for v in moved_v if v['ref'] not in have] + b.get('verses', [])
    moved_m = [m for m in a.get('midrash', []) if (m.get('ref') or '') == 'אברבנאל על מלכים א טז, ט']
    a['midrash'] = [m for m in a.get('midrash', []) if (m.get('ref') or '') != 'אברבנאל על מלכים א טז, ט']
    have_m = {(m.get('ref'), m.get('text')) for m in b.get('midrash', [])}
    b['midrash'] = b.get('midrash', []) + [m for m in moved_m if (m.get('ref'), m.get('text')) not in have_m]
    a['note'] = ('הפסוק בדברי הימים א ב, ו (וּבְנֵי זֶרַח זִמְרִי) ופירוש הרלב״ג עליו נסבים על זמרי בן זרח — '
                 'איש אחר בשם זמרי — ולא על זמרי בן סלוא; לא אומת.')
    b['name'] = 'זמרי מלך ישראל'
    b['roles'] = ['מלך ישראל']
    b['era'] = 'תקופת המלכים ובית ראשון'
    b['note'] = 'מלך ישראל; קשר על אלה בן בעשא והרגו, ומלך שבעת ימים בתרצה עד שנשרף בית המלך עליו (מלכים א טז).'
    L[idx['p0410']] = dump(a, L[idx['p0410']].rstrip().endswith(','))
    L[idx['p0410s2']] = dump(b, L[idx['p0410s2']].rstrip().endswith(','))
if 'p0410d' in idx:
    d = json.loads(L[idx['p0410d']].rstrip().rstrip(','))
    d['note'] = (d.get('note') or '').replace('זמרי (מל׳ ב ט)', 'זמרי מלך ישראל')
    L[idx['p0410d']] = dump(d, L[idx['p0410d']].rstrip().endswith(','))
# ---- הושע המשותף ----
if 'p1226' in idx:
    h = json.loads(L[idx['p1226']].rstrip().rstrip(','))
    if 'p2153' not in (h.get('disambig') or []):
        h['disambig'] = (h.get('disambig') or []) + ['p2153']
    if 'הושע בן אלה' not in (h.get('note') or ''):
        h['note'] = (h.get('note') or '').replace('האישים עצמם: הושע בן נון · הושע בן בארי · הושע בן עזזיהו.',
                                                  'האישים עצמם: הושע בן נון · הושע בן בארי · הושע בן עזזיהו · הושע בן אלה.')
    L[idx['p1226']] = dump(h, L[idx['p1226']].rstrip().endswith(','))
open(P, 'w', encoding='utf8').write('\n'.join(L))
print('נוספו:', list(new), '· p0410s2:', 'זמרי מלך ישראל' if 'p0410s2' in idx else '')
