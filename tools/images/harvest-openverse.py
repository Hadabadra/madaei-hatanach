#!/usr/bin/env python3
"""תמונות חסרות מוויקישיתוף דרך Openverse (#750).
הרצה: python3 tools/images/harvest-openverse.py <מדריך> tools/images/<מדריך>-queries.json
- מחפש רק במקור wikimedia, רק ברישיון חופשי (cc0/by/by-sa/pdm), ובוחר תוצאה שכותרתה מכילה מילת must.
- מוריד את התמונה המוקטנת, ממיר ל-WebP ברוחב עד 480px באיכות 60 (כמו tools/recompress-images.js).
- מוסיף ל-CARD_IMAGES בקובץ <מדריך>-data-images.js, וב-data: img + credit (״יוצר · רישיון · ויקישיתוף״).
- דף בדיקה: _עבודה/out/images-<מדריך>.html (כל תמונה עם הכותרת והקישור לדף המקור, לבדיקה בעין).
- Openverse מגביל קריאות אנונימיות: ממתין לפי ההודעה ומנסה שוב. ערך שכבר יש לו תמונה — מדלגים.
"""
import sys, json, re, time, io, base64, os, urllib.request, urllib.parse, html
from PIL import Image
UA = {'User-Agent': 'MadaeiHatanach/6.21 (https://github.com/Hadabadra/madaei-hatanach)'}
guide, qfile = sys.argv[1], sys.argv[2]
root = os.path.join(os.path.dirname(__file__), '..', '..')
dataF = os.path.join(root, 'guides', guide, 'data', f'{guide}-data.js')
imgF = os.path.join(root, 'guides', guide, 'data', f'{guide}-data-images.js')
Q = {k: v for k, v in json.load(open(qfile, encoding='utf-8')).items() if not k.startswith('_')}
LIC = {'cc0': 'CC0', 'pdm': 'נחלת הכלל', 'by': 'CC BY', 'by-sa': 'CC BY-SA'}

def get(url, binary=False):
    for _ in range(8):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                b = r.read(); return b if binary else json.loads(b)
        except urllib.error.HTTPError as e:
            if e.code == 429:
                m = re.search(rb'(\d+) seconds', e.read() or b''); w = int(m.group(1)) + 3 if m else 60
                print(f'  ממתין {w} שניות (מגבלת קצב)', flush=True); time.sleep(w); continue
            raise
    raise RuntimeError('נכשל אחרי ניסיונות חוזרים')

data = open(dataF, encoding='utf-8').read()
imgs = open(imgF, encoding='utf-8').read()
review, ok, miss = [], 0, []
for name, spec in Q.items():
    key = f'{guide}:{name}'
    if f'"{key}"' in imgs: print('יש כבר:', name); continue
    url = 'https://api.openverse.org/v1/images/?' + urllib.parse.urlencode({'q': spec['q'], 'source': 'wikimedia', 'license': 'cc0,by,by-sa,pdm', 'page_size': 20})
    res = get(url).get('results', [])
    pick = next((r for r in res if any(w in (r.get('title') or '').lower() for w in spec['must'])), None)
    time.sleep(4)
    if not pick: miss.append(name); print('לא נמצא:', name); continue
    try:
        raw = get(pick['thumbnail'], binary=True); time.sleep(4)
        im = Image.open(io.BytesIO(raw)).convert('RGB')
        if im.width > 480: im = im.resize((480, round(im.height * 480 / im.width)), Image.LANCZOS)
        buf = io.BytesIO(); im.save(buf, 'WEBP', quality=60)
    except Exception as e:
        miss.append(name); print('שגיאת הורדה:', name, e); continue
    uri = 'data:image/webp;base64,' + base64.b64encode(buf.getvalue()).decode()
    lic = LIC.get(pick['license'], pick['license'].upper()) + (' ' + pick['license_version'] if pick.get('license_version') and pick['license'] not in ('cc0', 'pdm') else '')
    credit = f"{(pick.get('creator') or 'לא ידוע').strip()} · {lic} · ויקישיתוף"
    # CARD_IMAGES: מוסיפים מפתח בתחילת האובייקט
    imgs = imgs.replace('const CARD_IMAGES = {', 'const CARD_IMAGES = {' + json.dumps(key, ensure_ascii=False) + ':' + json.dumps(uri) + ',', 1)
    # data: השורה של הערך (שורה אחת לכל ערך)
    pat = re.compile(r'^(\{"name":' + re.escape(json.dumps(name, ensure_ascii=False)) + r',"cat":"[^"]*")', re.M)
    if not pat.search(data): miss.append(name); print('לא נמצא בנתונים:', name); continue
    data = pat.sub(lambda m: m.group(1) + ',"img":' + json.dumps(key, ensure_ascii=False) + ',"credit":' + json.dumps(credit, ensure_ascii=False), data, count=1)
    review.append(f'<figure><img src="{uri}" width="240"><figcaption><b>{html.escape(name)}</b><br>{html.escape(pick["title"])}<br>{html.escape(credit)}<br><a href="{html.escape(pick["foreign_landing_url"])}">דף המקור</a></figcaption></figure>')
    ok += 1; print('✓', name, '←', pick['title'][:60], flush=True)
    open(imgF, 'w', encoding='utf-8').write(imgs); open(dataF, 'w', encoding='utf-8').write(data)
os.makedirs(os.path.join(root, '_עבודה', 'out'), exist_ok=True)
open(os.path.join(root, '_עבודה', 'out', f'images-{guide}.html'), 'w', encoding='utf-8').write(
    '<!doctype html><meta charset="utf-8"><body dir="rtl" style="font-family:Arial;display:flex;flex-wrap:wrap;gap:1em">' + ''.join(review))
print(f'סיכום {guide}: נוספו {ok}, לא נמצאו {len(miss)}: {", ".join(miss)}')
