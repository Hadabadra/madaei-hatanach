#!/usr/bin/env python3
"""השוואה בין ״שנות דור ודור״ ושנות החיים שבעינים למקרא לבין «קורא הדורות» שבתוסף «המקרא כמסורה».

קלט:
  tools/dorot-mikra/mk-rezef.json — הנתונים שחולצו מ-data/dorot-rezef.js של «המקרא כמסורה» 0.1.61
                                     (טקסט בלבד, בלי הרצת קוד התוסף).
  /tmp/eyes.json                  — PERIOD_EVENTS, LIFE_KNOWN, PERIODS ואנשי המדריך (node tools/dorot-mikra/dump-eyes.js).
פלט:
  docs/השוואה-סדר-הדורות-המקרא-כמסורה.md — דוח ההשוואה
  guides/_shared/dorot-mk.js               — ההשלמות שנכנסות לתוסף (מאורעות חסרים, שנות לידה/פטירה), עם קרדיט
"""
import json, re, sys, collections

ROOT = sys.argv[1] if len(sys.argv) > 1 else '.'
mk = json.load(open(ROOT + '/tools/dorot-mikra/mk-rezef.json', encoding='utf8'))
ey = json.load(open('/tmp/eyes.json', encoding='utf8'))
STORE = mk['store']

HV = {'א':1,'ב':2,'ג':3,'ד':4,'ה':5,'ו':6,'ז':7,'ח':8,'ט':9,'י':10,'כ':20,'ך':20,'ל':30,'מ':40,'ם':40,'נ':50,'ן':50,'ס':60,'ע':70,'פ':80,'ף':80,'צ':90,'ץ':90,'ק':100,'ר':200,'ש':300,'ת':400}
def hnum(s):
    s = re.sub(r'[׳״\'"]', '', s)
    if not s or any(c not in HV for c in s): return None
    return sum(HV[c] for c in s)
def heb(n):
    out = ''
    for v, c in [(400,'ת'),(300,'ש'),(200,'ר'),(100,'ק')]:
        while n >= v: out += c; n -= v
    if n == 15: out += 'טו'; n = 0
    if n == 16: out += 'טז'; n = 0
    for v, c in [(90,'צ'),(80,'פ'),(70,'ע'),(60,'ס'),(50,'נ'),(40,'מ'),(30,'ל'),(20,'כ'),(10,'י'),(9,'ט'),(8,'ח'),(7,'ז'),(6,'ו'),(5,'ה'),(4,'ד'),(3,'ג'),(2,'ב'),(1,'א')]:
        while n >= v: out += c; n -= v
    return out
def year_heb(y):
    th, r = divmod(y, 1000)
    s = heb(r)
    s = s[:-1] + '״' + s[-1] if len(s) > 1 else s + '׳'
    return heb(th) + '׳' + s

BOOKS = ['בראשית','שמות','ויקרא','במדבר','דברים','יהושע','שופטים','שמואל א','שמואל ב','מלכים א','מלכים ב','ישעיהו','ירמיהו','יחזקאל',
         'הושע','יואל','עמוס','עובדיה','יונה','מיכה','נחום','חבקוק','צפניה','חגי','זכריה','מלאכי','תהילים','משלי','איוב','שיר השירים',
         'רות','איכה','קהלת','אסתר','דניאל','עזרא','נחמיה','דברי הימים א','דברי הימים ב']
ALIAS = {'ישעיה':'ישעיהו','ירמיה':'ירמיהו','תהלים':'תהילים','שמואל א׳':'שמואל א','שמואל ב׳':'שמואל ב','מלכים א׳':'מלכים א','מלכים ב׳':'מלכים ב',
         'דה״א':'דברי הימים א','דה״ב':'דברי הימים ב','דברי הימים א׳':'דברי הימים א','דברי הימים ב׳':'דברי הימים ב','שמ״א':'שמואל א','שמ״ב':'שמואל ב','מל״א':'מלכים א','מל״ב':'מלכים ב'}
NAMES = sorted(BOOKS + list(ALIAS), key=len, reverse=True)

def parse_refs(src):
    """מחזיר [(ספר, פרק, פסוק_מ, פסוק_עד)] מתוך מראה מקום חופשי. פסוק None = כל הפרק."""
    out, book = [], None
    for part in re.split(r'[;׃]', src or ''):
        part = part.strip()
        for n in NAMES:
            if part.startswith(n + ' ') or part == n:
                book = ALIAS.get(n, n); part = part[len(n):].strip(); break
        else:
            if re.match(r'^[א-ת]+ ', part) and not re.match(r'^[א-ת]{1,3}[׳״]?[,\s–-]', part): book = None
        if not book: continue
        for seg in part.split('; '):
            m = re.match(r'^([א-ת׳״]+)(?:\s*,\s*([א-ת׳״]+)(?:\s*[–-]\s*([א-ת׳״]+))?)?', seg)
            if not m: continue
            ch = hnum(m.group(1))
            if not ch: continue
            v1 = hnum(m.group(2)) if m.group(2) else None
            v2 = hnum(m.group(3)) if m.group(3) else v1
            out.append((book, ch, v1, v2))
    return out

# מאורעות עינים למקרא, עם מראי המקום שלהם
EV = []
for pname, lst in ey['ev'].items():
    for e in lst:
        EV.append(dict(period=pname, y=e.get('y'), t=e.get('t'), src=e.get('src', ''), refs=parse_refs(e.get('src', ''))))

def covers(r, row):
    b, ch, v1, v2 = r
    if b != row['book'] or ch != row['ch']: return False
    return v1 is None or v1 <= row['vs'] <= (v2 or v1)

PERIODS = ey['periods']
def period_of(y):
    best = None
    for p in PERIODS:
        if p['from'] <= y <= p['to'] and p['name'] in ey['ev']:
            if best is None or (p['to'] - p['from']) < (best['to'] - best['from']): best = p
    return best['name'] if best else None

rows = mk['rows']
agree, differ, missing, noyear = [], [], [], []
for r in rows:
    hits = [e for e in EV if any(covers(x, r) for x in e['refs'])]
    if not r['y1']:
        noyear.append(r); continue
    if not hits:
        missing.append(r); continue
    ys = [e for e in hits if e['y']]
    if not ys:
        agree.append((r, hits[0], 'אין שנה אצלנו')); continue
    STOP = {'של','את','על','אל','בן','בת','מן','עם','ה׳','ה\'','בני','שנת'}
    tok = lambda s: {w.strip('״׳"\'(),.—-') for w in re.split(r'\s+', s or '')} - STOP - {''}
    same = [e for e in ys if len(tok(e['t']) & tok(r['what'])) >= 1]
    if not same:
        missing.append(r); continue
    ys = same
    near = min(ys, key=lambda e: min(abs(e['y'] - r['y1']), abs(e['y'] - r['y2'])))
    if r['y1'] <= near['y'] <= r['y2'] or abs(near['y'] - r['y1']) <= 1:
        agree.append((r, near, ''))
    else:
        differ.append((r, near))

# שנות לידה ופטירה
PEOPLE = collections.defaultdict(list)
for p in ey['people']:
    p['pr'] = [x for r in (p.get('refs') or []) for x in parse_refs(r)]
    for n in [p['name']] + (p.get('aliases') or []):
        PEOPLE[n].append(p)
def person_for(name, row):
    # רק אדם שיש לו פסוק באותו ספר ובאותו פרק — כדי לא להצמיד שם זהה לאדם אחר
    if row['book'] == 'בראשית' and row['ch'] == 36: return None   # מלכי אדום — שמות זהים לאישים אחרים (שאול, בלע)
    c = [p for p in PEOPLE.get(name, []) if any(b == row['book'] and ch == row['ch'] for b, ch, _, _ in p['pr'])]
    return c[0] if len(c) == 1 else None
LK = ey['lk']
births, deaths = {}, {}
for r in rows:
    if not r['y1'] or not r['gold'] or r['ml']: continue
    w = r['what']
    m = re.match(r'^(?:לידת|הולדת)\s+(.+?)(?:\s+(?:בן|בת)\s+.*)?$', w) or re.match(r'^(.+?) נולד', w)
    if m and r['y1'] == r['y2']:
        births.setdefault(m.group(1).strip(), []).append((r['y1'], r)); continue
    m = re.match(r'^(?:מות|פטירת|מיתת)\s+(.+?)(?:\s+(?:מלך|הנביא|הכהן|בן|בת)\b.*)?$', w)
    if m and r['y1'] == r['y2']:
        deaths.setdefault(m.group(1).strip(), []).append((r['y1'], r))
life_cmp, life_add = [], {}
PB, PD = {}, {}
for src, dst in ((births, PB), (deaths, PD)):
    for name, lst in src.items():
        for y, r in lst:
            p = person_for(name, r)
            if p: dst.setdefault(p['id'], (p, (y, r)))
for pid in sorted(set(PB) | set(PD)):
    p = (PB.get(pid) or PD.get(pid))[0]
    b = PB.get(pid, (None, None))[1]; d = PD.get(pid, (None, None))[1]
    k = LK.get(p['name'])
    if k:
        life_cmp.append((p['name'], k, b and b[0], d and d[0]))
    else:
        life_add[p['id']] = [p['name'], b[0] if b else None, d[0] if d else None,
                               '; '.join(sorted({f"{x[1]['book']} {heb(x[1]['ch'])}, {heb(x[1]['vs'])}" for x in (b, d) if x}))]

# מלכי יהודה וישראל — מול KINGS_SYNC (שנות המלכות בכרטיסי המלכים)
def nrm(w): return re.sub(r'ו', '', re.sub(r'יהו$', 'יה', w.replace('יביש', 'יבש')))
KINGS = ey.get('kings', [])
def king_of(txt):
    txt = re.sub(r'\s+(מלך|על)\s+(יהודה|ישראל).*$', '', txt).strip()
    w = txt.split()
    if not w: return None
    c = [k for k in KINGS if nrm(k['name'].split()[0]) == nrm(w[0])]
    if len(c) > 1 and len(w) >= 3: c = [k for k in c if len(k['name'].split()) >= 3 and nrm(k['name'].split()[2]) == nrm(w[2])] or c
    if len(c) > 1 and len(w) < 3: c = [k for k in c if len(k['name'].split()) == 1] or c
    return c[0] if len(c) == 1 else None
king_cmp = []
for r in rows:
    if not r['y1'] or not r['gold'] or r['ml'] or r['book'] not in ('מלכים א', 'מלכים ב', 'דברי הימים ב'): continue
    for part in r['what'].split(' · '):
        m = re.match(r'^(?:תחילת )?מלכות (.+)$', part)
        if m and 'לפי' not in part:
            k = king_of(m.group(1))
            if k: king_cmp.append((k, 'מלכות', r, abs(k['from'] - r['y1']) <= 1 and (r['y1'] == r['y2'] or abs(k['to'] - r['y2']) <= 1)))
        m = re.match(r'^מות (.+)$', part)
        if m:
            k = king_of(m.group(1))
            if k: king_cmp.append((k, 'מות', r, abs(k['to'] - r['y1']) <= 1))

# קובץ ההשלמות לתוסף
add_ev = collections.defaultdict(list)
for r in missing:
    if not r['gold'] or r['ml']: continue
    pn = period_of(r['y1'])
    if not pn: continue
    add_ev[pn].append(dict(y=r['y1'], y2=r['y2'] if r['y2'] != r['y1'] else None, t=r['what'],
                            src=f"{r['book']} {heb(r['ch'])}, {heb(r['vs'])}", sl=r['sl'], so=r['so']))
for v in add_ev.values(): v.sort(key=lambda e: e['y'])
js = ['// נוצר בידי tools/dorot-mikra/compare.py — אל תערכו ידנית.',
      '// השלמות מתוך «קורא הדורות» שבתוסף «המקרא כמסורה» (Bshlomecha) — שנים לפי «סדר הדורות», מוצמדות לפסוק.',
      '// רק שורות שבתוסף המקור מסומנות כוודאיות ושאינן במחלוקת. כל שורה מוצגת עם קרדיט וקישור לתוסף.',
      'const DOROT_MK_CREDIT = ' + json.dumps({'name': 'המקרא כמסורה', 'author': 'Bshlomecha', 'part': 'קורא הדורות',
                                              'id': 'org.bshlomecha.mikra-kemasora', 'store': STORE}, ensure_ascii=False) + ';',
      'const DOROT_MK_EVENTS = ' + json.dumps(add_ev, ensure_ascii=False) + ';',
      'const DOROT_MK_LIFE = ' + json.dumps(life_add, ensure_ascii=False) + ';', '']
open(ROOT + '/guides/_shared/dorot-mk.js', 'w', encoding='utf8').write('\n'.join(js))

def ref(r): return f"{r['book']} {heb(r['ch'])}, {heb(r['vs'])}"
L = ['# השוואה: ״שנות דור ודור״ בעינים למקרא מול «קורא הדורות» בתוסף «המקרא כמסורה»', '',
     f"מקור ההשוואה: «קורא הדורות» בתוסף [«המקרא כמסורה»]({STORE}) מאת Bshlomecha (גרסה 0.1.61) — {len(rows)} שורות, "
     'כל אחת מוצמדת לפסוק, עם השנה לבריאת העולם לפי «סדר הדורות» (ו«סדר עולם רבה» ו«נתינת הדורות»). '
     'נוצר אוטומטית ב-`tools/dorot-mikra/compare.py`.', '',
     '## סיכום', '',
     f'* מאורעות שנמצאו אצלנו ובשנה תואמת: **{len(agree)}**',
     f'* מאורעות שנמצאו אצלנו בשנה שונה: **{len(differ)}** (ר׳ טבלה — לבדיקת עין; לא שונה דבר אוטומטית)',
     f'* מאורעות שאין אצלנו: **{len(missing)}** — מהם נוספו לתוסף **{sum(len(v) for v in add_ev.values())}** (רק הוודאיים שאינם במחלוקת)',
     f'* שורות בלי שנה מפורשת: {len(noyear)}',
     f'* מלכים: {len(king_cmp)} השוואות, {sum(1 for x in king_cmp if not x[3])} שונות',
     f'* שנות חיים: {len(life_cmp)} אישים שיש להם שנים אצלנו — הושוו; {len(life_add)} אישים קיבלו שנת לידה/פטירה מן התוסף', '',
     '## שנה שונה', '', '| פסוק | «המקרא כמסורה» | שנה שם | ודאי שם | אצלנו | שנה אצלנו | תקופה |', '|---|---|---|---|---|---|---|']
for r, e in differ:
    L.append(f"| {ref(r)} | {r['what']} | {r['y1']}{'–'+str(r['y2']) if r['y2']!=r['y1'] else ''} | {'✓' if r['gold'] and not r['ml'] else 'מחלוקת/לא ודאי'} | {e['t']} | {e['y']} | {e['period']} |")
L += ['', '## מלכי יהודה וישראל — שנות המלכות', '', 'אצלנו: `guides/_shared/kings-sync.js` (חשבון סדר עולם). סטייה של שנה אחת נחשבת תואמת (שנה מקוטעת).', '',
      '| מלך | אצלנו | «המקרא כמסורה» | פסוק | |', '|---|---|---|---|---|']
for k, kind, r, ok in king_cmp:
    L.append(f"| {k['name']} ({k['kingdom']}) | {k['from']}–{k['to']} | {kind}: {r['y1']}{'–'+str(r['y2']) if r['y2']!=r['y1'] else ''} — {r['what']} | {ref(r)} | {'✓' if ok else '⚠ שונה'} |")
L += ['', '## שנות חיים — השוואה', '', '| אישיות | אצלנו (לידה–פטירה) | לידה שם | פטירה שם | |', '|---|---|---|---|---|']
for n, k, b, d in life_cmp:
    ok = (b in (None, k[0])) and (d in (None, k[1]))
    L.append(f"| {n} | {k[0]}–{k[1]} | {b or ''} | {d or ''} | {'✓' if ok else '⚠ שונה'} |")
L += ['', '## נוספו לתוסף — שנות חיים', '', '| אישיות | לידה | פטירה | פסוק |', '|---|---|---|---|']
for _, (n, b, d, s) in sorted(life_add.items(), key=lambda x: x[1][0]):
    L.append(f"| {n} | {b or ''} | {d or ''} | {s} |")
L += ['', '## נוספו לתוסף — מאורעות', '']
for pn, lst in add_ev.items():
    L.append(f'### {pn}')
    for e in lst: L.append(f"* {e['y']} — {e['t']} ({e['src']})")
L += ['', '## לא נוספו (לא ודאיים במקור או במחלוקת) — לבדיקה', '']
for r in missing:
    if r['gold'] and not r['ml']: continue
    L.append(f"* {ref(r)} — {r['what']} — {r['y']}" + (f" ({r['yf']})" if r['yf'] else ''))
open(ROOT + '/docs/השוואה-סדר-הדורות-המקרא-כמסורה.md', 'w', encoding='utf8').write('\n'.join(L) + '\n')
print(f"rows={len(rows)} agree={len(agree)} differ={len(differ)} missing={len(missing)} added_ev={sum(len(v) for v in add_ev.values())} life_cmp={len(life_cmp)} life_add={len(life_add)} noyear={len(noyear)}")
