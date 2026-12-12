# -*- coding: utf-8 -*-
"""בונה מדריכים ייעודיים (#811–#824) — מדריך מסכת/ספר בתבנית של ערכין/סוכה.

כל מדריך מוגדר בקובץ specs/<id>.py (CATS + ENTRIES + SVG), והבונה:
  1. מושך מספריא (api/v3, נוסח עברי) את הטקסט של כל מראה מקום,
  2. מוצא בו את המילים שבחרנו (q) ומעתיק משם עד ~28 מילים — כך שכל ציטוט נבדק מול הנוסח,
  3. ציטוט שלא נמצא בנוסח — הבנייה נכשלת (לא כותבים ציטוט שלא נמצא),
  4. כותב guides/<id>/data/<id>-data.js, <id>-data-images.js ושני ה-loaders.

הרצה: python3 tools/tractate-guides/build.py <id>   (מטמון בקשות: ~/.cache/tg-sefaria)
"""
import json, os, re, sys, base64, hashlib, urllib.request, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CACHE = os.path.expanduser('~/.cache/tg-sefaria')
os.makedirs(CACHE, exist_ok=True)

# ---------- ספריא ----------
def _fetch(ref):
    fn = os.path.join(CACHE, hashlib.md5(ref.encode()).hexdigest() + '.json')
    if os.path.exists(fn):
        return json.load(open(fn, encoding='utf8'))
    url = 'https://www.sefaria.org/api/v3/texts/' + urllib.parse.quote(ref) + '?version=hebrew'
    with urllib.request.urlopen(url, timeout=60) as r:
        d = json.load(r)
    json.dump(d, open(fn, 'w', encoding='utf8'), ensure_ascii=False)
    return d

def _flat(t):
    if isinstance(t, list):
        return ' '.join(_flat(x) for x in t)
    return t or ''

NIKUD = re.compile('[֑-ׇ]')
def clean(s):
    s = re.sub(r'<[^>]+>', '', s)
    s = re.sub(r'&[a-z]+;', ' ', s)
    s = re.sub(r'\{[^}]*\}', '', s)
    s = NIKUD.sub('', s.replace('\u05be', ' '))
    s = re.sub(r'[\(\[][^\)\]]{0,40}[\)\]]', lambda m: m.group(0) if re.search('[א-ת]{3}', m.group(0)) else '', s)
    return re.sub(r'\s+', ' ', s).strip()

def text_of(sref):
    d = _fetch(sref)
    vs = d.get('versions') or []
    if not vs:
        raise SystemExit('אין נוסח עברי ל-' + sref)
    return clean(_flat(vs[0].get('text')))

def _norm(s):
    return re.sub(r'[^א-ת ]', '', s.replace('״', '').replace('׳', '').replace('"', '').replace("'", ''))

def _has(full, q):
    return (' ' + ' '.join(x for x in (_norm(w) for w in full.split(' ')) if x) + ' ').find(' ' + ' '.join(_norm(q).split()) + ' ') >= 0

def dafs(a, b):
    """רשימת עמודים מ-a עד b, למשל dafs(73, 76) → 73a..76b"""
    return ['%d%s' % (i, s) for i in range(a, b + 1) for s in 'ab']

def excerpt(sref, q, n=28):
    """הציטוט מתחיל במילים q (אחרי נירמול) ונמשך עד n מילים."""
    full = text_of(sref)
    words = full.split(' ')
    idx = [i for i, w in enumerate(words) if _norm(w)]
    nw = [_norm(words[i]) for i in idx]
    qw = _norm(q).split()
    for j in range(len(nw) - len(qw) + 1):
        if nw[j:j + len(qw)] == qw:
            i = idx[j]
            out = words[i:i + n]
            tail = '...' if i + n < len(words) else ''
            head = '...' if i > 0 else ''
            return head + ' '.join(out).rstrip(',:;') + tail
    raise SystemExit('❌ לא נמצא בנוסח: ' + sref + ' :: ' + q)

# ---------- תוויות עבריות ----------
def heb(n):
    if n <= 0: return ''
    out = ''
    for v, l in ((400,'ת'),(300,'ש'),(200,'ר'),(100,'ק')):
        while n >= v: out += l; n -= v
    if n == 15: return out + 'טו'
    if n == 16: return out + 'טז'
    for v, l in ((90,'צ'),(80,'פ'),(70,'ע'),(60,'ס'),(50,'נ'),(40,'מ'),(30,'ל'),(20,'כ'),(10,'י')):
        if n >= v: out += l; n -= v; break
    if n: out += 'אבגדהוזחט'[n - 1]
    return out

def daf_he(d):
    m = re.match(r'(\d+)([ab])', d)
    return heb(int(m.group(1))) + ('.' if m.group(2) == 'a' else ':')

# מקור: (sefaria_ref, תווית עברית, מילות פתיחה)
def M(tr_en, tr_he, ch, mi, q, n=28):
    return {'s': 'Mishnah_%s.%d.%d' % (tr_en, ch, mi), 'ref': 'משנה, %s %s, %s' % (tr_he, heb(ch), heb(mi)), 'q': q, 'n': n}
def B(tr_en, tr_he, daf, q, n=28):
    if isinstance(daf, (list, tuple)):   # חיפוש הדף מתוך רשימה
        for d in daf:
            try:
                if _has(text_of('%s.%s' % (tr_en, d)), q): return B(tr_en, tr_he, d, q, n)
            except Exception: pass
        return {'s': None, 'err': 'בבלי %s %s: %s' % (tr_en, daf, q)}
    return {'s': '%s.%s' % (tr_en, daf), 'ref': 'בבלי, %s %s' % (tr_he, daf_he(daf)), 'q': q, 'n': n}
def R(book_en, book_he, ch, hal, q, n=28):
    if not hal:   # חיפוש ההלכה בפרק לפי המילים
        segs = _fetch('Mishneh_Torah,_%s.%d' % (book_en, ch))['versions'][0]['text']
        for i, h in enumerate(segs, 1):
            if _has(clean(_flat(h)), q):
                return R(book_en, book_he, ch, i, q, n)
        return {'s': None, 'err': 'רמב"ם %s %d: %s' % (book_en, ch, q)}
    return {'s': 'Mishneh_Torah,_%s.%d.%d' % (book_en, ch, hal), 'ref': 'רמב"ם, הלכות %s %s, %s' % (book_he, heb(ch), heb(hal)), 'q': q, 'n': n}
def T(book_en, book_he, ch, v, q, n=28):
    return {'s': '%s.%d.%d' % (book_en, ch, v), 'ref': '%s, %s %s' % (book_he, heb(ch), heb(v)), 'q': q, 'n': n}

def resolve(src):
    src = {k: v for k, v in src.items() if k != 'masechet'}
    if src.get('err'): raise SystemExit('❌ לא נמצא: ' + src['err'])
    return {'ref': src['ref'], 'text': excerpt(src['s'], src['q'], src.get('n', 28))}

# ---------- כתיבה ----------
def svg_uri(svg):
    svg = svg.strip()
    if 'xmlns=' not in svg:
        svg = svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ', 1)
    return 'data:image/svg+xml;base64,' + base64.b64encode(svg.encode('utf8')).decode()

LOADER = '''<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="UTF-8"></head>
<body>
<script src="{id}-data.js"></script>
<script>
try {{
  parent.postMessage({{ __madaeiHatanachLoader: true, cat: '{id}', ok: true, data: (typeof DATA !== 'undefined') ? DATA : [], cats: (typeof CATS !== 'undefined') ? CATS : [], images: (typeof CARD_IMAGES !== 'undefined') ? CARD_IMAGES : {{}} }}, '*');
}} catch(e) {{
  parent.postMessage({{ __madaeiHatanachLoader: true, cat: '{id}', ok: false, error: String(e) }}, '*');
}}
</script>
</body></html>
'''
IMG_LOADER = '''<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="UTF-8"></head>
<body>
<script src="{id}-data-images.js"></script>
<script>
try {{
  parent.postMessage({{ __madaeiHatanachImages: true, cat: '{id}', ok: true, images: (typeof CARD_IMAGES !== 'undefined') ? CARD_IMAGES : {{}} }}, '*');
}} catch(e) {{
  parent.postMessage({{ __madaeiHatanachImages: true, cat: '{id}', ok: false, error: String(e) }}, '*');
}}
</script>
</body></html>
'''

ERRORS = []
_NAMES = {}
def _exists(cat, name):
    if cat not in _NAMES:
        d = os.path.join(ROOT, 'guides', cat, 'data')
        fn = next((os.path.join(d, f) for f in (cat + '-data.js', cat + '.js') if os.path.exists(os.path.join(d, f))), None)
        js = open(fn, encoding='utf8').read() if fn else ''
        _NAMES[cat] = set(re.findall(r'"?name"?: ?["\']([^"\']+)["\']', js))
    ok = name in _NAMES[cat]
    if not ok: print('  ⚠ קישור לערך שאינו קיים הושמט: %s / %s' % (cat, name))
    return ok

def build(spec):
    gid = spec.ID
    out_dir = os.path.join(ROOT, 'guides', gid, 'data')
    os.makedirs(out_dir, exist_ok=True)
    images = {}
    data = []
    for e in spec.ENTRIES:
        x = {'masechet': e.get('masechet') or spec.MASECHET, 'name': e['name'], 'cat': e['cat'], 'aliases': e.get('aliases', []),
             'daf': e.get('daf', ''), 'explanation': e['explanation'], 'note': e.get('note', ''),
             'makorot': []}
        for s in e.get('src', []):
            try:
                x['makorot'].append(resolve(s) if 's' in s else s)
            except SystemExit as err:
                ERRORS.append(e['name'] + ': ' + str(err))
        if e.get('dafs'): x['dafs'] = e['dafs']
        if e.get('unitKind') or getattr(spec, 'UNIT', None): x['unitKind'] = e.get('unitKind') or spec.UNIT
        if e.get('see'):
            x['see'] = [{'cat': c, 'entry': n} for c, n in e['see'] if _exists(c, n)]
            if not x['see']: del x['see']
        if e.get('table'): x['table'] = e['table']
        if e.get('plugin'): x['plugin'] = e['plugin']
        if e.get('svg'):
            keys = []
            for i, sv in enumerate(e['svg'] if isinstance(e['svg'], list) else [e['svg']]):
                uri = svg_uri(spec.SVG[sv] if sv in spec.SVG else sv)
                k = next((kk for kk, vv in images.items() if vv == uri), None)   # אותו איור — מפתח אחד
                if not k:
                    k = '%s%03d' % (gid[:3], len(images) + 1)
                    images[k] = uri
                keys.append(k)
            x['img'] = keys[0]
            if len(keys) > 1: x['gallery'] = keys[1:]
        data.append(x)
    if ERRORS:
        print('\n'.join(ERRORS)); raise SystemExit('נכשל: %d מקורות' % len(ERRORS))
    head = '// מדריך ייעודי: %s (%s) — נוצר ע״י tools/tractate-guides/build.py %s מתוך specs/%s.py.\n' \
           '// כל ציטוט ב-makorot נבדק מול נוסח ספריא בזמן הבנייה; ההסברים — בלשוננו. אל תערכו ידנית: ערכו את ה-spec ובנו שוב.\n' \
           % (spec.TITLE, spec.ISSUE, gid, gid)
    js = head + 'const CATS = ' + json.dumps(spec.CATS, ensure_ascii=False, indent=1) + ';\n' \
         + 'const DATA = ' + json.dumps(data, ensure_ascii=False) + ';\n' \
         + 'const CARD_IMAGES = {};\n'
    open(os.path.join(out_dir, gid + '-data.js'), 'w', encoding='utf8').write(js)
    open(os.path.join(out_dir, gid + '-data-images.js'), 'w', encoding='utf8').write(
        '// #54: איורים סכמטיים (SVG) של %s-data.js — נטענים בעצלות דרך _images-loader.html\nconst CARD_IMAGES = %s;\n'
        % (gid, json.dumps(images, ensure_ascii=False)))
    open(os.path.join(out_dir, '_loader.html'), 'w', encoding='utf8').write(LOADER.format(id=gid))
    open(os.path.join(out_dir, '_images-loader.html'), 'w', encoding='utf8').write(IMG_LOADER.format(id=gid))
    print('✓ %s: %d ערכים, %d מקורות, %d איורים' % (gid, len(data), sum(len(d['makorot']) for d in data), len(images)))
