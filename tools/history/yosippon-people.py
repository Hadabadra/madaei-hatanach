#!/usr/bin/env python3
"""#1136 / #1014 — יוסיפון פרקים ב–ה לכרטיסי האישים (שדה midrash). חוזר על עצמו בלי נזק.
המקור: ויקיטקסט, מתוך הגיבוי הרשמי (wikisource-dump.py): פרקים ב–ד לפי כתבי היד, פרק ה לפי דפוס ונציה ה׳ש״ד.
  python3 tools/history/yosippon-people.py <yos.json>     # {כותרת הדף: קוד הוויקי}
כל קטע נחתך מהנוסח עצמו לפי מילות פתיחה וסיום; הערות המהדיר והביאורים שבאפור מושמטים. דילוג מסומן ב-[…]."""
import json, re, sys
MS, PR = 'יוסיפון, פרק %s (לפי כתבי היד, מתוך ויקיטקסט)', 'יוסיפון, פרק %s (לפי דפוס ונציה ה׳ש״ד, מתוך ויקיטקסט)'
H = 'יוסיפון/פרק ה'
# (כרטיס, דף, אות הפרק, [(פתיחה, סיום), ...])
SEL = json.load(open(__file__.replace('.py', '.json'), encoding='utf-8'))
wiki = json.load(open(sys.argv[1], encoding='utf-8'))
def clean(v):
    v = re.sub(r'<ref[^>]*/>|<ref.*?</ref>', '', re.sub('[\u0591-\u05BD\u05BF-\u05C7\u00ad\u200b-\u200f\u2060]', '', v), flags=re.S)
    v = re.sub(r'\{\{אפור מוקטן\|[^{}]*\}\}', '', v); v = re.sub(r'\{\{ב\|([^{}|]*)\|[^{}]*\}\}', r'\1', v); v = re.sub(r'\{\{מקור\|[^{}]*\}\}', '', v)
    v = re.sub(r"'''|<[^>]+>|^[:*]+ *", '', v, flags=re.M)
    return re.sub(r' +([,.:;])', r'\1', re.sub(r'\s+', ' ', v))
F = 'guides/people/data/people-data.js'; s = open(F, encoding='utf-8', newline='').read(); n = 0
for x in SEL:
    ref = (PR if x['page'] == H else MS) % x['ch']; t = clean(wiki[x['page']]); out = []
    for a, b in x['cuts']:
        assert t.count(a) == 1, (x['id'], 'פתיחה', a, t.count(a)); i = t.index(a); j = t.find(b, i); assert j >= 0, (x['id'], 'סיום', b); out.append(t[i:j + len(b)])
    text = ' […] '.join(out); assert not re.search(r'[{}\[\]|<>]', text.replace('[…]', '')), text
    m = re.search(r'"id":\s*"%s"' % x['id'], s); k = re.compile(r'"id":\s*"\w+"').search(s, m.end()); e = k.start() if k else len(s)
    if ref in s[m.start():e]: continue
    q = re.compile(r'"midrash":\s*\[').search(s, m.start(), e); assert q, x['id']
    s = s[:q.end()] + json.dumps({'ref': ref, 'text': text}, ensure_ascii=False) + ('' if re.match(r'\s*\]', s[q.end():]) else ',') + s[q.end():]; n += 1; print(x['id'], ref, len(text)); print('   ', text)
open(F, 'w', encoding='utf-8', newline='').write(s); print('נוספו', n)
