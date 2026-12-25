"""#1207 — מקור לשדה spouses בכרטיסי השבטים: 'ספר הישר, וישב'.
כל השמות אומתו מול הקטעים מספר הישר, וישב שנמצאים בכרטיסי הנשים (ממקור ספריא, #650-#658).
הרצה חוזרת אינה משנה דבר.
"""
import json
P = 'guides/people/data/people-data.js'
L = open(P, encoding='utf8').read().split('\n')
IDS = {'p0505', 'p0658', 'p0683', 'p0722', 'p0763', 'p0792', 'p0800', 'p0837', 'p0929', 'p1358', 'p1906'}
SRC = 'ספר הישר, וישב'
changed = []
for i, l in enumerate(L):
    try:
        o = json.loads(l.rstrip().rstrip(','))
    except Exception:
        continue
    if not isinstance(o, dict) or o.get('id') not in IDS:
        continue
    fs = o.setdefault('fieldSources', {})
    if fs.get('spouses') != SRC:
        fs['spouses'] = SRC
        L[i] = json.dumps(o, ensure_ascii=False, separators=(',', ':')) + (',' if l.rstrip().endswith(',') else '')
        changed.append(o['id'])
if changed:
    open(P, 'w', encoding='utf8').write('\n'.join(L))
print('עודכנו:', changed)
