#!/usr/bin/env python3
"""#1136 / #1014 — יוסיפון פרק א: הארצות והעמים של בני יפת, לכרטיסי האישים (שדה midrash). חוזר על עצמו בלי נזק.
המקור: ויקיטקסט, ״יוסיפון/פרק א״ (לפי דפוסי מנטובה, קושטא וּונציה ה׳ש״ד), מתוך קובץ הגיבוי הרשמי (wikisource-dump.py).
  python3 tools/history/yosippon-yefet.py <yos.json>     # {כותרת הדף: קוד הוויקי}
הנוסח מצוטט כלשונו; אין כאן פירוש או זיהוי שלנו. ״אשכנז״ אינו מפורש בפרק, ולכן אין לו תוספת."""
import json, re, sys
IDS = {'גומר': 'p0029', 'מדי': 'p0031', 'יון': 'p0032', 'תובל': 'p0033', 'משך': 'p0034', 'תירס': 'p0035', 'ריפת': 'p0037',
       'תוגרמה': 'p0038', 'אלישה': 'p0039', 'תרשיש': 'p0040', 'כתים': 'p0041', 'דודנים': 'p0042'}
REF = 'יוסיפון, פרק א (נוסח הדפוס, מתוך ויקיטקסט)'
wiki = json.load(open(sys.argv[1], encoding='utf-8'))['יוסיפון/פרק א']
F = 'guides/people/data/people-data.js'
s = open(F, encoding='utf-8', newline='').read()
bare = lambda t: re.sub('[\u0591-\u05C7]', '', t)
done = 0
for line in wiki.split('\n'):
    m = re.match(r'\*+\s*\{\{צ\|([^}|]+)\}\}\s*(.+)', line)
    if not m: continue
    name = re.sub('^בני ', '', bare(m[1])).replace('יוון', 'יון').strip()
    if name not in IDS: sys.exit('שם לא מוכר: ' + name)
    text = re.sub(r"\{\{[^}]*\}\}|'''|<[^>]+>", '', bare(m[1]) + ' ' + m[2]).strip().rstrip(':')
    i = s.index('"id":"%s"' % IDS[name]) if '"id":"%s"' % IDS[name] in s else s.index('"id": "%s"' % IDS[name])
    j = re.compile(r'"midrash":\s*\[').search(s, i); k = re.compile(r'"id":\s*"p\d+"').search(s, i + 8)
    assert j and j.start() < k.start(), name
    if REF in s[i:k.start()]: continue
    empty = re.match(r'\s*\]', s[j.end():])
    s = s[:j.end()] + json.dumps({'ref': REF, 'text': text}, ensure_ascii=False) + ('' if empty else ',') + s[j.end():]
    done += 1; print(name, IDS[name], len(text))
open(F, 'w', encoding='utf-8', newline='').write(s); print('נוספו', done)
