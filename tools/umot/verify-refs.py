# בודק מול נוסח ספריא: מילת האימות בכל מראה מקום, וכל ציטוט ״...״ בהסבר — שהוא אכן מופיע באחד המקורות.
import json, re, subprocess, sys, urllib.request, urllib.parse, os
src = sys.argv[1]
items = json.loads(subprocess.check_output(['node', '-e', f'console.log(JSON.stringify(require("{os.path.abspath(src)}")))']))
cache = {}
def norm(s):
    s = re.sub(r'<[^>]+>', ' ', s); s = re.sub(r'[֑-ׇ]', '', s)
    s = s.replace('״', '"').replace('׳', "'"); s = re.sub(r'[^א-ת ]', ' ', s)
    return re.sub(r'\s+', ' ', s)
LIB = os.environ.get('OTZARIA_LIB', '/home/claude/sivan22/otzaria-library/אוצריא')
LIBBOOKS = {'מלחמת היהודים': 'ספרות עזר/תולדות עם ישראל/יוסף בן מתתיהו/מלחמת היהודים.txt',
            'מקבים א': 'ספרות עזר/תולדות עם ישראל/ספר מקבים א (תרגום כהנא).txt',
            'מגילת אנטיוכוס': 'ספרות עזר/תולדות עם ישראל/מגילת אנטיוכוס.txt',
            'סדר הדורות': 'ספרות עזר/תולדות עם ישראל/סדר הדורות.txt'}
def text(ref):
    if ref in cache: return cache[ref]
    if ref.startswith('LIB:'):   # ספר מספריית אוצריא (git clone של Sivan22/otzaria-library), לא מספריא
        try: cache[ref] = norm(open(os.path.join(LIB, LIBBOOKS[ref[4:]]), encoding='utf-8').read())
        except Exception: cache[ref] = ''
        return cache[ref]
    try:
        u = 'https://www.sefaria.org/api/v3/texts/' + urllib.parse.quote(ref) + '?version=hebrew'
        d = json.load(urllib.request.urlopen(u, timeout=40)); t = d['versions'][0]['text'] if d.get('versions') else ''
        flat = lambda x: ' '.join(flat(i) for i in x) if isinstance(x, list) else (x or '')
        cache[ref] = norm(flat(t))
    except Exception as e: cache[ref] = ''
    return cache[ref]
out = {}
for it in items:
    name, refs, expl = it[0], it[6], it[5]
    res = []
    allt = ''
    for disp, sref, kw in refs:
        if not sref: res.append([disp, None]); continue
        t = text(sref); allt += ' ' + t
        res.append([disp, bool(t) and norm(kw).strip() in t])
    bad = [q for q in re.findall(r'״([^״]+)״', expl) if len(q.split()) > 1 and norm(q).strip() not in allt]
    out[name] = {'refs': res, 'badQuotes': bad}
    print(name, ['✓' if r[1] else ('–' if r[1] is None else '✗') for r in res], ('ציטוטים לא נמצאו: ' + ' | '.join(bad)) if bad else '')
json.dump(out, open(src.replace('.js', '-verify.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
