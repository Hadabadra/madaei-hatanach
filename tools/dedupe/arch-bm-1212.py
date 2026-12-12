# #967 — כפילות בין ״ארכיאולוגיה יהודית״ למדריך בית המקדש: גלוסקמת קייפא נשמרת רק בארכיאולוגיה
# (הערך שם מלא יותר ויש לו תמונה). הפרטים שהיו רק בבית המקדש עוברים לשם, והשם הישן נשמר ככינוי.
import re, json
B = 'guides/beithamikdash/data/beithamikdash-data.js'; A = 'guides/archaeology/data/archaeology-data.js'
b = open(B, encoding='utf-8').read(); a = open(A, encoding='utf-8').read()
i = b.find('    "name": "גלוסקמת קייפא הכהן הגדול"')
if i != -1:
    st = b.rfind('\n  {', 0, i); en = b.find('\n  }', i) + 4
    if b[en] == ',': en += 1
    elif b[st-1] == ',': st -= 1
    b = b[:st] + b[en:]
    open(B, 'w', encoding='utf-8').write(b)
j = a.find('  "name": "גלוסקמת יהוסף בר קיפא"')
k = a.find('"academic": [', j)
if '1990 ביער השלום' not in a:
    a = a[:k] + '"academic": [\n   {\n    "citation": "התגלתה בשנת 1990 ביער השלום, תלפיות מזרח, במערת קבורה עם שנים עשר כוכים; בשתי גלוסקמאות חרות השם קייפא, ובמעוטרת שבהן — פעמיים ״יהוסף בר קייפא״. (הועבר ממדריך בית המקדש, #967.)",\n    "link": ""\n   },' + a[k + len('"academic": ['):]
    a = a.replace('  "name": "גלוסקמת יהוסף בר קיפא",', '  "name": "גלוסקמת יהוסף בר קיפא",\n  "aliases": ["גלוסקמת קייפא הכהן הגדול", "קייפא"],', 1) if '"גלוסקמת קייפא הכהן הגדול", "קייפא"' not in a else a
    open(A, 'w', encoding='utf-8').write(a)
print('ok')
