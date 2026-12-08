#!/usr/bin/env python3
"""הסרת תמונות שנדחו בבדיקה בעין (#750): python3 drop-images.py guide:key [guide:key ...]
מוחק את המפתח מ-<guide>-data-images.js, ואת "img"/"credit" מהרשומה שהצביעה עליו ב-<guide>-data.js."""
import sys, re, json
for arg in sys.argv[1:]:
    g, k = arg.split(':', 1); key = g + ':' + k
    f = f'guides/{g}/data/{g}-data-images.js'; s = open(f, encoding='utf8').read()
    s2 = re.sub(r'"%s":"data:[^"]*",?' % re.escape(key), '', s, count=1).replace(',}', '}')
    open(f, 'w', encoding='utf8').write(s2)
    f = f'guides/{g}/data/{g}-data.js'; d = open(f, encoding='utf8').read()
    d2 = re.sub(r'"img":"%s","credit":"[^"]*",' % re.escape(key), '', d)
    open(f, 'w', encoding='utf8').write(d2)
    print(arg, 'images:', len(s) != len(s2), 'data:', len(d) != len(d2))
