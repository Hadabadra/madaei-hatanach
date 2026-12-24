"""#1242 — דבורה: מיזוג שני הכרטיסים העודפים (p0547, p0547s1) לכרטיס p0188 ״דבורה הנביאה״.
מעביר כל פסוק, מקור, כינוי ומקור-שדה שאין ב-p0188, מוחק את שני הכרטיסים,
ומעדכן את כרטיס ההבחנה p0547d ל-p0188 ול-p1936 (דבורה מינקת רבקה).
הרצה חוזרת אינה משנה דבר.
"""
import json, os
P = 'guides/people/data/people-data.js'
L = open(P, encoding='utf8').read().split('\n')
def load(i):
    return json.loads(L[i].rstrip().rstrip(','))
def dump(o, comma):
    return json.dumps(o, ensure_ascii=False, separators=(',', ':')) + (',' if comma else '')
idx = {}
for i, l in enumerate(L):
    try:
        o = json.loads(l.rstrip().rstrip(','))
    except Exception:
        continue
    if isinstance(o, dict) and o.get('id'):
        idx[o['id']] = i
main_i = idx['p0188']
main = load(main_i)
before_refs = {v['ref'] for v in main.get('verses', [])}
before_mid = {(m.get('ref') or m.get('source'), m.get('text') or m.get('note')) for m in main.get('midrash', [])}
for pid in ('p0547', 'p0547s1'):
    if pid not in idx:
        continue
    o = load(idx[pid])
    for v in o.get('verses', []):
        if v['ref'] not in {x['ref'] for x in main.get('verses', [])}:
            main.setdefault('verses', []).append(v)
    for m in o.get('midrash', []):
        key = (m.get('ref') or m.get('source'), m.get('text') or m.get('note'))
        if key not in before_mid and key not in {(x.get('ref') or x.get('source'), x.get('text') or x.get('note')) for x in main.get('midrash', [])}:
            main.setdefault('midrash', []).append(m)
    for k, v in (o.get('fieldSources') or {}).items():
        if not main.get('fieldSources', {}).get(k):
            main.setdefault('fieldSources', {})[k] = v
    for a in o.get('aliases', []):
        if a not in main.setdefault('aliases', []):
            main['aliases'].append(a)
if 'דבורה' not in main.get('aliases', []):
    main.setdefault('aliases', []).append('דבורה')
L[main_i] = dump(main, L[main_i].rstrip().endswith(','))
for pid in ('p0547', 'p0547s1'):
    if pid in idx:
        L[idx[pid]] = None
if 'p0547d' in idx:
    d = load(idx['p0547d'])
    d['disambig'] = ['p0188', 'p1936']
    d['note'] = ('שם משותף ל-2 אישים שונים בתנ״ך ([#545](https://github.com/Hadabadra/madaei-hatanach/issues/545)). '
                 'האישים עצמם: דבורה הנביאה · דבורה מינקת רבקה.')
    L[idx['p0547d']] = dump(d, L[idx['p0547d']].rstrip().endswith(','))
L = [x for x in L if x is not None]
open(P, 'w', encoding='utf8').write('\n'.join(L))
after_refs = {v['ref'] for v in main.get('verses', [])}
print('פסוקים ב-p0188:', len(main.get('verses', [])), '· חדשים:', sorted(after_refs - before_refs),
      '· כרטיסים שנמחקו:', [p for p in ('p0547', 'p0547s1') if p in idx])
