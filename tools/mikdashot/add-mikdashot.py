# #959 — כל המקדשות במדריך בית המקדש: קטגוריה ״סדר המקדשות״ (סקירה) + ״נוב וגבעון״, וסידור הקטגוריות לפי הזמן.
# הפסוקים נשלפים מספריא (נוסח עם טעמים). הרצה חוזרת אינה מוסיפה כפילויות.
import json, re, urllib.request, urllib.parse
P = 'guides/beithamikdash/data/beithamikdash-data.js'
s = open(P, encoding='utf-8').read()
def verse(ref):
    u = 'https://www.sefaria.org/api/v3/texts/' + urllib.parse.quote(ref)
    d = json.load(urllib.request.urlopen(u, timeout=40))
    v = [x for x in d['versions'] if x.get('language') == 'he'] or d['versions']
    return re.sub(r'<[^>]+>', '', v[0]['text']).replace('&nbsp;', ' ').strip()
E = [
 {'name': 'סדר המקדשות — מן המשכן ועד הבית השלישי', 'cat': 'mikdashot', 'aliases': ['כל המקדשות', 'משכן ומקדש'],
  'verses': [['דברים יב, ט', 'Deuteronomy 12:9']],
  'methods': [{'label': 'המקומות והשנים', 'explanation': 'השכינה שרתה במשכן ובמקדש בשבעה מקומות, זה אחר זה: המשכן במדבר — שלושים ותשע שנה מהקמתו; המשכן בגלגל — ארבע עשרה שנה, שבע של כיבוש ושבע של חלוקה; משכן שילה — שלוש מאות שישים ותשע שנה; נוב ואחריה גבעון — חמישים ושבע שנה יחד; בית המקדש הראשון — ארבע מאות ועשר שנים; בית המקדש השני — ארבע מאות ועשרים שנה; והבית השלישי, שיבנה לעתיד לבוא כפי שתיאר יחזקאל הנביא (יחזקאל מ–מח). בשילה ובירושלים נאסרו הבמות, ובגלגל, בנוב ובגבעון הותרו. ״המנוחה״ שבפסוק היא שילה, ו״הנחלה״ — ירושלים.', 'confidence': 'ודאי', 'latin': '', 'wiki': ''}],
  'midrash': [{'source': 'בבלי זבחים קיח ע״ב', 'note': 'מניין שנות המשכן במדבר, בגלגל, בשילה ובנוב וגבעון.', 'link': ''},
              {'source': 'בבלי יומא ט ע״א', 'note': 'בית ראשון עמד ארבע מאות ועשר שנים, ובית שני ארבע מאות ועשרים.', 'link': ''},
              {'source': 'רמב״ם, הלכות בית הבחירה א, ב–ג', 'note': 'סדר מקומות המשכן והמקדש בלשון ההלכה.', 'link': ''},
              {'source': 'משנה זבחים יד, ד–ח', 'note': 'היתר הבמות ואיסורן בכל מקום ומקום.', 'link': ''}],
  'academic': [], 'expanded': False,
  'links': [{'cat': 'beithamikdash', 'entry': n} for n in ['המשכן', 'משכן בגלגל', 'משכן שילה', 'משכן נוב', 'הבמה הגדולה בגבעון', 'בית המקדש הראשון', 'בית המקדש השני — הקמתו', 'בית שלישי לעתיד לבוא']] + [{'cat': 'yechezkel', 'entry': 'במראות אלהים — ההר הגבוה'}]},
 {'name': 'משכן נוב', 'cat': 'nov', 'aliases': ['נוב עיר הכהנים'],
  'verses': [['שמואל א כא, ב', 'I Samuel 21:2'], ['שמואל א כא, ז', 'I Samuel 21:7'], ['שמואל א כב, יט', 'I Samuel 22:19']],
  'methods': [{'label': 'המשכן אחרי חורבן שילה', 'explanation': 'אחרי שנשבה הארון בידי פלשתים וחרב משכן שילה, הועבר המשכן לנוב, עיר הכהנים, ושם כיהן אחימלך הכהן. לשם בא דוד בברחו מפני שאול, קיבל מאחימלך מלחם הפנים ואת חרב גלית. דואג האדומי הלשין, ושאול ציוה להרוג את כהני נוב ואת העיר כולה; רק אביתר בן אחימלך נמלט אל דוד. אחרי זה הועבר המשכן לגבעון. בימי נוב וגבעון הותרו הבמות.', 'confidence': 'ודאי', 'latin': '', 'wiki': ''}],
  'midrash': [{'source': 'בבלי זבחים קיח ע״ב', 'note': 'נוב וגבעון — חמישים ושבע שנה.', 'link': ''},
              {'source': 'בבלי מנחות צה ע״ב', 'note': 'בירור דין לחם הפנים שנתן אחימלך לדוד.', 'link': ''}],
  'academic': [], 'expanded': False,
  'links': [{'cat': 'people', 'entry': 'אחימלך'}, {'cat': 'people', 'entry': 'דואג'}, {'cat': 'people', 'entry': 'אביתר'}, {'cat': 'places', 'entry': 'נב'}]},
 {'name': 'הבמה הגדולה בגבעון', 'cat': 'nov', 'aliases': ['משכן גבעון', 'גבעון'],
  'verses': [['דברי הימים א טז, לט', 'I Chronicles 16:39'], ['דברי הימים א כא, כט', 'I Chronicles 21:29'], ['מלכים א ג, ד', 'I Kings 3:4']],
  'methods': [{'label': 'המשכן ומזבח הנחושת בגבעון', 'explanation': 'אחרי חורבן נוב עמד משכן משה ומזבח העולה בגבעון, וצדוק הכהן ואחיו שירתו שם, בעוד שהארון עצמו היה בקרית יערים ואחר כך בעיר דוד. שלמה המלך הקריב בגבעון אלף עולות, ושם נגלה אליו ה׳ בחלום ונתן לו חכמה. עם חנוכת בית המקדש הראשון הובאו אוהל מועד וכליו לירושלים, ונאסרו הבמות לעולם.', 'confidence': 'ודאי', 'latin': '', 'wiki': ''}],
  'midrash': [{'source': 'בבלי זבחים קיח ע״ב', 'note': 'נוב וגבעון — חמישים ושבע שנה.', 'link': ''},
              {'source': 'מלכים א ח, ד', 'note': 'העלאת אוהל מועד וכלי הקודש לבית המקדש.', 'link': ''}],
  'academic': [], 'expanded': False,
  'links': [{'cat': 'people', 'entry': 'צדוק'}, {'cat': 'people', 'entry': 'שלמה'}, {'cat': 'places', 'entry': 'גבעון'}]},
]
existing = set(re.findall(r'^    "name": "([^"]+)"', s, re.M)) | set(re.findall(r'"name":\s*"([^"]+)"', s))
add = []
for e in E:
    if e['name'] in existing: continue
    e['verses'] = [{'ref': d, 'text': verse(r)} for d, r in e['verses']]
    add.append(e)
if add:
    i = s.index('\n];\n// #54')
    s = s[:i] + ',\n' + ',\n'.join('  ' + json.dumps(e, ensure_ascii=False, indent=2).replace('\n', '\n  ') for e in add) + s[i:]
# קטגוריות לפי סדר הזמן
order = [("mikdashot", "סדר המקדשות", "כל מקומות המשכן והמקדש לפי הזמן — במדבר, גלגל, שילה, נוב וגבעון, בית ראשון, בית שני והבית השלישי."),
         'mishkan', 'gilgal', 'shiloh',
         ("nov", "נוב וגבעון", "המשכן אחרי חורבן שילה: נוב עיר הכהנים, ואחריה הבמה הגדולה בגבעון — עד בניין הבית."),
         'rishon', 'sheni', 'shlishi', 'mount', 'courts', 'sanctuary', 'altar', 'chambers', 'archaeology']
a = s.index('const CATS = ['); b = s.index('];', a)
lines = {re.search(r"id:'([^']+)'", l).group(1): l for l in s[a:b].split('\n') if "id:'" in l}
heb = 'א ב ג ד ה ו ז ח ט י יא יב יג יד טו טז'.split()
out = []
for i, o in enumerate(order):
    if isinstance(o, tuple): l = "  {id:'%s', num:'X', label:'%s', blurb:'%s'}," % o
    else: l = lines.pop(o)
    out.append(re.sub(r"num:'[^']*'", "num:'%s'" % heb[i], l))
out += list(lines.values())
s = s[:a] + 'const CATS = [\n' + '\n'.join(out) + '\n' + s[b:]
open(P, 'w', encoding='utf-8').write(s)
print('נוספו', len(add), 'ערכים; קטגוריות:', len(out))
