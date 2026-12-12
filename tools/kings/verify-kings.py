# #957 — בודק כל מראה מקום ב-guides/_shared/kings-sync.js מול נוסח ספריא (מילת האימות נמצאת בפסוק), ומדפיס את השנים המחושבות.
import json, re, subprocess, urllib.request, urllib.parse, os, sys
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
js = os.path.join(root, 'guides/_shared/kings-sync.js')
d = json.loads(subprocess.check_output(['node', '-e', f'const m=require({json.dumps(js)});console.log(JSON.stringify({{K:m.KINGS_SYNC,C:m.kingsSyncCompute()}}))']))
def norm(s):
    s = re.sub(r'<[^>]+>', ' ', s); s = re.sub(r'[֑-ׇ]', '', s); s = re.sub(r'[^א-ת ]', ' ', s); return re.sub(r'\s+', ' ', s)
def text(ref):
    u = 'https://www.sefaria.org/api/v3/texts/' + urllib.parse.quote(ref) + '?version=hebrew'
    try:
        t = json.load(urllib.request.urlopen(u, timeout=40))['versions'][0]['text']
        flat = lambda x: ' '.join(flat(i) for i in x) if isinstance(x, list) else (x or '')
        return norm(flat(t))
    except Exception as e: return ''
K = d['K']; rows = []
for k in K['judah'] + K['israel']: rows.append((k[0], k[4], k[5]))
rows.append(('גלות שומרון', K['samariaFall'][3], K['samariaFall'][4]))
for p in K['prophets']:
    if p[3]: rows.append((p[0], p[3], p[4]))
for e in K['enemies']: rows.append((e[0] + '/' + e[1], e[3], e[4]))
bad = []
for name, ref, kw in rows:
    t = text(ref)
    if not t or norm(kw).strip() not in t: bad.append((name, ref, kw, 'empty' if not t else 'kw'))
print('נבדקו', len(rows), 'מראי מקום; נכשלו', len(bad))
for b in bad: print('  ✗', *b)
C = d['C']
print('יהודה:', ' '.join(f"{x['name']}:{x['from']}-{x['to']}" for x in C['judah']))
print('ישראל:', ' '.join(f"{x['name']}:{x['from']}-{x['to']}" for x in C['israel']))
print('גלות שומרון:', C['samariaFall'])
