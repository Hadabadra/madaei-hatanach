"""תמונות לכרטיסי גבולות הארץ (#1027): מכווץ ל-480px WebP q60 ומטביע ב-guides/places/data/places-images.js.
הקרדיט והשיוך לכרטיס — במילון IMG שב-add-borders.py (מריצים אותו אחרי הסקריפט הזה).
שימוש: python3 tools/borders/embed-images.py <תיקייה עם <מפתח>.jpg>"""
import base64, io, json, os, sys
from PIL import Image
P = 'guides/places/data/places-images.js'
KEYS = {'aqra': 'borders:ג׳בל אקרע', 'nur': 'borders:הרי האמנוס', 'arish': 'borders:ואדי אל־עריש', 'yarkon': 'borders:הירקון', 'yarmuk': 'borders:הירמוך'}
s = open(P, encoding='utf8').read(); h = s.index('const CARD_IMAGES = ') + 20
d, end = json.JSONDecoder().raw_decode(s[h:])
for k, key in KEYS.items():
    f = os.path.join(sys.argv[1], k + '.jpg')
    if not os.path.exists(f): continue
    im = Image.open(f).convert('RGB'); im.thumbnail((480, 640)); b = io.BytesIO(); im.save(b, 'WEBP', quality=60, method=6)
    d[key] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode(); print(key, im.size, len(b.getvalue()) // 1024, 'KB')
open(P, 'w', encoding='utf8').write(s[:h] + '{' + ',\n'.join(json.dumps(k, ensure_ascii=False) + ':' + json.dumps(v) for k, v in d.items()) + '}' + s[h + end:])
