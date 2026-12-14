#!/usr/bin/env python3
"""#1012 — חלק ״סדר ימות עולם״ שבספר ״סדר הדורות״: שורה לכל שנה שיש לה ערך בספר.
השנה = האלף (לפי איפוס מספרי הפרקים) * 1000 + מספר ״פרק״ בכותרת h4. index = מספר השורה (0-based) בקובץ
הספר בספריית אוצריא — לפתיחה ב-reader.openBook. snippet — תחילת הלשון שבספר (נחלת הכלל), עד ~180 תווים.
  python3 tools/seder-hadorot/years.py "<…/סדר הדורות.txt>"  →  guides/_shared/seder-hadorot-years.js
"""
import re, sys, json
HV = {'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,'י':10,'כ':20,'ל':30,'מ':40,'נ':50,'ס':60,'ע':70,'פ':80,'צ':90,'ק':100,'ר':200,'ש':300,'ת':400}
L = open(sys.argv[1], encoding='utf8').read().split('\n')
st = next(i for i, l in enumerate(L) if '<h2>סדר ימות עולם</h2>' in l)
en = next(i for i, l in enumerate(L) if '<h2>סדר תנאים ואמוראים</h2>' in l)
strip = lambda s: re.sub(r'\s+', ' ', re.sub(r'<small>.*?</small>', '', re.sub(r'<(?!/?small)[^>]*>', '', s))).strip()
rows, th, prev, cur = [], 0, 0, None
for i in range(st, en):
    m = re.match(r'^<h4>פרק ([א-ת]+)</h4>', L[i])
    if 'מסודר עפ"י סדר א"ב' in L[i]:   # כאן מתחיל ״מפתח לסדר הדורות״ — סוף השנים
        rows.pop(); break
    if m:
        n = sum(HV.get(c, 0) for c in m.group(1))
        if n < prev: th += 1
        prev = n
        cur = [th * 1000 + n, i, []]; rows.append(cur); continue
    if cur is not None and L[i].strip() and not L[i].startswith('<h'):
        cur[2].append(L[i])
out = []
for y, i, lines in rows:
    txt = strip(' '.join(lines[:3])).replace('בס"ד ', '')
    snip = txt if len(txt) <= 180 else txt[:180].rsplit(' ', 1)[0] + '…'
    if snip: out.append([y, i, snip, len(lines)])
js = ('// נוצר בידי tools/seder-hadorot/years.py — אל תערכו ידנית.\n'
      '// ״סדר ימות עולם״ שבספר סדר הדורות: [שנה לבריאה, שורה בספר (0-based), תחילת הלשון, מספר פסקאות]. נחלת הכלל (ורשה תרל״ח).\n'
      'const SD_YEARS = ' + json.dumps(out, ensure_ascii=False) + ';\n')
open('guides/_shared/seder-hadorot-years.js', 'w', encoding='utf8').write(js)
print(len(out), out[0][:2], out[-1][:2], 'max', max(r[0] for r in out))
