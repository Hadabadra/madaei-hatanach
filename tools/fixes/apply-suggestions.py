# -*- coding: utf-8 -*-
"""מחיל הצעות עריכה ממשתמשים (Issues) על הנתונים: הסבר, כינויים, זיהוי מודרני, אחים, מקום לידה, שם.
קלט: /tmp/sugg.json (מספר → גוף). --dry מדפיס בלבד. כל שינוי נרשם בשדה note: ״לפי הצעת משתמש (#N)״."""
import json, re, os, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
DRY = '--dry' in sys.argv
GUIDE = {'אישים בתנ״ך': 'people', 'אנשים מהתלמוד': 'amoraim', 'בע״ח': 'animal', 'צומח': 'flora', 'דומם': 'domem', 'מקומות': 'places', 'בית המקדש': 'beithamikdash'}
FILE = lambda g: os.path.join(ROOT, 'guides', g, 'data', (g + '.js') if g == 'places' else (g + '-data.js'))
FIELD = {'הסבר': 'explanation', 'כינויים': 'aliases', 'זיהוי מודרני': 'modern', 'אחים/אחיות': 'siblings', 'מקום לידה': 'birthPlace', 'שם': 'name'}
STOP = r'(?=\s*(?:•|\* \*\*|מקור לשדה|מקורות בתנ״ך|מקורות חז״ל|מקורות נוספים|הסבר מהמציע|---|$))'
skip = set(int(x) for x in (os.environ.get('SKIP') or '').split(',') if x)
sugg = json.load(open('/tmp/sugg.json', encoding='utf8'))
def flat(b): return re.sub(r'\s+', ' ', re.sub(r'\*\*', '', b))
loaded = {}
def load(g):
    if g in loaded: return loaded[g]
    s = open(FILE(g), encoding='utf8').read()
    loaded[g] = s; return s
changes = []
for n, body in sorted(sugg.items(), key=lambda kv: int(kv[0])):
    n = int(n)
    if n in skip: continue
    b = flat(body)
    m = re.search(r'הצעת עריכה:\s*(.+?)\s*(?:•|\*)\s*מדריך:\s*(\S+(?: \S+)?)', b)
    if not m: continue
    name, gl = m.group(1).strip(), m.group(2).strip()
    so = re.search(r'שם במקור:\s*(.+?)\s*(?:•|\*|###|מה השתנה)', b)
    if so: name = so.group(1).strip()
    g = next((v for k, v in GUIDE.items() if gl.startswith(k)), None)
    if not g: continue
    for lbl, fld in FIELD.items():
        fm = re.search(r'(?:•|\*)\s*' + re.escape(lbl) + r':\s*(.*?)\s*←\s*(.+?)' + STOP, b)
        if fm: changes.append((n, g, name, fld, fm.group(2).strip().replace('~~', '')))
for c in changes: print(c[0], c[1], c[2], c[3], '→', c[4][:90])
if DRY: sys.exit()
def spans(s):
    """רשימת (התחלה, סוף) של כל אובייקט ברמה הראשונה בתוך const DATA = [ ... ]"""
    st = s.index('[', s.index('const DATA'))
    out, depth, ins, esc, start = [], 0, False, False, None
    for k in range(st + 1, len(s)):
        c = s[k]
        if ins:
            if esc: esc = False
            elif c == '\\': esc = True
            elif c == '"': ins = False
            continue
        if c == '"': ins = True
        elif c == '{':
            if depth == 0: start = k
            depth += 1
        elif c == '}':
            depth -= 1
            if depth == 0: out.append((start, k + 1))
        elif c == ']' and depth == 0: break
    return out
from collections import defaultdict
todo = defaultdict(list)
for n, g, name, fld, val in changes: todo[g].append((n, name, fld, val))
for g, items in todo.items():
    s = open(FILE(g), encoding='utf8').read()
    sp = spans(s); objs = {}
    for a, b in sp:
        t = s[a:b]
        mm = re.search(r'"name": ?"((?:[^"\\]|\\.)*)"', t)
        if mm: objs.setdefault(json.loads('"' + mm.group(1) + '"'), (a, b))
    edits = {}
    for n, name, fld, val in items:
        if name not in objs: print('  ✗ לא נמצא', n, g, name); continue
        a, b = objs[name]
        e = edits.get((a, b)) or json.loads(re.sub(r',(\s*[}\]])', r'\1', s[a:b]))
        if fld == 'aliases':
            e['aliases'] = list(dict.fromkeys((e.get('aliases') or []) + [x.strip() for x in re.split(r'[,،]', re.sub(r'\(.*?\)|\[.*?\]', '', val)) if x.strip()]))
        elif fld == 'siblings': e['siblings'] = [x.strip() for x in val.split(',') if x.strip()]
        elif fld == 'name':
            e.setdefault('aliases', [])
            if e['name'] not in e['aliases']: e['aliases'].append(e['name'])
            e['name'] = val
        elif fld in ('explanation', 'modern') and e.get('methods'): e['methods'][0][fld] = val
        else: e[fld] = val
        note = 'לפי הצעת משתמש (#%d)' % n
        if note not in (e.get('note') or ''): e['note'] = ((e.get('note') or '') + ' · ' + note).strip(' ·')
        edits[(a, b)] = e
    for (a, b), e in sorted(edits.items(), reverse=True):
        orig = s[a:b]
        js = json.dumps(e, ensure_ascii=False, separators=(',', ':')) if '\n' not in orig else json.dumps(e, ensure_ascii=False, indent=2).replace('\n', '\n  ')
        s = s[:a] + js + s[b:]
    open(FILE(g), 'w', encoding='utf8').write(s)
    print('✓', g, len(edits))
