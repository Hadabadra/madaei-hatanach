#!/usr/bin/env python3
# #929 — הורדת התוספתא כולה מספריא (נוסח וינה, לא ליברמן) ל-_עבודה/tosefta/<מסכת>.json : [[הלכה, ...] לכל פרק]
# הרצה: python3 tools/tosefta/fetch.py   (מטמון: מדלג על מסכת שכבר הורדה)
import json, os, urllib.request, urllib.parse
OUT = '_עבודה/tosefta'; os.makedirs(OUT, exist_ok=True)
idx = json.load(urllib.request.urlopen('https://www.sefaria.org/api/index/', timeout=120))
books = []
def walk(n):
    if isinstance(n, dict):
        t = str(n.get('title', ''))
        if t.startswith('Tosefta ') and '(Lieberman)' not in t and 'contents' not in n: books.append((t, n.get('heTitle')))
        for v in n.values(): walk(v)
    elif isinstance(n, list):
        for v in n: walk(v)
walk(idx)
ok = fail = 0
for en, he in books:
    name = he.replace('תוספתא ', '').strip()
    p = os.path.join(OUT, name + '.json')
    if os.path.exists(p): ok += 1; continue
    try:
        d = json.load(urllib.request.urlopen('https://www.sefaria.org/api/v3/texts/' + urllib.parse.quote(en) + '?version=hebrew', timeout=120))
        json.dump({'en': en, 'he': he, 'text': d['versions'][0]['text']}, open(p, 'w', encoding='utf-8'), ensure_ascii=False); ok += 1
    except Exception as e:
        print('נכשל', en, e); fail += 1
print('מסכתות:', len(books), 'הצליחו:', ok, 'נכשלו:', fail)
