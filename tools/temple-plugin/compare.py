#!/usr/bin/env python3
"""tools/temple-plugin/compare.py <beit-hamikdash-src-dir> [--apply]
משווה את רשימות הכלים וההדגמות שבתוסף ״בית המקדש״ (github.com/yoniny/beit-hamikdash) למדריכים שלנו (#1063).
לוקח רק שם הפריט ומראי המקום (לא את הלשון שליקטו מחברי התוסף). --apply: מוסיף כרטיס לכל כלי חסר
בקטגוריה ״כלי שרת וכלי העבודה״ במדריך בית המקדש, עם המקורות וכפתור לתוסף. הרצה חוזרת אינה מכפילה."""
import re, sys, glob, json, os
src = sys.argv[1]; apply = '--apply' in sys.argv
root = os.path.join(os.path.dirname(__file__), '..', '..')
items = {}
for f in sorted(glob.glob(src + '/src/[0-9]*.js') + glob.glob(src + '/sheni/src/[0-9]*.js')):
    t = open(f, encoding='utf-8', errors='ignore').read()
    for m in re.finditer(r'\{\s*(?:key|k):\s*"[^"]+",[^\n]*?name:\s*"([^"]+)"([^\n]*)', t):
        name, rest = m.group(1), m.group(2)
        refs = re.findall(r'\[\s*"([^"]{3,60})",\s*\{\s*book', rest)
        v = re.search(r'verse:\s*"([^"]+)"', rest)
        if v:
            book = ''
            for x in v.group(1).split(';'):
                x = x.strip(); mb = re.match(r'^(.*?)\s([א-ת]{1,3}),\s', x)
                if re.match(r'^[א-ת]{1,3},\s', x) and book: x = book + ' ' + x
                elif mb: book = mb.group(1)
                refs.append(x)
        items.setdefault(name, set()).update(r for r in refs if not r.startswith('רש״י') or ' ' in r)
ours = set()
for f in glob.glob(root + '/guides/**/data/*-data.js', recursive=True):
    t = open(f, encoding='utf-8', errors='ignore').read()
    ours |= set(re.findall(r'"name":\s*"([^"]+)"', t))
    for a in re.findall(r'"aliases":\s*\[([^\]]*)\]', t): ours |= set(re.findall(r'"([^"]+)"', a))
def key(s): return re.sub(r'^ה', '', re.sub(r'\s*\(.*?\)|\s*—.*$', '', re.sub(r'[׳״\'"]', '', s)).strip())
ok = {key(o) for o in ours}
missing = {n: sorted(r) for n, r in items.items() if key(n) not in ok}
print(f'{len(items)} פריטים בתוסף · {len(items) - len(missing)} קיימים אצלנו · {len(missing)} חסרים')
rep = os.path.join(root, 'docs', 'השוואה-תוסף-בית-המקדש.md')
with open(rep, 'w', encoding='utf-8') as w:
    w.write('# השוואה לתוסף ״בית המקדש״ (#1063)\n\nנוצר ב-`tools/temple-plugin/compare.py`. רק שמות ומראי מקום — הלשון שליקטו מחברי התוסף לא הועתקה.\n\n')
    w.write(f'{len(items)} כלים והדגמות בתוסף; {len(missing)} לא היו במדריכים שלנו:\n\n')
    for n, r in sorted(missing.items()): w.write(f'- **{n}** — {"; ".join(r) or "בלי מראה מקום בתוסף"}\n')
if apply:
    p = os.path.join(root, 'guides/beithamikdash/data/beithamikdash-data.js')
    s = open(p, encoding='utf-8').read()
    if "id:'kli-sharet'" not in s:
        s = s.replace("CATS = [\n", "CATS = [\n  {id:'kli-sharet', num:'כא', label:'כלי שרת וכלי העבודה', blurb:'הכלים שבהם עבדו במקדש — לפי המשנה (תמיד, שקלים, יומא) ולפי סוף מלכים א ז — כפי שהם מוצגים בתלת-ממד בתוסף ״בית המקדש״.'},\n", 1)
    i = s.index('DATA = [') + len('DATA = [')
    add = []
    for n, r in sorted(missing.items()):
        if f'"name": "{n}"' in s: continue
        e = {'name': n, 'cat': 'kli-sharet', 'aliases': [], 'verses': [{'ref': x, 'text': ''} for x in r][:6],
             'methods': [{'label': '', 'explanation': 'מכלי המקדש ועבודתו. בתוסף ״בית המקדש״ אפשר לראות אותו בתלת-ממד, עם לשון המקורות; כאן — מראי המקום.'}],
             'plugin': 'temple'}
        add.append('\n  ' + json.dumps(e, ensure_ascii=False) + ',')
    s = s[:i] + ''.join(add) + s[i:]
    open(p, 'w', encoding='utf-8').write(s)
    print('נוספו', len(add), 'כרטיסים')
