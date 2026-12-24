# -*- coding: utf-8 -*-
"""#909 — מוסיף ל״אנשים מהתלמוד״ (umot) כרטיס לכל ״מטרוניתא״ לפי בן השיח, מתוך out.json של scan.py.
אידמפוטנטי: מוחק כרטיסים קודמים שנוצרו כאן (src: matrona-scan) ובונה מחדש. כרטיס ר׳ יוסי הקיים מקבל את מקורותיו."""
import json, re, os
D = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(D, '..', '..')
out = json.load(open(os.path.join(D, 'out.json'), encoding='utf8'))
BAD = re.compile(r'^(פירוש|רש"י|רש״י|מתנות|עץ)')
def clean_who(w):
    w = re.sub(r'\s+(רבי|רב|ר\'|רבן)$', '', w).strip()
    return {'רבי חסדא': 'רב חסדא', 'רבי כהנא': 'רב כהנא', 'רבי יודה': 'רבי יהודה', 'רבי יוסה': 'רבי יוסי', 'רבי לעזר': 'רבי אלעזר', 'רבי אהרן': 'לא זוהה'}.get(w, w)
groups = {}
for g in out:
    w = clean_who(g['who'])
    if w != 'לא זוהה' and (len(w.split()) < 2 or re.search(r'רבי (אף|וחוזר|כ|ישכן)$', w)): w = 'לא זוהה'
    for r in g['refs']:
        if BAD.match(r['he']): continue
        groups.setdefault(w, []).append(r)
p = os.path.join(ROOT, 'guides', 'amoraim', 'data', 'amoraim-data.js')
L = open(p, encoding='utf8').read().split('\n')
def is_scan_line(l):
    try:
        o = json.loads(l.rstrip().rstrip(','))
    except Exception:
        return False
    return isinstance(o, dict) and o.get('src') == 'matrona-scan'
L = [l for l in L if not is_scan_line(l)]
i = next(k for k, l in enumerate(L) if re.match(r'\{"name": ?"המטרוניתא \(ששאלה את רבי יוסי\)"', l))
mid = lambda rs: [{'ref': r['he'], 'text': r['snip']} for r in rs]
# כרטיס ר׳ יוסי הקיים — מוסיפים את מקורותיו
e = json.loads(L[i].rstrip(','))
have = {m['ref'] for m in e['midrash']}
e['midrash'] += [m for m in mid(groups.pop('רבי יוסי', [])) if m['ref'] not in have]
e['methods'][0]['explanation'] = re.sub(r' \(#909\).*$', '', e['methods'][0]['explanation']) + ' (#909) נוספו כל המקומות שבהם מטרונה משוחחת עם רבי יוסי — השיוך לפי שם החכם בקטע, לא אומת שבכולם זו אותה אישה.'
L[i] = json.dumps(e, ensure_ascii=False, separators=(',', ':')) + ','
new = []
for who, rs in sorted(groups.items(), key=lambda kv: (kv[0] == 'לא זוהה', -len(kv[1]))):
    nm = 'מטרוניתא — אזכורים שלא זוהו' if who == 'לא זוהה' else 'המטרוניתא (עם %s)' % who
    expl = ('אזכורי ״מטרונה/מטרוניתא״ (אישה רומית חשובה) שלא נמצא בהם בן שיח מזוהה — לא זוהה מי היא.' if who == 'לא זוהה'
            else 'מטרונה (אישה רומית חשובה) שנזכרת בשיחה עם %s. במקורות יש כמה מטרונות שונות; השיוך לכרטיס זה — לפי שם החכם הסמוך בקטע (סריקה אוטומטית), לא אומת.' % who)
    new.append(json.dumps({'name': nm, 'cat': 'umot', 'aliases': ['מטרונה', 'מטרוניתא'], 'role': 'אשה רומית חשובה (מטרונה)', 'dor': '', 'place': '',
        'mentions': 0, 'inMishnah': False, 'methods': [{'explanation': expl}], 'midrash': mid(rs), 'src': 'matrona-scan', 'note': 'לא אומת'}, ensure_ascii=False, separators=(',', ':')) + ',')
L[i + 1:i + 1] = new
open(p, 'w', encoding='utf8').write('\n'.join(L))
print('כרטיסים חדשים:', len(new), '· מקורות:', sum(len(v) for v in groups.values()))
