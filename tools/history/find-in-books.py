# מחפש מילות מפתח בספרי ההיסטוריה שבספריית אוצריא ומחזיר את מיקומן לפי הכותרות (h1–h4). (#930)
# שימוש: python3 find-in-books.py <תיקיית ספריית אוצריא> "<ספר>" מילה1 [מילה2 ...]  — כל המילים באותה פסקה.
import sys, re, os
root, book, words = sys.argv[1], sys.argv[2], sys.argv[3:]
BOOKS = {'מלחמת היהודים': 'ספרות עזר/תולדות עם ישראל/יוסף בן מתתיהו/מלחמת היהודים.txt',
         'קדמוניות היהודים': 'ספרות עזר/תולדות עם ישראל/יוסף בן מתתיהו/קדמוניות היהודים.txt',
         'מקבים א': 'ספרות עזר/תולדות עם ישראל/ספר מקבים א (תרגום כהנא).txt',
         'מגילת אנטיוכוס': 'ספרות עזר/תולדות עם ישראל/מגילת אנטיוכוס.txt',
         'סדר הדורות': 'ספרות עזר/תולדות עם ישראל/סדר הדורות.txt'}
path = os.path.join(root, BOOKS[book]); heads = {}; n = 0
strip = lambda t: re.sub(r'[֑-ׇ]', '', re.sub(r'<[^>]+>', '', t))
for line in open(path, encoding='utf-8'):
    m = re.match(r'\s*<h([1-4])[^>]*>(.*?)</h\1>', line)
    if m:
        lv = int(m.group(1)); heads = {k: v for k, v in heads.items() if k < lv}; heads[lv] = strip(m.group(2)).strip(); continue
    t = strip(line)
    if all(w in t for w in words):
        i = t.find(words[0]); print(' / '.join(heads[k] for k in sorted(heads)), '|', t[max(0, i - 80):i + 120].strip()); n += 1
        if n >= 3: break
if not n: print('לא נמצא')
