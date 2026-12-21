#!/usr/bin/env python3
"""#1120 — כל ציטוט ב-stars.json (שדה text) נבדק מול הנוסח בספריא (שדה src), בלי ניקוד, טעמים ופיסוק. נכשל אם אחד אינו נמצא."""
import json, re, sys, urllib.parse, urllib.request, os
d = json.load(open(os.path.join(os.path.dirname(__file__), 'stars.json'), encoding='utf-8'))
norm = lambda s: re.sub(r'\s+', ' ', re.sub(r'[^א-ת ]', '', re.sub(r'[\u0591-\u05bd\u05bf-\u05c7]', '', re.sub(r'<[^>]+>', '', s)).replace('\u05be', ' ').replace('-', ' '))).strip()
cache = {}
def text(r):
    if r not in cache:
        x = json.load(urllib.request.urlopen('https://www.sefaria.org/api/texts/' + urllib.parse.quote(r) + '?context=0&commentary=0', timeout=60))['he']
        fl = lambda y: [z for q in y for z in fl(q)] if isinstance(y, list) else [y]
        cache[r] = norm(' '.join(fl(x)))
    return cache[r]
bad = n = 0
items = [(e['name'], m) for e in d['add'] for m in e['makorot']] + [(k, m) for k, u in d['update'].items() for m in u.get('addMakorot', []) + u.get('replaceMakorot', [])]
for name, m in items:
    n += 1
    if norm(m['text']) not in text(m['src']): bad += 1; print('✗', name, m['ref'], m['text'])
print(f'{n} ציטוטים נבדקו, {bad} לא נמצאו'); sys.exit(1 if bad else 0)
