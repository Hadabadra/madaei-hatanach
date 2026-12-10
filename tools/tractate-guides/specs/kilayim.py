# -*- coding: utf-8 -*-
# מדריך ייעודי: כלאים — כלאי זרעים, כלאי הכרם, כלאי בהמה ושעטנז (#813)
from lib import M, B, R, T

ID = 'kilayim'
MASECHET = 'כלאים'
TITLE = 'כלאים'
ISSUE = '#813'
UNIT = 'פרק'

def m(ch, mi, q, n=30): return M('Kilayim', 'כלאים', ch, mi, q, n)
def r(ch, q, n=30): return R('Diverse_Species', 'כלאים', ch, 0, q, n)

CATS = [
 {"id": "yesod", "num": "א", "label": "יסודות", "blurb": "ארבעת סוגי הכלאים שבתורה."},
 {"id": "zeraim", "num": "ב", "label": "כלאי זרעים", "blurb": "מינים הדומים, הרחקות, ערוגה ותערובת זרעים."},
 {"id": "ilan", "num": "ג", "label": "כלאי האילן", "blurb": "הרכבת אילן במין שאינו מינו."},
 {"id": "kerem", "num": "ד", "label": "כלאי הכרם", "blurb": "ארבע אמות מן הכרם, שורות, גפן יחידית, עריס ומחול."},
 {"id": "behema", "num": "ה", "label": "כלאי בהמה", "blurb": "הרבעה, חרישה ומשיכה בשני מינים."},
 {"id": "shaatnez", "num": "ו", "label": "כלאי בגדים — שעטנז", "blurb": "צמר ופשתים, שיעורם ודיני לבישה."},
]

ENTRIES = [
 {'name': 'ארבעה סוגי כלאים', 'cat': 'yesod', 'daf': 'א', 'aliases': ['כלאים'], 'svg': 'arba',
  'explanation': 'שני פסוקים בתורה הם מקור כל הכלאים: ״בהמתך לא תרביע כלאים, שדך לא תזרע כלאים, ובגד כלאים שעטנז לא יעלה עליך״, ו״לא תזרע כרמך כלאים״. מהם — כלאי זרעים, כלאי הכרם, כלאי בהמה וכלאי בגדים; וכלאי האילן נלמדים מ״שדך לא תזרע כלאים״.',
  'src': [T('Leviticus', 'ויקרא', 19, 19, 'את חקתי תשמרו', 22), T('Deuteronomy', 'דברים', 22, 9, 'לא תזרע כרמך כלאים', 16), r(1, 'כלאי האילנות הרי הם בכלל', 20)]},
 # זרעים
 {'name': 'הזורע שני מינים', 'cat': 'zeraim', 'daf': 'א', 'aliases': ['כלאי זרעים'],
  'explanation': 'הזורע שני מיני זרעים כאחד בארץ ישראל — לוקה. האיסור הוא בזרעים הראויים למאכל אדם, ובמי שזורע, מנכש או מחפה.',
  'src': [r(1, 'הזורע שני מיני זרעים כאחד', 24), r(1, 'אין אסור משום כלאי זרעים אלא', 18)]},
 {'name': 'מינים הדומים — אינם כלאים', 'cat': 'zeraim', 'daf': 'א', 'aliases': ['החטים והזונין'],
  'explanation': 'פתיחת המסכת: יש מינים שדומים זה לזה בעלים ובפרי, ואינם כלאים זה בזה — כגון החיטים והזונין.',
  'src': [m(1, 1, 'החטים והזונין', 30), r(3, 'ויש בזרעים שני מינין שהן דומין', 26)]},
 {'name': 'שיעורי הרחקה בין מינים', 'cat': 'zeraim', 'daf': 'ב', 'aliases': ['הרחקה'], 'svg': 'harchaka',
  'explanation': 'כמה מרחיקים בין שני מיני זרעים: השיעור תלוי בגודל השדה ובסוג הזרע — תבואה ליד תבואה, ירק ליד ירק, או תבואה ליד ירק.',
  'src': [r(3, 'כמה מרחיקין בין שני מיני זרעים', 30), r(3, 'שדהו שהיתה זרועה מין תבואה ובקש', 30)]},
 {'name': 'ערוגה ששה על ששה', 'cat': 'zeraim', 'daf': 'ג', 'aliases': ['ערוגה'], 'svg': 'aruga',
  'explanation': 'ערוגה שהיא שישה על שישה טפחים — זורעים בתוכה חמישה זרעונים: ארבעה על ארבע רוחותיה ואחד באמצע, בתנאי שתהא ערוגה בחורבה.',
  'src': [m(3, 1, 'ערוגה שהיא ששה טפחים', 30), r(4, 'היתה הערוגה ששה על ששה', 24)]},
 {'name': 'משר וקרחת', 'cat': 'zeraim', 'daf': 'ב', 'aliases': ['משר', 'קרחת'],
  'explanation': 'הרוצה לזרוע את שדהו רצועות רצועות (משר) או ריבועים ריבועים (קרחת) של מינים שונים — בשיעורי הרחקה שונים. ״המשר ארוך והקרחת מרובעת״.',
  'src': [r(4, 'הרוצה לזרע שדהו משר משר', 26), r(4, 'ומה בין המשר לקרחת', 14)]},
 {'name': 'תערובת זרעים — אחד מעשרים וארבעה', 'cat': 'zeraim', 'daf': 'ב', 'aliases': ['רובע לסאה'],
  'explanation': 'סאה של זרע שיש בה רובע (אחד מעשרים וארבעה) ממין אחר — ימעט. ובשיעור הזה מצטרף כל מה שהוא כלאים עם הזרע.',
  'src': [r(2, 'זרע שנתערב בו זרע אחר', 30), m(2, 1, 'כל סאה שיש בה רבע', 24)]},
 {'name': 'באחד באדר משמיעין על הכלאים', 'cat': 'zeraim', 'daf': 'ב', 'aliases': ['שלוחי בית דין'],
  'explanation': 'באחד באדר מכריזים על הכלאים, וכל אדם יוצא לגינתו ועוקר. בחולו של מועד פסח יוצאים שלוחי בית דין לבדוק.',
  'src': [r(2, 'באחד באדר משמיעין על הכלאים', 22), r(2, 'וחוזרין שלוחי בית דין', 20), M('Shekalim', 'שקלים', 1, 1, 'באחד באדר משמיעין', 16)]},
 # אילן
 {'name': 'הרכבת אילן', 'cat': 'ilan', 'daf': 'א', 'aliases': ['מרכיב', 'כלאי אילן'],
  'explanation': 'המרכיב אילן במין שאינו מינו — עובר משום ״שדך לא תזרע כלאים״. ואסור לישראל להניח לנכרי שירכיב לו אילנות כלאים.',
  'src': [r(1, 'כלאי האילנות הרי הם בכלל', 30), r(1, 'ואסור לישראל להניח לנכרי', 18)]},
 {'name': 'ירק ואילן', 'cat': 'ilan', 'daf': 'א', 'aliases': ['סדן של שקמה'],
  'explanation': 'ירקות ואילן אינם כלאים זה בזה, אבל אין נוטעים ירקות בתוך סדן של שקמה (גדם השקמה).',
  'src': [r(2, 'אין נוטעין ירקות בתוך סדן של שקמה', 20)]},
 # כרם
 {'name': 'כלאי הכרם — פן תקדש', 'cat': 'kerem', 'daf': 'ד', 'aliases': ['כלאי הכרם', 'מקדש'], 'see': [('domem', 'גפן')],
  'explanation': 'הזורע תבואה או ירק בכרם — אסור בהנאה, הזרע והענבים: ״פן תקדש המלאה הזרע אשר תזרע ותבואת הכרם״. כלאי הכרם אסורים גם בחוץ לארץ מדברי סופרים.',
  'src': [T('Deuteronomy', 'דברים', 22, 9, 'פן תקדש המלאה', 14), r(5, 'הזורע שני מיני תבואה או שני מיני ירקות עם', 30), r(5, 'ולמה אסרו כלאי הכרם', 20)]},
 {'name': 'ארבע אמות מן הכרם', 'cat': 'kerem', 'daf': 'ד', 'aliases': ['הרחקה מן הכרם'], 'svg': 'kerem',
  'explanation': 'הבא לזרוע בצד הכרם מרחיק ממנו ארבע אמות מעיקרי הגפנים — עבודת הכרם.',
  'src': [r(7, 'הבא לזרע בצד הכרם', 30)]},
 {'name': 'מהו כרם — שתיים כנגד שתיים ואחת יוצאת זנב', 'cat': 'kerem', 'daf': 'ד', 'aliases': ['שורות הכרם', 'אחת יוצאת זנב'], 'svg': 'zanav',
  'explanation': 'כרם הוא לפחות שתי שורות של שלוש גפנים או יותר; והנוטע חמש גפנים — שתיים כנגד שתיים ואחת יוצאת זנב — הרי זה כרם.',
  'src': [r(7, 'וכמה יהיה בכל שורה', 20), r(7, 'הנוטע חמש גפנים שתים כנגד שתים', 22)]},
 {'name': 'כרם שחרב באמצעו ומחול הכרם', 'cat': 'kerem', 'daf': 'ד', 'aliases': ['קרחת הכרם', 'מחול הכרם'],
  'explanation': 'מקום פנוי בתוך הכרם או בין הכרם לגדר: אם יש בו שיעור — מותר לזרוע בו בהרחקה; ואם לאו — לא יביא זרע לשם.',
  'src': [m(4, 1, 'קרחת הכרם', 30), r(7, 'כרם שחרב באמצעו', 26)]},
 {'name': 'גדר עשרה טפחים', 'cat': 'kerem', 'daf': 'ד', 'aliases': ['מחיצה בין כרם לירק'],
  'explanation': 'גדר גבוה עשרה טפחים, או חריץ עמוק עשרה ורחב ארבעה, מבדיל בין הכרם לזרע — וזורעים סמוך לו.',
  'src': [r(7, 'גדר שהוא גבוה עשרה טפחים', 26)]},
 {'name': 'גפן יחידית', 'cat': 'kerem', 'daf': 'ו', 'aliases': ['ששה טפחים'],
  'explanation': 'גפן יחידית אינה כרם: מרחיקים ממנה שישה טפחים, ולא ארבע אמות.',
  'src': [r(6, 'הזורע ירק או תבואה בכרם', 30), r(6, 'היו פחות משלש אין מצטרפין', 20)]},
 {'name': 'עריס', 'cat': 'kerem', 'daf': 'ו', 'aliases': ['דלית'],
  'explanation': 'עריס הוא גפנים הנטועות בשורה ומודלות על גדר. הנוטע שורה של חמש גפנים או יותר וערסן — מרחיקים ממנו שיעור מיוחד, ומודדים מעיקר הגדר.',
  'src': [r(8, 'הנוטע שורה אחת של חמש גפנים', 30), r(8, 'ומהיכן מודדין', 14)]},
 {'name': 'מאימתי מתקדשין', 'cat': 'kerem', 'daf': 'ה', 'aliases': ['כפול הלבן'],
  'explanation': 'התבואה והירק מתקדשים משישרישו, והענבים — משייעשו כפול הלבן.',
  'src': [r(5, 'מאימתי תבואה או ירק מתקדשין', 22)]},
 # בהמה
 {'name': 'הרבעת כלאים', 'cat': 'behema', 'daf': 'ח', 'aliases': ['בהמתך לא תרביע'], 'see': [('animal', 'פרד'), ('animal', 'סוס'), ('animal', 'חמור')],
  'explanation': 'המרכיב זכר על נקבה שאינו מינו, בין בבהמה בין בחיה ובעוף — לוקה. הנולד מהם מותר בהנאה. מכאן הפרד, שנולד מסוס וחמור.',
  'src': [T('Leviticus', 'ויקרא', 19, 19, 'בהמתך לא תרביע כלאים', 4), r(9, 'המרכיב זכר על נקבה שאינו מינו', 24), r(9, 'מי שעבר והרכיב בהמתו כלאים', 18)]},
 {'name': 'לא תחרוש בשור ובחמור', 'cat': 'behema', 'daf': 'ח', 'aliases': ['חרישה בכלאים', 'מנהיג'], 'svg': 'shor', 'see': [('animal', 'שור'), ('animal', 'חמור')],
  'explanation': 'העושה מלאכה בשני מיני בהמה כאחד — חורש, מושך או מנהיג — לוקה. שור וחמור הם דוגמה, ״ואחד כל שני מינין״.',
  'src': [T('Deuteronomy', 'דברים', 22, 10, 'לא תחרש בשור ובחמר', 6), r(9, 'כל העושה מלאכה בשני מיני בהמה', 24), r(9, 'אחד שור וחמור ואחד כל שני מינין', 16)]},
 {'name': 'מין מדברי ויישובי', 'cat': 'behema', 'daf': 'ח', 'aliases': ['שור הבר'],
  'explanation': 'מין שיש בו מדברי ויישובי, כגון שור הבר עם השור — כלאים זה בזה. במשנה נחלקו אם שור הבר מין בהמה או מין חיה.',
  'src': [r(9, 'מין שיש בו מדברי וישובי', 24), m(8, 6, 'שור בר', 14)]},
 {'name': 'אדם ובהמה כאחד', 'cat': 'behema', 'daf': 'ח', 'aliases': [],
  'explanation': 'מותר לעשות מלאכה באדם ובבהמה כאחד.',
  'src': [r(9, 'מתר לעשות מלאכה באדם ובבהמה', 20)]},
 # שעטנז
 {'name': 'צמר ופשתים', 'cat': 'shaatnez', 'daf': 'ט', 'aliases': ['שעטנז', 'כלאי בגדים'], 'svg': 'shaatnez', 'see': [('animal', 'כבש (שה כבשים)')],
  'explanation': 'אין אסור בכלאי בגדים אלא צמר ופשתים בלבד: ״לא תלבש שעטנז צמר ופשתים יחדו״. ״צמר״ סתם הוא צמר רחלים ואילים.',
  'src': [T('Deuteronomy', 'דברים', 22, 11, 'לא תלבש שעטנז', 8), r(10, 'אין אסור בכלאי בגדים אלא צמר ופשתן', 30)]},
 {'name': 'אין לכלאים שיעור', 'cat': 'shaatnez', 'daf': 'ט', 'aliases': ['חוט כל שהוא'],
  'explanation': 'הכלאים אין לו שיעור — אפילו חוט אחד של פשתן בבגד צמר גדול אוסר את כולו.',
  'src': [r(10, 'הכלאים אין לו שעור', 22)]},
 {'name': 'צמר גמלים וצמר רחלים', 'cat': 'shaatnez', 'daf': 'ט', 'aliases': ['טרפן זה בזה'], 'see': [('animal', 'גמל')],
  'explanation': 'צמר רחלים וצמר גמלים שטרפן זה בזה — הולכים אחר הרוב; ולכן אם הרוב צמר גמלים מותר לטרוף בו פשתן.',
  'src': [r(10, 'צמר רחלים וצמר גמלים', 30)]},
 {'name': 'רכין וקשין', 'cat': 'shaatnez', 'daf': 'ט', 'aliases': ['לבישה והעלאה'],
  'explanation': 'האיסור הוא בלבישה וב״העלאה״; כלאים רכים, כגון יריעות ושמלות — אסורים אף בהצעה, שמא תיכרך נימה על בשרו, ובקשים — יש היתר.',
  'src': [r(10, 'במה דברים אמורים ברכין', 26), r(10, 'כלאי בגדים מתר לעשותם', 20)]},
 {'name': 'תופרי כסות ומוכרי כסות', 'cat': 'shaatnez', 'daf': 'ט', 'aliases': ['מתכוון'],
  'explanation': 'תופרי כסות ומוכרי כסות עושים כדרכם, ובלבד שלא יתכוונו להנאת הבגד בחמה ובגשמים.',
  'src': [r(10, 'תופרי כסות תופרין כדרכן', 22), m(9, 5, 'מוכרי כסות מוכרין כדרכן', 20)]},
]

_F = 'font-family="sans-serif" direction="rtl"'
SVG = {
 'arba': f'''<svg viewBox="0 0 420 220" {_F}><rect width="420" height="220" fill="#fbf7ee"/>
<text x="210" y="24" text-anchor="middle" font-size="16" font-weight="700" fill="#5a3e1b">ארבעה סוגי כלאים</text>
<g font-size="14" text-anchor="middle" font-weight="700">
<rect x="220" y="40" width="185" height="76" rx="10" fill="#dcebd8"/><text x="312" y="72" fill="#2c5a22">כלאי זרעים</text><text x="312" y="96" font-size="11" font-weight="400" fill="#2c5a22">״שדך לא תזרע כלאים״</text>
<rect x="15" y="40" width="185" height="76" rx="10" fill="#e8d5e8"/><text x="107" y="72" fill="#5b2a5b">כלאי הכרם</text><text x="107" y="96" font-size="11" font-weight="400" fill="#5b2a5b">״לא תזרע כרמך כלאים״</text>
<rect x="220" y="130" width="185" height="76" rx="10" fill="#efe3c8"/><text x="312" y="162" fill="#6b4a1b">כלאי בהמה</text><text x="312" y="186" font-size="11" font-weight="400" fill="#6b4a1b">הרבעה וחרישה</text>
<rect x="15" y="130" width="185" height="76" rx="10" fill="#d6e4f0"/><text x="107" y="162" fill="#1f4a6b">כלאי בגדים</text><text x="107" y="186" font-size="11" font-weight="400" fill="#1f4a6b">שעטנז — צמר ופשתים</text>
</g></svg>''',
 'harchaka': f'''<svg viewBox="0 0 420 200" {_F}><rect width="420" height="200" fill="#fbf7ee"/>
<text x="210" y="22" text-anchor="middle" font-size="15" font-weight="700" fill="#5a3e1b">שתי שדות של שני מינים</text>
<rect x="240" y="40" width="160" height="120" fill="#e8d9a0"/><text x="320" y="104" text-anchor="middle" font-size="14" fill="#5a3e1b">מין א׳</text>
<rect x="20" y="40" width="160" height="120" fill="#cfe3b8"/><text x="100" y="104" text-anchor="middle" font-size="14" fill="#2c5a22">מין ב׳</text>
<rect x="180" y="40" width="60" height="120" fill="#fbf7ee" stroke="#b03a2e" stroke-dasharray="5 4"/><text x="210" y="100" text-anchor="middle" font-size="12" fill="#b03a2e">הרחקה</text>
<text x="210" y="186" text-anchor="middle" font-size="11" fill="#7a6a50">השיעור לפי סוג הזרע וגודל השדה — רמב״ם, הלכות כלאים ג. איור סכמטי</text></svg>''',
 'aruga': f'''<svg viewBox="0 0 420 260" {_F}><rect width="420" height="260" fill="#fbf7ee"/>
<text x="210" y="22" text-anchor="middle" font-size="15" font-weight="700" fill="#5a3e1b">ערוגה ששה על ששה טפחים — חמישה זרעונים</text>
<rect x="110" y="40" width="200" height="200" fill="#e9dcc0" stroke="#8a6a3b" stroke-width="2"/>
<g fill="#5f9a4a"><rect x="150" y="46" width="120" height="14" rx="6"/><rect x="150" y="220" width="120" height="14" rx="6"/><rect x="116" y="80" width="14" height="120" rx="6"/><rect x="290" y="80" width="14" height="120" rx="6"/><circle cx="210" cy="140" r="12"/></g>
<text x="210" y="148" text-anchor="middle" font-size="0">.</text>
<text x="360" y="144" font-size="11" fill="#5a3e1b" text-anchor="middle">ארבעה</text><text x="360" y="158" font-size="11" fill="#5a3e1b" text-anchor="middle">ברוחות</text>
<text x="60" y="144" font-size="11" fill="#5a3e1b" text-anchor="middle">אחד</text><text x="60" y="158" font-size="11" fill="#5a3e1b" text-anchor="middle">באמצע</text>
<text x="210" y="254" text-anchor="middle" font-size="10" fill="#7a6a50">איור סכמטי — משנה, כלאים ג, א</text></svg>''',
 'kerem': f'''<svg viewBox="0 0 420 220" {_F}><rect width="420" height="220" fill="#fbf7ee"/>
<text x="210" y="22" text-anchor="middle" font-size="15" font-weight="700" fill="#5a3e1b">ארבע אמות מעיקרי הגפנים</text>
<g fill="#6b3a6b">''' + ''.join(f'<circle cx="{260+x*40}" cy="{60+y*40}" r="9"/>' for x in range(4) for y in range(3)) + '''</g>
<text x="320" y="190" text-anchor="middle" font-size="13" fill="#5b2a5b">כרם</text>
<rect x="20" y="40" width="140" height="130" fill="#e8d9a0"/><text x="90" y="110" text-anchor="middle" font-size="13" fill="#5a3e1b">תבואה</text>
<rect x="160" y="40" width="88" height="130" fill="#fbf7ee" stroke="#b03a2e" stroke-dasharray="5 4"/><text x="204" y="100" text-anchor="middle" font-size="12" fill="#b03a2e">4 אמות</text><text x="204" y="116" text-anchor="middle" font-size="11" fill="#b03a2e">עבודת הכרם</text>
<text x="210" y="212" text-anchor="middle" font-size="10" fill="#7a6a50">איור סכמטי — רמב״ם, הלכות כלאים ז, א</text></svg>''',
 'zanav': f'''<svg viewBox="0 0 420 200" {_F}><rect width="420" height="200" fill="#fbf7ee"/>
<text x="210" y="22" text-anchor="middle" font-size="15" font-weight="700" fill="#5a3e1b">שתיים כנגד שתיים ואחת יוצאת זנב</text>
<g fill="#6b3a6b"><circle cx="250" cy="70" r="12"/><circle cx="170" cy="70" r="12"/><circle cx="250" cy="130" r="12"/><circle cx="170" cy="130" r="12"/><circle cx="100" cy="100" r="12"/></g>
<line x1="170" y1="70" x2="250" y2="70" stroke="#c9a26b" stroke-dasharray="4 3"/><line x1="170" y1="130" x2="250" y2="130" stroke="#c9a26b" stroke-dasharray="4 3"/>
<text x="100" y="134" text-anchor="middle" font-size="11" fill="#5b2a5b">זנב</text>
<text x="210" y="186" text-anchor="middle" font-size="10" fill="#7a6a50">חמש גפנים — הרי זה כרם. רמב״ם, הלכות כלאים ז. איור סכמטי</text></svg>''',
 'shor': f'''<svg viewBox="0 0 420 180" {_F}><rect width="420" height="180" fill="#fbf7ee"/>
<text x="210" y="24" text-anchor="middle" font-size="15" font-weight="700" fill="#5a3e1b">״לא תחרש בשור ובחמר יחדו״</text>
<rect x="60" y="80" width="300" height="10" rx="4" fill="#8a6a3b"/><text x="210" y="72" text-anchor="middle" font-size="12" fill="#5a3e1b">עול אחד</text>
<rect x="70" y="95" width="120" height="44" rx="10" fill="#c9a26b"/><text x="130" y="122" text-anchor="middle" font-size="13" fill="#3a2a10">שור</text>
<rect x="230" y="95" width="120" height="44" rx="10" fill="#b7b0a3"/><text x="290" y="122" text-anchor="middle" font-size="13" fill="#3a2a10">חמור</text>
<text x="210" y="166" text-anchor="middle" font-size="11" fill="#7a6a50">״ואחד כל שני מינין״ — רמב״ם, הלכות כלאים ט. איור סכמטי</text></svg>''',
 'shaatnez': f'''<svg viewBox="0 0 420 180" {_F}><rect width="420" height="180" fill="#fbf7ee"/>
<text x="210" y="24" text-anchor="middle" font-size="15" font-weight="700" fill="#5a3e1b">שעטנז — צמר ופשתים יחדו</text>
<rect x="230" y="50" width="150" height="90" rx="8" fill="#f2efe6" stroke="#b7ab90"/><text x="305" y="100" text-anchor="middle" font-size="14" fill="#5a3e1b">צמר</text>
<rect x="40" y="50" width="150" height="90" rx="8" fill="#e6e1cf" stroke="#9a9070"/><text x="115" y="100" text-anchor="middle" font-size="14" fill="#5a3e1b">פשתן</text>
<path d="M190 95 C205 75 215 115 230 95" stroke="#b03a2e" stroke-width="2.5" fill="none"/>
<text x="210" y="164" text-anchor="middle" font-size="11" fill="#7a6a50">אפילו חוט אחד — ״הכלאים אין לו שעור״. איור סכמטי</text></svg>''',
}
