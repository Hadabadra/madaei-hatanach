"""#1244 (חלק 2, לאישור הבעלים) — איחוד כרטיסי ה״מטרוניתא״ לכרטיס אחד: הסבר המילה,
הערה שאלו כמה נשים שונות, וכל המקורות לפי שם החכם שמופיע לידם.
הרצה חוזרת אינה משנה דבר.
"""
import json, re
P = 'guides/amoraim/data/amoraim-data.js'
L = open(P, encoding='utf8').read().split('\n')
def is_matrona(o):
    return isinstance(o, dict) and ('מטרונ' in (o.get('name') or '')) and o.get('cat') == 'umot'
cards = []
for i, l in enumerate(L):
    try:
        o = json.loads(l.rstrip().rstrip(','))
    except Exception:
        continue
    if is_matrona(o):
        cards.append((i, o))
if not cards:
    print('אין כרטיסי מטרוניתא — כבר אוחד')
elif len(cards) == 1 and cards[0][1].get('name') == 'מטרוניתא':
    print('כבר כרטיס אחד')
else:
    def sage_of(nm):
        m = re.match(r'^המטרוניתא \(עם (.+)\)$', nm)
        if m:
            return m.group(1)
        if 'ששאלה את רבי יוסי' in nm:
            return 'רבי יוסי'
        return 'לא זוהה בן השיח'
    groups = []
    seen = {}
    for i, o in cards:
        s = sage_of(o.get('name') or '')
        if s not in seen:
            seen[s] = len(groups)
            groups.append((s, []))
        groups[seen[s]][1].extend(o.get('midrash', []))
    # סדר: לפי הופעה; "לא זוהה" אחרון (הוא כבר אחרון בקובץ)
    total_refs = sum(len(v) for _, v in groups)
    mid = []
    for s, items in groups:
        for m in items:
            text = m.get('text') or m.get('note') or ''
            prefix = ('לא זוהה בן השיח: ' if s == 'לא זוהה בן השיח' else 'עם %s: ' % s)
            item = {'ref': m.get('ref') or m.get('source') or '', 'text': prefix + text}
            mid.append(item)
    expl = ('מטרוניתא (מטרונה) — אישה רומית חשובה. במקורות יש כמה מטרונות שונות, ואין זה בהכרח אותה אישה. '
            'המקורות מרוכזים כאן לפי שם החכם שמופיע לידם בקטע (סריקה אוטומטית; השיוך לא אומת).')
    card = {'name': 'מטרוניתא', 'cat': 'umot', 'aliases': ['מטרונה', 'מטרוניתא'], 'role': 'אשה רומית חשובה (מטרונה)',
            'dor': '', 'place': '', 'mentions': 0, 'inMishnah': False,
            'methods': [{'explanation': expl}], 'midrash': mid, 'note': 'לא אומת'}
    drop = {i for i, _ in cards}
    first = cards[0][0]
    out = []
    for i, l in enumerate(L):
        if i == first:
            out.append(json.dumps(card, ensure_ascii=False, separators=(',', ':')) + ',')
        if i in drop:
            continue
        out.append(l)
    open(P, 'w', encoding='utf8').write('\n'.join(out))
    print('אוחדו', len(cards), 'כרטיסים · מקורות:', total_refs, '->', len(mid), '· קבוצות:', len(groups),
          '· שמות החכמים:', [s for s, _ in groups])
