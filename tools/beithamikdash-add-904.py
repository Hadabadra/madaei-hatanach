# -*- coding: utf-8 -*-
"""#904 — ״עיר דוד״ ו״בית המלך (בית שלמה)״ בבית ראשון, עם פסוקים מספריא וקישורים לאישים שנקברו בעיר דוד ולירושלים. אידמפוטנטי."""
import json, re, os, sys, urllib.request, urllib.parse
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def verse(ref, he):
    d = json.load(urllib.request.urlopen('https://www.sefaria.org/api/v3/texts/' + urllib.parse.quote(ref) + '?version=hebrew', timeout=60))
    t = re.sub(r'<[^>]+>|\{[^}]*\}|&[a-z]+;', '', d['versions'][0]['text']).strip()
    return {'ref': he, 'text': t}
p = os.path.join(ROOT, 'guides', 'beithamikdash', 'data', 'beithamikdash-data.js')
s = open(p, encoding='utf8').read()
m = re.search(r'const DATA = (\[.*?\n\]);', s, re.S); d = json.loads(m.group(1))
d = [e for e in d if e.get('src904') is None]
new = [
 {'name': 'עיר דוד', 'cat': 'rishon', 'aliases': ['מצודת ציון', 'מצדת ציון'], 'src904': 1,
  'verses': [verse('II_Samuel.5.7', 'שמואל ב ה, ז'), verse('I_Kings.2.10', 'מלכים א ב, י'), verse('I_Kings.11.43', 'מלכים א יא, מג')],
  'methods': [{'label': 'מצודת ציון שכבש דוד', 'explanation': 'מצודת ציון שלכד דוד מן היבוסי וקרא לה ״עיר דוד״, מדרום להר הבית. בה נקברו דוד ושלמה ורבים ממלכי בית דוד (״ויקבר בעיר דוד״) — ר׳ הקישורים למטה. ממנה העלה דוד את הארון, ומשם העלה שלמה את הארון אל הבית שבנה.', 'confidence': 'ודאי', 'latin': '', 'wiki': 'עיר דוד'}],
  'midrash': [], 'academic': [], 'expanded': False,
  'see': [{'cat': 'people', 'entry': 'דוד'}, {'cat': 'people', 'entry': 'שלמה'}, {'cat': 'people', 'entry': 'אמציהו'}, {'cat': 'places', 'entry': 'ירושלים'}]},
 {'name': 'בית המלך — בית שלמה', 'cat': 'rishon', 'aliases': ['בית שלמה', 'בית יער הלבנון', 'בית המלך'], 'src904': 1,
  'verses': [verse('I_Kings.7.1', 'מלכים א ז, א'), verse('I_Kings.7.2', 'מלכים א ז, ב'), verse('I_Kings.9.24', 'מלכים א ט, כד')],
  'methods': [{'label': 'ארמון שלמה', 'explanation': 'ביתו של שלמה, שבנה שלוש עשרה שנה אחרי בניין בית המקדש, ולידו בית יער הלבנון, אולם העמודים, אולם הכיסא ובית בת פרעה. הפסוקים מתארים את מידותיו; מקומו המדויק אינו ידוע (לא אומת).', 'confidence': 'ודאי', 'latin': '', 'wiki': ''}],
  'midrash': [], 'academic': [], 'expanded': False,
  'see': [{'cat': 'people', 'entry': 'שלמה'}, {'cat': 'beithamikdash', 'entry': 'עיר דוד'}, {'cat': 'places', 'entry': 'ירושלים'}]},
]
d += new
s = s[:m.start(1)] + json.dumps(d, ensure_ascii=False, indent=2) + s[m.end(1):]
open(p, 'w', encoding='utf8').write(s); print('נוספו', len(new))
