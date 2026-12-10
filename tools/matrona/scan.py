# -*- coding: utf-8 -*-
"""#909 — כל אזכורי ״מטרוניתא/מטרונה״ בבבלי, בירושלמי ובמדרשי האגדה (חיפוש ספריא), מקובצים לפי בן השיח.
משל (״משל למטרונה״) — מושמט: אינו אישה מסוימת. מקום שבו לא נמצא בן שיח — ״לא זוהה״.
פלט: out.json [{who, refs:[{ref, he, snip}]}]"""
import json, re, sys, os, urllib.request
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tractate-guides'))
import lib
def search(w):
    body = json.dumps({"query": w, "type": "text", "field": "exact", "size": 300, "source_proj": ["ref", "heRef"],
        "filters": ["Talmud/Bavli", "Talmud/Yerushalmi", "Midrash/Aggadah"], "filter_fields": ["path"] * 3, "slop": 0, "exact": True}).encode()
    req = urllib.request.Request("https://www.sefaria.org/api/search-wrapper", body, {"Content-Type": "application/json"})
    return [(h['_source']['ref'], h['_source'].get('heRef', '')) for h in json.load(urllib.request.urlopen(req, timeout=60))['hits']['hits']]
SKIP = re.compile(r'^(Ein Yaakov|Etz Yosef|Matnot|Chiddushei|Notes|Introductions|Yefeh|Mishnat Rabbi Eliezer)')
refs = sorted({r for w in ('מטרוניתא', 'מטרונה') for r in search(w) if not SKIP.match(r[0])})
WHO = re.compile(r'(רבי|ר\'|רבן|רב)\s+([א-ת]+(?:\s+(?:בן|בר|ברבי)\s+[א-ת]+)?)')
groups = {}
for ref, he in refs:
    try: t = lib.text_of(ref)
    except Exception: continue
    m = re.search(r'מטרונ(?:יתא|ה|א)', t)
    if not m: continue
    pre = t[max(0, m.start() - 50):m.start()]
    if re.search(r'משל|למה הדבר דומה|ל(?:משל)', pre): continue          # משל — לא אישה מסוימת
    win = t[max(0, m.start() - 250):m.end() + 250]
    names = [n[0] + ' ' + n[1] for n in WHO.finditer(win)]
    who = 'רבי ' + names[0].split(' ', 1)[1] if names else 'לא זוהה'
    who = re.sub(r'^רבי (עקיבא|יוסי|אליעזר|יהושע|מאיר|יהודה|שמעון|יוחנן)\b.*', r'רבי \1', who) if who != 'לא זוהה' else who
    snip = t[max(0, m.start() - 90):m.end() + 140]
    groups.setdefault(who, []).append({'ref': ref, 'he': he, 'snip': snip})
out = [{'who': k, 'refs': v} for k, v in sorted(groups.items(), key=lambda kv: -len(kv[1]))]
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'out.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
for g in out: print(len(g['refs']), g['who'], ' · '.join(r['he'] for r in g['refs'][:6]))
