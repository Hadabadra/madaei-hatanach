"""#1175 — איחוד ״הר חורב״ לתוך ״הר סיני״: כרטיס אחד, וכל הפסוקים, המקורות והשיטות משני הכרטיסים.
מוסיף את כל פסוקי חורב במקרא (הנוסח מספריא), ומעביר את אינדקס ״היכן נזכר״ לכרטיס המאוחד.
שימוש: python3 tools/fixes/merge-horeb.py     (הרצה חוזרת אינה משנה דבר)"""
import json, re, urllib.parse, urllib.request
P, M = 'guides/places/data/places.js', 'guides/_mentions/mentions-data.js'
OLD, NEW = 'הר חורב', 'הר סיני'
V = [('Exodus','שמות',[(3,1,'ג','א'),(17,6,'יז','ו')]),
     ('Deuteronomy','דברים',[(1,2,'א','ב'),(1,6,'א','ו'),(1,19,'א','יט'),(4,10,'ד','י'),(4,15,'ד','טו'),(5,2,'ה','ב'),(9,8,'ט','ח'),(18,16,'יח','טז'),(28,69,'כח','סט')]),
     ('I Kings','מלכים א',[(8,9,'ח','ט'),(19,8,'יט','ח')]), ('Malachi','מלאכי',[(3,22,'ג','כב')]),
     ('Psalms','תהלים',[(106,19,'קו','יט')]), ('II Chronicles','דברי הימים ב',[(5,10,'ה','י')])]
bare = lambda s: re.sub('[^א-ת]', '', s)
def verse(book, he, c, n, hc, hn):
    u = 'https://www.sefaria.org/api/v3/texts/' + urllib.parse.quote(f'{book} {c}:{n}') + '?version=hebrew'
    t = json.load(urllib.request.urlopen(u, timeout=40))['versions'][0]['text']
    t = re.sub(r'<[^>]+>|\{.\}|&[a-z]+;|\([^)]*\)', ' ', t).replace('[', '').replace(']', '').replace('׀', '')
    t = re.sub('י[\u0591-\u05c7]*ה[\u0591-\u05c7]*ו[\u0591-\u05c7]*ה[\u0591-\u05c7]*', 'ה׳', t)
    assert re.search('ח[ו]?רב', bare(t)), f'חורב אינו בפסוק {book} {c}:{n}'
    return {'ref': f'{he} {hc}, {hn}', 'text': f'({hn}) ' + re.sub(r'\s+', ' ', t).strip()}
lines = open(P, encoding='utf8').read().split('\n')
get = lambda nm: next((i for i, l in enumerate(lines) if l.startswith('{"name":"%s",' % nm)), None)
io, i = get(OLD), get(NEW)
if io is not None:
    old, new = (json.loads(lines[k].rstrip().rstrip(',')) for k in (io, i))
    a, b = new['methods'][0], old['methods'][0]
    assert len(new['methods']) == len(old['methods']) == 1 and a['geo'] == b['geo']
    b.update(label='השם חורב', explanation='השם חורב: הר חורב הוא שם נוסף להר סיני, והוא מקום מעמד הסנה ומקום מתן תורה. בחומש דברים ההר נקרא כמעט תמיד בשם זה, ובכתיב חסר: חרב.', modern='שם נוסף להר סיני; הזיהוי בשיטה הראשונה.')
    b.pop('geo'); b.pop('mapQuery')     # אותה נקודה — סימון אחד במפה
    new['aliases'] = ['הר חורב', 'חורב', 'חרב']
    new['methods'] += [b]
    new['midrash'] += old['midrash']
    vs = new['verses'] + old['verses'] + [verse(bk, he, *x) for bk, he, xs in V for x in xs]
    order = ['שמות', 'דברים', 'מלכים א', 'מלאכי', 'תהלים', 'דברי הימים ב']
    book = lambda r: re.sub(r' [א-ת]+, [א-ת]+$', '', r)
    G = {c: n for n, cs in ((1,'א'),(2,'ב'),(3,'ג'),(4,'ד'),(5,'ה'),(6,'ו'),(7,'ז'),(8,'ח'),(9,'ט'),(10,'י'),(20,'כ'),(30,'ל'),(60,'ס'),(100,'ק')) for c in cs}
    num = lambda s: sum(G[c] for c in s)
    new['verses'] = sorted(vs, key=lambda v: (order.index(book(v['ref'])), *(num(x) for x in v['ref'][len(book(v['ref'])):].strip().split(', '))))
    lines[i] = json.dumps(new, ensure_ascii=False, separators=(',', ':')) + (',' if lines[i].rstrip().endswith(',') else '')
    del lines[io]
    open(P, 'w', encoding='utf8').write('\n'.join(lines))
    print('כרטיס אחד:', len(new['verses']), 'פסוקים,', len(new['midrash']), 'מקורות,', len(new['methods']), 'שיטות')
s = open(M, encoding='utf8').read(); h = s.index('const DATA = ') + 13
d = json.loads(s[h:].rstrip().rstrip(';'))
if ['places', OLD] in d['ents']:
    io, i = str(d['ents'].index(['places', OLD])), str(d['ents'].index(['places', NEW]))
    n = 0
    for b in d['books'].values():
        if io in b['e']: b['e'][i] = sorted(set(b['e'].get(i, [])) | set(b['e'].pop(io))); n += 1
    d['f'][OLD] = int(i)
    d['ents'][int(io)] = ['places', NEW]      # המספור נשמר; המזהה הישן ריק ומצביע לכרטיס המאוחד
    open(M, 'w', encoding='utf8').write(s[:h] + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n')
    print('אינדקס: אוחדו', n, 'ספרים')
