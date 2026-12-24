"""#1244 (חלק 1) — מחיקת העותק השני של סריקת ה״מטרוניתא״ (34 כרטיסים, שורות 3747-3780).
בודק שכל מקור של העותק השני כבר נמצא בעותק הראשון (כולל הכרטיס הקיים על ר׳ יוסי),
ורץ רק אם כל המקורות מכוסים. הרצה חוזרת אינה משנה דבר.
"""
import json
P = 'guides/amoraim/data/amoraim-data.js'
L = open(P, encoding='utf8').read().split('\n')
scan = []
for i, l in enumerate(L):
    try:
        o = json.loads(l.rstrip().rstrip(','))
    except Exception:
        continue
    if isinstance(o, dict) and o.get('src') == 'matrona-scan':
        scan.append((i, o))
if len(scan) <= 31:
    print('אין עותק כפול (כרטיסי סריקה:', len(scan), ')')
else:
    first, second = scan[:31], scan[31:]
    covered = set()
    for i, l in enumerate(L[:scan[0][0]]):
        try:
            o = json.loads(l.rstrip().rstrip(','))
        except Exception:
            continue
        if isinstance(o, dict) and 'מטרונית' in (o.get('name') or ''):
            covered |= {m.get('ref') for m in o.get('midrash', [])}
    for _, o in first:
        covered |= {m.get('ref') for m in o.get('midrash', [])}
    missing = [m.get('ref') for _, o in second for m in o.get('midrash', []) if m.get('ref') not in covered]
    if missing:
        raise SystemExit('חסרים מקורות בעותק הראשון — לא נמחק: %r' % missing[:5])
    drop = {i for i, _ in second}
    L = [l for i, l in enumerate(L) if i not in drop]
    open(P, 'w', encoding='utf8').write('\n'.join(L))
    print('נמחקו', len(second), 'כרטיסים כפולים · נשארו', len(scan) - len(second), 'כרטיסי סריקה + הכרטיס הקיים')
