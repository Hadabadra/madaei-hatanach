# מוסיף למדריך הדומם אלילים ותשמישי פולחן זר (tools/idols/idols.js, #932). אידמפוטנטי לפי שם; הנוסח מספריא.
import json, re, subprocess, os, urllib.request, urllib.parse
D = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(D, '../../guides/domem/data/domem-data.js')
L = json.loads(subprocess.check_output(['node', '-e', f'console.log(JSON.stringify(require("{D}/idols.js")))']))
s = open(F, encoding='utf-8').read(); end = s.index('}];\n// #54') + 1
have = set(re.findall(r'"name":"([^"]+)"', s[:end]))
def verse(ref):
    d = json.load(urllib.request.urlopen('https://www.sefaria.org/api/v3/texts/' + urllib.parse.quote(ref) + '?version=hebrew', timeout=40))
    t = d['versions'][0]['text'] if d.get('versions') else ''
    t = ' '.join(t) if isinstance(t, list) else t
    return re.sub(r'<[^>]+>', '', t).replace('&nbsp;', ' ').replace('&thinsp;', '').strip()
norm = lambda t: re.sub(r'\s+', ' ', re.sub(r'[^א-ת ]', ' ', re.sub(r'[֑-ׇ]', '', t.replace('־', ' '))))
add, bad = [], []
for name, al, cat, expl, ident, refs in L:
    if name in have: continue
    mk, unv = [], []
    for disp, sref, kw in refs:
        t = verse(sref)
        if norm(kw).strip() not in norm(t): unv.append(disp)
        mk.append({'ref': disp, 'text': t})
    note = 'נוסף בעקבות [#932](https://github.com/Hadabadra/madaei-hatanach/issues/932).' + (f' לא אומת מול הנוסח: {"; ".join(unv)}.' if unv else '')
    add.append(json.dumps({'name': name, 'cat': cat, 'img': None, 'aliases': al, 'tribe': None, 'explanation': expl,
        'identification': ident, 'note': note, 'gallery': [], 'makorot': mk, 'midrash': []}, ensure_ascii=False, separators=(',', ':')))
    bad += unv
if add:
    s = s[:end] + ',\n' + ',\n'.join(add) + s[end:]
    open(F, 'w', encoding='utf-8').write(s)
print(f'נוספו {len(add)}; לא אומתו: {bad}')
