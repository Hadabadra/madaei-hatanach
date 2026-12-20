#!/usr/bin/env python3
"""#973 — ״עינים למקרא כמפרש״: מסד ספרים אישי לאוצריא 0.9.99 (docs/personal_databases.md במאגר אוצריא).
ספר ״עינים למקרא על <ספר>״ לכל ספר תנ״ך, שורה לכל פסוק שיש לו ערכים במדריכים, וקישור external_link
(connectionType=SOURCE) אל הפסוק בספרייה הרשמית — כך השורה מופיעה בחלונית המפרשים של הפסוק.
  node tools/commentary-db/dump-verses.js && python3 tools/commentary-db/build.py [פלט.db]
"""
import json, re, sqlite3, sys, os, collections
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'dorot-mikra'))
OUT = sys.argv[1] if len(sys.argv) > 1 else 'dist/einayim-lamikra.db'
VER = json.load(open('manifest.json', encoding='utf8'))['version']
BOOKS = ['בראשית','שמות','ויקרא','במדבר','דברים','יהושע','שופטים','שמואל א','שמואל ב','מלכים א','מלכים ב','ישעיהו','ירמיהו','יחזקאל',
         'הושע','יואל','עמוס','עובדיה','יונה','מיכה','נחום','חבקוק','צפניה','חגי','זכריה','מלאכי','תהלים','משלי','איוב','שיר השירים',
         'רות','איכה','קהלת','אסתר','דניאל','עזרא','נחמיה','דברי הימים א','דברי הימים ב']
ALIAS = {'תהילים': 'תהלים', 'ישעיה': 'ישעיהו', 'ירמיה': 'ירמיהו', "שמואל א'": 'שמואל א', "שמואל ב'": 'שמואל ב', "מלכים א'": 'מלכים א', "מלכים ב'": 'מלכים ב',
         'שמואל א׳': 'שמואל א', 'שמואל ב׳': 'שמואל ב', 'מלכים א׳': 'מלכים א', 'מלכים ב׳': 'מלכים ב', 'דברי הימים א׳': 'דברי הימים א', 'דברי הימים ב׳': 'דברי הימים ב'}
NAMES = sorted(BOOKS + list(ALIAS), key=len, reverse=True)
HV = {'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,'י':10,'כ':20,'ך':20,'ל':30,'מ':40,'ם':40,'נ':50,'ן':50,'ס':60,'ע':70,'פ':80,'ף':80,'צ':90,'ץ':90,'ק':100,'ר':200,'ש':300,'ת':400}
def hnum(s):
    s = re.sub(r'[׳״\'"]', '', s or '')
    return sum(HV[c] for c in s) if s and all(c in HV for c in s) else None
def heb(n):
    out = ''
    for v, c in [(400,'ת'),(300,'ש'),(200,'ר'),(100,'ק')]:
        while n >= v: out += c; n -= v
    if n in (15, 16): return out + ('טו' if n == 15 else 'טז')
    for v, c in [(90,'צ'),(80,'פ'),(70,'ע'),(60,'ס'),(50,'נ'),(40,'מ'),(30,'ל'),(20,'כ'),(10,'י'),(9,'ט'),(8,'ח'),(7,'ז'),(6,'ו'),(5,'ה'),(4,'ד'),(3,'ג'),(2,'ב'),(1,'א')]:
        while n >= v: out += c; n -= v
    return out
def parse(ref):
    r = re.sub(r'\s+', ' ', str(ref)).strip()
    for n in NAMES:
        if r.startswith(n + ' ') or r.startswith(n + ', '):
            rest = r[len(n):].lstrip(' ,')
            m = re.match(r'^([א-ת׳״\']+)\s*,\s*([א-ת׳״\']+)(?:\s*[–-]\s*([א-ת׳״\']+))?', rest)
            if not m: return []
            ch, v1 = hnum(m.group(1)), hnum(m.group(2)); v2 = hnum(m.group(3)) if m.group(3) else v1
            if not ch or not v1: return []
            b = ALIAS.get(n, n)
            return [(b, ch, v) for v in range(v1, min(v2 or v1, v1 + 10) + 1)]
    return []
idx = collections.defaultdict(list)
for gid, glabel, gicon, name, short, ref in json.load(open('/tmp/verse-index.json', encoding='utf8')):
    for k in parse(ref):
        if not any(x[1] == name and x[0] == gid for x in idx[k]): idx[k].append((gid, name, short, glabel, gicon))
esc = lambda s: str(s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
STORE = 'https://otzaria.org/plugins/6a671db1dd175558ae6f20ac'; GH = 'https://github.com/Hadabadra/madaei-hatanach'
os.makedirs(os.path.dirname(OUT) or '.', exist_ok=True)
if os.path.exists(OUT): os.remove(OUT)
db = sqlite3.connect(OUT); c = db.cursor()
c.executescript('''
CREATE TABLE schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE category (id INTEGER PRIMARY KEY, parentId INTEGER, title TEXT NOT NULL, level INTEGER NOT NULL DEFAULT 0, orderIndex INTEGER NOT NULL DEFAULT 999, heShortDesc TEXT, heDesc TEXT);
CREATE TABLE book (id INTEGER PRIMARY KEY, categoryId INTEGER NOT NULL, title TEXT NOT NULL, heShortDesc TEXT, heDesc TEXT, orderIndex INTEGER NOT NULL DEFAULT 999, totalLines INTEGER NOT NULL DEFAULT 0);
CREATE TABLE line (id INTEGER PRIMARY KEY, bookId INTEGER NOT NULL, lineIndex INTEGER NOT NULL, content TEXT NOT NULL, heRef TEXT);
CREATE TABLE external_link (sourceBookId INTEGER NOT NULL, sourceLineIndex INTEGER NOT NULL, targetSource TEXT, targetTitle TEXT NOT NULL, targetRef TEXT, targetLineIndex INTEGER, connectionType TEXT);
''')
meta = {'library_id': 'einayim-lamikra', 'library_name': 'עינים למקרא', 'db_version': str(int(VER.split('.')[0]) * 10000 + int(VER.split('.')[1]) * 100 + int(VER.split('.')[2])),
        'description': 'עינים למקרא כמפרש על פסוקי התנ״ך: לכל פסוק — האישים, המקומות, בעלי החיים, הצמחים והחפצים שבו, מתוך התוסף עינים למקרא ' + VER,
        'author': 'חד בדרא'}
# #1108: עדכון מתוך אוצריא — מקור עדכונים חתום (tools/commentary-db/db-update.py). המפתח הציבורי והכתובת קבועים לתמיד.
import os as _os
if _os.environ.get('DB_UPDATE_PUBKEY'):
    meta['update_manifest_url'] = _os.environ.get('DB_UPDATE_MANIFEST_URL') or 'https://github.com/Hadabadra/madaei-hatanach/releases/download/db-latest/manifest.json'
    meta['update_public_key'] = _os.environ['DB_UPDATE_PUBKEY']
c.executemany('INSERT INTO schema_meta VALUES (?,?)', meta.items())
# #1094: התיקייה ״עינים למקרא״ בתוך ״תנך״ — במצב ״ממוזג״ אוצריא משלבת קטגוריות לפי הכותרת (docs/personal_databases.md),
# כך שהספרים יושבים בתיקיית התנ״ך של הספרייה; במצב ״בנפרד״ — ספרים אישיים ← עינים למקרא ← תנך ← עינים למקרא.
c.execute('INSERT INTO category VALUES (2, NULL, ?, 0, 1, NULL, NULL)', ('תנך',))
c.execute('INSERT INTO category VALUES (1, 2, ?, 1, 999, ?, NULL)', ('עינים למקרא', 'ערכי התוסף עינים למקרא לפי פסוקי התנ״ך'))
CREDIT = (f'<small>מתוך התוסף <b>עינים למקרא</b> {VER} (חד בדרא) — כל הזכויות שמורות. '
          f'<a href="{STORE}">התוסף בחנות אוצריא</a> · <a href="{GH}">GitHub</a>. '
          'לפרטים המלאים, לתמונות ולמפות — פתחו את הערך בתוסף.</small>')
lines = links = 0
for bi, b in enumerate(BOOKS, 1):
    keys = sorted(k for k in idx if k[0] == b)
    if not keys: continue
    title = 'עינים למקרא על ' + b
    c.execute('INSERT INTO book (id, categoryId, title, heShortDesc, orderIndex) VALUES (?,1,?,?,?)', (bi, title, f'ערכי עינים למקרא לפסוקי ספר {b}', bi))
    rows = [(f'<h2>{esc(title)}</h2>', None), (CREDIT, None)]
    for (_, ch, v) in keys:
        ents = idx[(b, ch, v)]
        # #1094: בלי סמלי האימוג׳י בתוך החומש — רק שם המדריך בסוגריים
        body = '<br>'.join(f'<b>{esc(e[1])}</b> <small>({esc(e[3])})</small>' + (f' — {esc(e[2])}' if e[2] else '') for e in ents)
        rows.append((f'<b>{heb(ch)}, {heb(v)}</b> ' + body, (ch, v)))
    for li, (content, cv) in enumerate(rows):
        ref = f'{title} {heb(cv[0])}, {heb(cv[1])}' if cv else None
        c.execute('INSERT INTO line (bookId, lineIndex, content, heRef) VALUES (?,?,?,?)', (bi, li, content, ref)); lines += 1
        if cv:
            c.execute('INSERT INTO external_link VALUES (?,?,?,?,?,?,?)', (bi, li, 'official', b, f'{b} {heb(cv[0])}, {heb(cv[1])}', None, 'SOURCE')); links += 1
    c.execute('UPDATE book SET totalLines=? WHERE id=?', (len(rows), bi))
c.executescript('CREATE INDEX idx_line_book_index ON line(bookId, lineIndex); CREATE INDEX idx_external_link_source ON external_link(sourceBookId, sourceLineIndex);')
db.commit(); c.execute('PRAGMA journal_mode=DELETE'); db.close()
print(OUT, 'books', len({k[0] for k in idx}), 'lines', lines, 'links', links, 'size', os.path.getsize(OUT))
