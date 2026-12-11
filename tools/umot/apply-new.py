# מוסיף למדריך האישים ערכים חדשים של מלכים ושרים מן העמים (tools/umot/umot-tanakh-new.js, #931). אידמפוטנטי לפי שם.
# הנוסח נשלף מספריא; פסוק שהשם לא נמצא בו — הערך מקבל סימון ״לא אומת״.
import json, re, subprocess, os, urllib.request, urllib.parse
D = os.path.dirname(os.path.abspath(__file__)); R = os.path.join(D, '../..')
F = os.path.join(R, 'guides/people/data/people-data.js')
NEW = json.loads(subprocess.check_output(['node', '-e', f'console.log(JSON.stringify(require("{D}/umot-tanakh-new.js")))']))
s = open(F, encoding='utf-8').read()
start = s.index('const DATA'); end = s.index('\n];', start)
names = set(re.findall(r'"name":"([^"]+)"', s[start:end]))
nums = [int(x) for x in re.findall(r'"id":"p(\d+)', s)]; nxt = max(nums) + 1
def verse(ref):
    u = 'https://www.sefaria.org/api/v3/texts/' + urllib.parse.quote(ref)
    d = json.load(urllib.request.urlopen(u, timeout=40))
    for v in d.get('versions', []):
        if v.get('language') == 'he' or v.get('actualLanguage') == 'he': return v['text'] if isinstance(v['text'], str) else ' '.join(v['text'])
    return ''
def norm(t):
    t = re.sub(r'<[^>]+>', '', t); t = re.sub(r'[֑-ׇ]', '', t); t = t.replace('־', ' ').replace('׀', ' ')
    return re.sub(r'\s+', ' ', re.sub(r'[^א-ת ]', ' ', t))
add, ok, bad = [], 0, []
for name, aliases, cat, era, role, expl, refs, yrs in NEW:
    if name in names: continue
    keys = [re.sub(r'\s*\(.*\)', '', name)] + aliases
    keys = [norm(k).strip() for k in keys] + [norm(k).split()[-1] for k in keys]
    vs, unv = [], []
    for disp, sref in refs:
        t = verse(sref); n = norm(t)
        good = any(k and k in n for k in keys)
        if not good: unv.append(disp)
        vs.append({'ref': disp, 'text': re.sub(r'<[^>]+>', '', t).replace('&nbsp;', ' ').replace('&thinsp;', '').strip()})
    note = expl + (f' (לא אומת מול נוסח הפסוק: {"; ".join(unv)})' if unv else '')
    o = {'id': f'p{nxt}', 'era': era, 'name': name, 'cat': cat, 'aliases': aliases, 'gender': 'נ' if name == 'תחפנס' else 'ז',
         'father': '', 'mother': '', 'spouses': [], 'children': [], 'siblings': [], 'roles': [role], 'tribe': '',
         'birthPlace': '', 'dwelling': '', 'deathPlace': '', 'burialPlace': '', 'age': '', 'note': note,
         'verses': vs, 'midrash': [], 'academic': [], 'expanded': False, 'xcats': ['umot'], 'umotNote': expl}
    if yrs: o['life'] = {'from': yrs[0], 'to': yrs[1], 'approx': True, 'basis': 'לפי סדר עולם וחשבון הפסוקים, בקירוב'}
    add.append(json.dumps(o, ensure_ascii=False, separators=(',', ':'))); nxt += 1
    ok += not unv; bad += unv
if add:
    s = s[:end].rstrip() + ',\n' + ',\n'.join(add) + s[end:]
    open(F, 'w', encoding='utf-8').write(s)
print(f'נוספו {len(add)} ערכים; אומתו במלואם {ok}; פסוקים שלא אומתו: {bad}')
