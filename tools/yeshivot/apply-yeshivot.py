# מוסיף לקטגוריה schools (״הזוגות, בתי המדרש והישיבות״) במדריך אנשי התלמוד את tools/yeshivot/yeshivot.js (#933). אידמפוטנטי.
import json, re, subprocess, os, urllib.request, urllib.parse
D = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(D, '../../guides/amoraim/data/amoraim-data.js')
L = json.loads(subprocess.check_output(['node', '-e', f'console.log(JSON.stringify(require("{D}/yeshivot.js")))']))
s = open(F, encoding='utf-8').read(); st = s.index('const DATA'); end = s.index('\n];', st)
have = set(re.findall(r'^\{"name":"([^"]+)"', s[st:end], re.M))
cache = {}
def txt(r):
    if r not in cache:
        d = json.load(urllib.request.urlopen('https://www.sefaria.org/api/v3/texts/' + urllib.parse.quote(r) + '?version=hebrew', timeout=40))
        x = d['versions'][0]['text'] if d.get('versions') else ''
        f = lambda x: ' '.join(f(i) for i in x) if isinstance(x, list) else (x or '')
        cache[r] = re.sub(r'[֑-ׇ]', '', re.sub(r'<[^>]+>', '', f(x)))
    return cache[r]
add, bad = [], []
for name, al, role, place, yrs, expl, refs in L:
    if name in have: continue
    unv = [d for d, r, k in refs if k not in txt(r)]; bad += unv
    add.append(json.dumps({'name': name, 'cat': 'schools', 'aliases': al, 'role': role, 'dor': '', 'place': place, 'mentions': 0, 'inMishnah': False,
        'methods': [{'explanation': expl + (f' (לא אומת מול הנוסח: {"; ".join(unv)})' if unv else '')}],
        'midrash': [{'ref': d, 'text': ''} for d, r, k in refs], 'src': '; '.join(d for d, r, k in refs),
        'life': {'from': yrs[0], 'to': yrs[1], 'approx': True, 'basis': 'שנות פעילות לפי המקורות, בקירוב'}}, ensure_ascii=False, separators=(',', ':')))
if add:
    head = s[:end].rstrip()
    if not head.endswith(','): head += ','
    s = head + '\n' + ',\n'.join(add) + s[end:]
s = s.replace('"label":"הזוגות ובתי המדרש"', '"label":"הזוגות, בתי המדרש והישיבות"')
s = re.sub(r'("id":"schools"[^}]*"blurb":")[^"]*', r'\1חמשת הזוגות, בתי המדרש של הלל ושמאי, ומושבי הסנהדרין והישיבות לאורך הדורות — מכנסת הגדולה, יבנה, אושא וטבריה ועד ישיבות נהרדעא, סורא, פומבדיתא ומחוזא.', s, count=1)
open(F, 'w', encoding='utf-8').write(s)
print(f'נוספו {len(add)}; לא אומתו: {bad}')
