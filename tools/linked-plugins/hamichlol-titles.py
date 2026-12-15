#!/usr/bin/env python3
"""7.2.0 (#1016): אינדקס כותרות הערכים של התוסף "אנצ׳ תורנית" (local.hamichlol.torani) — לקישור מכל ערך שיש לו ערך שם.
מוריד את החבילה מחנות אוצריא, קורא את catalog.js (HM_CATALOG: id, title) וכותב קובץ JS קטן:
  window.HAMICHLOL_TITLES = { "<כותרת מנורמלת בלי הסוגריים>": [["<id>"] או ["<id>", "<כותרת מלאה>"], ...], ... }
  window.HAMICHLOL_VERSION = "<גרסת התוסף>"
שימוש:  python3 tools/linked-plugins/hamichlol-titles.py <out.js>   (ברירת מחדל: guides/_shared/hamichlol-titles.js)
הרצה חוזרת אחרי עדכון של התוסף מעדכנת את המזהים. לא מעתיקים שום תוכן — רק כותרת ומזהה, לצורך פתיחה בתוסף.
"""
import io, json, re, sys, urllib.request, zipfile
STORE_ID = '6b1edbb1496767f325ef04fa'
out = sys.argv[1] if len(sys.argv) > 1 else 'guides/_shared/hamichlol-titles.js'
raw = urllib.request.urlopen(f'https://otzaria.org/api/plugins/{STORE_ID}/download', timeout=120).read()
z = zipfile.ZipFile(io.BytesIO(raw))
man = json.loads(z.read('manifest.json').decode('utf-8'))
s = z.read('catalog.js').decode('utf-8')
cat, _ = json.JSONDecoder().raw_decode(s, s.index('['))
HEB_POINTS = re.compile('[֑-ׇ]')
def norm(t):
    t = HEB_POINTS.sub('', t)
    t = re.sub(r'\s*\([^)]*\)\s*', ' ', t)
    t = t.replace('״', '"').replace('׳', "'").replace('־', ' ').replace('-', ' ')
    return re.sub(r'\s+', ' ', t).strip()
idx = {}
for a in cat:
    k = norm(a['title'])
    idx.setdefault(k, []).append([a['id']] if a['title'] == k else [a['id'], a['title']])   # כותרת מלאה רק כשהיא שונה מהמפתח
with open(out, 'w', encoding='utf-8') as f:
    f.write('// נוצר אוטומטית ע״י tools/linked-plugins/hamichlol-titles.py — לא לערוך ידנית.\n')
    f.write('// כותרות ומזהים בלבד (בלי תוכן) מהתוסף "אנצ׳ תורנית" ' + man.get('version', '') + ', לפתיחת הערך בתוסף.\n')
    f.write('window.HAMICHLOL_VERSION=' + json.dumps(man.get('version', '')) + ';\n')
    f.write('window.HAMICHLOL_TITLES=' + json.dumps(idx, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(f'{len(cat)} ערכים, {len(idx)} מפתחות → {out}')
